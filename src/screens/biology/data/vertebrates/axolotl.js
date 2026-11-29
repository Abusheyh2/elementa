// Axolotl (Ambystoma mexicanum), pink (leucistic) adult, swimming. Horizontal, centered at y = 1, ~2 units long.
import { COL, ell, sph, tube, fin, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { amphSkin, amphHeart3, amphLungs } from './lib/topics.js';

const PINK = '#f4b6c2', GILL = '#e8505b';
const torso = { pos: [0, 1, 0.05], size: [0.36, 0.3, 0.9] };
const head = { pos: [0, 1.02, 0.6], size: [0.48, 0.26, 0.36] };
const front = [[0.15, 0.92, 0.33], [0.28, 0.86, 0.38], [0.32, 0.82, 0.48]];
const hind = [[0.14, 0.92, -0.3], [0.26, 0.86, -0.28], [0.3, 0.82, -0.18]];
const gillStalks = [
  [[0.2, 1.08, 0.48], [0.3, 1.22, 0.42], [0.36, 1.32, 0.32]],
  [[0.22, 1.04, 0.46], [0.36, 1.12, 0.38], [0.46, 1.16, 0.26]],
  [[0.21, 1.0, 0.46], [0.34, 1.0, 0.38], [0.44, 0.96, 0.26]],
];

const outer = [
  ell('body', 'Smooth, soft skin', 'skin', torso.pos, torso.size, PINK),
  ell('head', 'Broad head', 'skin', head.pos, head.size, PINK),
  ell('mouth', 'Wide "smiling" mouth', 'skin', [0, 0.96, 0.76], [0.34, 0.02, 0.08], '#d98a98'),
  sph('eye', 'Small eye (no eyelids)', 'skin', [0.17, 1.1, 0.68], 0.045, '#1b1b1b', { mirror: true }),
  ...gillStalks.map((pts, i) => tube(`gill-stalk${i + 1}`, 'External gill stalk (ramus)', 'skin', pts, 0.022, '#e98a96', null, { mirror: true })),
  ...gillStalks.map((pts, i) => ell(`gill-fringe${i + 1}`, 'Feathery gill filaments', 'skin',
    [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2, (pts[1][2] + pts[2][2]) / 2], [0.07, 0.07, 0.16], GILL, { mirror: true })),
  ...limb('front-leg', 'Small front leg (4 toes)', front, 0.035, PINK, { radii: [0.04, 0.03], boneNames: ['Humerus', 'Forearm bones'] }),
  ...limb('hind-leg', 'Small hind leg (5 toes)', hind, 0.035, PINK, { radii: [0.042, 0.032], boneNames: ['Femur', 'Shin bones'] }),
  tube('tail', 'Long tail', 'skin', [[0, 1.0, -0.36], [0, 1.0, -0.62], [0, 1.0, -0.92]], 0.08, PINK),
  fin('tail-fin', 'Tail fin (larval feature kept for life)', 'skin', [0, 1.02, -0.15], [0, 1.0, -1.05], 0.24, 0.02, '#f7cdd5', { opacity: 0.85 }),
  fin('back-fin', 'Back fin', 'skin', [0, 1.15, 0.38], [0, 1.15, -0.2], 0.08, 0.015, '#f7cdd5', { opacity: 0.85 }),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.06, 0.56], size: [0.08, 0.06, 0.14] },
  neck: [[0, 1.01, 0.42], [0, 1.02, 0.46]], neckVentral: [0, -1, 0], neckR: 0.1,
  mouth: [0, 0.97, 0.72], tail: [[0, 1.0, -0.42], [0, 1.0, -0.7], [0, 1.0, -0.9]],
  chambers: 3, diaphragm: false, ribs: 4, lungStyle: 'sac', cloaca: true,
});
const extra = [
  tube('gill-artery', 'Gill blood vessels', 'circulatory', [[0.03, 0.95, 0.38], [0.15, 1.02, 0.45], [0.3, 1.18, 0.4], [0.36, 1.3, 0.32]], 0.01, COL.artery, 'arterial', { mirror: true }),
  ell('thyroid', 'Thyroid gland (inactive: no metamorphosis)', 'other', [0, 0.95, 0.5], [0.06, 0.03, 0.04], '#c77dff'),
  ell('blastema', 'Regeneration zone (blastema) at a regrowing toe', 'other', [0.33, 0.81, 0.52], [0.04, 0.04, 0.04], '#7ee0a8', { emissive: '#1f6b45', mirror: true }),
];
const ids = I.ids;
const gillIds = [1, 2, 3].flatMap((i) => [`gill-stalk${i}`, `gill-fringe${i}`]);
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'axolotl', name: 'Axolotl', latin: 'Ambystoma mexicanum', group: 'amphibians',
  blurb: 'A Mexican salamander that stays a gilled "teenager" all its life and can regrow lost legs, tail, heart tissue and even parts of its brain.',
  icon: '#f4b6c2',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Gills and skin', layers: ['skin'], topic: 'neoteny' },
    { id: 'other', name: 'Regeneration', layers: ['other'], topic: 'regeneration' },
    { id: 'respiratory', name: 'Three ways to breathe', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'digestive', name: 'Suction feeding', layers: ['digestive'], topic: 'feeding' },
    { id: 'nervous', name: 'Brain and spinal cord', layers: ['nervous'], topic: 'nervous' },
  ],
  topics: {
    neoteny: T('Forever young',
      'Most salamanders lose their gills and tail fin and move onto land as adults. Axolotls normally never metamorphose: they keep their feathery external gills and fin and become adults that breed in the water while still looking like larvae. This is called neoteny (a form of paedomorphosis).',
      ['Axolotls stay "young" because their bodies make very little thyroid hormone, the signal that triggers metamorphosis.', 'If given thyroid hormone, an axolotl can transform into a land-dwelling salamander.'],
      ['gill-fringe1', 'gill-fringe2', 'gill-fringe3', 'tail-fin', 'back-fin', 'thyroid'], ['gills', 'wild']),
    gills: T('External gills', 'The three pairs of feathery gill stalks on each side of the head are covered in thin filaments full of blood vessels, where oxygen is taken from the water. The axolotl waves them to refresh the water around them.',
      ['Pink axolotls have red gills because blood shows through their pale skin.', 'In low-oxygen water, axolotls grow bushier gills.'],
      [...gillIds, 'gill-artery'], [], 'vert-gill-filament'),
    wild: T('Critically endangered in the wild', 'Wild axolotls live only in the canals and lakes of Xochimilco, at the edge of Mexico City. Pollution, drained wetlands and introduced fish have pushed them close to extinction, even though millions live in labs and aquariums.',
      ['Wild axolotls are usually dark greenish-brown; pink ones are mostly bred in captivity.', 'The name comes from the Aztec god Xolotl.'],
      ['body']),
    regeneration: T('Regrowing body parts',
      'An axolotl can regrow a lost leg, its tail, parts of its spinal cord and heart, and even parts of its eyes and brain, without scarring. After an injury, skin quickly covers the wound, and cells underneath form a bud called a blastema, which grows and rebuilds the missing part with bones, muscles and nerves in the right places.',
      ['A new leg can regrow in a few weeks to months.', 'Cells in the blastema "remember" where they came from, so a leg regrows as a leg, not a tail.', 'Scientists study axolotls to learn how human tissue repair might be improved.'],
      ['blastema', 'front-leg2', 'tail'], ['blastema'], 'vert-axolotl-regeneration'),
    blastema: T('The blastema', 'The blastema is a mass of cells that have gone back to a less specialised, stem-cell-like state. Nerves at the wound send signals that keep it growing; if the nerve is cut, the limb does not regrow.',
      ['Connective-tissue cells in the skin contribute many of the blastema\'s cells.', 'The process copies how the limb first formed in the embryo.'],
      ['blastema'], [], 'vert-axolotl-regeneration'),
    breathing: T('Three ways to breathe', 'Axolotls use external gills, their thin skin and simple lungs. They sometimes swim to the surface to gulp air into their lungs, especially in warm, oxygen-poor water.',
      ['Their lungs also help them control buoyancy.'],
      [...gillIds, ...ids.lungs, ...ids.airway, 'body'], ['gills', 'lungs', 'skin']),
    lungs: amphLungs([...ids.lungs, ...ids.airway], []),
    skin: amphSkin(['body', 'head'], []),
    heart: amphHeart3([...ids.heart, ...ids.vessels, 'gill-artery'], [],
      ['An axolotl can regenerate damaged heart muscle.']),
    skeleton: T('Soft skeleton', 'Much of the axolotl\'s skeleton stays as flexible cartilage for a long time, as in larvae. Its legs are small and weak, used mostly to walk along the bottom.',
      ['Front feet have four toes, hind feet five.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones]),
    feeding: T('Suction feeding', 'Axolotls are ambush predators. They suddenly open their wide mouth, expanding the throat to suck in worms, insect larvae, small fish and crustaceans, along with a gulp of water.',
      ['Their teeth are tiny and only grip prey, which is swallowed whole.'],
      [...ids.digestive, 'mouth']),
    nervous: T('A spinal cord that heals', 'After a spinal cord injury, an axolotl regrows the nerve cells and connections, and can swim normally again, something mammals cannot do.',
      ['Glial cells in the cord act as stem cells that rebuild the damaged section.'],
      [...ids.nerves]),
  },
  rootTopics: ['neoteny', 'regeneration', 'breathing', 'heart', 'skeleton', 'feeding', 'nervous'],
};
