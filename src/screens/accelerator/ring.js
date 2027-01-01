// Pixel-art accelerator ring on a low-res 2D canvas, scaled up with image-rendering: pixelated.
// The owner drives it by calling tick(dt) from its own animation loop.

import { getQuality } from '../../ui/quality.js';

const TAU = Math.PI * 2;

export function createRing(canvas, pix = 2) {
  const g = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  const col = {
    bg: v('--c-bg', '#0b0f1c'), panel2: v('--c-panel-2', '#1b2238'), panel3: v('--c-panel-3', '#2a3150'),
    line: v('--c-line', '#3a4566'), dark: v('--c-line-dark', '#05070e'), text: v('--c-text', '#e8ecff'),
    muted: v('--c-muted', '#8d97c4'), gold: v('--c-gold', '#ffd166'), blue: v('--c-blue', '#7fd0ff'),
    red: v('--c-red', '#ff5c5c'), orange: v('--c-orange', '#ff8a5c'), green: v('--c-green', '#7ee0a8'),
    purple: v('--c-purple', '#b58cff'),
  };
  const MAGNETS = 12;
  const PARTICLES = 5;

  let W = 0; let H = 0;
  let angle = 0; let time = 0;
  let charge = 0;          // 0..1, drives particle speed and glow
  let stream = false;      // beam extracted down the spoke into the target
  let stars = [];
  // Stars and beam pipe are thousands of 1px fills: draw them once and blit.
  const back = document.createElement('canvas');
  let backKey = '';
  let owed = 0;            // time not yet drawn when capped to 30 fps
  const effects = [];      // { kind, color, t, life }

  canvas.style.imageRendering = 'pixelated';

  function resize(cssW, cssH) {
    W = Math.max(64, Math.floor(cssW / pix));
    H = Math.max(64, Math.floor(cssH / pix));
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W * pix}px`; canvas.style.height = `${H * pix}px`;
    g.imageSmoothingEnabled = false;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    stars = Array.from({ length: Math.floor((W * H) / 180) }, () => [Math.floor(rnd() * W), Math.floor(rnd() * H)]);
    backKey = '';
  }

  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function circle(cx, cy, r, c, to = g) {
    to.fillStyle = c;
    const n = Math.max(24, Math.ceil(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      to.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
  }
  const step = (p, n) => Math.min(n - 1, Math.floor(p * n)) / (n - 1);   // stepped progress 0..1

  function geometry() {
    const cx = Math.floor(W / 2); const cy = Math.floor(H / 2);
    const R = Math.floor(Math.min(W, H) * 0.38);
    return { cx, cy, R };
  }

  function drawBack(cx, cy, R) {
    const pipe = charge < 0.33 ? col.panel3 : charge < 0.75 ? '#2c4a6e' : '#3d78a8';
    if (pipe !== backKey) {
      backKey = pipe;
      back.width = W; back.height = H;
      const b = back.getContext('2d');
      b.fillStyle = col.bg; b.fillRect(0, 0, W, H);
      b.fillStyle = col.panel3;
      for (const [x, y] of stars) b.fillRect(x, y, 1, 1);
      for (let r = R - 2; r <= R + 2; r++) circle(cx, cy, r, pipe, b);
      circle(cx, cy, R - 3, col.dark, b); circle(cx, cy, R + 3, col.dark, b);
    }
    g.drawImage(back, 0, 0);
  }

  function drawRing(cx, cy, R) {
    // magnet segments: alternating dipoles (red) and quadrupoles (blue); lit when a bunch passes
    for (let i = 0; i < MAGNETS; i++) {
      const a = (i / MAGNETS) * TAU + Math.PI / MAGNETS;
      const x = cx + Math.cos(a) * R; const y = cy + Math.sin(a) * R;
      let near = false;
      for (let k = 0; k < PARTICLES; k++) {
        const pa = (angle + (k / PARTICLES) * TAU) % TAU;
        const d = Math.abs(((a - pa + Math.PI * 3) % TAU) - Math.PI);
        if (d < 0.22) near = true;
      }
      const base = i % 2 ? col.blue : col.red;
      rect(x - 3, y - 3, 7, 7, col.dark);
      rect(x - 2, y - 2, 5, 5, near && charge > 0.05 ? col.text : base);
      rect(x - 2, y + 1, 5, 1, col.dark);
    }
  }

  function drawParticles(cx, cy, R) {
    const omega = 0.8 + Math.pow(charge, 1.5) * 14;
    const tail = 3 + Math.round(charge * 14);
    const tailCols = [col.text, col.gold, col.orange, col.red];
    for (let k = 0; k < PARTICLES; k++) {
      const a0 = angle + (k / PARTICLES) * TAU;
      for (let j = tail; j >= 0; j--) {
        const a = a0 - j * Math.min(0.06, omega * 0.006);
        const c = j === 0 ? col.text : tailCols[Math.min(tailCols.length - 1, 1 + Math.floor((j / tail) * 3))];
        rect(cx + Math.cos(a) * R - (j === 0 ? 1 : 0), cy + Math.sin(a) * R - (j === 0 ? 1 : 0), j === 0 ? 2 : 1, j === 0 ? 2 : 1, c);
      }
    }
  }

  function drawChamber(cx, cy, R) {
    // beamline spoke from the bottom of the ring up into the target chamber
    for (let y = cy + 7; y < cy + R - 3; y += 2) rect(cx, y, 1, 1, col.line);
    if (stream) {
      const len = R - 10;
      for (let k = 0; k < 4; k++) {
        const s = (time * 2.2 + k / 4) % 1;
        rect(cx - 1, cy + R - 3 - s * len, 2, 2, col.gold);
      }
    }
    rect(cx - 7, cy - 7, 15, 15, col.dark);
    rect(cx - 6, cy - 6, 13, 13, col.gold);
    rect(cx - 5, cy - 5, 11, 11, col.panel2);
    // target nucleus: a little cluster of protons (red) and neutrons (grey)
    const nuc = ['.rn.', 'nrnr', 'rnrn', '.nr.'];
    nuc.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.') rect(cx - 2 + x, cy - 2 + y, 1, 1, ch === 'r' ? col.red : col.muted);
    }));
  }

  function drawEffects(cx, cy, R) {
    for (const e of effects) {
      const p = step(e.t / e.life, 6);
      if (e.kind === 'spark') {
        const r = 3 + p * 5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, e.color);
        }
      } else if (e.kind === 'hit') {
        if (p < 0.4) { g.globalAlpha = 0.35 * (1 - p); rect(0, 0, W, H, e.color); g.globalAlpha = 1; }
        circle(cx, cy, 8 + p * R, e.color);
        circle(cx, cy, 6 + p * R * 0.7, col.text);
      } else if (e.kind === 'bounce') {
        circle(cx, cy, 8 + p * 4, e.color);
        rect(cx - 1, cy + 9 + p * (R - 14), 2, 2, e.color);   // beam nucleus pushed back out
      } else if (e.kind === 'split') {
        const d = 4 + p * R * 0.8;
        rect(cx - d - 1, cy - d * 0.6 - 1, 3, 3, e.color);
        rect(cx + d - 1, cy + d * 0.6 - 1, 3, 3, e.color);
        circle(cx, cy, 6 + p * 6, col.orange);
      } else if (e.kind === 'puff') {
        circle(cx, cy, 7 + p * 5, e.color);
      }
    }
  }

  function tick(dt) {
    if (!W) return;
    time += dt;
    angle = (angle + dt * (0.8 + Math.pow(charge, 1.5) * 14)) % TAU;
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].t += dt;
      if (effects[i].t >= effects[i].life) effects.splice(i, 1);
    }
    if (getQuality() === 'low') {
      owed += dt;
      if (owed < 0.03) return;
      owed = 0;
    }
    const { cx, cy, R } = geometry();
    drawBack(cx, cy, R);
    drawRing(cx, cy, R);
    drawChamber(cx, cy, R);
    drawParticles(cx, cy, R);
    drawEffects(cx, cy, R);
  }

  return {
    resize,
    tick,
    setCharge(c) { charge = Math.max(0, Math.min(1, c)); },
    setStream(on) { stream = !!on; },
    effect(kind, color = col.blue, life = 0.5) { effects.push({ kind, color, t: 0, life }); },
    colors: col,
  };
}
