import { useEffect, useSyncExternalStore } from "react";
import { activeTheme, APPEARANCE_KEY, DEFAULT_APPEARANCE, normalizeAppearance, ORIGINAL_APPEARANCE, type Appearance } from "@/lib/appearance";
import { getThemeWallpaperUrl } from "@/lib/theme-wallpapers";

let snapshot = DEFAULT_APPEARANCE;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const notify = () => listeners.forEach((listener) => listener());

export function updateAppearance(patch: Partial<Appearance>) {
  snapshot = normalizeAppearance({ ...snapshot, ...patch });
  try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(snapshot)); } catch { /* Storage can be unavailable; keep session choice. */ }
  applyAppearance();
  notify();
}
export function restoreAppearance() { updateAppearance(ORIGINAL_APPEARANCE); }
function applyAppearance() {
  const root = document.documentElement;
  root.dataset["appearance"] = activeTheme(snapshot, new Date());
  root.dataset["mode"] = snapshot.mode;
  root.dataset["comfort"] = snapshot.comfortMode ? "true" : "false";
  root.dataset["comfortTone"] = snapshot.comfortTone ?? "amber";
  root.dataset["midnight"] = snapshot.midnightMode ? "true" : "false";
  root.dataset["wallpaperMotion"] = snapshot.wallpaper && snapshot.animatedWallpaper ? "true" : "false";
  root.dataset["readingFont"] = snapshot.font;
  root.dataset["bubbles"] = snapshot.bubbles;
  root.style.setProperty("--reading-size", `${snapshot.textSize}px`);
  root.style.setProperty("--comfort-opacity", `${(snapshot.comfortIntensity ?? 40) / 100}`);
  // Papel de parede do tema em todo o app; optativo. Na Madrugada, o cenário ganha
  // tratamento noturno (escuro e dessaturado) em vez de sumir; motion é outra opção à parte.
  const body = document.body;
  if (!snapshot.wallpaper) {
    root.style.removeProperty("--midnight-wallpaper");
    body.style.backgroundImage = "none";
    body.style.animation = "none";
    return;
  }
  const wallpaper = getThemeWallpaperUrl(activeTheme(snapshot, new Date()), snapshot.mode, snapshot.midnightMode);
  const overlay = snapshot.comfortMode
    ? Math.min(96, 76 + (snapshot.comfortIntensity ?? 40) / 3)
    : 76;
  if (snapshot.midnightMode) {
    // Madrugada: o tema empresta a cor; o cenário passa por trás, quase apagado.
    root.style.setProperty("--midnight-wallpaper", `url("${wallpaper}")`);
    body.style.backgroundImage = "";
    body.style.animation = "none";
    return;
  }
  root.style.removeProperty("--midnight-wallpaper");
  body.style.backgroundImage = `linear-gradient(color-mix(in oklab, var(--background) ${overlay}%, transparent), color-mix(in oklab, var(--background) 90%, transparent)), url("${wallpaper}")`;
  body.style.backgroundSize = snapshot.animatedWallpaper ? "118% auto" : "cover";
  body.style.backgroundPosition = "center";
  body.style.backgroundAttachment = "fixed";
  body.style.animation = "none";
}
export function useAppearance() {
  return useSyncExternalStore(subscribe, () => snapshot, () => DEFAULT_APPEARANCE);
}
export function AppearanceSync() {
  useEffect(() => {
    function load() {
      try {
        const stored = localStorage.getItem(APPEARANCE_KEY);
        snapshot = stored ? normalizeAppearance(JSON.parse(stored)) : DEFAULT_APPEARANCE;
      } catch { snapshot = DEFAULT_APPEARANCE; }
      applyAppearance(); notify();
    }
    load();
    const onStorage = (e: StorageEvent) => { if (e.key === APPEARANCE_KEY || e.key === null) load(); };
    const timer = window.setInterval(applyAppearance, 60_000);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", applyAppearance);
    return () => { clearInterval(timer); window.removeEventListener("storage", onStorage); window.removeEventListener("focus", applyAppearance); };
  }, []);
  return null;
}
