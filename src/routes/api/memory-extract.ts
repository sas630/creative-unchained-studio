import { createFileRoute } from "@tanstack/react-router";
import { generateText } from "ai";
import {
  createGeminiProvider,
  GEMINI_MODELS,
  parseApiKeyList,
  resolveGeminiModelId,
} from "@/lib/ai-gateway.server";

type MemoryExtractBody = {
  transcript?: string;
  geminiKeys?: string | null;
  geminiModel?: string | null;
};

type ExtractedMemory = { content: string; category?: string };

const EXTRACT_SYSTEM = [
  "Você extrai memórias de uma cena de roleplay para manter a coerência da história.",
  "Do trecho fornecido, extraia fatos canônicos que a IA deve lembrar nas próximas falas:",
  "fatos marcantes, regras do universo/magia, personagens introduzidos ou detalhes deles, e eventos importantes.",
  "Devolva APENAS um array JSON (sem markdown, sem comentários) no formato:",
  '[{"content":"fato curto e objetivo","category":"fato|regra|personagem|evento"}]',
  "Cada item: uma frase em português, no máximo 200 caracteres. Máximo 8 itens.",
  "Não invente nada que não esteja no trecho. Se não houver nada relevante, devolva [].",
].join(" ");

function parseMemories(raw: string): ExtractedMemory[] {
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(["fato", "regra", "personagem", "evento"]);
    return parsed
      .filter(
        (x): x is ExtractedMemory =>
          typeof (x as ExtractedMemory)?.content === "string" && (x as ExtractedMemory).content.trim().length > 3,
      )
      .slice(0, 8)
      .map((m) => ({ content: m.content.trim().slice(0, 300), category: valid.has(m.category ?? "") ? m.category : "fato" }));
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/api/memory-extract")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as MemoryExtractBody;
        const transcript = (body.transcript ?? "").trim().slice(-24000);
        if (!transcript) {
          return Response.json({ error: "Nada para extrair ainda." }, { status: 400 });
        }
        const keys = parseApiKeyList(body.geminiKeys);
        if (keys.length === 0) {
          return Response.json(
            { error: "Adicione uma chave grátis do Google Gemini em Ajustes para extrair memórias." },
            { status: 400 },
          );
        }
        const chosen = resolveGeminiModelId(body.geminiModel);
        const models = [chosen, ...GEMINI_MODELS.filter((m) => m !== chosen)];

        type GatewayError = Error & { statusCode?: number; responseBody?: string };
        const isAuthFailure = (err: GatewayError) =>
          err.statusCode === 401 ||
          err.statusCode === 403 ||
          /API_KEY_INVALID|Invalid Auth key|PERMISSION_DENIED/i.test(err.responseBody ?? "");
        const isModelUnavailable = (err: GatewayError) =>
          err.statusCode === 404 || /not found|is not supported|doesn't exist/i.test(err.responseBody ?? "");
        const isQuota = (err: GatewayError) =>
          err.statusCode === 429 || /quota|resource.?exhausted|rate.?limit/i.test(err.responseBody ?? "");

        let lastError: unknown = null;
        let quotaKeys = 0;
        outer: for (const modelId of models) {
          for (const key of keys) {
            try {
              const { text } = await generateText({
                model: createGeminiProvider(key)(modelId),
                maxRetries: 1,
                temperature: 0.2,
                system: EXTRACT_SYSTEM,
                prompt: transcript,
              });
              const memories = parseMemories(text);
              return Response.json({ memories });
            } catch (error) {
              const err = error as GatewayError;
              lastError = err;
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
            ? quotaKeys >= keys.length && (lastError as GatewayError).statusCode === 429
              ? "As chaves do Google chegaram ao limite por agora. As cotas grátis recarregam por volta da meia-noite (horário do Pacific)."
              : lastError.message
            : "Não foi possível extrair memórias.";
        return Response.json({ error: msg }, { status: 502 });
      },
    },
  },
});
