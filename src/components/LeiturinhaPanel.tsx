import { CloudRain, Moon, Music, Pause, Radio, Sparkles, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AMBIENT_CHANNELS } from "@/lib/leiturinha";
import { useLeiturinha } from "@/hooks/use-leiturinha";

const CHANNEL_ICONS: Record<string, typeof Music> = {
  lush: Sparkles,
  groove: Music,
  drone: Moon,
  space: Radio,
  secret: CloudRain,
};

export function LeiturinhaPanel() {
  const { state, playing, error, toggle, stop, changeVolume, setError } = useLeiturinha();

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Sons calmos para ler e relaxar, tocando em loop até você desligar. Precisam de internet —
        se a conexão cair, o som para com um aviso. A voz de leitura funciona separadamente.
      </p>

      <div className="grid gap-2" role="group" aria-label="Sons do Leiturinha">
        {AMBIENT_CHANNELS.map((channel) => {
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
              <span className="text-xs font-normal text-muted-foreground">
                {channel.description}
              </span>
            </Button>
          );
        })}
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
          Separado do volume da voz: dá para ouvir chuva e história ao mesmo tempo.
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
