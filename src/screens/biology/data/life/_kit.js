// Shared helpers for bio-life organism data (insects, invertebrates, plants, fungi, microorganisms).
// Files starting with "_" are ignored by the organism loader and build-manifest.mjs.
// Coordinate system (CONTRACT.md): y up, organism faces +z, x left(-)/right(+). Rotations: Euler XYZ radians.
// Engine conventions (engine/model.js): cylinder/capsule/cone along +y (cone tip at +y), size [radius, full length];
// torus lies in the XY plane; mirror:true adds the x-reflected copy (ids '<id>-L' / '<id>-R').

export const PI = Math.PI;
const r3 = (n) => Math.round(n * 1000) / 1000;
export const rv = (v) => v.map(r3);

function opts(p, o) {
  if (o.rot) p.rot = rv(o.rot);
  if (o.mirror) p.mirror = true;
  if (o.opacity != null) p.opacity = o.opacity;
  if (o.emissive) p.emissive = o.emissive;
  return p;
}
export function part(id, name, layer, shape, pos, size, color, o = {}) {
  return opts({ id, name, layer, shape, pos: rv(pos), size: rv(size), color }, o);
}
export const ell = (id, name, layer, pos, size, color, o) => part(id, name, layer, 'ellipsoid', pos, size, color, o);
export const box = (id, name, layer, pos, size, color, o) => part(id, name, layer, 'box', pos, size, color, o);
export const sph = (id, name, layer, pos, d, color, o) => part(id, name, layer, 'sphere', pos, [d], color, o);
export const cyl = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'cylinder', pos, [radius, length], color, o);
export const cap = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'capsule', pos, [radius, length], color, o);
export const cone = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'cone', pos, [radius, length], color, o);
export const tor = (id, name, layer, pos, R, r, color, o) => part(id, name, layer, 'torus', pos, [R, r], color, o);

/** Tube through points. o: { flow, mirror, opacity, emissive } */
export function tube(id, name, layer, points, radius, color, o = {}) {
  const p = { id, name, layer, shape: 'tube', radius: r3(radius), points: points.map(rv), color };
  if (o.flow) p.flow = o.flow;
  return opts(p, { mirror: o.mirror, opacity: o.opacity, emissive: o.emissive });
}

/** Euler XYZ rotation that turns +y into direction d. */
export function dirRot(d) {
  const L = Math.hypot(d[0], d[1], d[2]) || 1;
  const x = d[0] / L, y = d[1] / L, z = d[2] / L;
  return [r3(Math.atan2(z, y)), 0, r3(-Math.asin(Math.max(-1, Math.min(1, x))))];
}

/** Cylinder / capsule / cone from point a to point b (cone tip at b). */
export function seg(id, name, layer, shape, a, b, radius, color, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return part(id, name, layer, shape, mid, [radius, len], color, { ...o, rot: dirRot(d) });
}

/** Topic constructor. */
export function T(title, text, facts, parts, children = [], micro = null) {
  return { title, text, facts, parts, children, micro };
}

// ---------------------------------------------------------------- small vector / matrix math
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mulv = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const RX = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
export const RY = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
export const RZ = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
export const mm = (...ms) => ms.reduce((A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])));
export const mv = (m, v) => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]);
/** Rotation matrix -> Euler XYZ (three.js convention). */
export function euler(m) {
  const y = Math.asin(Math.max(-1, Math.min(1, m[0][2])));
  if (Math.abs(m[0][2]) < 0.9999) return rv([Math.atan2(-m[1][2], m[2][2]), y, Math.atan2(-m[0][1], m[0][0])]);
  return rv([Math.atan2(m[2][1], m[1][1]), y, 0]);
}
/** Rotation matrix whose local +y axis points along d. */
export function alignY(d) {
  const Y = norm(d);
  const ref = Math.abs(Y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const X = norm(cross(Y, ref));
  const Z = cross(X, Y);
  return [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]];
}
/** Rotation matrix whose local +z axis points along d (e.g. a torus ring facing d). */
export function alignZ(d) {
  const Z = norm(d);
  const ref = Math.abs(Z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const X = norm(cross(ref, Z));
  const Y = cross(Z, X);
  return [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]];
}

/** Point on an ellipsoid surface (center pos, full size) in unit direction n, pushed out by `out`. */
export function onEll(pos, size, n, out = 0) {
  const u = norm(n);
  const p = [pos[0] + u[0] * size[0] / 2, pos[1] + u[1] * size[1] / 2, pos[2] + u[2] * size[2] / 2];
  return out ? add(p, mulv(u, out)) : p;
}

/** Point at fraction t (0..1, by length) along a polyline. */
export function along(points, t) {
  const lens = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) { const l = Math.hypot(...sub(points[i], points[i - 1])); lens.push(l); total += l; }
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? Math.min(1, d / lens[i]) : 0;
      return add(points[i], mulv(sub(points[i + 1], points[i]), f));
    }
    d -= lens[i];
  }
  return points[points.length - 1].slice();
}

/** Deterministic pseudo-random generator (so models look the same every load). */
export function rng(seed = 1) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** ids helper: ids('seg', 3) -> ['seg-1','seg-2','seg-3'] */
export const ids = (prefix, n, start = 1) => Array.from({ length: n }, (_, i) => `${prefix}-${i + start}`);
