// Balls and tracks against the textbook, and every challenge can be solved. Run: node src/screens/physics/motion/motion.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { SCENES, CHALLENGES, DISCOVERIES, earned, tug } from './content.js';

const cos30 = Math.cos(Math.PI / 6);

const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} instead of ${b}`), go = (pieces, s, gravity = 'earth') => M.run(M.createRun({ pieces, gravity }), s);
{ // falling, rolling, sliding
  near(5 - go([M.ball('light', 1, 5)], 0.9).balls[0].y, 9.81 * 0.81 / 2, 0.005, 'free fall'); near(5 - go([M.ball('heavy', 1, 5)], 2, 'moon').balls[0].y, 1.62 * 4 / 2, 0.005, 'on the Moon');
  const a = Math.atan(0.3), L = [[0, 4], [10, 1]], at = [0.5 + 0.25 * Math.sin(a), 3.85 + 0.25 * Math.cos(a)], roll = go([M.track(L), M.ball('heavy', ...at)], 1.5).balls[0], ice = go([M.track(L, 'ice'), M.ball('heavy', ...at)], 1.5).balls[0];
  near(Math.hypot(roll.vx, roll.vy), 5 / 7 * 9.81 * Math.sin(a) * 1.5, 0.02, 'a rolling ball'); near(Math.hypot(ice.vx, ice.vy), 9.81 * Math.sin(a) * 1.5, 0.02, 'a sliding ball'); near(-roll.w * roll.r, Math.hypot(roll.vx, roll.vy), 0.02, 'rolls without slipping'); assert.equal(ice.w, 0);
}
{ // pendulum, collision, spring, energy
  for (const [l, g] of [[1, 'earth'], [2, 'earth'], [1, 'moon']]) { const k = go([M.ball('light', 6 + l * Math.sin(0.1), 6 - l * Math.cos(0.1)), M.rope(6, 6, 0)], 14, g); near(M.period(k.ropes[0]), 2 * Math.PI * Math.sqrt(l / M.GRAVITY[g][1]), 0.01, `pendulum of ${l} m`); near(M.energy(k).sum, k.total, 0.02, 'a pendulum keeps its energy'); }
  const c = go([M.ball('heavy', 1, 3, { vx: 3 }), M.ball('light', 2, 3)], 1, 'none'), p = c.balls.reduce((s, b) => s + b.m * b.vx, 0); near(p, 15, 1e-6, 'momentum'); near(c.balls[1].vx, 3 * 5 / 6 * 1.94, 0.001, 'light ball'); const s = go([M.spring(1, 1, 0, 0.3), M.ball('light', 1.2, 1)], 0.3, 'none'); near(s.balls[0].vx, Math.sqrt(400 * 0.09), 0.001, 'spring');
  for (const sc of SCENES) { const k = M.createRun(sc.make()); let top = k.total; for (let i = 0; i < 40; i++) { M.run(k, 0.25); const e = M.energy(k).sum; assert.ok(e < k.total * 1.01 + 0.05, `${sc.id}: energy from nowhere, ${e} of ${k.total}`); top = e; } assert.ok(k.balls.every((b) => Number.isFinite(b.x) && b.y > 0)); console.log(`  ${sc.id.padEnd(8)} ${Math.round(100 * top / k.total)}% of the energy left after 10 s`); }
}
{ const k = M.createRun(SCENES.find((s) => s.id === 'cradle').make()); M.run(k, 0.95); const v = k.balls.map((b) => Math.abs(b.vx)); M.run(k, 0.25); assert.ok(k.balls[4].x > 5.2 + 4 * 0.4 + 0.5, `the last ball flies out: ${k.balls.map((b) => b.x.toFixed(2))}`); assert.ok(Math.abs(k.balls[2].x - 6) < 0.25, 'the middle one stays'); }
{ // a ball never sinks into a track, at any speed
  for (const id of ['hills', 'loop']) { const k = M.createRun(SCENES.find((s) => s.id === id).make()), b = k.balls[0]; let deep = 0; for (let i = 0; i < 4000; i++) { M.step(k); const rides = k.t - b.touch < 0.04; for (const s of k.segs) { if (rides && Math.abs(s.along - b.at) > 0.6 + s.l) continue; const q = Math.max(0, Math.min(s.l, (b.x - s.ax) * s.ux + (b.y - s.ay) * s.uy)); deep = Math.max(deep, b.r + M.HALF - Math.hypot(b.x - s.ax - q * s.ux, b.y - s.ay - q * s.uy)); } } assert.ok(deep < 0.012, `${id}: ${(deep * 1000).toFixed(0)} mm into the track`); }
}
{ // without losses every scene keeps its energy for a minute, and the ball in the hills comes back to where it started
  for (const sc of SCENES) { const k = M.createRun({ ...sc.make(), lossless: true }); let worst = 0; for (let i = 0; i < (k.pulleys.length ? 4 : 240); i++) { M.run(k, 0.25); worst = Math.max(worst, Math.abs(M.energy(k).sum / k.total - 1)); } assert.ok(worst < 0.01, `${sc.id}: energy off by ${(100 * worst).toFixed(1)}%`); }
  const k = M.createRun({ ...SCENES.find((s) => s.id === 'hills').make(), lossless: true }), y0 = k.balls[0].y; let top = 0; M.run(k, 20); for (let i = 0; i < 300; i++) { M.run(k, 0.05); top = Math.max(top, k.balls[0].y); } assert.ok(top > y0 - 0.15, `back up to ${top.toFixed(2)} of ${y0.toFixed(2)} m`);
}
{ // blocks, friction and the forces that hold them
  const deg = (a) => [[1, 6], [7, 6 - 6 * Math.tan(a * Math.PI / 180)]], on = (a, surface, kind = 'block') => go([M.track(deg(a), surface), M.onTrack(kind, deg(a), 2)], 1.2), v = (k) => Math.hypot(k.balls[0].vx, k.balls[0].vy), sin = (a) => Math.sin(a * Math.PI / 180), cos = (a) => Math.cos(a * Math.PI / 180);
  const still = on(20, 'wood'), s0 = M.onTrack('block', deg(20), 2); assert.ok(Math.hypot(still.balls[0].x - s0.x, still.balls[0].y - s0.y) < 0.004 && v(still) < 1e-6, 'below 24 degrees wood holds the block'); near(v(on(35, 'wood')), 9.81 * (sin(35) - 0.45 * cos(35)) * 1.2, 0.02, 'sliding with friction'); near(v(on(30, 'ice')), 9.81 * 0.5 * 1.2, 0.02, 'sliding on ice'); assert.ok(v(on(37, 'rough')) < 1e-6, 'sandpaper holds more');
  const f = M.forces(still, still.balls[0]); near(Math.hypot(...f.push), 2 * 9.81 * cos(20), 0.02, 'push of the track'); near(Math.hypot(...f.rub), 2 * 9.81 * sin(20), 0.02, 'friction holds exactly'); assert.ok(Math.hypot(...f.sum) < 0.3, `nothing is left over: ${f.sum}`); const roll = on(20, 'wood', 'light'); near(Math.hypot(...M.forces(roll, roll.balls[0]).rub), 2 / 7 * 9.81 * sin(20), 0.03, 'friction that makes a ball roll');
}
{ // pulleys
  const at = (m, n, y = 4.5) => [M.ball(m, 6 - M.WHEEL, 1.2), M.ball(n, 6 + M.WHEEL, y), M.pulley(6, 6.3, 0, 1)], k = go(at('light', 'heavy'), 0.7), T = 2 * 1 * 5 / 6 * 9.81; near(-k.balls[1].vy, 9.81 * 4 / 6 * 0.7, 0.01, 'two weights'); near(k.balls[0].vy, -k.balls[1].vy, 0.01, 'both equally fast'); for (const b of k.balls) near(M.forces(k, b).rope[1], T, 0.02, 'the same pull on both sides');
  const same = go(at('light', 'rubber'), 2); assert.ok(Math.abs(same.balls[0].vy) < 1e-6, 'equal weights stay'); const end = M.run(k, 6); for (const b of end.balls) assert.ok(b.y > b.r - 0.01 && b.y < 6.3 && Number.isFinite(b.x), 'nobody gets pulled through the wheel'); assert.ok(M.energy(end).sum < end.total * 1.01);
  const held = M.run(M.createRun({ pieces: tug('block', 'light', 30, 'ice') }), 2); assert.ok(held.balls.every((b) => Math.hypot(b.vx, b.vy) < 0.05), '2 kg on 30 degrees of ice against 1 kg'); const up = M.run(M.createRun({ pieces: tug('block', 'heavy', 30, 'wood') }), 0.6); near(up.balls[0].vy / 0.5, 9.81 * (5 - 2 * 0.5 - 2 * 0.45 * cos30) / 7 * 0.6, 0.03, 'pulled up the slope');
}
{ const hand = M.smooth([[1, 5], [2, 3], [3, 2], [4, 2.1], [5, 3], [6, 5]]); assert.ok(hand.length > 30); const k = M.createRun({ pieces: [M.track(hand), M.ball('heavy', 1.35, 5)], gravity: 'earth' }); M.run(k, 3); assert.ok(earned(k, { hands: true }).includes('energy'), 'a valley drawn by hand'); assert.deepEqual(earned(k, { hands: false }), []); }

const play = (id, edit, secs = 21) => { const c = CHALLENGES.find((x) => x.id === id), d = c.make(), r = {}; edit?.(d); const k = M.createRun(d); for (let t = 0; t < secs; t += 0.05) { M.run(k, 0.05); const q = c.check(k, d, r); if (q) return q; } return null; }, the = (d, t = 'ball') => d.pieces.find((p) => p.type === t && !p.lock) || d.pieces.find((p) => p.type === t);
const sweep = (id, list, edit) => { const ok = list.filter((v) => play(id, (d) => edit(d, v)) === 'won'); console.log(`  ${id.padEnd(8)} ${ok.length} of ${list.length} tries work: ${ok.map((v) => (Array.isArray(v) ? v.join('/') : +v.toFixed(2))).slice(0, 8).join(' ')}`); assert.ok(ok.length, id); return ok; }, range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const onTrack = (d, x) => { const b = the(d), p = d.pieces.find((q) => q.type === 'track').points, i = p.findIndex((q) => q[0] >= x), [a, c] = [p[i - 1], p[i]], t = (x - a[0]) / (c[0] - a[0]), s = Math.atan2(c[1] - a[1], c[0] - a[0]), r = M.BALLS[b.kind].r + M.HALF + 0.003; b.x = x - Math.sin(s) * r; b.y = a[1] + (c[1] - a[1]) * t + Math.cos(s) * r; };
for (const c of CHALLENGES) if (c.id !== 'push') assert.notEqual(play(c.id), 'won', `${c.id} is not solved from the start`);
sweep('basket', range(0.9, 3.5, 14), (d, y) => d.pieces.push(M.track([[0.8, 5.2], [8.9, y]]))); sweep('jump', range(0.5, 3.6, 32), onTrack); const low = sweep('loop', range(1.5, 3.4, 39), onTrack); assert.ok(low.length < 25, 'too low must fail'); sweep('moon', range(0.1, 0.5, 41), (d, v) => { the(d, 'spring').push = v; }); sweep('clock', range(0.7, 1.4, 15), (d, l) => { const b = the(d); b.x = 6 - l * Math.sin(0.25); b.y = 6 - l * Math.cos(0.25); });
sweep('push', ['light', 'rubber', 'heavy'].flatMap((k) => range(1.5, 4.2, 10).map((x) => [k, +x.toFixed(2)])), (d, [k, x]) => { d.pieces.push(M.ball(k, 0, 0)); onTrack(d, x); }).forEach(([k]) => assert.equal(k, 'heavy', 'only the heavy ball can do it'));
sweep('wall', range(0.9, 1.3, 9).flatMap((a) => range(0.3, 0.45, 16).map((p) => [a, p])), (d, [a, p]) => Object.assign(d.pieces[0], { angle: a, push: p })); sweep('brake', range(0.7, 4.5, 39), onTrack);
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('phys-') && d.title && d.text && d.how);
console.log(`ok - motion, ${SCENES.length} scenes, ${CHALLENGES.length} challenges`);
