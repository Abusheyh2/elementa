// The structure solver against textbook formulas. Run: node src/screens/physics/structures/engine.test.mjs
import assert from 'node:assert/strict';
import { createSim, windAt, G, AIR } from './engine.js';
import { MATERIALS, BAY } from './materials.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: got ${got}, expected ${want} ±${tol * 100}%`);
const run = (sim, secs, loads = {}, dt = 1 / 120) => { for (let t = 0; t < secs; t += dt) sim.step(dt, typeof loads === 'function' ? loads(sim.t) : loads); return sim; };
const N = (id, x, y, support, weld) => ({ id, x, y, support, weld });
const B = (id, a, b, mat = 'steel', size = 0.1) => ({ id, a, b, mat, size });
const st = MATERIALS.steel, s1 = st.section(0.1);

{ // beam on two supports sagging under its own weight: 5wL⁴/384EI at the middle, moment wL²/8
  const sim = run(createSim({ nodes: [N(1, 0, 2, 'pin'), N(2, 6, 2, 'roller')], bars: [B(1, 1, 2)] }), 12);
  const w = s1.m * G;
  near(2 - Math.min(...sim.Y), 5 * w * 6 ** 4 / (384 * st.E * s1.I), 0.04, 'sag');
  near(Math.max(...sim.els.map((e) => Math.abs(e.M2))), w * 36 / 8, 0.03, 'moment');
}
{ // cantilever, natural frequency: 1.875² / 2π · √(EI / mL⁴)
  const sim = createSim({ nodes: [N(1, 0, 0, 'fixed'), N(2, 0, 5)], bars: [B(1, 1, 2)] });
  near(sim.naturalFrequency(), 1.8751 ** 2 / (2 * Math.PI) * Math.sqrt(st.E * s1.I / (s1.m * 5 ** 4)), 0.03, 'natural frequency');
}
{ // two-bar truss with a heavy load: force in each bar = P / (2 sin a)
  const truck = { axles: [] }, d = { nodes: [N(1, 0, 0, 'pin'), N(2, 4, 3), N(3, 8, 0, 'pin')], bars: [B(1, 1, 2), B(2, 2, 3)] };
  const sim = createSim(d); run(sim, 6, truck);
  const P = sim.mass() * G / 2;      // half of the bars' own weight arrives at the top joint
  const mid = sim.bars[0].els.map((k) => sim.els[k].N); near(-(mid[mid.length / 2 - 1] + mid[mid.length / 2]) / 2, P / (2 * 0.6), 0.03, 'truss force');
}
{ // Euler: a pinned column holds just below the buckling load and bows out above it
  const col = (f) => {
    const sim = createSim({ nodes: [N(1, 0, 0, 'pin'), N(2, 0, 6, null)], bars: [B(1, 1, 2, 'steel', 0.06)] });
    sim.nodes[1].rx = true;                                     // top guided sideways, free to move down
    const mid = sim.els[sim.bars[0].els[sim.bars[0].els.length / 2 - 1]].j;
    sim.X[mid] += 0.002;                                       // nothing is perfectly straight
    return { sim, mid, load: f * sim.bars[0].Pcr };
  };
  for (const [f, buckles] of [[0.8, false], [1.25, true]]) {
    const { sim, mid, load } = col(f);
    sim.pointLoads = [{ node: 1, fy: -load }];
    run(sim, 8, { gravity: 0, unbreakable: true, points: sim.pointLoads });
    assert.equal(Math.abs(sim.X[mid]) > 0.1, buckles, `column at ${f} of the Euler load (bow ${sim.X[mid].toFixed(3)} m)`);
  }
}
{ // a pinned square folds in the wind, one diagonal makes it stand
  const nodes = [N(1, 0, 0, 'pin'), N(2, 4, 0, 'pin'), N(3, 0, 4), N(4, 4, 4)];
  const sq = [B(1, 1, 3, 'wood', 0.15), B(2, 2, 4, 'wood', 0.15), B(3, 3, 4, 'wood', 0.15)];
  const loose = createSim({ nodes, bars: sq }); assert.equal(loose.naturalFrequency(), 0, 'the square is loose');
  run(loose, 6, { wind: 25 }); assert.ok(loose.jointPos(3)[1] < 2, 'the square folds');
  const braced = createSim({ nodes, bars: [...sq, B(4, 1, 4, 'wood', 0.15)] });
  run(braced, 6, { wind: 25 }); assert.ok(Math.abs(braced.jointPos(3)[0]) < 0.02 && !braced.breaks.length, 'the braced square stands');
  const welded = createSim({ nodes: nodes.map((n) => ({ ...n, weld: true })), bars: sq });
  run(welded, 6, { wind: 25 }); assert.ok(welded.jointPos(3)[1] > 3.9, 'welded corners stand too');
}
{ // wind on a wall = ½ρv²·C·area, and doubling the speed gives four times the force
  const react = (v) => { const sim = createSim({ nodes: [N(1, 0, 0, 'fixed'), N(2, 0, 1)], bars: [{ id: 1, a: 1, b: 2, mat: 'panel' }] }); run(sim, 4, { wind: v, gravity: 0, unbreakable: true }); return Math.abs(sim.els[0].M1); };
  const q = 0.5 * AIR * 1.3 * windAt(20, 0.5) ** 2 * BAY; near(react(20), q / 2, 0.12, 'wall moment'); near(react(40) / react(20), 4, 0.05, 'v²');
}
{ // cable: pulls, never pushes
  const sim = run(createSim({ nodes: [N(1, 0, 5, 'pin'), N(2, 0, 2)], bars: [B(1, 1, 2, 'cable', 0.02)] }), 3);
  assert.ok(sim.els[0].N > 0 && sim.Y[1] > 1.99);
}
{ // resonance: shaking at the natural frequency sways much more than shaking well away from it
  const sway = (ratio) => {
    const sim = createSim({ nodes: [N(1, 0, 0, 'fixed'), N(2, 0, 8, null, true), N(3, 1, 8)], bars: [B(1, 1, 2, 'steel', 0.15), B(2, 2, 3, 'concrete', 0.3)] });
    const f = createSim({ nodes: [N(1, 0, 0, 'fixed'), N(2, 0, 8, null, true), N(3, 1, 8)], bars: [B(1, 1, 2, 'steel', 0.15), B(2, 2, 3, 'concrete', 0.3)] }).naturalFrequency() * ratio;
    let m = 0;
    for (let i = 0; i < 240 * 12; i++) { sim.step(1 / 240, { gravity: 0, unbreakable: true, quake: 0.5 * Math.sin(2 * Math.PI * f * sim.t) }); m = Math.max(m, Math.abs(sim.X[1])); } return m; };
  const on = sway(1), off = sway(2.5); assert.ok(on > 4 * off, `resonance ${on.toFixed(3)} m vs ${off.toFixed(3)} m`);
}
{ // collapse stays finite and ends on the ground
  const nodes = [], bars = []; let id = 1;
  for (let l = 0; l <= 5; l++) for (const x of [0, 3]) nodes.push(N(nodes.length + 1, x, l * 3, l ? null : 'pin'));
  for (let l = 0; l < 5; l++) { const a = 2 * l + 1; for (const [p, q] of [[a, a + 2], [a + 1, a + 3], [a + 2, a + 3], [a, a + 3]]) bars.push(B(id++, p, q, 'wood', 0.05)); bars.push({ id: id++, a, b: a + 2, mat: 'panel' }); }
  const sim = createSim({ nodes, bars }); const t0 = performance.now(); run(sim, 10, { wind: 60 }, 1 / 120); const ms = performance.now() - t0;
  assert.ok(sim.breaks.length > 0 && [...sim.X, ...sim.Y].every(Number.isFinite) && Math.max(...sim.Y) < 60 && sim.breaks.length <= 2 * bars.length && sim.Y.every((y) => y > -0.01));
  console.log(`ok - structures match theory; collapse of ${bars.length} bars: ${sim.breaks.length} breaks, ${(ms / 600).toFixed(2)} ms per 1/60 s frame`);
}
