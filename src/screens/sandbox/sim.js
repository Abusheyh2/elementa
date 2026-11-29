// Voxel "falling sand" simulation. Pure logic: no DOM, no three.js. Runs in the worker and in node tests.
//
// Grid layout: index i = x + z*W + y*W*D, y is up. Per cell:
//   mat   Uint16  material id (0 = air)
//   temp  Float32 temperature in kelvin
//   life  Uint8   timer for fire / smoke
//   aux   Uint16  fire: fuel id (low byte) | flame-tint element id (high byte)
//   ph    Uint8   last seen phase of an element cell (1 solid, 2 liquid, 3 gas) for phase-change events
//
// Each tick: 1) heat conduction, 2) update pass bottom-to-top (reactions, phase changes, movement).
// A per-cell stamp prevents a cell that moved this tick from being processed twice.
//
// Activity chunks (CHUNK^3 cells): only chunks where something changed last tick (or a neighbouring
// border cell changed) are simulated. Settled chunks sleep; each sleeping chunk is still visited every
// RR_PERIOD ticks (round robin) with reaction chances multiplied by RR_PERIOD, so slow processes such as
// rusting keep their average rate. `rdirty` flags chunks whose look changed, for incremental remeshing.

import { KIND, AMBIENT, AIR_MOLAR, RC, MAX_ID, EL_BASE } from './materials.js';
import { W as GW, H as GH, D as GD, CHUNK as GC } from './grid.js';

const { POWDER, LIQUID, GAS, FIRE, CHUNK: CHUNK_KIND } = KIND;
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Alkali metals + water by violence (Li, Na, K, Rb, Cs/Fr): reaction chance per tick and heat released.
const ALK_P = [0.03, 0.08, 0.15, 0.35, 0.6];
const ALK_HEAT = [40, 120, 260, 500, 800];
const RR_PERIOD = 16;
const MAX_SPREAD = 40;   // sideways steps a liquid cell may take without falling before it settles
const SPREAD_P = 0.45;   // chance per tick that a (non-viscous) liquid takes a sideways step
const HEAT_EPS = 0.05;   // smallest temperature difference that conducts
const SLEEP_EPS = 0.2;   // a cell whose temperature moves less than this per tick lets its chunk sleep

export function createSim(M, { W = GW, H = GH, D = GD, chunk = GC, seed = 0x9e3779b9 } = {}) {
  const WD = W * D, N = WD * H;
  const SC = Math.max(1, Math.round(W / 48));       // detail factor: scales blast radii, vent reach
  const C = chunk, CW = W / C, CH = H / C, CD = D / C, CWD = CW * CD, NC = CWD * CH;
  if (!Number.isInteger(CW) || !Number.isInteger(CH) || !Number.isInteger(CD)) throw new Error('grid must be divisible by chunk');

  const mat = new Uint16Array(N);
  const temp = new Float32Array(N).fill(AMBIENT);
  const life = new Uint8Array(N);
  const aux = new Uint16Array(N);
  const ph = new Uint8Array(N);
  const stamp = new Uint32Array(N);
  const counts = new Uint32Array(MAX_ID);
  counts[0] = N;
  const events = new Map();
  let tick = 1;

  // chunk bookkeeping
  const chunkOf = new Uint16Array(N);
  const border = new Uint8Array(N);   // bits: -x +x -z +z -y +y when the cell touches a neighbouring chunk
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W + y * WD;
    chunkOf[i] = ((x / C) | 0) + ((z / C) | 0) * CW + ((y / C) | 0) * CWD;
    const lx = x % C, lz = z % C, ly = y % C;
    let b = 0;
    if (lx === 0 && x > 0) b |= 1; if (lx === C - 1 && x < W - 1) b |= 2;
    if (lz === 0 && z > 0) b |= 4; if (lz === C - 1 && z < D - 1) b |= 8;
    if (ly === 0 && y > 0) b |= 16; if (ly === C - 1 && y < H - 1) b |= 32;
    border[i] = b;
  }
  const CSTEP = [-1, 1, -CW, CW, -CWD, CWD];
  const wake = new Uint8Array(NC).fill(1);
  const active = new Uint8Array(NC);
  const rdirty = new Uint8Array(NC).fill(1);
  let heatView = false;
  let rateMul = 1;
  let curI = 0;            // cell being updated (for wake-ups from helpers)          // > 1 while visiting a sleeping chunk by round robin

  // xorshift32: fast, good enough for cellular noise
  let rs = (seed >>> 0) || 1;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const chance = (p) => rnd() < p * rateMul;

  const {
    kindOf, densityAt, defs, sqrtCond, hc, hiK, hiTo, loK, loTo, hiEv, loEv, ignite: igniteK, visc, escape,
    relax, rc, inert, halogen, acidReactive, isElement, violence, radHeat, decayP, hasFlame, molar, placeT, z: Z,
    buoyant,
  } = M;
  const id = M.id;
  const WATER = id('water'), ICE = id('ice'), STEAM = id('steam'), LAVA = id('lava'), OBSIDIAN = id('obsidian');
  const WOOD = id('wood'), FIRE_M = id('fire'), SMOKE = id('smoke'), ASH = id('ash'), RUST = id('rust');
  const SALT = id('salt'), SALTWATER = id('saltwater'), GLASS = id('glass'), OIL = id('oil'), ACID = id('acid');
  const MGO = id('mgo'), STONE = id('stone');
  const Hy = M.elId('H'), O = M.elId('O'), HE = M.elId('He'), MG = M.elId('Mg');
  const LAVA_CAP = 500 * SC * SC * SC;
  const isWaterish = (n) => n === WATER || n === SALTWATER;

  function emit(code, arg = '') {
    const k = code + '|' + arg;
    if (!events.has(k)) events.set(k, [code, arg]);
  }
  const sfx = (name) => emit('sfx', name);
  const idx = (x, y, z) => x + z * W + y * WD;

  /** Something changed at cell i: keep its chunk (and touching neighbour chunks) awake; r = looks changed. */
  function mark(i, r = 1) {
    const c = chunkOf[i];
    wake[c] = 1; if (r) rdirty[c] = 1;
    const b = border[i];
    if (b) {
      for (let k = 0; k < 6; k++) if (b & (1 << k)) { const n = c + CSTEP[k]; wake[n] = 1; if (r) rdirty[n] = 1; }
    }
  }

  function setCell(i, m, t) {
    counts[mat[i]]--; counts[m]++;
    mat[i] = m; temp[i] = t; life[i] = 0; aux[i] = 0; ph[i] = 0; stamp[i] = tick;
    mark(i);
  }

  function swap(i, j) {
    let a = mat[i]; mat[i] = mat[j]; mat[j] = a;
    const f = temp[i]; temp[i] = temp[j]; temp[j] = f;
    a = life[i]; life[i] = life[j]; life[j] = a;
    a = aux[i]; aux[i] = aux[j]; aux[j] = a;
    a = ph[i]; ph[i] = ph[j]; ph[j] = a;
    stamp[i] = tick; stamp[j] = tick;
    mark(i); mark(j);
  }

  /** Random face neighbour of (x,y,z) or -1 if it falls outside the grid. */
  function nb(i, x, y, z) {
    switch ((rnd() * 6) | 0) {
      case 0: return x > 0 ? i - 1 : -1;
      case 1: return x < W - 1 ? i + 1 : -1;
      case 2: return z > 0 ? i - W : -1;
      case 3: return z < D - 1 ? i + W : -1;
      case 4: return y > 0 ? i - WD : -1;
      default: return y < H - 1 ? i + WD : -1;
    }
  }

  function emptyNeighbor(i, x, y, z) {
    const start = (rnd() * 6) | 0;
    for (let k = 0; k < 6; k++) {
      let j = -1;
      switch ((start + k) % 6) {
        case 0: j = x > 0 ? i - 1 : -1; break;
        case 1: j = x < W - 1 ? i + 1 : -1; break;
        case 2: j = z > 0 ? i - W : -1; break;
        case 3: j = z < D - 1 ? i + W : -1; break;
        case 4: j = y < H - 1 ? i + WD : -1; break;
        default: j = y > 0 ? i - WD : -1;
      }
      if (j >= 0 && mat[j] === 0) return j;
    }
    return -1;
  }

  // ---------------------------------------------------------------- heat
  // Pair (i, j) exchanges heat; returns nothing, mutates temp[j] and marks j if it is in another chunk.
  // The change of temp[i] is accumulated by the caller.
  function exchange(i, j, ti, ci, hi) {
    const d = temp[j] - ti;
    if (d <= HEAT_EPS && d >= -HEAT_EPS) return ti;
    const mj = mat[j];
    if (mat[i] === 0 && mj === 0 && j === i + WD && d < 0) {
      // convection: hot air carries heat upward much faster than it conducts
      const q = -d * 0.2; temp[j] += q;
      if (chunkOf[j] !== chunkOf[i] && q > SLEEP_EPS) mark(j, heatView ? 1 : 0);
      return ti - q;
    }
    const k = ci * sqrtCond[mj];
    let a = k / hi; if (a > 0.15) a = 0.15;
    let b = k / hc[mj]; if (b > 0.15) b = 0.15;
    const dj = d * b;
    temp[j] -= dj;
    if ((dj > SLEEP_EPS || dj < -SLEEP_EPS) && chunkOf[j] !== chunkOf[i]) mark(j, heatView || temp[j] > 750 ? 1 : 0);
    return ti + d * a;
  }

  function heatChunk(c) {
    const cx = c % CW, cz = ((c / CW) | 0) % CD, cy = (c / CWD) | 0;
    const x0 = cx * C, z0 = cz * C, y0 = cy * C;
    // neighbour chunks that are not simulated this tick: this chunk handles the pairs on that face too
    const doMx = cx > 0 && !active[c - 1], doMz = cz > 0 && !active[c - CW], doMy = cy > 0 && !active[c - CWD];
    for (let y = y0; y < y0 + C; y++) {
      for (let z = z0; z < z0 + C; z++) {
        let i = x0 + z * W + y * WD;
        for (let x = x0; x < x0 + C; x++, i++) {
          const mi = mat[i];
          const t0 = temp[i];
          let ti = t0;
          const ci = sqrtCond[mi], hi = hc[mi];
          // inline equality pre-checks: most neighbour pairs are already at the same temperature
          let dd;
          if (x < W - 1 && ((dd = temp[i + 1] - ti) > HEAT_EPS || dd < -HEAT_EPS)) ti = exchange(i, i + 1, ti, ci, hi);
          if (z < D - 1 && ((dd = temp[i + W] - ti) > HEAT_EPS || dd < -HEAT_EPS)) ti = exchange(i, i + W, ti, ci, hi);
          if (y < H - 1 && ((dd = temp[i + WD] - ti) > HEAT_EPS || dd < -HEAT_EPS)) ti = exchange(i, i + WD, ti, ci, hi);
          if (doMx && x === x0) ti = exchange(i, i - 1, ti, ci, hi);
          if (doMz && z === z0) ti = exchange(i, i - W, ti, ci, hi);
          if (doMy && y === y0) ti = exchange(i, i - WD, ti, ci, hi);
          if (mi === 0 && ti !== AMBIENT) {             // the box is open: air relaxes toward ambient
            ti += (AMBIENT - ti) * 0.04;
            if (ti - AMBIENT < 0.02 && ti - AMBIENT > -0.02) ti = AMBIENT;
          }
          if (ti !== t0) {
            temp[i] = ti;
            const dt = ti - t0;
            if (dt > SLEEP_EPS || dt < -SLEEP_EPS) mark(i, heatView || ti > 750 ? 1 : 0);
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------- movement helpers
  function isOpen(j) {
    const n = mat[j];
    if (n === 0) return true;
    const k = kindOf(n, temp[j]);
    return k === GAS || k === FIRE;
  }
  function isPassable(j) {
    const n = mat[j];
    if (n === 0) return true;
    const k = kindOf(n, temp[j]);
    return k === GAS || k === FIRE || k === LIQUID;
  }
  /** Can something of density d move into j? Lighter liquids are displaced (probabilistically = slower). */
  function canSink(j, d) {
    const n = mat[j];
    if (n === 0) return true;
    const tn = temp[j], kn = kindOf(n, tn);
    if (kn === GAS || kn === FIRE) return true;
    if (kn === LIQUID && d > densityAt(n, tn, kn) + 0.005) {
      if (rnd() < 0.5) return true;
      mark(curI, 0); // will sink on a later tick: stay awake
    }
    return false;
  }

  /** Fall one cell (into air, gas, or a lighter liquid). */
  function fall(i, y, d) {
    if (y === 0) return false;
    const b = i - WD;
    if (!canSink(b, d)) return false;
    swap(i, b);
    life[b] = 0; // liquids: falling makes the cell restless again (see moveLiquid)
    return true;
  }

  function movePowder(i, x, y, z, d) {
    if (y === 0 || fall(i, y, d)) return;
    const r = (rnd() * 8) | 0;
    for (let k = 0; k < 8; k++) {
      const dir = DIR8[(r + k) & 7];
      const nx = x + dir[0], nz = z + dir[1];
      if (nx < 0 || nx >= W || nz < 0 || nz >= D) continue;
      const side = nx + nz * W + y * WD;
      if (!isPassable(side)) continue;
      const j = side - WD;
      if (canSink(j, d)) { swap(i, j); return; }
    }
  }

  /** Buoyant solids (ice) rise through denser liquid above them. */
  function floatUp(i, y, d) {
    if (y >= H - 1) return;
    const j = i + WD, n = mat[j];
    if (n === 0) return;
    const tn = temp[j], kn = kindOf(n, tn);
    if (kn === LIQUID && densityAt(n, tn, kn) > d) { if (rnd() < 0.4) swap(i, j); else mark(i, 0); }
  }

  /** Index of the face neighbour in direction di (DIR4) at row y, or -1 outside the grid. */
  function sideIdx(x, y, z, di) {
    const dir = DIR4[di], nx = x + dir[0], nz = z + dir[1];
    if (nx < 0 || nx >= W || nz < 0 || nz >= D) return -1;
    return nx + nz * W + y * WD;
  }

  // Liquids keep a flow direction in aux (bit 2 = set, bits 0-1 = DIR4 index) and keep moving that way
  // until blocked, so spreading reads as a flow rather than random flicker. Sideways moves only go into
  // open cells (never swap two liquid cells), and each step increments life; after MAX_SPREAD steps
  // without falling the cell settles and stays still.
  function moveLiquid(i, x, y, z, m, d) {
    if (fall(i, y, d)) return;
    if (life[i] >= MAX_SPREAD) return;
    const f = aux[i];
    const d0 = f & 4 ? f & 3 : (rnd() * 4) | 0;
    // pour over an edge (diagonally down), preferring the current flow direction
    if (y > 0) {
      for (let k = 0; k < 4; k++) {
        const di = (d0 + k) & 3, side = sideIdx(x, y, z, di);
        if (side >= 0 && isOpen(side) && isOpen(side - WD)) {
          swap(i, side - WD); life[side - WD] = 0; aux[side - WD] = 4 | di;
          return;
        }
      }
    }
    // spread sideways, slower for viscous liquids
    if (rnd() > SPREAD_P * visc[m]) {
      for (let di = 0; di < 4; di++) { const side = sideIdx(x, y, z, di); if (side >= 0 && mat[side] === 0) { mark(i, 0); break; } }
      return;
    }
    const r = (rnd() * 3) | 0;
    for (let k = 0; k < 4; k++) {
      const di = k === 0 ? d0 : (d0 + 1 + ((r + k - 1) % 3)) & 3;   // current direction first, then the others
      const side = sideIdx(x, y, z, di);
      if (side < 0 || !isOpen(side)) continue;
      const l = life[i];
      swap(i, side);
      life[side] = l + 1; aux[side] = 4 | di;
      return;
    }
    aux[i] = 0; // boxed in: forget the direction
  }

  function moveGas(i, x, y, z, m, t) {
    // Ideal gas: compare molar mass scaled by temperature against air. Hot or light gases rise.
    const eff = molar[m] * AMBIENT / Math.max(t, 20);
    const buoy = (AIR_MOLAR - eff) / AIR_MOLAR;
    const up = buoy >= 0;
    if (up && y === H - 1 && rnd() < escape[m]) { setCell(i, 0, AMBIENT); return; } // escapes the open top
    if (rnd() < 0.08 + Math.min(0.35, Math.abs(buoy) * 0.5)) {   // gentle rise / sink
      const ny = up ? y + 1 : y - 1;
      if (ny >= 0 && ny < H) {
        const j = up ? i + WD : i - WD;
        const n = mat[j];
        if (n === 0) { swap(i, j); return; }
        if (n !== m) {
          const tn = temp[j];
          if (kindOf(n, tn) === GAS) {
            const effn = molar[n] * AMBIENT / Math.max(tn, 20);
            if (up ? effn > eff : effn < eff) { swap(i, j); return; }
          }
        }
      }
    }
    // slow drift in a persistent direction (aux), occasionally turning
    if (rnd() < 0.2) {
      let f = aux[i];
      if (!(f & 4) || rnd() < 0.15) f = 4 | ((rnd() * 4) | 0);
      const j = sideIdx(x, y, z, f & 3);
      if (j >= 0 && mat[j] === 0) { swap(i, j); aux[j] = f; return; }
      aux[i] = 4 | ((rnd() * 4) | 0);
    }
    mark(i, 0); // gases drift: keep their chunk awake
  }

  // ---------------------------------------------------------------- fire & reactions
  function ignite(i, fuel) {
    setCell(i, FIRE_M, Math.max(temp[i], 1150));
    aux[i] = fuel;
    life[i] = fuel === WOOD ? 50 + rnd() * 60 : fuel === OIL ? 25 + rnd() * 30 : 30 + rnd() * 30;
    if (fuel === WOOD) emit('fire-wood');
    else if (fuel === OIL) emit('oil-fire');
    else if (isElement[fuel]) emit('el-burn', defs[fuel].sym);
  }

  /** Short-lived flame tinted with an element's flame-test color (tint = element id). */
  function spawnFlame(i, x, y, z, tint) {
    const j = emptyNeighbor(i, x, y, z);
    if (j < 0) return;
    setCell(j, FIRE_M, 1200);
    aux[j] = tint << 8;
    life[j] = 12 + rnd() * 10;
  }

  function burnOut(i, fuel) {
    if (fuel === MG && MG) setCell(i, MGO, 1400);
    else if (fuel === WOOD && rnd() < 0.35) setCell(i, ASH, 700);
    else if (rnd() < 0.45) { setCell(i, SMOKE, 500); life[i] = 40 + rnd() * 60; }
    else setCell(i, 0, 500);
  }

  function updateFire(i, x, y, z) {
    const fuel = aux[i] & 255;
    const flare = MG !== 0 && fuel === MG;
    let l = life[i];
    if (l === 0) l = 30;
    l -= fuel === 0 ? 2 : 1; // unfuelled flames die quickly
    if (temp[i] < (flare ? 2800 : 1150)) temp[i] = flare ? 2800 : 1150;
    if (l <= 0) { burnOut(i, fuel); return; }
    life[i] = l;
    mark(i);  // flames flicker every tick
    const j = nb(i, x, y, z);
    if (j >= 0) {
      const n = mat[j];
      if (n === WATER || n === SALTWATER || n === ICE) {
        if (rnd() < 0.3) { setCell(i, STEAM, 420); temp[j] += 40; mark(j); emit('extinguish'); sfx('fizz'); return; }
      } else if (n !== 0 && n !== FIRE_M) {
        const tn = temp[j], kn = kindOf(n, tn);
        if (n === Hy && kn === GAS) {
          // hydrogen burns with the oxygen in the air
          setCell(j, STEAM, 1800); explode(x, y, z, SC, 250); emit('h2-burn'); sfx('boom');
        } else if (igniteK[n] > 0 && kn !== GAS && rnd() < 0.08) {
          ignite(j, n);
        } else if (n === MG && MG) {
          temp[j] += 120; mark(j);
        } else if (hasFlame[n] && !flare && (aux[i] >> 8) !== n) {
          aux[i] = (aux[i] & 255) | (n << 8);  // flame test: the fire takes the element's color
          emit('flame', defs[n].sym);
        }
      }
    }
    if (!flare && y < H - 1 && rnd() < 0.05 && mat[i + WD] === 0) {
      setCell(i + WD, SMOKE, 450); life[i + WD] = 50 + rnd() * 60;
    }
  }

  /** Blast: heat everything in radius r, vaporize water, scatter loose material, fill air with flame. */
  function explode(cx, cy, cz, r, heat) {
    const r2 = r * r + r;
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy; if (y < 0 || y >= H) continue;
      for (let dz = -r; dz <= r; dz++) {
        const z = cz + dz; if (z < 0 || z >= D) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx; if (x < 0 || x >= W) continue;
          if (dx * dx + dy * dy + dz * dz > r2) continue;
          const j = idx(x, y, z);
          const n = mat[j];
          const t = Math.min(6000, temp[j] + heat);
          if (n === 0) {
            if (rnd() < 0.5) { setCell(j, FIRE_M, 1300); life[j] = 6 + rnd() * 8; } else { temp[j] = t; mark(j); }
            continue;
          }
          const k = kindOf(n, temp[j]);
          if (isWaterish(n)) setCell(j, STEAM, Math.max(450, t));
          else if ((k === LIQUID || k === POWDER || k === CHUNK_KIND) && rnd() < 0.4) setCell(j, 0, t);
          else { temp[j] = t; mark(j); }
        }
      }
    }
  }

  /** Group rule for alkali (violence 0..4 down the group) and alkaline-earth (violence -1) metals. */
  function alkali(i, x, y, z, m, t) {
    const j = nb(i, x, y, z);
    if (j < 0) return false;
    const n = mat[j];
    if (n === 0) return false;
    const v = violence[m];
    if (n === WATER || n === SALTWATER || n === ACID) {
      if (!chance(v < 0 ? 0.01 : ALK_P[v])) return false;
      emit(v < 0 ? 'alkaline-water' : 'alkali-water', defs[m].sym);
      // metal is consumed, hydrogen bubbles out, the water heats up (and boils for Na and below)
      if (Hy) setCell(i, Hy, 330 + Math.max(0, v) * 60); else setCell(i, STEAM, 400);
      temp[j] += v < 0 ? 15 : ALK_HEAT[v]; mark(j);
      if (v >= 2) spawnFlame(i, x, y, z, m);   // hydrogen ignites, colored by the metal (K: lilac)
      if (v >= 3) { explode(x, y, z, (v - 1) * SC, 300); sfx('boom'); } else sfx('fizz');
      return true;
    }
    if (v >= 0 && halogen[n] && chance(0.3)) {
      emit('alkali-halogen', `${defs[m].sym}|${defs[n].sym}`);
      setCell(i, SALT, t + 350);
      setCell(j, 0, temp[j] + 300);
      spawnFlame(i, x, y, z, m);
      sfx('fizz');
      return true;
    }
    return false;
  }

  function radioactive(i, x, y, z, m) {
    temp[i] += radHeat[m];
    mark(i, 0);
    emit('radio-heat', defs[m].sym);
    const p = decayP[m];
    if (p > 0 && chance(p)) {
      const zz = Z[m];
      const alpha = zz >= 84;                 // heavy nuclei: alpha decay (z-2); lighter: beta decay (z+1)
      const pz = alpha ? zz - 2 : zz + 1;
      const pm = pz > 0 && defs[EL_BASE + pz] ? EL_BASE + pz : 0;
      const t = Math.min(6000, temp[i] + 150);
      emit(alpha ? 'decay-alpha' : 'decay-beta', `${defs[m].sym}|${pm ? defs[pm].sym : ''}`);
      setCell(i, pm, t);
      if (alpha && HE) { const j = emptyNeighbor(i, x, y, z); if (j >= 0) setCell(j, HE, t); }
      sfx('blip');
      return true;
    }
    return false;
  }

  /** Per-class rules. Return true if the cell changed and should not move this tick. */
  function react(r, i, x, y, z, m, t, k) {
    switch (r) {
      case RC.LAVA: {
        const j = nb(i, x, y, z); if (j < 0) return false;
        const n = mat[j];
        if ((isWaterish(n) || n === ICE) && chance(0.5)) {
          setCell(i, OBSIDIAN, 900); setCell(j, STEAM, 430);
          emit('lava-water'); sfx('fizz');
          return true;
        }
        return false;
      }
      case RC.VENT: {
        // Magma pressure: push lava up the column above the vent to the first free cell,
        // keeping that column molten and re-melting any rock crust that plugs it.
        temp[i] = 1600;
        mark(i, 0);
        for (let push = 0; push < SC; push++) {
          if (rnd() >= 0.6 || counts[LAVA] >= LAVA_CAP) break;
          for (let yy = y + 1, j = i + WD; yy < H && yy <= y + 12 * SC; yy++, j += WD) {
            const n = mat[j];
            if (n === LAVA) { if (temp[j] < 1450) { temp[j] = 1450; mark(j, 0); } continue; }
            if (n === 0 || isOpen(j)) { setCell(j, LAVA, 1550); break; }
            if (n === STONE || n === OBSIDIAN) { temp[j] = Math.max(temp[j], 1520); mark(j); }
            break;
          }
        }
        return true;
      }
      case RC.SAND:
        if (t > 1900 && chance(0.1)) { setCell(i, GLASS, t); emit('sand-glass'); return true; }
        return false;
      case RC.SALT: {
        const j = nb(i, x, y, z);
        if (j >= 0 && mat[j] === WATER && chance(0.2)) { setCell(i, SALTWATER, t); emit('salt-dissolve'); return true; }
        return false;
      }
      case RC.BRINE:
        // dissolved salt raises the boiling point and lowers the freezing point
        if (t >= 374.8 && chance(0.25)) {
          setCell(i, SALT, t);
          if (y < H - 1 && mat[i + WD] === 0) setCell(i + WD, STEAM, 380);
          emit('brine-evaporate');
          return true;
        }
        if (t < 252 && chance(0.25)) { setCell(i, ICE, 251); emit('water-freeze'); return true; }
        return false;
      case RC.OIL:
        if (y > 0 && rnd() < 0.02 && isWaterish(mat[i - WD])) emit('oil-float');
        return false;
      case RC.ACID: {
        const j = nb(i, x, y, z); if (j < 0) return false;
        const n = mat[j];
        if (n && acidReactive[n] && kindOf(n, temp[j]) !== GAS && chance(0.05)) {
          emit('acid-metal', defs[n].sym);
          setCell(j, Hy || 0, temp[j] + 20);              // metal dissolves, hydrogen bubbles up
          if (rnd() < 0.3) setCell(i, SALTWATER, t + 20); // acid used up -> metal chloride solution
          sfx('fizz');
          return true;
        }
        return false;
      }
      case RC.SMOKE: {
        let l = life[i]; if (l === 0) l = 60;
        if (--l <= 0) { setCell(i, 0, t); return true; }
        life[i] = l;
        mark(i, 0);
        return false;
      }
      case RC.ALKALI: case RC.ALKEARTH:
        return alkali(i, x, y, z, m, t);
      case RC.IRON: {
        const j = nb(i, x, y, z); if (j < 0) return false;
        const n = mat[j];
        const p = n === WATER ? 0.002 : n === SALTWATER ? 0.008 : n === STEAM ? 0.001 : n === 0 ? 0.00004 : 0;
        if (p && chance(p)) { setCell(i, RUST, t); emit('rust'); return true; }
        return false;
      }
      case RC.HYDROGEN: {
        if (k !== GAS || !O) return false;
        const j = nb(i, x, y, z); if (j < 0) return false;
        if (mat[j] === O && (t > 773 || temp[j] > 773)) {
          setCell(i, STEAM, 2400); setCell(j, STEAM, 2400);
          explode(x, y, z, SC, 600);   // the heat sets off neighbouring H/O next tick: chain reaction
          emit('h2-o2'); sfx('boom');
          return true;
        }
        return false;
      }
      case RC.MAGNESIUM:
        if (t > 900 && chance(0.2)) {
          setCell(i, FIRE_M, 2800); aux[i] = m; life[i] = 60 + rnd() * 60;
          emit('mg-burn'); sfx('fizz');
          return true;
        }
        return false;
      default:
        return false;
    }
  }

  // ---------------------------------------------------------------- update pass
  function updateCell(i, x, y, z, m) {
    curI = i;
    let t = temp[i];
    const k = kindOf(m, t);
    if (isElement[m]) {
      const p = k === GAS ? 3 : k === LIQUID ? 2 : 1;
      const old = ph[i];
      if (old !== p) {
        if (old) {
          const s = defs[m].sym;
          if (old === 1 && p === 2) emit('el-melt', s);
          else if (old === 2 && p === 3) emit('el-boil', s);
          else if (old === 1 && p === 3) emit('el-sublime', s);
          else if (old === 3 && p === 2) emit('el-condense', s);
          else if (old === 2 && p === 1) emit('el-freeze', s);
        }
        ph[i] = p;
        mark(i);
      }
      if (radHeat[m] > 0) {
        if (radioactive(i, x, y, z, m)) return;
        t = temp[i];
      }
    } else {
      // compound phase transitions; the cell is reset to just past the threshold (latent heat)
      const hk = hiK[m];
      if (hk > 0 && t >= hk && chance(0.25)) { setCell(i, hiTo[m], hk + 1); emit(hiEv[m]); return; }
      const lk = loK[m];
      if (lk > 0 && t < lk && chance(0.25)) { setCell(i, loTo[m], lk - 1); emit(loEv[m]); return; }
    }
    if (k === GAS && relax[m]) {
      const dt = (AMBIENT - t) * relax[m];
      t += dt; temp[i] = t;
      if (dt > HEAT_EPS || dt < -HEAT_EPS) mark(i, heatView ? 1 : 0);
    }
    const ig = igniteK[m];
    if (ig > 0 && t >= ig && k !== GAS && k !== FIRE && chance(0.12)) { ignite(i, m); return; }
    if (inert[m] === 0) {
      const r = rc[m];
      if (r !== 0 && react(r, i, x, y, z, m, t, k)) return;
    }
    switch (k) {
      case POWDER: case CHUNK_KIND: movePowder(i, x, y, z, densityAt(m, t, k)); break; // granular solids pile
      case LIQUID: moveLiquid(i, x, y, z, m, densityAt(m, t, k)); break;
      case GAS: moveGas(i, x, y, z, m, t); break;
      case FIRE: updateFire(i, x, y, z); break;
      default: if (buoyant[m]) floatUp(i, y, densityAt(m, t, k)); break; // SOLID stays put (ice floats)
    }
  }

  function updateChunkRow(c, y, fx, fz) {
    const cx = c % CW, cz = ((c / CW) | 0) % CD;
    const x0 = cx * C, z0 = cz * C;
    for (let zz = 0; zz < C; zz++) {
      const z = z0 + (fz ? C - 1 - zz : zz);
      const row = z * W + y * WD;
      for (let xx = 0; xx < C; xx++) {
        const x = x0 + (fx ? C - 1 - xx : xx);
        const i = row + x;
        const m = mat[i];
        if (m === 0 || stamp[i] === tick) continue;
        updateCell(i, x, y, z, m);
      }
    }
  }

  // ---------------------------------------------------------------- public API
  function step() {
    tick++;
    // pick the chunks to simulate this tick
    let nActive = 0;
    const rr = tick % RR_PERIOD;
    for (let c = 0; c < NC; c++) {
      const a = wake[c] ? 1 : (c % RR_PERIOD === rr ? 2 : 0);   // 2 = round-robin visit of a sleeping chunk
      active[c] = a;
      if (a) nActive++;
    }
    wake.fill(0);
    for (let c = 0; c < NC; c++) if (active[c]) heatChunk(c);
    // update bottom-to-top across all active chunks; alternate sweep directions to avoid bias
    const fz = tick & 1, fx = tick & 2;
    for (let cy = 0; cy < CH; cy++) {
      for (let ly = 0; ly < C; ly++) {
        const y = cy * C + ly;
        for (let czz = 0; czz < CD; czz++) {
          const cz = fz ? CD - 1 - czz : czz;
          for (let cxx = 0; cxx < CW; cxx++) {
            const cx = fx ? CW - 1 - cxx : cxx;
            const c = cx + cz * CW + cy * CWD;
            const a = active[c];
            if (!a) continue;
            rateMul = a === 2 ? RR_PERIOD : 1;
            updateChunkRow(c, y, fx, fz);
          }
        }
      }
    }
    rateMul = 1;
    stats.active = nActive;
  }
  const stats = { active: 0, chunks: NC };

  /** Apply a tool at a cell. tool: place | erase | heat | cool. r = sphere radius in cells. */
  function brush(tool, cx, cy, cz, r, m) {
    r = Math.max(0, Math.min(8, r | 0));
    const r2 = r * r + r;
    if (tool === 'place' && (!m || !defs[m])) return;
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy; if (y < 0 || y >= H) continue;
      for (let dz = -r; dz <= r; dz++) {
        const z = cz + dz; if (z < 0 || z >= D) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx; if (x < 0 || x >= W) continue;
          if (dx * dx + dy * dy + dz * dz > r2) continue;
          const j = idx(x, y, z);
          const n = mat[j];
          if (tool === 'place') {
            if (n !== 0 && !(n !== m && kindOf(n, temp[j]) === GAS)) continue; // only into air or gas
            setCell(j, m, placeT[m]);
            stamp[j] = 0;
            if (m === FIRE_M) life[j] = 50 + rnd() * 30;
            else if (m === SMOKE) life[j] = 60 + rnd() * 60;
          } else if (tool === 'erase') {
            if (n !== 0) setCell(j, 0, AMBIENT);
          } else if (tool === 'heat') {
            temp[j] = Math.min(6000, temp[j] + 70); mark(j);
          } else if (tool === 'cool') {
            temp[j] = Math.max(3, temp[j] - 45); mark(j);
          }
        }
      }
    }
    if (tool === 'place' && inert[m]) emit('noble', defs[m].sym);
  }

  /** Direct cell write for scenes/tests. */
  function set(x, y, z, m, t) {
    if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return;
    const i = idx(x, y, z);
    setCell(i, m, t ?? (m ? placeT[m] : AMBIENT));
    stamp[i] = 0;
    if (m === FIRE_M) life[i] = 50;
  }

  function clear() {
    mat.fill(0); temp.fill(AMBIENT); life.fill(0); aux.fill(0); ph.fill(0);
    counts.fill(0); counts[0] = N;
    wake.fill(1); rdirty.fill(1);
  }

  function drainEvents() {
    const out = [...events.values()];
    events.clear();
    return out;
  }

  /** Count cells of material m (tests / stats). */
  function count(m) { let c = 0; for (let i = 0; i < N; i++) if (mat[i] === m) c++; return c; }

  return {
    W, H, D, N, C, CW, CH, CD, NC, mat, temp, life, aux, ph, counts, rdirty, stats,
    get tick() { return tick; },
    set heatView(v) { if (v !== heatView) { heatView = v; rdirty.fill(1); } },
    get heatView() { return heatView; },
    idx, step, brush, set, clear, drainEvents, count,
    get: (x, y, z) => mat[idx(x, y, z)],
    wakeAll: () => { wake.fill(1); rdirty.fill(1); },
    ids: { WATER, ICE, STEAM, LAVA, OBSIDIAN, WOOD, FIRE: FIRE_M, SMOKE, ASH, RUST, SALT, SALTWATER, GLASS, OIL, ACID, MGO, STONE },
  };
}
