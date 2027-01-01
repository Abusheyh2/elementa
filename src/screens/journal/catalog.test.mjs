// The journal must know every discovery the labs can award. Run: node src/screens/journal/catalog.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ELEMENTS, bySymbol } from '../../../data/elements.js';
import { buildCatalog, LABS, FAMILIES, familyFinds, microSources } from './catalog.js';
import { describeEvent } from '../sandbox/discoveries.js';
import { DISCOVERIES as OPTICS } from '../physics/bench/discoveries.js';
import { DISCOVERIES as CIRCUITS } from '../physics/circuits/discoveries.js';
import { DISCOVERIES as STRUCTURES } from '../physics/structures/content.js';
import { MISSIONS } from '../physics/structures/model.js';
import { EXPERIMENTS } from '../physics/bench/experiments.js';
import manifest, { MICRO } from '../biology/data/manifest.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const ctx = { ELEMENTS, bySymbol };
const cat = buildCatalog(ctx);
const all = [...cat.chemistry, ...cat.optics, ...cat.circuits, ...cat.structures, ...cat.labs.flatMap((l) => l.list)];

for (const c of all) assert.ok(c.id && c.title && c.text && c.how && c.go, `complete entry: ${c.code}`);
assert.equal(new Set(all.map((c) => c.id)).size, all.length, 'ids are unique');
for (const l of cat.labs) for (const c of l.list) assert.ok(c.id.startsWith({ physics: 'phys-', bio: 'bio-', space: 'space-' }[l.tab]), `${c.id} is counted in the tab ${l.tab}`);
for (const f of readdirSync(new URL('../', import.meta.url), { recursive: true })) if (/content\.js$/.test(f) && /CHALLENGES/.test(read(`../${f.replaceAll('\\', '/')}`))) { const { DISCOVERIES } = await import(`../${f.replaceAll('\\', '/')}`); assert.ok(LABS.some((l) => l[3] === DISCOVERIES), `the journal knows ${f}`); }

// every sandbox event that makes a card is a single entry or a family, and the other way round
const known = new Set([...cat.chemistry, ...FAMILIES].map((c) => c.code));
const cards = read('../sandbox/discoveries.js');
const codes = new Set([...cards.matchAll(/^ {2}'?([a-z0-9-]+)'?: \{ id:/gm), ...cards.matchAll(/case '([a-z-]+)'/g)].map((m) => m[1]));
assert.deepEqual([...codes].filter((c) => !known.has(c) && c !== 'decay-beta'), [], 'sandbox cards missing from the journal');
// (beta decay needs an element below Z = 84 with a half-life under 1e7 s, see materials.js decayP)
const betaPossible = ELEMENTS.some((e) => e.radioactive && e.z < 84 && e.halfLifeSec < 1e7);
assert.equal(known.has('decay-beta'), betaPossible, 'beta decay is listed only if an element can do it');
const engine = read('../sandbox/sim.js') + read('../sandbox/materials.js');
assert.deepEqual([...known].filter((c) => !engine.includes(`'${c}'`)), [], 'journal entries the sandbox never fires');

// family ids survive the round trip id -> card
const samples = { 'alkali-water': 'Na', 'alkaline-water': 'Ca', 'alkali-halogen': 'Na|Cl', 'el-burn': 'C' };
for (const f of FAMILIES) {
  const card = describeEvent(f.code, samples[f.code] || 'Cu', ctx);
  const [hit] = familyFinds(f, [card.id], ctx);
  assert.deepEqual(hit?.card, card, `family ${f.code}`);
  assert.deepEqual(familyFinds(f, cat.chemistry.map((c) => c.id), ctx), [], `${f.code} does not swallow single entries`);
}

assert.deepEqual(cat.optics.map((c) => c.code).sort(), Object.keys(OPTICS).sort(), 'all optics discoveries');
assert.deepEqual(cat.circuits.map((c) => c.code).sort(), Object.keys(CIRCUITS).sort(), 'all circuit discoveries');
assert.deepEqual(cat.structures.map((c) => c.code).sort(), Object.keys(STRUCTURES).sort(), 'all structure discoveries');
for (const c of cat.structures) assert.ok(!c.params.mission || MISSIONS.some((m) => m.id === c.params.mission));
for (const c of cat.optics) assert.ok(EXPERIMENTS.some((e) => e.id === c.params.experiment), `experiment ${c.params.experiment}`);

// every microscope scene can be reached from some organism
const dir = new URL('../biology/data/', import.meta.url), onDisk = ['', 'vertebrates/', 'life/'].flatMap((d) => readdirSync(new URL(d, dir)).filter((n) => /^(?!_|index|manifest).*\.js$/.test(n)).map((n) => d + n));
assert.deepEqual([...manifest].sort(), onDisk.sort(), 'run node src/screens/biology/engine/build-manifest.mjs');
const organisms = (await Promise.all(manifest.map((f) => import(`../biology/data/${f}`)))).flatMap((m) => m.default);
const src = microSources(organisms);
assert.deepEqual(MICRO.filter((id) => !src.has(id)), [], 'microscope scenes nobody links to');

console.log(`ok - journal covers ${all.length} discoveries, ${FAMILIES.length} families, ${organisms.length} organisms, ${MICRO.length} close-ups`);
