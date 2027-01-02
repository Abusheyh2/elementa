// Advanced: questions that look terrible, and the one idea that makes each of them easy. Same form as basics.js.
import { C, mix, ease, tint } from './stage.js';

// ---------------------------------------------------------------- the bee between two trains
/** Where the bee is after h hours, in km from the left train's start, and every point where it turned. */
function beeAt(h) { let t = 0, x = 0, dir = 1; const turns = [[0, 0]]; for (let n = 0; n < 40; n++) { const a = 50 * t, b = 100 - 50 * t, left = dir > 0 ? (b - x) / 125 : (x - a) / 125; if (t + left >= h) return [x + dir * 75 * (h - t), turns, dir]; t += left; x += dir * 75 * left; dir = -dir; turns.push([t, x]); } return [50, turns, dir]; }
const train = (S, x, y, color, side) => { S.rect(x - (side > 0 ? 130 : 0), y - 70, 130, 56, { fill: color }); S.path(side > 0 ? [[x, y - 70], [x + 30, y - 30], [x + 30, y - 14], [x, y - 14]] : [[x, y - 70], [x - 30, y - 30], [x - 30, y - 14], [x, y - 14]], { fill: color, w: 0 }); for (const d of [25, 65, 105]) S.circle(x - side * d, y - 10, 11, { fill: C.ink }); };
const bee = {
  id: 'bee', title: 'The bee between two trains', cover: 1, lead: 'Endlessly many flights, one line to solve it',
  beats: [
    { say: 'Two trains are 100 kilometers apart and drive toward each other, each with 50 kilometers per hour.' },
    { say: 'A bee starts at the left train and flies to the right one, with 75 kilometers per hour. There it turns around, flies back, turns again, and so on.', secs: 11 },
    { say: 'How far does the bee fly in total, until the trains meet?', secs: 5.5 },
    { say: 'The hard way: add up all the flights. But there are endlessly many of them, and each one is shorter than the last.', secs: 8 },
    { say: 'The easy way: do not ask where the bee is. Ask how long it flies.', secs: 6 },
    { say: 'When do the trains meet?', ask: { options: ['After half an hour', 'After one hour', 'After two hours'], right: 1 } },
    { say: 'After one hour. Together they do 100 kilometers per hour, and that is just the distance between them.' },
    { say: 'And the bee? It flies for one hour, with 75 kilometers per hour. So it flies 75 kilometers. Done!', secs: 7.5 },
    { say: 'The idea: if the way is complicated, look for something simple that does not care about the way. Here it was the time.' },
  ],
  facts: () => { let way = 0; const T = beeAt(0.9999999)[1]; for (let i = 1; i < T.length; i++) way += Math.abs(T[i][1] - T[i - 1][1]); return [['all flights added up, the hard way', way, 75, 1e-4], ['trains meet after', 100 / (50 + 50), 1], ['first flight', T[1][1], 60]]; },
  next: { label: 'Play with moving things in the Motion lab', go: 'physics/motion', params: {} },
  draw(S, k) {
    const y = 340, X = (km) => 200 + km * 12, run = (i, d) => Math.min(1, Math.max(0, (k.since(i) - 0.4) / d)), h = k.b === 0 ? 0.25 * run(0, 7) : k.b === 1 ? run(1, 9.5) * 0.995 : k.b === 2 ? 0.35 : k.b === 3 ? mix(0, 0.9, run(3, 7)) : k.b === 7 ? run(7, 5) * 0.995 : k.b === 6 || k.b === 8 ? 1 : 0;
    S.line(60, y, 1540, y, { color: C.edge, w: 5 }); for (let x = 70; x < 1540; x += 34) S.line(x, y + 2, x, y + 12, { color: C.edge, w: 4 }); train(S, X(50 * h) - 30, y, C.orange, 1); train(S, X(100 - 50 * h) + 30, y, C.blue, -1); if (k.b < 2) { S.arrow(X(50 * h) - 130, y - 110, X(50 * h) - 20, y - 110, { color: C.orange, w: 7 }); S.arrow(X(100 - 50 * h) + 130, y - 110, X(100 - 50 * h) + 20, y - 110, { color: C.blue, w: 7 }); S.text('50 km/h', X(50 * h) - 80, y - 136, { size: 32, color: C.orange }); S.text('50 km/h', X(100 - 50 * h) + 80, y - 136, { size: 32, color: C.blue }); }
    const a0 = k.on(0, 1); S.line(X(0), y + 50, X(100), y + 50, { color: C.dim, w: 3, a: a0 }); S.text('100 km', X(50), y + 96, { size: 36, color: C.dim, a: a0 });
    const a = k.on(1), [bx, turns, dir] = beeAt(Math.min(h, 0.9999)); S.circle(X(bx), y - 130 + 10 * Math.sin(k.t * 9), 17, { fill: C.yellow, a }); S.circle(X(bx) - dir * 12, y - 150 + 10 * Math.sin(k.t * 9), 12, { fill: C.ink, fa: 0.6, a });
    // the flights, one below the other
    const z = k.on(1, 4); if (z > 0.004) { const all = [...turns, [h, bx]]; for (let i = 1; i < all.length && i < 9; i++) { const q = y + 90 + i * 46; S.arrow(X(all[i - 1][1]), q, X(all[i][1]), q, { color: C.yellow, w: 6, a: z }); if (k.b === 3 && i < 4 && i < turns.length) S.text(`${(Math.abs(all[i][1] - all[i - 1][1])).toFixed(i < 3 ? 0 : 1)} km`, X((all[i - 1][1] + all[i][1]) / 2), q - 12, { size: 28, color: C.ink, a: z * k.on(3, 4, 2 + i) }); } }
    S.tex('60 + 12 + 2.4 + 0.48 + …', 330, 830, { size: 44, color: C.dim, a: k.on(3, 4, 5.5) });
    S.text('How long does it fly?', 800, 560, { size: 56, color: C.yellow, a: k.on(4, 6) }); S.tex('\\text{time} = \\frac{100\\text{ km}}{50\\text{ km/h} + 50\\text{ km/h}} = 1\\text{ hour}', 800, 560, { size: 50, a: k.on(6), p: k.p(6, 1.8, 2) }); S.tex('\\c{yellow}{\\text{way of the bee}} = 75\\text{ km/h} · 1\\text{ h} = \\c{yellow}{75\\text{ km}}', 800, 720, { size: 50, a: k.on(7), p: k.p(7, 1.8, 2.5) });
  },
};

// ---------------------------------------------------------------- three mice
const side3 = 3, R0 = side3 / Math.sqrt(3), mouse = (t, i) => { const q = Math.max(1e-5, 1 - t / 2), r = R0 * q, th = Math.PI / 2 + i * 2.0943951 - Math.tan(Math.PI / 6) * Math.log(q); return [r * Math.cos(th), r * Math.sin(th)]; };
const mice = {
  id: 'mice', title: 'Three mice in a spiral', lead: 'How symmetry does the work for you',
  beats: [
    { say: 'Three mice sit in the corners of a triangle. Every side is 3 meters long.', secs: 6 },
    { say: 'Now each mouse runs straight toward the next one, always with one meter per second. And because the others move, too, all of them have to turn.', secs: 11 },
    { say: 'When do they meet? Their way is a spiral. That looks terribly difficult.', secs: 6.5 },
    { say: 'But look closely. In every moment, the three mice still form a triangle with three equal sides. It only turns and shrinks.', secs: 9 },
    { say: 'So we only have to watch one side. The first mouse runs exactly along it: one meter per second toward the second mouse.', secs: 8 },
    { say: 'The second mouse runs away at an angle of 60 degrees to this side. So half of its speed goes back along the side, toward the first mouse.', secs: 9.5 },
    { say: 'How fast does the side get shorter?', ask: { options: ['1 meter per second', '1.5 meters per second', '2 meters per second'], right: 1 } },
    { say: 'One plus one half: 1.5 meters per second. And 3 meters divided by 1.5 is 2. After 2 seconds they meet in the middle.', secs: 9 },
    { say: 'The idea: look for the symmetry. Then one small part is enough to solve the whole thing.' },
  ],
  facts: () => { const P = [0, 1, 2].map((i) => mouse(0, i)), h = 1e-4; let m = P.map((p) => [...p]), t = 0; while (Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1]) > 0.01) { const v = m.map((p, i) => { const q = m[(i + 1) % 3], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; }); m = m.map((p, i) => [p[0] + v[i][0] * h, p[1] + v[i][1] * h]); t += h; } const a = mouse(0.8, 0), b = mouse(0.8001, 0), c = mouse(0.8, 1), d = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (b[0] - a[0]) / 1e-4, dy = (b[1] - a[1]) / 1e-4; return [['simulated time until they meet', t, 2, 0.01], ['length of a side at the start', Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]), 3], ['speed in the drawing', Math.hypot(dx, dy), 1, 1e-3], ['direction: straight at the next mouse', (dx * (c[0] - a[0]) + dy * (c[1] - a[1])) / d, 1, 1e-3], ['speed of the side', 1 + Math.cos(Math.PI / 3), 1.5]]; },
  next: { label: 'Lesson: momentum, energy and collisions', go: 'physics/motion', params: { lesson: 'speed', level: 1 } },
  draw(S, k) {
    const close = k.b >= 4 ? k.p(4, 1.4) : 0, c = [mix(800, 560, close), mix(560, 590, close)], u = mix(225, 215, close), XY = ([x, y]) => [c[0] + x * u, c[1] - y * u], run = (i, d, to = 1.97) => Math.min(to, Math.max(0, k.since(i) - 1) * to / d), t = k.b === 1 ? run(1, 8) : k.b === 2 ? 1.97 : k.b === 3 ? run(3, 7.5, 1.7) : k.b === 7 ? run(7, 5) : k.b === 8 ? 1.97 : 0, M = [0, 1, 2].map((i) => XY(mouse(t, i))), col = [C.orange, C.blue, C.green];
    if (t > 0) for (let i = 0; i < 3; i++) S.path(Array.from({ length: 70 }, (_, n) => XY(mouse(t * n / 69, i))), { color: col[i], w: 5, a: 0.55 });
    const tri = k.b === 0 || k.b >= 3 ? 1 : 0.35; S.path([...M, M[0]], { color: C.ink, w: 3, a: tri }); S.text('3 m', c[0] - 1.0 * u, c[1] - 0.25 * u, { size: 38, color: C.dim, a: k.on(0, 1) });
    if (k.b === 4 || k.b === 5 || k.b === 6) { const [a, b, d] = M, q = (p, r, l) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]); return [p[0] + (r[0] - p[0]) / L * l, p[1] + (r[1] - p[1]) / L * l]; }, v = 190; S.line(...a, ...b, { color: C.yellow, w: 7 }); S.arrow(...a, ...q(a, b, v), { color: C.orange, w: 11, p: k.p(4, 1, 2.5) }); S.text('1 m/s', a[0] - 110, a[1] + 60, { size: 36, color: C.orange, a: k.on(4, 7, 3.2) }); S.arrow(...b, ...q(b, d, v), { color: C.blue, w: 11, p: k.p(5, 1, 0.5), a: k.on(5) }); const e = q(b, a, v / 2), f = q(b, d, v); S.line(...f, ...e, { color: C.blue, w: 3, dash: [8, 8], a: k.on(5, 99, 4) }); S.arrow(...b, ...e, { color: C.red, w: 11, p: k.p(5, 1, 4.5), a: k.on(5) }); S.text('60°', b[0] + 84, b[1] - 26, { size: 32, color: C.ink, a: k.on(5, 99, 2.2) }); S.text('½ m/s', b[0] - 76, b[1] - 74, { size: 36, color: C.red, a: k.on(5, 99, 5.4) }); }
    M.forEach((p, i) => { S.circle(...p, 20, { fill: col[i] }); });
    S.tex('1 + \\frac{1}{2} = 1.5\\text{ m/s}', 1180, 400, { size: 56, color: C.yellow, a: k.on(7), p: k.p(7, 1.4, 0.8) }); S.tex('t = \\frac{3\\text{ m}}{1.5\\text{ m/s}} = 2\\text{ s}', 1180, 580, { size: 60, a: k.on(7), p: k.p(7, 1.6, 4) });
  },
};

// ---------------------------------------------------------------- aim at the falling target
const A0 = [1, 1], B0 = [13, 9], G = 9.81, aim = (speed, t) => { const d = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]); return [A0[0] + (B0[0] - A0[0]) / d * speed * t, A0[1] + (B0[1] - A0[1]) / d * speed * t - G * t * t / 2]; }, meet = (speed) => Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) / speed;
const target = {
  id: 'target', title: 'Aim at the falling coconut', lead: 'Choose the right point of view, and the curve disappears',
  beats: [
    { say: 'A coconut hangs in a tree. We throw a ball and aim exactly at it. In the same moment, the coconut lets go and falls.', secs: 8.5 },
    { say: 'Will the ball hit the coconut?', ask: { options: ['No, it flies over it', 'Yes', 'No, it flies below it'], right: 1 } },
    { say: 'It hits! Gravity bends the way of the ball, but it pulls the coconut down just as much.', secs: 7.5 },
    { say: 'We could write down the equations for both, and solve them. But there is a much nicer way.', secs: 7 },
    { say: 'Jump! Fall together with them. Seen from there, nobody is falling any more.', secs: 6.5 },
    { say: 'The coconut stands still. And the ball flies in a straight line, exactly at it. Of course it hits.', secs: 7.5 },
    { say: 'It does not even matter how fast the ball is. A slower one meets the coconut a little farther down.', secs: 8 },
    { say: 'The idea: choose the point of view in which the question is easy. Einstein built a whole theory on this falling view.' },
  ],
  facts: () => [18, 15, 22].map((v) => { const t = meet(v), p = aim(v, t); return [`ball with ${v} m/s is where the coconut is`, Math.hypot(p[0] - B0[0], p[1] - (B0[1] - G * t * t / 2)), 0, 1e-9]; }),
  next: { label: 'Throw balls in the Motion lab', go: 'physics/motion', params: { scene: 'throw' } },
  draw(S, k) {
    const X = (x) => 130 + x * 84, Y = (y) => 830 - y * 76, slow = 0.34, T = (i, v, wait = 1) => Math.min(meet(v), Math.max(0, k.since(i) - wait) * slow), fall = k.b === 4 || k.b === 5 ? 1 : 0, v = k.b === 6 ? 15 : 18, t = k.b === 2 ? T(2, 18, 0.8) : k.b === 3 ? meet(18) : k.b === 4 ? 0 : k.b === 5 ? T(5, 18, 0.6) : k.b === 6 ? T(6, 15, 0.8) : k.b === 7 ? T(7, 18, 1) : k.b === 0 && k.since(0) > 5 ? 0 : 0, drop = G * t * t / 2, shift = fall ? drop : 0;
    if (fall) for (let i = 0; i < 26; i++) { const x = (i * 263) % 1560 + 20, q = 900 - ((i * 137 + k.t * 520) % 1000); S.line(x, q, x, q + 70, { color: C.blue, w: 3, a: 0.22 * k.on(4, 6) }); }      // the air rushes up
    const gy = Y(0) - shift * 76; S.ground(60, 1540, Math.min(890, gy)); const trunk = X(14.2); S.line(trunk, gy, trunk - 20, Y(10) - shift * 76, { color: '#8a6a4a', w: 22 }); for (const a of [-2.7, -2.2, -0.9, -0.4, 0.1]) S.path([[trunk - 20, Y(10) - shift * 76], [trunk - 20 + 90 * Math.cos(a), Y(10) - shift * 76 + 60 * Math.sin(a)], [trunk - 20 + 170 * Math.cos(a), Y(10) - shift * 76 + 70 * Math.sin(a) + 40]], { color: C.green, w: 12 });
    S.line(X(A0[0]), Y(A0[1]), X(B0[0]), Y(B0[1]), { color: C.dim, w: 3, dash: [12, 12], a: k.on(0, 99, 3) }); const pos = (s, sp) => { const p = aim(sp, s); return [X(p[0]), Y(p[1] + (fall ? G * s * s / 2 : 0))]; };
    if (t > 0) { S.path(Array.from({ length: 40 }, (_, i) => pos(t * i / 39, v)), { color: C.orange, w: 5, a: 0.7 }); if (!fall) S.line(X(B0[0]), Y(B0[1]), X(B0[0]), Y(B0[1] - drop), { color: C.yellow, w: 5, a: 0.5 }); } S.circle(...pos(t, v), 18, { fill: C.orange }); S.circle(X(B0[0]), Y(B0[1] - drop + shift), 26, { fill: C.yellow }); if (k.b === 0) S.arrow(X(A0[0]), Y(A0[1]), X(A0[0]) + 166, Y(A0[1]) - 100, { color: C.orange, w: 9, p: k.p(0, 1, 4) });
    if (t >= meet(v) - 1e-9 && k.b !== 3) { const q = pos(t, v), e = Math.min(1, (k.local % 50) / 50 + 0.4); for (let i = 0; i < 8; i++) { const a = i * 0.785; S.line(q[0] + 40 * Math.cos(a), q[1] + 40 * Math.sin(a), q[0] + 66 * Math.cos(a), q[1] + 66 * Math.sin(a), { color: C.ink, w: 5, a: e }); } }
    S.tex('y = v_{y}·t − \\frac{1}{2}·g·t^{2}', 430, 240, { size: 46, color: C.orange, a: k.on(3, 4, 1.5), p: k.p(3, 1.4, 1.5) }); S.tex('y = h − \\frac{1}{2}·g·t^{2}', 430, 360, { size: 46, color: C.yellow, a: k.on(3, 4, 2.8), p: k.p(3, 1.4, 2.8) }); S.text('falling together', 420, 170, { size: 44, color: C.blue, a: k.on(4, 6) }); S.text('no gravity here', 420, 236, { size: 38, color: C.dim, a: k.on(5, 6) });
  },
};

// ---------------------------------------------------------------- the fastest slide
const TILT = 32 * Math.PI / 180, P = [620, 130], FOOT = 520, slopeY = (x) => P[1] + FOOT + (x - P[0]) * Math.tan(TILT), chord = (f, s) => [P[0] - Math.sin(f) * s, P[1] + Math.cos(f) * s], reach = (f) => FOOT * Math.cos(TILT) / Math.cos(f - TILT), timeOf = (f) => Math.sqrt(2 * reach(f) / Math.cos(f));
const slide = {
  id: 'slide', title: 'The fastest slide', cover: 6, lead: 'Let all of them start at once',
  beats: [
    { say: 'From this point we want to build a straight slide to the slope below. Which slide is the fastest?', secs: 7 },
    { say: 'The shortest one is not very steep. The steepest one goes straight down, but it is longer. The best one must be somewhere in between.', secs: 9 },
    { say: 'Now a discovery of Galileo. Let beads slide in all directions, all at the same moment, without friction.', secs: 8 },
    { say: 'At every moment all the beads lie on one circle! And this circle grows and grows.', secs: 7.5 },
    { say: 'Why? A flatter slide is slower, and in the circle it is shorter by exactly the same factor: the cosine of its angle.', secs: 9 },
    { say: 'So we just watch the circle grow, until it touches the slope for the first time.', secs: 7.5 },
    { say: 'That is the fastest slide! No other bead can be down earlier, because all the others are still on the same circle, above the slope.', secs: 9 },
    { say: 'How much does this slide lean, compared with the slope?', ask: { options: ['Exactly half as much', 'Just as much', 'Twice as much'], right: 0 } },
    { say: 'Exactly half the angle, for every slope. You can read it from the circle, and we did not need a single derivative.' },
    { say: 'The idea: do not compare the slides one after the other. Ask where everybody is at the same moment.' },
  ],
  facts: () => { let best = 0, t = 1e9; for (let f = 0; f < 1.2; f += 1e-5) { const q = timeOf(f); if (q < t) { t = q; best = f; } } const d = 300, f = 0.6; return [['angle of the fastest slide, tried out', best, TILT / 2, 1e-3], ['shortest slide is perpendicular', reach(TILT) < reach(TILT / 2) && reach(TILT / 2) < reach(0) ? 1 : 0, 1], ['time along a chord is the same', Math.sqrt(2 * d * Math.cos(f) / (G * Math.cos(f))), Math.sqrt(2 * d / G)]]; },
  next: { label: 'Build slides in the Motion lab', go: 'physics/motion', params: { scene: 'ramp' } },
  draw(S, k) {
    const touch = FOOT * Math.cos(TILT) / (1 + Math.cos(TILT)), x0 = 90, x1 = 1120, best = TILT / 2; S.line(x0, slopeY(x0), x1, slopeY(x1), { color: C.edge, w: 7 });
    const grow = k.b === 2 ? Math.min(0.62, Math.max(0, k.since(2) - 2.5) ** 2 * 0.03) : k.b === 3 ? 0.25 + 0.6 * ease(k.since(3) / 7) : k.b === 4 ? 0.85 : k.b === 5 ? mix(0.1, 1, ease((k.since(5) - 0.5) / 6.2)) : k.b > 5 ? 1 : 0, r = touch * grow, D = 2 * r, way = (f, o) => S.line(...P, ...chord(f, reach(f)), o);
    if (k.b < 2) { way(TILT, { color: C.blue, w: 6, a: k.on(1), p: k.p(1, 1, 0.3) }); way(0, { color: C.orange, w: 6, a: k.on(1), p: k.p(1, 1, 3) }); S.text('shortest', P[0] - 300, P[1] + 210, { size: 34, color: C.blue, a: k.on(1, 2, 1) }); S.text('steepest', P[0] + 90, P[1] + 250, { size: 34, color: C.orange, a: k.on(1, 2, 3.6) }); if (k.b === 0) for (const f of [-0.35, 0, 0.3, 0.6, 0.85]) way(f, { color: C.dim, w: 3, a: 0.7, p: k.p(0, 1, 2 + f) }); }
    else { const dim = k.b >= 6 ? 0.25 : 0.6; for (let f = -1.3; f <= 1.31; f += 0.1625) { const l = Math.min(reach(f) > 0 ? reach(f) : 1e9, 900), s = D * Math.cos(f); S.line(...P, ...chord(f, Math.min(l, 640)), { color: C.dim, w: 2, a: dim * 0.5 }); if (D > 4) S.circle(...chord(f, s), 9, { fill: C.orange, a: dim + 0.3 }); } S.circle(P[0], P[1] + r, r, { color: C.yellow, w: 5, a: k.on(3) }); }
    if (k.b === 4) { const f = 0.65, q = chord(f, D * Math.cos(f)); S.line(...P, ...q, { color: C.orange, w: 7 }); S.line(P[0], P[1], P[0], P[1] + D, { color: C.blue, w: 7 }); S.line(...q, P[0], P[1] + D, { color: C.ink, w: 3, dash: [8, 8] }); S.tex('a = g·\\text{cos }\\c{yellow}{α}', 1330, 300, { size: 46, p: k.p(4, 1.2, 1.5) }); S.tex('s = d·\\text{cos }\\c{yellow}{α}', 1330, 400, { size: 46, p: k.p(4, 1.2, 4) }); S.tex('t = \\sqrt{\\frac{2·s}{a}} = \\sqrt{\\frac{2·d}{g}}', 1330, 560, { size: 46, p: k.p(4, 1.6, 6) }); }
    if (k.b >= 6) { way(best, { color: C.green, w: 9, p: k.p(6, 1.2) }); S.circle(...chord(best, reach(best)), 15, { fill: C.green, a: k.on(6, 99, 1) }); S.text('the fastest', 1290, 420, { size: 46, color: C.green, a: k.on(6, 8, 1) }); }
    if (k.b >= 8) { S.line(P[0], P[1], P[0], P[1] + 330, { color: C.ink, w: 3, dash: [10, 10], a: k.on(8) }); const A = (rad, from, to, color, c) => S.path(Array.from({ length: 21 }, (_, i) => { const q = mix(from, to, i / 20); return [c[0] - Math.sin(q) * rad, c[1] + Math.cos(q) * rad]; }), { color, w: 6, a: k.on(8) }); A(150, 0, best, C.green, P); const c = [P[0], P[1] + touch], q = chord(best, reach(best)); S.line(...c, ...q, { color: C.yellow, w: 4, a: k.on(8) }); A(80, 0, TILT, C.yellow, c); S.tex('\\c{green}{\\text{angle of the slide}} = \\frac{1}{2} · \\c{yellow}{\\text{angle of the slope}}', 1250, 330, { size: 32, a: k.on(8), p: k.p(8, 1.8, 1.5) }); }
    S.circle(...P, 14, { fill: C.ink });
  },
};

// ---------------------------------------------------------------- the worst moment
const spring = (S, x0, x1, y, o) => { const n = 11, P2 = [[x0, y], [x0 + 12, y]]; for (let i = 0; i < n; i++) P2.push([x0 + 12 + (x1 - x0 - 24) * (i + 0.5) / n, y + (i % 2 ? 15 : -15)]); S.path([...P2, [x1 - 12, y], [x1, y]], { w: 3, color: C.dim, ...o }); };
const OM = [2, 3];      // the left ball swings twice while the right one swings three times
const worst = {
  id: 'worst', title: 'The worst moment', cover: 6, lead: 'When you do not have to solve the motion at all',
  beats: [
    { say: 'Two balls sit between two springs on a smooth board. A thread holds them together. It pulls with the force F, so both springs are stretched.', secs: 9 },
    { say: 'Now we burn the thread. The balls swing, each in its own rhythm, and shake the board.', secs: 7 },
    { say: 'How much friction does the floor need, so that the board never slips?', secs: 6 },
    { say: 'You could write down the whole swinging, second by second. But nobody asks for that. What is the worst that can happen?', secs: 8.5 },
    { say: 'Each spring can pull or push at the board with at most F, just as strongly as at the start.', secs: 7 },
    { say: 'Both of them push and pull all the time. When is it the worst for the board?', ask: { options: ['When both forces point in the same direction', 'When they point against each other', 'Right when the thread burns'], right: 0 } },
    { say: 'When both point in the same direction with full strength. Sooner or later that moment comes. Then the board feels 2 F.', secs: 8.5 },
    { say: 'If the friction can hold 2 F, it can hold everything else. That is the whole answer.', secs: 8 },
    { say: 'The idea: if something must never happen, do not follow the whole story. Find the worst moment, and check only that one.' },
  ],
  facts: () => { let most = 0; const M = 3, m1 = 1.5, m2 = 0.75, F = 4; for (let t = 0; t < 20; t += 1e-4) most = Math.max(most, Math.abs(F * Math.cos(OM[0] * t) - F * Math.cos(OM[1] * t))); const mu = 2 * F / ((M + m1 + m2) * G); return [['largest force on the board, looked for in time', most / F, 2, 1e-6], ['friction at the limit holds 2 F', mu * (M + m1 + m2) * G, 2 * F], ['worst moment', Math.cos(OM[0] * Math.PI) - Math.cos(OM[1] * Math.PI), 2]]; },
  next: { label: 'Watch forces with real springs in the Motion lab', go: 'physics/motion', params: {} },
  draw(S, k) {
    const y = 400, x0 = 300, x1 = 1300, A = 130, rest = [610, 990], speed = 0.55, t = k.b === 0 ? 0 : k.b < 6 ? Math.max(0, k.since(1) - 1.6) * speed * 2 : k.b === 6 ? Math.min(Math.PI, Math.max(0, k.since(6) - 0.5) * 0.9) : k.b === 7 ? Math.PI : Math.PI + Math.max(0, k.since(8) - 0.5) * 1.1, c1 = Math.cos(OM[0] * t), c2 = Math.cos(OM[1] * t), b1 = rest[0] + A * c1, b2 = rest[1] - A * c2;
    S.ground(120, 1480, y + 130); S.rect(x0, y + 42, x1 - x0, 86, { fill: C.bar, color: C.edge, w: 4 }); for (const x of [x0, x1 - 20]) S.rect(x, y - 60, 20, 102, { fill: C.edge }); spring(S, x0 + 20, b1 - 42, y); spring(S, b2 + 30, x1 - 20, y);
    S.line(b1, y, b2, y, { color: C.yellow, w: 5, a: 1 - k.p(1, 0.5, 0.9) }); S.tex('F', 802, y - 16, { size: 44, color: C.yellow, a: k.on(0, 1, 4) }); if (k.b === 1 && k.local < 1.9) for (let i = 0; i < 5; i++) S.circle(800 + 10 * Math.sin(k.t * 11 + i * 2), y - 8 - i * 9, 15 - i * 2.5, { fill: i < 2 ? C.yellow : C.orange, a: Math.min(1, k.local * 3) * (1 - ease((k.local - 1.2) / 0.6)) });
    S.circle(b1, y, 42, { fill: C.orange }); S.circle(b2, y + 12, 30, { fill: C.blue }); S.tex('m_{1}', b1, y - 66, { size: 40, color: C.orange, a: k.on(0, 1, 1) }); S.tex('m_{2}', b2, y - 66, { size: 40, color: C.blue, a: k.on(0, 1, 1) }); S.tex('M', 800, y + 100, { size: 44 });
    // what the springs do to the two walls of the board
    const a = k.on(4), u = 130; S.arrow(x0 + 10, y - 110, x0 + 10 + u * c1, y - 110, { color: C.orange, w: 10, a }); S.arrow(x1 - 10, y - 110, x1 - 10 - u * c2, y - 110, { color: C.blue, w: 10, a }); S.text('at most F', x0, y - 160, { size: 34, color: C.orange, a }); S.text('at most F', x1, y - 160, { size: 34, color: C.blue, a });
    S.text('What is the worst moment?', 800, 680, { size: 50, color: C.yellow, a: k.on(3, 4, 4) }); S.arrow(800, 610, 800 + u * (c1 - c2), 610, { color: C.yellow, w: 14, a: k.on(5) }); S.text('both together', 800, 664, { size: 34, color: C.yellow, a: k.on(5, 7) }); S.tex('\\c{yellow}{2·F}', 800, 740, { size: 64, a: k.on(6, 7, 4.5) });
    S.tex('\\text{friction } μ·(M + m_{1} + m_{2})·g ≥ \\c{yellow}{2·F}', 800, 715, { size: 46, a: k.on(7), p: k.p(7, 1.8, 1) }); S.tex('μ = \\frac{2·F}{(M + m_{1} + m_{2})·g}', 800, 820, { size: 46, a: k.on(7), p: k.p(7, 1.6, 4), box: C.yellow });
  },
};

// ---------------------------------------------------------------- the siren
/** Rings of sound: one starts every `every` seconds where the source is, and grows with speed c. */
const rings = (S, s, where, c, every, o) => { for (let n = Math.max(0, Math.ceil((s - 1500 / c) / every)); n * every <= s; n++) { const r = c * (s - n * every); S.circle(...where(n * every), r, { color: C.blue, w: 3, ...o, a: (o?.a ?? 1) * Math.max(0, 0.9 - r / 1700) }); } };
const ambulance = (S, x, y, a = 1) => { S.rect(x - 62, y - 62, 124, 50, { fill: C.ink, a }); S.rect(x + 20, y - 54, 32, 18, { fill: C.blue, a }); S.rect(x - 30, y - 50, 8, 26, { fill: C.red, a }); S.rect(x - 39, y - 41, 26, 8, { fill: C.red, a }); S.rect(x - 8, y - 74, 20, 12, { fill: C.blue, a }); for (const d of [-36, 36]) S.circle(x + d, y - 10, 12, { fill: C.dim, a }); };
const siren = {
  id: 'siren', title: 'The siren that changes its tone', lead: 'Do not ask the ear, count the waves', cover: 2,
  beats: [
    { say: 'An ambulance drives past you. First the siren sounds higher, and then suddenly lower. Who changes the tone?', secs: 8 },
    { say: 'Not the siren. It always makes the same tone: 500 waves in every second. Standing still, it sends them out evenly in all directions.', secs: 9.5 },
    { say: 'But when it drives, every new wave starts a little farther ahead. In front the waves get squeezed together. Behind, they get stretched.', secs: 9.5 },
    { say: 'How much higher does it sound? Do not think about ears. Just take one single second, and count the waves.', secs: 7 },
    { say: 'In this second, the first wave runs 340 meters. The ambulance follows it, 34 meters far.', secs: 7.5 },
    { say: 'So 500 waves have to share the 306 meters between them.', secs: 6 },
    { say: 'But they still run past you with 340 meters per second. So you hear 556 waves in a second, instead of 500. That is the higher tone.', secs: 9.5 },
    { say: 'And what happens if something flies exactly as fast as its own sound?', ask: { options: ['All its waves pile up at its nose', 'Its sound disappears', 'It sounds completely normal'], right: 0 } },
    { say: 'All the waves pile up into one wall. And if it flies even faster, it drags this wall along like a wedge. When the wedge passes you, you hear a bang.', secs: 11 },
    { say: 'The idea: if something changes on its way, do not follow it. Count how many there are, and how much room they have.' },
  ],
  facts: () => { const c = 340, v = 34, f = 500, hear = (way) => { const at = (n) => n / f + Math.abs(2000 * way - v * n / f) / c; return 1000 / (at(1000) - at(0)); }; return [['room in front', c - v, 306], ['tone in front, waves followed one by one', hear(1), 556, 1e-3], ['tone behind', hear(-1), 500 / 1.1, 1e-6], ['half the angle of the wedge at 1.6 times the speed of sound', Math.asin(1 / 1.6), 0.675, 1e-2]]; },
  next: { label: 'Drive a source through the Wave tank', go: 'physics/waves', params: {} },
  draw(S, k) {
    const gy = 560, ear = [800, 760], count = k.b >= 3 && k.b < 7;
    if (k.b === 0) { const s = k.local, x = (t) => 60 + t * 190; S.line(60, gy, 1540, gy, { color: C.edge, w: 5 }); rings(S, s, (t) => [x(t), gy - 40], 340, 0.3); ambulance(S, x(s), gy); person(S, ...ear); S.text('higher', 1010, 740, { size: 50, color: C.orange, a: k.on(0, 1, 1) * (1 - ease((s - 4.2) / 0.5)) }); S.text('lower', 1010, 740, { size: 50, color: C.purple, a: k.on(0, 1, 5) }); }
    if (k.b === 1) { rings(S, k.local, () => [800, 420], 170, 0.45); ambulance(S, 800, 460); S.text('500 waves per second', 800, 840, { size: 42, color: C.blue, a: k.on(1, 2, 3) }); }
    if (k.b === 2) { const x = (t) => 420 + t * 66; rings(S, k.local, (t) => [x(t), 420], 170, 0.45); ambulance(S, x(k.local), 460); S.text('stretched', 190, 840, { size: 42, color: C.purple, a: k.on(2, 3, 5.5) }); S.text('squeezed', 1400, 840, { size: 42, color: C.orange, a: k.on(2, 3, 3.5) }); S.text('(drawn much faster than a real ambulance)', 800, 840, { size: 28, color: C.dim, a: k.on(2, 3, 1) }); }
    if (count) {
      const X = (m) => 160 + m * 3.5, p = k.b === 3 ? 0 : k.p(4, 3.2, 1.2), a = k.on(3), n = 34, y = 400; S.line(X(0) - 40, y + 10, X(340) + 70, y + 10, { color: C.edge, w: 5, a }); S.text('one second', 800, 200, { size: 54, color: C.yellow, a: k.on(3, 4, 3) });
      for (let i = 0; i < n; i++) { const start = 34 * i / n, now = start + 340 * (p - i / n); if (p > 0 && i / n <= p) S.line(X(now), y - 150, X(now), y - 74, { color: C.blue, w: 5, a }); } ambulance(S, X(34 * p) - 62, y + 10, a);
      const d = (m0, m1, yy, text, color, q) => { if (q < 0.004) return; S.line(X(m0), yy, X(m1), yy, { color, w: 5, a: q }); for (const m of [m0, m1]) S.line(X(m), yy - 12, X(m), yy + 12, { color, w: 4, a: q }); S.text(text, X((m0 + m1) / 2), yy + 48, { size: 38, color, a: q }); }; d(0, 340, 560, '340 m', C.blue, k.on(4, 99, 4)); d(0, 34, 470, '34 m', C.orange, k.on(4, 99, 5)); d(34, 340, 470, '500 waves in 306 m', C.yellow, k.on(5, 99, 0.6));
      S.tex('f = 500 · \\frac{\\c{blue}{340}}{\\c{yellow}{306}} = 556\\text{ per second}', 800, 750, { size: 60, a: k.on(6), p: k.p(6, 1.8, 2.5) });
    }
    if (k.b >= 7) { const late = k.b === 8 && k.local > 5, s = k.b === 7 ? 0.01 : k.b === 9 ? 5 : late ? Math.min(5, (k.local - 5) * 0.85) : k.local, m = late || k.b === 9 ? 1.6 : 1, x = (t) => 260 + t * 150 * m, q = (t) => [x(t), 430]; rings(S, s, q, 150, 0.35); const nose = x(s); if (m > 1) { const A = Math.asin(1 / m), l = 900; for (const e of [1, -1]) S.line(nose, 430, nose - l * Math.cos(A), 430 + e * l * Math.sin(A), { color: C.yellow, w: 7, a: Math.min(1, s) }); } else S.line(nose, 430 - 300 * Math.min(1, s / 4), nose, 430 + 300 * Math.min(1, s / 4), { color: C.yellow, w: 8, a: Math.min(1, s / 2) }); S.path([[nose, 430], [nose - 46, 418], [nose - 70, 372], [nose - 92, 372], [nose - 84, 418], [nose - 130, 422], [nose - 130, 438], [nose - 84, 442], [nose - 92, 488], [nose - 70, 488], [nose - 46, 442], [nose, 430]], { fill: C.ink, w: 0 }); S.text(m > 1 ? 'faster than sound' : 'as fast as sound', 1350, 830, { size: 44, color: C.yellow, a: k.on(7) }); }
  },
};
const person = (S, x, y) => { S.circle(x, y - 46, 26, { fill: C.orange }); S.path([[x - 44, y + 50], [x - 34, y - 8], [x + 34, y - 8], [x + 44, y + 50]], { fill: C.orange, w: 0 }); };

// ---------------------------------------------------------------- the endless ladder
const step1 = (n) => { let r = 2; for (let i = 1; i < n; i++) r = 1 + r / (1 + r); return r; }, GOLD = (1 + Math.sqrt(5)) / 2;
const zig = (S, x0, y0, x1, y1, o = {}) => { const P = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); for (let i = 0; i < 8; i++) { const f = 0.25 + 0.5 * (i + 0.5) / 8, q = i % 2 ? 15 : -15; P.push([x0 + dx * f - dy / l * q, y0 + dy * f + dx / l * q]); } P.splice(1, 0, [x0 + dx * 0.25, y0 + dy * 0.25]); S.path([...P, [x0 + dx * 0.75, y0 + dy * 0.75], [x1, y1]], { w: 5, color: C.ink, ...o }); };
const ladder = {
  id: 'ladder', title: 'The endless ladder', lead: 'How to calculate something that never stops', cover: 3,
  beats: [
    { say: 'This is a ladder of resistors. Each one has one ohm. And the ladder goes on for ever. What resistance do you measure at the front?', secs: 9.5 },
    { say: 'The hard way: take one step, then two, then three, and calculate again every time. The numbers settle down somewhere. But where exactly?', secs: 9.5 },
    { say: 'Now the nice way. Cover the first step with your hand. What do you still see?', ask: { options: ['A shorter ladder', 'Exactly the same ladder', 'Half a ladder'], right: 1 } },
    { say: 'Exactly the same ladder! It is endless, and if you take one step away, it is still endless.', secs: 7.5 },
    { say: 'So the rest must have the same resistance as the whole. We call it x. And we put one single resistor x in its place.', secs: 9 },
    { say: 'Now the circuit is tiny. First one ohm. Then one ohm and x, side by side. And all of it together has to be x again.', secs: 9.5 },
    { say: 'So x squared is x plus one. And the solution is 1.618. That is the golden ratio!', secs: 8.5 },
    { say: 'You find this number in the pentagon and in sunflowers. And here it hides in a pile of equal resistors.', secs: 7.5 },
    { say: 'The idea: if something never ends, look for a copy of it inside itself.' },
  ],
  facts: () => [['one step', step1(1), 2], ['two steps', step1(2), 1.667, 1e-3], ['three steps', step1(3), 1.625], ['four steps', step1(4), 1.619, 1e-3], ['a very long ladder', step1(60), GOLD], ['x = 1 + x / (1 + x)', 1 + GOLD / (1 + GOLD), GOLD], ['golden ratio', GOLD, 1.618, 1e-3]],
  next: { label: 'Build circuits in the Engineering lab', go: 'physics/lab', params: {} },
  draw(S, k) {
    const top = 260, bot = 500, x0 = 170, w = 200, X = (i) => x0 + i * w, small = k.p(4, 1.4, 3.6), rest = 1 - small, n = 6, lit = k.b === 1 ? Math.min(4, Math.floor(Math.max(0, k.local - 0.8) / 1.7) + 1) : 99, hand = k.on(2, 4);
    for (let i = 0; i < n; i++) { const a = (i === 0 ? 1 - 0.85 * hand : rest) * (i >= lit ? 0.2 : 1); zig(S, X(i), top, X(i + 1), top, { a }); zig(S, X(i + 1), top, X(i + 1), bot, { a }); S.line(X(i), bot, X(i + 1), bot, { w: 5, a }); for (const y of [top, bot]) S.circle(X(i + 1), y, 8, { fill: C.ink, a }); if (i === 0) { S.text('1 Ω', X(0.5), top - 34, { size: 34, color: C.dim, a }); S.text('1 Ω', X(1) - 52, (top + bot) / 2 + 12, { size: 34, color: C.dim, a }); } }
    S.text('…', X(n) + 60, (top + bot) / 2 + 10, { size: 90, a: rest * (k.b === 1 ? 0.2 : 1) }); for (const y of [top, bot]) S.circle(X(0), y, 13, { color: C.yellow, w: 5, fill: C.bg }); S.text('?', X(0) - 60, (top + bot) / 2 + 26, { size: 76, color: C.yellow, a: k.on(0, 4, 5) });
    const box = k.on(3); if (box > 0.004) { const r = mix(1500, 740, small); S.path([[X(1) + 34, top - 70], [r, top - 70], [r, bot + 50], [X(1) + 34, bot + 50], [X(1) + 34, top - 70]], { color: C.green, w: 5, dash: [16, 12], a: box * (1 - k.p(5, 0.6)), p: k.p(3, 2, 0.8) }); } S.text('the same ladder again', 950, bot + 112, { size: 42, color: C.green, a: k.on(3, 4, 2.5) });
    if (small > 0) { const xr = 620; S.line(X(1), top, xr, top, { w: 5, a: small }); S.line(X(1), bot, xr, bot, { w: 5, a: small }); zig(S, xr, top, xr, bot, { a: small, color: C.green, w: 7 }); S.tex('x', xr + 56, (top + bot) / 2 + 16, { size: 60, color: C.green, a: small }); S.tex('x', X(0) - 60, (top + bot) / 2 + 16, { size: 60, color: C.green, a: k.on(5) }); }
    [1, 2, 3, 4].forEach((s, i) => { const a = k.b === 1 && lit > i ? 1 : 0; S.text(`${s} ${s > 1 ? 'steps' : 'step'}`, 350 + i * 300, 650, { size: 34, color: C.dim, a }); S.text(`${[2, 1.667, 1.625, 1.619][i]} Ω`, 350 + i * 300, 710, { size: 46, color: i === 3 ? C.yellow : C.ink, a }); });
    S.tex('\\c{green}{x} = 1 + \\frac{1·\\c{green}{x}}{1 + \\c{green}{x}}', 1130, 300, { size: 64, a: k.on(5), p: k.p(5, 2, 2.5) }); S.tex('\\c{green}{x}^{2} = \\c{green}{x} + 1', 1130, 470, { size: 64, a: k.on(6), p: k.p(6, 1.2, 0.6) }); S.tex('\\c{green}{x} = \\frac{1 + \\sqrt{5}}{2} = 1.618…', 1130, 640, { size: 64, a: k.on(6), p: k.p(6, 1.6, 2.8), box: C.yellow });
    const a = k.on(7); if (a > 0.004) { const c = [300, 720], R = 130, P = Array.from({ length: 5 }, (_, i) => [c[0] + R * Math.sin(i * 1.25664), c[1] - R * Math.cos(i * 1.25664)]); S.path([...P, P[0]], { color: C.blue, w: 5, a }); S.line(...P[1], ...P[4], { color: C.yellow, w: 6, a }); S.line(...P[2], ...P[3], { color: C.blue, w: 9, a }); S.text('1.618', c[0], P[1][1] - 14, { size: 32, color: C.yellow, a }); S.text('1', c[0], P[2][1] - 16, { size: 32, color: C.blue, a }); for (let i = 0; i < 150; i++) { const r = 9.6 * Math.sqrt(i), q = i * 2.399963; S.circle(590 + 1.05 * r * Math.cos(q), 725 + 1.05 * r * Math.sin(q), 4, { fill: i % 2 ? C.yellow : C.orange, a: a * 0.9 }); } }
  },
};

// ---------------------------------------------------------------- hotter than half
/** Two streams in n small parts each pass each other; every meeting ends at the same temperature. Mean of both in the end. */
const pass = (n) => { const hot = Array(n).fill(100); let cold = 0; for (let j = 0; j < n; j++) { let c = 0; for (let i = n - 1; i >= 0; i--) { const m = (hot[n - 1 - i] + c) / 2; hot[n - 1 - i] = c = m; } cold += c; } return [cold / n, hot.reduce((a, b) => a + b, 0) / n]; };
const warm = (T) => tint('#3f7fe0', '#ff6a3d', T / 100);
const water = (S, x, y, liters, T, a = 1, name = '') => { const w = 220 * liters; if (a < 0.004) return; S.rect(x - w / 2, y - 200, w, 200, { fill: warm(T), a }); S.path([[x - w / 2, y - 230], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y - 230]], { color: C.ink, w: 5, a }); S.text(`${Math.round(T)}°`, x, y - 84, { size: liters < 1 ? 36 : 52, a }); if (name) S.text(name, x, y + 48, { size: 32, color: C.dim, a }); };
const swap = {
  id: 'swap', title: 'Hotter than half', lead: 'Can cold water end up hotter than the hot water?', cover: 5,
  beats: [
    { say: 'Here is one liter of hot water with 100 degrees, and one liter of cold water with 0 degrees. The hot one shall warm the cold one, but we must not mix them.', secs: 10 },
    { say: 'If we put them side by side and wait, both end at 50 degrees. Can the cold water get even warmer, without any extra heat?', ask: { options: ['No, 50 degrees is the limit', 'Yes, with a trick'], right: 1 } },
    { say: 'Yes! First, we pour the hot water into two cups, half a liter each.', secs: 6 },
    { say: 'The cold water meets only the first cup. Together they reach 33 degrees. Then we put this cup away.', secs: 8 },
    { say: 'Now it meets the second cup, which still has 100 degrees. Together they reach 56 degrees!', secs: 8 },
    { say: 'And the hot water? We pour its two cups together: 44 degrees. So the cold water is now hotter than the hot one!', secs: 8.5 },
    { say: 'Is this allowed? Yes. In every step, heat only flowed from hot to cold. And nothing was lost: 56 and 44 make 100.', secs: 8.5 },
    { say: 'Now split both of them into very many small parts, and let them stream past each other. Then they swap their temperatures almost completely.', secs: 9.5 },
    { say: 'Ducks do this in their legs. Warm blood on its way down heats the cold blood coming up. So a duck can stand on ice, and hardly loses any heat.', secs: 10 },
    { say: 'The idea: do not use up everything at once. In small steps, and in the right order, you get much more out of it.' },
  ],
  facts: () => { const a = 100 * 0.5 / 1.5, b = (a + 50) / 1.5; return [['after the first cup', a, 33.33, 1e-3], ['after the second cup', b, 55.56, 1e-3], ['both cups together', (a + b) / 2, 44.44, 1e-3], ['nothing is lost', b + (a + b) / 2, 100], ['many small parts: cold water ends above 90', pass(100)[0] > 90 ? 1 : 0, 1], ['many small parts: nothing is lost', pass(100)[0] + pass(100)[1], 100]]; },
  next: { label: 'Play with heat in the Sandbox', go: 'chem/sandbox', params: {} },
  draw(S, k) {
    const y = 540, one = 100 / 3, two = (one + 50) / 1.5;
    if (k.b < 2) { const c = k.p(1, 1), q = k.p(1, 2.4, 1); water(S, mix(520, 689, c), y, 1, mix(100, 50, q), 1, 'hot water'); water(S, mix(1080, 911, c), y, 1, mix(0, 50, q), 1, 'cold water'); S.text('1 liter', 520, 660, { size: 36, color: C.dim, a: k.on(0, 1, 1.5) }); S.text('1 liter', 1080, 660, { size: 36, color: C.dim, a: k.on(0, 1, 1.5) }); }
    else if (k.b < 7 || k.b === 9) {
      const last = k.b === 9, split = last ? 1 : k.p(2, 1.4, 1.5), c1 = last ? 1 : k.p(3, 1, 0.4), q1 = last ? 1 : k.p(3, 2, 1.4), off = last ? 1 : k.p(3, 1, 5.6), c2 = last ? 1 : k.p(4, 1, 0.4), q2 = last ? 1 : k.p(4, 2, 1.4), join = last ? 1 : k.p(5, 1.2, 0.8), T = mix(mix(0, one, q1), two, q2), xc = 460;
      water(S, xc, y, 1, T, 1, 'cold water'); if (split < 1) water(S, 1100, y, 1, 100, 1 - split); const hx = xc + 110 + 55 + 4, A = [mix(mix(1000, hx, c1), 1320, off), y + 260 * Math.sin(Math.PI * off)], B = [mix(1160, hx, c2), y]; if (join < 1) { water(S, mix(A[0], 1155, join), A[1], 0.5, mix(100, one, q1), split * (1 - join)); water(S, mix(B[0], 1045, join), B[1], 0.5, mix(100, two, q2), split * (1 - join)); } water(S, 1100, y, 1, (one + two) / 2, join, 'hot water');
      S.tex('56 + 44 = 100', 780, 720, { size: 64, a: k.on(6, 7), p: k.p(6, 1.4, 4) }); S.text('warmer than half', 780, 720, { size: 48, color: C.yellow, a: k.on(4, 6, 4) });
    } else if (k.b === 7) {
      const n = 40, x0 = 260, w = 1080 / n, s = k.local * 1.6, a = k.on(7); [[300, 1], [400, -1]].forEach(([py, d]) => { for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; S.rect(x0 + i * w, py, w + 1, 76, { fill: warm(d > 0 ? 97 - 94 * f + 1.5 : 94 - 94 * f), a }); } for (let i = 0; i < 9; i++) { const f = ((i + d * s * 0.5) / 9 % 1 + 1) % 1, x = x0 + 1080 * f; if (f > 0.03 && f < 0.97) S.arrow(x - d * 22, py + 38, x + d * 22, py + 38, { color: C.ink, w: 5, a: a * 0.7 }); } });
      S.text('100°', 190, 352, { size: 44, color: C.orange, a }); S.text('cooled down', 1462, 352, { size: 32, color: C.blue, a }); S.text('0°', 1400, 452, { size: 44, color: C.blue, a }); S.text('warmed up', 160, 452, { size: 32, color: C.orange, a }); S.text('hot', 800, 270, { size: 40, color: C.dim, a }); S.text('cold', 800, 530, { size: 40, color: C.dim, a });
    } else {
      const a = k.on(8), s = k.local; S.path(Array.from({ length: 40 }, (_, i) => { const q = i / 39 * 2 * Math.PI; return [560 + 250 * Math.cos(q) * (Math.cos(q) < 0 ? 1.12 : 1), 250 + 130 * Math.sin(q)]; }), { fill: '#c9a35f', w: 0, a }); S.circle(810, 130, 76, { fill: '#3f8f5f', a }); S.path([[872, 108], [960, 138], [872, 158]], { fill: C.orange, w: 0, a }); S.circle(832, 112, 9, { fill: C.bg, a }); S.rect(520, 375, 84, 330, { fill: '#e08a3c', fa: 0.35, a }); S.path([[520, 705], [660, 705], [604, 670], [520, 670]], { fill: '#e08a3c', fa: 0.5, w: 0, a }); S.rect(200, 708, 760, 34, { fill: '#bfe6ff', a }); S.text('ice', 300, 790, { size: 36, color: C.blue, a });
      // the leg, large
      const X = 1180, y0 = 190, h = 500, n = 30; S.line(606, 380, X - 70, y0, { color: C.dim, w: 2, a }); S.line(606, 700, X - 70, y0 + h, { color: C.dim, w: 2, a }); [[0, 1], [110, -1]].forEach(([dx, d]) => { for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; S.rect(X - 60 + dx, y0 + i * h / n, 90, h / n + 1, { fill: warm(d > 0 ? 96 - 90 * f : 92 - 90 * f), a }); } for (let i = 0; i < 5; i++) { const f = ((i + d * s * 0.5) / 5 % 1 + 1) % 1; if (f > 0.05 && f < 0.95) S.arrow(X - 15 + dx, y0 + h * f - d * 20, X - 15 + dx, y0 + h * f + d * 20, { color: C.ink, w: 5, a: a * 0.8 }); } }); S.text('body: warm', X + 40, y0 - 30, { size: 36, color: C.orange, a }); S.text('foot: cold', X + 40, y0 + h + 52, { size: 36, color: C.blue, a });
    }
  },
};

export const ADVANCED = [bee, mice, target, slide, worst, siren, ladder, swap];
