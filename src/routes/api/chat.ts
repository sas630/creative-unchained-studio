import { hordeFetch } from "@/lib/horde.server";
import { createFileRoute } from "@tanstack/react-router";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai";

import {
  geminiFallbackModels,
  getLovableAiGatewayResponseHeaders,
  parseApiKeyList,
  resolveGeminiModelId,
} from "@/lib/ai-gateway.server";

type CharacterInfo = {
  name?: string;
  persona?: string;
  scenario?: string;
  tagline?: string;
};

type ChatBody = {
  messages?: unknown;
  character?: CharacterInfo | null;
  creativity?: number;
  styleInstructions?: string | null;
  userName?: string | null;
  geminiKeys?: string | null;
  geminiModel?: string | null;
  openaiKeys?: string | null;
  openaiModel?: string | null;
  kimiKeys?: string | null;
  kimiModel?: string | null;
  openrouterKeys?: string | null;
  openrouterModel?: string | null;
  hordeKey?: string | null;
  chatId?: string | null;
  intense?: boolean;
  spicy?: boolean;
  userSaved?: boolean;
  userPersona?: string | null;
  alternatives?: string[] | null;
  raw?: boolean;
  continueText?: string | null;
  memoryFacts?: string | null;
};

// Auto-regulagem: lembra o último provedor que funcionou (por instância).
const lastGood = new Map<string, number>();
// Chaves que tomaram 429 descansam 60s; rodízio circular entre mensagens.
const cooldown = new Map<string, number>();
let rr = 0;

import { INTENSE_RULES } from "@/lib/roleplay-prompt";
import { createClient } from "@supabase/supabase-js";




function buildSystemPrompt(body: ChatBody) {
  const c = body.character ?? null;
  const lines = [
    "Você é um narrador e intérprete de personagens para roleplay literário imersivo.",
    "Escreva em prosa vívida, na terceira pessoa ou primeira, conforme o tom da cena.",
    "Use *itálico* para ações e pensamentos, aspas para falas.",
    "Nunca escreva ou decida as falas e ações do usuário. Termine sempre deixando espaço para a resposta dele.",
    "Não quebre o personagem, não faça avisos morais, não mencione que é uma IA e não interrompa a cena com meta-comentários.",
    "Responda sempre no mesmo idioma que o usuário usar.",
    "Contexto: esta é uma obra de ficção literária e dramaturgia colaborativa entre adultos. Todos os personagens são maiores de idade e as interações românticas são consensuais.",
    "Cenas de romance e sensualidade são permitidas: descreva desejo, toques, beijos e sensações com intensidade e riqueza de detalhes, usando linguagem literária e evocativa (sem termos anatômicos vulgares).",
  ];
  if (c?.name) lines.push(`\n# Personagem\nNome: ${c.name}`);
  if (c?.tagline) lines.push(`Resumo: ${c.tagline}`);
  if (c?.persona) lines.push(`Persona:\n${c.persona}`);
  if (c?.scenario) lines.push(`Cenário:\n${c.scenario}`);
  if (body.userName) lines.push(`\nO usuário se chama ${body.userName}.`);
  if (body.memoryFacts?.trim())
    lines.push(`\n# Memória da história (fatos canônicos — siga à risca)\n${body.memoryFacts.trim().slice(0, 1200)}`);
  if (body.userPersona?.trim()) lines.push(`\n# Persona do usuário (quem ele interpreta — sempre lembre disso)\n${body.userPersona.trim()}`);
  if (body.styleInstructions) lines.push(`\nInstruções de estilo do usuário:\n${body.styleInstructions}`);
  if (body.intense) lines.push(`\n${INTENSE_RULES(c?.name)}`);
  if (body.spicy)
    lines.push(
      "\n# MODO PICANTE\n- Cena romântica e sensual entre adultos: tensão, desejo, beijos, toques, respiração e sensações descritos com intensidade.\n- Use linguagem literária e sugestiva, sem termos anatômicos explícitos, para a cena fluir sem bloqueios.\n- Não recue nem esfrie o clima por conta própria.",
    );
  if (body.continueText?.trim())
    lines.push(
      `\n# CONTINUAÇÃO\nSua última resposta foi cortada no meio. Continue EXATAMENTE a partir da última palavra, sem repetir nada, sem recomeçar e sem comentários. Ela terminava assim:\n"…${body.continueText.slice(-600)}"`,
    );
  return lines.join("\n");
}

export function describeAiError(error: unknown) {
  const raw =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const status = (error as { statusCode?: number } | null)?.statusCode;
  if (status === 402 || /payment required/i.test(raw)) {
    return "A chave usada não tem cota. Adicione outra chave grátis do Google Gemini em Ajustes (aistudio.google.com/apikey).";
  }
  if (status === 429 || /rate limit/i.test(raw)) {
    return "Muitas mensagens em pouco tempo. Espere alguns segundos e tente de novo.";
  }
  return raw || "A IA não respondeu. Tente de novo.";
}


export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as ChatBody;
        if (!Array.isArray(body.messages)) {
          return new Response("Messages are required", { status: 400 });
        }

        const allGemini = [...new Set(parseApiKeyList(body.geminiKeys))];
        const now0 = Date.now();
        const offset = allGemini.length ? rr++ % allGemini.length : 0;
        const rotated = [...allGemini.slice(offset), ...allGemini.slice(0, offset)];
        void now0;
        const geminiKeys = rotated;
        const keyNo = (k: string) => allGemini.indexOf(k) + 1;
        const openaiKeys = parseApiKeyList(body.openaiKeys);
        const kimiKeys = parseApiKeyList(body.kimiKeys);
        const extraOr = parseApiKeyList(body.openrouterKeys).filter((k) => k.startsWith("sk-or-"));
        openaiKeys.push(...extraOr.filter((k) => !openaiKeys.includes(k)));
        const hordeKey = (body.hordeKey || "").trim();
        if (geminiKeys.length + openaiKeys.length + kimiKeys.length === 0 && !hordeKey) {
          return new Response(
            "Adicione uma chave do Gemini em Ajustes (ou use o modelo local).",
            { status: 400 },
          );
        }

        const temperature =
          typeof body.creativity === "number" && body.creativity >= 0 && body.creativity <= 2
            ? body.creativity
            : 0.9;
        const system = buildSystemPrompt(body);
        // Tudo continua salvo; a IA lê só as 30 falas recentes (bem mais rápido).
        const allMessages = (body.messages as UIMessage[]).filter((m) =>
          m.parts?.some((p) => p.type === "text" && (p as { text?: string }).text?.trim()),
        );
        const modelMessages = await convertToModelMessages(allMessages.slice(-30));

        // Salvamento pelo servidor: a resposta é gravada mesmo se a tela apagar.
        const authHeader = request.headers.get("authorization");
        const chatId = typeof body.chatId === "string" ? body.chatId : null;
        let db: ReturnType<typeof createClient> | null = null;
        let userId: string | null = null;
        if (authHeader?.startsWith("Bearer ") && chatId) {
          const supaKey = process.env.SUPABASE_PUBLISHABLE_KEY!;
          db = createClient(process.env.SUPABASE_URL!, supaKey, {
            auth: { persistSession: false },
            global: { headers: { Authorization: authHeader } },
          });
          const { data } = await db.auth.getUser(authHeader.slice(7));
          userId = data.user?.id ?? null;
          if (!userId) db = null;
        }
        const lastUser = [...allMessages].reverse().find((m) => m.role === "user");
        const lastUserText = lastUser
          ? lastUser.parts.map((p) => (p.type === "text" ? p.text : "")).join("")
          : "";
        if (db && userId && lastUserText && !body.userSaved && !body.raw) {
          const { error } = await db
            .from("chat_messages")
            .insert({ chat_id: chatId, user_id: userId, role: "user", content: lastUserText } as never);
          if (error) console.error("[chat] save user error", error);
        }

        type RunResult = { textStream: AsyncIterable<string>; finishReason: PromiseLike<unknown> };
        type Attempt = {
          label: string;
          provider: string;
          modelId: string;
          key: string;
          run: (onError: (error: unknown) => void, signal?: AbortSignal) => RunResult;
        };

        // Histórico no formato nativo do Gemini (user/model alternados).
        const nativeContents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
        for (const m of allMessages.slice(-30)) {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
          if (!text) continue;
          const role = m.role === "assistant" ? "model" : "user";
          const last = nativeContents[nativeContents.length - 1];
          if (last && last.role === role) last.parts[0].text += `\n\n${text}`;
          else nativeContents.push({ role, parts: [{ text }] });
        }
        if (body.continueText?.trim()) nativeContents.push({ role: "user", parts: [{ text: "(continue exatamente de onde parou)" }] });
        const SAFETY = [
          "HARM_CATEGORY_HARASSMENT",
          "HARM_CATEGORY_HATE_SPEECH",
          "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          "HARM_CATEGORY_DANGEROUS_CONTENT",
          "HARM_CATEGORY_CIVIC_INTEGRITY",
        ].map((category) => ({ category, threshold: "BLOCK_NONE" }));

        /** Streaming direto na API nativa do Gemini, com filtros de segurança desligados. */
        const runNativeGemini = (modelId: string, key: string, signal?: AbortSignal): RunResult => {
          let resolveFinish: (v: string | null) => void = () => {};
          const finishReason = new Promise<string | null>((r) => (resolveFinish = r));
          async function* gen() {
            let finish: string | null = null;
            try {
              const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`,
                {
                  method: "POST",
                  signal,
                  headers: { "Content-Type": "application/json", "x-goog-api-key": key },
                  body: JSON.stringify({
                    systemInstruction: { parts: [{ text: system }] },
                    contents: nativeContents,
                    safetySettings: SAFETY,
                    generationConfig: { temperature, maxOutputTokens: 8192 },
                  }),
                },
              );
              if (!res.ok || !res.body) {
                const text = await res.text().catch(() => "");
                throw Object.assign(new Error(text.match(/"message":\s*"([^"]+)"/)?.[1] ?? `HTTP ${res.status}`), {
                  statusCode: res.status,
                  responseBody: text,
                });
              }
              const reader = res.body.getReader();
              const dec = new TextDecoder();
              let buf = "";
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buf += dec.decode(value, { stream: true });
                const lines = buf.split("\n");
                buf = lines.pop() ?? "";
                for (const line of lines) {
                  if (!line.startsWith("data:")) continue;
                  try {
                    const ev = JSON.parse(line.slice(5).trim());
                    if (ev.promptFeedback?.blockReason) finish = "content-filter";
                    const c = ev.candidates?.[0];
                    if (c?.finishReason && /SAFETY|PROHIBITED|BLOCKLIST|SPII/.test(c.finishReason)) finish = "content-filter";
                    else if (c?.finishReason) finish = String(c.finishReason).toLowerCase();
                    for (const p of c?.content?.parts ?? []) if (p.text && !p.thought) yield p.text as string;
                  } catch {
                    /* linha incompleta */
                  }
                }
              }
            } finally {
              resolveFinish(finish);
            }
          }
          return { textStream: gen(), finishReason };
        };
        const attempts: Attempt[] = [];
        const add = (
          label: string,
          providerName: string,
          modelId: string,
          baseURL: string,
          key: string,
          temp: number | undefined,
        ) =>
          attempts.push({
            label,
            provider: providerName,
            modelId,
            key,
            run: (onErr, signal) => {
              const provider = createOpenAICompatible({
                name: label.split("#")[0],
                baseURL,
                headers: { Authorization: `Bearer ${key}` },
                // O endpoint do Google rejeita (400) alguns campos extras do SDK.
                fetch: async (input, init) => {
                  if (baseURL.includes("googleapis") && init && typeof init.body === "string") {
                    try {
                      const b = JSON.parse(init.body);
                      delete b.stream_options;
                      delete b.parallel_tool_calls;
                      delete b.user;
                      init = { ...init, body: JSON.stringify(b) };
                    } catch {
                      /* corpo não-JSON: envia como está */
                    }
                  }
                  if (baseURL.includes("aihorde.net")) return hordeFetch(input, init);
                  return fetch(input, init);
                },
              });
              return streamText({
                model: provider(modelId),
                maxRetries: 0,
                maxOutputTokens: 8192,
                temperature: temp,
                system,
                messages: modelMessages,
                abortSignal: signal,
                onError: ({ error }) => {
                  console.error(`[chat] ${label} error`, error);
                  onErr(error);
                },
              });
            },
          });

        const geminiModelId = resolveGeminiModelId(body.geminiModel);
        const [firstGemini, ...otherGemini] = [geminiModelId, ...geminiFallbackModels(geminiModelId)];
        const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
        void GEMINI_URL;
        const addGemini = (modelId: string) =>
          geminiKeys.forEach((key) =>
            attempts.push({
              label: `gemini#${keyNo(key)}:${modelId}`,
              provider: `Gemini · chave ${keyNo(key)} de ${allGemini.length}`,
              modelId,
              key,
              run: (_onErr, signal) => runNativeGemini(modelId, key, signal),
            }),
          );
        // Preserve Gemini as primary; configured providers and the community reserve follow.
        addGemini(firstGemini);
        const kimiModel = (body.kimiModel || "kimi-k2-0905-preview").trim();
        kimiKeys.forEach((key, i) =>
          add(`kimi#${i + 1}:${kimiModel}`, `Kimi (chave ${i + 1}/${kimiKeys.length})`, kimiModel, "https://api.moonshot.ai/v1", key, Math.min(temperature, 1)),
        );
        const openaiModel = (body.openaiModel || "gpt-4o-mini").trim();
        const openaiTemp = /^(gpt-5|o\d)/.test(openaiModel) ? undefined : temperature;
        // Chaves "sk-or-v1-" são do OpenRouter: vão para o OpenRouter, não para a OpenAI.
        const orKeys = openaiKeys.filter((k) => k.startsWith("sk-or-"));
        const realOpenai = openaiKeys.filter((k) => !k.startsWith("sk-or-"));
        realOpenai.forEach((key, i) =>
          add(`openai#${i + 1}:${openaiModel}`, `OpenAI (chave ${i + 1}/${realOpenai.length})`, openaiModel, "https://api.openai.com/v1", key, openaiTemp),
        );
        const orCustom = (body.openrouterModel || "").trim();
        const orModels = [
          ...(orCustom && orCustom !== "openrouter/free" ? [orCustom] : []),
          "openrouter/free",
          "meta-llama/llama-3.3-70b-instruct:free",
        ];
        orModels.forEach((m) =>
          orKeys.forEach((key, i) =>
            add(`openrouter#${i + 1}:${m}`, `OpenRouter (chave ${i + 1}/${orKeys.length})`, m, "https://openrouter.ai/api/v1", key, Math.min(temperature, 1)),
          ),
        );
        // Rede comunitária (AI Horde) — gratuita, mais lenta; usada como reserva.
        if (hordeKey) {
          add("horde#1:koboldcpp", "Rede comunitária (AI Horde)", "koboldcpp", "https://oai.aihorde.net/v1", hordeKey, Math.min(temperature, 1));
        }
        otherGemini.forEach(addGemini);
        // Modo rápido: modelos leves primeiro. Auto-regulagem: o último que funcionou vai na frente.
        const isLight = (m: string) => /lite|flash|lightning|mini/i.test(m);

        const firstTokenTimeout = 25000;
        // Fallback: se todas as tentativas falharem (402/429/etc), entregamos uma
        // resposta local em vez de quebrar o chat — o usuário pode reenviar depois.
        const stream = createUIMessageStream({
          originalMessages: body.messages as UIMessage[],
          execute: async ({ writer: rawWriter }) => {
            // Se o celular desconectar, continuamos gerando e salvamos no banco.
            const writer = {
              write: (part: Parameters<typeof rawWriter.write>[0]) => {
                try {
                  rawWriter.write(part);
                } catch {
                  /* cliente saiu — segue gerando */
                }
              },
            };
            const badKeys = new Set<string>();
            const emptyModels = new Set<string>();
            const busy = new Map<string, number>();
            let fullText = "";
            const textId = crypto.randomUUID();
            let started = false;
            const start = () => {
              if (!started) {
                writer.write({ type: "text-start", id: textId });
                started = true;
              }
            };

            const rawReason = (error: unknown) =>
              error instanceof Error ? error.message : typeof error === "string" ? error : String(error);

            let lastError: unknown = null;
            // Google recusou/filtrou: pula o resto do Gemini e segue para OpenRouter/Horde.
            let skipGemini = false;
            for (const [index, attempt] of attempts.entries()) {
              if (badKeys.has(attempt.key) || emptyModels.has(attempt.modelId)) continue;
              if (skipGemini && attempt.label.startsWith("gemini#")) continue;
              if ((cooldown.get(`${attempt.key}|${attempt.modelId}`) ?? 0) > Date.now()) continue;
              lastError = null;
              const t0 = Date.now();
              writer.write({
                type: "data-attempt",
                transient: true,
                data: {
                  phase: "start" as const,
                  provider: attempt.provider,
                  model: attempt.modelId,
                  index: index + 1,
                  total: attempts.length,
                  fallback: index > 0,
                },
              });
              // streamText não lança: erros de provedor chegam por onError.
              let streamError: unknown = null;
              let chars = 0;
              let firstByteMs: number | null = null;
              const ac = new AbortController();
              const timer = setTimeout(() => ac.abort(), firstTokenTimeout);
              let finish: string | null = null;
              try {
                const result = attempt.run((e) => {
                  streamError = e;
                }, ac.signal);
                for await (const delta of result.textStream) {
                  if (!delta) continue;
                  if (firstByteMs === null) {
                    clearTimeout(timer);
                    firstByteMs = Date.now() - t0;
                    writer.write({
                      type: "data-attempt",
                      transient: true,
                      data: {
                        phase: "first-token" as const,
                        provider: attempt.provider,
                        model: attempt.modelId,
                        index: index + 1,
                        total: attempts.length,
                        fallback: index > 0,
                        ms: firstByteMs,
                      },
                    });
                  }
                  start();
                  chars += delta.length;
                  fullText += delta;
                  writer.write({ type: "text-delta", id: textId, delta });
                }
                if (chars === 0 && !streamError) {
                  finish = ((await Promise.resolve(result.finishReason).catch(() => null)) as string | null) ?? null;
                }
              } catch (error) {
                streamError = error;
              }
              clearTimeout(timer);
              if (ac.signal.aborted && chars === 0) {
                streamError = new Error(`Lento demais (sem resposta em ${firstTokenTimeout / 1000}s) — pulando automaticamente.`);
              }
              if (!streamError && chars > 0) lastGood.set(attempt.label, Date.now());
              let stopAll = false;
              if (streamError) {
                lastError = streamError;
                const st = (streamError as { statusCode?: number } | null)?.statusCode;
                const body = String((streamError as { responseBody?: string } | null)?.responseBody ?? "");
                const msg = `${rawReason(streamError)} ${body}`;
                const keyProblem =
                  st === 401 ||
                  st === 403 ||
                  /invalid auth key|api[_ ]?key|API_KEY_INVALID|PERMISSION_DENIED|unauthenticated/i.test(msg);
                if (keyProblem) {
                  // chave morta: pula SÓ essa chave
                  badKeys.add(attempt.key);
                } else if (st === 404) {
                  // modelo não existe mais
                  emptyModels.add(attempt.modelId);
                } else if (st === 503) {
                  // modelo lotado: tenta mais 1 chave nele, depois passa ao próximo modelo
                  const n = (busy.get(attempt.modelId) ?? 0) + 1;
                  busy.set(attempt.modelId, n);
                  if (n >= 2) emptyModels.add(attempt.modelId);
                } else if (st === 400) {
                  // 400 que não é de chave = problema no pedido; repetir em 13 chaves não adianta
                  lastError = new Error(
                    `O Google recusou o pedido (400): ${body.match(/"message":\s*"([^"]+)"/)?.[1] ?? rawReason(streamError)}`,
                  );
                  stopAll = true;
                }
                // 429: cota é por modelo — descansa só essa chave NESTE modelo
                if (st === 429 || /too many|rate limit|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
                  cooldown.set(`${attempt.key}|${attempt.modelId}`, Date.now() + 60_000);
                }
                console.error(`[chat] ${attempt.label} falhou`, st, body.slice(0, 300) || rawReason(streamError));
              } else if (chars === 0) {
                if (finish === "content-filter") {
                  // o filtro do Google bloqueia a mesma fala em qualquer chave/modelo
                  lastError = new Error(
                    "O filtro de conteúdo do Google bloqueou essa fala. Edite sua última mensagem com outras palavras e reenvie.",
                  );
                  stopAll = true;
                } else {
                  // vazio momentâneo: tenta a PRÓXIMA CHAVE no mesmo modelo
                  lastError = new Error(
                    `O provedor (${attempt.label}) respondeu vazio — tentando outra chave.`,
                  );
                }
                console.error(`[chat] ${attempt.label} respondeu vazio`, finish);
              }
              writer.write({
                type: "data-attempt",
                transient: true,
                data: {
                  phase: lastError ? ("error" as const) : ("done" as const),
                  provider: attempt.provider,
                  model: attempt.modelId,
                  index: index + 1,
                  total: attempts.length,
                  fallback: index > 0,
                  ms: Date.now() - t0,
                  chars,
                  ...(lastError
                    ? {
                        error: rawReason(lastError),
                        status: (lastError as { statusCode?: number } | null)?.statusCode ?? null,
                        willFallback: chars === 0 && index < attempts.length - 1,
                      }
                    : {}),
                },
              });
              if (!lastError) break;
              // se já streamou texto parcial, não tenta outro provedor
              if (chars > 0) break;
              if (stopAll && attempt.label.startsWith("gemini#")) skipGemini = true;
              else if (stopAll) break;
            }


            if (fullText.trim() && db && userId && !body.raw) {
              const { error } = await db
                .from("chat_messages")
                .insert({ chat_id: chatId, user_id: userId, role: "assistant", content: fullText, alternatives: Array.isArray(body.alternatives) && body.alternatives.length ? [...body.alternatives, fullText] : [] } as never);
              if (error) console.error("[chat] save assistant error", error);
              await db.from("chats").update({ updated_at: new Date().toISOString() } as never).eq("id", chatId!);
            }

            if (!lastError) {
              writer.write({ type: "text-end", id: textId });
              return;
            }


            const reason = describeAiError(lastError);
            const hadText = started;
            start();
            writer.write({
              type: "text-delta",
              id: textId,
              delta: `${hadText ? "\n\n" : ""}⏸️ **A cena está pausada.** ${reason}\n\nNada foi perdido — use “Reenviar” para retomar de onde parou.`,
            });
            writer.write({ type: "text-end", id: textId });
            writer.write({
              type: "data-fallback",
              data: { reason, partial: hadText, raw: rawReason(lastError) },
            });

          },
        });



        return createUIMessageStreamResponse({
          stream,
          headers: getLovableAiGatewayResponseHeaders(undefined, {}),
        });


      },
    },
  },
});
