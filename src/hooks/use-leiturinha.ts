import { useEffect, useRef, useState } from "react";
import {
  AMBIENT_CHANNELS,
  LEITURINHA_KEY,
  normalizeLeiturinha,
  type LeiturinhaState,
} from "@/lib/leiturinha";

let audio: HTMLAudioElement | null = null;
let offlineBound = false;

function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "none";
  }
  return audio;
}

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
      if (!current.paused) {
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
    setPlaying(false);
  };

  const play = (channelId: string, sourceIndex = 0) => {
    const channel = AMBIENT_CHANNELS.find((c) => c.id === channelId);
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
  };

  return { state, playing, error, toggle, stop, changeVolume, setError };
}
