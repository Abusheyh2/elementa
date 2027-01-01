// Quest flow and content. Run: node src/quests/quests.test.mjs
import assert from 'node:assert/strict';
import { QUESTS, begin, predict, observe, advance, validProgress } from './quests.js';
import { ALL_BENCHES } from '../screens/physics/bench/experiments.js';
import { createCircuit, stepCircuit } from '../screens/physics/circuits/index.js';
import { traceScene, DEFAULTS } from '../screens/physics/optics/index.js';
import { bySymbol } from '../../data/elements.js';

for (const q of QUESTS) for (const s of q.steps) {
  assert.ok(s.options.some((o) => o.id === s.answer), `${s.title}: the answer is one of the options`);
  if (s.go[1].experiment) assert.ok(ALL_BENCHES.some((b) => b.id === s.go[1].experiment), `${s.title}: bench exists`);
}

// the second quest listens for solved challenges that really exist, and runs to its end
{
  const LAB = { 'space/orbits': '../screens/space/orbits/content.js', 'space/plates': '../screens/space/plates/content.js', 'bio/ecology': '../screens/biology/ecology/content.js' };
  let q = begin('build-a-world'); const steps = QUESTS.find((x) => x.id === 'build-a-world').steps;
  for (const s of steps) { const { CHALLENGES } = await import(LAB[s.go[0]]); assert.ok(CHALLENGES.some((c) => c.id === s.go[1].challenge), s.title); q = predict(q, s.answer); const lab = `elementa.${s.go[0].split('/')[1]}.v1`; assert.equal(observe(q, 'lab-challenge', { lab, id: 'other' }), q); q = observe(q, 'lab-challenge', { lab, id: s.go[1].challenge }); assert.equal(q.phase, 'review', s.title); q = advance(q); }
  assert.equal(q, null, 'the second quest ends');
}

// a full run, including things that must not count
let p = begin('ore-to-rainbow');
assert.equal(observe(p, 'refined', { symbol: 'Cu' }), p, 'nothing counts before the prediction');
assert.equal(predict(p, 'nonsense'), p);
p = predict(p, 'top');
assert.equal(observe(p, 'refined', { symbol: 'Fe' }), p, 'the wrong metal does not count');
assert.equal(observe({ ...p, paused: true }, 'refined', { symbol: 'Cu' }).phase, 'do', 'a paused quest does not move');
p = advance(observe(p, 'refined', { symbol: 'Cu' }));
p = predict(p, 'bright');
assert.equal(observe(p, 'bulb-lit', { circuit: 'Battery and bulb' }), p, 'a ready-made example does not count');
p = advance(observe(p, 'bulb-lit', { circuit: 'Copper circuit' }));
p = predict(p, 'violet');
assert.equal(observe(p, 'rainbow', { bench: 'prism' }), p);
p = observe(p, 'rainbow', { bench: 'quest-prism' });
assert.deepEqual(p.answers, ['top', 'bright', 'violet']);
assert.equal(advance(p), null, 'finished');
assert.ok(validProgress(p) && !validProgress({ id: 'gone', step: 0 }) && !validProgress(null) && !validProgress({ ...p, step: 9 }));

// the science the quest relies on
assert.ok(bySymbol('Cu').density > 2.8 * 2.5, 'copper is much denser than slag (2.8 g/cm³ in furnace.js)');
const bench = (id) => {
  const out = { objects: [], circuit: null };
  ALL_BENCHES.find((b) => b.id === id).build({
    add: (type, x, y, a = 0, params = {}) => { const o = { id: 'o' + out.objects.length, type, x, y, angle: a * Math.PI / 180, params: { ...DEFAULTS[type], ...params } }; out.objects.push(o); return o; },
    circuit: (json) => { out.circuit = createCircuit(json); return { id: 'b' }; },
    ports: () => { const d = { id: 'port', type: 'port-out', params: {} }; out.objects.push(d); return { ins: [], outs: [d] }; },
    move: (d, x, y, a) => Object.assign(d, { x, y, angle: a * Math.PI / 180 }),
  });
  return out;
};
const light = (c) => { let r; for (let i = 0; i < 30; i++) r = stepCircuit(c, 1 / 60); return Object.values(r.ports).find((x) => x.kind === 'light-out'); };

const gap = bench('quest-circuit').circuit;
assert.equal(light(gap).on, false, 'one wire: the bulb is dark');
const bulb = gap.parts.find((x) => x.type === 'bulb'), bat = gap.parts.find((x) => x.type === 'battery');
const fixed = createCircuit({ ...gap, wires: [...gap.wires, { x1: bulb.x, y1: bulb.y + 2, x2: bat.x, y2: bat.y + 2 }] });
assert.equal(light(fixed).on, true, 'the second wire lights it');

const b = bench('quest-prism'), l = light(b.circuit);
assert.ok(l.on && l.white, 'the bulb is on and white');
const port = b.objects.find((o) => o.id === 'port'), prism = b.objects.find((o) => o.type === 'prism');
port.emit = { on: true, power: l.power, wavelength: 0, white: true };
assert.ok(!traceScene(b.objects).events.rainbow, 'no rainbow until the prism is moved');
let ok = 0;
for (let dy = -30; dy <= 30; dy += 5) { prism.y = port.y + dy; if (traceScene(b.objects).events.rainbow) ok++; }
assert.ok(ok >= 6, `dragging the prism roughly into the beam works (${ok} of 13 heights)`);
console.log('ok - quest flow, content and science');
