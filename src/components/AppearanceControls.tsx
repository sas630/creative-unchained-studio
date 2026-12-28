import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ImageUp, Palette, RotateCcw, Check, Sun, Moon, Eye, Stars, X, Sparkles, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  THEMES,
  THEME_CATEGORIES,
  cssThemeId,
  isEsteticaTheme,
  selectTheme,
  selectMode,
  selectMidnight,
  selectComfortTone,
  selectBubbleColors,
  type Appearance,
  type ThemeCategory,
  type ThemeId,
} from "@/lib/appearance";
import { getThemeScenes, getThemeWallpaperUrl } from "@/lib/theme-wallpapers";
import { restoreAppearance, updateAppearance, useAppearance } from "@/hooks/use-appearance";

export function ComfortModeButton() {
  const preferences = useAppearance();
  const active = Boolean(preferences.comfortMode);

  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      onClick={() => updateAppearance({ comfortMode: !active })}
      aria-label="Conforto ocular para madrugada"
      title={active ? "Desativar conforto ocular" : "Ativar conforto ocular (luz âmbar noturna)"}
      aria-pressed={active}
    >
      <Eye className="size-4" />
      <span className="hidden sm:inline">Madrugada</span>
    </Button>
  );
}

export function MidnightModeButton() {
  const preferences = useAppearance();
  const active = Boolean(preferences.midnightMode);

  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      onClick={() => updateAppearance(selectMidnight(preferences, !active))}
      aria-label="Modo madrugada ultra-escuro"
      title={
        active
          ? "Desativar modo madrugada (preto real, sem reflexos)"
          : "Ativar modo madrugada (preto real, sem reflexos)"
      }
      aria-pressed={active}
    >
      <Stars className="size-4" />
      <span className="hidden sm:inline">Ultra-escuro</span>
    </Button>
  );
}

export function AppearanceControls() {
  const [category, setCategory] = useState<ThemeCategory>("all");
  const preferences = useAppearance();
  const isDark = preferences.mode === "dark";
  const isComfort = Boolean(preferences.comfortMode);
  const [backgroundError, setBackgroundError] = useState<string | null>(null);

  const handleBackgroundFile = (file: File) => {
    setBackgroundError(null);
    if (!file.type.startsWith("image/")) {
      setBackgroundError("Escolha um arquivo de imagem (foto ou figura).");
      return;
    }
    if (file.size > 400 * 1024) {
      setBackgroundError("A imagem passou de 400 KB. Escolha uma menor para não pesar no celular.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateAppearance({ customBackground: String(reader.result) });
    };
    reader.onerror = () => setBackgroundError("Não consegui ler a imagem. Tente outra vez.");
    reader.readAsDataURL(file);
  };

  const handleBackgroundUrl = (url: string) => {
    setBackgroundError(null);
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setBackgroundError("Cole um link que comece com https://");
      return;
    }
    updateAppearance({ customBackground: trimmed });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
          <span>{isDark ? "Modo escuro" : "Modo claro"}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Claro</span>
          <Switch
            checked={isDark}
            onCheckedChange={(checked) =>
              updateAppearance(selectMode(preferences, checked ? "dark" : "light"))
            }
            aria-label="Alternar modo claro e escuro"
          />
          <span>Escuro</span>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Stars className="size-4" />
              <span>Modo Madrugada (ultra-escuro)</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Preto real e brilhos apagados para usar no quarto escuro, sem ofuscar.
            </p>
          </div>
          <Switch
            checked={Boolean(preferences.midnightMode)}
            onCheckedChange={(midnightMode) =>
              updateAppearance(selectMidnight(preferences, midnightMode))
            }
            aria-label="Alternar modo madrugada ultra-escuro"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Eye className="size-4" />
              <span>Conforto ocular</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Filtro regulável para reduzir o cansaço visual: âmbar quente de dia, azul noturno
              para leitura à noite.
            </p>
          </div>
          <Switch
            checked={isComfort}
            onCheckedChange={(comfortMode) => updateAppearance({ comfortMode })}
            aria-label="Alternar conforto ocular"
          />
        </div>

        {isComfort && (
          <div className="space-y-3 border-t border-border/50 pt-3">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tom do filtro">
              {(
                [
                  ["amber", "Âmbar (quente)"],
                  ["blue", "Azul (noturno)"],
                ] as const
              ).map(([tone, label]) => (
                <Button
                  key={tone}
                  type="button"
                  size="sm"
                  variant={(preferences.comfortTone ?? "amber") === tone ? "secondary" : "outline"}
                  aria-pressed={(preferences.comfortTone ?? "amber") === tone}
                  onClick={() => updateAppearance(selectComfortTone(preferences, tone))}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Intensidade do filtro</span>
                <span>{preferences.comfortIntensity ?? 40}%</span>
              </div>
              <Slider
                aria-label="Intensidade do filtro de conforto"
                min={10}
                max={90}
                step={5}
                value={[preferences.comfortIntensity ?? 40]}
                onValueChange={(values) => {
                  const comfortIntensity = values[0];
                  if (comfortIntensity !== undefined) updateAppearance({ comfortIntensity });
                }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-lg border border-border p-3" aria-label="Do Seu Jeito">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4" />
            <span>Do Seu Jeito</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Personalize o fundo, a transparência, as cores e o formato dos balões. Tudo funciona
            offline e combina com qualquer tema.
          </p>
        </div>

        {/* Fundo escolhido: link ou foto do aparelho, guardado localmente. */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Fundo do app</p>
          {preferences.customBackground && (
            <div className="flex items-center gap-2 rounded border border-border p-2">
              <img
                src={preferences.customBackground}
                alt="Fundo escolhido"
                className="h-10 w-16 rounded object-cover"
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => updateAppearance({ customBackground: null })}
                aria-label="Voltar ao fundo do tema"
              >
                <X className="size-4" /> Voltar ao fundo do tema
              </Button>
            </div>
          )}
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:bg-accent/40">
            <ImageUp className="size-4" />
            Enviar foto do aparelho (até 400 KB)
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) handleBackgroundFile(file);
                event.target.value = "";
              }}
            />
          </label>
          <BackgroundUrlInput onConfirm={handleBackgroundUrl} />
          {backgroundError && <p className="text-xs text-destructive">{backgroundError}</p>}
          {/* Galeria: várias cenas por vibe, para usar como fundo fixo. */}
          <BackgroundGallery preferences={preferences} />
          <p className="text-xs">
            <Link
              to="/wallpapers"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground"
            >
              <ImageIcon className="size-3.5" /> Ver todos os fundos em tamanho grande
            </Link>
          </p>
        </div>

        <div className="space-y-2 border-t border-border/50 pt-3">
          <div className="flex justify-between text-sm">
            <span>Transparência dos balões</span>
            <span className="tabular-nums text-muted-foreground">{preferences.bubbleOpacity}%</span>
          </div>
          <Slider
            aria-label="Transparência dos balões"
            min={10}
            max={100}
            step={5}
            value={[preferences.bubbleOpacity]}
            onValueChange={(values) => {
              const bubbleOpacity = values[0];
              if (bubbleOpacity !== undefined) updateAppearance({ bubbleOpacity });
            }}
          />
          <p className="text-xs text-muted-foreground">
            O texto nunca desaparece — só o fundinho do balão fica mais transparente.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border/50 pt-3">
          <label className="space-y-2 text-sm">
            Cor dos seus balões
            <span className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Cor dos seus balões"
                value={preferences.bubbleColorUser ?? "#f7cce1"}
                onChange={(event) =>
                  updateAppearance(selectBubbleColors(preferences, event.target.value, preferences.bubbleColorAssistant))
                }
                className="h-9 w-14 cursor-pointer rounded border border-border bg-transparent"
              />
              {preferences.bubbleColorUser && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-label="Voltar à cor do tema para seus balões"
                  onClick={() =>
                    updateAppearance(selectBubbleColors(preferences, null, preferences.bubbleColorAssistant))
                  }
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              )}
            </span>
          </label>
          <label className="space-y-2 text-sm">
            Cor do personagem
            <span className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Cor do balão do personagem"
                value={preferences.bubbleColorAssistant ?? "#f0f7ff"}
                onChange={(event) =>
                  updateAppearance(selectBubbleColors(preferences, preferences.bubbleColorUser, event.target.value))
                }
                className="h-9 w-14 cursor-pointer rounded border border-border bg-transparent"
              />
              {preferences.bubbleColorAssistant && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-label="Voltar à cor do tema para o personagem"
                  onClick={() =>
                    updateAppearance(selectBubbleColors(preferences, preferences.bubbleColorUser, null))
                  }
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              )}
            </span>
          </label>
        </div>

        <div className="border-t border-border/50 pt-3 text-xs text-muted-foreground">
          Formato dos balões: escolha nas opções abaixo junto de "Balões" — agora com Cantos
          retos, Pílula e Cartãozinho.
        </div>
      </div>

      <div className="flex flex-wrap gap-1" role="group" aria-label="Categorias de temas">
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

      <div
        className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-3"
        aria-label="Temas"
      >
        {THEMES.filter((theme) => category === "all" || theme.category === category).map(
          (theme) => (
            <Button
              key={theme.id}
              variant="outline"
              type="button"
              aria-label={theme.name}
              aria-pressed={preferences.theme === theme.id}
              onClick={() => updateAppearance(selectTheme(preferences, theme.id))}
              className="theme-choice h-auto min-h-24 min-w-0 flex-col items-stretch gap-2 whitespace-normal p-2 text-left"
            >
              <span
                data-appearance={cssThemeId(theme.id)}
                data-mode={preferences.mode}
                className="theme-swatch flex h-12 items-center justify-between rounded border px-3"
                aria-hidden="true"
              >
                <span className="text-xl">{theme.mark}</span>
                <span className="flex gap-1">
                  <span className="swatch-user h-4 w-7 rounded" />
                  <span className="swatch-assistant h-4 w-7 rounded" />
                </span>
              </span>
              <span className="flex items-center justify-between gap-1 text-xs leading-snug">
                {theme.name}
                {preferences.theme === theme.id && <Check className="size-3 shrink-0" />}
              </span>
            </Button>
          ),
        )}
      </div>

      <div className="space-y-2 border-y border-border py-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          Temas comemorativos automáticos
          <Switch
            checked={preferences.automatic}
            onCheckedChange={(automatic) => updateAppearance({ automatic })}
            aria-label="Temas comemorativos automáticos"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Natal: dezembro · Halloween: 24–31/10 · Festa Junina: junho · Carnaval: sábado até
          quarta-feira de Cinzas.
        </p>
      </div>

      <div className="space-y-2 border-b border-border pb-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          Animação de fundo do tema
          <Switch
            checked={preferences.ambientFx}
            onCheckedChange={(ambientFx) => updateAppearance({ ambientFx })}
            aria-label="Animação de fundo do tema"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Chuva, ondas, brasas ou folhas se movem no fundo, de acordo com o tema. O botãozinho no
          canto da tela também pausa, para economizar bateria.
        </p>
      </div>

      <div className="space-y-2 border-b border-border pb-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          Imagens de fundo dos temas
          <Switch
            checked={preferences.wallpaper}
            onCheckedChange={(wallpaper) => updateAppearance({ wallpaper })}
            aria-label="Imagens de fundo dos temas"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Cada tema ganha um cenário ilustrado no fundo do app, que muda com o dia e a noite. Desligue
          para voltar às cores puras.
        </p>
        {preferences.wallpaper && (
          <label className="flex items-center justify-between gap-3 text-sm">
            Fundo em movimento (fotos)
            <Switch
              checked={Boolean(preferences.animatedWallpaper)}
              onCheckedChange={(animatedWallpaper) => updateAppearance({ animatedWallpaper })}
              aria-label="Fundo em movimento"
            />
          </label>
        )}
        {preferences.wallpaper && Boolean(preferences.animatedWallpaper) && (
          <p className="text-xs text-muted-foreground">
            O cenário flutua e dá um zoom muito lento, sem afetar a leitura. Respeita a opção de
            reduzir movimentos do aparelho.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-2 text-sm">
          Fonte
          <Select
            value={preferences.font}
            onValueChange={(font) => updateAppearance({ font: font as Appearance["font"] })}
          >
            <SelectTrigger aria-label="Fonte">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                ["auto", "Do tema"],
                ["original", "Original"],
                ["pixel", "Pixel retrô"],
                ["serif", "Literária"],
                ["mono", "Máquina de escrever"],
                ["rounded", "Arredondada suave"],
                ["hand", "Escrito à mão"],
              ].map(([id, name]) => (
                <SelectItem key={id} value={id ?? "auto"}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="space-y-2 text-sm">
          Balões
          <Select
            value={preferences.bubbles}
            onValueChange={(bubbles) =>
              updateAppearance({ bubbles: bubbles as Appearance["bubbles"] })
            }
          >
            <SelectTrigger aria-label="Balões">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                ["auto", "Do tema"],
                ["original", "Original"],
                ["rounded", "Arredondados"],
                ["pixel", "Janela pixel"],
                ["minimal", "Sem balão"],
                ["sharp", "Cantos retos"],
                ["pill", "Pílula"],
                ["card", "Cartãozinho"],
              ].map(([id, name]) => (
                <SelectItem key={id} value={id ?? "auto"}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span>Tamanho do texto</span>
          <span>{preferences.textSize} px</span>
        </div>
        <Slider
          aria-label="Tamanho do texto"
          min={14}
          max={22}
          step={1}
          value={[preferences.textSize]}
          onValueChange={(values) => {
            const textSize = values[0];
            if (textSize !== undefined) updateAppearance({ textSize });
          }}
        />
      </div>

      <div
        className="appearance-preview space-y-3 border-y border-border py-5"
        aria-label="Prévia da conversa"
      >
        <div className="chat-bubble chat-bubble-user ml-auto max-w-[85%] px-4 py-3">
          Que bom te encontrar por aqui! ♡
        </div>
        <div className="chat-bubble chat-bubble-assistant mr-auto max-w-[90%] px-4 py-3">
          Eu estava esperando por você.
        </div>
      </div>

      <Button type="button" variant="secondary" onClick={restoreAppearance} className="w-full">
        <RotateCcw className="size-4" /> Voltar ao original
      </Button>
    </div>
  );
}

// Galeria "Do Seu Jeito": várias cenas por vibe, com botão para ver mais cenas da vibe.
function BackgroundGallery({ preferences }: { preferences: Appearance }) {
  const [expandedTheme, setExpandedTheme] = useState<ThemeId | null>(null);
  const galleryItems = THEMES.filter((theme) => !isEsteticaTheme(theme.id)).flatMap((theme) => {
    const scenes = getThemeScenes(theme.id);
    const shown = expandedTheme === theme.id ? scenes : scenes.slice(0, 1);
    return shown.map((wallpaper, index) => ({ theme, wallpaper, index }));
  });

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">
        Ou escolha uma das imagens das vibes (cada vibe tem várias cenas):
      </p>
      <div
        className="grid max-h-44 grid-cols-3 gap-1.5 overflow-y-auto p-1 sm:grid-cols-4"
        role="group"
        aria-label="Imagens das vibes para o fundo"
      >
        {galleryItems.map(({ theme, wallpaper, index }) => {
          const url = getThemeWallpaperUrl(theme.id, preferences.mode, false, index);
          const selected = preferences.customBackground === url;
          const total = getThemeScenes(theme.id).length;
          const isExpanded = expandedTheme === theme.id;
          return (
            <div key={`${theme.id}-${wallpaper.scene}`} className="space-y-0.5">
              <Button
                type="button"
                variant="outline"
                aria-label={`Usar "${wallpaper.title}" (vibe ${theme.name}) como fundo`}
                aria-pressed={selected}
                onClick={() => updateAppearance({ customBackground: url })}
                className="h-auto p-0"
              >
                <img
                  src={url}
                  alt=""
                  loading="lazy"
                  className="h-14 w-full rounded object-cover"
                />
              </Button>
              <p className="truncate text-[10px] leading-tight text-muted-foreground" title={wallpaper.title}>
                {selected && <Check className="mr-0.5 inline size-2.5" />}
                {wallpaper.title}
              </p>
              {index === 0 && total > 1 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-5 w-full px-1 text-[10px]"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedTheme(isExpanded ? null : theme.id)}
                >
                  {isExpanded ? "Ver menos" : `+${total - 1} cenas`}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BackgroundUrlInput({ onConfirm }: { onConfirm: (url: string) => void }) {  const [url, setUrl] = useState("");
  return (
    <span className="flex gap-2">
      <input
        type="url"
        inputMode="url"
        placeholder="Ou cole um link de imagem (https://…)"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!url.trim()}
        onClick={() => {
          onConfirm(url);
          setUrl("");
        }}
      >
        Usar
      </Button>
    </span>
  );
}

export function AppearanceDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Aparência" title="Cores, fontes e balões">
          <Palette className="size-4" /> Aparência
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Aparência</DialogTitle>
        </DialogHeader>
        <AppearanceControls />
      </DialogContent>
    </Dialog>
  );
}
