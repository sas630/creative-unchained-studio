/**
 * Amplificação real do áudio do Lumen (até 1000%).
 *
 * O navegador não muda o volume físico do aparelho: o que ele consegue é
 * processar o sinal digital antes do alto-falante, com AudioContext +
 * GainNode (ganho) + DynamicsCompressorNode (limitador contra picos e
 * distorção quando o ganho é alto).
 *
 * Todas as fontes amplificáveis compartilham UM contexto: elementos
 * <audio> de mesma origem (voz do Google TTS via blob) e nós Web Audio
 * (sons gerados do Leiturinha). Streams de rádio de outros servidores são
 * propositalmente NÃO conectados: sem cabeçalho CORS, roteá-los pelo grafo
 * os silenciaria — eles seguem no caminho nativo, limitados a 100%.
 * A voz do aparelho (SpeechSynthesis) não passa pela Web Audio API.
 *
 * Mudanças de ganho fazem uma rampa suave: nunca interrompem a reprodução.
 */

export const MAX_BOOST = 1000;

let ctx: AudioContext | null = null;
let amp: GainNode | null = null;
let limiter: DynamicsCompressorNode | null = null;
let currentGain = 1;
let targetGain = 1;
let rampTimer: number | undefined;
const sources = new Set<MediaElementAudioSourceNode>();
const createdMap = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
// Elementos recusados porque o contexto ainda estava suspenso: entram no grafo
// assim que ele despertar, em vez de ficarem para sempre sem amplificação.
const pendingMedia = new Set<HTMLMediaElement>();

function adoptPendingMedia() {
  if (!ctx || !amp || ctx.state !== "running") return;
  for (const el of pendingMedia) {
    pendingMedia.delete(el);
    try {
      const node = ctx.createMediaElementSource(el);
      node.connect(amp);
      sources.add(node);
      createdMap.set(el, node);
      el.volume = 1;
    } catch {
      /* elemento sem fonte tocável: segue no caminho nativo */
    }
  }
}

function ensureGraph(): boolean {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    return true;
  }
  const AC = window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
    amp = ctx.createGain();
    amp.gain.value = currentGain;
    limiter = ctx.createDynamicsCompressor();
    // Limitador de pico: acima de ~200% evita clipping e distorção dolorosa.
    limiter.threshold.value = -6;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    amp.connect(limiter);
    limiter.connect(ctx.destination);
    // Sem gesto do usuário o contexto nasce suspenso e o som fica mudo:
    // o primeiro toque em qualquer lugar da página o desperta.
    if (typeof document !== "undefined") {
      document.addEventListener(
        "pointerdown",
        () => {
          if (ctx?.state === "suspended") void ctx.resume().catch(() => undefined);
        },
        { capture: true },
      );
    }
    ctx.onstatechange = () => {
      if (ctx?.state === "running") adoptPendingMedia();
    };
    return true;
  } catch {
    ctx = null;
    amp = null;
    limiter = null;
    return false;
  }
}

/** Contexto compartilhado para fontes geradas no app; null sem suporte. */
export function sharedContext(): AudioContext | null {
  return ensureGraph() && ctx ? ctx : null;
}

function scheduledRamp(to: number) {
  targetGain = to;
  if (rampTimer) window.clearInterval(rampTimer);
  if (to === currentGain) return;
  // Rampa em degraus de 60 ms: suave, sem "pulo" audível, sem parar a reprodução.
  rampTimer = window.setInterval(() => {
    const diff = targetGain - currentGain;
    const step = Math.sign(diff) * Math.max(0.02, Math.abs(diff) * 0.25);
    if (Math.abs(diff) <= Math.abs(step)) {
      currentGain = targetGain;
      window.clearInterval(rampTimer);
      rampTimer = undefined;
    } else {
      currentGain += step;
    }
    if (amp) amp.gain.value = currentGain;
  }, 60);
}

/**
 * Conecta um elemento de mídia ao grafo amplificado.
 * Devolve false quando a fonte não pode ser processada (sem Web Audio,
 * origem cruzada sem CORS) — nesse caso ela continua tocando normalmente,
 * só sem amplificação acima de 100%.
 */
export function attachBoostableMedia(el: HTMLMediaElement): boolean {
  if (!ensureGraph() || !ctx || !amp) return false;
  // Contexto suspenso engole o som do elemento: sem gesto prévio, deixe-o no
  // caminho nativo (funciona a até 100%) e adote-o quando o contexto despertar.
  if (ctx.state !== "running") {
    pendingMedia.add(el);
    return false;
  }
  const existing = createdMap.get(el);
  if (existing) return true;
  try {
    const node = ctx.createMediaElementSource(el);
    node.connect(amp);
    sources.add(node);
    createdMap.set(el, node);
    return true;
  } catch {
    return false;
  }
}

/** Indica se o elemento já está no grafo amplificado (volume 1 + ganho do grafo). */
export function isBoostAttached(el: HTMLMediaElement): boolean {
  return createdMap.has(el);
}

/** Desconecta um elemento cujo áudio terminou (evita nós órfãos). */
export function detachBoostableMedia(el: HTMLMediaElement): void {
  pendingMedia.delete(el);
  const node = createdMap.get(el);
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    /* já removido */
  }
  sources.delete(node);
  createdMap.delete(el);
}

/**
 * Conecta um nó Web Audio gerado no app (mesmo contexto de sharedContext).
 * Devolve false se não der — o chamador então conecta ao destination normal.
 */
export function attachBoostableNode(node: AudioNode): boolean {
  if (!ensureGraph() || !amp) return false;
  try {
    node.connect(amp);
    return true;
  } catch {
    return false;
  }
}

/** Define a amplificação em percentual (100 = original, 1000 = 10x). */
export function setBoost(percent: number, muted: boolean) {
  if (muted) {
    scheduledRamp(0);
    return;
  }
  scheduledRamp(Math.min(MAX_BOOST, Math.max(0, percent)) / 100);
}
