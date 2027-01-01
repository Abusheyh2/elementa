// Shared render quality + adaptive resolution for every WebGL view.
//
//   getQuality()            -> 'auto' | 'low' | 'high'   (persisted as localStorage 'elementa.quality')
//   setQuality(v)           change it; live views follow immediately (anti-aliasing at next screen mount)
//   onQuality(fn)           fn(v) on change; returns unsubscribe
//
//   const q = createAdaptive(renderer);
//   in the rAF loop, every tick:  if (q.frame(now, somethingChanged)) renderer.render(scene, camera);
//   q.dispose() with the view.
//
// high: full resolution (devicePixelRatio, at most 1.5). All views draw at most 60 times a second, see frames.js.
// auto: starts at high and lowers the resolution only while frames are slow.
// low:  starts at 65% resolution and draws at most 30 times a second.
// A view that stops moving is redrawn once at full resolution.
// Only the drawing buffer shrinks: callers must give the canvas a CSS size (setSize does).

const KEY = 'elementa.quality';
const MODES = ['auto', 'low', 'high'];
const SCALES = [1, 0.8, 0.65, 0.5, 0.4];
const RANGE = { high: [0, 0], auto: [0, 4], low: [2, 4] };
const SLOW_MS = 25;       // mean frame time above this: lower the resolution
const FAST_MS = 18;       // below this there may be room to raise it again
const LOW_FPS_MS = 1000 / 30;

let quality = 'auto';
try { const v = localStorage.getItem(KEY); if (MODES.includes(v)) quality = v; } catch (_) { /* storage unavailable */ }
const subs = new Set();

export const getQuality = () => quality;
export function setQuality(v) {
  if (!MODES.includes(v) || v === quality) return;
  quality = v;
  try { localStorage.setItem(KEY, v); } catch (_) { /* storage unavailable */ }
  subs.forEach((fn) => fn(v));
}
export function onQuality(fn) { subs.add(fn); return () => subs.delete(fn); }
/** Anti-aliasing is fixed when a WebGL context is created. */
export const wantsAntialias = () => quality !== 'low';

export function createAdaptive(renderer, { maxRatio = 1.5 } = {}) {
  const canvas = renderer.domElement;
  let ownRendering = null;   // the canvas's own image-rendering while ours replaces it
  let level = 0, forced = false, still = false;
  let prevNow = 0, lastDraw = -Infinity;
  let sum = 0, n = 0, skip = 0;
  let good = 0, needGood, raisedAt, trial, holdUntil, holdMs;

  function resize(l) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio) * SCALES[l]);
    if (l) {
      ownRendering ??= canvas.style.imageRendering;
      canvas.style.imageRendering = 'pixelated';
    } else if (ownRendering !== null) {
      canvas.style.imageRendering = ownRendering;
      ownRendering = null;
    }
  }
  function apply(next) {
    level = next; still = false;
    sum = 0; n = 0; skip = 8;     // ignore the frames right after a change
    resize(level);
    forced = true;                // resizing cleared the canvas
  }

  function decide(mean, now) {
    const [min, max] = RANGE[quality];
    if (mean > SLOW_MS) {
      good = 0;
      // a raise that did not hold: back off, and wait longer before trying again
      if (now - raisedAt < 10000) { raisedAt = -Infinity; needGood *= 3; apply(Math.min(max, level + 1)); return; }
      if (now < holdUntil || level >= max) return;
      // two drops without a gain mean resolution is not the bottleneck: undo them
      if (trial && mean > trial.mean * 0.92) {
        if (++trial.stalls >= 2) { const back = trial.level; trial = null; holdUntil = now + holdMs; holdMs *= 3; apply(back); return; }
      } else trial = { level, mean, stalls: 0 };
      apply(level + 1);
      return;
    }
    trial = null;
    if (mean < FAST_MS && level > min) {
      if (++good >= needGood) { good = 0; raisedAt = now; apply(level - 1); }
    } else good = 0;
  }

  function frame(now, dirty = true) {
    // The cost of a draw can surface a tick or two later, so time every tick shortly after one.
    // A view that is not drawing says nothing about speed.
    if (now - lastDraw < 250 && quality !== 'high') {
      const ms = now - prevNow;
      if (skip > 0) skip--;
      else if (ms < 250) {
        sum += ms; n++;
        if (n >= 20 || (n >= 6 && sum > 1000)) { const mean = sum / n; sum = 0; n = 0; decide(mean, now); }
      }
    }
    prevNow = now;
    if (dirty && still) { still = false; skip = 8; resize(level); forced = true; }
    if (!forced) {
      // nothing moves any more: one sharp picture costs a single frame
      if (!dirty && level && !still && now - lastDraw > 400) { still = true; resize(0); return true; }
      if (!dirty) return false;
      if (quality === 'low' && now - lastDraw < LOW_FPS_MS - 4) return false;
    }
    forced = false;
    lastDraw = now;
    return true;
  }

  function reset() {
    good = 0; needGood = 5; raisedAt = -Infinity; trial = null; holdUntil = 0; holdMs = 20000;
    apply(quality === 'low' ? RANGE.low[0] : 0);
  }
  reset();
  const off = onQuality(reset);

  return { frame, dispose: off, get scale() { return SCALES[level]; } };
}
