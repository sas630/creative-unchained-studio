import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Wind } from "lucide-react";
import { Button } from "@/components/ui/button";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { BackendStatusBanner } from "@/components/BackendStatusBanner";
import { supabase } from "@/integrations/supabase/client";
import { AppearanceSync, useAppearance, updateAppearance } from "@/hooks/use-appearance";
import { activeTheme } from "@/lib/appearance";
import { AmbientFxLayer, useAmbientFxTheme } from "@/components/AmbientFxLayer";
import { installSpeechUnlock } from "@/lib/speech-unlock";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">Esta página não existe ou foi movida.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente atualizar ou volte ao início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar de novo
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  ssr: false,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#121019" },
      { name: "color-scheme", content: "dark" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { title: "Lumen — roleplay e escrita com IA sem limites" },
      {
        name: "description",
        content:
          "Crie personagens, viva roleplays imersivos e escreva histórias longas com IA. Sem limites de tokens, sem paywall.",
      },
      { property: "og:title", content: "Lumen — roleplay e escrita com IA sem limites" },
      {
        property: "og:description",
        content: "Personagens, roleplay imersivo e escrita de histórias com IA. Tudo livre.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&family=Cormorant+Garamond:wght@400;500;600&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=JetBrains+Mono:wght@400;500&family=Nunito+Sans:wght@400;500;600&family=Orbitron:wght@400;500;600&family=Outfit:wght@300;400;500;600&family=Pixelify+Sans:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: (props) => <ErrorComponent error={props.error as Error} reset={props.reset} />,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthSync({ queryClient }: { queryClient: QueryClient }) {
  const router = useRouter();
  useEffect(() => {
    // Sem Supabase conectado, o app segue funcionando (aparência, volume e
    // leitura são locais): apenas a sincronização de login fica desligada.
    let subscription: { unsubscribe: () => void } | null = null;
    try {
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
        router.invalidate();
        if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      });
      subscription = data.subscription;
    } catch {
      return;
    }
    return () => subscription?.unsubscribe();
  }, [router, queryClient]);
  return null;
}

function SpeechUnlock() {
  useEffect(() => installSpeechUnlock(), []);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSync queryClient={queryClient} />
      <AppearanceSync />
      <SpeechUnlock />
      <BackendStatusBanner />
      <AmbientFx />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />

      <Toaster />
    </QueryClientProvider>
  );
}

/** Fundo animado do tema ativo; o botão discreto liga/desliga (economia de bateria). */
function AmbientFx() {
  const preferences = useAppearance();
  const kind = useAmbientFxTheme(activeTheme(preferences, new Date()), preferences.ambientFx);
  return (
    <>
      <AmbientFxLayer kind={kind} />
      {kind && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="fixed bottom-2 left-2 z-30 size-8 text-muted-foreground/70 hover:text-foreground"
          aria-label="Pausar animação de fundo"
          title="Pausar animação de fundo (economia de bateria)"
          onClick={() => updateAppearance({ ambientFx: false })}
        >
          <Wind className="size-4" />
        </Button>
      )}
    </>
  );
}
