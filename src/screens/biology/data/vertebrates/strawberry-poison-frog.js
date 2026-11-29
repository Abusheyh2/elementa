// Strawberry poison dart frog (Oophaga pumilio), "blue jeans" form, sitting. Stands on y = 0, ~1.8 units long.
import { COL, ell, sph, seg, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { amphSkin, amphHeart3, amphLungs } from './lib/topics.js';

const RED = '#e8231e', BLUE = '#1f4fbf';
const torso = { pos: [0, 0.55, -0.02], size: [0.8, 0.55, 1.0], rot: [-0.35, 0, 0] };
const head = { pos: [0, 0.78, 0.48], size: [0.7, 0.4, 0.5] };
const front = [[0.27, 0.45, 0.33], [0.34, 0.24, 0.42], [0.32, 0.04, 0.55]];
const hind = [[0.3, 0.38, -0.38], [0.56, 0.28, -0.04], [0.4, 0.1, -0.44], [0.46, 0.03, 0.05]];

const outer = [
  ell('body', 'Bright red warning skin', 'skin', torso.pos, torso.size, RED, { rot: torso.rot }),
  ell('head', 'Head', 'skin', head.pos, head.size, RED),
  sph('eye', 'Bulging eye', 'skin', [0.22, 0.95, 0.55], 0.2, '#111111', { mirror: true }),
  ell('mouth', 'Wide mouth', 'skin', [0, 0.68, 0.72], [0.5, 0.03, 0.1], '#9c1512'),
  sph('tympanum', 'Eardrum (tympanum)', 'skin', [0.33, 0.83, 0.38], 0.09, '#b51b16', { mirror: true }),
  ell('spots', 'Tiny black flecks', 'skin', [0.2, 0.75, -0.05], [0.04, 0.04, 0.06], '#1a1a1a', { mirror: true }),
  ...limb('front-leg', 'Blue front leg', front, 0.06, BLUE, { radii: [0.065, 0.05], boneNames: ['Humerus', 'Radio-ulna'] }),
  ...limb('hind-leg', 'Blue hind leg ("blue jeans")', hind, 0.09, BLUE, { radii: [0.12, 0.08, 0.05], boneNames: ['Femur', 'Tibiofibula', 'Long ankle bones'] }),
  ell('hand', 'Toe pads', 'skin', [0.32, 0.03, 0.6], [0.12, 0.04, 0.1], BLUE, { mirror: true }),
  ell('hind-foot', 'Webless hind foot', 'skin', [0.47, 0.03, 0.12], [0.14, 0.04, 0.16], BLUE, { mirror: true }),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 0.85, 0.42], size: [0.12, 0.08, 0.14] },
  neck: [[0, 0.72, 0.3], [0, 0.75, 0.36]], neckVentral: [0, -1, 0], neckR: 0.15,
  mouth: [0, 0.7, 0.66], chambers: 3, diaphragm: false, ribs: 0, lungStyle: 'sac', gutRows: 3, cloaca: true,
  spineName: 'Short backbone (no ribs)',
});
const extra = [
  ell('granular-glands', 'Poison glands in the skin', 'other', torso.pos, [0.76, 0.5, 0.94], '#ffd43b', { rot: torso.rot, opacity: 0.3 }),
  seg('urostyle', 'Urostyle (fused tail bones)', 'skeleton', 'cylinder', [0, 0.6, -0.2], [0, 0.42, -0.45], 0.02, COL.bone),
  seg('tongue', 'Sticky tongue (attached at the front)', 'digestive', 'capsule', [0, 0.66, 0.66], [0, 0.66, 0.42], 0.05, '#f28aa0'),
  ell('eggs', 'Eggs', 'reproductive', [0.12, 0.5, -0.1], [0.14, 0.14, 0.2], '#f5f0e0', { mirror: true }),
  ell('tadpole', 'Tadpole riding on the back (to a bromeliad pool)', 'reproductive', [0, 0.92, -0.22], [0.12, 0.08, 0.26], '#4a3b2a'),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 4)];

export default {
  id: 'strawberry-poison-frog', name: 'Strawberry poison dart frog', latin: 'Oophaga pumilio', group: 'amphibians',
  blurb: 'A 2 cm rainforest frog whose bright colours warn that its skin is full of toxins taken from the ants and mites it eats.',
  icon: '#e8231e',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Poisonous skin', layers: ['skin', 'other'], topic: 'toxins' },
    { id: 'reproductive', name: 'Parental care', layers: ['reproductive'], topic: 'parenting' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Diet', layers: ['digestive'], topic: 'diet' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
  ],
  topics: {
    toxins: T('Poison from the diet',
      'The frog\'s skin contains alkaloid toxins that taste bitter and can sicken or kill predators. Remarkably, the frog does not make them: it collects them from the tiny ants, mites and beetles it eats and stores them in glands in its skin.',
      ['More than 200 different alkaloids have been found in this species\' skin.', 'Frogs raised in captivity on crickets and fruit flies are not poisonous.', 'This species is far less toxic than the golden poison frog, whose toxins have been used on blowgun darts.'],
      ['body', 'granular-glands', ...ids.digestive], ['warning-colors', 'skin-glands']),
    'warning-colors': T('Warning colours', 'The bright red and blue colours advertise danger, a strategy called aposematism. Predators that taste one frog learn to avoid all similar-looking frogs.',
      ['Different populations, especially on the islands of Bocas del Toro in Panama, come in red, orange, yellow, green and blue.', 'Brighter populations tend to be more toxic.'],
      ['body', 'head', 'front-leg1', 'hind-leg1']),
    'skin-glands': amphSkin(['body', 'granular-glands'], [],
      ['In poison frogs, the granular glands store the alkaloids taken from food.']),
    parenting: T('A devoted mother',
      'After the male guards the eggs on the forest floor, the mother carries each newly hatched tadpole on her back up into the trees and drops it into a tiny pool of water inside a bromeliad plant. She then returns every few days to lay unfertilised eggs into the pool, which the tadpole eats.',
      ['The genus name Oophaga means "egg eater".', 'The egg diet may give tadpoles their first dose of defensive alkaloids from their mother.'],
      ['tadpole', 'eggs'], []),
    breathing: amphLungs([...ids.lungs, ...ids.airway], ['skin-glands']),
    heart: amphHeart3([...ids.heart, ...ids.vessels], []),
    diet: T('Diet of tiny bugs', 'Poison frogs hunt during the day, flicking out a sticky tongue attached at the front of the mouth to catch ants and mites. Their gut and liver handle the toxins in this diet without harm to the frog.',
      ['Changes in the frog\'s own proteins make it resistant to the poisons it stores.'],
      [...ids.digestive, 'tongue']),
    skeleton: T('A jumping skeleton', 'Frogs have a short backbone, no ribs, a rod-like urostyle made of fused tail bones, and long hind legs with extra-long ankle bones for jumping.',
      ['Frogs push their eyeballs down into the mouth to help swallow food.'],
      [...ids.spine, ...ids.skull, ...ids.pelvis, 'urostyle', ...legBones]),
  },
  rootTopics: ['toxins', 'parenting', 'breathing', 'heart', 'diet', 'skeleton'],
};
