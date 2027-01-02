// Deer, sheep, wolves, bears, fish and birds, and the steps that all animals share. Rabbits and foxes live in model.js. Pure, no DOM.
import { open, inside, tile, LAND } from './land.js';

/** see: tiles. full, birth, cost: food. meat: what a hunter gets. prey: what it hunts, with the food that gives. room: most of them in a big world; for wolves and bears that is the number of territories. */
export const KINDS = {
  deer: { speed: 0.6, see: 8, full: 22, birth: 15, cost: 0.055, old: 2600, kids: 1, litter: 0.011, room: 130, meat: 8, shy: 1.25 },
  sheep: { speed: 0.36, see: 6, full: 20, birth: 14, cost: 0.05, old: 2600, kids: 1, litter: 0.01, room: 110, meat: 7, shy: 1.15 },
  wolf: { speed: 0.64, see: 16, full: 34, birth: 23, cost: 0.03, old: 2800, kids: 2, litter: 0.004, room: 15, prey: { deer: 17, sheep: 14, rabbit: 7 }, hit: 0.35, rest: 110 },
  bear: { speed: 0.5, see: 11, full: 40, birth: 32, cost: 0.032, old: 4200, kids: 1, litter: 0.0025, room: 10, meat: 12, prey: { fish: 9, rabbit: 5 }, hit: 0.3, rest: 50 },
  fish: { speed: 0.25, old: 2200, room: 260, meat: 3 },
  bird: { speed: 0.85, old: 3600, room: 80 },
};
export const roomFor = (k, kind) => Math.round(KINDS[kind].room * Math.min(1, k.W * k.H / 20736));

const CELL = 8;
/** Animals sorted into squares, so that nobody has to look at the whole world. */
export function grid(k, list) { const w = Math.ceil(k.W / CELL), g = Array.from({ length: w * Math.ceil(k.H / CELL) }, () => []); g.w = w; g.h = Math.ceil(k.H / CELL); for (const a of list) g[Math.min(g.h - 1, (a.y / CELL) | 0) * w + Math.min(w - 1, (a.x / CELL) | 0)].push(a); return g; }
/** Nearest animal of a grid for which weight(distance, animal) stays below 1. */
export function nearest(g, a, see, weight) {
  let best = null, bd = 1; const x0 = Math.max(0, ((a.x - see) / CELL) | 0), x1 = Math.min(g.w - 1, ((a.x + see) / CELL) | 0), y0 = Math.max(0, ((a.y - see) / CELL) | 0), y1 = Math.min(g.h - 1, ((a.y + see) / CELL) | 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (const b of g[y * g.w + x]) { if (b.dead || b === a) continue; const d = weight(Math.hypot(b.x - a.x, b.y - a.y), b); if (d < bd) { bd = d; best = b; } }
  return best;
}
export function walk(k, a, angle, speed) {
  for (const turn of [0, 0.7, -0.7, 1.5, -1.5, 2.6]) { const d = angle + turn, x = a.x + Math.cos(d) * speed, y = a.y + Math.sin(d) * speed; if (!open(k, x, y)) continue; a.dir = d; if (Math.abs(Math.cos(d)) > 0.2) a.face = Math.cos(d) < 0 ? -1 : 1; a.x = x; a.y = y; return; }
  a.dir += 3.1;
}
const toward = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

/** One tick for all animals of this file. hares: the grid of the rabbits. */
export function animalsTick(k, hares) {
  if (!k.animals.length) return; const { rnd, animals, grass } = k, by = { deer: [], sheep: [], wolf: [], bear: [], fish: [], bird: [] }, young = []; for (const a of animals) by[a.kind].push(a);
  const all = grid(k, animals), near = (kind, a, see, weight) => (kind === 'rabbit' ? nearest(hares, a, see, weight) : nearest(all, a, see, (d, b) => (b.kind === kind ? weight(d, b) : 2))), hunters = grid(k, [...by.wolf.filter((a) => !a.home), ...by.bear]), dogs = by.wolf.filter((a) => a.home); k.zoo = Object.fromEntries(Object.entries(by).map(([n, l]) => [n, l.length])); k.zoo.dog = dogs.length; k.zoo.wolf -= dogs.length;
  const birth = (a, n, keep) => { const r = KINDS[a.kind]; for (let q = 0; q < n && by[a.kind].length + young.length < roomFor(k, a.kind); q++) young.push({ ...a, px: a.x, py: a.y, age: 0, food: a.food * 0.35, dir: rnd() * 6.283, rest: 0, look: rnd() }); a.food *= keep; };
  for (const a of animals) {
    if (a.dead) continue; const r = KINDS[a.kind]; a.px = a.x; a.py = a.y; a.age++; if (a.rest > 0) a.rest--; if (a.age > r.old * (0.8 + 0.4 * rnd())) { if (a.kind === 'wolf' && a.home) a.age = 0; else { a.dead = true; continue; } }      // dogs have puppies
    if (a.kind === 'fish') {
      if (rnd() < 0.1) a.dir += (rnd() - 0.5) * 2; const x = a.x + Math.cos(a.dir) * r.speed, y = a.y + Math.sin(a.dir) * r.speed; if (inside(k, Math.floor(x), Math.floor(y)) && !open(k, x, y)) { a.x = x; a.y = y; a.face = Math.cos(a.dir) < 0 ? -1 : 1; } else a.dir += 2 + rnd();
      if (a.age > 100 && rnd() < 0.0028 * (1 - by.fish.length / roomFor(k, 'fish'))) birth(a, 1, 1); continue;
    }
    if (a.kind === 'bird') {      // flocks: turn a little toward the nearest others, and carry seeds from tree to meadow
      const m = near('bird', a, 16, (d) => (d < 2 ? 2 : d / 16)); if (m) { let t = toward(a, m) - a.dir; t = Math.atan2(Math.sin(t), Math.cos(t)); a.dir += t * 0.05; t = m.dir - a.dir; a.dir += Math.atan2(Math.sin(t), Math.cos(t)) * 0.12; } a.dir += (rnd() - 0.5) * 0.25; const x = a.x + Math.cos(a.dir) * r.speed, y = a.y + Math.sin(a.dir) * r.speed * 0.8;
      if (x < 2 || y < 2 || x > k.W - 2 || y > k.H - 2) a.dir = toward(a, { x: k.W / 2, y: k.H / 2 }) + (rnd() - 0.5); else { a.x = x; a.y = y; } a.face = Math.cos(a.dir) < 0 ? -1 : 1; const i = tile(k, a); if (k.tree[i] > 150) a.seed = true; else if (a.seed && rnd() < 0.004 && k.land[i] === LAND.meadow && !k.built[i]) { k.tree[i] = 1; a.seed = false; k.seeded = (k.seeded || 0) + 1; }
      if (a.age > 200 && rnd() < 0.002 * (1 - by.bird.length / Math.max(1, Math.min(roomFor(k, 'bird'), k.woods / 5)))) birth(a, 1, 1); continue;
    }
    const i = tile(k, a); if (k.fire[i]) { a.dead = true; continue; } a.food -= r.cost; if (a.food <= 0) { a.dead = true; continue; } const v = a.home;
    if (r.prey && v) { dog(k, a, v, hunters); continue; }
    if (r.prey) {
      if (a.kind === 'bear' && k.ground > 0.6) { a.food += r.cost * 0.9; continue; }      // it sleeps through the winter
      if (a.kind === 'bear' && k.tree[i] > 120 && a.food < r.full * 0.7) { a.food += 0.09; if (rnd() < 0.7) continue; }      // berries and roots
      if (a.kind === 'wolf') { const guard = dogs.find((q) => Math.hypot(q.x - a.x, q.y - a.y) < 6); if (guard) { walk(k, a, toward(guard, a), r.speed); continue; } }
      let prey = null, best = 1;      // deer hide in the forest, and wolves do not like to climb
      if (a.food < r.full * 0.75 && !a.rest) for (const kind in r.prey) { const q = near(kind, a, r.see, (d, b) => d / r.see * (kind === 'deer' && k.tree[tile(k, b)] > 80 ? 2.2 : k.land[tile(k, b)] === LAND.rock ? 3 : 1)), d = q ? Math.hypot(q.x - a.x, q.y - a.y) / r.see : 1; if (d < best) { best = d; prey = q; prey.meal = r.prey[kind]; } }
      if (prey) { const d = Math.hypot(prey.x - a.x, prey.y - a.y); walk(k, a, toward(a, prey), Math.min(r.speed * 1.25, d)); if (Math.hypot(prey.x - a.x, prey.y - a.y) < (prey.kind === 'fish' ? 2 : 0.9)) { if (rnd() < (prey.kind ? r.hit : r.hit * 1.6)) { prey.dead = true; k.killed = (k.killed || 0) + 1; a.food = Math.min(r.full, a.food + prey.meal); a.rest = r.rest; if (a.kind === 'wolf') for (const q of by.wolf) if (q !== a && !q.home && Math.hypot(q.x - a.x, q.y - a.y) < 6) { q.food = Math.min(r.full, q.food + prey.meal * 0.35); q.rest = r.rest; } } else a.rest = 6; } }      // the pack shares
      else { const mate = a.kind === 'wolf' && near('wolf', a, 22, (d) => (d < 4 ? 2 : d / 22)); walk(k, a, (mate && rnd() < 0.3 ? toward(a, mate) : a.dir) + (rnd() - 0.5) * 0.8, r.speed * (a.rest ? 0.25 : 0.7)); }
      if (a.kind === 'wolf' && k.zoo.wolf > 5 && rnd() < 0.004) { const at = k.villages.find((q) => q.pop > 5 && q.food > q.pop && Math.hypot(q.x - a.x, q.y - a.y) < 14); if (at && dogs.filter((q) => q.home === at).length < 2) { a.home = at; k.tamed = (k.tamed || 0) + 1; } }      // some come for the leftovers and stay
    } else {
      if (a.kind === 'deer' ? k.tree[i] > 60 : k.land[i] === LAND.rock) a.food = Math.min(r.full, a.food + (a.kind === 'deer' ? 0.2 : 0.11));      // everybody has a place of their own: deer also eat leaves, sheep find herbs on the mountains
      const f = nearest(hunters, a, r.see, (d) => d / r.see);
      if (f) walk(k, a, toward(f, a) + (rnd() - 0.5) * 0.7, r.speed * r.shy);
      else if (v && Math.hypot(v.x - a.x, v.y - a.y) > 9) walk(k, a, toward(a, v), r.speed);
      else if (grass[i] > 0.15 && a.food < r.full) { const q = Math.min(0.5, grass[i] * 0.5); grass[i] -= q; a.food += q * 0.7; if (rnd() < 0.2) walk(k, a, a.dir + (rnd() - 0.5) * 2, r.speed * 0.5); }
      else { const mate = rnd() < 0.15 && near(a.kind, a, 16, (d) => (d < 2.5 ? 2 : d / 16)); walk(k, a, mate ? toward(a, mate) : a.dir + (rnd() - 0.5) * 1.6, r.speed * 0.75); }
      if (v) { if (!v.pop) a.home = null; else { v.food += 0.006; if (a.food < 12) a.food += 0.08; } }      // milk for hay
    }
    if (a.age > 200 && rnd() < r.litter && (v ? (v.flock || 0) < v.pop / 4 : a.food > r.birth)) birth(a, r.kids, 0.5);
  }
  for (const a of young) animals.push(a); k.animals = k.animals.filter((a) => !a.dead);
}
/** A tamed wolf stays with its people and keeps wild wolves away. */
function dog(k, a, v, hunters) { if (!v.pop) { a.home = null; return; } a.food = 12; const f = nearest(hunters, a, 10, (d) => d / 10); if (f) { walk(k, a, toward(a, f), 0.8); return; } const d = Math.hypot(v.x - a.x, v.y - a.y); walk(k, a, d > 6 ? toward(a, v) : a.dir + (k.rnd() - 0.5), d > 6 ? 0.6 : 0.25); }
