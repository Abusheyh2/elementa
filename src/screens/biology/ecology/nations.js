// Societies: their character, laws, ores and metals, eras, trade, friendship and war. Pure, no DOM.
import { BUILT, open, tell, tile } from './land.js';

/** know: what they must have learned. need: metals and goods they must have made. house: people per house. yield: what a field gives. force: strength of a soldier, reach: how far a weapon goes. */
export const ERAS = [
  { name: 'Stone Age', know: 0, need: {}, house: 4, yield: 1, force: 1, reach: 1.3, text: 'Tools of stone and wood' },
  { name: 'Bronze Age', know: 30, need: { bronze: 8 }, house: 4, yield: 1.15, force: 1.5, reach: 1.3, text: 'Bronze is copper with some tin. It is harder than both' },
  { name: 'Iron Age', know: 90, need: { iron: 12 }, house: 5, yield: 1.35, force: 2, reach: 3, text: 'Iron needs a hotter fire, but its ore is found almost everywhere' },
  { name: 'Middle Ages', know: 190, need: { iron: 16, stone: 30 }, house: 6, yield: 1.7, force: 2.6, reach: 4.5, text: 'Mills, stone walls and paved roads' },
  { name: 'Industrial Age', know: 340, need: { steel: 14, coal: 8 }, house: 8, yield: 2.1, force: 4, reach: 6, text: 'Steam engines burn coal, and steel gets cheap' },
  { name: 'Electric Age', know: 540, need: { copper: 16, steel: 10 }, house: 11, yield: 2.6, force: 5, reach: 7, text: 'Copper wires bring power to every house' },
  { name: 'Information Age', know: 780, need: { chips: 8, copper: 8 }, house: 16, yield: 3, force: 6, reach: 8, text: 'Chips made from sand, radio masts and satellites' },
];
/** What a smelter can make: [era, what goes in, what comes out, amount, name]. 'ore' is iron ore; wood stands for charcoal. */
export const RECIPES = { bronze: [0, { copper: 3, tin: 1 }, 4], iron: [1, { ore: 3 }, 3], steel: [3, { iron: 2, coal: 2 }, 2], chips: [5, { sand: 2, coal: 1 }, 1] };
export const GOODS = { stone: 'Stone', copper: 'Copper', tin: 'Tin', ore: 'Iron ore', coal: 'Coal', sand: 'Sand', bronze: 'Bronze', iron: 'Iron', steel: 'Steel', chips: 'Chips' };
/** Character: calm = how much they like their neighbors, fights = whether they start wars. */
export const TEMPERS = [{ id: 'peaceful', name: 'Peaceful', calm: 0.5, fights: false }, { id: 'trading', name: 'Trading', calm: 0.3, fights: false }, { id: 'proud', name: 'Proud', calm: -0.5, fights: true }, { id: 'warlike', name: 'Warlike', calm: -1, fights: true }];
export const LAWS = {
  army: { none: 'No army', some: 'Volunteers guard the villages', all: 'Everybody can be called to the army' },
  strangers: { in: 'Strangers are welcome', out: 'Strangers must stay out' },
  forest: { plant: 'For every tree cut, a new one is planted', take: 'Take as many trees as you need' },
  food: { share: 'Food is shared, children first', work: 'Who works, eats first' },
};
const DRAFT = { none: 0, some: 0.1, all: 0.2 }, COLORS = ['#4f8ff0', '#e8505b', '#f0c040', '#4fc07a', '#a86be0', '#f08a3c', '#50c8d8', '#e878b8', '#c8d05a', '#b0785a'];
export const key = (a, b) => (a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`);
/** How two societies stand to each other: { v: -100 hate to 100 friendship, war: false or the tick it began, calm: no new war before this tick }. */
export const pact = (k, a, b) => (k.pacts[key(a, b)] ||= { v: 0, war: false, calm: 0 });
export const foes = (k, n) => k.nations.filter((m) => m !== n && k.pacts[key(n, m)]?.war);
export const news = (k, text, mood = '') => { k.news.push({ t: k.t, text, mood }); if (k.news.length > 40) k.news.shift(); };
const count = (n, m) => n.stock[m] || 0, villages = (k, n) => k.villages.filter((v) => v.nation === n);

export function newNation(k, sounds) {
  const { rnd } = k, pick = (a) => a[Math.floor(rnd() * a.length)], q = rnd(), temper = q < 0.32 ? 0 : q < 0.56 ? 1 : q < 0.78 ? 2 : 3, id = (k.nextNation = (k.nextNation || 0) + 1);
  let name; do name = pick(sounds[0]) + pick(sounds[1]) + pick(['ia', 'land', 'or', 'ara', 'um']); while (k.nations.some((n) => n.name === name));
  const n = { id, name, color: COLORS[(id - 1) % COLORS.length], temper, era: 0, know: 0, stock: {}, since: k.t, pop: 0, soldiers: 0, won: 0, lostWars: 0, traded: 0, made: 0,
    laws: { army: temper === 0 ? (rnd() < 0.8 ? 'none' : 'some') : temper === 3 ? 'all' : rnd() < 0.7 ? 'some' : 'all', strangers: rnd() < [0.95, 1, 0.5, 0.3][temper] ? 'in' : 'out', forest: rnd() < [0.8, 0.5, 0.4, 0.2][temper] ? 'plant' : 'take', food: rnd() < [0.9, 0.6, 0.4, 0.3][temper] ? 'share' : 'work' } };
  k.nations.push(n); return n;
}
/** The hand of the player: mood 1 calms everybody in the circle, -1 makes them angry. */
export function mood(k, x, y, r, sign) {
  const hit = new Set(k.villages.filter((v) => Math.hypot(v.x - x, v.y - y) < r + 3).map((v) => v.nation)); for (const n of hit) { n.temper = Math.max(0, Math.min(3, n.temper - sign)); if (sign < 0 && n.laws.army === 'none') n.laws.army = 'some';
    for (const m of k.nations) if (m !== n) { const p = pact(k, n, m); p.v = Math.max(-100, Math.min(100, p.v + sign * 45)); if (sign > 0 && p.war) { endWar(k, n, m, 'They make peace'); k.calmed = (k.calmed || 0) + 1; } if (sign < 0) p.calm = Math.min(p.calm, k.t + 100); } } return hit.size;
}
/** The player gives them an idea. */
export function inspire(k, x, y, r) { const hit = new Set(k.villages.filter((v) => Math.hypot(v.x - x, v.y - y) < r + 3).map((v) => v.nation)); for (const n of hit) n.know += 8 + n.know * 0.06; return hit.size; }

/** Raw materials that a society is looking for, the most urgent first. */
export function wanted(n) {
  const need = ERAS[n.era + 1]?.need || { chips: 8 }, out = [];
  for (const m in need) { if (count(n, m) >= need[m]) continue; const make = (x, c) => { const r = RECIPES[x]; if (!r || r[0] > n.era) { if (!out.includes(x)) out.push(x); return; } for (const q in r[1]) if (count(n, q) < r[1][q] * 2) make(q, r[1][q] * 2); }; make(m, need[m]); }
  if (count(n, 'stone') < 14) out.push('stone'); return out;
}
/** What the smelter can make right now and what it is needed for, or null. */
export function recipe(n) { const need = ERAS[n.era + 1]?.need || { chips: 20 }, go = (m, deep) => { const r = RECIPES[m]; if (!r || r[0] > n.era || deep > 3) return null; for (const q in r[1]) if (count(n, q) < r[1][q]) return go(q, deep + 1); return m; }; for (const m in need) if (count(n, m) < need[m]) { const x = go(m, 0); if (x) return x; } return null; }
/** The next building of a village beside houses and fields: [kind, wood, stone] or null. */
export function project(v) {
  const n = v.nation, b = v.has || {}, e = n.era; if (v.pop >= 8 && !b[BUILT.smelter] && v.wood >= 10) return [BUILT.smelter, 10, 0]; if (count(n, 'stone') < 8 || v.wood < 8) return null;
  if (e >= 3 && !b[BUILT.mill]) return [BUILT.mill, 8, 8]; if (n.laws.army !== 'none' && v.pop >= 14 && e >= 1 && !b[BUILT.tower]) return [BUILT.tower, 6, 8]; if (e >= 4 && !b[BUILT.factory] && v.pop >= 12) return [BUILT.factory, 8, 8]; if (e >= 5 && !b[BUILT.plant] && v.pop >= 12) return [BUILT.plant, 8, 8]; if (e >= 6 && !b[BUILT.mast]) return [BUILT.mast, 4, 4]; return null;
}

function startWar(k, a, b) { const p = pact(k, a, b); if (p.war) return; p.war = k.t; p.v = -100; p.by = a.id; p.start = [a.soldiers, b.soldiers]; k.wars = (k.wars || 0) + 1; news(k, `War: ${a.name} attacks ${b.name}`, 'bad'); const v = villages(k, b)[0]; if (v) tell(k, 'war', v.x, v.y); }
export function endWar(k, a, b, why) { const p = pact(k, a, b); if (!p.war) return; p.war = false; p.v = Math.max(p.v, -20); p.calm = k.t + 1800; news(k, `Peace between ${a.name} and ${b.name}. ${why}.`, 'good'); }
/** Can they walk to each other, and are they close? */
function contact(k, a, b) { let best = 1e9; const A = villages(k, a), B = villages(k, b); for (const v of A) for (const w of B) { const d = Math.hypot(v.x - w.x, v.y - w.y); if (d >= best || d > 75) continue; let dry = true; for (let q = 0, n = Math.ceil(d); q <= n && dry; q++) if (!open(k, v.x + (w.x - v.x) * q / n, v.y + (w.y - v.y) * q / n)) dry = false; if (dry) best = d; } return best; }

/** Every 20 ticks: count, learn, reach a new era, call up soldiers, and decide about the neighbors. */
export function nationsTick(k) {
  const { rnd } = k; for (const n of k.nations) { n.pop = n.soldiers = n.towns = n.food = n.houses = n.grown = 0; } for (const v of k.villages) { const n = v.nation; n.towns++; n.food += v.food; n.houses += v.houses; }
  for (const p of k.people) if (p.home) { const n = p.home.nation; n.pop++; if (p.age > 500) n.grown++; if (p.soldier) n.soldiers++; }
  const gone = k.nations.filter((n) => !n.towns && k.t - n.since > 100); if (gone.length) { for (const n of gone) { news(k, `${n.name} is no more`, 'bad'); for (const m of k.nations) delete k.pacts[key(n, m)]; } k.nations = k.nations.filter((n) => !gone.includes(n)); }
  const masts = k.nations.filter((n) => villages(k, n).some((v) => v.has?.[BUILT.mast]));
  for (const n of k.nations) {
    const next = ERAS[n.era + 1]; n.know += 0.036 * Math.sqrt(n.pop) * (1 + 0.62 * n.era) * (n.laws.strangers === 'in' ? 1.1 : 1); if (next) n.know = Math.min(n.know, next.know);
    if (next && n.know >= next.know && Object.keys(next.need).every((m) => count(n, m) >= next.need[m])) { for (const m in next.need) n.stock[m] -= next.need[m]; n.era++; k.top = Math.max(k.top || 0, n.era); news(k, `${n.name} reaches the ${next.name}`, 'good'); const v = villages(k, n)[0]; if (v) tell(k, 'era', v.x, v.y); }
    const war = foes(k, n).length, want = n.pop < 8 ? 0 : Math.floor(n.grown * Math.min(0.35, (war ? Math.max(0.08, DRAFT[n.laws.army] * 1.7) : DRAFT[n.laws.army]))); let diff = want - n.soldiers;
    if (diff > 0) for (const p of k.people) { if (!diff) break; if (!p.soldier && p.home?.nation === n && p.age > 500 && p.age < 6500 && !p.carry && rnd() < 0.3) { p.soldier = true; p.hp = 10; p.job = null; diff--; } } else if (diff < -1 && !war) for (const p of k.people) { if (!diff) break; if (p.soldier && p.home?.nation === n && p.hp >= 10) { p.soldier = false; diff++; } }
  }
  if (k.t % 100 === 0) for (const n of [...k.nations]) if (n.towns > 4 && rnd() < 0.025 * (n.towns - 4) * (foes(k, n).length ? 2 : 1)) {      // a big empire is hard to hold together
    const all = villages(k, n), first = all[0], far = all.slice(1).sort((a, b) => Math.hypot(b.x - first.x, b.y - first.y) - Math.hypot(a.x - first.x, a.y - first.y)), v = far[0]; if (v.pop < 8) continue; const m = newNation(k, k.sounds), mine = far.filter((w) => w === v || Math.hypot(w.x - v.x, w.y - v.y) < 30).slice(0, 3); Object.assign(m, { era: n.era, know: n.know }); for (const g in n.stock) { m.stock[g] = n.stock[g] / 3; n.stock[g] -= m.stock[g]; }
    for (const w of mine) w.nation = m; for (const p of k.people) if (p.soldier && mine.includes(p.home)) p.soldier = false; const p = pact(k, n, m); p.v = -25; p.calm = k.t + 1200; k.split = (k.split || 0) + 1; news(k, `${v.name} breaks away from ${n.name} and founds ${m.name}`);
  }
  for (let i = 0; i < k.nations.length; i++) for (let j = i + 1; j < k.nations.length; j++) {
    const a = k.nations[i], b = k.nations[j], p = pact(k, a, b), A = TEMPERS[a.temper], B = TEMPERS[b.temper]; if (k.t % 100 === 0 || p.near === undefined) p.near = contact(k, a, b); const phone = masts.includes(a) && masts.includes(b);
    if (phone) { p.v += 0.8; const top = Math.max(a.know, b.know); a.know += (top - a.know) * 0.01; b.know += (top - b.know) * 0.01; p.phone = true; } else p.phone = false;
    if (p.war) { const old = k.t - p.war, side = [a, b].map((n, q) => n.soldiers < p.start[q] * 0.35 && old > 200); if (old > 1500) endWar(k, a, b, 'Both sides are tired of fighting'); else if (side[0] || side[1]) { const [w, l] = side[0] ? [b, a] : [a, b]; w.won++; l.lostWars++; endWar(k, a, b, `${l.name} gives up`); } continue; }
    if (p.near < 70) p.v += (A.calm + B.calm) * 0.8 + (a.laws.strangers === 'out' ? -0.25 : 0.1) + (b.laws.strangers === 'out' ? -0.25 : 0.1); else p.v *= 0.99;
    p.v = Math.max(-100, Math.min(100, p.v)); if (p.v > 70 && !p.friends) { p.friends = true; k.friends = (k.friends || 0) + 1; news(k, `${a.name} and ${b.name} are friends now`, 'good'); } else if (p.v < 30) p.friends = false;
    if (p.v > (phone ? -95 : -60) || k.t < p.calm || p.near > 75) continue;
    const [x, y] = (A.fights && a.soldiers >= b.soldiers * 0.7) || !B.fights ? [a, b] : [b, a]; if (!TEMPERS[x.temper].fights || x.soldiers < 3 || rnd() > 0.15) continue; startWar(k, x, y);
    for (const m of k.nations) if (m !== x && m !== y && k.pacts[key(m, y)]?.friends && m.soldiers > 2 && pact(k, m, x).near < 75) { news(k, `${m.name} helps ${y.name}`); startWar(k, m, x); }
  }
}

/** A village changes hands, or its store is emptied. */
function take(k, v, n) {
  const old = v.nation; v.siege = 0; if (TEMPERS[n.temper].id !== 'warlike') { const q = Math.floor(v.food / 2); v.food -= q; const home = villages(k, n)[0]; if (home) home.food += q; n.won++; old.lostWars++; news(k, `${n.name} raids ${v.name} and takes its food`, 'bad'); endWar(k, n, old, `${old.name} gives up`); return; }
  v.nation = n; for (const p of k.people) if (p.home === v && p.soldier) p.soldier = false; news(k, `${v.name} now belongs to ${n.name}`, 'bad'); if (!villages(k, old).length) { n.won++; old.lostWars++; endWar(k, n, old, `${old.name} has no village left`); } else if (k.rnd() < 0.5) { n.won++; old.lostWars++; endWar(k, n, old, `${old.name} gives up`); }
}
/** One tick of a soldier. Soldiers fight soldiers, never other people. Returns false when there is nothing to do but walk about. */
export function soldierTick(k, p, go) {
  const v = p.home, n = v.nation, e = ERAS[n.era], enemies = foes(k, n), d = (a) => Math.hypot(a.x - p.x, a.y - p.y); if (p.hp < 10 && !enemies.length) p.hp += 0.02;
  if (enemies.length) {
    if (!p.foe || p.foe.dead || !p.foe.soldier || (k.t + p.look) % 8 === 0) { p.foe = null; let best = 11; for (const q of k.people) if (q.soldier && !q.dead && q.home && enemies.includes(q.home.nation)) { const r = d(q); if (r < best) { best = r; p.foe = q; } } }
    if (p.foe) { const r = d(p.foe); if (r > e.reach) go(k, p, p.foe, 0.5); else { p.face = p.foe.x < p.x ? -1 : 1; if (k.rnd() < 0.16) { const guard = Math.hypot(p.foe.home.x - p.foe.x, p.foe.home.y - p.foe.y) < 9 ? (p.foe.home.has?.[BUILT.tower] ? 0.5 : 0.75) : 1; p.foe.hp -= e.force * (0.5 + k.rnd()) * 1.6 * guard; k.shots.push({ x: p.x, y: p.y, X: p.foe.x, Y: p.foe.y, era: n.era, t: k.t }); if (p.foe.hp <= 0) { p.foe.dead = true; k.fallen = (k.fallen || 0) + 1; } } } return true; }
    if (!p.goalTown || !enemies.includes(p.goalTown.nation) || !p.goalTown.pop || k.t % 60 === 0) { p.goalTown = null; let best = 90; for (const w of k.villages) if (enemies.includes(w.nation) && w.pop) { const r = Math.hypot(w.x - v.x, w.y - v.y); if (r < best) { best = r; p.goalTown = w; } } }
    const march = p.goalTown && (TEMPERS[n.temper].fights || n.soldiers > p.goalTown.nation.soldiers * 1.5); if (!march) { if (d(v) > 8) go(k, p, v, 0.45); return d(v) > 8; }
    if (d(p.goalTown) > 3.5) { go(k, p, p.goalTown, 0.45); return true; } p.goalTown.siege = (p.goalTown.siege || 0) + 1; if (p.goalTown.siege > 90) take(k, p.goalTown, n); return true;
  }
  p.goalTown = p.foe = null; for (const a of k.animals) if (!a.home && ((a.kind === 'wolf' && k.zoo.wolf > 6) || (a.kind === 'bear' && k.zoo.bear > 4)) && Math.hypot(a.x - v.x, a.y - v.y) < 12 && d(a) < 10) { if (d(a) > Math.max(1.5, e.reach)) go(k, p, a, 0.66); else if (k.rnd() < 0.1 * e.force) { a.dead = true; a.food = -9; v.food += 3; k.hunted = (k.hunted || 0) + 1; } return true; }
  return false;
}
