import { useEffect, useMemo, useState } from "react";
import {
  CloudLightning,
  CloudRain,
  Flame,
  Waves,
  Wind,
  Moon,
  Music,
  Pause,
  Radio,
  Sparkles,
  Timer,
  Volume2,
  Link2,
  Feather,
  BookOpen,
  Shirt,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useAppearance } from "@/hooks/use-appearance";
import { registerYouTubeFrame, youtubeCommand } from "@/lib/youtube-remote";
import {
  AMBIENT_CHANNELS,
  ASMR_SOUNDS,
  NATURE_SOUNDS,
  THEME_RADIOS,
  THEME_RADIO_BY_THEME,
  extractYouTubeId,
  type LeiturinhaState,
} from "@/lib/leiturinha";
import { THEMES } from "@/lib/appearance";
import { useLeiturinha } from "@/hooks/use-leiturinha";

const CHANNEL_ICONS: Record<string, typeof Music> = {
  lush: Sparkles,
  groove: Music,
  drone: Moon,
  space: Radio,
  secret: CloudRain,
  chuva: CloudRain,
  tempestade: CloudLightning,
  ondas: Waves,
  lareira: Flame,
  vento: Wind,
  "asmr-sussurro": Feather,
  "asmr-paginas": BookOpen,
  "asmr-tecido": Shirt,
};

const NATURE_IDS = new Set(NATURE_SOUNDS.map((s) => s.id));
const ASMR_IDS = new Set(ASMR_SOUNDS.map((s) => s.id));

export function LeiturinhaPanel() {
  const {
    state,
    playing,
    error,
    toggle,
    stop,
    changeVolume,
    setError,
    playYouTube,
    sleepMinutes,
    sleepRemaining,
    setSleepTimer,
  } = useLeiturinha();
  const preferences = useAppearance();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);

  // O player escondido obedece aos mesmos controles do Lumen (volume, mudo,
  // trilha mais baixa durante a leitura): o gancho comanda o embed.
  useEffect(() => {
    registerYouTubeFrame(frame);
    return () => registerYouTubeFrame(null);
  }, [frame]);

  const themeRadioId = THEME_RADIO_BY_THEME[preferences.theme];
  const themeRadio = useMemo(
    () => THEME_RADIOS.find((c) => c.id === themeRadioId),
    [themeRadioId],
  );
  const themeName = THEMES.find((t) => t.id === preferences.theme)?.name ?? "";

  const generalChannels = useMemo(
    () =>
      AMBIENT_CHANNELS.filter(
        (c) =>
          !(themeRadio && c.id === themeRadio.id) &&
          !NATURE_IDS.has(c.id) &&
          !ASMR_IDS.has(c.id),
      ),
    [themeRadio],
  );
  const themeRadiosRest = useMemo(
    () => THEME_RADIOS.filter((c) => c.id !== themeRadioId),
    [themeRadioId],
  );

  const renderChannel = (channel: { id: string; name: string; description: string }) => {
    const Icon = CHANNEL_ICONS[channel.id] ?? Music;
    const active = state.channelId === channel.id && playing;
    return (
      <Button
        key={channel.id}
        type="button"
        variant={active ? "secondary" : "outline"}
        aria-pressed={active}
        onClick={() => toggle(channel.id)}
        className="h-auto flex-col items-start gap-0.5 p-3 text-left"
      >
        <span className="flex w-full items-center gap-2 text-sm font-medium">
          {active ? <Pause className="size-4" /> : <Icon className="size-4" />}
          {channel.name}
        </span>
        <span className="text-xs font-normal text-muted-foreground">{channel.description}</span>
      </Button>
    );
  };

  const handleYouTube = () => {
    setYoutubeError(null);
    const id = extractYouTubeId(youtubeUrl);
    if (!id) {
      setYoutubeError("Não reconheci esse link. Cole um endereço de vídeo do YouTube.");
      return;
    }
    playYouTube(id);
    setYoutubeUrl("");
  };

  const youtubeNowPlaying = state.channelId === "youtube" && playing && state.youtubeId;
  // Volume ambiente refletido no player do YouTube (0–100 na escala do embed).
  useEffect(() => {
    if (!youtubeNowPlaying) return;
    youtubeCommand("setVolume", [state.volume]);
  }, [youtubeNowPlaying, state.volume]);

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Sons para acompanhar a leitura, em loop até você desligar. Os da natureza e do ASMR são
        gerados pelo próprio app e funcionam sem internet; as rádios e o YouTube precisam de
        conexão. A voz de leitura funciona separadamente.
      </p>

      {themeRadio && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Trilha da vibe {themeName}
          </p>
          {renderChannel(themeRadio)}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Sons da natureza (offline)
        </p>
        {NATURE_SOUNDS.map((sound) =>
          renderChannel({
            id: sound.id,
            name: sound.name,
            description: sound.description,
          }),
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          ASMR calmo (offline)
        </p>
        <p className="text-xs text-muted-foreground">
          Sem agudos nem estalos altos: para quem quer quase silêncio.
        </p>
        {ASMR_SOUNDS.map((sound) =>
          renderChannel({
            id: sound.id,
            name: sound.name,
            description: sound.description,
          }),
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Sua música do YouTube (online)
        </p>
        <div className="flex gap-2">
          <Input
            type="url"
            inputMode="url"
            placeholder="Cole o link de um vídeo do YouTube"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="h-9 min-w-0 flex-1"
          />
          <Button
            type="button"
            size="sm"
            variant={youtubeNowPlaying ? "secondary" : "outline"}
            disabled={!youtubeUrl.trim()}
            onClick={handleYouTube}
            aria-pressed={Boolean(youtubeNowPlaying)}
          >
            <Link2 className="size-4" /> Tocar
          </Button>
        </div>
        {youtubeError && <p className="text-xs text-destructive">{youtubeError}</p>}
        {youtubeNowPlaying && state.youtubeId && (
          <div className="space-y-1.5">
            {/* Player escondido: só o áudio interessa. Sem `enablejsapi=1` o embed
                não aceita comandos de volume e pausa dos controles do Lumen. */}
            <div aria-hidden="true" className="h-0 w-0 overflow-hidden">
              <iframe
                ref={setFrame}
                src={`https://www.youtube.com/embed/${state.youtubeId}?autoplay=1&loop=1&playlist=${state.youtubeId}&enablejsapi=1`}
                allow="autoplay; encrypted-media"
                title="Música do YouTube"
              />
            </div>
            <Button type="button" variant="outline" size="sm" onClick={stop} className="w-full">
              <Pause className="size-4" /> Parar o YouTube
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Rádios favoritas (online)
        </p>
        {generalChannels.map((channel) => renderChannel(channel))}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Trilhas de outras vibes (online)
        </p>
        {themeRadiosRest.map((channel) => renderChannel(channel))}
      </div>

      {error && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card/60 p-3 text-sm">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => setError(null)}>
            Fechar
          </Button>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2">
            <Volume2 className="size-4" /> Volume do ambiente
          </span>
          <span className="tabular-nums text-muted-foreground">{state.volume}%</span>
        </div>
        <Slider
          aria-label="Volume do som ambiente"
          min={0}
          max={100}
          step={5}
          value={[state.volume]}
          onValueChange={(values) => {
            const volume = values[0];
            if (volume !== undefined) changeVolume(volume);
          }}
        />
        <p className="text-xs text-muted-foreground">
          Separado do volume da voz: dá para ouvir música e história ao mesmo tempo.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2">
            <Timer className="size-4" /> Timer para dormir
          </span>
          {sleepMinutes > 0 && (
            <span className="tabular-nums text-muted-foreground">
              {Math.floor(sleepRemaining / 60)}:
              {String(sleepRemaining % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {[0, 15, 30, 60].map((minutes) => (
            <Button
              key={minutes}
              type="button"
              size="sm"
              variant={sleepMinutes === minutes ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => setSleepTimer(minutes)}
            >
              {minutes === 0 ? "Desligado" : `${minutes} min`}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          O som desliga sozinho no tempo escolhido — bom para chuva ou fogueira na hora de dormir.
        </p>
      </div>

      {playing && (
        <Button type="button" variant="secondary" onClick={stop} className="w-full">
          <Pause className="size-4" /> Parar som
        </Button>
      )}
    </div>
  );
}
