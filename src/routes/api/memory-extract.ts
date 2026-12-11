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
  existingMemories?: { subject?: string | null; detail?: string | null; content?: string }[];
  geminiKeys?: string | null;
  geminiModel?: string | null;
};

type ExtractedMemory = {
  subject: string;
  detail: string;
  category: string;
  importance: string;
};

const VALID_CATEGORIES = new Set(["fato", "regra", "personagem", "evento", "cenario", "fala"]);
const VALID_IMPORTANCE = new Set(["alta", "media", "baixa"]);

const EXTRACT_SYSTEM = [
  "Você extrai memórias de uma cena de roleplay para manter a coerência da história.",
  "Do trecho fornecido, extraia APENAS novidades canônicas que mudam o rumo ou a coerência da história:",
  "morte/aliança de personagem, regra nova do universo ou do cenário, ferimento, promessa, fala marcante, evento importante.",
  "Ignore fofoca inútil, pequeno talk e o que já estiver na lista de memórias existentes (não repita nada que já esteja lá).",
  "Se um item novo ATUALIZA um fato existente (ex.: ferimento piorou, personagem mudou de estado), devolva com o MESMO subject e o detail atualizado.",
  "Devolva APENAS um objeto JSON (sem markdown, sem comentários) no formato:",
  '{"memories":[{"category":"fato|regra|personagem|evento|cenario|fala","subject":"título curto","detail":"fato objetivo","importance":"alta|media|baixa"}]}',
  "subject: até 60 caracteres. detail: uma frase em português, no máximo 250 caracteres. Máximo 6 itens.",
  "Não invente nada que não esteja no trecho. Se não houver nada de relevante e novo, devolva {\"memories\":[]}.",
].join(" ");

function parseMemories(raw: string): ExtractedMemory[] {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const text = fenced ? fenced[1].trim() : trimmed;
  // Modelos podem devolver o objeto {"memories":[...]} do contrato novo ou um
  // array puro (contrato antigo); aceitamos os dois.
  const obj = text.match(/\{[\s\S]*\}/)?.[0];
  const arr = text.match(/\[[\s\S]*\]/)?.[0];
  const candidate = text.trimStart().startsWith("[") ? (arr ?? obj ?? "") : (obj ?? arr ?? "");
  if (!candidate) return [];
  try {
    const parsed = JSON.parse(candidate) as { memories?: unknown } | unknown[];
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.memories) ? parsed.memories : [];
    const out: ExtractedMemory[] = [];
    for (const item of list as { subject?: unknown; detail?: unknown; content?: unknown; category?: unknown; importance?: unknown }[]) {
      const subject = typeof item.subject === "string" ? item.subject.trim() : "";
      const detail = typeof item.detail === "string" ? item.detail.trim() : typeof item.content === "string" ? item.content.trim() : "";
      if (detail.length <= 3 && subject.length <= 3) continue;
      out.push({
        subject: subject.slice(0, 80) || detail.slice(0, 60),
        detail: detail.slice(0, 400) || subject,
        category: VALID_CATEGORIES.has(String(item.category)) ? String(item.category) : "fato",
        importance: VALID_IMPORTANCE.has(String(item.importance)) ? String(item.importance) : "media",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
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
        const existing = (body.existingMemories ?? []).slice(0, 120).map((m) =>
          normalize(`${m.subject ?? ""} ${m.detail ?? ""} ${m.content ?? ""}`),
        ).filter(Boolean);
        const existingIndex = existing.length
          ? `MEMÓRIAS JÁ SALVAS (não repita; para atualizar, use o mesmo subject):\n${existing.map((e) => `- ${e}`).join("\n")}`
          : "";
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
                prompt: [existingIndex, transcript].filter(Boolean).join("\n\n"),
              });
              const memories = parseMemories(text);
              const saved = new Set(existing);
              const fresh = memories.filter((m) => {
                const stamp = normalize(`${m.subject} ${m.detail}`);
                if (existing.some((e) => e === stamp || (e.length > 12 && stamp.includes(e)) || (stamp.length > 12 && e.includes(stamp)))) {
                  return false;
                }
                saved.add(stamp);
                return true;
              });
              return Response.json({ memories: fresh });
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
