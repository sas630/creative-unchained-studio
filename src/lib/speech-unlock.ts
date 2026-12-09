let primed = false;

/**
 * iOS/Safari só permite speechSynthesis depois de um toque do usuário, e o
 * Chrome só lista vozes após a primeira interação. Um "aquecimento" silencioso
 * dentro do gesto desbloqueia as falas que acontecem fora dele (fallback do
 * Google, retomada de pausa).
 */
export function primeSpeech() {
  if (primed) return;
  primed = true;
  try {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    const warm = new SpeechSynthesisUtterance(".");
    warm.volume = 0;
    synth.speak(warm);
  } catch { /* fala normal ainda funciona em navegadores sem bloqueio */ }
}

/** Escuta o primeiro toque do usuário em qualquer lugar do app. */
export function installSpeechUnlock() {
  if (typeof window === "undefined") return () => {};
  const events = ["pointerdown", "touchstart", "keydown"] as const;
  const handler = () => {
    primeSpeech();
    events.forEach((event) => window.removeEventListener(event, handler));
  };
  events.forEach((event) => window.addEventListener(event, handler, { once: true, passive: true }));
  return () => events.forEach((event) => window.removeEventListener(event, handler));
}
