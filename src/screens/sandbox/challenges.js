// Short goals in a prepared world. Pure: no DOM; solved in challenges.test.mjs.
// check(sim, run, events) is called after every frame: returns 'won', a string that says why it is lost, or null.
import { kit, buildScene } from './scenes.js';

const count = (sim, M, k) => sim.counts[k[0] === '@' ? M.elId(k.slice(1)) : M.id(k)];
export const CHALLENGES = [
  { id: 'oil-fire', title: 'Put out the oil fire', goal: 'Stop the fire and save half of the oil. No water.', hint: 'Fire needs air. Which gas is heavy and does not burn?',
    why: 'Water would sink under the oil, boil and throw burning oil around. Carbon dioxide is heavier than air, so it settles on the oil and keeps the oxygen away.',
    setup(sim, M) { sim.clear(); const { box, tub, H } = kit(sim, M); box(0, H - 8, 399, H - 1, 'stone'); tub(140, 168, 260, H - 9); box(140, 196, 260, H - 9, 'oil'); for (let x = 142; x < 260; x += 3) { const i = sim.at(x, 196); sim.A.temp[i] = 700; } },
    check(sim, run, ev, M) {
      if (count(sim, M, 'water') > 15 || count(sim, M, 'saltwater') > 15) return 'Water on burning oil makes it worse: it sinks, boils and throws the oil around.';
      const oil = count(sim, M, 'oil'); run.start ??= oil; if (oil < run.start / 2) return 'Too much oil has burned.';
      if (ev.some(([c]) => c === 'oil-fire')) run.lit = true;
      let hot = count(sim, M, 'fire'); if (hot < 3 && run.lit) for (let i = 0; i < sim.top; i++) if (sim.A.mat[i] === M.id('oil') && sim.A.life[i]) { hot = 9; break; }
      run.calm = run.lit && hot < 3 ? (run.calm || 0) + 1 : 0; return run.calm > 90 ? 'won' : null;
    } },
  { id: 'salt-bridge', title: 'Light the lamp without wire', goal: 'The wire ends in two sides of a water tank. Make the lamp light up without drawing more wire.', hint: 'Pure water hardly conducts. What could you dissolve in it?',
    why: 'Salt splits into sodium and chloride ions in water. These charged particles can move, so salt water carries the current.',
    setup(sim, M) { sim.clear(); const { box, tub, H } = kit(sim, M); box(0, H - 6, 399, H - 1, 'wall'); tub(160, 150, 240, 190, 'wall'); box(160, 166, 240, 190, 'water'); box(60, 120, 70, 134, 'battery'); box(71, 127, 168, 128, 'wire'); box(167, 127, 168, 182, 'wire'); box(232, 127, 233, 182, 'wire'); box(232, 127, 320, 128, 'wire'); box(321, 121, 332, 134, 'lamp'); },
    check(sim, run, ev, M) { const w = count(sim, M, 'wire'); run.wire ??= w; if (w > run.wire) return 'You drew more wire. Try it with something dissolved in the water.'; return ev.some(([c]) => c === 'lamp-on') ? 'won' : null; } },
  { id: 'split-water', title: 'Make hydrogen from water', goal: 'Use the battery to collect 60 dots of hydrogen.', hint: 'Draw copper wire from the battery to the two rods that stick out of the lid.',
    why: 'The current pulls water apart into hydrogen and oxygen, two parts to one. This is electrolysis, one way to make clean fuel.',
    setup(sim, M) { sim.clear(); const { box, H } = kit(sim, M); box(0, H - 6, 399, H - 1, 'wall'); box(177, 120, 179, H - 7, 'glass'); box(281, 120, 283, H - 7, 'glass'); box(177, 120, 283, 122, 'glass'); box(180, 160, 280, H - 7, 'water'); for (const x of [200, 258]) box(x, 110, x + 1, H - 12, 'wire'); box(120, 120, 130, 134, 'battery'); },
    check: (sim, run, ev, M) => (count(sim, M, '@H') >= 60 ? 'won' : null) },
  { id: 'flood', title: 'Free the water', goal: 'The water is locked behind concrete. Bring a good part of it down into the basin.', hint: 'Concrete resists fire and acid, but not a strong blast.',
    why: 'An explosion is a sudden rise in air pressure. Concrete takes squeezing well but cracks when it is pulled, and a pressure wave does both.',
    setup(sim, M) { sim.clear(); const { box, tub, H } = kit(sim, M); box(0, H - 8, 399, H - 1, 'wall'); box(60, 100, 64, H - 9, 'wall'); box(60, 140, 180, 146, 'wall'); box(176, 90, 183, 146, 'concrete'); box(65, 104, 175, 139, 'water'); tub(172, 188, 380, H - 9, 'wall'); },
    check(sim, run, ev, M) { const w = M.id('water'); let n = 0; for (let i = 0; i < sim.top; i++) if (sim.A.mat[i] === w && sim.A.px[i] > 171 && sim.A.py[i] > 170) n++; return n > 1000 ? 'won' : null; } },
  { id: 'copper', title: 'Pull copper out of the blue', goal: 'Get 80 dots of copper metal out of the blue solution.', hint: 'A more reactive metal pushes copper out. You have one unlocked from the start.',
    why: 'Iron is more reactive than copper. Iron atoms go into the solution and copper comes out as metal: Fe + CuSO₄ → FeSO₄ + Cu.',
    setup(sim, M) { sim.clear(); const { box, tub, H } = kit(sim, M); box(0, H - 6, 399, H - 1, 'wall'); tub(140, 160, 260, H - 7, 'glass'); box(140, 176, 260, H - 7, 'cuso4'); },
    check(sim, run, ev) { if (ev.some(([c]) => c === 'displacement')) run.ok = true; return run.ok && sim.counts[sim.M.elId('Cu')] >= 80 ? 'won' : null; } },
  { id: 'garden', title: 'Grow a garden', goal: 'Grow the plants until the garden is thick and green (500 dots).', hint: 'Seeds need wet soil and mild warmth. Keep adding a little water. Carbon dioxide helps too.',
    why: 'Plants build themselves from water and carbon dioxide, using light. They give back oxygen.',
    setup(sim, M) { buildScene(sim, M, 'garden'); const { box } = kit(sim, M); box(160, 20, 240, 45, 0); },
    check: (sim, run, ev, M) => (count(sim, M, 'plant') >= 500 ? 'won' : null) },
];
