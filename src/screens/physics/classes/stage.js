// The stage of the animated classes: a 1600 x 900 board with calm shapes, arrows, graphs and typeset formulas. Every picture is a pure
// function of time, so a class can be paused, scrubbed and tested. The context can be a real canvas or the recorder of classes.test.mjs.
import { LINES } from './voice/lines.js';

export const W = 1600, H = 900;
export const C = { bg: '#0c1124', ink: '#eceffc', dim: '#8a93c4', bar: '#3b4075', edge: '#6a72b4', orange: '#ff8c66', blue: '#7fb2ff', yellow: '#ffd166', green: '#74dba8', purple: '#bb9dff', red: '#ff6b7d' };
const clamp = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => { const t = clamp(v); return t * t * t * (t * (6 * t - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t;
/** A color between two '#rrggbb' colors. */
export const tint = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(t))).toString(16).padStart(2, '0')).join('')}`;

// ---------------------------------------------------------------- time
/** Seconds of a beat: as long as the recorded voice needs, and at least b.secs. */
export const length = (b) => Math.max(b.secs || 0, (LINES[b.say]?.[1] ?? b.say.split(' ').length / 2.45) + 0.7);
/** The clock that a class draws with. durs: seconds of every beat, t: time since the start. */
export function clock(durs, t) {
  const at = [0]; for (const d of durs) at.push(at.at(-1) + d); let b = 0; while (b < durs.length - 1 && t >= at[b + 1] - 1e-9) b++;
  const since = (i) => t - (at[i] ?? 1e9); return { t, b, local: t - at[b], since,
    /** How far something got that moves with speed rates[i] during beat i. */ gone: (rates) => rates.reduce((a, v, i) => a + v * Math.max(0, Math.min(durs[i], since(i))), 0),
    /** 0 to 1, softly, from the start of beat i. */ p: (i, secs = 1, wait = 0) => ease((since(i) - wait) / secs),
    /** Visible from beat i until beat j. */ on: (i, j = 99, wait = 0) => ease((since(i) - wait) / 0.7) * (1 - ease(since(j) / 0.5)) };
}

// ---------------------------------------------------------------- formulas: letters in italics, \frac{}{}, \sqrt{}, ^{}, _{}, \text{}, \c{color}{}
function parse(src) {
  let i = 0; const group = () => { if (src[i] !== '{') return [{ k: 'ch', s: src[i++] }]; i++; const g = list('}'); i++; return g; };
  const list = (end) => {
    const out = []; while (i < src.length && src[i] !== end) {
      if (src[i] === '\\') { const m = /^\\([a-z]+)/.exec(src.slice(i)); i += m[0].length; if (m[1] === 'frac') out.push({ k: 'frac', a: group(), b: group() }); else if (m[1] === 'sqrt') out.push({ k: 'sqrt', a: group() }); else if (m[1] === 'text') { const j = src.indexOf('}', i); out.push({ k: 'text', s: src.slice(i + 1, j) }); i = j + 1; } else if (m[1] === 'c') { const j = src.indexOf('}', i), color = src.slice(i + 1, j); i = j + 1; out.push({ k: 'color', color, a: group() }); } else throw new Error(`formula: ${m[1]}`); continue; }
      if (src[i] === '^' || src[i] === '_') { const k = src[i++]; out.push({ k, a: group() }); continue; } out.push({ k: 'ch', s: src[i++] });
    } return out;
  }; return list();
}
const parsed = new Map(), MAIN = 'ClassMain, "Latin Modern Roman", Georgia, serif', MATH = 'ClassMath, "Latin Modern Math", Georgia, serif';

export function stage(g) {
  const S = { C, W, H }, ink = (o, a = 1) => { g.globalAlpha = clamp((o.a ?? 1) * a); return g.globalAlpha > 0.003; };
  S.clear = () => { g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H); };
  /** A line through points; p = how much of it is drawn already. */
  S.path = (pts, o = {}) => {
    if (!ink(o) || pts.length < 2) return; let end = pts; if (o.p !== undefined && o.p < 1) { let all = 0; const L = pts.map((q, i) => (all += i ? Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0)), to = all * clamp(o.p); if (to <= 0) return; const n = L.findIndex((v) => v >= to), f = (to - L[n - 1]) / (L[n] - L[n - 1] || 1); end = [...pts.slice(0, n), [mix(pts[n - 1][0], pts[n][0], f), mix(pts[n - 1][1], pts[n][1], f)]]; }
    g.lineJoin = g.lineCap = 'round'; g.setLineDash(o.dash || []); g.beginPath(); end.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (o.fill) { g.closePath(); g.fillStyle = o.fill; g.globalAlpha *= o.fa ?? 1; g.fill(); ink(o); } if (o.w !== 0) { g.strokeStyle = o.color || C.ink; g.lineWidth = o.w || 4; g.stroke(); } g.setLineDash([]);
  };
  S.line = (x0, y0, x1, y1, o) => S.path([[x0, y0], [x1, y1]], o);
  S.circle = (x, y, r, o = {}) => { if (!ink(o) || r <= 0) return; g.setLineDash(o.dash || []); g.beginPath(); g.arc(x, y, r, o.from ?? 0, o.to ?? 7, !!o.back); if (o.fill) { g.fillStyle = o.fill; g.globalAlpha *= o.fa ?? 1; g.fill(); ink(o); } if (o.color) { g.strokeStyle = o.color; g.lineWidth = o.w || 4; g.stroke(); } g.setLineDash([]); };
  S.rect = (x, y, w, h, o = {}) => { if (!ink(o)) return; if (o.fill) { g.fillStyle = o.fill; g.globalAlpha *= o.fa ?? 1; g.fillRect(x, y, w, h); ink(o); } if (o.color) { g.strokeStyle = o.color; g.lineWidth = o.w || 3; g.strokeRect(x, y, w, h); } };
  /** An arrow. With p it grows from its start. */
  S.arrow = (x0, y0, x1, y1, o = {}) => { const p = clamp(o.p ?? 1), l = Math.hypot(x1 - x0, y1 - y0) * p; if (l < 3 || !ink(o)) return; const a = Math.atan2(y1 - y0, x1 - x0), w = o.w || 7, h = Math.min(l * 0.6, w * 3.4), X = x0 + Math.cos(a) * l, Y = y0 + Math.sin(a) * l; S.line(x0, y0, X - Math.cos(a) * h * 0.9, Y - Math.sin(a) * h * 0.9, { ...o, p: 1, w }); ink(o); g.fillStyle = o.color || C.ink; g.beginPath(); g.moveTo(X, Y); for (const s of [1, -1]) g.lineTo(X - Math.cos(a) * h - s * Math.sin(a) * h * 0.5, Y - Math.sin(a) * h + s * Math.cos(a) * h * 0.5); g.closePath(); g.fill(); };
  S.ground = (x0, x1, y, o = {}) => { S.line(x0, y, x1, y, { color: C.edge, w: 4, ...o }); for (let x = x0 + 14; x < x1; x += 30) S.line(x, y + 4, x - 12, y + 16, { color: C.edge, w: 2, ...o, p: 1 }); };
  /** Words. p: they appear from left to right. */
  S.text = (s, x, y, o = {}) => { if (!ink(o)) return; const size = o.size || 36; g.font = `${size}px ${MAIN}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const w = g.measureText(s).width, X = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2; g.fillStyle = o.color || C.ink; g.fillText(o.p === undefined ? s : s.slice(0, Math.ceil(s.length * clamp(o.p))), X, y); S.saw?.(s, X, y - size * 0.75, w, size, g.globalAlpha); };
  // boxes of a formula: { w, up, down, draw(x, y, size, color) }
  const row = (nodes, size) => {
    const items = []; let w = 0, up = size * 0.7, down = size * 0.2; for (const n of nodes) {
      let it; if (n.k === 'ch' || n.k === 'text') { const letter = n.k === 'ch' && /[A-Za-zα-ωϕ]/.test(n.s), font = `${size}px ${letter ? MATH : MAIN}`, pad = n.k === 'ch' && /[=+−≥≤≈→<>]/.test(n.s) ? size * 0.24 : n.k === 'ch' && n.s === '·' ? size * 0.1 : 0; g.font = font; const cw = g.measureText(n.s).width; it = { w: cw + 2 * pad, up: size * 0.7, down: size * 0.2, draw: (x, y, color) => { g.font = font; g.fillStyle = color; g.fillText(n.s, x + pad, y); } }; }
      else if (n.k === 'color') { const r = row(n.a, size); it = { ...r, draw: (x, y) => r.draw(x, y, C[n.color]) }; }
      else if (n.k === '^' || n.k === '_') { const r = row(n.a, size * 0.68), dy = n.k === '^' ? -size * 0.4 : size * 0.2; it = { w: r.w + size * 0.04, up: r.up - dy, down: r.down + dy, draw: (x, y, color) => r.draw(x + size * 0.02, y + dy, color) }; }
      else if (n.k === 'sqrt') { const r = row(n.a, size), sw = size * 0.55; it = { w: r.w + sw + size * 0.1, up: r.up + size * 0.16, down: r.down, draw: (x, y, color) => { const t = y - r.up - size * 0.1; g.strokeStyle = color; g.lineWidth = size * 0.05; g.beginPath(); g.moveTo(x + size * 0.06, y - size * 0.24); g.lineTo(x + size * 0.18, y - size * 0.3); g.lineTo(x + size * 0.34, y + r.down * 0.8); g.lineTo(x + sw - size * 0.02, t); g.lineTo(x + sw + r.w + size * 0.06, t); g.stroke(); r.draw(x + sw, y, color); } }; }
      else { const a = row(n.a, size * 0.84), b = row(n.b, size * 0.84), fw = Math.max(a.w, b.w) + size * 0.24, mid = size * 0.26; it = { w: fw + size * 0.16, up: mid + a.up + a.down + size * 0.16, down: b.up + b.down + size * 0.16 - mid, draw: (x, y, color) => { a.draw(x + size * 0.08 + (fw - a.w) / 2, y - mid - a.down - size * 0.1, color); b.draw(x + size * 0.08 + (fw - b.w) / 2, y - mid + b.up + size * 0.12, color); g.fillStyle = color; g.fillRect(x + size * 0.08, y - mid - size * 0.02, fw, size * 0.045); } }; }
      items.push([w, it]); w += it.w; up = Math.max(up, it.up); down = Math.max(down, it.down);
    } return { w, up, down, draw: (x, y, color) => { for (const [dx, it] of items) it.draw(x + dx, y, color); } };
  };
  /** A formula. p: written from left to right. */
  S.tex = (src, x, y, o = {}) => {
    if (!ink(o)) return; const size = o.size || 52; if (!parsed.has(src)) parsed.set(src, parse(src)); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const r = row(parsed.get(src), size), X = o.align === 'left' ? x : o.align === 'right' ? x - r.w : x - r.w / 2, p = clamp(o.p ?? 1); S.saw?.(src, X, y - r.up, r.w, r.up + r.down, g.globalAlpha);
    if (o.box) { g.globalAlpha *= p; S.rect(X - 26, y - r.up - 20, r.w + 52, r.up + r.down + 40, { color: o.box, w: 3, a: (o.a ?? 1) * p }); ink(o); } g.save(); if (p < 1) { g.beginPath(); g.rect(X - 4, y - r.up - 10, (r.w + 8) * p, r.up + r.down + 20); g.clip(); } r.draw(X, y, o.color || C.ink); g.restore();
  };
  /** Axes with names; returns [x, y] functions for values. */
  S.axes = ({ x, y, w, h, sx, sy, nx, ny, a = 1, p = 1, ticks }) => { S.arrow(x, y, x + w + 34, y, { color: C.dim, w: 3, a, p }); S.arrow(x, y, x, y - h - 34, { color: C.dim, w: 3, a, p }); if (nx) S.text(nx, x + w + 48, y + 9, { size: 30, color: C.dim, a: a * p, align: 'left' }); if (ny) S.text(ny, x + 20, y - h - 22, { size: 30, color: C.dim, a: a * p, align: 'left' }); const X = (v) => x + v * sx, Y = (v) => y - v * sy; for (const [v, t] of ticks?.x || []) { S.line(X(v), y - 6, X(v), y + 6, { color: C.dim, w: 3, a: a * p }); S.text(t, X(v), y + 38, { size: 26, color: C.dim, a: a * p }); } for (const [v, t] of ticks?.y || []) { S.line(x - 6, Y(v), x + 6, Y(v), { color: C.dim, w: 3, a: a * p }); S.text(t, x - 14, Y(v) + 9, { size: 26, color: C.dim, a: a * p, align: 'right' }); } return [X, Y]; };
  return S;
}
/** Where a bead without friction is on a curve y = f(x): a function of time that runs there and back. f in meters, g in m/s². */
export function bead(f, x0, x1, g, steps = 1500) {
  const top = f(x0), T = [0], X = [x0], d = (x1 - x0) / steps; let t = 0; for (let i = 0; i < steps; i++) { const x = x0 + d * i, a = f(x), b = f(x + d), v0 = Math.sqrt(Math.max(0, 2 * g * (top - a))), v1 = Math.sqrt(Math.max(0, 2 * g * (top - b))); t += 2 * Math.hypot(d, b - a) / Math.max(1e-3, v0 + v1); T.push(t); X.push(x + d); }
  return Object.assign((s) => { const q = ((s % (2 * t)) + 2 * t) % (2 * t), u = q > t ? 2 * t - q : q; let lo = 0, hi = steps; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= u) lo = m; else hi = m; } return mix(X[lo], X[hi], (u - T[lo]) / (T[hi] - T[lo] || 1)); }, { time: t });
}
