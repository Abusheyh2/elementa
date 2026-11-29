// Node tests for the refinery's pure helpers: `node src/screens/refinery/util.test.mjs`
import assert from 'node:assert/strict';
import {
  blackbodyHex, glowIntensity, hexToRgb, parseFormula, parseEquation, pitchForMass, targetTemp,
  purityFrom, boilingAt, createHeater, createBandScore,
} from './util.js';

// black-body glow: nothing below the Draper point, red -> orange -> yellow -> white
assert.equal(glowIntensity(505), 0);                       // tin melts without glowing
assert.ok(glowIntensity(1900) > 0.95);                     // iron is white-hot
const [r1, g1] = hexToRgb(blackbodyHex(1000));
const [r2, g2, b2] = hexToRgb(blackbodyHex(2200));
assert.ok(r1 > g1 * 3, 'dull/cherry red at 1000 K');
assert.ok(r2 > 240 && g2 > 230 && b2 > 200, 'near white at 2200 K');
for (let k = 800; k < 2000; k += 100) assert.ok(hexToRgb(blackbodyHex(k + 100))[1] >= hexToRgb(blackbodyHex(k))[1], 'green rises with T');

// formulas + equations
assert.deepEqual(parseFormula('Fe₂O₃'), ['Fe', 'Fe', 'O', 'O', 'O']);
assert.equal(parseFormula('Ca₃(PO₄)₂').length, 13);
const fe = parseEquation('Fe₂O₃ + 3CO → 2Fe + 3CO₂', 'Fe');
assert.ok(fe.balanced && fe.reactants[1].coef === 3 && fe.products[0].formula === 'Fe');
assert.equal(parseEquation('2PbS + 3O₂ → 2PbO + 2SO₂; PbO + C → Pb + CO', 'Pb').text, 'PbO + C → Pb + CO');
assert.equal(parseEquation('liquid air → N₂'), null);
assert.equal(parseEquation(null), null);

// misc
assert.ok(pitchForMass(1) > pitchForMass(55.8) && pitchForMass(55.8) > pitchForMass(238));
assert.ok(targetTemp(1811) > 1811 && targetTemp(505) > 505);
assert.equal(purityFrom([]), 99.9);
assert.equal(purityFrom([{ value: 0.5, weight: 10 }]), 94.9);
assert.equal(boilingAt(88, [{ boilK: 77 }, { boilK: 87 }, { boilK: 90 }]).boilK, 87);

// heater: ~2 pumps/s holds iron's band, mashing overshoots
const target = targetTemp(1811); const max = target * 1.3;
const run = (rate) => { const h = createHeater({ max }); let acc = 0; for (let t = 0; t < 25; t += 1 / 60) { acc += 1 / 60; if (acc > 1 / rate) { acc = 0; h.pump(); } h.update(1 / 60); } return h.T; };
assert.ok(Math.abs(run(2) - target) < 130, 'steady pumping holds the band');
assert.ok(run(6) > target + 200, 'mashing overheats');
const bs = createBandScore(10, 20); bs.update(5, 1); bs.update(15, 2); bs.update(25, 2);
assert.equal(bs.score, 0.5);

console.log('refinery util tests passed');
