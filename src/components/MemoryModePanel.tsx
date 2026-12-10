import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, Plus, Sparkles, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDelete } from "@/components/ConfirmDelete";

export type MemoryRow = {
  id: string;
  content: string;
  category: string;
  source: string;
};

export const MEMORY_CATEGORIES = ["fato", "regra", "personagem", "evento"] as const;
const CATEGORY_LABEL: Record<string, string> = {
  fato: "Fato marcante",
  regra: "Regra do universo",
  personagem: "Personagem",
  evento: "Evento importante",
};

export function memoriesToPromptFacts(memories: MemoryRow[] | undefined): string {
  if (!memories?.length) return "";
  const byCat = new Map<string, string[]>();
  for (const m of memories) {
    const list = byCat.get(m.category) ?? [];
    list.push(m.content);
    byCat.set(m.category, list);
  }
  const sections: string[] = [];
  for (const cat of MEMORY_CATEGORIES) {
    const list = byCat.get(cat);
    if (list?.length) sections.push(`${CATEGORY_LABEL[cat]}: ${list.join(" | ")}`);
  }
  for (const [cat, list] of byCat) {
    if (!MEMORY_CATEGORIES.includes(cat as (typeof MEMORY_CATEGORIES)[number]) && list.length) {
      sections.push(`${cat}: ${list.join(" | ")}`);
    }
  }
  return sections.join("\n");
}

type ChatMsg = { id: string; role: string; content: string };

export function MemoryModePanel({ chatId, messages }: { chatId: string; messages: ChatMsg[] }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<string>("fato");
  const [extracting, setExtracting] = useState(false);

  const memories = useQuery({
    queryKey: ["chat-memories", chatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_memories")
        .select("id,content,category,source")
        .eq("chat_id", chatId)
        .order("created_at");
      if (error) throw error;
      return data as MemoryRow[];
    },
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["chat-memories", chatId] });
    void queryClient.invalidateQueries({ queryKey: ["chat", chatId] });
  };

  const addMemory = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase
        .from("chat_memories")
        .insert({ chat_id: chatId, content, category, source: "manual" });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMemory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chat_memories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  async function extractWithAi() {
    const transcript = messages
      .filter((m) => m.content.trim())
      .slice(-40)
      .map((m) => `${m.role === "user" ? "Usuário" : "Personagem"}: ${m.content}`)
      .join("\n\n");
    if (!transcript.trim()) {
      toast.error("Ainda não há conversa suficiente para extrair memórias.");
      return;
    }
    setExtracting(true);
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token;
      const { data: profile } = await supabase
        .from("profiles")
        .select("gemini_api_keys,gemini_model")
        .maybeSingle();
      const res = await fetch("/api/memory-extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          transcript,
          geminiKeys: profile?.gemini_api_keys ?? "",
          geminiModel: profile?.gemini_model ?? "",
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | { memories?: { content: string; category?: string }[]; error?: string }
        | null;
      if (!res.ok || !json?.memories?.length) {
        throw new Error(json?.error || "A IA não encontrou fatos novos agora.");
      }
      const { error } = await supabase.from("chat_memories").insert(
        json.memories.map((m) => ({
          chat_id: chatId,
          content: m.content,
          category: MEMORY_CATEGORIES.includes(m.category as (typeof MEMORY_CATEGORIES)[number])
            ? m.category
            : "fato",
          source: "ia",
        })),
      );
      if (error) throw error;
      invalidate();
      toast.success(`${json.memories.length} fato(s) salvos na memória.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível extrair memórias.");
    } finally {
      setExtracting(false);
    }
  }

  const rows = memories.data ?? [];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Fatos marcantes, regras do universo, personagens e eventos importantes ficam guardados aqui
        e entram no prompt da IA para manter a coerência da história.
      </p>

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (text) addMemory.mutate(text);
        }}
      >
        <div className="flex flex-wrap gap-1">
          {MEMORY_CATEGORIES.map((c) => (
            <Button
              key={c}
              type="button"
              size="sm"
              variant={category === c ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => setCategory(c)}
            >
              {CATEGORY_LABEL[c]}
            </Button>
          ))}
        </div>
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="Ex.: O usuário tem uma cicatriz no pulso esquerdo; magia de fogo não funciona na cidade."
        />
        <Button type="submit" size="sm" disabled={!draft.trim() || addMemory.isPending}>
          <Plus className="size-4" /> Salvar fato
        </Button>
      </form>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={extracting || messages.length === 0}
          onClick={() => void extractWithAi()}
        >
          {extracting ? (
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {extracting ? "Extraindo…" : "Extrair pela IA"}
        </Button>
        <span className="text-xs text-muted-foreground">{rows.length} fato(s) na memória</span>
      </div>

      {memories.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando memórias…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum fato salvo ainda. Adicione manualmente ou peça para a IA extrair da conversa.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((m) => (
            <li
              key={m.id}
              className="flex items-start gap-2 rounded-lg border border-border bg-card p-2"
            >
              <span className="mt-0.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-secondary-foreground">
                {CATEGORY_LABEL[m.category] ?? m.category}
              </span>
              <Input readOnly value={m.content} className="h-auto flex-1 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0" />
              <ConfirmDelete
                title="Apagar este fato da memória?"
                onConfirm={() => removeMemory.mutate(m.id)}
              >
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7 text-muted-foreground hover:text-destructive"
                  aria-label="Apagar fato"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </ConfirmDelete>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
