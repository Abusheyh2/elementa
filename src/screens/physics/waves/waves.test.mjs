// The wave tank against the textbook, and every challenge can be solved. Run: node src/screens/physics/waves/waves.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, OPEN, earned } from './content.js';

const run = (k, s) => { for (let i = 0; i < s / M.H_STEP; i++) M.step(k); return k; };
const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a.toFixed(3)} instead of ${b.toFixed(3)}`);
const loud = (k, x, y, warm = 4, s = 2) => { run(k, warm); M.moveEar(k, x, y); run(k, s); return k.ear.loud; };

{ // speed, wavelength, pitch
  const k = M.createTank(); M.tap(k, 100, 90); k.ear = M.ear(200, 90); let first = 0; for (let t = 0; t < 400 && !first; t++) { M.step(k); if (k.ear.wave.at(-1) > 0.05) first = k.t; } near(first, (100 - 5) / M.DEEP, 0.07, 'arrival of a drop');
  const p = M.createTank(); p.sources = [M.source(40, 90, { line: 66, f: 3 })]; p.ear = M.ear(160, 90); run(p, 6); near(p.ear.f, 3, 0.02, 'pitch'); const zero = []; for (let x = 120; x < 260; x++) if (p.u[90 * M.W + x] < 0 && p.u[90 * M.W + x + 1] >= 0) zero.push(x); near((zero.at(-1) - zero[0]) / (zero.length - 1), M.DEEP / 3, 0.05, 'wavelength');
}
{ // two sources: silence where the paths differ by half a wave, loud where they are equal
  const k = () => M.scene('two'), lam = M.DEEP / 3; let y = 90; for (; y < 175; y += 0.25) if (Math.hypot(120, y - 68) - Math.hypot(120, y - 112) >= lam / 2) break;
  const mid = loud(k(), 230, 90), dark = loud(k(), 230, Math.round(y)); assert.ok(dark < 0.25 * mid, `dark ${dark} against ${mid}`);
}
{ // the ear in front of a moving source hears f / (1 - v / c)
  const k = M.createTank(); k.sources = [M.source(40, 90, { f: 3, vx: 20 })]; k.ear = M.ear(270, 90); run(k, 6); near(k.ear.f, 3 / (1 - 20 / M.DEEP), 0.06, 'ahead'); const b = M.createTank(); b.sources = [M.source(60, 90, { f: 3, vx: 20 })]; b.ear = M.ear(40, 90); run(b, 6); near(b.ear.f, 3 / (1 + 20 / M.DEEP), 0.06, 'behind');
}
{ // shallow water halves the speed, so also the wavelength; a wall gives the wave back; still water stays still
  const k = M.createTank(); for (let i = 0; i < M.N; i++) if (i % M.W > 140) k.low[i] = 1; k.sources = [M.source(40, 90, { line: 70, f: 3 })]; run(k, 9); const zero = []; for (let x = 150; x < 280; x++) if (k.u[90 * M.W + x] < 0 && k.u[90 * M.W + x + 1] >= 0) zero.push(x); near((zero.at(-1) - zero[0]) / (zero.length - 1), M.SHALLOW / 3, 0.06, 'wavelength in shallow water');
  const r = M.createTank(); M.paint(r, 200, 0, 200, 179, 2, 'wall'); M.tap(r, 150, 90); run(r, 1.9); assert.ok(Math.max(...r.u.slice(90 * M.W + 105, 90 * M.W + 150)) > 0.03, 'echo'); assert.ok(M.height(r, 206, 300, 20, 160) < 1e-6, 'nothing behind the wall');
  const s = run(M.scene('still'), 1); assert.ok(s.u.every((v) => v === 0)); const long = run(M.scene('box'), 20); assert.ok(long.u.every((v) => Math.abs(v) < 30), 'stays finite');
}

{ // the edge swallows waves, or the patterns would be disturbed; and the two silent tones behind two gaps lie where geometry puts them
  const k = M.createTank(), sum = () => { let q = 0; for (let y = 30; y < 150; y++) for (let x = 30; x < 290; x++) q += k.u[y * M.W + x] ** 2; return Math.sqrt(q); }; k.sources = [M.source(160, 90)]; run(k, 3); const full = sum(); k.sources = []; run(k, 3.5); assert.ok(sum() < 0.07 * full, `echo from the rim ${(100 * sum() / full).toFixed(0)}%`);
  const diff = Math.hypot(104, 78) - Math.hypot(104, 38); for (const n of [0.5, 1.5]) { const f = n * M.DEEP / diff, at = (q) => { const t = M.scene('slits'); t.sources[0].f = q; M.moveEar(t, 215, 148); return run(t, 9).ear.loud; }; assert.ok(at(f) < 0.13 && at(f) < 0.5 * at(f + 0.7), `silent at ${f.toFixed(2)}: ${at(f)}`); }
}
const play = (id, act, s = 25) => { const c = CHALLENGES.find((x) => x.id === id), k = c.make(), run0 = {}, found = new Set(); let r = null, t = 0; for (; t < s / M.H_STEP && r !== 'won'; t++) { act?.(k, t); M.step(k); if (t % 6 === 0) { r = c.check(k, run0); for (const d of earned(k, { hands: true })) found.add(d); } } return [r, +(t * M.H_STEP).toFixed(1), [...found]]; };
const at0 = (fn) => (k, t) => { if (!t) fn(k); };
for (const id of ['quiet', 'harbor', 'focus']) near(run(CHALLENGES.find((c) => c.id === id).make(), 9).ear.loud, OPEN[id], 0.08, `undisturbed waves in ${id}`);
const SOLVE = {
  quiet: at0((k) => M.moveEar(k, 230, 120)),
  harbor: at0((k) => { M.paint(k, 180, 45, 180, 135, 2, 'wall'); }),
  corner: at0((k) => { M.paint(k, 130, 36, 133, 50, 4, 'clear'); }),
  tune: at0((k) => { k.sources[0].f = 5; }),
  focus: at0((k) => M.lens(k, 120, 90)),
  doppler: at0((k) => { k.sources[0].vx = 30; }),
};
for (const c of CHALLENGES) { const idle = play(c.id, null, 12); assert.notEqual(idle[0], 'won', `${c.id} is not solved by waiting`); const r = play(c.id, SOLVE[c.id]); console.log(`  ${c.id.padEnd(8)} ${JSON.stringify(r)}`); assert.equal(r[0], 'won', c.id); }
{ const k = M.createTank(); k.sources = [M.source(40, 90, { vx: 90, f: 4 })]; k.ear = M.ear(200, 60); run(k, 2); assert.ok(earned(k, { hands: true }).includes('boom')); let best = 0; for (let f = 0.8; f < 4; f += 0.1) { const b = M.scene('box'); b.sources[0].f = f; run(b, 14); if (earned(b, { hands: true }).includes('swing')) best = f; } assert.ok(best, 'the box swings at some beat'); assert.deepEqual(earned(M.scene('box'), { hands: false }), []); }
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('phys-') && d.title && d.text && d.how);
console.log(`ok - waves, ${M.SCENES.length} tanks, ${CHALLENGES.length} challenges`);
