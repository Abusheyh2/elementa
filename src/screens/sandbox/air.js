// Coarse air grid: pressure, velocity and temperature, one cell per AC x AC dots. Pure JS, no DOM.
// u[i] is the flow from cell i to the one on its right, v[i] to the one below. Speeds are dots per tick.
export const AC = 4, AMBIENT_AIR = 298.15;
const WAVE = 0.35, P_LOSS = 0.994, V_LOSS = 0.985, LIFT = 3e-5, MAX_P = 90, MAX_V = 7;
const clamp = (x, m) => (x > m ? m : x < -m ? -m : x);

export function createAir(AW, AH) {
  const N = AW * AH;
  const p = new Float32Array(N), u = new Float32Array(N), v = new Float32Array(N), t = new Float32Array(N).fill(AMBIENT_AIR);
  const u2 = new Float32Array(N), v2 = new Float32Array(N), t2 = new Float32Array(N);
  const block = new Uint8Array(N);
  const air = { AW, AH, N, p, u, v, t, block, calm: true };

  /** One tick. Does nothing while the air is still. */
  air.step = () => {
    let big = 0, warm = 0;
    for (let i = 0; i < N; i++) { const a = Math.abs(p[i]) + Math.abs(u[i]) + Math.abs(v[i]); if (a > big) big = a; const w = Math.abs(t[i] - AMBIENT_AIR); if (w > warm) warm = w; }
    air.calm = big < 0.02 && warm < 3;
    if (air.calm) { if (big) { p.fill(0); u.fill(0); v.fill(0); } return; }

    for (let y = 0; y < AH; y++) for (let x = 0, i = y * AW; x < AW; x++, i++) {
      const b = block[i];
      u[i] = x === AW - 1 || b || block[i + 1] ? 0 : clamp((u[i] + (p[i] - p[i + 1]) * WAVE) * V_LOSS, MAX_V);
      // warm air is lighter and rises
      v[i] = y === AH - 1 || b || block[i + AW] ? 0 : clamp((v[i] + (p[i] - p[i + AW]) * WAVE - clamp((t[i] - AMBIENT_AIR) * LIFT, 0.05)) * V_LOSS, MAX_V);
    }
    for (let y = 0; y < AH; y++) for (let x = 0, i = y * AW; x < AW; x++, i++) {
      const flow = (x ? u[i - 1] : 0) - u[i] + (y ? v[i - AW] : 0) - v[i];
      p[i] = clamp((p[i] + flow * WAVE) * P_LOSS, MAX_P);
      if (!x || !y || x === AW - 1 || y === AH - 1) { p[i] *= 0.6; t[i] += (AMBIENT_AIR - t[i]) * 0.2; }   // the world is open to the outside
    }
    // carry velocity and heat along with the flow, and blur them slightly
    for (let y = 0; y < AH; y++) for (let x = 0, i = y * AW; x < AW; x++, i++) {
      if (block[i]) { u2[i] = v2[i] = 0; t2[i] = t[i]; continue; }
      const cu = (u[i] + (x ? u[i - 1] : u[i])) / 2, cv = (v[i] + (y ? v[i - AW] : v[i])) / 2;
      let sx = x - cu / AC, sy = y - cv / AC;
      sx = sx < 0 ? 0 : sx > AW - 1.001 ? AW - 1.001 : sx; sy = sy < 0 ? 0 : sy > AH - 1.001 ? AH - 1.001 : sy;
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, a = iy * AW + ix, b = a + AW;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const l = x ? i - 1 : i, r = x < AW - 1 ? i + 1 : i, up = y ? i - AW : i, dn = y < AH - 1 ? i + AW : i;
      u2[i] = (u[a] * w00 + u[a + 1] * w10 + u[b] * w01 + u[b + 1] * w11) * 0.96 + (u[l] + u[r] + u[up] + u[dn]) * 0.01;
      v2[i] = (v[a] * w00 + v[a + 1] * w10 + v[b] * w01 + v[b + 1] * w11) * 0.96 + (v[l] + v[r] + v[up] + v[dn]) * 0.01;
      const tl = block[l] ? t[i] : t[l], tr = block[r] ? t[i] : t[r], tu = block[up] ? t[i] : t[up], td = block[dn] ? t[i] : t[dn];
      const tn = (t[a] * w00 + t[a + 1] * w10 + t[b] * w01 + t[b + 1] * w11) * 0.92 + (tl + tr + tu + td) * 0.02;
      t2[i] = tn + (AMBIENT_AIR - tn) * 0.004;
    }
    u.set(u2); v.set(v2); t.set(t2);
  };
  air.clear = () => { p.fill(0); u.fill(0); v.fill(0); t.fill(AMBIENT_AIR); };
  return air;
}
