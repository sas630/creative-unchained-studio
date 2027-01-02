/** Message taps preserve playback unless explicitly canceling a pending generation. */
export function speechAction(active: boolean, phase: "idle" | "loading" | "playing" | "paused") {
  if (!active || phase === "idle") return "start";
  if (phase === "loading") return "cancel";
  return phase === "paused" ? "resume" : "pause";
}

/** Remember only key positions, never credentials; reserve the next pair before a request. */
export class VoiceKeyRotation {
  private offset = 0;
  private unavailable = new Map<number, number>();
  /** Daily-quota keys sit out for hours so the next tap dials the device voice at once. */
  exhaust(indices: number[], now = Date.now()) {
    for (const index of indices)
      if (Number.isSafeInteger(index) && index >= 0) this.unavailable.set(index, now + 4 * 60 * 60_000);
  }
  failed(indices: number[], now = Date.now()) {
    for (const index of indices)
      if (Number.isSafeInteger(index) && index >= 0) this.unavailable.set(index, now + 60_000);
  }
  /** Keys currently in quarantine. */
  quarantined() {
    return this.unavailable.size;
  }
  select(count: number, now = Date.now()) {
    const start = this.reserve(count);
    return Array.from({ length: count }, (_, i) => (start + i) % count).filter(
      (i) => (this.unavailable.get(i) ?? 0) <= now,
    );
  }
  reset() {
    this.offset = 0;
    this.unavailable.clear();
  }
  reserve(count: number) {
    const offset = count > 0 ? this.offset % count : 0;
    this.offset = count > 0 ? (offset + 2) % count : 0;
    return offset;
  }
  succeeded(index: number) {
    if (Number.isSafeInteger(index) && index >= 0) {
      this.offset = index;
      this.unavailable.delete(index);
    }
  }
}

/** New taps invalidate late responses, including providers that ignore abort. */
export class VoiceSession {
  private controller: AbortController | null = null;
  private generation = 0;
  start() {
    this.cancel();
    const controller = new AbortController();
    this.controller = controller;
    const generation = this.generation;
    return {
      signal: controller.signal,
      current: () => generation === this.generation && !controller.signal.aborted,
    };
  }
  cancel() {
    this.generation++;
    this.controller?.abort();
    this.controller = null;
  }
}

/** Session-only, bounded cache: no key or conversation persisted in audio storage. */
export class VoiceCache {
  private entries = new Map<string, Blob>();
  private bytes = 0;
  constructor(private maxBytes = 16 * 1024 * 1024) {}
  get(key: string) {
    return this.entries.get(key);
  }
  put(key: string, blob: Blob) {
    if (blob.size > this.maxBytes) return;
    const previous = this.entries.get(key);
    if (previous) this.bytes -= previous.size;
    this.entries.delete(key);
    while (this.bytes + blob.size > this.maxBytes) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.bytes -= this.entries.get(oldest)?.size ?? 0;
      this.entries.delete(oldest);
    }
    this.entries.set(key, blob);
    this.bytes += blob.size;
  }
}
