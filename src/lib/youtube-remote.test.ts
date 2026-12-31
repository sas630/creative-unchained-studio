import { describe, expect, it, vi } from "vitest";
import { registerYouTubeFrame, youtubeCommand } from "./youtube-remote";

describe("controle do player do YouTube", () => {
  it("envia comandos do embed para o player escondido", () => {
    const postMessage = vi.fn();
    registerYouTubeFrame({
      contentWindow: { postMessage },
    } as unknown as HTMLIFrameElement);
    youtubeCommand("setVolume", [40]);
    expect(postMessage).toHaveBeenCalledTimes(1);
    const [payload, target] = postMessage.mock.calls[0]!;
    expect(JSON.parse(payload as string)).toEqual({
      event: "command",
      func: "setVolume",
      args: [40],
    });
    expect(target).toBe("https://www.youtube.com");
    registerYouTubeFrame(null);
  });

  it("ignora comandos sem player montado, sem quebrar", () => {
    registerYouTubeFrame(null);
    expect(() => youtubeCommand("pauseVideo")).not.toThrow();
  });
});
