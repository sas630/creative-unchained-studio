# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove additive features: branch fix, scene images, search jump, Memory Mode v2, Enter-newline change).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible.
- Honest communication when limits exist (voice quality depends on device voices; quota reset ~midnight Pacific; Gemini image generation can take up to ~1 minute).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance driven by `src/lib/appearance.ts` (theme, light/dark, comfortMode/intensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint with intensity slider, "Âmbar (quente)"/"Azul (noturno)"; amber mix halved), Madrugada — theme-derived (darkens/desaturates each theme's colors).
- Per-theme typography and bubble styles (Scrapbook, Editorial, Terminal/Cyberpunk, Vaporwave); themed wallpapers at app base, translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- CSS specificity: mode overrides must out-rank theme blocks; attribute-on-root selectors target `html`; decorative patterns use `color-mix`.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel = square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: palette button in chat header opens drawer/popover; gallery + sliders in Settings; "Restaurar original" reset. Voice picker tabs (Femininas/Masculinas/Favoritas) with timbre descriptions and favorites. Audio player: 10s skip back/forward + seek bar.
- Header hosts "Imagem" (scene-image style picker) and "Memória" panel. Search jump-scrolls to exact message with fading highlight. "Ação" button inserts `**` and centers cursor.
- Composer: `<textarea>` where Enter inserts `\n` (never sends); send only via button; `enterKeyHint="enter"`; bubbles use `whitespace-pre-wrap`.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Branch fix: copied messages get increasing timestamps to prevent DB reordering/shuffling; branch = exact history up to selected message.
- Scene images: illustration of current scene from recent context via user's Gemini key; five styles; saved to conversation and attached to message.
- Search: results carry message ID for scroll-jump + highlight; AI translates natural-language queries to keywords server-side.
- Memory Mode v2 (autonomous):
  - Supabase storage: category (fact, rule, character, event, scenario "Cenário", quote "Fala"), title/detail, importance (alta/média/baixa), status (ativo/arquivado), chat/universe link; secured per user.
  - Extraction: shared library for manual "Extrair pela IA" and automatic per-turn trigger (every 3 turns, silent, skipped without key). Returns structured JSON; dedup updates existing record instead of duplicating; warns when nothing new.
  - **Parser robustness fix (this session):** AI response reader originally dropped two common response shapes — bare JSON arrays (old contract) and JSON inside markdown code fences. Fixed to accept all shapes (8 test scenarios pass, including empty/invalid responses safely ignored). Prevents silent "clicked, spent quota, saved nothing" failures.
  - Injection: compact `<memory_context>` block in prompt, prioritizing universe rules, active characters, recent events, with size budget; works cloud and local.
  - Panel: real count ("X fato(s) na memória"), manual add, edit, archive (hidden from prompt), reload on error; loading always resolves via try/catch/finally including empty tables.
- Composer: Enter never sends; send button only.
- Additive-only constraint honored; two pre-existing type warnings (wallpaper file, voice server) intentionally left.
- Device-voice pause/resume: never `synth.pause()` (Android freeze bug); sentence-split utterances with `currentSentenceIndex`; pause = cancel + save index.
- Cross-browser hardening: speech unlock on first tap (iOS/Safari); voice-loading retries (Firefox `voiceschanged`); pt-BR fallback chain; `onend` watchdog (Samsung Internet); "ticket" refs guard stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; 429/quota fallback to device voice from current position; reads full message, speaks only quoted portion; prefetch/queue with immediate retry.
- Server-side key scanning parallel (batches of ~4) for 25s deadline; exhausted keys quarantined; midnight-Pacific reset notice when all exhausted.
- Embedded-preview fallback: no device voice → auto-switch to Google voice with notice; neither → message directing to register key in Ajustes.
- Voice favorites cloud-synced via Supabase when logged in; local for anonymous.
- Test suite at 87 passing; build verified after parser fix.

## Open questions & assumptions

- Live "Extrair pela IA" test still pending: database confirmed completely empty (0 conversations, 0 messages, 0 memories, no Gemini key in profiles). User must register a free Gemini key in Ajustes and chat first; app warns on screen when key is missing.
- Dedup quality and API-key usage of automatic every-3-turns extraction over long sessions unvalidated; `<memory_context>` prompt-size growth unvalidated.
- Scene image generation depends on user-supplied Gemini key; free-tier latency/failure untested with users.
- Newline-on-Enter untested on real mobile keyboards (Gboard/Samsung may ignore `enterKeyHint`).
- Block-based playback promise handling may need a cancellation guard if users switch controls mid-playback.
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Azul filter stackability vs. amber/Madrugada undecided (implemented as comfort variant).
- Parallel-batch scanning under repeated full-pool exhaustion untested in production.
- Theme-derived Madrugada keeping enough theme identity untested with users.
- Animated backgrounds: mobile performance/battery and behavior under comfort/midnight overlays unresolved.