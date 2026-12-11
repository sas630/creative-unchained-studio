import { useMemo } from "react";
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
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useAppearance } from "@/hooks/use-appearance";
import {
  AMBIENT_CHANNELS,
  NATURE_SOUNDS,
  THEME_RADIOS,
  THEME_RADIO_BY_THEME,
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
};

const NATURE_IDS = new Set(NATURE_SOUNDS.map((s) => s.id));

export function LeiturinhaPanel() {
  const { state, playing, error, toggle, stop, changeVolume, setError } = useLeiturinha();
  const preferences = useAppearance();

  const themeRadioId = THEME_RADIO_BY_THEME[preferences.theme];
  const themeRadio = useMemo(
    () => THEME_RADIOS.find((c) => c.id === themeRadioId),
    [themeRadioId],
  );
  const themeName = THEMES.find((t) => t.id === preferences.theme)?.name ?? "";

  const generalChannels = useMemo(
    () =>
      AMBIENT_CHANNELS.filter(
        (c) => !(themeRadio && c.id === themeRadio.id) && !NATURE_IDS.has(c.id),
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

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Músicas e sons para acompanhar o tema, tocando até você desligar. As rádios precisam de
        internet; os sons de chuva, tempestade e ondas funcionam até offline. A voz de leitura
        funciona separadamente.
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
          Sons da natureza (funcionam sem internet)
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
          Rádios favoritas
        </p>
        {generalChannels.map((channel) => renderChannel(channel))}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Trilhas de outras vibes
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

      {playing && (
        <Button type="button" variant="secondary" onClick={stop} className="w-full">
          <Pause className="size-4" /> Parar som
        </Button>
      )}
    </div>
  );
}
