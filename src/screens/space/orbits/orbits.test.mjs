// Gravity against the textbook, and every challenge can be solved. Run: node src/screens/space/orbits/orbits.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned } from './content.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} instead of ${b}`);
const energy = (w) => { let E = 0; w.bodies.forEach((a, i) => { E += a.mass * (a.vx ** 2 + a.vy ** 2) / 2; w.bodies.slice(i + 1).forEach((b) => { E -= M.G * a.mass * b.mass / Math.hypot(a.x - b.x, a.y - b.y); }); }); return E; };

{ // real numbers
  const w = M.scene('inner'), [sun, mercury, , earth] = w.bodies, o = M.orbit(earth, sun);
  near(o.period, 1, 0.001, 'year of Earth'); near(M.orbit(mercury, sun).period * 365.25, 87.97, 0.002, 'year of Mercury'); near(Math.sqrt(M.G) * M.KMS, 29.78, 0.001, 'speed of Earth, km/s'); near(Math.sqrt(2 * M.G) * M.KMS, 42.12, 0.001, 'escape speed at 1 AU');
  const big = M.scene('outer'); near(M.orbit(big.bodies[8], big.bodies[0]).period, 164.9, 0.01, 'year of Neptune'); const moon = M.scene('moon'); near(M.orbit(moon.bodies[1], moon.bodies[0]).period * 365.25, 27.3, 0.01, 'month');
}
{ // energy stays over many rounds, also on thin orbits
  const w = M.scene('inner'), E = energy(w); M.run(w, 20, 1e6); near(energy(w), E, 1e-3, 'energy after 20 years');
  const c = M.scene('comet'), sun = c.bodies[0], k = c.bodies[3], a = M.orbit(k, sun).a; assert.equal(k.name, 'Comet'); M.run(c, 160, 1e6); near(M.orbit(k, sun).a, a, 0.05, 'comet after two rounds');
  const e = M.scene('eight'), d = e.bodies.map((b) => [b.x, b.y]), T = 6.3259 / (2 * Math.PI) * 1; M.run(e, T, 1e5); e.bodies.forEach((b, i) => assert.ok(Math.hypot(b.x - d[i][0], b.y - d[i][1]) < 0.02, 'the figure eight closes'));
}
{ // a real crash keeps mass and momentum
  const w = M.createWorld(); M.add(w, { mass: 1, km: 7e5, vx: 1 }); M.add(w, { mass: 0.5, km: 7e5, x: 0.02, vx: -1 }); M.run(w, 0.05, 1e5); assert.equal(w.bodies.length, 1); near(w.bodies[0].mass, 1.5, 1e-9, 'mass'); near(w.bodies[0].vx, 1 / 3, 1e-6, 'momentum'); assert.equal(w.hits.length, 1);
  const p = M.scene('empty'), b = M.fromKind('planet', 1, 0, 0, 2 * Math.PI), path = M.predict(p, b, 1, 100); assert.ok(path.length === 100 && Math.hypot(path[99][0] - 1, path[99][1]) < 0.02, 'the preview is right'); assert.equal(p.bodies.length, 1, 'and changes nothing');
}

{ // nothing jumps through the Moon: aim at it from all sides, with the big steps of a fast clock
  const shoot = (px, kind, dist, speed, miss) => { let hits = 0; for (let i = 0; i < 24; i++) { const w = M.scene('moon'), moon = w.bodies[1]; w.px = px; const a = i / 24 * 6.283, v = speed / M.KMS, off = miss, x = moon.x + Math.cos(a) * dist - Math.sin(a) * off, y = moon.y + Math.sin(a) * dist + Math.cos(a) * off; const b = M.add(w, M.fromKind(kind, x, y, moon.vx - Math.cos(a) * v, moon.vy - Math.sin(a) * v)); for (let n = 0; n < 40 && w.bodies.includes(b); n++) M.run(w, 0.0004); if (w.hits.some((h) => h.small === b && h.big === moon)) hits++; } return hits; };
  assert.equal(shoot(0, 'asteroid', 0.0003, 20, 0), 24, 'straight at the real Moon, 20 km/s'); assert.equal(shoot(0, 'asteroid', 0.0003, 20, 3e-5), 0, 'past the real Moon'); const px = 0.0042 / 260; assert.equal(shoot(px, 'asteroid', 0.0006, 12, 5 * px), 24, 'a hit when the pictures touch'); assert.equal(shoot(px, 'asteroid', 0.0006, 12, 14 * px), 0, 'no hit when they do not');
  const s = M.scene('moon'); s.px = px; M.run(s, 0.5, 1e5); assert.equal(s.bodies.length, 2, 'the Moon itself stays safe'); const big = M.scene('outer'); big.px = 33 / 260; M.run(big, 3, 1e5); assert.equal(big.bodies.length, 9, 'and so do planets whose pictures overlap');
}

{ // close to a black hole: no body ever gets faster than gravity allows, and planets are torn apart
  let torn = 0; for (const kind of ['planet', 'asteroid', 'star', 'giant']) for (const miss of [0.0005, 0.003, 0.01, 0.03, 0.1, 0.3]) {
    const w = M.createWorld(), h = M.add(w, M.fromKind('hole', 0, 0, 0, 0)), b = M.add(w, { ...M.fromKind(kind, 1, miss, -5, 0) }); h.mine = b.mine = false; const E = (q) => 0.5 * ((q.vx - h.vx) ** 2 + (q.vy - h.vy) ** 2) - M.G * (h.mass + q.mass) / Math.hypot(q.x - h.x, q.y - h.y), e0 = E(b);
    for (let i = 0; i < 300; i++) { M.run(w, 0.001, 1e5); for (const q of w.bodies) if (q === b) { const d = Math.hypot(q.x - h.x, q.y - h.y); assert.ok(d < 1.6, `${kind} aimed ${miss} AU past the hole is thrown ${d.toFixed(1)} AU away`); } } if (w.bodies.includes(b)) assert.ok(Math.abs(E(b) / e0 - 1) < 0.03, `${kind} ${miss}: energy ${E(b) / e0}`); torn += w.hits.filter((q) => q.torn).length;
  } assert.ok(torn >= 6, `torn ${torn}`);
  const w = M.scene('inner'), mars = w.bodies.find((b) => b.name === 'Mars'), list = M.pulls(w, mars); assert.equal(list[0].o.name, 'Sun'); assert.ok(list[0].part > 0.999 && Math.abs(list.reduce((a, q) => a + q.part, 0) - 1) < 1e-9); M.setMass(w, mars, 0.3); assert.equal(mars.kind, 'star'); M.setMass(w, mars, M.EARTH); assert.equal(mars.kind, 'planet'); assert.ok(M.SCENES.every((s) => s.about));
}

/** Launch one body and watch it like the screen does. */
function play(make, launches, years, check) {
  const w = make(), log = {}; for (const [kind, x, y, vx, vy] of launches) { const b = M.add(w, M.fromKind(kind, x, y, vx, vy)), c = M.centerOf(w, b); b.from = Math.hypot(x - c.x, y - c.y); b.speed = Math.hypot(vx - c.vx, vy - c.vy) * M.KMS; b.startEnergy = M.orbit(b, c).energy; b.star = c; }
  const found = new Set(); let r = null;
  for (let t = 0; t < years && r !== 'won'; t += years / 1200) { M.run(w, years / 1200, 1e4); for (const b of w.bodies) if (b.mine && w.bodies.includes(b.star)) M.watch(w, log, b, b.star); for (const k of earned(w, log)) found.add(k); r = check?.(w, log) ?? null; }
  return [r, found];
}
const ch = (id) => CHALLENGES.find((c) => c.id === id), V = 2 * Math.PI, solve = (id, launch, years) => { const c = ch(id), [r, found] = play(() => c.make(), launch, years, c.check); return [r, [...found]]; };
const show = (id, ok, bad) => { console.log(`  ${id.padEnd(8)} ${JSON.stringify(ok)}`); assert.equal(ok[0], 'won', id); assert.notEqual(bad[0], 'won', `${id}: the wrong way must not work`); };
show('circle', solve('circle', [['planet', 1, 0, 0, V]], 1.2), solve('circle', [['planet', 1, 0, 0, V * 0.8]], 3));
show('year', solve('year', [['planet', 1.587, 0, 0, V / Math.sqrt(1.587)]], 2.3), solve('year', [['planet', 1, 0, 0, V]], 3));
show('comet', solve('comet', [['asteroid', 2.5, 0, 0, V * 0.25]], 4), solve('comet', [['asteroid', 2.5, 0, 0, V * 0.5]], 6));
show('escape', solve('escape', [['asteroid', 0, 1.1, -V * 1.42, 0]], 5), solve('escape', [['asteroid', 0, 1.1, -V * 1.2, 0]], 8));
{ const c = ch('suns'), w = c.make(), [vx, vy] = [0, Math.sqrt(M.G * 1.8 / 1.6)]; assert.equal(w.bodies.length, 2); show('suns', solve('suns', [['planet', 1.6, 0, vx, vy]], 11), solve('suns', [['planet', 0.45, 0, 0, Math.sqrt(M.G * 1.8 / 0.45)]], 11)); }
{ // the slingshot: try launches from 2 AU until one works, like a patient player
  let best = null, tries = 0; for (let a = 4.7; a < 11 && !best; a += 0.035) for (const f of [1.3]) { tries++; const s = V / Math.sqrt(2) * f, r = solve('sling', [['asteroid', 2 * Math.cos(a), 2 * Math.sin(a), -s * Math.sin(a), s * Math.cos(a)]], 14); if (r[0] === 'won') { best = r; break; } }
  console.log(`  sling    ${JSON.stringify(best)} after ${tries} tries`); assert.ok(best && best[1].includes('sling')); const s = V / Math.sqrt(2) * 1.5; assert.notEqual(solve('sling', [['asteroid', 0, 2, -s, 0]], 6)[0], 'won', 'launched too fast does not count');
}
assert.ok(play(() => M.scene('empty'), [['planet', 1, 0, 0, 0]], 1)[1].has('crash')); assert.ok(play(() => M.scene('empty'), [['asteroid', 1, 0, 0, V * 1.5]], 3)[1].has('escape'));
const two = play(() => M.scene('empty'), [['planet', 1, 0, 0, V], ['planet', -1.8, 0, 0, -V / Math.sqrt(1.8) * 0.8]], 3)[1]; assert.ok(two.has('third') && two.has('ellipse') && two.has('circle'), [...two].join());
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('space-') && d.title && d.text && d.how);
console.log(`ok - gravity, ${M.SCENES.length} scenes, ${CHALLENGES.length} challenges`);
