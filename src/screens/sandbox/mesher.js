// Builds compact per-instance render data from the sim grid, incrementally per dirty chunk.
// Pure: no DOM / three. Runs in the worker so the main thread only copies finished arrays.
//
// Each instance is 8 bytes: pos = [x, y, z, scale*200] (Uint8) and col = [r, g, b, 255] (sRGB Uint8).
// Three buckets:
//   lit   opaque voxels shaded by lights (only cells with an exposed face)
//   glow  opaque unlit voxels: fire, lava, red-hot matter, glowing radioactive elements
//   trans translucent small cubes: gases, smoke, steam, noble gases (and warm/cold air in heat view)
// Per chunk the instance lists are cached; only chunks flagged in sim.rdirty are rebuilt each frame,
// then all chunk lists are concatenated into the output buffers.

import { KIND, MAX_ID, hexToRgb } from './materials.js';

export const CAPS = { lit: 260000, glow: 80000, trans: 160000 };

// Heat-view ramp: kelvin stop -> sRGB color. Also used by the UI legend.
export const TEMP_STOPS = [
  [3, '#1a1f78'], [150, '#2140d8'], [250, '#4f9bff'], [298, '#e8eef6'], [380, '#fff27a'],
  [600, '#ffc23c'], [1000, '#ff8a2a'], [1600, '#ff4a1f'], [2500, '#d01838'], [4500, '#ff6ae0'],
];
const TEMP_STEPS = 18;

const { GAS, FIRE, LIQUID, POWDER, CHUNK } = KIND;

function buildRamp() {
  const n = 256, lut = new Float32Array(n * 3);
  const cols = TEMP_STOPS.map((s) => hexToRgb(s[1]));
  for (let i = 0; i < n; i++) {
    const f = (i / (n - 1)) * (cols.length - 1);
    const a = Math.floor(f), b = Math.min(cols.length - 1, a + 1), w = f - a;
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = cols[a][c] * (1 - w) + cols[b][c] * w;
  }
  return lut;
}
function tempToU(t) {
  const st = TEMP_STOPS;
  if (t <= st[0][0]) return 0;
  for (let i = 1; i < st.length; i++) {
    if (t < st[i][0]) return (i - 1 + (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0])) / (st.length - 1);
  }
  return 1;
}

// Glow color of hot matter (approximate blackbody), sRGB.
const BB = [[800, '#6a0c00'], [1000, '#c42400'], [1300, '#ff5a00'], [1700, '#ffa030'], [2300, '#ffd890'], [3200, '#fff6e8']].map((b) => [b[0], hexToRgb(b[1])]);
function blackbody(t, out) {
  let a = BB[0], b = BB[BB.length - 1];
  for (let i = 1; i < BB.length; i++) if (t < BB[i][0]) { a = BB[i - 1]; b = BB[i]; break; }
  const w = b === a ? 1 : Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  for (let c = 0; c < 3; c++) out[c] = a[1][c] * (1 - w) + b[1][c] * w;
  return out;
}

const to8 = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);

export function createMesher(M, sim) {
  const { W, H, D, C, CW, CD, NC } = sim;
  const WD = W * D, N = WD * H, CWD = CW * CD, CC = C * C * C;
  const opq = new Uint8Array(N);            // 0 air, 1 translucent (gas), 2 opaque; also sent to the main thread
  // stable per-position brightness jitter gives voxels a grainy, hand-made look
  const noise = new Float32Array(N);
  let h = 2166136261;
  for (let i = 0; i < N; i++) { h ^= i; h = Math.imul(h, 16777619); h ^= h >>> 13; noise[i] = ((h >>> 0) % 1000) / 500 - 1; }

  const jitter = new Float32Array(MAX_ID);
  for (let m = 1; m < MAX_ID; m++) {
    const k = M.kind[m] === KIND.DYN ? M.solidKind[m] : M.kind[m];
    jitter[m] = k === POWDER ? 0.14 : k === LIQUID ? 0.04 : k === CHUNK ? 0.07 : 0.08;
  }
  const ramp = buildRamp();
  const bb = [0, 0, 0], col = [0, 0, 0];
  const FIRE_COLS = ['#ffd04a', '#ff9a2a', '#ff6a1a', '#ffe680'].map(hexToRgb);
  const WHITE = [1, 1, 1];
  const MG = M.elId('Mg');
  const { kindOf, rgb, glowRgb, flameRgb, glowMesh, isElement } = M;

  // per-chunk caches: [bucket][chunk] -> { n, pos, col }
  const cache = [0, 1, 2].map(() => new Array(NC).fill(null));
  let mode = 'normal';

  // meshing writes into per-bucket scratch lists, which are then copied into right-sized cache entries
  const scratch = [0, 1, 2].map(() => ({ n: 0, pos: new Uint8Array(CC * 4), col: new Uint8Array(CC * 4) }));
  function commit(b, c) {
    const sc = scratch[b], n4 = sc.n * 4;
    let e = cache[b][c];
    if (!sc.n) { if (e) e.n = 0; return; }
    if (!e || e.pos.length < n4) {
      let cap = 64; while (cap < n4) cap *= 2;
      e = cache[b][c] = { n: 0, pos: new Uint8Array(cap), col: new Uint8Array(cap) };
    }
    e.pos.set(sc.pos.subarray(0, n4)); e.col.set(sc.col.subarray(0, n4)); e.n = sc.n;
  }
  function put(e, x, y, z, s, r, g, b) {
    const o = e.n * 4;
    e.pos[o] = x; e.pos[o + 1] = y; e.pos[o + 2] = z; e.pos[o + 3] = (s * 200) | 0;
    e.col[o] = to8(r); e.col[o + 1] = to8(g); e.col[o + 2] = to8(b); e.col[o + 3] = 255;
    e.n++;
  }

  function rampColor(t, x, y, z, out) {
    // stepped ramp with a 2-level checker dither between neighbouring steps
    const s = tempToU(t) * TEMP_STEPS;
    let k = Math.floor(s);
    if (s - k > (((x + y + z) & 1) ? 0.66 : 0.33)) k++;
    const li = Math.min(255, Math.round((Math.min(k, TEMP_STEPS) / TEMP_STEPS) * 255)) * 3;
    out[0] = ramp[li]; out[1] = ramp[li + 1]; out[2] = ramp[li + 2];
    return out;
  }

  function chunkBounds(c) {
    const cx = c % CW, cz = ((c / CW) | 0) % CD, cy = (c / CWD) | 0;
    return [cx * C, cy * C, cz * C];
  }

  function opacityChunk(c) {
    const { mat, temp } = sim;
    const [x0, y0, z0] = chunkBounds(c);
    for (let y = y0; y < y0 + C; y++) for (let z = z0; z < z0 + C; z++) {
      let i = x0 + z * W + y * WD;
      for (let x = 0; x < C; x++, i++) {
        const m = mat[i];
        opq[i] = m === 0 ? 0 : kindOf(m, temp[i]) === GAS ? 1 : 2;
      }
    }
  }

  function meshChunk(c) {
    const { mat, temp, aux } = sim;
    const heatView = mode === 'temp';
    const phase = (sim.tick / 3) | 0;
    const L = scratch[0], G = scratch[1], T = scratch[2];
    L.n = 0; G.n = 0; T.n = 0;
    const [x0, y0, z0] = chunkBounds(c);
    for (let y = y0; y < y0 + C; y++) for (let z = z0; z < z0 + C; z++) {
      let i = x0 + z * W + y * WD;
      for (let x = x0; x < x0 + C; x++, i++) {
        const o8 = opq[i];
        const t = temp[i];
        if (o8 === 0) {
          // heat view: show noticeably warm or cold air as faint small cubes
          if (heatView && (t > 330 || t < 270)) { rampColor(t, x, y, z, col); put(T, x, y, z, 0.45, col[0], col[1], col[2]); }
          continue;
        }
        const m = mat[i];
        if (o8 === 1) {
          const g = glowMesh[m];
          if (heatView) rampColor(t, x, y, z, col);
          else { const src = g ? glowRgb : rgb, o = m * 3; col[0] = src[o]; col[1] = src[o + 1]; col[2] = src[o + 2]; }
          put(T, x, y, z, g ? 0.8 : 0.72, col[0], col[1], col[2]);
          continue;
        }
        // exposed? (any face neighbour is air/gas, or the box side/top)
        const exposed = x === 0 || x === W - 1 || y === H - 1 || z === 0 || z === D - 1 ||
          opq[i - 1] < 2 || opq[i + 1] < 2 || opq[i + W] < 2 || opq[i - W] < 2 || opq[i + WD] < 2 || (y > 0 && opq[i - WD] < 2);
        if (!exposed) continue;
        if (heatView) { rampColor(t, x, y, z, col); put(L, x, y, z, 1, col[0], col[1], col[2]); continue; }
        const k = kindOf(m, t);
        if (k === FIRE) {
          const a = aux[i], tint = a >> 8, fuel = a & 255;
          // flicker changes every 3 ticks per cell (not every frame) so flames read as flames, not noise
          let hh = Math.imul(i ^ Math.imul(phase, 40503), 2654435761) >>> 0;
          hh ^= hh >>> 15;
          const f = 0.82 + (hh & 255) / 255 * 0.35;
          let cc;
          if (tint) { const o = tint * 3; cc = [flameRgb[o], flameRgb[o + 1], flameRgb[o + 2]]; }
          else if (MG && fuel === MG) cc = WHITE;
          else cc = FIRE_COLS[(hh >>> 8) & 3];
          put(G, x, y, z, 0.9, cc[0] * f, cc[1] * f, cc[2] * f);
          continue;
        }
        const o = m * 3;
        const j = 1 + noise[i] * jitter[m];
        let r = rgb[o] * j, g = rgb[o + 1] * j, b = rgb[o + 2] * j;
        let glow = glowMesh[m] === 1;
        if (glow && isElement[m]) { r = (r + glowRgb[o]) * 0.5; g = (g + glowRgb[o + 1]) * 0.5; b = (b + glowRgb[o + 2]) * 0.5; }
        if (t > 800) {
          // incandescence: hot matter glows red -> orange -> white
          blackbody(t, bb);
          const w = Math.min(0.9, (t - 800) / 700);
          r = r * (1 - w) + bb[0] * w; g = g * (1 - w) + bb[1] * w; b = b * (1 - w) + bb[2] * w;
          if (t > 950) glow = true;
        }
        put(glow ? G : L, x, y, z, 1, r, g, b);
      }
    }
    commit(0, c); commit(1, c); commit(2, c);
  }

  /** Rebuild dirty chunks. Returns how many chunks were rebuilt. */
  const list = new Int32Array(NC);
  function update(newMode) {
    const rd = sim.rdirty;
    if (newMode !== mode) { mode = newMode; rd.fill(1); }
    let n = 0;
    for (let c = 0; c < NC; c++) if (rd[c]) { list[n++] = c; rd[c] = 0; }
    for (let k = 0; k < n; k++) opacityChunk(list[k]);   // phase 1: opacity (neighbours read it)
    for (let k = 0; k < n; k++) meshChunk(list[k]);      // phase 2: instances
    return n;
  }

  /** Concatenate all chunk lists into `out` ({litP, litC, glowP, glowC, transP, transC, occ}). */
  function assemble(out) {
    const res = { lit: 0, glow: 0, trans: 0 };
    const names = ['lit', 'glow', 'trans'];
    for (let b = 0; b < 3; b++) {
      const P = out[names[b] + 'P'], Cc = out[names[b] + 'C'], cap = CAPS[names[b]];
      let n = 0;
      const arr = cache[b];
      for (let c = 0; c < NC; c++) {
        const e = arr[c];
        if (!e || !e.n) continue;
        const k = Math.min(e.n, cap - n);
        if (k <= 0) break;
        P.set(e.pos.subarray(0, k * 4), n * 4);
        Cc.set(e.col.subarray(0, k * 4), n * 4);
        n += k;
      }
      res[names[b]] = n;
    }
    out.occ.set(opq);
    return res;
  }

  /** Convenience: full rebuild of everything (tests). */
  function build(m, out) { sim.rdirty.fill(1); update(m); return assemble(out); }

  return { update, assemble, build, opq };
}

/** Allocate one set of output buffers (worker side). */
export function allocBuffers(N) {
  return {
    litP: new Uint8Array(CAPS.lit * 4), litC: new Uint8Array(CAPS.lit * 4),
    glowP: new Uint8Array(CAPS.glow * 4), glowC: new Uint8Array(CAPS.glow * 4),
    transP: new Uint8Array(CAPS.trans * 4), transC: new Uint8Array(CAPS.trans * 4),
    occ: new Uint8Array(N),
  };
}

export const bufferList = (set) => [set.litP, set.litC, set.glowP, set.glowC, set.transP, set.transC, set.occ].map((a) => a.buffer);
