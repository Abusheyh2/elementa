// Guarantees every one of the 118 elements has a working unlock path (no dead ends).
// Run: node src/reachability.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ELEMENTS } from '../data/elements.js';
import { REFINABLE } from './screens/refinery/data.js';
import { RECIPES } from './screens/accelerator/recipes.js';

const START = ['H', 'C', 'N', 'O', 'Na', 'Cl', 'Fe', 'Si', 'Ca', 'Cu'];
// Refinery quick extraction (info card button) covers reactor elements and gases from gas wells.
const quick = (e) => e.method === 'reactor' || (e.method === 'mining' && e.phase === 'gas');
const scene = (e) => REFINABLE.has(e.method) && !(e.method === 'mining' && e.phase === 'gas');
const madeInAccelerator = new Set(RECIPES.map((r) => r.product));

// the Elements screen must offer a jump button for every refinery method
const elementsSrc = readFileSync(new URL('./screens/elements.js', import.meta.url), 'utf8');
const refineryButtons = new Set(elementsSrc.match(/const REFINERY = new Set\(\[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1)));

const dead = [];
for (const e of ELEMENTS) {
  if (START.includes(e.symbol)) continue;
  const path = e.method === 'accelerator' ? (madeInAccelerator.has(e.symbol) ? 'accelerator' : null)
    : scene(e) ? 'refinery scene' : quick(e) ? 'refinery quick' : null;
  const button = e.method === 'accelerator' || refineryButtons.has(e.method);
  if (!path || !button) dead.push(`${e.symbol} (${e.method}${!path ? ', no unlock path' : ', no jump button'})`);
}
assert.equal(ELEMENTS.length, 118, 'all 118 elements loaded');
assert.deepEqual(dead, [], `unreachable elements: ${dead.join(', ')}`);
console.log(`ok - all ${ELEMENTS.length - START.length} non-starting elements have a working unlock path and button`);
