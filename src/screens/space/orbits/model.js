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
export function safeStep(bodies, max) {
  let best = max;
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], m = a.mass + b.mass; if (!m) continue;
    const r = Math.max(Math.hypot(a.x - b.x, a.y - b.y), (a.km + b.km) / AU_KM); best = Math.min(best, 0.012 * Math.sqrt(r * r * r / (G * m)) * 2 * Math.PI);
  }
  return Math.max(best, 1e-7);
}
/** One step of the leapfrog method: it never gains or loses energy over many orbits. */
export function step(w, h) {
  const B = w.bodies;
  for (const b of B) { const a = b.a && b.at === w.stamp ? b.a : pull(B, b.x, b.y, b); b.vx += a[0] * h / 2; b.vy += a[1] * h / 2; }
  for (const b of B) { b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; }
  w.stamp = (w.stamp || 0) + 1;
  for (const b of B) { b.a = pull(B, b.x, b.y, b); b.at = w.stamp; b.vx += b.a[0] * h / 2; b.vy += b.a[1] * h / 2; }
  w.t += h;
}
/** Move on by T years, in as many steps as needed but at most `limit`. Returns the time that really passed. */
export function run(w, T, limit = 4000) {
  let done = 0;
  for (let n = 0; n < limit && done < T - 1e-12; n++) { const h = Math.min(T - done, safeStep(w.bodies, 0.02)); step(w, h); done += h; collide(w); }
  return done;
}
/** How close two bodies may come, in AU. Real planets are far smaller than their pictures, so for what the player launched, a hit is when the pictures touch.
 *  w.px: AU per point of the screen, set by the screen; without it (in tests) only the real sizes count. Stars are drawn much too big, so only their middle counts. */
export const reach = (w, a, b) => { const seen = (q) => q.size * (q.kind === 'star' || q.kind === 'hole' ? 0.5 : 1), real = (a.km + b.km) / AU_KM; return w.px && (a.mine || b.mine) ? Math.max(real, w.px * (seen(a) + seen(b)) * 0.95) : real; };
/** Smallest distance of two bodies on their way through the last step, so that nothing jumps through anything. */
function nearest(a, b) {
  const x1 = a.x - b.x, y1 = a.y - b.y; if (a.ox === undefined || b.ox === undefined) return Math.hypot(x1, y1); const x0 = a.ox - b.ox, y0 = a.oy - b.oy, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(x0 * dx + y0 * dy) / l)) : 0; return Math.hypot(x0 + dx * t, y0 + dy * t);
}
/** Bodies that touch become one. Mass and momentum stay. */
export function collide(w) {
  const B = w.bodies;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j]; if (nearest(a, b) > reach(w, a, b)) continue;
    const [big, small] = a.mass > b.mass || (a.mass === b.mass && a.km >= b.km) ? [a, b] : [b, a], m = big.mass + small.mass;
    w.hits.push({ x: small.mass ? small.x : big.x, y: small.mass ? small.y : big.y, t: w.t, big, small, speed: Math.hypot(a.vx - b.vx, a.vy - b.vy) });
    if (m) { big.vx = (big.vx * big.mass + small.vx * small.mass) / m; big.vy = (big.vy * big.mass + small.vy * small.mass) / m; big.x = (big.x * big.mass + small.x * small.mass) / m; big.y = (big.y * big.mass + small.y * small.mass) / m; }
    big.mass = m; big.km = Math.cbrt(big.km ** 3 + small.km ** 3); big.ox = big.oy = undefined; if (small.mine && big.mine && small.size > big.size) big.size = small.size; w.stamp = (w.stamp || 0) + 1; B.splice(B.indexOf(small), 1); collide(w); return;
  }
}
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
  { id: 'inner', name: 'Inner planets', note: 'Mercury, Venus, Earth and Mars', view: 2, rate: 0.12, make(w) { const s = add(w, { ...SUN }); planets(w, s, 0, 4); } },
  { id: 'outer', name: 'Whole solar system', note: 'All eight planets', view: 33, rate: 4, make(w) { const s = add(w, { ...SUN }); planets(w, s, 0, 8); } },
  { id: 'empty', name: 'A lonely star', note: 'Build your own system', view: 2.4, rate: 0.25, make(w) { add(w, { ...SUN }); } },
  { id: 'comet', name: 'Comet', note: 'A long, thin orbit like that of Halley', view: 20, rate: 3, make(w) { const s = add(w, { ...SUN }); planets(w, s, 4, 6); Object.assign(around(w, s, 'Comet', 17.8, 0.967, 0, 6, [170, 225, 255], 4, 2.6), { comet: true }); } },
  { id: 'moon', name: 'Earth and Moon', note: 'The same rules, much closer', view: 0.0042, rate: 0.03, make(w) { const e = add(w, { name: 'Earth', kind: 'planet', mass: EARTH, km: 6371, rgb: [95, 165, 255], size: 14 }); around(w, e, 'Moon', 0.00257, 0.055, EARTH * 0.0123, 1737, [200, 200, 205], 6); } },
  { id: 'binary', name: 'Two suns', note: 'A planet with two sunsets', view: 3.2, rate: 0.4, make(w) { const a = add(w, { ...SUN, name: 'Star A', mass: 0.9, x: -0.15 }), b = add(w, { ...SUN, name: 'Star B', mass: 0.9, x: 0.15, rgb: [255, 150, 90], size: 11 }), v = Math.sqrt(G * 0.9 / 0.3 / 2); a.vy = -v; b.vy = v; add(w, { ...fromKind('planet', 1.6, 0, 0, Math.sqrt(G * 1.8 / 1.6)), mine: false }); } },
  { id: 'eight', name: 'Figure eight', note: 'Three stars chasing each other. Found in 1993', view: 1.6, rate: 0.35, make(w) { const k = Math.sqrt(G), p = [[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0, 0]], v = [[0.466203685, 0.43236573], [0.466203685, 0.43236573], [-0.93240737, -0.86473146]]; p.forEach((q, i) => add(w, { ...SUN, name: `Star ${i + 1}`, x: q[0], y: q[1], vx: v[i][0] * k, vy: v[i][1] * k, km: 300000, size: 9, rgb: [[255, 210, 90], [255, 140, 90], [150, 200, 255]][i] })); } },
];
export function scene(id) { const w = createWorld(), s = SCENES.find((x) => x.id === id) || SCENES[0]; s.make(w); return settle(w); }

// ---------------------------------------------------------------- following one body, for challenges and discoveries
/** Call after every run(): keeps how far b has turned around the star c (in full turns) and how its path looked. */
export function watch(w, log, b, c) {
  const o = orbit(b, c), k = log[b.id] ||= { turns: 0, angle: o.angle, near: o.r, far: o.r, from: w.t, startEnergy: o.energy };
  let d = o.angle - k.angle; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; k.turns += d / (2 * Math.PI); k.angle = o.angle; k.near = Math.min(k.near, o.r); k.far = Math.max(k.far, o.r);
  return Object.assign(k, { o, round: Math.abs(k.turns) >= 1, shape: (k.far - k.near) / (k.far + k.near), years: w.t - k.from });
}
