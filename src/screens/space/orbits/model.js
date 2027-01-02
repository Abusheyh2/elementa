// Gravity between any number of bodies, in real units: distance in AU (Earth to Sun), time in years, mass in suns. Pure, no DOM.
// In these units G = 4π², because Earth at 1 AU goes round the Sun in 1 year.
export const G = 4 * Math.PI ** 2;
export const KMS = 4.740470463;              // 1 AU per year in km/s
export const EARTH = 3.003e-6, JUPITER = 9.546e-4;
const AU_KM = 149597870.7;

/** What the player can add. km: real radius, which decides when two bodies hit each other. */
export const KINDS = {
  asteroid: { name: 'Asteroid', mass: 0, km: 50, rgb: [190, 180, 165], size: 3 },
  planet: { name: 'Planet', mass: EARTH, km: 6371, rgb: [95, 165, 255], size: 5 },
  giant: { name: 'Giant', mass: JUPITER, km: 69911, rgb: [235, 170, 110], size: 8 },
  star: { name: 'Star', mass: 0.5, km: 350000, rgb: [255, 150, 80], size: 11 },
  hole: { name: 'Black hole', mass: 10, km: 30, rgb: [10, 10, 16], size: 10 },
};
const SUN = { name: 'Sun', kind: 'star', mass: 1, km: 696000, rgb: [255, 210, 90], size: 13 };
// name, distance (AU), eccentricity, mass (Earths), radius (km), color, size on screen
const PLANETS = [['Mercury', 0.387, 0.206, 0.055, 2440, [170, 160, 150], 4], ['Venus', 0.723, 0.007, 0.815, 6052, [240, 205, 140], 5], ['Earth', 1, 0.017, 1, 6371, [95, 165, 255], 5], ['Mars', 1.524, 0.093, 0.107, 3390, [230, 110, 70], 4],
  ['Jupiter', 5.203, 0.048, 317.8, 69911, [235, 180, 130], 9], ['Saturn', 9.537, 0.054, 95.2, 58232, [235, 215, 160], 8], ['Uranus', 19.19, 0.047, 14.5, 25362, [150, 225, 230], 7], ['Neptune', 30.07, 0.009, 17.1, 24622, [90, 120, 255], 7]];

export function createWorld() { return { t: 0, bodies: [], next: 1, hits: [] }; }
export function add(w, b) { const o = { x: 0, y: 0, vx: 0, vy: 0, mass: 0, km: 50, size: 3, rgb: [255, 255, 255], kind: 'asteroid', ...b, id: w.next++, born: w.t, trail: [] }; w.bodies.push(o); w.stamp = (w.stamp || 0) + 1; return o; }
export const fromKind = (kind, x, y, vx, vy) => { const k = KINDS[kind]; return { kind, name: k.name, mass: k.mass, km: k.km, rgb: k.rgb, size: k.size, x, y, vx, vy, mine: true }; };

/** Pull of all bodies with mass at (x, y), leaving out body `skip`. */
export function pull(bodies, x, y, skip) {
  let ax = 0, ay = 0;
  for (const b of bodies) { if (b === skip || !b.mass) continue; const dx = b.x - x, dy = b.y - y, r2 = dx * dx + dy * dy, r = Math.sqrt(r2); if (!r) continue; const f = G * b.mass / (r2 * r); ax += f * dx; ay += f * dy; }
  return [ax, ay];
}
/** The longest step that still follows every close pass: a small share of the time a fall would take. */
export function safeStep(bodies, max, ahead = 0) {      // ahead: years into the future
  let best = max;
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], m = a.mass + b.mass; if (!m || a.debris || b.debris) continue;
    const r = Math.max(Math.hypot(a.x - b.x + (a.vx - b.vx) * ahead, a.y - b.y + (a.vy - b.vy) * ahead), (a.km + b.km) / AU_KM); best = Math.min(best, 0.012 * Math.sqrt(r * r * r / (G * m)) * 2 * Math.PI);
  }
  return Math.max(best, 1e-7);
}
/** One step of the leapfrog method: it never gains or loses energy over many orbits. */
export function step(w, h) {
  const B = w.bodies.filter((b) => !b.debris), heavy = B.filter((b) => b.mass), dust = w.bodies.filter((b) => b.debris);
  for (const b of B) { const a = b.a && b.at === w.stamp ? b.a : pull(heavy, b.x, b.y, b); b.vx += a[0] * h / 2; b.vy += a[1] * h / 2; }
  for (const b of B) { b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; }
  w.stamp = (w.stamp || 0) + 1;
  for (const b of B) { b.a = pull(heavy, b.x, b.y, b); b.at = w.stamp; b.vx += b.a[0] * h / 2; b.vy += b.a[1] * h / 2; }
  // pieces of torn planets weigh nothing, so each of them takes steps as small as it needs, while the others move on evenly
  for (const b of dust) {
    b.ox = b.x; b.oy = b.y; let near = 1e9; for (const o of heavy) near = Math.min(near, ((b.x - o.x) ** 2 + (b.y - o.y) ** 2) ** 1.5 / o.mass); const n = Math.max(1, Math.min(60, Math.ceil(h / (0.05 * Math.sqrt(near / G))))), q = h / n;
    for (let i = 0; i < n; i++) { b.x += b.vx * q / 2; b.y += b.vy * q / 2; const t = (i + 0.5) / n; for (const o of heavy) { const dx = o.ox + (o.x - o.ox) * t - b.x, dy = o.oy + (o.y - o.oy) * t - b.y, r2 = dx * dx + dy * dy + 1e-9, f = G * o.mass / (r2 * Math.sqrt(r2)) * q; b.vx += f * dx; b.vy += f * dy; } b.x += b.vx * q / 2; b.y += b.vy * q / 2; }
  }
  w.t += h;
}
/** Move on by T years, in as many steps as needed but at most `limit`. Returns the time that really passed. */
// A step has to fit its beginning and its end: then the errors on the way in and out cancel.
export function run(w, T, limit = 4000) {
  let done = 0;
  for (let n = 0; n < limit && done < T - 1e-12; n++) { const h1 = safeStep(w.bodies, 0.02), h2 = safeStep(w.bodies, 0.02, h1), h = Math.min(T - done, (h1 + safeStep(w.bodies, 0.02, (h1 + h2) / 2)) / 2); step(w, h); done += h; collide(w); }
  return done;
}
const CATCH = 0.0015;      // AU. shortcut: a black hole catches everything this close, or the steps would have to get a million times smaller
/** Closer than this to a black hole, a body is torn apart: its near side is pulled so much harder than its far side that its own gravity cannot hold it together (the Roche limit). */
export const roche = (hole, b) => (hole.kind === 'hole' && b.mass && b.kind !== 'hole' ? 2.44 * b.km / AU_KM * Math.cbrt(hole.mass / b.mass) : 0);
/** What is left of a torn body: pieces without mass, each a little faster or slower than the whole. */
function tear(w, hole, b) {
  const r = Math.max(0.004, Math.hypot(b.x - hole.x, b.y - hole.y)), old = w.bodies.filter((q) => q.debris); for (const q of old.slice(0, Math.max(0, old.length - 48))) w.bodies.splice(w.bodies.indexOf(q), 1);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, s = Math.sqrt((i + 0.5) / 16), v = Math.hypot(b.vx - hole.vx, b.vy - hole.vy) * 0.14 * s; add(w, { name: `Piece of ${b.name}`, kind: 'asteroid', mass: 0, km: 20, rgb: b.rgb, size: 2, debris: true, x: b.x + Math.cos(a) * s * r * 0.12, y: b.y + Math.sin(a) * s * r * 0.12, vx: b.vx + Math.cos(a) * v, vy: b.vy + Math.sin(a) * v }); }
}
/** How close two bodies may come, in AU. Real planets are far smaller than their pictures, so for what the player launched, a hit is when the pictures touch.
 *  w.px: AU per point of the screen, set by the screen; without it (in tests) only the real sizes count. Stars are drawn much too big, so only their middle counts. */
export const reach = (w, a, b) => { const seen = (q) => q.size * (q.kind === 'star' || q.kind === 'hole' ? 0.5 : 1), real = Math.max((a.km + b.km) / AU_KM, a.kind === 'hole' || b.kind === 'hole' ? CATCH : 0); return a.debris || b.debris ? real : w.px && (a.mine || b.mine) ? Math.max(real, w.px * (seen(a) + seen(b)) * 0.95) : real; };
/** Smallest distance of two bodies on their way through the last step, so that nothing jumps through anything. */
function nearest(a, b) {
  const x1 = a.x - b.x, y1 = a.y - b.y; if (a.ox === undefined || b.ox === undefined) return Math.hypot(x1, y1); const x0 = a.ox - b.ox, y0 = a.oy - b.oy, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(x0 * dx + y0 * dy) / l)) : 0; return Math.hypot(x0 + dx * t, y0 + dy * t);
}
/** Bodies that touch become one. Mass and momentum stay. */
export function collide(w) {
  const B = w.bodies;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j]; if (!a.mass && !b.mass) continue; if (nearest(a, b) > Math.max(reach(w, a, b), roche(a, b), roche(b, a))) continue;
    const [big, small] = a.mass > b.mass || (a.mass === b.mass && a.km >= b.km) ? [a, b] : [b, a], m = big.mass + small.mass, torn = big.kind === 'hole' && small.kind !== 'hole' && small.mass > 0; if (small.debris || big.debris) { B.splice(B.indexOf(small.debris ? small : big), 1); collide(w); return; }
    if (torn) tear(w, big, small); w.hits.push({ torn, x: small.mass ? small.x : big.x, y: small.mass ? small.y : big.y, t: w.t, big, small, speed: Math.hypot(a.vx - b.vx, a.vy - b.vy) });
    if (m) { big.vx = (big.vx * big.mass + small.vx * small.mass) / m; big.vy = (big.vy * big.mass + small.vy * small.mass) / m; big.x = (big.x * big.mass + small.x * small.mass) / m; big.y = (big.y * big.mass + small.y * small.mass) / m; }
    big.mass = m; big.km = Math.cbrt(big.km ** 3 + small.km ** 3); big.ox = big.oy = undefined; if (small.mine && big.mine && small.size > big.size) big.size = small.size; w.stamp = (w.stamp || 0) + 1; B.splice(B.indexOf(small), 1); collide(w); return;
  }
}
/** Give a body another mass. It gets the size of such a planet or star, and above 0.08 suns it starts to shine. */
export function setMass(w, b, m) {
  b.mass = m; w.stamp = (w.stamp || 0) + 1; if (b.kind === 'hole') return; const was = b.kind; b.own ||= b.rgb; b.kind = m >= 0.08 ? 'star' : m > 1e-4 ? 'giant' : 'planet'; b.km = b.kind === 'star' ? 696000 * m ** 0.8 : b.kind === 'giant' ? 70000 : 6371 * (m / EARTH) ** 0.28;
  b.size = b.kind === 'star' ? Math.round(10 + Math.min(4, 2 * m)) : b.kind === 'giant' ? 9 : Math.max(3, Math.min(7, Math.round(5 + Math.log10(m / EARTH)))); if (was !== b.kind) b.rgb = b.kind === 'star' ? [255, 170, 90] : b.own;
}
/** Who pulls on b, and how much of the whole pull that is (0 to 1), the strongest first. */
export function pulls(w, b) { const list = w.bodies.filter((o) => o !== b && o.mass).map((o) => ({ o, f: o.mass / ((o.x - b.x) ** 2 + (o.y - b.y) ** 2) })), all = list.reduce((a, q) => a + q.f, 0); return list.map((q) => ({ ...q, part: q.f / all })).sort((a, c) => c.f - a.f); }
/** The body that pulls the hardest at this place. */
export function centerOf(w, b) { let best = null, f = 0; for (const o of w.bodies) { if (o === b || !(o.mass > b.mass)) continue; const q = o.mass / ((o.x - b.x) ** 2 + (o.y - b.y) ** 2); if (q > f) { f = q; best = o; } } return best; }
/** Shape of the orbit of b around c: e < 1 is an ellipse (e = 0 a circle), e >= 1 never comes back. period in years, near / far in AU. */
export function orbit(b, c) {
  const x = b.x - c.x, y = b.y - c.y, vx = b.vx - c.vx, vy = b.vy - c.vy, mu = G * (b.mass + c.mass), r = Math.hypot(x, y), v2 = vx * vx + vy * vy, energy = v2 / 2 - mu / r, h = x * vy - y * vx;
  const ex = (vy * h) / mu - x / r, ey = (-vx * h) / mu - y / r, e = Math.hypot(ex, ey), a = -mu / (2 * energy), bound = energy < 0;
  return { r, v: Math.sqrt(v2), e, a, energy, h, bound, angle: Math.atan2(y, x), turn: Math.sign(h), tilt: Math.atan2(ey, ex), period: bound ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : Infinity, near: a * (1 - e), far: bound ? a * (1 + e) : Infinity };
}
/** Velocity for a circle around the strongest body near (x, y). */
export function circular(w, x, y) { const c = centerOf(w, { x, y, mass: -1 }); if (!c) return [0, 0]; const dx = x - c.x, dy = y - c.y, r = Math.hypot(dx, dy), v = Math.sqrt(G * c.mass / r); return [c.vx - dy / r * v, c.vy + dx / r * v]; }
/** Where a body would go from here: points of its path, the others moving too. out.hit: what it runs into; out.near: the closest meeting with anybody but `skip` (an id). */
export function predict(w, b, T, points = 240, skip = null) {
  const q = { px: w.px, bodies: w.bodies.filter((o) => o.mass > 1e-7 || o.kind === 'planet').slice(0, 12).map((o) => ({ ...o, a: null, trail: null })), t: 0, hits: [], stamp: 1 }, me = { ...b, a: null, trail: null }, out = []; q.bodies.push(me);
  for (let i = 0; i < points; i++) { run(q, T / points, 60); if (q.hits.some((h) => h.small === me || h.big === me)) { const h = q.hits.find((v) => v.small === me || v.big === me), o = h.small === me ? h.big : h.small; out.hit = { name: o.name, x: h.x, y: h.y, t: q.t, size: o.size, rgb: o.rgb }; out.push([h.x, h.y]); break; } out.push([me.x, me.y]); for (const o of q.bodies) { if (o === me || o.id === skip) continue; const d = Math.hypot(o.x - me.x, o.y - me.y); if (!out.near || d < out.near.d) out.near = { name: o.name, d, x: o.x, y: o.y, size: o.size, rgb: o.rgb }; } }
  return out;
}

// ---------------------------------------------------------------- scenes
const around = (w, c, name, a, e, mass, km, rgb, size, angle = 0) => {      // starts at the near point of its orbit
  const r = a * (1 - e), v = Math.sqrt(G * (c.mass + mass) * (1 + e) / r), s = Math.sin(angle), k = Math.cos(angle);
  return add(w, { name, kind: mass > 1e-4 ? 'giant' : mass ? 'planet' : 'asteroid', mass, km, rgb, size, x: c.x + r * k, y: c.y + r * s, vx: c.vx - v * s, vy: c.vy + v * k });
};
/** Give the whole system no drift. */
function settle(w) { let m = 0, px = 0, py = 0; for (const b of w.bodies) { m += b.mass; px += b.vx * b.mass; py += b.vy * b.mass; } for (const b of w.bodies) { b.vx -= px / m; b.vy -= py / m; } return w; }
const planets = (w, sun, from, to) => PLANETS.slice(from, to).forEach(([n, a, e, m, km, rgb, size], i) => around(w, sun, n, a, e, m * EARTH, km, rgb, size, 0.9 + i * 2.1));
export const SCENES = [
  { id: 'inner', name: 'Inner planets', note: 'Mercury, Venus, Earth and Mars', about: 'The Sun holds 99.9% of all the mass here, so everybody else falls toward it. The closer a planet is, the stronger the pull, and the faster it has to run to keep missing the Sun. That is why Mercury overtakes everybody.', view: 2, rate: 0.12, make(w) { const s = add(w, { ...SUN }); planets(w, s, 0, 4); } },
  { id: 'outer', name: 'Whole solar system', note: 'All eight planets', about: 'Neptune is 30 times farther away than Earth. The pull there is 900 times weaker, so Neptune needs only 5 km/s, and one round takes 165 years. Speed up time to see it move at all.', view: 33, rate: 4, make(w) { const s = add(w, { ...SUN }); planets(w, s, 0, 8); } },
  { id: 'empty', name: 'A lonely star', note: 'Build your own system', about: 'One star and nothing else. Whatever you launch sideways falls around it: slowly means a dip toward the star, fast means a wide swing, and above the escape speed it never comes back.', view: 2.4, rate: 0.25, make(w) { add(w, { ...SUN }); } },
  { id: 'comet', name: 'Comet', note: 'A long, thin orbit like that of Halley', about: 'Far out the comet creeps, near the Sun it races. While it falls, height turns into speed, and on the way out speed turns back into height, like on a swing. The tail always points away from the Sun, because sunlight and the solar wind push it.', view: 20, rate: 3, make(w) { const s = add(w, { ...SUN }); planets(w, s, 4, 6); Object.assign(around(w, s, 'Comet', 17.8, 0.967, 0, 6, [170, 225, 255], 4, 2.6), { comet: true }); } },
  { id: 'moon', name: 'Earth and Moon', note: 'The same rules, much closer', about: 'The Moon falls toward Earth just like an apple does. It also moves sideways at 1 km/s, so Earth curves away below it as fast as it falls. Earth is pulled, too: both go around a point inside Earth.', view: 0.0042, rate: 0.03, make(w) { const e = add(w, { name: 'Earth', kind: 'planet', mass: EARTH, km: 6371, rgb: [95, 165, 255], size: 14 }); around(w, e, 'Moon', 0.00257, 0.055, EARTH * 0.0123, 1737, [200, 200, 205], 6); } },
  { id: 'binary', name: 'Two suns', note: 'A planet with two sunsets', about: 'Two stars of the same mass circle a point halfway between them. From far away they pull almost like one star, so a planet can go around both. Too close, and their changing pull throws it out.', view: 3.2, rate: 0.4, make(w) { const a = add(w, { ...SUN, name: 'Star A', mass: 0.9, x: -0.15 }), b = add(w, { ...SUN, name: 'Star B', mass: 0.9, x: 0.15, rgb: [255, 150, 90], size: 11 }), v = Math.sqrt(G * 0.9 / 0.3 / 2); a.vy = -v; b.vy = v; add(w, { ...fromKind('planet', 1.6, 0, 0, Math.sqrt(G * 1.8 / 1.6)), mine: false }); } },
  { id: 'eight', name: 'Figure eight', note: 'Three stars chasing each other. Found in 1993', about: 'Three bodies usually end in chaos: the smallest change decides who gets thrown out. This path is a rare exception. All three stars have the same mass, and the pull of the other two always bends each star onto the same figure eight. Launch a planet into it, and watch how long it lasts.', view: 1.6, rate: 0.35, make(w) { const k = Math.sqrt(G), p = [[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0, 0]], v = [[0.466203685, 0.43236573], [0.466203685, 0.43236573], [-0.93240737, -0.86473146]]; p.forEach((q, i) => add(w, { ...SUN, name: `Star ${i + 1}`, x: q[0], y: q[1], vx: v[i][0] * k, vy: v[i][1] * k, km: 300000, size: 9, rgb: [[255, 210, 90], [255, 140, 90], [150, 200, 255]][i] })); } },
];
export function scene(id) { const w = createWorld(), s = SCENES.find((x) => x.id === id) || SCENES[0]; s.make(w); return settle(w); }

// ---------------------------------------------------------------- following one body, for challenges and discoveries
/** Call after every run(): keeps how far b has turned around the star c (in full turns) and how its path looked. */
export function watch(w, log, b, c) {
  const o = orbit(b, c), k = log[b.id] ||= { turns: 0, angle: o.angle, near: o.r, far: o.r, from: w.t, startEnergy: o.energy };
  let d = o.angle - k.angle; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; k.turns += d / (2 * Math.PI); k.angle = o.angle; k.near = Math.min(k.near, o.r); k.far = Math.max(k.far, o.r);
  return Object.assign(k, { o, round: Math.abs(k.turns) >= 1, shape: (k.far - k.near) / (k.far + k.near), years: w.t - k.from });
}
