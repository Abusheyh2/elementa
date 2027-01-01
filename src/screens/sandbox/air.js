// The air in a sealed world: a coarse grid, one cell per AC x AC dots. Pure JS, no DOM.
//
// Every cell holds an amount of air m, its heat e (amount x kelvin) and its oxygen o. These three only ever move from
// cell to cell, so nothing is lost: the walls, floor and ceiling let neither air nor heat through. Pressure follows
// from the gas law, p ~ m·T. u[i] is the flow to the cell on the right, v[i] to the one below, in dots per tick.
export const AC = 4, ROOM = 298.15, OXYGEN = 0.2095;     // fresh air: 78% nitrogen, 21% oxygen, 1% argon and other gases
export const ATM = 6;                                     // one atmosphere in the units of p
export const CAP = 10;                                    // heat (in dot units) that warms one cell of normal air by 1 K
const WAVE = 0.24, V_LOSS = 0.975, LIFT = 0.05, MIX = 0.02, STIR = 0.15, MAX_V = 7, MAX_FLOW = 0.22, GAS_PUSH = 0.22;
const clamp = (x, m) => (x > m ? m : x < -m ? -m : x);

export function createAir(AW, AH) {
  const N = AW * AH;
  const m = new Float64Array(N), e = new Float64Array(N), o = new Float64Array(N);
  const p = new Float32Array(N), t = new Float32Array(N), u = new Float32Array(N), v = new Float32Array(N), u2 = new Float32Array(N), v2 = new Float32Array(N);
  const shutR = new Uint8Array(N), shutD = new Uint8Array(N);   // faces (to the right, downwards) closed by solid dots on the cell borders
  const block = new Uint8Array(N), gas = new Float32Array(N);   // gas: loose gas dots around each cell, smoothed; they take part in the pressure
  const air = { AW, AH, N, m, e, o, p, t, u, v, block, shutR, shutD, gas, calm: true, mean: 0, tick: 0 };

  /** Work out temperature and pressure from what the cells hold. */
  air.sync = () => {
    let sum = 0, n = 0;
    for (let i = 0; i < N; i++) { t[i] = e[i] / m[i]; p[i] = ATM * (e[i] / ROOM - 1) + GAS_PUSH * gas[i]; if (!block[i]) { sum += p[i]; n++; } }
    air.mean = n ? sum / n : 0;
  };
  air.fresh = () => { m.fill(1); e.fill(ROOM); o.fill(OXYGEN); u.fill(0); v.fill(0); air.calm = true; air.sync(); };

  // ---- what dots do to the air; all amounts are in dot units (heat capacity x kelvin)
  /** Warm (q > 0) or cool a cell. Returns the heat that really went in: air cannot get colder than 3 K. */
  air.heat = (i, q) => { const d = Math.max(q / CAP, m[i] * 3 - e[i]); e[i] += d; if (q > 0.5 || q < -0.5) air.calm = false; return d * CAP; };
  /** A dot with heat capacity c and temperature T becomes part of the air, and the other way round: take returns the heat (above 25 °C) it removed. */
  air.add = (i, c, T) => { m[i] += c / CAP; e[i] += c * T / CAP; air.calm = false; };
  air.take = (i, c) => { const d = Math.min(c / CAP, m[i] * 0.2), T = e[i] / m[i]; m[i] -= d; e[i] -= d * T; return d * CAP * (T - ROOM); };
  air.oxygen = (i) => o[i] / m[i];
  air.breathe = (i, a) => { o[i] = Math.max(0, Math.min(m[i], o[i] - a)); };
  air.totals = () => { let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { a += m[i]; b += e[i]; c += o[i]; } return { amount: a / N, T: b / a, oxygen: c / a, atm: 1 + air.mean / ATM, heat: (b - a * ROOM) * CAP }; };

  /** One tick. Does nothing while the air is still and evenly warm. */
  air.step = () => {
    air.tick++; air.sync();
    let big = 0, hot = 0, cold = 1e9, mean = 0, n = 0;
    for (let i = 0; i < N; i++) { if (block[i]) continue; const a = Math.abs(p[i] - air.mean) + Math.abs(u[i]) + Math.abs(v[i]); if (a > big) big = a; if (t[i] > hot) hot = t[i]; if (t[i] < cold) cold = t[i]; mean += m[i]; n++; }
    air.calm = big < 0.03 && hot - cold < 2; if (air.calm || !n) { u.fill(0); v.fill(0); return; }
    mean /= n;
    // (dense air is harder to move, and hot air is slowed down: dividing by amount x temperature keeps every pressure wave
    // slower than one cell per tick. Without it, squeezed air overshoots and the pressure turns into a checkerboard.)
    // pressure differences and weight set the air in motion; nothing passes walls or solid blocks
    for (let y = 0; y < AH; y++) for (let x = 0, i = y * AW; x < AW; x++, i++) {
      const r = i + 1, d = i + AW;
      u[i] = x === AW - 1 || block[i] || block[r] || shutR[i] ? 0 : clamp((u[i] + (p[i] - p[r]) * WAVE / Math.max(1, (e[i] + e[r]) / 2 / ROOM)) * V_LOSS, MAX_V);
      v[i] = y === AH - 1 || block[i] || block[d] || shutD[i] ? 0 : clamp((v[i] + (p[i] - p[d]) * WAVE / Math.max(1, (e[i] + e[d]) / 2 / ROOM) + clamp((m[i] + m[d]) / 2 - mean, 1) * LIFT) * V_LOSS, MAX_V);
    }
    // the flow carries its own momentum
    for (let y = 0; y < AH; y++) for (let x = 0, i = y * AW; x < AW; x++, i++) {
      if (block[i]) { u2[i] = v2[i] = 0; continue; }
      const cu = (u[i] + (x ? u[i - 1] : 0)) / 2, cv = (v[i] + (y ? v[i - AW] : 0)) / 2;
      let sx = x - cu / AC, sy = y - cv / AC;
      sx = sx < 0 ? 0 : sx > AW - 1.001 ? AW - 1.001 : sx; sy = sy < 0 ? 0 : sy > AH - 1.001 ? AH - 1.001 : sy;
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, a = iy * AW + ix, b = a + AW, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const l = x ? i - 1 : i, r = x < AW - 1 ? i + 1 : i, up = y ? i - AW : i, dn = y < AH - 1 ? i + AW : i;
      u2[i] = x === AW - 1 || block[r] || shutR[i] ? 0 : (u[a] * w00 + u[a + 1] * w10 + u[b] * w01 + u[b + 1] * w11) * 0.94 + (u[l] + u[r] + u[up] + u[dn]) * 0.015;
      v2[i] = y === AH - 1 || block[dn] || shutD[i] ? 0 : (v[a] * w00 + v[a + 1] * w10 + v[b] * w01 + v[b + 1] * w11) * 0.94 + (v[l] + v[r] + v[up] + v[dn]) * 0.015;
    }
    u.set(u2); v.set(v2);
    // move air, heat and oxygen across every face. What leaves one cell arrives in the next.
    const back = air.tick & 1;
    for (let k = 0; k < N; k++) {
      const i = back ? N - 1 - k : k; if (block[i]) continue;
      if ((i + 1) % AW && !block[i + 1] && !shutR[i]) trade(i, i + 1, u[i] / AC);
      if (i + AW < N && !block[i + AW] && !shutD[i]) trade(i, i + AW, v[i] / AC);
    }
    air.sync();
  };
  function trade(a, b, w) {
    const f = clamp(w, MAX_FLOW);
    if (f > 0) { const dm = m[a] * f, de = e[a] * f, q = o[a] * f; m[a] -= dm; m[b] += dm; e[a] -= de; e[b] += de; o[a] -= q; o[b] += q; } else if (f < 0) { const dm = -m[b] * f, de = -e[b] * f, q = -o[b] * f; m[b] -= dm; m[a] += dm; e[b] -= de; e[a] += de; o[b] -= q; o[a] += q; }
    const s = MIX * Math.min(m[a], m[b]), dT = s * (e[a] / m[a] - e[b] / m[b]), dO = STIR * Math.min(m[a], m[b]) * (o[a] / m[a] - o[b] / m[b]);      // neighbours also mix a little, oxygen faster because flames stir the air
    e[a] -= dT; e[b] += dT; o[a] -= dO; o[b] += dO;
  }
  /** Spread a given amount of air evenly, for saved worlds. */
  air.even = (amount, T, oxygen) => { m.fill(amount); e.fill(amount * T); o.fill(amount * oxygen); u.fill(0); v.fill(0); air.calm = false; air.sync(); };
  const FIELDS = ['m', 'e', 'o', 'u', 'v'];
  air.snapshot = () => Object.fromEntries(FIELDS.map((k) => [k, air[k].slice()]));
  air.restore = (s) => { for (const k of FIELDS) air[k].set(s[k]); air.calm = false; air.sync(); };
  air.fresh();
  return air;
}
