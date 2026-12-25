/**
 * Volume mestre do Lumen: um percentual 0–1000% que amplifica o som de cada
 * fonte (rádios, sons ambientes, voz do Google). Afeta apenas o som dentro
 * do app — nunca o volume físico do aparelho.
 *
 * Cada fonte registra um "aplicador"; ao mudar o mestre, todos são chamados
 * de imediato, incluindo o que já está tocando agora.
 */

type VolumeApplier = (factor: number) => void;

import { setBoost } from "@/lib/audio-boost";

const appliers = new Set<VolumeApplier>();
let masterFactor = 1;

export function setMasterVolume(percent: number, muted: boolean) {
  masterFactor = muted ? 0 : Math.min(1000, Math.max(0, percent)) / 100;
  // Grafo Web Audio (amplificação real acima de 100%) acompanha o mestre.
  setBoost(percent, muted);
  for (const apply of appliers) {
    try {
      apply(masterFactor);
    } catch {
      /* fonte indisponível agora: ignora */
    }
  }
}

export function getMasterFactor() {
  return masterFactor;
}

/** Registra uma fonte de áudio; devolve a função para remover o registro. */
export function registerVolumeSource(apply: VolumeApplier): () => void {
  appliers.add(apply);
  apply(masterFactor);
  return () => appliers.delete(apply);
}
