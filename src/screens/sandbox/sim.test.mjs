// Headless sim tests. Run: node src/screens/sandbox/sim.test.mjs
import assert from 'node:assert/strict';
import { buildMaterials, KIND } from './materials.js';
import { createSim } from './sim.js';
import { createMesher, allocBuffers } from './mesher.js';
import { buildScene } from './scenes.js';
import { raycastGrid } from './pick.js';

// Use the real element data when it exists, otherwise a minimal stand-in with the same schema.
let REAL = [];
try { REAL = (await import('../../../data/elements.js')).ELEMENTS; } catch (_) { /* data not ready */ }
const FAKE = [
  { z: 1, symbol: 'H', name: 'Hydrogen', mass: 1.008, group: 1, period: 1, category: 'nonmetal', density: 0.00008988, meltK: 13.99, boilK: 20.27, phase: 'gas', color: '#cfe8ff' },
  { z: 2, symbol: 'He', name: 'Helium', mass: 4.0026, group: 18, period: 1, category: 'noble-gas', density: 0.0001786, meltK: null, boilK: 4.22, phase: 'gas', color: '#ffe9c9', glow: '#ffd0a0' },
  { z: 3, symbol: 'Li', name: 'Lithium', mass: 6.94, group: 1, period: 2, category: 'alkali-metal', density: 0.534, meltK: 453.65, boilK: 1603, phase: 'solid', color: '#c8c8c8', flame: '#ff3040', flameName: 'crimson' },
  { z: 7, symbol: 'N', name: 'Nitrogen', mass: 14.007, group: 15, period: 2, category: 'nonmetal', density: 0.0012506, meltK: 63.15, boilK: 77.36, phase: 'gas', color: '#9fb4ff' },
  { z: 8, symbol: 'O', name: 'Oxygen', mass: 15.999, group: 16, period: 2, category: 'nonmetal', density: 0.001429, meltK: 54.36, boilK: 90.19, phase: 'gas', color: '#bfe4ff' },
  { z: 11, symbol: 'Na', name: 'Sodium', mass: 22.99, group: 1, period: 3, category: 'alkali-metal', density: 0.968, meltK: 370.94, boilK: 1156, phase: 'solid', color: '#d8d8d0', flame: '#ffb000', flameName: 'yellow-orange' },
  { z: 12, symbol: 'Mg', name: 'Magnesium', mass: 24.305, group: 2, period: 3, category: 'alkaline-earth', density: 1.738, meltK: 923, boilK: 1363, phase: 'solid', color: '#d0d0d6' },
  { z: 17, symbol: 'Cl', name: 'Chlorine', mass: 35.45, group: 17, period: 3, category: 'halogen', density: 0.003214, meltK: 171.6, boilK: 239.11, phase: 'gas', color: '#c8f060' },
  { z: 19, symbol: 'K', name: 'Potassium', mass: 39.098, group: 1, period: 4, category: 'alkali-metal', density: 0.862, meltK: 336.7, boilK: 1032, phase: 'solid', color: '#d0d0d8', flame: '#c080ff', flameName: 'lilac' },
  { z: 26, symbol: 'Fe', name: 'Iron', mass: 55.845, group: 8, period: 4, category: 'transition-metal', density: 7.874, meltK: 1811, boilK: 3134, phase: 'solid', color: '#8a8d91' },
  { z: 29, symbol: 'Cu', name: 'Copper', mass: 63.546, group: 11, period: 4, category: 'transition-metal', density: 8.96, meltK: 1357.77, boilK: 2835, phase: 'solid', color: '#c87533', flame: '#3cff8a', flameName: 'green' },
  { z: 55, symbol: 'Cs', name: 'Caesium', mass: 132.905, group: 1, period: 6, category: 'alkali-metal', density: 1.93, meltK: 301.7, boilK: 944, phase: 'solid', color: '#e8d890' },
  { z: 87, symbol: 'Fr', name: 'Francium', mass: 223, group: 1, period: 7, category: 'alkali-metal', density: 2.48, meltK: 300, boilK: 950, phase: 'solid', color: '#c0c0c0', radioactive: true, halfLifeSec: 1320 },
];
const ELS = REAL.length ? REAL : FAKE;
const M = buildMaterials(ELS);
console.log(`materials: ${ELS.length} elements (${REAL.length ? 'real data' : 'stand-in data'})`);

let passed = 0;
function test(name, fn) {
  const t0 = performance.now();
  fn();
  passed++;
  console.log(`ok  ${name}  (${(performance.now() - t0).toFixed(0)} ms)`);
}
const run = (sim, n) => { for (let i = 0; i < n; i++) sim.step(); };
const cellsOf = (sim, m) => {
  const out = [];
  for (let i = 0; i < sim.N; i++) if (sim.mat[i] === m) out.push([i % sim.W, Math.floor(i / (sim.W * sim.D)), Math.floor(i / sim.W) % sim.D]);
  return out;
};
const allEvents = (sim, n) => { const ev = new Set(); for (let i = 0; i < n; i++) { sim.step(); sim.drainEvents().forEach(([c]) => ev.add(c)); } return ev; };

test('sand falls and piles at an angle', () => {
  const sim = createSim(M), SAND = M.id('sand');
  for (let y = 10; y < 40; y++) sim.set(24, y, 24, SAND);
  run(sim, 250);
  const cells = cellsOf(sim, SAND);
  assert.equal(cells.length, 30, 'sand is conserved');
  const maxY = Math.max(...cells.map((c) => c[1]));
  assert.ok(maxY < 8, `sand has fallen (max y ${maxY})`);
  assert.ok(maxY >= 1, 'sand piles up instead of going flat');
  const foot = new Set(cells.map((c) => c[0] + ',' + c[2])).size;
  assert.ok(foot > 6, `sand spreads into a pile (footprint ${foot})`);
});

test('water spreads sideways', () => {
  const sim = createSim(M), W = M.id('water');
  for (let y = 0; y < 3; y++) for (let z = 23; z < 26; z++) for (let x = 23; x < 26; x++) sim.set(x, y, z, W);
  run(sim, 200);
  const cells = cellsOf(sim, W);
  assert.equal(cells.length, 27, 'water is conserved');
  const foot = new Set(cells.map((c) => c[0] + ',' + c[2])).size;
  assert.ok(foot >= 20, `water spread out (footprint ${foot})`);
  assert.ok(Math.max(...cells.map((c) => c[1])) <= 1, 'water level dropped');
});

test('lava next to water makes obsidian and steam', () => {
  const sim = createSim(M), L = M.id('lava'), W = M.id('water');
  // stone trough so the two liquids stay in contact
  for (let y = 0; y < 3; y++) for (let z = 19; z <= 24; z++) for (let x = 17; x <= 26; x++) {
    if (x === 17 || x === 26 || z === 19 || z === 24) sim.set(x, y, z, M.id('stone'));
  }
  for (let z = 20; z < 24; z++) for (let x = 18; x < 22; x++) sim.set(x, 0, z, L);
  for (let z = 20; z < 24; z++) for (let x = 22; x < 26; x++) sim.set(x, 0, z, W);
  const ev = allEvents(sim, 40);
  assert.ok(sim.count(M.id('obsidian')) > 0, 'obsidian formed');
  assert.ok(ev.has('lava-water'), 'lava-water event fired');
});

test('ice at high temperature melts', () => {
  const sim = createSim(M), ICE = M.id('ice'), W = M.id('water');
  for (let x = 20; x < 23; x++) sim.set(x, 0, 24, ICE, 360);
  const ev = allEvents(sim, 40);
  assert.equal(sim.count(ICE), 0, 'no ice left');
  assert.ok(sim.count(W) > 0, 'water appeared');
  assert.ok(ev.has('ice-melt'), 'ice-melt event fired');
});

test('water freezes when cooled, boils when heated', () => {
  const sim = createSim(M), W = M.id('water');
  sim.set(10, 0, 10, W, 250);
  sim.set(30, 0, 30, W, 420);
  const ev = allEvents(sim, 30);
  assert.ok(ev.has('water-freeze'), 'froze');
  assert.ok(ev.has('water-boil'), 'boiled');
});

test('oil floats on water', () => {
  const sim = createSim(M), OIL = M.id('oil'), W = M.id('water'), ST = M.id('stone');
  // 3x3 stone well, oil poured first, water on top
  for (let y = 0; y < 8; y++) for (let z = 19; z < 24; z++) for (let x = 19; x < 24; x++) {
    if (x === 19 || x === 23 || z === 19 || z === 23) sim.set(x, y, z, ST);
  }
  for (let z = 20; z < 23; z++) for (let x = 20; x < 23; x++) { sim.set(x, 0, z, OIL); sim.set(x, 1, z, OIL); sim.set(x, 2, z, W); sim.set(x, 3, z, W); }
  run(sim, 300);
  const minOil = Math.min(...cellsOf(sim, OIL).map((c) => c[1]));
  const maxW = Math.max(...cellsOf(sim, W).map((c) => c[1]));
  assert.ok(minOil > maxW, `oil (min y ${minOil}) above water (max y ${maxW})`);
});

test('wood burns into fire, smoke and ash', () => {
  const sim = createSim(M), WOOD = M.id('wood');
  for (let y = 0; y < 4; y++) for (let x = 20; x < 24; x++) sim.set(x, y, 20, WOOD);
  sim.set(22, 4, 20, M.id('fire'));
  const ev = allEvents(sim, 400);
  assert.ok(ev.has('fire-wood'), 'wood ignited');
  assert.ok(sim.count(WOOD) < 16, 'wood was consumed');
});

test('salt dissolves; brine boils off leaving salt', () => {
  const sim = createSim(M), W = M.id('water'), SALT = M.id('salt');
  for (let y = 0; y < 3; y++) for (let z = 7; z <= 13; z++) for (let x = 7; x <= 16; x++) {
    if (x === 7 || x === 16 || z === 7 || z === 13) sim.set(x, y, z, M.id('stone'));
  }
  for (let x = 8; x < 16; x++) for (let z = 8; z < 13; z++) sim.set(x, 0, z, W);
  sim.set(12, 1, 10, SALT);
  let ev = allEvents(sim, 100);
  assert.ok(ev.has('salt-dissolve'));
  const B = M.id('saltwater');
  sim.clear(); sim.set(5, 0, 5, B, 420);
  ev = allEvents(sim, 30);
  assert.ok(ev.has('brine-evaporate'));
  assert.ok(sim.count(SALT) === 1);
});

test('sand turns to glass when very hot', () => {
  const sim = createSim(M);
  sim.set(5, 0, 5, M.id('sand'), 2100);
  const ev = allEvents(sim, 60);
  assert.ok(ev.has('sand-glass'));
});

const Na = M.elId('Na'), Cl = M.elId('Cl'), Fe = M.elId('Fe'), H = M.elId('H'), O = M.elId('O');
if (Na) test('sodium floats on water and fizzes out hydrogen', () => {
  const sim = createSim(M), W = M.id('water');
  for (let y = 0; y < 4; y++) for (let z = 19; z <= 26; z++) for (let x = 19; x <= 26; x++) {
    if (x === 19 || x === 26 || z === 19 || z === 26) sim.set(x, y, z, M.id('stone')); else if (y < 2) sim.set(x, y, z, W);
  }
  sim.set(22, 5, 22, Na);
  const ev = allEvents(sim, 200);
  assert.ok(ev.has('alkali-water'));
  assert.equal(sim.count(Na), 0, 'sodium consumed');
});
if (Na && Cl) test('sodium + chlorine -> salt', () => {
  const sim = createSim(M);
  sim.set(10, 0, 10, M.id('stone'));
  sim.set(10, 1, 10, Na);
  for (let x = 9; x <= 11; x++) for (let z = 9; z <= 11; z++) sim.set(x, 2, z, Cl);
  const ev = allEvents(sim, 60);
  assert.ok(ev.has('alkali-halogen'));
  assert.ok(sim.count(M.id('salt')) >= 1);
});
if (Fe) test('iron in water rusts', () => {
  const sim = createSim(M), W = M.id('water');
  for (let y = 0; y < 4; y++) for (let z = 9; z <= 20; z++) for (let x = 9; x <= 20; x++) {
    if (x === 9 || x === 20 || z === 9 || z === 20) sim.set(x, y, z, M.id('stone'));
  }
  for (let z = 10; z < 20; z++) for (let x = 10; x < 20; x++) { sim.set(x, 0, z, Fe); sim.set(x, 1, z, W); sim.set(x, 2, z, W); }
  const ev = allEvents(sim, 300);
  assert.ok(ev.has('rust'));
});
if (H && O) test('hot hydrogen + oxygen explodes into steam', () => {
  const sim = createSim(M);
  for (let x = 20; x < 24; x++) for (let z = 20; z < 24; z++) { sim.set(x, 10, z, H); sim.set(x, 11, z, O); }
  sim.brush('heat', 22, 10, 22, 2); for (let k = 0; k < 8; k++) sim.brush('heat', 22, 10, 22, 2);
  const ev = allEvents(sim, 30);
  assert.ok(ev.has('h2-o2'));
});
if (M.elId('N')) test('nitrogen condenses when cooled', () => {
  const sim = createSim(M), N = M.elId('N');
  sim.set(5, 20, 5, N);
  run(sim, 2);
  for (let k = 0; k < 6; k++) { const i = sim.mat.indexOf(N); if (i >= 0) sim.temp[i] = 60; }
  const ev = allEvents(sim, 5);
  assert.ok(ev.has('el-condense') || ev.has('el-freeze'));
});

test('ice floats up through water', () => {
  const sim = createSim(M), ICE = M.id('ice'), W = M.id('water'), ST = M.id('stone');
  for (let y = 0; y < 10; y++) for (let z = 19; z < 24; z++) for (let x = 19; x < 24; x++) {
    if (x === 19 || x === 23 || z === 19 || z === 23) sim.set(x, y, z, ST);
    else sim.set(x, y, z, y === 0 && x === 21 && z === 21 ? ICE : W, y === 0 && x === 21 && z === 21 ? 250 : 276);
  }
  let top = 0;
  for (let k = 0; k < 40; k++) { sim.step(); for (const c of cellsOf(sim, ICE)) top = Math.max(top, c[1]); }
  const ice = [[0, top]];
  assert.ok(top >= 8, `ice rose to the surface (y ${ice[0]?.[1]})`);
});

if (Fe) test('granular element solids pile like sand', () => {
  const sim = createSim(M);
  for (let y = 10; y < 30; y++) sim.set(40, y, 40, Fe);
  run(sim, 200);
  const cells = cellsOf(sim, Fe);
  const foot = new Set(cells.map((c) => c[0] + ',' + c[2])).size;
  assert.equal(cells.length, 20);
  assert.ok(foot > 4 && Math.max(...cells.map((c) => c[1])) < 8, `iron piled (footprint ${foot})`);
});

test('settled regions go to sleep (chunk activity)', () => {
  const sim = createSim(M);
  buildScene(sim, M, 'default');
  run(sim, 400);
  const quiet = sim.stats.active;
  console.log(`    default scene after 400 ticks: ${quiet}/${sim.stats.chunks} chunks active`);
  assert.ok(quiet < sim.stats.chunks * 0.25, 'most chunks are asleep');
});

test('settled scene looks still (no swapping back and forth)', () => {
  const sim = createSim(M);
  buildScene(sim, M, 'default');
  run(sim, 600);
  const snap = sim.mat.slice();
  run(sim, 30);
  let changed = 0;
  for (let i = 0; i < sim.N; i++) if (sim.mat[i] !== snap[i]) changed++;
  console.log(`    cells changed over 30 ticks after settling: ${changed}`);
  assert.ok(changed < 10, 'scene is still');
});

test('volcano scene runs; mesher stays within caps; perf', () => {
  const sim = createSim(M);
  buildScene(sim, M, 'volcano');
  const mesher = createMesher(M, sim), buf = allocBuffers(sim.N);
  const tf = performance.now();
  const full = mesher.build('normal', buf);
  const fullMs = performance.now() - tf;
  const ev = new Set();
  let stepT = 0, meshT = 0, maxStep = 0;
  for (let k = 0; k < 480; k++) {
    const a = performance.now(); sim.step(); const b = performance.now();
    mesher.update('normal'); mesher.assemble(buf); const c = performance.now();
    if (k >= 240) { stepT += b - a; meshT += c - b; maxStep = Math.max(maxStep, b - a); }
    sim.drainEvents().forEach(([e]) => ev.add(e));
  }
  const c = mesher.assemble(buf);
  const ct = mesher.build('temp', buf);
  console.log(`    ${sim.W}x${sim.H}x${sim.D}: step ${(stepT / 240).toFixed(2)} ms/tick (max ${maxStep.toFixed(1)}), incremental mesh+assemble ${(meshT / 240).toFixed(2)} ms, full remesh ${fullMs.toFixed(1)} ms, active chunks ${sim.stats.active}/${sim.stats.chunks}`);
  console.log('    instances', c, 'heat view', ct, '| full at start', full);
  console.log('    events', [...ev].join(','));
  assert.ok(c.lit > 1000 && c.glow > 0, 'has visible voxels and glowing lava');
  assert.ok(ev.has('lava-water'), 'lava reached the lake');
  assert.ok(stepT / 240 < 25, 'tick fast enough for 24 tps');
});

test('default scene + DDA pick hits the ground and voxels', () => {
  const sim = createSim(M);
  buildScene(sim, M, 'default');
  const dims = [sim.W, sim.H, sim.D], cx = sim.W / 2 + 0.5, cz = sim.D / 2 + 0.5;
  const hit = raycastGrid(dims, (i) => sim.mat[i] !== 0, [cx, sim.H + 10, cz], [0, -1, 0]);
  assert.ok(hit && hit.hit && hit.normal[1] === 1, 'hit stone top');
  assert.equal(sim.mat[sim.idx(...hit.hit)], M.id('stone'));
  assert.deepEqual(hit.place, [hit.hit[0], hit.hit[1] + 1, hit.hit[2]]);
  const g = raycastGrid(dims, (i) => sim.mat[i] !== 0, [2.5, sim.H + 10, 2.5], [0, -1, 0]);
  assert.ok(g && g.ground && g.place[1] === 0, 'ground hit');
});

console.log(`\n${passed} tests passed`);
