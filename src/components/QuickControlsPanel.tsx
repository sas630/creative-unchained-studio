import { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX, Moon, SlidersHorizontal, Zap, Undo2 } from "lucide-react";
import { useAppearance, updateAppearance, restoreAppearance } from "@/hooks/use-appearance";
import { setMasterVolume } from "@/lib/master-volume";
import { MAX_BOOST } from "@/lib/audio-boost";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * Painel compacto com dois controles independentes:
 * - volume mestre (0–1000%: amplificação real via Web Audio com limitador);
 * - escurecimento gradual (0–100%), adaptado ao tema ativo.
 * Preferências ficam salvas no sistema de personalização existente.
 */
export function QuickControlsPanel() {
  const appearance = useAppearance();
  const [lastVolume, setLastVolume] = useState(appearance.masterVolume || 100);

  useEffect(() => {
    setMasterVolume(appearance.masterVolume, appearance.masterMuted);
  }, [appearance.masterVolume, appearance.masterMuted]);

  const changeVolume = (value: number) => {
    if (value > 0) setLastVolume(value);
    updateAppearance({ masterVolume: value, masterMuted: value === 0 });
  };
  const toggleMute = () => {
    if (appearance.masterMuted) {
      updateAppearance({ masterMuted: false, masterVolume: lastVolume || 100 });
    } else {
      setLastVolume(appearance.masterVolume || 100);
      updateAppearance({ masterMuted: true });
    }
  };
  const changeDim = (value: number) => {
    updateAppearance({ dimIntensity: value, dimEnabled: value > 0 });
  };
  const dimOn = appearance.dimEnabled && appearance.dimIntensity > 0;
  const boosted = !appearance.masterMuted && appearance.masterVolume > 100;

  return (
    <div className="space-y-5 p-1">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Volume2 className="size-4" /> Volume do Lumen
          </p>
          <span className="text-xs tabular-nums text-muted-foreground">
            {appearance.masterMuted ? "Silenciado" : `${appearance.masterVolume}%`}
          </span>
        </div>
        <Slider
          value={[appearance.masterMuted ? 0 : appearance.masterVolume]}
          onValueChange={(v) => changeVolume(v[0] ?? 0)}
          min={0}
          max={MAX_BOOST}
          step={10}
          aria-label="Volume mestre do Lumen"
        />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Atalhos de amplificação">
          {[100, 200, 300, 500, 750, 1000].map((pct) => (
            <Button
              key={pct}
              type="button"
              size="sm"
              variant={!appearance.masterMuted && appearance.masterVolume === pct ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => changeVolume(pct)}
            >
              {pct}%
            </Button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            size="sm"
            variant={appearance.masterMuted ? "destructive" : "outline"}
            onClick={toggleMute}
          >
            {appearance.masterMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            {appearance.masterMuted ? "Restaurar volume" : "Silenciar"}
          </Button>
          {boosted && (
            <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-600 dark:text-amber-400">
              <Zap className="size-3" /> Amplificado
            </span>
          )}
        </div>
        <p className="text-right text-[11px] leading-tight text-muted-foreground">
          Afeta rádios, sons ambientes e a voz do Google. Acima de 100% o som é
          amplificado de verdade, com proteção contra distorção; volumes muito
          altos podem distorcer e cansar a audição.
          <br />A voz do próprio aparelho e o volume físico do aparelho não são alterados.
        </p>
      </div>

      <div className="border-t border-border/60 pt-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Moon className="size-4" /> Escurecimento da tela
            </p>
            <span className="text-xs tabular-nums text-muted-foreground">
              {dimOn ? `${appearance.dimIntensity}%` : "Desligado"}
            </span>
          </div>
          <Slider
            value={[dimOn ? appearance.dimIntensity : 0]}
            onValueChange={(v) => changeDim(v[0] ?? 0)}
            min={0}
            max={100}
            step={5}
            aria-label="Intensidade do escurecimento"
          />
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant={dimOn ? "default" : "outline"}
              onClick={() => changeDim(dimOn ? 0 : 40)}
            >
              {dimOn ? "Desligar" : "Escurecer"}
            </Button>
            <p className="text-right text-[11px] leading-tight text-muted-foreground">
              Sua preferência é mantida; a intensidade se adapta ao tema ativo —
              temas claros escurecem mais, temas escuros quase nada, e a
              Madrugada não recebe escuridão extra.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full"
            onClick={restoreAppearance}
          >
            <Undo2 className="size-4" /> Voltar ao visual seguro
          </Button>
          <p className="text-right text-[11px] leading-tight text-muted-foreground">
            Sai de qualquer combinação escura com um toque: desliga o
            escurecimento e volta ao tema e modo originais do Lumen.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Botão compacto de Controles Rápidos para cabeçalhos de página. */
export function QuickControlsDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <SlidersHorizontal className="size-4" /> Controles
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Controles rápidos</DialogTitle>
        </DialogHeader>
        <QuickControlsPanel />
      </DialogContent>
    </Dialog>
  );
}
