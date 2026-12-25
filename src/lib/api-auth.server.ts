import { createClient } from "@supabase/supabase-js";

/**
 * Verifica o token do usuário no servidor e devolve o id da conta.
 * Rotas de API que tocam dados do usuário ou gastam chaves precisam disso:
 * nunca confiar em identificadores enviados no corpo do pedido.
 */
export async function verifyRequestAuth(
  request: Request,
): Promise<{ userId: string } | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const db = createClient(url, key, {
    auth: { persistSession: false },
    global: { headers: { Authorization: header } },
  });
  const { data } = await db.auth.getUser(token);
  return data.user?.id ? { userId: data.user.id } : null;
}

/** Hosts que um fetch do servidor jamais deve alcançar (rede interna/metadata). */
const BLOCKED_HOST =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[::1\]|::1|\[::\]|172\.(1[6-9]|2\d|3[01])\.)/i;

/**
 * Valida o endereço do túnel do modo local: precisa ser http(s) público.
 * Isso remove o risco de o servidor ser usado para alcançar a rede interna (SSRF).
 */
export function safeTunnelUrl(raw: string): string | null {
  let url = raw.trim();
  const md = url.match(/\[?(https?:\/\/[^\s\]\)<>]+)\]?(?:\(([^)]*)\))?/i);
  if (md) url = md[1];
  url = url.replace(/[\[\]\(\)<>]/g, "").replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(url)) url = `http://${url}`;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(parsed.protocol)) return null;
  if (BLOCKED_HOST.test(parsed.hostname)) return null;
  if (!/\/v\d+$/.test(parsed.pathname)) parsed.pathname = `${parsed.pathname}/v1`;
  return parsed.toString().replace(/\/$/, "");
}
