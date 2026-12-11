# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove additive features: branch fix, scene images, search jump, Memory Mode v2, Enter-newline change, Do Seu Jeito, Leiturinha).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible.
- Honest communication when limits exist (voice quality depends on device voices; quota reset ~midnight Pacific; Gemini image latency; Leiturinha needs internet — friendly "A música parou porque a internet caiu" message on drop).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance driven by `src/lib/appearance.ts` and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint + intensity slider; amber mix halved), Madrugada — theme-derived (darkens/desaturates).
- Per-theme typography and bubble styles (Scrapbook, Editorial, Terminal/Cyberpunk, Vaporwave); themed wallpapers at app base, translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- "Do Seu Jeito" personalization section (in Appearance): custom background image (URL or device upload, ~400 KB cap, stored locally, offline-capable, with "voltar ao fundo do tema"), bubble transparency slider (bubble fill only — text always legible), custom bubble colors per side (user + character, with theme-color reset), new bubble shapes alongside existing ones (cantos retos, pílula, cartãozinho with soft border/shadow); all combine freely with any theme. A live preview conversation was planned for the settings screen.
- Leiturinha: button in chat header + panel in Appearance; continuous looping calm streams (SomaFM-style free radio: lo-fi, ambient/drones, sleep, jazz) with friendly Portuguese names; separate ambient volume slider independent of voice reading; never auto-plays on app open; remembers last sound + volume; must not interfere with voice reading playback (pause/sentence-switch on either side).
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html`; decorative patterns use `color-mix`.
- Controls: palette button in chat header; gallery + sliders in Settings; "Restaurar original" reset. Voice picker tabs (Femininas/Masculinas/Favoritas) with favorites. Audio player: 10s skip + seek bar.
- Header hosts "Imagem" (scene-image style picker) and "Memória" panel. Search jump-scrolls with fading highlight. "Ação" button inserts `**`.
- Composer: Enter inserts `\n` (never sends); send only via button; bubbles use `whitespace-pre-wrap`.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Branch fix: copied messages get increasing timestamps to prevent DB reordering; branch = exact history up to selected message.
- Scene images: from recent context via user's Gemini key; five styles; attached to message.
- Search: results carry message ID for scroll-jump; AI translates queries to keywords server-side.
- Memory Mode v2: Supabase storage (category, title/detail, importance, status ativo/arquivado, chat/universe link, per-user secured); extraction via shared library for manual + automatic every-3-turns trigger (silent, skipped without key); parser accepts bare JSON arrays, fenced, and object shapes (fixed after silent-failure bug); dedup updates existing records; compact `<memory_context>` prompt injection with size budget; panel with count, manual add/edit/archive; loading always resolves via try/catch/finally.
- Additive-only constraint honored; two pre-existing type warnings intentionally left.
- Device-voice pause/resume: never `synth.pause()` (Android freeze bug); sentence-split utterances with index; pause = cancel + save index.
- Cross-browser hardening: speech unlock on first tap; voice-loading retries; pt-BR fallback chain; `onend` watchdog; "ticket" refs guard stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; 429 fallback to device voice; quoted-portion-only speech; prefetch/queue.
- Server-side key scanning parallel (~4 batch, 25s deadline); exhausted keys quarantined; midnight-Pacific reset notice.
- Embedded-preview fallback: no device voice → Google voice with notice; neither → directs to register key in Ajustes.
- Voice favorites cloud-synced via Supabase when logged in; local otherwise.
- Do Seu Jeito/Leiturinha: first implementation (v3, reported 135 tests passing) was later found absent from the codebase; a rebuild plan was produced covering background, transparency, shapes/colors, more fonts, Leiturinha streams, tests, and Madrugada/Conforto compatibility. Custom background/bubbles work offline; Leiturinha streams require internet (deliberate tradeoff, honestly messaged).
- Test suite was at 87 passing before the v3 features; verify count on rebuild.

## Open questions & assumptions

- User hasn't yet answered: offline sounds vs streaming-only, whether ambient audio continues in background/other screens, and whether preset theme-matched bubble palettes are wanted alongside the free color picker.
- Whether the rebuilt "Do Seu Jeito" + Leiturinha land fully (prior build's code went missing); confirm tests + build after rebuild.
- Live "Extrair pela IA" test still pending: database confirmed completely empty; user must register a free Gemini key in Ajustes and chat first.
- Dedup quality and cost of automatic every-3-turns extraction over long sessions unvalidated; `<memory_context>` prompt-size growth unvalidated.
- Scene image generation on free-tier Gemini untested with users.
- Newline-on-Enter untested on real mobile keyboards (Gboard/Samsung may ignore `enterKeyHint`).
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode; Azul filter stackability vs amber/Madrugada (implemented as comfort variant).
- Parallel-batch key scanning under repeated full-pool exhaustion untested in production.
- Madrugada identity preservation and animated-wallpaper mobile performance/battery under comfort/midnight overlays unresolved.
- New: legibility of very-transparent bubbles over busy custom backgrounds untested; streaming radio reliability/latency on mobile networks unvalidated.