# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).
- User's standing rule: never alter or break existing functionality/layout; only fix and add (drove 4 additive features: branch fix, scene images, search jump, Memory Mode; plus later fixes).
- User uses free-tier Gemini keys for AI features (scene images, memory extraction); integration must work with free-quota constraints.

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible; no technical panels exposed.
- Honest communication when limits exist (voice quality depends on installed device voices; quota-exhaustion notice explains Google voices reload ~midnight Pacific time; image generation can take up to ~1 minute).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on `html`.
- Modes: Original Lumen, Claro/Escuro, Conforto Ocular (tint + intensity slider, "Âmbar (quente)" / "Azul (noturno)"), Madrugada (ultra-dark) — now theme-derived, darkening/desaturating each theme's palette and wallpaper, with/without wallpaper enabled.
- Madrugada pitfalls learned: some browsers ignore certain color syntaxes (must use the proven Conforto-style method); a multi-layer background with an invalid layer drops entirely (wallpaper hidden). Follow these patterns for overlay modes.
- Per-theme typography and bubble styles/glows; themed wallpapers at app base, translucent chat surfaces; optional slow animated wallpaper (off by default, respects `prefers-reduced-motion`).
- Bubble styles: auto/original/rounded/pixel/minimal; pixel = square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header (drawer/popover); full gallery + sliders in Settings; "Restaurar original" reset. Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions. Audio player has 10s skip-back/forward + seek bar.
- Header hosts "Imagem" (scene-image style picker) and "Memória" (memory panel). Search results jump-scroll to the exact message with a fading temporary highlight. "Ação" button above the message field inserts `**` markers and wraps selection.
- Avoid: heavy full-screen yellow filters; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Gemini free-key discipline (shared across image + memory features): rotate keys and models; invalid key skipped; exhausted key moves to next; when all exhausted, friendly Portuguese notice that quotas reload ~midnight Pacific.
- Scene images: scene illustration generated from recent chat context via user's Gemini key (Settings); five styles (Obra original, Anime, Mangá, Ilustração digital, Cinematográfico); image saved to conversation, attached to the message. Fix: retired 2.5/2.0 image model IDs (404 on free keys) replaced with current free-tier image models discovered per key via the models list.
- Memory Mode: per-conversation panel storing facts, universe rules, characters, events; manual add/edit or one-click AI extraction; persisted to Supabase; entries injected into AI prompts in cloud and local modes. Extraction hardened with the same key-rotation and quota-notice handling.
- Madrugada fix: color layer rewritten with proven Conforto approach; wallpaper background rule fixed so darkened/desaturated scene shows.
- 502 POST /api/scene-image was traced to the image route (retired model IDs); not a client build error.
- Branch fix: copied messages got unique increasing timestamps (shared timestamps caused DB reordering shuffle and branch truncation); branch contains history up to and including the selected message.
- Search: results carry message ID; scroll-jump + temporary highlight. AI search: natural-language query translated to keywords server-side.
- Additive-only constraint honored; two pre-existing type warnings remain (wallpaper file, voice server), intentionally not fixed.
- Device-voice pause/resume: never `synth.pause()` (Android bug). Sentences split on `.!?…\n`, spoken per-utterance with `currentSentenceIndex`; pause = cancel + save index.
- Cross-browser hardening: speech unlock on first tap (iOS/Safari); voice-loading retries (Firefox `voiceschanged`); pt-BR → any pt → default fallback; watchdog for never-firing `onend` (Samsung Internet); "ticket" ref guards stale callbacks; `cancel()` only when queue non-empty.
- Google voice: single `Audio` instance; 429/quota falls back to device voice from current position; reads full message but speaks only quoted portion; prefetch/queue next chunk with immediate retry.
- Key scanning parallel (batches of ~4) to fit 25s deadline; failed/exhausted keys quarantined; app-side rotation shortens cycle after mid-chunk failure.
- Embedded-preview fallback: no device voice → auto-switch to Google voice with notice; neither available → message directing to register key in Ajustes.
- Voice favorites cloud-synced via Supabase when logged in; local persistence for anonymous users.

## Open questions & assumptions

- Madrugada now darkens theme palettes and wallpaper — needs visual confirmation across different themes in preview; scene-image generation with a free key also needs visual verification.
- Scene image generation depends on user-supplied Gemini key; free-tier latency/failure behavior untested with users.
- Memory Mode injection effectiveness (prompt size growth) and AI extraction accuracy unvalidated.
- Whether current free-tier image models stay available long-term (Google retires models periodically) — rotation may need updates again.
- Block-based playback promise handling may need a cancellation guard if users switch controls mid-playback.
- Fallback chain means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Azul filter stackability vs. amber/Madrugada undecided (implemented as comfort variant).
- Parallel-batch scanning under repeated full-pool exhaustion untested in production.
- Animated backgrounds: mobile performance/battery and behavior under comfort/midnight overlays unresolved.
- Paid Google TTS account vs. more free keys remains undecided.