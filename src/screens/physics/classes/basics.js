// Basics: one picture, one idea. beats: what is said; ask: a question that stops the class until somebody guesses. draw(S, k) paints the
// board at any time k (see stage.js). facts(): numbers that the class claims, worked out again by classes.test.mjs: [what, worked out, claimed].
import { C, mix, ease, bead } from './stage.js';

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
    { say: 'In the first second it falls 5 meters. In the next one 15, then 25, then 35.', secs: 7 },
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
    const w = 1.25, c = [470, 430], r = 220, cut = k.b >= 8 ? k.since(8) - 1.1 : -1, t0 = k.t - Math.max(0, cut), th = w * t0, px = c[0] + r * Math.cos(th), py = c[1] - r * Math.sin(th), vx = -Math.sin(th), vy = -Math.cos(th), fly = Math.max(0, cut) * r * w, x = px + vx * fly, y = py + vy * fly, v = 150;
    S.circle(...c, r, { color: C.bar, w: 4, dash: [10, 12] }); S.circle(...c, 9, { fill: C.dim }); if (cut < 0) S.line(...c, x, y, { color: C.dim, w: 4 }); else S.line(...c, c[0] + (px - c[0]) * 0.55, c[1] + (py - c[1]) * 0.55 + Math.min(60, cut * 60), { color: C.dim, w: 4 });
    S.arrow(x, y, x + vx * v, y + vy * v, { color: C.orange, w: 9, a: k.on(1) }); if (cut < 0) S.arrow(x, y, x + (c[0] - x) * 0.5, y + (c[1] - y) * 0.5, { color: C.yellow, w: 9, a: k.on(3) }); S.circle(x, y, 22, { fill: C.blue }); S.text('v', x + vx * (v + 34), y + vy * (v + 34) + 10, { size: 40, color: C.orange, a: x < 1340 ? k.on(1) : 0 });
    const b = [1130, 330], a = k.on(2, 7), R = 150, shown = Math.min(1, Math.max(0, k.since(2) - 0.6) * w / 6.283); const from = w * (k.t - k.since(2) + 0.6), tip = (q) => [b[0] - Math.sin(q) * R, b[1] - Math.cos(q) * R], run = Math.min(6.283, Math.max(0, th - from)); S.path(Array.from({ length: 61 }, (_, i) => tip(from + run * i / 60)), { color: C.orange, w: 3, a }); for (let i = 0; i < 16; i++) if (run > i * 0.3927) S.arrow(...b, ...tip(from + i * 0.3927), { color: C.orange, w: 3, a: a * 0.35 }); S.arrow(...b, b[0] + vx * R, b[1] + vy * R, { color: C.orange, w: 9, a }); S.arrow(b[0] + vx * R, b[1] + vy * R, b[0] + vx * R + vy * 84, b[1] + vy * R - vx * 84, { color: C.yellow, w: 8, a: a * k.on(3) }); S.text('all velocities', b[0], b[1] - R - 92, { size: 34, color: C.dim, a });
    S.tex('\\text{the tip goes } \\c{orange}{2·π·v}', 1130, 640, { size: 46, a: k.on(4, 7), p: k.p(4, 1.4, 2) }); S.tex('\\text{in the time } \\c{blue}{\\frac{2·π·r}{v}}', 1130, 725, { size: 46, a: k.on(5, 7), p: k.p(5, 1.4, 1) }); S.tex('\\c{yellow}{a} = \\frac{2·π·v}{2·π·r / v} = \\frac{v^{2}}{r}', 1130, 845, { size: 50, a: k.on(6, 7), p: k.p(6, 1.8, 1.4) }); S.tex('\\c{yellow}{a} = \\frac{v^{2}}{r}', 1130, 430, { size: 84, a: k.on(7) });
  },
};

export const BASICS = [speed, falling, forces, energy, momentum, circle];
