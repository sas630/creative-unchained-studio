/**
 * Volume mestre do Lumen: um fator 0–1 que multiplica o volume de cada fonte
 * de áudio (rádios, sons ambientes, voz do Google, voz do aparelho).
 * Afeta apenas o som dentro do app — nunca o volume físico do aparelho.
 *
 * Cada fonte registra um "aplicador"; ao mudar o mestre, todos são chamados
 * de imediato, incluindo o que já está tocando agora.
 */

type VolumeApplier = (factor: number) => void;

const appliers = new Set<VolumeApplier>();
let masterFactor = 1;

export function setMasterVolume(percent: number, muted: boolean) {
  masterFactor = muted ? 0 : Math.min(100, Math.max(0, percent)) / 100;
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
