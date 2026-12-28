import { describe, expect, it } from "vitest";
import { ESTETICA_BASE, THEMES, isEsteticaTheme, type ThemeId } from "./appearance";
import { getThemeScenes, getThemeWallpaperUrl, THEME_WALLPAPERS } from "./theme-wallpapers";
import { AESTHETIC_WALLPAPERS } from "./aesthetic-wallpapers";

describe("estetica theme duplicates", () => {
  it("every base vibe has an estetica twin with its own wallpaper scene", () => {
    for (const [twin, base] of Object.entries(ESTETICA_BASE) as [ThemeId, ThemeId][]) {
      expect(THEMES.some((t) => t.id === twin)).toBe(true);
      expect(THEMES.some((t) => t.id === base)).toBe(true);
      expect(THEME_WALLPAPERS[twin].scenes[0]?.scene).toMatch(/^bg-\d+$/);
      expect(THEME_WALLPAPERS[twin].scenes[0]?.scene).not.toBe(
        getThemeScenes(base)[0]?.scene,
      );
    }
  });

  it("new aesthetics do not repeat their anime scene", () => {
    const sceneIds = Object.values(AESTHETIC_WALLPAPERS).map((set) => set.scenes[0]?.scene);
    expect(new Set(sceneIds).size).toBe(sceneIds.length);
  });

  it("estetica twins use their own anime scene", () => {
    for (const theme of THEMES) {
      const url = getThemeWallpaperUrl(theme.id, "original");
      if (isEsteticaTheme(theme.id)) {
        expect(url).toMatch(/^https:\/\/anibg\.com\/i\/s\/bg-\d+\/(day|sunset|night)-1920\.jpg$/);
      } else if (theme.id === "coffee-collage") {
        expect(url).toMatch(/^\/[^\s]+\.jpg$/);
      }
    }
  });
});
