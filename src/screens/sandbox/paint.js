// Colors of the powder world, and the painter for computers without a usable graphics card. gpu.js draws the same picture faster:
// a change here belongs there too. Both read what engine.cpp packs for every pixel, see "the picture" there. Pure: typed arrays only.
import { KIND, hexToRgb } from './materials.js';
import { AC } from './air.js';
import { LOOK } from './engine.js';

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
export const HEAT = ramp(TEMP_STOPS, 600, 8);
export const HOT = ramp([[700, '#300500'], [900, '#7a1400'], [1150, '#d03a00'], [1500, '#ff8420'], [2100, '#ffd070'], [3000, '#fff6e0']], 400, 10);
export const FLAME = ramp([[0, '#7a1c00'], [8, '#e04a08'], [18, '#ffb030'], [32, '#fff0a8']], 40, 1);
export const PH = ramp([[0, '#ff3b30'], [70, '#ff9a2e'], [110, '#d8e04a'], [128, '#3fbf5f'], [180, '#3f8fe0'], [255, '#7a3fe0']], 256, 1);
const BACK = pack(10, 13, 24);

/** What the painters need to know about materials: base, glow and flame color (RGB bytes), and how to treat them. */
export function createPalette(M, look) {
  const base = new Uint8Array(1024), glow = new Uint8Array(1024), flame = new Uint8Array(1024);
  for (let m = 1; m < 256; m++) {
    if (!M.defs[m]) continue;
    for (let q = 0; q < 3; q++) { base[m * 4 + q] = M.rgb[m * 3 + q] * 255; glow[m * 4 + q] = M.glowRgb[m * 3 + q] * 255; flame[m * 4 + q] = M.flameRgb[m * 3 + q] * 255; }
    base[m * 4 + 3] = look[m];
    glow[m * 4 + 3] = (M.kind[m] === KIND.LIQUID ? 1 : M.kind[m] === KIND.GAS ? 2 : 0) + (M.glows[m] ? (M.isElement[m] ? 8 : 4) : 0);      // 1 liquid, 2 gas, 4 always hot, 8 glows by itself
    flame[m * 4 + 3] = M.hasFlame[m] ? 255 : 0;
  }
  return { base, glow, flame };
}

export function createPainter(M, sim) {
  const { W, H, air, mem } = sim, { pic, tint, D } = mem, { AW, AH } = air, { base, glow: shineOf, flame } = createPalette(M, mem.look);
  const shade = new Uint32Array(1024), own = new Uint32Array(256);
  for (let m = 1; m < 256; m++) { const k = shineOf[m * 4 + 3], s = k & 1 ? 0.03 : k & 2 ? 0.05 : 0.1; for (let q = 0; q < 4; q++) { const f = 1 - s + q * s * 0.7; shade[m * 4 + q] = pack(...[0, 1, 2].map((c) => Math.min(255, base[m * 4 + c] * f))); } own[m] = pack(shineOf[m * 4], shineOf[m * 4 + 1], shineOf[m * 4 + 2]); }
  const LAMP_ON = pack(255, 244, 190), SPARK = pack(255, 255, 150), ARC = pack(214, 232, 255), LEAF = pack(112, 214, 92), STREAK = pack(190, 214, 235);
  const TINT = new Uint32Array(401), edge = new Float32Array(AW);
  for (let q = 0; q <= 400; q++) { const d = (q - 200) / 40, a = Math.max(0, Math.abs(d) - 0.06), f = a / (a + 0.8); TINT[q] = d > 0 ? pack(10 + 4 * f, 13 + 66 * f, 24 + 20 * f) : pack(10 + 10 * f, 13 + 26 * f, 24 + 92 * f); }

  /** view: normal | heat | air. out: Uint32Array(W*H); glow: Uint8ClampedArray(AW*AH*4) or null. k60: time since the last picture, in 60ths of a second. Returns whether anything glows. */
  return function paint(view, out, glow, k60 = 1) {
    sim.picture(view, k60);
    if (glow) glow.fill(0);
    if (view === 'heat') { for (let c = 0; c < pic.length; c++) { const v = HEAT[Math.min(599, pic[c] >>> 8 & 1023)]; out[c] = pic[c] & 255 ? v : mix(0xff000000, v, 0.35); } return false; }
    if (view === 'air') {
      for (let y = 0, c = 0; y < H; y++) for (let x = 0; x < W; x++, c++) {
        const v = pic[c], p = tint[((y / AC) | 0) * AW + ((x / AC) | 0)] * 24, m = v & 255, s = shade[m * 4];
        const g = 13 + Math.max(0, Math.min(190, p)), b = 24 + Math.max(0, Math.min(210, -p));
        out[c] = v >>> 31 ? 0xffffffff : m ? pack((s & 255) * 0.6, g * 0.4 + (s >> 8 & 255) * 0.5, b * 0.4 + (s >> 16 & 255) * 0.5) : pack(10, g, b);
      }
      return false;
    }
    let lit = false; const windy = D[1] > 0.06, calm = TINT[200];
    const shine = (c, r, g, b, f) => { const i = ((((c / W) / AC) | 0) * AW + (((c % W) / AC) | 0)) * 4; glow[i] += r * f; glow[i + 1] += g * f; glow[i + 2] += b * f; glow[i + 3] = 255; lit = true; };
    for (let y = 0, c = 0; y < H; y++) {
      const fy = Math.max(0, Math.min(AH - 1.001, (y + 0.5) / AC - 0.5)), a = (fy | 0) * AW, h = fy - (fy | 0);
      if (windy) for (let x = 0; x < AW; x++) edge[x] = tint[a + x] * (1 - h) + tint[a + AW + x] * h;
      for (let x = 0; x < W; x++, c++) {
        const p = pic[c], m = p & 255;
        if (!m) { if (!windy) { out[c] = p ? mix(calm, STREAK, (p >>> 8) / 255) : calm; continue; } const fx = Math.max(0, Math.min(AW - 1.001, (x + 0.5) / AC - 0.5)), i = fx | 0, d = edge[i] + (edge[i + 1] - edge[i]) * (fx - i), v = TINT[d > 4.99 ? 400 : d < -4.99 ? 0 : Math.round(d * 40 + 200)]; out[c] = p ? mix(v, STREAK, (p >>> 8) / 255) : v; continue; }
        const t = p >>> 8 & 1023, extra = p >>> 18 & 255, look = base[m * 4 + 3];
        if (look === LOOK.SPARK) { out[c] = extra === 255 ? ARC : extra > 16 ? 0xffd8ffff : extra > 8 ? 0xff60dcff : 0xff2890ff; if (glow) { if (extra === 255) shine(c, 150, 190, 255, 0.5); else shine(c, 255, 200, 90, 0.35); } continue; }
        if (look === LOOK.FIRE) {
          const n = (t & 255) * 4;
          if (flame[n + 3]) { const f = 0.55 + Math.min(0.45, extra / 40); out[c] = pack(flame[n] * f, flame[n + 1] * f, flame[n + 2] * f); if (glow) shine(c, flame[n], flame[n + 1], flame[n + 2], 0.14); } else { out[c] = t & 512 ? 0xfff4ffff : FLAME[Math.min(39, extra)]; if (glow) shine(c, 255, 130, 40, 0.14); }
          continue;
        }
        const charge = p >>> 28, kind = shineOf[m * 4 + 3]; let v = shade[m * 4 + (p >>> 26 & 3)];
        if (charge) { if (charge > 6) v = kind & 1 ? mix(v, SPARK, 0.4) : SPARK; if (glow) shine(c, 255, 240, 120, (kind & 1 ? 0.02 : 0.1) * charge / 16); }
        else if (look === LOOK.LAMP && extra) { v = LAMP_ON; if (glow) shine(c, 255, 225, 140, 0.5); } else if (look === LOOK.PLANT && extra) v = LEAF; else if (look === LOOK.PH && extra) v = PH[extra];
        else if (look === LOOK.INERT && extra) { v = own[m]; if (glow) shine(c, v & 255, v >> 8 & 255, v >> 16 & 255, 0.3); }
        else if (kind & 4) { v = mix(v, HOT[Math.min(399, t * 0.8 | 0)], 0.55); if (glow) shine(c, 255, 90, 20, 0.07); }
        else if (t > 97 && !(kind & 2)) { const f = Math.min(1, (t * 8 - 776) / 500); v = mix(v, HOT[Math.min(399, t * 0.8 | 0)], f); if (glow) shine(c, 255, 110, 40, 0.07 * f); }
        else if (kind & 8) { const w = own[m]; v = mix(v, w, 0.4); if (glow) shine(c, w & 255, w >> 8 & 255, w >> 16 & 255, 0.06); }
        out[c] = v;
      }
    }
    return lit;
  };
}
function mix(a, b, f) { const q = 1 - f; return pack((a & 255) * q + (b & 255) * f, (a >> 8 & 255) * q + (b >> 8 & 255) * f, (a >> 16 & 255) * q + (b >> 16 & 255) * f); }
