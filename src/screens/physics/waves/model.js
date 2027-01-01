// Waves on water in a tank: 320 x 180 points, 1 cm apart. Pure, no DOM.
// Long waves on water of depth d run at sqrt(g·d): 62 cm/s over 4 cm of water, 31 cm/s over 1 cm.
// The equation is u_tt = div(c² grad u). Walls send waves back, the rim of the tank swallows them.
export const W = 320, H = 180, N = W * H;
export const DEEP = 62.6, SHALLOW = 31.3;         // cm/s
export const H_STEP = 1 / 120;                    // s; waves may not cross more than 0.7 points per step
const RIM = 30;

export function createTank() {
  const u = new Float32Array(N), old = new Float32Array(N), next = new Float32Array(N), wall = new Uint8Array(N), low = new Uint8Array(N), keep = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.min(x, y, W - 1 - x, H - 1 - y), f = Math.max(0, 1 - d / RIM); keep[y * W + x] = 1 - 0.0006 - 0.03 * f ** 1.5; }
  return { u, old, next, wall, low, keep, t: 0, sources: [], ear: null };
}
/** A source: f in Hz, a = height, vx, vy = its own speed in cm/s, line = half length of a straight wave maker (0 = a point). */
export const source = (x, y, o = {}) => ({ x, y, f: 3, a: 1, phase: 0, vx: 0, vy: 0, line: 0, on: true, turns: 0, ...o });
const at = (x, y) => Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)));

/** How strongly each point pulls on its right and lower neighbour: (c·h)², and nothing through walls. Rebuilt after every change of walls or depth. */
function couple(k) {
  const { wall, low } = k, D = (DEEP * H_STEP) ** 2, S = (SHALLOW * H_STEP) ** 2, of = (i, j) => (wall[i] || wall[j] ? 0 : low[i] + low[j] === 0 ? D : low[i] + low[j] === 2 ? S : (D + S) / 2);
  k.right = new Float32Array(N); k.down = new Float32Array(N); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (x < W - 1) k.right[i] = of(i, i + 1); if (y < H - 1) k.down[i] = of(i, i + W); }
}
export function step(k) {
  const { u, old, next, keep, wall } = k, h = H_STEP; if (!k.right) couple(k); const { right, down } = k;
  for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, end = i + W - 2; i < end; i++) {
    const a = u[i]; next[i] = a + (a - old[i]) * keep[i] + right[i] * (u[i + 1] - a) + right[i - 1] * (u[i - 1] - a) + down[i] * (u[i + W] - a) + down[i - W] * (u[i - W] - a);
  }
  // open edge (Mur): the outermost points repeat what just arrived next to them, so a wave walks out as if the water went on
  const E = (DEEP * h - 1) / (DEEP * h + 1), edge = (o, n) => { next[o] = wall[o] ? 0 : u[n] + E * (next[n] - u[o]); };
  for (let y = 1; y < H - 1; y++) { edge(y * W, y * W + 1); edge(y * W + W - 1, y * W + W - 2); } for (let x = 0; x < W; x++) { edge(x, x + W); edge((H - 1) * W + x, (H - 2) * W + x); }
  k.t += h;
  for (const s of k.sources) {
    s.x += s.vx * h; s.y += s.vy * h;
    if (s.vx || s.vy) { if (s.x < 30 || s.x > W - 30) { s.vx = s.x < 30 ? Math.abs(s.vx) : -Math.abs(s.vx); } if (s.y < 30 || s.y > H - 30) s.vy = s.y < 30 ? Math.abs(s.vy) : -Math.abs(s.vy); }
    if (!s.on) continue; s.turns += s.f * h; const warm = Math.min(1, s.turns), v = s.a * warm * Math.sin(2 * Math.PI * (s.turns + s.phase));
    if (s.line) for (let q = -s.line; q <= s.line; q++) { const i = at(s.x, s.y + q); if (!wall[i]) next[i] += v * 0.28 * Math.min(1, (s.line - Math.abs(q)) / 12 + 0.05) * (s.f / 3); }
    else for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = at(s.x + a, s.y + b), w = Math.exp(-(a * a + b * b) / 2); if (!wall[i]) next[i] += v * 0.11 * w * (s.f / 3); }
  }
  k.old = u; k.u = next; k.next = old;
  if (k.ear) listen(k, k.ear);
}
/** A drop falls in. */
export function tap(k, x, y, a = 1.6) { for (let b = -7; b <= 7; b++) for (let c = -7; c <= 7; c++) { const i = at(x + c, y + b); if (!k.wall[i] && x + c >= 0 && x + c < W && y + b >= 0 && y + b < H) { const q = a * Math.exp(-(b * b + c * c) / 9); k.u[i] += q; k.old[i] += q; } } }
/** Draw with a round brush: what = 'wall' | 'low' | 'clear'. Returns how many points changed. */
export function paint(k, x0, y0, x1, y1, r, what) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); let changed = 0; k.right = null;
  for (let q = 0; q <= n; q++) { const cx = Math.round(x0 + (x1 - x0) * q / n), cy = Math.round(y0 + (y1 - y0) * q / n);
    for (let b = -Math.ceil(r); b <= r; b++) for (let a = -Math.ceil(r); a <= r; a++) { if (a * a + b * b > r * r + 0.5) continue; const x = cx + a, y = cy + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = y * W + x, w = what === 'wall' ? 1 : 0, l = what === 'low' ? 1 : 0; if (k.wall[i] === w && k.low[i] === l) continue; changed++; k.wall[i] = w; k.low[i] = l; if (w) k.u[i] = k.old[i] = k.next[i] = 0; } }
  return changed;
}

// ---------------------------------------------------------------- the ear: what arrives at one place
export const ear = (x, y) => ({ x, y, wave: [], rise: [], last: 0, loud: 0, peak: 0, f: 0, since: 0 });
function listen(k, e) {
  const v = k.u[at(e.x, e.y)]; e.since += H_STEP; e.wave.push(v); if (e.wave.length > 480) e.wave.shift();
  if (e.last < 0 && v >= 0) { e.rise.push(k.t - H_STEP * (v / (v - e.last || 1))); if (e.rise.length > 5) e.rise.shift(); } e.last = v;
  e.peak = Math.max(Math.abs(v), e.peak * 0.985); e.loud = 0; const n = Math.min(e.wave.length, 180); for (let q = e.wave.length - n; q < e.wave.length; q++) e.loud += e.wave[q] ** 2; e.loud = Math.sqrt(2 * e.loud / (n || 1));      // the height of an even wave as strong as this
  const r = e.rise; e.f = e.loud > 0.015 && r.length > 2 && k.t - r[r.length - 1] < 1.5 ? (r.length - 1) / (r[r.length - 1] - r[0]) : 0;
}
/** Move the ear and forget what it heard. */
export function moveEar(k, x, y) { k.ear = ear(Math.max(3, Math.min(W - 4, x)), Math.max(3, Math.min(H - 4, y))); }

// ---------------------------------------------------------------- tanks
const bar = (k, x0, y0, x1, y1, what = 'wall') => { k.right = null; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (i >= 0 && i < N && x >= 0 && x < W) { k.wall[i] = what === 'wall' ? 1 : 0; k.low[i] = what === 'low' ? 1 : 0; } } };
const slits = (k, x, gaps) => { bar(k, x, 0, x + 3, H - 1); for (const [y, half] of gaps) for (let b = y - half; b <= y + half; b++) for (let a = x; a <= x + 3; a++) k.wall[b * W + a] = 0; };
export const SCENES = [
  { id: 'two', name: 'Two sources', note: 'Where waves meet, they add up or cancel', make() { const k = createTank(); k.sources = [source(110, 68), source(110, 112)]; k.ear = ear(230, 90); return k; } },
  { id: 'still', name: 'Still water', note: 'Tap it, or build something', make() { const k = createTank(); k.ear = ear(230, 90); return k; } },
  { id: 'gap', name: 'A narrow gap', note: 'Waves bend around corners', make() { const k = createTank(); slits(k, 130, [[90, 6]]); k.sources = [source(32, 90, { line: 66 })]; k.ear = ear(220, 40); return k; } },
  { id: 'slits', name: 'Two gaps', note: 'The experiment that proved light is a wave', make() { const k = createTank(); slits(k, 110, [[70, 4], [110, 4]]); k.sources = [source(32, 90, { line: 66, f: 4 })]; k.ear = ear(250, 90); return k; } },
  { id: 'boat', name: 'Passing boat', note: 'Listen as it comes and goes: the Doppler effect', make() { const k = createTank(); k.sources = [source(40, 110, { vx: 25, f: 3.5 })]; k.ear = ear(190, 80); return k; } },
  { id: 'lens', name: 'Water lens', note: 'A shallow patch bends waves to one point', make() { const k = createTank(); lens(k, 120, 90); k.sources = [source(32, 90, { line: 66, f: 4 })]; k.ear = ear(205, 90); return k; } },
  { id: 'dish', name: 'Curved mirror', note: 'Like a satellite dish', make() { const k = createTank(); for (let y = 30; y <= 150; y++) { const x = Math.round(270 - (y - 90) ** 2 / 190); bar(k, x, y, x + 4, y); } k.sources = [source(32, 90, { line: 62, f: 4 })]; k.ear = ear(222, 90); return k; } },
  { id: 'box', name: 'Closed box', note: 'Find the beats where the whole box swings', make() { const k = createTank(); bar(k, 90, 40, 230, 43); bar(k, 90, 137, 230, 140); bar(k, 90, 40, 93, 140); bar(k, 227, 40, 230, 140); k.sources = [source(160, 90, { f: 1.9, a: 0.5 })]; k.ear = ear(110, 60); return k; } },
];
export function lens(k, cx, cy, half = 42, thick = 6) { for (let y = cy - half; y <= cy + half; y++) { const t = Math.round(thick * (1 - ((y - cy) / half) ** 2)); bar(k, cx - t, y, cx + t, y, 'low'); } }
export const scene = (id) => (SCENES.find((s) => s.id === id) || SCENES[0]).make();
/** How high a wave with straight fronts is on average between two columns. */
export function height(k, x0, x1, y0, y1) { let m = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { m += k.u[y * W + x] ** 2; n++; } return Math.sqrt(2 * m / n); }
