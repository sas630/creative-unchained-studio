import { describe, expect, it } from "vitest";
import { ESTETICA_BASE, THEMES, isEsteticaTheme, type ThemeId } from "./appearance";
import { getThemeScenes, getThemeWallpaperUrl, THEME_WALLPAPERS } from "./theme-wallpapers";
import { AESTHETIC_WALLPAPERS } from "./aesthetic-wallpapers";

describe("estetica theme duplicates", () => {
  it("every base vibe has an estetica twin whose anime scenes come first", () => {
    for (const [twin, base] of Object.entries(ESTETICA_BASE) as [ThemeId, ThemeId][]) {
      expect(THEMES.some((t) => t.id === twin)).toBe(true);
      expect(THEMES.some((t) => t.id === base)).toBe(true);
      expect(AESTHETIC_WALLPAPERS[twin]).toBeDefined();
      const scenes = THEME_WALLPAPERS[twin].scenes;
      // Padrão = a cena de anime do próprio gêmeo no catálogo, com os desenhos
      // próprios guardados no fim.
      expect(scenes[0]?.scene).toBe(AESTHETIC_WALLPAPERS[twin]?.scenes[0]?.scene);
      const artScenes = scenes.filter((s) => s.image?.startsWith("/scenes/"));
      expect(artScenes.length).toBeGreaterThanOrEqual(1);
      expect(artScenes.at(-1)?.image).toMatch(/^\/scenes\/.+\.svg$/);
    }
  });

  it("new aesthetics do not repeat their anime scene", () => {
    const sceneIds = Object.values(AESTHETIC_WALLPAPERS).map((set) => set.scenes[0]?.scene);
    expect(new Set(sceneIds).size).toBe(sceneIds.length);
  });

  it("estetica twins open with their base vibe's anime scene", () => {
    for (const theme of THEMES) {
      const url = getThemeWallpaperUrl(theme.id, "original");
      if (isEsteticaTheme(theme.id)) {
        expect(THEME_WALLPAPERS[theme.id].scenes[0]?.scene).toBe(
          AESTHETIC_WALLPAPERS[theme.id]?.scenes[0]?.scene,
        );
      } else if (theme.id === "coffee-collage") {
        expect(url).toMatch(/^\/[^\s]+\.jpg$/);
      }
    }
  });
});
