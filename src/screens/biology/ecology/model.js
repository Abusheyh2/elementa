// A world with grass, rabbits, foxes, other animals and people. Everybody decides alone; the ups and downs of the herds follow from that. Pure, no DOM.
// A tile is 2 m, a tick is about half a day. Rabbits inherit the shade of their fur (0 dark, 1 white) with small changes.
import { LAND, open, shapeLand, growLand, clearAt } from './land.js';
import { KINDS, roomFor, grid, nearest, walk, animalsTick } from './animals.js';
import { peopleTick } from './people.js';
export { LAND, open, clearAt };
export const YEAR = 600;
// Found by trying thousands of combinations: with these, both herds survive for many years and still swing up and down.
export const RULES = {
  mutation: 0.2, contrast: 0.7, snowYears: 5,
  grass: 0.117, base: 0.42, meal: 9.8, hit: 0.62, rest: 33, pups: 0.009, litter: 0.043,
  rabbit: { speed: 0.62, see: 7, full: 10, birth: 7.2, cost: 0.085, bite: 0.55, old: 900, kids: [2, 3], room: 1400 },
  fox: { speed: 0.67, see: 13.1, full: 26, birth: 19.3, cost: 0.069, old: 1500, kids: [1, 2], room: 260 },
};
/** seed: the same number gives the same story. wild: a random world instead of the usual island, big: a larger one, with the animals named in `zoo`. */
export function createIsland({ seed = 1, rabbits = 250, foxes = 16, rain = 1, snow = false, fur = 0.25, wild = false, big = false, zoo = {} } = {}) {
  let s = (seed * 2654435761) >>> 0 || 1; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }, W = big ? 192 : 128, H = big ? 108 : 72, N = W * H, bytes = () => new Uint8Array(N);
  const k = { t: 0, seed, W, H, rnd, land: bytes(), high: new Float32Array(N), ore: bytes(), rich: bytes(), path: bytes(), scar: bytes(), tree: bytes(), fire: bytes(), built: bytes(), owner: bytes(), claim: new Uint32Array(N),
    grass: new Float32Array(N), wet: new Float32Array(N).fill(0.4 * rain), crop: new Float32Array(N), clouds: [], waves: [], events: [], news: [], burning: 0, growth: RULES.grass * (wild ? 2 : 1),      // random worlds have less meadow, so better soil
    rabbits: [], foxes: [], animals: [], zoo: {}, people: [], villages: [], nations: [], pacts: {}, shots: [], rain, snow, log: [], born: 0, eaten: 0, starved: 0, lost: 0, doused: 0, scorched: 0, chopped: 0, ground: snow ? 0.95 : 0.25 };
  shapeLand(k, wild); for (let i = 0; i < rabbits; i++) put(k, 'rabbit', null, null, { fur }); for (let i = 0; i < foxes; i++) put(k, 'fox'); for (const kind in zoo) for (let i = 0; i < zoo[kind]; i++) put(k, kind); return k;
}
export function put(k, kind, x = null, y = null, o = {}) {
  const r = RULES[kind] || KINDS[kind], list = RULES[kind] ? k[kind === 'fox' ? 'foxes' : 'rabbits'] : k.animals, at = (a, b) => kind === 'bird' || (a >= 0 && b >= 0 && a < k.W && b < k.H && open(k, a, b) === (kind !== 'fish'));
  if ((RULES[kind] ? list.length : list.filter((a) => a.kind === kind).length) >= (RULES[kind] ? r.room : roomFor(k, kind))) return null;
  if (x === null) { let n = 0; do { x = k.rnd() * k.W; y = k.rnd() * k.H; } while (!at(x, y) && ++n < 400); } if (!at(x, y)) return null;
  const a = { x, y, px: x, py: y, dir: k.rnd() * 6.283, food: (r.birth || 10) * (0.45 + 0.4 * k.rnd()), age: k.rnd() * r.old * 0.5, rest: 0, fur: Math.max(0, Math.min(1, (o.fur ?? 0.25) + (k.rnd() - 0.5) * 0.12)), dead: false, face: 1 }; if (!RULES[kind]) { a.kind = kind; a.look = a.fur; } list.push(a); return a;
}
/** How well a fox sees this rabbit: 1 = stands out completely, base = the color of the ground. */
export const visible = (k, rabbit) => RULES.base + (1 - RULES.base) * Math.min(1, Math.abs(rabbit.fur - k.ground) * RULES.contrast);

export function tick(k) {
  const { rnd, grass, fire, W } = k, R = RULES.rabbit, F = RULES.fox; k.t++;
  const goal = k.snow ? 0.95 : 0.25, drift = 0.7 / (RULES.snowYears * YEAR); k.ground += Math.max(-drift, Math.min(drift, goal - k.ground));      // slowly, so that fur can follow
  growLand(k);
  const wolves = k.animals.filter((a) => a.kind === 'wolf'), pack = grid(k, wolves), foxes = grid(k, wolves.length ? [...k.foxes, ...wolves] : k.foxes), hares = grid(k, k.rabbits), young = [];
  for (const a of k.rabbits) {
    a.px = a.x; a.py = a.y; a.age++; a.food -= R.cost; const i = (a.y | 0) * W + (a.x | 0), f = nearest(foxes, a, R.see, (d) => d / R.see);
    if (f) walk(k, a, Math.atan2(a.y - f.y, a.x - f.x) + (rnd() - 0.5) * 0.8, R.speed * 1.12);
    else if (grass[i] > 0.12 && a.food < R.full) { const q = Math.min(R.bite, grass[i] * 0.6); grass[i] -= q; a.food += q * 0.62; if (rnd() < 0.25) walk(k, a, a.dir + (rnd() - 0.5) * 2, R.speed * 0.5); }
    else { let best = -1, d = a.dir; for (let n = 0; n < 6; n++) { const q = a.dir + (rnd() - 0.5) * 3.4, x = (a.x + Math.cos(q) * 3) | 0, y = (a.y + Math.sin(q) * 3) | 0; if (!open(k, x, y)) continue; const v = grass[y * W + x] + rnd() * 0.15; if (v > best) { best = v; d = q; } } walk(k, a, d, R.speed * 0.8); }
    if (fire[i]) { a.dead = true; continue; }
    if (a.food <= 0 || a.age > R.old * (0.8 + 0.4 * rnd())) { a.dead = true; if (a.food <= 0) k.starved++; continue; }
    if (a.food > R.birth && a.age > 60 && rnd() < RULES.litter) { const n = R.kids[0] + ((rnd() * (R.kids[1] - R.kids[0] + 1)) | 0); for (let q = 0; q < n && k.rabbits.length + young.length < R.room; q++) young.push({ ...a, px: a.x, py: a.y, age: 0, food: a.food * 0.28, dir: rnd() * 6.283, fur: Math.max(0, Math.min(1, a.fur + (rnd() + rnd() - 1) * RULES.mutation)), rest: 0 }); a.food *= 0.35; k.born += n; }
  }
  for (const b of young) k.rabbits.push(b); const pups = [];
  for (const a of k.foxes) {
    a.px = a.x; a.py = a.y; a.age++; a.food -= F.cost; if (a.rest > 0) a.rest--;
    const wolf = wolves.length ? nearest(pack, a, 3, (d) => d / 3) : null; if (wolf) { walk(k, a, Math.atan2(a.y - wolf.y, a.x - wolf.x), F.speed * 1.1); if (a.food > 0) continue; }      // wolves do not like foxes
    const hungry = a.food < F.full * 0.8 && !a.rest, prey = hungry ? nearest(hares, a, F.see, (d, b) => d / (F.see * visible(k, b))) : null;
    if (prey) { const d = Math.hypot(prey.x - a.x, prey.y - a.y); walk(k, a, Math.atan2(prey.y - a.y, prey.x - a.x), Math.min(F.speed * 1.25, d)); if (Math.hypot(prey.x - a.x, prey.y - a.y) < 0.8) { if (rnd() < RULES.hit) { prey.dead = true; k.eaten++; a.food = Math.min(F.full, a.food + RULES.meal); a.rest = RULES.rest; } else a.rest = 5; } }
    else walk(k, a, a.dir + (rnd() - 0.5) * 0.9, F.speed * (a.rest ? 0.2 : 0.75));
    if (k.animals.length && a.food < 4) a.food += 0.064;      // mice and beetles carry them through hard times: that is how foxes live next to wolves
    if (fire[(a.y | 0) * W + (a.x | 0)]) a.food = 0;
    if (a.food <= 0 || a.age > F.old * (0.8 + 0.4 * rnd())) { a.dead = true; continue; }
    if (a.food > F.birth && a.age > 120 && rnd() < RULES.pups && (!k.animals.length || k.foxes.length * 8 < k.rabbits.length)) { const n = F.kids[0] + ((rnd() * (F.kids[1] - F.kids[0] + 1)) | 0); for (let q = 0; q < n && k.foxes.length + pups.length < F.room; q++) pups.push({ ...a, px: a.x, py: a.y, age: 0, food: a.food * 0.35, dir: rnd() * 6.283, rest: 0 }); a.food *= 0.45; }
  }
  for (const b of pups) k.foxes.push(b); animalsTick(k, hares);
  k.rabbits = k.rabbits.filter((a) => !a.dead); k.foxes = k.foxes.filter((a) => !a.dead); if (k.people.length || k.villages.length) peopleTick(k);
  if (k.t % 5 === 0) { let g = 0; for (let i = 0; i < grass.length; i++) g += grass[i]; k.log.push([k.rabbits.length, k.foxes.length, g, shade(k), k.people.length]); if (k.log.length > 1200) k.log.shift(); }
}
export const shade = (k) => k.rabbits.reduce((a, b) => a + b.fur, 0) / (k.rabbits.length || 1);
