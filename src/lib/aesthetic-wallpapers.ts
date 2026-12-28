import type { ThemeWallpaperSet } from "@/lib/theme-wallpapers";

const SCRAPBOOK = "https://images.pexels.com/photos/10607180/pexels-photo-10607180.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const FOREST = "https://images.pexels.com/photos/20551337/pexels-photo-20551337.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const NEON = "https://images.pexels.com/photos/5883539/pexels-photo-5883539.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const LIMINAL = "https://images.pexels.com/photos/1033828/pexels-photo-1033828.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const LIBRARY = "https://images.pexels.com/photos/28463480/pexels-photo-28463480.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const COTTAGE = "https://images.pexels.com/photos/39629951/pexels-photo-39629951.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";

function scene(image: string, title: string): ThemeWallpaperSet {
  return { sourcePage: image, scenes: [{ scene: `photo-${title.toLowerCase().replaceAll(" ", "-")}`, title, image }] };
}

export const AESTHETIC_WALLPAPERS: Record<string, ThemeWallpaperSet> = {
  juminocore: scene(SCRAPBOOK, "Juminocore editorial"),
  "heiseiretro-core": scene(SCRAPBOOK, "Heisei retrô"),
  "shoujo-core": scene(SCRAPBOOK, "Shoujo collage"),
  "cottagore-core": scene(COTTAGE, "Cottagore cottage"),
  "clean-core": scene(LIBRARY, "Clean library"),
  "y2k-bubblegum": scene(SCRAPBOOK, "Y2K bubblegum"),
  "galaxy-2016": scene(NEON, "Galaxy digital"),
  "glitch-core": scene(NEON, "Glitch neon"),
  goblincore: scene(FOREST, "Goblincore moss"),
  "decora-core": scene(SCRAPBOOK, "Decora color"),
  "frutiger-aero": scene(COTTAGE, "Frutiger aero"),
  "weird-core": scene(LIMINAL, "Weird corridor"),
  "angel-core": scene(COTTAGE, "Angel garden"),
  "trauma-core": scene(LIMINAL, "Trauma liminal"),
  "paris-pink-aesthetic": scene(SCRAPBOOK, "Paris pink"),
  "dream-core": scene(COTTAGE, "Dream garden"),
  "tropical-core": scene(COTTAGE, "Tropical green"),
  scenecore: scene(NEON, "Scene neon"),
  coquette: scene(SCRAPBOOK, "Coquette paper"),
  candycore: scene(SCRAPBOOK, "Candy collage"),
  morute: scene(FOREST, "Morute woodland"),
  cleancore: scene(LIBRARY, "Cleancore light"),
  angelcore: scene(COTTAGE, "Angelcore cottage"),
  cottagecore: scene(COTTAGE, "Cottagecore"),
  cutecore: scene(SCRAPBOOK, "Cutecore"),
  cybercore: scene(NEON, "Cybercore arcade"),
  poolrooms: scene(LIMINAL, "Poolrooms"),
  dreamcore: scene(LIMINAL, "Dreamcore hallway"),
  glitchcore: scene(NEON, "Glitchcore arcade"),
  weirdcore: scene(LIMINAL, "Weirdcore liminal"),
  animecore: scene(COTTAGE, "Animecore garden"),
  hopecore: scene(COTTAGE, "Hopecore light"),
  meatcore: scene(LIMINAL, "Meatcore industrial"),
  "dark-academy": scene(LIBRARY, "Dark academia"),
  fairycore: scene(COTTAGE, "Fairycore garden"),
  webcore: scene(NEON, "Webcore retro"),
  "liminal-space": scene(LIMINAL, "Liminal space"),
  arcadecore: scene(NEON, "Arcadecore"),
};
