/**
 * Ducking da trilha ambiente: enquanto a voz lê uma história, rádios,
 * sons gerados no app e o YouTube abaixam para um nível calmo e voltam
 * ao normal quando a leitura termina. A voz em si nunca é abaixada.
 */

const DUCK_LEVEL = 0.35;

let ducked = false;
const listeners = new Set<(factor: number) => void>();

export function setDucked(value: boolean) {
  if (ducked === value) return;
  ducked = value;
  const factor = getDuckFactor();
  for (const listener of listeners) {
    try {
      listener(factor);
    } catch {
      /* fonte indisponível agora: ignora */
    }
  }
}

export function getDuckFactor() {
  return ducked ? DUCK_LEVEL : 1;
}

export function registerDuckListener(listener: (factor: number) => void): () => void {
  listeners.add(listener);
  listener(getDuckFactor());
  return () => listeners.delete(listener);
}
