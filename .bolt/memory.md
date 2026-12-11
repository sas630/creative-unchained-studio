# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove additive features: branch fix, scene images, search jump, Memory Mode v2, Enter-newline change, Do Seu Jeito, Leiturinha).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, stream fallbacks, unlock timers, iframe limitations) kept invisible.
- Honest communication when limits exist (voice quality depends on device voices; quota reset ~midnight Pacific; Gemini image latency; Leiturinha needs internet — friendly "A música parou porque a internet caiu" message on drop).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance driven by `src/lib/appearance.ts` and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint + intensity slider), Madrugada — theme-derived.
- Per-theme typography and bubble styles; themed wallpapers at app base (AniBG scenes), translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- **Wallpaper gallery:** multiple scenes per vibe; scenes follow light/dark mode; any scene can be pinned independent of theme; "voltar ao fundo do tema" reset. First scene of each vibe is the classic look — expansions never displace it. Future expansion = add entries to the list (verify new links first).
- **Uniform art style per vibe (user requirement):** scenes within a vibe must share one artistic style (e.g. Y2K/Fliperama/Prateado = pixel art only; Y2K Noturna = 90s-only); off-style scenes relocate to themes where they fit (Cinema, Editorial, Vinyl). Check for style mixing when adding scenes.
- Expanded catalog (user asked "mais imagens em todos os temas"): Oceano 1→6, Original 1→4, Celestial/Cyberpunk/Editorial 2→4 each, plus extras in Gótico and others; scenes have day/afternoon/night variants with Portuguese captions.
- **Full-page gallery `/wallpapers`:** large breathable sections per vibe (name + symbol), organized by theme categories; big images with captions; >3-scene vibes show 3 plus "Ver todas as X cenas" expander; tap to apply, active scene gets "Em uso" badge; "Voltar ao fundo do tema" at top; linked via "Ver todos os fundos em tamanho grande" in "Do Seu Jeito". Compact in-panel gallery remains for quick swaps.
- Do Seu Jeito also includes: device upload (~400 KB cap, stored locally offline) or URL background; bubble transparency slider (fill only — text always legible); per-side custom bubble colors with theme-color reset; bubble shapes (cantos retos, pílula, cartãozinho); combines with any theme incl. Madrugada/Conforto.
- New fonts: "Arredondada suave" and "Escrito à mão" alongside existing ones.
- Leiturinha: chat-header button + Appearance panel; 5 calm looping radio streams with friendly Portuguese names; separate volume slider independent of voice reading; never auto-plays; remembers last sound + volume.
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html`; decorative patterns use `color-mix`.
- Controls: palette button in chat header; gallery + sliders in Settings; "Restaurar original" reset. Voice picker tabs (Femininas/Masculinas/Favoritas) with favorites. Audio player: 10s skip + seek bar. Header hosts "Imagem" (scene-image style picker) and "Memória" panel. Search jump-scrolls with fading highlight. "Ação" button inserts `**`.
- Composer: Enter inserts `\n` (never sends); send only via button; bubbles use `whitespace-pre-wrap`.
- Note: `updateAppearance` comes from the hook, not the library (source of a past import bug).
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication; style-mixed scenes within a vibe.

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
- **Leiturinha stream fix:** original stream URLs pointed to playlist files browsers can't play ("Não consegui tocar agora. Toque novamente em alguns segundos."); switched to direct streaming URLs with a reserve/backup server. Player tries primary, then backup, before surfacing the error message.
- Do Seu Jeito + Leiturinha were rebuilt from scratch after prior v3 code went missing. Custom background/bubbles/transparency work offline; Leiturinha streams deliberately require internet.
- Wallpaper gallery: multi-scene per-theme lists, componentized with per-vibe expander; `/wallpapers` page added on top of that structure. Catalog expansion kept the classic first scene per vibe and enforced per-vibe style uniformity. Tests green (96), clean build at each milestone.

## Open questions & assumptions

- Whether ambient audio continues in background/other screens; whether preset theme-matched bubble palettes are wanted alongside the free color picker.
- Whether the `/wallpapers` page layout (spacing, category sections, "Em uso" badge) feels right on real mobile screens — not yet user-tested.
- Whether the newly expanded per-theme scene catalog and the stream fallback actually resolve the user's issues on their devices — not yet confirmed by user.
- Live "Extrair pela IA" test still pending: database confirmed empty; user must register a free Gemini key in Ajustes and chat first.
- Dedup quality and cost of automatic every-3-turns extraction over long sessions unvalidated; `<memory_context>` prompt-size growth unvalidated.
- Scene image generation on free-tier Gemini untested with users.
- Newline-on-Enter untested on real mobile keyboards (Gboard/Samsung may ignore `enterKeyHint`).
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode; Azul filter stackability vs amber/Madrugada.…