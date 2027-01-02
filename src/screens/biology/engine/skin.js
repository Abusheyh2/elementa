// One smooth skin instead of many balls and sausages. The skin parts of an animal become a field of distances and flow into each other.
// The surface of that field is cut up again by part, so that clicking, highlighting and hiding still work part by part.
// Organs and bones that would poke out are pushed back below the skin with tuck(). Pure JS, no three: see skin.test.mjs.
const CELLS = 104, MOST = 260000;      // grid cells along the longest side, and all together
const KEEP = /eye|pupil|iris|tooth|teeth|tusk|tongue|fang|claw|beak|bill|horn|nostril|nose|casque|lure|whisker|barbel/;      // these stay what they are
const PAINT = /patch|spot|band|^bar\d|stripe|belly|bib|cheek|nape|streak|gorget|facial-disc|^breast/;      // these only color the skin
const len = Math.hypot;

/** Distance of a point to a shape (below 0 inside). a = { kind, pos, m (rotation), s (half sizes), pts, r, hull } */
function distance(a, x, y, z) {
  if (a.kind === 'tube') {
    let best = 1e9; const P = a.pts, R = a.radii;
    for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1))), d = len(x - p[0] - dx * t, y - p[1] - dy * t, z - p[2] - dz * t) - (R ? R[i] + (R[i + 1] - R[i]) * t + a.r * 0.05 * Math.sin(t * 3.14) : 0); if (d < best) best = d; }
    return R ? best : best - a.r;
  }
  const px = x - a.pos[0], py = y - a.pos[1], pz = z - a.pos[2], m = a.m, u = m[0] * px + m[3] * py + m[6] * pz, v = m[1] * px + m[4] * py + m[7] * pz, w = m[2] * px + m[5] * py + m[8] * pz, s = a.s;
  if (a.kind === 'capsule') return len(u, v - Math.max(-s[1], Math.min(s[1], v)), w) - s[0];
  if (a.kind === 'box') { const X = Math.abs(u) - s[0], Y = Math.abs(v) - s[1], Z = Math.abs(w) - s[2]; return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0); }
  const k0 = len(u / s[0], v / s[1], w / s[2]), k1 = len(u / (s[0] * s[0]), v / (s[1] * s[1]), w / (s[2] * s[2])); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(s[0], s[1], s[2]);
}
function rotation([x, y, z]) { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c]; }      // the same order as three.js: XYZ
/** solid = { part, pos, rot, pts }, thin = the smallest half thickness that the grid can show */
function shapeOf({ part, pos, rot, pts }, thin) {
  const s = part.size;
  if (part.shape === 'tube') return { kind: 'tube', pts, r: Math.max(part.radius, thin), hull: pts.reduce((h, p) => h.map((v, i) => (i < 3 ? Math.min(v, p[i]) : Math.max(v, p[i - 3]))), [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]), grow: Math.max(part.radius, thin), slim: part.radius };
  const half = part.shape === 'ellipsoid' || part.shape === 'box' ? s.map((v) => v / 2) : part.shape === 'sphere' ? [s[0] / 2, s[0] / 2, s[0] / 2] : part.shape === 'torus' ? null : [s[0], Math.max(0, s[1] / 2 - s[0]), s[0]]; if (!half) return null;
  const kind = part.shape === 'box' ? 'box' : part.shape === 'ellipsoid' || part.shape === 'sphere' ? 'ellipsoid' : 'capsule', reach = kind === 'capsule' ? half[0] + half[1] : Math.max(...half), m = rotation(rot);
  const wide = [0, 3, 6].map((i) => (kind === 'capsule' ? Math.abs(m[i + 1]) * half[1] + half[0] : kind === 'box' ? Math.abs(m[i]) * half[0] + Math.abs(m[i + 1]) * half[1] + Math.abs(m[i + 2]) * half[2] : len(m[i] * half[0], m[i + 1] * half[1], m[i + 2] * half[2])));
  return { kind, pos, m, s: kind === 'capsule' ? [Math.max(half[0], thin), half[1], 0] : half.map((v) => Math.max(v, thin)), hull: [...pos.map((v, i) => v - wide[i]), ...pos.map((v, i) => v + wide[i])], grow: thin, slim: Math.min(half[0], kind === 'capsule' ? half[0] : half[1], kind === 'capsule' ? half[0] : half[2]), reach };
}
/** The pieces of a leg or an arm become one shape that gets thinner from joint to joint. */
function limbs(list, thin) {
  const groups = new Map(), out = []; for (const s of list) { const m = s.part.shape === 'capsule' && /^(.*\D)\d$/.exec(s.part.id), key = m && `${m[1]}|${s.pos[0] < 0}`; if (!key) { out.push(s.a); continue; } if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); }
  for (const g of groups.values()) {
    const ends = g.map(({ a }) => { const l = a.s[1], d = [a.m[1] * l, a.m[4] * l, a.m[7] * l]; return [a.pos.map((v, i) => v - d[i]), a.pos.map((v, i) => v + d[i])]; }), R = g.map(({ a }) => a.s[0]), mid = (p, q) => p.map((v, i) => (v + q[i]) / 2);
    const near = (p, q) => len(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (g.length < 2 || ends.some((e, i) => i && near(ends[i - 1][1], e[0]) > 2.6 * Math.max(R[i], R[i - 1]))) { out.push(...g.map((s) => s.a)); continue; }      // not one chain: fingers, for example
    const pts = [ends[0][0], ...ends.slice(1).map((e, i) => mid(ends[i][1], e[0])), ends.at(-1)[1]], radii = [R[0] * 1.18, ...R.slice(1).map((v, i) => (v + R[i]) / 2), R.at(-1) * 0.95];
    const a = shapeOf({ part: { shape: 'tube', radius: Math.max(...R) * 1.2, size: [] }, pts }, thin); a.r = R[0]; a.radii = radii.map((v) => Math.max(v, thin)); a.slim = R[0]; out.push(a);
  }
  return out;
}
/** Does this part flow into the skin? */
const melts = (part, e) => part.layer === 'skin' && part.opacity > 0.95 && !part.emissive && part.shape !== 'cone' && part.shape !== 'torus' && !KEEP.test(part.id) && (part.shape === 'tube' ? part.radius : Math.max(...part.size)) > e * (part.shape === 'tube' ? 0.8 : 4);

/** solids: [{ id, part, pos, rot, pts, rgb }] of all layers. Returns a Map: id -> { position, normal, color, index } for the parts that melted. */
export function fuseSkin(solids) {
  const out = new Map(), skins = solids.filter((s) => s.part.layer === 'skin'); if (!skins.length) return out;
  const box = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (const s of skins) { const h = shapeOf(s, 0)?.hull; if (h) for (let i = 0; i < 3; i++) { box[i] = Math.min(box[i], h[i]); box[i + 3] = Math.max(box[i + 3], h[i + 3]); } }
  const size = Math.max(box[3] - box[0], box[4] - box[1], box[5] - box[2]), e = Math.max(size / CELLS, Math.cbrt((box[3] - box[0]) * (box[4] - box[1]) * (box[5] - box[2]) / MOST)), pad = 5 * e, O = [box[0] - pad, box[1] - pad, box[2] - pad], N = [0, 1, 2].map((i) => Math.ceil((box[i + 3] - box[i] + 2 * pad) / e) + 1), [nx, ny, nz] = N, sx = 1, sy = nx, sz = nx * ny;
  const list = skins.filter((s) => melts(s.part, e) || (PAINT.test(s.part.id) && s.part.shape !== 'torus')).map((s) => ({ ...s, a: shapeOf(s, 1.15 * e), paint: PAINT.test(s.part.id) })).filter((s) => s.a); if (!list.some((s) => !s.paint)) return out;
  const F = new Float32Array(nx * ny * nz).fill(1e3);
  const join = (a, k) => {      // smooth union: closer than k, the two surfaces flow together
    const g = a.grow + k + 2 * e, lo = [0, 1, 2].map((i) => Math.max(0, Math.floor((a.hull[i] - g - O[i]) / e))), hi = [0, 1, 2].map((i) => Math.min(N[i] - 1, Math.ceil((a.hull[i + 3] + g - O[i]) / e)));
    const mixIn = (q, d) => { const f = F[q], h = Math.max(0, k - Math.abs(f - d)) / k; F[q] = Math.min(f, d) - h * h * k * 0.25; };
    if (a.kind === 'tube' && a.pts.length > 9) {      // a long snake: look at every piece only in its own surroundings
      const D = new Map(); for (let n = 0; n < a.pts.length - 1; n += 3) { const part = { ...a, pts: a.pts.slice(n, n + 4), radii: a.radii?.slice(n, n + 4) }, l = [0, 1, 2].map((i) => Math.max(0, Math.floor((Math.min(...part.pts.map((p) => p[i])) - g - O[i]) / e))), m = [0, 1, 2].map((i) => Math.min(N[i] - 1, Math.ceil((Math.max(...part.pts.map((p) => p[i])) + g - O[i]) / e))); for (let z = l[2]; z <= m[2]; z++) for (let y = l[1]; y <= m[1]; y++) for (let x = l[0], q = z * sz + y * sy + x; x <= m[0]; x++, q++) { const d = distance(part, O[0] + x * e, O[1] + y * e, O[2] + z * e); if (d < (D.get(q) ?? 1e9)) D.set(q, d); } }
      for (const [q, d] of D) mixIn(q, d); return;
    }
    for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0], q = z * sz + y * sy + x; x <= hi[0]; x++, q++) mixIn(q, distance(a, O[0] + x * e, O[1] + y * e, O[2] + z * e));
  };
  const field = (p) => { const x = (p[0] - O[0]) / e, y = (p[1] - O[1]) / e, z = (p[2] - O[2]) / e; if (x < 0 || y < 0 || z < 0 || x >= nx - 1 || y >= ny - 1 || z >= nz - 1) return 1; const X = x | 0, Y = y | 0, Z = z | 0, u = x - X, v = y - Y, w = z - Z, q = Z * sz + Y * sy + X, l = (a, b, t) => a + (b - a) * t; return l(l(l(F[q], F[q + 1], u), l(F[q + sy], F[q + sy + 1], u), v), l(l(F[q + sz], F[q + sz + 1], u), l(F[q + sz + sy], F[q + sz + sy + 1], u), v), w); };
  const shapes = limbs(list.filter((s) => !s.paint), 1.15 * e).sort((a, b) => b.slim - a.slim), exact = (p, skip) => { let d = 1e9; for (const a of shapes) if (a !== skip) d = Math.min(d, distance(a, ...p)); return d; }, slope = (f, p) => { const g = [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return f(a) - f(b); }), L = len(...g) || 1; return g.map((v) => v / L); };
  for (const a of shapes) if (a.radii) { const p = a.pts[0], f = (q) => exact(q, a), d = f(p); if (d > -0.8 * a.r && d < 6 * a.r) { const g = slope(f, p); a.pts.unshift(p.map((v, i) => v - g[i] * (d + 1.2 * a.r))); a.radii.unshift(a.radii[0]); for (let i = 0; i < 3; i++) { a.hull[i] = Math.min(a.hull[i], a.pts[0][i]); a.hull[i + 3] = Math.max(a.hull[i + 3], a.pts[0][i]); } } }      // a leg always starts inside the body
  for (const a of shapes) join(a, Math.max(1.5 * e, Math.min(0.75 * a.slim, 6 * e)));
  /** Push a point that is not deep enough back below the skin. */
  const near = (p) => { const f = field(p); return f > 4 * e ? exact(p) : f; };      // the grid only knows the surroundings of the skin
  out.depth = near; out.cell = e; out.tuck = (p, more = 0) => { for (let n = 0; n < 8; n++) { const f = near(p) + 0.9 * e + more; if (f <= 0 || (n > 2 && f < 0.65 * e + more)) return p;      // thin fins have no room for more
      const g = slope(near, p); p = p.map((v, i) => v - g[i] * f * 0.9); } return p; };
  /** Eyes that float above the head come down to it, and pupils with their eye. */
  const eyes = solids.filter((s) => (s.part.shape === 'sphere' && /eye|turret/.test(s.part.id) && !/pupil/.test(s.part.id)) || s.part.id === 'blowhole').map((s) => { const d = near(s.pos), r = s.part.size[0] / 2, g = slope(near, s.pos); return { at: s.pos, by: d > 0.2 * r ? g.map((v) => -v * (d - 0.1 * r)) : [0, 0, 0] }; });
  out.settle = (part, pos) => { if (!(part.shape === 'sphere' && /eye|pupil|turret/.test(part.id)) && part.id !== 'blowhole') return pos; if (!eyes.length) return pos; const b = eyes.reduce((a, c) => (len(...c.at.map((v, i) => v - pos[i])) < len(...a.at.map((v, i) => v - pos[i])) ? c : a)); return pos.map((v, i) => v + b.by[i]); };
  out.keeps = (part) => KEEP.test(part.id);

  // the surface (naive surface nets): one point for every cell that the surface passes, one square for every edge it cuts
  const at = new Int32Array(nx * ny * nz).fill(-1), P = [], G = [], own = [], rgb = [], quads = [];
  for (let z = 1; z < nz - 2; z++) for (let y = 1; y < ny - 2; y++) for (let x = 1; x < nx - 2; x++) {
    const q = z * sz + y * sy + x; let inside = 0; for (let c = 0; c < 8; c++) if (F[q + (c & 1) + (c & 2 ? sy : 0) + (c & 4 ? sz : 0)] < 0) inside++; if (!inside || inside === 8) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) { if (c & b) continue; const f = F[q + (c & 1) + (c & 2 ? sy : 0) + (c & 4 ? sz : 0)], d = c | b, h = F[q + (d & 1) + (d & 2 ? sy : 0) + (d & 4 ? sz : 0)]; if (f < 0 === h < 0) continue; const t = f / (f - h); X += (c & 1) + (b === 1 ? t : 0); Y += (c >> 1 & 1) + (b === 2 ? t : 0); Z += (c >> 2) + (b === 4 ? t : 0); n++; }
    const p = [O[0] + (x + X / n) * e, O[1] + (y + Y / n) * e, O[2] + (z + Z / n) * e], g = [0, 1, 2].map((i) => { const r = [...p], l = [...p]; r[i] += e; l[i] -= e; return field(r) - field(l); }), L = len(...g) || 1;
    // the nearest part owns this point; near a border the colors mix
    let near = 1e9, who = 0; const ds = list.map((s, i) => { const h = s.a.hull, far = Math.max(h[0] - p[0], p[0] - h[3], h[1] - p[1], p[1] - h[4], h[2] - p[2], p[2] - h[5]); const d = far > 8 * e ? 1e9 : distance(s.a, ...p); if (!s.paint && d < near) { near = d; who = i; } return d; });
    const c = [0, 0, 0]; let sum = 0; ds.forEach((d, i) => { if (list[i].paint) return; const k = d > near + 5 * e ? 0 : Math.exp((near - d) / (0.45 * e)); if (!k) return; sum += k; for (let j = 0; j < 3; j++) c[j] += k * list[i].rgb[j]; });
    for (let j = 0; j < 3; j++) c[j] /= sum; list.forEach((s, i) => { if (!s.paint) return; const t = Math.max(0, Math.min(1, 1 - ds[i] / (1.6 * e))); for (let j = 0; j < 3; j++) c[j] += (s.rgb[j] - c[j]) * t; if (t > 0.5) who = i; });
    at[q] = P.length; P.push(p); G.push(g.map((v) => v / L)); own.push(who); rgb.push(c);
  }
  for (let z = 1; z < nz - 2; z++) for (let y = 1; y < ny - 2; y++) for (let x = 1; x < nx - 2; x++) { const q = z * sz + y * sy + x, f = F[q] < 0; for (const [d, u, v] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) { if (f === F[q + d] < 0) continue; const r = [at[q - u - v], at[q - v], at[q], at[q - u]]; if (r.some((i) => i < 0)) continue; quads.push(f ? r : [r[3], r[2], r[1], r[0]]); } }
  const bags = list.map(() => ({ map: new Map(), position: [], normal: [], color: [], index: [] }));
  for (const r of quads) { const votes = r.map((i) => own[i]), who = votes.sort((a, b) => votes.filter((v) => v === b).length - votes.filter((v) => v === a).length)[0], b = bags[who], n = r.map((i) => { let j = b.map.get(i); if (j === undefined) { j = b.map.size; b.map.set(i, j); b.position.push(...P[i]); b.normal.push(...G[i]); b.color.push(...rgb[i]); } return j; }); b.index.push(n[0], n[1], n[2], n[0], n[2], n[3]); }
  bags.forEach((b, i) => { if (b.index.length) out.set(list[i].id, { position: new Float32Array(b.position), normal: new Float32Array(b.normal), color: new Float32Array(b.color), index: b.index }); }); return out;
}
