import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  Compass,
  Gift,
  History,
  LoaderCircle,
  Lock,
  Palette,
  Sparkles,
  Star,
  Telescope,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { claimDailyCheckin, hasClaimedToday, useEconomy, useFlame, useTransactions, type Flame } from "@/hooks/use-economy";

export const Route = createFileRoute("/_authenticated/observatorio")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Observatório — Lumen" },
      { name: "description", content: "Seu céu de progresso: constelações, Centelhas, coleções e expedições." },
    ],
  }),
  component: ObservatorioPage,
});

type Relic = {
  id: string;
  slug: string;
  name: string;
  description: string;
  rarity: string;
  origin: string;
  price: number;
  icon: string;
};
type Letter = {
  id: string;
  slug: string;
  category: string;
  title: string;
  body: string;
  icon: string;
  position: number;
};
type Achievement = {
  id: string;
  slug: string;
  name: string;
  description: string;
  constellation: string;
  icon: string;
};

const CONSTELLATIONS: { slug: string; name: string; desc: string; link?: { to: string; label: string } }[] = [
  { slug: "narradores", name: "Narradores", desc: "Continuar histórias no Editor de Histórias.", link: { to: "/stories", label: "Abrir Histórias" } },
  { slug: "encontros", name: "Encontros", desc: "Viver roleplays com seus personagens.", link: { to: "/chat", label: "Abrir Roleplay" } },
  { slug: "criadores", name: "Criadores", desc: "Criar personagens próprios.", link: { to: "/characters", label: "Abrir Personagens" } },
  { slug: "guardioes", name: "Guardiões", desc: "Alimentar o Modo Memória nas cenas." },
  { slug: "ilustradores", name: "Ilustradores", desc: "Ilustrar cenas com imagens geradas." },
  { slug: "melodias", name: "Melodias", desc: "Explorar voz e Leiturinha." },
  { slug: "exploradores", name: "Exploradores", desc: "Conhecer a Comunidade e seus personagens.", link: { to: "/characters", label: "Explorar" } },
];

const EXPEDITIONS: { slug: string; name: string; desc: string; reward: number; target: number }[] = [
  { slug: "mensagens", name: "Primeiras Palavras", desc: "Envie mensagens em conversas.", reward: 40, target: 10 },
  { slug: "ramificacoes", name: "Caminhos Paralelos", desc: "Ramifique conversas para explorar outras respostas.", reward: 60, target: 3 },
  { slug: "historias", name: "Tecedor de Tramas", desc: "Continue histórias no Editor de Histórias.", reward: 60, target: 3 },
  { slug: "capitulos", name: "Capítulos Escritos", desc: "Escreva capítulos nos seus enredos.", reward: 80, target: 5 },
  { slug: "personagens", name: "Fazendeiro de Fichas", desc: "Crie personagens novos.", reward: 50, target: 3 },
  { slug: "imagens", name: "Pincel Estelar", desc: "Gere imagens de cena.", reward: 60, target: 5 },
  { slug: "chama", name: "Semana Acesa", desc: "Mantenha a Chama Diária por 7 dias.", reward: 70, target: 7 },
];

const RARITY_STYLE: Record<string, string> = {
  comum: "border-border",
  rara: "border-sky-500/50",
  "épica": "border-violet-500/60",
  "lendária": "border-amber-500/70",
  "mitológica": "border-rose-500/70",
};

const SPECIES = [
  { id: "lumis", name: "Lumis", emoji: "🫧" },
  { id: "neblias", name: "Néblias", emoji: "🌫️" },
  { id: "lunaris", name: "Lunaris", emoji: "🌙" },
  { id: "floris", name: "Flóris", emoji: "🌸" },
  { id: "astralis", name: "Astralis", emoji: "⭐" },
] as const;
const COLORS = ["#ffd166", "#a3e635", "#60a5fa", "#f472b6", "#f97316", "#e5e7eb"] as const;

function useOwnedCollections() {
  const relics = useQuery({
    queryKey: ["relics-owned"],
    queryFn: async () => {
      const [catalog, owned] = await Promise.all([
        supabase.from("relics").select("*").order("position"),
        supabase.from("user_relics").select("relic_id,created_at"),
      ]);
      if (catalog.error) throw catalog.error;
      if (owned.error) throw owned.error;
      const ownedMap = new Map((owned.data ?? []).map((o) => [o.relic_id, o.created_at]));
      return (catalog.data ?? []).map((r) => ({
        ...r,
        owned: ownedMap.has(r.id),
        ownedAt: ownedMap.get(r.id) ?? null,
      })) as (Relic & { owned: boolean; ownedAt: string | null })[];
    },
  });

  const letters = useQuery({
    queryKey: ["letters-owned"],
    queryFn: async () => {
      const [catalog, owned] = await Promise.all([
        supabase.from("letters").select("*").order("position"),
        supabase.from("user_letters").select("letter_id"),
      ]);
      if (catalog.error) throw catalog.error;
      if (owned.error) throw owned.error;
      const ownedSet = new Set((owned.data ?? []).map((o) => o.letter_id));
      return (catalog.data ?? []).map((l) => ({
        ...l,
        owned: ownedSet.has(l.id),
      })) as (Letter & { owned: boolean })[];
    },
  });

  const achievements = useQuery({
    queryKey: ["achievements-owned"],
    queryFn: async () => {
      const [catalog, owned] = await Promise.all([
        supabase.from("achievements").select("*").order("position"),
        supabase.from("user_achievements").select("achievement_id"),
      ]);
      if (catalog.error) throw catalog.error;
      if (owned.error) throw owned.error;
      // Recalcula conquistas com base em dados reais; falha silenciosa é ok.
      void supabase.rpc("evaluate_achievements").then(
        () => undefined,
        () => undefined,
      );
      const ownedSet = new Set((owned.data ?? []).map((o) => o.achievement_id));
      return (catalog.data ?? []).map((a) => ({
        ...a,
        owned: ownedSet.has(a.id),
      })) as (Achievement & { owned: boolean })[];
    },
  });

  const expeditions = useQuery({
    queryKey: ["expeditions"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_expeditions");
      if (error) throw error;
      return (data ?? {}) as Record<string, { progress: number; target: number }>;
    },
  });

  const mascot = useQuery({
    queryKey: ["mascot"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_mascot")
        .select("species,name,color")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  return { relics, letters, achievements, expeditions, mascot };
}

function ObservatorioPage() {
  const { wallet, isLoading: walletLoading } = useEconomy();
  const flame = useFlame();
  const { relics, letters, achievements, expeditions, mascot } = useOwnedCollections();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/30 via-background to-background" />
        <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(1.2px_1.2px_at_20%_30%,white,transparent),radial-gradient(1px_1px_at_70%_15%,white,transparent),radial-gradient(1.5px_1.5px_at_45%_70%,white,transparent),radial-gradient(1px_1px_at_85%_55%,white,transparent),radial-gradient(1px_1px_at_10%_80%,white,transparent)] [background-size:220px_220px]" />
      </div>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-serif text-4xl tracking-tight">
              <Telescope className="size-7 text-amber-400" /> Observatório
            </h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Seu céu de progresso: cada conversa, história e imagem acende uma estrela.
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center">
            <p className="text-xs text-muted-foreground">Centelhas</p>
            <p className="text-2xl font-semibold tabular-nums text-amber-500">
              {walletLoading ? "…" : wallet?.isUnlimited ? "∞ Ilimitadas" : `${wallet?.balance ?? 0} ✦`}
            </p>
          </div>
        </div>

        <Tabs defaultValue="constelacoes" className="mt-8">
          <TabsList className="flex w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="constelacoes"><Star className="size-4" /> Constelações</TabsTrigger>
            <TabsTrigger value="chama"><Gift className="size-4" /> Chama Diária</TabsTrigger>
            <TabsTrigger value="expedicoes"><Compass className="size-4" /> Expedições</TabsTrigger>
            <TabsTrigger value="museu"><Sparkles className="size-4" /> Museu</TabsTrigger>
            <TabsTrigger value="cartas"><BookOpen className="size-4" /> Correio</TabsTrigger>
            <TabsTrigger value="mascote"><Palette className="size-4" /> Mascote</TabsTrigger>
            <TabsTrigger value="inspiracao"><Sparkles className="size-4" /> Inspiração</TabsTrigger>
            <TabsTrigger value="diario"><History className="size-4" /> Diário</TabsTrigger>
          </TabsList>

          <TabsContent value="constelacoes" className="mt-6">
            <ConstellationsTab achievements={achievements.data ?? []} flame={flame.data} />
          </TabsContent>
          <TabsContent value="chama" className="mt-6">
            <FlameTab />
          </TabsContent>
          <TabsContent value="expedicoes" className="mt-6">
            <ExpeditionsTab expeditions={expeditions.data ?? {}} />
          </TabsContent>
          <TabsContent value="museu" className="mt-6">
            <MuseumTab relics={relics.data} />
          </TabsContent>
          <TabsContent value="cartas" className="mt-6">
            <LettersTab letters={letters.data} />
          </TabsContent>
          <TabsContent value="mascote" className="mt-6">
            <MascotTab mascot={mascot.data} />
          </TabsContent>
          <TabsContent value="inspiracao" className="mt-6">
            <InspirationTab />
          </TabsContent>
          <TabsContent value="diario" className="mt-6">
            <DiaryTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function ConstellationsTab({ achievements, flame }: { achievements: (Achievement & { owned: boolean })[]; flame: Flame | null | undefined }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {CONSTELLATIONS.map((c) => {
          const own = achievements.filter((a) => a.constellation === c.slug);
          const done = own.filter((a) => a.owned).length;
          const pct = own.length ? Math.round((done / own.length) * 100) : 0;
          return (
            <div key={c.slug} className="rounded-xl border border-border bg-card/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">✦ {c.name}</h3>
                {pct >= 100 && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-500">completa</span>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>
              {own.length > 0 && <Progress className="mt-3" value={pct} aria-label={`Progresso em ${c.name}`} />}
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                {own.map((a) => (
                  <span
                    key={a.id}
                    title={a.description}
                    className={`rounded-full border px-2 py-0.5 ${a.owned ? "border-amber-500/60 text-amber-500" : "border-border text-muted-foreground"}`}
                  >
                    {a.owned ? a.icon : <Lock className="inline size-3" />} {a.name}
                  </span>
                ))}
              </div>
              {c.link && (
                <Link className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-foreground" to={c.link.to}>
                  {c.link.label} →
                </Link>
              )}
            </div>
          );
        })}
      </div>
      <div className="rounded-xl border border-border bg-card/70 p-4 text-sm">
        <h3 className="font-medium">Recordes pessoais</h3>
        <p className="mt-1 text-muted-foreground">
          Chama mais longa: <span className="font-medium text-foreground">{flame?.longestStreak ?? 0} dias</span> ·
          Dias de chama no total: <span className="font-medium text-foreground">{flame?.totalCheckins ?? 0}</span>
        </p>
      </div>
    </div>
  );
}

function FlameTab() {
  const queryClient = useQueryClient();
  const flame = useFlame();
  const [claiming, setClaiming] = useState(false);
  const data = flame.data;
  const streak = data?.currentStreak ?? 0;
  const claimed = hasClaimedToday(data);

  async function claim() {
    if (claiming) return;
    setClaiming(true);
    try {
      const r = await claimDailyCheckin();
      await queryClient.invalidateQueries({ queryKey: ["flame"] });
      await queryClient.invalidateQueries({ queryKey: ["wallet"] });
      if (r.already) toast("O presente de hoje já foi resgatado.");
      else if (r.reward > 0) toast.success(`+${r.reward} ✦ — Chama do dia ${r.streak}!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para resgatar agora.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        A chama acende sozinha quando você entra. Resgate o presente todos os dias para aumentar a
        sequência — marcos em 7, 14, 30, 60 e 100 dias pagam bônus grandes. Fuso: America/Sao_Paulo.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={claimed || claiming} onClick={() => void claim()}>
          <Gift className="size-4" /> {claimed ? "Presente de hoje resgatado" : "Resgatar presente de hoje"}
        </Button>
        <span className="text-sm text-muted-foreground">
          Sequência: {streak} · Recorde: {data?.longestStreak ?? 0}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: Math.min(30, Math.max(streak, 7)) }, (_, i) => (
          <span
            key={i}
            className={`size-3 rounded-full ${i < Math.min(30, streak) ? "bg-amber-500" : "bg-border"}`}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

function ExpeditionsTab({ expeditions }: { expeditions: Record<string, { progress: number; target: number }> }) {
  const queryClient = useQueryClient();
  const [claiming, setClaiming] = useState<string | null>(null);

  async function claim(slug: string, target: number, reward: number) {
    if (claiming) return;
    setClaiming(slug);
    try {
      const { data, error } = await supabase.rpc("claim_expedition", {
        p_slug: slug, p_target: target, p_reward: reward,
      });
      if (error) throw error;
      const r = (data ?? {}) as { ok?: boolean; reason?: string; balance?: number };
      if (r.ok) {
        toast.success(`Expedição concluída! Recompensa registrada (+${reward} ✦).`);
        await queryClient.invalidateQueries({ queryKey: ["wallet"] });
        await queryClient.invalidateQueries({ queryKey: ["expeditions"] });
      } else if (r.reason === "ja-reivindicada") {
        toast("Essa expedição já foi recompensada.");
      } else if (r.reason === "progresso insuficiente") {
        toast("Ainda falta um pouco para concluir esta expedição.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para reivindicar agora.");
    } finally {
      setClaiming(null);
    }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {EXPEDITIONS.map((x) => {
        const prog = expeditions[x.slug];
        const progress = Math.min(x.target, prog?.progress ?? 0);
        const complete = progress >= x.target;
        return (
          <div key={x.slug} className="rounded-xl border border-border bg-card/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">{x.name}</h3>
              <span className="text-sm text-amber-500">+{x.reward} ✦</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{x.desc}</p>
            <Progress className="mt-3" value={(progress / x.target) * 100} aria-label={`Progresso: ${x.name}`} />
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{progress}/{x.target}</span>
              <Button
                type="button"
                size="sm"
                variant={complete ? "default" : "outline"}
                disabled={!complete || claiming === x.slug}
                onClick={() => void claim(x.slug, x.target, x.reward)}
              >
                {claiming === x.slug ? <LoaderCircle className="size-4 animate-spin" /> : complete ? <Check className="size-4" /> : null}
                {complete ? "Reivindicar" : "Em progresso"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MuseumTab({ relics }: { relics: (Relic & { owned: boolean; ownedAt: string | null })[] | undefined }) {
  const queryClient = useQueryClient();
  const { wallet, invalidate } = useEconomy();
  const [buying, setBuying] = useState<string | null>(null);

  async function buy(slug: string) {
    if (buying) return;
    setBuying(slug);
    try {
      const { data, error } = await supabase.rpc("purchase_relic", { p_slug: slug });
      if (error) throw error;
      const r = (data ?? {}) as { ok?: boolean; reason?: string };
      if (r.ok) {
        toast.success("Relíquia conquistada! Ela já está no seu museu.");
        await invalidate();
        await queryClient.invalidateQueries({ queryKey: ["relics-owned"] });
      } else if (r.reason === "ja-tem") {
        toast("Você já tem essa relíquia.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para comprar agora.");
    } finally {
      setBuying(null);
    }
  }

  if (!relics) return <p className="text-sm text-muted-foreground">Carregando museu…</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {relics.map((r) => (
        <div key={r.id} className={`rounded-xl border-2 bg-card/70 p-4 ${RARITY_STYLE[r.rarity] ?? "border-border"} ${r.owned ? "" : "opacity-90"}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-medium"><span className="text-xl" aria-hidden="true">{r.icon}</span> {r.name}</h3>
              <p className="text-xs capitalize text-muted-foreground">{r.rarity}</p>
            </div>
            {r.owned ? (
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-xs text-emerald-600 dark:text-emerald-400">
                <Check className="size-3.5" /> No acervo
              </span>
            ) : r.origin === "loja" ? (
              <Button type="button" size="sm" disabled={buying === r.slug} onClick={() => void buy(r.slug)}>
                {buying === r.slug ? <LoaderCircle className="size-4 animate-spin" /> : null} {r.price} ✦
              </Button>
            ) : (
              <span className="rounded-full border border-border px-2 py-1 text-xs text-muted-foreground">conquista</span>
            )}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>
          {r.owned && r.ownedAt && (
            <p className="mt-1 text-xs text-muted-foreground">
              Desbloqueada em {new Date(r.ownedAt).toLocaleDateString("pt-BR")}
              {wallet?.isUnlimited ? " · carteira ilimitada" : ""}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

const LETTER_CATEGORY_LABEL: Record<string, string> = {
  inspiracao: "Inspiração",
  personagens: "Personagens",
  enredos: "Enredos",
  universos: "Universos",
  misterios: "Mistérios",
  comemorativas: "Comemorativas",
};

function LettersTab({ letters }: { letters: (Letter & { owned: boolean })[] | undefined }) {
  const queryClient = useQueryClient();
  const [claiming, setClaiming] = useState<string | null>(null);

  async function claim(slug: string) {
    if (claiming) return;
    setClaiming(slug);
    try {
      const { data, error } = await supabase.rpc("claim_letter", { p_slug: slug });
      if (error) throw error;
      const r = (data ?? {}) as { ok?: boolean };
      if (r.ok) {
        toast.success("Carta guardada no seu Correio das Estrelas.");
        await queryClient.invalidateQueries({ queryKey: ["letters-owned"] });
      } else {
        toast("Essa carta já estava no seu acervo.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para guardar a carta agora.");
    } finally {
      setClaiming(null);
    }
  }

  if (!letters) return <p className="text-sm text-muted-foreground">Carregando cartas…</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {letters.map((l) => (
        <div key={l.id} className="rounded-xl border border-border bg-card/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium"><span aria-hidden="true">{l.icon}</span> {l.title}</h3>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {LETTER_CATEGORY_LABEL[l.category] ?? l.category}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{l.body}</p>
          <Button
            type="button"
            size="sm"
            variant={l.owned ? "outline" : "secondary"}
            className="mt-3"
            disabled={l.owned || claiming === l.slug}
            onClick={() => void claim(l.slug)}
          >
            {l.owned ? <><Check className="size-4" /> No acervo</> : claiming === l.slug ? <LoaderCircle className="size-4 animate-spin" /> : "Guardar carta"}
          </Button>
        </div>
      ))}
    </div>
  );
}

function MascotTab({ mascot }: { mascot: { species: string; name: string; color: string } | null | undefined }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<string>("lumis");
  const [color, setColor] = useState<string>(COLORS[0]);
  const loaded = useRef(false);

  useEffect(() => {
    if (!mascot || loaded.current) return;
    loaded.current = true;
    setName(mascot.name);
    setSpecies(mascot.species);
    setColor(mascot.color);
  }, [mascot]);

  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada");
      const { error } = await supabase
        .from("user_mascot")
        .upsert({ user_id: auth.user.id, species, name: name.trim() || "Lumi", color, accessories: [] });
      if (error) throw error;
      toast.success("Mascote salvo — ele brilha lá em cima no seu céu.");
      await queryClient.invalidateQueries({ queryKey: ["mascot"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para salvar o mascote agora.");
    } finally {
      setSaving(false);
    }
  }

  const current = SPECIES.find((s) => s.id === species) ?? SPECIES[0];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card/70 p-4">
        <span className="text-5xl motion-safe:animate-pulse" aria-hidden="true" style={{ color }}>{current.emoji}</span>
        <div>
          <h3 className="font-medium">{name || "Lumi"}</h3>
          <p className="text-sm text-muted-foreground">{current.name} — seu familiar do Observatório.</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="mascot-name">Nome</label>
          <Input id="mascot-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Lumi" />
        </div>
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Espécie</span>
          <div className="flex flex-wrap gap-1">
            {SPECIES.map((s) => (
              <Button key={s.id} type="button" size="sm" variant={species === s.id ? "default" : "outline"} className="h-8" onClick={() => setSpecies(s.id)}>
                <span aria-hidden="true">{s.emoji}</span> {s.name}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Cor do brilho</span>
          <div className="flex flex-wrap gap-1">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Cor ${c}`}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
                className={`size-7 rounded-full border-2 ${color === c ? "border-foreground" : "border-transparent"}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </div>
      <Button type="button" onClick={() => void save()} disabled={saving}>
        {saving ? <LoaderCircle className="size-4 animate-spin" /> : null} Salvar mascote
      </Button>
    </div>
  );
}

const INSPIRATION_ITEMS: { id: string; category: string; title: string; body: string }[] = [
  { id: "conflito-1", category: "Conflitos", title: "O lastro da lealdade", body: "Um aliado descobre que foi pago para trair — e que o pagamento já foi gasto com um presente para o traido." },
  { id: "conflito-2", category: "Conflitos", title: "Direito de salvar", body: "Só uma pessoa pode salvar o grupo, e ela é a única que nunca foi ouvida." },
  { id: "reviravolta-1", category: "Reviravoltas", title: "O mapa mentia", body: "O mapa estava certo o tempo todo — era o território que mudava de lugar." },
  { id: "reviravolta-2", category: "Reviravoltas", title: "Quem escreveu", body: "As profecias eram reais. O problema: foram escritas pela vilã, com outra intenção." },
  { id: "romance-1", category: "Romance", title: "Três olhares", body: "Dois personagens se cruzam três vezes. Em qual delas a história muda para sempre?" },
  { id: "romance-2", category: "Romance", title: "Boas razões", body: "Há um motivo perfeitamente válido para não se amarem. Descubra-o tarde." },
  { id: "misterio-1", category: "Mistério", title: "O bilhete sem autor", body: "Um bilhete aparece em casa de campo fechada. Ninguém entrou. Ninguém saiu. Ele cresce uma palavra por dia." },
  { id: "misterio-2", category: "Mistério", title: "O segredo barato", body: "Um segredo está à venda por um preço absurdo de barato. O custo real é outro." },
  { id: "arquetipo-1", category: "Arquétipos", title: "Guardião relutante", body: "Alguém protege um segredo em que não acredita. Como convencê-lo a abrir mão?" },
  { id: "arquetipo-2", category: "Arquétipos", title: "O herói de aluguel", body: "Ele faz o bem por dinheiro — e é o melhor do ofício. O que aconteceria se um dia não pagassem?" },
  { id: "mundo-1", category: "Construção de mundos", title: "Três leis", body: "Escolha três leis que ninguém pode quebrar no seu mundo — e uma pessoa que quebra uma delas hoje." },
  { id: "mundo-2", category: "Construção de mundos", title: "A moeda local", body: "O que as pessoas do seu mundo dão uns aos outros quando não sobra nada? Isso define o reino." },
  { id: "cenario-1", category: "Cenários", title: "Lugar com memória", body: "Descreva um lugar que lembra de quem partiu. O que ele devolve aos visitantes?" },
  { id: "cenario-2", category: "Cenários", title: "O último ponto de luz", body: "Um posto de gasolina à beira de uma estrada que não existe mais no mapa." },
  { id: "personagem-1", category: "Desenvolvimento de personagens", title: "O que nunca contaria", body: "Escreva três coisas que seu personagem jamais contaria a ninguém. Depois, force uma delas a vazar." },
  { id: "personagem-2", category: "Desenvolvimento de personagens", title: "Medo com fome", body: "Qual o medo que consome seu personagem devagar — e como ele disfarça isso de virtude?" },
  { id: "segredo-1", category: "Segredos", title: "Cofre coletivo", body: "Três personagens guardam juntos um segredo que nenhum deles sabe completo." },
];

function InspirationTab() {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [filter, setFilter] = useState("Todos");
  const [sendingId, setSendingId] = useState<string | null>(null);

  const favorites = useQuery({
    queryKey: ["inspiration-favorites"],
    queryFn: async () => {
      const { data, error } = await supabase.from("inspiration_favorites").select("item_id");
      if (error) throw error;
      return new Set((data ?? []).map((f) => f.item_id));
    },
  });

  const categories = useMemo(
    () => ["Todos", ...Array.from(new Set(INSPIRATION_ITEMS.map((i) => i.category)))],
    [],
  );
  const visible = INSPIRATION_ITEMS.filter((i) => filter === "Todos" || i.category === filter);

  async function toggleFav(id: string) {
    const owned = favorites.data?.has(id) ?? false;
    if (owned) {
      const { error } = await supabase.from("inspiration_favorites").delete().eq("item_id", id);
      if (error) return toast.error("Não deu para remover agora.");
    } else {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return toast.error("Sessão expirada. Entre de novo.");
      const { error } = await supabase
        .from("inspiration_favorites")
        .insert({ user_id: auth.user.id, item_id: id });
      if (error) return toast.error("Não deu para salvar agora.");
    }
    await queryClient.invalidateQueries({ queryKey: ["inspiration-favorites"] });
  }

  async function sendToStory(item: { id: string; title: string; body: string }, noteText: string) {
    setSendingId(item.id);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada");
      const title = `Inspirado em: ${item.title}`;
      const premise = noteText.trim()
        ? `${item.body}\n\nSua anotação: ${noteText.trim()}`
        : item.body;
      const { data: created, error: createError } = await supabase
        .from("stories")
        .insert({ user_id: auth.user.id, title, premise })
        .select("id")
        .single();
      if (createError) throw createError;
      toast.success("História criada no Editor com essa ideia como premissa.");
      void created;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para criar a história agora.");
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Faíscas para escrever: conflitos, reviravoltas, romance, mistério, arquétipos, mundos e
        personagens. Salve as suas favoritas ou transforme uma ideia em história nova.
      </p>
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder="Anote sua ideia antes de enviar (opcional)…"
      />
      <div className="flex flex-wrap gap-1" role="group" aria-label="Categorias de inspiração">
        {categories.map((c) => (
          <Button key={c} type="button" size="sm" variant={filter === c ? "secondary" : "ghost"} onClick={() => setFilter(c)}>
            {c}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((item) => {
          const isFav = favorites.data?.has(item.id) ?? false;
          return (
            <div key={item.id} className="rounded-xl border border-border bg-card/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{item.title}</h3>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">{item.category}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
              <div className="mt-3 flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void toggleFav(item.id)} aria-pressed={isFav}>
                  <Star className={`size-4 ${isFav ? "fill-amber-400 text-amber-400" : ""}`} /> {isFav ? "Favoritada" : "Favoritar"}
                </Button>
                <Button type="button" size="sm" variant="secondary" disabled={sendingId === item.id} onClick={() => void sendToStory(item, note)}>
                  {sendingId === item.id ? <LoaderCircle className="size-4 animate-spin" /> : null} Criar história
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      {saved.length > 0 && (
        <div className="rounded-xl border border-border bg-card/70 p-3">
          <p className="text-sm font-medium">Suas anotações desta sessão</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
            {saved.map((s, i) => <li key={`${i}-${s.slice(0, 12)}`}>{s}</li>)}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            const text = note.trim();
            if (!text) return;
            setSaved((s) => [...s, text]);
            setNote("");
            toast.success("Ideia anotada nesta sessão.");
          }}
        >
          Anotar ideia escrita acima
        </Button>
      </div>
    </div>
  );
}

function DiaryTab() {
  const transactions = useTransactions();
  const { wallet } = useEconomy();

  if (transactions.isLoading) return <p className="text-sm text-muted-foreground">Carregando diário…</p>;
  const rows = transactions.data ?? [];
  if (transactions.isError || rows.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Seu diário de bordo mostra ganhos e gastos de Centelhas, conquistas e presentes da chama.
          Ele começa a ser escrito quando você interage com o Observatório.
        </p>
        <p className="text-sm text-muted-foreground">
          Saldo atual: {wallet?.isUnlimited ? "∞ Ilimitadas" : `${wallet?.balance ?? 0} ✦`}
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Saldo atual: {wallet?.isUnlimited ? "∞ Ilimitadas" : `${wallet?.balance ?? 0} ✦`}
      </p>
      <ul className="divide-y divide-border/60 rounded-xl border border-border bg-card/70">
        {rows.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div>
              <p className="font-medium">{t.reason}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(t.created_at).toLocaleString("pt-BR")}
              </p>
            </div>
            <span className={`tabular-nums ${t.amount > 0 ? "text-emerald-600 dark:text-emerald-400" : t.amount < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}>
              {t.amount > 0 ? `+${t.amount}` : t.amount === 0 ? "—" : t.amount} ✦
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
