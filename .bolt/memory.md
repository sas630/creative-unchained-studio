# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (with quota limits, HTTP 429 fallback) and device voice.
- Audience appears to be Brazilian Portuguese users (pt-BR voice preference, all UI copy in Portuguese).
- Cross-browser/device reliability is a core user demand ("tem que pegar em todos os navegadores"); users span mobile (incl. iOS/Safari, Samsung Internet) and desktop (Chrome, Firefox, Edge).

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese (e.g., "Não foi possível retomar o áudio"); error toasts conversational, not technical.
- Technical internals (key rotation, speech quirks, unlock timers) kept invisible to users; no technical panels exposed.
- Honest communication when limits exist (voice quality depends on installed device voices).

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on the document (`data-mode`, `data-comfort`, `data-midnight`, `data-bubbles`).
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (warm amber tint with intensity slider; tint must apply over the mode-adjusted palette), Madrugada / "Ultra-escuro" (true-black background, muted text, no glows, wallpapers hidden but with a subtle hint of theme color).
- Conforto Ocular keeps the wallpaper but covers it with a stronger amber overlay layer; disables bubble glows and frosted-glass/blur effects.
- Per-theme typography and bubble styles/glows (Scrapbook handwritten, Editorial typographic, Terminal/Cyberpunk monospace, Vaporwave futuristic); themed wallpapers applied at app base level, chat surfaces translucent.
- CSS specificity: mode overrides (Madrugada, comfort) must out-rank theme blocks; attribute-on-root selectors must target `html` itself. Decorative patterns use `color-mix` with theme variables to follow comfort tinting.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens drawer/popover (theme, light/dark, comfort, midnight, restore-original); full gallery + sliders in Settings; "Restaurar original" one-tap reset. All toggles reversible and persisted.
- Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions; favorites starred.
- Avoid: heavy full-screen yellow filters; comfort tint over light palette in dark mode; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue, `onend` never fires). Sentences split on `.!?…\n`, spoken per-utterance with `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence.
- Cross-browser hardening (latest round): speech unlock on first user tap anywhere (iOS/Safari require it for later non-gesture speech like Google fallback/resume); voice-loading retries for slow browsers (Firefox `voiceschanged` delay); pt-BR fallback chain — pt-BR → any pt → device default voice (never silent refusal); watchdog timer advances to next sentence when `onend` never fires (Samsung Internet, background tabs); avoid newer web APIs in the Google audio request path for older browsers.
- Sentence playback uses a "ticket" ref to guard stale `onend`/`onerror` callbacks; only `cancel()` when queue non-empty; ignore false "canceled" errors; auto-retry on browser speech failures.
- Google voice: single `Audio` instance with `pause()`/`play()`; on HTTP 429/quota failure fall back to device voice from current position. Emotion: Google TTS reads full message internally but speaks only the quoted portion.
- Prefetch/queue pattern: next chunk generated while one plays; on prefetch failure retry generation immediately (rotating keys) before device fallback.
- Madrugada as boolean `midnightMode` forcing dark mode; token overrides under `[data-midnight="true"]` above theme blocks.
- Test suite currently 85 tests passing; build verified after cross-browser TTS hardening.

## Open questions & assumptions

- Block-based playback promise handling may still need a cancellation guard if users switch controls mid-playback.
- Fallback chain (pt-BR → any pt → default) means non-Brazilian users may hear different accents; untested across locales.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Comfort intensity slider mapping may need tuning; lighter themes (Peach, Café) with comfort on may feel too amber.
- Whether immediate-retry on prefetch failure handles repeated quota exhaustion in long sessions is untested.
- Whether Madrugada should preserve more theme color vs. staying near-black is untested.