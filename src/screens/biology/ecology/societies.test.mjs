// The god game: land that rises and sinks, earthquakes, animals, eras, trade, war and peace. Run: node src/screens/biology/ecology/societies.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import * as L from './land.js';
import { CHALLENGES, earned, livingWorld } from './content.js';
import { ERAS, foes, mood } from './nations.js';

const run = (k, years, act) => { for (let t = 0; t < years * M.YEAR; t++) { act?.(k, t); M.tick(k); } return k; };
{ // the land: raise it, sink it, shake it
  const k = M.createIsland({ seed: 9, wild: true, big: true, rabbits: 50, foxes: 0, zoo: { fish: 30, deer: 20 } }); let x, y; do { x = 20 + Math.floor(k.rnd() * 150); y = 14 + Math.floor(k.rnd() * 80); } while (k.high[y * k.W + x] > 0.3); const i = y * k.W + x, seen = new Set();
  for (let n = 0; n < 75; n++) { L.shape(k, x + 0.5, y + 0.5, 8, 'raise'); seen.add(k.land[i]); } assert.deepEqual([...seen], [M.LAND.water, M.LAND.sand, M.LAND.meadow, M.LAND.rock], 'sea, beach, meadow, mountain'); assert.ok(k.raised > 90); for (let n = 0; n < 90; n++) L.shape(k, x + 0.5, y + 0.5, 8, 'sink'); assert.ok(k.high[i] < 0.03, 'down to the bottom of the sea'); k.land.forEach((l, q) => assert.equal(l, L.landAt(k.high[q]), 'height and land agree'));
  for (const a of k.animals) assert.equal(M.open(k, a.x, a.y), a.kind !== 'fish', `${a.kind} is where it can live`); L.shape(k, 90, 50, 5, 'ore'); assert.ok(['copper', 'tin', 'ore', 'coal'].every((m) => L.ores(k)[m].some((q) => Math.hypot(q % k.W - 90, Math.floor(q / k.W) - 50) < 6)), 'all kinds of ore');
  const fall = (era) => { let fell = 0, all = 0; for (let s = 1; s < 9; s++) { const q = M.createIsland({ seed: s, rabbits: 0, foxes: 0 }); for (let n = 0; n < 60; n++) q.built[(30 + (n % 10) * 2) * 128 + 46 + Math.floor(n / 10) * 4] = L.BUILT.house; q.eraAt = () => era; L.quake(q, 56, 39); fell += q.fell; all += q.fell + q.stood; } return fell / all; }; assert.ok(fall(0) > 0.45 && fall(6) < 0.15, `houses that fall: ${fall(0)} then, ${fall(6)} now`);
  const t = M.createIsland({ seed: 4, wild: true, big: true, rabbits: 300, foxes: 0 }); let u, w, dry; do { u = 9 + t.rnd() * (t.W - 18); w = 9 + t.rnd() * (t.H - 18); dry = 0; L.each(t, u, w, 9, (q) => { if (t.land[q]) dry++; }); } while (dry > 25 || dry < 3); assert.ok(L.quake(t, u, w), 'a quake at sea'); run(t, 0.2); assert.ok(t.flooded > 25 && !t.waves.length, `tsunami floods ${t.flooded} tiles and ends`);
}
{ // a living world: all kinds of animals stay, societies learn, trade and never lose count
  const k = livingWorld(21, 4); assert.equal(k.people.length, 32); let steps = 0; run(k, 15, (q, t) => { if (t % 300 === 0) { steps++; for (const n of q.nations) for (const m in n.stock) assert.ok(n.stock[m] > -0.01, `${m} ${n.stock[m]}`); for (const p of q.people) assert.ok(M.open(q, p.x, p.y)); } }); console.log(`  after 15 years: ${k.nations.map((n) => `${n.name} ${ERAS[n.era].name} ${n.pop}`).join(', ')}; ${k.wars || 0} wars, ${k.trades || 0} trades`);
  assert.ok(k.top >= 4, `era ${k.top}`); assert.ok(k.trades > 50 && k.smelted > 20 && k.hunted > 20); for (const kind of ['deer', 'sheep', 'fish', 'bird']) assert.ok(k.zoo[kind] > 15, kind); assert.ok(k.nations.reduce((a, n) => a + n.pop, 0) <= k.people.length); assert.ok(earned(k, { hands: null, start: 0.25 }).includes('iron'));
  const wild = run(livingWorld(5, 0), 8); for (const kind of ['deer', 'sheep', 'wolf', 'bear', 'fish', 'bird']) assert.ok(wild.zoo[kind] > 3, `${kind} ${wild.zoo[kind]}`); assert.ok(wild.rabbits.length > 30);
}
{ // war and peace: soldiers fight soldiers, and the player can end it
  const k = CHALLENGES.find((c) => c.id === 'strait').make(11); let t = 0; while (!k.wars && t++ < 4 * M.YEAR) M.tick(k); assert.ok(k.wars, 'they start a war'); const [a, b] = k.nations; assert.ok(foes(k, a).includes(b)); const v = k.villages.find((q) => q.nation === a); assert.equal(mood(k, v.x, v.y, 4, 1), 1); assert.equal(foes(k, a).length, 0); assert.ok(earned(k, { hands: 0, start: 0 }).includes('peace')); const w = k.wars; run(k, 1); assert.equal(k.wars, w, 'the peace holds for a while');
}
console.log('ok - societies, 7 eras');
