import type { ThemeId } from "@/lib/appearance";

export type AmbientChannel = {
  id: string;
  name: string;
  description: string;
  streamUrl: string;
  fallbackUrl?: string;
  siteUrl: string;
};

export type SyntheticSound = {
  id: string;
  name: string;
  description: string;
  kind: "rain" | "storm" | "waves" | "fire" | "wind" | "brown" | "pages" | "fabric";
};

function radio(
  id: string,
  streamId: string,
  name: string,
  description: string,
): AmbientChannel {
  return {
    id,
    name,
    description,
    streamUrl: `https://ice1.somafm.com/${streamId}-128-mp3`,
    fallbackUrl: `https://ice2.somafm.com/${streamId}-128-mp3`,
    siteUrl: `https://somafm.com/${streamId}/`,
  };
}

// Rádios calmas e aconchegantes (internet). As primeiras são as favoritas de sempre.
export const AMBIENT_CHANNELS: AmbientChannel[] = [
  {
    id: "lush",
    name: "Melodias Exuberantes",
    description: "Vocais suaves e eletrônica calma para acompanhar a leitura.",
    streamUrl: "https://ice1.somafm.com/lush-128-mp3",
    fallbackUrl: "https://ice2.somafm.com/lush-128-mp3",
    siteUrl: "https://somafm.com/lush/",
  },
  {
    id: "groove",
    name: "Salão do Groove (Lo-fi)",
    description: "Batidas lo-fi e jazz de fundo, o clássico para relaxar.",
    streamUrl: "https://ice1.somafm.com/groovesalad-128-mp3",
    fallbackUrl: "https://ice2.somafm.com/groovesalad-128-mp3",
    siteUrl: "https://somafm.com/groovesalad/",
  },
  {
    id: "drone",
    name: "Zona Drone",
    description: "Texturas ambientais longas, quase silêncio, para dormir.",
    streamUrl: "https://ice1.somafm.com/dronezone-128-mp3",
    fallbackUrl: "https://ice2.somafm.com/dronezone-128-mp3",
    siteUrl: "https://somafm.com/dronezone/",
  },
  {
    id: "space",
    name: "Estação Espacial",
    description: "Ambiente espacial sereno, como flutuar entre estrelas.",
    streamUrl: "https://ice1.somafm.com/deepspaceone-128-mp3",
    fallbackUrl: "https://ice2.somafm.com/deepspaceone-128-mp3",
    siteUrl: "https://somafm.com/deepspaceone/",
  },
  {
    id: "secret",
    name: "Agente Secreto (Jazz)",
    description: "Jazz de filme de espião, clássico e tranquilo.",
    streamUrl: "https://ice1.somafm.com/secretagent-128-mp3",
    fallbackUrl: "https://ice2.somafm.com/secretagent-128-mp3",
    siteUrl: "https://somafm.com/secretagent/",
  },
  radio("beatblender", "beatblender", "Café com Batida", "Lo-fi de cafeteria: house suave e downtempo."),
  radio("fluid", "fluid", "Fluido", "Hip-hop instrumental e soul líquido, sem pressa."),
  radio("sonicuniverse", "sonicuniverse", "Jazz de Universo", "Jazz de vanguarda suave para concentrar."),
  radio("folkfwd", "folkfwd", "Folk Aconchegante", "Folk indie caseiro, como cobertor de lã."),
  radio("thistle", "thistle", "Raízes Celtas", "Celtas e folk de raiz, místico e sereno."),
];

// Trilhas dedicadas a cada vibe do app, com o estilo que combina com o tema.
export const THEME_RADIOS: AmbientChannel[] = [
  radio("cliqhop", "cliqhop", "Blips e Beeps", "Eletrônica pixelada e brincalhona, cara de videogame."),
  radio("defcon", "defcon", "Fliperama Eletrônico", "Eletrônica acelerada, energia de fliperama lotado."),
  radio("vaporwaves", "vaporwaves", "Vaporwaves", "Vaporwave puro: nostalgia ensolarada de fita cassete."),
  radio("u80s", "u80s", "Sintetizador 80s", "Synthpop e new wave dos anos 80 para a noite retrô."),
  radio("insound", "insound", "Pop Vintage", "Pop europeu dos anos 60 e 70, charmoso e nostálgico."),
  radio("7soul", "7soul", "Soul de Vinil", "Soul antigo de compactos, perfeito para girar discos."),
  radio("seventies", "seventies", "Anos 70", "Clássicos setentistas para a cidade nostálgica."),
  radio("spacestation", "spacestation", "Estação Espacial Soma", "Eletrônica espaçada para dormir entre nuvens."),
  radio("indiepop", "indiepop", "Indie Pop", "Pop indie alegre e colorido, céu kawaii."),
  radio("digitalis", "digitalis", "Rock Analógico", "Rock afetado pelo digital, minimalista e textual."),
  radio("bootliquor", "bootliquor", "Americana Caseira", "Raízes country aconchegantes para a hora azul."),
  radio("thetrip", "thetrip", "Viagem Progressiva", "House progressivo e trance, magia em camadas."),
  radio("suburbsofgoa", "suburbsofgoa", "Batidas de Goa", "Batidas do mundo com sotaque quente e dançante."),
  radio("reggae", "reggae", "Reggae Pesado", "Reggae de raiz, muita energia de folia."),
  radio("xmasrocks", "xmasrocks", "Natal Rock", "Rock natalino para a vila congelada."),
  radio("doomed", "doomed", "Sombrio Industrial", "Industrial sombrio e ambiente macabro."),
  radio("metal", "metal", "Metal Detector", "Metal sombrio, do doom ao thrash."),
  radio("illstreet", "illstreet", "Lounge Vintage", "Lounge dos anos 50, sala de estar com charme antigo."),
];

// Cada vibe tem sua trilha dedicada (ids de THEME_RADIOS; "chuva" e "ondas" são sons gerados no app).
export const THEME_RADIO_BY_THEME: Record<ThemeId, string> = {
  y2k: "cliqhop",
  "y2k-night": "u80s",
  vaporwave: "vaporwaves",
  arcade: "defcon",
  terminal: "insound",
  vinyl: "7soul",
  silver: "beatblender",
  urban: "seventies",
  cloud: "spacestation",
  anime: "indiepop",
  scrapbook: "folkfwd",
  angelic: "lush",
  peach: "suburbsofgoa",
  celestial: "space",
  cafe: "groove",
  rain: "chuva",
  forest: "vento",
  cinematic: "secret",
  glass: "sonicuniverse",
  ocean: "ondas",
  cyberpunk: "metal",
  messenger: "fluid",
  editorial: "digitalis",
  original: "lareira",
  gothic: "metal",
  bloody: "doomed",
  violet: "thetrip",
  christmas: "xmasrocks",
  carnival: "reggae",
  june: "suburbsofgoa",
  "coffee-collage": "groove",
  "rainy-mono": "chuva",
  "cherry-mono": "7soul",
  "mono-cats": "illstreet",
  "winter-collage": "xmasrocks",
  "kawaii-pop": "indiepop",
  "sakura-otaku": "folkfwd",
  "blue-melancholy": "secret",
  "study-night": "fluid",
  "forest-playlist": "vento",
  "delicate-bloom": "lush",
  daydreamer: "secret",
  juminocore: "lush",
  "heiseiretro-core": "u80s",
  "shoujo-core": "indiepop",
  "cottagore-core": "folkfwd",
  "clean-core": "digitalis",
  "y2k-bubblegum": "cliqhop",
  "galaxy-2016": "spacestation",
  "glitch-core": "defcon",
  goblincore: "vento",
  "decora-core": "indiepop",
  "frutiger-aero": "ondas",
  "weird-core": "drone",
  "angel-core": "lush",
  "trauma-core": "doomed",
  "paris-pink-aesthetic": "7soul",
  "dream-core": "spacestation",
  "tropical-core": "suburbsofgoa",
  scenecore: "u80s",
  coquette: "lush",
  candycore: "indiepop",
  morute: "drone",
  cleancore: "digitalis",
  angelcore: "lush",
  cottagecore: "folkfwd",
  cutecore: "indiepop",
  cybercore: "metal",
  poolrooms: "drone",
  dreamcore: "spacestation",
  glitchcore: "defcon",
  weirdcore: "drone",
  animecore: "indiepop",
  hopecore: "lush",
  meatcore: "doomed",
  "dark-academy": "illstreet",
  fairycore: "lush",
  webcore: "cliqhop",
  "liminal-space": "drone",
  arcadecore: "defcon",
  "coffee-collage-estetica": "groove",
  "rainy-mono-estetica": "chuva",
  "cherry-mono-estetica": "7soul",
  "mono-cats-estetica": "illstreet",
  "winter-collage-estetica": "xmasrocks",
  "kawaii-pop-estetica": "indiepop",
  "sakura-otaku-estetica": "folkfwd",
  "blue-melancholy-estetica": "secret",
  "study-night-estetica": "fluid",
  "forest-playlist-estetica": "vento",
  "delicate-bloom-estetica": "lush",
  "daydreamer-estetica": "secret",
};

// Sons gerados pelo próprio navegador: funcionam até sem internet. Misturáveis com as rádios.
export const NATURE_SOUNDS: SyntheticSound[] = [
  {
    id: "chuva",
    name: "Chuva na Janela",
    description: "Chuva constante e calma no vidro, sem nada mais.",
    kind: "rain",
  },
  {
    id: "tempestade",
    name: "Tempestade",
    description: "Chuva forte com trovões distantes de vez em quando.",
    kind: "storm",
  },
  {
    id: "ondas",
    name: "Ondas do Mar",
    description: "Maré subindo e descendo, devagar, sem parar.",
    kind: "waves",
  },
  {
    id: "lareira",
    name: "Lareira",
    description: "Fogo crepitando macio, aconchego de cabana no inverno.",
    kind: "fire",
  },
  {
    id: "vento",
    name: "Vento na Floresta",
    description: "Brisa constante passando pelas folhas, sem pássaros.",
    kind: "wind",
  },
];

// ASMR calmo: sem agudos nem estalos altos, para quem quer quase silêncio.
export const ASMR_SOUNDS: SyntheticSound[] = [
  {
    id: "asmr-sussurro",
    name: "Sussurro Suave",
    description: "Ruído marrom abafado, como um sussurro longe: quase silêncio.",
    kind: "brown",
  },
  {
    id: "asmr-paginas",
    name: "Virar de Páginas",
    description: "Páginas virando devagar, bem baixinho, sem estalos.",
    kind: "pages",
  },
  {
    id: "asmr-tecido",
    name: "Tecido Macio",
    description: "Fricção lenta de tecido, como um cobertor sendo arrumado.",
    kind: "fabric",
  },
];

export const LEITURINHA_KEY = "lumen-leiturinha-v1";

export type LeiturinhaState = {
  channelId: string | null;
  volume: number;
  youtubeId: string | null;
};

export const DEFAULT_LEITURINHA: LeiturinhaState = { channelId: null, volume: 50, youtubeId: null };

/** Extrai o ID de vídeo de qualquer formato de link do YouTube. */
export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([\w-]{11})/i,
    /(?:youtu\.be\/)([\w-]{11})/i,
    /(?:youtube\.com\/embed\/)([\w-]{11})/i,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/i,
    /(?:youtube\.com\/live\/)([\w-]{11})/i,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return /^[\w-]{11}$/.test(trimmed) ? trimmed : null;
}

export function findAllSounds(): { id: string; kind: SyntheticSound["kind"] | "radio" }[] {
  return [
    ...AMBIENT_CHANNELS.map((c) => ({ id: c.id, kind: "radio" as const })),
    ...THEME_RADIOS.map((c) => ({ id: c.id, kind: "radio" as const })),
    ...NATURE_SOUNDS.map((s) => ({ id: s.id, kind: s.kind })),
    ...ASMR_SOUNDS.map((s) => ({ id: s.id, kind: s.kind })),
  ];
}

export function normalizeLeiturinha(value: unknown): LeiturinhaState {
  if (!value || typeof value !== "object") return { ...DEFAULT_LEITURINHA };
  const v = value as Record<string, unknown>;
  const known = findAllSounds().some((s) => s.id === v["channelId"]);
  return {
    channelId: known ? (v["channelId"] as string) : null,
    volume:
      typeof v["volume"] === "number" && Number.isFinite(v["volume"])
        ? Math.min(100, Math.max(0, v["volume"]))
        : 50,
    youtubeId:
      typeof v["youtubeId"] === "string" && /^[\w-]{11}$/.test(v["youtubeId"])
        ? v["youtubeId"]
        : null,
  };
}
