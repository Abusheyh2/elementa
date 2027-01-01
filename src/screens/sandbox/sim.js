// The powder world: free-moving dots with position, velocity and temperature, living in a coarse air grid.
// Pure logic, no DOM: runs in the worker and in node tests. y points down; speeds are dots per tick.
//
// Every dot is an entry in flat arrays; `map` holds dot index + 1 for each pixel of the world (0 = empty).
// The world is divided into 16x16 chunks. Where nothing has happened for a while, dots are only visited every
// 8th tick with their chances multiplied by 8 (rateMul), so slow processes such as rusting keep their pace.
//
// The world is sealed and heat is conserved. Heat is counted from 25 °C: a dot holds hc * (T - ROOM) + bond + lat, the air
// the same way. Inside a tick, dots and air only swap heat. The few real sources (burning fuel, reactions, vents, current,
// decay, machines and the player's tools) go through book(), so heat() always equals the sum of `ledger`.
import { KIND, RC, AIR_MOLAR, EL_BASE } from './materials.js';
import { createAir, AC, ATM, ROOM, CAP as AIR_CAP } from './air.js';

export const W = 400, H = 224;
const CH = 16, CW = W / CH, CHH = H / CH, AWAKE = 12;
const { SOLID, POWDER, LIQUID, GAS, FIRE, CHUNK } = KIND;
const GRAVITY = 0.085, DRAG = 0.985, MAX_V = 7;
const NX = [1, 1, 0, -1, -1, -1, 0, 1], NY = [0, 1, 1, 1, 0, -1, -1, -1];
const ALK_P = [0.02, 0.05, 0.12, 0.3, 0.6], ALK_HEAT = [40, 120, 260, 500, 800];   // Li, Na, K, Rb, Cs and Fr in water
const SMOTHER = 0.14;                         // below this share of oxygen ordinary fires go out
const BLAST = ROOM / ATM * AIR_CAP;           // heat that raises the pressure of one air cell by 1
const VENT_UNIT = 100, VENT_FULL = 30000;     // a lava vent holds a limited amount of heat
const PULSE = 16, BATTERY_EVERY = 24, WIRE_SPEED = 6;

export function createSim(M, { seed = 0x9e3779b9 } = {}) {
  const CAP = W * H;
  const map = new Int32Array(CAP);
  const A = {
    px: new Float32Array(CAP), py: new Float32Array(CAP), vx: new Float32Array(CAP), vy: new Float32Array(CAP), temp: new Float32Array(CAP), lat: new Float32Array(CAP), fuel: new Uint16Array(CAP),
    mat: new Uint8Array(CAP), life: new Uint16Array(CAP), aux: new Uint16Array(CAP), ph: new Uint8Array(CAP), rest: new Uint8Array(CAP), dir: new Int8Array(CAP), chg: new Uint8Array(CAP),
  };
  const { px, py, vx, vy, temp, lat, fuel, mat, life, aux, ph, rest, dir, chg } = A;
  const counts = new Uint32Array(256);
  const air = createAir(W / AC, H / AC), { AW } = air;
  const free = [], ledger = { tools: 0, fuel: 0, reactions: 0, vents: 0, current: 0, decay: 0, machines: 0 }; let top = 0, ticking = false, tick = 0, rateMul = 1, live = 0;
  const wake = new Uint8Array(CW * CHH).fill(AWAKE);
  const solid = new Uint16Array(air.N), gasCount = new Uint8Array(air.N);
  let charged = [], front = [];
  const broken = [];          // pixels where a solid was shattered since the last collapse check
  const events = new Map();
  const { kindOf, densityAt, defs, sqrtCond, hc, hiK, hiTo, loK, loTo, hiEv, loEv, hiL, loL, bond, burn, elec, tough, rubble, drag, slip, visc, rc, inert, halogen, acidReactive,
    isElement, violence, radHeat, decayP, hasFlame, molar, placeT, buoyant, z: Z } = M;
  const id = M.id, el = M.elId, fixed = M.kind;
  const WATER = id('water'), ICE = id('ice'), SNOW = id('snow'), STEAM = id('steam'), LAVA = id('lava'), OBSIDIAN = id('obsidian'), STONE = id('stone'), FIRE_M = id('fire'), ASH = id('ash'), SPARK = id('spark'), SMOKE = id('smoke');
  const SALT = id('salt'), BRINE = id('saltwater'), GLASS = id('glass'), ACID = id('acid'), LYE = id('lye'), VINEGAR = id('vinegar'), RUST = id('rust'), CO2 = id('co2'), SODA = id('soda');
  const SOIL = id('soil'), MUD = id('mud'), SEED = id('seed'), PLANT = id('plant'), SAND = id('sand'), CONCRETE = id('concrete'), BUBBLE = id('bubble'), INDICATOR = id('indicator'), SOAP = id('soap');
  const CUSO4 = id('cuso4'), LAMP = id('lamp'), WALL = id('wall'), FUSE = id('fuse'), OIL = id('oil'), WOOD = id('wood'), METHANE = id('methane'), FAN = id('fan'), WIRE = id('wire');
  const Hy = el('H'), O2 = el('O'), HE = el('He'), CU = el('Cu'), CL = el('Cl');
  const watery = new Uint8Array(256); for (const m of [WATER, BRINE, SOAP, INDICATOR]) watery[m] = 1;
  const airy = new Uint8Array(256); for (const m of [FIRE_M, SPARK, SMOKE, BUBBLE]) airy[m] = 1;      // made of air, and become air again
  const machine = new Uint8Array(256); for (const m of [WALL, FAN, id('source'), id('drain'), id('battery')]) machine[m] = 1;

  let rs = (seed >>> 0) || 1;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const chance = (p) => rnd() < p * rateMul;
  const emit = (code, arg = '') => { const k = `${code}|${arg}`; if (!events.has(k)) events.set(k, [code, arg]); };
  const sfx = (name) => emit('sfx', name);

  // ---------------------------------------------------------------- bookkeeping
  function mark(x, y) {
    const a = (x > 0 ? x - 1 : 0) >> 4, b = (x < W - 1 ? x + 1 : x) >> 4, c = (y > 0 ? y - 1 : 0) >> 4, d = (y < H - 1 ? y + 1 : y) >> 4;
    wake[c * CW + a] = AWAKE; if (b !== a) wake[c * CW + b] = AWAKE;
    if (d !== c) { wake[d * CW + a] = AWAKE; if (b !== a) wake[d * CW + b] = AWAKE; }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : map[y * W + x] - 1);   // dot index, -1 = empty or outside
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // ---- heat
  const cellAt = (x, y) => ((y / AC) | 0) * AW + ((x / AC) | 0);
  /** The air cell that a pixel breathes from: its own one, or if a wall cuts through that cell, the next one it can reach in a straight line. */
  function airAt(x, y) {
    const c = cellAt(x, y); if (!air.block[c]) return c;
    for (let d = 6; d >= 0; d -= 2) for (let s = 1; s <= AC; s++) {
      const a = x + NX[d] * s, b = y + NY[d] * s; if (!inside(a, b)) break;
      const q = (b * W + a), n = cellAt(a, b); if (solid[n] >> ((b & 3) * 4 + (a & 3)) & 1) break;
      if (n !== c) { if (!air.block[n]) return n; break; }
      if (map[q] && kind(map[q] - 1) === SOLID) break;
    }
    return c;
  }
  /** Find out from the dots where solids stop the air: cells that are full or cut in two, and closed faces between cells. */
  const cuts = new Uint8Array(65536);          // per 4x4 pattern of solid pixels: 1 = lets air through, 2 = does not
  function cut(mask) {
    if (!mask) return 0; if (mask === 65535) return 1; if (cuts[mask]) return cuts[mask] - 1;
    let parts = 0, seen = mask;
    for (let k = 0; k < 16; k++) {
      if (seen >> k & 1) continue; let edge = false; const list = [k]; seen |= 1 << k;
      while (list.length) { const q = list.pop(), a = q & 3, b = q >> 2; if (a === 0 || a === 3 || b === 0 || b === 3) edge = true; for (const n of [a ? q - 1 : -1, a < 3 ? q + 1 : -1, b ? q - 4 : -1, b < 3 ? q + 4 : -1]) if (n >= 0 && !(seen >> n & 1)) { seen |= 1 << n; list.push(n); } }
      if (edge) parts++;
    }
    cuts[mask] = parts > 1 ? 2 : 1; return cuts[mask] - 1;
  }
  function walls() {
    solid.fill(0);
    for (let i = 0; i < top; i++) if ((fixed[mat[i]] === SOLID && mat[i] !== FAN) || (fixed[mat[i]] === KIND.DYN && kindOf(mat[i], temp[i]) === SOLID)) { const x = px[i] | 0, y = py[i] | 0; solid[cellAt(x, y)] |= 1 << ((y & 3) * 4 + (x & 3)); }
    for (let c = 0; c < air.N; c++) {
      const m = solid[c]; air.block[c] = cut(m);
      const r = c % AW < AW - 1 ? solid[c + 1] : 0, d = c < air.N - AW ? solid[c + AW] : 0;
      air.shutR[c] = (m | r) && ((m >> 3 & 0x1111) | (r & 0x1111)) === 0x1111 ? 1 : 0; air.shutD[c] = (m | d) && ((m >> 12 & 15) | (d & 15)) === 15 ? 1 : 0;
    }
  }
  const heatOf = (i) => hc[mat[i]] * (temp[i] - ROOM) + bond[mat[i]] + lat[i];
  const book = (why, q) => { ledger[why] += q; return q; };
  /** Give dot i heat q from a real source. */
  const warm = (i, q, why) => { temp[i] += book(why, q) / hc[mat[i]]; };
  /** Hand heat q to the air at (x, y); what the air cannot give (it is nearly at absolute zero) comes from dot i. */
  function toAir(x, y, q, i = -1) { const d = air.heat(airAt(x, y), q); if (d !== q && i >= 0) temp[i] = Math.max(3, temp[i] + (q - d) / hc[mat[i]]); }
  function spawn(x, y, m, t = placeT[m], why = ticking ? 'reactions' : 'tools') {
    if (!inside(x, y) || map[y * W + x] || !m) return -1;
    const i = free.length ? free.pop() : top < CAP ? top++ : -1;
    if (i < 0) return -1;
    px[i] = x + 0.5; py[i] = y + 0.5; vx[i] = vy[i] = 0; temp[i] = t; lat[i] = fuel[i] = 0; mat[i] = m; book(why, heatOf(i));
    life[i] = aux[i] = ph[i] = rest[i] = chg[i] = 0; dir[i] = rnd() < 0.5 ? 1 : -1;
    map[y * W + x] = i + 1; counts[m]++; live++; mark(x, y);
    return i;
  }
  /** Make a flame, spark or smoke out of the air at (x, y). The heat comes from that air, or from `why`. */
  function spawnAir(x, y, m, t, why = '') {
    if (!inside(x, y) || map[y * W + x]) return -1;
    const c = airAt(x, y), i = spawn(x, y, m, t, 'reactions'); if (i < 0) return -1;
    const q = heatOf(i), need = q - air.take(c, hc[m]); ledger.reactions -= q;
    if (why) book(why, need); else { const d = -air.heat(c, -need); if (d < need) temp[i] -= (need - d) / hc[m]; }
    return i;
  }
  /** Remove a dot. During a tick its heat stays in the world, as warm air; only tools and machines (why) take it away. */
  function kill(i, why = ticking ? '' : 'tools') {
    if (!mat[i]) return;
    const x = px[i] | 0, y = py[i] | 0, m = mat[i];
    if (airy[m]) air.add(airAt(x, y), hc[m], temp[i]); else if (why) book(why, -heatOf(i)); else toAir(x, y, heatOf(i));
    map[y * W + x] = 0; counts[mat[i]]--; live--; mat[i] = 0; chg[i] = 0; free.push(i); mark(x, y);
  }
  /** Turn a dot into another material, keeping its place, motion and heat. With t it gets that temperature and the air takes the rest. */
  function turn(i, m, t) {
    if (!m) { kill(i); return; }
    const h = heatOf(i), x = px[i] | 0, y = py[i] | 0;
    counts[mat[i]]--; counts[m]++;
    mat[i] = m; lat[i] = 0; fuel[i] = 0; life[i] = aux[i] = ph[i] = rest[i] = 0;
    const own = ROOM + (h - bond[m]) / hc[m]; temp[i] = Math.max(3, t ?? own); if (temp[i] !== own) toAir(x, y, h - heatOf(i), i);
    if (kindOf(m, temp[i]) === SOLID) vx[i] = vy[i] = 0;
    mark(x, y);
  }
  /** Random one of the 8 neighbours: dot index, or -1. */
  const near = (x, y) => { const d = (rnd() * 8) | 0; return at(x + NX[d], y + NY[d]); };
  function emptyNear(x, y) {
    const s = (rnd() * 8) | 0;
    for (let k = 0; k < 8; k++) { const d = (s + k) & 7, nx = x + NX[d], ny = y + NY[d]; if (inside(nx, ny) && !map[ny * W + nx]) return ny * W + nx; }
    return -1;
  }
  const kind = (j) => kindOf(mat[j], temp[j]);

  // ---------------------------------------------------------------- moving
  function put(i, x, y) { map[(py[i] | 0) * W + (px[i] | 0)] = 0; mark(px[i] | 0, py[i] | 0); px[i] = x + 0.5; py[i] = y + 0.5; map[y * W + x] = i + 1; mark(x, y); }
  function trade(i, j) {
    const xi = px[i] | 0, yi = py[i] | 0, xj = px[j] | 0, yj = py[j] | 0;
    px[i] = xj + 0.5; py[i] = yj + 0.5; px[j] = xi + 0.5; py[j] = yi + 0.5;
    map[yi * W + xi] = j + 1; map[yj * W + xj] = i + 1; rest[j] = 0; mark(xi, yi); mark(xj, yj);
  }
  /** Move dot i (kind k) into pixel (x, y), pushing lighter stuff out of the way. dy > 0 = going down. */
  function go(i, k, x, y, dy) {
    if (!inside(x, y)) return false;
    const j = map[y * W + x] - 1;
    if (j < 0) { put(i, x, y); return true; }
    const n = mat[j], tn = temp[j], kn = kindOf(n, tn);
    if (kn === SOLID) return false;
    if (k === GAS || k === FIRE) {
      if (kn === LIQUID) { if (dy < 0 && rnd() < 0.5) { trade(i, j); return true; } return false; }   // bubbles rise
      if (kn === GAS && n !== mat[i] && dy !== 0 && rnd() < 0.3) { const d = molar[mat[i]] / temp[i] - molar[n] / tn; if (d * dy > 0) { trade(i, j); return true; } }
      return kn === FIRE && k === GAS && rnd() < 0.3 ? (trade(i, j), true) : false;
    }
    if (kn === GAS || kn === FIRE) { trade(i, j); return true; }
    if (kn !== LIQUID || dy < 0) return false;
    if (densityAt(mat[i], temp[i], k) > densityAt(n, tn, kn) + 0.005 && rnd() < (k === LIQUID ? 0.35 : 0.5) * Math.max(0.15, visc[n])) { trade(i, j); vx[i] *= 0.5; vy[i] *= 0.5; return true; }
    return false;
  }
  const openTo = (x, y) => { if (!inside(x, y)) return false; const j = map[y * W + x] - 1; if (j < 0) return true; const k = kind(j); return k === GAS || k === FIRE; };

  /** Open, or holding a liquid lighter than density d. */
  function thinner(x, y, d) { if (!inside(x, y)) return false; const j = map[y * W + x] - 1; if (j < 0) return true; const k = kind(j); return k === GAS || k === FIRE || (k === LIQUID && densityAt(mat[j], temp[j], k) < d - 0.005); }
  /** Exact position inside pixel (x, y). Storing as 32-bit can round into the next pixel, so check what was stored. */
  function place(i, fx, fy, x, y) { px[i] = fx; py[i] = fy; if ((px[i] | 0) !== x) px[i] = x + 0.5; if ((py[i] | 0) !== y) py[i] = y + 0.5; }
  /** Fly along the velocity until something is in the way. The world is a closed box. */
  function fly(i, k) {
    let a = vx[i], b = vy[i];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(a), Math.abs(b)))); a /= n; b /= n;
    for (let s = 0; s < n; s++) {
      const x0 = px[i] | 0, y0 = py[i] | 0, fx = px[i] + a, fy = py[i] + b, x = Math.floor(fx), y = Math.floor(fy);
      if (x === x0 && y === y0) { place(i, fx, fy, x, y); continue; }
      if (go(i, k, x, y, b)) { place(i, fx, fy, x, y); continue; }
      if (y !== y0 && x !== x0) {                                                  // slide along whatever is in the way
        if (go(i, k, x0, y, b)) { vx[i] *= -0.2; a = 0; continue; }
        if (go(i, k, x, y0, 0)) { land(i, k); b = 0; continue; }
      }
      if (y !== y0) { land(i, k); b = 0; } else { vx[i] *= -0.25; a = 0; }
      if (!a && !b) break;
    }
  }
  function land(i, k) {
    const hit = vy[i];
    if (k === LIQUID && hit > 1.4) { vx[i] += (rnd() - 0.5) * hit * 0.9; vy[i] = -hit * 0.18 * rnd(); } else if (k === POWDER && hit > 1.8) { vx[i] += (rnd() - 0.5) * hit * 0.35; vy[i] = 0; } else vy[i] = 0;
  }

  function moveHeavy(i, k, m, x, y, t) {
    const under = y + 1 < H ? map[(y + 1) * W + x] - 1 : -2;
    if (under >= 0 && mat[under] === m && vy[i] < 0.2 && vy[i] > -0.05 && x > 0 && x < W - 1 && (air.calm || (y > 0 && map[(y - 1) * W + x]))) {   // buried in its own kind
      const l = map[y * W + x - 1] - 1, q = map[y * W + x + 1] - 1;
      if (l >= 0 && q >= 0 && mat[l] === m && mat[q] === m && vx[i] < 0.15 && vx[i] > -0.15) { vx[i] = vy[i] = 0; return; }
    }
    const ac = ((y / AC) | 0) * AW + ((x / AC) | 0), dens = densityAt(m, t, k);
    if (!air.calm) { const c = Math.min(0.4, drag[m] + 0.045 / Math.max(0.3, dens)), ax = air.u[ac], ay = air.v[ac]; if (ax || ay) { vx[i] += (ax - vx[i]) * c * Math.min(1, Math.abs(ax)); vy[i] += (ay - vy[i]) * c * Math.min(1, Math.abs(ay)); } }
    const below = under, free0 = below === -1;
    vy[i] = Math.min(MAX_V, (vy[i] + GRAVITY) * DRAG); vx[i] *= free0 ? DRAG : 0.6;
    if (vx[i] > MAX_V) vx[i] = MAX_V; else if (vx[i] < -MAX_V) vx[i] = -MAX_V;
    if (!free0 && Math.abs(vx[i]) < 0.15 && vy[i] >= 0) {                          // resting on something
      vx[i] = 0;
      if (below >= 0) { const kb = kind(below); if (kb !== SOLID && !(kb === k && mat[below] === m) && go(i, k, x, y + 1, 1)) return; }
      vy[i] = 0;
      if (k === CHUNK && rnd() > 0.12) return;
      const d = k === LIQUID ? dir[i] : rnd() < 0.5 ? 1 : -1;
      if (k === LIQUID ? rnd() < Math.max(0.1, visc[m] * 1.5) : rnd() < slip[m]) for (const s of d > 0 ? [1, -1] : [-1, 1]) if (thinner(x + s, y, dens) && go(i, k, x + s, y + 1, 1)) { dir[i] = s; rest[i] = 0; return; }
      if (k === LIQUID) flow(i, m, x, y, dens);
      return;
    }
    if (free0) rest[i] = 0;
    fly(i, k);
  }
  /** Liquids run sideways until they find somewhere to fall; after a while without falling they settle. */
  function flow(i, m, x, y, dens) {
    const l = thinner(x - 1, y, dens), q = thinner(x + 1, y, dens);
    if (!l && !q) return;                                                        // boxed in: nothing to do, let the chunk sleep
    const up = y > 0 ? map[(y - 1) * W + x] - 1 : -1;
    if (l !== q && up >= 0 && kind(up) === LIQUID) { vx[i] = (q ? 1 : -1) * (0.5 + rnd() * 1.1) * visc[m]; rest[i] = 0; mark(x, y); return; }   // liquid on top pushes it out
    if (rest[i] > 60 ? rnd() > 0.01 : rnd() > visc[m] * 1.4) { if (rest[i] <= 60) mark(x, y); return; }
    const d = dir[i], far = 1 + ((rnd() * 6 * visc[m]) | 0); let tx = x;
    for (let s = 0; s < far; s++) { if (!thinner(tx + d, y, dens)) break; tx += d; if (thinner(tx, y + 1, dens) && go(i, LIQUID, tx, y + 1, 1)) { rest[i] = 0; return; } if (!openTo(tx, y)) break; }
    if (tx !== x && go(i, LIQUID, tx, y, 0)) { if (rest[i] < 250) rest[i]++; } else dir[i] = -d;
  }
  function moveGas(i, k, m, x, y, t) {
    const ac = ((y / AC) | 0) * AW + ((x / AC) | 0);
    const lift = k === FIRE ? 0.5 : Math.max(-0.8, Math.min(0.9, 1 - (molar[m] * air.t[ac] / Math.max(t, 20)) / AIR_MOLAR));   // ideal gas: what is hotter or lighter than the air around it rises
    vx[i] = (vx[i] + (rnd() - 0.5) * 0.45) * 0.9 + air.u[ac] * 0.12; vy[i] = (vy[i] - lift * 0.09 + (rnd() - 0.5) * 0.4) * 0.9 + air.v[ac] * 0.12;
    mark(x, y); fly(i, k);
  }

  // ---------------------------------------------------------------- heat
  function exchange(i, j) {
    const d = temp[j] - temp[i];
    if (d < 0.05 && d > -0.05) return;
    const k = sqrtCond[mat[i]] * sqrtCond[mat[j]] * 1.6; if (!k) return;
    const q = d * Math.min(k * rateMul, 0.24 * Math.min(hc[mat[i]], hc[mat[j]])); temp[i] += q / hc[mat[i]]; temp[j] -= q / hc[mat[j]];      // what one gains the other loses
    if (d > 2 || d < -2) { mark(px[i] | 0, py[i] | 0); }
  }

  // ---------------------------------------------------------------- fire
  function flame(x, y, t, tint = 0, n = 10 + rnd() * 16) { const c = emptyNear(x, y); if (c < 0) return -1; const f = spawnAir(c % W, (c / W) | 0, FIRE_M, t); if (f >= 0) { life[f] = n; aux[f] = tint; } return f; }
  /** Throw n glowing specks from (x, y); force sets how far they fly. */
  function throwSparks(x, y, n, force = 1.6, why = '') {
    for (let q = 0; q < n; q++) { const c = emptyNear(x, y); if (c < 0) return; const s = spawnAir(c % W, (c / W) | 0, SPARK, 1200, why); if (s < 0) return; const a = rnd() * 6.283, f = force * (0.4 + rnd()); vx[s] = Math.cos(a) * f; vy[s] = Math.sin(a) * f - force * 0.5; life[s] = 14 + rnd() * 26; aux[s] = 1; }
  }
  /** A jagged electric arc: specks that hang in the air for a moment. */
  function arc(x0, y0, x1, y1) {       // only the Spark tool makes these
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0))); let off = 0;
    for (let q = 0; q <= n; q++) { off += (rnd() - 0.5) * 2.2; off *= 0.9; const f = q / n, k = Math.sin(f * Math.PI), nx = -(y1 - y0) / n, ny = (x1 - x0) / n, s = spawnAir(Math.round(x0 + (x1 - x0) * f + nx * off * k * 2), Math.round(y0 + (y1 - y0) * f + ny * off * k * 2), SPARK, 1200, 'tools'); if (s >= 0) { life[s] = 2 + rnd() * 4; aux[s] = 2; } }
  }
  function updateSpark(i, x, y) {
    const hanging = aux[i] === 2, j = near(x, y); mark(x, y);
    if (j >= 0) {
      const n = mat[j], b = burn[n];
      if (watery[n] || n === ICE || n === SNOW) { if (rnd() < 0.5) { kill(i); return; } }
      else if (conducts(j)) pulse(j);
      else if (b && !life[j] && temp[i] >= b.at && rnd() < Math.min(0.8, b.catch * 1.5)) ignite(j, px[j] | 0, py[j] | 0);
    }
    if (!--life[i] || life[i] > 999) { kill(i); return; }
    if (hanging) return;
    const down = y + 1 < H ? map[(y + 1) * W + x] - 1 : -2;
    if (vy[i] > 0 && down !== -1 && (down === -2 || kind(down) !== GAS)) { vy[i] *= -0.35; vx[i] *= 0.7; }      // bounce
    vy[i] = Math.min(4, vy[i] + 0.07); vx[i] *= 0.985;
    fly(i, FIRE);
  }
  /** Fuels need oxygen in the air around them and no carbon dioxide; explosives, fuses and thermite bring their own oxygen. */
  let breath = 0, pure = -1;      // where the last canBurn() found oxygen: an air cell, and a dot of pure oxygen
  function canBurn(x, y, b) {
    breath = airAt(x, y); pure = -1; if (!b.o2) return true;
    let co2 = 0, open = 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + NX[d], ny = y + NY[d]; if (!inside(nx, ny)) continue;
      const j = map[ny * W + nx] - 1, n = j < 0 ? 0 : mat[j];
      if (n === CO2) co2++; else if (n === O2) { open++; pure = j; } else if (!n || n === FIRE_M || n === SPARK || n === SMOKE || n === STEAM || n === METHANE || n === Hy) { open++; breath = airAt(nx, ny); } else if (n === ASH) open++;      // ash lets air through
    }
    return open > 0 && co2 < 2 && (pure >= 0 || air.oxygen(breath) > SMOTHER);
  }
  /** Use up oxygen: dots of pure oxygen first (16 of them fill one air cell). */
  function breathe(a) { if (pure >= 0 && mat[pure] === O2) { if (rnd() < a * 16) kill(pure); } else air.breathe(breath, a); }
  function ignite(i, x, y) {
    const m = mat[i], b = burn[m];
    if (!b || life[i] || !canBurn(x, y, b)) return false;
    life[i] = fuel[i] || Math.max(1, b.ticks * (0.6 + rnd() * 0.8)); mark(x, y);
    if (m === WOOD) emit('fire-wood'); else if (m === OIL) emit('oil-fire'); else if (m === METHANE) emit('methane-burn');
    else if (m === Hy) { emit(pure >= 0 ? 'h2-o2' : 'h2-burn'); sfx('boom'); }
    else if (b.event) emit(b.event); else if (isElement[m]) emit('el-burn', defs[m].sym);
    if (m === OIL || m === WOOD) sfx('fizz');
    return true;
  }
  function burning(i, x, y, b) {
    mark(x, y);
    if (!canBurn(x, y, b)) { fuel[i] = life[i]; life[i] = 0; emit(air.oxygen(breath) > SMOTHER ? 'co2-smother' : 'no-oxygen'); return; }
    if (b.boom) { life[i] = 0; breathe(b.o2); explode(x, y, b.boom, Math.max(b.q, b.boom * BLAST), 'fuel'); finish(i, b); return; }
    // heat for this tick: the dot keeps what it needs to stay hot, the rest warms the air
    const q = book('fuel', b.q / b.ticks), m = mat[i], top = kind(i) === LIQUID ? b.at + 60 : b.T * (b.o2 ? 0.85 : 1), own = Math.max(0, Math.min(b.o2 ? q * (top > b.at + 60 ? 0.8 : 0.5) : q, (top - temp[i]) * hc[m]));
    temp[i] += own / hc[m]; air.heat(breath, q - own); if (b.o2) breathe(b.o2 / b.ticks);
    if (rnd() < Math.min(0.22, q / (b.T * hc[FIRE_M]) * 0.7)) flame(x, y, b.T);
    if (b.spread ? rnd() < 0.45 : b.T > 2500 && rnd() < 0.1) throwSparks(x, y, 1, b.spread ? 1.1 : 1.9);
    if (b.spread) for (let d = 0; d < 8; d++) { const j = at(x + NX[d], y + NY[d]); if (j >= 0 && burn[mat[j]] && !life[j] && (mat[j] === FUSE ? rnd() < 0.5 : burn[mat[j]].boom && rnd() < 0.5)) ignite(j, px[j] | 0, py[j] | 0); }
    if (--life[i] === 0) {
      if (b.spread) for (let d = 0; d < 8; d++) { const j = at(x + NX[d], y + NY[d]); if (j >= 0 && mat[j] === mat[i]) ignite(j, px[j] | 0, py[j] | 0); }   // a fuse never dies half-way
      finish(i, b);
    }
  }
  /** Burned up: the dot becomes ash, gas or nothing, and the air takes the heat it does not keep. */
  function finish(i, b) {
    for (const [m, p] of b.out) if (m && rnd() < p) { turn(i, m, b.event === 'thermite' ? temp[i] : Math.max(m === STEAM ? 400 : ROOM, Math.min(temp[i], 900))); if (m === SMOKE) life[i] = 60 + rnd() * 120; return; }
    kill(i);
  }
  /** A sudden release of heat q: the hot air is the pressure wave. f is the push on loose dots and solids nearby. */
  function explode(x, y, boom, q, why) {
    const ac = cellAt(x, y); air.block[ac] = 0; air.calm = false; book(why, q);
    let spare = boom < 2 ? 0 : q * 0.5;
    air.heat(ac, q - spare); if (boom < 2) return;
    sfx('boom');
    const R = Math.round(1 + Math.sqrt(boom) * 2.1);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy); if (d > R || !d) continue;
      const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue;
      const j = map[ny * W + nx] - 1, f = boom * (1 - d / (R + 1));
      if (j < 0) { if (rnd() < 0.06) { const ember = rnd() < 0.3, e = spawnAir(nx, ny, ember ? SPARK : FIRE_M, ember ? 1200 : 1800); if (e >= 0) { life[e] = ember ? 20 + rnd() * 30 : 4 + rnd() * 12; if (ember) aux[e] = 1; vx[e] = dx / d * f * 0.4; vy[e] = dy / d * f * 0.4; } } continue; }
      if (machine[mat[j]]) continue;
      const w = Math.min(spare, f * 18 * hc[mat[j]]); spare -= w; temp[j] += w / hc[mat[j]];
      if (kind(j) === SOLID) { if (tough[mat[j]] && tough[mat[j]] < f * 2.4) shatter(j, dx / d * f * 0.35, dy / d * f * 0.35); continue; }
      vx[j] += dx / d * f * 0.45; vy[j] += dy / d * f * 0.45; rest[j] = 0; mark(nx, ny);
    }
    air.heat(ac, spare);
  }
  function shatter(j, a, b) {
    const m = mat[j], r = rubble[m]; if (!r) return;
    if (broken.length < 4000) broken.push((py[j] | 0) * W + (px[j] | 0));
    if (m === WOOD) { const c = burn[WOOD]; life[j] = c.ticks * 0.3; mark(px[j] | 0, py[j] | 0); return; }
    turn(j, r); vx[j] = a; vy[j] = b; emit('shatter');
  }
  /** After a blast: solid pieces that broke off and no longer reach the floor or an unbreakable wall crumble. */
  function collapse() {
    const seen = new Uint8Array(CAP); let hit = false;
    for (const c0 of broken) for (let d0 = 0; d0 < 8; d0++) {
      const x0 = c0 % W + NX[d0], y0 = ((c0 / W) | 0) + NY[d0], s = at(x0, y0);
      if (s < 0 || seen[y0 * W + x0] || !rubble[mat[s]]) continue;
      const list = [y0 * W + x0]; let held = false; seen[list[0]] = 1;
      for (let q = 0; q < list.length; q++) {
        const x = list[q] % W, y = (list[q] / W) | 0; if (y === H - 1) held = true;
        for (let d = 0; d < 8; d++) { const nx = x + NX[d], ny = y + NY[d], j = at(nx, ny); if (j < 0 || kind(j) !== SOLID) continue; if (!rubble[mat[j]]) { held = true; continue; } if (!seen[ny * W + nx]) { seen[ny * W + nx] = 1; list.push(ny * W + nx); } }
      }
      if (held) continue;
      hit = true;
      for (const c of list) { const j = map[c] - 1; if (j < 0 || mat[j] === WOOD) continue; const m = mat[j]; turn(j, rubble[m]); vy[j] = rnd(); vx[j] = (rnd() - 0.5) * 0.8; }
    }
    broken.length = 0; if (hit) { emit('collapse'); sfx('boom'); }
  }
  function updateFire(i, x, y) {
    const c = airAt(x, y); let t = temp[i], l = life[i] || 24;
    { const q = (t - air.t[c]) * hc[FIRE_M] * 0.04; t = temp[i] = t - air.heat(c, q) / hc[FIRE_M]; air.calm = false; }
    const j = near(x, y);
    if (j >= 0) {
      const n = mat[j];
      if (watery[n] || n === ICE || n === SNOW) { if (rnd() < 0.35) { const q = (t - temp[j]) * hc[FIRE_M]; if (q > 0) { temp[j] += q / hc[n]; temp[i] -= q / hc[FIRE_M]; } kill(i); emit('extinguish'); sfx('fizz'); return; } }
      else if (n === CO2) { if (rnd() < 0.5) { emit('co2-smother'); kill(i); return; } }
      else if (burn[n] && !life[j] && t >= burn[n].at && rnd() < burn[n].catch) ignite(j, px[j] | 0, py[j] | 0);
      else if (sqrtCond[n] && !airy[n]) { const q = (t - temp[j]) * 0.05; temp[i] = t -= q / hc[FIRE_M]; temp[j] += q / hc[n]; if (q > 2) mark(x, y); }
      if (hasFlame[n] && !aux[i] && kind(j) !== GAS) { aux[i] = n; emit('flame', defs[n].sym); }
    }
    if (--l <= 0) { kill(i); if (rnd() < 0.12) { const s = spawnAir(x, y, SMOKE, air.t[c] + 40); if (s >= 0) life[s] = 40 + rnd() * 90; } return; }
    life[i] = l;
    moveGas(i, FIRE, FIRE_M, x, y, t);
  }

  // ---------------------------------------------------------------- electricity: pulses that run through conductors
  const conducts = (j) => { if (!elec[mat[j]]) return false; const k = kind(j); return k !== GAS; };
  function pulse(j) { if (chg[j] || !conducts(j)) return; chg[j] = PULSE; charged.push(j); front.push(j); }
  function zap(j, x, y) {                 // a charged conductor touches something that does not conduct
    const m = mat[j], b = burn[m];
    if (b && (b.boom || b.spread)) ignite(j, x, y);
    else if (m === LAMP) { if (!life[j]) emit('lamp-on'); life[j] = BATTERY_EVERY + 8; mark(x, y); }
    else if (m === WATER) { if (rnd() < 0.05 && Hy && O2) { turn(j, rnd() < 2 / 3 ? Hy : O2, temp[j]); emit('electrolysis'); } }
    else if (inert[m]) { life[j] = BATTERY_EVERY + 8; emit('noble', defs[m].sym); }
  }
  function electricity() {
    if (charged.length) { let n = 0; for (const j of charged) if (chg[j] && mat[j]) { chg[j]--; if (chg[j]) charged[n++] = j; } charged.length = n; }
    for (let s = 0; s < WIRE_SPEED && front.length; s++) {
      const now = front; front = [];
      for (const i of now) {
        if (!mat[i]) continue;
        const x = px[i] | 0, y = py[i] | 0; mark(x, y); if (mat[i] !== WIRE) warm(i, 0.5 * hc[mat[i]], 'current');
        for (let d = 0; d < 8; d++) { const j = at(x + NX[d], y + NY[d]); if (j < 0 || chg[j]) continue; if (conducts(j)) pulse(j); else if (s === 0 || mat[j] === LAMP || inert[mat[j]] || burn[mat[j]]) zap(j, px[j] | 0, py[j] | 0); }
      }
    }
  }

  // ---------------------------------------------------------------- chemistry: one random neighbour per visit
  function react(r, i, x, y, m, t) {
    const j = near(x, y), n = j < 0 ? 0 : mat[j];
    switch (r) {
      case RC.LAVA:
        if (watery[n] || n === ICE || n === SNOW) { if (chance(0.5)) {      // the lava pays for the steam
          const q = hc[STEAM] * (400 - ROOM) + bond[STEAM] - heatOf(j); if (q > 0) { temp[i] -= q / hc[LAVA]; temp[j] += q / hc[n]; } turn(j, STEAM);
          emit('lava-water'); sfx('fizz'); if (temp[i] < 1080) { turn(i, OBSIDIAN); return true; }
        } }
        return false;
      case RC.VENT: {
        // push molten rock up the pipe. All of it comes out of the vent's own store (aux), which runs dry one day.
        if (!aux[i]) aux[i] = VENT_FULL; mark(x, y);
        const pay = (q) => { aux[i] = Math.max(1, aux[i] - Math.ceil(q / VENT_UNIT)); return q; };
        if (temp[i] < 1600) warm(i, pay(Math.min(800, (1600 - temp[i]) * hc[m])), 'vents');
        if (rnd() < 0.5 && counts[LAVA] < 9000) for (let yy = y - 1; yy >= Math.max(0, y - 128); yy--) {
          const q = map[yy * W + x] - 1, k = q < 0 ? 0 : mat[q];
          if (q < 0 || k === STEAM || airy[k]) { if (q >= 0) kill(q); const s = spawn(x, yy, LAVA, 1560, 'vents'); if (s >= 0) { pay(heatOf(s)); vy[s] = -0.8 - rnd() * 2.4; vx[s] = (rnd() - 0.5) * 2.2; } break; }
          if (k === LAVA || k === STONE || k === OBSIDIAN) { if (temp[q] < 1510) warm(q, pay(k === LAVA ? Math.min(600, (1510 - temp[q]) * hc[k]) : 600), 'vents'); if (k === LAVA) continue; }
          break;
        }
        if (aux[i] === 1) { turn(i, LAVA); return true; }
        return false;
      }
      case RC.SAND: if (t > 1900 && chance(0.1)) { turn(i, GLASS); emit('sand-glass'); return true; } return false;
      case RC.SALT: if (n === WATER && chance(0.2)) { turn(i, BRINE); turn(j, BRINE); emit('salt-dissolve'); return true; } return false;
      case RC.BRINE:
        if (t < 252 && chance(0.25)) { turn(i, ICE, t); emit('water-freeze'); return true; }
        return false;
      case RC.OIL: { const q = at(x, y + 1); if (q >= 0 && watery[mat[q]] && chance(0.02)) emit('oil-float'); return false; }
      case RC.ACID:
        if (!n) return false;
        if (acidReactive[n] && kind(j) !== GAS && chance(0.05)) { emit('acid-metal', defs[n].sym); turn(j, Hy, temp[j]); warm(j, 20, 'reactions'); warm(i, 60, 'reactions'); if (rnd() < 0.4) turn(i, BRINE); sfx('fizz'); return true; }
        if (n === LYE && chance(0.5)) { warm(i, 100, 'reactions'); warm(j, 100, 'reactions'); turn(i, BRINE); turn(j, BRINE); emit('neutralize'); return true; }
        if (n === RUST && chance(0.05)) { kill(j); return false; }
        return false;
      case RC.CHALK: if ((n === ACID || n === VINEGAR) && chance(n === ACID ? 0.3 : 0.06)) { turn(i, CO2, t); turn(j, n === ACID ? BRINE : WATER); puff(x, y, 0.5); emit('chalk-acid'); sfx('fizz'); return true; } return false;
      case RC.SODA: if ((n === VINEGAR || n === ACID) && chance(0.35)) { turn(i, CO2, t); turn(j, WATER); vy[j] -= 1.4 * rnd(); puff(x, y, 1.1); emit('soda-vinegar'); sfx('fizz'); return true; } return false;
      case RC.BLUESTONE: if (n === WATER && chance(0.15)) { turn(i, CUSO4); turn(j, CUSO4); return true; } return false;
      case RC.CUSO4: if (n && acidReactive[n] && n !== CU && kind(j) !== GAS && chance(0.04)) { emit('displacement', defs[n].sym); turn(j, CU); turn(i, WATER); return true; } return false;
      case RC.LYE: return false;
      case RC.CEMENT:
        if (life[i]) { if ((life[i] = Math.max(1, life[i] - rateMul)) === 1) { warm(i, 16, 'reactions'); turn(i, CONCRETE); emit('cement-set'); return true; } mark(x, y); return false; }
        if (watery[n] && chance(0.3)) { life[i] = 500 + rnd() * 400; if (rnd() < 0.5) kill(j); }
        return false;
      case RC.SOIL: if ((n === WATER) && chance(0.08)) { turn(i, MUD); kill(j); return true; } return false;
      case RC.MUD: if (t > 335 && chance(0.02)) { turn(i, SOIL); return true; } return false;
      case RC.SEED: {
        const g = at(x, y + 1), k = g < 0 ? 0 : mat[g];
        if ((k === MUD || ((k === SOIL || k === SAND) && n === WATER)) && t > 278 && t < 318 && chance(0.02)) { turn(i, PLANT); aux[i] = 60 + rnd() * 50; emit('sprout'); return true; }
        return false;
      }
      case RC.PLANT: return plant(i, x, y, n, j, t);
      case RC.SOAP: {
        const ac = ((y / AC) | 0) * AW + ((x / AC) | 0), wind = Math.abs(air.u[ac]) + Math.abs(air.v[ac]);
        if (wind > 0.5 && y > 0 && !map[(y - 1) * W + x] && chance(0.03)) { const b = spawnAir(x, y - 1, BUBBLE, Math.min(360, air.t[ac])); if (b >= 0) { life[b] = 200 + rnd() * 300; vx[b] = air.u[ac] * 0.5; vy[b] = -0.8; emit('bubble'); if (rnd() < 0.15) { kill(i); return true; } } }
        return false;
      }
      case RC.BUBBLE: if (!--life[i] || (n && n !== BUBBLE && kind(j) !== GAS && n !== SOAP && rnd() < 0.3) || t > 380) { kill(i); return true; } return false;
      case RC.INDICATOR: {
        if (!aux[i]) aux[i] = 128;
        const a = n === ACID ? 20 : n === VINEGAR ? 70 : n === CO2 ? 105 : n === LYE ? 245 : n === SODA || n === SOAP ? 180 : 0;
        if (a) { if (Math.abs(aux[i] - a) > 20) { aux[i] += Math.sign(a - aux[i]) * 18; mark(x, y); if (Math.abs(aux[i] - 128) > 30) emit('indicator', aux[i] < 128 ? 'acid' : 'base'); } }
        else if (n === INDICATOR && aux[j] && Math.abs(aux[j] - aux[i]) > 3) { const s = (aux[j] + aux[i]) / 2; aux[i] = Math.round(s); aux[j] = Math.round(s); mark(x, y); }
        return false;
      }
      case RC.BATTERY: mark(x, y); if ((tick + 1) % BATTERY_EVERY === 0) for (let d = 0; d < 8; d++) { const q = at(x + NX[d], y + NY[d]); if (q >= 0) pulse(q); } return false;
      case RC.LAMP: if (life[i]) { life[i]--; mark(x, y); } return false;
      case RC.FAN: {
        const d = aux[i] & 3, ac = ((y / AC) | 0) * AW + ((x / AC) | 0); air.calm = false; mark(x, y);
        for (let s = 0; s < 3; s++) { const c = ac + (d === 0 ? s : d === 1 ? s * AW : d === 2 ? -s : -s * AW); if (c < 0 || c >= air.N) break; if (d === 0) air.u[c] += (4 - air.u[c]) * 0.06; else if (d === 2) air.u[c] += (-4 - air.u[c]) * 0.06; else if (d === 1) air.v[c] += (4 - air.v[c]) * 0.06; else air.v[c] += (-4 - air.v[c]) * 0.06; }
        return false;
      }
      case RC.SOURCE:
        if (!aux[i]) { if (n && !machine[n] && !airy[n]) aux[i] = n; else if (n === m && aux[j]) aux[i] = aux[j]; return false; }
        mark(x, y); if (rnd() < 0.08) { const c = emptyNear(x, y); if (c >= 0) spawn(c % W, (c / W) | 0, aux[i], undefined, 'machines'); }
        return false;
      case RC.DRAIN: for (let d = 0; d < 8; d++) { const q = at(x + NX[d], y + NY[d]); if (q >= 0 && !machine[mat[q]] && kind(q) !== SOLID) kill(q, 'machines'); } return false;
      case RC.ALKALI: case RC.ALKEARTH: {
        if (!n) return false; const v = violence[m];
        if (watery[n] || n === ACID) {
          if (!chance(v < 0 ? 0.01 : ALK_P[v])) return false;
          emit(v < 0 ? 'alkaline-water' : 'alkali-water', defs[m].sym); warm(j, v < 0 ? 60 : ALK_HEAT[v] * 2.4, 'reactions');
          if (n !== ACID && rnd() < 0.5) turn(j, LYE);
          if (v >= 2) { toAir(x, y, book('reactions', 700)); flame(x, y, 1300, m, 24); }
          if (v >= 3) explode(x, y, v * 2.2, v * 2.2 * BLAST, 'reactions'); else { puff(x, y, 0.6); sfx('fizz'); }
          turn(i, Hy, temp[i]); warm(i, v >= 2 ? 700 : 40, 'reactions'); return true;
        }
        if (v >= 0 && halogen[n] && chance(0.3)) { emit('alkali-halogen', `${defs[m].sym}|${defs[n].sym}`); toAir(x, y, book('reactions', 900)); flame(x, y, 1400, m, 30); kill(j); warm(i, 500, 'reactions'); turn(i, SALT); sfx('fizz'); return true; }
        return false;
      }
      case RC.IRON: { const p = n === WATER ? 0.0006 : n === BRINE ? 0.0025 : n === STEAM ? 0.0004 : 0; if (p && chance(p)) { turn(i, RUST); emit('rust'); return true; } return false; }
      default: return false;
    }
  }
  const puff = (x, y, p) => { const c = cellAt(x, y); air.gas[c] = Math.min(255, air.gas[c] + p * 5); air.calm = false; };      // fresh gas pushes the air aside
  /** Plants drink water, pass it up to their tips, grow there, and turn carbon dioxide into oxygen. aux = energy, life is used by fire. */
  function plant(i, x, y, n, j, t) {
    if (n === WATER && aux[i] < 400 && chance(0.2)) { kill(j); aux[i] += 14; }
    else if (n === CO2 && chance(0.1)) { turn(j, O2, temp[j]); aux[i] += 4; emit('photosynthesis'); }
    if (!aux[i]) return false;
    mark(x, y);
    for (let s = 0; s < 3; s++) { const q = at(x + ((rnd() * 3) | 0) - 1, y - 1); if (q >= 0 && mat[q] === PLANT && aux[q] < aux[i]) { const give = Math.ceil(aux[i] * 0.7); aux[q] += give; aux[i] -= give; return false; } }
    if (!chance(0.12) || t < 275 || t > 325) return false;
    const a = x + (rnd() < 0.5 ? 0 : rnd() < 0.5 ? -1 : 1), b = y - (rnd() < 0.8 ? 1 : 0);
    if (!inside(a, b) || map[b * W + a]) return false;
    let crowd = 0; for (let d = 0; d < 8; d++) { const q = at(a + NX[d], b + NY[d]); if (q >= 0 && mat[q] === PLANT) crowd++; }
    if (crowd > 2) return false;
    const g = spawn(a, b, PLANT); if (g < 0) return false;
    const keep = rnd() < 0.14 ? aux[i] >> 1 : 0; aux[g] = Math.max(0, aux[i] - keep - 1); aux[i] = keep;     // sometimes branch
    return false;
  }
  function radioactive(i, x, y, m) {
    warm(i, radHeat[m] * rateMul * 0.5 * hc[m], 'decay'); mark(x, y); emit('radio-heat', defs[m].sym);
    if (!(decayP[m] > 0) || !chance(decayP[m])) return false;
    const alpha = Z[m] >= 84, q = EL_BASE + (alpha ? Z[m] - 2 : Z[m] + 1), to = defs[q] ? q : 0;
    emit(alpha ? 'decay-alpha' : 'decay-beta', `${defs[m].sym}|${to ? defs[to].sym : ''}`); sfx('blip');
    if (temp[i] < 5850) warm(i, 150 * hc[m], 'decay'); turn(i, to);
    if (alpha && HE) { const c = emptyNear(x, y); if (c >= 0) spawn(c % W, (c / W) | 0, HE, 600, 'decay'); }
    return true;
  }

  /** Strongest pressure around an air cell (solids keep pressure out of their own cell). */
  const pressOn = (c) => Math.max(Math.abs(air.p[c]), c % AW ? Math.abs(air.p[c - 1]) : 0, c % AW < AW - 1 ? Math.abs(air.p[c + 1]) : 0, c >= AW ? Math.abs(air.p[c - AW]) : 0, c < air.N - AW ? Math.abs(air.p[c + AW]) : 0);

  // ---------------------------------------------------------------- one tick
  function update(i) {
    const m = mat[i], x = px[i] | 0, y = py[i] | 0, c = (y >> 4) * CW + (x >> 4);
    if (wake[c]) rateMul = 1; else { if (((tick + i) & 7) !== 0) return; rateMul = 8; }
    if (m === FIRE_M) { updateFire(i, x, y); return; }
    if (m === SPARK) { updateSpark(i, x, y); return; }
    // heat: right and lower neighbour, and the air that touches the dot (glowing dots also radiate, which grows fast with temperature)
    let bare = y > 0 && !map[(y - 1) * W + x] ? (y - 1) * W + x : -1, j = x < W - 1 ? map[y * W + x + 1] - 1 : -2; if (j >= 0) exchange(i, j); else if (j === -1 && bare < 0) bare = y * W + x + 1;
    j = y < H - 1 ? map[(y + 1) * W + x] - 1 : -2; if (j >= 0) exchange(i, j); else if (j === -1 && bare < 0) bare = (y + 1) * W + x;
    if (bare < 0 && x > 0 && !map[y * W + x - 1]) bare = y * W + x - 1;
    const ac = cellAt(x, y);
    let t = temp[i]; const k0 = kind(i);      // gases mix with the air, so they trade heat faster
    if (bare >= 0 && sqrtCond[m]) { const c = airAt(bare % W, (bare / W) | 0), da = air.t[c] - t; if (da > 0.5 || da < -0.5) { t = temp[i] = t - air.heat(c, -da * Math.min(0.2, 0.2 * hc[m], 0.02 * sqrtCond[m] * rateMul * (t > 600 ? 1 + (t / 1000) ** 3 : k0 === GAS ? 6 : 1))) / hc[m]; if (da > 40 || da < -40) mark(x, y); } }
    const k = kindOf(m, t), b = burn[m];
    if (isElement[m]) {
      const p = k === GAS ? 3 : k === LIQUID ? 2 : 1, old = ph[i];
      if (old !== p) {
        if (old) { const s = defs[m].sym; if (old === 1 && p === 2) emit('el-melt', s); else if (old === 2 && p === 3) emit('el-boil', s); else if (old === 1 && p === 3) emit('el-sublime', s); else if (old === 3 && p === 2) emit('el-condense', s); else if (old === 2 && p === 1) emit('el-freeze', s); }
        ph[i] = p; mark(x, y);
      }
      if (radHeat[m] > 0 && radioactive(i, x, y, m)) return;
    }
    if (b) { if (life[i] && m !== PLANT) { burning(i, x, y, b); if (mat[i] !== m) return; } else if (m === PLANT && life[i]) { burning(i, x, y, b); if (mat[i] !== m) return; } else if (t >= b.at && chance(0.3)) ignite(i, x, y); }
    // melting, boiling, freezing: the dot stays at that temperature until it has taken up (or given off) the latent heat
    if (hiK[m] && (t > hiK[m] || lat[i] > 0)) {
      lat[i] += hc[m] * (t - hiK[m]); t = temp[i] = hiK[m];
      if (lat[i] < 0) { t = temp[i] = t + lat[i] / hc[m]; lat[i] = 0; } else if (lat[i] >= hiL[m]) { const to = m === BRINE && rnd() < 0.5 ? SALT : hiTo[m], e = hiEv[m]; turn(i, to, to === SALT || to === M.byKey.bluestone ? t : undefined); emit(e); return; }
    } else if (loK[m] && (t < loK[m] || lat[i] < 0)) {
      lat[i] += hc[m] * (t - loK[m]); t = temp[i] = loK[m];
      if (lat[i] > 0) { t = temp[i] = t + lat[i] / hc[m]; lat[i] = 0; } else if (-lat[i] >= loL[m]) { const e = loEv[m]; turn(i, loTo[m]); emit(e); return; }
    }
    if (rc[m] && react(rc[m], i, x, y, m, t)) return;
    if (!mat[i]) return;
    if (k === SOLID) {
      if (tough[m] && !air.calm && pressOn(ac) > tough[m] && rnd() < 0.3) { shatter(i, air.u[ac] * 0.4, air.v[ac] * 0.4); return; }
      if (buoyant[m]) { const q = y > 0 ? map[(y - 1) * W + x] - 1 : -1; if (q >= 0 && kind(q) === LIQUID && densityAt(mat[q], temp[q], LIQUID) > densityAt(m, t, k) && rnd() < 0.3) trade(i, q); }
      return;
    }
    if (k === GAS) { gasCount[ac]++; if (m === SMOKE && !(life[i] = (life[i] || 120) - 1)) { kill(i); return; } if (inert[m] && life[i]) life[i]--; moveGas(i, k, m, x, y, t); return; }
    moveHeavy(i, k, m, x, y, t);
  }

  function step() {
    tick++; ticking = true;
    if (tick % 6 === 0) { walls(); for (let a = 0; a < air.N; a++) { // how crowded it is with gas: averaged over the neighbours and over time, because single dots jump about
      if (air.block[a]) { air.gas[a] = 0; continue; }
      let n = gasCount[a] * 2, w = 2; for (const [k, ok] of [[a - 1, a % AW > 0], [a + 1, a % AW < AW - 1], [a - AW, a >= AW], [a + AW, a < air.N - AW]]) if (ok && !air.block[k]) { n += gasCount[k]; w++; }
      const d = Math.min(32, n / w / 6) - air.gas[a]; if (Math.abs(d) > 0.02) { if (Math.abs(d) > 1) air.calm = false; air.gas[a] += d * 0.3; } else air.gas[a] += d;
    } gasCount.fill(0); }
    air.step();
    electricity();
    if (tick & 1) for (let i = 0; i < top; i++) { if (mat[i]) update(i); } else for (let i = top - 1; i >= 0; i--) if (mat[i]) update(i);
    if (broken.length && tick % 20 === 0) collapse();
    for (let c = 0; c < wake.length; c++) if (wake[c]) wake[c]--;
    ticking = false;
  }

  // ---------------------------------------------------------------- tools
  /** Every dot of a square brush, n = 2r + 1 dots wide. r may end in .5: an even square reaches one dot further right and down. */
  const square = (x, y, r, fn) => { const lo = -Math.floor(r), hi = Math.ceil(r); for (let b = lo; b <= hi; b++) for (let a = lo; a <= hi; a++) if (inside(x + a, y + b)) fn(x + a, y + b); };
  /** tool: place | erase | heat | cool | wind | drag | mix | spark. o: { mat, temp, dir, dx, dy } */
  function brush(tool, x, y, r, o = {}) {
    x |= 0; y |= 0;
    if (tool === 'place') {
      const m = o.mat, t = o.temp || placeT[m], k = kindOf(m, t), loose = k !== SOLID && r > 0;
      square(x, y, r, (a, b) => {
        const j = at(a, b);
        if (j >= 0 && k === SOLID && (kind(j) === GAS || kind(j) === LIQUID || kind(j) === FIRE)) kill(j);
        if (loose && rnd() > (k === FIRE ? 0.12 : k === GAS ? 0.2 : 0.3)) return;
        const i = airy[m] ? spawnAir(a, b, m, t, 'tools') : spawn(a, b, m, t); if (i >= 0) { if (o.dir) aux[i] = o.dir; if (m === FIRE_M) life[i] = 30 + rnd() * 30; else if (m === SPARK) { const q = rnd() * 6.283; aux[i] = 1; life[i] = 18 + rnd() * 30; vx[i] = Math.cos(q) * 1.6; vy[i] = Math.sin(q) * 1.6 - 0.6; } }
      });
      if (inert[m]) emit('noble', defs[m].sym);
    } else if (tool === 'erase') square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) kill(j); });
    else if (tool === 'heat' || tool === 'cool') {
      const d = tool === 'heat' ? 1 : -1;
      square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) warm(j, ((d > 0 ? Math.min(6000, temp[j] * 1.02 + 12) : Math.max(3, temp[j] * 0.97 - 4)) - temp[j]) * hc[mat[j]], 'tools'); mark(a, b); });
      const cells = new Set(); square(x, y, r, (a, b) => cells.add(cellAt(a, b)));
      for (const c of cells) if (d > 0 ? air.t[c] < 2500 : air.t[c] > 90) book('tools', air.heat(c, d * 250));
    } else if (tool === 'wind') {
      const q = Math.ceil((r + 2) / AC), cx = (x / AC) | 0, cy = (y / AC) | 0; air.calm = false;
      for (let b = cy - q; b <= cy + q; b++) for (let a = cx - q; a <= cx + q; a++) if (a >= 0 && b >= 0 && a < AW && b < air.AH) { const c = b * AW + a; air.u[c] = Math.max(-7, Math.min(7, air.u[c] + (o.dx || 0) * 0.35)); air.v[c] = Math.max(-7, Math.min(7, air.v[c] + (o.dy || 0) * 0.35)); }
      square(x, y, r + 8, (a, b) => { if (at(a, b) >= 0) mark(a, b); });
    } else if (tool === 'drag') square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0 && kind(j) !== SOLID) { vx[j] = vx[j] * 0.5 + (o.dx || 0) * 0.5 + (x - a) * 0.04; vy[j] = vy[j] * 0.5 + (o.dy || 0) * 0.5 - GRAVITY + (y - b) * 0.04; rest[j] = 0; mark(a, b); } });
    else if (tool === 'mix') square(x, y, r, (a, b) => { const i = at(a, b), j = at(x + Math.round((rnd() - 0.5) * 2 * r), y + Math.round((rnd() - 0.5) * 2 * r)); if (i >= 0 && j >= 0 && i !== j && kind(i) !== SOLID && kind(j) !== SOLID) trade(i, j); });
    else if (tool === 'spark') {
      // jump to the nearest thing that conducts or explodes, or just crackle in the air
      let to = null, best = 26; for (let b = -24; b <= 24; b++) for (let a = -24; a <= 24; a++) { const j = at(x + a, y + b), d = Math.hypot(a, b); if (j >= 0 && d < best && (conducts(j) || burn[mat[j]]?.boom)) { best = d; to = [x + a, y + b, j]; } }
      if (to && best > 2) { arc(x, y, to[0], to[1]); const j = to[2]; if (conducts(j)) pulse(j); else zap(j, to[0], to[1]); } else if (!to && rnd() < 0.5) { const a = rnd() * 6.283, l = 7 + rnd() * 9; arc(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); }
      throwSparks(x, y, 2, 1.6, 'tools');
      square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) { if (conducts(j)) pulse(j); else zap(j, a, b); } });
    }
  }
  /** Fill the closed empty area around a point. Refuses areas that are too big. */
  function fill(x, y, m, t = placeT[m], max = 20000) {
    if (!inside(x, y) || map[y * W + x]) return 0;
    const seen = new Uint8Array(CAP), list = [y * W + x]; seen[list[0]] = 1;
    for (let q = 0; q < list.length; q++) { const c = list[q], a = c % W, b = (c / W) | 0; for (let d = 0; d < 8; d += 2) { const nx = a + NX[d], ny = b + NY[d]; if (!inside(nx, ny)) continue; const e = ny * W + nx; if (!seen[e] && !map[e]) { seen[e] = 1; list.push(e); } } if (list.length > max) return 0; }
    for (const c of list) spawn(c % W, (c / W) | 0, m, t);
    return list.length;
  }
  function clear() { map.fill(0); mat.fill(0); counts.fill(0); chg.fill(0); free.length = 0; top = live = 0; charged = []; front = []; broken.length = 0; air.fresh(); air.block.fill(0); air.shutR.fill(0); air.shutD.fill(0); air.gas.fill(0); solid.fill(0); gasCount.fill(0); for (const k in ledger) ledger[k] = 0; wake.fill(AWAKE); events.clear(); }

  // ---------------------------------------------------------------- undo and saves
  const snapshot = () => ({ top, live, free: free.slice(), map: map.slice(), counts: counts.slice(), air: air.snapshot(), ledger: { ...ledger }, a: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v.slice(0, top)])) });
  function restore(s) { clear(); top = s.top; live = s.live; free.push(...s.free); map.set(s.map); counts.set(s.counts); for (const k in A) A[k].set(s.a[k]); chg.fill(0); air.restore(s.air); Object.assign(ledger, s.ledger); }
  /** Runs of [material key, aux, temperature, length] as JSON; keys survive changes to the material list. */
  function save() {
    const out = []; let last = null;
    for (let c = 0; c < CAP; c++) { const i = map[c] - 1, k = i < 0 ? 0 : defs[mat[i]].key, a = i < 0 || mat[i] === FIRE_M ? 0 : aux[i], t = i < 0 ? 0 : Math.round(temp[i]); if (last && last[0] === k && last[1] === a && Math.abs(last[2] - t) < 4) last[3]++; else out.push(last = [k, a, t, 1]); }
    const q = air.totals(); return JSON.stringify({ v: 1, w: W, h: H, air: [q.amount, q.T, q.oxygen].map((x) => +x.toFixed(4)), d: out });
  }
  function load(json) {
    const s = JSON.parse(json); if (s.v !== 1 || s.w !== W || s.h !== H) return false;
    clear(); let c = 0;
    for (const [k, a, t, n] of s.d) { const m = k ? M.byKey[k] || 0 : 0; if (m) for (let q = 0; q < n; q++) { const i = spawn((c + q) % W, ((c + q) / W) | 0, m, t); if (i >= 0) aux[i] = a; } c += n; }
    if (s.air) { air.even(...s.air); book('tools', air.totals().heat); }
    return true;
  }
  /** All heat in the world above 25 °C: dots and air. Equals the sum of the ledger. */
  function heat() { let q = air.totals().heat; for (let i = 0; i < top; i++) if (mat[i]) q += heatOf(i); return q; }
  /** Let fresh air in: the old air leaves and takes its heat with it. */
  function freshAir() { for (let i = 0; i < top; i++) if (mat[i] && airy[mat[i]]) kill(i); book('tools', -air.totals().heat); air.fresh(); air.calm = false; wake.fill(AWAKE); }
  const drainEvents = () => { const e = [...events.values()]; events.clear(); return e; };
  return { W, H, M, air, A, ledger, heat, freshAir, map, counts, step, brush, fill, spawn, kill, clear, snapshot, restore, save, load, drainEvents, at, pulse,
    set: (x, y, m, t) => { const j = at(x, y); if (j >= 0) kill(j); return m ? spawn(x, y, m, t) : -1; },
    get top() { return top; }, get live() { return live; }, get tick() { return tick; } };
}
