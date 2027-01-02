import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  isBrazilianVoice,
  readingText,
  splitSpeech,
  splitSentences,
  voiceStyleDirective,
  type VoiceOptions,
} from "@/lib/voice-options";
import { speechAction, VoiceCache, VoiceKeyRotation, VoiceSession } from "@/lib/voice-session";
import { getMasterFactor, registerVolumeSource } from "@/lib/master-volume";
import { setDucked } from "@/lib/audio-duck";
import { attachBoostableMedia, detachBoostableMedia, isBoostAttached } from "@/lib/audio-boost";

export type SpeechState = {
  id: string | null;
  phase: "idle" | "loading" | "playing" | "paused";
  chunk: number;
  total: number;
  source: "google" | "device";
};
const IDLE: SpeechState = { id: null, phase: "idle", chunk: 0, total: 0, source: "google" };

class QuotaError extends Error {}

export function useSpeech(keys: string, options: VoiceOptions) {
  const [state, setState] = useState<SpeechState>(IDLE);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const session = useRef(new VoiceSession());
  const cache = useRef(new VoiceCache());
  const keyRotation = useRef(new VoiceKeyRotation());
  const release = useRef<(() => void) | null>(null);
  // Android/Chrome: speechSynthesis.pause() congela a fila e nunca dispara onend.
  // Em vez disso, cancelamos a fala e guardamos a frase para retomar depois.
  const sentencesList = useRef<string[]>([]);
  const sentenceIndex = useRef(0);
  const resumeDevice = useRef<((index: number) => boolean) | null>(null);
  // Navegação por trechos: os trechos da mensagem atual e a função que retoma
  // de um deles, para os botões voltar/avançar funcionarem nas duas fontes de voz.
  const chunksList = useRef<string[]>([]);
  // Ponto de retomada da fala do Google: ao retomar, o loop de trechos pula os anteriores.
  const resumeAtChunk = useRef(0);
  // Próximo trecho já carregado e pronto para tocar: a emenda entre blocos
  // fica sem vão porque o play() não espera rede nem decodificação.
  const nextAudioRef = useRef<HTMLAudioElement | null>(null);
  const chunksRaw = useRef<string | null>(null);
  const chunksOverride = useRef<VoiceOptions["reading"] | undefined>(undefined);
  const stop = useCallback(() => {
    session.current.cancel();
    release.current?.();
    release.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    nextAudioRef.current = null;
    window.speechSynthesis?.cancel();
    sentencesList.current = [];
    sentenceIndex.current = 0;
    resumeDevice.current = null;
    chunksList.current = [];
    resumeAtChunk.current = 0;
    chunksRaw.current = null;
    chunksOverride.current = undefined;
    setDucked(false);
    setState(IDLE);
  }, []);
  useEffect(() => {
    stop();
    return stop;
  }, [options, stop]);
  useEffect(() => {
    keyRotation.current.reset();
    stop();
  }, [keys, stop]);
  // Volume mestre em tempo real: também no áudio que já está tocando.
  useEffect(() => {
    return registerVolumeSource((factor) => {
      const audio = audioRef.current;
      if (!audio) return;
      // No grafo amplificado, o elemento fica em 100% e o ganho mestre é quem amplifica.
      audio.volume = isBoostAttached(audio) ? 1 : Math.min(1, factor);
    });
  }, []);

  async function speak(id: string, raw: string, override?: VoiceOptions["reading"]) {
    stop();
    const text = readingText(raw, override ?? options.reading);
    if (!text) {
      toast.message("Esta mensagem não tem falas entre aspas para ouvir.");
      return;
    }
    const ticket = session.current.start();
    // Trilha do Leiturinha abaixa enquanto a voz lê (e volta no fim/parada).
    setDucked(true);
    const spoken = text;
    // Contexto = mensagem inteira (emoção); fala = só o que será lido.
    const contextText = readingText(raw, "full");
    const hasContext = contextText !== text;
    const chunks = splitSpeech(text);
    chunksList.current = chunks;
    chunksRaw.current = raw;
    chunksOverride.current = override;

    function pickDeviceVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
      const all = synth.getVoices();
      if (!all.length) return null;
      const pt = all.filter((voice) => isBrazilianVoice(voice.lang));
      const portuguese = pt.length ? pt : all.filter((voice) => /^pt/i.test(voice.lang));
      // Sem voz portuguesa, qualquer voz do aparelho é melhor que não falar.
      const pool = portuguese.length ? portuguese : all;
      return pool.find((voice) => voice.voiceURI === options.deviceVoice) ?? pool[0] ?? null;
    }

    function playDeviceSentence(index: number, id: string, attempt = 0): boolean {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === "undefined") return false;
      if (index >= sentencesList.current.length) {
        setState(IDLE);
        return true;
      }
      if (!ticket.current()) return false;
      sentenceIndex.current = index;
      const voice = pickDeviceVoice(synth);
      const utterance = new SpeechSynthesisUtterance(sentencesList.current[index] ?? "");
      // Sem voz instalada, o lang guia o motor para pt-BR em vez de desistir.
      utterance.lang = voice?.lang ?? "pt-BR";
      if (voice) utterance.voice = voice;
      utterance.rate = options.rate;
      utterance.pitch = options.pitch;
      // A voz do aparelho não passa pelo grafo amplificado: o máximo válido é 100%.
      utterance.volume = Math.min(1, getMasterFactor());
      let watchdog = 0;
      const clearWatchdog = () => window.clearTimeout(watchdog);
      utterance.onend = () => {
        clearWatchdog();
        if (!ticket.current()) return;
        playDeviceSentence(index + 1, id);
      };
      utterance.onerror = (event) => {
        const reason = typeof (event as SpeechSynthesisErrorEvent).error === "string"
          ? (event as SpeechSynthesisErrorEvent).error
          : "";
        // "canceled"/"interrupted" acontecem na nossa própria pausa ou troca de frase;
        // não são falhas. Alguns navegadores (Chrome/Android) também falham a primeira
        // fala logo após um cancel(): tentar de novo resolve.
        if (reason === "canceled" || reason === "interrupted") return;
        clearWatchdog();
        if (!ticket.current()) return;
        if (attempt < 2) {
          window.setTimeout(() => {
            if (!ticket.current()) return;
            if (synth.speaking || synth.pending) synth.cancel();
            playDeviceSentence(index, id, attempt + 1);
          }, 180);
          return;
        }
        setState(IDLE);
        toast.error("A voz do aparelho não conseguiu reproduzir.");
      };
      // Alguns navegadores (aba em segundo plano, Samsung Internet) nunca disparam
      // onend: o cronômetro de segurança avança para a próxima frase sozinho.
      watchdog = window.setTimeout(() => {
        if (!ticket.current()) return;
        if (synth.speaking || synth.pending) synth.cancel();
        playDeviceSentence(index + 1, id);
      }, Math.max(8000, ((sentencesList.current[index]?.length ?? 0) * 120) / options.rate));
      setState({
        id,
        phase: "playing",
        chunk: index + 1,
        total: sentencesList.current.length,
        source: "device",
      });
      // cancel() + speak() na mesma batida faz o Chrome engolir a fala nova:
      // só cancele quando algo realmente estiver na fila.
      if (synth.speaking || synth.pending) synth.cancel();
      synth.speak(utterance);
      return true;
    }

    async function device(remaining: string): Promise<boolean> {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === "undefined") return false;
      sentencesList.current = splitSentences(remaining);
      resumeDevice.current = (index: number) => playDeviceSentence(index, id);
      // Fale já dentro do toque: iOS/Safari só permite a primeira fala no gesto do
      // usuário. As vozes terminam de carregar para as frases seguintes.
      return playDeviceSentence(0, id);
    }

    if (options.mode === "device" || !keys.trim()) {
      if (await device(text)) {
        setDucked(false);
        return;
      }
      if (!keys.trim()) {
        toast.error("Este navegador não tem voz de leitura. Adicione uma chave do Google em Ajustes.");
        return;
      }
      // Preview embutido (Lovable), Brave e alguns navegadores não têm motor de voz:
      // em vez de falhar, use a voz do Google, que toca em qualquer navegador.
      toast.message("Este navegador não tem voz própria. Usando a voz do Google.");
    }

    // Aproximação: os trechos grandes da fala do Google contêm várias frases.
    // Ao navegar por trechos, a frase inicial do trecho escolhido vira o ponto de retomada.
    function deviceIndexForChunk(chunkIndex: number): number {
      if (chunkIndex <= 0) return 0;
      let seen = 0;
      for (let i = 0; i < chunkIndex && i < chunks.length; i += 1) {
        seen += splitSentences(chunks[i] ?? "").length;
      }
      return Math.min(seen, Math.max(0, sentencesList.current.length - 1));
    }

    async function loadChunk(chunk: string, offset = 0): Promise<Blob> {
      const cacheKey = JSON.stringify([options.voice, options.voiceStyle, chunk]);
      const cached = cache.current.get(cacheKey);
      if (cached) return cached;
      const count = new Set(keys.split(/[\s,;]+/).filter(Boolean)).size;
      const keyPositions = keyRotation.current.select(count, offset);
      if (!keyPositions.length) {
        // Chaves em quarentena longa = cota diária: voz do aparelho já, sem esperar o prazo.
        throw new QuotaError();
      }
      // AbortSignal.any/timeout não existem em navegadores mais antigos.
      const controller = new AbortController();
      const abort = () => controller.abort();
      ticket.signal.addEventListener("abort", abort, { once: true });
      const timer = window.setTimeout(abort, 28_000);
      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: chunk,
            keys,
            voice: options.voice,
            voiceStyle: voiceStyleDirective(options.voiceStyle),
            keyPositions,
            ...(hasContext ? { context: contextText.slice(0, 4000) } : {}),
          }),
          signal: controller.signal,
        });
        if (!ticket.current()) {
          await response.body?.cancel();
          throw new Error("Cancelado");
        }
        const failures = (response.headers.get("X-TTS-Failed-Indices") ?? "")
          .split(",")
          .filter(Boolean)
          .map(Number);
        keyRotation.current.failed(failures);
        if (!response.ok) {
          await response.body?.cancel();
          // 424 com todas as chaves marcadas = cota diária do Google esgotada.
          const exhausted = response.status === 424 && keyRotation.current.quarantined() >= count;
          if (exhausted) keyRotation.current.exhaust(keyPositions);
          throw exhausted ? new QuotaError() : new Error("Google indisponível");
        }
        const blob = await response.blob();
        if (!ticket.current()) throw new Error("Cancelado");
        const selected = response.headers.get("X-TTS-Key-Index");
        if (selected !== null) keyRotation.current.succeeded(Number(selected));
        cache.current.put(cacheKey, blob);
        return blob;
      } finally {
        ticket.signal.removeEventListener("abort", abort);
        window.clearTimeout(timer);
      }
    }
    const startFrom = resumeAtChunk.current;
    // Only one generation in flight; prepare the next bounded block while this one plays.
    let prepared: Promise<Blob | null> | null = null;

    for (let index = startFrom; index < chunks.length; index++) {
      const chunk = chunks[index];
      if (!chunk || !ticket.current()) return;
      setState({ id, phase: "loading", chunk: index + 1, total: chunks.length, source: "google" });
      try {
        // Se o trecho preparado em segundo plano falhar, tenta gerar agora antes de desistir.
        const blob = prepared ? (await prepared) ?? (await loadChunk(chunk)) : await loadChunk(chunk);
        prepared = null;
        if (!ticket.current()) return;
        // Reaproveita o áudio do próximo trecho já carregado, quando é este bloco.
        const audio = nextAudioRef.current ?? new Audio(URL.createObjectURL(blob));
        nextAudioRef.current = null;
        audio.playbackRate = options.rate;
        // Blob de mesma origem: entra no grafo amplificado (acima de 100% de verdade).
        audio.volume = attachBoostableMedia(audio) ? 1 : Math.min(1, getMasterFactor());
        audioRef.current = audio;
        const finished = new Promise<boolean>((resolve, reject) => {
          let released = false;
          const url = audio.src;
          const cleanup = () => {
            if (released) return;
            released = true;
            audio.onended = null;
            audio.onerror = null;
            detachBoostableMedia(audio);
            if (url.startsWith("blob:")) URL.revokeObjectURL(url);
          };
          release.current = () => {
            cleanup();
            resolve(false);
          };
          audio.onended = () => {
            cleanup();
            resolve(true);
          };
          audio.onerror = () => {
            cleanup();
            reject(new Error("Não foi possível tocar o áudio."));
          };
        });
        // Attach rejection before play() so browser media failures cannot become unhandled.
        const completion = finished.catch(() => false);
        await audio.play();
        if (!ticket.current()) return;
        setState({
          id,
          phase: "playing",
          chunk: index + 1,
          total: chunks.length,
          source: "google",
        });
        const next = chunks[index + 1];
        if (next && ticket.current()) {
          prepared = loadChunk(next).catch(() => null);
          // Já deixa o próximo áudio decodificado e pronto: emenda sem vão.
          void prepared.then((blob) => {
            if (!blob || !ticket.current()) return;
            const ready = new Audio(URL.createObjectURL(blob));
            ready.playbackRate = options.rate;
            ready.load();
            nextAudioRef.current = ready;
          });
        }
        resumeAtChunk.current = index + 1;
        if (!(await completion)) {
          if (ticket.current()) {
            stop();
            toast.error("Não foi possível tocar o áudio.");
          }
          return;
        }
        release.current = null;
        audioRef.current = null;
      } catch (e) {
        if (!ticket.current()) return;
        release.current?.();
        release.current = null;
        audioRef.current?.pause();
        audioRef.current = null;
        nextAudioRef.current = null;
        setDucked(false);
        const quotaError = e instanceof QuotaError;
        if (await device(chunks.slice(index).join(" "))) {
          toast.message(
            quotaError
              ? "As chaves do Google esgotaram a cota de hoje. Usando a voz do aparelho — as vozes do Google recarregam por volta de meia-noite, horário do Pacífico."
              : "Usando a voz pt-BR do aparelho; Google indisponível.",
          );
        } else {
          setState(IDLE);
          toast.error("A voz do Google demorou ou falhou. Tente novamente.");
        }
        return;
      }
    }
    if (ticket.current()) {
      setDucked(false);
      setState(IDLE);
    }
  }

  function togglePause() {
    if (state.phase === "loading") {
      stop();
      return;
    }
    if (state.phase === "paused") {
      if (state.source === "device") {
        // Recomeça da frase pendente; evita o pause() nativo que trava no Android.
        // O pequeno atraso depois do cancel() impede o Chrome de engolir a fala nova.
        window.setTimeout(() => {
          if (!resumeDevice.current?.(sentenceIndex.current)) setState(IDLE);
        }, 180);
        return;
      }
      const audio = audioRef.current;
      if (!audio) {
        setState(IDLE);
        return;
      }
      void audio.play().catch(() => {
        stop();
        toast.error("Não foi possível retomar o áudio.");
      });
      setState((current) => ({ ...current, phase: "playing" }));
    } else if (state.phase === "playing") {
      if (state.source === "device") {
        // Cancela em vez de pause(): a frase atual volta a ser falada ao retomar.
        window.speechSynthesis?.cancel();
      } else if (audioRef.current) {
        audioRef.current.pause();
      } else {
        setState(IDLE);
        return;
      }
      setState((current) => ({ ...current, phase: "paused" }));
    }
  }
  function activate(id: string, raw: string) {
    const action = speechAction(state.id === id, state.phase);
    if (action === "start") void speak(id, raw);
    else if (action === "cancel") stop();
    else togglePause();
  }
  function skipToChunk(delta: number) {
    if (!chunksList.current.length || !state.id) return;
    const current = state.phase === "playing" || state.phase === "paused" ? Math.max(0, state.chunk - 1) : 0;
    const target = Math.min(Math.max(0, current + delta), chunksList.current.length - 1);
    if (state.source === "device") {
      // Voz do aparelho: retoma direto da frase correspondente ao trecho.
      let seen = 0;
      for (let i = 0; i < target; i += 1) seen += splitSentences(chunksList.current[i] ?? "").length;
      resumeDevice.current?.(seen);
      setState((c) => ({ ...c, phase: "playing", chunk: target + 1, total: chunksList.current.length }));
      return;
    }
    // Voz Google: recomeça a fala a partir do trecho (o cache evita regerar o que já saiu).
    session.current.cancel();
    release.current?.();
    release.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    resumeAtChunk.current = target;
    void speak(state.id, chunksRaw.current ?? "", chunksOverride.current);
  }
  return { state, audioRef, speak, stop, togglePause, activate, skipToChunk };
}
