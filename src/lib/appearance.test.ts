import { describe, expect, it } from "vitest";
import {
  activeTheme,
  carnivalDate,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  ORIGINAL_APPEARANCE,
  seasonalTheme,
  selectTheme,
  selectMode,
  selectBubbleColors,
  dimProfile,
  THEMES,
} from "./appearance";
describe("appearance preferences", () => {
  it.each(THEMES)("preserves $id and reading choices when switching light/dark", ({ id }) => {
    const original = {
      ...selectTheme(DEFAULT_APPEARANCE, id),
      comfortMode: true,
      comfortIntensity: 75,
    };
    const dark = selectMode(original, "dark");
    expect(dark).toEqual({ ...original, mode: "dark" });
    expect(normalizeAppearance(dark)).toEqual(dark);
    expect(selectMode(dark, "light")).toEqual(original);
  });
  it("prefers Y2K outside commemorative periods", () => {
    expect(activeTheme(DEFAULT_APPEARANCE, new Date(2026, 7, 4))).toBe("y2k");
  });
  it("keeps Bloody Mary available all year and respects manual choice", () => {
    expect(THEMES.some((theme) => theme.id === "bloody")).toBe(true);
    expect(activeTheme(selectTheme(DEFAULT_APPEARANCE, "bloody"), new Date(2026, 11, 25))).toBe(
      "bloody",
    );
  });
  it("restores original without automatic overrides", () => {
    expect(activeTheme(ORIGINAL_APPEARANCE, new Date(2026, 11, 25))).toBe("original");
    expect(ORIGINAL_APPEARANCE.font).toBe("original");
    expect(ORIGINAL_APPEARANCE.bubbles).toBe("original");
  });
  it("recovers invalid stored preferences", () => {
    expect(normalizeAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance({ theme: "missing", font: "missing", textSize: Infinity })).toEqual(
      DEFAULT_APPEARANCE,
    );
  });
  it("accepts the new bubble shapes and fonts in Do Seu Jeito", () => {
    const customized = normalizeAppearance({
      bubbles: "pill",
      font: "hand",
      bubbleOpacity: 35,
      bubbleColorUser: "#ABCDEF",
      bubbleColorAssistant: "#123456",
      customBackground: "data:image/png;base64,abc",
    });
    expect(customized.bubbles).toBe("pill");
    expect(customized.font).toBe("hand");
    expect(customized.bubbleOpacity).toBe(35);
    expect(customized.bubbleColorUser).toBe("#abcdef");
    expect(customized.bubbleColorAssistant).toBe("#123456");
    expect(customized.customBackground).toBe("data:image/png;base64,abc");
  });
  it("rejects invalid custom backgrounds, colors and out-of-range opacity", () => {
    const rejected = normalizeAppearance({
      customBackground: "javascript:alert(1)",
      bubbleColorUser: "red",
      bubbleColorAssistant: "#fff",
      bubbleOpacity: 5,
    });
    expect(rejected.customBackground).toBeNull();
    expect(rejected.bubbleColorUser).toBeNull();
    expect(rejected.bubbleColorAssistant).toBeNull();
    expect(rejected.bubbleOpacity).toBe(10);
  });
  it("clamps bubble transparency to the readable range and resets colors per side", () => {
    expect(normalizeAppearance({ bubbleOpacity: 999 }).bubbleOpacity).toBe(100);
    const prefs = normalizeAppearance({
      bubbleColorUser: "#aa0000",
      bubbleColorAssistant: "#00aa00",
    });
    expect(selectBubbleColors(prefs, null, "#0000bb").bubbleColorUser).toBeNull();
    expect(selectBubbleColors(prefs, null, "#0000bb").bubbleColorAssistant).toBe("#0000bb");
  });
  it("activates Christmas during December", () => {
    expect(seasonalTheme(new Date(2026, 11, 1))).toBe("christmas");
    expect(seasonalTheme(new Date(2026, 11, 31))).toBe("christmas");
    expect(seasonalTheme(new Date(2027, 0, 1))).toBe(null);
  });
  it("activates Halloween from October 24 through 31", () => {
    expect(seasonalTheme(new Date(2026, 9, 23))).toBe(null);
    expect(seasonalTheme(new Date(2026, 9, 24))).toBe("bloody");
    expect(seasonalTheme(new Date(2026, 9, 31))).toBe("bloody");
    expect(seasonalTheme(new Date(2026, 10, 1))).toBe(null);
  });
  it("activates Festa Junina during June", () => {
    expect(seasonalTheme(new Date(2026, 5, 1))).toBe("june");
    expect(seasonalTheme(new Date(2026, 5, 30))).toBe("june");
    expect(seasonalTheme(new Date(2026, 6, 1))).toBe(null);
  });
  it("calculates moving Carnival dates and the Saturday–Wednesday window", () => {
    expect(carnivalDate(2026).getDate()).toBe(17);
    expect(carnivalDate(2026).getMonth()).toBe(1);
    expect(carnivalDate(2027).getDate()).toBe(9);
    expect(seasonalTheme(new Date(2026, 1, 13))).toBe(null);
    expect(seasonalTheme(new Date(2026, 1, 14))).toBe("carnival");
    expect(seasonalTheme(new Date(2026, 1, 18))).toBe("carnival");
    expect(seasonalTheme(new Date(2026, 1, 19))).toBe(null);
  });
  it("adapts the dim veil to the active look", () => {
    expect(dimProfile({ midnightMode: true, customBackground: null, mode: "dark" })).toBe("midnight");
    expect(dimProfile({ midnightMode: false, customBackground: "data:image/png;base64,abc", mode: "light" })).toBe("custom");
    expect(dimProfile({ midnightMode: false, customBackground: null, mode: "light" })).toBe("light");
    expect(dimProfile({ midnightMode: false, customBackground: null, mode: "dark" })).toBe("dark");
  });
  it("clamps master volume to the amplification range and keeps mute separate", () => {
    expect(normalizeAppearance({ masterVolume: 5000 }).masterVolume).toBe(1000);
    expect(normalizeAppearance({ masterVolume: -5 }).masterVolume).toBe(0);
    const boosted = normalizeAppearance({ masterVolume: 750, masterMuted: false });
    expect(boosted.masterVolume).toBe(750);
    expect(boosted.masterMuted).toBe(false);
  });
});
