// Run: node src/screens/accelerator/recipes.test.mjs
import assert from 'node:assert/strict';
import { RECIPES, TARGETS, BEAMS, HEAVY, recipeFor, recipeForProduct, equationOf } from './recipes.js';
import { energyModel, analyzeCombo, evaluateShot, successChance, coulombBarrierCM, cmToLab, PITY_AFTER } from './physics.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };

test('every element 104–118 has a recipe', () => {
  for (let z = 104; z <= 118; z++) assert.ok(RECIPES.some((r) => r.z === z), `missing Z ${z}`);
});

test('proton numbers balance: Z_target + Z_beam = Z_product', () => {
  for (const r of RECIPES) {
    assert.equal(r.target.z + r.beam.z, r.z, r.id);
    assert.equal(HEAVY[r.z][0], r.product, r.id);
    assert.equal(r.chain[0].z, r.z, `${r.id} chain starts at product`);
    assert.equal(r.chain[0].A, r.A, `${r.id} chain starts at product isotope`);
  }
});

test('mass numbers balance: A_target + A_beam = A_product + evaporated neutrons', () => {
  for (const r of RECIPES) {
    assert.ok(r.neutrons >= 1 && r.neutrons <= 5, r.id);
    assert.equal(r.target.A + r.beam.A, r.A + r.neutrons, r.id);
  }
});

test('recipe target/beam elements exist in pickers with matching Z', () => {
  for (const r of RECIPES) {
    const t = TARGETS.find((x) => x.symbol === r.target.symbol);
    const b = BEAMS.find((x) => x.symbol === r.beam.symbol);
    assert.ok(t && t.z === r.target.z, r.id);
    assert.ok(b && b.z === r.beam.z, r.id);
  }
});

test('decay chains: alpha drops Z by 2 and A by 4; electron capture drops Z by 1', () => {
  for (const r of RECIPES) {
    assert.ok(r.chain.length >= (r.z >= 104 ? 3 : 2), r.id);
    for (let i = 0; i < r.chain.length - 1; i++) {
      const a = r.chain[i]; const b = r.chain[i + 1];
      assert.ok(['α', 'EC'].includes(a.mode), `${r.id} step ${i} mode`);
      assert.equal(b.z, a.z - (a.mode === 'α' ? 2 : 1), `${r.id} step ${i} Z`);
      assert.equal(b.A, a.A - (a.mode === 'α' ? 4 : 0), `${r.id} step ${i} A`);
      assert.equal(HEAVY[b.z]?.[0] ?? b.symbol, b.symbol, `${r.id} step ${i} symbol`);
    }
    assert.ok(['SF', 'EC', '…'].includes(r.chain.at(-1).mode), `${r.id} terminal`);
  }
});

test('energy windows are sane', () => {
  for (const r of RECIPES) {
    const e = energyModel(r.target, r.beam, r.z);
    assert.ok(e.barrierCM > 10 && e.barrierCM < 300, `${r.id} barrier ${e.barrierCM}`);  // alpha beams sit near 20 MeV
    assert.ok(e.barrier > e.barrierCM, `${r.id} lab > cm`);
    assert.ok(e.lo < e.hi, r.id);
    if (e.lo * 0.03 >= 3) assert.ok(e.hi / e.lo <= 1.0601 && e.hi / e.lo >= 1.0299, `${r.id} width`);
    else assert.ok(e.hi - e.lo >= 3 && e.hi / e.lo <= 1.2, `${r.id} light-beam width`);
    assert.ok(e.min < e.lo && e.hi < e.max, `${r.id} window inside slider`);
    const ints = Math.floor(e.hi) - Math.ceil(e.lo) + 1;
    assert.ok(ints >= 3, `${r.id} window holds ${ints} integer MeV values`);
  }
  // heavier products get narrower windows
  const w = (sym) => { const r = recipeForProduct(sym); const e = energyModel(r.target, r.beam, r.z); return e.hi / e.lo; };
  assert.ok(w('Og') < w('Rf'));
});

test('barrier formula spot check (Cf-249 + Ca-48 ≈ 203 MeV CM, ≈ 242 MeV lab)', () => {
  const cm = coulombBarrierCM(98, 249, 20, 48);
  assert.ok(Math.abs(cm - 202.9) < 1, String(cm));
  assert.ok(Math.abs(cmToLab(cm, 249, 48) - 242) < 2);
});

test('combo analysis', () => {
  assert.equal(analyzeCombo('Cf', 'Ca').status, 'ok');
  assert.equal(analyzeCombo('Cf', 'Ca').productName, 'Oganesson');
  assert.equal(analyzeCombo('Cf', 'Zn').status, 'high');
  assert.equal(analyzeCombo('Pb', 'C').status, 'low');
  assert.equal(analyzeCombo('Pb', 'Cr').status, 'norecipe');   // 106 but not in our list
  assert.equal(analyzeCombo('Pb', null).status, 'incomplete');
  assert.equal(analyzeCombo('Bi', 'Ni').recipe.beam.A, 64);
  assert.equal(recipeFor('Pb', 'Ni').beam.A, 62);
});

test('shot outcomes and pity rule', () => {
  const c = analyzeCombo('Cf', 'Ca');
  const mid = (c.energy.lo + c.energy.hi) / 2;
  assert.equal(evaluateShot(c, c.energy.lo - 1, 0).outcome, 'low');
  assert.equal(evaluateShot(c, c.energy.hi + 1, 0).outcome, 'high');
  assert.equal(evaluateShot(analyzeCombo('Pb', 'Cr'), 100, 0).outcome, 'combo');
  assert.equal(evaluateShot(c, mid, 0, () => 0.99).outcome, 'unlucky');
  assert.equal(evaluateShot(c, mid, 0, () => 0.01).outcome, 'success');
  const p = evaluateShot(c, mid, PITY_AFTER, () => 0.99);
  assert.equal(p.outcome, 'success'); assert.equal(p.pity, true);
  assert.ok(Math.abs(successChance(104) - 0.45) < 1e-9 && Math.abs(successChance(118) - 0.12) < 1e-9);
});

test('equations render', () => {
  assert.equal(equationOf(recipeForProduct('Og')), '²⁴⁹Cf + ⁴⁸Ca → ²⁹⁴Og + 3n');
});

console.log(`\n${n} tests passed`);
for (const r of RECIPES) {
  const e = energyModel(r.target, r.beam, r.z);
  console.log(`${r.id.padEnd(7)} ${equationOf(r).padEnd(28)} barrier ${e.barrierCM.toFixed(1)} CM / ${e.barrier.toFixed(1)} lab  window ${e.lo.toFixed(1)}–${e.hi.toFixed(1)}  slider ${e.min}–${e.max}  p=${successChance(r.z).toFixed(2)}`);
}
