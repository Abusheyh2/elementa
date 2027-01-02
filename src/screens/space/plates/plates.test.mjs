// Floating crust, plates that move, and every challenge can be solved. Run: node src/screens/space/plates/plates.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { SCENES, CHALLENGES, DISCOVERIES, earned } from './content.js';

const fixed = (k) => { let s = 1; k.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return k; }, run = (k, my, act) => { for (let t = 0; t < my; t += 0.05) { act?.(k, t); M.step(k, 0.05); } return k; }, make = (id) => fixed(SCENES.find((s) => s.id === id).make()), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} instead of ${b}`);
{ // real numbers
  near(M.height({ kind: 'land', t: 35, mud: 0, lava: 0 }), 0.5, 0.2, 'normal land'); near(M.height({ kind: 'land', t: 70, mud: 0, lava: 0 }), 5.8, 0.3, 'double crust, like Tibet'); near(M.height({ kind: 'sea', t: 7, age: 0, mud: 0, lava: 0 }), -2.5, 0.1, 'ridge'); near(M.height({ kind: 'sea', t: 7, age: 80, mud: 0, lava: 0 }), -5.6, 0.1, 'old sea floor');
  const k = make('atlantic'), before = M.ocean(k); run(k, 10); near(M.ocean(k) - before, 400, 25, '4 cm per year make 40 km per million years'); near(k.L[20].age, 20 * 5 / 20, 0.5, 'age of the sea floor'); assert.ok(M.height(k.L[2]) > M.height(k.L[60]), 'it sinks while it cools'); near(k.L[20].age, k.R[20].age, 0.01, 'the same on both sides');
}
{ const a = run(make('andes'), 25); assert.equal(a.slab.side, 'L', 'the sea floor sinks, not the land'); assert.ok(a.slab.length > 250); const j = run(make('japan'), 25); assert.equal(j.slab.side, 'L', 'the older one sinks'); assert.ok(M.islands(j) >= 1, 'an island arc'); const i = run(make('india'), 40); assert.ok(!i.slab && i.top > 4, `mountains ${i.top}`);
  const before = i.top; i.speed = 0; run(i, 60); assert.ok(i.top < before * 0.5, `worn down from ${before} to ${i.top}`); const calm = run(make('pangaea'), 50); near(calm.top, 0.3, 0.35, 'nothing happens without movement'); assert.deepEqual(earned(calm, { hands: false }), []); for (const s of SCENES) { const w = run(make(s.id), 120); assert.ok([...w.L, ...w.R].every((p) => Number.isFinite(M.height(p)) && M.height(p) < 9.5 && M.height(p) > -7) && w.L.length >= M.N, `${s.id} stays sane`); } }
{ // an ocean closes: one and the same side sinks until it is used up, then the slab breaks off and leaves
  const k = fixed(CHALLENGES[4].make()), sides = new Set(); let gone = 0; k.speed = -6; run(k, 20); const wide = M.ocean(k); k.speed = 7; let last = 0;
  run(k, 60, (q) => { if (q.slab) { sides.add(q.slab.side); assert.ok(q.slab.length >= last, 'it never stops or goes back'); last = q.slab.length; } if (q.broken) gone = 1; }); assert.equal(sides.size, 1, `sinking sides: ${[...sides]}`); assert.ok(gone && !k.slab && !k.broken && k.L[0].kind === 'land' && k.R[0].kind === 'land', 'the sunken plate is gone'); assert.ok(wide > 800); assert.equal(Math.round(k.view), 0, 'the picture is back on the boundary');
}
const SOLVE = {
  open: (k) => { k.speed = -6; }, andes: (k) => { k.speed = 7; }, roof: (k) => { k.speed = 9; }, chain: (k) => { k.plume = -400; k.speed = 7; },
  shells: (k, t) => { k.speed = t < 25 ? -6 : 9; },
};
for (const c of CHALLENGES) {
  const play = (act) => { const k = fixed(c.make()), o = { hands: true }, found = new Set(); for (let t = 0; t < 130; t += 0.05) { act?.(k, t); M.step(k, 0.05); for (const d of earned(k, o)) found.add(d); if (c.check(k) === 'won') return [t, [...found]]; } return [0, []]; };
  assert.equal(play(null)[0], 0, `${c.id} is not solved by waiting`); const [t, found] = play(SOLVE[c.id]); console.log(`  ${c.id.padEnd(7)} after ${t.toFixed(0)} million years, found ${found.join(', ')}`); assert.ok(t, c.id);
}
{ const k = fixed(CHALLENGES[4].make()), o = { hands: true }, found = new Set(); run(k, 200, (q, t) => { q.speed = t < 25 ? -6 : t < 90 ? 9 : 0; for (const d of earned(q, o)) found.add(d); }); for (const d of ['ridge', 'trench', 'fold', 'cycle', 'worn']) assert.ok(found.has(d), `${d}: ${[...found]}`); }
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('space-') && d.title && d.text && d.how);
console.log(`ok - plates, ${SCENES.length} scenes, ${CHALLENGES.length} challenges`);
