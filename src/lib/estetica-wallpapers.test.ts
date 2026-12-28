import { describe, expect, it } from "vitest";
import { ESTETICA_BASE, THEMES, isEsteticaTheme, type ThemeId } from "./appearance";
import { getThemeScenes, getThemeWallpaperUrl, THEME_WALLPAPERS } from "./theme-wallpapers";

const ESTETICA_IDS = Object.keys(ESTETICA_BASE) as ThemeId[];

describe("estetica theme duplicates", () => {
  it("every base vibe has an estetica twin with its own wallpaper scene", () => {
    for (const [twin, base] of Object.entries(ESTETICA_BASE) as [ThemeId, ThemeId][]) {
      expect(THEMES.some((t) => t.id === twin)).toBe(true);
      expect(THEMES.some((t) => t.id === base)).toBe(true);
      expect(THEME_WALLPAPERS[twin].scenes[0]?.image).toMatch(/^https:\/\/images\.pexels\.com\/photos\//);
      expect(getThemeScenes(twin)[0]?.image).not.toBe(
        getThemeScenes(base)[0]?.image,
      );
    }
  });

  it("estetica twins use their own high-quality photo scene", () => {
    for (const theme of THEMES) {
      const url = getThemeWallpaperUrl(theme.id, "original");
      if (isEsteticaTheme(theme.id)) {
        expect(url).toMatch(/^https:\/\/images\.pexels\.com\/photos\//);
      } else if (theme.id === "coffee-collage") {
        expect(url).toMatch(/^\/[^\s]+\.jpg$/);
      }
    }
  });
});
