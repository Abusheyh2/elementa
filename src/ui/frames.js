// One clock for every animated view: 60 frames a second at most, however fast the monitor or the computer is.
//
//   import { nextFrame, cancelFrame } from '.../ui/frames.js';
//   nextFrame(fn) and cancelFrame(id) work like requestAnimationFrame and cancelAnimationFrame. Use them instead.
//
// It follows the refresh of the screen and leaves out the frames that are too many: on a 144 Hz monitor it runs on every
// second or third refresh, on a 60 Hz monitor on every one. A plain timer would drift against the screen and stutter.
// In a hidden tab the browser stops refreshing, so nothing runs.
export const FPS = 60;
const STEP = 1000 / FPS;
const EARLY = 3;            // ms a frame may come before its time: refreshes are never perfectly even
const SLOW_SCREEN = 15;     // refreshes this far apart are all used, so a 60.3 Hz monitor never skips one

let waiting = new Map(), running = null, asked = false, ids = 0, due = 0, seen = -Infinity;

function refresh(now) {
  const gap = now - seen; seen = now; asked = false;
  if (gap < SLOW_SCREEN && now < due - EARLY) { ask(); return; }
  due = Math.max(now, Math.min(due + STEP, now + STEP + EARLY));     // keep to the schedule after a late frame, but never rush to catch up
  running = waiting; waiting = new Map();
  for (const [id, fn] of running) { if (!running.has(id)) continue; try { fn(now); } catch (e) { (globalThis.reportError || console.error)(e); } }   // one broken view must not stop the others
  running = null;
}
function ask() { if (!asked && waiting.size) { asked = true; requestAnimationFrame(refresh); } }

export function nextFrame(fn) { waiting.set(++ids, fn); ask(); return ids; }
export function cancelFrame(id) { waiting.delete(id); running?.delete(id); }
