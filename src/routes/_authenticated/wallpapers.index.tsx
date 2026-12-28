import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronDown, Image as ImageIcon, RotateCcw } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import {
  THEMES,
  THEME_CATEGORIES,
  isEsteticaTheme,
  type ThemeCategory,
} from "@/lib/appearance";
import { updateAppearance, useAppearance } from "@/hooks/use-appearance";
import { getThemeScenes, getThemeWallpaperUrl } from "@/lib/theme-wallpapers";

export const Route = createFileRoute("/_authenticated/wallpapers/")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Fundos — Lumen" }],
  }),
  component: WallpapersPage,
});

function WallpapersPage() {
  const preferences = useAppearance();
  const [category, setCategory] = useState<ThemeCategory>("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggleExpand = (themeId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(themeId)) next.delete(themeId);
      else next.add(themeId);
      return next;
    });
  };

  const visibleThemes = useMemo(
    () =>
      THEMES.filter(
        (theme) =>
          !isEsteticaTheme(theme.id) && (category === "all" || theme.category === category),
      ),
    [category],
  );

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">Fundos</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Todas as cenas das vibes em tamanho grande. Toque em uma imagem para usar como fundo do
              app — ela fica fixa em qualquer tema, e dia e noite seguem o modo escolhido.
            </p>
          </div>
          {preferences.customBackground && (
            <Button
              type="button"
              variant="outline"
              onClick={() => updateAppearance({ customBackground: null })}
            >
              <RotateCcw className="size-4" /> Voltar ao fundo do tema
            </Button>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-1" role="group" aria-label="Categorias de vibes">
          {THEME_CATEGORIES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={category === item.id ? "secondary" : "ghost"}
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.name}
            </Button>
          ))}
        </div>

        <div className="mt-10 space-y-14">
          {visibleThemes.map((theme) => {
            const scenes = getThemeScenes(theme.id);
            const isExpanded = expanded.has(theme.id);
            const shown = isExpanded ? scenes : scenes.slice(0, 3);
            return (
              <section key={theme.id} aria-label={`Vibe ${theme.name}`}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 font-serif text-2xl tracking-tight">
                    <span aria-hidden="true">{theme.mark}</span> {theme.name}
                  </h2>
                  {scenes.length > 3 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(theme.id)}
                    >
                      {isExpanded ? "Ver menos" : `Ver todas as ${scenes.length} cenas`}
                      <ChevronDown
                        className={`size-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      />
                    </Button>
                  )}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((wallpaper, index) => {
                    const url = getThemeWallpaperUrl(theme.id, preferences.mode, false, index);
                    const selected = preferences.customBackground === url;
                    return (
                      <figure key={wallpaper.scene} className="group space-y-2">
                        <button
                          type="button"
                          onClick={() => updateAppearance({ customBackground: url })}
                          aria-pressed={selected}
                          aria-label={`Usar "${wallpaper.title}" como fundo`}
                          className="relative block w-full overflow-hidden rounded-xl border border-border transition hover:ring-2 hover:ring-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <img
                            src={url}
                            alt={wallpaper.title}
                            loading="lazy"
                            className="aspect-video w-full object-cover transition group-hover:scale-[1.02] motion-reduce:transform-none"
                          />
                          {selected && (
                            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground shadow">
                              <Check className="size-3.5" /> Em uso
                            </span>
                          )}
                        </button>
                        <figcaption className="text-sm text-muted-foreground">
                          {wallpaper.title}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <p className="mt-16 flex items-center gap-2 text-xs text-muted-foreground">
          <ImageIcon className="size-4" />
          Cenas ilustradas do AniBG, com variantes de dia, tarde e noite. Você também pode enviar
          sua própria foto ou colar um link em Aparência → Do Seu Jeito.
        </p>
        <p className="mt-4">
          <Link to="/chat" className="text-sm underline underline-offset-4 hover:text-foreground">
            Voltar para as conversas
          </Link>
        </p>
      </main>
    </div>
  );
}
