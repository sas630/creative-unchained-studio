import { useEffect, useSyncExternalStore } from "react";
import { activeTheme, cssThemeId, dimProfile, isEsteticaTheme, APPEARANCE_KEY, DEFAULT_APPEARANCE, normalizeAppearance, ORIGINAL_APPEARANCE, type Appearance } from "@/lib/appearance";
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
  const currentTheme = activeTheme(snapshot, new Date());
  // Vibes "Estética" vestem o mesmo visual da vibe original: o CSS olha só para o id base.
  root.dataset["appearance"] = cssThemeId(currentTheme);
  // Marca quando a vibe ativa é uma versão "Estética" (fundo desenhado, sem foto).
  root.dataset["estetica"] = isEsteticaTheme(currentTheme) ? "true" : "false";
  root.dataset["mode"] = snapshot.mode;
  root.dataset["comfort"] = snapshot.comfortMode ? "true" : "false";
  root.dataset["comfortTone"] = snapshot.comfortTone ?? "amber";
  root.dataset["midnight"] = snapshot.midnightMode ? "true" : "false";
  root.dataset["wallpaperMotion"] = snapshot.wallpaper && snapshot.animatedWallpaper ? "true" : "false";
  root.dataset["readingFont"] = snapshot.font;
  root.dataset["bubbles"] = snapshot.bubbles;
  root.style.setProperty("--reading-size", `${snapshot.textSize}px`);
  root.style.setProperty("--comfort-opacity", `${(snapshot.comfortIntensity ?? 40) / 100}`);
  // Do Seu Jeito: cores dos balões escolhidas pelo usuário vão para variáveis
  // PRÓPRIAS (--custom-bubble-*). Os temas continuam donos de --bubble-*;
  // as regras dos balões escolhem: personalização > tema > padrão.
  // Assim, zerar a cor devolve o tema na hora, e trocar de tema volta a funcionar.
  if (snapshot.bubbleColorUser) {
    root.style.setProperty("--custom-bubble-user", colorMixOver(snapshot.bubbleColorUser, snapshot.bubbleOpacity));
  } else {
    root.style.removeProperty("--custom-bubble-user");
  }
  if (snapshot.bubbleColorAssistant) {
    root.style.setProperty("--custom-bubble-assistant", colorMixOver(snapshot.bubbleColorAssistant, snapshot.bubbleOpacity));
  } else {
    root.style.removeProperty("--custom-bubble-assistant");
  }
  root.style.setProperty("--bubble-opacity-factor", String(snapshot.bubbleOpacity / 100));
  // Escurecimento gradual: camada translúcida sobre a interface, sem tocar nas cores dos temas.
  root.dataset["dim"] = snapshot.dimEnabled && snapshot.dimIntensity > 0 ? "true" : "false";
  root.style.setProperty("--dim-opacity", String((snapshot.dimIntensity ?? 0) / 100));
  // Perfil do véu conforme a aparência ativa: claro tingido com a cor do tema,
  // escuro discreto, Madrugada quase intocada, fundo personalizado moderado.
  root.dataset["dimProfile"] = dimProfile(snapshot);
  // Papel de parede: o fundo escolhido pelo usuário ("Do Seu Jeito") vence o do tema.
  // Na Madrugada, qualquer cenário ganha o véu noturno em vez de sumir; motion é outra opção à parte.
  const body = document.body;
  const applyWallpaper = (wallpaper: string, translucent: boolean) => {
    const overlay = snapshot.comfortMode
      ? Math.min(96, 76 + (snapshot.comfortIntensity ?? 40) / 3)
      : 76;
    if (translucent) {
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
  };
  if (snapshot.customBackground) {
    applyWallpaper(snapshot.customBackground, snapshot.midnightMode);
    return;
  }
  // Versões "Estética" nunca ganham foto: o fundo delas é desenhado no CSS,
  // inspirado na imagem da vibe. Limpar o inline deixa o CSS do tema aparecer.
  if (!snapshot.wallpaper || isEsteticaTheme(currentTheme)) {
    root.style.removeProperty("--midnight-wallpaper");
    body.style.backgroundImage = "";
    body.style.animation = "none";
    return;
  }
  applyWallpaper(
    getThemeWallpaperUrl(currentTheme, snapshot.mode, snapshot.midnightMode),
    snapshot.midnightMode,
  );
}

// Cor do balão com transparência, mantendo o texto sempre legível (só o fundo esmaece).
function colorMixOver(color: string, opacity: number): string {
  return opacity >= 100 ? color : `color-mix(in srgb, ${color} ${opacity}%, transparent)`;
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
