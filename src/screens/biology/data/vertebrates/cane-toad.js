// Cane toad (Rhinella marina), sitting. Stands on y = 0, ~1.8 units long.
import { COL, ell, sph, seg, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { amphSkin, amphHeart3, amphLungs } from './lib/topics.js';

const BROWN = '#8a6a3e', BELLY = '#e3d3a8', WART = '#6f532e';
const torso = { pos: [0, 0.5, -0.04], size: [0.95, 0.6, 1.05], rot: [-0.25, 0, 0] };
const head = { pos: [0, 0.68, 0.5], size: [0.78, 0.4, 0.5] };
const front = [[0.32, 0.38, 0.34], [0.4, 0.2, 0.42], [0.38, 0.04, 0.55]];
const hind = [[0.34, 0.32, -0.4], [0.55, 0.22, -0.12], [0.42, 0.08, -0.46], [0.5, 0.03, -0.05]];
const warts = [[0.25, 0.78, 0.0], [0.3, 0.7, -0.2], [0.15, 0.82, -0.18], [0.35, 0.58, 0.1], [0.12, 0.8, 0.12]].map((p, i) =>
  sph(`wart${i + 1}`, 'Warty skin gland', 'skin', p, 0.07, WART, { mirror: true }));

const outer = [
  ell('body', 'Dry, warty skin', 'skin', torso.pos, torso.size, BROWN, { rot: torso.rot }),
  ell('belly', 'Pale belly', 'skin', [0, 0.32, 0.05], [0.8, 0.3, 0.9], BELLY),
  ...warts,
  ell('head', 'Head with bony ridges', 'skin', head.pos, head.size, BROWN),
  ell('parotoid', 'Parotoid gland (poison store)', 'skin', [0.28, 0.82, 0.3], [0.16, 0.12, 0.26], '#a07f4a', { mirror: true }),
  sph('eye', 'Eye with golden iris', 'skin', [0.24, 0.86, 0.56], 0.15, '#c9a227', { mirror: true }),
  sph('pupil', 'Horizontal pupil', 'skin', [0.29, 0.88, 0.6], 0.06, '#111111', { mirror: true }),
  ell('ridge', 'Bony brow ridge', 'skin', [0.15, 0.9, 0.5], [0.05, 0.05, 0.2], WART, { mirror: true }),
  ell('mouth', 'Wide mouth', 'skin', [0, 0.58, 0.72], [0.6, 0.03, 0.1], '#5d4526'),
  ...limb('front-leg', 'Front leg', front, 0.07, BROWN, { radii: [0.08, 0.06], boneNames: ['Humerus', 'Radio-ulna'] }),
  ...limb('hind-leg', 'Short hind leg', hind, 0.1, BROWN, { radii: [0.13, 0.09, 0.06], boneNames: ['Femur', 'Tibiofibula', 'Ankle bones'] }),
  ell('hand', 'Hand', 'skin', [0.38, 0.03, 0.6], [0.13, 0.04, 0.12], BROWN, { mirror: true }),
  ell('hind-foot', 'Hind foot', 'skin', [0.5, 0.03, 0.02], [0.15, 0.04, 0.18], BROWN, { mirror: true }),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 0.75, 0.43], size: [0.13, 0.08, 0.15] },
  neck: [[0, 0.64, 0.3], [0, 0.66, 0.36]], neckVentral: [0, -1, 0], neckR: 0.15,
  mouth: [0, 0.6, 0.66], chambers: 3, diaphragm: false, ribs: 0, lungStyle: 'sac', gutRows: 3, cloaca: true,
  spineName: 'Short backbone (no ribs)',
});
const extra = [
  ell('toxin-sac', 'Bufotoxin inside the parotoid', 'other', [0.28, 0.82, 0.3], [0.11, 0.08, 0.2], '#f5e6a3', { mirror: true }),
  seg('urostyle', 'Urostyle (fused tail bones)', 'skeleton', 'cylinder', [0, 0.55, -0.2], [0, 0.38, -0.46], 0.022, COL.bone),
  seg('tongue', 'Sticky tongue', 'digestive', 'capsule', [0, 0.57, 0.66], [0, 0.57, 0.42], 0.05, '#f28aa0'),
  ell('fat-bodies', 'Fat bodies (energy store)', 'other', [0.15, 0.45, -0.15], [0.12, 0.1, 0.2], COL.fat, { mirror: true }),
  ell('ovary', 'Ovary (tens of thousands of eggs)', 'reproductive', [0.14, 0.45, -0.05], [0.16, 0.14, 0.22], '#2b2b2b', { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 4)];

export default {
  id: 'cane-toad', name: 'Cane toad', latin: 'Rhinella marina', group: 'amphibians',
  blurb: 'A huge, poisonous American toad that became one of the world\'s worst invasive species after being released in Australia.',
  icon: '#8a6a3e',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Skin and poison glands', layers: ['skin', 'other'], topic: 'poison' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Eats almost anything', layers: ['digestive'], topic: 'diet' },
    { id: 'reproductive', name: 'Breeding', layers: ['reproductive'], topic: 'breeding' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'urinary', name: 'Water balance', layers: ['urinary'], topic: 'water' },
  ],
  topics: {
    poison: T('Poison glands',
      'Large parotoid glands behind the eyes, and smaller glands all over the warty skin, store a milky poison called bufotoxin. Its main ingredients (bufadienolides) block a sodium-potassium pump in heart cells, so a predator that bites a toad can suffer a fatal heart attack.',
      ['All life stages, from eggs to adults, are toxic.', 'When threatened, a cane toad turns its parotoid glands toward the attacker.'],
      ['parotoid', 'toxin-sac', ...warts.map((w) => w.id)], ['invasion', 'skin']),
    invasion: T('An invasion of Australia', 'In 1935, about 100 cane toads were brought to Queensland, Australia, to eat beetles in sugar-cane fields. They did not control the beetles, but bred explosively and have since spread across much of northern Australia, now numbering in the hundreds of millions.',
      ['Native predators such as quolls, goannas and freshwater crocodiles have died after eating them.', 'Toads at the invasion front evolved longer legs and spread faster each decade.'],
      ['body', 'hind-leg1']),
    skin: amphSkin(['body', 'belly', ...warts.map((w) => w.id)], [],
      ['Toad skin is thicker and drier than frog skin, so toads lose water more slowly.']),
    breathing: amphLungs([...ids.lungs, ...ids.airway], []),
    heart: amphHeart3([...ids.heart, ...ids.vessels], []),
    diet: T('Eats almost anything', 'Cane toads eat insects, snails, small frogs, mice, pet food and even garbage. Unusually for a toad, they will eat food that is not moving, finding it by smell.',
      ['A cane toad uses its eyes, pushed down into the mouth, to help swallow.'],
      [...ids.digestive, 'tongue']),
    breeding: T('Laying huge numbers of eggs', 'A female cane toad can lay tens of thousands of eggs at once in long gelatinous strings. Tadpoles develop quickly in warm water, and young toads leave the water within a few weeks.',
      ['A single clutch can contain over 30,000 eggs.', 'Cane toad tadpoles are poisonous to many fish and insects.'],
      ['ovary']),
    skeleton: T('Skeleton', 'Like all frogs and toads, cane toads have no ribs, a short spine and a fused tail rod (urostyle). Their hind legs are shorter than many frogs\', so they move in short hops.',
      ['Large cane toads can measure more than 20 cm and weigh over a kilogram.'],
      [...ids.spine, ...ids.skull, ...ids.pelvis, 'urostyle', ...legBones]),
    water: T('Water balance', 'Toads absorb water through a thin "seat patch" of skin on the belly, pressing it against damp ground, and can store water in the bladder for dry times.',
      ['Cane toads can survive losing up to about half of their body water.'],
      [...ids.kidneys, 'belly']),
  },
  rootTopics: ['poison', 'breathing', 'heart', 'diet', 'breeding', 'skeleton', 'water'],
};
