# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible; no technical panels exposed.
- Honest communication when limits exist (voice quality depends on installed device voices; quota-exhaustion notice explains Google voices reload ~midnight Pacific time).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on `html` (`data-mode`, `data-comfort`, `data-midnight`, `data-bubbles`).
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (tint with intensity slider), Madrugada / "Ultra-escuro" — now theme-derived (darkens/desaturates each theme's own colors rather than generic black; with wallpapers on, scene stays visible behind, darkened).
- Comfort filter now has two variants: "Âmbar (quente)" and "Azul (noturno)" (cool, dark, low-contrast for night reading); amber mix reduced ~by half to soften the yellow cast; intensity slider applies to both.
- Per-theme typography and bubble styles/glows (Scrapbook handwritten, Editorial typographic, Terminal/Cyberpunk monospace, Vaporwave futuristic); themed wallpapers at app base level, chat surfaces translucent.
- CSS specificity: mode overrides (Madrugada, comfort) must out-rank theme blocks; attribute-on-root selectors must target `html` itself. Decorative patterns use `color-mix` with theme variables to follow comfort tinting.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens drawer/popover (theme, light/dark, comfort, midnight, restore-original); full gallery + sliders in Settings; "Restaurar original" one-tap reset. All toggles reversible and persisted.
- New "Ação" button above the message field: inserts `**` markers and centers cursor; wraps current selection if any.
- Animated/moving wallpaper option (under Appearance, only when wallpaper images enabled): very slow float/zoom drift, off by default, respects `prefers-reduced-motion`.
- Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions; favorites starred.
- Audio player has 10s skip-back/skip-forward buttons plus existing time display and seek bar.
- Avoid: heavy full-screen yellow filters (addressed); per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue, `onend` never fires). Sentences split on `.!?…\n`, spoken per-utterance with `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence.
- Cross-browser hardening: speech unlock on first user tap anywhere (iOS/Safari); voice-loading retries for slow browsers (Firefox `voiceschanged` delay); pt-BR fallback chain — pt-BR → any pt → device default; watchdog timer advances to next sentence when `onend` never fires (Samsung Internet, background tabs); avoid newer web APIs in the Google audio request path.
- Sentence playback uses a "ticket" ref to guard stale `onend`/`onerror` callbacks; only `cancel()` when queue non-empty; auto-retry on browser speech failures.
- Google voice: single `Audio` instance with `pause()`/`play()`; on HTTP 429/quota failure fall back to device voice from current position. Emotion: Google TTS reads full message internally but speaks only the quoted portion.
- Prefetch/queue pattern: next chunk generated while one plays; on prefetch failure retry generation immediately (rotating keys) before device fallback.
- Server-side key scanning is parallel (batches of ~4 keys concurrently): with 30+ exhausted keys a sequential sweep exceeded the 25s request deadline. Parallel batching guarantees the full pool is swept within the deadline.
- App-side rotation memory fix: when a key fails mid-chunk, the cycle shortens so freshly failed/exhausted keys aren't retried on the next chunk.
- Server now quarantines keys with quota/access errors before trying next keys; when all are exhausted the user sees the midnight-Pacific reset notice.
- Key-pool capacity answer given to user: each free key yields a few dozen audios/day; 10–20 Google accounts would be needed for near-zero failures (against Google rules) — a paid account (a few R$/month) is the real fix. No change decided.
- Embedded-preview fallback (Lovable iframe and engines with no speech): when no device voice is available the app auto-switches to Google voice and notifies ("Este navegador não tem voz própria. Usando a voz do Google."). If neither is available, message directs user to register a key in Ajustes.
- Voice favorites are cloud-synced via Supabase when logged in; local persistence remains for anonymous users. Preview environment lacks Supabase env vars — expected, not a bug.
- Test suite at 87 passing; build verified after latest changes (7 additive improvements implemented, nothing existing altered).

## Open questions & assumptions

- Block-based playback promise handling may still need a cancellation guard if users switch controls mid-playback.
- Fallback chain (pt-BR → any pt → default) means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Blue-light (Azul) filter: assumption it suits night reading is to be validated; whether it's mutually exclusive with or stackable against comfort amber/Madrugada is undecided (implemented as comfort filter variant).
- Whether parallel-batch scanning holds up under repeated long-session quota exhaustion (all keys exhausted) is untested in production.
- Whether the new theme-derived Madrugada keeps enough theme identity (vs. earlier near-black) is untested with users.
- Animated backgrounds: real-world performance/battery impact on mobile and behavior under comfort/midnight overlays (likely should pause or disable there) is unresolved; reduced-motion handling implemented but untested.
- Whether to pursue a paid Google TTS account instead of more free keys remains undecided.