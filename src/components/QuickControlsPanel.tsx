import { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX, Moon, SlidersHorizontal } from "lucide-react";
import { useAppearance, updateAppearance } from "@/hooks/use-appearance";
import { setMasterVolume } from "@/lib/master-volume";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * Painel compacto com dois controles independentes:
 * - volume mestre (0–100%, multiplica cada fonte de áudio do Lumen);
 * - escurecimento gradual da tela (0–100%, camada translúcia que não
 *   altera as cores dos temas e não bloqueia cliques).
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
          max={100}
          step={5}
          aria-label="Volume mestre do Lumen"
        />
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
          <p className="text-right text-[11px] leading-tight text-muted-foreground">
            Afeta rádios, sons ambientes e leitura por voz dentro do Lumen.
            <br />Não muda o volume físico do aparelho.
          </p>
        </div>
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
              Camada escura translúcida sobre a interface.
              <br />Funciona com qualquer tema e modo.
            </p>
          </div>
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
