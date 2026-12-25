import { isGoogleVoice } from "./voice-options";

const TTS_MODEL = "gemini-2.5-flash-preview-tts";

function pcmToWav(pcm: Uint8Array, sampleRate = 24000) {
  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + pcm.length, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(header), 0);
  out.set(pcm, 44);
  return out;
}

// The preview/publish proxies cut silent requests at ~30 s, so the whole voice attempt must
// finish (or give up) well before that, and failures use non-5xx statuses the chat can recover from.
export const TTS_DEADLINE_MS = 25_000;
const TIMEOUT_MESSAGE = "O serviço de voz demorou demais. Tente ouvir novamente.";

// Keep provider transport and response decoding inside the same recovery boundary.
export async function handleTtsRequest(
  request: Request,
  fetchAudio: typeof fetch = fetch,
): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object")
    return new Response("Requisição de áudio inválida.", { status: 400 });
  const input = body as { text?: unknown; keys?: unknown; voice?: unknown; keyOffset?: unknown; keyPositions?: unknown; context?: unknown; voiceStyle?: unknown };
  if (input.voice !== undefined && !isGoogleVoice(input.voice))
    return new Response("Voz inválida.", { status: 400 });
  const voice = isGoogleVoice(input.voice) ? input.voice : "Fenrir";
  const context = typeof input.context === "string" ? input.context.slice(0, 4000).trim() : "";
  const styleDirective =
    typeof input.voiceStyle === "string" && input.voiceStyle.length <= 200
      ? input.voiceStyle
      : "";
  const text = typeof input.text === "string" ? input.text.slice(0, 4000).trim() : "";
  const keys = [...new Set((typeof input.keys === "string" ? input.keys : "")
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean))];
  if (!text) return new Response("Texto vazio.", { status: 400 });
  if (keys.length === 0)
    return new Response(
      "Adicione uma chave grátis do Google Gemini em Ajustes para ouvir as respostas.",
      { status: 400 },
    );
  let lastError = "Não foi possível gerar a voz.";
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(TTS_DEADLINE_MS)]);
  const offset = typeof input.keyOffset === "number" && Number.isSafeInteger(input.keyOffset) && input.keyOffset >= 0
    ? input.keyOffset % keys.length : 0;
  // Ordem de tentativa: as posições sugeridas pelo cliente primeiro, depois TODAS as
  // demais chaves — a quantidade não importa, varre até uma funcionar ou esgotar o prazo.
  const suggested = Array.isArray(input.keyPositions)
    ? [...new Set(input.keyPositions.filter((i): i is number => typeof i === "number" && Number.isSafeInteger(i) && i >= 0 && i < keys.length))]
    : [offset, (offset + 1) % keys.length];
  const order = [...suggested, ...keys.map((_, i) => i).filter((i) => !suggested.includes(i))];
  const failed: number[] = [];
  const headers = () => ({ "X-TTS-Failed-Indices": failed.join(",") });
  const model = TTS_MODEL;
    type Attempt =
      | { kind: "audio"; keyIndex: number; wav: Uint8Array<ArrayBuffer> }
      | { kind: "http"; keyIndex: number; status: number }
      | { kind: "network"; keyIndex: number };
    async function attempt(keyIndex: number): Promise<Attempt> {
      const key = keys[keyIndex];
      try {
        const res = await fetchAudio(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            signal,
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: context
                        ? `Interprete em português do Brasil, com dicção brasileira natural e expressão calorosa. ${styleDirective} Use o texto de apoio entre <contexto> apenas para entender a emoção e a situação da cena — nunca o leia. Fale somente o texto entre <fala>.

<contexto>\n${context}\n</contexto>\n<fala>\n${text}\n</fala>`
                        : `Interprete somente o texto abaixo em português do Brasil, com dicção brasileira natural, pausas claras e expressão calorosa. ${styleDirective} Não leia estas instruções.\n\nTexto:\n${text}`,
                    },
                  ],
                },
              ],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
              },
            }),
          },
        );
        if (!res.ok) {
          // Cota (429), chave inválida/bloqueada (401/403) e chave sem acesso ao modelo (400)
          // são falhas da CHAVE: marque para o cliente pular na próxima. 404 é do modelo.
          if ([400, 401, 403, 429].includes(res.status)) failed.push(keyIndex);
          await res.body?.cancel();
          return { kind: "http", keyIndex, status: res.status };
        }
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
        };
        const b64 = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
          ?.inlineData?.data;
        if (!b64) return { kind: "http", keyIndex, status: res.status };
        return { kind: "audio", keyIndex, wav: pcmToWav(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))) };
      } catch {
        return { kind: "network", keyIndex };
      }
    }
    // Tente várias chaves EM PARALELO: com centenas de chaves, a varredura sequencial
    // não caberia no prazo. O lote cresce junto com o poço para terminar em ~10 ondas.
    const retried = new Set<number>();
    const pending = [...order];
    sweep: while (pending.length) {
      if (signal.aborted) return new Response(TIMEOUT_MESSAGE, { status: 408 });
      const batch = Math.max(4, Math.ceil(pending.length / 10));
      const results = await Promise.all(pending.splice(0, batch).map(attempt));
      for (const result of results) {
        if (result.kind === "audio")
          return new Response(new Blob([result.wav]), { headers: { "Content-Type": "audio/wav", "X-TTS-Key-Index": String(result.keyIndex), ...headers() } });
        if (result.kind === "http") {
          lastError = `${model}: HTTP ${result.status}`;
          // Mesmo modelo indisponível: não gastar as outras chaves.
          if (result.status === 404) break sweep;
          continue;
        }
        if (request.signal.aborted) return new Response("Reprodução cancelada.", { status: 499 });
        if (signal.aborted) return new Response(TIMEOUT_MESSAGE, { status: 408 });
        lastError =
          "A conexão com o serviço de voz falhou ou demorou demais. Tente ouvir novamente.";
        // Falha de rede pode ser momentânea: cada chave tem direito a uma segunda chance.
        if (!retried.has(result.keyIndex)) {
          retried.add(result.keyIndex);
          pending.push(result.keyIndex);
        }
      }
    }
  return new Response(lastError, { status: 424, headers: headers() });
}
