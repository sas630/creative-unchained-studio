import { describe, expect, it } from "vitest";
import { THEMES } from "./appearance";
import { getThemeScenes, getThemeWallpaperInfo, getThemeWallpaperUrl, THEME_WALLPAPERS } from "./theme-wallpapers";

describe("anime theme wallpapers", () => {
  it("provides at least one curated scene for every theme", () => {
    const themeIds = THEMES.map((theme) => theme.id);
    expect(Object.keys(THEME_WALLPAPERS).sort()).toEqual([...themeIds].sort());
    for (const theme of THEMES) {
      expect(getThemeScenes(theme.id).length).toBeGreaterThanOrEqual(1);
      expect(new Set(getThemeScenes(theme.id).map((s) => s.scene)).size).toBe(
        getThemeScenes(theme.id).length,
      );
    }
  });

  it("offers several scenes for most vibes, all verified AniBG IDs", () => {
    expect(getThemeScenes("y2k").length).toBeGreaterThanOrEqual(3);
    expect(getThemeScenes("peach").length).toBeGreaterThanOrEqual(3);
    expect(getThemeScenes("ocean").length).toBeGreaterThanOrEqual(1);
    for (const theme of THEMES) {
      for (const wallpaper of getThemeScenes(theme.id)) {
        if (!wallpaper.image) expect(wallpaper.scene).toMatch(/^bg-\d+$/);
        expect(wallpaper.title.length).toBeGreaterThan(0);
      }
    }
  });

  it("uses the right time-of-day image for each mode", () => {
    expect(getThemeWallpaperUrl("vaporwave", "original")).toContain("bg-472/sunset-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "light")).toContain("bg-472/day-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "dark")).toContain("bg-472/night-1920.jpg");
    expect(getThemeWallpaperUrl("vaporwave", "light", true)).toContain("bg-472/night-1920.jpg");
  });

  it("picks an alternative scene by index", () => {
    expect(getThemeWallpaperUrl("y2k", "light", false, 1)).toContain(
      `${getThemeScenes("y2k")[1]!.scene}/day-1920.jpg`,
    );
    expect(getThemeWallpaperUrl("y2k", "light", false, 99)).toContain(
      `${getThemeScenes("y2k").at(-1)!.scene}/day-1920.jpg`,
    );
  });

  it("uses secure, permanent AniBG image URLs", () => {
    for (const theme of THEMES) {
      const url = getThemeWallpaperUrl(theme.id, "original");
      if (getThemeScenes(theme.id)[0]?.image) {
        expect(url).toMatch(/^(?:\/[^\s]+\.(jpg|svg)|https:\/\/images\.pexels\.com\/photos\/)/);
      } else {
        expect(url).toMatch(
          /^https:\/\/anibg\.com\/i\/s\/bg-\d+\/(day|sunset|night)-1920\.jpg$/,
        );
      }
    }
  });

  it("reports the classic scene as the theme info", () => {
    expect(getThemeWallpaperInfo("vaporwave").scene).toBe("bg-472");
    expect(getThemeWallpaperInfo("vaporwave").sourcePage).toContain("anibg.com");
  });
});
