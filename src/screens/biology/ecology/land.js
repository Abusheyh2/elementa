// The ground of a world: height, land, ore, grass, trees, paths, wetness, fire, earthquakes, and the clouds above it. Pure, no DOM.
// One tile is 2 m, one tick half a day. The height decides what a tile is: sea, beach, meadow or mountain.
export const LAND = { water: 0, meadow: 1, rock: 2, sand: 3 };
export const SEA = 0.42, BEACH = 0.455, HILL = 0.69;
export const landAt = (h) => (h < SEA ? LAND.water : h < BEACH ? LAND.sand : h < HILL ? LAND.meadow : LAND.rock);
const HIGH = { water: 0.35, sand: 0.437, meadow: 0.56, rock: 0.8 };
export const ORE = ['', 'copper', 'tin', 'ore', 'coal'];      // what k.ore counts; 'ore' is iron ore
export const BUILT = { house: 1, field: 2, fireplace: 3, smelter: 4, tower: 5, mill: 6, factory: 7, plant: 8, mast: 9 };
const DRY = 1 / 150;            // share of the wetness that dries up in one tick
export const FADE = 16;         // ticks in which a cloud comes or goes
const STEADY = 0.6;             // this part of the rain comes as dew and ground water, everywhere the same; clouds bring the rest
export const STORM = 0.05;      // what one unit of a player's cloud pours on a tile per tick
const NX = [1, 1, 0, -1, -1, -1, 0, 1], NY = [0, 1, 1, 1, 0, -1, -1, -1];

export const inside = (k, x, y) => x >= 0 && y >= 0 && x < k.W && y < k.H;
export const tile = (k, a) => Math.floor(a.y) * k.W + Math.floor(a.x);
export const open = (k, x, y) => { x = Math.floor(x); y = Math.floor(y); return inside(k, x, y) && k.land[y * k.W + x] !== LAND.water; };
/** How much water the plants on tile i have: 1 is a normal year. */
export const water = (k, i) => STEADY * k.rain + k.wet[i];
/** Something for the picture and the sounds: { kind, x, y }. */
export const tell = (k, kind, x, y, o) => { k.events.push({ kind, x, y, ...o }); if (k.events.length > 60) k.events.shift(); };

/** Smooth random hills, 0 to 1. */
function hills(k, rnd, size) {
  const gw = Math.ceil(k.W / size) + 2, g = Array.from({ length: gw * (Math.ceil(k.H / size) + 2) }, rnd), s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const a = Math.floor(x / size), b = Math.floor(y / size), fx = s(x / size - a), fy = s(y / size - b), q = b * gw + a; return (g[q] * (1 - fx) + g[q + 1] * fx) * (1 - fy) + (g[q + gw] * (1 - fx) + g[q + gw + 1] * fx) * fy; };
}
/** Fill the map. wild: a random world with coasts, mountains and forests; otherwise always the same island. */
export function shapeLand(k, wild) {
  const { land, grass, tree, rnd, high, W, H } = k, part = W * H / 9216;
  if (wild) for (let tries = 0; tries < 20; tries++) {
    const a = hills(k, rnd, part > 1 ? 27 : 22), b = hills(k, rnd, 9), f = hills(k, rnd, 11); let meadow = 0; tree.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, rim = Math.max(Math.abs(x / W - 0.5), Math.abs(y / H - 0.5)) * 2, h = a(x, y) * 0.68 + b(x, y) * 0.32 + 0.12 - Math.max(0, rim - 0.62) * 1.5;
      high[i] = Math.max(0, Math.min(1, h)); land[i] = landAt(high[i]); if (land[i] === LAND.meadow) { meadow++; if (f(x, y) > 0.56 && rnd() < 0.5) tree[i] = 120 + rnd() * 130; }
    }
    if (meadow > 3000 * part && meadow < 6200 * part) break;
  } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x - W / 2) / (W / 2), b = (y - H / 2) / (H / 2), edge = Math.abs(a) ** 3 + Math.abs(b) ** 3 + 0.07 * Math.sin(x * 0.21 + 1) + 0.07 * Math.cos(y * 0.33 + x * 0.05), lake = Math.hypot((x - 86) / 11, (y - 27) / 6.5) + 0.12 * Math.sin(x * 0.8), rock = Math.hypot((x - 33) / 7, (y - 50) / 5) + 0.15 * Math.sin(y * 1.3), wood = Math.hypot((x - 58) / 9, (y - 56) / 6) < 1 || Math.hypot((x - 24) / 8, (y - 24) / 6) < 1, i = y * W + x;
    high[i] = edge > 0.86 ? Math.max(0.05, 0.41 - (edge - 0.86) * 0.5) : lake < 1 ? 0.41 - (1 - lake) * 0.15 : rock < 1 ? 0.72 + (1 - rock) * 0.25 : 0.475 + Math.min(0.1, (0.86 - edge) * 0.16) + 0.02 * Math.sin(x * 0.17) * Math.cos(y * 0.21);
    land[i] = landAt(high[i]); if (wood && land[i] === LAND.meadow && rnd() < 0.35) tree[i] = 120 + rnd() * 130;
  }
  for (let i = 0; i < land.length; i++) grass[i] = land[i] === LAND.meadow ? 0.5 + 0.4 * rnd() : 0;
  veins(k); count(k);
}
/** Ore sits in the mountains, in patches of one kind. It has its own dice, so that the same seed still gives the same herds. */
function veins(k) {
  const rocks = []; k.land.forEach((l, i) => { if (l === LAND.rock) rocks.push(i); }); if (rocks.length < 12) return; let s = k.seed + 77; const dice = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let kind = 1; kind <= 4; kind++) for (let n = Math.max(2, Math.round(rocks.length / 230)); n; n--) { const i = rocks[Math.floor(dice() * rocks.length)]; each(k, i % k.W, Math.floor(i / k.W), 1.7, (j) => { if (k.land[j] === LAND.rock && dice() < 0.8) { k.ore[j] = kind; k.rich[j] = 30; } }); }
}
const count = (k) => { k.meadow = 0; k.ores = null; for (const l of k.land) if (l === LAND.meadow) k.meadow++; };
/** Tiles with ore: { copper: [tiles], ... }. Made again when the land has changed. */
export function ores(k) { if (!k.ores) { k.ores = { copper: [], tin: [], ore: [], coal: [] }; k.ore.forEach((o, i) => { if (o) k.ores[ORE[o]].push(i); }); } return k.ores; }
/** Everybody inside a circle: remove them. */
export function clearAt(k, x, y, r) { const far = (a) => Math.hypot(a.x - x, a.y - y) > r; for (const list of ['rabbits', 'foxes', 'people', 'animals']) k[list] = k[list].filter(far); }
export const each = (k, x, y, r, fn) => { for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) { const d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (inside(k, a, b) && d <= r) fn(b * k.W + a, d); } };
/** Nobody stands on water, and no fish swims on land. */
const drown = (k) => { for (const list of ['rabbits', 'foxes', 'people']) k[list] = k[list].filter((a) => open(k, a.x, a.y)); k.animals = k.animals.filter((a) => a.kind === 'bird' || open(k, a.x, a.y) === (a.kind !== 'fish')); };
/** Set the height of a tile. If that makes another kind of land of it, whatever was there is gone. */
function lift(k, i, h) {
  k.high[i] = Math.max(0.02, Math.min(1, h)); const l = landAt(k.high[i]); if (l === k.land[i]) return; const was = k.land[i]; k.land[i] = l; k.tree[i] = k.fire[i] = k.built[i] = k.crop[i] = k.ore[i] = k.path[i] = 0; k.grass[i] = l === LAND.meadow ? 0.35 : 0;
  if (l === LAND.rock && was !== LAND.rock && k.rnd() < 0.07) { k.ore[i] = 1 + Math.floor(k.rnd() * 4); k.rich[i] = 30; }      // new mountains bring ore up with them
}
/** The player's brush: what = a name in LAND, 'tree', 'ore', 'raise' or 'sink'. */
export function shape(k, x, y, r, what) {
  each(k, x, y, r, (i, d) => {
    if (what === 'tree') { if (k.land[i] === LAND.meadow && !k.built[i] && !k.tree[i] && k.rnd() < 0.3) k.tree[i] = 40; return; }
    if (what === 'raise' || what === 'sink') { const sea = k.land[i] === LAND.water; lift(k, i, k.high[i] + (what === 'raise' ? 0.018 : -0.018) * (1 - (d / r) ** 2)); if (sea && k.land[i] !== LAND.water) k.raised = (k.raised || 0) + 1; return; }
    if (what === 'ore') { if (k.land[i] !== LAND.rock) lift(k, i, 0.72); k.ore[i] = 1 + ((Math.floor((i % k.W) / 2) + Math.floor(Math.floor(i / k.W) / 2) * 3) & 3); k.rich[i] = 30; return; }
    if (k.land[i] !== LAND[what]) lift(k, i, HIGH[what]);
  });
  if (what === 'tree') return; drown(k); count(k);
}

// ---------------------------------------------------------------- fire
const fuel = (k, i) => (k.land[i] === LAND.meadow ? Math.max(k.grass[i] * 0.5, k.crop[i] * 0.6, k.tree[i] ? 1 : 0, k.built[i] === BUILT.house ? 1 : 0) : 0);
export function ignite(k, i) { if (k.fire[i] || fuel(k, i) < 0.12 || k.wet[i] > 1.8) return false; k.fire[i] = 10 + k.rnd() * 14 + (k.tree[i] || k.built[i] === BUILT.house ? 26 : 0); k.burning++; return true; }
export const setFire = (k, x, y, r) => each(k, x, y, r, (i) => { if (k.rnd() < 0.6) ignite(k, i); });
/** A bolt: whoever stands there dies, and dry things burn. */
export function lightning(k, x, y) { clearAt(k, x, y, 1.2); setFire(k, x, y, 1.6); }
/** A rock from space: a crater, a ring of fire, and nobody left near it. */
export function meteor(k, x, y, r = 4) {
  clearAt(k, x, y, r * 1.7); each(k, x, y, r * 2.3, (i, d) => { if (d < r) { if (k.land[i] === LAND.water) return; lift(k, i, 0.71 + 0.12 * (d / r) ** 3); k.built[i] = k.tree[i] = k.fire[i] = 0; } else { if (k.built[i] && k.built[i] !== BUILT.field && k.rnd() < 0.5) k.built[i] = 0; k.wet[i] *= 0.3; if (k.rnd() < 0.55) ignite(k, i); } }); count(k);
}

// ---------------------------------------------------------------- earthquakes
const SHAKY = [0.9, 0.85, 0.85, 0.8, 0.65, 0.3, 0.15];      // how many houses fall, by era: steel frames can bend
/** The ground breaks along a line: one side jumps up, the other one drops. Under the sea that starts a tsunami. */
export function quake(k, x, y, r = 17) {
  const a = k.rnd() * 3.142, nx = -Math.sin(a), ny = Math.cos(a), hurt = []; let wet = 0, all = 0; k.fell = k.stood = 0;
  each(k, x, y, r, (i, d) => {
    const dx = i % k.W + 0.5 - x, dy = Math.floor(i / k.W) + 0.5 - y, off = dx * nx + dy * ny + Math.sin((dx * ny - dy * nx) * 0.9) * 0.9, near = 1 - d / r; if (d < r / 2) { all++; if (k.land[i] === LAND.water) wet++; }
    const b = k.built[i]; if (b && b !== BUILT.field && b !== BUILT.fireplace) { if (k.rnd() < near * 1.5 * SHAKY[k.eraAt?.(i) ?? 0]) { k.built[i] = 0; k.fell++; hurt.push([i % k.W, Math.floor(i / k.W)]); if (k.rnd() < 0.2) ignite(k, i); } else k.stood++; }
    lift(k, i, k.high[i] + 0.05 * near * Math.sign(off) * Math.exp(-Math.abs(off) / 6)); if (Math.abs(off) < 0.8 && near > 0.2 && k.land[i] !== LAND.water) { k.scar[i] = 255; k.grass[i] = 0; k.tree[i] = 0; }
  });
  for (const [hx, hy] of hurt) k.people = k.people.filter((p) => Math.hypot(p.x - hx, p.y - hy) > 1.5 || k.rnd() > 0.3);
  drown(k); count(k); tell(k, 'quake', x, y); if (wet > all * 0.5) { k.waves.push({ x, y, r: 2 }); return true; } return false;
}
/** A tsunami runs in all directions, floods flat coasts and takes along what stands there. */
function runWaves(k) {
  for (const w of k.waves) {
    const from = w.r; w.r += 1.1; const force = Math.max(0, 1 - w.r / 75); if (!force) { w.over = true; continue; }
    for (let a = 0, n = Math.ceil(w.r * 9); a < n; a++) { const q = a / n * 6.2832, d = from + k.rnd() * 1.1, x = Math.floor(w.x + Math.cos(q) * d), y = Math.floor(w.y + Math.sin(q) * d), i = y * k.W + x; if (!inside(k, x, y) || k.land[i] === LAND.water || k.high[i] > SEA + 0.075 * force + 0.01) continue; if (k.wet[i] < 4) { k.flooded = (k.flooded || 0) + 1; k.wet[i] = 5; k.fire[i] = k.crop[i] = 0; if (k.built[i] && k.rnd() < 0.7) k.built[i] = 0; if (k.rnd() < 0.3) k.tree[i] = 0; } }
    const hit = (p) => !(Math.abs(Math.hypot(p.x - w.x, p.y - w.y) - w.r) < 1.2 && inside(k, Math.floor(p.x), Math.floor(p.y)) && k.high[tile(k, p)] < SEA + 0.075 * force && k.rnd() < 0.25); k.people = k.people.filter(hit); k.rabbits = k.rabbits.filter(hit); k.foxes = k.foxes.filter(hit); k.animals = k.animals.filter((q) => q.kind === 'bird' || q.kind === 'fish' || hit(q));
  }
  k.waves = k.waves.filter((w) => !w.over);
}

// ---------------------------------------------------------------- clouds
/** A cloud of the player. Another one at the same place makes the first one heavier. */
export function cloud(k, x, y, r) { k.made = (k.made || 0) + 1; const c = k.clouds.find((q) => q.mine && Math.hypot(q.x - x, q.y - y) < q.r * 0.7); if (c) { c.power = Math.min(5, c.power + 0.5); c.life = 320; c.r = Math.max(c.r, r); return c; } const n = { x, y, r, age: 4, power: 1, life: 320, mine: true, seed: k.rnd() * 1000 }; k.clouds.push(n); return n; }
const spread = (c) => c.r * c.r * 0.66 * Math.PI;      // clouds are wider than high
/** One tick of weather and plants. The mean wetness follows the rain slider, but it comes where the clouds are. */
export function growLand(k) {
  const { land, grass, wet, tree, fire, crop, built, path, scar, rnd, W, H } = k, part = W * H / 9216, want = k.rain > 0.03 ? Math.round((3 + 4 * k.rain) * part ** 0.7) : 0; let own = 0; if (k.waves.length) runWaves(k);
  for (const c of k.clouds) { c.age = (c.age || 0) + 1; c.life--; if (c.mine) continue; c.x += 0.16; c.y += 0.03 * Math.sin(k.t / 130 + c.seed); if (c.x > W + c.r) c.life = 0; own++; }
  k.clouds = k.clouds.filter((c) => c.life > 0); if (own > want) { const c = k.clouds.find((q) => !q.mine && q.life > FADE); if (c) c.life = FADE; }
  if (own < want && k.t % 4 === 0) { const r = 7 + rnd() * 6, soon = own < want - 1; k.clouds.push({ x: soon ? rnd() * W : -r, age: soon ? 0 : FADE, y: 4 + rnd() * (H - 8), r, power: 1, life: 1e9, seed: rnd() * 1000 }); }
  let area = 0; for (const c of k.clouds) if (!c.mine) area += spread(c); const pour = area ? (1 - STEADY) * k.rain * DRY * W * H / area : 0;      // so that the whole map gets its share
  for (let i = 0; i < wet.length; i++) wet[i] -= wet[i] * DRY;
  for (const c of k.clouds) { if (!c.mine) c.power = k.rain; const q = c.mine ? c.power * STORM : pour; for (let y = Math.max(0, Math.ceil(c.y - c.r * 0.66)); y <= Math.min(H - 1, c.y + c.r * 0.66); y++) { const half = c.r * Math.sqrt(Math.max(0, 1 - ((y - c.y) / (c.r * 0.66)) ** 2)); for (let x = Math.max(0, Math.ceil(c.x - half)); x <= Math.min(W - 1, c.x + half); x++) { const i = y * W + x; wet[i] = Math.min(6, wet[i] + q); } } }
  const cold = 1 - 0.6 * Math.max(0, (k.ground - 0.25) / 0.7), G = k.growth; let woods = 0;
  for (let i = 0; i < land.length; i++) {
    if (path[i] && (k.t + i) % 20 === 0) path[i] -= path[i] > 24 ? 1 + (path[i] >> 5) : 1; if (scar[i] && (k.t + i) % 9 === 0) scar[i]--; if (land[i] !== LAND.meadow) continue;
    const has = Math.min(3, STEADY * k.rain + wet[i]), g = grass[i];
    if (built[i] === BUILT.field) crop[i] = Math.min(1, crop[i] + 0.0036 * Math.min(1.7, has) * cold); else if (!built[i]) grass[i] = Math.min(1, g + G * has * (g + 0.03) * (1 - g));
    if (tree[i]) { woods++; if (tree[i] < 250 && rnd() < 0.3 * has) tree[i]++; else if (rnd() < 0.00012) tree[i] = 0; }
  }
  k.woods = woods;
  for (let n = 0; n < 5 * part; n++) { const i = Math.floor(rnd() * land.length); if (tree[i] < 200 || rnd() > water(k, i)) continue; const d = Math.floor(rnd() * 8), s = 1 + Math.floor(rnd() * 2), x = i % W + NX[d] * s, y = Math.floor(i / W) + NY[d] * s, j = y * W + x; if (!inside(k, x, y) || land[j] !== LAND.meadow || tree[j] || built[j]) continue; let near = 0; for (let q = 0; q < 8; q++) if (inside(k, x + NX[q], y + NY[q]) && tree[(y + NY[q]) * W + x + NX[q]]) near++; if (near < 4) tree[j] = 1; }      // seeds fall close to big trees
  if (!k.burning) return; k.burning = 0;
  for (let i = 0; i < fire.length; i++) if (fire[i]) {
    if (wet[i] > 1.8) { fire[i] = 0; k.doused++; continue; } const x = i % W, y = Math.floor(i / W), d = Math.floor(rnd() * 8);
    if (inside(k, x + NX[d], y + NY[d])) { const j = (y + NY[d]) * W + x + NX[d]; if (rnd() < 0.34 * fuel(k, j) / (0.35 + 0.65 * water(k, j))) ignite(k, j); }
    if (--fire[i]) k.burning++; else { k.scorched++; k.lastFire = k.t; grass[i] = 0.02; tree[i] = 0; crop[i] = 0; if (built[i]) { k.lost++; built[i] = 0; } }
  }
}
