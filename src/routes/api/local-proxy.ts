import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { safeTunnelUrl, verifyRequestAuth } from "@/lib/api-auth.server";

/**
 * Ponte para modelos "locais" expostos por um endereço público (ngrok etc.).
 *
 * Quando o usuário aponta o modo local para um túnel público, o navegador
 * esbarra em CORS/aviso do ngrok. O servidor do app alcança o túnel sem essa
 * restrição, então repassamos a chamada daqui e devolvemos o stream.
 */

const Body = z.object({
  baseUrl: z.string().min(1).max(300),
  apiKey: z.string().max(500).nullish(),
  path: z.enum(["/models", "/chat/completions"]),
  payload: z.record(z.string(), z.unknown()).optional(),
});

function normalizeBaseUrl(raw: string) {
  return safeTunnelUrl(raw);
}

export const Route = createFileRoute("/api/local-proxy")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await verifyRequestAuth(request);
        if (!auth) {
          return Response.json({ error: "Entre na sua conta para usar o modo local." }, { status: 401 });
        }
        let body: z.infer<typeof Body>;
        try {
          body = Body.parse(await request.json());
        } catch {
          return Response.json({ error: "Pedido inválido." }, { status: 400 });
        }
        const normalized = normalizeBaseUrl(body.baseUrl);
        if (!normalized) {
          return Response.json(
            { error: "Endereço do túnel inválido. Use um endereço http(s) público (ex.: ngrok)." },
            { status: 400 },
          );
        }
        const target = `${normalized}${body.path}`;
        const method = body.path === "/models" && !body.payload ? "GET" : "POST";

        let upstream: Response;
        // Only waiting for the first answer is time-boxed (proxies cut silent requests near 30 s);
        // the streamed reply itself may run longer.
        const ac = new AbortController();
        const onClientAbort = () => ac.abort();
        request.signal.addEventListener("abort", onClientAbort);
        const timer = setTimeout(() => ac.abort(), 25_000);
        try {
          upstream = await fetch(target, {
            signal: ac.signal,
            method,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${body.apiKey?.trim() || "local"}`,
              "ngrok-skip-browser-warning": "true",
            },
            body: method === "POST" ? JSON.stringify(body.payload ?? {}) : undefined,
          });
        } catch (error) {
          request.signal.removeEventListener("abort", onClientAbort);
          if (ac.signal.aborted)
            return Response.json(
              { error: `${target} demorou demais para responder. Confira se o computador e o modelo estão ligados.` },
              { status: 408 },
            );
          return Response.json(
            { error: `Não alcancei ${target}: ${error instanceof Error ? error.message : "falha de rede"}` },
            { status: 424 },
          );
        } finally {
          clearTimeout(timer);
        }

        return new Response(upstream.body, {
          status: upstream.status,
          headers: { "Content-Type": upstream.headers.get("Content-Type") ?? "application/json" },
        });
      },
    },
  },
});
