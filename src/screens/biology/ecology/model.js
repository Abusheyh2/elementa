// An island with grass, rabbits and foxes. Every animal decides for itself; the ups and downs of the herds follow from that. Pure, no DOM.
// A tile is 2 m, a tick is about half a day. Rabbits inherit the shade of their fur (0 dark, 1 white) with small changes.
export const W = 128, H = 72, YEAR = 600;
export const LAND = { water: 0, meadow: 1, rock: 2 };
// Found by trying thousands of combinations: with these, both herds survive for many years and still swing up and down.
export const RULES = {
  mutation: 0.2, contrast: 0.7, snowYears: 5,
  grass: 0.117, base: 0.42, meal: 9.8, hit: 0.62, rest: 33, pups: 0.009, litter: 0.043,
  rabbit: { speed: 0.62, see: 7, full: 10, birth: 7.2, cost: 0.085, bite: 0.55, old: 900, kids: [2, 3], room: 1400 },
  fox: { speed: 0.67, see: 13.1, full: 26, birth: 19.3, cost: 0.069, old: 1500, kids: [1, 2], room: 260 },
};
/** seed: the same number gives the same story. */
export function createIsland({ seed = 1, rabbits = 250, foxes = 16, rain = 1, snow = false, fur = 0.25 } = {}) {
  let s = (seed * 2654435761) >>> 0 || 1; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const land = new Uint8Array(W * H), grass = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x - W / 2) / (W / 2), b = (y - H / 2) / (H / 2), edge = Math.pow(Math.abs(a), 3) + Math.pow(Math.abs(b), 3) + 0.07 * Math.sin(x * 0.21 + 1) + 0.07 * Math.cos(y * 0.33 + x * 0.05), lake = Math.hypot((x - 86) / 11, (y - 27) / 6.5) + 0.12 * Math.sin(x * 0.8) < 1, rock = Math.hypot((x - 33) / 7, (y - 50) / 5) + 0.15 * Math.sin(y * 1.3) < 1;
    const i = y * W + x; land[i] = edge > 0.86 || lake ? LAND.water : rock ? LAND.rock : LAND.meadow; grass[i] = land[i] === LAND.meadow ? 0.5 + 0.4 * rnd() : 0;
  }
  const k = { t: 0, rnd, land, grass, meadow: land.filter((v) => v === LAND.meadow).length, rabbits: [], foxes: [], rain, snow, log: [], born: 0, eaten: 0, starved: 0, ground: snow ? 0.95 : 0.25 };
  for (let i = 0; i < rabbits; i++) put(k, 'rabbit', null, null, { fur }); for (let i = 0; i < foxes; i++) put(k, 'fox'); return k;
}
export const open = (k, x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < W && y < H && k.land[y * W + x] !== LAND.water; };
export function put(k, kind, x = null, y = null, o = {}) {
  const r = RULES[kind], list = k[kind === 'fox' ? 'foxes' : 'rabbits']; if (list.length >= r.room) return null;
  if (x === null) do { x = k.rnd() * W; y = k.rnd() * H; } while (!open(k, x, y)); else if (!open(k, x, y)) return null;
  const a = { x, y, px: x, py: y, dir: k.rnd() * 6.283, food: r.birth * (0.45 + 0.4 * k.rnd()), age: k.rnd() * r.old * 0.5, rest: 0, fur: Math.max(0, Math.min(1, (o.fur ?? 0.25) + (k.rnd() - 0.5) * 0.12)), dead: false, face: 1 }; list.push(a); return a;
}
const CELL = 8, CW = Math.ceil(W / CELL), CH = Math.ceil(H / CELL);
const sort = (list) => { const g = Array.from({ length: CW * CH }, () => []); for (const a of list) g[((a.y / CELL) | 0) * CW + ((a.x / CELL) | 0)].push(a); return g; };
/** Nearest animal of a sorted list for which weight(distance, animal) stays below 1. */
function nearest(grid, a, see, weight) {
  let best = null, bd = 1; const x0 = Math.max(0, ((a.x - see) / CELL) | 0), x1 = Math.min(CW - 1, ((a.x + see) / CELL) | 0), y0 = Math.max(0, ((a.y - see) / CELL) | 0), y1 = Math.min(CH - 1, ((a.y + see) / CELL) | 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (const b of grid[y * CW + x]) { if (b.dead) continue; const d = weight(Math.hypot(b.x - a.x, b.y - a.y), b); if (d < bd) { bd = d; best = b; } }
  return best;
}
function walk(k, a, angle, speed) {
  for (const turn of [0, 0.7, -0.7, 1.5, -1.5, 2.6]) { const d = angle + turn, x = a.x + Math.cos(d) * speed, y = a.y + Math.sin(d) * speed; if (!open(k, x, y)) continue; a.dir = d; if (Math.abs(Math.cos(d)) > 0.2) a.face = Math.cos(d) < 0 ? -1 : 1; a.x = x; a.y = y; return; }
  a.dir += 3.1;
}
/** How well a fox sees this rabbit: 1 = stands out completely, base = the color of the ground. */
export const visible = (k, rabbit) => RULES.base + (1 - RULES.base) * Math.min(1, Math.abs(rabbit.fur - k.ground) * RULES.contrast);

export function tick(k) {
  const { rnd, grass, land } = k, R = RULES.rabbit, F = RULES.fox; k.t++;
  const goal = k.snow ? 0.95 : 0.25, drift = 0.7 / (RULES.snowYears * YEAR); k.ground += Math.max(-drift, Math.min(drift, goal - k.ground));      // slowly, so that fur can follow
  for (let i = 0; i < grass.length; i++) if (land[i] === LAND.meadow) { const g = grass[i]; grass[i] = Math.min(1, g + RULES.grass * k.rain * (g + 0.03) * (1 - g)); }
  const foxes = sort(k.foxes), hares = sort(k.rabbits), young = [];
  for (const a of k.rabbits) {
    a.px = a.x; a.py = a.y; a.age++; a.food -= R.cost; const i = (a.y | 0) * W + (a.x | 0), f = nearest(foxes, a, R.see, (d) => d / R.see);
    if (f) walk(k, a, Math.atan2(a.y - f.y, a.x - f.x) + (rnd() - 0.5) * 0.8, R.speed * 1.12);
    else if (grass[i] > 0.12 && a.food < R.full) { const q = Math.min(R.bite, grass[i] * 0.6); grass[i] -= q; a.food += q * 0.62; if (rnd() < 0.25) walk(k, a, a.dir + (rnd() - 0.5) * 2, R.speed * 0.5); }
    else { let best = -1, d = a.dir; for (let n = 0; n < 6; n++) { const q = a.dir + (rnd() - 0.5) * 3.4, x = (a.x + Math.cos(q) * 3) | 0, y = (a.y + Math.sin(q) * 3) | 0; if (!open(k, x, y)) continue; const v = grass[y * W + x] + rnd() * 0.15; if (v > best) { best = v; d = q; } } walk(k, a, d, R.speed * 0.8); }
    if (a.food <= 0 || a.age > R.old * (0.8 + 0.4 * rnd())) { a.dead = true; if (a.food <= 0) k.starved++; continue; }
    if (a.food > R.birth && a.age > 60 && rnd() < RULES.litter) { const n = R.kids[0] + ((rnd() * (R.kids[1] - R.kids[0] + 1)) | 0); for (let q = 0; q < n && k.rabbits.length + young.length < R.room; q++) young.push({ ...a, px: a.x, py: a.y, age: 0, food: a.food * 0.28, dir: rnd() * 6.283, fur: Math.max(0, Math.min(1, a.fur + (rnd() + rnd() - 1) * RULES.mutation)), rest: 0 }); a.food *= 0.35; k.born += n; }
  }
  for (const b of young) k.rabbits.push(b); const pups = [];
  for (const a of k.foxes) {
    a.px = a.x; a.py = a.y; a.age++; a.food -= F.cost; if (a.rest > 0) a.rest--;
    const hungry = a.food < F.full * 0.8 && !a.rest, prey = hungry ? nearest(hares, a, F.see, (d, b) => d / (F.see * visible(k, b))) : null;
    if (prey) { const d = Math.hypot(prey.x - a.x, prey.y - a.y); walk(k, a, Math.atan2(prey.y - a.y, prey.x - a.x), Math.min(F.speed * 1.25, d)); if (Math.hypot(prey.x - a.x, prey.y - a.y) < 0.8) { if (rnd() < RULES.hit) { prey.dead = true; k.eaten++; a.food = Math.min(F.full, a.food + RULES.meal); a.rest = RULES.rest; } else a.rest = 5; } }
    else walk(k, a, a.dir + (rnd() - 0.5) * 0.9, F.speed * (a.rest ? 0.2 : 0.75));
    if (a.food <= 0 || a.age > F.old * (0.8 + 0.4 * rnd())) { a.dead = true; continue; }
    if (a.food > F.birth && a.age > 120 && rnd() < RULES.pups) { const n = F.kids[0] + ((rnd() * (F.kids[1] - F.kids[0] + 1)) | 0); for (let q = 0; q < n && k.foxes.length + pups.length < F.room; q++) pups.push({ ...a, px: a.x, py: a.y, age: 0, food: a.food * 0.35, dir: rnd() * 6.283, rest: 0 }); a.food *= 0.45; }
  }
  for (const b of pups) k.foxes.push(b);
  k.rabbits = k.rabbits.filter((a) => !a.dead); k.foxes = k.foxes.filter((a) => !a.dead);
  if (k.t % 5 === 0) { let g = 0; for (let i = 0; i < grass.length; i++) g += grass[i]; k.log.push([k.rabbits.length, k.foxes.length, g, shade(k)]); if (k.log.length > 1200) k.log.shift(); }
}
export const shade = (k) => k.rabbits.reduce((a, b) => a + b.fur, 0) / (k.rabbits.length || 1);
/** Remove animals inside a circle. */
export function clearAt(k, x, y, r) { const far = (a) => Math.hypot(a.x - x, a.y - y) > r; k.rabbits = k.rabbits.filter(far); k.foxes = k.foxes.filter(far); }
