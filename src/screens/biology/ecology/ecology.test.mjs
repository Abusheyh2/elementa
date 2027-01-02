// The island: herds live, swing and adapt, and every challenge can be solved. Run: node src/screens/biology/ecology/ecology.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned, swings } from './content.js';
import * as L from './land.js';
import { addPerson } from './people.js';

const run = (k, years, act) => { for (let t = 0; t < years * M.YEAR; t++) { act?.(k, t); M.tick(k); } return k; };
{ // same seed, same story; nobody swims, nobody is counted twice
  const a = run(M.createIsland({ seed: 7 }), 1), b = run(M.createIsland({ seed: 7 }), 1); assert.deepEqual([a.rabbits.length, a.foxes.length], [b.rabbits.length, b.foxes.length]);
  for (const x of [...a.rabbits, ...a.foxes]) assert.ok(M.open(a, x.x, x.y) && !x.dead); assert.ok(a.grass.every((g) => g >= 0 && g <= 1)); assert.ok(a.log.every((v) => v[2] <= a.meadow), 'never more than 100% grass'); assert.equal(M.put(a, 'fox', 0, 0), null, 'not into the sea');
}
let alive = 0, waves = 0; for (let seed = 1; seed <= 5; seed++) { const k = run(M.createIsland({ seed: seed * 31 }), 7); if (k.rabbits.length && k.foxes.length) alive++; if (swings(k.log) >= 2) waves++; }
console.log(`  after 7 years both herds live on ${alive} of 5 islands, ${waves} with clear swings`); assert.ok(alive >= 4 && waves >= 3);
const calm = run(M.createIsland({ seed: 3, foxes: 0 }), 4); assert.ok(calm.rabbits.length > 500 && calm.rabbits.length < 1000, `full: ${calm.rabbits.length}`); assert.ok(earned(calm, { hands: 0, start: 0.25 }).includes('limit')); assert.deepEqual(earned(calm, { hands: null, start: 0.25 }), [], 'nothing for watching');
const dry = run(M.createIsland({ seed: 3, rain: 0 }), 3); assert.ok(dry.rabbits.length < 30, `without rain ${dry.rabbits.length}`); assert.ok(earned(dry, { hands: 0, start: 0.25, rain: true }).includes('hunger'));
const still = run(M.createIsland({ seed: 4, foxes: 0 }), 5, (k, t) => { if (!t) k.snow = true; }); assert.ok(M.shade(still) < 0.5, 'without foxes the fur hardly changes');

{ // weather: the slider sets how much falls, the clouds decide where
  const k = M.createIsland({ seed: 3, rabbits: 0, foxes: 0 }); let sum = 0, n = 0; run(k, 5, (q, t) => { if (t > 600 && t % 40 === 0) for (let i = 0; i < q.wet.length; i++) { sum += L.water(q, i); n++; } }); assert.ok(Math.abs(sum / n - 1) < 0.12, `mean water ${sum / n}`);
  const d = M.createIsland({ seed: 3, rabbits: 0, foxes: 0, rain: 0.2 }); run(d, 0.5); const at = 40 * 128 + 50, far = 20 * 128 + 110, before = d.wet[far]; for (let q = 0; q < 6; q++) L.cloud(d, 50, 40, 7); assert.equal(d.clouds.filter((c) => c.mine).length, 1, 'clouds at one place become one heavy cloud'); run(d, 0.1); assert.ok(d.wet[at] > 3, `heavy rain below the cloud: ${d.wet[at]}`); assert.ok(d.wet[far] < before + 0.5, 'and nowhere else');
  const b = M.createIsland({ seed: 3, rabbits: 0, foxes: 0, rain: 0.3 }); L.setFire(b, 50, 40, 5); run(b, 0.03); assert.ok(b.burning > 20, 'dry grass burns'); const wild = run(b, 0.06).scorched; assert.ok(wild > 60, `spreads: ${wild}`); for (let q = 0; q < 8; q++) L.cloud(b, 50, 40, 30); run(b, 0.25); let below = 0; for (let y = 28; y < 52; y++) for (let x = 35; x < 65; x++) if (b.fire[y * 128 + x]) below++; assert.equal(below, 0, 'rain puts it out'); assert.ok(b.doused > 10);
}
{ // the hand of the player: land and a rock from space
  const k = M.createIsland({ seed: 5 }); L.shape(k, 50, 40, 6, 'water'); assert.equal(k.land[40 * 128 + 50], M.LAND.water); assert.ok([...k.rabbits, ...k.foxes].every((a) => M.open(k, a.x, a.y)), 'nobody stands in the water'); L.shape(k, 50, 40, 6, 'meadow'); L.shape(k, 50, 40, 5, 'tree'); assert.ok(k.tree[40 * 128 + 50] || k.tree.some((t, i) => t && Math.abs(i % 128 - 50) < 4));
  const n = k.rabbits.length; L.meteor(k, 70, 50); assert.equal(k.land[50 * 128 + 70], M.LAND.rock); assert.ok(k.rabbits.length <= n && !k.rabbits.some((a) => Math.hypot(a.x - 70, a.y - 50) < 6)); run(k, 1);
}
{ // people: they settle, farm and grow; drought keeps them few
  const grow = (rain, seed) => { const k = M.createIsland({ seed, wild: true, rain, rabbits: 120, foxes: 0 }); let x, y; do { x = 20 + k.rnd() * 88; y = 14 + k.rnd() * 44; } while (k.land[(y | 0) * 128 + (x | 0)] !== M.LAND.meadow); for (let i = 0; i < 8; i++) addPerson(k, x, y); return run(k, 8); };
  let wet = 0, dry = 0; for (const s of [1, 2, 3]) { const a = grow(1, s), b = grow(0.25, s); wet += a.people.length; dry += b.people.length; assert.ok([...a.people, ...b.people].every((p) => M.open(a, p.x, p.y) || M.open(b, p.x, p.y))); assert.ok(a.people.length <= 320); if (s === 1) { assert.ok(a.villages.length >= 2 && a.villages.every((v) => v.name && v.pop >= 0), 'they found new villages'); assert.ok(earned(a, { hands: 0, start: 0.25, people: true }).includes('farm')); } } console.log(`  after 8 years: ${Math.round(wet / 3)} people with normal rain, ${Math.round(dry / 3)} in a drought`); assert.ok(wet > 150 * 3 && dry < 0.35 * wet);
}

const SOLVE = {
  bronze: (k, t) => { if (t === 400 && k.villages[0]) L.shape(k, k.villages[0].x + 12, k.villages[0].y, 5, 'ore'); },
  strait: (k, t) => { if (t) return; const [a, b] = k.villages, d = Math.hypot(b.x - a.x, b.y - a.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; for (let q = -90; q <= 90; q += 2) L.shape(k, x - (b.y - a.y) / d * q, y + (b.x - a.x) / d * q, 3, 'water'); },
  limit: (k, t) => { if (t === 5) k.foxes.length = 0; },
  settle: (k, t) => { if (t < 5) for (let i = 0; i < 10; i++) M.put(k, 'rabbit'); if (k.rabbits.length > 350 && !k.foxes.length) for (let i = 0; i < 12; i++) M.put(k, 'fox'); },
  rescue: (k, t) => { if (t === 20) k.foxes.length = 6; if (t > 300 && k.foxes.length < 4 && k.rabbits.length > 150) for (let i = 0; i < 4; i++) M.put(k, 'fox'); },
  rain: (k, t) => { if (t % 8 === 0) for (const v of k.villages) L.cloud(k, v.x, v.y, 9); },
  blaze: (k, t) => { const v = k.villages[0]; if (t > 15 && t < 60 && t % 3 === 0 && v) L.cloud(k, v.x, v.y, 14); },      // one big cloud over the village, held for a few seconds
  white: (k, t) => { if (t % 60 === 0) { if (k.foxes.length > 26 || (k.rabbits.length < 120 && k.foxes.length > 6)) k.foxes.length = Math.ceil(k.foxes.length / 2); else if (k.foxes.length < 5 && k.rabbits.length > 250) for (let i = 0; i < 5; i++) M.put(k, 'fox'); } },
};
for (const c of CHALLENGES) {
  let won = 0, when = 0; for (const s of [11, 12, 13]) { const k = c.make(s), r = {}; for (let t = 0; t < 9 * M.YEAR; t++) { SOLVE[c.id](k, t); M.tick(k); const q = t % 10 === 0 && c.check(k, r); if (q) { if (q === 'won') { won++; when += t / M.YEAR; } break; } } }
  console.log(`  ${c.id.padEnd(8)} solved on ${won} of 3 islands, after about ${(when / (won || 1)).toFixed(1)} years`); assert.ok(won >= 2, c.id);
  const k = c.make(11), r = {}; let idle = null; for (let t = 0; t < ({ rain: 5.1, bronze: 9.1, strait: 4.2 }[c.id] || 2) * M.YEAR && !idle; t++) { M.tick(k); idle = c.check(k, r); } assert.notEqual(idle, 'won', `${c.id} is not solved by waiting`);
}
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('bio-') && d.title && d.text && d.how);
console.log(`ok - island, ${CHALLENGES.length} challenges`);
