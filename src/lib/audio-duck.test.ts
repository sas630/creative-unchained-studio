import { describe, expect, it, vi } from "vitest";
import { getDuckFactor, registerDuckListener, setDucked } from "./audio-duck";

describe("ducking da trilha ambiente", () => {
  it("mantém o volume normal quando a voz não está lendo", () => {
    setDucked(false);
    expect(getDuckFactor()).toBe(1);
  });

  it("abaixa a trilha enquanto a voz lê e restaura no fim", () => {
    const listener = vi.fn();
    const unregister = registerDuckListener(listener);
    setDucked(true);
    const factor = getDuckFactor();
    expect(factor).toBeLessThan(1);
    expect(factor).toBeGreaterThan(0);
    expect(listener).toHaveBeenLastCalledWith(factor);
    setDucked(false);
    expect(getDuckFactor()).toBe(1);
    unregister();
  });

  it("não avisa duas vezes para o mesmo estado", () => {
    setDucked(false);
    const listener = vi.fn();
    const unregister = registerDuckListener(listener);
    listener.mockClear();
    setDucked(false);
    expect(listener).not.toHaveBeenCalled();
    unregister();
  });
});
