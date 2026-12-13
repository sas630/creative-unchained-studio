import { useEffect, useState } from "react";
import { LoaderCircle, Pause, Play, RotateCcw, RotateCw, Square, Star, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  GOOGLE_VOICES,
  VOICE_STYLES,
  VOICE_TRAITS,
  isBrazilianVoice,
  voiceGender,
  type VoiceGender,
  type VoiceOptions,
} from "@/lib/voice-options";
import type { SpeechState } from "@/hooks/use-speech";

function VoicePicker({ value, voices, onPick }: {
  value: string;
  voices: { id: string; label: string; timbre?: string }[];
  onPick: (voice: string) => void;
}) {
  const selected = voices.find((v) => v.id === value) ?? voices[0];
  return (
    <div className="space-y-2">
      <Select value={selected?.id} onValueChange={onPick}>
        <SelectTrigger aria-label="Escolher voz"><SelectValue /></SelectTrigger>
        <SelectContent>
          {voices.map((voice) => (
            <SelectItem key={voice.id} value={voice.id}>{voice.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selected?.timbre && <p className="text-xs text-muted-foreground">{selected.timbre}</p>}
    </div>
  );
}

function GoogleVoicePicker({ options, update, filter }: {
  options: VoiceOptions;
  update: (patch: Partial<VoiceOptions>) => void;
  filter: (gender: VoiceGender) => boolean;
}) {
  const pool = GOOGLE_VOICES.filter((voice) => filter(voiceGender(voice)));
  const fallback = pool[0] ?? "Fenrir";
  const voice = filter(voiceGender(options.voice)) ? options.voice : fallback;
  if (!pool.includes(voice as (typeof GOOGLE_VOICES)[number])) {
    // current selection is in the other tab; the select still shows pool values
  }
  function toggleFavorite(name: string) {
    const favorites = options.favorites.includes(name)
      ? options.favorites.filter((v) => v !== name)
      : [...options.favorites, name].slice(-12);
    update({ favorites });
  }
  const isFavorite = options.favorites.includes(voice);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="text-xs"
          onClick={() => toggleFavorite(voice)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? "Remover dos favoritos" : "Salvar nos favoritos"}
        >
          <Star className={`size-4 ${isFavorite ? "fill-current text-amber-400" : ""}`} />
          {isFavorite ? "Nos favoritos" : "Salvar nos favoritos"}
        </Button>
      </div>
      <VoicePicker
        value={voice}
        onPick={(picked) => update({ voice: picked })}
        voices={pool.map((name) => ({
          id: name,
          label: `${name} · ${VOICE_TRAITS[name]?.timbre ?? "Voz equilibrada"}`,
          timbre: VOICE_TRAITS[name]?.timbre,
        }))}
      />
      <div className="space-y-2">
        <Label htmlFor="voice-style">Estilo da leitura</Label>
        <Select value={options.voiceStyle} onValueChange={(voiceStyle) => update({ voiceStyle })}>
          <SelectTrigger id="voice-style">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VOICE_STYLES.map((style) => (
              <SelectItem key={style.id} value={style.id}>{style.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {pool.length} timbres × {VOICE_STYLES.length} estilos = {pool.length * VOICE_STYLES.length} jeitos de ouvir a mesma história.
        </p>
      </div>
    </div>
  );
}

export function VoiceControls({ options, update, preview, state, stop }: {
  options: VoiceOptions; update: (patch: Partial<VoiceOptions>) => void;
  preview: () => void; state: SpeechState; stop: () => void;
}) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    function load() {
      const all = synth?.getVoices() ?? [];
      const pt = all.filter((v) => isBrazilianVoice(v.lang));
      // Navegadores sem pt-BR instalado ainda oferecem as outras vozes.
      setVoices(pt.length ? pt : all.filter((v) => /^pt/i.test(v.lang)));
    }
    load();
    synth?.addEventListener("voiceschanged", load);
    // Firefox e Samsung Internet demoram a listar vozes: tente mais duas vezes.
    const retries = [500, 2000].map((delay) => window.setTimeout(load, delay));
    return () => {
      synth?.removeEventListener("voiceschanged", load);
      retries.forEach((t) => window.clearTimeout(t));
    };
  }, []);
  const active = state.id === "voice-preview";
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="voice-mode">Origem da voz</Label>
        <Select value={options.mode} onValueChange={(mode) => update({ mode: mode === "device" ? "device" : "google" })}>
          <SelectTrigger id="voice-mode"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="google">Google · neural</SelectItem>
            <SelectItem value="device">Aparelho · sem chave</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="voice-reading">Leitura</Label>
        <Select value={options.reading} onValueChange={(reading) => update({ reading: reading === "full" ? "full" : "dialogue" })}>
          <SelectTrigger id="voice-reading"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="dialogue">Apenas falas entre aspas</SelectItem>
            <SelectItem value="full">Mensagem completa</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {options.mode === "google" ? (
        <Tabs defaultValue="femininas">
          <TabsList className="w-full">
            <TabsTrigger value="femininas" className="flex-1">Femininas</TabsTrigger>
            <TabsTrigger value="masculinas" className="flex-1">Masculinas</TabsTrigger>
            <TabsTrigger value="favoritas" className="flex-1">
              Favoritas{options.favorites.length ? ` (${options.favorites.length})` : ""}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="femininas" className="mt-3">
            <GoogleVoicePicker options={options} update={update} filter={(g) => g === "feminina"} />
          </TabsContent>
          <TabsContent value="masculinas" className="mt-3">
            <GoogleVoicePicker options={options} update={update} filter={(g) => g === "masculina"} />
          </TabsContent>
          <TabsContent value="favoritas" className="mt-3">
            {options.favorites.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                Escolha uma voz e toque em “Salvar nos favoritos” para ela aparecer aqui.
              </p>
            ) : (
              <VoicePicker
                value={options.favorites.includes(options.voice) ? options.voice : options.favorites[0]!}
                onPick={(picked) => update({ voice: picked })}
                voices={options.favorites.map((name) => ({
                  id: name,
                  label: `${name} · ${VOICE_TRAITS[name]?.timbre ?? "Voz equilibrada"}${voiceGender(name) === "feminina" ? " (fem.)" : " (masc.)"}`,
                  timbre: VOICE_TRAITS[name]?.timbre,
                }))}
              />
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="voice-device">Voz do aparelho</Label>
          <Select value={options.deviceVoice} onValueChange={(deviceVoice) => update({ deviceVoice })}>
            <SelectTrigger id="voice-device"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{voices.length ? "Padrão pt-BR" : "Sem voz pt-BR instalada"}</SelectItem>
              {voices.map((voice) => (
                <SelectItem key={voice.voiceURI} value={voice.voiceURI}>{voice.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="space-y-3">
        <div className="flex justify-between"><Label>Velocidade</Label><span className="text-sm text-muted-foreground">{options.rate.toFixed(1)}×</span></div>
        <Slider aria-label="Velocidade da voz" min={0.5} max={2} step={0.1} value={[options.rate]} onValueChange={([rate]) => { if (rate !== undefined) update({ rate }); }} />
      </div>
      {options.mode === "device" && <div className="space-y-3">
        <div className="flex justify-between"><Label>Tom</Label><span className="text-sm text-muted-foreground">{options.pitch.toFixed(1)}</span></div>
        <Slider aria-label="Tom da voz" min={0.5} max={2} step={0.1} value={[options.pitch]} onValueChange={([pitch]) => { if (pitch !== undefined) update({ pitch }); }} />
      </div>}
      <Button type="button" variant="outline" onClick={active ? stop : preview}>
        {active ? state.phase === "loading" ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Square className="size-4" /> : <Volume2 className="size-4" />}
        {active ? state.phase === "loading" ? "Cancelar teste" : "Parar teste" : "Ouvir teste"}
      </Button>
    </div>
  );
}

function time(seconds: number) { return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`; }
export function VoicePlayer({ state, audio, togglePause, stop, skipChunk }: {
  state: SpeechState; audio: HTMLAudioElement | null; togglePause: () => void; stop: () => void; skipChunk: (delta: number) => void;
}) {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    setPosition(0); setDuration(0);
    if (!audio) return;
    function sync() { setPosition(audio?.currentTime ?? 0); setDuration(Number.isFinite(audio?.duration) ? audio?.duration ?? 0 : 0); }
    sync(); audio.addEventListener("timeupdate", sync); audio.addEventListener("loadedmetadata", sync);
    return () => { audio.removeEventListener("timeupdate", sync); audio.removeEventListener("loadedmetadata", sync); };
  }, [audio]);
  function skip(delta: number) {
    if (!audio) return;
    const limit = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : audio.currentTime + delta;
    audio.currentTime = Math.max(0, Math.min(limit, audio.currentTime + delta));
    setPosition(audio.currentTime);
  }
  if (!state.id) return null;
  return (
    <div role="region" aria-label="Reprodutor de voz" className="shrink-0 border-t border-border bg-background px-4 py-2">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <Button size="icon" variant="ghost" aria-label={state.phase === "loading" ? "Cancelar geração" : state.phase === "paused" ? "Retomar áudio" : "Pausar áudio"} onClick={togglePause}>
          {state.phase === "loading" ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : state.phase === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
        </Button>
        <Button size="icon" variant="ghost" aria-label="Trecho anterior" disabled={state.total <= 1} onClick={() => skipChunk(-1)}>
          <RotateCcw className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex justify-between gap-2 text-xs text-muted-foreground">
            <span aria-live="polite">{state.phase === "loading" ? "Gerando áudio…" : state.source === "device" ? "Voz pt-BR do aparelho" : "Voz Google"}{state.total > 1 ? ` · ${state.chunk}/${state.total}` : ""}</span>
            {audio && <span className="shrink-0 tabular-nums">{time(position)} / {time(duration)}</span>}
          </div>
          {audio && <Slider aria-label="Posição do áudio" value={[position]} min={0} max={duration || 1} step={0.1} disabled={!duration} onValueChange={([value]) => { if (value !== undefined) { audio.currentTime = value; setPosition(value); } }} />}
        </div>
        <Button size="icon" variant="ghost" aria-label="Próximo trecho" disabled={state.total <= 1} onClick={() => skipChunk(1)}>
          <RotateCw className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Parar áudio" onClick={stop}><Square className="size-4" /></Button>
      </div>
    </div>
  );
}
