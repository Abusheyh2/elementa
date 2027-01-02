// After Feynman: ideas that Richard Feynman taught at Caltech from 1961 to 1963, told in our own words and with our own pictures. His text and
// drawings are under copyright, so nothing is copied; source leads to the chapter, which is free to read. Same form as basics.js.
import { C, mix, ease } from './stage.js';

const chapter = (v, n, title) => ({ label: `Feynman’s lecture: ${title}`, url: `https://www.feynmanlectures.caltech.edu/${v}_${String(n).padStart(2, '0')}.html` });

// ---------------------------------------------------------------- least time
const L = [300, 190], Q = [1180, 760], SHORE = 470, V1 = 2, V2 = 1, time = (x) => Math.hypot(x - L[0], SHORE - L[1]) / V1 + Math.hypot(Q[0] - x, Q[1] - SHORE) / V2, best = (() => { let a = L[0], b = Q[0]; for (let i = 0; i < 90; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (time(p) < time(q)) b = q; else a = p; } return (a + b) / 2; })(), straight = L[0] + (Q[0] - L[0]) * (SHORE - L[1]) / (Q[1] - L[1]);
const light = {
  id: 'light', title: 'Light takes the fastest way', lead: 'One rule behind lenses, mirrors and rainbows', source: chapter('I', 26, 'The Principle of Least Time'),
  beats: [
    { say: 'Somebody in the water needs help. The lifeguard runs fast on the sand, but swims only half as fast. Where should she enter the water?', secs: 10 },
    { say: 'Straight ahead? That is the shortest way, but a lot of it is slow water.', secs: 6.5 },
    { say: 'Or first along the beach, and then straight into the water? Then she swims the least, but runs a long detour.', secs: 8 },
    { say: 'Let us try every point. The curve shows how long each way takes. Somewhere in between, there is a fastest one.', secs: 9 },
    { say: 'And now the surprise: light does exactly the same! It is slower in water than in air. And at the surface it bends, just like this way.', secs: 9.5 },
    { say: 'At the best point, a tiny step to the side changes nothing: what you lose in the air, you win in the water. That gives the law of refraction.', secs: 10 },
    { say: 'But how can light know which way is the fastest?', ask: { options: ['It tries one way after the other', 'It goes all ways at once', 'It remembers the way'], right: 1 } },
    { say: 'In a way, it goes all ways at once. Only near the fastest one the waves arrive in step and add up. Everywhere else they cancel each other out.', secs: 10.5 },
    { say: 'Feynman loved this idea. He later built a whole new way of doing quantum physics on it.', secs: 7 },
  ],
  facts: () => { const s1 = (best - L[0]) / Math.hypot(best - L[0], SHORE - L[1]), s2 = (Q[0] - best) / Math.hypot(Q[0] - best, Q[1] - SHORE); return [['law of refraction at the best point', s1 / s2, V1 / V2, 1e-3], ['best is faster than straight ahead', time(best) < time(straight) ? 1 : 0, 1], ['best is faster than the least water', time(best) < time(Q[0]) ? 1 : 0, 1]]; },
  next: { label: 'Bend light yourself in the Engineering lab', go: 'physics/lab', params: {} },
  draw(S, k) {
    const ray = k.b >= 4, sand = 1 - k.p(4, 1); S.rect(0, 0, 1600, SHORE, { fill: '#c9a46a', fa: 0.16 * sand }); S.rect(0, SHORE, 1600, 900 - SHORE, { fill: C.blue, fa: 0.16 }); S.line(0, SHORE, 1600, SHORE, { color: C.blue, w: 3, a: 0.7 }); S.text('sand: fast', 1440, 420, { size: 34, color: C.yellow, a: k.on(0, 4) }); S.text('water: slow', 1440, 530, { size: 34, color: C.blue, a: k.on(0, 4) }); S.text('air: fast', 1450, 420, { size: 34, color: C.yellow, a: k.on(4) }); S.text('water: slow', 1440, 530, { size: 34, color: C.blue, a: k.on(4) });
    const via = (x, o) => S.path([L, [x, SHORE], Q], o), ways = (a) => { for (let x = 200; x <= 1400; x += 60) via(x, { color: C.dim, w: 2, a }); };
    const scan = k.b === 3 ? mix(440, 1330, 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, k.since(3) - 0.5) / 5.5) * Math.PI)) : best; via(straight, { color: C.orange, w: 6, p: k.b === 1 ? k.p(1, 2.2, 0.5) : 1, a: k.on(1, 3) * (k.b === 2 ? 0.35 : 1) }); via(Q[0], { color: C.purple, w: 6, p: k.b === 2 ? k.p(2, 2.4, 0.5) : 1, a: k.on(2, 3) });
    if (k.b >= 3) { const end = k.b > 3 ? 1 : k.p(3, 1, 6.6); ways(0.35 * k.on(3, 4)); via(k.b === 3 && end < 1 ? scan : best, { color: k.b === 3 && end < 1 ? C.ink : ray ? C.yellow : C.green, w: ray ? 9 : 7, a: k.b >= 7 ? k.on(7, 99, 4) : 1 }); const T = (x) => 220 - (time(x) - time(best)) * 0.55, A = k.on(3, 4); S.path(Array.from({ length: 60 }, (_, i) => { const x = 440 + i / 59 * 890; return [x, T(x) + 90]; }).filter(([x]) => k.b > 3 || end > 0 || x <= Math.max(441, scan)), { color: C.yellow, w: 4, a: A }); S.circle(end > 0 ? best : scan, T(end > 0 ? best : scan) + 90, 11, { fill: end > 0 ? C.green : C.yellow, a: A }); S.text('time', 1400, 170, { size: 34, color: C.yellow, a: A }); }
    if (k.b === 7) { const n = 27; for (let i = 0; i < n; i++) { const x = 200 + i * 46, a = k.on(7, 99, i * 0.08); via(x, { color: C.blue, w: 2, a: 0.5 * a }); } let p = [215, 800]; const from = p; for (let i = 0; i < 90; i++) { const x = best + (i - 44.5) * 15, ph = (time(x) - time(best)) * 0.075, q = [p[0] + 9 * Math.cos(ph), p[1] - 9 * Math.sin(ph)]; S.line(...p, ...q, { color: Math.abs(x - best) < 230 ? C.yellow : C.blue, w: 5, a: k.on(7, 99, 3 + i * 0.035) }); p = q; } S.arrow(...from, ...p, { color: C.ink, w: 6, a: k.on(7, 99, 7) }); S.text('one little arrow for each way', 570, 760, { size: 30, color: C.blue, a: k.on(7, 99, 3) }); }
    if (k.b === 5 || k.b === 6) { const u = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); return [(x1 - x0) / l, (y1 - y0) / l]; }, a = k.on(5), [ux, uy] = u(...L, best, SHORE), [wx, wy] = u(best, SHORE, ...Q); S.line(best, SHORE - 250, best, SHORE + 250, { color: C.ink, w: 2, dash: [8, 10], a }); const arc = (r, from, to, color) => S.path(Array.from({ length: 21 }, (_, i) => { const q = mix(from, to, i / 20); return [best + r * Math.cos(q), SHORE + r * Math.sin(q)]; }), { color, w: 5, a }); arc(110, -Math.PI / 2, Math.atan2(-uy, -ux), C.orange); arc(110, Math.PI / 2, Math.atan2(wy, wx), C.green); S.tex('α', best - 80, SHORE - 128, { size: 44, color: C.orange, a }); S.tex('β', best + 34, SHORE + 156, { size: 44, color: C.green, a }); S.tex('\\frac{\\text{sin }\\c{orange}{α}}{\\text{sin }\\c{green}{β}} = \\frac{v_{1}}{v_{2}}', 460, 680, { size: 62, p: k.p(5, 1.6, 4.5), a }); }
    S.circle(...L, 18, { fill: ray ? C.yellow : C.orange }); S.circle(...Q, 18, { fill: ray ? C.ink : C.red }); S.text('lifeguard', L[0], L[1] - 36, { size: 32, color: C.orange, a: k.on(0, 4) }); S.text('help!', Q[0], Q[1] + 60, { size: 32, color: C.red, a: k.on(0, 4) }); S.text('light', L[0], L[1] - 36, { size: 32, color: C.yellow, a: k.on(4) });
  },
};

// ---------------------------------------------------------------- the chain on the wedge
const TOP = [760, 250], BASE = 610, STEEP = BASE - TOP[1], LEFT = [TOP[0] - Math.sqrt(4 - 1) * STEEP, BASE], RIGHT = [TOP[0], BASE];      // left side twice as long as the vertical right side
const chain = {
  id: 'chain', title: 'The chain that knows the answer', cover: 1, lead: 'A law of nature, found by pure thinking', source: chapter('I', 4, 'Conservation of Energy'),
  beats: [
    { say: 'Here is a wedge. On the left a long slope, on the right a wall that goes straight down. The slope is twice as long as the wall is high.', secs: 9 },
    { say: 'We hang a chain of equal pearls around it. Eight pearls lie on the slope, and only four hang at the wall. Nothing rubs. What will the chain do?', ask: { options: ['It slides to the side with more pearls', 'It slides to the steep side', 'It stays where it is'], right: 2 } },
    { say: 'Imagine it would slide. Then every pearl moves to the place of the next one, and everything looks exactly as before.', secs: 8.5 },
    { say: 'So it would have to slide on, and on, for ever. It could drive a machine, for free. But that never happens. So the chain stays at rest!', secs: 10 },
    { say: 'Below, the chain hangs the same on both sides. We can cut this part off, and nothing changes.', secs: 7.5 },
    { say: 'What is left? Eight pearls on the slope hold four pearls at the wall. Twice the weight, held by half of it.', secs: 8 },
    { say: 'So on a slope, a weight pulls with only a part of its strength: the height divided by the length. We found a law of nature without measuring anything!', secs: 10 },
    { say: 'Simon Stevin had this idea more than 400 years ago. He was so proud of it that he printed the picture on the front of his book.' },
  ],
  facts: () => [['length of the slope against the wall', Math.hypot(TOP[0] - LEFT[0], BASE - TOP[1]) / STEEP, 2], ['pull of 8 pearls on the slope', 8 * STEEP / Math.hypot(TOP[0] - LEFT[0], BASE - TOP[1]), 4]],
  next: { label: 'See it with real weights: lesson Forces', go: 'physics/motion', params: { lesson: 'forces', level: 2 } },
  draw(S, k) {
    S.path([LEFT, TOP, RIGHT, LEFT], { fill: C.bar, color: C.edge, w: 5 }); S.text('2', mix(LEFT[0], TOP[0], 0.5) - 60, 400 - 22, { size: 48, color: C.yellow, a: k.on(0, 1, 2) }); S.text('1', RIGHT[0] + 44, 440, { size: 48, color: C.yellow, a: k.on(0, 1, 3) });
    const gap = STEEP / 4, off = 20, up = [-0.5, -Math.sqrt(3) / 2], len = 8 * gap, sl = (d) => [TOP[0] - d / len * (TOP[0] - LEFT[0]) + up[0] * off, TOP[1] + d / len * STEEP + up[1] * off], wall = (d) => [TOP[0] + off, TOP[1] + d], go = k.b === 2 ? (Math.max(0, k.since(2) - 1.2) * 0.42) % 1 : k.b === 3 && k.since(3) < 4.5 ? (k.since(3) * 0.9) % 1 : 0, a = k.on(1), cut = k.b === 4 ? k.p(4, 1.4, 2.5) : k.b > 4 ? 1 : 0;
    // pearls: down the slope, through the hanging part, up the wall
    const A = sl(len), B = wall(STEEP), hang = Array.from({ length: 61 }, (_, i) => { const q = i / 60, x = mix(A[0], B[0], q); return [x, mix(A[1], B[1], q) + 150 * 4 * q * (1 - q)]; }); let total = 0; const H = hang.map((p, i) => (total += i ? Math.hypot(p[0] - hang[i - 1][0], p[1] - hang[i - 1][1]) : 0)), n = Math.round(total / gap), low = (d) => { const to = d / (n * gap) * total, i = Math.max(1, H.findIndex((v) => v >= to - 1e-6)), f = (to - H[i - 1]) / (H[i] - H[i - 1] || 1); return [mix(hang[i - 1][0], hang[i][0], f), mix(hang[i - 1][1], hang[i][1], f)]; };
    const pearl = (p, color, o = 1) => S.circle(...p, 19, { fill: color, a: a * o }); for (let i = 0; i < n; i++) { const d = (i + go + 0.5) * gap; if (d < n * gap) { const p = low(d); pearl([p[0], p[1] + cut * 260], C.dim, 1 - cut); } } for (let i = 0; i < 8; i++) { const d = (i + 0.5 + go) * gap; if (d < len) pearl(sl(d), C.orange); else pearl(low(d - len), C.dim); } for (let i = 0; i < 4; i++) { const d = (3.5 - i + go * -1) * gap; if (d > 0) pearl(wall(d), C.blue); else pearl(sl(-d), C.orange); }
    S.text('for ever?', 1200, 380, { size: 56, color: C.red, a: k.on(3, 4) * (k.since(3) < 5 ? 1 : 1 - ease(k.since(3) - 5)) }); S.text('at rest', 1200, 380, { size: 56, color: C.green, a: k.on(3, 5, 6.2) });
    S.text('8 pearls', 330, 330, { size: 44, color: C.orange, a: k.on(5, 7) }); S.text('4 pearls', 930, 440, { size: 44, color: C.blue, a: k.on(5, 7) }); S.tex('\\c{orange}{\\text{pull}} = \\text{weight} · \\frac{\\text{height}}{\\text{length}}', 800, 790, { size: 60, p: k.p(6, 2, 2.5), a: k.on(6) });
  },
};

// ---------------------------------------------------------------- one electron, two slits
const WALL = 620, FAR = 1240, MIDY = 450, GAP = 90, LAMBDA = 40, ALL = FAR - WALL, paths = (y) => [Math.hypot(ALL, y - MIDY + GAP), Math.hypot(ALL, y - MIDY - GAP)], phase = (y) => { const [a, b] = paths(y); return (a - b) / LAMBDA * 2 * Math.PI; }, DARK = 520.1, soft = (y, c, w) => Math.exp(-(((y - c) / w) ** 2)), both = (y) => soft(y, MIDY, 210) * Math.cos(phase(y) / 2) ** 2, heaps = (y) => soft(y, MIDY - 206, 85) + soft(y, MIDY + 206, 85), plain = (y) => soft(y, MIDY, 210) / 2;      // balls fly straight on, electrons spread out behind a slit
/** Places where electrons land, drawn from a probability, always the same ones. */
const draws = (f, n, seed) => { const out = []; let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; while (out.length < n) { const y = 70 + 760 * r(); if (r() < f(y)) out.push([y, r()]); } return out; }, WAVE = draws(both, 1100, 11), SAND = draws(heaps, 900, 5), WATCHED = draws(plain, 900, 7);
const electron = {
  id: 'electron', title: 'One electron, two slits', cover: 4, lead: 'The strangest experiment in physics', source: chapter('I', 37, 'Quantum Behavior'),
  beats: [
    { say: 'We shoot little balls at a wall with two slits. They fly straight on and pile up in two heaps, one for each slit. Nothing strange.', secs: 9 },
    { say: 'Now water waves. New waves start at both slits. In some places they lift each other up, in others they cancel out. That makes stripes.', secs: 9.5 },
    { say: 'And electrons? We send them one at a time. Each one arrives as a single dot, like a little ball.', secs: 8 },
    { say: 'If we wait long enough, what will the dots look like?', ask: { options: ['Two heaps, like the balls', 'Stripes, like the waves'], right: 1 } },
    { say: 'Stripes! But only one electron was on its way at any time. It is as if each of them had gone through both slits.', secs: 9 },
    { say: 'Feynman calculated it with little arrows. For each way there is one arrow, and it turns while the electron travels. Put both together. The square of the sum tells you how likely this place is.', secs: 13 },
    { say: 'Where the arrows point in the same direction, many electrons arrive. Where they point against each other: none at all.', secs: 9 },
    { say: 'Now we put up a lamp, and look through which slit each electron goes. And the stripes are gone! Only one smooth hill is left.', secs: 7.5 },
    { say: 'Nobody can explain it by something simpler. For Feynman, this one experiment held the whole mystery of quantum physics.', secs: 8 },
  ],
  facts: () => { const [a, b] = paths(DARK); return [['dark stripe: the ways differ by half a wave', Math.abs(a - b), LAMBDA / 2, 1e-3], ['middle: both ways are equal', paths(MIDY)[0], paths(MIDY)[1]], ['arrows add up like the stripes', Math.hypot(1 + Math.cos(1.3), Math.sin(1.3)) ** 2 / 4, Math.cos(0.65) ** 2]]; },
  next: { label: 'Make stripes with water in the Wave tank', go: 'physics/waves', params: { scene: 'slits' } },
  draw(S, k) {
    for (const [a, b] of [[60, MIDY - GAP - 20], [MIDY - GAP + 20, MIDY + GAP - 20], [MIDY + GAP + 20, 840]]) S.rect(WALL - 8, a, 16, b - a, { fill: C.edge }); S.line(FAR, 60, FAR, 840, { color: C.edge, w: 6 });
    const hist = (f, color, a, p = 1) => S.path(Array.from({ length: 191 }, (_, i) => { const y = 70 + i * 4; return [FAR + 20 + 250 * f(y) * p, y]; }), { color, w: 5, a }), shot = (list, n, color, a) => { for (let i = 0; i < Math.min(n, list.length); i++) S.circle(FAR - 10 - list[i][1] * 46, list[i][0], 3.4, { fill: color, a }); };
    const s0 = k.on(0, 1); if (s0 > 0.004) { const t = k.since(0); for (let i = 0; i < 9; i++) { const q = (t * 0.55 + i / 9) % 1, y = SAND[(i * 7 + Math.floor(t * 0.55 + i / 9) * 13) % 400][0], g = MIDY + (y < MIDY ? -GAP : GAP), x = 150 + q * (FAR - 150), py = x < WALL ? mix(MIDY, g, (x - 150) / (WALL - 150)) : mix(g, y, (x - WALL) / ALL); S.circle(x, py, 10, { fill: C.orange, a: s0 }); } shot(SAND, Math.max(0, t - 1) * 90, C.orange, s0); hist(heaps, C.orange, s0 * k.p(0, 2, 5.5), k.p(0, 2, 5.5)); }
    const w = k.on(1, 2); if (w > 0.004) { const t = k.since(1) * 70; for (let i = 0; i < 24; i++) { const r = ((t + i * LAMBDA) % 960); if (r < WALL - 130) S.line(130 + r, 120, 130 + r, 780, { color: C.blue, w: 4, a: w * 0.5 }); } for (const c of [MIDY - GAP, MIDY + GAP]) for (let i = 0; i < 18; i++) { const r = (t + i * LAMBDA) % (18 * LAMBDA); if (r < ALL) S.circle(WALL, c, r, { color: C.blue, w: 3, a: w * 0.55 * (1 - r / 900), from: -1.1, to: 1.1 }); } hist(both, C.blue, w * k.p(1, 2, 5), k.p(1, 2, 5)); }
    const count = k.b === 2 ? Math.max(0, k.since(2) - 1) * 4 : k.b === 3 ? 30 : k.b === 4 ? 30 + Math.max(0, k.since(4) - 0.3) ** 2 * 32 : 1100, e = k.b >= 2 && k.b < 7 ? k.on(2) : 0; if (e > 0.004) { shot(WAVE, count, C.ink, e); if (k.b === 2) { const q = Math.min(1, ((k.since(2) - 1) * 4) % 1 * 1.15), i = Math.floor(Math.max(0, k.since(2) - 1) * 4), x = 150 + q * (WALL - 170); if (k.since(2) > 1) S.circle(x, MIDY, 9, { fill: C.yellow, a: e }); } if (k.b === 4 || k.b === 5 || k.b === 6) hist(both, C.yellow, k.p(4, 2, 6), k.p(4, 2, 6)); S.circle(140, MIDY, 24, { fill: C.bar, color: C.edge, w: 4, a: e }); }
    const r = k.on(5, 7); if (r > 0.004) { const swing = (t) => MIDY + 64 * Math.sin(Math.max(0, t - 3) * 0.6), y = k.b === 5 ? swing(k.since(5)) : mix(mix(swing(k.since(5) - k.since(6)), MIDY, ease(k.since(6))), DARK, ease((k.since(6) - 5) / 1.5)), ph = phase(y), base = Math.PI / 2; for (const [c, color] of [[MIDY - GAP, C.orange], [MIDY + GAP, C.blue]]) S.path([[140, MIDY], [WALL, c], [FAR, y]], { color, w: 5, a: r }); S.circle(FAR, y, 13, { fill: C.yellow, a: r }); const o = [330, 740], l = 120, A = [o[0] + l * Math.cos(base - ph / 2), o[1] - l * Math.sin(base - ph / 2)], B = [A[0] + l * Math.cos(base + ph / 2), A[1] - l * Math.sin(base + ph / 2)]; S.arrow(...o, ...A, { color: C.orange, w: 9, a: r }); S.arrow(...A, ...B, { color: C.blue, w: 9, a: r }); S.arrow(...o, ...B, { color: C.yellow, w: 6, a: r }); S.text('sum', o[0] - 74, 640, { size: 36, color: C.yellow, a: r }); S.tex('\\text{chance} = \\c{yellow}{\\text{sum}}^{2}', 330, 820, { size: 42, a: k.on(5, 7, 6) }); }
    const m = k.on(7); if (m > 0.004) { const n = Math.max(0, k.since(7) - 2) * 130; S.circle(WALL + 70, MIDY, 24, { fill: C.yellow, a: m }); for (let i = 0; i < 12; i++) S.line(WALL + 70 + 34 * Math.cos(i * 0.524), MIDY + 34 * Math.sin(i * 0.524), WALL + 70 + 54 * Math.cos(i * 0.524), MIDY + 54 * Math.sin(i * 0.524), { color: C.yellow, w: 4, a: m }); shot(WATCHED, n, C.ink, m); hist(plain, C.orange, k.p(7, 1.6, 4.6), k.p(7, 1.6, 4.6)); S.circle(140, MIDY, 24, { fill: C.bar, color: C.edge, w: 4, a: m }); }
  },
};

// ---------------------------------------------------------------- blowing on the soup
const SHARE = [2, 4, 3, 9, 1, 3, 5, 2, 4, 3], average = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const soup = {
  id: 'soup', title: 'Why blowing cools the soup', lead: 'What you can see once you believe in atoms', source: chapter('I', 1, 'Atoms in Motion'), cover: 2,
  beats: [
    { say: 'Imagine all of science gets lost, and you may save only one single idea. Feynman knew which one he would choose: all things are made of atoms.', secs: 9.5 },
    { say: 'Let us see how far we get with it. This is a drop of water. Its molecules never stop moving. But they also hold on to each other, so the drop stays together.', secs: 10.5 },
    { say: 'Now look at the surface of hot soup. Sometimes a molecule is so fast that it can tear itself away. That is how steam is made.', secs: 9 },
    { say: 'Only the very fastest ones get away. What does this mean for the soup that stays behind?', ask: { options: ['It gets colder', 'It gets hotter', 'Nothing changes'], right: 0 } },
    { say: 'It gets colder! Look at the energy of ten molecules. When the fastest one leaves, the average of the others goes down. And a lower average means a lower temperature.', secs: 11 },
    { say: 'But above the soup, the air is full of steam. Many molecules fall back in, and bring their energy along.', secs: 8.5 },
    { say: 'Now blow! The wind carries them away before they can come back. So more energy leaves, and the soup cools faster.', secs: 9 },
    { say: 'Sweat cools your skin in the same way. And a wet finger feels where the wind comes from.', secs: 7 },
    { say: 'One simple idea, and so much makes sense. That is what Feynman wanted to show.' },
  ],
  facts: () => [['average of all ten', average(SHARE), 3.6], ['average without the fastest', average(SHARE.filter((e) => e < 9)), 3], ['only the fastest leaves', Math.max(...SHARE), 9]],
  next: { label: 'Boil water in the Sandbox', go: 'chem/sandbox', params: {} },
  draw(S, k) {
    const t = k.t, jig = (i, s) => [s * Math.sin(t * (3.1 + (i * 0.37) % 1.3) + i * 2.1) + s * 0.6 * Math.sin(t * 5.3 + i), s * Math.cos(t * (2.7 + (i * 0.53) % 1.5) + i * 1.3) + s * 0.6 * Math.cos(t * 4.7 + i * 3)], molecule = (x, y, i, color, a = 1, size = 1) => { const q = i * 1.7 + Math.sin(t * 1.3 + i) * 0.7; S.circle(x, y, 21 * size, { fill: color, a }); for (const e of [0.9, -0.9]) S.circle(x + 20 * size * Math.cos(q + e), y + 20 * size * Math.sin(q + e), 10 * size, { fill: C.ink, a }); };
    const words = Math.max(k.on(0, 1), k.on(8)); if (words > 0.004) { for (let i = 0; i < 40; i++) { const x = 120 + (i * 379) % 1380, y = 120 + (i * 233) % 660, [dx, dy] = jig(i, 16); if (Math.abs(y - 450) > 110) S.circle(x + dx, y + dy, 15 + i % 3 * 5, { fill: [C.blue, C.orange, C.green, C.purple][i % 4], a: words * 0.75 }); } S.text('All things are made of atoms.', 800, 470, { size: 74, color: C.yellow, a: words, p: k.b === 0 ? k.p(0, 1.6, 6.4) : 1 }); }
    const drop = k.on(1, 2); if (drop > 0.004) { const P = []; for (let r = -4; r <= 4; r++) for (let c = -5; c <= 5; c++) { const x = (c + (r % 2 ? 0.5 : 0)) * 62, y = r * 54; if (Math.hypot(x, y) < 245) P.push([800 + x, 460 + y]); } const Q = P.map(([x, y], i) => { const [dx, dy] = jig(i, 7); return [x + dx, y + dy]; }); S.circle(800, 460, 285, { fill: C.blue, fa: 0.1, a: drop }); for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 66) S.line(...Q[i], ...Q[j], { color: C.yellow, w: 3, a: 0.35 * drop * k.on(1, 2, 5) }); Q.forEach(([x, y], i) => molecule(x, y, i, C.blue, drop)); }
    const pool = k.on(2, 7); if (pool > 0.004) {
      const top = 560; S.rect(140, top - 20, 1320, 290, { fill: C.orange, fa: 0.1, a: pool }); S.line(140, top - 120, 140, top + 270, { color: C.edge, w: 7, a: pool }); S.line(1460, top - 120, 1460, top + 270, { color: C.edge, w: 7, a: pool }); S.line(140, top + 270, 1460, top + 270, { color: C.edge, w: 7, a: pool }); for (let r = 0; r < 4; r++) for (let c = 0; c < 19; c++) { const i = r * 19 + c, [dx, dy] = jig(i, 9); molecule(192 + c * 67 + (r % 2 ? 18 : 0) + dx, top + 22 + r * 66 + dy, i, C.blue, pool, 1); }
      const calm = k.b === 3 || k.b === 4, every = k.b === 6 ? 0.28 : 0.75, s = k.local, from = k.b === 5 ? -6 : 0; if (!calm) for (let n = Math.ceil(from / every); n * every < s; n++) { const age = s - n * every, i = ((n * 7) % 19 + 19) % 19, x = 192 + i * 67, back = k.b === 5 && n % 3 !== 0, wind = k.b === 6; if (back) { if (age < 3.4) { const f = age / 3.4; molecule(x + 90 * f * (n % 2 ? 1 : -1), top - 20 - 4 * 300 * f * (1 - f), i + n, f > 0.5 ? C.yellow : C.orange, pool); } } else if (age < 6) { const up = top - 20 - 105 * age, dx = wind ? 300 * Math.max(0, age - 0.5) ** 1.4 : 30 * Math.sin(age + n); if (up > 90 && x + dx < 1560) molecule(x + dx, up, i + n, C.orange, pool); } }
      if (k.b === 6) for (let i = 0; i < 9; i++) { const x = ((i * 331 + s * 620) % 1700) - 100, y = 150 + (i * 97) % 340; S.line(x, y, Math.min(1560, x + 130), y, { color: C.ink, w: 4, a: 0.35 * pool }); }
      const bars = k.on(4, 5); if (bars > 0.004) { const gone = k.p(4, 1.6, 4.5), b0 = 440, u = 32, avg = mix(average(SHARE), 3, gone); SHARE.forEach((e, i) => { const fast = e === 9, lift = fast ? 260 * gone : 0; S.rect(380 + i * 84, b0 - e * u - lift, 58, e * u, { fill: fast ? C.orange : C.blue, a: bars * (fast ? 1 - gone : 1) }); }); S.line(360, b0, 1230, b0, { color: C.edge, w: 4, a: bars }); S.line(360, b0 - avg * u, 1230, b0 - avg * u, { color: C.yellow, w: 5, dash: [14, 10], a: bars * k.on(4, 5, 2.5) }); S.text('average', 1320, b0 - avg * u + 10, { size: 36, color: C.yellow, a: bars * k.on(4, 5, 2.5) }); }
    }
    const f = k.on(7, 8); if (f > 0.004) { const x = 800; S.path([[x - 74, 820], [x - 74, 330], [x - 58, 276], [x - 24, 244], [x + 24, 244], [x + 58, 276], [x + 74, 330], [x + 74, 820]], { fill: '#d99a72', w: 0, a: f }); for (let i = 0; i < 16; i++) { const age = (k.local * 0.7 + i / 16) % 1, y = 290 + (i * 131) % 480; S.circle(x - 78 + 156 * ((i * 5) % 16) / 16, y, 9, { fill: C.blue, a: f }); S.circle(x + 80 + 560 * age, y - 40 * age, 11, { fill: C.orange, a: f * (1 - age) }); } for (let i = 0; i < 8; i++) { const q = ((i * 263 + k.local * 520) % 640); S.line(60 + q, 240 + i * 68, Math.min(700, 180 + q), 240 + i * 68, { color: C.ink, w: 4, a: 0.35 * f }); } S.text('wind', 300, 190, { size: 42, color: C.dim, a: f }); S.text('cold on this side', 360, 850, { size: 40, color: C.blue, a: f * k.on(7, 8, 3.5) }); }
  },
};

export const FEYNMAN = [light, chain, electron, soup];
