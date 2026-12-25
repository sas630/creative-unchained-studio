# Project memory

## Economy & progression (Centelhas universe) — added 2026-12-25

- Backend fully in Supabase via migrations: `wallets` (balance >= 0, `is_unlimited` server-only flag), `wallet_transactions` (append-only ledger), `daily_flame` + shields, `relics`/`user_relics`, `letters`/`user_letters`, `expedition_progress`, `achievements`/`user_achievements`, `activity_log`, `user_mascot`, `inspiration_favorites`. Catalogs seeded (6 relics, 12 letters, 8 achievements). SECURITY DEFINER RPCs: get_wallet, spend/award_centealas, claim_daily_checkin (America/Sao_Paulo, milestones 7/14/30/60/100), purchase_relic, claim_letter, get_expeditions (progress DERIVED from real activity), claim_expedition, evaluate_achievements. Fix migration `20261225220000_fix_claim_expedition_progress.sql`: claim_expedition read progress at wrong JSON level (needed `-> p_slug ->> 'progress'`).
- Frontend: `src/hooks/use-economy.ts` (wallet/flame/transactions queries, saoPauloToday helper); `src/components/DailyFlameBell.tsx` (header bell with amber dot when gift available + WalletChip "✦ N"/"∞" linking to /observatorio); `src/routes/_authenticated/observatorio.tsx` (tabs: Constelações com conquistas por constelação, Chama Diária, Expedições (7 expeditions mapped to RPC slugs), Museu (buy relics), Correio (claim letters), Mascote (species/name/color upsert), Inspiração (17 static prompts, favorites in DB, "Criar história" creates story row), Diário (transactions ledger)). Wired into SiteHeader (chip + bell + menu link) and supabase types.ts (tables + Functions).
- Owner unlimited wallet: structure ready, NO owner ID configured — `auth.users` is empty; granting requires SQL ops on the specific user row (never client-side). Pending until the owner account exists.
- Tests: 100/100 passing, clean build, clean tsc after adding economy code.

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove additive features: branch fix, scene images, search jump, Memory Mode v2, Enter-newline change, Do Seu Jeito, Leiturinha, edit-mode Ação button).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, stream fallbacks, unlock timers, iframe limitations) kept invisible.
- Honest communication when limits exist (voice quality depends on device voices; quota reset ~midnight Pacific; Gemini image latency; Leiturinha streams need internet — friendly drop message).
- When showing sensitive data (e.g. registered keys), values are masked/disguised for safety.

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais (31 themes).
- Appearance driven by `src/lib/appearance.ts` and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint + intensity slider), Madrugada — theme-derived.
- Per-theme typography and bubble styles; themed wallpapers (AniBG scenes), translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- **Wallpaper gallery:** multiple scenes per vibe; scenes follow light/dark mode; any scene pinnable independent of theme; "voltar ao fundo do tema" reset; first scene per vibe is the classic look. Uniform art style per vibe enforced (e.g. Y2K/Fliperama/Prateado = pixel art; Y2K Noturna = 90s-only). Expanded catalog with day/afternoon/night variants and Portuguese captions.
- **Full-page gallery `/wallpapers`:** breathable sections per vibe grouped by category; 3 scenes + expander when >3; tap to apply with "Em uso" badge; linked from "Do Seu Jeito". Compact in-panel gallery remains for quick swaps.
- Do Seu Jeito: device upload (~400 KB cap, stored locally offline) or URL background; bubble transparency slider (fill only, text always legible); per-side custom bubble colors with theme reset; bubble shapes; combines with any theme incl. Madrugada/Conforto.
- Fonts include "Arredondada suave" and "Escrito à mão".
- Controls: palette button in chat header; "Imagem" and "Memória" panels in header; search jump-scroll with fading highlight; "Ação" inserts `**` — available in composer **and message edit form** (wraps selection). Composer: Enter inserts `\n` (never sends); send only via button; bubbles use `whitespace-pre-wrap`.
- Leiturinha (chat-header button + Appearance panel): per-theme soundtrack — each of 31 themes has a dedicated radio; active theme's track highlighted ("Trilha da vibe X"). Browser-generated ambient sounds (chuva, tempestade, ondas) work offline, loop infinitely. Separate ambient volume slider; never auto-plays; remembers last sound + volume.
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html`; decorative patterns use `color-mix`.
- Audio player: 10s skip + seek bar. Voice picker tabs (Femininas/Masculinas/Favoritas) with favorites.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication; style-mixed scenes within a vibe.
- Note: `updateAppearance` comes from the hook, not the library (past import bug).

## Decisions, constraints & rationale

- Branch fix: copied messages get increasing timestamps to prevent DB reordering; branch = exact history up to selected message.
- Scene images: from recent context via user's Gemini key; five styles; attached to message.
- Search: results carry message ID for scroll-jump; AI translates queries server-side.
- Memory Mode v2: Supabase storage (category, title/detail, importance, status, links, per-user secured); extraction via shared library, manual + automatic every-3-turns (silent, skipped without key); parser accepts bare JSON arrays, fenced, object shapes; dedup updates existing records; compact `<memory_context>` injection with size budget; panel with add/edit/archive.
- Device-voice pause/resume: never `synth.pause()` (Android freeze bug); sentence-split utterances with index; pause = cancel + save index.
- Cross-browser hardening: speech unlock on first tap; voice-loading retries; pt-BR fallback chain; `onend` watchdog; "ticket" refs guard stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; 429 fallback to device voice; quoted-portion-only speech; prefetch/queue. Server-side key scanning batched with deadline; exhausted keys quarantined; midnight-Pacific reset notice.
- Embedded-preview fallback: no device voice → Google voice with notice; neither → directs to register key in Ajustes.
- **Gemini keys:** user keys stored in their Supabase profile row, managed in Ajustes ("Chaves grátis do Google Gemini"); multiple keys one per line (paste all at once, app organizes) with auto-skip on exhaustion; model selectable. Keys used for chat, scene images, Memory Mode extraction, and audio reading. **Scale target: up to 150 keys supported.** Key test in Ajustes now tests up to 150 at once (was capped at 30). Audio key scanner adapts batch size upward with many keys (was fixed ~4/round, wouldn't fit the ~25s deadline at 150). Rest of audio path (field, rotation, exhaustion fallback) was already unbounded. Never expose raw key values in UI.
- Voice favorites cloud-synced via Supabase when logged in; local otherwise.
- Leiturinha: streams use direct streaming URLs with primary → backup server before erroring. Custom background/bubbles work offline; radios require internet (ambient generated sounds are the offline exception).
- Wallpaper gallery: componentized per-vibe expanders; `/wallpapers` page on top; classic first scene kept; per-vibe style uniformity enforced. Tests green (99), clean build at each milestone; two pre-existing type warnings intentionally left.

## Open questions & assumptions

- Whether ambient audio continues in background/other screens; whether preset theme-matched bubble palettes are wanted.
- `/wallpapers` page layout and expanded scene catalog not yet user-tested on real mobile screens.
- DB still empty (zero keys registered); user plans to paste up to 150 keys in Ajustes — needs them to work for audio reading; live test pending.
- Per-key free-tier daily quota means 150 keys multiply daily audio capacity; rotation/exhaustion behavior with a 150-key pool untested at scale.
- Adapted scanner batch sizing with 150 keys untested in real conditions (does it fit the ~25s deadline?).
- Dedup quality and cost of every-3-turns extraction over long sessions unvalidated; `<memory_context>` growth unvalidated.
- Scene image generation on free-tier Gemini untested with users.
- Newline-on-Enter untested on real mobile keyboards (Gboards/Samsung may ignore `enterKeyHint`).
- Voice fallback chain may give non-Brazilian users different accents; untested across locales.
- Whether automatic day/night rotation should toggle midnightMode; Azul filter stackability vs amber/Madrugada.
- Whether the theme-matched radio picks (31 mappings) suit the user's taste; ambient generated sounds' quality vs real recordings.