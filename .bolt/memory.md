# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (rotating key pool, HTTP 429 fallback) and device voice.
- Audience is Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese); users span mobile (iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge, Brave).
- Must work everywhere, including embedded preview environments (Lovable iframe).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese; error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers, iframe limitations) kept invisible; no technical panels exposed.
- Honest communication when limits exist (voice quality depends on installed device voices; missing Google key means no fallback audio).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on `html` (`data-mode`, `data-comfort`, `data-midnight`, `data-bubbles`).
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (warm amber tint with intensity slider; applies over mode-adjusted palette), Madrugada / "Ultra-escuro" (true-black background, muted text, no glows, wallpapers hidden with subtle theme-color hint).
- Per-theme typography and bubble styles/glows (Scrapbook handwritten, Editorial typographic, Terminal/Cyberpunk monospace, Vaporwave futuristic); themed wallpapers at app base level, chat surfaces translucent.
- CSS specificity: mode overrides (Madrugada, comfort) must out-rank theme blocks; attribute-on-root selectors must target `html` itself. Decorative patterns use `color-mix` with theme variables to follow comfort tinting.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens drawer/popover (theme, light/dark, comfort, midnight, restore-original); full gallery + sliders in Settings; "Restaurar original" one-tap reset. All toggles reversible and persisted.
- Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions; favorites starred.
- Avoid: heavy full-screen yellow filters; comfort tint over light palette in dark mode; per-screen wallpaper duplication.
- Planned (user-requested, additive only — nothing existing may be altered): animated/moving wallpaper backgrounds; a blue-light filter mode (framed as a complement for night reading and tired eyes); softening the comfort mode's excessive amber cast.

## Decisions, constraints & rationale

- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue, `onend` never fires). Sentences split on `.!?…\n`, spoken per-utterance with `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence.
- Cross-browser hardening: speech unlock on first user tap anywhere (iOS/Safari); voice-loading retries for slow browsers (Firefox `voiceschanged` delay); pt-BR fallback chain — pt-BR → any pt → device default; watchdog timer advances to next sentence when `onend` never fires (Samsung Internet, background tabs); avoid newer web APIs in the Google audio request path.
- Sentence playback uses a "ticket" ref to guard stale `onend`/`onerror` callbacks; only `cancel()` when queue non-empty; auto-retry on browser speech failures.
- Google voice: single `Audio` instance with `pause()`/`play()`; on HTTP 429/quota failure fall back to device voice from current position. Emotion: Google TTS reads full message internally but speaks only the quoted portion.
- Prefetch/queue pattern: next chunk generated while one plays; on prefetch failure retry generation immediately (rotating keys) before device fallback.
- Server-side key scanning is parallel (batches of ~4 keys concurrently): with 30+ exhausted keys a sequential sweep exceeded the 25s request deadline. Parallel batching guarantees the full pool is swept within the deadline.
- App-side rotation memory fix: when a key fails mid-chunk, the cycle shortens so freshly failed/exhausted keys aren't retried on the next chunk.
- If all keys lack quota, fallback is device voice or a "wait for quota reset (~1 min)" notice; this is an honest communicated limit.
- Embedded-preview fallback (Lovable iframe and engines with no speech): when no device voice is available the app auto-switches to Google voice and notifies ("Este navegador não tem voz própria. Usando a voz do Google."). If neither is available, message directs user to register a key in Ajustes.
- Root cause of frequent Google failures: individual keys exhaust their free daily quota; the design answer so far is rotation + parallel sweep, not more keys. User has asked how many keys/accounts would be needed to make failures essentially impossible — this is a capacity question, not yet a decided change.
- Test suite at 87 passing (incl. parallel-batch pool tests); build verified.

## Open questions & assumptions

- Block-based playback promise handling may still need a cancellation guard if users switch controls mid-playback.
- Fallback chain (pt-BR → any pt → default) means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Comfort intensity slider mapping needs tuning; user reports excessive yellowness — exact new default/intensity curve undefined.
- Blue-light filter: assumption it suits night reading/tired eyes is to be validated; how it interacts with comfort mode and Madrugada (mutually exclusive vs. stackable) is undecided.
- Key-pool sizing: how many keys/accounts are needed to guarantee availability (given per-key daily quota and per-user request volume) is an open calculation; adding accounts has cost/management implications.
- Whether parallel-batch scanning holds up under repeated long-session quota exhaustion (all keys exhausted) is untested in production.
- Whether Madrugada should preserve more theme color vs. staying near-black is untested.
- Animated backgrounds: performance and battery impact on mobile, plus interaction with comfort/midnight overlays (probably should pause or disable under those modes) is unresolved.