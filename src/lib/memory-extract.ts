import { supabase } from "@/integrations/supabase/client";

const MEMORY_CATEGORIES = ["fato", "regra", "personagem", "evento", "cenario", "fala"] as const;

type ChatMsg = { role: string; content: string };

/**
 * Chama o extrator de memórias (IA) e salva só as novidades no chat.
 * Retorna quantos fatos foram salvos. `silent` não lança erro para falhas
 * de cota/rede — usado na extração automática de fim de turno.
 */
export async function extractAndSaveMemories(opts: {
  chatId: string;
  messages: ChatMsg[];
  existing: { subject: string | null; detail: string | null; content: string }[];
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
    if (!profile?.gemini_api_keys) return 0;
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
    const { error } = await supabase.from("chat_memories").insert(
      fresh.map((m) => ({
        chat_id: opts.chatId,
        content: m.detail ?? m.subject ?? "",
        subject: m.subject ?? null,
        detail: m.detail ?? null,
        category: MEMORY_CATEGORIES.includes(m.category as (typeof MEMORY_CATEGORIES)[number])
          ? m.category
          : "fato",
        importance: m.importance === "alta" || m.importance === "baixa" ? m.importance : "media",
        source: "ia",
      })),
    );
    if (error) {
      if (opts.silent) return 0;
      throw error;
    }
    return fresh.length;
  } catch (e) {
    if (opts.silent) return 0;
    throw e;
  }
}
