import { describe, expect, it } from "vitest";
import { THEMES } from "./appearance";
import {
  AMBIENT_CHANNELS,
  DEFAULT_LEITURINHA,
  NATURE_SOUNDS,
  THEME_RADIOS,
  THEME_RADIO_BY_THEME,
  findAllSounds,
  normalizeLeiturinha,
} from "./leiturinha";

describe("leiturinha", () => {
  it("offers varied calm channels with unique ids and direct stream links", () => {
    expect(AMBIENT_CHANNELS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(AMBIENT_CHANNELS.map((c) => c.id)).size).toBe(AMBIENT_CHANNELS.length);
    for (const channel of AMBIENT_CHANNELS) {
      expect(channel.streamUrl).toMatch(/^https:\/\/ice\d\.somafm\.com\//);
      expect(channel.name.length).toBeGreaterThan(0);
      expect(channel.description.length).toBeGreaterThan(0);
    }
  });

  it("gives every vibe its own dedicated track", () => {
    const themeIds = THEMES.map((theme) => theme.id);
    expect(new Set(Object.keys(THEME_RADIO_BY_THEME)).size).toBe(themeIds.length);
    for (const theme of themeIds) {
      const radioId = THEME_RADIO_BY_THEME[theme];
      const known =
        THEME_RADIOS.some((c) => c.id === radioId) ||
        AMBIENT_CHANNELS.some((c) => c.id === radioId) ||
        NATURE_SOUNDS.some((s) => s.id === radioId);
      expect(known).toBe(true);
    }
  });

  it("includes rain, storm, sea, fire and wind sounds that work offline", () => {
    expect(NATURE_SOUNDS.map((s) => s.id)).toEqual([
      "chuva",
      "tempestade",
      "ondas",
      "lareira",
      "vento",
    ]);
  });

  it("keeps every sound id unique across all lists", () => {
    const all = findAllSounds();
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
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
      youtubeId: null,
    });
    expect(normalizeLeiturinha({ channelId: "lush", volume: 150 })).toEqual({
      channelId: "lush",
      volume: 100,
      youtubeId: null,
    });
    expect(normalizeLeiturinha({ channelId: "chuva", volume: 80 })).toEqual({
      channelId: "chuva",
      volume: 80,
      youtubeId: null,
    });
  });

  it("accepts a saved YouTube link and rejects invalid ones", () => {
    expect(
      normalizeLeiturinha({ channelId: null, volume: 40, youtubeId: "dQw4w9WgXcQ" }),
    ).toEqual({ channelId: null, volume: 40, youtubeId: "dQw4w9WgXcQ" });
    expect(normalizeLeiturinha({ channelId: null, volume: 40, youtubeId: "javascript:alert(1)" }).youtubeId).toBeNull();
  });
});
