// The ground of the island: land, grass, trees, wetness, fire, and the clouds above it. Pure, no DOM. One tile is 2 m, one tick half a day.
export const W = 128, H = 72;
export const LAND = { water: 0, meadow: 1, rock: 2, sand: 3 };
const DRY = 1 / 150;            // share of the wetness that dries up in one tick
export const FADE = 16;         // ticks in which a cloud comes or goes
const STEADY = 0.6;             // this part of the rain comes as dew and ground water, everywhere the same; clouds bring the rest
export const STORM = 0.05;      // what one unit of a player's cloud pours on a tile per tick
const NX = [1, 1, 0, -1, -1, -1, 0, 1], NY = [0, 1, 1, 1, 0, -1, -1, -1];

export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const open = (k, x, y) => { x = Math.floor(x); y = Math.floor(y); return inside(x, y) && k.land[y * W + x] !== LAND.water; };
/** How much water the plants on tile i have: 1 is a normal year. */
export const water = (k, i) => STEADY * k.rain + k.wet[i];

/** Smooth random hills, 0 to 1. */
function hills(rnd, size) {
  const gw = Math.ceil(W / size) + 2, g = Array.from({ length: gw * (Math.ceil(H / size) + 2) }, rnd), s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const a = Math.floor(x / size), b = Math.floor(y / size), fx = s(x / size - a), fy = s(y / size - b), q = b * gw + a; return (g[q] * (1 - fx) + g[q + 1] * fx) * (1 - fy) + (g[q + gw] * (1 - fx) + g[q + gw + 1] * fx) * fy; };
}
/** Fill the map. wild: a random world with coasts, mountains and forests; otherwise always the same island. */
export function shapeLand(k, wild) {
  const { land, grass, tree, rnd } = k;
  if (wild) for (let tries = 0; tries < 20; tries++) {
    const a = hills(rnd, 22), b = hills(rnd, 9), f = hills(rnd, 11); let meadow = 0; tree.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, rim = Math.max(Math.abs(x / W - 0.5), Math.abs(y / H - 0.5)) * 2, h = a(x, y) * 0.68 + b(x, y) * 0.32 + 0.12 - Math.max(0, rim - 0.62) * 1.5;
      land[i] = h < 0.42 ? LAND.water : h < 0.455 ? LAND.sand : h < 0.69 ? LAND.meadow : LAND.rock; if (land[i] === LAND.meadow) { meadow++; if (f(x, y) > 0.56 && rnd() < 0.5) tree[i] = 120 + rnd() * 130; }
    }
    if (meadow > 3000 && meadow < 6200) break;
  } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x - W / 2) / (W / 2), b = (y - H / 2) / (H / 2), edge = Math.abs(a) ** 3 + Math.abs(b) ** 3 + 0.07 * Math.sin(x * 0.21 + 1) + 0.07 * Math.cos(y * 0.33 + x * 0.05), lake = Math.hypot((x - 86) / 11, (y - 27) / 6.5) + 0.12 * Math.sin(x * 0.8) < 1, rock = Math.hypot((x - 33) / 7, (y - 50) / 5) + 0.15 * Math.sin(y * 1.3) < 1, wood = Math.hypot((x - 58) / 9, (y - 56) / 6) < 1 || Math.hypot((x - 24) / 8, (y - 24) / 6) < 1, i = y * W + x;
    land[i] = edge > 0.86 || lake ? LAND.water : rock ? LAND.rock : LAND.meadow; if (wood && land[i] === LAND.meadow && rnd() < 0.35) tree[i] = 120 + rnd() * 130;
  }
  for (let i = 0; i < land.length; i++) grass[i] = land[i] === LAND.meadow ? 0.5 + 0.4 * rnd() : 0;
  count(k);
}
const count = (k) => { k.meadow = 0; for (const l of k.land) if (l === LAND.meadow) k.meadow++; };
/** Everybody inside a circle: remove them. */
export function clearAt(k, x, y, r) { const far = (a) => Math.hypot(a.x - x, a.y - y) > r; k.rabbits = k.rabbits.filter(far); k.foxes = k.foxes.filter(far); k.people = k.people.filter(far); }
const each = (x, y, r, fn) => { for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) { const d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (inside(a, b) && d <= r) fn(b * W + a, d); } };
/** The player's brush: what = a name in LAND, or 'tree'. */
export function shape(k, x, y, r, what) {
  each(x, y, r, (i) => {
    if (what === 'tree') { if (k.land[i] === LAND.meadow && !k.built[i] && !k.tree[i] && k.rnd() < 0.3) k.tree[i] = 40; return; }
    const l = LAND[what]; if (k.land[i] === l) return; k.land[i] = l; k.tree[i] = k.fire[i] = k.built[i] = k.crop[i] = 0; k.grass[i] = l === LAND.meadow ? 0.35 : 0;
  });
  if (what === 'water') for (const list of ['rabbits', 'foxes', 'people']) k[list] = k[list].filter((a) => open(k, a.x, a.y)); if (what !== 'tree') count(k);
}

// ---------------------------------------------------------------- fire
const fuel = (k, i) => (k.land[i] === LAND.meadow ? Math.max(k.grass[i] * 0.5, k.crop[i] * 0.6, k.tree[i] ? 1 : 0, k.built[i] === BUILT.house ? 1 : 0) : 0);
export const BUILT = { house: 1, field: 2, fireplace: 3 };
export function ignite(k, i) { if (k.fire[i] || fuel(k, i) < 0.12 || k.wet[i] > 1.8) return false; k.fire[i] = 10 + k.rnd() * 14 + (k.tree[i] || k.built[i] === BUILT.house ? 26 : 0); k.burning++; return true; }
export const setFire = (k, x, y, r) => each(x, y, r, (i) => { if (k.rnd() < 0.6) ignite(k, i); });
/** A bolt: whoever stands there dies, and dry things burn. */
export function lightning(k, x, y) { clearAt(k, x, y, 1.2); setFire(k, x, y, 1.6); }
/** A rock from space: a crater, a ring of fire, and nobody left near it. */
export function meteor(k, x, y, r = 4) {
  clearAt(k, x, y, r * 1.7); each(x, y, r * 2.3, (i, d) => { if (d < r) { if (k.land[i] === LAND.water) return; k.land[i] = LAND.rock; k.tree[i] = k.built[i] = k.crop[i] = k.fire[i] = 0; k.grass[i] = 0; } else { if (k.built[i] === BUILT.house && k.rnd() < 0.5) k.built[i] = 0; k.wet[i] *= 0.3; if (k.rnd() < 0.55) ignite(k, i); } }); count(k);
}

// ---------------------------------------------------------------- clouds
/** A cloud of the player. Another one at the same place makes the first one heavier. */
export function cloud(k, x, y, r) { k.made = (k.made || 0) + 1; const c = k.clouds.find((q) => q.mine && Math.hypot(q.x - x, q.y - y) < q.r * 0.7); if (c) { c.power = Math.min(5, c.power + 0.5); c.life = 320; c.r = Math.max(c.r, r); return c; } const n = { x, y, r, age: 4, power: 1, life: 320, mine: true, seed: k.rnd() * 1000 }; k.clouds.push(n); return n; }
const spread = (c) => c.r * c.r * 0.66 * Math.PI;      // clouds are wider than high
/** One tick of weather and plants. The mean wetness follows the rain slider, but it comes where the clouds are. */
export function growLand(k) {
  const { land, grass, wet, tree, fire, crop, built, rnd } = k, want = k.rain > 0.03 ? Math.round(3 + 4 * k.rain) : 0; let own = 0;
  for (const c of k.clouds) { c.age = (c.age || 0) + 1; c.life--; if (c.mine) continue; c.x += 0.16; c.y += 0.03 * Math.sin(k.t / 130 + c.seed); if (c.x > W + c.r) c.life = 0; own++; }
  k.clouds = k.clouds.filter((c) => c.life > 0); if (own > want) { const c = k.clouds.find((q) => !q.mine && q.life > FADE); if (c) c.life = FADE; }
  if (own < want && k.t % 4 === 0) { const r = 7 + rnd() * 6, soon = own < want - 1; k.clouds.push({ x: soon ? rnd() * W : -r, age: soon ? 0 : FADE, y: 4 + rnd() * (H - 8), r, power: 1, life: 1e9, seed: rnd() * 1000 }); }
  let area = 0; for (const c of k.clouds) if (!c.mine) area += spread(c); const pour = area ? (1 - STEADY) * k.rain * DRY * W * H / area : 0;      // so that the whole map gets its share
  for (let i = 0; i < wet.length; i++) wet[i] -= wet[i] * DRY;
  for (const c of k.clouds) { if (!c.mine) c.power = k.rain; const q = c.mine ? c.power * STORM : pour; for (let y = Math.max(0, Math.ceil(c.y - c.r * 0.66)); y <= Math.min(H - 1, c.y + c.r * 0.66); y++) { const half = c.r * Math.sqrt(Math.max(0, 1 - ((y - c.y) / (c.r * 0.66)) ** 2)); for (let x = Math.max(0, Math.ceil(c.x - half)); x <= Math.min(W - 1, c.x + half); x++) { const i = y * W + x; wet[i] = Math.min(6, wet[i] + q); } } }
  const cold = 1 - 0.6 * Math.max(0, (k.ground - 0.25) / 0.7), G = k.growth;
  for (let i = 0; i < land.length; i++) if (land[i] === LAND.meadow) {
    const has = Math.min(3, STEADY * k.rain + wet[i]), g = grass[i];
    if (built[i] === BUILT.field) crop[i] = Math.min(1, crop[i] + 0.0036 * Math.min(1.7, has) * cold); else if (!built[i]) grass[i] = Math.min(1, g + G * has * (g + 0.03) * (1 - g));
    if (tree[i]) { if (tree[i] < 250 && rnd() < 0.3 * has) tree[i]++; else if (rnd() < 0.00012) tree[i] = 0; }
  }
  for (let n = 0; n < 5; n++) { const i = Math.floor(rnd() * land.length); if (tree[i] < 200 || rnd() > water(k, i)) continue; const d = Math.floor(rnd() * 8), s = 1 + Math.floor(rnd() * 2), x = i % W + NX[d] * s, y = Math.floor(i / W) + NY[d] * s, j = y * W + x; if (!inside(x, y) || land[j] !== LAND.meadow || tree[j] || built[j]) continue; let near = 0; for (let q = 0; q < 8; q++) if (inside(x + NX[q], y + NY[q]) && tree[(y + NY[q]) * W + x + NX[q]]) near++; if (near < 4) tree[j] = 1; }      // seeds fall close to big trees
  if (!k.burning) return; k.burning = 0;
  for (let i = 0; i < fire.length; i++) if (fire[i]) {
    if (wet[i] > 1.8) { fire[i] = 0; k.doused++; continue; } const x = i % W, y = Math.floor(i / W), d = Math.floor(rnd() * 8);
    if (inside(x + NX[d], y + NY[d])) { const j = (y + NY[d]) * W + x + NX[d]; if (rnd() < 0.34 * fuel(k, j) / (0.35 + 0.65 * water(k, j))) ignite(k, j); }
    if (--fire[i]) k.burning++; else { k.scorched++; k.lastFire = k.t; grass[i] = 0.02; tree[i] = 0; crop[i] = 0; if (built[i]) { k.lost++; built[i] = 0; } }
  }
}
