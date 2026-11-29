// Red kangaroo (Osphranter rufus), female standing upright on hind legs and tail. Stands on y = 0, ~2 units tall.
import { COL, ell, sph, seg, tube, limb, boneIds, inB, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalLungs, mammalTraits } from './lib/topics.js';

const FUR = '#b5643a', PALE = '#ead8c0';
const torso = { pos: [0, 1.05, 0.0], size: [0.46, 0.44, 0.9], rot: [-1.0, 0, 0] };
const head = { pos: [0, 1.74, 0.36], size: [0.2, 0.22, 0.32] };
const arm = [[0.15, 1.38, 0.28], [0.17, 1.2, 0.38], [0.15, 1.08, 0.45]];
const leg = [[0.17, 0.62, 0.08], [0.17, 0.16, -0.18], [0.17, 0.04, 0.3]];
const tailPts = [[0, 0.72, -0.28], [0, 0.4, -0.52], [0, 0.12, -0.8], [0, 0.05, -1.02]];

const outer = [
  ell('body', 'Red-brown fur', 'skin', torso.pos, torso.size, FUR, { rot: torso.rot }),
  ell('belly', 'Pale belly fur', 'skin', inB(torso, 0, -0.35, 0.0), [0.36, 0.2, 0.8], PALE, { rot: torso.rot }),
  ell('pouch-skin', 'Pouch opening', 'skin', [0, 0.82, 0.22], [0.26, 0.2, 0.08], '#d9b48f'),
  seg('neck', 'Neck', 'skin', 'capsule', [0, 1.45, 0.24], [0, 1.68, 0.32], 0.1, FUR),
  ell('head', 'Head', 'skin', head.pos, head.size, FUR),
  ell('snout', 'Snout', 'skin', [0, 1.7, 0.53], [0.13, 0.13, 0.16], '#a35a34'),
  sph('nose', 'Nose', 'skin', [0, 1.72, 0.61], 0.05, '#2b1b14'),
  ell('ear', 'Tall ear', 'skin', [0.07, 1.92, 0.3], [0.05, 0.2, 0.08], FUR, { rot: [0, 0, -0.25], mirror: true }),
  sph('eye', 'Eye', 'skin', [0.08, 1.78, 0.46], 0.035, '#1a120c', { mirror: true }),
  ...limb('arm', 'Short arm', arm, 0.04, FUR, { radii: [0.045, 0.035], boneNames: ['Humerus', 'Forearm bones'] }),
  ell('thigh', 'Huge thigh muscles', 'skin', [0.17, 0.72, 0.0], [0.18, 0.42, 0.36], FUR, { rot: [0.3, 0, 0], mirror: true }),
  ...limb('leg', 'Hind leg', leg, 0.06, FUR, { radii: [0.065, 0.045], boneNames: ['Tibia and fibula', 'Very long foot bones'] }),
  tube('tail', 'Thick muscular tail', 'skin', tailPts, 0.08, FUR),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.79, 0.33], size: [0.09, 0.08, 0.1] },
  neck: [[0, 1.46, 0.25], [0, 1.57, 0.28], [0, 1.66, 0.32]], neckVentral: [0, -0.3, 0.95], neckR: 0.1,
  mouth: [0, 1.66, 0.54], tail: [[0, 0.68, -0.3], [0, 0.4, -0.52], [0, 0.13, -0.78]], chambers: 4, diaphragm: true,
});
const extra = [
  ell('pouch', 'Pouch (marsupium)', 'reproductive', [0, 0.85, 0.15], [0.26, 0.26, 0.16], '#f2c6a0', { opacity: 0.8 }),
  ell('joey', 'Joey in the pouch', 'reproductive', [0, 0.85, 0.14], [0.12, 0.16, 0.1], '#e9a77c'),
  sph('teat', 'Teats (four, in the pouch)', 'reproductive', [0.05, 0.9, 0.1], 0.025, '#ff9eb5', { mirror: true }),
  seg('achilles', 'Achilles tendon (elastic spring)', 'muscular', 'cylinder', [0.17, 0.5, -0.06], [0.17, 0.12, -0.24], 0.018, '#f5f0e1', { mirror: true }),
  ell('leg-muscle', 'Calf muscle', 'muscular', [0.17, 0.48, -0.02], [0.08, 0.2, 0.1], COL.muscle, { rot: [0.5, 0, 0], mirror: true }),
  ell('forestomach', 'Forestomach (microbe fermentation)', 'digestive', inB(torso, -0.25, -0.05, -0.1), [0.14, 0.24, 0.14], '#c9a46a', { rot: torso.rot }),
  ell('thigh-bone', 'Femur', 'skeleton', [0.17, 0.75, 0.0], [0.035, 0.32, 0.035], COL.bone, { rot: [0.5, 0, 0], mirror: true }),
];
const ids = I.ids;
const bones = [...boneIds('leg', 3), ...boneIds('arm', 3), 'thigh-bone'];

export default {
  id: 'red-kangaroo', name: 'Red kangaroo', latin: 'Osphranter rufus', group: 'mammals',
  blurb: 'The largest marsupial, an Australian hopper whose tiny newborn grows up in its mother\'s pouch.',
  icon: '#b5643a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Fur and body', layers: ['skin'], topic: 'mammal' },
    { id: 'muscular', name: 'Hopping springs', layers: ['muscular'], topic: 'hopping' },
    { id: 'reproductive', name: 'Pouch and joey', layers: ['reproductive'], topic: 'pouch' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'lungs' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
  ],
  topics: {
    mammal: mammalTraits(['body', 'belly', 'head'], ['heat'],
      ['Kangaroos are marsupials: mammals whose young are born very small and develop in a pouch.', 'Males ("boomers") can stand about 1.8 m tall.']),
    heat: T('Keeping cool', 'Red kangaroos live in hot, dry inland Australia. They rest in shade in the heat of the day and lick their forearms, where a dense network of blood vessels lies close to the skin, so evaporating saliva cools the blood.',
      ['They can survive long periods without drinking, getting water from plants.'],
      ['arm1', 'arm2']),
    hopping: T('Hopping on springs',
      'Kangaroos hop on their huge hind legs, using long, elastic tendons as springs. With each landing the Achilles tendon stretches and stores energy, then recoils to help launch the next hop, much like a pogo stick.',
      ['A red kangaroo can cover about 8 m in a single bound and reach roughly 50–60 km/h.', 'Above a certain speed, hopping faster costs a kangaroo almost no extra energy.', 'Breathing is linked to the hops: the gut moves like a piston as the animal lands and takes off.'],
      ['achilles', 'leg-muscle', 'thigh', 'leg1', 'leg2'], ['tail']),
    tail: T('A fifth leg', 'When moving slowly, kangaroos plant their thick tail on the ground and use it with the front paws to swing the hind legs forward. The tail pushes with more force than either front or hind legs do in this slow walk.',
      ['The tail also acts as a counterbalance during fast hopping.'],
      ['tail']),
    pouch: T('Pouch and joey',
      'After only about 33 days of pregnancy, a red kangaroo gives birth to a jellybean-sized, hairless newborn weighing under a gram. It crawls through its mother\'s fur into the pouch, latches onto a teat and stays there for about eight months.',
      ['A mother can feed a young joey and an older one at the same time with two different kinds of milk from different teats.', 'She can also keep a tiny embryo paused in development (embryonic diapause) until the pouch is free.'],
      ['pouch', 'joey', 'teat', 'pouch-skin']),
    skeleton: T('Skeleton', 'Hind legs and feet are very long, while the arms are short. Kangaroos cannot walk backwards easily, which is one reason they appear on Australia\'s coat of arms as a symbol of "always moving forward".',
      ['Kangaroo feet have a very long fourth toe that takes most of the weight.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...bones]),
    heart: mammalHeart4([...ids.heart, ...ids.vessels], []),
    lungs: mammalLungs([...ids.lungs, ...ids.airway, ...ids.diaphragm], []),
    digestion: T('Fermenting grass', 'Kangaroos eat grasses and shrubs. Like cows they have a chambered stomach where microbes break down tough plant fibres, but the fermentation is different and releases much less methane.',
      ['Kangaroos sometimes regurgitate and re-chew food, but they are not true ruminants.'],
      [...ids.digestive, 'forestomach']),
  },
  rootTopics: ['mammal', 'hopping', 'pouch', 'skeleton', 'heart', 'lungs', 'digestion'],
};
