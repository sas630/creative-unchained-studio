export const THEME_CATEGORIES = [
  { id: "all", name: "Todos" },
  { id: "retro", name: "Retrô" },
  { id: "dream", name: "Afetivos" },
  { id: "reading", name: "Leitura" },
  { id: "modern", name: "Cinema & Sci-Fi" },
  { id: "dark", name: "Sombrios" },
  { id: "seasonal", name: "Sazonais" },
] as const;
export type ThemeCategory = (typeof THEME_CATEGORIES)[number]["id"];

export const THEMES = [
  { id: "y2k", name: "Retro Y2K Pixel", mark: "♡", category: "retro" },
  { id: "y2k-night", name: "Retro Y2K Noite", mark: "☾", category: "retro" },
  { id: "vaporwave", name: "Vaporwave Sunset", mark: "◒", category: "retro" },
  { id: "arcade", name: "Arcade 90s", mark: "✚", category: "retro" },
  { id: "terminal", name: "Terminal CRT Retrô", mark: ">_", category: "retro" },
  { id: "vinyl", name: "Vintage Vinyl", mark: "◎", category: "retro" },
  { id: "silver", name: "Silver Pixel", mark: "✧", category: "retro" },
  { id: "urban", name: "Urbano Nostálgico", mark: "▣", category: "retro" },
  { id: "cloud", name: "Nuvem de Histórias", mark: "☁", category: "dream" },
  { id: "anime", name: "Anime Kawaii Sky", mark: "✿", category: "dream" },
  { id: "scrapbook", name: "Scrapbook Diário", mark: "✉", category: "dream" },
  { id: "angelic", name: "Ethereal Angelic", mark: "♧", category: "dream" },
  { id: "peach", name: "Peach Romance", mark: "♡", category: "dream" },
  { id: "celestial", name: "Celestial Gold", mark: "☾", category: "dream" },
  { id: "cafe", name: "Lo-Fi Café / Sépia", mark: "♨", category: "reading" },
  { id: "rain", name: "Chuva & Melancolia", mark: "☂", category: "reading" },
  { id: "forest", name: "Forest Moss", mark: "❧", category: "reading" },
  { id: "cinematic", name: "Dark Cinematic", mark: "◐", category: "modern" },
  { id: "glass", name: "Glassmorphism", mark: "◇", category: "modern" },
  { id: "ocean", name: "Oceano Abissal", mark: "≈", category: "modern" },
  { id: "cyberpunk", name: "Cyberpunk Neon", mark: "⌁", category: "modern" },
  { id: "messenger", name: "Realistic Messenger", mark: "●", category: "modern" },
  { id: "editorial", name: "Editorial Minimalista", mark: "Aa", category: "modern" },
  { id: "original", name: "Lumen Original", mark: "✦", category: "modern" },
  { id: "gothic", name: "Gótico Vitoriano", mark: "⚜", category: "dark" },
  { id: "bloody", name: "Bloody Mary", mark: "◆", category: "dark" },
  { id: "violet", name: "Dark Violet", mark: "♫", category: "dark" },
  { id: "christmas", name: "Natal", mark: "❄", category: "seasonal" },
  { id: "carnival", name: "Carnaval", mark: "✺", category: "seasonal" },
  { id: "june", name: "Festa Junina", mark: "⚑", category: "seasonal" },
  { id: "coffee-collage", name: "Coffee Collage", mark: "☕", category: "reading" },
  { id: "rainy-mono", name: "Chuva Monocromática", mark: "☂", category: "dark" },
  { id: "cherry-mono", name: "Cherry Preto & Branco", mark: "✿", category: "modern" },
  { id: "mono-cats", name: "Gatinhos em Preto & Branco", mark: "●", category: "dream" },
  { id: "winter-collage", name: "Winter Collage", mark: "❄", category: "seasonal" },
  { id: "kawaii-pop", name: "Kawaii Pop", mark: "☆", category: "dream" },
  { id: "sakura-otaku", name: "Sakura Otaku", mark: "✿", category: "dream" },
  { id: "blue-melancholy", name: "Blue Melancholy", mark: "✦", category: "dark" },
  { id: "study-night", name: "Study Night", mark: "☾", category: "reading" },
  { id: "forest-playlist", name: "Forest Playlist", mark: "♫", category: "reading" },
  { id: "delicate-bloom", name: "Flores Delicadas", mark: "♡", category: "dark" },
  { id: "daydreamer", name: "Daydreamer", mark: "☾", category: "dream" },
  { id: "juminocore", name: "Juminocore", mark: "✦", category: "dream" },
  { id: "heiseiretro-core", name: "Heiseiretro core", mark: "◎", category: "retro" },
  { id: "shoujo-core", name: "Shoujo core", mark: "♡", category: "dream" },
  { id: "cottagore-core", name: "Cottagore core", mark: "❧", category: "reading" },
  { id: "clean-core", name: "Clean core", mark: "◇", category: "modern" },
  { id: "y2k-bubblegum", name: "Y2K Bubblegum", mark: "☆", category: "retro" },
  { id: "galaxy-2016", name: "Galaxy 2016", mark: "☾", category: "dream" },
  { id: "glitch-core", name: "Glitch core", mark: "⌁", category: "modern" },
  { id: "goblincore", name: "Goblincore", mark: "❧", category: "reading" },
  { id: "decora-core", name: "Decora core", mark: "✺", category: "retro" },
  { id: "frutiger-aero", name: "Frutiger aero", mark: "≈", category: "modern" },
  { id: "weird-core", name: "Weird core", mark: "◌", category: "dark" },
  { id: "angel-core", name: "Angel core", mark: "♧", category: "dream" },
  { id: "trauma-core", name: "Trauma core", mark: "◆", category: "dark" },
  { id: "paris-pink-aesthetic", name: "Paris pink aesthetic", mark: "♡", category: "dream" },
  { id: "dream-core", name: "Dream core", mark: "☁", category: "dream" },
  { id: "tropical-core", name: "Tropical core", mark: "✿", category: "dream" },
  { id: "scenecore", name: "Scenecore", mark: "★", category: "retro" },
  { id: "coquette", name: "Coquette", mark: "୨୧", category: "dream" },
  { id: "candycore", name: "Candycore", mark: "●", category: "dream" },
  { id: "morute", name: "Morute", mark: "☾", category: "dark" },
  { id: "cleancore", name: "Cleancore", mark: "✧", category: "modern" },
  { id: "angelcore", name: "Angelcore", mark: "♧", category: "dream" },
  { id: "cottagecore", name: "Cottagecore", mark: "❧", category: "reading" },
  { id: "cutecore", name: "Cutecore", mark: "☆", category: "dream" },
  { id: "cybercore", name: "Cybercore", mark: "⌁", category: "modern" },
  { id: "poolrooms", name: "Poolrooms", mark: "≈", category: "modern" },
  { id: "dreamcore", name: "Dreamcore", mark: "☁", category: "dream" },
  { id: "glitchcore", name: "Glitchcore", mark: "⌁", category: "modern" },
  { id: "weirdcore", name: "Weirdcore", mark: "◌", category: "dark" },
  { id: "animecore", name: "Animecore", mark: "✿", category: "dream" },
  { id: "hopecore", name: "Hopecore", mark: "✦", category: "dream" },
  { id: "meatcore", name: "Meatcore", mark: "◆", category: "dark" },
  { id: "dark-academy", name: "Dark academy", mark: "Aa", category: "reading" },
  { id: "fairycore", name: "Fairycore", mark: "✧", category: "dream" },
  { id: "webcore", name: "Webcore", mark: "⌘", category: "retro" },
  { id: "liminal-space", name: "Liminal space", mark: "□", category: "dark" },
  { id: "arcadecore", name: "Arcadecore", mark: "✚", category: "retro" },
  { id: "coffee-collage-estetica", name: "Coffee Collage Estética", mark: "☕", category: "reading" },
  { id: "rainy-mono-estetica", name: "Chuva Monocromática Estética", mark: "☂", category: "dark" },
  { id: "cherry-mono-estetica", name: "Cherry Preto & Branco Estética", mark: "✿", category: "modern" },
  { id: "mono-cats-estetica", name: "Gatinhos em Preto & Branco Estética", mark: "●", category: "dream" },
  { id: "winter-collage-estetica", name: "Winter Collage Estética", mark: "❄", category: "seasonal" },
  { id: "kawaii-pop-estetica", name: "Kawaii Pop Estética", mark: "☆", category: "dream" },
  { id: "sakura-otaku-estetica", name: "Sakura Otaku Estética", mark: "✿", category: "dream" },
  { id: "blue-melancholy-estetica", name: "Blue Melancholy Estética", mark: "✦", category: "dark" },
  { id: "study-night-estetica", name: "Study Night Estética", mark: "☾", category: "reading" },
  { id: "forest-playlist-estetica", name: "Forest Playlist Estética", mark: "♫", category: "reading" },
  { id: "delicate-bloom-estetica", name: "Flores Delicadas Estética", mark: "♡", category: "dark" },
  { id: "daydreamer-estetica", name: "Daydreamer Estética", mark: "☾", category: "dream" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

// Vibes "Estética": mesma paleta, fontes e texturas da vibe original, mas sem a
// foto de fundo — a interface usa só a estética. Compartilham o visual via cssThemeId.
export const ESTETICA_BASE: Partial<Record<ThemeId, ThemeId>> = {
  "coffee-collage-estetica": "coffee-collage",
  "rainy-mono-estetica": "rainy-mono",
  "cherry-mono-estetica": "cherry-mono",
  "mono-cats-estetica": "mono-cats",
  "winter-collage-estetica": "winter-collage",
  "kawaii-pop-estetica": "kawaii-pop",
  "sakura-otaku-estetica": "sakura-otaku",
  "blue-melancholy-estetica": "blue-melancholy",
  "study-night-estetica": "study-night",
  "forest-playlist-estetica": "forest-playlist",
  "delicate-bloom-estetica": "delicate-bloom",
  "daydreamer-estetica": "daydreamer",
};

export function cssThemeId(theme: ThemeId): ThemeId {
  return ESTETICA_BASE[theme] ?? theme;
}

export function isEsteticaTheme(theme: ThemeId): boolean {
  return theme in ESTETICA_BASE;
}

export type Appearance = {
  theme: ThemeId;
  mode: "dark" | "light";
  comfortMode: boolean;
  comfortIntensity: number;
  comfortTone: "amber" | "blue";
  midnightMode: boolean;
  automatic: boolean;
  wallpaper: boolean;
  animatedWallpaper: boolean;
  font: "auto" | "original" | "pixel" | "serif" | "mono" | "rounded" | "hand";
  bubbles: "auto" | "original" | "rounded" | "pixel" | "minimal" | "sharp" | "pill" | "card";
  textSize: number;
  customBackground: string | null;
  bubbleOpacity: number;
  bubbleColorUser: string | null;
  bubbleColorAssistant: string | null;
  ambientFx: boolean;
  dimEnabled: boolean;
  dimIntensity: number;
  masterVolume: number;
  masterMuted: boolean;
};

export const DEFAULT_APPEARANCE: Appearance = {
  theme: "y2k",
  mode: "light",
  comfortMode: false,
  comfortIntensity: 40,
  comfortTone: "amber",
  midnightMode: false,
  automatic: true,
  wallpaper: false,
  animatedWallpaper: false,
  font: "auto",
  bubbles: "auto",
  textSize: 16,
  customBackground: null,
  bubbleOpacity: 100,
  bubbleColorUser: null,
  bubbleColorAssistant: null,
  ambientFx: false,
  dimEnabled: false,
  dimIntensity: 0,
  masterVolume: 100,
  masterMuted: false,
};

export const ORIGINAL_APPEARANCE: Appearance = {
  theme: "original",
  mode: "light",
  comfortMode: false,
  comfortIntensity: 40,
  comfortTone: "amber",
  midnightMode: false,
  automatic: false,
  wallpaper: false,
  animatedWallpaper: false,
  font: "original",
  bubbles: "original",
  textSize: 16,
  customBackground: null,
  bubbleOpacity: 100,
  bubbleColorUser: null,
  bubbleColorAssistant: null,
  ambientFx: false,
  dimEnabled: false,
  dimIntensity: 0,
  masterVolume: 100,
  masterMuted: false,
};

export const APPEARANCE_KEY = "lumen-appearance-v1";

export function normalizeAppearance(value: unknown): Appearance {
  if (!value || typeof value !== "object") return { ...DEFAULT_APPEARANCE };
  const v = value as Record<string, unknown>;
  return {
    theme: THEMES.find((t) => t.id === v["theme"])?.id ?? DEFAULT_APPEARANCE.theme,
    mode: v["mode"] === "dark" || v["mode"] === "light" ? v["mode"] : DEFAULT_APPEARANCE.mode,
    comfortMode: typeof v["comfortMode"] === "boolean" ? v["comfortMode"] : false,
    comfortIntensity:
      typeof v["comfortIntensity"] === "number" && Number.isFinite(v["comfortIntensity"])
        ? Math.min(90, Math.max(10, v["comfortIntensity"]))
        : 40,
    comfortTone: v["comfortTone"] === "blue" ? "blue" : "amber",
    midnightMode: typeof v["midnightMode"] === "boolean" ? v["midnightMode"] : false,
    automatic: typeof v["automatic"] === "boolean" ? v["automatic"] : true,
    wallpaper: typeof v["wallpaper"] === "boolean" ? v["wallpaper"] : false,
    animatedWallpaper:
      typeof v["animatedWallpaper"] === "boolean" ? v["animatedWallpaper"] : false,
    font: ["auto", "original", "pixel", "serif", "mono", "rounded", "hand"].includes(String(v["font"]))
      ? (v["font"] as Appearance["font"])
      : "auto",
    bubbles: [
      "auto",
      "original",
      "rounded",
      "pixel",
      "minimal",
      "sharp",
      "pill",
      "card",
    ].includes(String(v["bubbles"]))
      ? (v["bubbles"] as Appearance["bubbles"])
      : "auto",
    textSize:
      typeof v["textSize"] === "number" && Number.isFinite(v["textSize"])
        ? Math.min(22, Math.max(14, v["textSize"]))
        : 16,
    customBackground:
      typeof v["customBackground"] === "string" &&
      v["customBackground"].length <= 700_000 &&
      (v["customBackground"].startsWith("data:image/") ||
        v["customBackground"].startsWith("https://") ||
        v["customBackground"].startsWith("http://"))
        ? v["customBackground"]
        : null,
    bubbleOpacity:
      typeof v["bubbleOpacity"] === "number" && Number.isFinite(v["bubbleOpacity"])
        ? Math.min(100, Math.max(10, v["bubbleOpacity"]))
        : 100,
    bubbleColorUser: hexColor(v["bubbleColorUser"]),
    bubbleColorAssistant: hexColor(v["bubbleColorAssistant"]),
    ambientFx: v["ambientFx"] === true,
    dimEnabled: v["dimEnabled"] === true,
    dimIntensity:
      typeof v["dimIntensity"] === "number" && Number.isFinite(v["dimIntensity"])
        ? Math.min(100, Math.max(0, v["dimIntensity"]))
        : 0,
    masterVolume:
      typeof v["masterVolume"] === "number" && Number.isFinite(v["masterVolume"])
        ? Math.min(1000, Math.max(0, v["masterVolume"]))
        : 100,
    masterMuted: v["masterMuted"] === true,
  };
}

function hexColor(value: unknown): string | null {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

// Gregorian Easter; Carnival Tuesday is 47 days before Easter.
export function carnivalDate(year: number): Date {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() - 47);
  return date;
}

export function seasonalTheme(date: Date): ThemeId | null {
  if (!Number.isFinite(date.getTime())) return null;
  const month = date.getMonth(),
    day = date.getDate();
  if (month === 11) return "christmas";
  if (month === 9 && day >= 24) return "bloody";
  if (month === 5) return "june";
  const carnival = carnivalDate(date.getFullYear());
  const start = new Date(carnival),
    end = new Date(carnival);
  start.setDate(start.getDate() - 3);
  start.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 1);
  end.setHours(23, 59, 59, 999);
  return date >= start && date <= end ? "carnival" : null;
}

export function activeTheme(preferences: Appearance, date: Date): ThemeId {
  return (preferences.automatic ? seasonalTheme(date) : null) ?? preferences.theme;
}

export function selectTheme(preferences: Appearance, theme: ThemeId): Appearance {
  return { ...preferences, theme, automatic: false };
}

/** Intensidade do escurecimento conforme a aparência ativa (o véu se adapta ao tema). */
export function dimProfile(
  preferences: Pick<Appearance, "midnightMode" | "customBackground" | "mode">,
): "light" | "dark" | "midnight" | "custom" {
  if (preferences.midnightMode) return "midnight";
  if (preferences.customBackground) return "custom";
  return preferences.mode === "light" ? "light" : "dark";
}

export function selectMode(preferences: Appearance, mode: "dark" | "light"): Appearance {
  return { ...preferences, mode };
}

export function selectBubbleColors(
  preferences: Appearance,
  user: string | null,
  assistant: string | null,
): Appearance {
  return { ...preferences, bubbleColorUser: user, bubbleColorAssistant: assistant };
}

export function selectComfortTone(preferences: Appearance, comfortTone: "amber" | "blue"): Appearance {
  return { ...preferences, comfortTone };
}

export function selectMidnight(preferences: Appearance, midnightMode: boolean): Appearance {
  return {
    ...preferences,
    midnightMode,
    // Quarto escuro pede modo escuro junto; ao sair, volta ao modo anterior.
    mode: midnightMode ? "dark" : preferences.mode,
  };
}
