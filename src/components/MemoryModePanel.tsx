import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, LoaderCircle, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { extractAndSaveMemories } from "@/lib/memory-extract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDelete } from "@/components/ConfirmDelete";

export type MemoryRow = {
  id: string;
  subject: string | null;
  detail: string | null;
  content: string;
  category: string;
  importance: string;
  status: string;
  source: string;
};

export const MEMORY_CATEGORIES = ["fato", "regra", "personagem", "evento", "cenario", "fala"] as const;
const CATEGORY_LABEL: Record<string, string> = {
  fato: "Fato marcante",
  regra: "Regra do universo",
  personagem: "Personagem",
  evento: "Evento importante",
  cenario: "Cenário",
  fala: "Fala marcante",
};

// Ordem de prioridade na injeção do prompt: regras > personagens > eventos > cenários > falas > fatos.
const PRIORITY_ORDER = ["regra", "personagem", "evento", "cenario", "fala", "fato"];

export type MemoryForPrompt = Pick<MemoryRow, "subject" | "detail" | "content" | "category" | "importance" | "status">;

/** Teto de tamanho do bloco de memória no prompt (caracteres). */
const MEMORY_CONTEXT_BUDGET = 1200;
const SMALL_MODEL_BUDGET = 700;

/**
 * Bloco <memory_context> compacto e priorizado: regras do universo primeiro,
 * depois personagens ativos, eventos recentes e o resto — com orçamento de
 * caracteres para não estourar o contexto de modelos pequenos.
 */
export function memoriesToPromptFacts(memories: MemoryForPrompt[] | undefined, smallModel = false): string {
  if (!memories?.length) return "";
  const active = memories.filter((m) => m.status !== "arquivado");
  if (!active.length) return "";
  const importanceRank = (m: MemoryForPrompt) =>
    m.importance === "alta" ? 0 : m.importance === "baixa" ? 2 : 1;
  const sorted = [...active].sort(
    (a, b) =>
      PRIORITY_ORDER.indexOf(a.category) - PRIORITY_ORDER.indexOf(b.category) ||
      importanceRank(a) - importanceRank(b),
  );
  const budget = smallModel ? SMALL_MODEL_BUDGET : MEMORY_CONTEXT_BUDGET;
  const used = new Set<string>();
  const lines: string[] = [];
  let total = 0;
  for (const m of sorted) {
    const text = (m.detail?.trim() || m.content.trim()).replace(/\s+/g, " ");
    if (!text) continue;
    const subject = m.subject?.trim();
    const line = subject && !text.startsWith(subject) ? `${subject}: ${text}` : text;
    const stamp = line.toLowerCase();
    if (used.has(stamp)) continue;
    used.add(stamp);
    if (total + line.length > budget) break;
    total += line.length;
    lines.push(line);
  }
  if (!lines.length) return "";
  return `<memory_context>\n${lines.join("\n")}\n</memory_context>`;
}

type ChatMsg = { id: string; role: string; content: string };

export function MemoryModePanel({ chatId, messages }: { chatId: string; messages: ChatMsg[] }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<string>("fato");
  const [importance, setImportance] = useState<string>("media");
  const [extracting, setExtracting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const memories = useQuery({
    queryKey: ["chat-memories", chatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_memories")
        .select("id,subject,detail,content,category,importance,status,source")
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
      const { error } = await supabase.from("chat_memories").insert({
        chat_id: chatId,
        content,
        detail: content,
        subject: content.split(/[.;\n]/)[0]?.slice(0, 60) || content.slice(0, 60),
        category,
        importance,
        source: "manual",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMemory = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { error } = await supabase
        .from("chat_memories")
        .update({ content, detail: content, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditingId(null);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleArchive = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("chat_memories")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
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
    if (!messages.some((m) => m.content.trim())) {
      toast.error("Ainda não há conversa suficiente para extrair memórias.");
      return;
    }
    setExtracting(true);
    try {
      const saved = await extractAndSaveMemories({
        chatId,
        messages,
        existing: (memories.data ?? []).map((m) => ({
          id: m.id,
          subject: m.subject,
          detail: m.detail,
          content: m.content,
        })),
      });
      invalidate();
      if (saved === 0) {
        toast("Nada de novo: a IA não encontrou fatos que ainda não estejam na memória.");
      } else {
        toast.success(`${saved} fato(s) novos salvos na memória.`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível extrair memórias.");
    } finally {
      setExtracting(false);
    }
  }

  const rows = memories.data ?? [];
  const activeCount = rows.filter((m) => m.status !== "arquivado").length;
  const archivedCount = rows.length - activeCount;
  const visible = showArchived ? rows : rows.filter((m) => m.status !== "arquivado");

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Fatos marcantes, regras do universo, personagens, cenários, falas e eventos importantes
        ficam guardados aqui e entram no prompt da IA para manter a coerência da história.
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {(["alta", "media", "baixa"] as const).map((i) => (
              <Button
                key={i}
                type="button"
                size="sm"
                variant={importance === i ? "default" : "outline"}
                className="h-7 px-2 text-xs capitalize"
                onClick={() => setImportance(i)}
              >
                {i}
              </Button>
            ))}
          </div>
          <Button type="submit" size="sm" disabled={!draft.trim() || addMemory.isPending}>
            <Plus className="size-4" /> Salvar fato
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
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
        <span className="text-xs text-muted-foreground">
          {activeCount} fato(s) na memória
          {archivedCount > 0 ? ` · ${archivedCount} arquivado(s)` : ""}
        </span>
        {archivedCount > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived ? "Ocultar arquivados" : "Mostrar arquivados"}
          </Button>
        )}
      </div>

      {memories.isError ? (
        <p className="text-sm text-destructive">
          Não consegui carregar as memórias. Tente de novo.
          <Button size="sm" variant="ghost" className="ml-2" onClick={() => memories.refetch()}>
            Recarregar
          </Button>
        </p>
      ) : memories.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando memórias…</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum fato salvo ainda. Adicione manualmente ou peça para a IA extrair da conversa.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((m) => (
            <li
              key={m.id}
              className={`flex items-start gap-2 rounded-lg border border-border bg-card p-2 ${m.status === "arquivado" ? "opacity-60" : ""}`}
            >
              <span className="mt-0.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-secondary-foreground">
                {CATEGORY_LABEL[m.category] ?? m.category}
              </span>
              {m.importance === "alta" && m.status !== "arquivado" && (
                <span className="mt-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-600 dark:text-amber-300">
                  alta
                </span>
              )}
              {editingId === m.id ? (
                <>
                  <Input
                    value={editDraft}
                    onChange={(e) => setEditDraft(e.target.value)}
                    className="h-auto flex-1 text-sm"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label="Salvar edição"
                    disabled={!editDraft.trim()}
                    onClick={() => updateMemory.mutate({ id: m.id, content: editDraft.trim() })}
                  >
                    <Sparkles className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label="Cancelar edição"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <p className="flex-1 whitespace-pre-wrap break-words text-sm">{m.detail || m.content}</p>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground"
                    aria-label="Editar fato"
                    onClick={() => {
                      setEditingId(m.id);
                      setEditDraft(m.detail || m.content);
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground"
                    aria-label={m.status === "arquivado" ? "Reativar fato" : "Arquivar fato"}
                    title={m.status === "arquivado" ? "Voltar para a memória da IA" : "Tirar do prompt sem apagar"}
                    onClick={() =>
                      toggleArchive.mutate({ id: m.id, status: m.status === "arquivado" ? "ativo" : "arquivado" })
                    }
                  >
                    {m.status === "arquivado" ? <ArchiveRestore className="size-3.5" /> : <Archive className="size-3.5" />}
                  </Button>
                  <ConfirmDelete title="Apagar este fato da memória?" onConfirm={() => removeMemory.mutate(m.id)}>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label="Apagar fato"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </ConfirmDelete>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
