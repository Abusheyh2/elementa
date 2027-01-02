// The powder world: free-moving dots with position, velocity and temperature, living in a coarse air grid.
// Pure logic, no DOM: runs in the worker and in node tests. y points down; speeds are dots per tick.
// This file holds the rules: chemistry, fire, current, tools. The loops over all dots are in engine.cpp and share the same memory.
//
// Every dot is an entry in flat arrays; `map` holds dot index + 1 for each pixel of the world (0 = empty).
// The world is divided into 16x16 chunks. Where nothing has happened for a while, dots are only visited every
// 8th tick with their chances multiplied by 8 (I[RATE]), so slow processes such as rusting keep their pace.
//
// The world is sealed and heat is conserved. Heat is counted from 25 °C: a dot holds hc * (T - ROOM) + bond + lat, the air
// the same way. Inside a tick, dots and air only swap heat. The few real sources (burning fuel, reactions, vents, current,
// decay, machines and the player's tools) go through book(), so heat() always equals the sum of `ledger`.
import { KIND, RC, AIR_MOLAR, EL_BASE } from './materials.js';
import { createEngine, TOP, TICK, RATE, RANDOM, VIEW } from './engine.js';
import { createAir, AC, ATM, ROOM, CAP as AIR_CAP } from './air.js';

export { loadEngine } from './engine.js';
export const W = 400, H = 224;
const AWAKE = 12;
const { SOLID, LIQUID, GAS, FIRE } = KIND;
const GRAVITY = 0.085;       // as in engine.cpp
const NX = [1, 1, 0, -1, -1, -1, 0, 1], NY = [0, 1, 1, 1, 0, -1, -1, -1];
const ALK_P = [0.02, 0.05, 0.12, 0.3, 0.6], ALK_HEAT = [40, 120, 260, 500, 800];   // Li, Na, K, Rb, Cs and Fr in water
const SMOTHER = 0.14;                         // below this share of oxygen ordinary fires go out
const BLAST = ROOM / ATM * AIR_CAP;           // heat that raises the pressure of one air cell by 1
const VENT_UNIT = 100, VENT_FULL = 30000;     // a lava vent holds a limited amount of heat
const WARMER = 25, COLDEST = 3.15;            // degrees that the Heat tool adds in a second; -270 °C
const DROP = 0.2;                             // air cells in one dot of liquid air. Real air shrinks 700 times, which would be too little to see
const MIN_AIR = 0.1;                          // this much of the air always stays a gas
const ARGON = 0.012;                          // share of argon in the air that is not oxygen
const BLADE = 24, WORK = 60;                  // how thick a turbine may be, and the heat it turns into one pulse of current
const CLOSED = 20000;                         // a bigger empty space counts as open
const PULSE = 16, BATTERY_EVERY = 24, WIRE_SPEED = 6;

export function createSim(M, { seed = 0x9e3779b9 } = {}) {
  const CAP = W * H;
  const engine = createEngine(M, {
    flame: (i, x, y) => { if (mat[i] === SPARK) updateSpark(i, x, y); else updateFire(i, x, y); }, phase, radio: (i, x, y) => +radioactive(i, x, y, mat[i]), burn: (i, x, y) => burning(i, x, y, burn[mat[i]]), ignite, change,
    react: (i, x, y, t, j) => +react(rc[mat[i]], i, x, y, mat[i], t, j), shatter, gone: (i) => kill(i),
  });
  const { mem, mark, airAt, fly, moveGas, trade } = engine, { map, wake, I } = mem;
  const A = Object.fromEntries(['px', 'py', 'vx', 'vy', 'temp', 'lat', 'fuel', 'mat', 'life', 'aux', 'ph', 'rest', 'dir', 'chg'].map((k) => [k, mem[k]]));
  const { px, py, vx, vy, temp, lat, fuel, mat, life, aux, ph, rest, dir, chg } = A;
  const counts = new Uint32Array(256), goal = new Float32Array(CAP + CAP / AC / AC), heated = new Float64Array(CAP + CAP / AC / AC).fill(-99);      // see climb()
  const air = createAir(W / AC, H / AC, engine), { AW } = air;
  const free = [], ledger = { tools: 0, fuel: 0, reactions: 0, vents: 0, current: 0, decay: 0, machines: 0 }; let ticking = false, live = 0;
  let charged = [], front = [];
  const broken = [];          // pixels where a solid was shattered since the last collapse check
  const events = new Map();
  const { kindOf, defs, sqrtCond, hc, hiTo, loTo, hiEv, loEv, bond, burn, elec, tough, rubble, rc, inert, halogen, acidReactive,
    isElement, violence, radHeat, decayP, hasFlame, placeT, z: Z } = M;
  const id = M.id, el = M.elId;
  const WATER = id('water'), ICE = id('ice'), SNOW = id('snow'), STEAM = id('steam'), LAVA = id('lava'), OBSIDIAN = id('obsidian'), STONE = id('stone'), FIRE_M = id('fire'), ASH = id('ash'), SPARK = id('spark'), SMOKE = id('smoke');
  const SALT = id('salt'), BRINE = id('saltwater'), GLASS = id('glass'), ACID = id('acid'), LYE = id('lye'), VINEGAR = id('vinegar'), RUST = id('rust'), CO2 = id('co2'), SODA = id('soda');
  const SOIL = id('soil'), MUD = id('mud'), SEED = id('seed'), PLANT = id('plant'), SAND = id('sand'), CONCRETE = id('concrete'), BUBBLE = id('bubble'), INDICATOR = id('indicator'), SOAP = id('soap');
  const CUSO4 = id('cuso4'), LAMP = id('lamp'), WALL = id('wall'), FUSE = id('fuse'), OIL = id('oil'), WOOD = id('wood'), METHANE = id('methane'), FAN = id('fan'), WIRE = id('wire'), TURBINE = id('turbine');
  const Hy = el('H'), O2 = el('O'), HE = el('He'), N2 = el('N'), AR = el('Ar'), CU = el('Cu'), CL = el('Cl');
  const watery = new Uint8Array(256); for (const m of [WATER, BRINE, SOAP, INDICATOR]) watery[m] = 1;
  const airy = new Uint8Array(256); for (const m of [FIRE_M, SPARK, SMOKE, BUBBLE]) airy[m] = 1;      // made of air, and become air again
  const cold = new Float32Array(256); cold[N2] = 52; cold[O2] = 63; cold[AR] = 60; cold[0] = 0;      // parts of the air, and by how many kelvin their boiling heat would cool them as a gas (27% of the real value, like LATENT)
  const machine = new Uint8Array(256); for (const m of [WALL, FAN, TURBINE, id('source'), id('drain'), id('battery')]) machine[m] = 1;

  { // tell the engine when react() below can do something, so that it is not called for nothing
    const only = (m, list, how = 1) => { if (!m) return; mem.picky[m] = how; for (const n of list) if (n) mem.partner[m * 256 + n] = 1; }, all = (t) => [...t.keys()].filter((n) => t[n]), wet = all(watery);
    mem.above.fill(-1); mem.below.fill(1e9); mem.above[SAND] = 1900; mem.above[MUD] = 335; mem.below[BRINE] = 252; for (let m = 0; m < 256; m++) if ([RC.LYE, RC.CO2, RC.SMOKE, RC.HYDROGEN, RC.MAGNESIUM].includes(rc[m])) only(m, []);
    only(LAVA, [...wet, ICE, SNOW]); only(SALT, [WATER]); only(ACID, [...all(acidReactive), LYE, RUST]); only(CUSO4, all(acidReactive)); only(M.id('bluestone'), [WATER]); only(SOIL, [WATER]); only(el('Fe'), [WATER, BRINE, STEAM]); only(OIL, wet, 2);
    for (const m of [M.id('chalk'), SODA]) only(m, [ACID, VINEGAR]);
    for (let m = 0; m < 256; m++) if (rc[m] === RC.ALKALI || rc[m] === RC.ALKEARTH) only(m, [...wet, ACID, ...all(halogen)]);
  }

  I[RANDOM] = (seed >>> 0) || 1; I[RATE] = 1;
  const rnd = () => { let s = I[RANDOM]; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; I[RANDOM] = s; return (s >>> 0) / 4294967296; };
  const chance = (p) => rnd() < p * I[RATE];
  const emit = (code, arg = '') => { const k = `${code}|${arg}`; if (!events.has(k)) events.set(k, [code, arg]); };
  const sfx = (name) => emit('sfx', name);

  // ---------------------------------------------------------------- bookkeeping
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : map[y * W + x] - 1);   // dot index, -1 = empty or outside
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // ---- heat
  const cellAt = (x, y) => ((y / AC) | 0) * AW + ((x / AC) | 0);
  const heatOf = (i) => hc[mat[i]] * (temp[i] - ROOM) + bond[mat[i]] + lat[i];
  const book = (why, q) => { ledger[why] += q; return q; };
  /** Give dot i heat q from a real source. */
  const warm = (i, q, why) => { temp[i] += book(why, q) / hc[mat[i]]; };
  /** Hand heat q to the air at (x, y); what the air cannot give (it is nearly at absolute zero) comes from dot i. */
  function toAir(x, y, q, i = -1) { const d = air.heat(airAt(x, y), q); if (d !== q && i >= 0) temp[i] = Math.max(3, temp[i] + (q - d) / hc[mat[i]]); }
  function spawn(x, y, m, t = placeT[m], why = ticking ? 'reactions' : 'tools') {
    if (!inside(x, y) || map[y * W + x] || !m) return -1;
    const i = free.length ? free.pop() : I[TOP] < CAP ? I[TOP]++ : -1;
    if (i < 0) return -1;
    px[i] = x + 0.5; py[i] = y + 0.5; vx[i] = vy[i] = 0; temp[i] = t; lat[i] = fuel[i] = 0; mat[i] = m; book(why, heatOf(i));
    life[i] = aux[i] = ph[i] = rest[i] = chg[i] = 0; dir[i] = rnd() < 0.5 ? 1 : -1; heated[i] = -99;
    map[y * W + x] = i + 1; counts[m]++; live++; mark(x, y);
    return i;
  }
  /** Make a flame, spark or smoke out of the air at (x, y). The heat comes from that air, or from `why`. */
  const thin = (c, m) => air.m[c] * 0.2 < hc[m] / AIR_CAP;      // too little air for a flame: it would hold more heat than its air, and leave it behind
  function spawnAir(x, y, m, t, why = '') {
    if (!inside(x, y) || map[y * W + x]) return -1; const c = airAt(x, y); if (why !== 'tools' && thin(c, m)) return -1;
    const i = spawn(x, y, m, t, 'reactions'); if (i < 0) return -1;
    const q = heatOf(i), need = q - air.take(c, hc[m]); fuel[i] = Math.round(air.taken * 1e6); ph[i] = air.share > 0.998 ? 0 : Math.max(1, Math.round(air.share * 255));      // a flame gives back the oxygen (in millionths) and the air (0 = all of it) that it took
    ledger.reactions -= q;
    if (why) book(why, need); else { const d = -air.heat(c, -need); if (d < need) temp[i] -= (need - d) / hc[m]; }
    return i;
  }
  /** Dot i is made of d cells of air (aux). lat holds what is missing to the heat of that air, so that it can boil and freeze without losing any. */
  function condensed(i, d) { const m = mat[i], b = M.boilK[m] - ROOM; aux[i] = Math.round(d * 1e4); lat[i] = aux[i] / 1e4 * AIR_CAP * (b - cold[m]) - hc[m] * b; }
  /** Air colder than -183 °C turns liquid: first its oxygen, then nitrogen and a little argon. */
  function freezeAir() {
    const { m, e, o, block } = air, warmest = M.boilK[O2];
    for (let c = 0; c < air.N; c++) {
      const t = e[c] / m[c]; if (t >= warmest || block[c] || m[c] < MIN_AIR + DROP) continue;
      const k = o[c] > 0.1 ? O2 : t < M.boilK[N2] && m[c] - o[c] > DROP ? (rnd() < ARGON ? AR : N2) : 0; if (!k) continue;
      const x = (c % AW) * AC + ((rnd() * AC) | 0), y = ((c / AW) | 0) * AC + ((rnd() * AC) | 0), i = spawn(x, y, k, t, 'reactions'); if (i < 0) continue;
      ledger.reactions -= heatOf(i); condensed(i, k === O2 ? Math.min(DROP, o[c]) : DROP); const d = aux[i] / 1e4;
      toAir(x, y, air.draw(c, d, k === O2 ? d : 0) - heatOf(i), i); emit('el-condense', defs[k].sym);
    }
  }
  /** Remove a dot. During a tick its heat stays in the world, as warm air; only tools and machines (why) take it away. */
  function kill(i, why = ticking ? '' : 'tools') {
    if (!mat[i]) return;
    const x = px[i] | 0, y = py[i] | 0, m = mat[i];
    if (airy[m]) air.add(airAt(x, y), hc[m], temp[i], fuel[i] / 1e6, ph[i] ? ph[i] / 255 : 1);
    else if (cold[m] && aux[i] && !why) { const d = aux[i] / 1e4, t = ROOM + heatOf(i) / (d * AIR_CAP), c = airAt(x, y); air.add(c, d * AIR_CAP, Math.max(5, t), m === O2 ? d : 0); if (t < 5) air.heat(c, (t - 5) * d * AIR_CAP); } else if (why) book(why, -heatOf(i)); else toAir(x, y, heatOf(i));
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
  function breathe(a) { if (pure >= 0 && mat[pure] === O2) { const d = aux[pure] / 1e4 || 1 / 16, c = airAt(px[pure] | 0, py[pure] | 0); if (rnd() < a / d) { kill(pure); if (d !== 1 / 16) air.breathe(c, d); } } else air.breathe(breath, a); }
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
    { const q = (t - air.t[c]) * Math.min(hc[FIRE_M] * 0.04, air.m[c] * AIR_CAP / 16); t = temp[i] = t - air.heat(c, q) / hc[FIRE_M]; air.calm = false; }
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
    moveGas(i, FIRE, x, y, t);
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
        const x = px[i] | 0, y = py[i] | 0; mark(x, y); if (mat[i] !== WIRE && mat[i] !== TURBINE) warm(i, 0.5 * hc[mat[i]], 'current');
        for (let d = 0; d < 8; d++) { const j = at(x + NX[d], y + NY[d]); if (j < 0 || chg[j]) continue; if (conducts(j)) pulse(j); else if (s === 0 || mat[j] === LAMP || inert[mat[j]] || burn[mat[j]]) zap(j, px[j] | 0, py[j] | 0); }
      }
    }
  }

  // ---------------------------------------------------------------- chemistry: one random neighbour per visit
  function react(r, i, x, y, m, t, j) {      // j: a random neighbour, -1 = none
    const n = j < 0 ? 0 : mat[j];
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
        if (life[i]) { if ((life[i] = Math.max(1, life[i] - I[RATE])) === 1) { warm(i, 16, 'reactions'); turn(i, CONCRETE); emit('cement-set'); return true; } mark(x, y); return false; }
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
      case RC.BATTERY: mark(x, y); if ((I[TICK] + 1) % BATTERY_EVERY === 0) for (let d = 0; d < 8; d++) { const q = at(x + NX[d], y + NY[d]); if (q >= 0) pulse(q); } return false;
      case RC.LAMP: if (life[i]) { life[i]--; mark(x, y); } return false;
      case RC.FAN: {
        const d = aux[i] & 3, ac = ((y / AC) | 0) * AW + ((x / AC) | 0); air.calm = false; mark(x, y);
        for (let s = 0; s < 3; s++) { const c = ac + (d === 0 ? s : d === 1 ? s * AW : d === 2 ? -s : -s * AW); if (c < 0 || c >= air.N) break; if (d === 0) air.u[c] += (4 - air.u[c]) * 0.06; else if (d === 2) air.u[c] += (-4 - air.u[c]) * 0.06; else if (d === 1) air.v[c] += (4 - air.v[c]) * 0.06; else air.v[c] += (-4 - air.v[c]) * 0.06; }
        return false;
      }
      case RC.TURBINE: turbine(i, x, y); return false;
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
  /** Gas passes the blades from high to low pressure. It pushes them and cools down: that heat becomes current. */
  function turbine(i, x, y) {
    const d = ((rnd() * 4) | 0) * 2, dx = NX[d], dy = NY[d], n = at(x + dx, y + dy);
    if (!inside(x + dx, y + dy) || (n >= 0 && kind(n) !== GAS)) return;
    let ex = x - dx, ey = y - dy, k = 1, j; while ((j = at(ex, ey)) >= 0 && mat[j] === TURBINE && k++ < BLADE) { ex -= dx; ey -= dy; }
    if (!inside(ex, ey) || (j >= 0 && kind(j) !== GAS)) return;
    const a = airAt(x + dx, y + dy), b = airAt(ex, ey), push = air.p[a] - air.p[b]; if (a === b || air.block[a] || air.block[b] || push < 0.05) return;
    const full = aux[i] >= 60000, share = full ? 0 : 0.29 * push / (ATM + air.p[a]), dm = air.m[a] * Math.min(0.1, push * 0.05), T = air.e[a] / air.m[a];      // 0.29: what an ideal gas gives up, R / cp. aux stores up to ten pulses, like a flywheel; when it is full the blades spin freely
    const ox = air.oxygen(a) * dm, q = air.draw(a, dm, ox); air.add(b, dm * AIR_CAP, ROOM + q / (dm * AIR_CAP), ox);
    let work = -book('current', air.heat(b, -dm * AIR_CAP * T * share));
    if (n >= 0 && j < 0) {
      const w = temp[n] * AIR_CAP / 16 * share; warm(n, -w, 'current'); work += w;
      map[(y + dy) * W + x + dx] = 0; mark(x + dx, y + dy); px[n] = ex + 0.5; py[n] = ey + 0.5; vx[n] = -dx; vy[n] = -dy; map[ey * W + ex] = n + 1; mark(ex, ey);
    }
    mark(x, y); aux[i] = Math.min(65000, aux[i] + Math.round(work * 100));
    if (aux[i] >= WORK * 100 && !chg[i]) { aux[i] -= WORK * 100; pulse(i); emit('turbine'); }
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
    warm(i, radHeat[m] * I[RATE] * 0.5 * hc[m], 'decay'); mark(x, y); emit('radio-heat', defs[m].sym);
    if (!(decayP[m] > 0) || !chance(decayP[m])) return false;
    const alpha = Z[m] >= 84, q = EL_BASE + (alpha ? Z[m] - 2 : Z[m] + 1), to = defs[q] ? q : 0;
    emit(alpha ? 'decay-alpha' : 'decay-beta', `${defs[m].sym}|${to ? defs[to].sym : ''}`); sfx('blip');
    if (temp[i] < 5850) warm(i, 150 * hc[m], 'decay'); turn(i, to);
    if (alpha && HE) { const c = emptyNear(x, y); if (c >= 0) spawn(c % W, (c / W) | 0, HE, 600, 'decay'); }
    return true;
  }

  /** An element melted, boiled, froze, ... (1 solid, 2 liquid, 3 gas) */
  const PHASES = { 12: 'el-melt', 23: 'el-boil', 13: 'el-sublime', 32: 'el-condense', 21: 'el-freeze' };
  function phase(i, from, to) { const e = PHASES[from * 10 + to]; if (e) emit(e, defs[mat[i]].sym); if (to === 3 && cold[mat[i]] && aux[i]) kill(i); }      // liquid air becomes air again
  /** The latent heat is paid: the dot melts or boils (up), or freezes or condenses. */
  function change(i, up) {
    const m = mat[i]; if (!up) { const e = loEv[m]; turn(i, loTo[m]); emit(e); return; }
    const to = m === BRINE && rnd() < 0.5 ? SALT : hiTo[m], e = hiEv[m]; turn(i, to, to === SALT || to === M.byKey.bluestone ? temp[i] : undefined); emit(e);
  }

  // ---------------------------------------------------------------- one tick
  function step() {
    I[TICK]++; ticking = true;
    engine.stepAir();
    freezeAir();
    electricity();
    engine.stepDots();
    if (broken.length && I[TICK] % 20 === 0) collapse();
    engine.rested();
    ticking = false;
  }
  /** Describe the world for the painters: fills mem.pic and mem.tint. k60: time since the last picture, in 60ths of a second. */
  const picture = (view, k60 = 1) => engine.picture(VIEW[view], k60, 1 - 0.8 ** k60, 1 - 0.94 ** k60);

  /** The next temperature of dot c (or air cell c - CAP) under the Heat tool. It remembers how warm it was, so that it gets warmer at a steady pace, even if heat leaks away. */
  function climb(c, t, step) { const go = Math.max(t, Math.min(6000, (Math.abs(I[TICK] - heated[c]) < 9 ? Math.max(t, goal[c]) : t) + step)); goal[c] = go; heated[c] = I[TICK]; return go; }
  /** Turn dot j into its frozen self at -270 °C, whatever latent heat that takes. */
  function freezeNow(j, x, y) {
    if (airy[mat[j]]) { kill(j); return; } let m = mat[j] === BRINE ? ICE : mat[j]; while (loTo[m] && M.loK[m] > COLDEST) m = loTo[m];
    if (m === mat[j]) { warm(j, (COLDEST - temp[j]) * hc[m], 'tools'); return; } const e = loEv[mat[j]]; kill(j); spawn(x, y, m, COLDEST, 'tools'); if (e) emit(e);
  }

  // ---------------------------------------------------------------- tools
  /** Every dot of a square brush, n = 2r + 1 dots wide. r may end in .5: an even square reaches one dot further right and down. */
  const square = (x, y, r, fn) => { const lo = -Math.floor(r), hi = Math.ceil(r); for (let b = lo; b <= hi; b++) for (let a = lo; a <= hi; a++) if (inside(x + a, y + b)) fn(x + a, y + b); };
  /** A dot that the player puts there; flames and smoke are made of the air that is already there. */
  const create = (x, y, m, t) => (airy[m] ? spawnAir(x, y, m, t, 'tools') : spawn(x, y, m, t));
  /** tool: place | erase | heat | cool | incinerate | wind | drag | mix | spark. o: { mat, temp, dir, dx, dy, strong } */
  function brush(tool, x, y, r, o = {}) {
    x |= 0; y |= 0; const strong = !!o.strong;      // Shift: pour solid, heat and blow harder, ...
    if (tool === 'place') {
      const m = o.mat, t = o.temp || placeT[m], k = kindOf(m, t), loose = k !== SOLID && r > 0;
      square(x, y, r, (a, b) => {
        const j = at(a, b);
        if (j >= 0 && k === SOLID && (kind(j) === GAS || kind(j) === LIQUID || kind(j) === FIRE)) kill(j);
        if (loose && rnd() > (k === FIRE ? (strong ? 0.5 : 0.12) : strong ? 1 : k === GAS ? 0.2 : 0.3)) return;
        const i = create(a, b, m, t); if (i >= 0) { if (o.dir) aux[i] = o.dir; if (m === FIRE_M) life[i] = 30 + rnd() * 30; else if (m === SPARK) { const q = rnd() * 6.283; aux[i] = 1; life[i] = 18 + rnd() * 30; vx[i] = Math.cos(q) * 1.6; vy[i] = Math.sin(q) * 1.6 - 0.6; } }
      });
      if (inert[m]) emit('noble', defs[m].sym);
    } else if (tool === 'erase') square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) kill(j); });
    else if (tool === 'cool' && strong) {      // at once: everything under the brush is at -270 °C, and frozen
      const cells = new Set(); square(x, y, r, (a, b) => { cells.add(cellAt(a, b)); const j = at(a, b); if (j >= 0) freezeNow(j, a, b); mark(a, b); });
      for (const c of cells) book('tools', air.heat(c, (COLDEST - air.e[c] / air.m[c]) * air.m[c] * AIR_CAP));
    } else if (tool === 'heat' || tool === 'cool') {
      const up = tool === 'heat', step = WARMER * (strong ? 3 : 1) * (o.seconds ?? 1), cells = new Set();
      square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) warm(j, ((up ? climb(j, temp[j], step) : Math.max(3, temp[j] * 0.97 - 4)) - temp[j]) * hc[mat[j]], 'tools'); mark(a, b); cells.add(cellAt(a, b)); });
      for (const c of cells) { const t = air.e[c] / air.m[c]; if (up || t > 20) book('tools', air.heat(c, (up ? climb(CAP + c, t, step) - t : -WARMER) * air.m[c] * AIR_CAP)); }      // air.t is only renewed in a step
    } else if (tool === 'incinerate') {
      // a million degrees at a time: fuels burn up on the spot, rock melts, metal boils, and the heat eats its way through the whole sealed world. Walls and machines stay.
      const most = strong ? 100e6 : 15e6, step = strong ? 3e6 : 1e6, cells = new Set();      // 15 million °C is the middle of the Sun
      square(x, y, r, (a, b) => {
        cells.add(cellAt(a, b)); const j = at(a, b);
        if (j < 0) { if (rnd() < (strong ? 0.1 : 0.04) && !thin(airAt(a, b), FIRE_M)) { const f = spawnAir(a, b, FIRE_M, 1800, 'tools'); if (f >= 0) life[f] = 8 + rnd() * 20; } return; }
        const m = mat[j], f = burn[m]; if (machine[m]) return;
        if (temp[j] < most) warm(j, step * hc[m], 'tools'); mark(a, b);
        if (!f) return;
        if (f.boom || f.spread || f.event === 'thermite') ignite(j, a, b); else { ignite(j, a, b); if (rnd() < 0.5) finish(j, f); }
      });
      for (const c of cells) if (air.t[c] < most) book('tools', air.heat(c, step * air.m[c] * AIR_CAP));
    } else if (tool === 'oxygen') {      // becomes part of the air itself, at 25 °C, so it brings no heat; oxygen from the gases stays a dot
      const cells = new Set(); square(x, y, r, (a, b) => cells.add(cellAt(a, b))); for (const c of cells) if (!air.block[c] && air.m[c] < 20) { const d = strong ? 0.6 : 0.2; air.add(c, d * AIR_CAP, ROOM, d); }
    } else if (tool === 'wind') {
      const q = Math.ceil((r + 2) / AC), push = strong ? 1.2 : 0.35, cx = (x / AC) | 0, cy = (y / AC) | 0; air.calm = false;
      for (let b = cy - q; b <= cy + q; b++) for (let a = cx - q; a <= cx + q; a++) if (a >= 0 && b >= 0 && a < AW && b < air.AH) { const c = b * AW + a; air.u[c] = Math.max(-7, Math.min(7, air.u[c] + (o.dx || 0) * push)); air.v[c] = Math.max(-7, Math.min(7, air.v[c] + (o.dy || 0) * push)); }
      square(x, y, r + 8, (a, b) => { if (at(a, b) >= 0) mark(a, b); });
    } else if (tool === 'drag') square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0 && kind(j) !== SOLID) { const pull = strong ? 1.1 : 0.5; vx[j] = vx[j] * 0.5 + (o.dx || 0) * pull + (x - a) * 0.04; vy[j] = vy[j] * 0.5 + (o.dy || 0) * pull - GRAVITY + (y - b) * 0.04; rest[j] = 0; mark(a, b); } });
    else if (tool === 'mix') for (let n = strong ? 5 : 1; n; n--) square(x, y, r, (a, b) => { const i = at(a, b), j = at(x + Math.round((rnd() - 0.5) * 2 * r), y + Math.round((rnd() - 0.5) * 2 * r)); if (i >= 0 && j >= 0 && i !== j && kind(i) !== SOLID && kind(j) !== SOLID) trade(i, j); });
    else if (tool === 'spark') {
      // jump to the nearest thing that conducts or explodes, or just crackle in the air
      const far = strong ? 70 : 24; let to = null, best = far + 2; for (let b = -far; b <= far; b++) for (let a = -far; a <= far; a++) { const j = at(x + a, y + b), d = Math.hypot(a, b); if (j >= 0 && d < best && (conducts(j) || burn[mat[j]]?.boom)) { best = d; to = [x + a, y + b, j]; } }
      if (to && best > 2) { arc(x, y, to[0], to[1]); const j = to[2]; if (conducts(j)) pulse(j); else zap(j, to[0], to[1]); } else if (!to && rnd() < 0.5) { const a = rnd() * 6.283, l = 7 + rnd() * 9; arc(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); }
      throwSparks(x, y, strong ? 9 : 2, strong ? 3.2 : 1.6, 'tools');
      square(x, y, r, (a, b) => { const j = at(a, b); if (j >= 0) { if (conducts(j)) pulse(j); else zap(j, a, b); } });
    }
  }
  /** Fill the empty space around a point. A closed space is filled completely. In the open, gases spread everywhere, and everything else fills up to the height of the point. */
  function fill(x, y, m, t = placeT[m]) {
    if (!inside(x, y) || map[y * W + x]) return 0;
    const flood = (top, max) => { const seen = new Uint8Array(CAP), list = [y * W + x]; seen[list[0]] = 1; for (let q = 0; q < list.length && list.length <= max; q++) { const c = list[q], a = c % W, b = (c / W) | 0; for (let d = 0; d < 8; d += 2) { const nx = a + NX[d], ny = b + NY[d]; if (!inside(nx, ny) || ny < top) continue; const e = ny * W + nx; if (!seen[e] && !map[e]) { seen[e] = 1; list.push(e); } } } return list; };
    let list = flood(0, CLOSED); if (list.length > CLOSED) { const k = kindOf(m, t); list = flood(k === GAS || k === FIRE ? 0 : y, CAP); }
    for (const c of list) create(c % W, (c / W) | 0, m, t);
    return list.length;
  }
  function clear() { engine.forget(); counts.fill(0); free.length = 0; I[TOP] = live = 0; charged = []; front = []; broken.length = 0; air.fresh(); for (const k in ledger) ledger[k] = 0; events.clear(); }

  // ---------------------------------------------------------------- undo and saves
  const snapshot = () => ({ top: I[TOP], live, free: free.slice(), map: map.slice(), counts: counts.slice(), air: air.snapshot(), ledger: { ...ledger }, a: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v.slice(0, I[TOP])])) });
  function restore(s) { clear(); I[TOP] = s.top; live = s.live; free.push(...s.free); map.set(s.map); counts.set(s.counts); for (const k in A) A[k].set(s.a[k]); chg.fill(0); air.restore(s.air); Object.assign(ledger, s.ledger); }
  /** Runs of [material key, aux, temperature, length] as JSON; keys survive changes to the material list. */
  function save() {
    const out = []; let last = null;
    for (let c = 0; c < CAP; c++) { const i = map[c] - 1, k = i < 0 ? 0 : defs[mat[i]].key, a = i < 0 || mat[i] === FIRE_M ? 0 : aux[i], t = i < 0 ? 0 : Math.round(temp[i]); if (last && last[0] === k && last[1] === a && Math.abs(last[2] - t) < 4) last[3]++; else out.push(last = [k, a, t, 1]); }
    const q = air.totals(); return JSON.stringify({ v: 1, w: W, h: H, air: [q.amount, q.T, q.oxygen].map((x) => +x.toFixed(4)), d: out });
  }
  function load(json) {
    const s = JSON.parse(json); if (s.v !== 1 || s.w !== W || s.h !== H) return false;
    clear(); let c = 0;
    for (const [k, a, t, n] of s.d) { const m = k ? M.byKey[k] || 0 : 0; if (m) for (let q = 0; q < n; q++) { const i = create((c + q) % W, ((c + q) / W) | 0, m, t); if (i >= 0) { aux[i] = a; if (a && cold[m]) { const q = heatOf(i); condensed(i, a / 1e4); book('tools', heatOf(i) - q); } } } c += n; }
    if (s.air) { air.even(...s.air); book('tools', air.totals().heat); }
    return true;
  }
  /** All heat in the world above 25 °C: dots and air. Equals the sum of the ledger. */
  function heat() { let q = air.totals().heat; for (let i = 0; i < I[TOP]; i++) if (mat[i]) q += heatOf(i); return q; }
  /** Let fresh air in: the old air leaves and takes its heat with it. */
  function freshAir() { for (let i = 0; i < I[TOP]; i++) if (mat[i] && airy[mat[i]]) kill(i); book('tools', -air.totals().heat); air.fresh(); air.calm = false; wake.fill(AWAKE); }
  const drainEvents = () => { const e = [...events.values()]; events.clear(); return e; };
  return { W, H, M, air, A, ledger, heat, freshAir, map, counts, mem, step, picture, brush, fill, spawn, kill, clear, snapshot, restore, save, load, drainEvents, at, pulse,
    set: (x, y, m, t) => { const j = at(x, y); if (j >= 0) kill(j); return m ? spawn(x, y, m, t) : -1; },
    get top() { return I[TOP]; }, get live() { return live; }, get tick() { return I[TICK]; } };
}
