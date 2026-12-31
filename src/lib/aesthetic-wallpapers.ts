import type { ThemeWallpaperSet } from "@/lib/theme-wallpapers";

function scene(sceneId: string, title: string, sourcePage: string): ThemeWallpaperSet {
  return {
    sourcePage,
    scenes: [{ scene: sceneId, title }],
  };
}

function illustratedScene(sceneId: string, title: string, image: string): ThemeWallpaperSet {
  return {
    sourcePage: image,
    scenes: [{ scene: sceneId, title, image }],
  };
}

export const AESTHETIC_WALLPAPERS: Record<string, ThemeWallpaperSet> = {
  juminocore: scene("bg-164", "Mesa de estudos pintada", "https://anibg.com/backgrounds/study/"),
  "heiseiretro-core": scene("bg-022", "Quarto retrô de janela ampla", "https://anibg.com/backgrounds/bedroom/"),
  "shoujo-core": scene("bg-449", "Passagem florida de anime", "https://anibg.com/backgrounds/cherry-blossom/"),
  "cottagore-core": scene("bg-187", "Cedros e musgo", "https://anibg.com/backgrounds/forest/"),
  "clean-core": scene("bg-412", "Biblioteca de vidro", "https://anibg.com/backgrounds/library/"),
  "y2k-bubblegum": scene("bg-460", "Fliperama colorido", "https://anibg.com/backgrounds/arcade/"),
  "galaxy-2016": scene("bg-095", "Lua cheia e Via Láctea", "https://anibg.com/backgrounds/sky/"),
  "glitch-core": scene("bg-346", "Beco cyberpunk na chuva", "https://anibg.com/backgrounds/cyberpunk-alley/"),
  goblincore: scene("bg-458", "Floresta musgosa em aquarela", "https://anibg.com/backgrounds/forest/"),
  "decora-core": scene("bg-369", "Terraço de festa no rio", "https://anibg.com/backgrounds/festival/"),
  "frutiger-aero": scene("bg-464", "Mar de nuvens ao amanhecer", "https://anibg.com/backgrounds/sky/"),
  "weird-core": scene("bg-380", "Biblioteca arcana", "https://anibg.com/backgrounds/magic-library/"),
  "angel-core": scene("bg-302", "Nuvens do penhasco", "https://anibg.com/backgrounds/sky/"),
  "trauma-core": scene("bg-429", "Portão do castelo", "https://anibg.com/backgrounds/castle/"),
  "paris-pink-aesthetic": scene("bg-116", "Rua florida", "https://anibg.com/backgrounds/cherry-blossom/"),
  "dream-core": scene("bg-301", "Mar de nuvens na crista", "https://anibg.com/backgrounds/sky/"),
  "tropical-core": scene("bg-058", "Estrada costeira", "https://anibg.com/backgrounds/beach/"),
  scenecore: scene("bg-170", "Cruzamento urbano à noite", "https://anibg.com/backgrounds/cyberpunk-alley/"),
  coquette: scene("bg-470", "Portão da escola florido", "https://anibg.com/backgrounds/cherry-blossom/"),
  candycore: scene("bg-327", "Praça de lanternas", "https://anibg.com/backgrounds/festival/"),
  morute: scene("bg-341", "Salão do trono", "https://anibg.com/backgrounds/castle/"),
  cleancore: scene("bg-306", "Biblioteca de vidro clara", "https://anibg.com/backgrounds/library/"),
  angelcore: scene("bg-090", "Céu com contrail", "https://anibg.com/backgrounds/sky/"),
  cottagecore: scene("bg-300", "Bambuzal", "https://anibg.com/backgrounds/forest/"),
  cutecore: scene("bg-114", "Canal florido", "https://anibg.com/backgrounds/cherry-blossom/"),
  cybercore: scene("bg-385", "Monotrilho futurista", "https://anibg.com/backgrounds/cyberpunk-alley/"),
  poolrooms: scene("bg-399", "Mar escuro com farol", "https://anibg.com/backgrounds/beach/"),
  dreamcore: scene("bg-190", "Céu estrelado", "https://anibg.com/backgrounds/sky/"),
  glitchcore: scene("bg-205", "Galeria de lojas coberta", "https://anibg.com/backgrounds/arcade/"),
  weirdcore: scene("bg-033", "Avenida da cidade", "https://anibg.com/backgrounds/city-street/"),
  animecore: scene("bg-289", "Cruzamento com cerejeiras", "https://anibg.com/backgrounds/cherry-blossom/"),
  hopecore: scene("bg-097", "Colina de verão", "https://anibg.com/backgrounds/sky/"),
  meatcore: scene("bg-382", "Ponte levadiça", "https://anibg.com/backgrounds/castle/"),
  "dark-academy": scene("bg-307", "Biblioteca galeria", "https://anibg.com/backgrounds/library/"),
  fairycore: scene("bg-468", "Rio das cerejeiras", "https://anibg.com/backgrounds/cherry-blossom/"),
  webcore: scene("bg-271", "Sala retrô com TV de tubo", "https://anibg.com/backgrounds/living-room/"),
  "liminal-space": scene("bg-237", "Travessia molhada entre torres", "https://anibg.com/backgrounds/city-street/"),
  arcadecore: scene("bg-338", "Barracas de festival", "https://anibg.com/backgrounds/festival/"),
  "coffee-collage-estetica": illustratedScene(
    "local-coffee-collage-estetica",
    "Café anime em colagem quente",
    "/scenes/coffee-collage.svg",
  ),
  "rainy-mono-estetica": illustratedScene(
    "local-rainy-mono-estetica",
    "Cidade anime em preto e branco sob a chuva",
    "/scenes/rainy-mono.svg",
  ),
  "cherry-mono-estetica": illustratedScene(
    "local-cherry-mono-estetica",
    "Cherry anime em preto, branco e estrelas",
    "/scenes/cherry-mono.svg",
  ),
  "mono-cats-estetica": illustratedScene(
    "local-mono-cats-estetica",
    "Gatinhos anime monocromáticos",
    "/scenes/mono-cats.svg",
  ),
  "winter-collage-estetica": illustratedScene(
    "local-winter-collage-estetica",
    "Inverno anime em recortes de papel",
    "/scenes/winter-collage.svg",
  ),
  "kawaii-pop-estetica": illustratedScene(
    "local-kawaii-pop-estetica",
    "Kawaii anime em tons pastel",
    "/scenes/kawaii-pop.svg",
  ),
  "sakura-otaku-estetica": illustratedScene(
    "local-sakura-otaku-estetica",
    "Sakura anime entre flores e folhagens",
    "/scenes/sakura-otaku.svg",
  ),
  "blue-melancholy-estetica": illustratedScene(
    "local-blue-melancholy-estetica",
    "Flores azuis anime à luz da lua",
    "/scenes/blue-melancholy.svg",
  ),
  "study-night-estetica": illustratedScene(
    "local-study-night-estetica",
    "Study Night anime na estação",
    "/scenes/study-night.svg",
  ),
  "forest-playlist-estetica": illustratedScene(
    "local-forest-playlist-estetica",
    "Playlist anime no verde da floresta",
    "/scenes/forest-playlist.svg",
  ),
  "delicate-bloom-estetica": illustratedScene(
    "local-delicate-bloom-estetica",
    "Buquê anime delicado em fundo escuro",
    "/scenes/delicate-bloom.svg",
  ),
  "daydreamer-estetica": illustratedScene(
    "local-daydreamer-estetica",
    "Daydreamer anime em colagem de sonhos",
    "/scenes/daydreamer.svg",
  ),
};
