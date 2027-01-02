import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Flame,
  Bold,
  GitBranch,
  ImageIcon,
  Brain,
  Pencil,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  Pause,
  Play,
  LoaderCircle,
  SlidersHorizontal,
  Music,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { buildRoleplaySystemPrompt, INTENSE_RULES } from "@/lib/roleplay-prompt";
import { streamLocalChat } from "@/lib/local-ai";
import { CharacterAvatar } from "@/components/CharacterCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { useSpeech } from "@/hooks/use-speech";
import { useVoiceOptions } from "@/hooks/use-voice-options";
import { communityKey } from "@/lib/chat-fallback";
import { VoiceControls, VoicePlayer } from "@/components/VoiceControls";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TrashedChat } from "@/components/TrashedChat";
import { AppearanceDialog, ComfortModeButton, MidnightModeButton } from "@/components/AppearanceControls";
import { MemoryModePanel, memoriesToPromptFacts, type MemoryRow } from "@/components/MemoryModePanel";
import { LeiturinhaPanel } from "@/components/LeiturinhaPanel";
import { QuickControlsPanel } from "@/components/QuickControlsPanel";
import { extractAndSaveMemories } from "@/lib/memory-extract";
import { loadChatMessages } from "@/lib/chat-trash";
import { z } from "zod";

const SceneStyles = {
  original: "Obra original",
  anime: "Anime",
  manga: "Mangá",
  digital: "Ilustração digital",
  cinematic: "Cinematográfico",
} as const;
type SceneStyle = keyof typeof SceneStyles;

const searchSchema = z.object({
  msg: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/chat/$chatId")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Roleplay — Lumen" },
      { name: "description", content: "Cena de roleplay em tempo real com seu personagem." },
      { property: "og:title", content: "Roleplay — Lumen" },
      { property: "og:description", content: "Cena de roleplay em tempo real com seu personagem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatRoom,
});

type Snapshot = {
  name?: string;
  persona?: string;
  scenario?: string;
  tagline?: string;
  avatar_url?: string | null;
  accent?: string | null;
};

type SceneImageRow = {
  id: string;
  message_id: string | null;
  image_url: string;
  style: string;
  caption: string | null;
  created_at: string;
};

function ChatRoom() {
  const { chatId } = Route.useParams();
  const { msg: highlightMessageId } = Route.useSearch();

  const { data, isLoading } = useQuery({
    queryKey: ["chat", chatId],
    queryFn: async () => {
      const [
        { data: chat, error: chatError },
        { data: messages, error: msgError },
        { data: profile },
      ] = await Promise.all([
        supabase.from("chats").select("*").eq("id", chatId).maybeSingle(),
        loadChatMessages(chatId).then((messages) => ({ data: messages, error: null })),
        supabase.from("profiles").select("*").maybeSingle(),
      ]);
      if (chatError) throw chatError;
      if (msgError) throw msgError;
      return { chat, messages: messages ?? [], profile };
    },
  });

  if (isLoading) {
    return <p className="p-10 text-sm text-muted-foreground">Carregando cena…</p>;
  }
  if (!data?.chat) {
    return (
      <div className="p-10">
        <p className="text-muted-foreground">Conversa não encontrada.</p>
        <Link to="/chat" className="mt-3 inline-block text-primary hover:underline">
          Voltar
        </Link>
      </div>
    );
  }

  if (data.chat.deleted_at) {
    return <TrashedChat chatId={chatId} title={data.chat.title} messages={data.messages} />;
  }

  const initial: UIMessage[] = data.messages.map((m) => ({
    id: m.id,
    role: m.role === "user" ? "user" : "assistant",
    parts: [{ type: "text", text: m.content }],
  }));

  return (
    <ChatSurface
      key={chatId}
      chatId={chatId}
      highlightMessageId={highlightMessageId}
      title={data.chat.title}
      snapshot={(data.chat.character_snapshot as Snapshot | null) ?? null}
      initialMessages={initial}
      initialAlts={Object.fromEntries(
        data.messages
          .filter((m) => Array.isArray(m.alternatives) && (m.alternatives as unknown[]).length > 1)
          .map((m) => [m.id, m.alternatives as string[]]),
      )}
      profile={data.profile}
    />
  );
}

function ChatSurface({
  chatId,
  title,
  snapshot,
  initialMessages,
  initialAlts,
  profile,
  highlightMessageId,
}: {
  initialAlts: Record<string, string[]>;
  chatId: string;
  title: string;
  snapshot: Snapshot | null;
  initialMessages: UIMessage[];
  highlightMessageId?: string | null;
  profile: {
    display_name: string | null;
    user_persona?: string | null;
    default_model: string;
    creativity: number;
    style_instructions: string | null;
    gemini_api_keys?: string | null;
    gemini_model?: string | null;
    local_enabled?: boolean | null;
    local_base_url?: string | null;
    local_model?: string | null;
    local_api_key?: string | null;
  } | null;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const shell = shellRef.current;
    if (!viewport || !shell) return;
    function resize() {
      if (!viewport || !shell) return;
      shell.style.setProperty("--chat-height", `${viewport.height}px`);
      shell.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, []);
  const bottomRef = useRef<HTMLDivElement>(null);
  const persistedIds = useRef(new Set(initialMessages.map((m) => m.id)));
  const localIds = useRef(new Set<string>());
  const [intense, setIntense] = useState(false);
  useEffect(() => {
    setIntense(localStorage.getItem(`lumen-intense-${chatId}`) === "1");
  }, [chatId]);
  function toggleIntense() {
    const next = !intense;
    setIntense(next);
    localStorage.setItem(`lumen-intense-${chatId}`, next ? "1" : "0");
    toast(next ? "Modo intenso ligado: o personagem não vai amolecer." : "Modo intenso desligado.");
  }
  const [spicy, setSpicy] = useState(false);
  useEffect(() => {
    setSpicy(localStorage.getItem(`lumen-spicy-${chatId}`) === "1");
  }, [chatId]);
  function toggleSpicy() {
    const next = !spicy;
    setSpicy(next);
    localStorage.setItem(`lumen-spicy-${chatId}`, next ? "1" : "0");
    toast(next ? "Modo picante ligado." : "Modo picante desligado.");
  }

  const memoriesQuery = useQuery({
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
  const memoryFacts = memoriesToPromptFacts(memoriesQuery.data);

  const imagesQuery = useQuery({
    queryKey: ["chat-images", chatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_images")
        .select("id,message_id,image_url,style,caption,created_at")
        .eq("chat_id", chatId)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as SceneImageRow[];
    },
  });
  const imagesByMessage = useMemo(() => {
    const map: Record<string, SceneImageRow[]> = {};
    for (const img of imagesQuery.data ?? []) {
      const key = img.message_id ?? "";
      (map[key] ??= []).push(img);
    }
    return map;
  }, [imagesQuery.data]);

  const [highlightId, setHighlightId] = useState<string | null>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          character: snapshot,
          model: profile?.default_model,
          creativity: profile?.creativity,
          styleInstructions: profile?.style_instructions,
          userName: profile?.display_name,
          userPersona: profile?.user_persona,
          geminiKeys: profile?.gemini_api_keys,
          geminiModel: profile?.gemini_model,
          ...(typeof window !== "undefined"
            ? {
                openaiKeys: localStorage.getItem("lumen-openai-keys") ?? "",
                openaiModel: localStorage.getItem("lumen-openai-model") ?? "",
                kimiKeys: localStorage.getItem("lumen-kimi-keys") ?? "",
                kimiModel: localStorage.getItem("lumen-kimi-model") ?? "",
                openrouterKeys: localStorage.getItem("lumen-openrouter-keys") ?? "",
                openrouterModel: localStorage.getItem("lumen-openrouter-model") ?? "",
                hordeKey: communityKey(
                  localStorage.getItem("lumen-horde-enabled"),
                  localStorage.getItem("lumen-horde-keys"),
                ),
              }
            : {}),
          intense,
          spicy,
          chatId,
          memoryFacts,
        },
        headers: async (): Promise<Record<string, string>> => {
          const { data } = await supabase.auth.getSession();
          const token = data.session?.access_token;
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
      }),
    [snapshot, profile, intense, spicy, chatId, memoryFacts],
  );

  const [alts, setAlts] = useState<Record<string, string[]>>(initialAlts);
  const pendingAlts = useRef<string[] | null>(null);
  const {
    messages,
    sendMessage,
    status,
    setMessages,
    stop,
    regenerate: chatRegenerate,
  } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    onError: (error) => toast.error(error.message || "A IA não respondeu. Tente de novo."),
  });

  const [localBusy, setLocalBusy] = useState(false);
  const localMode = Boolean(
    profile?.local_enabled && profile?.local_base_url && profile?.local_model,
  );
  // Modelos minúsculos (dolphin-phi, phi, tinyllama, qwen 0.5b…) precisam de
  // instruções mais duras e contexto curto para não fugirem do assunto.
  const isSmallLocalModel = /phi|tiny|0\.5b|1\.1b|1b|mini|small|gemma:2b/i.test(
    profile?.local_model ?? "",
  );
  const isLoading = status === "submitted" || status === "streaming" || localBusy;

  // Recarrega do banco o que o servidor já gravou (usado ao voltar para a aba
  // e ao destravar uma resposta que travou).
  async function reloadFromDb() {
    const { data } = await supabase
      .from("chat_messages")
      .select("id, role, content")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: true });
    if (!data?.length || data[data.length - 1].role !== "assistant") return;
    const fresh: UIMessage[] = data.map((r) => ({
      id: r.id,
      role: r.role as UIMessage["role"],
      parts: [{ type: "text", text: r.content }],
    }));
    fresh.forEach((m) => persistedIds.current.add(m.id));
    setMessages(fresh);
  }

  // Destravamento automático: se o status ficou "enviando" e NADA mudou por
  // 90s (aba em segundo plano, prévia recarregada, conexão abortada), o chat
  // ficaria travado para sempre e novas mensagens seriam ignoradas em
  // silêncio. Detectamos a parada, destravamos e recuperamos o que foi salvo.
  useEffect(() => {
    if (status !== "submitted" && status !== "streaming") return;
    const timer = setTimeout(() => {
      stop();
      toast("A resposta travou e a cena foi destravada. Toque em Enviar para tentar de novo.", {
        duration: 8000,
      });
      void reloadFromDb();
    }, 90_000);
    return () => clearTimeout(timer);
    // Depende de `messages`: qualquer pedaço novo de resposta reinicia o contador.
  }, [messages, status, stop, chatId, setMessages]);

  // Mantém a tela acordada enquanto a resposta é gerada.
  useEffect(() => {
    if (!isLoading || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    (
      navigator as unknown as { wakeLock: { request: (t: string) => Promise<typeof lock> } }
    ).wakeLock
      .request("screen")
      .then((l) => (lock = l))
      .catch(() => {});
    return () => void lock?.release().catch(() => {});
  }, [isLoading]);

  // Ao voltar para o app, recarrega do banco a resposta salva pelo servidor.
  useEffect(() => {
    const onVisible = async () => {
      if (document.visibilityState !== "visible" || isLoading) return;
      const last = messages[messages.length - 1];
      if (last && last.role === "assistant" && !isFallback(last)) return;
      await reloadFromDb();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [messages, isLoading, chatId, setMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (status !== "ready" || localBusy) return;
    inputRef.current?.focus();
    const unsaved = messages.filter((m) => !persistedIds.current.has(m.id) && !isFallback(m));
    if (unsaved.length === 0) return;
    unsaved.forEach((m) => persistedIds.current.add(m.id));
    // Respostas pela nuvem já são salvas pelo servidor; aqui só o modo local.
    const localOnly = unsaved.filter((m) => localIds.current.has(m.id));
    if (localOnly.length === 0) return;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const rows = localOnly.map((m) => ({
        chat_id: chatId,
        user_id: auth.user!.id,
        role: m.role,
        content: textOf(m),
      }));
      const { error } = await supabase.from("chat_messages").insert(rows);
      if (error) console.error("[chat] persist error", error);
      await supabase
        .from("chats")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", chatId);
    })();
  }, [messages, status, chatId, localBusy]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Swipes: quando a nova versão chega, junta com as anteriores.
  useEffect(() => {
    if (status !== "ready" || !pendingAlts.current) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant") return;
    const prev = pendingAlts.current;
    pendingAlts.current = null;
    if (isFallback(last)) return;
    setAlts((a) => ({ ...a, [last.id]: [...prev, textOf(last)] }));
  }, [status, messages]);

  // Modo memória: ao fim de cada turno completo (resposta da IA pronta),
  // extrai novidades a cada 3 turnos — em silêncio, sem travar nada.
  const turnCount = useRef(0);
  const extractingTurn = useRef(false);
  useEffect(() => {
    if (status !== "ready" || localBusy || extractingTurn.current) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || isFallback(last) || !textOf(last)) return;
    turnCount.current += 1;
    if (turnCount.current % 3 !== 0) return;
    extractingTurn.current = true;
    void (async () => {
      try {
        const saved = await extractAndSaveMemories({
          chatId,
          messages: messages.map((m) => ({ role: m.role, content: textOf(m) })),
          existing: (memoriesQuery.data ?? []).map((m) => ({
            id: m.id,
            subject: m.subject,
            detail: m.detail,
            content: m.content,
          })),
          silent: true,
        });
        if (saved > 0) {
          void queryClient.invalidateQueries({ queryKey: ["chat-memories", chatId] });
        }
      } finally {
        extractingTurn.current = false;
      }
    })();
  }, [status, messages, localBusy, chatId, memoriesQuery.data, queryClient]);

  async function pickAlt(m: UIMessage, idx: number) {
    const list = alts[m.id];
    if (!list || isLoading) return;
    const next = list[(idx + list.length) % list.length];
    const current = textOf(m);
    setMessages((prev) =>
      prev.map((x) => (x.id === m.id ? { ...x, parts: [{ type: "text", text: next }] } : x)),
    );
    await supabase
      .from("chat_messages")
      .update({ content: next, alternatives: list })
      .eq("chat_id", chatId)
      .eq("role", "assistant")
      .eq("content", current);
  }

  // Salto direto da busca: rola até a mensagem e destaca temporariamente.
  useEffect(() => {
    if (!highlightMessageId) return;
    setHighlightId(highlightMessageId);
    const jump = setTimeout(() => {
      document
        .querySelector(`[data-message-id="${CSS.escape(highlightMessageId)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 400);
    const clear = setTimeout(() => {
      setHighlightId(null);
      void navigate({ to: ".", search: true, replace: true });
    }, 3600);
    return () => {
      clearTimeout(jump);
      clearTimeout(clear);
    };
  }, [highlightMessageId, navigate]);

  // ---- Imagem da cena (estilos visuais) ----
  const [imageStyle, setImageStyle] = useState<SceneStyle>("original");
  useEffect(() => {
    const saved = localStorage.getItem(`lumen-img-style-${chatId}`) as SceneStyle | null;
    if (saved && saved in SceneStyles) setImageStyle(saved);
  }, [chatId]);
  const [imgOpen, setImgOpen] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);

  async function generateSceneImage() {
    if (imgBusy) return;
    setImgBusy(true);
    try {
      const context = messages
        .filter((m) => !isFallback(m) && textOf(m))
        .slice(-12)
        .map((m) => `${m.role === "user" ? "Usuário" : snapshot?.name ?? "Personagem"}: ${textOf(m)}`)
        .join("\n\n");
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token;
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("gemini_api_keys")
        .maybeSingle();
      const res = await fetch("/api/scene-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          context,
          style: imageStyle,
          characterName: snapshot?.name,
          userName: profile?.display_name,
          geminiKeys: profileRow?.gemini_api_keys ?? "",
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | { dataUrl?: string; error?: string }
        | null;
      if (!res.ok || !json?.dataUrl) {
        throw new Error(json?.error || "Não foi possível gerar a imagem.");
      }
      const last = [...messages].reverse().find((m) => !isFallback(m) && textOf(m));
      let messageId: string | null = null;
      if (last) {
        const { data: row } = await supabase
          .from("chat_messages")
          .select("id")
          .eq("chat_id", chatId)
          .eq("role", last.role)
          .eq("content", textOf(last))
          .limit(1)
          .maybeSingle();
        messageId = row?.id ?? null;
      }
      const { error } = await supabase.from("chat_images").insert({
        chat_id: chatId,
        message_id: messageId,
        style: imageStyle,
        image_url: json.dataUrl,
      });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["chat-images", chatId] });
      setImgOpen(false);
      toast.success("Imagem da cena criada.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível gerar a imagem.");
    } finally {
      setImgBusy(false);
    }
  }

  // ---- Continuar no mesmo balão / nova versão de qualquer fala ----
  const [workingId, setWorkingId] = useState<string | null>(null);
  async function streamRaw(
    history: UIMessage[],
    extra: Record<string, unknown>,
    onDelta: (d: string) => void,
  ) {
    const { data: s } = await supabase.auth.getSession();
    const token = s.session?.access_token;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        character: snapshot,
        creativity: profile?.creativity,
        styleInstructions: profile?.style_instructions,
        userName: profile?.display_name,
        userPersona: profile?.user_persona,
        geminiKeys: profile?.gemini_api_keys,
        geminiModel: profile?.gemini_model,
        openaiKeys: localStorage.getItem("lumen-openai-keys") ?? "",
        openaiModel: localStorage.getItem("lumen-openai-model") ?? "",
        kimiKeys: localStorage.getItem("lumen-kimi-keys") ?? "",
        kimiModel: localStorage.getItem("lumen-kimi-model") ?? "",
        openrouterKeys: localStorage.getItem("lumen-openrouter-keys") ?? "",
        openrouterModel: localStorage.getItem("lumen-openrouter-model") ?? "",
        hordeKey: communityKey(
          localStorage.getItem("lumen-horde-enabled"),
          localStorage.getItem("lumen-horde-keys"),
        ),
        intense,
        spicy,
        chatId,
        memoryFacts,
        raw: true,
        messages: history,
        ...extra,
      }),
    });
    if (!res.ok || !res.body) throw new Error(await res.text().catch(() => "Falhou"));
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let failed = false;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const ev = JSON.parse(line.slice(5).trim());
          if (ev.type === "data-fallback") failed = true;
          else if (ev.type === "text-delta" && !String(ev.delta).includes("⏸️")) onDelta(ev.delta);
        } catch {
          /* linha [DONE] */
        }
      }
    }
    if (failed) throw new Error("A IA não respondeu agora. Tente de novo em instantes.");
  }

  async function continueMsg(m: UIMessage) {
    if (isLoading || workingId) return;
    const idx = messages.findIndex((x) => x.id === m.id);
    const original = textOf(m);
    let text = original;
    setWorkingId(m.id);
    try {
      await streamRaw(messages.slice(0, idx + 1), { continueText: original }, (d) => {
        if (text === original && !/^[\s.,;:!?…)"”]/.test(d) && !/\s$/.test(text)) d = " " + d;
        text += d;
        setMessages((prev) =>
          prev.map((x) => (x.id === m.id ? { ...x, parts: [{ type: "text", text }] } : x)),
        );
      });
      const list = alts[m.id]?.map((a) => (a === original ? text : a));
      if (list) setAlts((a) => ({ ...a, [m.id]: list }));
      await supabase
        .from("chat_messages")
        .update({ content: text, ...(list ? { alternatives: list } : {}) })
        .eq("chat_id", chatId)
        .eq("role", "assistant")
        .eq("content", original);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para continuar.");
    } finally {
      setWorkingId(null);
    }
  }

  async function newVersion(m: UIMessage) {
    if (isLoading || workingId) return;
    const idx = messages.findIndex((x) => x.id === m.id);
    const original = textOf(m);
    const base = alts[m.id]?.length ? alts[m.id] : [original];
    let text = "";
    setWorkingId(m.id);
    try {
      await streamRaw(messages.slice(0, idx), {}, (d) => {
        text += d;
        setMessages((prev) =>
          prev.map((x) => (x.id === m.id ? { ...x, parts: [{ type: "text", text }] } : x)),
        );
      });
      if (!text.trim()) throw new Error("Resposta vazia.");
      const list = [...base, text];
      setAlts((a) => ({ ...a, [m.id]: list }));
      await supabase
        .from("chat_messages")
        .update({ content: text, alternatives: list })
        .eq("chat_id", chatId)
        .eq("role", "assistant")
        .eq("content", original);
    } catch (e) {
      setMessages((prev) =>
        prev.map((x) => (x.id === m.id ? { ...x, parts: [{ type: "text", text: original }] } : x)),
      );
      toast.error(e instanceof Error ? e.message : "Não deu para gerar outra versão.");
    } finally {
      setWorkingId(null);
    }
  }

  const { options: voiceOptions, update: updateVoiceOptions } = useVoiceOptions();
  const speech = useSpeech(profile?.gemini_api_keys ?? "", voiceOptions);
  const speakingId = speech.state.id;
  const speechPhase = speech.state.phase;

  /** Modo local: a chamada sai do navegador direto para o PC do usuário. */
  async function sendLocal(text: string) {
    const userMessage: UIMessage = {
      id: crypto.randomUUID(),
      role: "user",
      parts: [{ type: "text", text }],
    };
    const history = [...messages.filter((m) => !isFallback(m)), userMessage];
    const assistantId = crypto.randomUUID();
    localIds.current.add(userMessage.id);
    localIds.current.add(assistantId);
    setMessages([
      ...history,
      { id: assistantId, role: "assistant", parts: [{ type: "text", text: "" }] },
    ]);
    setLocalBusy(true);
    try {
      let acc = "";
      await streamLocalChat({
        baseUrl: profile!.local_base_url!,
        apiKey: profile?.local_api_key ?? null,
        model: profile!.local_model!,
        // Modelos pequenos ficam incoerentes com temperatura alta.
        temperature: Math.min(profile?.creativity ?? 0.9, isSmallLocalModel ? 0.75 : 1.2),
        messages: [
          {
            role: "system",
            content: buildRoleplaySystemPrompt({
              character: snapshot,
              userName: profile?.display_name ?? null,
              memoryFacts: memoryFacts || null,
              styleInstructions:
                [profile?.style_instructions, intense ? INTENSE_RULES(snapshot?.name) : ""]
                  .filter(Boolean)
                  .join("\n") || null,
              smallModel: isSmallLocalModel,
            }),
          },
          // Modelo pequeno = contexto curto: só as últimas trocas, senão ele se perde.
          ...history.slice(isSmallLocalModel ? -10 : -40).map((m) => ({
            role: m.role === "user" ? ("user" as const) : ("assistant" as const),
            content: textOf(m),
          })),
        ],
        onDelta: (delta) => {
          acc += delta;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, parts: [{ type: "text", text: acc }] } : m,
            ),
          );
        },
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      toast.error(
        `O modelo no seu PC não respondeu (${reason}). Confira se o programa está aberto e se ele aceita conexões do navegador.`,
      );
    } finally {
      setLocalBusy(false);
    }
  }

  // Grava a fala no banco ANTES de chamar a IA: nunca se perde.
  async function saveUserFirst(text: string) {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return false;
    const { error } = await supabase
      .from("chat_messages")
      .insert({ chat_id: chatId, user_id: auth.user.id, role: "user", content: text });
    if (error) {
      toast.error("Não consegui salvar sua fala: " + error.message);
      return false;
    }
    await supabase.from("chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
    return true;
  }

  async function sendCloud(text: string) {
    const saved = await saveUserFirst(text);
    await sendMessage({ text }, { body: { userSaved: saved } });
  }

  function insertActionMarks() {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const selected = input.slice(start, end);
    const next = `${input.slice(0, start)}**${selected}**${input.slice(end)}`;
    setInput(next);
    requestAnimationFrame(() => {
      const caret = start + 2 + selected.length;
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    if (localMode) {
      await sendLocal(text);
      return;
    }
    await sendCloud(text);
  }

  const fallbackMessage =
    messages.length > 0 && isFallback(messages[messages.length - 1])
      ? messages[messages.length - 1]
      : null;

  const fallbackData = (
    fallbackMessage?.parts.find((p) => p.type === "data-fallback") as
      { data?: { reason?: string; raw?: string } } | undefined
  )?.data;
  const fallbackReason = fallbackData?.reason ?? "A IA não respondeu.";
  const fallbackRaw = fallbackData?.raw;

  async function resend() {
    if (isLoading || !fallbackMessage) return;
    const withoutFallback = messages.filter((m) => m.id !== fallbackMessage.id);
    const lastUser = [...withoutFallback].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    // a fala do usuário fica salva; só pedimos a resposta de novo
    setMessages(withoutFallback);
    await chatRegenerate({ body: { userSaved: true } });
  }

  async function regenerate() {
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || isLoading) return;
    if (localMode) {
      await removeRows(lastAssistant ? [lastAssistant, lastUser] : [lastUser]);
      setMessages(messages.filter((m) => m.id !== lastAssistant?.id && m.id !== lastUser.id));
      await sendLocal(textOf(lastUser));
      return;
    }
    let previous: string[] = [];
    let trimmed = messages;
    if (lastAssistant && messages[messages.length - 1]?.id === lastAssistant.id) {
      if (!isFallback(lastAssistant)) {
        previous = alts[lastAssistant.id] ?? [textOf(lastAssistant)];
        await removeRows([lastAssistant]);
      }
      trimmed = messages.slice(0, -1);
    }
    pendingAlts.current = previous.length ? previous : null;
    setMessages(trimmed);
    await chatRegenerate({ body: { userSaved: true, alternatives: previous } });
  }

  async function removeRows(list: UIMessage[]) {
    for (const m of list) {
      persistedIds.current.delete(m.id);
      const text = textOf(m);
      if (!text) continue;
      await supabase
        .from("chat_messages")
        .delete()
        .eq("chat_id", chatId)
        .eq("role", m.role)
        .eq("content", text);
    }
  }

  async function deleteMessage(target: UIMessage) {
    if (isLoading) return;
    const index = messages.findIndex((m) => m.id === target.id);
    const text = textOf(target);
    const { data: backup } = text
      ? await supabase
          .from("chat_messages")
          .select("*")
          .eq("chat_id", chatId)
          .eq("role", target.role)
          .eq("content", text)
      : { data: [] };
    setMessages((prev) => prev.filter((m) => m.id !== target.id));
    await removeRows([target]);
    toast("Mensagem apagada", {
      duration: 10000,
      action: {
        label: "Recuperar",
        onClick: async () => {
          if (backup?.length) {
            const { error } = await supabase.from("chat_messages").insert(backup);
            if (error) {
              toast.error(error.message);
              return;
            }
          }
          persistedIds.current.add(target.id);
          setMessages((prev) => {
            const next = [...prev];
            next.splice(Math.min(index, next.length), 0, target);
            return next;
          });
          toast.success("Mensagem recuperada");
        },
      },
    });
  }

  async function saveEdit(target: UIMessage, draft?: string) {
    const text = (draft ?? editText).trim();
    if (!text || isLoading) return;
    if (target.role === "assistant") {
      const oldText = textOf(target);
      setEditingId(null);
      setEditText("");
      setMessages(
        messages.map((m) => (m.id === target.id ? { ...m, parts: [{ type: "text", text }] } : m)),
      );
      const { error } = await supabase
        .from("chat_messages")
        .update({ content: text })
        .eq("chat_id", chatId)
        .eq("role", "assistant")
        .eq("content", oldText);
      if (error) toast.error(error.message);
      return;
    }
    const index = messages.findIndex((m) => m.id === target.id);
    if (index < 0) return;
    const tail = messages.slice(index);
    setEditingId(null);
    setEditText("");
    setMessages(messages.slice(0, index));
    await removeRows(tail);
    if (localMode) await sendLocal(text);
    else await sendCloud(text);
  }

  async function branchFrom(target: UIMessage) {
    if (isLoading) return;
    const index = messages.findIndex((m) => m.id === target.id);
    if (index < 0) return;
    // Copia as mensagens do histórico em ordem e persiste cada uma com um
    // created_at crescente (1s entre elas): sem isso, todas ficam com o mesmo
    // horário e a reordenação por (created_at, id) embaralha/corta o histórico.
    const kept = messages
      .slice(0, index + 1)
      .filter((m) => !isFallback(m) && textOf(m));
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data: chat, error } = await supabase
      .from("chats")
      .insert({
        user_id: auth.user.id,
        title: `${title} (ramificação)`,
        character_snapshot: snapshot as never,
      })
      .select("id")
      .single();
    if (error || !chat) {
      toast.error(error?.message ?? "Não foi possível ramificar.");
      return;
    }
    if (kept.length > 0) {
      const base = Date.now() - kept.length * 1000;
      const { error: msgError } = await supabase.from("chat_messages").insert(
        kept.map((m, i) => ({
          chat_id: chat.id,
          user_id: auth.user!.id,
          role: m.role,
          content: textOf(m),
          created_at: new Date(base + i * 1000).toISOString(),
        })),
      );
      if (msgError) {
        toast.error(msgError.message);
        return;
      }
    }
    toast.success("Ramificação criada. Continue a cena daqui.");
    void navigate({ to: "/chat/$chatId", params: { chatId: chat.id } });
  }

  return (
    <div
      ref={shellRef}
      className="chat-shell flex min-w-0 flex-col overflow-hidden bg-transparent"
    >
      <header className="z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 bg-background/75 px-2 py-2 backdrop-blur-xl sm:gap-3 sm:px-4 sm:py-3">
        <Button asChild size="icon" variant="ghost" aria-label="Voltar">
          <Link to="/chat">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        {snapshot?.name && (
          <CharacterAvatar
            size="sm"
            character={{
              name: snapshot.name,
              avatar_url: snapshot.avatar_url ?? null,
              accent: snapshot.accent ?? null,
            }}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-lg leading-tight">{snapshot?.name ?? title}</p>
          {snapshot?.tagline && (
            <p className="truncate text-xs text-muted-foreground">{snapshot.tagline}</p>
          )}
        </div>
        <div className="ml-auto flex shrink-0 gap-1">
          <Dialog open={imgOpen} onOpenChange={setImgOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                disabled={isLoading || messages.length === 0}
                aria-label="Imagem da cena"
                title="Gerar imagem da cena atual"
              >
                <ImageIcon className="size-4" />
                <span className="hidden md:inline">Imagem</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Imagem da cena</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Escolha o estilo visual: a IA usa as últimas falas da conversa para ilustrar a
                  cena.
                </p>
                <div className="flex flex-wrap gap-1">
                  {(Object.keys(SceneStyles) as SceneStyle[]).map((s) => (
                    <Button
                      key={s}
                      type="button"
                      size="sm"
                      variant={imageStyle === s ? "default" : "outline"}
                      className="h-8 px-2.5 text-xs"
                      onClick={() => {
                        setImageStyle(s);
                        localStorage.setItem(`lumen-img-style-${chatId}`, s);
                      }}
                    >
                      {SceneStyles[s]}
                    </Button>
                  ))}
                </div>
                <Button
                  className="w-full"
                  disabled={imgBusy}
                  onClick={() => void generateSceneImage()}
                >
                  {imgBusy ? (
                    <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <ImageIcon className="size-4" />
                  )}
                  {imgBusy ? "Pintando a cena… (até ~30s)" : "Gerar imagem"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Modo memória"
                title="Modo memória: fatos, regras e eventos que a IA sempre lembra"
              >
                <Brain className="size-4" />
                <span className="hidden md:inline">Memória</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Modo memória</DialogTitle>
              </DialogHeader>
              <MemoryModePanel
                chatId={chatId}
                messages={messages.map((m) => ({ id: m.id, role: m.role, content: textOf(m) }))}
              />
            </DialogContent>
          </Dialog>
          <Button
            size="sm"
            variant={spicy ? "destructive" : "ghost"}
            onClick={toggleSpicy}
            aria-label="Picante"
            aria-pressed={spicy}
            title="Modo picante: cenas românticas e sensuais mais quentes"
          >
            <span aria-hidden="true">🌶️</span>
            <span className="hidden sm:inline">Picante</span>
          </Button>
          <Button
            size="sm"
            variant={intense ? "destructive" : "ghost"}
            onClick={toggleIntense}
            aria-label="Intenso"
            aria-pressed={intense}
            title="Modo super intenso: o personagem nunca amolece"
          >
            <Flame className="size-4" />
            <span className="hidden sm:inline">Intenso</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isLoading || messages.length === 0}
            onClick={() => void regenerate()}
            aria-label="Regenerar"
            title="Regenerar"
          >
            <RotateCcw className="size-4" />
            <span className="hidden sm:inline">Regenerar</span>
          </Button>
        </div>
      </header>

      <div className="shrink-0 border-b border-border/60 px-4 py-1">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-end gap-1">
          <ComfortModeButton />
          <MidnightModeButton />
          <AppearanceDialog />
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" aria-label="Controles rápidos" title="Volume e escurecimento">
                <Volume2 className="size-4" /> <span className="hidden sm:inline">Controles</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Controles rápidos</DialogTitle>
              </DialogHeader>
              <QuickControlsPanel />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" aria-label="Leiturinha: sons calmos em loop">
                <Music className="size-4" /> Leiturinha
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Leiturinha</DialogTitle>
              </DialogHeader>
              <LeiturinhaPanel />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="ghost" aria-label="Voz e leitura">
                <SlidersHorizontal className="size-4" /> Voz e leitura
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Voz e leitura</DialogTitle>
              </DialogHeader>
              <VoiceControls
                options={voiceOptions}
                update={updateVoiceOptions}
                state={speech.state}
                stop={speech.stop}
                preview={() =>
                  void speech.speak(
                    "voice-preview",
                    "Oi, eu sou o Matsumi. Que bom ouvir você por aqui.",
                    "full",
                  )
                }
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div
        aria-label="Mensagens da conversa"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto w-full max-w-3xl px-4 py-8">
          {snapshot?.scenario && messages.length <= 1 && (
            <p className="mb-8 rounded-xl border border-border/60 bg-card/40 p-4 text-sm italic text-muted-foreground">
              {snapshot.scenario}
            </p>
          )}

          <div className="space-y-6">
            {/* Memoizado: digitar não re-renderiza o histórico inteiro */}
            {useMemo(
              () =>
                messages.map((m) => (
                  <div
                    key={m.id}
                    data-message-id={m.id}
                    className={`group flex flex-col gap-1 ${m.role === "user" ? "items-end" : "items-start"} ${highlightId === m.id ? "message-highlight" : ""}`}
                  >
                    {editingId === m.id ? (
                      <EditMessageForm
                        initial={editText}
                        isUser={m.role === "user"}
                        onCancel={() => setEditingId(null)}
                        onSave={(t) => void saveEdit(m, t)}
                      />
                    ) : (
                      <div
                        className={
                          m.role === "user"
                            ? "chat-bubble chat-bubble-user max-w-[85%] rounded-2xl rounded-br-sm bg-primary/15 px-4 py-3 text-foreground"
                            : isFallback(m)
                              ? "prose-story max-w-[92%] rounded-2xl rounded-bl-sm border border-amber-500/30 bg-amber-500/10 px-5 py-4"
                              : "chat-bubble chat-bubble-assistant prose-story max-w-[92%] rounded-2xl rounded-bl-sm bg-card/60 px-5 py-4"
                        }
                      >
                        <div className="whitespace-pre-wrap">
                          <ReactMarkdown>{textOf(m)}</ReactMarkdown>
                        </div>
                      </div>
                    )}

                    {m.role === "assistant" &&
                      !isFallback(m) &&
                      editingId !== m.id &&
                      (() => {
                        const list = alts[m.id]?.length ? alts[m.id] : [textOf(m)];
                        const cur = Math.max(0, list.indexOf(textOf(m)));
                        const busy = isLoading || !!workingId;
                        return (
                          <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-7"
                              aria-label="Versão anterior"
                              disabled={busy || list.length < 2}
                              onClick={() => void pickAlt(m, cur - 1)}
                            >
                              <ChevronLeft className="size-4" />
                            </Button>
                            <span className="tabular-nums">
                              {cur + 1} / {list.length}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-7"
                              aria-label="Próxima versão"
                              disabled={busy || list.length < 2}
                              onClick={() => void pickAlt(m, cur + 1)}
                            >
                              <ChevronRight className="size-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              disabled={busy}
                              onClick={() => void newVersion(m)}
                            >
                              <RotateCcw className="size-3.5" /> Nova versão
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              disabled={busy}
                              onClick={() => void continueMsg(m)}
                            >
                              <FastForward className="size-3.5" />{" "}
                              {workingId === m.id ? "Escrevendo…" : "Continuar"}
                            </Button>
                          </div>
                        );
                      })()}

                    {editingId !== m.id && (
                      <div className="flex gap-1 opacity-80 transition-opacity hover:opacity-100">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-muted-foreground"
                          title="Ramificar a partir daqui"
                          aria-label="Ramificar a partir daqui"
                          disabled={isLoading}
                          onClick={() => void branchFrom(m)}
                        >
                          <GitBranch className="size-3.5" />
                        </Button>
                        {m.role === "assistant" && !isFallback(m) &&
                          (imagesByMessage[m.id]?.length ? (
                            <button
                              type="button"
                              className="scene-image-frame max-w-[92%]"
                              onClick={() => setImgOpen(true)}
                              title="Ver imagens geradas desta cena"
                            >
                              <img src={imagesByMessage[m.id][0].image_url} alt="Ilustração da cena" loading="lazy" />
                            </button>
                          ) : null)}
                        {!isFallback(m) && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-muted-foreground"
                            title={m.role === "user" ? "Editar e reenviar" : "Editar resposta"}
                            aria-label={m.role === "user" ? "Editar e reenviar" : "Editar resposta"}
                            disabled={isLoading}
                            onClick={() => {
                              setEditingId(m.id);
                              setEditText(textOf(m));
                            }}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                        {m.role === "assistant" && !isFallback(m) && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-muted-foreground"
                            title={
                              speakingId === m.id
                                ? speechPhase === "loading"
                                  ? "Cancelar geração"
                                  : speechPhase === "paused"
                                    ? "Retomar áudio"
                                    : "Pausar áudio"
                                : "Ouvir"
                            }
                            aria-label={
                              speakingId === m.id
                                ? speechPhase === "loading"
                                  ? "Cancelar geração"
                                  : speechPhase === "paused"
                                    ? "Retomar áudio"
                                    : "Pausar áudio"
                                : "Ouvir"
                            }
                            onClick={() => speech.activate(m.id, textOf(m))}
                          >
                            {speakingId === m.id ? (
                              speechPhase === "loading" ? (
                                <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />
                              ) : speechPhase === "paused" ? (
                                <Play className="size-3.5" />
                              ) : (
                                <Pause className="size-3.5" />
                              )
                            ) : (
                              <Volume2 className="size-3.5" />
                            )}
                          </Button>
                        )}
                        <ConfirmDelete
                          title="Tem certeza que deseja apagar esta mensagem?"
                          onConfirm={() => void deleteMessage(m)}
                        >
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            title="Apagar mensagem"
                            aria-label="Apagar mensagem"
                            disabled={isLoading}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </ConfirmDelete>
                      </div>
                    )}
                  </div>
                  // eslint-disable-next-line react-hooks/exhaustive-deps
                )),
              [
                messages,
                editingId,
                isLoading,
                speakingId,
                speechPhase,
                voiceOptions,
                alts,
                workingId,
                highlightId,
              ],
            )}

            {status === "submitted" && (
              <div className="flex justify-start">
                <div className="max-w-[92%] rounded-2xl bg-card/60 px-5 py-4 text-sm text-muted-foreground">
                  <span className="inline-flex gap-1">
                    <span className="animate-pulse">●</span>
                    <span className="animate-pulse [animation-delay:150ms]">●</span>
                    <span className="animate-pulse [animation-delay:300ms]">●</span>
                  </span>
                </div>
              </div>
            )}
          </div>
          <div ref={bottomRef} />
        </div>
      </div>

      {fallbackMessage && (
        <div className="border-t border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{fallbackReason}</p>
              {fallbackRaw && fallbackRaw !== fallbackReason && (
                <p className="mt-1 break-words font-mono text-[11px] text-amber-300/80">
                  {fallbackRaw}
                </p>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={isLoading}
              onClick={() => void resend()}
            >
              <RotateCcw className="size-4" /> Reenviar
            </Button>
          </div>
        </div>
      )}

      <VoicePlayer
        state={speech.state}
        audio={speech.audioRef.current}
        togglePause={speech.togglePause}
        stop={speech.stop}
        skipChunk={speech.skipToChunk}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="chat-composer shrink-0 border-t border-border/60 bg-background/75 px-3 py-3 backdrop-blur-xl"
      >
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1.5 text-xs text-muted-foreground"
              onClick={insertActionMarks}
              aria-label="Inserir marcação de ação (**)"
              title="Envolver o texto em **ação**"
            >
              <Bold className="size-3.5" /> Ação
            </Button>
          </div>
          <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            enterKeyHint="enter"
            inputMode="text"
            placeholder="Escreva sua ação ou fala… (Enter pula linha)"
            className="max-h-48 min-h-11 resize-none"
          />
          <Button
            type="button"
            size="icon"
            disabled={isLoading || !input.trim()}
            aria-label="Enviar"
            onClick={() => void submit()}
          >
            <Send className="size-4" />
          </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function isFallback(message: UIMessage) {
  return message.parts.some((part) => part.type === "data-fallback");
}

function textOf(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
}

function EditMessageForm({
  initial,
  isUser,
  onCancel,
  onSave,
}: {
  initial: string;
  isUser: boolean;
  onCancel: () => void;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(initial);
  const editRef = useRef<HTMLTextAreaElement>(null);
  function insertActionMarks() {
    const el = editRef.current;
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end);
    const next = `${text.slice(0, start)}**${selected}**${text.slice(end)}`;
    setText(next);
    requestAnimationFrame(() => {
      const caret = start + 2 + selected.length;
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }
  return (
    <div className="w-full max-w-[92%] space-y-2">
      <Textarea
        ref={editRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="resize-none"
        autoFocus
      />
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="mr-auto h-7 gap-1.5 text-xs text-muted-foreground"
          onClick={insertActionMarks}
          aria-label="Inserir marcação de ação (**)"
          title="Envolver o texto em **ação**"
        >
          <Bold className="size-3.5" /> Ação
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          <X className="size-4" /> Cancelar
        </Button>
        <Button size="sm" onClick={() => onSave(text)}>
          <Check className="size-4" /> {isUser ? "Salvar e reenviar" : "Salvar"}
        </Button>
      </div>
    </div>
  );
}
