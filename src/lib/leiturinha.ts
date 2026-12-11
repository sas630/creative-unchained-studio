export type AmbientChannel = {
  id: string;
  name: string;
  description: string;
  streamUrl: string;
  fallbackUrl?: string;
  siteUrl: string;
};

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

export const LEITURINHA_KEY = "lumen-leiturinha-v1";

export type LeiturinhaState = {
  channelId: string | null;
  volume: number;
};

export const DEFAULT_LEITURINHA: LeiturinhaState = { channelId: null, volume: 50 };

export function normalizeLeiturinha(value: unknown): LeiturinhaState {
  if (!value || typeof value !== "object") return { ...DEFAULT_LEITURINHA };
  const v = value as Record<string, unknown>;
  return {
    channelId: AMBIENT_CHANNELS.find((c) => c.id === v["channelId"])?.id ?? null,
    volume:
      typeof v["volume"] === "number" && Number.isFinite(v["volume"])
        ? Math.min(100, Math.max(0, v["volume"]))
        : 50,
  };
}
