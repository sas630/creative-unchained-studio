import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  attachBoostableMedia,
  attachBoostableNode,
  isBoostAttached,
  MAX_BOOST,
  setBoost,
  sharedContext,
} from "./audio-boost";
import { getMasterFactor, registerVolumeSource, setMasterVolume } from "./master-volume";

// Áudio fake: verifica o ganho real do grafo sem tocar som de verdade.
function fakeParam() {
  return { value: 0 };
}
function fakeNode() {
  return { connect: vi.fn(), disconnect: vi.fn() };
}
class FakeAudioContext {
  state = "running";
  destination = {};
  resume() {
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  createGain() {
    return { gain: { value: 0 }, ...fakeNode() };
  }
  createDynamicsCompressor() {
    return {
      threshold: fakeParam(),
      knee: fakeParam(),
      ratio: fakeParam(),
      attack: fakeParam(),
      release: fakeParam(),
      ...fakeNode(),
    };
  }
  createMediaElementSource() {
    return fakeNode();
  }
}

beforeAll(() => {
  vi.stubGlobal("window", {
    AudioContext: FakeAudioContext,
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
  });
});

// A rampa sobe em degraus de 60 ms; aguardar o assentamento completo.
const settle = () => new Promise((r) => setTimeout(r, 2200));

describe("amplificação real do volume mestre", () => {
  it("mantém o fator multiplicador fiel à escala pedida", () => {
    expect(MAX_BOOST).toBe(1000);
    let applied = 0;
    const unregister = registerVolumeSource((factor) => {
      applied = factor;
    });
    setMasterVolume(500, false);
    expect(applied).toBe(5);
    expect(getMasterFactor()).toBe(5);
    setMasterVolume(1000, false);
    expect(getMasterFactor()).toBe(10);
    setMasterVolume(300, true);
    expect(getMasterFactor()).toBe(0);
    unregister();
  });

  it("leva o ganho do grafo a 5× em 500% e a 0 no mudo, sem cortar a reprodução", async () => {
    const ctx = sharedContext();
    expect(ctx).not.toBeNull();
    // Fonte gerada no app: capturamos o nó amplificador via conexão.
    const source = { connect: vi.fn(), disconnect: vi.fn() };
    expect(attachBoostableNode(source as unknown as AudioNode)).toBe(true);
    const amp = source.connect.mock.calls[0][0] as { gain: { value: number } };

    setBoost(500, false);
    await settle();
    expect(amp.gain.value).toBeCloseTo(5, 2);

    setBoost(100, false);
    await settle();
    expect(amp.gain.value).toBeCloseTo(1, 2);

    setBoost(1000, true);
    await settle();
    expect(amp.gain.value).toBe(0);
  }, 20000);

  it("conecta mídia de mesma origem ao grafo e reconhece o vínculo", () => {
    const el = {} as HTMLMediaElement;
    expect(isBoostAttached(el)).toBe(false);
    expect(attachBoostableMedia(el)).toBe(true);
    expect(isBoostAttached(el)).toBe(true);
    expect(attachBoostableMedia(el)).toBe(true);
  });
});
