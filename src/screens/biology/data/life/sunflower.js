// Common sunflower. Real height 1.5–3 m; flower head up to ~30 cm. Model ~2 units with roots below y=0.
import { ell, cyl, tor, tube, T, PI, ids } from './_kit.js';

const C = [0, 1.62, 0.1];               // disc centre; disc faces (0, 0.2, 0.98)
const TILT = -0.2;
const AX = [0, -Math.sin(TILT), Math.cos(TILT)];
const at = (d) => [C[0] + AX[0] * d, C[1] + AX[1] * d, C[2] + AX[2] * d];
const petals = [];
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * PI * 2;
  const x = 0.36 * Math.cos(a), y = 0.36 * Math.sin(a);
  petals.push(ell(`ray-floret-${i + 1}`, 'Ray floret (petal)', 'organs',
    [C[0] + x, C[1] + y * Math.cos(TILT), C[2] + y * Math.sin(TILT)], [0.085, 0.22, 0.015], i % 2 ? '#f9c80e' : '#f7b801',
    { rot: [TILT, 0, a - PI / 2] }));
}
const leafDefs = [
  ['x', 0.38, 1], ['z', 0.62, -1], ['x', 0.86, -1], ['z', 1.1, 1], ['x', 1.3, 1],
];
const leaves = []; const petioles = [];
leafDefs.forEach(([axis, y, sgn], i) => {
  const s = i === 4 ? 0.7 : 1;
  if (axis === 'x') {
    petioles.push(tube(`petiole-${i + 1}`, 'Leaf stalk (petiole)', 'organs', [[0.03 * sgn, y, 0], [0.12 * sgn, y + 0.05, 0], [0.16 * sgn, y + 0.05, 0]], 0.012, '#5f9e3a'));
    leaves.push(ell(`leaf-${i + 1}`, 'Leaf (heart-shaped)', 'organs', [(0.16 + 0.17 * s) * sgn, y + 0.02, 0], [0.36 * s, 0.014, 0.26 * s], '#4f9a35', { rot: [0, 0, -0.25 * sgn] }));
  } else {
    petioles.push(tube(`petiole-${i + 1}`, 'Leaf stalk (petiole)', 'organs', [[0, y, 0.03 * sgn], [0, y + 0.05, 0.12 * sgn], [0, y + 0.05, 0.16 * sgn]], 0.012, '#5f9e3a'));
    leaves.push(ell(`leaf-${i + 1}`, 'Leaf (heart-shaped)', 'organs', [0, y + 0.02, (0.16 + 0.17 * s) * sgn], [0.26 * s, 0.014, 0.36 * s], '#4f9a35', { rot: [0.25 * sgn, 0, 0] }));
  }
});
const roots = [];
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * PI * 2 + 0.4; const c = Math.cos(a), s = Math.sin(a);
  roots.push(tube(`root-${i + 1}`, 'Lateral root', 'other', [[0.02 * c, -0.05, 0.02 * s], [0.2 * c, -0.15, 0.2 * s], [0.38 * c, -0.35, 0.38 * s], [0.45 * c, -0.55, 0.45 * s]], 0.012, '#c9b48a'));
}
const parts = [
  tube('stem', 'Stem (epidermis)', 'skin', [[0, 0, 0], [0, 0.8, 0], [0, 1.45, 0], [0, 1.57, 0.06]], 0.045, '#5f9e3a'),
  cyl('bracts', 'Bracts (green phyllaries)', 'organs', at(-0.05), 0.31, 0.04, '#4a8a30', { rot: [PI / 2 + TILT, 0, 0] }),
  cyl('disc', 'Disc florets (seed-making flowers)', 'reproductive', C, 0.28, 0.08, '#5a3a1a', { rot: [PI / 2 + TILT, 0, 0] }),
  tor('spiral-outer', 'Fibonacci spirals of florets', 'reproductive', at(0.045), 0.2, 0.012, '#3a2510', { rot: [TILT, 0, 0] }),
  tor('spiral-inner', 'Fibonacci spirals of florets', 'reproductive', at(0.045), 0.1, 0.012, '#3a2510', { rot: [TILT, 0, 0] }),
  ...petals,
  ...petioles,
  ...leaves,
  tube('xylem', 'Xylem (water up)', 'circulatory', [[0.02, -0.3, 0], [0.02, 0.8, 0], [0.02, 1.45, 0], [0.0, 1.58, 0.08]], 0.009, '#5aa0d8', { flow: 'air' }),
  tube('xylem-leaf', 'Leaf vein (xylem)', 'circulatory', [[0.02, 0.38, 0], [0.12, 0.43, 0], [0.34, 0.39, 0]], 0.006, '#5aa0d8', { flow: 'air' }),
  tube('phloem', 'Phloem (sugar down)', 'circulatory', [[-0.02, 1.57, 0.06], [-0.02, 1.45, 0], [-0.02, 0.8, 0], [-0.02, -0.3, 0]], 0.009, '#e0a030', { flow: 'food' }),
  tube('taproot', 'Taproot', 'other', [[0, 0.02, 0], [0, -0.3, 0], [0.02, -0.62, 0]], 0.03, '#c9b48a'),
  ...roots,
  ell('root-hairs', 'Root hair zone', 'other', [0.02, -0.55, 0], [0.12, 0.14, 0.12], '#f2efe6', { opacity: 0.4 }),
];

export default {
  id: 'sunflower', name: 'Sunflower', latin: 'Helianthus annuus', group: 'plants',
  blurb: 'A fast-growing annual (1.5–3 m tall) whose giant “flower” is really a head of up to 2,000 tiny flowers arranged in Fibonacci spirals.',
  icon: '#f7b801',
  model: { parts },
  systems: [
    { id: 'head', name: 'Flower head', layers: ['reproductive', 'organs'], topic: 'flower-head' },
    { id: 'transport', name: 'Xylem and phloem', layers: ['circulatory'], topic: 'transport' },
    { id: 'stem', name: 'Stem', layers: ['skin'], topic: 'sun-tracking' },
    { id: 'roots', name: 'Roots', layers: ['other'], topic: 'roots' },
  ],
  topics: {
    'flower-head': T('A flower made of flowers', 'The sunflower head is a composite: the yellow “petals” are ray florets that attract pollinators, and the brown centre is packed with hundreds to about 2,000 disc florets. Each disc floret can become one seed.',
      ['Sunflowers belong to the daisy family, Asteraceae.', 'Green bracts protect the head when it is a bud.'],
      ['disc', 'bracts', ...ids('ray-floret', 14)], ['fibonacci', 'pollination']),
    fibonacci: T('Fibonacci spirals', 'Each new floret forms about 137.5° (the golden angle) around from the last. This packs seeds with no gaps and creates two sets of spirals curving opposite ways; their counts are usually neighbouring Fibonacci numbers such as 34 and 55, or 55 and 89.',
      ['Fibonacci numbers: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89…', 'Pine cones and pineapples show the same pattern.'],
      ['disc', 'spiral-outer', 'spiral-inner']),
    pollination: T('Pollination', 'Disc florets open in rings from the outside in, offering pollen and nectar to bees over many days. Pollinated florets develop into striped seeds (achenes) that birds and people eat.',
      ['Sunflower oil is pressed from the seeds.', 'A wild sunflower usually needs pollen from another plant.'],
      ['disc']),
    'sun-tracking': T('Following the sun', 'Young sunflowers turn their heads from east to west during the day and swing back at night, driven by an internal circadian clock that makes one side of the stem grow faster. Mature heads stop and face east.',
      ['East-facing heads warm up faster in the morning and get more bee visits.', 'This movement toward the sun is called heliotropism.'],
      ['stem', 'disc']),
    photosynthesis: T('Leaves and photosynthesis', 'Large heart-shaped leaves capture light. In chloroplasts, light energy splits water and builds sugar from carbon dioxide, which fuels the plant’s rapid growth — a sunflower can grow several centimetres in a day.',
      ['The record sunflower stood over 9 m tall.', 'Gases enter and leave through stomata on the leaves.'],
      [...ids('leaf', 5), ...ids('petiole', 5)], ['stomata'], 'life-chloroplast'),
    stomata: T('Stomata', 'Stomata are tiny pores, each between two guard cells. When the guard cells fill with water they bow apart and the pore opens, letting CO₂ in and water vapour out; when water is short they go limp and close.',
      ['A single leaf can have many thousands of stomata.', 'Stomata usually open in light and close in darkness.'],
      ids('leaf', 5), [], 'life-stomata'),
    transport: T('Xylem and phloem', 'Sunflowers are dicots: their vascular bundles sit in a ring inside the stem. Xylem carries water up to the leaves and head; phloem carries sugars to the growing seeds and roots.',
      ['Water rises because it evaporates from the leaves (transpiration).', 'Sunflowers drink a lot of water.'],
      ['xylem', 'xylem-leaf', 'phloem'], [], 'life-xylem-phloem'),
    roots: T('Roots', 'A strong taproot and many side roots anchor the tall stem and soak up water and minerals through root hairs. Sunflowers were planted near Chernobyl and Fukushima in experiments to soak up radioactive elements from soil and water.',
      ['Cleaning soil with plants is called phytoremediation.', 'The taproot can reach well over a metre deep.'],
      ['taproot', 'root-hairs', ...ids('root', 5)], [], 'life-root-hair'),
  },
  rootTopics: ['flower-head', 'sun-tracking', 'photosynthesis', 'transport', 'roots'],
};
