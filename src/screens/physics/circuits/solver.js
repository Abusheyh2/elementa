// Circuit engine: Modified Nodal Analysis with backward-Euler companion models,
// Newton-Raphson (with junction voltage limiting) for diodes / LEDs / transistors / solar cells,
// and discrete per-substep updates for switches, relays, logic gates, flip-flops and the chip.
// Pure JS, no DOM. Runtime state lives in a WeakMap keyed by the circuit object, so the circuit
// itself stays a plain JSON-serialisable model.

import { COMP_BY_TYPE, terminalPositions, ledForwardVoltage } from './components.js';
import { compileProgram, createChipState, runChip } from './chip.js';

export const H_MAX = 1e-4;        // max internal substep (s)
const GMIN = 1e-9;                // leakage from every node to ground (keeps floating nodes solvable)
const RON = 1e-3;                 // closed switch / ammeter / fuse resistance (Ω)
const VT = 0.025852;              // thermal voltage at 300 K
const CHIP_TICK = 1e-3;           // chip interpreter tick (s)
const MAX_DT = 0.1;               // largest dt accepted per stepCircuit call
export const FAST_DT = 1e-4, FAST_N = 20000;   // scope ring: 2 s at 10 kHz
export const SLOW_DT = 5e-3, SLOW_N = 4000;    // scope ring: 20 s at 200 Hz
const LED_EFF = 0.1, BULB_EFF = 0.05;

const NONLINEAR = new Set(['diode', 'led', 'laser', 'zener', 'npn', 'solar', 'photodiode', 'isource', 'dcsource']);
const SOURCES = new Set(['battery', 'dcsource', 'acsource']);   // MNA branch elements
const LOGIC2 = { and: (a, b) => a && b, or: (a, b) => a || b, nand: (a, b) => !(a && b), nor: (a, b) => !(a || b), xor: (a, b) => a !== b };

const sims = new WeakMap();

function newSim() {
  return {
    t: 0, sig: null, net: null, states: new Map(), N: 0, nNodes: 0,
    A: null, b: null, x: null, xn: null, lu: null, Aprev: null, perm: null, luValid: false,
    hasNL: false, light: Object.create(null), lastInputs: {}, summary: { ok: true }, events: [],
    editorOpen: false, nextFast: 0, nextSlow: 0, progCache: new Map(), shortNow: false, warn: null,
    loadAvg: 0,
  };
}

export function getSim(circuit) {
  let s = sims.get(circuit);
  if (!s) { s = newSim(); sims.set(circuit, s); }
  return s;
}

export function resetSim(circuit) { sims.delete(circuit); }

// ------------------------------------------------------------------ topology
function topoSig(c) {
  let h = 2166136261 >>> 0;
  const mix = (v) => { h = Math.imul(h ^ (v | 0), 16777619) >>> 0; };
  const mixS = (s) => { for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); };
  for (const p of c.parts || []) { mixS(p.id); mixS(p.type); mix(p.x * 7 + 3); mix(p.y * 13 + 5); mix(p.rot || 0); }
  mix(-1);
  for (const w of c.wires || []) { mix(w.x1); mix(w.y1); mix(w.x2); mix(w.y2); }
  return `${(c.parts || []).length}:${(c.wires || []).length}:${h}`;
}

function initState(type) {
  const st = { type, v: 0, i: 0, V: 0, I: 0, P: 0, vd: 0, vd2: 0, ev: 0 };
  switch (type) {
    case 'chip': st.chip = createChipState(); st.nextTick = 0; st.src = null; st.prog = null; st.prevOuts = '0000'; break;
    case 'dff': st.q = 0; st.clk = 0; break;
    case 'motor': st.w = 0; st.angle = 0; break;
    case 'fuse': st.T = 0; st.blown = false; break;
    case 'led': case 'laser': st.heat = 0; st.burnt = false; break;
    case 'transformer': st.i1 = 0; st.i2 = 0; break;
    case 'relay': st.on = false; break;
    case 'probe': st.fast = new Float32Array(FAST_N); st.fi = 0; st.fc = 0; st.slow = new Float32Array(SLOW_N); st.si = 0; st.sc = 0; break;
    case 'npn': st.vbe = 0; st.vbc = 0; break;
    case 'dcsource': st.cc = false; break;
  }
  if (type in LOGIC2 || type === 'not') st.ins = [0, 0];
  return st;
}

function buildNet(circuit, sim) {
  const pts = new Map(); const px = []; const py = [];
  const pid = (x, y) => {
    const k = x + ',' + y;
    let i = pts.get(k);
    if (i === undefined) { i = px.length; pts.set(k, i); px.push(x); py.push(y); }
    return i;
  };
  const els = [];
  const termAt = []; // point -> [[el, k], ...]
  for (const part of circuit.parts || []) {
    const def = COMP_BY_TYPE[part.type];
    if (!def || def.tool) continue;
    const tp = terminalPositions(part);
    const ptsIdx = tp.map(([x, y]) => pid(x, y));
    let st = sim.states.get(part.id);
    if (!st || st.type !== part.type) { st = initState(part.type); sim.states.set(part.id, st); }
    els.push({ part, type: part.type, def, pts: ptsIdx, n: null, st, br: -1, ti: new Float64Array(tp.length) });
  }
  // drop states of removed parts
  const alive = new Set(els.map((e) => e.part.id));
  for (const id of [...sim.states.keys()]) if (!alive.has(id)) sim.states.delete(id);

  const wires = (circuit.wires || []).filter((w) => !(w.x1 === w.x2 && w.y1 === w.y2));
  for (const w of wires) { pid(w.x1, w.y1); pid(w.x2, w.y2); }
  const NP = px.length;
  const GND = NP;
  const par = new Int32Array(NP + 1); for (let i = 0; i <= NP; i++) par[i] = i;
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };

  // wire sub-segments (edges) between consecutive connection points along each wire
  const edges = []; // { a, b, wire, x1,y1,x2,y2 }
  wires.forEach((w) => {
    const horiz = w.y1 === w.y2, vert = w.x1 === w.x2;
    const list = [];
    if (horiz || vert) {
      const lo = horiz ? Math.min(w.x1, w.x2) : Math.min(w.y1, w.y2);
      const hi = horiz ? Math.max(w.x1, w.x2) : Math.max(w.y1, w.y2);
      for (let i = 0; i < NP; i++) {
        if (horiz ? (py[i] === w.y1 && px[i] >= lo && px[i] <= hi) : (px[i] === w.x1 && py[i] >= lo && py[i] <= hi)) {
          list.push([horiz ? px[i] : py[i], i]);
        }
      }
      list.sort((a, b) => a[0] - b[0]);
      if (horiz ? w.x1 > w.x2 : w.y1 > w.y2) list.reverse();
    } else {
      list.push([0, pid(w.x1, w.y1)], [1, pid(w.x2, w.y2)]);
    }
    for (let k = 1; k < list.length; k++) {
      const a = list[k - 1][1], b = list[k][1];
      unite(a, b);
      edges.push({ a, b, wire: w.id, x1: px[a], y1: py[a], x2: px[b], y2: py[b] });
    }
  });

  for (const el of els) el.pts.forEach((p, k) => { (termAt[p] || (termAt[p] = [])).push([el, k]); });
  let hasGround = false;
  for (const el of els) if (el.type === 'ground') { unite(el.pts[0], GND); hasGround = true; }

  // reference node
  let refRoot = -1;
  if (hasGround) refRoot = find(GND);
  else {
    const src = els.find((e) => SOURCES.has(e.type) || e.type === 'isource' || e.type === 'solar');
    if (src) refRoot = find(src.pts[1]);
    else if (els.length && els[0].pts.length) refRoot = find(els[0].pts[0]);
  }
  const nodeOfRoot = new Map();
  let nNodes = 0;
  const pointNode = new Int32Array(NP);
  for (let i = 0; i < NP; i++) {
    const r = find(i);
    if (r === refRoot) { pointNode[i] = -1; continue; }
    let n = nodeOfRoot.get(r);
    if (n === undefined) { n = nNodes++; nodeOfRoot.set(r, n); }
    pointNode[i] = n;
  }
  let m = 0;
  for (const el of els) {
    el.n = el.pts.map((p) => pointNode[p]);
    if (SOURCES.has(el.type)) el.br = nNodes + m++;
  }
  const N = nNodes + m;

  // spanning forest over the wire graph for drawing wire currents
  const adj = Array.from({ length: NP }, () => []);
  edges.forEach((e, i) => { adj[e.a].push(i); adj[e.b].push(i); });
  const seen = new Uint8Array(NP);
  const order = []; const parEdge = new Int32Array(NP).fill(-1); const parPt = new Int32Array(NP).fill(-1);
  const bfs = (root) => {
    seen[root] = 1; order.push(root);
    for (let qi = order.length - 1; qi < order.length; qi++) {
      const p = order[qi];
      for (const ei of adj[p]) {
        const e = edges[ei]; const o = e.a === p ? e.b : e.a;
        if (!seen[o]) { seen[o] = 1; parEdge[o] = ei; parPt[o] = p; order.push(o); }
      }
    }
  };
  for (const el of els) if (el.type === 'ground' && !seen[el.pts[0]]) bfs(el.pts[0]);
  for (let i = 0; i < NP; i++) if (!seen[i]) bfs(i);

  sim.net = { els, edges, px, py, pts, pointNode, termAt, order, parEdge, parPt, nNodes, hasGround };
  sim.nNodes = nNodes; sim.N = N;
  sim.A = new Float64Array(N * N); sim.Aprev = new Float64Array(N * N); sim.lu = new Float64Array(N * N);
  sim.b = new Float64Array(N); sim.x = new Float64Array(N); sim.xn = new Float64Array(N);
  sim.perm = new Int32Array(N); sim.luValid = false;
  sim.hasNL = els.some((e) => NONLINEAR.has(e.type));
  sim.edgeI = new Float64Array(edges.length);
}

function ensureNet(circuit, sim) {
  const sig = topoSig(circuit);
  if (sig !== sim.sig || !sim.net) { buildNet(circuit, sim); sim.sig = sig; }
}

// ------------------------------------------------------------------ linear algebra
function luFactor(a, N, perm) {
  for (let k = 0; k < N; k++) perm[k] = k;
  for (let k = 0; k < N; k++) {
    let p = k, mx = Math.abs(a[k * N + k]);
    for (let i = k + 1; i < N; i++) { const v = Math.abs(a[i * N + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > 1e-30)) return false;
    if (p !== k) {
      for (let j = 0; j < N; j++) { const t = a[k * N + j]; a[k * N + j] = a[p * N + j]; a[p * N + j] = t; }
      const t = perm[k]; perm[k] = perm[p]; perm[p] = t;
    }
    const piv = a[k * N + k];
    for (let i = k + 1; i < N; i++) {
      const f = a[i * N + k];
      if (f === 0) continue;
      const g = f / piv; a[i * N + k] = g;
      const ri = i * N, rk = k * N;
      for (let j = k + 1; j < N; j++) a[ri + j] -= g * a[rk + j];
    }
  }
  return true;
}

function luSolve(a, N, perm, b, x) {
  for (let i = 0; i < N; i++) {
    let s = b[perm[i]];
    const ri = i * N;
    for (let j = 0; j < i; j++) s -= a[ri + j] * x[j];
    x[i] = s;
  }
  for (let i = N - 1; i >= 0; i--) {
    let s = x[i];
    const ri = i * N;
    for (let j = i + 1; j < N; j++) s -= a[ri + j] * x[j];
    x[i] = s / a[ri + i];
  }
}

// ------------------------------------------------------------------ device helpers
// diode current with exponential capped to a straight line above i ≈ 10 A (keeps Newton finite)
function junction(v, Is, nVt, out) {
  const vmax = nVt * Math.log(10 / Is + 1);
  if (v > vmax) {
    const e = Math.exp(vmax / nVt);
    out.g = Is * e / nVt; out.i = Is * (e - 1) + out.g * (v - vmax);
  } else {
    const e = Math.exp(v / nVt);
    out.i = Is * (e - 1); out.g = Is * e / nVt;
  }
  out.g += GMIN;
  out.i += GMIN * v;
  return out;
}

function pnjlim(vnew, vold, vt, vcrit) {
  if (vnew > vcrit && Math.abs(vnew - vold) > 2 * vt) {
    if (vold > 0) {
      const arg = 1 + (vnew - vold) / vt;
      vnew = arg > 0 ? vold + vt * Math.log(arg) : vcrit;
    } else {
      vnew = vt * Math.log(Math.max(vnew / vt, 1e-30));
    }
  }
  return vnew;
}
const vcritOf = (Is, nVt) => nVt * Math.log(nVt / (Math.SQRT2 * Is));

function diodeParams(el) {
  const p = el.part.params || {};
  switch (el.type) {
    case 'led': case 'laser': {
      const nVt = 2 * VT;
      const vf = ledForwardVoltage(p.wl ?? 630);
      return { Is: 0.02 / (Math.exp(vf / nVt) - 1), nVt };
    }
    case 'solar': return { Is: 1e-10, nVt: VT * Math.max(1, Math.round(p.cells ?? 1)) };
    case 'photodiode': return { Is: 1e-12, nVt: VT };
    default: return { Is: 1e-12, nVt: VT };
  }
}

const J = { i: 0, g: 0 };
const J2 = { i: 0, g: 0 };

// ------------------------------------------------------------------ stamping
function stampAll(sim, t, h) {
  const { A, b, N } = sim;
  A.fill(0); b.fill(0);
  const add = (r, c, v) => { if (r >= 0 && c >= 0) A[r * N + c] += v; };
  const g2 = (p, q, g) => { add(p, p, g); add(q, q, g); add(p, q, -g); add(q, p, -g); };
  const cur = (p, q, i0) => { if (p >= 0) b[p] -= i0; if (q >= 0) b[q] += i0; }; // element current into p = ... + i0
  const vsrc = (p, q, k, E, Rs) => { add(p, k, 1); add(q, k, -1); add(k, p, 1); add(k, q, -1); A[k * N + k] -= Rs; b[k] += E; };

  for (const el of sim.net.els) {
    const n = el.n, st = el.st, p = el.part.params || {};
    switch (el.type) {
      case 'battery': vsrc(n[0], n[1], el.br, +p.emf || 0, Math.max(1e-3, +p.r || 0)); break;
      case 'dcsource':
        if (st.cc) { add(n[0], el.br, 1); add(n[1], el.br, -1); A[el.br * N + el.br] = 1; b[el.br] = -Math.max(1e-4, +p.limit || 1); }
        else vsrc(n[0], n[1], el.br, +p.V || 0, 0.01);
        break;
      case 'acsource': vsrc(n[0], n[1], el.br, (+p.amp || 0) * Math.sin(2 * Math.PI * (+p.freq || 0) * t) + (+p.offset || 0), 0.05); break;
      case 'isource': {
        const I = +p.I || 0, vm = Math.max(0.1, +p.vmax || 30), v = st.vd;
        let g = 0, i = -I;
        if (v > vm) { g = 1; i = -I + (v - vm); } else if (v < -vm) { g = 1; i = -I + (v + vm); }
        g2(n[0], n[1], g); cur(n[0], n[1], i - g * v);
        break;
      }
      case 'resistor': case 'varres': case 'buzzer': g2(n[0], n[1], 1 / Math.max(1e-3, +p.R || 1)); break;
      case 'bulb': g2(n[0], n[1], 1 / bulbR(p)); break;
      case 'ldr': g2(n[0], n[1], 1 / ldrR(p, sim.light[el.part.id] || 0)); break;
      case 'potentiometer': {
        const R = Math.max(1, +p.R || 1), pos = Math.min(1, Math.max(0, +p.pos || 0));
        g2(n[0], n[2], 1 / Math.max(0.01, R * pos));
        g2(n[2], n[1], 1 / Math.max(0.01, R * (1 - pos)));
        break;
      }
      case 'capacitor': { const G = Math.max(1e-12, +p.C || 0) / h; g2(n[0], n[1], G); cur(n[0], n[1], -G * st.v); break; }
      case 'inductor': {
        const L = Math.max(1e-6, +p.L || 0), r = Math.max(1e-3, +p.r || 0);
        const G = 1 / (r + L / h);
        g2(n[0], n[1], G); cur(n[0], n[1], G * (L / h) * st.i);
        break;
      }
      case 'transformer': {
        const tr = transformerMatrices(p, h, st);
        const [P1, P2, S1, S2] = n;
        const G = tr.G;
        // i1 = G11 v1 + G12 v2 + I1 (into P1, out of P2);  i2 = G21 v1 + G22 v2 + I2 (into S1)
        const rowStamp = (rp, rq, g1, g2_, I) => {
          add(rp, P1, g1); add(rp, P2, -g1); add(rp, S1, g2_); add(rp, S2, -g2_);
          add(rq, P1, -g1); add(rq, P2, g1); add(rq, S1, -g2_); add(rq, S2, g2_);
          cur(rp, rq, I);
        };
        rowStamp(P1, P2, G[0], G[1], tr.I1);
        rowStamp(S1, S2, G[2], G[3], tr.I2);
        break;
      }
      case 'switch': case 'button': if (st.on) g2(n[0], n[1], 1 / RON); break;
      case 'ammeter': g2(n[0], n[1], 1 / RON); break;
      case 'fuse': if (!st.blown) g2(n[0], n[1], 1 / RON); break;
      case 'voltmeter': g2(n[0], n[1], 1e-7); break;
      case 'relay': {
        const R = Math.max(1, +p.coilR || 100), L = 0.02;
        const G = 1 / (R + L / h);
        g2(n[0], n[1], G); cur(n[0], n[1], G * (L / h) * st.i);
        if (st.on) g2(n[2], n[3], 1 / RON);
        break;
      }
      case 'motor': {
        const G = 1 / Math.max(0.01, +p.R || 1);
        g2(n[0], n[1], G); cur(n[0], n[1], -G * (+p.k || 0) * st.w);
        break;
      }
      case 'diode': case 'led': case 'laser': case 'photodiode': case 'solar': {
        if (st.burnt) break;
        const dp = diodeParams(el);
        junction(st.vd, dp.Is, dp.nVt, J);
        let i = J.i;
        if (el.type === 'photodiode' || el.type === 'solar') i -= (+p.resp || 0) * (sim.light[el.part.id] || 0);
        g2(n[0], n[1], J.g); cur(n[0], n[1], i - J.g * st.vd);
        break;
      }
      case 'zener': {
        const Vz = Math.max(0.5, +p.Vz || 5.1);
        junction(st.vd, 1e-12, VT, J);
        // reverse breakdown: 5 mA at exactly -Vz, dynamic resistance ≈ 8 Ω
        const nz = 1.5 * VT, Iz0 = 5e-3 * Math.exp(-40);
        junction(-st.vd - Vz + 40 * nz, Iz0, nz, J2);
        const i = J.i - J2.i, g = J.g + J2.g;
        g2(n[0], n[1], g); cur(n[0], n[1], i - g * st.vd);
        break;
      }
      case 'npn': {
        const [B, C, E] = n;
        const Is = 1e-14, bf = Math.max(1, +p.beta || 100), br = 1;
        junction(st.vbe, Is, VT, J); const If = J.i, gf = J.g;
        junction(st.vbc, Is, VT, J2); const Ir = J2.i, gr = J2.g;
        const Ic = If - Ir - Ir / br, Ib = If / bf + Ir / br;
        const a1 = gf, a2 = -gr - gr / br, b1 = gf / bf, b2 = gr / br;
        const IcEq = Ic - a1 * st.vbe - a2 * st.vbc, IbEq = Ib - b1 * st.vbe - b2 * st.vbc;
        add(C, B, a1 + a2); add(C, E, -a1); add(C, C, -a2); if (C >= 0) b[C] -= IcEq;
        add(B, B, b1 + b2); add(B, E, -b1); add(B, C, -b2); if (B >= 0) b[B] -= IbEq;
        add(E, B, -(a1 + a2 + b1 + b2)); add(E, E, a1 + b1); add(E, C, a2 + b2); if (E >= 0) b[E] += IcEq + IbEq;
        break;
      }
      case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'not': {
        const vcc = +p.vcc || 5, out = el.n.length - 1;
        for (let k = 0; k < out; k++) g2(n[k], -1, 1e-6);
        const G = 1 / 25;
        g2(n[out], -1, G); cur(n[out], -1, -G * (st.out ? vcc : 0));
        break;
      }
      case 'dff': {
        const vcc = +p.vcc || 5, G = 1 / 25;
        g2(n[0], -1, 1e-6); g2(n[1], -1, 1e-6);
        g2(n[2], -1, G); cur(n[2], -1, -G * (st.q ? vcc : 0));
        g2(n[3], -1, G); cur(n[3], -1, -G * (st.q ? 0 : vcc));
        break;
      }
      case 'sevenseg': for (let k = 0; k < 7; k++) g2(n[k], -1, 1 / 1000); break;
      case 'chip': {
        const vcc = +p.vcc || 5, G = 1 / 25;
        for (let k = 0; k < 4; k++) g2(n[k], -1, 1e-6);
        for (let k = 0; k < 4; k++) { g2(n[4 + k], -1, G); cur(n[4 + k], -1, -G * st.chip.outs[k] * vcc); }
        break;
      }
      default: break; // ground, probe: no stamp
    }
  }
  for (let i = 0; i < sim.nNodes; i++) A[i * N + i] += GMIN;
}

function bulbR(p) { const V = Math.max(0.1, +p.ratedV || 6), W = Math.max(1e-3, +p.ratedW || 1); return V * V / W; }
function ldrR(p, light) { return Math.max(100, (+p.Rdark || 1e6) / Math.pow(1 + light / 1e-5, 0.7)); }

function transformerMatrices(p, h, st) {
  const n = Math.max(0.001, +p.ratio || 1), Lp = Math.max(1e-4, +p.L || 1), k = 0.995;
  const Ls = Lp * n * n, M = k * Math.sqrt(Lp * Ls);
  const rp = Math.max(1e-3, +p.r || 1), rs = Math.max(1e-3, rp * n * n);
  const z11 = rp + Lp / h, z12 = M / h, z22 = rs + Ls / h;
  const det = z11 * z22 - z12 * z12;
  const G = [z22 / det, -z12 / det, -z12 / det, z11 / det];
  const f1 = (Lp * st.i1 + M * st.i2) / h, f2 = (M * st.i1 + Ls * st.i2) / h;
  return { G, I1: G[0] * f1 + G[1] * f2, I2: G[2] * f1 + G[3] * f2 };
}

// after a solve: update junction guesses (with limiting); returns true when consistent
function updateNonlinear(sim, x) {
  let ok = true;
  const V = (k) => (k < 0 ? 0 : x[k]);
  const tol = (v) => 1e-6 + 1e-6 * Math.abs(v);
  for (const el of sim.net.els) {
    const st = el.st, n = el.n;
    switch (el.type) {
      case 'diode': case 'led': case 'laser': case 'photodiode': case 'solar': {
        if (st.burnt) break;
        const dp = diodeParams(el);
        const raw = V(n[0]) - V(n[1]);
        const lim = pnjlim(raw, st.vd, dp.nVt, vcritOf(dp.Is, dp.nVt));
        if (Math.abs(lim - st.vd) > tol(lim) || lim !== raw) ok = false;
        st.vd = lim;
        break;
      }
      case 'zener': {
        const Vz = Math.max(0.5, +(el.part.params?.Vz) || 5.1);
        const raw = V(n[0]) - V(n[1]);
        let lim = pnjlim(raw, st.vd, VT, vcritOf(1e-12, VT));
        const nz = 1.5 * VT;
        const u = pnjlim(-lim - Vz, -st.vd - Vz, nz, 0.3);
        lim = -u - Vz;
        if (Math.abs(lim - st.vd) > tol(lim) || Math.abs(lim - raw) > 1e-9) ok = false;
        st.vd = lim;
        break;
      }
      case 'npn': {
        const vc = vcritOf(1e-14, VT);
        const rbe = V(n[0]) - V(n[2]), rbc = V(n[0]) - V(n[1]);
        const vbe = pnjlim(rbe, st.vbe, VT, vc), vbc = pnjlim(rbc, st.vbc, VT, vc);
        if (Math.abs(vbe - st.vbe) > tol(vbe) || Math.abs(vbc - st.vbc) > tol(vbc) || vbe !== rbe || vbc !== rbc) ok = false;
        st.vbe = vbe; st.vbc = vbc;
        break;
      }
      case 'isource': {
        const raw = V(n[0]) - V(n[1]);
        if (Math.abs(raw - st.vd) > tol(raw)) ok = false;
        st.vd = raw;
        break;
      }
      case 'dcsource': {
        const p = el.part.params || {};
        const Ik = x[el.br];
        const lim = Math.max(1e-4, +p.limit || 1);
        if (!st.cc && -Ik > lim * 1.0001) { st.cc = true; ok = false; }
        else if (st.cc && (V(n[0]) - V(n[1])) > (+p.V || 0) + 1e-9) { st.cc = false; ok = false; }
        break;
      }
    }
  }
  return ok;
}

function solve(sim) {
  const { A, Aprev, lu, N, perm, b, xn } = sim;
  let same = sim.luValid;
  if (same) { for (let i = 0; i < A.length; i++) if (A[i] !== Aprev[i]) { same = false; break; } }
  if (!same) {
    Aprev.set(A); lu.set(A);
    sim.luValid = luFactor(lu, N, perm);
    if (!sim.luValid) return false;
  }
  luSolve(lu, N, perm, b, xn);
  for (let i = 0; i < N; i++) if (!Number.isFinite(xn[i])) { sim.luValid = false; return false; }
  return true;
}

// ------------------------------------------------------------------ per-substep discrete logic
function preStep(sim, t, h) {
  const x = sim.x;
  const V = (k) => (k < 0 ? 0 : x[k]);
  for (const el of sim.net.els) {
    const st = el.st, p = el.part.params || {}, n = el.n;
    switch (el.type) {
      case 'switch': st.on = !!p.closed; break;
      case 'button': st.on = !!p.pressed; break;
      case 'relay': {
        const pull = Math.max(1e-4, +p.pullIn || 0.03), a = Math.abs(st.i);
        if (!st.on && a >= pull) { st.on = true; }
        else if (st.on && a < 0.6 * pull) st.on = false;
        break;
      }
      case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'not': {
        const vcc = +p.vcc || 5;
        const nin = n.length - 1;
        for (let k = 0; k < nin; k++) {
          const v = V(n[k]);
          if (v > 0.55 * vcc) st.ins[k] = 1; else if (v < 0.45 * vcc) st.ins[k] = 0;
        }
        const out = el.type === 'not' ? !st.ins[0] : LOGIC2[el.type](!!st.ins[0], !!st.ins[1]);
        if (out && !st.out && !(st.ev & 1)) { st.ev |= 1; pushEvent(sim, 'logic', el); }
        st.out = out ? 1 : 0;
        break;
      }
      case 'dff': {
        const vcc = +p.vcc || 5, vd = V(n[0]), vc = V(n[1]);
        let clk = st.clk;
        if (vc > 0.55 * vcc) clk = 1; else if (vc < 0.45 * vcc) clk = 0;
        if (clk && !st.clk) st.q = vd > 0.5 * vcc ? 1 : 0;
        st.clk = clk;
        break;
      }
      case 'chip': {
        const src = String(p.program ?? '');
        if (st.src !== src) {
          let prog = sim.progCache.get(src);
          if (!prog) { prog = compileProgram(src); sim.progCache.set(src, prog); if (sim.progCache.size > 40) sim.progCache.delete(sim.progCache.keys().next().value); }
          st.prog = prog; st.src = src; st.chip = createChipState(); st.nextTick = t;
        }
        if (t >= st.nextTick && st.prog && st.prog.ok) {
          const vcc = +p.vcc || 5;
          const ins = [V(n[0]) / vcc, V(n[1]) / vcc, V(n[2]) / vcc, V(n[3]) / vcc];
          runChip(st.prog, st.chip, t, ins);
          st.nextTick = t - st.nextTick > 5 * CHIP_TICK ? t + CHIP_TICK : st.nextTick + CHIP_TICK;
          const o = st.chip.outs.map((v) => (v > 0.5 ? 1 : 0)).join('');
          if (o !== st.prevOuts) { st.prevOuts = o; st.changes = (st.changes || 0) + 1; if (st.changes >= 2 && !(st.ev & 1)) { st.ev |= 1; pushEvent(sim, 'chip', el); } }
        }
        break;
      }
    }
  }
}

function pushEvent(sim, type, el) {
  if (sim.events.length < 64) sim.events.push({ type, id: el.part.id, partType: el.type, t: sim.t });
}

// ------------------------------------------------------------------ post-step updates + measurements
function postStep(sim, t, h) {
  const x = sim.x;
  const V = (k) => (k < 0 ? 0 : x[k]);
  let short = false;
  for (const el of sim.net.els) {
    const st = el.st, p = el.part.params || {}, n = el.n, ti = el.ti;
    const v = el.n.length >= 2 ? V(n[0]) - V(n[1]) : V(n[0]);
    let i = 0;
    switch (el.type) {
      case 'battery': case 'acsource': case 'dcsource': {
        i = x[el.br];
        const out = -i;
        if (el.type === 'battery') {
          const emf = Math.abs(+p.emf || 0), r = Math.max(1e-3, +p.r || 0);
          st.short = Math.abs(out) > 1 && Math.abs(out) * r > 0.5 * emf;
        } else if (el.type === 'dcsource') {
          st.short = st.cc && Math.abs(v) < 0.25 * Math.abs(+p.V || 0);
        } else {
          st.short = Math.abs(out) > 1 && Math.abs(out) * 0.05 > 0.5 * Math.abs(+p.amp || 0);
        }
        if (st.short) short = true;
        break;
      }
      case 'isource': i = -(+p.I || 0) + (v > (+p.vmax || 30) ? v - (+p.vmax || 30) : v < -(+p.vmax || 30) ? v + (+p.vmax || 30) : 0); break;
      case 'resistor': case 'varres': case 'buzzer': i = v / Math.max(1e-3, +p.R || 1); break;
      case 'bulb': i = v / bulbR(p); break;
      case 'ldr': st.R = ldrR(p, sim.light[el.part.id] || 0); i = v / st.R; break;
      case 'potentiometer': {
        const R = Math.max(1, +p.R || 1), pos = Math.min(1, Math.max(0, +p.pos || 0));
        const iA = (V(n[0]) - V(n[2])) / Math.max(0.01, R * pos);
        const iB = (V(n[1]) - V(n[2])) / Math.max(0.01, R * (1 - pos));
        ti[0] = iA; ti[1] = iB; ti[2] = -(iA + iB);
        st.V = v; st.I = iA; st.P = iA * (V(n[0]) - V(n[2])) + iB * (V(n[1]) - V(n[2]));
        continue;
      }
      case 'capacitor': {
        const C = Math.max(1e-12, +p.C || 0);
        i = C * (v - st.v) / h; st.v = v; st.q = C * v;
        if (Math.abs(v) > 1 && Math.abs(i) < 1e-4 && !(st.ev & 1)) { st.ev |= 1; pushEvent(sim, 'cap', el); }
        break;
      }
      case 'inductor': {
        const L = Math.max(1e-6, +p.L || 0), r = Math.max(1e-3, +p.r || 0);
        const G = 1 / (r + L / h);
        i = G * v + G * (L / h) * st.i; st.i = i;
        break;
      }
      case 'transformer': {
        const tr = transformerMatrices(p, h, st);
        const v1 = V(n[0]) - V(n[1]), v2 = V(n[2]) - V(n[3]);
        const i1 = tr.G[0] * v1 + tr.G[1] * v2 + tr.I1, i2 = tr.G[2] * v1 + tr.G[3] * v2 + tr.I2;
        st.i1 = i1; st.i2 = i2;
        ti[0] = i1; ti[1] = -i1; ti[2] = i2; ti[3] = -i2;
        st.V = v1; st.V2 = v2; st.I = i1; st.I2 = i2; st.P = v1 * i1;
        continue;
      }
      case 'switch': case 'button': i = st.on ? v / RON : 0; break;
      case 'ammeter': i = v / RON; break;
      case 'fuse': {
        i = st.blown ? 0 : v / RON;
        const rating = Math.max(1e-3, +p.rating || 1);
        st.T += h * ((i / rating) ** 2 - st.T) / 0.05;
        if (!st.blown && st.T > 1) { st.blown = true; i = 0; pushEvent(sim, 'fuse', el); }
        break;
      }
      case 'voltmeter': i = v * 1e-7; break;
      case 'relay': {
        const R = Math.max(1, +p.coilR || 100), L = 0.02, G = 1 / (R + L / h);
        const ic = G * (V(n[0]) - V(n[1])) + G * (L / h) * st.i;
        st.i = ic;
        const is = st.on ? (V(n[2]) - V(n[3])) / RON : 0;
        ti[0] = ic; ti[1] = -ic; ti[2] = is; ti[3] = -is;
        st.V = V(n[0]) - V(n[1]); st.I = ic; st.P = st.V * ic; st.Isw = is;
        continue;
      }
      case 'motor': {
        const R = Math.max(0.01, +p.R || 1), k = +p.k || 0, Jm = 2e-6, bm = 1e-6;
        st.w = (st.w + h * k * v / (R * Jm)) / (1 + h * k * k / (R * Jm) + h * bm / Jm);
        i = (v - k * st.w) / R;
        st.angle = (st.angle + st.w * h) % (2 * Math.PI * 1000);
        if (Math.abs(st.w) > 20 && !(st.ev & 1)) { st.ev |= 1; pushEvent(sim, 'motor', el); }
        break;
      }
      case 'diode': case 'led': case 'laser': case 'photodiode': case 'solar': case 'zener': {
        if (st.burnt) { i = 0; break; }
        if (el.type === 'zener') {
          const Vz = Math.max(0.5, +p.Vz || 5.1), nz = 1.5 * VT;
          junction(v, 1e-12, VT, J); junction(-v - Vz + 40 * nz, 5e-3 * Math.exp(-40), nz, J2);
          i = J.i - J2.i;
        } else {
          const dp = diodeParams(el);
          junction(v, dp.Is, dp.nVt, J); i = J.i;
          if (el.type === 'photodiode' || el.type === 'solar') i -= (+p.resp || 0) * (sim.light[el.part.id] || 0);
        }
        if (el.type === 'led' || el.type === 'laser') {
          const maxI = Math.max(1e-3, +p.maxI || 0.03);
          const over = el.type === 'led' ? 2 : 1.3;
          st.heat += h * ((i > over * maxI ? 1 : 0) - st.heat * 0.2) / 0.05;
          if (st.heat > 1) { st.burnt = true; pushEvent(sim, 'burn', el); i = 0; }
          if (!st.burnt && !(st.ev & 1) && i > (el.type === 'laser' ? (+p.Ith || 0.02) : 0.002)) { st.ev |= 1; pushEvent(sim, el.type === 'laser' ? 'laser' : 'lit', el); }
        }
        break;
      }
      case 'npn': {
        const Is = 1e-14, bf = Math.max(1, +p.beta || 100);
        const vbe = V(n[0]) - V(n[2]), vbc = V(n[0]) - V(n[1]);
        junction(vbe, Is, VT, J); junction(vbc, Is, VT, J2);
        const Ic = J.i - J2.i - J2.i, Ib = J.i / bf + J2.i;
        ti[0] = Ib; ti[1] = Ic; ti[2] = -(Ib + Ic);
        st.V = V(n[1]) - V(n[2]); st.I = Ic; st.Ib = Ib; st.P = Ic * st.V + Ib * vbe;
        continue;
      }
      case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'not': {
        const vcc = +p.vcc || 5, out = n.length - 1;
        for (let k = 0; k < out; k++) ti[k] = V(n[k]) * 1e-6;
        ti[out] = (V(n[out]) - (st.out ? vcc : 0)) / 25;
        st.V = V(n[out]); st.I = ti[out]; st.P = 0;
        continue;
      }
      case 'dff': {
        const vcc = +p.vcc || 5;
        ti[0] = V(n[0]) * 1e-6; ti[1] = V(n[1]) * 1e-6;
        ti[2] = (V(n[2]) - (st.q ? vcc : 0)) / 25; ti[3] = (V(n[3]) - (st.q ? 0 : vcc)) / 25;
        st.V = V(n[2]); st.I = ti[2]; st.P = 0;
        continue;
      }
      case 'sevenseg': {
        st.seg = st.seg || new Float32Array(7);
        for (let k = 0; k < 7; k++) { const vk = V(n[k]); ti[k] = vk / 1000; st.seg[k] = Math.max(0, Math.min(1, (vk - 1.5) / 2)); }
        st.V = 0; st.I = 0; st.P = 0;
        continue;
      }
      case 'chip': {
        const vcc = +p.vcc || 5;
        for (let k = 0; k < 4; k++) ti[k] = V(n[k]) * 1e-6;
        for (let k = 0; k < 4; k++) ti[4 + k] = (V(n[4 + k]) - st.chip.outs[k] * vcc) / 25;
        st.V = 0; st.I = 0; st.P = 0;
        continue;
      }
      case 'probe': {
        st.V = V(n[0]);
        continue;
      }
      case 'ground': continue;
    }
    if (ti.length === 2) { ti[0] = i; ti[1] = -i; }
    st.V = v; st.I = i; st.P = v * i;
  }
  // scope sampling on a fixed clock
  if (t >= sim.nextFast) {
    sim.nextFast = t - sim.nextFast > 10 * FAST_DT ? t + FAST_DT : sim.nextFast + FAST_DT;
    const slow = t >= sim.nextSlow;
    if (slow) sim.nextSlow = t - sim.nextSlow > 10 * SLOW_DT ? t + SLOW_DT : sim.nextSlow + SLOW_DT;
    for (const el of sim.net.els) {
      if (el.type !== 'probe') continue;
      const st = el.st, v = V(el.n[0]);
      st.fast[st.fi] = v; st.fi = (st.fi + 1) % FAST_N; if (st.fc < FAST_N) st.fc++;
      if (slow) { st.slow[st.si] = v; st.si = (st.si + 1) % SLOW_N; if (st.sc < SLOW_N) st.sc++; }
    }
  }
  if (short && !sim.shortNow) { const el = sim.net.els.find((e) => e.st.short); if (el) pushEvent(sim, 'short', el); }
  sim.shortNow = short;
}

function substep(sim, t, h) {
  preStep(sim, t, h);
  const maxIt = sim.hasNL ? 60 : 1;
  let it = 0;
  for (; it < maxIt; it++) {
    stampAll(sim, t, h);
    if (!solve(sim)) return 'singular';
    if (!sim.hasNL) { sim.x.set(sim.xn); break; }
    const ok = updateNonlinear(sim, sim.xn);
    sim.x.set(sim.xn);
    if (ok) break;
  }
  if (sim.hasNL && it >= maxIt) sim.warn = 'Newton iteration did not fully converge';
  postStep(sim, t, h);
  return null;
}

function setLight(circuit, sim, inputs) {
  const L = sim.light;
  for (const part of circuit.parts || []) {
    const def = COMP_BY_TYPE[part.type];
    if (!def || def.port !== 'light-in') continue;
    const p = part.params || {};
    const ext = inputs && Number.isFinite(+inputs[part.id]) ? Math.max(0, +inputs[part.id]) : 0;
    L[part.id] = ext + (p.torch ? Math.max(0, +p.torchPower || 0) : 0);
  }
}

// Advance the simulation by dt seconds (used by the editor directly, and by stepCircuit).
export function advance(circuit, dt, inputs) {
  const sim = getSim(circuit);
  try {
    ensureNet(circuit, sim);
    setLight(circuit, sim, inputs || sim.lastInputs);
    dt = Math.min(MAX_DT, Math.max(0, +dt || 0));
    if (!sim.N || dt <= 0) { sim.t += dt; finishSummary(sim, null); return sim; }
    const steps = Math.max(1, Math.ceil(dt / H_MAX - 1e-9));
    const h = dt / steps;
    let err = null;
    sim.warn = null;
    for (let s = 0; s < steps; s++) {
      err = substep(sim, sim.t + h, h);
      if (err) break;
      sim.t += h;
    }
    if (err) {
      sim.x.fill(0); sim.luValid = false;
      for (const el of sim.net.els) { el.st.vd = 0; if (el.type === 'npn') { el.st.vbe = 0; el.st.vbc = 0; } }
      sim.t += dt;
    }
    finishSummary(sim, err);
  } catch (e) {
    sim.summary = { ok: false, error: 'Simulation error: ' + (e && e.message ? e.message : String(e)), time: sim.t };
    sim.net = null; sim.sig = null;
  }
  return sim;
}

function finishSummary(sim, err) {
  const s = { ok: true, time: sim.t, short: false };
  if (err === 'singular') { s.ok = false; s.error = 'The circuit equations have no solution (check for loops of ideal sources).'; }
  else if (sim.shortNow) {
    const el = sim.net.els.find((e) => e.st.short);
    s.ok = false; s.short = true;
    s.error = `Short circuit! ${el ? el.def.name : 'A source'} is connected straight across itself with almost no resistance.`;
  }
  if (sim.warn) s.warning = sim.warn;
  sim.summary = s;
}

// ------------------------------------------------------------------ queries
export function nodeVoltageAt(sim, x, y) {
  if (!sim.net) return null;
  const i = sim.net.pts.get(x + ',' + y);
  if (i === undefined) return null;
  const n = sim.net.pointNode[i];
  return n < 0 ? 0 : sim.x[n];
}

export function pointVoltage(sim, ptIndex) {
  const n = sim.net.pointNode[ptIndex];
  return n < 0 ? 0 : sim.x[n];
}

// Currents along every wire sub-segment (A, positive = from (x1,y1) to (x2,y2)), conventional direction.
export function computeWireCurrents(sim) {
  const net = sim.net;
  if (!net) return null;
  const NP = net.px.length;
  const sub = new Float64Array(NP);
  for (let p = 0; p < NP; p++) {
    const ts = net.termAt[p];
    if (!ts) continue;
    let d = 0;
    for (const [el, k] of ts) d += el.ti[k] || 0;
    sub[p] = d;
  }
  const I = sim.edgeI;
  I.fill(0);
  for (let oi = net.order.length - 1; oi >= 0; oi--) {
    const p = net.order[oi];
    const e = net.parEdge[p];
    if (e < 0) continue;
    const pp = net.parPt[p];
    const flow = sub[p]; // parent -> child
    I[e] = net.edges[e].b === p ? flow : -flow;
    sub[pp] += flow;
  }
  return I;
}

export function partState(circuit, id) {
  return getSim(circuit).states.get(id) || null;
}

export function lightPorts(circuit, sim) {
  const ports = {};
  for (const part of circuit.parts || []) {
    const def = COMP_BY_TYPE[part.type];
    if (!def || !def.port) continue;
    const st = sim.states.get(part.id);
    const p = part.params || {};
    if (def.port === 'light-in') { ports[part.id] = { kind: 'light-in', power: sim.light[part.id] || 0 }; continue; }
    let power = 0, wavelength = 580, extra = {};
    if (st && !st.burnt) {
      if (part.type === 'laser') { power = Math.max(0, (+p.slope || 0) * (st.I - (+p.Ith || 0))); wavelength = +p.wl || 650; }
      else if (part.type === 'led') { power = Math.max(0, LED_EFF * st.I * st.V); wavelength = +p.wl || 630; }
      else if (part.type === 'bulb') { power = Math.max(0, BULB_EFF * st.P); wavelength = 580; extra = { white: true }; }
    }
    ports[part.id] = { kind: 'light-out', power, wavelength, on: power > 1e-5, ...extra };
  }
  return ports;
}
