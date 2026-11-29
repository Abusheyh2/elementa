// House sparrow (Passer domesticus), adult male perched on the ground. Stands on y = 0, ~2 units long.
import { COL, ell, sph, seg, inB, T } from './lib/kit.js';
import { birdInternals } from './lib/bodies.js';
import { birdFeathers, birdAirSacs, birdHollowBones, birdKeel, birdHeart, birdCropGizzard, birdSyrinx } from './lib/topics.js';

const P = -0.45;
const torso = { pos: [0, 0.75, 0], size: [0.6, 0.55, 0.95], rot: [P, 0, 0] };
const head = { pos: [0, 1.14, 0.46], size: [0.4, 0.4, 0.44] };
const r = { rot: [P, 0, 0] };
const LEG = '#c49a7a';

const outer = [
  ell('body', 'Grey-buff belly', 'skin', torso.pos, torso.size, '#c2bcae', r),
  ell('back', 'Streaked brown back', 'skin', inB(torso, 0, 0.3, 0.05), [0.56, 0.36, 0.86], '#7a5230', r),
  ell('back-streaks', 'Black back streaks', 'skin', inB(torso, 0, 0.58, 0.05), [0.18, 0.12, 0.7], '#33241a', r),
  ell('head', 'Grey crown', 'skin', head.pos, head.size, '#8d8f94'),
  ell('nape', 'Chestnut head stripe', 'skin', [0.15, 1.13, 0.41], [0.12, 0.2, 0.32], '#8b4a2b', { mirror: true }),
  ell('cheek', 'Pale cheek', 'skin', [0.16, 1.05, 0.52], [0.09, 0.13, 0.16], '#e8e2d6', { mirror: true }),
  ell('bib', 'Black bib (male badge)', 'skin', [0, 0.95, 0.52], [0.26, 0.3, 0.16], '#1d1d1d'),
  sph('eye', 'Eye', 'skin', [0.17, 1.16, 0.57], 0.07, COL.eye, { mirror: true }),
  seg('beak', 'Stout seed-cracking beak', 'skin', 'cone', [0, 1.09, 0.63], [0, 1.05, 0.82], 0.08, '#2b2b2b'),
  ell('wing', 'Folded wing', 'skin', [0.27, 0.8, -0.06], [0.1, 0.36, 0.76], '#6b4426', { rot: [P + 0.1, 0, 0], mirror: true }),
  ell('wing-bar', 'White wing bar', 'skin', [0.315, 0.87, 0.1], [0.03, 0.06, 0.26], '#f2efe6', { rot: [P, 0, 0], mirror: true }),
  ell('tail', 'Tail', 'skin', inB(torso, 0, 0.15, -1.45), [0.24, 0.05, 0.58], '#5a3b22', r),
  seg('leg', 'Leg', 'skin', 'cylinder', [0.09, 0.48, 0.02], [0.09, 0.06, 0.04], 0.024, LEG, { mirror: true }),
  seg('toe-front', 'Front toes', 'skin', 'cylinder', [0.09, 0.04, 0.04], [0.11, 0.02, 0.2], 0.014, LEG, { mirror: true }),
  seg('toe-back', 'Hind toe (for perching)', 'skin', 'cylinder', [0.09, 0.04, 0.04], [0.09, 0.02, -0.1], 0.014, LEG, { mirror: true }),
];

const I = birdInternals(torso, {
  head, neck: [[0, 0.98, 0.33], [0, 1.03, 0.39], [0, 1.08, 0.45]], mouth: [0, 1.07, 0.63],
  brain: { pos: [0, 1.18, 0.43], size: [0.2, 0.17, 0.2] }, crop: [0.05, 0.95, 0.43],
  tail: [inB(torso, 0, 0.3, -1.15)], gizzardScale: 1.25,
});
const extra = [
  seg('wing-bones', 'Wing bones (hollow)', 'skeleton', 'cylinder', [0.25, 0.92, 0.18], [0.27, 0.72, -0.35], 0.012, COL.bone, { mirror: true }),
  seg('leg-bones', 'Leg bones', 'skeleton', 'cylinder', [0.09, 0.55, 0.0], [0.09, 0.05, 0.04], 0.009, COL.bone, { mirror: true }),
  sph('grit', 'Grit in the gizzard', 'digestive', inB(torso, -0.15, -0.28, -0.18), 0.05, '#9e9e9e'),
];
const ids = I.ids;

export default {
  id: 'house-sparrow', name: 'House sparrow', latin: 'Passer domesticus', group: 'birds',
  blurb: 'A small, chirpy seed-eater that has followed people around the world and lives wherever we build towns and farms.',
  icon: '#8b4a2b',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Feathers', layers: ['skin'], topic: 'feathers' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Flight muscles', layers: ['muscular'], topic: 'keel' },
    { id: 'respiratory', name: 'Breathing and song', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Seed digestion', layers: ['digestive'], topic: 'seeds' },
    { id: 'nervous', name: 'Brain', layers: ['nervous'], topic: 'brain' },
    { id: 'urinary', name: 'Kidneys', layers: ['urinary'], topic: 'kidneys' },
  ],
  topics: {
    feathers: birdFeathers(['body', 'back', 'wing', 'tail', 'head', 'bib', 'wing-bar'], ['bib', 'dust-bath'],
      ['House sparrows moult all their feathers once a year, in late summer.']),
    bib: T('The black bib',
      'Only males have the black bib. Fresh autumn feathers have pale tips that hide much of the black; the tips wear off over winter, so the bib looks biggest and darkest in the breeding season without any new moult.',
      ['Bib size is linked to a male\'s age and social rank in many studies.', 'Females are plain brown and grey with a buff stripe behind the eye.'],
      ['bib']),
    'dust-bath': T('Dust and water baths',
      'Sparrows bathe in water and also in dry dust, fluffing their feathers and flicking dust through them. Dust baths are thought to help remove excess oil and feather parasites such as lice and mites.',
      ['Groups of sparrows often leave small bowl-shaped hollows in dry soil from dust bathing.'],
      ['body', 'wing']),
    seeds: birdCropGizzard([...ids.digestive, 'beak', 'grit'], ['beak', 'gizzard'],
      ['Adults eat mostly seeds and grain; chicks are fed mainly insects for protein.']),
    beak: T('Seed-cracking beak',
      'The short, thick, conical beak is a nutcracker: sparrows wedge a seed in the groove of the beak, crack the husk with strong jaw muscles, then peel it off with the tongue before swallowing the kernel.',
      ['In males the beak turns black in the breeding season and is horn-coloured in winter.'],
      ['beak', 'skull']),
    gizzard: T('Gizzard and grit',
      'A seed-eater\'s gizzard is thick and muscular. Sparrows swallow small stones (grit) that sit in the gizzard and act like millstones, grinding hard seeds into a paste the intestines can digest.',
      ['Grit wears down and is replaced by swallowing more.', 'Insect-eating birds have much thinner-walled gizzards.'],
      [...ids.gizzard, 'grit']),
    breathing: birdAirSacs([...ids.lungs, ...ids.airsacs, ...ids.airway], ['song'], []),
    song: birdSyrinx(['syrinx', 'trachea'], [],
      ['House sparrows do not have a complex song: males repeat simple "cheep" calls, especially near the nest.']),
    heart: birdHeart([...ids.heart, ...ids.vessels], [],
      ['A sparrow\'s heart beats several hundred times a minute at rest.', 'Its body temperature is about 41–42 °C, warmer than ours.']),
    keel: birdKeel([...ids.muscles, ...ids.keel], []),
    skeleton: T('Skeleton', 'A sparrow\'s skeleton is light and largely fused, with a keeled breastbone and a short, fused tail bone. The toes have a tendon-locking mechanism that helps the bird grip a perch.',
      ['Three toes point forward and one backward (anisodactyl), the arrangement of all perching birds.'],
      [...ids.skeleton, 'wing-bones', 'leg-bones'], ['hollow-bones', 'keel']),
    'hollow-bones': birdHollowBones(['wing-bones', 'furcula', 'synsacrum', 'spine'], []),
    brain: T('A clever, adaptable brain',
      'House sparrows are bold but wary, quick to learn new food sources and to avoid new dangers. Their adaptability is a big reason they spread worldwide alongside people.',
      ['Native to Eurasia and North Africa, they were introduced to North America in the 1850s and have spread across most of it.', 'They even nest inside buildings, street lights and shopping centres.'],
      ids.nerves),
    kidneys: T('Kidneys', 'Like all birds, sparrows excrete nitrogen waste as uric acid, which needs little water. This helps them survive on dry seeds.',
      ['Sparrows still need to drink water regularly.'], ids.kidneys),
  },
  rootTopics: ['feathers', 'seeds', 'breathing', 'heart', 'skeleton', 'brain', 'kidneys'],
};
