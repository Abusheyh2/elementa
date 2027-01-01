// Runs the powder world off the main thread. The page asks for a frame, the worker steps the world, paints it and
// hands the pixels back; when the page is hidden nobody asks, so nothing runs.
import { buildMaterials } from './materials.js';
import { createSim } from './sim.js';
import { createPainter } from './paint.js';
import { AC, ATM } from './air.js';
import { buildScene } from './scenes.js';
import { CHALLENGES } from './challenges.js';

let M, sim, paint, owed = 0, cost = 3, frames = 0, challenge = null, run = {}, over = null;
const undo = [], redo = [], pending = [];
const keep = () => { undo.push(sim.snapshot()); if (undo.length > 12) undo.shift(); redo.length = 0; };
const swap = (from, to) => { if (!from.length) return; to.push(sim.snapshot()); sim.restore(from.pop()); };
function open(name) { challenge = CHALLENGES.find((c) => c.id === name) || null; run = {}; over = null; if (challenge) challenge.setup(sim, M); else buildScene(sim, M, name); pending.length = 0; }

/** Brush along a line, so fast strokes have no gaps. */
function stroke({ tool, x0, y0, x1, y1, r, o }) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, r * 0.7)));
  for (let s = n === 1 ? 1 : 0; s <= n; s++) sim.brush(tool, x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, r, o);
}
const DO = {
  init(d) { M = buildMaterials(d.elements); sim = createSim(M, { seed: (Math.random() * 2 ** 31) | 1 }); paint = createPainter(M, sim); open(d.scene); },
  begin: keep, stroke, undo: () => swap(undo, redo), redo: () => swap(redo, undo),
  clear() { keep(); challenge = null; sim.clear(); }, fresh() { keep(); sim.freshAir(); }, scene(d) { keep(); open(d.name); },
  fill(d) { const n = sim.fill(d.x, d.y, d.mat, d.temp); self.postMessage({ type: 'filled', n }); },
  save(d) { self.postMessage({ type: 'saved', slot: d.slot, json: sim.save(), dots: sim.live }); },
  load(d) { keep(); challenge = null; let ok = false; try { ok = sim.load(d.json); } catch (_) { /* damaged save */ } self.postMessage({ type: 'loaded', ok }); },
  frame(d) {
    let steps = d.step ? 1 : 0;
    if (!d.paused) { owed = Math.min(owed + Math.min(0.1, d.dt) * 60 * d.speed, 6); steps = Math.min(Math.floor(owed + 0.1), Math.max(1, Math.floor(26 / cost))); owed -= steps; if (owed > 3) owed = 0; }   // the 0.1 evens out frames that come a hair early; never fall behind for good
    const t0 = performance.now();
    for (let i = 0; i < steps; i++) sim.step();
    if (steps) cost = cost * 0.9 + (performance.now() - t0) / steps * 0.1;
    const events = sim.drainEvents();
    if (challenge && !over) { const r = challenge.check(sim, run, events, M); if (r) { over = r; self.postMessage({ type: 'challenge', id: challenge.id, won: r === 'won', text: r === 'won' ? challenge.why : r }); } }
    const pixels = new Uint32Array(d.pixels), glow = d.glow ? new Uint8ClampedArray(d.glow) : null;
    const lit = paint(d.view, pixels, glow, Math.min(4, d.dt * 60));
    let probe = null;
    if (d.at) { const [x, y] = d.at, i = sim.at(x, y), a = ((y / AC) | 0) * sim.air.AW + ((x / AC) | 0); probe = { m: i < 0 ? 0 : sim.A.mat[i], t: i < 0 ? sim.air.t[a] : sim.A.temp[i], atm: 1 + sim.air.p[a] / ATM, high: sim.air.block[a] ? 0 : sim.air.p[a] - sim.air.mean, o: sim.air.oxygen(a) }; }
    const all = ++frames % 15 === 1 ? sim.air.totals() : null;
    self.postMessage({ type: 'frame', pixels: d.pixels, glow: d.glow, lit, events, probe, stats: { dots: sim.live, ms: cost }, all, can: [undo.length, redo.length] }, d.glow ? [d.pixels, d.glow] : [d.pixels]);
  },
};
self.onmessage = (e) => DO[e.data.type]?.(e.data);
