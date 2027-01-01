// Optical element definitions: geometry (in the object's local frame), surface behaviour
// and light emission. Pure module, shared by the tracer, the bench renderer and the tests.
//
// Units: bench world units are millimetres. Angles in radians (object.angle) unless noted.
// Local frame conventions: sources emit along local +x; lens axis = local x; mirrors,
// screens, filters, gratings and splitters lie along local y (they face local ±x).
//
// Object: { id, type, x, y, angle, params: {...} }  (+ runtime `emit` for circuit light-outs)

import { seg, arc, closeLoop, transformPiece } from './geometry.js';
import { refractiveIndex } from './spectrum.js';

export const DEFAULTS = {
  laser: { wavelength: 650, power: 5 },                       // power in mW
  flashlight: { width: 24, power: 200 },
  lamp: { power: 1000, rays: 72 },
  led: { wavelength: 470, cone: 12, power: 30 },
  sun: { width: 260, power: 2000 },
  mirror: { length: 100 },
  concave: { radius: 300, aperture: 120 },
  convex: { radius: 300, aperture: 120 },
  lens: { radius: 150, aperture: 80, material: 'bk7' },
  dlens: { radius: 150, aperture: 80, material: 'bk7' },
  prism: { apex: 60, size: 120, material: 'flint' },
  block: { width: 120, height: 60, material: 'bk7' },
  semi: { radius: 100, material: 'bk7' },
  fiber: { bend: 120, radius: 150, width: 14, lead: 100, material: 'acrylic' },
  splitter: { length: 70, reflect: 0.5 },
  filter: { length: 60, center: 532, band: 60 },
  grating: { length: 70, lines: 600 },
  blocker: { length: 60 },
  slit: { length: 120, gap: 10 },
  screen: { length: 200 },
  meter: {},
  board: {},
  'port-out': {},
  'port-in': {},
};

export const BOARD_W = 160, BOARD_H = 100;

export function paramsOf(obj) { return { ...(DEFAULTS[obj.type] || {}), ...(obj.params || {}) }; }

const rectSegs = (w, h, cx = 0, cy = 0) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return [seg(x0, y0, x1, y0), seg(x1, y0, x1, y1), seg(x1, y1, x0, y1), seg(x0, y1, x0, y0)];
};
const housing = (w, h, cx = 0, cy = 0) => ({ kind: 'absorb', role: 'housing', pieces: rectSegs(w, h, cx, cy), closed: true });

// ---------------------------------------------------------------- lens geometry
export function lensGeom(p, concave) {
  const H = p.aperture / 2;
  const R = Math.max(p.radius, H * 1.02);
  const sag = R - Math.sqrt(R * R - H * H);
  const a = Math.asin(H / R);
  if (!concave) {
    const edge = 2, t = edge + 2 * sag;
    const pieces = [
      arc(t / 2 - R, 0, R, -a, 2 * a),
      seg(edge / 2, H, -edge / 2, H),
      arc(-t / 2 + R, 0, R, Math.PI - a, 2 * a),
      seg(-edge / 2, -H, edge / 2, -H),
    ];
    return { pieces: closeLoop(pieces), R, H, d: t };
  }
  const tc = 2;
  const pieces = [
    arc(tc / 2 + R, 0, R, Math.PI + a, -2 * a),
    seg(tc / 2 + sag, H, -tc / 2 - sag, H),
    arc(-tc / 2 - R, 0, R, a, -2 * a),
    seg(-tc / 2 - sag, -H, tc / 2 + sag, -H),
  ];
  return { pieces: closeLoop(pieces), R, H, d: tc };
}

// Lensmaker's equation for a thick lens: 1/f = (n−1)[1/R1 − 1/R2 + (n−1)d/(n R1 R2)]
export function lensmakerFocal(n, R1, R2, d) {
  const P = (n - 1) * (1 / R1 - 1 / R2 + ((n - 1) * d) / (n * R1 * R2));
  return 1 / P;
}

export function lensFocal(obj, wl = 550) {
  const p = paramsOf(obj);
  const concave = obj.type === 'dlens';
  const g = lensGeom(p, concave);
  const n = refractiveIndex(p.material, wl);
  return concave ? lensmakerFocal(n, -g.R, g.R, g.d) : lensmakerFocal(n, g.R, -g.R, g.d);
}

export function prismVerts(p) {
  const A = (p.apex * Math.PI) / 180;
  const h = p.size / 2 / Math.tan(A / 2);
  return [[0, (-2 * h) / 3], [p.size / 2, h / 3], [-p.size / 2, h / 3]];
}

function fiberPieces(p) {
  const L = p.lead, w = p.width, Rb = Math.max(p.radius, w);
  const phi = (p.bend * Math.PI) / 180;
  const Ro = Rb + w / 2, Ri = Rb - w / 2;
  const e = -Math.PI / 2 + phi;
  const T = [-Math.sin(e), Math.cos(e)];
  const Eo = [Ro * Math.cos(e), Rb + Ro * Math.sin(e)];
  const Ei = [Ri * Math.cos(e), Rb + Ri * Math.sin(e)];
  const EoL = [Eo[0] + L * T[0], Eo[1] + L * T[1]];
  const EiL = [Ei[0] + L * T[0], Ei[1] + L * T[1]];
  const pieces = [
    seg(-L, w / 2, -L, -w / 2),
    seg(-L, -w / 2, 0, -w / 2),
    arc(0, Rb, Ro, -Math.PI / 2, phi),
    seg(Eo[0], Eo[1], EoL[0], EoL[1]),
    seg(EoL[0], EoL[1], EiL[0], EiL[1]),
    seg(EiL[0], EiL[1], Ei[0], Ei[1]),
    arc(0, Rb, Ri, e, -phi),
    seg(0, w / 2, -L, w / 2),
  ];
  return closeLoop(pieces);
}

// ---------------------------------------------------------------- parts (local frame)
// Each part: { kind, role, pieces, closed, mat? }. kind = surface behaviour for the tracer.
export function localParts(obj) {
  const p = paramsOf(obj);
  switch (obj.type) {
    case 'laser': return [housing(50, 16)];
    case 'flashlight': return [housing(36, Math.max(p.width, 0) + 12)];
    case 'led': return [housing(14, 12, -2)];
    case 'lamp': case 'sun': return [];
    case 'mirror': return [{ kind: 'mirror', role: 'mirror', pieces: [seg(0, -p.length / 2, 0, p.length / 2)] }];
    case 'concave': case 'convex': {
      const H = p.aperture / 2, R = Math.max(p.radius, H * 1.02), a = Math.asin(H / R);
      const pc = obj.type === 'concave' ? arc(R, 0, R, Math.PI - a, 2 * a) : arc(-R, 0, R, -a, 2 * a);
      return [{ kind: 'mirror', role: 'mirror', pieces: [pc] }];
    }
    case 'lens': case 'dlens': return [{ kind: 'refract', role: 'glass', mat: p.material, pieces: lensGeom(p, obj.type === 'dlens').pieces, closed: true }];
    case 'prism': {
      const v = prismVerts(p);
      return [{ kind: 'refract', role: 'glass', mat: p.material, closed: true,
        pieces: closeLoop([seg(...v[0], ...v[1]), seg(...v[1], ...v[2]), seg(...v[2], ...v[0])]) }];
    }
    case 'block': return [{ kind: 'refract', role: 'glass', mat: p.material, closed: true, pieces: closeLoop(rectSegs(p.width, p.height)) }];
    case 'semi': return [{ kind: 'refract', role: 'glass', mat: p.material, closed: true,
      pieces: closeLoop([arc(0, 0, p.radius, -Math.PI / 2, Math.PI), seg(0, p.radius, 0, -p.radius)]) }];
    case 'fiber': return [{ kind: 'refract', role: 'glass', mat: p.material, closed: true, pieces: fiberPieces(p) }];
    case 'splitter': return [{ kind: 'split', role: 'splitter', pieces: [seg(0, -p.length / 2, 0, p.length / 2)] }];
    case 'filter': return [{ kind: 'filter', role: 'filter', pieces: [seg(0, -p.length / 2, 0, p.length / 2)] }];
    case 'grating': return [{ kind: 'grating', role: 'grating', pieces: [seg(0, -p.length / 2, 0, p.length / 2)] }];
    case 'blocker': return [{ kind: 'absorb', role: 'blocker', closed: true, pieces: rectSegs(6, p.length) }];
    case 'slit': {
      const arm = Math.max(2, (p.length - p.gap) / 2);
      return [
        { kind: 'absorb', role: 'blocker', closed: true, pieces: rectSegs(6, arm, 0, -(p.gap / 2 + arm / 2)) },
        { kind: 'absorb', role: 'blocker', closed: true, pieces: rectSegs(6, arm, 0, p.gap / 2 + arm / 2) },
      ];
    }
    case 'screen': return [{ kind: 'screen', role: 'screen', pieces: [seg(0, -p.length / 2, 0, p.length / 2)] }];
    case 'meter': return [
      { kind: 'absorb', role: 'housing', pieces: [seg(8, -15, -8, -15), seg(-8, -15, -8, 15), seg(-8, 15, 8, 15)] },
      { kind: 'detect', role: 'face', pieces: [seg(8, 15, 8, -15)] },
    ];
    case 'port-in': return [
      { kind: 'absorb', role: 'housing', pieces: [seg(7, -12, -7, -12), seg(-7, -12, -7, 12), seg(-7, 12, 7, 12)] },
      { kind: 'detect', role: 'face', pieces: [seg(7, 12, 7, -12)] },
    ];
    case 'port-out': return [housing(30, 14)];
    case 'board': return [housing(BOARD_W, BOARD_H)];
    default: return [];
  }
}

// world-space surfaces for the tracer
export function buildSurfaces(obj) {
  const c = Math.cos(obj.angle || 0), s = Math.sin(obj.angle || 0);
  const out = [];
  for (const part of localParts(obj)) {
    for (const pc of part.pieces) {
      const w = transformPiece(pc, obj.x, obj.y, c, s, obj.angle || 0);
      w.kind = part.kind; w.mat = part.mat; w.obj = obj;
      out.push(w);
    }
  }
  return out;
}

// ---------------------------------------------------------------- emission
function mkRay(obj, lx, ly, ldx, ldy, wl, powerW, skind, par) {
  const c = Math.cos(obj.angle || 0), s = Math.sin(obj.angle || 0);
  return {
    x: obj.x + lx * c - ly * s, y: obj.y + lx * s + ly * c,
    dx: ldx * c - ldy * s, dy: ldx * s + ldy * c,
    wl, p: powerW, base: powerW, depth: 0, src: obj.id, skind, par, white: !wl, fiberTir: 0,
  };
}

export function beamCount(width) {
  if (width <= 0.5) return 1;
  return Math.max(2, Math.min(15, Math.round(width / 5) + 1));
}

export function emitRays(obj) {
  const p = paramsOf(obj);
  const rays = [];
  switch (obj.type) {
    case 'laser': rays.push(mkRay(obj, 25.01, 0, 1, 0, p.wavelength, p.power / 1000, 'laser', false)); break;
    case 'port-out':
      if (obj.emit && obj.emit.on && obj.emit.power > 0 && obj.emit.white) {
        // a light bulb: white light, collimated into a narrow beam by the housing
        for (const y of [-4, 0, 4]) rays.push(mkRay(obj, 15.01, y, 1, 0, 0, obj.emit.power / 3, 'flashlight', true));
      } else if (obj.emit && obj.emit.on && obj.emit.power > 0) rays.push(mkRay(obj, 15.01, 0, 1, 0, obj.emit.wavelength || 650, obj.emit.power, 'laser', false));
      break;
    case 'flashlight': case 'sun': {
      const n = beamCount(p.width);
      const x0 = obj.type === 'sun' ? 0 : 18.01;
      for (let i = 0; i < n; i++) {
        const y = n === 1 ? 0 : -p.width / 2 + (p.width * i) / (n - 1);
        rays.push(mkRay(obj, x0, y, 1, 0, 0, p.power / 1000 / n, obj.type, true));
      }
      break;
    }
    case 'lamp': {
      const n = Math.max(8, Math.min(180, Math.round(p.rays)));
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2;
        rays.push(mkRay(obj, 9 * Math.cos(a), 9 * Math.sin(a), Math.cos(a), Math.sin(a), 0, p.power / 1000 / n, 'lamp', false));
      }
      break;
    }
    case 'led': {
      const n = 9, cone = (p.cone * Math.PI) / 180;
      for (let i = 0; i < n; i++) {
        const a = -cone + (2 * cone * i) / (n - 1);
        rays.push(mkRay(obj, 6.01, 0, Math.cos(a), Math.sin(a), p.wavelength, p.power / 1000 / n, 'led', false));
      }
      break;
    }
    default: break;
  }
  return rays;
}

export const EMITTERS = new Set(['laser', 'flashlight', 'lamp', 'led', 'sun', 'port-out']);
