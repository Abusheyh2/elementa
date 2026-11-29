// Voxel picking in grid space (x in 0..W, y in 0..H, z in 0..D; y up). Pure: no DOM / three.
// dims = [W, H, D]; cell index i = x + z*W + y*W*D.

/**
 * Amanatides–Woo grid traversal. `test(i)` says whether cell index i stops the ray.
 * o, d: ray origin and direction in grid coordinates.
 * Returns { hit:[x,y,z], normal:[nx,ny,nz], place:[x,y,z]|null, ground:false }
 *      or { hit:null, ground:true, normal:[0,1,0], place:[x,0,z] } when the ray reaches the floor,
 *      or null if it leaves the box.
 */
export function raycastGrid(dims, test, o, d) {
  const [W, H, D] = dims;
  const size = [W, H, D];
  let tmin = 0, tmax = Infinity, entryAxis = -1;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < 0 || o[a] > size[a]) return null;
      continue;
    }
    let t1 = (0 - o[a]) / d[a], t2 = (size[a] - o[a]) / d[a];
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; }
    if (t1 > tmin) { tmin = t1; entryAxis = a; }
    if (t2 < tmax) tmax = t2;
  }
  if (tmin > tmax) return null;
  const t0 = tmin + 1e-5;
  const p = [o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0];
  const c = p.map((v, a) => Math.min(size[a] - 1, Math.max(0, Math.floor(v))));
  const step = d.map((v) => (v > 0 ? 1 : v < 0 ? -1 : 0));
  const tDelta = d.map((v) => (v !== 0 ? Math.abs(1 / v) : Infinity));
  const tNext = [0, 1, 2].map((a) => {
    if (step[a] === 0) return Infinity;
    const edge = step[a] > 0 ? c[a] + 1 : c[a];
    return t0 + (edge - p[a]) / d[a];
  });
  let normal = null;
  if (entryAxis >= 0) { normal = [0, 0, 0]; normal[entryAxis] = -step[entryAxis]; }
  const WD = W * D;
  for (let n = 0; n < W + H + D + 3; n++) {
    const i = c[0] + c[2] * W + c[1] * WD;
    if (test(i)) {
      const nn = normal || [0, 0, 0];
      const place = [c[0] + nn[0], c[1] + nn[1], c[2] + nn[2]];
      const ok = normal && place.every((v, a) => v >= 0 && v < size[a]);
      return { hit: c.slice(), normal: nn, place: ok ? place : null, ground: false };
    }
    // advance along the axis whose boundary is closest
    let a = 0;
    if (tNext[1] < tNext[a]) a = 1;
    if (tNext[2] < tNext[a]) a = 2;
    c[a] += step[a];
    tNext[a] += tDelta[a];
    normal = [0, 0, 0]; normal[a] = -step[a];
    if (c[a] < 0 || c[a] >= size[a]) {
      if (a === 1 && c[1] < 0) return { hit: null, ground: true, normal: [0, 1, 0], place: [c[0], 0, c[2]] };
      return null;
    }
  }
  return null;
}

/** Cell where the ray crosses the layer `coord` along `axis` (used to paint on a locked plane). */
export function rayPlaneCell(dims, o, d, axis, coord) {
  if (Math.abs(d[axis]) < 1e-9) return null;
  const t = (coord + 0.5 - o[axis]) / d[axis];
  if (t <= 0) return null;
  const c = [0, 1, 2].map((a) => (a === axis ? coord : Math.floor(o[a] + d[a] * t)));
  return c.every((v, a) => v >= 0 && v < dims[a]) ? c : null;
}
