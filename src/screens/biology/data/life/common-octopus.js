// Common octopus crawling on the sea floor. Real mantle ≈ 25 cm; arm span can exceed 1 m.
import { ell, sph, box, tor, cone, tube, T, PI, ids } from './_kit.js';

const M = { mirror: true };
const SKIN = '#c4553a';
const arms = []; const nerves = []; const suckers = [];
for (let i = 0; i < 8; i++) {
  const a = PI / 8 + i * PI / 4;
  const c = Math.cos(a), s = Math.sin(a);
  const P = (r, y, da = 0) => [r * Math.cos(a + da), y, 0.08 + r * Math.sin(a + da)];
  const pts = [P(0.12, 0.42), P(0.4, 0.15), P(0.75, 0.06), P(0.9, 0.12, 0.35), P(0.85, 0.22, 0.6)];
  arms.push(tube(`arm-${i + 1}`, 'Arm (muscular hydrostat)', 'skin', pts, 0.05, SKIN));
  nerves.push(tube(`arm-nerve-${i + 1}`, 'Arm nerve cord', 'nervous', pts, 0.016, '#ffd43b', { flow: 'neural' }));
  [[0.35, 1], [0.6, -1]].forEach(([r, side], j) => {
    const y = r < 0.5 ? 0.2 : 0.09;
    suckers.push(sph(`sucker-${i + 1}-${j + 1}`, 'Sucker', 'skin',
      [r * c - s * 0.048 * side, y - 0.02, 0.08 + r * s + c * 0.048 * side], 0.042, '#f3d1c1'));
  });
}
const parts = [
  ell('mantle', 'Mantle (body sac)', 'skin', [0, 0.95, -0.3], [0.6, 0.65, 0.85], SKIN, { rot: [0.6, 0, 0] }),
  ell('head', 'Head', 'skin', [0, 0.6, 0.08], [0.42, 0.35, 0.4], SKIN),
  sph('eye', 'Eye', 'nervous', [0.2, 0.7, 0.18], 0.16, '#e8c76a', M),
  box('pupil', 'Horizontal slit pupil', 'nervous', [0.28, 0.7, 0.2], [0.012, 0.025, 0.09], '#111111', M),
  tube('siphon', 'Siphon (funnel)', 'muscular', [[0.12, 0.6, -0.12], [0.26, 0.52, -0.06], [0.32, 0.46, 0.0]], 0.04, '#b04a33'),
  ell('chromatophores', 'Chromatophore patch (colour cells)', 'skin', [0.15, 1.12, -0.2], [0.18, 0.04, 0.2], '#6b2412', { rot: [0.6, 0, -0.4], opacity: 0.85 }),
  cone('papilla', 'Skin papilla (texture)', 'skin', [0.12, 0.85, 0.12], 0.035, 0.08, SKIN, { mirror: true, rot: [0.2, 0, -0.5] }),
  ...arms, ...suckers,
  // ---- nervous system
  tor('brain', 'Brain (ring around the oesophagus)', 'nervous', [0, 0.62, 0.05], 0.08, 0.045, '#f4d35e', { rot: [PI / 2, 0, 0] }),
  ell('optic-lobe', 'Optic lobe', 'nervous', [0.12, 0.66, 0.12], [0.08, 0.1, 0.1], '#f4d35e', M),
  ...nerves,
  // ---- circulation and gills
  sph('systemic-heart', 'Systemic heart', 'circulatory', [0, 0.86, -0.25], 0.12, '#a63d6b'),
  sph('branchial-heart', 'Branchial (gill) heart', 'circulatory', [0.15, 0.8, -0.2], 0.08, '#a63d6b', M),
  ell('gill', 'Gill', 'respiratory', [0.2, 0.86, -0.3], [0.08, 0.12, 0.3], '#e6a1b0', { mirror: true, rot: [0.4, 0, 0] }),
  tube('aorta', 'Aorta (blue blood)', 'circulatory', [[0, 0.86, -0.25], [0, 0.76, -0.05], [0, 0.66, 0.08], [0, 0.5, 0.1]], 0.02, '#3d7dd8', { flow: 'arterial' }),
  tube('gill-vessel', 'Gill vessel', 'circulatory', [[0.15, 0.8, -0.2], [0.21, 0.86, -0.32], [0.08, 0.87, -0.28], [0, 0.86, -0.25]], 0.014, '#3d7dd8', { mirror: true, flow: 'arterial' }),
  tube('vena-cava', 'Vein to the gill hearts', 'circulatory', [[0.02, 0.52, 0.1], [0.12, 0.68, -0.08], [0.15, 0.8, -0.2]], 0.014, '#5a6fa8', { mirror: true, flow: 'venous' }),
  // ---- digestion and more
  cone('beak', 'Beak (only hard part)', 'digestive', [0, 0.42, 0.1], 0.05, 0.1, '#2a2a2a', { rot: [PI, 0, 0] }),
  ell('buccal-mass', 'Buccal mass with radula and venom glands', 'digestive', [0, 0.49, 0.1], [0.12, 0.1, 0.12], '#d98c7a'),
  tube('oesophagus', 'Oesophagus (through the brain)', 'digestive', [[0, 0.5, 0.1], [0, 0.62, 0.05], [0, 0.75, -0.1], [0, 0.82, -0.32]], 0.018, '#d9a066', { flow: 'food' }),
  ell('digestive-gland', 'Digestive gland (liver)', 'digestive', [0, 0.97, -0.33], [0.3, 0.25, 0.3], '#8a4b2f'),
  ell('stomach', 'Stomach and caecum', 'digestive', [0.07, 0.9, -0.45], [0.14, 0.12, 0.14], '#e8a07c'),
  ell('ink-sac', 'Ink sac', 'digestive', [0, 0.8, -0.44], [0.08, 0.08, 0.12], '#1a1a2a'),
  ell('kidney', 'Renal sac (kidney)', 'urinary', [0.1, 0.86, -0.14], [0.1, 0.08, 0.12], '#9c3d2c', M),
  ell('gonad', 'Gonad', 'reproductive', [0, 1.1, -0.52], [0.2, 0.16, 0.2], '#f7b267'),
];

export default {
  id: 'common-octopus', name: 'Common octopus', latin: 'Octopus vulgaris', group: 'invertebrates',
  blurb: 'A clever soft-bodied mollusc with three hearts, blue blood, eight sucker-lined arms and skin that changes colour in a blink.',
  icon: '#c4553a',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Skin and arms', layers: ['skin', 'muscular'], topic: 'camouflage' },
    { id: 'nervous', name: 'Brain and arm nerves', layers: ['nervous'], topic: 'nervous-system' },
    { id: 'circulatory', name: 'Three hearts', layers: ['circulatory', 'respiratory'], topic: 'circulation' },
    { id: 'digestive', name: 'Beak, gut and ink', layers: ['digestive', 'urinary', 'reproductive'], topic: 'hunting' },
  ],
  topics: {
    camouflage: T('Instant camouflage', 'An octopus can change colour, pattern and even skin texture in under a second. Thousands of colour cells (chromatophores) under the skin are opened and closed by tiny muscles controlled directly by nerves, while raised bumps (papillae) mimic rock or seaweed.',
      ['Octopuses are colour-blind by most tests, yet match their surroundings well.', 'Light-sensing proteins in the skin itself may help.'],
      ['chromatophores', 'papilla', 'mantle', 'head'], ['chromatophores-topic', 'arms']),
    'chromatophores-topic': T('Chromatophores', 'Each chromatophore is an elastic sac of yellow, red or brown pigment ringed by radial muscles. When the muscles contract, the sac is stretched wide and the colour shows; when they relax, it shrinks to a dot. Reflective cells beneath add shimmering blues and whites.',
      ['A single octopus has millions of chromatophores.', 'Waves of colour can ripple across the body like passing clouds.'],
      ['chromatophores'], [], 'life-chromatophore'),
    arms: T('Eight clever arms', 'Each arm is a muscular hydrostat: muscle with no bones, able to bend, twist and stretch anywhere. The arms carry over 200 suckers each, lined with chemical receptors so the octopus can taste what it touches.',
      ['A lost arm can regrow.', 'Suckers can grip and move objects independently.'],
      [...ids('arm', 8), 'sucker-1-1', 'sucker-1-2', 'sucker-2-1', 'sucker-2-2', 'sucker-3-1', 'sucker-3-2', 'sucker-4-1', 'sucker-4-2', 'sucker-5-1', 'sucker-5-2', 'sucker-6-1', 'sucker-6-2', 'sucker-7-1', 'sucker-7-2', 'sucker-8-1', 'sucker-8-2']),
    'nervous-system': T('A distributed brain', 'An octopus has about 500 million neurons — similar to a dog — but roughly two-thirds of them are in the arms, not the head. Each arm can process touch and taste and carry out movements on its own, while the central brain sets the goals.',
      ['The doughnut-shaped brain wraps around the oesophagus.', 'Huge optic lobes process vision.'],
      ['brain', 'optic-lobe', 'eye', 'pupil', ...ids('arm-nerve', 8)], ['intelligence']),
    intelligence: T('Intelligence', 'Octopuses solve puzzles, open screw-top jars, escape tanks and use coconut shells as portable shelters. They learn by watching and remember solutions, though they live only about one to two years.',
      ['Octopuses can recognise individual humans.', 'They are protected in animal-welfare law in several countries.'],
      ['brain', 'eye']),
    circulation: T('Three hearts, blue blood', 'Two branchial hearts pump blood through the two gills, and a third, systemic heart sends the oxygen-rich blood to the body. The blood uses copper-based hemocyanin instead of iron-based hemoglobin, so it turns blue when oxygenated.',
      ['The systemic heart pauses while the octopus jet-swims, so they prefer crawling.', 'Hemocyanin works well in cold, low-oxygen water.'],
      ['systemic-heart', 'branchial-heart', 'gill', 'aorta', 'gill-vessel', 'vena-cava', 'kidney']),
    hunting: T('Hunter’s toolkit', 'Octopuses hunt crabs, clams and fish, pouncing and wrapping prey in their arms. A parrot-like beak bites through shells and the saliva contains venom that paralyses prey and starts digesting it.',
      ['The beak is the only hard part, so an octopus can squeeze through any gap larger than it.', 'A rasping tongue (radula) can drill holes in shells.'],
      ['beak', 'buccal-mass', 'oesophagus', 'stomach', 'digestive-gland', 'gonad'], ['ink', 'jet']),
    ink: T('Ink cloud', 'When threatened an octopus squirts a cloud of dark melanin ink from its ink sac through the siphon. The cloud hides its escape and contains chemicals that can dull a predator’s sense of smell.',
      ['Some ink puffs hold their shape like a decoy octopus.', 'Ink is also used by people as a food colouring.'],
      ['ink-sac', 'siphon']),
    jet: T('Jet propulsion', 'For a fast getaway the octopus fills its mantle with water and blasts it out through the siphon, shooting backwards. The siphon can be aimed to steer. Water flowing over the gills also brings oxygen.',
      ['Squid and cuttlefish use the same jet system.', 'Jetting is tiring because the systemic heart slows down.'],
      ['siphon', 'mantle', 'gill']),
  },
  rootTopics: ['camouflage', 'nervous-system', 'circulation', 'hunting'],
};
