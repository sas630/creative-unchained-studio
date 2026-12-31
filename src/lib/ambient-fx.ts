import { useEffect, useRef } from "react";

export type AmbientFxKind = "rain" | "storm" | "waves" | "ember" | "leaves" | "glass" | null;

type Drop = { x: number; y: number; len: number; speed: number; depth: number };
type Streak = { x: number; y: number; len: number; speed: number; wobble: number; phase: number; size: number };
type Leaf = { x: number; y: number; size: number; speed: number; drift: number; phase: number };
type Ember = { x: number; y: number; size: number; speed: number; sway: number; phase: number };

/**
 * Fundo animado por tema, em canvas leve: poucas partículas, quadros espaçados
 * e pausa automática quando a aba fica de fundo ou o usuário pede menos movimento.
 */
export function startAmbientFx(
  canvas: HTMLCanvasElement,
  kind: Exclude<AmbientFxKind, null>,
  colors: { tint: string; glow: string },
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
  let height = (canvas.height = canvas.offsetHeight || window.innerHeight);
  let frame = 0;
  let timer = 0;
  let stopped = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const drops: Drop[] = Array.from({ length: kind === "storm" ? 90 : 60 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    len: 8 + Math.random() * 14,
    speed: 5 + Math.random() * 6,
    depth: 0.4 + Math.random() * 0.6,
  }));
  const leaves: Leaf[] = Array.from({ length: 26 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 3 + Math.random() * 5,
    speed: 0.3 + Math.random() * 0.6,
    drift: 14 + Math.random() * 26,
    phase: Math.random() * Math.PI * 2,
  }));
  const embers: Ember[] = Array.from({ length: 22 }, () => ({
    x: Math.random() * width,
    y: height + Math.random() * height * 0.3,
    size: 1.5 + Math.random() * 2.5,
    speed: 0.4 + Math.random() * 0.7,
    sway: 6 + Math.random() * 12,
    phase: Math.random() * Math.PI * 2,
  }));
  // Gotas grudadas no vidro: caem devagar, mudando de velocidade, com rastro.
  const streaks: Streak[] = Array.from({ length: 22 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    len: 14 + Math.random() * 36,
    speed: 0.25 + Math.random() * 0.5,
    wobble: 8 + Math.random() * 22,
    phase: Math.random() * Math.PI * 2,
    size: 1.2 + Math.random() * 1.8,
  }));

  const onResize = () => {
    width = canvas.width = canvas.offsetWidth || window.innerWidth;
    height = canvas.height = canvas.offsetHeight || window.innerHeight;
  };
  window.addEventListener("resize", onResize);

  function drawRain(storm: boolean) {
    ctx!.clearRect(0, 0, width, height);
    ctx!.strokeStyle = colors.tint;
    ctx!.lineWidth = 1;
    for (const d of drops) {
      ctx!.globalAlpha = d.depth * 0.5;
      ctx!.beginPath();
      ctx!.moveTo(d.x, d.y);
      ctx!.lineTo(d.x + d.len * 0.12, d.y + d.len);
      ctx!.stroke();
      d.y += d.speed * d.depth;
      d.x += d.speed * 0.12;
      if (d.y > height) {
        d.y = -d.len;
        d.x = Math.random() * width;
      }
    }
    ctx!.globalAlpha = 1;
    if (storm) {
      // Clarão distante: bem suave, raro e sem piscada forte.
      frame += 1;
      const flashCycle = frame % 900;
      if (flashCycle > 860) {
        const strength = (flashCycle - 860) / 40;
        ctx!.fillStyle = colors.glow;
        ctx!.globalAlpha = 0.06 * Math.sin(strength * Math.PI);
        ctx!.fillRect(0, 0, width, height);
        ctx!.globalAlpha = 1;
      }
    }
  }

  function drawWaves(t: number) {
    ctx!.clearRect(0, 0, width, height);
    for (let band = 0; band < 3; band += 1) {
      ctx!.beginPath();
      ctx!.fillStyle = colors.tint;
      ctx!.globalAlpha = 0.08 + band * 0.05;
      const base = height * (0.72 + band * 0.09);
      ctx!.moveTo(0, base);
      for (let x = 0; x <= width; x += 24) {
        const wave =
          Math.sin(x / 130 + t / 1400 + band * 1.8) * (9 + band * 5) +
          Math.sin(x / 57 - t / 900) * 3;
        ctx!.lineTo(x, base + wave);
      }
      ctx!.lineTo(width, height);
      ctx!.lineTo(0, height);
      ctx!.closePath();
      ctx!.fill();
    }
    ctx!.globalAlpha = 1;
  }

  function drawEmbers(t: number) {
    ctx!.clearRect(0, 0, width, height);
    // Brilho quente que respira devagar no canto inferior.
    const pulse = 0.05 + 0.03 * Math.sin(t / 1800);
    const gradient = ctx!.createRadialGradient(width * 0.5, height * 1.05, 0, width * 0.5, height * 1.05, height * 0.85);
    gradient.addColorStop(0, colors.glow);
    gradient.addColorStop(1, "transparent");
    ctx!.globalAlpha = pulse;
    ctx!.fillStyle = gradient;
    ctx!.fillRect(0, 0, width, height);
    ctx!.fillStyle = colors.tint;
    for (const e of embers) {
      ctx!.globalAlpha = 0.35 + 0.25 * Math.sin(t / 700 + e.phase);
      ctx!.beginPath();
      ctx!.arc(e.x + Math.sin(t / 1200 + e.phase) * e.sway, e.y, e.size, 0, Math.PI * 2);
      ctx!.fill();
      e.y -= e.speed;
      if (e.y < -8) {
        e.y = height + 8;
        e.x = Math.random() * width;
      }
    }
    ctx!.globalAlpha = 1;
  }

  function drawLeaves(t: number) {
    ctx!.clearRect(0, 0, width, height);
    ctx!.fillStyle = colors.tint;
    for (const l of leaves) {
      ctx!.globalAlpha = 0.18 + 0.12 * Math.sin(t / 1100 + l.phase);
      ctx!.beginPath();
      ctx!.ellipse(
        l.x + Math.sin(t / 2600 + l.phase) * l.drift,
        l.y,
        l.size,
        l.size * 0.55,
        Math.sin(t / 1900 + l.phase) * 0.9,
        0,
        Math.PI * 2,
      );
      ctx!.fill();
      l.y += l.speed;
      if (l.y > height + 10) {
        l.y = -10;
        l.x = Math.random() * width;
      }
    }
    ctx!.globalAlpha = 1;
  }

  function drawGlass(t: number) {
    ctx!.clearRect(0, 0, width, height);
    ctx!.fillStyle = colors.tint;
    for (const s of streaks) {
      // A gota desce em arrancos: acelera e freia como água de verdade na janela.
      const ease = 0.55 + 0.45 * Math.sin(t / 900 + s.phase);
      const x = s.x + Math.sin(t / 1500 + s.phase) * s.wobble * 0.3;
      ctx!.globalAlpha = 0.22 + 0.14 * ease;
      // Rastro estreito atrás da gota.
      ctx!.fillRect(x - s.size * 0.35, s.y - s.len, s.size * 0.7, s.len);
      // A gota em si, mais grossa e brilhante.
      ctx!.globalAlpha = 0.45 + 0.2 * ease;
      ctx!.beginPath();
      ctx!.ellipse(x, s.y, s.size, s.size * 1.9, 0, 0, Math.PI * 2);
      ctx!.fill();
      s.y += s.speed * (0.6 + ease * 0.8);
      if (s.y - s.len > height) {
        s.y = -s.len - Math.random() * 120;
        s.x = Math.random() * width;
      }
    }
    ctx!.globalAlpha = 1;
  }

  function tick(now: number) {
    if (stopped) return;
    timer = window.setTimeout(() => tick(now + 1), 50);
    if (reduced || document.hidden) return;
    if (kind === "rain") drawRain(false);
    else if (kind === "storm") drawRain(true);
    else if (kind === "glass") drawGlass(now);
    else if (kind === "waves") drawWaves(now);
    else if (kind === "ember") drawEmbers(now);
    else drawLeaves(now);
    frame += 1;
  }
  timer = window.setTimeout(() => tick(0), 50);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.removeEventListener("resize", onResize);
  };
}
