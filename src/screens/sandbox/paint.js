// Turns the powder world into pixels (RGBA, one per dot) and a small glow map. Pure: typed arrays only.
import { KIND, RC, hexToRgb } from './materials.js';
import { AC } from './air.js';

export const TEMP_STOPS = [
  [3, '#1a1f78'], [150, '#2140d8'], [250, '#4f9bff'], [298, '#2b3550'], [380, '#fff27a'],
  [600, '#ffc23c'], [1000, '#ff8a2a'], [1600, '#ff4a1f'], [2500, '#d01838'], [4500, '#ff6ae0'],
];
const ramp = (stops, size, span) => {
  const lut = new Uint32Array(size), c = stops.map((s) => [s[0], hexToRgb(s[1])]);
  for (let i = 0; i < size; i++) {
    const t = i * span; let k = 0; while (k < c.length - 2 && t > c[k + 1][0]) k++;
    const f = Math.max(0, Math.min(1, (t - c[k][0]) / (c[k + 1][0] - c[k][0])));
    lut[i] = pack(...[0, 1, 2].map((q) => (c[k][1][q] + (c[k + 1][1][q] - c[k][1][q]) * f) * 255));
  }
  return lut;
};
const pack = (r, g, b) => (255 << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0;
const HEAT = ramp(TEMP_STOPS, 600, 8);
const HOT = ramp([[700, '#300500'], [900, '#7a1400'], [1150, '#d03a00'], [1500, '#ff8420'], [2100, '#ffd070'], [3000, '#fff6e0']], 400, 10);
const FLAME = ramp([[0, '#7a1c00'], [8, '#e04a08'], [18, '#ffb030'], [32, '#fff0a8']], 40, 1);
const PH = ramp([[0, '#ff3b30'], [70, '#ff9a2e'], [110, '#d8e04a'], [128, '#3fbf5f'], [180, '#3f8fe0'], [255, '#7a3fe0']], 256, 1);
const BACK = pack(10, 13, 24);

export function createPainter(M, sim) {
  const { W, H, map, A, air } = sim, { mat, temp, life, aux, chg } = A, { AW, AH } = air;
  const shade = new Uint32Array(256 * 4), { rc, kind, glows, rgb, glowRgb, flameRgb, hasFlame, inert } = M, { FIRE, LIQUID, GAS } = KIND;
  const tone = (arr, m, f) => pack(...[0, 1, 2].map((q) => Math.min(255, arr[m * 3 + q] * 255 * f)));
  for (let m = 1; m < 256; m++) if (M.defs[m]) { const k = kind[m], s = k === LIQUID ? 0.03 : k === GAS ? 0.05 : 0.1; for (let q = 0; q < 4; q++) shade[m * 4 + q] = tone(rgb, m, 1 - s + q * s * 0.7); }
  const grain = new Uint8Array(W * H).map(() => Math.random() * 4);
  const LAMP_ON = pack(255, 244, 190), SPARK = pack(255, 255, 150), ARC = pack(214, 232, 255), LEAF = pack(112, 214, 92);

  /** view: normal | heat | air. out: Uint32Array(W*H); glow: Uint8ClampedArray(AW*AH*4) or null. Returns whether anything glows. */
  return function paint(view, out, glow) {
    let lit = false;
    if (glow) glow.fill(0);
    const shine = (c, r, g, b, f) => { const x = ((c % W) / AC) | 0, y = ((c / W) / AC) | 0, i = (y * AW + x) * 4; glow[i] += r * f; glow[i + 1] += g * f; glow[i + 2] += b * f; glow[i + 3] = 255; lit = true; };
    if (view === 'heat') {
      for (let c = 0; c < map.length; c++) { const i = map[c] - 1, t = i < 0 ? air.t[(((c / W) | 0) / AC | 0) * AW + ((c % W) / AC | 0)] : temp[i]; const v = HEAT[Math.min(599, t / 8 | 0)]; out[c] = i < 0 ? dim(v) : v; }
      return false;
    }
    if (view === 'air') {
      for (let y = 0, c = 0; y < H; y++) for (let x = 0; x < W; x++, c++) {
        const a = ((y / AC) | 0) * AW + ((x / AC) | 0), p = air.p[a] * 14, i = map[c] - 1;
        let r = 10, g = 13 + (p > 0 ? Math.min(190, p) : 0), b = 24 + (p < 0 ? Math.min(210, -p) : 0);
        const u = air.u[a], v = air.v[a], sp = Math.abs(u) + Math.abs(v);
        if (sp > 0.15 && x % 12 === 6 && y % 12 === 6) { const f = Math.min(5, sp * 3), q = Math.hypot(u, v) || 1; for (let s = 0; s <= f; s++) { const X = Math.round(x + u / q * s), Y = Math.round(y + v / q * s); if (X >= 0 && Y >= 0 && X < W && Y < H) arrows.push(Y * W + X); } }
        if (i >= 0) { const m = shade[mat[i] * 4]; r = (m & 255) * 0.6; g = g * 0.4 + ((m >> 8) & 255) * 0.5; b = b * 0.4 + ((m >> 16) & 255) * 0.5; }
        out[c] = pack(r, g, b);
      }
      for (const c of arrows) out[c] = 0xffffffff; arrows.length = 0;
      return false;
    }
    for (let c = 0; c < map.length; c++) {
      const i = map[c] - 1;
      if (i < 0) { out[c] = BACK; continue; }
      const m = mat[i], t = temp[i], k = rc[m];
      let v;
      if (k === RC.SPARK) { const f = life[i]; out[c] = aux[i] === 2 ? ARC : f > 16 ? 0xffd8ffff : f > 8 ? 0xff60dcff : 0xff2890ff; if (glow) { if (aux[i] === 2) shine(c, 150, 190, 255, 0.5); else shine(c, 255, 200, 90, 0.35); } continue; }
      if (kind[m] === FIRE) {
        const n = aux[i];
        if (n && hasFlame[n]) { const f = 0.55 + Math.min(0.45, life[i] / 40); v = pack(flameRgb[n * 3] * 255 * f, flameRgb[n * 3 + 1] * 255 * f, flameRgb[n * 3 + 2] * 255 * f); if (glow) shine(c, flameRgb[n * 3] * 255, flameRgb[n * 3 + 1] * 255, flameRgb[n * 3 + 2] * 255, 0.14); } else { v = t > 2400 ? 0xfff4ffff : FLAME[Math.min(39, life[i])]; if (glow) shine(c, 255, 130, 40, 0.14); }
        out[c] = v; continue;
      }
      v = shade[m * 4 + (grain[i])];
      if (chg[i]) { const f = chg[i] / 16; if (chg[i] > 6) v = kind[m] === LIQUID ? mix(v, SPARK, 0.4) : SPARK; if (glow) shine(c, 255, 240, 120, (kind[m] === LIQUID ? 0.02 : 0.1) * f); } else if (k === RC.LAMP && life[i]) { v = LAMP_ON; if (glow) shine(c, 255, 225, 140, 0.5); } else if (k === RC.PLANT && !life[i] && (i & 3) === 0) v = LEAF;
      else if (k === RC.INDICATOR && aux[i]) v = PH[Math.min(255, aux[i])];
      else if (inert[m] && life[i]) { v = pack(glowRgb[m * 3] * 255, glowRgb[m * 3 + 1] * 255, glowRgb[m * 3 + 2] * 255); if (glow) shine(c, glowRgb[m * 3] * 255, glowRgb[m * 3 + 1] * 255, glowRgb[m * 3 + 2] * 255, 0.3); } else if (glows[m] && !M.isElement[m]) { v = mix(v, HOT[Math.min(399, t / 10 | 0)], 0.55); if (glow) shine(c, 255, 90, 20, 0.07); } else if (t > 780 && kind[m] !== GAS) { const f = Math.min(1, (t - 780) / 500); v = mix(v, HOT[Math.min(399, t / 10 | 0)], f); if (glow) shine(c, 255, 110, 40, 0.07 * f); } else if (glows[m] && glow) { v = mix(v, tone(glowRgb, m, 1), 0.4); shine(c, glowRgb[m * 3] * 255, glowRgb[m * 3 + 1] * 255, glowRgb[m * 3 + 2] * 255, 0.06); }
      out[c] = v;
    }
    return lit;
  };
  function dim(v) { return (255 << 24 | ((v >> 16 & 255) * 0.35) << 16 | ((v >> 8 & 255) * 0.35) << 8 | ((v & 255) * 0.35)) >>> 0; }
  function mix(a, b, f) { const q = 1 - f; return pack((a & 255) * q + (b & 255) * f, (a >> 8 & 255) * q + (b >> 8 & 255) * f, (a >> 16 & 255) * q + (b >> 16 & 255) * f); }
}
const arrows = [];
