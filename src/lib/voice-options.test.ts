import { describe, expect, it, vi } from "vitest";
import { GOOGLE_VOICES, isBrazilianVoice, readingText, splitSpeech } from "./voice-options";
import { speechAction, VoiceCache, VoiceKeyRotation, VoiceSession } from "./voice-session";

describe("voice reading", () => {
  it("reads only quoted dialogue when selected", () => {
    expect(readingText('*Matsumi sorriu.* "Oi!" *Ele acenou.*', "dialogue")).toBe("Oi!");
  });
  it("reads the entire message when selected, including narration", () => {
    expect(readingText('*Matsumi sorriu.* "Oi!" *Ele acenou.*', "full")).toBe(
      'Matsumi sorriu. "Oi!" Ele acenou.',
    );
  });
  it("rejects Spanish and European Portuguese device voices", () => {
    expect(isBrazilianVoice("pt-BR")).toBe(true);
    expect(isBrazilianVoice("pt-PT")).toBe(false);
    expect(isBrazilianVoice("es-ES")).toBe(false);
  });
  it("offers more than five real voice identifiers without duplicates", () => {
    expect(GOOGLE_VOICES.length).toBe(30);
    expect(new Set(GOOGLE_VOICES).size).toBe(30);
  });
  it("preserves a whole scene across bounded chunks", () => {
    const scene = "Matsumi sorriu e começou a contar a história. ".repeat(30).trim();
    const chunks = splitSpeech(scene);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 350)).toBe(true);
    expect(chunks.join(" ")).toBe(scene);
  });
});
describe("single voice session and reuse", () => {
  it("pauses rather than canceling a playing message", () => {
    expect(speechAction(true, "playing")).toBe("pause");
  });
  it("resumes rather than regenerating a paused message", () => {
    expect(speechAction(true, "paused")).toBe("resume");
  });
  it("a different message starts a replacement session", () => {
    expect(speechAction(false, "paused")).toBe("start");
  });
  it("cancels only the active pending generation", () => {
    expect(speechAction(true, "loading")).toBe("cancel");
  });
  it("skips exhausted key positions and reaches later keys", () => {
    vi.useFakeTimers();
    try {
      const rotation = new VoiceKeyRotation();
      rotation.failed([0, 1, 2]);
      vi.advanceTimersByTime(1);
      expect(rotation.select(5)).toEqual([3, 4]);
    } finally {
      vi.useRealTimers();
    }
  });
  it("returns every healthy key so the server can sweep any pool size", () => {
    const rotation = new VoiceKeyRotation();
    expect(new Set(rotation.select(30)).size).toBe(30);
  });
  it("retries exhausted keys after cooldown instead of permanently losing them", () => {
    vi.useFakeTimers();
    try {
      const rotation = new VoiceKeyRotation();
      rotation.failed([0, 1]);
      vi.advanceTimersByTime(1);
      expect(rotation.select(2)).toEqual([]);
      vi.advanceTimersByTime(60_000);
      expect(rotation.select(2)).toEqual([0, 1]);
    } finally {
      vi.useRealTimers();
    }
  });
  it("keeps daily-quota keys out of the pool for hours and reports the quarantine size", () => {
    vi.useFakeTimers();
    try {
      const rotation = new VoiceKeyRotation();
      rotation.exhaust([0, 1]);
      expect(rotation.quarantined()).toBe(2);
      vi.advanceTimersByTime(1);
      expect(rotation.select(2)).toEqual([]);
      vi.advanceTimersByTime(60 * 60_000);
      expect(rotation.select(2)).toEqual([]);
      vi.advanceTimersByTime(3 * 60 * 60_000 + 1);
      expect(rotation.select(2)).toEqual([0, 1]);
    } finally {
      vi.useRealTimers();
    }
  });
  it("moves beyond failed key pairs without increasing the two-call budget", () => {
    const rotation = new VoiceKeyRotation();
    expect(rotation.reserve(5)).toBe(0);
    expect(rotation.reserve(5)).toBe(2);
    expect(rotation.reserve(5)).toBe(4);
    expect(rotation.reserve(5)).toBe(1);
  });
  it("reuses the last successful key position", () => {
    const rotation = new VoiceKeyRotation();
    rotation.reserve(5);
    rotation.succeeded(3);
    expect(rotation.reserve(5)).toBe(3);
  });
  it("a new tap aborts the pending request and invalidates its late response", () => {
    const session = new VoiceSession();
    const first = session.start();
    const second = session.start();
    expect(first.signal.aborted).toBe(true);
    expect(first.current()).toBe(false);
    expect(second.current()).toBe(true);
  });
  it("cancel prevents a late response from playing or triggering fallback", () => {
    const session = new VoiceSession();
    const request = session.start();
    session.cancel();
    expect(request.current()).toBe(false);
    expect(request.signal.aborted).toBe(true);
  });
  it("reuses generated audio without another provider call", () => {
    const cache = new VoiceCache();
    const audio = new Blob(["wav"]);
    cache.put("Fenrir:Oi", audio);
    expect(cache.get("Fenrir:Oi")).toBe(audio);
    expect(cache.get("Puck:Oi")).toBeUndefined();
  });
  it("bounds cached audio memory", () => {
    const cache = new VoiceCache(4);
    cache.put("one", new Blob(["123"]));
    cache.put("two", new Blob(["456"]));
    expect(cache.get("one")).toBeUndefined();
    expect(cache.get("two")?.size).toBe(3);
  });
});
