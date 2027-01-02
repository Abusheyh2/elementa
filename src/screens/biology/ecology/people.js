// People: they gather, hunt, fish, farm, mine, smelt, build, trade and found villages. Pure, no DOM. They live faster than we do, so that you can watch a village grow.
import { LAND, BUILT, ORE, open, inside, tile, ores } from './land.js';
import { ERAS, RECIPES, newNation, nationsTick, soldierTick, wanted, recipe, project, pact, foes } from './nations.js';

const OLD = 9000, ADULT = 500, NEED = 0.02, NEAR = 15;      // ticks of life, food per tick, how far a village reaches
const SOUNDS = [['Al', 'Bro', 'Cor', 'Da', 'El', 'Fen', 'Ha', 'Kel', 'Lo', 'Mar', 'Nor', 'Os', 'Ri', 'Sil', 'Tor', 'Ve'], ['ber', 'da', 'len', 'mi', 'na', 'ro', 'ri', 'ten', 'va', ''], ['bach', 'dale', 'ford', 'heim', 'moor', 'stead', 'ton', 'wick', 'ya', 'mere']];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), free = (k, i) => k.claim[i] <= k.t, era = (v) => ERAS[v.nation.era];
/** How many people fit into the world: everybody thinks, and that takes time. */
export const most = (k) => (k.W > 128 ? 560 : 320);

/** Set a person free. They look for a good place and found a village, or join one nearby. */
export function addPerson(k, x, y, o = {}) {
  if (k.people.length >= most(k) || !open(k, x, y)) return null;
  const p = { x, y, px: x, py: y, dir: k.rnd() * 6.283, face: 1, food: 8, age: ADULT + k.rnd() * 2500, home: null, job: null, carry: 0, busy: 0, walked: 0, look: Math.floor(k.rnd() * 4), soldier: false, hp: 10, dead: false, ...o }; k.people.push(p); return p;
}
function found(k, p) { const pick = (a) => a[Math.floor(k.rnd() * a.length)], nation = p.nation && k.nations.includes(p.nation) ? p.nation : newNation(k, (k.sounds = SOUNDS)), v = { id: (k.nextVillage = (k.nextVillage || 0) + 1), name: SOUNDS.map(pick).join(''), nation, x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5, food: 14, wood: 10, houses: 0, fields: 0, pop: 0, has: {}, since: k.t }; k.villages.push(v); const i = tile(k, v); k.built[i] = BUILT.fireplace; k.owner[i] = v.id & 255; k.tree[i] = k.grass[i] = 0; return v; }
/** A place for a village: meadow all around, and no other village too close. */
function fine(k, x, y) { const a = Math.floor(x), b = Math.floor(y), i = b * k.W + a; if (!inside(k, a, b) || k.land[i] !== LAND.meadow || k.fire[i] || k.villages.some((v) => Math.hypot(v.x - x, v.y - y) < NEAR * 1.3)) return false; let good = 0; for (let n = 0; n < 24; n++) { const q = n * 2.4, r = 1 + n / 3, c = Math.floor(x + r * Math.cos(q)), d = Math.floor(y + r * Math.sin(q)); if (inside(k, c, d) && k.land[d * k.W + c] === LAND.meadow) good++; } return good >= 18; }
/** Best of some random tiles around the village for which score() gives a number. */
function search(k, v, reach, score, tries = 40) { let best = null, top = -1e9; for (let n = 0; n < tries; n++) { const a = k.rnd() * 6.283, r = 1.5 + k.rnd() * reach, x = Math.floor(v.x + r * Math.cos(a)), y = Math.floor(v.y + r * Math.sin(a)); if (!inside(k, x, y)) continue; const q = score(y * k.W + x, r); if (q !== null && q > top) { top = q; best = { x: x + 0.5, y: y + 0.5, i: y * k.W + x }; } } return best; }
function go(k, p, to, speed = 0.42, near = 0.5) {
  const d = Math.hypot(to.x - p.x, to.y - p.y); if (d < near) return true; p.walked++; const a = Math.atan2(to.y - p.y, to.x - p.x) + (p.around || 0), here = tile(k, p); if (k.path[here] > 60) speed *= 1.25;      // roads grow where many people walk, and they are faster
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const x = p.x + Math.cos(a + turn) * Math.min(speed, d), y = p.y + Math.sin(a + turn) * Math.min(speed, d); if (!open(k, x, y) || k.fire[Math.floor(y) * k.W + Math.floor(x)]) continue; if (Math.abs(Math.cos(a + turn)) > 0.2) p.face = Math.cos(a + turn) < 0 ? -1 : 1; p.around = (p.around || 0) * 0.93 + (turn ? turn * 0.25 : 0); p.x = x; p.y = y; if (!k.built[here] && k.path[here] < 240) { k.path[here] += 4; if (p.home) k.owner[here] = p.home.id & 255; } return false; }
  return false;
}
/** Somewhere in the village. Bigger villages need more room. */
const stroll = (k, v) => { const r = 6 + Math.sqrt(v.pop) * 2.2; return { x: v.x + (k.rnd() - 0.5) * r, y: v.y + (k.rnd() - 0.5) * r * 0.8 }; };
/** The nearest tile with this ore that is not too far away. */
function vein(k, v, what) { if (what === 'stone' || what === 'sand') return search(k, v, 34, (i, r) => (k.land[i] === LAND[what === 'stone' ? 'rock' : 'sand'] && !k.ore[i] && free(k, i) ? -r : null), 70); let best = null, d = 62; for (const i of ores(k)[what] || []) { if (!free(k, i)) continue; const at = { x: i % k.W + 0.5, y: Math.floor(i / k.W) + 0.5, i }, q = dist(at, v); if (q < d) { d = q; best = at; } } return best; }
/** An animal to hunt, or a fish near the shore. They spare a kind of which only a few are left. */
function game(k, v, p) { let best = null, d = 26; const look = (a, far = 0) => { if (a.dead || a.home) return; const q = dist(a, p) + far; if (q < d && dist(a, v) < 34) { d = q; best = a; } }; for (const a of k.animals) { if (a.kind === 'fish') { if (shore(k, a)) look(a, 2); } else if (a.kind !== 'bird' && a.kind !== 'wolf' && (a.kind !== 'bear' || v.nation.era > 0) && k.zoo[a.kind] > 14) look(a, a.kind === 'bear' ? 9 : 0); } if (!best) for (const r of k.rabbits) look(r, 4); return best; }
const shore = (k, a) => { for (let n = 0; n < 8; n++) if (open(k, a.x + 2.5 * Math.cos(n * 0.785), a.y + 2.5 * Math.sin(n * 0.785))) return true; return false; };
/** What does the village need most? Each job: { kind, x, y, i }. */
function choose(k, v, p) {
  const { built, land, tree, crop, W, rnd } = k, n = v.nation, e = era(v), job = (kind, q, o) => { if (q.i >= 0) k.claim[q.i] = k.t + 260; return { kind, ...q, ...o }; };
  const ripe = search(k, v, NEAR, (i, r) => (built[i] === BUILT.field && crop[i] >= 0.98 && free(k, i) ? -r : null), 60); if (ripe) return job('harvest', ripe);
  if (v.food < v.pop * 1.5 && rnd() < 0.3) { const a = game(k, v, p); if (a) return { kind: a.kind === 'fish' ? 'fish' : 'hunt', prey: a, x: a.x, y: a.y, i: -1 }; }
  if (v.fields < v.pop * 1.7 / e.yield ** 0.7) { const q = search(k, v, 5 + Math.sqrt(v.pop) * 1.6, (i, r) => (land[i] === LAND.meadow && !built[i] && !tree[i] && r > 2 && free(k, i) ? -r + (built[i + 1] === BUILT.field || built[i - 1] === BUILT.field || built[i + W] === BUILT.field || built[i - W] === BUILT.field ? 5 : 0) : null)); if (q) return job('till', q); }
  const empty = (i) => { for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) { const q = built[i + b * W + a]; if (q && q !== BUILT.field) return false; } return true; }, lot = (reach) => search(k, v, reach, (i, r) => (land[i] === LAND.meadow && built[i] !== BUILT.field && empty(i) && free(k, i) ? -r : null));
  if (v.pop > v.houses * e.house - 2 && v.wood >= 8) { const q = lot(4 + Math.sqrt(v.houses) * 2.6); if (q) { v.wood -= 8; return job('build', q, { what: BUILT.house, wood: 8 }); } }
  const plan = k.t > (v.plan || 0) && project(v); if (plan) { const q = lot(6 + Math.sqrt(v.houses) * 2.4); if (q) { v.plan = k.t + 260; v.wood -= plan[1]; n.stock.stone = (n.stock.stone || 0) - plan[2]; return job('build', q, { what: plan[0], wood: plan[1], stone: plan[2] }); } }
  const ownWood = v.wood < 30 && rnd() < 0.6; if (ownWood) { const q = search(k, v, NEAR + 7, (i, r) => (tree[i] > 90 && free(k, i) ? -r : null), 70); if (q) return job('chop', q); const s = search(k, v, NEAR, (i, r) => (land[i] === LAND.meadow && !built[i] && !tree[i] && r > 6 ? r : null)); if (s) return job('plant', s); }
  const make = v.smelter !== undefined && v.wood >= 2 && rnd() < 0.5 && recipe(n); if (make) { const r = RECIPES[make]; for (const m in r[1]) n.stock[m] -= r[1][m]; v.wood--; return { kind: 'smelt', x: v.smelter % W + 0.5, y: Math.floor(v.smelter / W) + 1.5, i: -1, what: make, n }; }
  if (v.pop >= 8) for (const what of wanted(n)) { if (rnd() < 0.25) continue; const q = vein(k, v, what); if (q) return job('mine', q, { what }); }
  if (v.pop >= 10 && (v.flock || 0) < v.pop / 5 && rnd() < 0.3) { const a = k.animals.find((q) => q.kind === 'sheep' && !q.home && dist(q, v) < 30); if (a) return { kind: 'tame', prey: a, x: a.x, y: a.y, i: -1 }; }
  if (rnd() < 0.16 && n.laws.strangers === 'in') { const w = k.villages.filter((q) => q.nation !== n && q.nation.laws.strangers === 'in' && !pact(k, n, q.nation).war && dist(q, v) < 75 && q.pop > 3); if (w.length) { const to = w[Math.floor(rnd() * w.length)]; return { kind: 'trade', to, x: to.x, y: to.y, i: -1 }; } }
  return { kind: 'rest', ...stroll(k, v), i: -1 };
}
/** Both give what they have plenty of, and both learn. */
function trade(k, v, w) {
  const a = v.nation, b = w.nation; if (a === b) return; const p = pact(k, a, b), give = (x, y) => { for (const m of ['copper', 'tin', 'ore', 'coal', 'sand', 'stone', 'bronze', 'iron', 'steel']) if ((x.stock[m] || 0) > (y.stock[m] || 0) + 5) { const q = Math.min(4, x.stock[m] / 3); x.stock[m] -= q; y.stock[m] = (y.stock[m] || 0) + q; } };
  give(a, b); give(b, a); const top = Math.max(a.know, b.know); a.know += (top - a.know) * 0.05 + 0.15; b.know += (top - b.know) * 0.05 + 0.15; p.v = Math.min(100, p.v + 4); a.traded++; b.traded++; k.trades = (k.trades || 0) + 1;
}
function work(k, v, p) {
  const j = p.job, i = j.i, n = v.nation, bring = (what, q) => { p.carry = q; p.what = what; }; p.job = null; p.busy = 0; if (i >= 0) k.claim[i] = 0;
  if (j.kind === 'harvest' && k.built[i] === BUILT.field && k.crop[i] > 0.9) { k.crop[i] = 0; bring('food', 6 * era(v).yield * (v.has[BUILT.mill] ? 1.2 : 1)); } else if (j.kind === 'till' && !k.built[i] && k.land[i] === LAND.meadow) { k.built[i] = BUILT.field; k.owner[i] = v.id & 255; k.crop[i] = 0.1; k.grass[i] = k.tree[i] = k.path[i] = 0; }
  else if (j.kind === 'plant' && !k.built[i] && k.land[i] === LAND.meadow) k.tree[i] = k.tree[i] || 30;
  else if (j.kind === 'build') { if (k.land[i] === LAND.meadow && (!k.built[i] || k.built[i] === BUILT.field)) { k.built[i] = j.what; k.owner[i] = v.id & 255; k.grass[i] = k.tree[i] = k.crop[i] = k.path[i] = 0; if (j.what === BUILT.smelter) v.smelter = i; v.has[j.what] = (v.has[j.what] || 0) + 1; } else back(v, j); } else if (j.kind === 'chop' && k.tree[i] > 90) { k.tree[i] = n.laws.forest === 'plant' ? 1 : 0; bring('wood', n.era > 0 ? 6 : 4); k.chopped++; }
  else if (j.kind === 'mine') { if (ORE[k.ore[i]] === j.what) { if (--k.rich[i] <= 0) { k.ore[i] = 0; k.ores = null; } bring(j.what, n.era > 1 ? 4 : 3); } else if (j.what === 'stone' || j.what === 'sand') bring(j.what, 4); }
  else if (j.kind === 'smelt') { n.stock[j.what] = (n.stock[j.what] || 0) + RECIPES[j.what][2]; n.made++; k.smelted = (k.smelted || 0) + 1; }
  else if (j.kind === 'trade' && j.to.pop) { trade(k, v, j.to); p.back = true; }
}
/** A building that was not finished: the village gets its wood and stone back. */
const back = (v, j) => { if (j.kind === 'build') { v.wood += j.wood || 0; if (j.stone) v.nation.stock.stone += j.stone; } else if (j.kind === 'smelt') { const r = RECIPES[j.what]; for (const m in r[1]) j.n.stock[m] += r[1][m]; } };
const HOW_LONG = { harvest: 8, till: 22, build: 60, chop: 26, plant: 14, rest: 30, mine: 30, smelt: 50, trade: 20 };
/** Follow an animal until it is caught. */
function chase(k, v, p) {
  const j = p.job, a = j.prey, fish = j.kind === 'fish', reach = j.kind === 'tame' ? 1.3 : fish ? 3.5 : Math.max(1.4, ERAS[v.nation.era].reach); if (a.dead || p.walked > 150 || (j.kind === 'tame' && a.home)) { p.job = null; p.walked = 0; return; } if (dist(a, p) > reach) { go(k, p, a, 0.66); return; } p.walked++; if (k.rnd() > (fish ? 0.07 : 0.12)) return;
  p.job = null; p.walked = 0; if (j.kind === 'tame') { a.home = v; v.flock = (v.flock || 0) + 1; k.herded = (k.herded || 0) + 1; return; } a.dead = true; a.food = -9; k.hunted = (k.hunted || 0) + 1; if (!a.kind) { k.rabbits = k.rabbits.filter((r) => r !== a); } p.carry = a.kind ? { deer: 8, sheep: 7, bear: 12, fish: 4 }[a.kind] : 4; p.what = 'food';
}

export function peopleTick(k) {
  const { rnd, people, villages } = k; if (k.t % 20 === 0) { survey(k); nationsTick(k); } if (k.shots.length) k.shots = k.shots.filter((s) => k.t - s.t < 3);
  for (const p of people) {
    if (p.dead) continue; p.px = p.x; p.py = p.y; p.age++; p.food -= NEED; const v = p.home, here = tile(k, p); if (p.food <= 0 || p.age > OLD * (0.8 + 0.4 * rnd()) || (k.fire[here] && rnd() < 0.2)) { p.dead = true; if (p.food <= 0) k.hungry = (k.hungry || 0) + 1; continue; }
    if (k.fire[here]) { go(k, p, { x: p.x + Math.cos(p.dir) * 4, y: p.y + Math.sin(p.dir) * 4 }, 0.7); continue; }
    if (!v) { seek(k, p); continue; }
    if (p.food < (p.foe || p.goalTown ? 2.5 : 5) && v.food >= 1 && (v.nation.laws.food === 'share' || p.age > ADULT || v.food > v.pop * 0.3 || p.food < 2)) { if (go(k, p, v, 0.42, 2.2)) { const q = Math.min(5, v.food); v.food -= q; p.food += q; p.around = 0; } continue; }
    if (p.food < 3 && forage(k, p)) continue;
    if (p.soldier && soldierTick(k, p, go)) { p.walked = 0; continue; }
    if (p.age < ADULT || p.soldier) { if (!p.job) { p.job = { kind: 'rest', ...stroll(k, v), i: -1 }; if (p.soldier) { p.job.x = v.x + (p.job.x - v.x) * 1.6; p.job.y = v.y + (p.job.y - v.y) * 1.6; } } if (go(k, p, p.job, p.soldier ? 0.3 : 0.5) || p.walked > 60) { p.job = null; p.walked = 0; } continue; }
    if (p.carry) { if (go(k, p, v, 0.42, 2.2) || p.walked > 420) { if (p.what === 'food') v.food = Math.min(20 + v.pop * 9, v.food + p.carry); else if (p.what === 'wood') v.wood = Math.min(60, v.wood + p.carry); else v.nation.stock[p.what] = Math.min(99, (v.nation.stock[p.what] || 0) + p.carry); p.carry = 0; p.walked = 0; p.around = 0; } continue; }
    if (p.back) { if (go(k, p, v, 0.55, 4) || p.walked > 500) { p.back = false; p.walked = 0; } continue; }
    if (!p.job) { p.job = choose(k, v, p); p.walked = 0; p.busy = (HOW_LONG[p.job.kind] || 0) * (v.nation.laws.food === 'work' ? 0.85 : 1); }
    if (p.job.prey) { chase(k, v, p); continue; }
    if (go(k, p, p.job, p.job.kind === 'trade' ? 0.55 : 0.42, p.job.kind === 'trade' ? 3 : 0.5)) { if (--p.busy <= 0) work(k, v, p); } else if (p.walked > (p.job.kind === 'rest' ? 200 : 360)) { back(v, p.job); if (p.job.i >= 0) k.claim[p.job.i] = k.t + 3000; p.job = null; }      // could not get there: nobody tries that place for a while
  }
  for (const v of villages) {
    const e = era(v), sure = v.nation.laws.food === 'share' ? 1.1 : 1.4;
    if (k.t % 30 === 0 && v.pop > 1 && v.pop < v.houses * e.house + 4 && v.food > v.pop * sure && rnd() < 0.75) { v.food -= 2; if (addPerson(k, v.x, v.y, { age: 0, food: 6, home: v })) { v.pop++; k.babies = (k.babies || 0) + 1; } }
    if (k.t % 200 === 0 && v.pop >= 26 && v.food > v.pop * 2 && people.length < most(k) * 0.9 && !foes(k, v.nation).length) { const at = place(k, v); if (at) { const group = people.filter((p) => p.home === v && !p.soldier && p.age > ADULT && p.age < OLD * 0.5).slice(0, 6); for (const p of group) { if (p.job) back(v, p.job); p.home = null; p.goal = at; p.nation = v.nation; p.job = null; p.carry = 0; p.back = false; p.food = Math.min(10, p.food + 5); p.walked = 0; } v.food -= 15; } }
  }
  if (people.some((p) => p.dead)) { for (const p of people) if (p.dead && p.job && p.home) back(p.home, p.job); k.people = k.people.filter((p) => !p.dead); }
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
  const i = tile(k, p); if (k.tree[i] > 90 && k.rnd() < 0.05) { p.food += 2; return true; } const t = search(k, p, 12, (j, r) => (k.tree[j] > 90 ? -r : null), 20); if (t) { go(k, p, t); return true; } return false;
}
/** Count what every village has. One without people falls into ruin. */
function survey(k) {
  for (const v of k.villages) { v.houses = v.fields = v.pop = v.flock = 0; v.has = {}; v.smelter = undefined; if (v.siege) v.siege = Math.max(0, v.siege - 8); } for (const p of k.people) if (p.home) p.home.pop++; for (const a of k.animals) if (a.home && a.kind === 'sheep') a.home.flock++;
  for (let i = 0; i < k.built.length; i++) if (k.built[i]) { const at = { x: i % k.W, y: Math.floor(i / k.W) }; let v = null, d = NEAR + 9; for (const q of k.villages) { const e = dist(q, at); if (e < d) { d = e; v = q; } } if (!v) { if (k.rnd() < 0.05) k.built[i] = 0; continue; } const b = k.built[i]; k.owner[i] = v.id & 255; if (b === BUILT.house) v.houses++; else if (b === BUILT.field) v.fields++; else { v.has[b] = (v.has[b] || 0) + 1; if (b === BUILT.smelter) v.smelter = i; } }
  const gone = k.villages.filter((v) => !v.pop && k.t - v.since > 60); if (gone.length) { k.villages = k.villages.filter((v) => !gone.includes(v)); for (const v of gone) k.built[tile(k, v)] = 0; }
  k.eraAt = (i) => k.villages.find((v) => (v.id & 255) === k.owner[i])?.nation.era ?? 0;
}
