import { supabase } from "@/integrations/supabase/client";

const MEMORY_CATEGORIES = ["fato", "regra", "personagem", "evento", "cenario", "fala"] as const;

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type ChatMsg = { role: string; content: string };

type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];
const toCategory = (value: string | undefined): MemoryCategory =>
  MEMORY_CATEGORIES.includes(value as MemoryCategory) ? (value as MemoryCategory) : "fato";
const toImportance = (value: string | undefined) =>
  value === "alta" || value === "baixa" ? value : "media";

/**
 * Chama o extrator de memórias (IA) e salva só as novidades no chat.
 * Retorna quantos fatos foram salvos. `silent` não lança erro para falhas
 * de cota/rede — usado na extração automática de fim de turno.
 */
export async function extractAndSaveMemories(opts: {
  chatId: string;
  messages: ChatMsg[];
  existing: { id?: string; subject: string | null; detail: string | null; content: string }[];
  silent?: boolean;
}): Promise<number> {
  const transcript = opts.messages
    .filter((m) => m.content.trim())
    .slice(-40)
    .map((m) => `${m.role === "user" ? "Usuário" : "Personagem"}: ${m.content}`)
    .join("\n\n");
  if (!transcript.trim()) return 0;
  try {
    const { data: s } = await supabase.auth.getSession();
    const token = s.session?.access_token;
    const { data: profile } = await supabase
      .from("profiles")
      .select("gemini_api_keys,gemini_model")
      .maybeSingle();
    if (!profile?.gemini_api_keys?.trim()) {
      throw new Error("Nenhuma chave do Google Gemini salva. Adicione uma em Ajustes para extrair memórias.");
    }
    const res = await fetch("/api/memory-extract", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        transcript,
        existingMemories: opts.existing,
        geminiKeys: profile.gemini_api_keys,
        geminiModel: profile.gemini_model ?? "",
      }),
    });
    const json = (await res.json().catch(() => null)) as
      | {
          memories?: { subject?: string; detail?: string; category?: string; importance?: string }[];
          error?: string;
        }
      | null;
    if (!res.ok) {
      if (opts.silent) return 0;
      throw new Error(json?.error || "A IA não encontrou fatos novos agora.");
    }
    const fresh = json?.memories ?? [];
    if (!fresh.length) return 0;
    // Fato que atualiza um assunto já salvo vira UPDATE da entrada antiga;
    // só o que é realmente novo é inserido.
    const bySubject = new Map(
      opts.existing
        .filter((m) => m.id)
        .map((m) => [normalize(m.subject || m.content), m.id!]),
    );
    const inserts: {
      chat_id: string;
      content: string;
      subject: string | null;
      detail: string | null;
      category: string;
      importance: string;
      source: string;
    }[] = [];
    let updated = 0;
    for (const m of fresh) {
      const subjectKey = normalize(m.subject ?? "");
      const targetId = subjectKey ? bySubject.get(subjectKey) : undefined;
      if (targetId) {
        const { error: updateError } = await supabase
          .from("chat_memories")
          .update({
            content: m.detail ?? m.subject ?? "",
            detail: m.detail ?? null,
            category: toCategory(m.category),
            importance: toImportance(m.importance),
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);
        if (updateError) {
          if (opts.silent) return 0;
          throw updateError;
        }
        updated += 1;
      } else {
        inserts.push({
          chat_id: opts.chatId,
          content: m.detail ?? m.subject ?? "",
          subject: m.subject ?? null,
          detail: m.detail ?? null,
          category: toCategory(m.category),
          importance: toImportance(m.importance),
          source: "ia",
        });
      }
    }
    if (inserts.length) {
      const { error } = await supabase.from("chat_memories").insert(inserts);
      if (error) {
        if (opts.silent) return 0;
        throw error;
      }
    }
    return updated + inserts.length;
  } catch (e) {
    if (opts.silent) return 0;
    throw e;
  }
}
