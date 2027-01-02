// Runs the powder world off the main thread. The page asks for a frame, the worker steps the world and draws it: on the graphics
// card if there is one, straight to the canvas of the page. When the page is hidden nobody asks, so nothing runs.
import { buildMaterials } from './materials.js';
import { createSim, loadEngine, W, H } from './sim.js';
import { createPainter } from './paint.js';
import { createGpu } from './gpu.js';
import { AC, ATM } from './air.js';
import { buildScene } from './scenes.js';
import { CHALLENGES } from './challenges.js';

let M, sim, draw, owed = 0, cost = 3, frames = 0, challenge = null, run = {}, over = null;
const undo = [], redo = [], pending = [];
const copy = () => ({ world: sim.snapshot(), challenge });
const keep = () => { undo.push(copy()); if (undo.length > 12) undo.shift(); redo.length = 0; };
const swap = (from, to) => { if (!from.length) return; to.push(copy()); const s = from.pop(); sim.restore(s.world); if (challenge && s.challenge !== challenge) { challenge = null; self.postMessage({ type: 'left' }); } };      // undone to before the challenge
function open(name) { challenge = CHALLENGES.find((c) => c.id === name) || null; run = {}; over = null; if (challenge) challenge.setup(sim, M); else buildScene(sim, M, name); pending.length = 0; }

/** Brush along a line, so fast strokes have no gaps. */
function stroke({ tool, x0, y0, x1, y1, r, o }) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, r * 0.7)));
  const from = n === 1 ? 1 : 0; if (o.seconds) o.seconds /= n + 1 - from;
  for (let s = from; s <= n; s++) sim.brush(tool, x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, r, o);
}
/** Without a graphics card: paint with the processor, into the canvas or, where a worker has no canvas (old Safari), into pixels for the page. */
function drawSlowly(canvas) {
  const paint = createPainter(M, sim), pixels = new Uint32Array(W * H), glow = new Uint8ClampedArray(sim.air.N * 4);
  if (!canvas) return (view, _, k60) => { paint(view, pixels, null, k60); const copy = pixels.slice().buffer; self.postMessage({ type: 'pixels', pixels: copy }, [copy]); };
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d', { alpha: false }), image = new ImageData(new Uint8ClampedArray(pixels.buffer), W, H), small = new OffscreenCanvas(sim.air.AW, sim.air.AH), sg = small.getContext('2d'), light = new ImageData(glow, sim.air.AW, sim.air.AH);
  return (view, shine, k60) => {
    const lit = paint(view, pixels, shine && view === 'normal' ? glow : null, k60); g.putImageData(image, 0, 0);
    if (lit) { sg.putImageData(light, 0, 0); g.globalCompositeOperation = 'screen'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  };
}
let canvas = null, onGpu = false;
const DO = {
  async init(d) {
    await loadEngine(); M = buildMaterials(d.elements); sim = createSim(M, { seed: (Math.random() * 2 ** 31) | 1 }); canvas = d.canvas;
    try { draw = canvas && createGpu(canvas, M, sim, { anyway: d.anyGpu }); } catch (e) { console.warn('[sandbox] no GPU drawing:', e.message); }
    onGpu = !!draw; draw ||= drawSlowly(canvas); open(d.scene); if (d.world) sim.load(d.world); self.postMessage({ type: 'ready', gpu: onGpu });
  },
  size(d) { if (onGpu && (canvas.width !== d.w || canvas.height !== d.h)) { canvas.width = d.w; canvas.height = d.h; } },
  begin: keep, stroke, undo: () => swap(undo, redo), redo: () => swap(redo, undo),
  clear() { keep(); challenge = null; sim.clear(); }, fresh() { keep(); sim.freshAir(); }, scene(d) { keep(); open(d.name); },
  fill(d) { const n = sim.fill(d.x, d.y, d.mat, d.temp); self.postMessage({ type: 'filled', n }); },
  save(d) { self.postMessage({ type: 'saved', slot: d.slot, json: sim.save(), dots: sim.live }); },
  keep() { self.postMessage({ type: 'kept', json: sim.save() }); },
  load(d) { keep(); challenge = null; let ok = false; try { ok = sim.load(d.json); } catch (_) { /* damaged save */ } self.postMessage({ type: 'loaded', ok }); },
  frame(d) {
    let steps = d.step ? 1 : 0;
    if (!d.paused) { owed = Math.min(owed + Math.min(0.1, d.dt) * 60 * d.speed, 6); steps = Math.min(Math.floor(owed + 0.1), Math.max(1, Math.floor(26 / cost))); owed -= steps; if (owed > 3) owed = 0; }   // the 0.1 evens out frames that come a hair early; never fall behind for good
    const t0 = performance.now();
    for (let i = 0; i < steps; i++) sim.step();
    if (steps) cost = cost * 0.9 + (performance.now() - t0) / steps * 0.1;
    const events = sim.drainEvents();
    if (challenge && !over) { const r = challenge.check(sim, run, events, M); if (r) { over = r; self.postMessage({ type: 'challenge', id: challenge.id, won: r === 'won', text: r === 'won' ? challenge.why : r }); } }
    draw(d.view, d.glow, Math.min(4, d.dt * 60));
    let probe = null;
    if (d.at) { const [x, y] = d.at, i = sim.at(x, y), a = ((y / AC) | 0) * sim.air.AW + ((x / AC) | 0); probe = { m: i < 0 ? 0 : sim.A.mat[i], t: i < 0 ? sim.air.t[a] : sim.A.temp[i], atm: 1 + sim.air.p[a] / ATM, high: sim.air.block[a] ? 0 : sim.air.p[a] - sim.air.mean, o: sim.air.oxygen(a) }; }
    const all = ++frames % 15 === 1 ? sim.air.totals() : null;
    self.postMessage({ type: 'frame', events, probe, stats: { dots: sim.live, ms: cost }, all, can: [undo.length, redo.length] });
  },
};
const obey = (d) => { try { DO[d.type]?.(d); } catch (e) { self.postMessage({ type: 'failed', why: e.stack }); } };      // or the page would wait for an answer forever
// Loading the engine takes a moment: what the page asks meanwhile waits in line.
let line = [];
self.onmessage = async ({ data: d }) => {
  if (!line) { obey(d); return; }
  if (d.type !== 'init') { line.push(d); return; }
  try { await DO.init(d); } catch (e) { self.postMessage({ type: 'failed', why: e.message }); return; }
  const late = line; line = null; late.forEach(obey);
};
