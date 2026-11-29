// King cobra (Ophiophagus hannah), coiled with the front of the body raised and hood spread.
// Stands on y = 0 (the coils), head ~1.7 units up. Organs are tubes that follow the body path.
import { COL, ell, sph, seg, tor, tube, T } from './lib/kit.js';
import { heart } from './lib/bodies.js';
import { reptileScales } from './lib/topics.js';

const OLIVE = '#4e4a2e', PALE = '#d8cf8a';
// ---- body path (head -> tail): raised neck, then a widening spiral coil on the ground
const raised = [[0, 1.58, 0.3], [0, 1.5, 0.2], [0, 1.3, 0.13], [0, 1.05, 0.14], [0, 0.8, 0.2], [0, 0.5, 0.3], [0, 0.25, 0.38], [0.05, 0.1, 0.44]];
const coilPts = [];
for (let i = 1; i <= 28; i++) {
  const th = (i / 28) * 3.5 * Math.PI;
  const r = 0.46 + 0.2 * (th / (2 * Math.PI));
  coilPts.push([r * Math.sin(th), 0.075, -0.02 + r * Math.cos(th)]);
}
const PATH = [...raised, ...coilPts];
// cumulative arc length for picking sections by fraction of body length
const cum = [0];
for (let i = 1; i < PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(...PATH[i].map((v, k) => v - PATH[i - 1][k])));
const TOTAL = cum[cum.length - 1];
const at = (f) => {
  const s = f * TOTAL;
  let i = 1;
  while (i < PATH.length - 1 && cum[i] < s) i++;
  const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return PATH[i - 1].map((v, k) => v + (PATH[i][k] - v) * t);
};
const section = (f0, f1, n = 6, dy = 0) => Array.from({ length: n }, (_, k) => {
  const p = at(f0 + (f1 - f0) * (k / (n - 1)));
  return [p[0], p[1] + dy, p[2]];
});
const BODY_END = 0.84;

const bands = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((f, i) => {
  const p = at(f);
  return sph(`band${i + 1}`, 'Pale band', 'skin', p, 0.15, PALE);
});

const outer = [
  tube('body', 'Scaly body', 'skin', section(0.015, BODY_END, 30), 0.07, OLIVE),
  tube('tail', 'Tapering tail', 'skin', section(BODY_END, 1, 6), 0.04, OLIVE),
  ...bands,
  ell('hood', 'Hood (spread by long neck ribs)', 'skin', [0, 1.33, 0.12], [0.36, 0.42, 0.06], OLIVE),
  ell('throat', 'Pale throat', 'skin', [0, 1.33, 0.15], [0.16, 0.36, 0.04], PALE),
  ell('head', 'Head with large shield scales', 'skin', [0, 1.62, 0.3], [0.15, 0.1, 0.24], OLIVE, { rot: [0.25, 0, 0] }),
  sph('eye', 'Eye', 'skin', [0.06, 1.65, 0.36], 0.035, '#140f08', { mirror: true }),
  seg('tongue-fork', 'Forked tongue', 'skin', 'cone', [0.0, 1.57, 0.42], [0.025, 1.56, 0.52], 0.008, '#222222', { mirror: true }),
];

const hc = at(0.17);
const H = heart([hc[0], hc[1], hc[2]], 0.065, 3, 0);
const rings = [0.06, 0.09, 0.12].map((f, i) => {
  const p = at(f);
  return tor(`neck-rib${i + 1}`, 'Ribs', 'skeleton', p, 0.05, 0.007, COL.bone, { rot: [Math.PI / 2, 0, 0] });
});
const internal = [
  ell('skull', 'Lightweight, flexible skull', 'skeleton', [0, 1.62, 0.29], [0.11, 0.07, 0.19], COL.bone, { rot: [0.25, 0, 0] }),
  tube('spine', 'Backbone (hundreds of vertebrae)', 'skeleton', section(0.02, 0.98, 30, 0.02), 0.022, COL.bone),
  ...rings,
  tube('hood-ribs', 'Long hood ribs', 'skeleton', [[-0.16, 1.3, 0.1], [-0.08, 1.38, 0.11], [0, 1.4, 0.11], [0.08, 1.38, 0.11], [0.16, 1.3, 0.1]], 0.008, COL.bone),
  ell('venom-gland', 'Venom gland', 'digestive', [0.05, 1.6, 0.26], [0.04, 0.035, 0.08], COL.venom, { mirror: true }),
  seg('fang', 'Fixed front fang', 'digestive', 'cone', [0.03, 1.58, 0.37], [0.03, 1.54, 0.38], 0.006, '#fffbe8', { mirror: true }),
  tube('venom-duct', 'Venom duct', 'digestive', [[0.05, 1.6, 0.3], [0.04, 1.59, 0.34], [0.03, 1.58, 0.37]], 0.005, COL.venom, 'food', { mirror: true }),
  ...H.parts,
  tube('aorta', 'Aortas', 'circulatory', section(0.17, 0.75, 14, 0.035), 0.012, COL.artery, 'arterial'),
  tube('vena-cava', 'Vena cava', 'circulatory', section(0.75, 0.17, 14, -0.02), 0.012, COL.vein, 'venous'),
  tube('trachea', 'Trachea with tracheal lung', 'respiratory', section(0.035, 0.18, 8, -0.01), 0.018, COL.trachea, 'air'),
  tube('lung', 'Long right lung', 'respiratory', section(0.18, 0.42, 10), 0.04, COL.lung, 'air'),
  tube('air-sac', 'Air-sac lung (no gas exchange)', 'respiratory', section(0.42, 0.55, 6), 0.035, COL.airsac, 'air', { opacity: 0.5 }),
  tube('esophagus', 'Esophagus', 'digestive', section(0.03, 0.4, 12, -0.03), 0.02, COL.stomach, 'food'),
  tube('liver', 'Long liver', 'digestive', section(0.27, 0.42, 6, -0.025), 0.03, COL.liver),
  tube('stomach', 'Stretchy stomach', 'digestive', section(0.42, 0.55, 6, -0.02), 0.04, COL.stomach, 'food'),
  tube('intestine', 'Intestine', 'digestive', section(0.55, 0.78, 8, -0.02), 0.025, COL.gut, 'food'),
  tube('kidney-R', 'Right kidney (further forward)', 'urinary', section(0.66, 0.72, 4, 0.03), 0.02, COL.kidney),
  tube('kidney-L', 'Left kidney (further back)', 'urinary', section(0.72, 0.78, 4, 0.03), 0.02, COL.kidney),
  ell('brain', 'Brain', 'nervous', [0, 1.64, 0.27], [0.05, 0.04, 0.08], COL.brain, { rot: [0.25, 0, 0] }),
  tube('spinal-cord', 'Spinal cord', 'nervous', section(0.025, 0.95, 30, 0.035), 0.01, COL.cord, 'neural'),
  ell('vomeronasal', 'Jacobson\'s organ (tongue smell)', 'nervous', [0, 1.6, 0.38], [0.04, 0.02, 0.04], '#ffd43b'),
  ell('pit-free-eye', 'Eye and optic nerve', 'nervous', [0.05, 1.65, 0.34], [0.03, 0.03, 0.03], '#fff2cc', { mirror: true }),
];

export default {
  id: 'king-cobra', name: 'King cobra', latin: 'Ophiophagus hannah', group: 'reptiles',
  blurb: 'The world\'s longest venomous snake, up to about 5.5 m, which rears up, spreads its hood and hunts other snakes.',
  icon: '#d8cf8a',
  model: { parts: [...outer, ...internal] },
  systems: [
    { id: 'outer', name: 'Scales and hood', layers: ['skin'], topic: 'hood' },
    { id: 'digestive', name: 'Venom and feeding', layers: ['digestive'], topic: 'venom' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'respiratory', name: 'Lung and growl', layers: ['respiratory'], topic: 'lung' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'nervous', name: 'Senses', layers: ['nervous'], topic: 'senses' },
    { id: 'urinary', name: 'Kidneys', layers: ['urinary'], topic: 'organs' },
  ],
  topics: {
    hood: T('Rearing up and spreading the hood',
      'When threatened, a king cobra lifts up to about a third of its body off the ground, so a large one can look a person in the eye. It spreads its hood by swinging out long, movable ribs in the neck, stretching the loose skin between them, and may give a deep growl.',
      ['A king cobra can still slither forward while reared up.', 'Its hood is narrower and longer than that of other cobras.'],
      ['hood', 'throat', 'hood-ribs', 'head'], ['scales', 'growl']),
    scales: reptileScales(['body', 'tail', ...bands.map((b) => b.id), 'head'], [],
      ['Snakes shed their skin in one piece, inside out, including the clear scale over each eye.', 'Wide belly scales grip the ground as the snake moves.']),
    venom: T('Venom',
      'A king cobra injects venom through short, fixed fangs at the front of the upper jaw. Each bite can deliver a large volume of neurotoxic venom that blocks the signals from nerves to muscles, paralysing the breathing muscles of prey.',
      ['A single bite can contain enough venom to kill an elephant.', 'Venom glands are modified saliva glands, and venom also starts digesting prey from the inside.', 'Antivenom exists and saves many lives.'],
      ['venom-gland', 'fang', 'venom-duct'], ['snake-eater']),
    'snake-eater': T('A snake that eats snakes', 'Its genus name Ophiophagus means "snake eater": king cobras feed mainly on other snakes, including rat snakes, pythons and even venomous species. Flexible jaw joints and stretchy skin let it swallow prey whole, head first.',
      ['A big meal can last a king cobra for weeks or months.', 'The two halves of a snake\'s lower jaw are not fused, so each side can "walk" forward over the prey.'],
      ['esophagus', 'stomach', 'intestine', 'liver', 'skull']),
    skeleton: T('A skeleton of hundreds of vertebrae', 'Snakes have no limbs, but their backbone has hundreds of vertebrae, each with a pair of ribs, giving great flexibility. Snakes move by pushing the curves of their body against the ground, using muscles attached to the ribs.',
      ['A king cobra may have several hundred vertebrae.', 'The jaw bones are linked by stretchy ligaments, not rigid joints.'],
      ['spine', 'skull', 'hood-ribs', ...rings.map((r) => r.id)]),
    lung: T('One long lung', 'To fit inside a slender body, snake organs are long and thin and often arranged one behind another. Most snakes have one long working right lung, while the left is tiny or missing; the back part of the lung is a thin air sac with no gas exchange.',
      ['Cobras also have a "tracheal lung" along the windpipe that helps them breathe while swallowing big prey.'],
      ['lung', 'air-sac', 'trachea'], ['growl']),
    growl: T('The growl', 'Instead of a hiss, a king cobra can make a low growl. Pouches along its windpipe act as resonating chambers that deepen the sound as air is forced out.',
      ['Growling is a warning: the cobra would rather scare an enemy than waste venom.'],
      ['trachea', 'hood']),
    heart: T('Heart that can move', 'The three-chambered heart sits about a quarter of the way along the body. It is not fixed tightly in place and can shift slightly as large prey passes down the throat.',
      ['Like other reptiles, snakes can shunt blood away from the lungs.'],
      [...H.ids, 'aorta', 'vena-cava'], ['organs']),
    organs: T('Organs in a line', 'Paired organs are staggered to fit the narrow body: the right kidney sits in front of the left one. The liver, stomach and intestines are all long and thin.',
      ['King cobras are the only snakes known to build a nest of leaves for their eggs, which the female guards.'],
      ['kidney-R', 'kidney-L', 'liver', 'stomach', 'intestine']),
    senses: T('Smelling with the tongue', 'A snake flicks its forked tongue to collect scent particles from the air and ground, then presses the tips into Jacobson\'s organ in the roof of the mouth. Because the two tips sample different spots, the snake can tell which side a trail is stronger on.',
      ['King cobras have good eyesight and can spot moving prey from a distance.', 'Snakes have no external ears but feel vibrations through their jaw and body.'],
      ['tongue-fork', 'vomeronasal', 'brain', 'pit-free-eye', 'eye', 'spinal-cord']),
  },
  rootTopics: ['hood', 'venom', 'skeleton', 'lung', 'heart', 'senses'],
};
