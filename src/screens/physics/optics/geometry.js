// 2D geometry primitives for the ray tracer: line segments and circular arcs.
// A "piece" is { t:0, ax, ay, bx, by } (segment) or { t:1, cx, cy, r, a0, sweep } (arc,
// from angle a0 sweeping by `sweep` radians, sign = direction). Each piece has `out`
// (+1/-1): the outward normal is out * (right-hand normal of the travel direction).
// Closed shapes are listed as a continuous loop; closeLoop() fixes `out` so normals
// point out of the shape, which is how the tracer knows if a ray enters or leaves glass.

const TAU = Math.PI * 2;

export const seg = (ax, ay, bx, by) => ({ t: 0, ax, ay, bx, by, out: 1 });
export const arc = (cx, cy, r, a0, sweep) => ({ t: 1, cx, cy, r, a0, sweep, out: 1 });

// sample points along a piece (for area, drawing, bounds)
export function piecePoints(p, n = 12) {
  if (p.t === 0) return [[p.ax, p.ay], [p.bx, p.by]];
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = p.a0 + p.sweep * (i / n);
    pts.push([p.cx + p.r * Math.cos(a), p.cy + p.r * Math.sin(a)]);
  }
  return pts;
}

export function loopPoints(pieces, n = 12) {
  const pts = [];
  for (const p of pieces) {
    const pp = piecePoints(p, n);
    for (let i = 0; i < pp.length - 1; i++) pts.push(pp[i]);
  }
  return pts;
}

// shoelace area of a closed loop (sign gives orientation)
export function loopArea(pieces) {
  const pts = loopPoints(pieces, 16);
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

// set outward normal orientation on a closed loop
export function closeLoop(pieces) {
  const o = loopArea(pieces) >= 0 ? 1 : -1;
  for (const p of pieces) p.out = o;
  return pieces;
}

// rotate by angle (c = cos, s = sin) then translate
export function transformPiece(p, x, y, c, s, ang) {
  if (p.t === 0) {
    return { ...p, ax: x + p.ax * c - p.ay * s, ay: y + p.ax * s + p.ay * c, bx: x + p.bx * c - p.by * s, by: y + p.bx * s + p.by * c };
  }
  return { ...p, cx: x + p.cx * c - p.cy * s, cy: y + p.cx * s + p.cy * c, a0: p.a0 + ang };
}

function mod(a, m) { a %= m; return a < 0 ? a + m : a; }

export function angleInArc(p, ang) {
  if (p.sweep >= 0) return mod(ang - p.a0, TAU) <= p.sweep + 1e-9;
  return mod(p.a0 - ang, TAU) <= -p.sweep + 1e-9;
}

// Ray o + t*d (d unit). Returns { t, x, y, nx, ny } with (nx, ny) the outward unit normal, or null.
export function intersect(p, ox, oy, dx, dy, tmin) {
  if (p.t === 0) {
    const ex = p.bx - p.ax, ey = p.by - p.ay;
    const den = dx * ey - dy * ex;
    if (den > -1e-12 && den < 1e-12) return null;
    const wx = p.ax - ox, wy = p.ay - oy;
    const t = (wx * ey - wy * ex) / den;
    if (t <= tmin) return null;
    const u = (wx * dy - wy * dx) / den;
    if (u < 0 || u > 1) return null;
    const len = Math.hypot(ex, ey) || 1;
    return { t, x: ox + dx * t, y: oy + dy * t, nx: (ey / len) * p.out, ny: (-ex / len) * p.out, u };
  }
  const fx = ox - p.cx, fy = oy - p.cy;
  const b = fx * dx + fy * dy;
  const c = fx * fx + fy * fy - p.r * p.r;
  const disc = b * b - c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  for (const t of [-b - sq, -b + sq]) {
    if (t <= tmin) continue;
    const x = ox + dx * t, y = oy + dy * t;
    const ang = Math.atan2(y - p.cy, x - p.cx);
    if (!angleInArc(p, ang)) continue;
    const k = (p.sweep >= 0 ? 1 : -1) * p.out / p.r;
    return { t, x, y, nx: (x - p.cx) * k, ny: (y - p.cy) * k };
  }
  return null;
}

// distance from a point to a piece (for hit testing)
export function distToPiece(p, x, y) {
  if (p.t === 0) {
    const ex = p.bx - p.ax, ey = p.by - p.ay;
    const l2 = ex * ex + ey * ey || 1;
    const u = Math.max(0, Math.min(1, ((x - p.ax) * ex + (y - p.ay) * ey) / l2));
    return Math.hypot(x - (p.ax + ex * u), y - (p.ay + ey * u));
  }
  const ang = Math.atan2(y - p.cy, x - p.cx);
  if (angleInArc(p, ang)) return Math.abs(Math.hypot(x - p.cx, y - p.cy) - p.r);
  const e0 = p.a0, e1 = p.a0 + p.sweep;
  return Math.min(
    Math.hypot(x - (p.cx + p.r * Math.cos(e0)), y - (p.cy + p.r * Math.sin(e0))),
    Math.hypot(x - (p.cx + p.r * Math.cos(e1)), y - (p.cy + p.r * Math.sin(e1))),
  );
}

// is the point inside a closed loop (even-odd test on the sampled polygon)
export function pointInLoop(pieces, x, y) {
  const pts = loopPoints(pieces, 16);
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
