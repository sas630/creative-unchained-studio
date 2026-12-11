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
  id: "chuva" | "tempestade" | "ondas";
  name: string;
  description: string;
  kind: "rain" | "storm" | "waves";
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

// Rádios online gratuitas e livres. Requerem internet; se cair, o player avisa com educacao.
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
];

// Trilhas dedicadas a cada vibe do app, com o estilo que combina com o tema.
export const THEME_RADIOS: AmbientChannel[] = [
  radio("cliqhop", "cliqhop", "Blips e Beeps", "Eletrônica pixelada e brincalhona, cara de videogame."),
  radio("defcon", "defcon", "Fliperama Eletrônico", "Eletrônica acelerada, energia de fliperama lotado."),
  radio("vaporwaves", "vaporwaves", "Vaporwaves", "Vaporwave puro: nostalgia ensolarada de fita cassete."),
  radio("u80s", "u80s", "Sintetizador 80s", "Synthpop e new wave dos anos 80 para a noite retrô."),
  radio("insound", "insound", "Pop Vintage", "Pop europeu dos anos 60 e 70, charmoso e nostálgico."),
  radio("7soul", "7soul", "Soul de Vinil", "Soul antigo de compactos, perfeito para girar discos."),
  radio("beatblender", "beatblender", "Batida Profunda", "House e downtempo sofisticados para o rooftop."),
  radio("seventies", "seventies", "Anos 70", "Clássicos setentistas para a cidade nostálgica."),
  radio("spacestation", "spacestation", "Estação Espacial Soma", "Eletrônica espaçada para dormir entre nuvens."),
  radio("indiepop", "indiepop", "Indie Pop", "Pop indie alegre e colorido, céu kawaii."),
  radio("folkfwd", "folkfwd", "Folk do Diário", "Folk indie caseiro, como colar recortes no caderno."),
  radio("digitalis", "digitalis", "Rock Analógico", "Rock afetado pelo digital, minimalista e textual."),
  radio("sonicuniverse", "sonicuniverse", "Jazz de Vidro", "Jazz de vanguarda claro e geométrico."),
  radio("bootliquor", "bootliquor", "Americana Caseira", "Raízes country aconchegantes para a hora azul."),
  radio("thetrip", "thetrip", "Viagem Progressiva", "House progressivo e trance, magia em camadas."),
  radio("suburbsofgoa", "suburbsofgoa", "Batidas de Goa", "Batidas do mundo com sotaque quente e dançante."),
  radio("reggae", "reggae", "Reggae Pesado", "Reggae de raiz, muita energia de folia."),
  radio("xmasrocks", "xmasrocks", "Natal Rock", "Rock natalino para a vila congelada."),
  radio("thistle", "thistle", "Raízes Celtas", "Celtas e folk de raiz, místico e terroso."),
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
  forest: "thistle",
  cinematic: "secret",
  glass: "sonicuniverse",
  ocean: "ondas",
  cyberpunk: "metal",
  messenger: "illstreet",
  editorial: "digitalis",
  original: "bootliquor",
  gothic: "metal",
  bloody: "doomed",
  violet: "thetrip",
  christmas: "xmasrocks",
  carnival: "reggae",
  june: "suburbsofgoa",
};

// Sons gerados pelo próprio navegador: funcionam até sem internet.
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
];

export const LEITURINHA_KEY = "lumen-leiturinha-v1";

export type LeiturinhaState = {
  channelId: string | null;
  volume: number;
};

export const DEFAULT_LEITURINHA: LeiturinhaState = { channelId: null, volume: 50 };

export function findAllSounds(): { id: string; kind: "radio" | "rain" | "storm" | "waves" }[] {
  return [
    ...AMBIENT_CHANNELS.map((c) => ({ id: c.id, kind: "radio" as const })),
    ...THEME_RADIOS.map((c) => ({ id: c.id, kind: "radio" as const })),
    ...NATURE_SOUNDS.map((s) => ({ id: s.id, kind: s.kind })),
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
  };
}
