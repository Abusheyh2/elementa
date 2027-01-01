// 2D structural dynamics: corotational beam finite elements with implicit time steps. Pure JS, no DOM.
//
// A design is { nodes: [{ id, x, y, weld, support }], bars: [{ id, a, b, mat, size }] }, metres, y up.
// Every bar is cut into short beam elements, so it can really bend, bow sideways (buckle) and snap.
// Joints are pins unless welded. Each step solves (M + dt C + dt² K) v = M v0 + dt f with a banded Cholesky
// factorisation that is reused until the shape has changed noticeably, which keeps slow computers happy.
// Simplification: a bar snaps when its stress passes the strength of the material. Real steel yields first.
import { MATERIALS, BAY } from './materials.js';

export const G = 9.81, AIR = 1.225;
const ALPHA = 0.12, BETA = 0.0025;       // Rayleigh damping, roughly 2% for slow sway
const wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);

/** Wind speed at height y, given the speed 10 m above the ground. */
export const windAt = (v10, y) => v10 * Math.pow(Math.max(y, 0.5) / 10, 0.15);

export function createSim(design, { groundY = () => 0 } = {}) {
  const nodes = [];   // { joint: design node id | null, rx, ry, rt: restrained? }
  const els = [];
  const byId = new Map();
  const X = [], Y = [], T = [], M = [], J = [];
  const addNode = (x, y, joint, s) => {
    X.push(x); Y.push(y); T.push(0); M.push(0); J.push(0);
    nodes.push({ joint, rx: s === 'pin' || s === 'fixed', ry: !!s, rt: s === 'fixed', welded: false });
    return nodes.length - 1;
  };
  for (const n of design.nodes) {
    const i = addNode(n.x, n.y, n.id, n.support || null);
    nodes[i].welded = !!n.weld || n.support === 'fixed';
    byId.set(n.id, i);
  }
  const bars = design.bars.map((b, bi) => {
    const mat = MATERIALS[b.mat], sec = mat.section(b.size || mat.size);
    const a = byId.get(b.a), c = byId.get(b.b);
    const L = Math.hypot(X[c] - X[a], Y[c] - Y[a]);
    const k = mat.cable ? 1 : 2 * Math.max(1, Math.min(3, Math.ceil(L / 2.4)));   // even, so there is a point at mid-span
    const fix = (nodes[a].welded ? 0.25 : 0) + (nodes[c].welded ? 0.25 : 0);
    const bar = { id: b.id, mat, sec, L, els: [], util: 0, N: 0, mode: 'tension', broken: false, cuts: 0,
      Pcr: mat.cable ? 0 : Math.PI ** 2 * mat.E * sec.I / ((1 - fix) * L) ** 2 };
    let prev = a;
    for (let e = 1; e <= k; e++) {
      const next = e === k ? c : addNode(X[a] + (X[c] - X[a]) * e / k, Y[a] + (Y[c] - Y[a]) * e / k, null, null);
      const l = L / k;
      bar.els.push(els.length);
      els.push({ i: prev, j: next, L0: l, b0: Math.atan2(Y[next] - Y[prev], X[next] - X[prev]), bar: bi,
        ri: e === 1 && !nodes[a].welded, rj: e === k && !nodes[c].welded,   // released (pinned) ends
        EA: mat.E * sec.A, EI: mat.E * sec.I, N: 0, M1: 0, M2: 0, c: 1, s: 0, L: l, alive: true, slack: false, shade: 1, top: true });
      const me = sec.m * l / 2;
      for (const q of [prev, next]) { M[q] += me; J[q] += me * l * l / 12 + 1e-3; }
      prev = next;
    }
    return bar;
  });
  for (let i = 0; i < M.length; i++) if (!M[i]) { M[i] = 1; J[i] = 1; nodes[i].rx = nodes[i].ry = nodes[i].rt = true; }   // loose points do nothing

  let V = new Float64Array(3 * nodes.length), F = new Float64Array(3 * nodes.length);
  let order = null, bw = 0, A = null, factored = false, refAngle = null, sinceFactor = 0, factorDt = 0;
  const sim = { t: 0, X, Y, T, nodes, els, bars, breaks: [], factorCount: 0, unstable: false };

  // ---------------------------------------------------------------- ordering (reverse Cuthill-McKee)
  function buildOrder() {
    const n = nodes.length, adj = Array.from({ length: n }, () => []);
    for (const e of els) if (e.alive) { adj[e.i].push(e.j); adj[e.j].push(e.i); }
    const seen = new Uint8Array(n), list = [];
    const starts = [...adj.keys()].sort((a, b) => adj[a].length - adj[b].length || X[a] - X[b]);
    for (const s of starts) {
      if (seen[s]) continue;
      seen[s] = 1; list.push(s);
      for (let q = list.length - 1; q < list.length; q++) {
        for (const k of adj[list[q]].sort((a, b) => adj[a].length - adj[b].length)) if (!seen[k]) { seen[k] = 1; list.push(k); }
      }
    }
    list.reverse();
    order = new Int32Array(n);
    list.forEach((node, pos) => { order[node] = pos; });
    let d = 0;
    for (const e of els) if (e.alive) d = Math.max(d, Math.abs(order[e.i] - order[e.j]));
    bw = 3 * d + 3;                       // entries per row: column c = row - bw + 1 + k
    A = new Float64Array(3 * n * bw);
    factored = false;
  }

  // ---------------------------------------------------------------- element state
  function updateElement(e) {
    const dx = X[e.j] - X[e.i], dy = Y[e.j] - Y[e.i];
    e.L = Math.hypot(dx, dy) || 1e-9; e.c = dx / e.L; e.s = dy / e.L;
    const turn = wrap(Math.atan2(dy, dx) - e.b0);
    e.N = e.EA * (e.L - e.L0) / e.L0;
    e.slack = false;
    if (bars[e.bar].mat.cable && e.N < 0) { e.N = 0; e.slack = true; }
    const k = e.EI / e.L0, t1 = wrapAll(T[e.i] - turn), t2 = wrapAll(T[e.j] - turn);
    if (!e.EI || (e.ri && e.rj)) e.M1 = e.M2 = 0;
    else if (e.ri) { e.M1 = 0; e.M2 = 3 * k * t2; }
    else if (e.rj) { e.M1 = 3 * k * t1; e.M2 = 0; }
    else { e.M1 = k * (4 * t1 + 2 * t2); e.M2 = k * (2 * t1 + 4 * t2); }
  }
  const wrapAll = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

  const ke = new Float64Array(36), g = new Int32Array(6);
  function elementK(e, scale) {
    const { c, s, L } = e, k = e.EI / e.L0;
    const r = [-c, -s, 0, c, s, 0], z = [s, -c, 0, -s, c, 0];
    const a = e.slack ? 0 : e.EA / e.L0, geo = Math.max(0, e.N) / L;
    let d11 = 4 * k, d12 = 2 * k, d22 = 4 * k;
    if (e.ri && e.rj) d11 = d12 = d22 = 0; else if (e.ri) { d11 = d12 = 0; d22 = 3 * k; } else if (e.rj) { d11 = 3 * k; d12 = d22 = 0; }
    const q1 = z.map((v) => -v / L), q2 = z.map((v) => -v / L); q1[2] += 1; q2[5] += 1;
    for (let p = 0; p < 6; p++) for (let q = 0; q < 6; q++) {
      ke[p * 6 + q] = scale * (a * r[p] * r[q] + geo * z[p] * z[q] + d11 * q1[p] * q1[q] + d12 * (q1[p] * q2[q] + q2[p] * q1[q]) + d22 * q2[p] * q2[q]);
    }
  }

  const held = (i, k) => (k === 0 ? nodes[i].rx : k === 1 ? nodes[i].ry : nodes[i].rt);
  function assemble(massScale, kScale) {
    A.fill(0);
    for (const e of els) {
      if (!e.alive) continue;
      elementK(e, kScale);
      for (let k = 0; k < 3; k++) { g[k] = 3 * order[e.i] + k; g[k + 3] = 3 * order[e.j] + k; }
      for (let p = 0; p < 6; p++) {
        if (held(p < 3 ? e.i : e.j, p % 3)) continue;
        for (let q = 0; q < 6; q++) {
          if (g[q] > g[p] || held(q < 3 ? e.i : e.j, q % 3)) continue;
          A[g[p] * bw + g[q] - g[p] + bw - 1] += ke[p * 6 + q];
        }
      }
    }
    for (let i = 0; i < nodes.length; i++) for (let k = 0; k < 3; k++) {
      const r = 3 * order[i] + k;
      A[r * bw + bw - 1] += held(i, k) ? 1 : (k === 2 ? J[i] : M[i]) * massScale;
    }
  }
  function cholesky() {
    const n = 3 * nodes.length;
    for (let i = 0; i < n; i++) {
      const ri = i * bw + bw - 1 - i, lo = Math.max(0, i - bw + 1);
      for (let j = lo; j <= i; j++) {
        const rj = j * bw + bw - 1 - j;
        let s = A[ri + j];
        for (let k = Math.max(lo, j - bw + 1); k < j; k++) s -= A[ri + k] * A[rj + k];
        if (i === j) { if (!(s > 0)) { s = 1e-9; sim.unstable = true; } A[ri + j] = Math.sqrt(s); } else A[ri + j] = s / A[rj + j];
      }
    }
  }
  const B = { v: new Float64Array(0) };
  function solve(rhs) {               // rhs is in node order; the answer overwrites it
    const n = 3 * nodes.length;
    if (B.v.length !== n) B.v = new Float64Array(n);
    const y = B.v;
    for (let i = 0; i < nodes.length; i++) for (let k = 0; k < 3; k++) y[3 * order[i] + k] = held(i, k) ? 0 : rhs[3 * i + k];
    for (let i = 0; i < n; i++) {
      const ri = i * bw + bw - 1 - i; let s = y[i];
      for (let k = Math.max(0, i - bw + 1); k < i; k++) s -= A[ri + k] * y[k];
      y[i] = s / A[ri + i];
    }
    for (let i = n - 1; i >= 0; i--) {
      const ri = i * bw + bw - 1 - i; const v = (y[i] /= A[ri + i]);
      for (let k = Math.max(0, i - bw + 1); k < i; k++) y[k] -= A[ri + k] * v;
    }
    for (let i = 0; i < nodes.length; i++) for (let k = 0; k < 3; k++) rhs[3 * i + k] = y[3 * order[i] + k];
  }

  // ---------------------------------------------------------------- loads
  /** Which sheets are sheltered from the wind by another one upwind, and which have open sky for snow. */
  function updateExposure(dir) {
    const sheets = els.filter((e) => e.alive && bars[e.bar].mat.sheet);
    for (const e of sheets) {
      const mx = (X[e.i] + X[e.j]) / 2, my = (Y[e.i] + Y[e.j]) / 2;
      e.shade = 1; e.top = true;
      for (const o of sheets) {
        if (o.bar === e.bar) continue;
        const y0 = Math.min(Y[o.i], Y[o.j]), y1 = Math.max(Y[o.i], Y[o.j]), x0 = Math.min(X[o.i], X[o.j]), x1 = Math.max(X[o.i], X[o.j]);
        if (y1 - y0 > 0.3 && my > y0 && my < y1 && ((x0 + x1) / 2 - mx) * dir < -0.3) e.shade = 0.5;   // suction still pulls on the lee side
        if (x1 - x0 > 0.3 && mx > x0 && mx < x1 && (y0 + y1) / 2 > my + 0.3) e.top = false;
      }
    }
  }

  function addPoint(e, f, x) {        // vertical force f at position x on element e, shared by its two ends
    const a = Math.max(0, Math.min(1, (x - X[e.i]) / ((X[e.j] - X[e.i]) || 1e-9)));
    F[3 * e.i + 1] += f * (1 - a); F[3 * e.j + 1] += f * a;
  }
  /** Highest road element under x, or null. */
  sim.roadAt = (x) => {
    let best = null, by = -Infinity;
    for (const e of els) {
      if (!e.alive || !bars[e.bar].mat.road) continue;
      const x0 = X[e.i], x1 = X[e.j];
      if (x < Math.min(x0, x1) || x > Math.max(x0, x1) || Math.abs(x1 - x0) < 1e-6) continue;
      const y = Y[e.i] + (Y[e.j] - Y[e.i]) * (x - x0) / (x1 - x0);
      if (y > by) { by = y; best = e; }
    }
    return best && { e: best, y: by };
  };

  let exposureAge = 99;
  function applyLoads(ld) {
    F.fill(0);
    const gr = (ld.gravity ?? 1) * G, ax = ld.quake || 0;
    for (let i = 0; i < nodes.length; i++) { F[3 * i + 1] -= M[i] * gr; F[3 * i] -= M[i] * ax; }   // quake: we ride on the ground, so it pushes everything
    if ((ld.wind || ld.snow) && exposureAge++ > 20) { updateExposure(Math.sign(ld.wind) || 1); exposureAge = 0; }
    if (ld.wind) for (const e of els) {
      if (!e.alive) continue;
      const sec = bars[e.bar].sec, y = (Y[e.i] + Y[e.j]) / 2;
      const ux = windAt(ld.wind, y) - (V[3 * e.i] + V[3 * e.j]) / 2, uy = -(V[3 * e.i + 1] + V[3 * e.j + 1]) / 2;
      const nx = -e.s, ny = e.c, un = ux * nx + uy * ny;
      const f = 0.5 * AIR * 1.3 * sec.w * e.L0 * un * Math.abs(un) * (bars[e.bar].mat.sheet ? e.shade : 1) / 2;
      for (const q of [e.i, e.j]) { F[3 * q] += f * nx; F[3 * q + 1] += f * ny; }
    }
    if (ld.snow) for (const e of els) {
      if (!e.alive || !e.top || !bars[e.bar].mat.sheet) continue;
      const f = ld.snow * BAY * Math.abs(X[e.j] - X[e.i]) / 2;
      F[3 * e.i + 1] -= f; F[3 * e.j + 1] -= f;
    }
    for (const p of ld.points || []) { F[3 * p.node] += p.fx || 0; F[3 * p.node + 1] += p.fy || 0; }
    for (const a of ld.axles || []) { const r = sim.roadAt(a.x); if (r) addPoint(r.e, -a.f, a.x); }
  }

  // ---------------------------------------------------------------- stepping
  function needFactor(dt) {
    if (!factored || dt !== factorDt || ++sinceFactor > 120) return true;
    for (let k = 0; k < els.length; k++) {
      const e = els[k];
      if (e.alive && (Math.abs(e.c - refAngle[2 * k]) > 0.015 || Math.abs(e.s - refAngle[2 * k + 1]) > 0.015 || e.slack !== e.wasSlack)) return true;
    }
    return false;
  }
  function snap(e, atJ, mode) {
    const bar = bars[e.bar], old = atJ ? e.j : e.i;
    const joint = nodes[old].joint != null;
    const n = addNode(X[old], Y[old], null, null);
    T[n] = T[old];
    const m = bar.sec.m * e.L0 / 2; M[n] = m; J[n] = m * e.L0 * e.L0 / 12 + 1e-3;
    M[old] = Math.max(1e-2, M[old] - m); J[old] = Math.max(1e-3, J[old] - J[n]);
    if (atJ) { e.j = n; if (joint) e.rj = false; } else { e.i = n; if (joint) e.ri = false; }
    const v2 = new Float64Array(3 * nodes.length); v2.set(V); for (let k = 0; k < 3; k++) v2[3 * n + k] = V[3 * old + k];
    V = v2; F = new Float64Array(3 * nodes.length);
    sim.breaks.push({ bar: bar.id, mode, x: X[n], y: Y[n], t: sim.t, first: !sim.breaks.length });
    bar.broken = true; bar.cuts++;
    order = null;
  }

  /** Advance by dt seconds under loads { gravity (×g), wind (m/s), snow (Pa), quake (m/s²), axles: [{x, f}], points: [{node, fx, fy}] }. */
  sim.step = (dt, loads = {}) => {
    if (!order) buildOrder();
    for (const e of els) if (e.alive) updateElement(e);
    if (needFactor(dt)) {
      assemble(1 + dt * ALPHA, dt * (dt + BETA)); cholesky();
      factored = true; factorDt = dt; sinceFactor = 0; sim.factorCount++;
      refAngle = new Float64Array(2 * els.length);
      els.forEach((e, k) => { refAngle[2 * k] = e.c; refAngle[2 * k + 1] = e.s; e.wasSlack = e.slack; });
    }
    applyLoads(loads);
    for (const e of els) {
      if (!e.alive) continue;
      const q = (e.M1 + e.M2) / e.L, a = 3 * e.i, b = 3 * e.j;
      // minus the internal force: axial pull along the bar, shear across it, moments at the ends
      F[a] += e.N * e.c + q * e.s; F[a + 1] += e.N * e.s - q * e.c; F[a + 2] -= e.M1;
      F[b] -= e.N * e.c + q * e.s; F[b + 1] -= e.N * e.s - q * e.c; F[b + 2] -= e.M2;
    }
    for (let i = 0; i < nodes.length; i++) for (let k = 0; k < 3; k++) V[3 * i + k] = (k === 2 ? J[i] : M[i]) * V[3 * i + k] + dt * F[3 * i + k];
    solve(V);
    for (let i = 0; i < nodes.length; i++) {
      X[i] += dt * V[3 * i]; Y[i] += dt * V[3 * i + 1]; T[i] += dt * V[3 * i + 2];
      const gy = groundY(X[i]);
      if (!nodes[i].ry && Y[i] < gy) { Y[i] = gy; if (V[3 * i + 1] < 0) V[3 * i + 1] *= -0.15; V[3 * i] *= 0.6; }
    }
    sim.t += dt;
    measure(loads.unbreakable);
  };

  function measure(unbreakable) {
    let worst = null, wu = 1;
    for (const bar of bars) { bar.util = 0; bar.N = 0; }
    for (const e of els) {
      if (!e.alive) continue;
      const bar = bars[e.bar], { A: area, W } = bar.sec, ax = e.N / area;
      const m = Math.max(Math.abs(e.M1), Math.abs(e.M2)) / W;
      const ut = (ax + m) / bar.mat.tension, uc = bar.mat.cable ? 0 : (m - ax) / bar.mat.compression;
      const ub = e.N < 0 && bar.Pcr && !bar.broken ? -e.N / bar.Pcr : 0;
      const u = Math.max(ut, uc);
      const mode = ub > 0.8 ? 'buckling' : m > Math.abs(ax) ? 'bending' : e.N > 0 ? 'tension' : 'compression';
      if (Math.max(u, ub) > bar.util) { bar.util = Math.max(u, ub); bar.mode = mode; }
      if (Math.abs(e.N) > Math.abs(bar.N)) bar.N = e.N;
      if (u > wu && bar.cuts < 2) { wu = u; worst = [e, Math.abs(e.M2) >= Math.abs(e.M1), mode]; }
    }
    if (worst && !unbreakable) snap(...worst);
  }

  /**
   * Natural sideways sway in Hz, or 0 if the structure is loose. Finds the slowest vibration modes one by one (inverse
   * iteration) and returns the one that moves the most mass sideways, so a single humming thin bar is not mistaken for it.
   */
  sim.naturalFrequency = () => {
    if (!els.length) return 0;
    if (!order) buildOrder();
    for (const e of els) updateElement(e);
    const shift = 0.05;                                        // keeps the matrix solvable if something is loose
    assemble(shift, 1); cholesky(); factored = false;
    const n = 3 * nodes.length, mass = (q) => (q % 3 === 2 ? J : M)[(q / 3) | 0];
    const dot = (a, b) => { let s = 0; for (let q = 0; q < n; q++) s += a[q] * b[q] * mass(q); return s; };
    let total = 0; for (let i = 0; i < nodes.length; i++) if (!nodes[i].rx) total += M[i];
    const modes = []; let best = 0, bestShare = 0, shareSum = 0;
    for (let m = 0; m < 10 && shareSum < 0.75 && bestShare < 1 - shareSum; m++) {
      let v = new Float64Array(n), w2 = 0;
      for (let i = 0; i < nodes.length; i++) { v[3 * i] = nodes[i].rx ? 0 : 1 + 0.01 * Math.sin(7 * i); v[3 * i + 1] = nodes[i].ry ? 0 : 0.01 * Math.cos(5 * i); }
      for (let it = 0; it < 30; it++) {
        for (const o of modes) { const c = dot(v, o); for (let q = 0; q < n; q++) v[q] -= c * o[q]; }
        const s = 1 / Math.sqrt(dot(v, v) || 1), u = new Float64Array(n);
        for (let q = 0; q < n; q++) { v[q] *= s; u[q] = v[q] * mass(q); }
        solve(u);
        const next = 1 / (dot(u, v) || 1e-12), settled = Math.abs(next - w2) < 1e-4 * next;
        w2 = next; v = u;
        if (settled && it > 3) break;
      }
      const s = 1 / Math.sqrt(dot(v, v) || 1); let px = 0;
      for (let q = 0; q < n; q++) { v[q] *= s; if (q % 3 === 0) px += v[q] * M[q / 3]; }
      const f = Math.sqrt(Math.max(0, w2 - shift)) / (2 * Math.PI), share = px * px / total;
      if (f < 0.06) return 0;
      modes.push(v); shareSum += share;
      if (share > bestShare) { bestShare = share; best = f; }
    }
    return best;
  };

  sim.velocity = (i, k) => V[3 * i + k];
  /** Where a design joint is now (the structure may have moved). */
  sim.jointPos = (id) => { const i = byId.get(id); return i == null ? null : [X[i], Y[i]]; };
  sim.mass = () => bars.reduce((s, b) => s + b.sec.m * b.L, 0);
  return sim;
}

export function designStats(design) {
  const at = new Map(design.nodes.map((n) => [n.id, n]));
  let mass = 0, cost = 0;
  for (const b of design.bars) {
    const m = MATERIALS[b.mat], p = at.get(b.a), q = at.get(b.b);
    const kg = m.section(b.size || m.size).m * Math.hypot(p.x - q.x, p.y - q.y);
    mass += kg; cost += kg * m.cost;
  }
  return { mass, cost };
}
