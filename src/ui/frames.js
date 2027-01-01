// One clock for every animated view, with a limit on the frames per second.
//
//   import { nextFrame, cancelFrame } from '.../ui/frames.js';
//   nextFrame(fn) and cancelFrame(id) work like requestAnimationFrame and cancelAnimationFrame. Use them instead.
//
// It follows the refresh of the screen and leaves out the frames that are too many: at 60 fps on a 144 Hz monitor it runs on
// every second or third refresh, on a 60 Hz monitor on every one. A plain timer would drift against the screen and stutter.
// In a hidden tab the browser stops refreshing, so nothing runs.
//
// The limit comes from the speed menu through quality.js: 24, 60, or Infinity for everything the monitor can show.
// So frames are 7 to 42 ms apart: move things by the time that passed, never by a fixed amount per frame.
const EARLY = 3;            // ms a frame may come before its time: refreshes are never perfectly even
let step = 1000 / 60;

export const setFrameLimit = (fps) => { step = 1000 / fps; due = 0; };
/** Time between two frames at the current limit, in ms (0 = no limit). */
export const frameStep = () => step;

let waiting = new Map(), running = null, asked = false, ids = 0, due = 0, seen = -Infinity;

function refresh(now) {
  const gap = now - seen; seen = now; asked = false;
  if (gap < step * 0.9 && now < due - EARLY) { ask(); return; }        // a 60.3 Hz screen counts as 60 and never skips one
  due = Math.max(now, Math.min(due + step, now + step + EARLY));     // keep to the schedule after a late frame, but never rush to catch up
  running = waiting; waiting = new Map();
  for (const [id, fn] of running) { if (!running.has(id)) continue; try { fn(now); } catch (e) { (globalThis.reportError || console.error)(e); } }   // one broken view must not stop the others
  running = null;
}
function ask() { if (!asked && waiting.size) { asked = true; requestAnimationFrame(refresh); } }

export function nextFrame(fn) { waiting.set(++ids, fn); ask(); return ids; }
export function cancelFrame(id) { waiting.delete(id); running?.delete(id); }

/** How often the screen really refreshes, in Hz. Takes a fifth of a second. */
export function measureScreen() {
  return new Promise((done) => {
    const gaps = []; let last = 0;
    const tick = (now) => {
      if (last) gaps.push(now - last); last = now;
      if (gaps.length < 30) { requestAnimationFrame(tick); return; }
      gaps.sort((a, b) => a - b); const hz = 1000 / gaps[15], usual = [60, 75, 90, 100, 120, 144, 165, 180, 240, 360].find((x) => Math.abs(hz / x - 1) < 0.04); done(usual || Math.round(hz));
    };
    requestAnimationFrame(tick);
  });
}
