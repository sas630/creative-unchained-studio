# Project memory

## Product intent & audience

- Chat app (Vite + React) with a TTS reading feature ("Voz e leitura") offering two audio sources: Google cloud voice (with quota limits, HTTP 429 fallback) and device voice.
- Audience appears to be Brazilian Portuguese users (pt-BR voice filtering, all UI copy in Portuguese).
- Users care about long reading sessions, including low-light usage (e.g., "quarto escuro"), so accessibility/comfort features are first-class.

## Brand personality & voice

- UI copy in friendly, plain Brazilian Portuguese (e.g., "Não foi possível retomar o áudio").
- Error toasts are conversational, not technical ("A voz do aparelho falhou nessa frase.").
- Technical internals (key rotation/cascade) are kept invisible to users; no technical panels exposed.

## Visual design & UX direction

- Base aesthetic: classic Y2K retro; themes grouped as Retrô, Afetivos, Sombrios, Sazonais.
- Appearance system driven by `src/lib/appearance.ts` (`Appearance` type: theme, mode light/dark, comfortMode, comfortIntensity, midnightMode, automatic, font, bubbles, textSize) and CSS variables in `src/styles.css` via `data-*` attributes on the document (`data-mode`, `data-comfort`, `data-midnight`, `data-bubbles`).
- Modes: Original Lumen (neutral palette + translucent violet user bubble), Claro/Escuro, Conforto Ocular (warm candle-like amber tint, intensity slider; tint must apply over the mode-adjusted palette — not always over the light palette, which caused a washed-out yellow in dark mode), Madrugada / "Ultra-escuro" (true-black background, muted text, no glows).
- Madrugada intentionally hides wallpapers (flat black for dark rooms); Madrugada keeps a subtle hint of the theme's color so themes still feel distinct. Conforto Ocular keeps the wallpaper but covers it with a stronger amber overlay layer instead of removing it.
- Comfort mode disables bubble glows and frosted-glass/blur effects (they read as "blurry/dirty screen").
- Themes have personality via per-theme typography (Scrapbook = handwritten, Editorial = typographic, Terminal/Cyberpunk = monospace, Vaporwave = futuristic), distinct bubble styles/glows, and per-theme background scenes; themed wallpapers applied at app base level (not per-screen), chat surfaces translucent.
- CSS specificity: mode overrides (Madrugada, comfort) must out-rank theme blocks; selectors must target the `html` element itself when attributes live there (attribute-on-root selectors previously written as descendants failed).
- Decorative theme patterns use `color-mix` with theme variables so they follow comfort tinting naturally.
- Bubble styles: auto/original/rounded/pixel/minimal; pixel variant uses square corners, 2px borders, hard offset shadow, `image-rendering: pixelated`.
- Controls: quick palette button in chat header opens drawer/popover (theme selector, light/dark, comfort, midnight, restore-original); full gallery + sliders in Settings; "Restaurar original" resets in one tap. All toggles reversible and persisted.
- Avoid: heavy full-screen yellow filters (kill contrast); comfort tint over light palette in dark mode; per-screen wallpaper duplication.

## Decisions, constraints & rationale

- Device-voice pause/resume: never `synth.pause()` (Android bug freezes queue, `onend` never fires). Split text into sentences (`splitSentences` on `.!?…\n`), speak per-utterance, track `currentSentenceIndex`; pause = `synth.cancel()` + save index; resume = new utterance from saved sentence.
- Device-voice robustness: wait for `voiceschanged` before speaking; only `cancel()` when queue non-empty; ignore false "canceled" errors; auto-retry on browser speech failures.
- Sentence playback uses a "ticket" ref to guard against stale `onend`/`onerror` callbacks after stop/switch.
- Google voice: single `Audio` instance; pause/resume via `audio.pause()`/`audio.play()` on same element. On HTTP 429/quota failure, fall back to device voice from current position.
- Emotion: Google TTS reads the full message internally to infer scene emotion but speaks only the quoted portion.
- Voice picker uses tabs (Femininas/Masculinas/Favoritas) with timbre descriptions; favorites starred.
- Prefetch/queue pattern: next chunk generated while one plays; on prefetch failure the player retries generation immediately (rotating keys) before falling back to device voice.
- Madrugada as its own boolean key (`midnightMode`) that also forces dark mode; CSS token overrides under `[data-midnight="true"]` above theme blocks.
- Test suite: 125 tests all passing (41 appearance tests); build verified after TTS, wallpaper, theme/mode, and comfort-tint fixes.

## Open questions & assumptions

- Block-based playback promise handling may still deserve a cancellation guard if users switch controls mid-playback.
- Voices are assumed filtered to pt-BR (`isBrazilianVoice`); other locales untested.
- Whether automatic day/night rotation should also toggle midnightMode is undecided.
- Comfort intensity slider mapping may need user tuning; lighter themes (Peach, Café) with comfort on may still feel too amber — awaiting feedback.
- Whether immediate-retry on prefetch failure handles repeated quota exhaustion gracefully is untested in long sessions.
- Whether Madrugada should preserve even more theme color vs. staying near-black is untested; some dark themes may still need overlay adjustments.