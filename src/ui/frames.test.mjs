// The 60 Hz clock on pretend monitors. Run: node src/ui/frames.test.mjs
import assert from 'node:assert/strict';

let queue = [];
globalThis.requestAnimationFrame = (fn) => { queue.push(fn); return queue.length; };
const { nextFrame, cancelFrame, setFrameLimit } = await import('./frames.js');
let clock = 1000;
const refresh = (ms) => { clock += ms; const q = queue; queue = []; for (const fn of q) fn(clock); };

/** Frames per second and the longest gap on a monitor with this refresh rate; jitter in ms. */
function monitor(hz, jitter = 0, seconds = 10) {
  let n = 0, last = 0, longest = 0, id = 0, on = true; refresh(500);
  const tick = (now) => { if (!on) return; if (last) longest = Math.max(longest, now - last); last = now; n++; id = nextFrame(tick); };
  id = nextFrame(tick); const end = clock + seconds * 1000; let base = clock, k = 0;
  while (clock < end) { const at = base + ++k * 1000 / hz + Math.sin(k * 7.3) * jitter; refresh(at - clock); }
  on = false; cancelFrame(id); return { fps: n / seconds, longest };
}
for (const [hz, want] of [[30, 30], [50, 50], [59.94, 60], [60, 60], [60.3, 60.3], [75, 60], [90, 60], [100, 60], [120, 60], [144, 60], [165, 60], [240, 60], [360, 60], [1000, 60]]) {
  const r = monitor(hz), j = monitor(hz, Math.min(1, 200 / hz));
  assert.ok(Math.abs(r.fps - want) < 0.7, `${hz} Hz: ${r.fps} fps`); assert.ok(Math.abs(j.fps - want) < 1, `${hz} Hz, uneven: ${j.fps} fps`);
  assert.ok(r.longest <= Math.max(1000 / hz, 1000 / 60 + 1000 / hz) + 0.01, `${hz} Hz: longest gap ${r.longest}`);
}
for (const hz of [75, 90, 120, 144, 240]) {     // drawing takes long now and then, so some refreshes are missed: the rate must not drop
  refresh(500); let n = 0, on = true; const tick = () => { if (on) { n++; nextFrame(tick); } }; nextFrame(tick); const end = clock + 10000; let k = 0;
  while (clock < end) refresh(1000 / hz * (k++ % 5 ? 1 : 2)); on = false; refresh(50);
  assert.ok(n / 10 > 55 && n / 10 < 61, `${hz} Hz with late frames: ${n / 10} fps`);
}
for (const [limit, list] of [[24, [[60, 24], [75, 24], [120, 24], [144, 24], [240, 24], [20, 20]]], [Infinity, [[60, 60], [144, 144], [240, 240]]], [60, [[144, 60]]]]) {     // the speed menu
  setFrameLimit(limit); for (const [hz, want] of list) { const r = monitor(hz, Math.min(1, 200 / hz)); assert.ok(Math.abs(r.fps - want) < 1, `limit ${limit} on ${hz} Hz: ${r.fps} fps`); }
}
{ // several views share one refresh; cancelling works before and during a frame; one error does not stop the rest
  refresh(500); const seen = [], errors = []; globalThis.reportError = (e) => errors.push(e.message); let c;
  nextFrame(() => { seen.push('a'); cancelFrame(c); }); nextFrame(() => { throw new Error('broken view'); }); nextFrame(() => seen.push('b')); c = nextFrame(() => seen.push('c')); const d = nextFrame(() => seen.push('d')); cancelFrame(d);
  assert.equal(queue.length, 1, 'one refresh for all'); refresh(17); assert.deepEqual(seen, ['a', 'b']); assert.deepEqual(errors, ['broken view']);
  refresh(17); assert.equal(queue.length, 0, 'nothing waiting, nothing running');
}
{ // every screen uses this clock
  const { readdirSync, readFileSync } = await import('node:fs'), src = new URL('../', import.meta.url);
  for (const f of readdirSync(src, { recursive: true })) if (/\.js$/.test(f) && !/ui.frames\.js$/.test(f)) assert.ok(!/requestAnimationFrame\(|setAnimationLoop\(/.test(readFileSync(new URL(f.replaceAll('\\', '/'), src), 'utf8')), `${f} must use nextFrame from ui/frames.js`);
}
console.log('ok - 24 fps, 60 fps and no limit, on monitors from 20 to 1000 Hz');
