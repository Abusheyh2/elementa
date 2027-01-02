// Panther chameleon (Furcifer pardalis), adult male standing with curled tail. Stands on y = 0, ~2 units long.
import { COL, ell, sph, seg, box, tube, limb, boneIds, T, inB } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { reptileHeart3, reptileLungs } from './lib/topics.js';

const GREEN = '#3fae6a', RED = '#e2533a', BLUE = '#3f8fd1';
const torso = { pos: [0, 0.88, 0.0], size: [0.28, 0.55, 0.8], rot: [-0.08, 0, 0] };
const head = { pos: [0, 1.04, 0.5], size: [0.22, 0.3, 0.34] };
const front = [[0.12, 0.76, 0.26], [0.18, 0.45, 0.36], [0.15, 0.1, 0.3]];
const hind = [[0.12, 0.76, -0.28], [0.18, 0.45, -0.38], [0.15, 0.1, -0.3]];
const tailA = [[0, 0.82, -0.38], [0, 0.66, -0.6], [0, 0.46, -0.72]];
const tailB = [[0, 0.46, -0.72], [0, 0.3, -0.7], [0, 0.22, -0.58], [0, 0.26, -0.46], [0, 0.36, -0.45], [0, 0.4, -0.54], [0, 0.35, -0.6]];
const bars = [0.2, 0.0, -0.2].map((z, i) => ell(`bar${i + 1}`, 'Red-orange bar', 'skin', [0.1, 0.88, z], [0.1, 0.36, 0.09], RED, { mirror: true }));

const outer = [
  ell('body', 'Colour-changing skin', 'skin', torso.pos, torso.size, GREEN, { rot: torso.rot }),
  ...bars,
  ell('stripe', 'Pale side stripe', 'skin', [0.1, 0.78, 0.0], [0.09, 0.05, 0.7], '#e9f5e0', { mirror: true }),
  tube('crest', 'Spiky back crest', 'skin', [0.42, 0.25, 0, -0.25, -0.5, -0.8].map((w) => inB(torso, 0, Math.sqrt(1 - w * w) * 1.02, w)), 0.022, '#2f8a52'),
  ell('head', 'Casqued head', 'skin', head.pos, head.size, GREEN),
  ell('casque', 'Casque', 'skin', [0, 1.18, 0.42], [0.12, 0.12, 0.22], '#2f8a52'),
  ell('lips', 'Lips', 'skin', [0, 0.94, 0.62], [0.16, 0.06, 0.12], BLUE),
  sph('eye-turret', 'Turret eye (moves independently)', 'skin', [0.12, 1.08, 0.56], 0.15, GREEN, { mirror: true }),
  sph('pupil', 'Pupil', 'skin', [0.185, 1.09, 0.6], 0.03, '#111111', { mirror: true }),
  ...limb('front-leg', 'Front leg', front, 0.035, GREEN, { radii: [0.04, 0.032], boneNames: ['Humerus', 'Forearm bones'] }),
  ...limb('hind-leg', 'Hind leg', hind, 0.035, GREEN, { radii: [0.042, 0.032], boneNames: ['Femur', 'Shin bones'] }),
  ell('hand', 'Grasping "mitten" hand (toes fused in two bundles)', 'skin', [0.15, 0.06, 0.32], [0.08, 0.1, 0.12], '#2f8a52', { mirror: true }),
  ell('foot', 'Grasping foot', 'skin', [0.15, 0.06, -0.3], [0.08, 0.1, 0.12], '#2f8a52', { mirror: true }),
  tube('tail', 'Tail', 'skin', tailA, 0.055, GREEN),
  tube('tail-curl', 'Curled prehensile tail', 'skin', tailB, 0.035, GREEN),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.1, 0.46], size: [0.06, 0.06, 0.08] },
  neck: [[0, 0.98, 0.36], [0, 1.0, 0.41]], neckVentral: [0, -1, 0], neckR: 0.1,
  mouth: [0, 0.94, 0.64], tail: [[0, 0.82, -0.42], [0, 0.64, -0.62], [0, 0.44, -0.72], [0, 0.28, -0.66]],
  chambers: 3, diaphragm: false, bladder: false, lungScale: 1.15,
});
const extra = [
  tube('tongue', 'Ballistic tongue (folded on the hyoid)', 'digestive', [[0, 0.92, 0.62], [0, 0.9, 0.52], [0, 0.89, 0.42], [0, 0.9, 0.36]], 0.03, '#f28aa0', 'food'),
  seg('hyoid', 'Hyoid bone (tongue launcher)', 'skeleton', 'cylinder', [0, 0.9, 0.36], [0, 0.91, 0.6], 0.008, COL.bone),
  ell('accelerator', 'Accelerator muscle', 'muscular', [0, 0.9, 0.5], [0.05, 0.05, 0.12], COL.muscle),
  ell('iridophores', 'Iridophore cell layer', 'other', torso.pos, [0.26, 0.52, 0.76], '#9fe2ff', { rot: torso.rot, opacity: 0.35 }),
  ell('eyeball', 'Eyeball with telephoto lens', 'nervous', [0.12, 1.08, 0.56], [0.1, 0.1, 0.1], '#fff2cc', { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'panther-chameleon', name: 'Panther chameleon', latin: 'Furcifer pardalis', group: 'reptiles',
  blurb: 'A brilliantly coloured chameleon from Madagascar that changes colour with nano-crystals in its skin and shoots out its tongue.',
  icon: '#3fae6a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Colour-changing skin', layers: ['skin', 'other'], topic: 'color' },
    { id: 'digestive', name: 'Tongue and digestion', layers: ['digestive'], topic: 'tongue' },
    { id: 'nervous', name: 'Eyes', layers: ['nervous'], topic: 'eyes' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'climbing' },
    { id: 'muscular', name: 'Tongue muscles', layers: ['muscular'], topic: 'tongue' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'respiratory', name: 'Lungs', layers: ['respiratory'], topic: 'lungs' },
  ],
  topics: {
    color: T('Changing colour',
      'Panther chameleons change colour mainly for communication, not camouflage: males turn brighter when displaying to rivals or females. Pigment cells give yellow and red, but the key layer is made of iridophores, cells packed with tiny guanine crystals arranged in a lattice. By changing the spacing between the crystals, the chameleon changes which colours of light are reflected.',
      ['Relaxed, the crystals are close together and reflect blue, which mixes with yellow pigment to look green.', 'Excited, the lattice spreads out and reflects yellow, orange and red.', 'Colour also changes with temperature and mood.'],
      ['body', 'iridophores', ...bars.map((b) => b.id), 'stripe'], ['iridophores', 'locality'], 'vert-chromatophores'),
    iridophores: T('Iridophores: living photonic crystals', 'Two layers of iridophores lie beneath the outer skin. The upper layer has small, tunable crystals that create the colour changes; the deeper layer has larger crystals that reflect much of the sun\'s infrared light, which may help keep the chameleon from overheating.',
      ['This is structural colour, like a soap bubble or a butterfly wing, rather than paint-like pigment.', 'Scientists discovered the tunable-crystal mechanism in panther chameleons in 2015.'],
      ['iridophores'], [], 'vert-chromatophores'),
    locality: T('Colour by island', 'Panther chameleons from different parts of Madagascar have different typical colours: males from some areas are mostly blue-green, others red or orange. Females are smaller and duller, mostly tan or pinkish.',
      ['Breeders name these colour forms "localities" after the place they come from.'],
      ['body', ...bars.map((b) => b.id)]),
    tongue: T('A ballistic tongue',
      'A chameleon\'s tongue is folded onto a bony rod (the hyoid). When it fires, a ring-shaped accelerator muscle squeezes the tongue off the rod, releasing elastic energy stored in sheaths of collagen, like a slingshot. The tongue shoots out up to about one and a half times the body length, and its sticky, suction-cup-like tip grabs the insect.',
      ['The tongue reaches its target in a few hundredths of a second.', 'Its acceleration is greater than that of a fighter jet.', 'Because the power comes from stored elastic energy, the tongue works well even when the chameleon is cold.'],
      ['tongue', 'hyoid', 'accelerator'], ['digestion']),
    digestion: T('Digestion', 'Panther chameleons eat insects such as crickets and grasshoppers. Like other reptiles, they digest slowly, and the speed depends on body temperature.',
      ['Chameleons rarely drink from standing water; they lick dew and raindrops from leaves.'],
      ids.digestive),
    eyes: T('Eyes that look two ways', 'Each turret-shaped eye can swivel almost 180 degrees on its own, so a chameleon can watch two directions at once and see almost all around itself. When it spots prey, both eyes lock forward to judge the distance before the tongue fires.',
      ['Chameleon lenses work like a telephoto lens, giving a magnified image.', 'Chameleons judge distance mainly by focusing each eye, rather than by comparing both eyes.'],
      ['eye-turret', 'eyeball', 'brain', 'pupil']),
    climbing: T('Built for branches', 'Chameleons walk slowly along branches with a swaying motion that mimics a leaf in the breeze. Their toes are fused into two opposing bundles that grip like tongs, and the prehensile tail coils around twigs like a fifth hand.',
      ['On the front feet, two toes point outward and three inward; on the back feet it is the reverse.'],
      ['hand', 'foot', 'tail', 'tail-curl', ...legBones, ...ids.spine]),
    heart: reptileHeart3([...ids.heart, ...ids.vessels], []),
    lungs: reptileLungs([...ids.lungs, ...ids.airway], [], ['Chameleon lungs have balloon-like extensions; a threatened chameleon inflates them to look bigger.']),
  },
  rootTopics: ['color', 'tongue', 'eyes', 'climbing', 'heart', 'lungs'],
};
