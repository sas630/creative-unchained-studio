import { describe, expect, it } from "vitest";
import { AMBIENT_CHANNELS, DEFAULT_LEITURINHA, normalizeLeiturinha } from "./leiturinha";

describe("leiturinha", () => {
  it("offers varied calm channels with unique ids and direct stream links", () => {
    expect(AMBIENT_CHANNELS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(AMBIENT_CHANNELS.map((c) => c.id)).size).toBe(AMBIENT_CHANNELS.length);
    for (const channel of AMBIENT_CHANNELS) {
      expect(channel.streamUrl).toMatch(/^https:\/\//);
      expect(channel.name.length).toBeGreaterThan(0);
      expect(channel.description.length).toBeGreaterThan(0);
    }
  });
  it("never starts with a channel selected, so nothing plays on app open", () => {
    expect(DEFAULT_LEITURINHA.channelId).toBeNull();
    expect(normalizeLeiturinha(null).channelId).toBeNull();
  });
  it("recovers invalid stored state and clamps volume", () => {
    expect(normalizeLeiturinha("lixo")).toEqual(DEFAULT_LEITURINHA);
    expect(normalizeLeiturinha({ channelId: "missing", volume: -10 })).toEqual({
      channelId: null,
      volume: 0,
    });
    expect(normalizeLeiturinha({ channelId: "lush", volume: 150 })).toEqual({
      channelId: "lush",
      volume: 100,
    });
  });
});
