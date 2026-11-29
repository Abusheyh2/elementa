// Node tests for the optics engine:  node src/screens/physics/optics/optics.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { traceScene, refractiveIndex, lensFocal, refractDir, WHITE_WLS } from './index.js';

const DEG = Math.PI / 180;
const dirOf = (s) => { const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1); return [(s.x2 - s.x1) / l, (s.y2 - s.y1) / l]; };
const strongest = (segs, pred) => segs.filter(pred).sort((a, b) => b.p - a.p)[0];

test('Snell refraction angle into a glass block', () => {
  // block face at x = -60 (normal along x). Laser hits it at 30° incidence.
  const th = 30 * DEG;
  const laser = { id: 'L', type: 'laser', x: -60 - 25.01 - 100 * Math.cos(th), y: -100 * Math.sin(th), angle: th, params: { wavelength: 589, power: 5 } };
  const block = { id: 'B', type: 'block', x: 0, y: 0, angle: 0, params: { width: 120, height: 300, material: 'bk7' } };
  const out = traceScene([laser, block]);
  const inside = strongest(out.segs, (s) => s.x1 > -60 + 1e-6 && s.x1 < -59 && s.x2 > s.x1 + 1);
  assert.ok(inside, 'refracted segment inside the block');
  const [dx, dy] = dirOf(inside);
  const thT = Math.atan2(dy, dx);
  const n = refractiveIndex('bk7', 589);
  const expected = Math.asin(Math.sin(th) / n);
  assert.ok(Math.abs(thT - expected) < 1e-6, `θ2=${thT / DEG} expected ${expected / DEG}`);
  // Fresnel: a weaker reflected ray exists
  const refl = out.segs.find((s) => s.x1 < -59.9 && s.x1 > -60.1 && s.x2 < s.x1);
  assert.ok(refl && refl.p < 0.1 * laser.params.power / 1000, 'weak Fresnel reflection');
});

test('refractDir obeys n1 sinθ1 = n2 sinθ2', () => {
  const th = 40 * DEG;
  const r = refractDir(Math.sin(th), Math.cos(th), 0, -1, 1, 1.5);
  assert.ok(Math.abs(1 * Math.sin(th) - 1.5 * r.dx) < 1e-12);
});

test('total internal reflection beyond the critical angle (semicircular block)', () => {
  const n = refractiveIndex('bk7', 532);
  const thc = Math.asin(1 / n);
  const run = (thDeg) => {
    const th = thDeg * DEG, D = 300;
    // aim radially at the centre of the flat face (x = 0) through the curved side (x > 0)
    const laser = { id: 'L', type: 'laser', x: D * Math.cos(th), y: -D * Math.sin(th), angle: Math.PI - th, params: { wavelength: 532, power: 5 } };
    const semi = { id: 'S', type: 'semi', x: 0, y: 0, angle: 0, params: { radius: 100, material: 'bk7' } };
    return traceScene([laser, semi]);
  };
  const above = run(thc / DEG + 3);
  assert.ok(above.events.tir, 'TIR event above θc');
  const leaked = above.segs.filter((s) => s.x1 < 1e-3 && s.x2 < -1 && s.p > 1e-6);
  assert.equal(leaked.length, 0, 'no light escapes through the flat face above θc');
  const below = run(thc / DEG - 5);
  assert.ok(!below.events.tir, 'no TIR below θc');
  const escaped = below.segs.filter((s) => Math.abs(s.x1) < 1e-2 && s.x2 < -1);
  assert.ok(escaped.length > 0, 'light refracts out below θc');
});

test('thick biconvex lens focuses near the lensmaker focal length', () => {
  const lens = { id: 'N', type: 'lens', x: 0, y: 0, angle: 0, params: { radius: 200, aperture: 60, material: 'bk7' } };
  const f = lensFocal(lens, 550);
  const hs = [2, 4, 6];
  const crossings = [];
  for (const h of hs) {
    const laser = { id: 'L' + h, type: 'laser', x: -300, y: h, angle: 0, params: { wavelength: 550, power: 5 } };
    const out = traceScene([laser, lens]);
    const exit = strongest(out.segs, (s) => s.x1 > 0 && s.x2 > s.x1 + 10);
    const [dx, dy] = dirOf(exit);
    const t = -exit.y1 / dy;
    crossings.push(exit.x1 + dx * t);
  }
  const xf = crossings.reduce((a, b) => a + b, 0) / crossings.length;
  assert.ok(Math.abs(xf - f) / f < 0.05, `focus at ${xf.toFixed(1)} mm, lensmaker f = ${f.toFixed(1)} mm`);
});

test('prism deviates violet more than red', () => {
  const prism = { id: 'P', type: 'prism', x: 0, y: 0, angle: 0, params: { apex: 60, size: 120, material: 'flint' } };
  const dev = (wl) => {
    const laser = { id: 'L', type: 'laser', x: -323, y: 99, angle: -20 * DEG, params: { wavelength: wl, power: 5 } };
    const out = traceScene([laser, prism]);
    const exit = strongest(out.segs, (s) => s.x1 > 0 && s.x2 > s.x1 + 50);
    const [dx, dy] = dirOf(exit);
    return Math.atan2(dy, dx) - (-20 * DEG);
  };
  const dv = dev(400), dr = dev(700);
  assert.ok(dv > dr && dr > 0, `violet ${(dv / DEG).toFixed(2)}° vs red ${(dr / DEG).toFixed(2)}°`);
});

test('white light through a prism makes a rainbow event and splits into wavelengths', () => {
  const prism = { id: 'P', type: 'prism', x: 0, y: 0, angle: 0, params: { apex: 60, size: 120, material: 'flint' } };
  const fl = { id: 'F', type: 'flashlight', x: -323, y: 99, angle: -24 * DEG, params: { width: 0, power: 100 } };
  const out = traceScene([fl, prism]);
  assert.ok(out.events.rainbow);
  const wls = new Set(out.segs.map((s) => s.wl).filter(Boolean));
  assert.equal(wls.size, WHITE_WLS.length);
  // the first-face Fresnel reflection stays one weak white ray (same direction for all colors)
  const refl = out.segs.filter((s) => !s.wl && s.rel < 0.5);
  assert.ok(refl.length >= 1 && refl.every((s) => s.rel > 0.01 && s.rel < 0.15), 'weak white reflection');
});

test('50/50 beam splitter sends half the power each way', () => {
  const laser = { id: 'L', type: 'laser', x: -100, y: 0, angle: 0, params: { wavelength: 532, power: 5 } };
  const bs = { id: 'S', type: 'splitter', x: 0, y: 0, angle: Math.PI / 4, params: { length: 70, reflect: 0.5 } };
  const after = traceScene([laser, bs]).segs.filter((s) => Math.abs(s.x1) < 1e-2);
  assert.equal(after.length, 2);
  for (const s of after) assert.ok(Math.abs(s.rel - 0.5) < 1e-9);
});

test('grating first-order angle matches d·sinθ = λ', () => {
  const grating = { id: 'G', type: 'grating', x: 0, y: 0, angle: 0, params: { length: 70, lines: 600 } };
  const laser = { id: 'L', type: 'laser', x: -200, y: 0, angle: 0, params: { wavelength: 532, power: 5 } };
  const out = traceScene([laser, grating]);
  const after = out.segs.filter((s) => Math.abs(s.x1) < 1e-2 && s.x2 > 1);
  const angles = after.map((s) => { const [dx, dy] = dirOf(s); return Math.atan2(dy, dx); }).sort((a, b) => a - b);
  assert.equal(angles.length, 5, 'orders −2..2 exist for 532 nm at 600 lines/mm');
  const d = 1 / 600; // mm
  const expected = Math.asin(532e-6 / d);
  assert.ok(Math.abs(angles[3] - expected) < 1e-6, `m=+1 at ${(angles[3] / DEG).toFixed(3)}°, expected ${(expected / DEG).toFixed(3)}°`);
  assert.ok(Math.abs(angles[1] + expected) < 1e-6);
  assert.ok(out.events.grating);
});

test('optical fiber guides light by TIR', () => {
  const fiber = { id: 'F', type: 'fiber', x: 0, y: 0, angle: 0, params: { bend: 90, radius: 150, width: 14, lead: 100, material: 'acrylic' } };
  const laser = { id: 'L', type: 'laser', x: -230, y: 2, angle: 0.02, params: { wavelength: 650, power: 5 } };
  const out = traceScene([laser, fiber]);
  assert.ok(out.events.fiber, 'light exits after several TIR bounces');
});

test('detector reads power', () => {
  const laser = { id: 'L', type: 'laser', x: -100, y: 0, angle: 0, params: { wavelength: 650, power: 5 } };
  const meter = { id: 'M', type: 'meter', x: 100, y: 0, angle: Math.PI, params: {} };
  const out = traceScene([laser, meter]);
  assert.ok(Math.abs(out.detectors.M.power - 0.005) < 1e-9);
});
