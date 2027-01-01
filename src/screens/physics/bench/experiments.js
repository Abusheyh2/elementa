// Ready-made benches. Each build(api) places objects with api.add(type, x, y, angleDeg, params).
// Boards: api.board(matchers, x, y) picks a circuit preset (by regex on id/name/description or
// port types), returns the board or null; api.ports(board) -> { ins:[device], outs:[device] }.
import { refractiveIndex } from '../optics/spectrum.js';

const DEG = Math.PI / 180;

export const EXPERIMENTS = [
  {
    id: 'prism', name: 'White light through a prism',
    text: 'A thin beam of white light enters a flint-glass prism. Each wavelength has its own refractive index, so violet bends most and red least: the beam fans out into a rainbow on the screen. Try rotating the prism or changing its glass.',
    build(api) {
      const n = refractiveIndex('flint', 550), A = 60 * DEG;
      const half = Math.asin(n * Math.sin(A / 2)) - A / 2;        // half the minimum deviation
      const size = 140, h = size / 2 / Math.tan(A / 2);
      const xin = -(size / 2) * (2 / 3);                            // left face at the centroid height
      api.add('prism', 0, 0, 0, { apex: 60, size, material: 'flint' });
      const d = 300;
      api.add('flashlight', xin - d * Math.cos(half), d * Math.sin(half), -half / DEG, { width: 8, power: 300 });
      const ds = 320;
      api.add('screen', -xin + ds * Math.cos(half), ds * Math.sin(half), half / DEG, { length: 180 });
      void h;
    },
  },
  {
    id: 'lens', name: 'Convex lens focus',
    text: 'Parallel rays of white light pass through a converging lens and meet at the focal point F (marked ×). The focal length comes from the lensmaker’s equation. Blue focuses a little closer than red: chromatic aberration. Drag the screen to find the sharpest spot.',
    build(api) {
      api.add('flashlight', -320, 0, 0, { width: 56, power: 400 });
      api.add('lens', 0, 0, 0, { radius: 150, aperture: 90, material: 'bk7' });
      api.add('screen', 290, 0, 0, { length: 160 });
    },
  },
  {
    id: 'mirror', name: 'Concave mirror focus',
    text: 'A concave mirror reflects parallel light through its focal point, halfway to its center of curvature (f = R/2). Rays far from the axis cross a bit closer to the mirror: spherical aberration.',
    build(api) {
      api.add('flashlight', -300, 0, 0, { width: 90, power: 400 });
      api.add('concave', 220, 0, 180, { radius: 300, aperture: 150 });
    },
  },
  {
    id: 'tir', name: 'Total internal reflection',
    text: 'Both lasers aim at the center of the flat face, so they cross the curved side without bending. The red beam meets the flat face at 30°, below the critical angle (about 41° for crown glass): it refracts out, with a weak reflection. The green beam hits at 50°: all of it reflects.',
    angles: true,
    build(api) {
      api.add('semi', 0, 0, 0, { radius: 110, material: 'bk7' });
      const D = 300;
      for (const [th, wl] of [[50, 532], [30, 650]]) {
        const sgn = wl === 532 ? -1 : 1;
        api.add('laser', D * Math.cos(th * DEG), sgn * D * Math.sin(th * DEG), 180 + sgn * th, { wavelength: wl, power: 5 });
      }
    },
  },
  {
    id: 'fiber', name: 'Optical fiber',
    text: 'A red laser shines into the end of an acrylic fiber. Every time the light hits the wall it is beyond the critical angle, so it is trapped and follows the bend to the light meter. Try a tighter bend radius until light starts to leak.',
    build(api) {
      const P = { bend: 120, radius: 200, width: 10, lead: 120, material: 'acrylic' };
      api.add('fiber', 0, 0, 0, P);
      api.add('laser', -P.lead - 110, 2, 0, { wavelength: 650, power: 5 });
      const e = (-90 + P.bend) * DEG;
      const T = [-Math.sin(e), Math.cos(e)];
      const ex = P.radius * Math.cos(e) + (P.lead + 40) * T[0], ey = P.radius + P.radius * Math.sin(e) + (P.lead + 40) * T[1];
      api.add('meter', ex, ey, Math.atan2(-T[1], -T[0]) / DEG, {});
    },
  },
  {
    id: 'grating', name: 'Diffraction grating',
    text: 'Green and red lasers hit a grating with 600 lines per mm. Light leaves only in directions where d·sin θ = m·λ, giving orders m = 0, ±1, ±2. Red has the longer wavelength, so its orders spread out further.',
    build(api) {
      api.add('grating', 0, 0, 0, { length: 70, lines: 600 });
      api.add('laser', -250, -14, 0, { wavelength: 532, power: 5 });
      api.add('laser', -250, 14, 0, { wavelength: 650, power: 5 });
      api.add('screen', 240, 0, 0, { length: 520 });
    },
  },
  {
    id: 'solar', name: 'Laser-powered circuit',
    text: 'A strong laser bounces off a mirror onto a solar cell linked to the circuit board. The cell turns light into electrical power that runs the circuit. Block the beam or swing the mirror to cut the power. Double-click the board to open the circuit.',
    needsCircuits: true,
    build(api) {
      api.add('laser', -330, -170, 90, { wavelength: 650, power: 1000 });
      api.add('mirror', -330, 0, -45, { length: 60 });
      const b = api.board([/solar/i, /photo|ldr|light/i], 40, 0);
      if (!b) return;
      const { ins, outs } = api.ports(b);
      ins.forEach((d, i) => api.move(d, -150, i * 40, 180));
      outs.forEach((d, i) => { api.move(d, 200, -40 + i * 40, 0); });
      if (outs.length) api.add('meter', 360, -40, 180, {});
    },
  },
  {
    id: 'alarm', name: 'Light-activated alarm',
    text: 'A lamp points at a photodiode linked to a board with a logic chip, but a blocker is in the way. Drag the blocker out of the beam: light reaches the sensor and the chip sounds the buzzer and lights the warning LED. Double-click the board to read the chip program.',
    needsCircuits: true,
    build(api) {
      api.add('flashlight', -330, 0, 0, { width: 10, power: 300 });
      api.add('blocker', -230, 0, 0, { length: 60 });
      const b = api.board([/alarm|buzzer|burglar|intruder/i, /photo|ldr|light/i], 60, 0);
      if (!b) return;
      const { ins, outs } = api.ports(b);
      ins.forEach((d, i) => api.move(d, -120, i * 40, 180));
      outs.forEach((d, i) => api.move(d, 220, -40 + i * 40, 0));
    },
  },
];

// ---------------------------------------------------------------- quest benches (not in the Experiments menu)
const copperCircuit = (closed) => ({
  name: 'Copper circuit', nextId: 10,
  parts: [
    { id: 'p1', type: 'battery', x: 10, y: 10, rot: 1, params: { emf: 6, r: 0.5 } },
    { id: 'p2', type: 'bulb', x: 20, y: 10, rot: 1, params: { ratedV: 6, ratedW: 1.8 } },
  ],
  wires: [
    { id: 'w3', x1: 10, y1: 8, x2: 10, y2: 6 }, { id: 'w4', x1: 10, y1: 6, x2: 20, y2: 6 }, { id: 'w5', x1: 20, y1: 6, x2: 20, y2: 8 },
    ...(closed ? [{ id: 'w6', x1: 20, y1: 12, x2: 10, y2: 12 }] : []),
  ],
});

export const QUEST_BENCHES = [
  {
    id: 'quest-circuit', name: 'Copper circuit', needsCircuits: true, openCircuit: true,
    text: 'A battery and a bulb joined by one copper wire. Double-click the board and add the wire that is missing.',
    build(api) {
      const b = api.circuit(copperCircuit(false), -120, 0);
      if (b) api.ports(b).outs.forEach((d) => api.move(d, 20, 0, 0));
    },
  },
  {
    id: 'quest-prism', name: 'Light from your circuit', needsCircuits: true,
    text: 'Your copper circuit powers a bulb, and its housing sends out a narrow beam of white light. Drag the prism into the beam.',
    build(api) {
      const b = api.circuit(copperCircuit(true), -330, 0);
      if (b) api.ports(b).outs.forEach((d) => api.move(d, -190, 0, 0));
      api.add('prism', -20, 130, 30, { apex: 60, size: 110, material: 'flint' });
      api.add('screen', 300, 330, 48, { length: 240 });   // far away, so the colors spread out
    },
  },
];
export const ALL_BENCHES = [...EXPERIMENTS, ...QUEST_BENCHES];
