// Scenes are stable, every challenge can be solved and is not already solved. Run: node src/screens/sandbox/challenges.test.mjs
import assert from 'node:assert/strict';
import { ELEMENTS } from '../../../data/elements.js';
import { buildMaterials } from './materials.js';
import { createSim, loadEngine } from './sim.js';
import { createPainter } from './paint.js';
import { SCENES, buildScene } from './scenes.js';
import { CHALLENGES } from './challenges.js';
import { KEYS, guideFor, byRef, partners, between } from './guide.js';

await loadEngine();
const M = buildMaterials(ELEMENTS), id = M.id, sim = createSim(M);
for (const d of M.defs) if (d && !d.element) { assert.ok(KEYS.includes(d.key) && guideFor(d).text, `guide text for ${d.key}`); for (const [k] of guideFor(d).reacts) assert.ok(byRef(M, k), `${d.key} -> ${k}`); }
assert.ok(between(M.defs[id('water')], M.defs[id('lava')]) && between(M.defs[id('lava')], M.defs[id('water')])); assert.ok(partners(M, M.defs[id('wire')]).length > 5);

const paint = createPainter(M, sim), px = new Uint32Array(400 * 224), glow = new Uint8ClampedArray(sim.air.N * 4);
for (const [k, n] of SCENES) { buildScene(sim, M, k); const a = sim.live; for (let i = 0; i < 90; i++) sim.step(); assert.ok(k === 'empty' ? !sim.live : sim.live > a * 0.7, n); for (const v of ['normal', 'heat', 'air']) paint(v, px, v === 'normal' ? glow : null); if (k === 'volcano') assert.ok(glow.some((x) => x > 30), 'the volcano glows'); }

{ buildScene(sim, M, 'power'); let lit = 0, t = 0; for (; t < 3600 && !lit; t++) { if (t < 90) sim.brush('incinerate', 200, 208, 4); sim.step(); lit = sim.drainEvents().some(([c]) => c === 'lamp-on') ? t : 0; } console.log(`  power plant: the lamps light after ${(lit / 60).toFixed(1)} s`); assert.ok(lit, 'the power plant works'); }
const rect = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) sim.set(x, y, k[0] === '@' ? M.elId(k.slice(1)) : id(k)); };
const SOLVE = {
  'oil-fire': (t) => { if (t > 30 && t < 700) sim.brush('place', 145 + (t * 11) % 110, 176, 9, { mat: id('co2') }); },
  'salt-bridge': (t) => { if (t % 4 === 0 && t < 900) sim.brush('place', 165 + (t * 5) % 70, 155, 5, { mat: id('salt') }); },
  'split-water': (t) => { if (t === 5) { rect(131, 108, 132, 128, 'wire'); rect(131, 108, 259, 109, 'wire'); } },
  flood: (t) => { if (t === 5) { rect(184, 110, 200, 139, 'tnt'); } if (t === 8) sim.brush('spark', 195, 125, 3); },
  copper: (t) => { if (t === 5) rect(150, 150, 250, 153, '@Fe'); },
  garden: (t) => { if (t % 12 === 0) sim.brush('place', 50 + (t * 3) % 300, 120, 4, { mat: id('water') }); },
};
const play = (c, act, max) => { c.setup(sim, M); const run = {}; for (let t = 0; t < max; t++) { act?.(t); sim.step(); const r = c.check(sim, run, sim.drainEvents(), M); if (r) return [r, t]; } return [null, max]; };
for (const c of CHALLENGES) {
  const [idle] = play(c, null, 400); assert.notEqual(idle, 'won', `${c.id} is not solved by waiting`);
  const [r, t] = play(c, SOLVE[c.id], 9000); console.log(`  ${c.id.padEnd(12)} ${r} after ${(t / 60).toFixed(1)} s`); assert.equal(r, 'won', c.id);
}
assert.match(play(CHALLENGES[0], (t) => sim.brush('place', 200, 176, 6, { mat: id('water') }), 200)[0], /Water/);
console.log(`ok - ${SCENES.length} scenes, ${CHALLENGES.length} challenges, guide complete`);
