import { createFileRoute } from "@tanstack/react-router";
import { parseApiKeyList } from "@/lib/ai-gateway.server";

type SceneImageBody = {
  context?: string;
  style?: string;
  characterName?: string;
  userName?: string;
  geminiKeys?: string | null;
};

type GeminiPart = { text?: string; inlineData?: { mimeType: string; data: string } };
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  error?: { message?: string };
};

const STYLES: Record<string, string> = {
  original:
    "Ilustração no estilo da própria obra: fiel ao tom e à ambientação da cena, cores equilibradas, composição clara.",
  anime:
    "Estilo anime: linhas limpas, cores vibrantes, sombreamento cel-shading, expressões expressivas, fundo detalhado à la anime moderno.",
  manga:
    "Estilo mangá: preto e branco com retículas (screentones), traço de tinta, painel dinâmico, hachuras para luz e sombra.",
  digital:
    "Ilustração digital pintada: pinceladas visíveis, iluminação dramática, rico em detalhes, estilo concept art de fantasia.",
  cinematic:
    "Still cinematográfico: enquadramento de filme, profundidade de campo rasa, iluminação volumétrica, grão sutil, cor gradeada de cinema.",
};

const SCENE_SYSTEM = [
  "Você gera imagens ilustrando uma cena de roleplay.",
  "A partir do contexto da conversa, crie UMA imagem do momento mais marcante da cena.",
  "Nunca inclua texto, letras, legendas ou marcas d'água na imagem.",
  "Mantenha coerência com os personagens e o cenário descritos no contexto.",
  "Responda apenas com a imagem.",
].join(" ");

// Modelos de imagem atuais do tier gratuito. Os antigos (gemini-2.5-flash-image,
// gemini-2.0-…-image-generation) respondem 404 para chaves novas do AI Studio.
const IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-flash-image-latest",
  "gemini-2.5-flash-image",
];
// O proxy do preview encerra requisições longas (~25s): manter bem abaixo disso.
const IMAGE_TIMEOUT_MS = 24_000;

type GeminiError = Error & { statusCode?: number; responseBody?: string };

function isAuthFailure(err: GeminiError) {
  const body = err.responseBody ?? "";
  return (
    err.statusCode === 401 ||
    err.statusCode === 403 ||
    /API_KEY_INVALID|Invalid Auth key|PERMISSION_DENIED/i.test(body)
  );
}

function isModelUnavailable(err: GeminiError) {
  return (
    err.statusCode === 404 ||
    /not found|is not supported|doesn't exist|não está disponível/i.test(err.responseBody ?? "")
  );
}

function isQuota(err: GeminiError) {
  return err.statusCode === 429 || /quota|resource.?exhausted|rate.?limit/i.test(err.responseBody ?? "");
}

function friendlyMessage(err: GeminiError, exhaustedAllKeys: boolean) {
  if (exhaustedAllKeys && err.statusCode === 429) {
    return "As chaves do Google chegaram ao limite de imagens por agora. As cotas grátis recarregam por volta da meia-noite (horário do Pacific).";
  }
  return err.message || "Não foi possível gerar a imagem.";
}

async function generateSceneImage(
  model: string,
  key: string,
  body: SceneImageBody,
  signal?: AbortSignal,
): Promise<{ mimeType: string; data: string }> {
  const stylePrompt = STYLES[body.style ?? "original"] ?? STYLES.original;
  const who = [body.characterName, body.userName].filter(Boolean).join(", ") || "os personagens";
  const prompt = [
    `Cena de roleplay entre: ${who}.`,
    body.context ? `Contexto recente da conversa:\n"""\n${body.context.slice(-6000)}\n"""` : "",
    `Estilo visual: ${stylePrompt}`,
    "Ilustre o momento mais visual e emocional da cena, com os personagens reconhecíveis e o ambiente coerente.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SCENE_SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["IMAGE"], temperature: 0.9 },
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(
      new Error(text.match(/"message":\s*"([^"]+)"/)?.[1] ?? `HTTP ${res.status}`),
      { statusCode: res.status, responseBody: text },
    );
  }
  const json = (await res.json()) as GeminiResponse;
  for (const part of json.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.data) {
      return { mimeType: part.inlineData.mimeType || "image/png", data: part.inlineData.data };
    }
  }
  const finish = json.candidates?.[0]?.finishReason;
  throw new Error(
    finish && /SAFETY|PROHIBITED|BLOCKLIST|SPII|IMAGE_SAFETY|RECITATION/i.test(finish)
      ? "O filtro do Google bloqueou esta cena. Tente outro momento ou ajuste o texto."
      : json.error?.message || "Resposta sem imagem.",
  );
}

export const Route = createFileRoute("/api/scene-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as SceneImageBody;
        const keys = parseApiKeyList(body.geminiKeys);
        if (keys.length === 0) {
          return Response.json(
            { error: "Adicione uma chave grátis do Google Gemini em Ajustes para gerar imagens." },
            { status: 400 },
          );
        }
        const style = body.style && STYLES[body.style] ? body.style : "original";
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), IMAGE_TIMEOUT_MS);
        try {
          let lastError: GeminiError | null = null;
          let quotaKeys = 0;
          outer: for (const model of IMAGE_MODELS) {
            for (const key of keys) {
              if (ac.signal.aborted) break outer;
              try {
                const img = await generateSceneImage(model, key, body, ac.signal);
                return Response.json({
                  dataUrl: `data:${img.mimeType};base64,${img.data}`,
                  style,
                });
              } catch (error) {
                const err = error as GeminiError;
                lastError = err;
                if (ac.signal.aborted) break outer;
                if (isAuthFailure(err) || isModelUnavailable(err)) continue; // próxima chave/modelo
                if (isQuota(err)) {
                  quotaKeys += 1;
                  continue; // cota desta chave estourou: tenta a próxima
                }
                if (err.statusCode === 400) continue; // pedido recusado: pode ser modelo
                break outer; // erro desconhecido: não queima as demais chaves
              }
            }
          }
          const msg =
            lastError instanceof Error
              ? ac.signal.aborted
                ? "O Google demorou demais para pintar a cena. Tente de novo em instantes."
                : friendlyMessage(lastError, quotaKeys >= keys.length)
              : "Não foi possível gerar a imagem.";
          return Response.json({ error: msg }, { status: 502 });
        } finally {
          clearTimeout(timer);
        }
      },
    },
  },
});
