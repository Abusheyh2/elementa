// 2D ray tracer with real optics: reflection, Snell refraction, total internal reflection,
// Fresnel partial reflection, Cauchy dispersion (white light splits into a wavelength bundle),
// beam splitters, band-pass filters, transmission gratings (d·sinθ = mλ), screens, detectors.
// Pure module (no DOM).

import { intersect } from './geometry.js';
import { buildSurfaces, emitRays, paramsOf } from './elements.js';
import { WHITE_WLS, refractiveIndex, isDispersive, rayRGB } from './spectrum.js';

export const MAX_DEPTH = 40;
const EPS = 1e-4;
const FAR = 20000;
const DEG = 180 / Math.PI;

// Unpolarised Fresnel reflectance. cosI, cosT > 0.
export function fresnel(n1, n2, cosI, cosT) {
  const rs = (n1 * cosI - n2 * cosT) / (n1 * cosI + n2 * cosT);
  const rp = (n1 * cosT - n2 * cosI) / (n1 * cosT + n2 * cosI);
  return (rs * rs + rp * rp) / 2;
}

// Snell refraction. d: unit direction, N: unit normal facing the incoming ray (N·d < 0).
// Returns { dx, dy, cosI, cosT } or null for total internal reflection.
export function refractDir(dx, dy, nx, ny, n1, n2) {
  const cosI = -(dx * nx + dy * ny);
  const eta = n1 / n2;
  const k = 1 - eta * eta * (1 - cosI * cosI);
  if (k < 0) return null;
  const cosT = Math.sqrt(k);
  const f = eta * cosI - cosT;
  return { dx: eta * dx + f * nx, dy: eta * dy + f * ny, cosI, cosT };
}

export function reflectDir(dx, dy, nx, ny) {
  const d = dx * nx + dy * ny;
  return { dx: dx - 2 * d * nx, dy: dy - 2 * d * ny };
}

const GRATING_W = { '-2': 0.08, '-1': 0.2, '0': 0.3, '1': 0.2, '2': 0.08 };

export function traceScene(objects, opts = {}) {
  const maxSegs = opts.maxSegs || 14000;
  const maxDepth = opts.maxDepth || MAX_DEPTH;
  const cull = opts.cull ?? 0.01;          // drop rays below this fraction of their starting power
  const wantAngles = !!opts.angles;

  const surfaces = [];
  const rays = [];
  for (const o of objects) {
    for (const s of buildSurfaces(o)) surfaces.push(s);
    for (const r of emitRays(o)) rays.push(r);
  }
  if (opts.extraRays) rays.push(...opts.extraRays);

  const out = { segs: [], detectors: {}, screens: {}, events: {}, angles: [], rays: rays.length, truncated: false };
  const focusCount = new Map();
  const stack = rays.reverse();

  // white ray hits something wavelength-dependent: restart just before the hit as a bundle
  const split = (ray, x, y, scale = 1, extra = null) => {
    const k = WHITE_WLS.length;
    const sx = x - ray.dx * 1e-2, sy = y - ray.dy * 1e-2;
    for (let i = k - 1; i >= 0; i--) {
      const r = { ...ray, x: sx, y: sy, wl: WHITE_WLS[i], p: (ray.p * scale) / k, base: ray.base / k };
      if (extra) Object.assign(r, extra);
      stack.push(r);
    }
  };
  const spawn = (ray, x, y, dx, dy, p, extra) => {
    if (p < ray.base * cull) return;
    const r = { ...ray, x: x + dx * EPS, y: y + dy * EPS, dx, dy, p, depth: ray.depth + 1 };
    if (extra) Object.assign(r, extra);
    stack.push(r);
  };
  const angle = (x, y, nx, ny, th1, th2, kind, ray) => {
    if (!wantAngles || out.angles.length >= 40 || ray.p < ray.base * 0.15) return;
    out.angles.push({ x, y, nx, ny, th1: th1 * DEG, th2: th2 == null ? null : th2 * DEG, kind });
  };

  while (stack.length) {
    if (out.segs.length >= maxSegs) { out.truncated = true; break; }
    const ray = stack.pop();
    let best = null, bs = null;
    for (let i = 0; i < surfaces.length; i++) {
      const s = surfaces[i];
      const h = intersect(s, ray.x, ray.y, ray.dx, ray.dy, EPS);
      if (h && (!best || h.t < best.t)) { best = h; bs = s; }
    }
    const rel = ray.p / ray.base;
    if (!best) {
      out.segs.push({ x1: ray.x, y1: ray.y, x2: ray.x + ray.dx * FAR, y2: ray.y + ray.dy * FAR, wl: ray.wl, rel, sk: ray.skind, p: ray.p, wh: ray.white && !!ray.wl });
      continue;
    }
    out.segs.push({ x1: ray.x, y1: ray.y, x2: best.x, y2: best.y, wl: ray.wl, rel, sk: ray.skind, p: ray.p, wh: ray.white && !!ray.wl });
    if (ray.depth >= maxDepth) continue;

    const { x, y } = best;
    const obj = bs.obj;
    // normal facing the incoming ray
    let nx = best.nx, ny = best.ny;
    const facing = ray.dx * nx + ray.dy * ny < 0;   // ray travels against the outward normal = entering
    if (!facing) { nx = -nx; ny = -ny; }
    const cosI = -(ray.dx * nx + ray.dy * ny);

    switch (bs.kind) {
      case 'absorb': break;

      case 'detect': case 'screen': {
        const rgb = rayRGB(ray.wl);
        if (bs.kind === 'detect') {
          const d = out.detectors[obj.id] || (out.detectors[obj.id] = { power: 0, r: 0, g: 0, b: 0, laserPower: 0, hits: 0 });
          d.power += ray.p; d.r += rgb[0] * ray.p; d.g += rgb[1] * ray.p; d.b += rgb[2] * ray.p; d.hits++;
          if (ray.skind === 'laser') d.laserPower += ray.p;
        } else {
          const c = Math.cos(obj.angle || 0), s = Math.sin(obj.angle || 0);
          const u = -(x - obj.x) * s + (y - obj.y) * c;   // position along the screen (local y)
          const list = out.screens[obj.id] || (out.screens[obj.id] = []);
          list.push({ x, y, u, p: ray.p, rel, wl: ray.wl, rgb, sk: ray.skind, wh: ray.white && !!ray.wl });
        }
        break;
      }

      case 'mirror': {
        const r = reflectDir(ray.dx, ray.dy, nx, ny);
        angle(x, y, nx, ny, Math.acos(Math.min(1, cosI)), Math.acos(Math.min(1, cosI)), 'reflect', ray);
        if (ray.par && obj.type === 'concave') {
          const k = obj.id + '|' + ray.src; const c = (focusCount.get(k) || 0) + 1; focusCount.set(k, c);
          if (c >= 3) out.events.focus = true;
        }
        spawn(ray, x, y, r.dx, r.dy, ray.p * 0.95, { par: false });
        break;
      }

      case 'split': {
        const R = Math.max(0, Math.min(1, paramsOf(obj).reflect));
        const r = reflectDir(ray.dx, ray.dy, nx, ny);
        spawn(ray, x, y, r.dx, r.dy, ray.p * R);
        spawn(ray, x, y, ray.dx, ray.dy, ray.p * (1 - R));
        break;
      }

      case 'filter': {
        if (!ray.wl) { split(ray, x, y); break; }
        const p = paramsOf(obj);
        if (Math.abs(ray.wl - p.center) <= p.band / 2) spawn(ray, x, y, ray.dx, ray.dy, ray.p * 0.9);
        break;
      }

      case 'grating': {
        if (!ray.wl) { split(ray, x, y); break; }
        const p = paramsOf(obj);
        const dUm = 1000 / Math.max(1, p.lines);             // groove spacing in µm
        const lam = ray.wl / 1000;
        // tangent along the grating, direction of travel side normal
        const tx = -ny, ty = nx;                              // perpendicular to n
        const fx = -nx, fy = -ny;                             // forward normal (transmission side)
        const sinI = ray.dx * tx + ray.dy * ty;
        for (let m = -2; m <= 2; m++) {
          const sm = sinI + (m * lam) / dUm;
          if (Math.abs(sm) >= 1) continue;
          const cm = Math.sqrt(1 - sm * sm);
          spawn(ray, x, y, sm * tx + cm * fx, sm * ty + cm * fy, ray.p * GRATING_W[m], { par: false });
          if (m !== 0 && ray.skind === 'laser') out.events.grating = true;
        }
        break;
      }

      case 'refract': {
        const n = refractiveIndex(bs.mat, ray.wl || 550);
        const entering = facing;
        const n1 = entering ? 1 : n, n2 = entering ? n : 1;
        const t = refractDir(ray.dx, ray.dy, nx, ny, n1, n2);
        const r = reflectDir(ray.dx, ray.dy, nx, ny);
        if (!ray.wl && isDispersive(bs.mat)) {
          // White light: the Fresnel reflection goes the same way for every wavelength, so it stays
          // one white ray (R at 550 nm). Only the transmitted part splits into the spectrum.
          if (t) {
            const Rw = fresnel(n1, n2, t.cosI, t.cosT);
            spawn(ray, x, y, r.dx, r.dy, ray.p * Rw);
            split(ray, x, y, 1 - Rw, { skipR: true });
          } else split(ray, x, y);
          break;
        }
        const thI = Math.acos(Math.min(1, cosI));
        if (!t) {
          // total internal reflection
          angle(x, y, nx, ny, thI, null, 'tir', ray);
          if (rel > 0.2) out.events.tir = true;
          spawn(ray, x, y, r.dx, r.dy, ray.p, { fiberTir: obj.type === 'fiber' ? ray.fiberTir + 1 : ray.fiberTir });
          break;
        }
        const R = ray.skipR ? 0 : fresnel(n1, n2, t.cosI, t.cosT);
        angle(x, y, nx, ny, thI, Math.acos(Math.min(1, t.cosT)), 'refract', ray);
        if (entering && ray.par && obj.type === 'lens') {
          const k = obj.id + '|' + ray.src; const c = (focusCount.get(k) || 0) + 1; focusCount.set(k, c);
          if (c >= 3) out.events.focus = true;
        }
        const tl = Math.hypot(t.dx, t.dy) || 1;
        const extra = {};
        if (!entering && obj.type === 'prism' && ray.white && ray.wl && rel > 0.3) out.events.rainbow = true;
        if (!entering && obj.type === 'fiber' && ray.fiberTir >= 3 && rel > 0.2) out.events.fiber = true;
        if (!entering) extra.fiberTir = 0;
        extra.skipR = false;
        spawn(ray, x, y, r.dx, r.dy, ray.p * R, { fiberTir: ray.fiberTir, skipR: false });
        spawn(ray, x, y, t.dx / tl, t.dy / tl, ray.p * (1 - R), extra);
        break;
      }
      default: break;
    }
  }
  return out;
}
