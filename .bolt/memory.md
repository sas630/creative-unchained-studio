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
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint + intensity slider), Madrugada — theme-derived.
- Per-theme typography and bubble styles; themed wallpapers at app base (AniBG scenes), translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- **Expanded wallpaper gallery (landed):** the wallpaper file now holds **multiple scenes per vibe** (most vibes have 3–4 scenes, e.g. Retro Y2K Pixel has pixel room + bus stop + shopping street + corner shop; highly specific vibes like Oceano Abissal/Lumen keep their single classic scene). All scenes sourced and verified from AniBG with day/night variants; titles collected for captions. Gallery in "Do Seu Jeito" shows each vibe's classic scene with Portuguese caption and a "+3 cenas"/"+2 cenas" expander per vibe; any scene can be pinned as background independent of theme, selection marked; scenes follow current light/dark mode; "voltar ao fundo do tema" reset. Future expansion = just add entries to the list (all new links verified before inclusion).
- Do Seu Jeito also includes: device upload (~400 KB cap, stored locally offline) or URL background; bubble transparency slider (fill only — text always legible); per-side custom bubble colors with theme-color reset; new bubble shapes (cantos retos, pílula, cartãozinho); combines with any theme incl. Madrugada/Conforto.
- New fonts: "Arredondada suave" and "Escrito à mão" alongside existing ones.
- Leiturinha: chat-header button + Appearance panel; 5 calm looping radio streams with friendly Portuguese names; separate volume slider independent of voice reading; never auto-plays; remembers last sound + volume.
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html`; decorative patterns use `color-mix`.
- Controls: palette button in chat header; gallery + sliders in Settings; "Restaurar original" reset. Voice picker tabs (Femininas/Masculinas/Favoritas) with favorites. Audio player: 10s skip + seek bar. Header hosts "Imagem" (scene-image style picker) and "Memória" panel. Search jump-scrolls with fading highlight. "Ação" button inserts `**`.
- Composer: Enter inserts `\n` (never sends); send only via button; bubbles use `whitespace-pre-wrap`.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Branch fix: copied messages get increasing timestamps to prevent DB reordering; branch = exact history up to selected message.
- Scene images: from recent context via user's Gemini key; five styles; attached to message.
- Search: results carry message ID for scroll-jump; AI translates queries to keywords server-side.
- Memory Mode v2: Supabase storage (category, title/detail, importance, status, chat/universe link, per-user secured); extraction via shared library for manual + automatic every-3-turns trigger (silent, skipped without key); parser accepts bare JSON arrays, fenced, and object shapes; dedup updates existing records; compact `<memory_context>` prompt injection with size budget; panel with count, manual add/edit/archive; loading always resolves via try/catch/finally.
- Additive-only constraint honored; two pre-existing type warnings intentionally left.
- Device-voice pause/resume: never `synth.pause()` (Android freeze bug); sentence-split utterances with index; pause = cancel + save index.
- Cross-browser hardening: speech unlock on first tap; voice-loading retries; pt-BR fallback chain; `onend` watchdog; "ticket" refs guard stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; 429 fallback to device voice; quoted-portion-only speech; prefetch/queue. Server-side key scanning parallel (~4 batch, 25s deadline); exhausted keys quarantined; midnight-Pacific reset notice.
- Embedded-preview fallback: no device voice → Google voice with notice; neither → directs to register key in Ajustes.
- Voice favorites cloud-synced via Supabase when logged in; local otherwise.
- Wallpaper gallery rewrite: replaced single-image-per-theme structure with multi-scene lists; a helper function was simplified during rewrite; gallery moved to a dedicated component with per-vibe expander; tests updated to new structure — 96 tests green, clean build.
- Do Seu Jeito + Leiturinha were rebuilt from scratch after prior v3 code went missing. Custom background/bubbles/transparency work offline; Leiturinha streams deliberately require internet (honestly messaged tradeoff).

## Open questions & assumptions

- Whether ambient audio continues in background/other screens; whether preset theme-matched bubble palettes are wanted alongside the free color picker.
- Live "Extrair pela IA" test still pending: database confirmed empty; user must register a free Gemini key in Ajustes and chat first.
- Dedup quality and cost of automatic every-3-turns extraction over long sessions unvalidated; `<memory_context>` prompt-size growth unvalidated.
- Scene image generation on free-tier Gemini untested with users.
- Newline-on-Enter untested on real mobile keyboards (Gboard/Samsung may ignore `enterKeyHint`).
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode; Azul filter stackability vs amber/Madrugada.
- Parallel-batch key scanning under repeated full-pool exhaustion untested in production.
- Madrugada identity preservation and animated-wallpaper mobile performance/battery under comfort/midnight overlays unresolved.
- Legibility of very-transparent bubbles over busy custom backgrounds untested; custom bubble colors vs gallery wallpapers interplay untested; streaming radio reliability/latency on mobile networks unvalidated.
- New expanded gallery untested with real users: browse/performance of 100+ verified scene entries, expander discoverability ("+3 cenas"), and caption quality on small screens not yet validated.