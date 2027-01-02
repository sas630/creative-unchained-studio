import { useEffect, useRef } from "react";
import { startAmbientFx, type AmbientFxKind } from "@/lib/ambient-fx";
import { THEMES, cssThemeId, type ThemeId } from "@/lib/appearance";

// Qual efeito cada tema ganha; temas fora da lista ficam sem animação.
const FX_BY_THEME: Partial<Record<ThemeId, Exclude<AmbientFxKind, null>>> = {
  rain: "rain",
  cinematic: "rain",
  ocean: "waves",
  glass: "waves",
  original: "ember",
  cafe: "ember",
  gothic: "ember",
  forest: "leaves",
  cloud: "leaves",
  angelic: "leaves",
  anime: "leaves",
  scrapbook: "leaves",
  // Vidro escorrendo: gotas reais deslizando, nas vibes de chuva e nas liminares de água.
  "rainy-mono": "glass",
  "rainy-mono-estetica": "glass",
  poolrooms: "waves",
  "frutiger-aero": "waves",
  "tropical-core": "waves",
  "dream-core": "waves",
  dreamcore: "waves",
};

const COLORS_BY_FX: Record<
  Exclude<AmbientFxKind, null>,
  { tint: string; glow: string }
> = {
  rain: { tint: "#9db8d8", glow: "#cfe0f5" },
  storm: { tint: "#8fa6c4", glow: "#e5eeff" },
  waves: { tint: "#7fc4d8", glow: "#b8e6f0" },
  ember: { tint: "#f0a35e", glow: "#ff8c3a" },
  leaves: { tint: "#a8c89a", glow: "#d8e8c8" },
  glass: { tint: "#aebfd6", glow: "#e8f1fb" },
};

export function ambientFxKindFor(theme: ThemeId): AmbientFxKind {
  const fx = FX_BY_THEME[theme];
  if (fx) return fx;
  // Duplicatas Estéticas herdam o efeito da vibe original.
  return FX_BY_THEME[cssThemeId(theme)] ?? null;
}

export function AmbientFxLayer({ kind }: { kind: AmbientFxKind }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !kind) return;
    const colors = COLORS_BY_FX[kind];
    const stop = startAmbientFx(canvas, kind, colors);
    return stop;
  }, [kind]);
  if (!kind) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-70"
    />
  );
}

export function useAmbientFxTheme(theme: ThemeId, enabled: boolean): AmbientFxKind {
  const kind = ambientFxKindFor(theme);
  return enabled ? kind : null;
}

export const AMBIENT_FX_THEMES = THEMES.filter((t) => FX_BY_THEME[t.id]).map((t) => t.id);
