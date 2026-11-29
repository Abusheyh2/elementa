// Simplified fusion model. Pure functions, no DOM (tested in node).
//
// Energies shown to the player are LAB-frame beam energies in MeV.
// Barrier estimate (center of mass):  V ≈ 1.44·Z₁·Z₂ / (1.2·(A₁^⅓ + A₂^⅓) + 2)  MeV
// CM → lab (beam hits a target at rest):  E_lab = E_cm · (A_target + A_beam) / A_target
import { TARGETS, BEAMS, HEAVY, recipeFor, RECIPES } from './recipes.js';

export const PITY_AFTER = 3;   // in-window failures before the next in-window shot is guaranteed

export function coulombBarrierCM(z1, a1, z2, a2) {
  return (1.44 * z1 * z2) / (1.2 * (Math.cbrt(a1) + Math.cbrt(a2)) + 2);
}

export const cmToLab = (eCm, aTarget, aBeam) => (eCm * (aTarget + aBeam)) / aTarget;

// Upper edge of the sweet spot as a multiple of the barrier: 1.06 at Z 104, 1.03 at Z 118.
export const hiFactor = (z) => 1.06 - (0.03 * Math.min(14, Math.max(0, z - 104))) / 14;

// Energy model for a target/beam isotope pair. Slider range scales with the barrier.
export function energyModel(target, beam, productZ = target.z + beam.z) {
  const barrierCM = coulombBarrierCM(target.z, target.A, beam.z, beam.A);
  const barrier = cmToLab(barrierCM, target.A, beam.A);
  return {
    barrierCM,
    barrier,                          // lab MeV
    lo: barrier,                      // sweet spot, lab MeV
    // at least 3 MeV wide so light (alpha) beams stay hittable with 1 MeV slider steps
    hi: Math.max(barrier * hiFactor(productZ), barrier + 3),
    min: Math.floor((barrier * 0.7) / 5) * 5,
    max: Math.ceil((barrier * 1.4) / 5) * 5,
  };
}

// Game-compressed per-shot odds inside the window: 45% at Z 104 down to 12% at Z 118.
export const successChance = (z) => 0.45 - (0.33 * Math.min(14, Math.max(0, z - 104))) / 14;

const findT = (s) => TARGETS.find((t) => t.symbol === s);
const findB = (s) => BEAMS.find((b) => b.symbol === s);

// What would this pair make? status: 'ok' | 'norecipe' | 'low' | 'high' | 'incomplete'
export function analyzeCombo(targetSym, beamSym) {
  const t = findT(targetSym); const b = findB(beamSym);
  if (!t || !b) return { status: 'incomplete' };
  const recipe = recipeFor(targetSym, beamSym);
  const sum = t.z + b.z;
  const heavy = HEAVY[sum];
  const target = recipe ? recipe.target : { symbol: t.symbol, z: t.z, A: t.A };
  const beam = recipe ? recipe.beam : { symbol: b.symbol, z: b.z, A: b.A };
  let status = 'ok';
  if (!recipe) status = sum > 118 ? 'high' : sum < 104 ? 'low' : 'norecipe';
  return {
    status, sum, recipe, target, beam,
    productSymbol: heavy?.[0] || null,
    productName: heavy?.[1] || null,
    energy: energyModel(target, beam, sum),
  };
}

// Suggest the real lab reaction for a product Z (closest recipe in range).
export function suggestionFor(sum) {
  const exact = RECIPES.find((r) => r.z === sum);
  if (exact) return exact;
  const z = Math.min(118, Math.max(104, sum));
  return RECIPES.find((r) => r.z === z) || null;
}

// Decide one shot. `fails` = in-window failures so far for this recipe (pity counter).
// Returns { outcome: 'success'|'low'|'high'|'combo'|'unlucky', chance, pity }
export function evaluateShot(combo, energy, fails = 0, rng = Math.random) {
  if (!combo || combo.status !== 'ok') return { outcome: 'combo', chance: 0, pity: false };
  const { lo, hi } = combo.energy;
  if (energy < lo) return { outcome: 'low', chance: 0, pity: false };
  if (energy > hi) return { outcome: 'high', chance: 0, pity: false };
  const chance = successChance(combo.recipe.z);
  if (fails >= PITY_AFTER) return { outcome: 'success', chance, pity: true };
  return { outcome: rng() < chance ? 'success' : 'unlucky', chance, pity: false };
}
