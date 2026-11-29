// Euglena gracilis. Real length ≈ 35–50 µm.
import { ell, sph, cap, tube, T, PI, rng, ids } from './_kit.js';

const Y = 1; const ZC = -0.3;
const B = { pos: [0, Y, ZC], size: [0.5, 0.5, 1.5] };
const helix = (ph) => {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const z = 0.38 - i * 0.14; const k = Math.sqrt(Math.max(0.05, 1 - ((z - ZC) / 0.75) ** 2));
    const a = ph + i * 0.9;
    pts.push([0.255 * k * Math.cos(a), Y + 0.255 * k * Math.sin(a), z]);
  }
  return pts;
};
const parts = [
  ell('pellicle', 'Pellicle (flexible protein strips)', 'skin', B.pos, B.size, '#cde8b0', { opacity: 0.35 }),
  tube('pellicle-strip-1', 'Spiral pellicle strip', 'skin', helix(0), 0.008, '#a9cf86'),
  tube('pellicle-strip-2', 'Spiral pellicle strip', 'skin', helix(PI), 0.008, '#a9cf86'),
  tube('flagellum', 'Long flagellum (whip for swimming)', 'other', [[0, Y + 0.05, 0.32], [0.03, Y + 0.1, 0.55], [-0.05, Y + 0.06, 0.8], [0.05, Y + 0.12, 1.05], [-0.03, Y + 0.08, 1.3]], 0.012, '#e8f5e0'),
  tube('short-flagellum', 'Short second flagellum (inside the reservoir)', 'other', [[0.02, Y + 0.04, 0.3], [0.03, Y + 0.02, 0.36]], 0.008, '#e8f5e0'),
  sph('reservoir', 'Reservoir (flask-shaped pocket)', 'digestive', [0, Y + 0.04, 0.3], 0.11, '#e3f2d8', { opacity: 0.8 }),
  ell('eyespot', 'Eyespot (stigma, red pigment shade)', 'nervous', [0.08, Y + 0.08, 0.28], [0.06, 0.08, 0.05], '#e53935'),
  ell('photoreceptor', 'Photoreceptor (swelling at flagellum base)', 'nervous', [0.04, Y + 0.08, 0.36], [0.04, 0.04, 0.06], '#ffd43b'),
  sph('nucleus', 'Nucleus', 'organs', [0, Y, -0.35], 0.26, '#7b5ea7'),
  sph('nucleolus', 'Nucleolus', 'organs', [0.05, Y + 0.04, -0.32], 0.09, '#4a2a8a'),
  sph('contractile-vacuole', 'Contractile vacuole', 'urinary', [-0.07, Y + 0.05, 0.22], 0.09, '#9ad0f5', { opacity: 0.75 }),
];
const r = rng(21);
const chloroIds = [];
for (let i = 0; i < 10; i++) {
  const z = 0.15 - i * 0.11; const k = Math.sqrt(Math.max(0.1, 1 - ((z - ZC) / 0.75) ** 2));
  const a = i * 2.4;
  chloroIds.push(`chloroplast-${i + 1}`);
  parts.push(ell(`chloroplast-${i + 1}`, 'Chloroplast', 'organs', [0.16 * k * Math.cos(a), Y + 0.16 * k * Math.sin(a), z], [0.12, 0.04, 0.17], '#3f9a3a', { rot: [r() * 0.6, a, r() * 0.6] }));
}
[[0.06, -0.1, -0.05], [-0.08, 0.08, -0.6], [0.1, 0.05, -0.75], [-0.1, -0.06, 0.0]].forEach((p, i) => {
  parts.push(ell(`paramylon-${i + 1}`, 'Paramylon grain (food store)', 'digestive', [p[0], Y + p[1], p[2]], [0.06, 0.04, 0.09], '#f7f5ea'));
});
[[-0.1, -0.05, -0.15], [0.1, 0.08, -0.55]].forEach((p, i) => {
  parts.push(cap(`mitochondrion-${i + 1}`, 'Mitochondrion', 'organs', [p[0], Y + p[1], p[2]], 0.025, 0.1, '#e07a5f', { rot: [1, i, 0.5] }));
});

export default {
  id: 'euglena', name: 'Euglena', latin: 'Euglena gracilis', group: 'microorganisms',
  blurb: 'A 35–50 µm pond protist that photosynthesises like a plant yet swims and eats like an animal.',
  icon: '#3f9a3a',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Pellicle', layers: ['skin'], topic: 'movement' },
    { id: 'organs', name: 'Chloroplasts and nucleus', layers: ['organs'], topic: 'plant-and-animal' },
    { id: 'nervous', name: 'Light sensing', layers: ['nervous'], topic: 'eyespot' },
    { id: 'other', name: 'Flagella', layers: ['other'], topic: 'movement' },
    { id: 'digestive', name: 'Food stores and water pump', layers: ['digestive', 'urinary'], topic: 'heterotroph' },
  ],
  topics: {
    'plant-and-animal': T('Plant or animal?', 'Euglena has chloroplasts and makes its own food from sunlight, like a plant. But it also swims with a flagellum, senses light with an eyespot and can absorb food from its surroundings, like an animal. It is neither: it is a protist.',
      ['It is placed in the group Euglenozoa, which also includes the parasite that causes sleeping sickness.', 'Its pellicle is made of protein strips, not a cellulose wall like a plant’s.'],
      [...chloroIds, 'nucleus', 'flagellum'], ['chloroplasts', 'heterotroph']),
    chloroplasts: T('Borrowed chloroplasts', 'Euglena’s chloroplasts came from a green alga that an ancestor swallowed but did not digest — a process called secondary endosymbiosis. That is why each chloroplast is wrapped in three membranes instead of two.',
      ['Plant chloroplasts came from a cyanobacterium swallowed even earlier.', 'Chlorophyll a and b give Euglena the same green as plants.'],
      chloroIds, [], 'life-chloroplast'),
    heterotroph: T('Feeding in the dark', 'In darkness, Euglena can switch to absorbing dissolved nutrients from the water. It stores food as paramylon, a carbohydrate similar to starch but unique to euglenoids. A contractile vacuole pumps out excess water.',
      ['Some strains lose their chloroplasts permanently and live only as heterotrophs.', 'Paramylon is a β-1,3-glucan.'],
      [...ids('paramylon', 4), 'contractile-vacuole', 'reservoir']),
    eyespot: T('Eyespot and phototaxis', 'A red eyespot near the front shades a light-sensitive swelling at the base of the flagellum. As the cell rotates while swimming, the shading tells it where the light is coming from, so it can swim toward light for photosynthesis.',
      ['Moving toward light is called positive phototaxis.', 'The red colour comes from carotenoid pigments.'],
      ['eyespot', 'photoreceptor']),
    movement: T('Two ways to move', 'Euglena swims by whipping its long flagellum from a pocket at the front. It can also crawl by squirming: the flexible pellicle strips slide past each other so the cell bulges and stretches, called euglenoid movement or metaboly.',
      ['A second, very short flagellum stays inside the reservoir.', 'The spiral strips make the cell look twisted.'],
      ['flagellum', 'short-flagellum', 'pellicle', 'pellicle-strip-1', 'pellicle-strip-2']),
    reproduction: T('Splitting lengthwise', 'Euglena reproduces asexually by splitting in two along its length, starting at the front. The nucleus divides by mitosis and each half rebuilds what it is missing.',
      ['No sexual reproduction is known in Euglena.', 'In good light, blooms can turn ponds bright green.'],
      ['nucleus', 'nucleolus', ...ids('mitochondrion', 2)]),
  },
  rootTopics: ['plant-and-animal', 'eyespot', 'movement', 'reproduction'],
};
