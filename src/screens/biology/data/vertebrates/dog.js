// Domestic dog (Canis familiaris), a medium retriever-type dog standing. Stands on y = 0, ~2 units long.
import { COL, ell, sph, seg, tube, limb, limbIds, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalLungs, mammalTraits } from './lib/topics.js';

const FUR = '#c8914f', DARK = '#8a5a2b';
const torso = { pos: [0, 0.95, -0.05], size: [0.42, 0.5, 1.05] };
const head = { pos: [0, 1.36, 0.66], size: [0.3, 0.3, 0.36] };
const front = [[0.13, 0.92, 0.38], [0.13, 0.55, 0.36], [0.13, 0.18, 0.4], [0.13, 0.05, 0.46]];
const hind = [[0.13, 0.95, -0.42], [0.13, 0.6, -0.3], [0.13, 0.3, -0.52], [0.13, 0.05, -0.46]];

const outer = [
  ell('body', 'Fur coat', 'skin', torso.pos, torso.size, FUR),
  ell('chest', 'Deep chest', 'skin', [0, 0.9, 0.28], [0.42, 0.55, 0.5], FUR),
  seg('neck', 'Neck', 'skin', 'capsule', [0, 1.02, 0.34], [0, 1.32, 0.6], 0.14, FUR),
  ell('head', 'Head', 'skin', head.pos, head.size, FUR),
  ell('muzzle', 'Muzzle', 'skin', [0, 1.28, 0.88], [0.17, 0.16, 0.3], '#d9a466'),
  sph('nose', 'Wet nose (rhinarium)', 'skin', [0, 1.32, 1.02], 0.075, '#1b1b1b'),
  ell('ear', 'Floppy ear', 'skin', [0.16, 1.36, 0.6], [0.06, 0.24, 0.15], DARK, { rot: [0, 0, 0.2], mirror: true }),
  sph('eye', 'Eye', 'skin', [0.09, 1.42, 0.8], 0.05, '#2a1a0a', { mirror: true }),
  ...limb('front-leg', 'Front leg', front, 0.07, FUR, { radii: [0.075, 0.055, 0.045], boneNames: ['Humerus', 'Radius and ulna', 'Paw bones'] }),
  ...limb('hind-leg', 'Hind leg', hind, 0.08, FUR, { radii: [0.095, 0.06, 0.045], boneNames: ['Femur', 'Tibia and fibula', 'Hock and paw bones'] }),
  ell('paw', 'Paw with pads', 'skin', [0.13, 0.035, 0.5], [0.1, 0.07, 0.14], DARK, { mirror: true }),
  ell('hind-paw', 'Hind paw', 'skin', [0.13, 0.035, -0.42], [0.1, 0.07, 0.14], DARK, { mirror: true }),
  tube('tail', 'Tail', 'skin', [[0, 1.05, -0.55], [0, 1.12, -0.72], [0, 1.22, -0.9]], 0.045, FUR),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.42, 0.62], size: [0.16, 0.13, 0.18] },
  neck: [[0, 1.05, 0.4], [0, 1.17, 0.48], [0, 1.28, 0.58]], neckVentral: [0, -0.68, 0.73], neckR: 0.14,
  mouth: [0, 1.24, 0.86], tail: [[0, 1.04, -0.6], [0, 1.12, -0.75], [0, 1.2, -0.88]], chambers: 4, diaphragm: true,
});
const extra = [
  ell('turbinates', 'Nasal turbinates (scroll bones)', 'respiratory', [0, 1.3, 0.9], [0.1, 0.09, 0.2], '#f2a1b5'),
  ell('olfactory-bulb', 'Olfactory bulb (smell centre)', 'nervous', [0, 1.38, 0.73], [0.07, 0.06, 0.07], '#ff9f1c'),
  ell('vomeronasal', 'Vomeronasal organ', 'nervous', [0, 1.24, 0.92], [0.04, 0.03, 0.08], '#ffd43b'),
  seg('teeth', 'Teeth (42, with carnassials)', 'skeleton', 'cylinder', [0, 1.23, 0.72], [0, 1.24, 0.98], 0.05, '#fffbe8'),
  ell('cochlea', 'Inner ear', 'nervous', [0.11, 1.36, 0.6], [0.03, 0.03, 0.03], '#ff9f1c', { mirror: true }),
  tube('tongue', 'Tongue (panting cools the dog)', 'digestive', [[0, 1.21, 0.75], [0, 1.2, 0.9], [0, 1.16, 1.0]], 0.025, '#ef7c8e'),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 4), ...boneIds('hind-leg', 4)];

export default {
  id: 'dog', name: 'Dog', latin: 'Canis familiaris', group: 'mammals',
  blurb: 'The first domesticated animal, descended from wolves, with a sense of smell thousands of times better than ours.',
  icon: '#c8914f',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Fur and body', layers: ['skin'], topic: 'mammal' },
    { id: 'nervous', name: 'Senses and brain', layers: ['nervous'], topic: 'smell' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'respiratory', name: 'Breathing and panting', layers: ['respiratory'], topic: 'lungs' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'urinary', name: 'Kidneys', layers: ['urinary'], topic: 'kidneys' },
  ],
  topics: {
    mammal: mammalTraits(['body', 'chest', 'head', 'tail'], ['domestication'],
      ['Dogs regulate temperature mainly by panting, since they sweat only through their paw pads.']),
    domestication: T('From wolf to dog',
      'All dogs descend from an ancient population of grey wolves that began living alongside humans at least 15,000 years ago, before farming began. People then bred dogs for different jobs, creating hundreds of breeds that still all belong to one species.',
      ['A Chihuahua and a Great Dane can, in principle, interbreed.', 'Dogs can read human pointing gestures better than chimpanzees can.'],
      ['body', 'brain']),
    smell: T('A world of smells',
      'A dog\'s nose has up to around 300 million smell receptor cells, compared with about 6 million in humans, spread over scroll-like turbinate bones that fill the snout. When it sniffs, part of the air is diverted into a separate smell chamber at the back of the nose instead of going to the lungs.',
      ['Dogs can detect some substances at concentrations of parts per trillion.', 'Each nostril smells separately, helping dogs tell which direction a smell comes from.', 'Dogs are trained to detect explosives, drugs, cancers and low blood sugar.'],
      ['nose', 'turbinates', 'olfactory-bulb', 'vomeronasal', 'brain'], ['turbinates', 'vomeronasal', 'hearing']),
    turbinates: T('Turbinates', 'Thin, scrolled bones inside the snout are covered in moist lining. They warm and filter incoming air and, at the back of the nose, carry the olfactory lining packed with smell receptors.',
      ['Exhaled air leaves through the side slits of the nostrils, so it does not blow away the scent being sniffed.'],
      ['turbinates', 'nose', 'muzzle']),
    vomeronasal: T('Vomeronasal organ', 'A second smell organ above the roof of the mouth detects chemical signals (pheromones) from other dogs, such as whether a female is ready to breed.',
      ['Snakes use the same organ when they flick their tongues.'],
      ['vomeronasal']),
    hearing: T('Hearing', 'Dogs hear much higher sounds than humans, up to about 45,000 Hz or more, and can swivel and tilt their ears with many small muscles to locate sounds.',
      ['This is why "silent" dog whistles work: they are too high for us to hear.'],
      ['ear', 'cochlea', 'brain']),
    skeleton: T('Skeleton built for running',
      'Dogs walk on their toes (they are digitigrade), which effectively lengthens the legs for running. The shoulder blades are not attached to the rest of the skeleton by a collarbone, only by muscle, allowing a longer stride.',
      ['Most dogs have 319 to 321 bones, depending on tail length.', 'Dogs have 42 adult teeth.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones, 'teeth'], ['teeth']),
    teeth: T('Carnivore teeth', 'Long canine teeth grip and pierce, while the scissor-like carnassial teeth near the back of the jaw slice meat. Flatter molars behind them can crush, reflecting the dog\'s ability to eat plant foods too.',
      ['Puppies have 28 milk teeth that are replaced by about 6 months of age.'],
      ['teeth', 'skull']),
    lungs: mammalLungs([...ids.lungs, ...ids.airway, ...ids.diaphragm, 'turbinates'], ['panting']),
    panting: T('Panting', 'Dogs cool down by panting: fast, shallow breaths move air over the wet tongue and airways, so water evaporates and takes heat with it.',
      ['A panting dog may take 300–400 breaths a minute.'],
      ['tongue', 'trachea', 'turbinates']),
    heart: mammalHeart4([...ids.heart, ...ids.vessels], [], ['A resting medium-sized dog\'s heart beats about 60–140 times a minute.']),
    digestion: T('Digestion', 'Dogs have a short, simple digestive system adapted for meat, with a very acidic stomach. Unlike wolves, many dogs carry extra copies of a gene for digesting starch, an adaptation to living with farming humans.',
      ['A dog\'s stomach acid is strong enough to break down bone.'],
      [...ids.digestive, 'tongue']),
    kidneys: T('Kidneys', 'Two kidneys filter waste from the blood into urine, which collects in the bladder. Dogs also use urine to leave scent messages for other dogs.',
      ['Lifting a leg puts the scent mark higher, where other dogs sniff it more easily.'], ids.kidneys),
  },
  rootTopics: ['mammal', 'smell', 'skeleton', 'lungs', 'heart', 'digestion', 'kidneys'],
};
