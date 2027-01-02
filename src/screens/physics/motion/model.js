// Balls on tracks: rolling, bouncing, swinging, springs. Meters, kilograms, seconds. Pure, no DOM.
// A track is a line of points. A ball that rolls keeps its speed around bends, and friction makes it spin.
export const HALF = 0.05;                // half the thickness of a track: balls roll on its surface, not on its middle line
export const STEP = 1 / 960, VIEW = [0, 0, 12, 7];
export const GRAVITY = { earth: ['Earth', 9.81], moon: ['Moon', 1.62], mars: ['Mars', 3.72], jupiter: ['Jupiter', 24.79], none: ['No gravity', 0] };
export const BALLS = { light: { name: 'Light ball', m: 1, r: 0.16, bounce: 0.35, color: [127, 208, 255] }, heavy: { name: 'Heavy ball', m: 5, r: 0.2, bounce: 0.35, color: [190, 198, 216] }, rubber: { name: 'Rubber ball', m: 1, r: 0.16, bounce: 0.88, color: [255, 122, 150] }, block: { name: 'Block', m: 2, r: 0.18, bounce: 0.1, color: [226, 170, 104], flat: true } };      // flat: it slides and never rolls
export const SURFACES = { wood: { name: 'Wood', mu: 0.45, color: '#c98f55' }, ice: { name: 'Ice', mu: 0, color: '#bfe8ff' }, rough: { name: 'Sandpaper', mu: 0.8, color: '#8d7f8f' } };
export const WHEEL = 0.22;              // radius of a pulley
export const SPRING_K = 400;            // N/m; pushed in by x meters it holds k·x²/2 joules
const INERTIA = 0.4, SLOW = 0.25;       // solid balls: I = 2/5 m r²; below this speed (m/s) nothing bounces

export const ball = (kind, x, y, o = {}) => ({ type: 'ball', kind, x, y, ...o });
export const track = (points, surface = 'wood', o = {}) => ({ type: 'track', points, surface, ...o });
export const spring = (x, y, angle, push = 0.3, o = {}) => ({ type: 'spring', x, y, angle, push, ...o });
export const rope = (x, y, to, o = {}) => ({ type: 'rope', x, y, to, ...o });      // to: index of a ball among the pieces
export const pulley = (x, y, a, b, o = {}) => ({ type: 'pulley', x, y, a, b, ...o });      // a rope over a wheel. a, b: indexes of the two balls
/** Points on an arc, for loops and bowls. Angles in turns, 0 = right, counterclockwise. */
export const arc = (cx, cy, r, from, to, n = Math.ceil(Math.abs(to - from) * 90)) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** A ball that lies on a track at x. */
export function onTrack(kind, points, x, o) {
  const i = Math.max(1, points.findIndex((p) => p[0] >= x)), [a, b] = [points[i - 1], points[i]], t = (x - a[0]) / (b[0] - a[0]), s = Math.atan2(b[1] - a[1], b[0] - a[0]), r = BALLS[kind].r + HALF + 0.002;
  return ball(kind, x - Math.sin(s) * r, a[1] + (b[1] - a[1]) * t + Math.cos(s) * r, o);
}

/** Start a run from a design: { pieces, gravity, lossless }. lossless: no heat at all, every ball keeps its energy for ever. */
export function createRun(d) {
  const g = GRAVITY[d.gravity || 'earth'][1], balls = [], segs = [], springs = [], ropes = [], pulleys = [];
  for (const p of d.pieces) {
    if (p.type === 'ball') { const k = BALLS[p.kind]; balls.push({ piece: p, x: p.x, y: p.y, vx: p.vx || 0, vy: p.vy || 0, w: 0, a: 0, m: k.m, r: k.r, bounce: k.bounce, flat: !!k.flat, push: [0, 0], rub: [0, 0], rope: [0, 0], on: null, touch: -1, at: 0, trail: [[p.x, p.y]] }); }
    if (p.type === 'track') for (let i = 1, along = 0; i < p.points.length; i++) { const [a, b] = [p.points[i - 1], p.points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-6) segs.push({ ax: a[0], ay: a[1], ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, l, mu: SURFACES[p.surface].mu, piece: p, along }); along += l; }
    if (p.type === 'spring') springs.push({ ...p, piece: p, ready: true });
  }
  for (const p of d.pieces) if (p.type === 'rope') { const b = balls.find((q) => q.piece === d.pieces[p.to]); if (b) ropes.push({ x: p.x, y: p.y, b, l: Math.hypot(b.x - p.x, b.y - p.y) }); }
  for (const p of d.pieces) if (p.type === 'pulley') { let a = balls.find((q) => q.piece === d.pieces[p.a]), b = balls.find((q) => q.piece === d.pieces[p.b]); if (!a || !b || a === b) continue; if (a.x > b.x) [a, b] = [b, a]; const s = { a, b, ax: p.x - WHEEL, bx: p.x + WHEEL, x: p.x, y: p.y, turn: 0 }; s.l = Math.hypot(a.x - s.ax, a.y - p.y) + Math.hypot(b.x - s.bx, b.y - p.y); pulleys.push(s); }
  const k = { t: 0, g, lossless: !!d.lossless, balls, segs, springs, ropes, pulleys, hits: [], ground: 0 }; k.total = energy(k).sum; return k;
}
/** Where the energy is, in joules: height, motion, spin, springs; the rest of the starting energy has become heat. */
export function energy(k) {
  let height = 0, motion = 0, spin = 0, springs = 0; for (const b of k.balls) { height += b.m * k.g * Math.max(0, b.y - b.r - k.ground); motion += b.m * (b.vx ** 2 + b.vy ** 2) / 2; if (!b.flat) spin += INERTIA * b.m * b.r ** 2 * b.w ** 2 / 2; }
  for (const s of k.springs) if (s.ready) springs += SPRING_K * s.push ** 2 / 2; const sum = height + motion + spin + springs; return { height, motion, spin, springs, sum, heat: Math.max(0, (k.total ?? sum) - sum) };
}
const note = (f, j, x, y) => { f[0] += j * x; f[1] += j * y; };
/** What pulls and pushes on a ball, in newtons: the mean of the last call of run(). */
export function forces(k, b) { const T = k.span || STEP, n = (f) => [f[0] / T, f[1] / T], f = { weight: [0, -b.m * k.g], push: n(b.push), rub: n(b.rub), rope: n(b.rope) }; f.sum = [0, 1].map((i) => f.weight[i] + f.push[i] + f.rub[i] + f.rope[i]); return f; }
/** One contact: n = direction away from the surface, depth = how far the ball is in. */
function contact(k, b, nx, ny, depth, mu, key) {
  b.x += nx * depth; b.y += ny * depth; const vn = b.vx * nx + b.vy * ny, tx = -ny, ty = nx, dir = Math.atan2(ny, nx); b.turned = b.on === key && k.t - b.touch < 0.05 ? (b.turned || 0) + Math.atan2(Math.sin(dir - b.dir), Math.cos(dir - b.dir)) : 0; b.dir = dir; if (Math.abs(b.turned) > 5.6) k.looped = true;      // once around without leaving the track
  if (vn >= 0) { b.touch = k.t; b.on = key; return; }
  const before = b.vx ** 2 + b.vy ** 2 + INERTIA * (b.r * b.w) ** 2 - (-vn < k.g * STEP * 1.5 ? vn * vn : 0), speed = Math.hypot(b.vx, b.vy), rolling = k.t - b.touch < 0.012 && b.on === key && -vn < 0.4 * speed && -vn > k.g * STEP * 1.5; let jn;
  if (rolling) { const vt = b.vx * tx + b.vy * ty, s = Math.sign(vt) * speed; b.vx = tx * s; b.vy = ty * s; jn = -vn * b.m; }      // a bend in the track turns the ball, it does not slow it down
  else { const e = -vn > SLOW && !(k.t - b.touch < 0.012 && b.on === key) ? (k.lossless ? 1 : b.bounce) : 0; jn = -(1 + e) * vn * b.m; b.vx += jn / b.m * nx; b.vy += jn / b.m * ny; if (-vn > 0.6) k.hits.push([k.t, -vn, b.x - nx * b.r, b.y - ny * b.r]); }
  b.touch = k.t; b.on = key; note(b.push, jn, nx, ny);
  if (b.flat) {      // a block lies on its side and rubs: friction holds it, or slows it down
    const lean = dir - Math.PI / 2 - b.a; b.a += Math.atan2(Math.sin(lean), Math.cos(lean)) * 0.05; if (!mu || k.lossless) return; const slip = b.vx * tx + b.vy * ty, grip = mu * jn / b.m, stop = Math.abs(slip) <= grip, j = stop ? -slip : -Math.sign(slip) * grip; b.vx += j * tx; b.vy += j * ty; note(b.rub, j * b.m, tx, ty); if (stop && Math.abs(slip) < k.g * STEP * 1.5) { b.x -= slip * STEP * tx; b.y -= slip * STEP * ty; } return;      // held: not even the tiny way of this step
  }
  if (mu) {
  const slip = b.vx * tx + b.vy * ty - b.w * b.r, need = -slip * b.m / (1 + 1 / INERTIA), grip = k.lossless ? 1e9 : mu * jn, jt = Math.max(-grip, Math.min(grip, need)); b.vx += jt / b.m * tx; b.vy += jt / b.m * ty; note(b.rub, jt, tx, ty); b.w -= jt * b.r / (INERTIA * b.m * b.r ** 2); }
  if (k.lossless) { const v2 = b.vx ** 2 + b.vy ** 2, want = before - INERTIA * (b.r * b.w) ** 2; if (v2 > 1e-9 && want > 0) { const f = Math.sqrt(want / v2); b.vx *= f; b.vy *= f; } }      // what rubbing would have turned into heat stays in the motion
}
export function step(k) {
  const h = STEP; k.t += h;
  for (const b of k.balls) {
    b.vy -= k.g * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
    const rides = k.t - b.touch < 0.04 ? b.on : null;      // on a track that crosses itself, a ball only feels the part it is rolling on
    for (const s of k.segs) {
      if (rides === s.piece && Math.abs(s.along - b.at) > 0.6 + s.l) continue;
      const px = b.x - s.ax, py = b.y - s.ay, q = Math.max(0, Math.min(s.l, px * s.ux + py * s.uy)), dx = px - q * s.ux, dy = py - q * s.uy, d = Math.hypot(dx, dy); if (d >= b.r + HALF || d < 1e-9) continue;
      contact(k, b, dx / d, dy / d, b.r + HALF - d, s.mu, s.piece); b.at = s.along;
    }
    if (b.y < k.ground + b.r) contact(k, b, 0, 1, k.ground + b.r - b.y, 0.45, 'ground');
    if (b.x < b.r) contact(k, b, 1, 0, b.r - b.x, 0, 'side'); else if (b.x > VIEW[2] - b.r) contact(k, b, -1, 0, b.x - VIEW[2] + b.r, 0, 'side');
    for (const s of k.pulleys) { const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy), min = b.r + WHEEL; if (d < min && d > 0) contact(k, b, dx / d, dy / d, min - d, 0, 'wheel'); }
    for (const s of k.springs) if (s.ready && Math.hypot(b.x - s.x, b.y - s.y) < b.r + 0.16) { s.ready = false; s.at = k.t; const E = SPRING_K * s.push ** 2 / 2, c = Math.cos(s.angle), q = Math.sin(s.angle), along = b.vx * c + b.vy * q, v = Math.sqrt((k.lossless ? b.vx ** 2 + b.vy ** 2 : Math.max(0, along) ** 2) + 2 * E / b.m); b.vx = c * v; b.vy = q * v; b.on = null; b.touch = -1; k.hits.push([k.t, 3, s.x, s.y]); }
  }
  for (let i = 0; i < k.balls.length; i++) for (let j = i + 1; j < k.balls.length; j++) {
    const a = k.balls[i], b = k.balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), gap = a.r + b.r - d; if (gap <= 0 || !d || a.piece.solo) continue; const nx = dx / d, ny = dy / d, M = a.m + b.m;
    a.x -= nx * gap * b.m / M; a.y -= ny * gap * b.m / M; b.x += nx * gap * a.m / M; b.y += ny * gap * a.m / M; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v >= 0) continue;
    const J = -(1 + (k.lossless ? 1 : -v > SLOW ? 0.94 : 0)) * v * a.m * b.m / M; a.vx -= J / a.m * nx; a.vy -= J / a.m * ny; b.vx += J / b.m * nx; b.vy += J / b.m * ny; if (-v > 0.4) k.hits.push([k.t, -v, a.x + nx * a.r, a.y + ny * a.r]); k.clash = { a, b, t: k.t };
  }
  for (const s of k.ropes) { const dx = s.b.x - s.x, dy = s.b.y - s.y, d = Math.hypot(dx, dy); if (d <= s.l) continue; const nx = dx / d, ny = dy / d, v = s.b.vx * nx + s.b.vy * ny; s.b.x = s.x + nx * s.l; s.b.y = s.y + ny * s.l; if (v > 0) { note(s.b.rope, -v * s.b.m, nx, ny); const t = -s.b.vx * ny + s.b.vy * nx, keep = Math.sign(t) * Math.hypot(t, k.lossless && v > t * t * h / s.l + k.g * h * 1.5 ? v : Math.min(v, t * t * h / s.l)); s.b.vx = -ny * keep; s.b.vy = nx * keep; }      // what comes from going round is only turned, so the swing keeps its energy
    const side = Math.sign(s.b.x - s.x); if (s.side < 0 && side > 0) (s.pass ||= []).push(k.t); if (side) s.side = side; }
  // shortcut: a weight that slams into the wheel loses energy even without heat losses, until somebody needs a bouncing wheel
  for (const s of k.pulleys) {      // the rope over the wheel is never longer than at the start: what one side gains, the other one loses
    const { a, b } = s, ux = a.x - s.ax, uy = a.y - s.y, la = Math.hypot(ux, uy) || 1e-9, wx = b.x - s.bx, wy = b.y - s.y, lb = Math.hypot(wx, wy) || 1e-9, over = la + lb - s.l, jerk = !s.tight; s.tight = over > -1e-3; if (over <= 0) continue;
    const n = [ux / la, uy / la], q = [wx / lb, wy / lb], M = 1 / a.m + 1 / b.m, c = over / M, v = a.vx * n[0] + a.vy * n[1], pull = v + b.vx * q[0] + b.vy * q[1], J = pull / M * (k.lossless && jerk && pull > 0.05 ? 2 : 1); a.x -= c / a.m * n[0]; a.y -= c / a.m * n[1]; b.x -= c / b.m * q[0]; b.y -= c / b.m * q[1];
    if (J > 0) { a.vx -= J / a.m * n[0]; a.vy -= J / a.m * n[1]; b.vx -= J / b.m * q[0]; b.vy -= J / b.m * q[1]; note(a.rope, -J, ...n); note(b.rope, -J, ...q); } s.turn -= (a.vx * n[0] + a.vy * n[1]) * h / WHEEL;
  }
  if (k.lossless) { const e = energy(k), gap = k.total - e.sum; if (e.motion > 0.01) { const f = Math.sqrt(Math.max(0.998, Math.min(1.002, 1 + gap / e.motion))); for (const b of k.balls) { b.vx *= f; b.vy *= f; } } }      // the tiny rounding errors of each step
}
export function run(k, seconds) { k.span = Math.max(1, Math.round(seconds / STEP)) * STEP; for (const b of k.balls) b.push = [0, 0], b.rub = [0, 0], b.rope = [0, 0]; for (let i = Math.round(seconds / STEP); i > 0; i--) { step(k); if (Math.round(k.t / STEP) % 16 === 0) for (const b of k.balls) { b.trail.push([b.x, b.y]); if (b.trail.length > 900) b.trail.shift(); } } return k; }
/** Time of one full swing of a rope, once it has passed the middle twice. */
export const period = (s) => (s.pass?.length > 1 ? s.pass.at(-1) - s.pass.at(-2) : 0);
/** Smooth a line drawn by hand and make its pieces short. */
export function smooth(points) {
  let p = [points[0]]; for (const q of points) if (Math.hypot(q[0] - p.at(-1)[0], q[1] - p.at(-1)[1]) > 0.12) p.push(q); if (p.length < 3) return p.length > 1 ? p : [points[0], points.at(-1)];
  for (let n = 0; n < 3; n++) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p.at(-1)); p = o; }
  const out = [p[0]]; for (const q of p) if (Math.hypot(q[0] - out.at(-1)[0], q[1] - out.at(-1)[1]) > 0.05) out.push(q); return out;
}
/** Distance from a point to a piece. */
export function distance(d, p, x, y) {
  if (p.type !== 'track') return Math.max(0, Math.hypot(p.x - x, p.y - y) - (p.type === 'ball' ? BALLS[p.kind].r : 0.12)); let best = 1e9;
  for (let i = 1; i < p.points.length; i++) { const [a, b] = [p.points[i - 1], p.points[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return best;
}
