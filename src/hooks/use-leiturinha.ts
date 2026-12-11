import { useEffect, useRef, useState } from "react";
import {
  AMBIENT_CHANNELS,
  LEITURINHA_KEY,
  NATURE_SOUNDS,
  THEME_RADIOS,
  normalizeLeiturinha,
  type LeiturinhaState,
} from "@/lib/leiturinha";

let audio: HTMLAudioElement | null = null;
let offlineBound = false;

// Contexto de áudio compartilhado para os sons gerados no navegador (chuva, tempestade, ondas).
type SyntheticEngine = {
  ctx: AudioContext;
  master: GainNode;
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
  return NATURE_SOUNDS.some((s) => s.id === id);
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

function startSynthetic(kind: "rain" | "storm" | "waves" | "fire" | "wind", volume: number): SyntheticEngine | null {
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  const ctx = new AudioCtor();
  const master = ctx.createGain();
  master.gain.value = volume / 100;
  master.connect(ctx.destination);
  const nodes =
    kind === "waves"
      ? buildWaves(ctx, master)
      : kind === "fire"
        ? buildFire(ctx, master)
        : kind === "wind"
          ? buildWind(ctx, master)
          : buildRain(ctx, master, kind === "storm");
  return {
    ctx,
    master,
    nodes,
    stop: () => {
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
      void ctx.close();
    },
  };
}

let ambientVolume = 50;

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
    // Internet caiu: para com aviso amigável; a leitura por voz não é afetada.
    window.addEventListener("offline", () => {
      const current = getAudio();
      const hasStream = Boolean(current.src);
      if (synthetic) {
        // Sons gerados no navegador não dependem de internet: continuam tocando.
        return;
      }
      if (hasStream && !current.paused) {
        current.pause();
        current.removeAttribute("src");
        current.load();
        setPlaying(false);
        setError("A música parou porque a internet caiu.");
      }
    });
  }, []);

  const stop = () => {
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
    ambientVolume = stateRef.current.volume;
    const nature = NATURE_SOUNDS.find((s) => s.id === channelId);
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
    current.volume = stateRef.current.volume / 100;
    current.loop = true;
    setError(null);
    current
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        if (sourceIndex + 1 < sources.length) {
          play(channelId, sourceIndex + 1);
          return;
        }
        setPlaying(false);
        setError("Não consegui tocar agora. Toque novamente em alguns segundos.");
      });
  };

  const toggle = (channelId: string) => {
    if (playing && stateRef.current.channelId === channelId) {
      stop();
      return;
    }
    setState((prev) => ({ ...prev, channelId }));
    play(channelId);
  };

  const changeVolume = (volume: number) => {
    setState((prev) => ({ ...prev, volume }));
    getAudio().volume = volume / 100;
    if (synthetic) synthetic.master.gain.value = volume / 100;
  };

  return { state, playing, error, toggle, stop, changeVolume, setError };
}
