// Basics: one picture, one idea. beats: what is said; ask: a question that stops the class until somebody guesses. draw(S, k) paints the
// board at any time k (see stage.js). facts(): numbers that the class claims, worked out again by classes.test.mjs: [what, worked out, claimed].
import { C, mix, ease, bead } from './stage.js';
import { gas } from './gas.js';

const car = (S, x, y, color, a = 1) => { S.rect(x - 46, y - 34, 92, 24, { fill: color, a }); S.path([[x - 26, y - 34], [x - 16, y - 54], [x + 16, y - 54], [x + 30, y - 34]], { fill: color, w: 0, a }); for (const d of [-25, 25]) S.circle(x + d, y - 9, 10, { fill: C.ink, a }); };
const person = (S, x, y, color, h, lean = 0, arms = 0, side = 1, a = 1) => { const top = y - h; S.circle(x + lean * 30, top + h * 0.1, h * 0.1, { fill: color, a }); S.line(x + lean * 24, top + h * 0.22, x, y - h * 0.42, { color, w: 11, a }); S.line(x, y - h * 0.42, x - 20, y - 6, { color, w: 9, a }); S.line(x, y - h * 0.42, x + 22, y - 6, { color, w: 9, a }); S.line(x + lean * 20, top + h * 0.3, x + side * (26 + 46 * arms), top + h * (0.44 - 0.08 * arms), { color, w: 8, a }); S.line(x - 36, y, x + 38, y, { color: C.ink, w: 4, a }); };

// ---------------------------------------------------------------- speed
const speed = {
  id: 'speed', title: 'Speed is a slope', lead: 'How a graph tells you how fast something is',
  beats: [
    { say: 'A car drives along a road. Every second, we mark where it is.', secs: 7 },
    { say: 'The marks are equally far apart. In every second the car gets equally far. That is a steady speed.' },
    { say: 'Now we draw a graph. Time goes to the right, and distance goes up.' },
    { say: 'Every mark becomes a point, and all the points lie on a straight line.', secs: 7.5 },
    { say: 'A faster car gets farther in the same time. So its line is steeper.', secs: 7 },
    { say: 'Look at this line. It starts flat, and gets steeper and steeper. What does this car do?', ask: { options: ['It stands still', 'It gets faster and faster', 'It drives up a hill'], right: 1 } },
    { say: 'It gets faster! In every second it gets farther than in the second before.', secs: 7.5 },
    { say: 'So in such a graph, speed is simply the slope: how far up, divided by how far to the right.' },
  ],
  facts: () => [['steady car after 6 s', 10 * 6, 60], ['faster car after 3 s', 20 * 3, 60], ['third car after 6 s', 0.5 * (120 / 36) * 36, 60], ['slope of the blue line', 60 / 6, 10]],
  next: { label: 'Draw your own graph in the Motion lab', go: 'physics/motion', params: { scene: 'ramp' } },
  draw(S, k) {
    const road = 210, X = (m) => 190 + m * 20, third = (t) => 60 * (t / 6) ** 2, loop = (i, d = 6) => Math.min(6, Math.max(0, k.since(i) * 6 / d));
    S.line(120, road, 1480, road, { color: C.edge, w: 5 }); for (let m = 0; m <= 60; m += 10) { S.line(X(m), road, X(m), road + 12, { color: C.edge, w: 3 }); S.text(`${m} m`, X(m), road + 46, { size: 26, color: C.dim }); }
    const graph = k.on(2), [GX, GY] = S.axes({ x: 250, y: 800, w: 1050, h: 430, sx: 170, sy: 430 / 60, nx: 'time', ny: 'distance', a: graph, p: k.p(2, 1.6), ticks: { x: [1, 2, 3, 4, 5, 6].map((v) => [v, `${v} s`]), y: [[20, '20 m'], [40, '40 m'], [60, '60 m']] } });
    const t = k.b < 3 ? loop(0) : loop(3), line = (f, color, p, to = 6) => S.path(Array.from({ length: 41 }, (_, i) => [GX(i * to / 40), GY(f(i * to / 40))]), { color, w: 6, p, a: color === C.blue ? 1 : 1 - 0.85 * k.p(7, 1) });
    if (k.b < 4) { for (let s = 0; s <= 6; s++) if (s <= t + 0.01) { S.circle(X(10 * s), road - 1, 9, { fill: C.blue }); if (k.b >= 3) { S.line(GX(s), GY(0), GX(s), GY(10 * s), { color: C.blue, w: 2, dash: [6, 8], a: 0.6 }); S.circle(GX(s), GY(10 * s), 11, { fill: C.blue }); } } car(S, X(10 * t), road, C.blue); for (let s = 1; s <= 6; s++) S.text('10 m', X(10 * s - 5), road - 90, { size: 26, color: C.yellow, a: k.on(1, 2, 0.25 * s) }); }
    if (k.b >= 3) line((v) => 10 * v, C.blue, k.b > 3 ? 1 : k.p(3, 1.5, 6), 6);
    if (k.b === 4) { const u = loop(4); car(S, X(10 * u), road, C.blue); car(S, X(20 * Math.min(3, u)), road, C.orange); } if (k.b >= 4) { line((v) => 20 * v, C.orange, k.p(4, 3), 3); S.text('20 m/s', GX(3) - 120, GY(60) - 14, { size: 32, color: C.orange, a: k.on(4, 7, 2.5) }); S.text('10 m/s', GX(6) + 20, GY(60) + 60, { size: 32, color: C.blue, a: k.on(4, 7, 1) }); }
    if (k.b >= 5) line(third, C.yellow, k.p(5, 2.5)); if (k.b >= 6) { const u = k.b === 6 ? loop(6) : 6; car(S, X(third(u)), road, C.yellow); for (let s = 0; s <= 6; s++) if (s <= u) S.circle(X(third(s)), road - 1, 9, { fill: C.yellow }); if (k.b === 6) S.circle(GX(u), GY(third(u)), 12, { fill: C.yellow }); }
    const a = k.on(7); S.line(GX(2), GY(20), GX(4), GY(20), { color: C.green, w: 5, a, p: k.p(7, 1, 1) }); S.line(GX(4), GY(20), GX(4), GY(40), { color: C.green, w: 5, a, p: k.p(7, 1, 2) }); S.text('2 s', GX(3), GY(20) + 40, { size: 32, color: C.green, a: k.on(7, 99, 1.6) }); S.text('20 m', GX(4) + 16, GY(30) + 10, { size: 32, color: C.green, a: k.on(7, 99, 2.6), align: 'left' });
    S.tex('v = \\frac{\\text{distance}}{\\text{time}} = \\frac{20\\text{ m}}{2\\text{ s}} = 10\\text{ m/s}', 640, 400, { size: 42, p: k.p(7, 1.8, 3.4), a, color: C.ink });
  },
};

// ---------------------------------------------------------------- falling
const falling = {
  id: 'falling', title: 'One, three, five, seven', cover: 6, lead: 'The hidden pattern in everything that falls',
  beats: [
    { say: 'We drop a ball, and look at it once every second.', secs: 6.5 },
    { say: 'In the first second it falls 5 meters. Then 15 meters, then 25, then 35.', secs: 7 },
    { say: 'Do you see it? That is one, three, five and seven times five meters. Galileo found this pattern more than 400 years ago.' },
    { say: 'But why? Gravity makes the ball faster by about 10 meters per second, in every second. So the speed grows along a straight line.', secs: 8.5 },
    { say: 'In a tiny moment, the distance is speed times time. That is a thin strip below the line.' },
    { say: 'All strips together fill the triangle. So the area of the triangle is the distance.' },
    { say: 'And now look at the small triangles. In the first second there is one. In the next one three. Then five. Then seven.', secs: 9 },
    { say: 'The area is half the width times the height. That gives the famous formula.', secs: 7 },
    { say: 'You drop a stone into a well, and it hits the water after 3 seconds. How deep is the well?', ask: { options: ['30 meters', '45 meters', '90 meters'], right: 1 } },
    { say: 'Three seconds are nine small triangles, and each of them is 5 meters. So the well is 45 meters deep.' },
  ],
  facts: () => [['first second', 0.5 * 10 * 1, 5], ['second second', 0.5 * 10 * (4 - 1), 15], ['third second', 0.5 * 10 * (9 - 4), 25], ['fourth second', 0.5 * 10 * (16 - 9), 35], ['well', 0.5 * 10 * 9, 45], ['small triangle', 0.5 * 1 * 10, 5]],
  next: { label: 'Lesson: what makes things fast?', go: 'physics/motion', params: { lesson: 'speed' } },
  draw(S, k) {
    const Y = (m) => 120 + m * 8.9, x = 230, t = k.b === 0 ? Math.min(4, Math.max(0, k.since(0) - 0.8)) : 4, side = k.b >= 3 ? 1 : 0;
    S.line(x - 70, Y(0), x + 70, Y(0), { color: C.edge, w: 5 }); for (let s = 0; s <= 4; s++) if (s <= t + 0.01) S.circle(x, Y(5 * s * s), 17, { fill: C.blue, fa: s === Math.ceil(t) ? 1 : 0.45 }); S.circle(x, Y(5 * t * t), 17, { fill: C.blue });
    const fade = 1 - 0.6 * ease(side); [5, 15, 25, 35].forEach((d, i) => { const a = k.on(1, 99, i * 1.1), y0 = Y(5 * i * i) + 4, y1 = Y(5 * (i + 1) ** 2) - 4; S.line(x + 46, y0, x + 46, y1, { color: C.yellow, w: 4, a }); S.text(`${d} m`, x + 66, (y0 + y1) / 2 + 11, { size: 34, color: C.yellow, align: 'left', a }); S.text(`= ${[1, 3, 5, 7][i]} × 5 m`, x + 168, (y0 + y1) / 2 + 11, { size: 34, color: C.orange, align: 'left', a: k.on(2, 99, i * 0.5) * fade }); });
    const a = k.on(3); if (a < 0.004) return; const [GX, GY] = S.axes({ x: 680, y: 790, w: 760, h: 560, sx: 190, sy: 14, nx: 'time', ny: 'speed', a, p: k.p(3, 1.5), ticks: { x: [1, 2, 3, 4].map((v) => [v, `${v} s`]), y: [10, 20, 30, 40].map((v) => [v, String(v)]) } });
    const fill = k.p(5, 2.2) * 4; S.path([[GX(0), GY(0)], [GX(fill), GY(0)], [GX(fill), GY(10 * fill)]], { fill: C.blue, fa: 0.28 * (1 - 0.5 * k.on(6)), w: 0, a: k.on(5, 8) });
    for (let i = 0, n = 26; i < n; i++) { const u = (i + 0.5) * 4 / n, q = k.on(4, 6, i * 0.06); S.rect(GX(u) - 190 * 2 / n + 2, GY(10 * u), 190 * 4 / n - 4, GY(0) - GY(10 * u), { fill: C.blue, fa: 0.45, a: q }); }
    const tri = (c, r, up, color, q) => { const A = up ? [[c, 10 * r], [c + 1, 10 * r], [c + 1, 10 * (r + 1)]] : [[c, 10 * r], [c, 10 * (r + 1)], [c + 1, 10 * (r + 1)]]; S.path([...A, A[0]].map(([u, v]) => [GX(u), GY(v)]), { fill: color, fa: 0.5, color, w: 2, a: q }); };
    const tone = [C.green, C.yellow, C.orange, C.purple]; for (let c = 0; c < 4; c++) { const q = k.on(6, 7, c * 1.5) + (c < 3 ? k.on(9, 99, c * 0.8) : 0); for (let r = 0; r <= c; r++) { tri(c, r, true, tone[c], q); if (r < c) tri(c, r, false, tone[c], q); } S.text(String(2 * c + 1), GX(c + 0.72), GY(10 * c + 10) - 22, { size: 44, color: tone[c], a: q }); }
    S.line(GX(0), GY(0), GX(4), GY(40), { color: C.orange, w: 7, p: k.p(3, 2, 2.4), a }); S.text('10 m/s faster every second', GX(1.55), GY(33), { size: 32, color: C.orange, a: k.on(3, 4, 4) }); S.text('strip = speed × time', GX(1.5), GY(33), { size: 32, color: C.blue, a: k.on(4, 6, 1.2) });
    S.tex('s = \\frac{1}{2} · t · g·t = \\frac{1}{2}·g·t^{2}', 1040, 130, { size: 54, p: k.p(7, 2, 0.8), a: k.on(7, 9), color: C.ink }); S.tex('\\frac{1}{2}·10·3^{2} = 45\\text{ m}', 1040, 130, { size: 54, color: C.green, p: k.p(9, 1.4, 3), a: k.on(9) });
  },
};

// ---------------------------------------------------------------- forces
const forces = {
  id: 'forces', title: 'Forces add up like arrows', cover: 2, lead: 'From two pulls to F = m·a',
  beats: [
    { say: 'A force is a push or a pull. We draw it as an arrow. It points where the force pulls, and the longer it is, the stronger the force.' },
    { say: 'Now two ropes pull at the same box, in different directions. Where will it go?' },
    { say: 'Put the second arrow at the tip of the first one. The way from the start to the end is the sum.', secs: 7.5 },
    { say: 'This single arrow does exactly the same as the other two together.', secs: 6 },
    { say: 'What if the arrows lead back to where they started? Then the sum is zero, and the speed does not change. What rests keeps resting, and what glides keeps gliding.' },
    { say: 'But if something is left over, the speed changes. More force changes it faster, and more mass changes it more slowly.' },
    { say: 'You push two shopping carts equally hard. One is empty, the full one has three times its mass. What does the full one do?', ask: { options: ['It gets faster three times as slowly', 'It gets faster just like the empty one', 'It does not move at all'], right: 0 } },
    { say: 'The same force, but three times the mass: that gives one third of the acceleration.', secs: 7 },
  ],
  facts: () => [['sum of 3 and 4 at a right angle', Math.hypot(3, 4), 5], ['a third', (6 / 3) / (6 / 1), 1 / 3], ['closed triangle x', 300 - 180 - 120, 0]],
  next: { label: 'Lesson: forces at work, in newtons', go: 'physics/motion', params: { lesson: 'forces' } },
  draw(S, k) {
    const go = k.b >= 3 && k.b < 4 ? ease(k.since(3) / 5) : 0, bx = 560 + 260 * go, by = 640 - 195 * go, u = 92, box = (x, y, a) => { S.rect(x - 52, y - 52, 104, 104, { fill: C.bar, color: C.edge, w: 4, a }); };
    const first = 1 - k.on(4); if (first > 0.004) {
      box(bx, by, first); const l = 4 * u * k.p(0, 1.6, 2); if (k.b === 0) { const s = 4 * u * (k.since(0) < 6 ? 1 : 1 + 0.35 * Math.sin((k.since(0) - 6) * 2)); S.arrow(bx + 52, by, bx + 52 + Math.min(l, s), by, { color: C.orange, w: 10 }); S.text('stronger', bx + 300, by - 40, { size: 32, color: C.dim, a: k.on(0, 1, 6) }); }
      if (k.b >= 1) { S.arrow(bx, by, bx + 4 * u, by, { color: C.orange, w: 10, a: first }); const m = k.p(2, 1.8, 1), q = k.p(1, 1.2, 0.6); S.arrow(bx + 4 * u * m, by, bx + 4 * u * m, by - 3 * u, { color: C.blue, w: 10, p: q, a: first }); if (m > 0) S.arrow(bx, by, bx, by - 3 * u, { color: C.blue, w: 6, a: 0.3 * first }); S.arrow(bx, by, bx + 4 * u, by - 3 * u, { color: C.yellow, w: 11, p: k.p(2, 1.4, 3.4), a: first }); S.text('sum', bx + 2 * u - 40, by - 1.5 * u - 30, { size: 38, color: C.yellow, a: k.on(2, 4, 4.4) * first }); }
      S.circle(560, 640, 8, { fill: C.dim, a: first * k.on(3) });
    }
    const z = k.on(4, 5); if (z > 0.004) { const P = [[380, 620], [680, 620], [500, 400]], col = [C.orange, C.blue, C.green]; P.forEach((p, i) => S.arrow(...p, ...P[(i + 1) % 3], { color: col[i], w: 10, p: k.p(4, 0.9, 0.6 + i * 0.9), a: z })); S.text('sum = 0', 530, 720, { size: 44, color: C.yellow, a: z * k.on(4, 5, 3.6) }); const gx = 950 + ((k.since(4) * 75) % 520); S.line(930, 420, 1500, 420, { color: C.edge, w: 4, a: z }); S.rect(1160, 340, 80, 78, { fill: C.bar, color: C.edge, a: z }); S.text('rests', 1200, 310, { size: 32, color: C.dim, a: z }); S.line(930, 640, 1500, 640, { color: C.blue, w: 4, a: z }); S.circle(gx, 614, 24, { fill: C.ink, a: z }); S.text('glides on', 1200, 560, { size: 32, color: C.dim, a: z }); }
    const e = k.on(5); if (e > 0.004) {
      const t = k.b === 5 ? Math.max(0, k.since(5) - 2) % 4 : k.b === 7 ? Math.min(3.2, Math.max(0, k.since(7) - 0.6)) : 0, carts = [[1, 360, C.blue], [3, 610, C.orange]]; for (const [m, y, color] of carts) { const x = 430 + 80 * t * t / m; S.line(200, y + 62, 1420, y + 62, { color: C.edge, w: 4, a: e }); if (x < 1370) { for (let n = 0; n < m; n++) S.rect(x - 50, y - 6 - n * 58 + 2, 100, 54, { fill: color, fa: 0.85, a: e }); for (const d of [-30, 30]) S.circle(x + d, y + 52, 9, { fill: C.ink, a: e }); S.arrow(x - 190, y + 20, x - 58, y + 20, { color: C.yellow, w: 10, a: e }); } S.text(m === 1 ? 'm' : '3 m', 130, y + 30, { size: 42, color, a: e }); }
      S.tex('\\c{yellow}{F} = m · a', 800, 800, { size: 66, p: k.p(5, 1.4, 3), a: k.on(5, 7) }); S.tex('a = \\frac{\\c{yellow}{F}}{3·m} = \\frac{1}{3}·\\frac{\\c{yellow}{F}}{m}', 800, 800, { size: 58, p: k.p(7, 1.6, 1.5), a: k.on(7) });
    }
  },
};

// ---------------------------------------------------------------- energy
const valley = (x) => 5 * (1 - Math.sin(Math.PI * x / 10)) , flat = (x) => (x < 5 ? valley(x) : 5 * (1 - Math.cos(Math.PI * (x - 5) / 18)) / 2), ride = bead(valley, 0.02, 9.98, 9.81), ride2 = bead(flat, 0.02, 22.9, 9.81);
const energy = {
  id: 'energy', title: 'Height is stored speed', lead: 'Energy only changes its form',
  beats: [
    { say: 'A ball rolls down into a valley, and gets faster and faster. Where does the speed come from?', secs: 6 },
    { say: 'It comes from the height. Up there, energy is stored. We draw it as a blue bar.' },
    { say: 'On the way down, blue turns into orange: the energy of motion. The whole bar always stays equally tall.' },
    { say: 'On the other side, everything goes backwards. If nothing rubs, the ball gets exactly as high as it started.' },
    { say: 'Now we make the other side much flatter. How high will the ball get?', ask: { options: ['Not as high as before', 'Exactly as high as before', 'Higher than before'], right: 1 } },
    { say: 'Exactly as high! It just has to go a longer way. The shape of the track does not matter, only the height.', secs: 9 },
    { say: 'At the lowest point, all of the height has become motion. So the two energies are equal.', secs: 6.5 },
    { say: 'The mass stands on both sides, so it cancels. Starting from 5 meters, everything is 10 meters per second fast, heavy or light.', secs: 8.5 },
  ],
  facts: () => [['speed after 5 m', Math.sqrt(2 * 10 * 5), 10], ['valley: height at the other end', valley(9.98), valley(0.02), 0.02], ['flat side: height at the end', flat(22.9), 5, 0.02]],
  next: { label: 'Build your own valley in the Motion lab', go: 'physics/motion', params: { scene: 'hills' } },
  draw(S, k) {
    const wide = k.b >= 4 ? k.p(4, 1.6) : 0, f = wide > 0 ? flat : valley, u = mix(92, 46, wide), end = wide > 0 ? 23 : 10, X = (x) => 190 + x * u, Y = (y) => 640 - y * 62, t = k.since(0), slow = k.b === 2 ? 0.75 : 1;
    const phase = k.b < 4 ? (k.b === 1 ? 0 : (k.b === 0 ? Math.max(0, t - 0.8) : k.since(2)) * slow) : k.b === 5 ? Math.min(ride2.time, Math.max(0, k.since(5) - 0.4)) : k.b >= 6 ? Math.min(ride2.time, 1e9) : 0, low = k.b >= 6, x = low ? 5 : wide > 0 ? ride2(phase) : ride(phase), h = f(x) / 5;
    S.path(Array.from({ length: 91 }, (_, i) => { const q = end * i / 90; return [X(q), Y(f(q)) + 20]; }), { color: C.edge, w: 8 }); S.line(X(0), Y(5), X(end), Y(5), { color: C.dim, w: 2, dash: [10, 10], a: Math.max(k.on(3), 0) }); S.circle(X(x), Y(f(x)) - 2, 20, { fill: C.ink });
    const a = k.on(1), bx = 1330, H = 400, by = 620; S.rect(bx, by - H, 110, H, { color: C.edge, w: 4, a }); S.rect(bx + 4, by - H + 4, 102, (H - 8) * h, { fill: C.blue, a }); S.rect(bx + 4, by - H + 4 + (H - 8) * h, 102, (H - 8) * (1 - h), { fill: C.orange, a }); S.text('height', bx + 55, by - H - 24, { size: 32, color: C.blue, a }); S.text('motion', bx + 55, by + 44, { size: 32, color: C.orange, a: k.on(2) });
    S.arrow(X(0) - 40, Y(0), X(0) - 40, Y(5), { color: C.blue, w: 4, a: k.on(1) }); S.text('5 m', X(0) - 92, Y(2.5), { size: 32, color: C.blue, a: k.on(1) }); if (low) S.arrow(X(5), Y(0) - 2, X(5) + 170, Y(0) - 2, { color: C.orange, w: 9, p: k.p(6, 1), a: k.on(6) });
    S.tex('\\c{blue}{m·g·h} = \\c{orange}{\\frac{1}{2}·m·v^{2}}', 640, 800, { size: 62, p: k.p(6, 1.8, 1.6), a: k.on(6, 7) }); S.tex('v = \\sqrt{2·g·h} = \\sqrt{2·10·5} = 10\\text{ m/s}', 680, 800, { size: 58, p: k.p(7, 2.2, 1.6), a: k.on(7) });
  },
};

// ---------------------------------------------------------------- momentum
const momentum = {
  id: 'momentum', title: 'Pushing off', lead: 'Why a rocket can fly where there is nothing to push against',
  beats: [
    { say: 'Two skaters stand on the ice. She has 50 kilograms, and he has 75.' },
    { say: 'They push each other. What happens?', secs: 5.5 },
    { say: 'Both of them glide away, but she is faster: 3 meters per second, and he only 2. Why?' },
    { say: 'The push is equally strong on both, and it lasts equally long. So both get the same amount of motion, in opposite directions.' },
    { say: 'This amount is called momentum: mass times speed. 50 times 3 is 150. And 75 times 2 is 150, too.', secs: 8 },
    { say: 'At the start everything was at rest: zero. And 150 to the left plus 150 to the right is zero, too. Momentum never gets lost.' },
    { say: 'In empty space there is nothing to push against. How can a rocket get faster there?', ask: { options: ['It cannot', 'It throws gas out at the back', 'It waits for a planet'], right: 1 } },
    { say: 'It throws gas out at the back. The gas gets momentum backwards, so the rocket gets the same momentum forward. Just like the skaters.' },
  ],
  facts: () => [['her momentum', 50 * 3, 150], ['his momentum', 75 * 2, 150], ['sum', 75 * 2 - 50 * 3, 0]],
  next: { label: 'Lesson: what happens in collisions?', go: 'physics/motion', params: { lesson: 'speed', level: 1 } },
  draw(S, k) {
    const ice = 560, t = k.b === 1 ? Math.max(0, k.since(1) - 1.6) : k.b >= 2 && k.b < 6 ? 3.4 : 0, s = Math.min(t, 3.4), a = 1 - k.on(6), L = 730 - 3 * 41 * s, R = 870 + 2 * 41 * s, arms = k.b >= 1 ? 1 : 0;
    if (a > 0.004) { S.line(90, ice, 1510, ice, { color: C.blue, w: 5, a }); person(S, L, ice, C.orange, 250, 0.1, arms, 1, a); person(S, R, ice, C.blue, 290, -0.1, arms, -1, a); S.text('50 kg', L, ice + 54, { size: 36, color: C.orange, a }); S.text('75 kg', R, ice + 54, { size: 36, color: C.blue, a });
      const v = k.on(2) * a; S.arrow(L - 50, ice - 130, L - 50 - 150, ice - 130, { color: C.orange, w: 9, a: v }); S.text('3 m/s', L - 130, ice - 160, { size: 36, color: C.orange, a: v }); S.arrow(R + 56, ice - 130, R + 56 + 100, ice - 130, { color: C.blue, w: 9, a: v }); S.text('2 m/s', R + 110, ice - 160, { size: 36, color: C.blue, a: v });
      const f = k.on(3, 4) * a; S.arrow(790, 190, 560, 190, { color: C.yellow, w: 11, a: f, p: k.p(3, 1) }); S.arrow(810, 190, 1040, 190, { color: C.yellow, w: 11, a: f, p: k.p(3, 1) }); S.text('the same push', 800, 140, { size: 36, color: C.yellow, a: f });
      const m = k.on(4) * a, q = k.p(4, 1.2, 2.2), q2 = k.p(4, 1.2, 4.6); S.rect(390, 830 - 180 * q, 150, 180 * q, { fill: C.orange, fa: 0.8, a: m }); S.rect(980, 830 - 120 * q2, 225, 120 * q2, { fill: C.blue, fa: 0.8, a: m }); S.tex('50·3 = 150', 250, 760, { size: 42, color: C.orange, a: m, p: q }); S.tex('75·2 = 150', 1350, 790, { size: 42, color: C.blue, a: m, p: q2 }); S.tex('\\c{orange}{−150} + \\c{blue}{150} = 0', 760, 770, { size: 46, a: k.on(5) * a, p: k.p(5, 1.6, 3) }); }
    const r = k.on(6); if (r > 0.004) { const go = k.b === 7 ? Math.max(0, k.since(7) - 0.8) : 0, x = 560 + Math.min(620, 9 * go * go), y = 400; for (let i = 0; i < 46; i++) S.circle((i * 397) % 1600, 90 + (i * 211) % 660, 2 + (i % 3), { fill: C.dim, a: r * 0.8 }); if (go > 0) for (let i = 0; i < 40; i++) { const age = (go * 1.6 + i / 40) % 1; S.circle(x - 120 - age * 380, y + Math.sin(i * 7) * (10 + 70 * age), 5 + 9 * age, { fill: C.orange, fa: 0.7 * (1 - age), a: r }); }
      S.path([[x - 110, y - 46], [x + 70, y - 46], [x + 160, y], [x + 70, y + 46], [x - 110, y + 46], [x - 110, y - 46]], { fill: C.ink, w: 0, a: r }); S.path([[x - 110, y - 46], [x - 150, y - 90], [x - 60, y - 46]], { fill: C.red, w: 0, a: r }); S.path([[x - 110, y + 46], [x - 150, y + 90], [x - 60, y + 46]], { fill: C.red, w: 0, a: r }); S.circle(x + 50, y, 20, { fill: C.blue, a: r }); S.arrow(x - 30, 560, x + 190, 560, { color: C.blue, w: 10, a: k.on(7, 99, 3) }); S.arrow(x - 90, 560, x - 310, 560, { color: C.orange, w: 10, a: k.on(7, 99, 2) }); S.tex('m_{1}·v_{1} + m_{2}·v_{2} = 0', 800, 760, { size: 60, p: k.p(7, 1.8, 4), a: k.on(7) }); }
  },
};

// ---------------------------------------------------------------- circle
const circle = {
  id: 'circle', title: 'Why a circle needs a force', lead: 'And where v² / r comes from',
  beats: [
    { say: 'A ball goes around on a string, always equally fast. So is there any force at all?', secs: 6.5 },
    { say: 'Look at its velocity: an arrow that shows where it is going. The arrow is always equally long, but it keeps turning.', secs: 8 },
    { say: 'Let us collect all these arrows at one point. Their tips run around a circle of their own.', secs: 8 },
    { say: 'So the velocity changes all the time, and the change always points toward the center. That is where the string has to pull.' },
    { say: 'How fast does it change? In one round, the tip goes once around its circle: 2 pi times v.' },
    { say: 'And one round takes 2 pi r divided by v, the length of the way divided by the speed.' },
    { say: 'Divide one by the other, and you have the acceleration: v squared over r. Twice as fast needs four times the force.', secs: 9 },
    { say: 'Now the string breaks. Where does the ball fly?', ask: { options: ['Outward, away from the center', 'Straight ahead', 'It keeps going around'], right: 1 } },
    { say: 'Straight ahead! Without the string nothing changes its velocity any more.', secs: 6 },
  ],
  facts: () => { const r = 2, v = 3, w = v / r, dt = 1e-5; return [['v²/r against the change of the arrow', Math.hypot(Math.cos(w * dt) * v - v, Math.sin(w * dt) * v) / dt, v * v / r, 1e-4], ['2πv / (2πr/v)', 2 * Math.PI * v / (2 * Math.PI * r / v), v * v / r]]; },
  next: { label: 'Send a ball through a loop', go: 'physics/motion', params: { challenge: 'loop' } },
  draw(S, k) {
    const w = 1.25, c = [470, 430], r = 220, cut = k.since(8) - 1.1, th = w * Math.min(0, cut) - Math.PI / 2, px = c[0] + r * Math.cos(th), py = c[1] - r * Math.sin(th), vx = -Math.sin(th), vy = -Math.cos(th), fly = Math.max(0, cut) * r * w, x = px + vx * fly, y = py + vy * fly, v = 150;
    S.circle(...c, r, { color: C.bar, w: 4, dash: [10, 12] }); S.circle(...c, 9, { fill: C.dim }); if (cut < 0) S.line(...c, x, y, { color: C.dim, w: 4 }); else S.line(...c, c[0] + (px - c[0]) * 0.55, c[1] + (py - c[1]) * 0.55 + Math.min(60, cut * 60), { color: C.dim, w: 4 });
    S.arrow(x, y, x + vx * v, y + vy * v, { color: C.orange, w: 9, a: k.on(1) }); if (cut < 0) S.arrow(x, y, x + (c[0] - x) * 0.5, y + (c[1] - y) * 0.5, { color: C.yellow, w: 9, a: k.on(3) }); S.circle(x, y, 22, { fill: C.blue }); S.text('v', x + vx * (v + 34), y + vy * (v + 34) + 10, { size: 40, color: C.orange, a: x < 1340 ? k.on(1) : 0 });
    const b = [1130, 330], a = k.on(2, 7), R = 150, shown = Math.min(1, Math.max(0, k.since(2) - 0.6) * w / 6.283); const from = w * (cut - k.since(2) + 0.6) - Math.PI / 2, tip = (q) => [b[0] - Math.sin(q) * R, b[1] - Math.cos(q) * R], run = Math.min(6.283, Math.max(0, th - from)); S.path(Array.from({ length: 61 }, (_, i) => tip(from + run * i / 60)), { color: C.orange, w: 3, a }); for (let i = 0; i < 16; i++) if (run > i * 0.3927) S.arrow(...b, ...tip(from + i * 0.3927), { color: C.orange, w: 3, a: a * 0.35 }); S.arrow(...b, b[0] + vx * R, b[1] + vy * R, { color: C.orange, w: 9, a }); S.arrow(b[0] + vx * R, b[1] + vy * R, b[0] + vx * R + vy * 84, b[1] + vy * R - vx * 84, { color: C.yellow, w: 8, a: a * k.on(3) }); S.text('all velocities', b[0], b[1] - R - 92, { size: 34, color: C.dim, a });
    S.tex('\\text{the tip goes } \\c{orange}{2·π·v}', 1130, 640, { size: 46, a: k.on(4, 7), p: k.p(4, 1.4, 2) }); S.tex('\\text{in the time } \\c{blue}{\\frac{2·π·r}{v}}', 1130, 725, { size: 46, a: k.on(5, 7), p: k.p(5, 1.4, 1) }); S.tex('\\c{yellow}{a} = \\frac{2·π·v}{2·π·r / v} = \\frac{v^{2}}{r}', 1130, 845, { size: 50, a: k.on(6, 7), p: k.p(6, 1.8, 1.4) }); S.tex('\\c{yellow}{a} = \\frac{v^{2}}{r}', 1130, 430, { size: 84, a: k.on(7) });
  },
};

// ---------------------------------------------------------------- waves
const bump = (x, c, h, s = 62) => h * Math.exp(-(((x - c) / s) ** 2));
const wave = {
  id: 'wave', title: 'What a wave carries', lead: 'Everything moves on, and nothing goes along', cover: 3,
  beats: [
    { say: 'Somebody shakes a rope once, and a bump runs along it. But what is really moving here?', secs: 7 },
    { say: 'Look at the yellow point. It goes up, comes down again, and stays where it was. The rope does not travel. Only the bump does.', secs: 9 },
    { say: 'Now we keep shaking, and get a whole chain of waves. From one crest to the next is one wavelength.', secs: 7.5 },
    { say: 'While the yellow point goes down and up once, the wave moves on by exactly one wavelength.', secs: 7.5 },
    { say: 'So the speed is the wavelength times the number of waves per second. This number is called the frequency.', secs: 7.5 },
    { say: 'Now we shake twice as fast. It is the same rope, so the waves run just as fast as before. What changes?', ask: { options: ['The waves get half as long', 'The waves get twice as long', 'The waves get twice as high'], right: 0 } },
    { say: 'They get half as long. Twice as many waves per second, but each of them covers only half the way.', secs: 9.5 },
    { say: 'And when two bumps meet? They add up for a moment. Then each one runs on, as if nothing had happened.', secs: 8 },
    { say: 'Sound, light, and even earthquakes are waves. And this little formula works for all of them.', secs: 7 },
  ],
  facts: () => [['slow shaking', 4 * 0.5, 2], ['fast shaking', 2 * 1, 2], ['the note A in air', 0.77 * 440, 340, 0.01], ['radio', 3 * 100e6, 299792458, 0.01]],
  next: { label: 'Make your own waves in the Wave tank', go: 'physics/waves', params: {} },
  draw(S, k) {
    const y0 = 420, x0 = 120, x1 = 1480, P = 800, v = 160, L = 320, slow = 0.35, tau = k.gone([0, 0, slow, 1, 1, 1, 1, 1, 1]) - slow * (k.since(2) - k.since(3)) - 1, crest = P + v * tau;
    const front = x0 + v * (k.since(6) - 0.4), old = (x) => 2 * Math.PI * (x - crest) / L, sine = (x) => 90 * Math.cos(k.b === 6 && x < front ? old(front) + 2 * Math.PI * (x - front) / (L / 2) : old(x)), one = x0 - 160 + (k.since(0) * 250) % 1700, u = Math.max(0, k.since(7) - 0.4) % 6.4, l = 150 + 230 * u, r = 1450 - 230 * u;
    const a0 = 1 - k.p(2, 0.8), a1 = Math.max(k.p(2, 1.2) * (1 - k.p(7, 0.4)), k.p(8, 1)), a2 = k.b === 7 ? 1 : 0, Y = (x) => y0 - a0 * bump(x, one, 130) - a1 * sine(x) - a2 * (bump(x, l, 120) + bump(x, r, 75)), line = (f, o) => S.path(Array.from({ length: 273 }, (_, i) => { const x = x0 + i * 5; return [x, f(x)]; }), o);
    S.line(x0, y0, x1, y0, { color: C.bar, w: 3, dash: [8, 12] }); if (k.b === 7) { line((x) => y0 - bump(x, l, 120), { color: C.orange, w: 3, dash: [6, 10] }); line((x) => y0 - bump(x, r, 75), { color: C.green, w: 3, dash: [6, 10] }); } line(Y, { color: C.blue, w: 8 });
    const py = k.on(1, 7); S.line(P, y0 - 150, P, y0 + 150, { color: C.yellow, w: 2, dash: [6, 10], a: 0.5 * py }); S.circle(P, Y(P), 17, { fill: C.yellow, a: py });
    const m = k.on(2, 3, 1.2), c0 = crest; S.line(c0, y0 - 130, c0 + L, y0 - 130, { color: C.orange, w: 5, a: m, p: k.p(2, 1, 1.4) }); for (const x of [c0, c0 + L]) S.line(x, y0 - 142, x, y0 - 96, { color: C.orange, w: 4, a: m }); S.tex('λ', c0 + L / 2, y0 - 152, { size: 56, color: C.orange, a: m });
    const q = Math.max(0, Math.min(1, tau / 2)), e = k.on(3, 5, 0.9); S.line(P, y0 - 130, P + L * (k.b === 3 ? q : 1), y0 - 130, { color: C.orange, w: 5, a: e }); S.circle(P + L * (k.b === 3 ? q : 1), y0 - 130, 9, { fill: C.orange, a: e }); S.tex('λ', P + L / 2, y0 - 152, { size: 56, color: C.orange, a: k.on(3, 5, 2.6) });
    S.tex('v = \\c{orange}{λ}·\\c{yellow}{f}', 800, 690, { size: 84, a: k.on(4), p: k.p(4, 1.4, 1.5) }); S.tex('\\c{orange}{4\\text{ m}} · \\c{yellow}{0.5\\text{ per second}} = 2\\text{ m/s}', 800, 790, { size: 46, a: k.on(4, 6, 4) }); S.tex('\\c{orange}{2\\text{ m}} · \\c{yellow}{1\\text{ per second}} = 2\\text{ m/s}', 800, 790, { size: 46, a: k.on(6, 7, 3) });
    S.tex('\\text{sound: } \\c{orange}{0.77\\text{ m}} · \\c{yellow}{440\\text{ per second}} ≈ 340\\text{ m/s}', 800, 780, { size: 40, a: k.on(8, 99, 0.8) }); S.tex('\\text{radio: } \\c{orange}{3\\text{ m}} · \\c{yellow}{100\\text{ million per second}} ≈ 300\\text{ 000 km/s}', 800, 850, { size: 40, a: k.on(8, 99, 2) });
  },
};

// ---------------------------------------------------------------- electricity
/** Points every `gap` along a closed way, moved on by s. */
const beads = (way, s, count) => { const L = [0]; for (let i = 1; i <= way.length; i++) { const a = way[i - 1], b = way[i % way.length]; L.push(L.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1])); } const all = L.at(-1); return Array.from({ length: count }, (_, i) => { const d = (((s + i * all / count) % all) + all) % all, n = L.findIndex((q) => q > d), a = way[n - 1], b = way[n % way.length], f = (d - L[n - 1]) / (L[n] - L[n - 1]); return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; }); };
const rough = (S, x0, y0, x1, y1, h, o) => { const n = 12, l = Math.hypot(x1 - x0, y1 - y0), nx = (y0 - y1) / l, ny = (x1 - x0) / l, P = [[x0, y0]]; for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, q = i % 2 ? h : -h; P.push([mix(x0, x1, f) + nx * q, mix(y0, y1, f) + ny * q]); } S.path([...P, [x1, y1]], o); };
const lamp = (S, x, y, light, o = {}) => { S.circle(x, y, 44 + 60 * light, { fill: C.yellow, fa: 0.22 * Math.min(1, light * 1.5), ...o }); S.rect(x - 12, y + 30, 24, 22, { fill: C.dim, ...o }); S.circle(x, y, 34, { fill: C.bar, ...o }); S.circle(x, y, 34, { fill: C.yellow, fa: 0.1 + 0.9 * light, color: C.edge, w: 3, ...o }); };
const current = {
  id: 'current', title: 'Electricity runs downhill', lead: 'Voltage, current and resistance as a slide', cover: 2,
  beats: [
    { say: 'A battery lifts electric charge, just like a pump lifts water. How high it lifts the charge is the voltage.', secs: 7 },
    { say: 'Up there, the charge runs along the wire, and loses almost no height.', secs: 6 },
    { say: 'Then it has to go through a lamp. Think of a rough slide. Here the charge loses all of its height, and the energy becomes light and heat.', secs: 9 },
    { say: 'How much charge comes by in every second is called the current.', secs: 6.5 },
    { say: 'More voltage makes the slide steeper, so more current runs. More resistance makes it rougher, so less current runs. That is Ohm’s law.', secs: 10 },
    { say: 'Now we put two equal lamps into the circuit, one after the other. How bright are they?', ask: { options: ['Both darker than one alone', 'Both as bright as one alone', 'Only the first one shines'], right: 0 } },
    { say: 'Both are darker. Each lamp gets only half of the height. And through two lamps in a row, only half of the current runs.', secs: 8.5 },
    { say: 'And side by side? Then each lamp has a slide of its own, with the full height. Both are as bright as one alone. But the battery has to lift twice as much.', secs: 10 },
    { say: 'That is why the lamps in a house are connected side by side. If one is switched off, the others stay bright.' },
  ],
  facts: () => { const V = 6, R = 3; return [['one lamp', V / R, 2], ['two in a row: current', V / (2 * R), 1], ['light of each lamp in a row', (V / (2 * R)) ** 2 * R / (V * V / R), 1 / 4], ['side by side: current from the battery', V / R + V / R, 4]]; },
  next: { label: 'Build real circuits in the Engineering lab', go: 'physics/lab', params: {} },
  draw(S, k) {
    const s4 = k.b === 4 ? k.local : 0, more = k.b === 4 ? ease((s4 - 0.8) / 0.8) * (1 - ease((s4 - 4) / 0.7)) : 0, harder = k.b === 4 ? ease((s4 - 5) / 0.8) : 0, bot = 690, top = 300 - 90 * more, mid = (top + bot) / 2, xl = 300, kind = k.b < 5 ? 0 : k.b < 7 ? 1 : 2, v = 150;
    const go = k.gone([v, v, v, v, v, 0, v / 2, v, v]) + 90 * Math.max(0, Math.min(3.4, s4 - 0.9)) - 100 * Math.max(0, s4 - 5.3), ways = kind === 0 ? [[[xl, bot], [xl, top], [980, top], [1230, bot]]] : kind === 1 ? [[[xl, bot], [xl, top], [940, top], [1060, mid], [1160, mid], [1280, bot]]] : [[[xl, bot], [xl, top], [720, top], [970, bot]], [[xl, bot], [xl, top], [1120, top], [1370, bot]]];
    for (const w of ways) { for (let i = 1; i < w.length; i++) { const a = w[i], b = w[(i + 1) % w.length]; if (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1) rough(S, ...a, ...b, 9 + 9 * harder, { color: C.purple, w: 6 }); else S.line(...a, ...b, { color: C.edge, w: 6 }); } }
    S.rect(xl - 34, top - 6, 68, bot - top + 12, { fill: C.bar, color: C.edge, w: 4 }); S.text('+', xl, top - 24, { size: 44, color: C.orange }); S.text('−', xl, bot + 50, { size: 44, color: C.blue });
    ways.forEach((w, n) => beads(w, go + n * 42, kind === 2 ? (n ? 27 : 21) : 26).forEach(([x, y]) => S.circle(x, y - (Math.abs(x - xl) < 1 ? 0 : 15), 12, { fill: C.orange })));
    S.arrow(xl - 90, bot, xl - 90, top, { color: C.yellow, w: 8, p: k.p(0, 1.2, 2.5) }); S.tex('V', xl - 140, mid + 16, { size: 60, color: C.yellow, a: k.on(0, 99, 3.4) });
    const glow = kind === 0 ? (k.b < 2 ? 0 : 0.6 * (1 + 0.6 * more) * (1 - 0.6 * harder) * k.p(2, 1, 1.5)) : kind === 1 ? (k.b === 5 ? 0 : 0.15) : 0.6; if (kind === 0) { lamp(S, 1210, mid - 80, glow, { a: k.on(2, 99, 0.6) }); S.tex('R', 1020, mid + 40, { size: 60, color: C.purple, a: k.on(4, 5) }); } else if (kind === 1) { lamp(S, 1090, (top + mid) / 2 - 40, glow); lamp(S, 1310, (mid + bot) / 2 - 40, glow); if (k.b === 5) { S.text('?', 1090, top - 20, { size: 60, color: C.yellow }); S.text('?', 1310, mid - 20, { size: 60, color: C.yellow }); } S.line(700, mid, 920, mid, { color: C.yellow, w: 3, dash: [8, 8], a: k.on(6) }); S.text('half the height', 720, mid - 20, { size: 34, color: C.yellow, a: k.on(6) }); S.text('half the current', 620, top - 40, { size: 34, color: C.orange, a: k.on(6, 7, 3) }); } else { lamp(S, 950, mid - 80, glow); lamp(S, 1350, mid - 80, glow); S.text('twice the current', 510, top - 40, { size: 34, color: C.orange, a: k.on(7, 8, 6) }); }
    S.line(700, top - 60, 700, top + 12, { color: C.ink, w: 4, a: k.on(3, 5) }); S.tex('I', 700, top - 76, { size: 60, color: C.orange, a: k.on(3, 5) }); S.tex('\\c{orange}{I} = \\frac{\\c{yellow}{V}}{\\c{purple}{R}}', 650, 520, { size: 84, a: k.on(4, 5), p: k.p(4, 1.4, 1) }); S.text('in a row: a quarter of the light each', 800, 820, { size: 38, color: C.dim, a: k.on(6, 7, 4.5) }); S.text('side by side: full light', 800, 820, { size: 38, color: C.dim, a: k.on(7, 99, 3) });
  },
};

// ---------------------------------------------------------------- heat
const GW = 1000, GH = 540, recorded = new Map();
const alone = () => { if (!recorded.has(1)) recorded.set(1, gas({ w: GW, h: GH, r: 13, groups: [{ n: 64, x0: 0, x1: GW, v: 190 }], secs: 45 })); return recorded.get(1); };
const pair = (open) => { const key = Math.round(open * 30) / 30; if (!recorded.has(key)) recorded.set(key, gas({ w: GW, h: GH, r: 13, groups: [{ n: 40, x0: 0, x1: GW / 2, v: 80 }, { n: 40, x0: GW / 2, x1: GW, v: 290 }], open: key, secs: key + 24 })); return recorded.get(key); };
const heat = {
  id: 'heat', title: 'Heat is motion', lead: 'What temperature and pressure really are', cover: 2,
  beats: [
    { say: 'Look at a gas very, very closely. It is made of tiny particles that fly around and bump into each other, all the time.', secs: 8 },
    { say: 'The temperature tells you how wildly they move. In a cold gas they are slow. In a hot gas they are fast.', secs: 8 },
    { say: 'Now we open the wall between them. What will happen?', ask: { options: ['The fast ones get slower, the slow ones faster', 'Hot and cold stay apart', 'All of them get faster'], right: 0 } },
    { say: 'In most crashes, the fast one gives some of its motion to the slow one. After a while, both kinds move equally wildly.', secs: 11 },
    { say: 'So heat is motion that is passed on, from hot to cold. On its own, it never flows back.', secs: 8 },
    { say: 'Every bump against the wall is a tiny push. All these pushes together are the pressure.', secs: 7.5 },
    { say: 'Heat the gas, and the particles hit harder, and more often. So the pressure rises.', secs: 7.5 },
    { say: 'Cool it down, and they get slower and slower. At minus 273 degrees, there is almost no motion left. Nothing can be colder than that.', secs: 10 },
  ],
  facts: () => { const g = pair(18), late = [0, 1].map((i) => (g.energy(39, i) + g.energy(36, i) + g.energy(33, i)) / 3), sum = (t) => g.energy(t, 0) + g.energy(t, 1); return [['hot is hotter at the start', g.energy(5, 1) / g.energy(5, 0) > 6 ? 1 : 0, 1], ['both kinds are equal in the end', late[0] / late[1], 1, 0.2], ['no energy is lost', sum(38) / sum(2), 1, 1e-6], ['twice the speed: pressure', 2 * 2, 4]]; },
  next: { label: 'Play with heat in the Sandbox', go: 'chem/sandbox', params: {} },
  draw(S, k) {
    const X = 130, Y = 130, two = k.b >= 1 && k.b < 5, s7 = Math.max(0, k.since(7) - 0.5), fast = k.b < 6 ? 1 : k.b === 6 ? 1.6 : 1.6 * Math.exp(-s7 / 1.8), T = fast * fast;
    S.rect(X, Y, GW, GH, { color: C.edge, w: 7 });
    if (two) {
      const open = k.since(1) - k.since(3) + 0.8, t = k.since(1), g = pair(open), P = g.at(t), up = ease((t - open + 0.3) / 0.6); S.line(X + GW / 2, Y + 4, X + GW / 2, Y + 4 + (GH - 8) * (1 - up), { color: C.edge, w: 9 }); P.forEach(([x, y], i) => S.circle(X + x, Y + y, 13, { fill: g.of[i] ? C.orange : C.blue }));
      S.text('cold', X + GW / 4, Y + GH + 54, { size: 42, color: C.blue, a: k.on(1, 3) }); S.text('hot', X + GW * 3 / 4, Y + GH + 54, { size: 42, color: C.orange, a: k.on(1, 3) }); const top = g.energy(1, 1) * 1.15; [0, 1].forEach((i) => { const h = 440 * g.energy(t, i) / top; S.rect(1230 + i * 130, Y + GH - h, 90, h, { fill: i ? C.orange : C.blue }); }); S.line(1210, Y + GH, 1470, Y + GH, { color: C.edge, w: 4 }); S.text('how wildly', 1340, Y + GH + 46, { size: 32, color: C.dim }); S.text('they move', 1340, Y + GH + 84, { size: 32, color: C.dim });
      S.text('hot', 420, 800, { size: 46, color: C.orange, a: k.on(4, 5) }); S.arrow(480, 786, 760, 786, { color: C.yellow, w: 12, p: k.p(4, 1, 1.5), a: k.on(4, 5) }); S.text('cold', 830, 800, { size: 46, color: C.blue, a: k.on(4, 5) });
    } else {
      const g = alone(), tau = k.gone([1, 0, 0, 0, 0, 1, 1.6]) + 1.6 * 0.5 * Math.min(1, Math.max(0, k.since(7)) * 2) + 1.6 * 1.8 * (1 - Math.exp(-s7 / 1.8)), P = g.at(tau), color = k.b === 0 ? C.blue : T > 1 ? C.orange : C.blue;
      if (k.b === 0) S.path(Array.from({ length: 80 }, (_, i) => g.at(Math.max(0, tau - 4 * (1 - i / 79)))[30]).map(([x, y]) => [X + x, Y + y]), { color: C.yellow, w: 4, a: 0.6 }); P.forEach(([x, y], i) => S.circle(X + x, Y + y, 13, { fill: k.b === 0 && i === 30 ? C.yellow : color }));
      if (k.b >= 5) { for (const q of g.hits) { const age = (tau - q.t) / fast; if (age < 0 || age > 0.35) continue; S.arrow(X + q.x, Y + q.y, X + q.x + q.dx * 46 * Math.sqrt(fast), Y + q.y + q.dy * 46 * Math.sqrt(fast), { color: C.yellow, w: 8, a: 1 - age / 0.35 }); } const now = k.b === 6 ? mix(1, T, k.p(6, 0.8)) : T; [C.orange, C.yellow].forEach((c, i) => S.rect(1235 + i * 180, Y + GH - 165 * now, 90, 165 * now, { fill: c })); S.line(1205, Y + GH, 1535, Y + GH, { color: C.edge, w: 4 }); S.text('temperature', 1280, Y + GH + 46, { size: 30, color: C.orange }); S.text('pressure', 1460, Y + GH + 46, { size: 30, color: C.yellow }); }
      S.tex('\\c{yellow}{p}·V = N·k·\\c{orange}{T}', 630, 810, { size: 64, a: k.on(6, 7), p: k.p(6, 1.4, 2.5) }); S.text('−273 °C', 630, 810, { size: 64, color: C.blue, a: k.on(7, 99, 3.5) });
    }
  },
};

export const BASICS = [speed, falling, forces, energy, momentum, circle, wave, current, heat];
