import { createFileRoute } from "@tanstack/react-router";
import { generateText } from "ai";
import {
  createGeminiProvider,
  GEMINI_MODELS,
  parseApiKeyList,
  resolveGeminiModelId,
} from "@/lib/ai-gateway.server";

type AiSearchBody = {
  question?: string;
  geminiKeys?: string | null;
  geminiModel?: string | null;
};

const SEARCH_SYSTEM = [
  "Você transforma uma pergunta em linguagem natural em palavras-chave para busca literal em mensagens de roleplay.",
  "Devolva APENAS um array JSON de 2 a 6 palavras ou trechos curtos que provavelmente aparecem VERBATIM nas mensagens relevantes.",
  'Formato: ["palavra1","trecho curto","palavra3"].',
  "Prefira substantivos concretos, nomes, lugares e objetos da pergunta; não use palavras abstratas genéricas.",
  'Exemplo: "quando eles visitaram a torre?" → ["torre"].',
].join(" ");

function parseKeywords(raw: string): string[] {
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is string => typeof x === "string" && x.trim().length > 1)
      .slice(0, 6)
      .map((k) => k.trim());
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/api/ai-search")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as AiSearchBody;
        const question = (body.question ?? "").trim().slice(0, 500);
        if (!question) return Response.json({ error: "Pergunta vazia." }, { status: 400 });
        const keys = parseApiKeyList(body.geminiKeys);
        if (keys.length === 0) {
          return Response.json(
            { error: "Adicione uma chave grátis do Google Gemini em Ajustes para buscar com IA." },
            { status: 400 },
          );
        }
        const chosen = resolveGeminiModelId(body.geminiModel);
        const models = [chosen, ...GEMINI_MODELS.filter((m) => m !== chosen)];

        let lastError: unknown = null;
        for (const modelId of models) {
          for (const key of keys) {
            try {
              const { text } = await generateText({
                model: createGeminiProvider(key)(modelId),
                maxRetries: 1,
                temperature: 0.1,
                system: SEARCH_SYSTEM,
                prompt: question,
              });
              const keywords = parseKeywords(text);
              if (keywords.length) return Response.json({ keywords });
            } catch (error) {
              lastError = error;
            }
          }
        }
        const msg =
          lastError instanceof Error
            ? lastError.message
            : "A IA não conseguiu interpretar a busca agora.";
        return Response.json({ error: msg }, { status: 502 });
      },
    },
  },
});
