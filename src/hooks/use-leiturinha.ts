import { useEffect, useRef, useState } from "react";
import { registerVolumeSource, getMasterFactor } from "@/lib/master-volume";
import { attachBoostableNode, sharedContext } from "@/lib/audio-boost";
import { getDuckFactor, registerDuckListener } from "@/lib/audio-duck";
import { youtubeCommand } from "@/lib/youtube-remote";
import {
  AMBIENT_CHANNELS,
  ASMR_SOUNDS,
  LEITURINHA_KEY,
  NATURE_SOUNDS,
  THEME_RADIOS,
  normalizeLeiturinha,
  type LeiturinhaState,
  type SyntheticSound,
} from "@/lib/leiturinha";

let audio: HTMLAudioElement | null = null;
let offlineBound = false;

// Contexto de áudio compartilhado para os sons gerados no navegador (chuva, tempestade, ondas).
type SyntheticEngine = {
  ctx: AudioContext;
  master: GainNode;
  boosted: boolean;
  nodes: AudioNode[];
  stop: () => void;
};

let synthetic: SyntheticEngine | null = null;

function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "none";
  }
  return audio;
}

function isSyntheticId(id: string): boolean {
  return [...NATURE_SOUNDS, ...ASMR_SOUNDS].some((s) => s.id === id);
}

function noiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  return buffer;
}

function buildWaves(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = [];
  const swell = ctx.createGain();
  swell.gain.value = 0.15;
  swell.connect(master);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.12;
  lfo.connect(lfoGain).connect(swell.gain);
  lfo.start();
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, 4);
  source.loop = true;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 520;
  source.connect(lowpass).connect(swell);
  source.start();
  nodes.push(source, lowpass, swell, lfo, lfoGain);
  return nodes;
}

function buildRain(ctx: AudioContext, master: GainNode, heavy: boolean): AudioNode[] {
  const nodes: AudioNode[] = [];
  const level = ctx.createGain();
  level.gain.value = heavy ? 0.35 : 0.22;
  level.connect(master);
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, 3);
  source.loop = true;
  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = heavy ? 700 : 1400;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = heavy ? 7000 : 5200;
  source.connect(highpass).connect(lowpass).connect(level);
  source.start();
  nodes.push(source, highpass, lowpass, level);
  if (!heavy) return nodes;

  // Tempestade: trovão distante de tempos em tempos, com trovoada sintetizada.
  const thunder = (at: number) => {
    const boom = ctx.createOscillator();
    boom.type = "sine";
    const boomGain = ctx.createGain();
    const now = at;
    boom.frequency.setValueAtTime(72, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 2.4);
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.exponentialRampToValueAtTime(0.5, now + 0.14);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    boom.connect(boomGain).connect(master);
    boom.start(now);
    boom.stop(now + 3);
    const crackle = ctx.createBufferSource();
    crackle.buffer = noiseBuffer(ctx, 3);
    const crackleGain = ctx.createGain();
    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = "lowpass";
    crackleFilter.frequency.value = 320;
    crackleGain.gain.setValueAtTime(0.0001, now);
    crackleGain.gain.exponentialRampToValueAtTime(0.55, now + 0.2);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
    crackle.connect(crackleFilter).connect(crackleGain).connect(master);
    crackle.start(now);
  };
  const schedule = () => {
    const delay = 9 + Math.random() * 14;
    return window.setTimeout(() => {
      thunder(ctx.currentTime + 0.05);
      timer = window.setTimeout(schedule, (delay + 3) * 1000);
    }, delay * 1000);
  };
  let timer = window.setTimeout(schedule, 4000);
  nodes.push({
    disconnect: () => {
      window.clearTimeout(timer);
    },
  } as unknown as AudioNode);
  return nodes;
}

function buildFire(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = [];
  const crackleGain = ctx.createGain();
  crackleGain.gain.value = 0.3;
  crackleGain.connect(master);
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, 3);
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900;
  band.Q.value = 0.6;
  const shape = ctx.createOscillator();
  shape.frequency.value = 0.7;
  const shapeGain = ctx.createGain();
  shapeGain.gain.value = 0.18;
  shape.connect(shapeGain).connect(crackleGain.gain);
  shape.start();
  source.connect(band).connect(crackleGain);
  source.start();
  nodes.push(source, band, crackleGain, shape, shapeGain);
  return nodes;
}

function buildWind(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = [];
  const level = ctx.createGain();
  level.gain.value = 0.16;
  level.connect(master);
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, 4);
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 420;
  band.Q.value = 0.4;
  const sweep = ctx.createOscillator();
  sweep.frequency.value = 0.06;
  const sweepGain = ctx.createGain();
  sweepGain.gain.value = 160;
  sweep.connect(sweepGain).connect(band.frequency);
  sweep.start();
  source.connect(band).connect(level);
  source.start();
  nodes.push(source, band, level, sweep, sweepGain);
  return nodes;
}

function brownBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 2.4;
  }
  return buffer;
}

// ASMR: camada base macia + eventos espalhados no tempo, bem baixinhos.
function buildBrown(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = [];
  const level = ctx.createGain();
  level.gain.value = 0.5;
  level.connect(master);
  const source = ctx.createBufferSource();
  source.buffer = brownBuffer(ctx, 5);
  source.loop = true;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 240;
  source.connect(lowpass).connect(level);
  source.start();
  nodes.push(source, lowpass, level);
  return nodes;
}

function scheduleEvent(nodes: AudioNode[], timer: number) {
  nodes.push({ disconnect: () => window.clearTimeout(timer) } as unknown as AudioNode);
}

function buildPages(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = buildBrown(ctx, master);
  const level = nodes[nodes.length - 1] as GainNode;
  level.gain.value = 0.32;
  const flip = () => {
    const flipSource = ctx.createBufferSource();
    flipSource.buffer = noiseBuffer(ctx, 0.5);
    const flipFilter = ctx.createBiquadFilter();
    flipFilter.type = "bandpass";
    flipFilter.frequency.value = 620;
    flipFilter.Q.value = 1.4;
    const flipGain = ctx.createGain();
    const now = ctx.currentTime;
    flipGain.gain.setValueAtTime(0.0001, now);
    flipGain.gain.linearRampToValueAtTime(0.08, now + 0.12);
    flipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    flipSource.connect(flipFilter).connect(flipGain).connect(master);
    flipSource.start(now);
  };
  const schedule = () => {
    const delay = 5 + Math.random() * 8;
    return window.setTimeout(() => {
      flip();
      timer = window.setTimeout(schedule, (delay + 0.5) * 1000);
    }, delay * 1000);
  };
  let timer = window.setTimeout(schedule, 2500);
  scheduleEvent(nodes, timer);
  return nodes;
}

function buildFabric(ctx: AudioContext, master: GainNode): AudioNode[] {
  const nodes: AudioNode[] = buildBrown(ctx, master);
  const level = nodes[nodes.length - 1] as GainNode;
  level.gain.value = 0.28;
  const rustle = () => {
    const rustleSource = ctx.createBufferSource();
    rustleSource.buffer = noiseBuffer(ctx, 1);
    const rustleFilter = ctx.createBiquadFilter();
    rustleFilter.type = "lowpass";
    rustleFilter.frequency.value = 480;
    const rustleGain = ctx.createGain();
    const now = ctx.currentTime;
    rustleGain.gain.setValueAtTime(0.0001, now);
    rustleGain.gain.linearRampToValueAtTime(0.05, now + 0.5);
    rustleGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    rustleSource.connect(rustleFilter).connect(rustleGain).connect(master);
    rustleSource.start(now);
  };
  const schedule = () => {
    const delay = 4 + Math.random() * 7;
    return window.setTimeout(() => {
      rustle();
      timer = window.setTimeout(schedule, (delay + 1.5) * 1000);
    }, delay * 1000);
  };
  let timer = window.setTimeout(schedule, 2000);
  scheduleEvent(nodes, timer);
  return nodes;
}

function startSynthetic(
  kind: SyntheticSound["kind"],
  volume: number,
): SyntheticEngine | null {
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  // Contexto compartilhado com a amplificação mestre; sem ele, contexto próprio.
  const shared = sharedContext();
  const ctx = shared ?? new AudioCtor();
  const master = ctx.createGain();
  // Entrada suave: sobe até o volume pedido sem estalo.
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.setTargetAtTime(Math.max(volume / 100, 0), ctx.currentTime, 0.15);
  const boosted = shared ? attachBoostableNode(master) : false;
  if (!boosted) master.connect(ctx.destination);
  const nodes =
    kind === "waves"
      ? buildWaves(ctx, master)
      : kind === "fire"
        ? buildFire(ctx, master)
        : kind === "wind"
          ? buildWind(ctx, master)
          : kind === "brown"
            ? buildBrown(ctx, master)
            : kind === "pages"
              ? buildPages(ctx, master)
              : kind === "fabric"
                ? buildFabric(ctx, master)
                : buildRain(ctx, master, kind === "storm");
  return {
    ctx,
    master,
    boosted,
    nodes,
    stop: () => {
      // Saída suave: o som desce antes dos nós pararem, sem estalo.
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      } catch {
        // Sem rampa disponível: para direto.
      }
      window.setTimeout(() => {
        for (const node of nodes) {
          try {
            (node as AudioBufferSourceNode & OscillatorNode).stop?.();
          } catch {
            // Nó já parado: segue o fechamento.
          }
          try {
            node.disconnect();
          } catch {
            // Nó já desconectado.
          }
        }
        try {
          master.disconnect();
        } catch {
          // Já desconectado.
        }
        // Contexto próprio (sem amplificação disponível) morre com o som;
        // o compartilhado fica vivo para as próximas fontes.
        if (!shared) void ctx.close();
      }, 500);
    },
  };
}

function isSyntheticKind(kind: string): kind is SyntheticSound["kind"] {
  return ["rain", "storm", "waves", "fire", "wind", "brown", "pages", "fabric"].includes(kind);
}

let ambientVolume = 50;
// Paradas iniciadas pelo próprio app são marcadas aqui: o evento de pausa
// do navegador só vira aviso quando a parada veio de fora (ligação, outro app).
let stopping = false;
let streamGen = 0;

export function useLeiturinha() {
  const [state, setState] = useState<LeiturinhaState>(() => {
    try {
      const stored = localStorage.getItem(LEITURINHA_KEY);
      return stored ? normalizeLeiturinha(JSON.parse(stored)) : normalizeLeiturinha(null);
    } catch {
      return normalizeLeiturinha(null);
    }
  });
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const sleepFired = useRef(false);
  const youtubeActive = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(LEITURINHA_KEY, JSON.stringify(state));
    } catch {
      // Sem espaço local: a escolha vale só para esta sessão.
    }
  }, [state]);

  useEffect(() => {
    if (offlineBound) return;
    offlineBound = true;
    // Interrupção no celular (ligação, outro app): avisa em vez de calar sem
    // explicação; paradas iniciadas pelo app passam pela marca `stopping`.
    getAudio().addEventListener("pause", () => {
      if (stopping) return;
      setPlaying(false);
      setError("O som parou porque outro app usou o áudio. Toque nele de novo para retomar.");
    });
    // Internet caiu: para com aviso amigável; a leitura por voz não é afetada.
    window.addEventListener("offline", () => {
      const current = getAudio();
      const hasStream = Boolean(current.src);
      if (synthetic) {
        // Sons gerados no navegador não dependem de internet: continuam tocando.
        return;
      }
      if (hasStream && !current.paused) {
        stopping = true;
        current.pause();
        current.removeAttribute("src");
        current.load();
        setPlaying(false);
        setError("A música parou porque a internet caiu.");
      }
    });
  }, []);

  const stop = () => {
    stopping = true;
    streamGen += 1;
    if (youtubeActive.current) {
      youtubeActive.current = false;
      youtubeCommand("pauseVideo");
    }
    const current = getAudio();
    current.pause();
    current.removeAttribute("src");
    current.load();
    if (synthetic) {
      synthetic.stop();
      synthetic = null;
    }
    ambientVolume = stateRef.current.volume;
    setPlaying(false);
  };

  const play = (channelId: string, sourceIndex = 0) => {
    stop();
    stopping = false;
    ambientVolume = stateRef.current.volume;
    const generation = streamGen;
    const nature = [...NATURE_SOUNDS, ...ASMR_SOUNDS].find((s) => s.id === channelId);
    if (nature) {
      const engine = startSynthetic(nature.kind, stateRef.current.volume);
      if (!engine) {
        setError("Não consegui tocar agora. Toque novamente em alguns segundos.");
        return;
      }
      synthetic = engine;
      setError(null);
      setPlaying(true);
      return;
    }
    if (channelId === "youtube") {
      // O YouTube toca via player embutido montado no painel; aqui só registramos o estado.
      setError(null);
      setPlaying(true);
      return;
    }
    const channel =
      AMBIENT_CHANNELS.find((c) => c.id === channelId) ??
      THEME_RADIOS.find((c) => c.id === channelId);
    if (!channel) return;
    const sources = [channel.streamUrl, channel.fallbackUrl].filter(
      (url): url is string => Boolean(url),
    );
    const source = sources[sourceIndex];
    if (!source) {
      setPlaying(false);
      setError("Não consegui tocar agora. Toque novamente em alguns segundos.");
      return;
    }
    const current = getAudio();
    current.src = source;
    current.loop = true;
    const duck = getDuckFactor();
    current.volume = Math.min(1, (stateRef.current.volume / 100) * getMasterFactor() * duck);
    setError(null);
    current
      .play()
      .then(() => {
        if (generation !== streamGen) return;
        setPlaying(true);
        // Rádios de outros servidores ficam de fora do grafo amplificado:
        // sem cabeçalho CORS, roteá-las pelo grafo as silenciaria.
        startWatchdog(channelId, generation);
      })
      .catch(() => {
        if (generation !== streamGen) return;
        if (sourceIndex + 1 < sources.length) {
          play(channelId, sourceIndex + 1);
          return;
        }
        setPlaying(false);
        setError("Não consegui tocar agora. Toque novamente em alguns segundos.");
      });
  };

  // Vigia da rádio: se o fluxo engasgar (trava sem fim nem erro), troca
  // para o servidor reserva; sem reserva, avisa com mensagem amigável.
  const watchdog = (channelId: string, generation: number) => {
    const current = getAudio();
    if (generation !== streamGen) return;
    if (!current.paused && current.currentTime > 0 && current.readyState < 2) {
      stopping = true;
      current.pause();
      const channel =
        AMBIENT_CHANNELS.find((c) => c.id === channelId) ??
        THEME_RADIOS.find((c) => c.id === channelId);
      const hasFallback = Boolean(channel?.fallbackUrl);
      if (hasFallback) {
        play(channelId, 1);
        return;
      }
      setPlaying(false);
      setError("A rádio parou de responder. Toque nela de novo para retomar.");
      return;
    }
    window.setTimeout(() => watchdog(channelId, generation), 10_000);
  };
  const startWatchdog = (channelId: string, generation: number) => {
    window.setTimeout(() => watchdog(channelId, generation), 10_000);
  };

  const toggle = (channelId: string) => {
    if (playing && stateRef.current.channelId === channelId) {
      stop();
      return;
    }
    setState((prev) => ({ ...prev, channelId, ...(channelId === "youtube" ? {} : { youtubeId: prev.youtubeId }) }));
    play(channelId);
  };

  const playYouTube = (videoId: string) => {
    stop();
    stopping = false;
    youtubeActive.current = true;
    setState((prev) => ({ ...prev, channelId: "youtube", youtubeId: videoId }));
    setError(null);
    setPlaying(true);
  };

  // Timer para dormir: desliga o som sozinho nos minutos escolhidos.
  const setSleepTimer = (minutes: number) => {
    setSleepMinutes(minutes);
    setSleepRemaining(minutes * 60);
    sleepFired.current = false;
    if (!minutes) {
      setSleepRemaining(0);
      return;
    }
    if (!playing && !youtubeActive.current) return;
    setError(null);
  };

  useEffect(() => {
    if (!sleepMinutes) return;
    const interval = window.setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev <= 1) {
          if (!sleepFired.current) {
            sleepFired.current = true;
            stop();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepMinutes > 0]);

  const applyVolumes = (volume: number) => {
    const factor = getMasterFactor();
    const duck = getDuckFactor();
    getAudio().volume = Math.min(1, (volume / 100) * factor * duck);
    if (synthetic) {
      synthetic.master.gain.value = synthetic.boosted
        ? volume / 100 * duck
        : Math.min(1, (volume / 100) * factor * duck);
    }
    // YouTube acompanha o mesmo volume efetivo (0–100 na escala do embed).
    youtubeCommand("setVolume", [Math.round(Math.min(1, factor * duck) * volume)]);
  };

  const changeVolume = (volume: number) => {
    setState((prev) => ({ ...prev, volume }));
    lastSetVolume.current = volume;
    applyVolumes(volume);
  };

  // Volume mestre: multiplica o volume individual em tempo real (incluindo agora).
  const lastSetVolume = useRef(50);
  useEffect(() => {
    const apply = (factor: number) => {
      applyVolumes(lastSetVolume.current);
      void factor;
    };
    return registerVolumeSource(apply);
  }, []);

  // Ducking: a trilha abaixa enquanto a voz lê e volta quando a leitura acaba.
  useEffect(() => {
    return registerDuckListener(() => applyVolumes(lastSetVolume.current));
  }, []);

  return {
    state,
    playing,
    error,
    toggle,
    stop,
    changeVolume,
    setError,
    playYouTube,
    sleepMinutes,
    sleepRemaining,
    setSleepTimer,
  };
}
