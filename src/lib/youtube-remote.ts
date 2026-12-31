/**
 * Controle do player escondido do YouTube: os mesmos controles do Lumen
 * (volume mestre, mudo, trilha mais baixa durante a leitura) chegam ao
 * player pelos comandos do embed — sem scripts extras.
 */

export const YT_VOLUME_REFRESH_EVENT = "lumen-youtube-volume";

let frame: HTMLIFrameElement | null = null;

export function registerYouTubeFrame(el: HTMLIFrameElement | null) {
  frame = el;
}

export function youtubeCommand(func: string, args: Array<number | string> = []) {
  const win = frame?.contentWindow;
  if (!win) return;
  try {
    win.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube.com");
  } catch {
    // Player ainda não responde: segue sem quebrar.
  }
}
