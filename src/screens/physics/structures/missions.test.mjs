// Every mission can be solved within budget, and the obvious wrong answer fails. Run: node src/screens/physics/structures/missions.test.mjs
import assert from 'node:assert/strict';
import { MISSIONS, TEMPLATES, addBar, nodeAt, mirror, ensureNode, emptyDesign, moveNode } from './model.js';
import { createTrial } from './trial.js';
import { designStats } from './engine.js';
import { MISSIONS_TEXT, DISCOVERIES, MATERIAL_INFO, TEST_INFO, FAILURE_INFO } from './content.js';
import { MATERIALS } from './materials.js';

const play = (d, kind, set, opt) => { const t = createTrial(d, kind, set, opt); t.peak = 0; for (let i = 0; i < 40 / t.h && t.status === 'running'; i++) { t.step(t.h); t.peak = Math.max(t.peak, ...t.sim.bars.map((b) => b.util)); } return t; };
const solve = (id, bars, tweak) => {
  const m = MISSIONS.find((x) => x.id === id), d = m.start();
  for (const [mat, size, ...pts] of bars) for (let i = 1; i < pts.length; i++) assert.equal(addBar(d, ...pts[i - 1], ...pts[i], mat, size), null);
  tweak?.(d);
  const need = m.need(d), { cost } = designStats(d);
  const t = play(d, m.test, m.settings, { strict: m.strict });
  const worst = t.peak;
  console.log(`  ${id.padEnd(7)} ${t.status.padEnd(7)} cost ${Math.round(cost)}/${m.budget}  breaks ${t.sim.breaks.length}  sway ${t.sway.toFixed(2)} m  f ${t.natural.toFixed(2)} Hz  peak ${(worst * 100).toFixed(0)}%  ${need || ''} ${t.reason}`);
  return { ok: !need && cost <= m.budget && t.status === 'passed', t, d };
};

assert.ok(!solve('square', []).ok); assert.ok(solve('square', [['wood', 0.15, [2, 0], [6, 4]]]).ok);
assert.ok(solve('square', [['steel', MATERIALS.steel.size, [2, 0], [6, 4]]]).ok, 'the first idea works with the material that is selected at the start');

assert.ok(!solve('bridge', [['deck', 0.3, [0, 0], [12, 0]]]).ok, 'bare deck is not enough');
assert.ok(solve('bridge', [['deck', 0.3, [0, 0], [3, 0], [6, 0], [9, 0], [12, 0]], ['steel', 0.1, [0, 0], [3, 3], [6, 3], [9, 3], [12, 0]], ['steel', 0.06, [3, 0], [3, 3], [6, 0], [9, 3], [9, 0]], ['steel', 0.06, [6, 0], [6, 3]]]).ok);

const lattice = (w, levels, top, big, small, cx) => { const out = [], x = (l) => w / 2 * (1 - l / levels) + top / 2 * l / levels, r = (v) => Math.round(v * 2) / 2;
  for (let l = 0; l < levels; l++) { const y0 = r(l * top0 / levels), y1 = r((l + 1) * top0 / levels), a = r(x(l)), b = r(x(l + 1)); out.push(['steel', big, [cx - a, y0], [cx - b, y1]], ['steel', big, [cx + a, y0], [cx + b, y1]], ['steel', small, [cx - b, y1], [cx + b, y1]], ['steel', small, [cx - a, y0], [cx + b, y1]]); } return out; };
let top0 = 8;
assert.ok(!solve('tower', [['steel', 0.06, [4, 0], [4, 8]]]).ok, 'a thin pole falls');
assert.ok(solve('tower', [...lattice(6, 4, 1, 0.1, 0.06, 4), ['steel', 0.06, [3.5, 8], [4, 10], [4.5, 8]]].map(([m, s, ...p]) => [m, s, ...p])).ok);

assert.ok(!solve('roof', [['wood', 0.15, [1, 0], [1, 3]], ['wood', 0.15, [7, 0], [7, 3]]]).ok, 'walls alone fold');
assert.ok(solve('roof', [['wood', 0.15, [1, 0], [1, 3], [7, 3], [7, 0]], ['wood', 0.1, [4, 3], [4, 5]], ['wood', 0.1, [4, 3], [2.5, 4]], ['wood', 0.1, [4, 3], [5.5, 4]]],
  (d) => { for (const p of [[1, 3], [7, 3]]) nodeAt(d, ...p).weld = true; }).ok);

top0 = 9;
assert.ok(!solve('quake', [['steel', 0.1, [3, 0], [3, 9]], ['steel', 0.1, [6, 0], [6, 9]]]).ok, 'loose legs fall');
assert.ok(solve('quake', lattice(6, 3, 3, 0.15, 0.1, 4.5)).ok);

{ const d = MISSIONS[4].start(); addBar(d, 3, 9, 6, 9, 'steel', 0.04); assert.equal(d.bars[0].mat, 'tank', 'locked parts stay'); }
for (const t of TEMPLATES) { const d = t.make(); assert.ok(d.bars.length > 2, t.id); const r = play(d, 'gravity'); assert.equal(r.sim.breaks.length, 0, `${t.name} stands on its own`); }
assert.equal(play(TEMPLATES[0].make(), 'truck', { truck: 10 }, { strict: true }).status, 'passed');

{ // editing
  const d = emptyDesign('flat'); addBar(d, 0, 0, 0, 4, 'wood', 0.1); ensureNode(d, 0, 2);
  assert.equal(d.bars.length, 2); assert.ok(nodeAt(d, 0, 2).weld, 'a split bar stays stiff'); assert.equal(nodeAt(d, 0, 0).support, 'pin');
  addBar(d, 0, 4, 2, 0, 'wood', 0.1); assert.equal(mirror(d), null); assert.ok(nodeAt(d, 4, 4)); assert.ok(addBar(d, 0, 0, 0, 20, 'wood', 0.1));
  assert.ok(moveNode(d, nodeAt(d, 0, 4).id, 2, 0)); assert.equal(moveNode(d, nodeAt(d, 0, 4).id, 1, 4), null);
}
for (const m of MISSIONS) { const x = MISSIONS_TEXT[m.id]; assert.ok(x.title && x.hint && x.options.some((o) => o.id === x.answer)); }
for (const k of Object.keys(MATERIALS)) assert.ok(MATERIALS[k].hidden || MATERIAL_INFO[k]); for (const k of ['gravity', 'truck', 'wind', 'snow', 'quake']) assert.ok(TEST_INFO[k]); for (const k of ['tension', 'compression', 'bending', 'buckling']) assert.ok(FAILURE_INFO[k]);
assert.equal(new Set(Object.values(DISCOVERIES).map((d) => d.id)).size, 6);
console.log('ok - missions, templates and editing');
