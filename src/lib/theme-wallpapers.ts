import { ESTETICA_BASE, type ThemeId } from "@/lib/appearance";
import { AESTHETIC_WALLPAPERS } from "@/lib/aesthetic-wallpapers";

export type WallpaperTime = "day" | "sunset" | "night";

type WallpaperScene = { scene: string; title: string; image?: string };

export type ThemeWallpaperSet = { sourcePage: string; scenes: WallpaperScene[] };

/**
 * Anime visual-novel backgrounds from AniBG.
 * AniBG permits direct hotlinking and free personal/commercial use.
 * The images are deliberately hotlinked rather than redistributed in this repository.
 * Each vibe lists several scenes; the first one is the classic look of the theme.
 * To expand a vibe, add more verified scene IDs (every scene has day/sunset/night variants).
 */
type BaseThemeId = Exclude<ThemeId, keyof typeof ESTETICA_BASE>;

const THEME_WALLPAPER_BASES: Record<BaseThemeId, ThemeWallpaperSet> = {
  y2k: {
    sourcePage: "https://anibg.com/backgrounds/bedroom/",
    scenes: [
      { scene: "bg-124", title: "Quarto pixel gamer" },
      { scene: "bg-121", title: "Cruzamento comercial pixel" },
      { scene: "bg-126", title: "Estrada litorânea pixel" },
      { scene: "bg-200", title: "Beco estreito pixel" },
      { scene: "bg-202", title: "Biblioteca da vila pixel" },
    ],
  },
  "y2k-night": {
    sourcePage: "https://anibg.com/backgrounds/bedroom/",
    scenes: [
      { scene: "bg-169", title: "Apartamento de um cômodo" },
      { scene: "bg-263", title: "Beco do izakaya retrô" },
      { scene: "bg-176", title: "Estrada de praia anos 90" },
      { scene: "bg-269", title: "Ponto de ônibus à beira-mar" },
    ],
  },
  vaporwave: {
    sourcePage: "https://anibg.com/backgrounds/train-interior/",
    scenes: [
      { scene: "bg-472", title: "Trem sobre o mar" },
      { scene: "bg-318", title: "Vagão panorâmico" },
      { scene: "bg-319", title: "Cabine do trem-bala" },
      { scene: "bg-363", title: "Trem litorâneo" },
    ],
  },
  arcade: {
    sourcePage: "https://anibg.com/backgrounds/arcade/",
    scenes: [
      { scene: "bg-460", title: "Fliperama pixel" },
      { scene: "bg-205", title: "Galeria de lojas coberta" },
      { scene: "bg-126", title: "Estrada litorânea pixel" },
      { scene: "bg-121", title: "Cruzamento comercial pixel" },
    ],
  },
  terminal: {
    sourcePage: "https://anibg.com/backgrounds/living-room/",
    scenes: [
      { scene: "bg-271", title: "Sala retrô com TV de tubo" },
      { scene: "bg-066", title: "Cantinho de streaming" },
      { scene: "bg-166", title: "Solar com plantas" },
      { scene: "bg-442", title: "Sala com varanda de jardim" },
    ],
  },
  vinyl: {
    sourcePage: "https://anibg.com/backgrounds/bedroom/",
    scenes: [
      { scene: "bg-022", title: "Quarto com janela baia" },
      { scene: "bg-392", title: "Quarto com bay window" },
      { scene: "bg-020", title: "Quarto no sótão" },
      { scene: "bg-025", title: "Quarto de pousada" },
    ],
  },
  silver: {
    sourcePage: "https://anibg.com/backgrounds/rooftop/",
    scenes: [
      { scene: "bg-129", title: "Rooftop pixel" },
      { scene: "bg-200", title: "Beco estreito pixel" },
      { scene: "bg-121", title: "Cruzamento comercial pixel" },
      { scene: "bg-202", title: "Biblioteca da vila pixel" },
    ],
  },
  urban: {
    sourcePage: "https://anibg.com/backgrounds/city-street/",
    scenes: [
      { scene: "bg-027", title: "Galeria de lojas coberta" },
      { scene: "bg-121", title: "Cruzamento comercial" },
      { scene: "bg-223", title: "Calçadão à beira-rio" },
      { scene: "bg-453", title: "Beco depois da chuva" },
    ],
  },
  cloud: {
    sourcePage: "https://anibg.com/backgrounds/sky/",
    scenes: [
      { scene: "bg-464", title: "Mar de nuvens ao amanhecer" },
      { scene: "bg-301", title: "Mar de nuvens na crista" },
      { scene: "bg-447", title: "Céu da serra" },
      { scene: "bg-190", title: "Nuvens sobre os trilhos" },
    ],
  },
  anime: {
    sourcePage: "https://anibg.com/backgrounds/cherry-blossom/",
    scenes: [
      { scene: "bg-449", title: "Passagem de nível florida" },
      { scene: "bg-289", title: "Cruzamento com cerejeiras" },
      { scene: "bg-114", title: "Canal florido" },
      { scene: "bg-167", title: "Fosso do castelo florido" },
    ],
  },
  scrapbook: {
    sourcePage: "https://anibg.com/backgrounds/study/",
    scenes: [
      { scene: "bg-164", title: "Mesa de estudos pintada" },
      { scene: "bg-209", title: "Sebo em aquarela" },
      { scene: "bg-356", title: "Estantes em aquarela" },
      { scene: "bg-304", title: "Café de livros" },
    ],
  },
  angelic: {
    sourcePage: "https://anibg.com/backgrounds/sky/",
    scenes: [
      { scene: "bg-302", title: "Nuvens do penhasco" },
      { scene: "bg-092", title: "Nuvens sobre o mar" },
      { scene: "bg-090", title: "Céu com contrail" },
      { scene: "bg-097", title: "Colina de verão" },
    ],
  },
  peach: {
    sourcePage: "https://anibg.com/backgrounds/cherry-blossom/",
    scenes: [
      { scene: "bg-116", title: "Rua florida" },
      { scene: "bg-470", title: "Portão da escola florido" },
      { scene: "bg-119", title: "Ponte florida" },
      { scene: "bg-468", title: "Rio das cerejeiras" },
    ],
  },
  celestial: {
    sourcePage: "https://anibg.com/backgrounds/sky/",
    scenes: [
      { scene: "bg-095", title: "Lua cheia e Via Láctea" },
      { scene: "bg-190", title: "Céu estrelado" },
      { scene: "bg-358", title: "Clube de astronomia" },
      { scene: "bg-094", title: "Céu da serra estrelado" },
    ],
  },
  cafe: {
    sourcePage: "https://anibg.com/backgrounds/cafe/",
    scenes: [
      { scene: "bg-457", title: "Balcão na chuva" },
      { scene: "bg-041", title: "Confeitaria vintage" },
      { scene: "bg-130", title: "Café de esquina" },
      { scene: "bg-218", title: "Café à moda antiga" },
    ],
  },
  rain: {
    sourcePage: "https://anibg.com/backgrounds/school-hallway/",
    scenes: [
      { scene: "bg-415", title: "Corredor da escola na chuva" },
      { scene: "bg-225", title: "Ponto de ônibus na chuva" },
      { scene: "bg-207", title: "Rua molhada depois da chuva" },
      { scene: "bg-246", title: "Café na janela com chuva" },
    ],
  },
  forest: {
    sourcePage: "https://anibg.com/backgrounds/forest/",
    scenes: [
      { scene: "bg-187", title: "Cedros e musgo" },
      { scene: "bg-458", title: "Floresta musgosa em aquarela" },
      { scene: "bg-300", title: "Bambuzal" },
      { scene: "bg-160", title: "Riacho da montanha" },
    ],
  },
  cinematic: {
    sourcePage: "https://anibg.com/backgrounds/city-street/",
    scenes: [
      { scene: "bg-237", title: "Travessia molhada entre torres" },
      { scene: "bg-234", title: "Passarela de pedestres" },
      { scene: "bg-033", title: "Avenida da cidade" },
      { scene: "bg-453", title: "Beco depois da chuva" },
    ],
  },
  glass: {
    sourcePage: "https://anibg.com/backgrounds/library/",
    scenes: [
      { scene: "bg-412", title: "Biblioteca de vidro à beira-mar" },
      { scene: "bg-306", title: "Biblioteca de vidro" },
      { scene: "bg-355", title: "Biblioteca pública" },
    ],
  },
  ocean: {
    sourcePage: "https://anibg.com/backgrounds/beach/",
    scenes: [
      { scene: "bg-399", title: "Mar escuro com farol" },
      { scene: "bg-008", title: "Praia vazia de verão" },
      { scene: "bg-055", title: "Píer de madeira" },
      { scene: "bg-054", title: "Cais do porto de pesca" },
      { scene: "bg-056", title: "Enseada rochosa" },
      { scene: "bg-058", title: "Estrada costeira" },
    ],
  },
  cyberpunk: {
    sourcePage: "https://anibg.com/backgrounds/cyberpunk-alley/",
    scenes: [
      { scene: "bg-346", title: "Beco cyberpunk na chuva" },
      { scene: "bg-170", title: "Cruzamento urbano à noite" },
      { scene: "bg-385", title: "Monotrilho futurista" },
      { scene: "bg-347", title: "Passarela futurista" },
    ],
  },
  messenger: {
    sourcePage: "https://anibg.com/backgrounds/living-room/",
    scenes: [
      { scene: "bg-462", title: "Sala de domingo chuvoso" },
      { scene: "bg-280", title: "Sala tatami" },
      { scene: "bg-278", title: "Sala com vista da baía" },
      { scene: "bg-467", title: "Sala de apartamento" },
    ],
  },
  editorial: {
    sourcePage: "https://anibg.com/backgrounds/library/",
    scenes: [
      { scene: "bg-411", title: "Galeria de madeira" },
      { scene: "bg-307", title: "Biblioteca galeria" },
      { scene: "bg-355", title: "Biblioteca pública" },
      { scene: "bg-461", title: "Estantes ao meio-dia" },
    ],
  },
  original: {
    sourcePage: "https://anibg.com/backgrounds/bedroom/",
    scenes: [
      { scene: "bg-452", title: "Quarto na hora azul" },
      { scene: "bg-439", title: "Quarto com brisa da varanda" },
      { scene: "bg-243", title: "Quarto cinematográfico" },
      { scene: "bg-184", title: "Quarto ao entardecer" },
    ],
  },
  gothic: {
    sourcePage: "https://anibg.com/backgrounds/castle/",
    scenes: [
      { scene: "bg-341", title: "Salão do trono" },
      { scene: "bg-342", title: "Castelo no topo da colina" },
      { scene: "bg-381", title: "Salão nobre" },
      { scene: "bg-430", title: "Ponte levadiça do castelo" },
    ],
  },
  bloody: {
    sourcePage: "https://anibg.com/backgrounds/castle/",
    scenes: [
      { scene: "bg-429", title: "Portão do castelo" },
      { scene: "bg-382", title: "Ponte levadiça" },
      { scene: "bg-430", title: "Pátio do castelo" },
    ],
  },
  violet: {
    sourcePage: "https://anibg.com/backgrounds/magic-library/",
    scenes: [
      { scene: "bg-380", title: "Biblioteca arcana" },
      { scene: "bg-427", title: "Arquivo estrelado" },
      { scene: "bg-337", title: "Cúpula de cristal" },
      { scene: "bg-339", title: "Conservatório de vidro" },
    ],
  },
  christmas: {
    sourcePage: "https://anibg.com/backgrounds/snowy-village/",
    scenes: [
      { scene: "bg-437", title: "Vila congelada à beira do lago" },
      { scene: "bg-352", title: "Escadarias do santuário na neve" },
      { scene: "bg-354", title: "Vila da ponte nevada" },
      { scene: "bg-459", title: "Quarto com kotatsu" },
    ],
  },
  carnival: {
    sourcePage: "https://anibg.com/backgrounds/festival/",
    scenes: [
      { scene: "bg-369", title: "Terraço de festa no rio" },
      { scene: "bg-327", title: "Praça de lanternas" },
      { scene: "bg-338", title: "Barracas de festival" },
      { scene: "bg-344", title: "Ponte do festival" },
    ],
  },
  june: {
    sourcePage: "https://anibg.com/backgrounds/festival/",
    scenes: [
      { scene: "bg-423", title: "Praça de festa junina" },
      { scene: "bg-326", title: "Escadarias de lanternas" },
      { scene: "bg-332", title: "Caminho do festival" },
      { scene: "bg-471", title: "Véspera do festival" },
    ],
  },
  "coffee-collage": {
    sourcePage: "/13fb6ff2f6176f2728bfb1d2d576a7d7.jpg",
    scenes: [
      { scene: "local-coffee-collage", title: "Coffee Collage", image: "/13fb6ff2f6176f2728bfb1d2d576a7d7.jpg" },
    ],
  },
  "rainy-mono": {
    sourcePage: "/00e6af38a4008b2ade85e12b451da9e7.jpg",
    scenes: [
      { scene: "local-rainy-mono", title: "Chuva na janela", image: "/00e6af38a4008b2ade85e12b451da9e7.jpg" },
    ],
  },
  "cherry-mono": {
    sourcePage: "/01bde16c2f3b949ed43dde72301537b5.jpg",
    scenes: [
      { scene: "local-cherry-mono", title: "Cherry em fita", image: "/01bde16c2f3b949ed43dde72301537b5.jpg" },
    ],
  },
  "mono-cats": {
    sourcePage: "/05af983b653821962e3c5c55548a3386.jpg",
    scenes: [
      { scene: "local-mono-cats", title: "Gatinhos e música", image: "/05af983b653821962e3c5c55548a3386.jpg" },
    ],
  },
  "winter-collage": {
    sourcePage: "/6c3b6bc9f79571f374e3711a301bf19d.jpg",
    scenes: [
      { scene: "local-winter-collage", title: "Inverno de papel", image: "/6c3b6bc9f79571f374e3711a301bf19d.jpg" },
    ],
  },
  "kawaii-pop": {
    sourcePage: "/d9950f60d550459dd0ed294b65639c13.jpg",
    scenes: [
      { scene: "local-kawaii-pop", title: "Kawaii Pop", image: "/d9950f60d550459dd0ed294b65639c13.jpg" },
    ],
  },
  "sakura-otaku": {
    sourcePage: "/17a09b5fa971fea933585a4b65a9d0f1.jpg",
    scenes: [
      { scene: "local-sakura-otaku", title: "Sakura Otaku", image: "/17a09b5fa971fea933585a4b65a9d0f1.jpg" },
    ],
  },
  "blue-melancholy": {
    sourcePage: "/73c5df7efb736128342133706db80053.jpg",
    scenes: [
      { scene: "local-blue-melancholy", title: "Flores azuis", image: "/73c5df7efb736128342133706db80053.jpg" },
    ],
  },
  "study-night": {
    sourcePage: "/5956e0e2177d4baad59893902dfbdf3a.jpg",
    scenes: [
      { scene: "local-study-night", title: "Study Night", image: "/5956e0e2177d4baad59893902dfbdf3a.jpg" },
    ],
  },
  "forest-playlist": {
    sourcePage: "/a735f3be7b92d3124e9a6c769b18e688_(1).jpg",
    scenes: [
      { scene: "local-forest-playlist", title: "Forest Playlist", image: "/a735f3be7b92d3124e9a6c769b18e688_(1).jpg" },
    ],
  },
  "delicate-bloom": {
    sourcePage: "/a094228063cad37b0bf454a55115a2d3.jpg",
    scenes: [
      { scene: "local-delicate-bloom", title: "Flores Delicadas", image: "/a094228063cad37b0bf454a55115a2d3.jpg" },
    ],
  },
  daydreamer: {
    sourcePage: "/bbec4f35218cb300b5b915d082b940c1.jpg",
    scenes: [
      { scene: "local-daydreamer", title: "Daydreamer", image: "/bbec4f35218cb300b5b915d082b940c1.jpg" },
    ],
  },
};

// As versões "Estética" têm cena ilustrada própria, desenhada no espírito da foto
// original — sem usar a imagem literal.
const ESTETICA_WALLPAPERS: Record<string, ThemeWallpaperSet> = {
  "coffee-collage-estetica": {
    sourcePage: "/scenes/coffee-collage.svg",
    scenes: [{ scene: "art-coffee-collage", title: "Vapor do café", image: "/scenes/coffee-collage.svg" }],
  },
  "rainy-mono-estetica": {
    sourcePage: "/scenes/rainy-mono.svg",
    scenes: [{ scene: "art-rainy-mono", title: "Cidade na garoa", image: "/scenes/rainy-mono.svg" }],
  },
  "cherry-mono-estetica": {
    sourcePage: "/scenes/cherry-mono.svg",
    scenes: [{ scene: "art-cherry-mono", title: "Galho de cereja", image: "/scenes/cherry-mono.svg" }],
  },
  "mono-cats-estetica": {
    sourcePage: "/scenes/mono-cats.svg",
    scenes: [{ scene: "art-mono-cats", title: "Gatinho de óculos", image: "/scenes/mono-cats.svg" }],
  },
  "winter-collage-estetica": {
    sourcePage: "/scenes/winter-collage.svg",
    scenes: [{ scene: "art-winter-collage", title: "Vila Nevada", image: "/scenes/winter-collage.svg" }],
  },
  "kawaii-pop-estetica": {
    sourcePage: "/scenes/kawaii-pop.svg",
    scenes: [{ scene: "art-kawaii-pop", title: "Céu de algodão doce", image: "/scenes/kawaii-pop.svg" }],
  },
  "sakura-otaku-estetica": {
    sourcePage: "/scenes/sakura-otaku.svg",
    scenes: [{ scene: "art-sakura-otaku", title: "Rua das cerejeiras", image: "/scenes/sakura-otaku.svg" }],
  },
  "blue-melancholy-estetica": {
    sourcePage: "/scenes/blue-melancholy.svg",
    scenes: [{ scene: "art-blue-melancholy", title: "Lago sob a lua", image: "/scenes/blue-melancholy.svg" }],
  },
  "study-night-estetica": {
    sourcePage: "/scenes/study-night.svg",
    scenes: [{ scene: "art-study-night", title: "Abajur na mesa", image: "/scenes/study-night.svg" }],
  },
  "forest-playlist-estetica": {
    sourcePage: "/scenes/forest-playlist.svg",
    scenes: [{ scene: "art-forest-playlist", title: "Raios na mata", image: "/scenes/forest-playlist.svg" }],
  },
  "delicate-bloom-estetica": {
    sourcePage: "/scenes/delicate-bloom.svg",
    scenes: [{ scene: "art-delicate-bloom", title: "Buquê no escuro", image: "/scenes/delicate-bloom.svg" }],
  },
  "daydreamer-estetica": {
    sourcePage: "/scenes/daydreamer.svg",
    scenes: [{ scene: "art-daydreamer", title: "Poente de outono", image: "/scenes/daydreamer.svg" }],
  },
};

export const THEME_WALLPAPERS: Record<ThemeId, ThemeWallpaperSet> = {
  ...THEME_WALLPAPER_BASES,
  ...AESTHETIC_WALLPAPERS,
  // Gêmeas Estética: o anime do tema entra como padrão e o desenho próprio
  // fica guardado no fim da lista, como opção extra.
  ...Object.fromEntries(
    Object.entries(ESTETICA_WALLPAPERS).map(([twin, art]) => {
      const anime = AESTHETIC_WALLPAPERS[twin];
      return [twin, anime ? { ...anime, scenes: [...anime.scenes, ...art.scenes] } : art];
    }),
  ),
} as Record<ThemeId, ThemeWallpaperSet>;

export function getThemeScenes(theme: ThemeId): WallpaperScene[] {
  return (THEME_WALLPAPERS[theme] ?? THEME_WALLPAPERS.original).scenes;
}

export function getThemeWallpaperUrl(
  theme: ThemeId,
  mode: "dark" | "light" | "original",
  midnightMode = false,
  sceneIndex = 0,
): string {
  const scenes = getThemeScenes(theme);
  const scene = scenes[Math.min(Math.max(sceneIndex, 0), scenes.length - 1)] ?? scenes[0]!;
  const time: WallpaperTime = midnightMode || mode === "dark"
    ? "night"
    : mode === "light"
      ? "day"
      : defaultTime(theme);

  return scene.image ?? `https://anibg.com/i/s/${scene.scene}/${time}-1920.jpg`;
}

function defaultTime(theme: ThemeId): WallpaperTime {
  // Original look of each vibe's classic scene, kept from the curated mapping.
  const curated: Partial<Record<ThemeId, WallpaperTime>> = {
    y2k: "sunset",
    "y2k-night": "night",
    vaporwave: "sunset",
    arcade: "sunset",
    terminal: "night",
    vinyl: "sunset",
    silver: "night",
    urban: "sunset",
    cloud: "sunset",
    anime: "day",
    scrapbook: "day",
    angelic: "day",
    peach: "day",
    celestial: "night",
    cafe: "sunset",
    rain: "night",
    forest: "day",
    cinematic: "night",
    glass: "day",
    ocean: "night",
    cyberpunk: "night",
    messenger: "night",
    editorial: "day",
    original: "sunset",
    gothic: "night",
    bloody: "night",
    violet: "night",
    christmas: "night",
    carnival: "night",
    june: "sunset",
  };
  return curated[theme] ?? "day";
}

export function getThemeWallpaperInfo(theme: ThemeId) {
  const set = THEME_WALLPAPERS[theme] ?? THEME_WALLPAPERS.original;
  return { ...set.scenes[0]!, sourcePage: set.sourcePage };
}
