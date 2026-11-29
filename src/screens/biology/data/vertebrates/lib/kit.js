// Shared helpers for vertebrate organism data (bio-vertebrates area).
// Coordinate system (see CONTRACT.md): y up, organism faces +z, x left(-)/right(+).
// Rotations are Euler XYZ in radians (three.js default order).

const r3 = (n) => Math.round(n * 1000) / 1000;
const rv = (v) => v.map(r3);

export const COL = {
  bone: '#efe6cf', cartilage: '#cfe3e0', heart: '#c0392b', artery: '#e03131', vein: '#3b5bdb',
  lung: '#f29cb0', airsac: '#bfe3ff', trachea: '#d9e8f5', liver: '#8e3b2f', stomach: '#e8a07c',
  gut: '#e9bb8a', crop: '#f0c9a0', gizzard: '#a8553a', kidney: '#9c3d2c', bladder: '#f3d36b',
  brain: '#f4b6c2', cord: '#f7e08a', nerve: '#ffd43b', eye: '#1b1b1b', gill: '#e8505b',
  swim: '#e3f2ff', spleen: '#7d2a4a', muscle: '#c8574d', venom: '#9be15d', fat: '#f6e7b0',
  ovary: '#f7b267',
};

/** Euler XYZ rotation that turns the +y axis into direction d. */
export function dirRot(d) {
  const L = Math.hypot(d[0], d[1], d[2]) || 1;
  const x = d[0] / L, y = d[1] / L, z = d[2] / L;
  return [r3(Math.atan2(z, y)), 0, r3(-Math.asin(Math.max(-1, Math.min(1, x))))];
}

export function part(id, name, layer, shape, pos, size, color, o = {}) {
  const p = { id, name, layer, shape, pos: rv(pos), size: rv(size), color };
  if (o.rot) p.rot = rv(o.rot);
  if (o.mirror) p.mirror = true;
  if (o.opacity != null) p.opacity = o.opacity;
  if (o.emissive) p.emissive = o.emissive;
  return p;
}
export const ell = (id, name, layer, pos, size, color, o) => part(id, name, layer, 'ellipsoid', pos, size, color, o);
export const box = (id, name, layer, pos, size, color, o) => part(id, name, layer, 'box', pos, size, color, o);
export const sph = (id, name, layer, pos, d, color, o) => part(id, name, layer, 'sphere', pos, [d], color, o);
export const cyl = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'cylinder', pos, [radius, length], color, o);
export const cap = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'capsule', pos, [radius, length], color, o);
export const cone = (id, name, layer, pos, radius, length, color, o) => part(id, name, layer, 'cone', pos, [radius, length], color, o);
export const tor = (id, name, layer, pos, R, r, color, o) => part(id, name, layer, 'torus', pos, [R, r], color, o);

/** Cylinder / capsule / cone spanning point a -> point b (cone tip at b). */
export function seg(id, name, layer, shape, a, b, radius, color, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return part(id, name, layer, shape, mid, [radius, len], color, { ...o, rot: dirRot(d) });
}

export function tube(id, name, layer, points, radius, color, flow = null, o = {}) {
  const p = { id, name, layer, shape: 'tube', radius: r3(radius), points: points.map(rv), color, flow };
  if (o.mirror) p.mirror = true;
  if (o.opacity != null) p.opacity = o.opacity;
  if (o.emissive) p.emissive = o.emissive;
  return p;
}

/** Point inside a body ellipsoid given normalized coords (-1..1). body = { pos, size, rot? } (pitch about x only). */
export function inB(body, u, v, w) {
  const [cx, cy, cz] = body.pos;
  const [sx, sy, sz] = body.size;
  const x = u * sx / 2, y = v * sy / 2, z = w * sz / 2;
  const a = body.rot ? body.rot[0] : 0;
  const c = Math.cos(a), s = Math.sin(a);
  return [cx + x, cy + y * c - z * s, cz + y * s + z * c];
}
/** Many normalized points -> world points. */
export const inBs = (body, list) => list.map(([u, v, w]) => inB(body, u, v, w));

/** Zig-zag "coiled gut" points inside a box region [x0,x1]x[y0,y1]x[z0,z1] in body coords. */
export function coil(body, u0, u1, v0, v1, w0, w1, rows = 4) {
  const pts = [];
  for (let i = 0; i <= rows; i++) {
    const v = v1 - (v1 - v0) * (i / rows);
    const left = i % 2 === 0;
    pts.push([left ? u0 : u1, v, w1 - (w1 - w0) * (i / rows) * 0.3]);
    pts.push([left ? u1 : u0, v, w0 + (w1 - w0) * (1 - i / rows) * 0.3]);
  }
  return inBs(body, pts);
}

/** Paired limb: list of joint points (right side, x>0). Returns skin capsules + skeleton cylinders, all mirrored. */
export function limb(id, name, joints, radius, skinColor, o = {}) {
  const parts = [];
  const radii = o.radii || joints.map(() => radius);
  for (let i = 0; i < joints.length - 1; i++) {
    parts.push(seg(`${id}${i + 1}`, name, o.layer || 'skin', 'capsule', joints[i], joints[i + 1], radii[i], skinColor, { mirror: o.mirror !== false }));
  }
  if (o.bones !== false) {
    const bn = o.boneNames || [];
    for (let i = 0; i < joints.length - 1; i++) {
      parts.push(seg(`${id}-bone${i + 1}`, bn[i] || `${name} bone`, 'skeleton', 'cylinder', joints[i], joints[i + 1], Math.max(0.006, radii[i] * 0.32), COL.bone, { mirror: o.mirror !== false }));
    }
  }
  return parts;
}
/** ids produced by limb() */
export const limbIds = (id, n, bones = true) => {
  const out = [];
  for (let i = 1; i < n; i++) out.push(`${id}${i}`);
  if (bones) for (let i = 1; i < n; i++) out.push(`${id}-bone${i}`);
  return out;
};
export const boneIds = (id, n) => { const o = []; for (let i = 1; i < n; i++) o.push(`${id}-bone${i}`); return o; };

/** Rib rings around a body whose long axis is z (vertical: set upright). */
export function ribs(prefix, body, ws, scale = 0.82, r = 0.012, upright = false) {
  return ws.map((w, i) => {
    const p = upright ? inB(body, 0, w, 0) : inB(body, 0, 0, w);
    const k = Math.sqrt(Math.max(0.05, 1 - w * w));
    const R = (Math.min(body.size[0], upright ? body.size[2] : body.size[1]) / 2) * scale * k;
    return tor(`${prefix}${i + 1}`, 'Ribs', 'skeleton', p, R, r, COL.bone, upright ? { rot: [Math.PI / 2, 0, 0] } : (body.rot ? { rot: [body.rot[0], 0, 0] } : {}));
  });
}
export const ribIds = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

/** Topic constructor. */
export function T(title, text, facts, parts, children = [], micro = null) {
  return { title, text, facts, parts, children, micro };
}

/** Euler XYZ for a frame whose local +y points along yDir and local +x lies as close as possible to xHint. */
export function basisRot(yDir, xHint) {
  const n = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
  const Y = n(yDir);
  let h = xHint;
  let dp = h[0] * Y[0] + h[1] * Y[1] + h[2] * Y[2];
  if (Math.abs(dp) > 0.98) { h = Math.abs(Y[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; dp = h[0] * Y[0] + h[1] * Y[1] + h[2] * Y[2]; }
  const X = n([h[0] - dp * Y[0], h[1] - dp * Y[1], h[2] - dp * Y[2]]);
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  // rotation matrix columns X, Y, Z -> m[row][col]
  const m11 = X[0], m12 = Y[0], m13 = Z[0], m22 = Y[1], m23 = Z[1], m32 = Y[2], m33 = Z[2];
  const ry = Math.asin(Math.max(-1, Math.min(1, m13)));
  let rx, rz;
  if (Math.abs(m13) < 0.9999) { rx = Math.atan2(-m23, m33); rz = Math.atan2(-m12, m11); } else { rx = Math.atan2(m32, m22); rz = 0; }
  return [r3(rx), r3(ry), r3(rz)];
}

/** Flat fin / blade: ellipsoid whose long axis runs from a to b; `width` is the broad side, `thick` the thin side.
 *  The thin side faces sideways (x) for vertical fins and up (y) for sideways fins; override with o.normal. */
export function fin(id, name, layer, a, b, width, thick, color, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hint = o.normal || (Math.abs(d[0]) > 0.5 * Math.max(Math.abs(d[1]), Math.abs(d[2])) ? [0, 1, 0] : [1, 0, 0]);
  const { normal, ...rest } = o;
  return part(id, name, layer, 'ellipsoid', mid, [thick, len, width], color, { ...rest, rot: basisRot(d, hint) });
}

/** Arc-length helpers for a body path (head -> tail): at(f) gives the point at fraction f of the length,
 *  section(f0, f1, n, dy) gives n points along that stretch (shifted up by dy). */
export function pathTools(PATH) {
  const cum = [0];
  for (let i = 1; i < PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1], PATH[i][2] - PATH[i - 1][2]));
  const total = cum[cum.length - 1];
  const at = (f) => {
    const s = Math.max(0, Math.min(1, f)) * total;
    let i = 1;
    while (i < PATH.length - 1 && cum[i] < s) i++;
    const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return PATH[i - 1].map((v, k) => v + (PATH[i][k] - v) * t);
  };
  const dir = (f) => { const a = at(f - 0.01), b = at(f + 0.01); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
  const section = (f0, f1, n = 6, dy = 0) => Array.from({ length: n }, (_, k) => {
    const p = at(f0 + (f1 - f0) * (k / (n - 1)));
    return [p[0], p[1] + dy, p[2]];
  });
  return { at, dir, section, total };
}
