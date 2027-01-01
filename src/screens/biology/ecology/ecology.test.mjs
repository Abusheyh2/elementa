// The island: herds live, swing and adapt, and every challenge can be solved. Run: node src/screens/biology/ecology/ecology.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned, swings } from './content.js';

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

const SOLVE = {
  limit: (k, t) => { if (t === 5) k.foxes.length = 0; },
  settle: (k, t) => { if (t < 5) for (let i = 0; i < 10; i++) M.put(k, 'rabbit'); if (k.rabbits.length > 350 && !k.foxes.length) for (let i = 0; i < 12; i++) M.put(k, 'fox'); },
  rescue: (k, t) => { if (t === 20) k.foxes.length = 6; if (t > 300 && k.foxes.length < 4 && k.rabbits.length > 150) for (let i = 0; i < 4; i++) M.put(k, 'fox'); },
  white: (k, t) => { if (t % 60 === 0) { if (k.foxes.length > 26 || (k.rabbits.length < 120 && k.foxes.length > 6)) k.foxes.length = Math.ceil(k.foxes.length / 2); else if (k.foxes.length < 5 && k.rabbits.length > 250) for (let i = 0; i < 5; i++) M.put(k, 'fox'); } },
};
for (const c of CHALLENGES) {
  let won = 0, when = 0; for (const s of [11, 12, 13]) { const k = c.make(s), r = {}; for (let t = 0; t < 9 * M.YEAR; t++) { SOLVE[c.id](k, t); M.tick(k); const q = t % 10 === 0 && c.check(k, r); if (q) { if (q === 'won') { won++; when += t / M.YEAR; } break; } } }
  console.log(`  ${c.id.padEnd(8)} solved on ${won} of 3 islands, after about ${(when / (won || 1)).toFixed(1)} years`); assert.ok(won >= 2, c.id);
  const k = c.make(11), r = {}; let idle = null; for (let t = 0; t < 2 * M.YEAR && !idle; t++) { M.tick(k); idle = c.check(k, r); } assert.notEqual(idle, 'won', `${c.id} is not solved by waiting`);
}
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('bio-') && d.title && d.text && d.how);
console.log(`ok - island, ${CHALLENGES.length} challenges`);
