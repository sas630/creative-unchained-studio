# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove 4 additive features: branch fix, scene images, search jump, Memory Mode; then Memory Mode v2 + Enter-newline change).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible; no technical panels exposed.
- Honest communication when limits exist (voice quality depends on installed device voices; quota-exhaustion notice explains Google voices reload ~midnight Pacific time; Gemini image generation can take up to ~1 minute).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (tint with intensity slider, "Âmbar (quente)" and "Azul (noturno)" variants, amber mix halved), Madrugada — theme-derived (darkens/desaturates each theme's own colors).
- Per-theme typography and bubble styles/glows (Scrapbook, Editorial, Terminal/Cyberpunk, Vaporwave); themed wallpapers at app base level, chat surfaces translucent; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html` itself; decorative patterns use `color-mix` with theme variables.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens drawer/popover; full gallery + sliders in Settings; "Restaurar original" reset. Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions; favorites starred. Audio player has 10s skip-back/forward + seek bar.
- Header hosts "Imagem" (scene-image style picker) and "Memória" (memory panel). Search results jump-scroll to the exact message with a temporary fading highlight. "Ação" button above the message field inserts `**` markers and centers cursor.
- Composer: message field is a `<textarea>` (Enter inserts `\n`, never sends); send only via button (`type="button"`, no form-submit path); `enterKeyHint="enter"` for mobile keyboards; message bubbles use `whitespace-pre-wrap` so typed line breaks render.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Branch fix: copied messages shared identical timestamps, so DB reordering shuffled/truncated the branch. Fix: each copied message gets an increasing timestamp; branch contains exactly the history up to and including the selected message.
- Scene images: generates illustration of current scene from recent chat context via user's Gemini key (Settings); five styles (Obra original, Anime, Mangá, Ilustração digital, Cinematográfico); saved to conversation, attached to the message.
- Search: results carry the message ID; on open, scroll-jump + temporary highlight. AI search translates natural-language queries to keywords server-side.
- Memory Mode (v2, now fully autonomous):
  - Schema: memories stored in Supabase with category (fact, rule, character, event, scenario "Cenário", quote "Fala"), title/subject, detail, importance (alta/média/baixa), status (ativo/arquivado), link to chat/universe; secured per user.
  - Extraction: shared library used by both manual "Extrair pela IA" and automatic per-turn trigger (every 3 turns, silent, skipped when no key configured). Sends recent messages + existing memories to the model; returns structured JSON (subject/detail/importance) with only novel, coherence-relevant items; dedup against saved memories — updates the existing record instead of creating duplicates; warns instead of saving when nothing new.
  - Injection: compact `<memory_context>` block in the prompt before generation, prioritizing universe rules, active characters, recent events, with size budget to avoid token overflow; works in cloud and local modes.
  - Panel: real count ("X fato(s) na memória"), manual add, edit, archive (hidden from prompt, not deleted), reload on error, loading state always resolves via try/catch/finally — including empty tables.
- Composer change: Enter no longer sends (no `preventDefault` interception); newline default behavior preserved; send button only.
- Implementation constraint honored: additive only; two pre-existing type warnings remain (wallpaper file, voice server), intentionally not fixed.
- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue). Sentences split on `.!?…\n`, spoken per-utterance with `currentSentenceIndex`; pause = cancel + save index; resume from saved sentence.
- Cross-browser hardening: speech unlock on first user tap (iOS/Safari); voice-loading retries (Firefox `voiceschanged` delay); pt-BR fallback chain pt-BR → any pt → device default; watchdog for `onend` never firing (Samsung Internet); "ticket" ref guards stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; on 429/quota failure fall back to device voice from current position; reads full message internally but speaks only quoted portion; prefetch/queue with immediate retry on prefetch failure.
- Server-side key scanning parallel (batches of ~4) to fit 25s deadline; failed/exhausted keys quarantined; when all keys exhausted, midnight-Pacific reset notice shown.
- Embedded-preview fallback: no device voice → auto-switch to Google voice with notice; neither available → message directing to register key in Ajustes.
- Voice favorites cloud-synced via Supabase when logged in; local persistence for anonymous users; preview env lacking Supabase vars is expected.
- Test suite at 87 passing; build verified after both change sets.

## Open questions & assumptions

- Search jump highlight, attached scene images, and Memory Mode v2 panel verified via build only — need visual confirmation in preview.
- Newline-on-Enter untested on real mobile keyboards (Gboard/Samsung/WebViews may ignore `enterKeyHint`) — user asked to confirm on their phone.
- Automatic every-3-turns extraction: dedup quality and API-key usage over long sessions unvalidated; prompt-size growth from `<memory_context>` injection over very long conversations unvalidated.
- Scene image generation depends on user-supplied Gemini key; free-tier latency/failure behavior untested with users.
- Block-based playback promise handling may still need a cancellation guard if users switch controls mid-playback.
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Azul filter: assumption it suits night reading to be validated; stackability vs. amber/Madrugada undecided (implemented as comfort variant).
- Parallel-batch scanning under repeated full-pool exhaustion untested in production.
- Theme-derived Madrugada keeping enough theme identity untested with users.
- Animated backgrounds: mobile performance/battery and behavior under comfort/midnight overlays unreso…