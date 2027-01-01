// The air in a sealed world: a coarse grid, one cell per AC x AC dots. Pure JS, no DOM. The movement itself is in engine.cpp.
//
// Every cell holds an amount of air m, its heat e (amount x kelvin) and its oxygen o. These three only ever move from
// cell to cell, so nothing is lost: the walls, floor and ceiling let neither air nor heat through. Pressure follows
// from the gas law, p ~ m·T. u[i] is the flow to the cell on the right, v[i] to the one below, in dots per tick.
import { CALM } from './engine.js';

export const AC = 4, ROOM = 298.15, OXYGEN = 0.2095;     // fresh air: 78% nitrogen, 21% oxygen, 1% argon and other gases
export const ATM = 6;                                     // one atmosphere in the units of p
export const CAP = 10;                                    // heat (in dot units) that warms one cell of normal air by 1 K

export function createAir(AW, AH, { mem, sync, heat }) {
  const N = AW * AH, { I, D, m, e, o, p, t, u, v, block, gas } = mem;
  const air = { AW, AH, N, m, e, o, p, t, u, v, block, gas, sync, heat, get calm() { return !!I[CALM]; }, set calm(x) { I[CALM] = x ? 1 : 0; }, get mean() { return D[0]; } };
  air.fresh = () => { m.fill(1); e.fill(ROOM); o.fill(OXYGEN); u.fill(0); v.fill(0); air.calm = true; sync(); };

  // ---- what dots do to the air; all amounts are in dot units (heat capacity x kelvin)
  // heat(i, q) warms (q > 0) or cools a cell and returns the heat that really went in: air cannot get colder than 3 K.
  /** A dot with heat capacity c and temperature T becomes part of the air, and the other way round: take returns the heat (above 25 °C) it removed. */
  air.add = (i, c, T, oxygen = 0, share = 1) => { const d = c / CAP * share; o[i] += oxygen; m[i] += d; e[i] += c * (T - ROOM) / CAP + d * ROOM; air.calm = false; };      // share: how much of c really was air
  air.take = (i, c) => { const d = Math.min(c / CAP, m[i] * 0.2), T = e[i] / m[i]; air.taken = o[i] / m[i] * d; air.share = d * CAP / c; o[i] -= air.taken; m[i] -= d; e[i] -= d * T; return d * CAP * (T - ROOM); };      // taken: the oxygen in it; share: how much of c there was
  /** Take d of air (ox of it oxygen) out of a cell, and return its heat above 25 °C. */
  air.draw = (i, d, ox) => { const T = e[i] / m[i]; m[i] -= d; e[i] -= d * T; o[i] -= ox; air.calm = false; return d * CAP * (T - ROOM); };
  air.oxygen = (i) => o[i] / m[i];
  air.breathe = (i, a) => { o[i] = Math.max(0, Math.min(m[i], o[i] - a)); };
  air.totals = () => { let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { a += m[i]; b += e[i]; c += o[i]; } return { amount: a / N, T: b / a, oxygen: c / a, atm: 1 + air.mean / ATM, heat: (b - a * ROOM) * CAP }; };

  /** Spread a given amount of air evenly, for saved worlds. */
  air.even = (amount, T, oxygen) => { m.fill(amount); e.fill(amount * T); o.fill(amount * oxygen); u.fill(0); v.fill(0); air.calm = false; air.sync(); };
  const FIELDS = ['m', 'e', 'o', 'u', 'v'];
  air.snapshot = () => Object.fromEntries(FIELDS.map((k) => [k, air[k].slice()]));
  air.restore = (s) => { for (const k of FIELDS) air[k].set(s[k]); air.calm = false; air.sync(); };
  air.fresh();
  return air;
}
