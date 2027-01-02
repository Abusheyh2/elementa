// People: they gather, chop, farm, build houses and found villages. Pure, no DOM. They live faster than we do, so that you can watch a village grow.
import { W, H, LAND, BUILT, open, inside } from './land.js';

export const MOST = 320;
const OLD = 9000, ADULT = 500, NEED = 0.02, HOUSE = 4, NEAR = 15;      // ticks of life, food per tick, people per house, how far a village reaches
const COLORS = ['#e8505b', '#4f8ff0', '#f0c040', '#a86be0', '#4fc07a', '#f08a3c', '#50c8d8', '#e878b8'];
const SOUNDS = [['Al', 'Bro', 'Cor', 'Da', 'El', 'Fen', 'Ha', 'Kel', 'Lo', 'Mar', 'Nor', 'Os', 'Ri', 'Sil', 'Tor', 'Ve'], ['ber', 'da', 'len', 'mi', 'na', 'ro', 'ri', 'ten', 'va', ''], ['bach', 'dale', 'ford', 'heim', 'moor', 'stead', 'ton', 'wick', 'ya', 'mere']];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), tile = (a) => Math.floor(a.y) * W + Math.floor(a.x);

/** Set a person free. They look for a good place and found a village, or join one nearby. */
export function addPerson(k, x, y, o = {}) {
  if (k.people.length >= MOST || !open(k, x, y)) return null;
  const p = { x, y, px: x, py: y, dir: k.rnd() * 6.283, face: 1, food: 8, age: ADULT + k.rnd() * 2500, home: null, job: null, carry: 0, busy: 0, walked: 0, look: Math.floor(k.rnd() * 4), dead: false, ...o }; k.people.push(p); return p;
}
function found(k, p) { const pick = (a) => a[Math.floor(k.rnd() * a.length)], v = { id: (k.nextVillage = (k.nextVillage || 0) + 1), name: SOUNDS.map(pick).join(''), color: p.color || COLORS[k.nextVillage % COLORS.length], x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5, food: 14, wood: 10, houses: 0, fields: 0, pop: 0, since: k.t }; k.villages.push(v); const i = tile(v); k.built[i] = BUILT.fireplace; k.tree[i] = k.grass[i] = 0; return v; }
/** A place for a village: meadow all around, and no other village too close. */
function fine(k, x, y) { if (!inside(Math.floor(x), Math.floor(y)) || k.land[Math.floor(y) * W + Math.floor(x)] !== LAND.meadow || k.fire[Math.floor(y) * W + Math.floor(x)] || k.villages.some((v) => Math.hypot(v.x - x, v.y - y) < NEAR * 1.3)) return false; let good = 0; for (let n = 0; n < 24; n++) { const a = n * 2.4, r = 1 + n / 3; if (inside(Math.floor(x + r * Math.cos(a)), Math.floor(y + r * Math.sin(a))) && k.land[Math.floor(y + r * Math.sin(a)) * W + Math.floor(x + r * Math.cos(a))] === LAND.meadow) good++; } return good >= 18; }
/** Best of some random tiles around the village for which score() gives a number. */
function search(k, v, reach, score, tries = 40) { let best = null, top = -1e9; for (let n = 0; n < tries; n++) { const a = k.rnd() * 6.283, r = 1.5 + k.rnd() * reach, x = Math.floor(v.x + r * Math.cos(a)), y = Math.floor(v.y + r * Math.sin(a)); if (!inside(x, y)) continue; const q = score(y * W + x, r); if (q !== null && q > top) { top = q; best = { x: x + 0.5, y: y + 0.5, i: y * W + x }; } } return best; }
function go(k, p, to, speed = 0.42, near = 0.5) {
  const d = Math.hypot(to.x - p.x, to.y - p.y); if (d < near) return true; p.walked++; const a = Math.atan2(to.y - p.y, to.x - p.x) + (p.around || 0);
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const x = p.x + Math.cos(a + turn) * Math.min(speed, d), y = p.y + Math.sin(a + turn) * Math.min(speed, d); if (!open(k, x, y) || k.fire[Math.floor(y) * W + Math.floor(x)]) continue; if (Math.abs(Math.cos(a + turn)) > 0.2) p.face = Math.cos(a + turn) < 0 ? -1 : 1; p.around = (p.around || 0) * 0.93 + (turn ? turn * 0.25 : 0); p.x = x; p.y = y; return false; }
  return false;
}
/** Somewhere in the village. Bigger villages need more room. */
const stroll = (k, v) => { const r = 6 + Math.sqrt(v.pop) * 2.2; return { x: v.x + (k.rnd() - 0.5) * r, y: v.y + (k.rnd() - 0.5) * r * 0.8 }; };
/** What does the village need most? Each job: { kind, x, y, i }. */
function choose(k, v, p) {
  const taken = (i) => k.people.some((q) => q !== p && q.job?.i === i), { built, land, tree, crop } = k;
  const ripe = search(k, v, NEAR, (i, r) => (built[i] === BUILT.field && crop[i] >= 0.98 ? -r : null), 60); if (ripe && !taken(ripe.i)) return { kind: 'harvest', ...ripe };
  if (v.fields < v.pop * 1.7) { const q = search(k, v, 5 + Math.sqrt(v.pop) * 1.6, (i, r) => (land[i] === LAND.meadow && !built[i] && !tree[i] && r > 2 ? -r + (built[i + 1] === BUILT.field || built[i - 1] === BUILT.field || built[i + W] === BUILT.field || built[i - W] === BUILT.field ? 5 : 0) : null)); if (q && !taken(q.i)) return { kind: 'till', ...q }; }
  if (v.pop > v.houses * HOUSE - 2 && v.wood >= 8) { const q = search(k, v, 3 + Math.sqrt(v.houses) * 2.2, (i, r) => (land[i] === LAND.meadow && !built[i] && !built[i + 1] && !built[i - 1] && !built[i + W] && !built[i - W] ? -r : null)); if (q && !taken(q.i)) { v.wood -= 8; return { kind: 'build', ...q }; } }
  if (v.wood < 30) { const q = search(k, v, NEAR + 7, (i, r) => (tree[i] > 90 ? -r : null), 70); if (q && !taken(q.i)) return { kind: 'chop', ...q }; const s = !q && search(k, v, NEAR, (i, r) => (land[i] === LAND.meadow && !built[i] && !tree[i] && r > 6 ? r : null)); if (s) return { kind: 'plant', ...s }; }
  return { kind: 'rest', ...stroll(k, v), i: -1 };
}
function work(k, v, p) {
  const j = p.job, i = j.i; p.job = null; p.busy = 0;
  if (j.kind === 'harvest' && k.built[i] === BUILT.field && k.crop[i] > 0.9) { k.crop[i] = 0; p.carry = 6; p.what = 'food'; } else if (j.kind === 'till' && !k.built[i] && k.land[i] === LAND.meadow) { k.built[i] = BUILT.field; k.crop[i] = 0.1; k.grass[i] = 0; k.tree[i] = 0; }
  else if (j.kind === 'plant' && !k.built[i] && k.land[i] === LAND.meadow) k.tree[i] = k.tree[i] || 30;
  else if (j.kind === 'build' && k.land[i] === LAND.meadow && !k.built[i]) { k.built[i] = BUILT.house; k.grass[i] = k.tree[i] = 0; } else if (j.kind === 'chop' && k.tree[i] > 90) { k.tree[i] = 0; p.carry = 4; p.what = 'wood'; k.chopped++; }
}
const HOW_LONG = { harvest: 8, till: 22, build: 60, chop: 26, plant: 14, rest: 30 };

export function peopleTick(k) {
  const { rnd, people, villages } = k; if (k.t % 20 === 0) survey(k);
  for (const p of people) {
    p.px = p.x; p.py = p.y; p.age++; p.food -= NEED; const v = p.home; if (p.food <= 0 || p.age > OLD * (0.8 + 0.4 * rnd()) || (k.fire[tile(p)] && rnd() < 0.2)) { p.dead = true; if (p.food <= 0) k.hungry = (k.hungry || 0) + 1; continue; }
    if (k.fire[tile(p)]) { go(k, p, { x: p.x + Math.cos(p.dir) * 4, y: p.y + Math.sin(p.dir) * 4 }, 0.7); continue; }
    if (!v) { seek(k, p); continue; }
    if (p.food < 5 && v.food >= 1) { if (go(k, p, v, 0.42, 2.2)) { const q = Math.min(5, v.food); v.food -= q; p.food += q; p.around = 0; } continue; }
    if (p.food < 3 && forage(k, p)) continue;
    if (p.age < ADULT) { if (!p.job) p.job = { kind: 'rest', ...stroll(k, v), i: -1 }; if (go(k, p, p.job, 0.5) || p.walked > 60) { p.job = null; p.walked = 0; } continue; }
    if (p.carry) { if (go(k, p, v, 0.42, 2.2) || p.walked > 260) { v[p.what] = Math.min(p.what === 'food' ? 20 + v.pop * 9 : 60, v[p.what] + p.carry); p.carry = 0; p.walked = 0; p.around = 0; } continue; }
    if (!p.job) { p.job = choose(k, v, p); p.walked = 0; p.busy = HOW_LONG[p.job.kind]; }
    if (go(k, p, p.job)) { if (--p.busy <= 0) work(k, v, p); } else if (p.walked > 200) { if (p.job.kind === 'build') v.wood += 8; p.job = null; }
  }
  for (const v of villages) {
    if (k.t % 30 === 0 && v.pop > 1 && v.pop < v.houses * HOUSE + 4 && v.food > v.pop * 1.1 && rnd() < 0.75) { v.food -= 2; if (addPerson(k, v.x, v.y, { age: 0, food: 6, home: v })) { v.pop++; k.babies = (k.babies || 0) + 1; } }
    if (k.t % 200 === 0 && v.pop >= 26 && v.food > v.pop * 2 && k.people.length < MOST * 0.9) { const at = place(k, v); if (at) { const group = people.filter((p) => p.home === v && p.age > ADULT && p.age < OLD * 0.5).slice(0, 6); for (const p of group) { p.home = null; p.goal = at; p.color = v.color; p.job = null; p.carry = 0; p.food = Math.min(10, p.food + 5); p.walked = 0; } v.food -= 15; } }
  }
  if (people.some((p) => p.dead)) { for (const p of people) if (p.dead && p.job?.kind === 'build' && p.home) p.home.wood += 8; k.people = people.filter((p) => !p.dead); }
}
/** Somewhere new for settlers, not too far away. */
function place(k, v) { for (let n = 0; n < 60; n++) { const a = k.rnd() * 6.283, r = NEAR * 1.4 + k.rnd() * 34, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r; if (fine(k, x, y)) { let dry = true; for (let q = 0.1; q < 1; q += 0.1) if (!open(k, v.x + (x - v.x) * q, v.y + (y - v.y) * q)) dry = false; if (dry) return { x, y }; } } return null; }
/** Without a home: go to the goal, join a village, or found one. */
function seek(k, p) {
  const v = k.villages.find((q) => dist(q, p) < NEAR * 0.8); if (v && !p.goal) { p.home = v; v.pop++; return; }
  if (p.goal) { if (go(k, p, p.goal) || p.walked > 420) { p.goal = null; p.walked = 0; } return; }
  if (p.food < 4 && forage(k, p)) return; if (fine(k, p.x, p.y)) { p.home = found(k, p); p.home.pop = 1; return; }
  if (k.rnd() < 0.06) p.dir += (k.rnd() - 0.5) * 3; go(k, p, { x: p.x + Math.cos(p.dir) * 3, y: p.y + Math.sin(p.dir) * 3 }); if (p.x === p.px && p.y === p.py) p.dir += 2;
}
/** Hungry and nothing in the store: hunt a rabbit, or pick berries under trees. */
function forage(k, p) {
  let best = null, d = 9; for (const r of k.rabbits) { const q = dist(r, p); if (q < d) { d = q; best = r; } }
  if (best) { go(k, p, best, 0.72); if (dist(best, p) < 0.9 && k.rnd() < 0.5) { best.food = -9; best.x = p.x; p.food = Math.min(10, p.food + 5); k.hunted = (k.hunted || 0) + 1; k.rabbits = k.rabbits.filter((r) => r !== best); } return true; }
  const i = tile(p); if (k.tree[i] > 90 && k.rnd() < 0.05) { p.food += 2; return true; } const t = search(k, p, 12, (j, r) => (k.tree[j] > 90 ? -r : null), 20); if (t) { go(k, p, t); return true; } return false;
}
/** Count what every village has. One without people falls into ruin. */
function survey(k) {
  for (const v of k.villages) { v.houses = v.fields = v.pop = 0; } for (const p of k.people) if (p.home) p.home.pop++;
  for (let i = 0; i < k.built.length; i++) if (k.built[i]) { const at = { x: i % W, y: Math.floor(i / W) }; let v = null, d = NEAR + 9; for (const q of k.villages) { const e = dist(q, at); if (e < d) { d = e; v = q; } } if (!v) { if (k.rnd() < 0.05) k.built[i] = 0; continue; } if (k.built[i] === BUILT.house) v.houses++; else if (k.built[i] === BUILT.field) v.fields++; }
  const gone = k.villages.filter((v) => !v.pop && k.t - v.since > 60); if (gone.length) { k.villages = k.villages.filter((v) => !gone.includes(v)); for (const v of gone) k.built[tile(v)] = 0; }
}
