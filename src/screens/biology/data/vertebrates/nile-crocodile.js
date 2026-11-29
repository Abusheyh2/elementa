// Nile crocodile (Crocodylus niloticus), standing in a "high walk". Stands on y = 0, ~2 units long.
import { COL, ell, sph, seg, box, cone, tube, limb, boneIds, inB, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { reptileScales } from './lib/topics.js';

const SKIN = '#5b6b3a', BELLY = '#c9c08a', DARK = '#3f4a27';
const torso = { pos: [0, 0.3, 0.0], size: [0.5, 0.3, 0.9] };
const front = [[0.2, 0.26, 0.32], [0.33, 0.17, 0.35], [0.33, 0.03, 0.4]];
const hind = [[0.2, 0.27, -0.32], [0.35, 0.2, -0.3], [0.35, 0.03, -0.37]];
const osteo = [0.3, 0.15, 0, -0.15, -0.3].map((z, i) => box(`osteoderm${i + 1}`, 'Bony back scute (osteoderm)', 'skin', [0.07, 0.45, z], [0.08, 0.04, 0.12], DARK, { mirror: true }));
const isos = [[0.08, 0.3, 0.9], [0.1, 0.27, 0.78], [0.12, 0.3, 0.68]].map((p, i) => sph(`iso${i + 1}`, 'Pressure-sensing dome (ISO)', 'nervous', p, 0.022, '#ffd43b', { mirror: true }));

const outer = [
  ell('body', 'Armoured body', 'skin', torso.pos, torso.size, SKIN),
  ell('belly', 'Belly scales', 'skin', [0, 0.22, 0.0], [0.44, 0.14, 0.8], BELLY),
  ...osteo,
  ell('head', 'Head', 'skin', [0, 0.3, 0.55], [0.32, 0.2, 0.3], SKIN),
  ell('snout', 'Long snout', 'skin', [0, 0.27, 0.82], [0.22, 0.13, 0.44], SKIN),
  sph('eye', 'Raised eye', 'skin', [0.09, 0.41, 0.6], 0.06, '#c9a227', { mirror: true }),
  sph('nostril', 'Raised nostril', 'skin', [0.025, 0.34, 1.0], 0.03, DARK, { mirror: true }),
  cone('tooth', 'Fourth lower tooth (visible when the mouth is shut)', 'skin', [0.105, 0.27, 0.84], 0.014, 0.06, '#fffbe8', { mirror: true }),
  ...limb('front-leg', 'Front leg', front, 0.05, SKIN, { radii: [0.055, 0.045], boneNames: ['Humerus', 'Radius and ulna'] }),
  ...limb('hind-leg', 'Hind leg', hind, 0.06, SKIN, { radii: [0.07, 0.05], boneNames: ['Femur', 'Tibia and fibula'] }),
  ell('foot', 'Clawed foot', 'skin', [0.34, 0.025, 0.43], [0.1, 0.04, 0.12], DARK, { mirror: true }),
  ell('hind-foot', 'Webbed hind foot', 'skin', [0.36, 0.025, -0.33], [0.12, 0.04, 0.15], DARK, { mirror: true }),
  tube('tail', 'Muscular tail', 'skin', [[0, 0.3, -0.4], [0, 0.29, -0.6], [0.03, 0.25, -0.78]], 0.12, SKIN),
  tube('tail-tip', 'Tail tip (swimming paddle)', 'skin', [[0.03, 0.25, -0.78], [0.08, 0.2, -0.95], [0.16, 0.15, -1.08]], 0.065, SKIN),
];

const I = tetraInternals(torso, {
  head: { pos: [0, 0.3, 0.6], size: [0.3, 0.18, 0.4] }, brain: { pos: [0, 0.34, 0.54], size: [0.06, 0.05, 0.09] },
  neck: [[0, 0.32, 0.4], [0, 0.32, 0.46]], neckVentral: [0, -1, 0], neckR: 0.1,
  mouth: [0, 0.27, 0.95], airway: [0, 0.33, 0.98], tail: [[0, 0.32, -0.55], [0.03, 0.26, -0.8], [0.12, 0.17, -1.04]],
  chambers: 4, diaphragm: false, bladder: false,
});
const extra = [
  tube('left-aorta', 'Left aorta (from the right ventricle)', 'circulatory', [inB(torso, -0.05, -0.32, 0.55), inB(torso, -0.15, 0.1, 0.62), inB(torso, -0.08, 0.4, 0.4), inB(torso, -0.05, 0.38, 0.0), inB(torso, -0.05, 0.1, -0.2)], 0.012, '#a63d5d', 'arterial'),
  sph('panizza', 'Foramen of Panizza (link between the aortas)', 'circulatory', inB(torso, 0, -0.18, 0.6), 0.025, '#ffd43b'),
  ell('diaphragmaticus', 'Diaphragmaticus muscle ("liver piston")', 'muscular', inB(torso, 0, -0.35, -0.3), [0.2, 0.05, 0.5], COL.muscle),
  ell('palatal-valve', 'Palatal valve (seals throat underwater)', 'respiratory', [0, 0.28, 0.46], [0.12, 0.08, 0.03], '#f29cb0'),
  ...isos,
  sph('gastroliths', 'Stones in the stomach (gastroliths)', 'digestive', inB(torso, -0.3, 0.0, -0.02), 0.05, '#9e9e9e'),
  ell('jaw-muscle', 'Jaw-closing muscles', 'muscular', [0.1, 0.32, 0.5], [0.06, 0.1, 0.16], COL.muscle, { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'nile-crocodile', name: 'Nile crocodile', latin: 'Crocodylus niloticus', group: 'reptiles',
  blurb: 'A giant African ambush predator, up to about 5 m long, with a four-chambered heart and a crushing bite.',
  icon: '#5b6b3a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Armour and senses', layers: ['skin'], topic: 'ambush' },
    { id: 'circulatory', name: 'Four-chambered heart', layers: ['circulatory'], topic: 'heart' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'muscular', name: 'Muscles', layers: ['muscular'], topic: 'bite' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'nervous', name: 'Sensory domes', layers: ['nervous'], topic: 'isos' },
  ],
  topics: {
    ambush: T('Built for ambush',
      'Eyes, ears and nostrils sit in a line on top of the head, so a crocodile can lie almost completely hidden underwater while still seeing, hearing and breathing. It waits motionless near the bank, then lunges at animals that come to drink.',
      ['Nile crocodiles can grow to around 5 m and over 700 kg.', 'A see-through third eyelid protects the eye underwater.'],
      ['eye', 'nostril', 'head', 'snout'], ['armour', 'isos', 'bite']),
    armour: reptileScales(['body', 'belly', ...osteo.map((o) => o.id)], [],
      ['The bumps along the back contain bony plates (osteoderms) that act as armour and also help absorb heat from the sun.']),
    isos: T('Sensory domes', 'Tiny dark domes on the jaws, called integumentary sense organs, are more sensitive to touch than human fingertips. They let a crocodile feel the faintest ripple of prey in dark water and handle its eggs and babies gently.',
      ['Crocodiles have these domes all over the body; alligators only on the jaws.'],
      isos.map((s) => s.id)),
    bite: T('A crushing bite', 'Crocodilians have the strongest bite forces ever measured in living animals, produced by huge jaw-closing muscles. The muscles that open the jaw, however, are weak.',
      ['Large crocodiles can bite with forces over 16,000 newtons.', 'Crocodiles cannot chew; they swallow chunks whole or tear pieces off with a "death roll".'],
      ['jaw-muscle', 'tooth', 'skull']),
    heart: T('A four-chambered heart with a twist',
      'Crocodilians are the only reptiles with a fully divided, four-chambered heart, like birds and mammals. But they also have two aortas, one leaving each ventricle, joined by a small hole called the foramen of Panizza. During a dive, a cog-like valve can send oxygen-poor blood back into the body instead of to the lungs.',
      ['This shunt may help a crocodile stay underwater for an hour or more when resting.', 'The left aorta also sends blood rich in carbon dioxide to the stomach, which may help produce very strong stomach acid.'],
      [...ids.heart, ...ids.vessels, 'left-aorta', 'panizza'], ['shunt']),
    shunt: T('Bypassing the lungs', 'When the crocodile breathes, both ventricles pump separately like in a mammal. When it holds its breath, pressure in the lung circuit rises, the special valve closes and blood flows through the left aorta into the body, skipping the lungs.',
      ['Birds, crocodilians\' closest living relatives, also have a four-chambered heart but no such shunt.'],
      ['left-aorta', 'panizza', 'heart-ventricles']),
    breathing: T('Breathing with a liver piston', 'Crocodiles breathe with rib muscles and also with a special muscle, the diaphragmaticus, that pulls the liver backward like a piston to draw air into the lungs. A fleshy palatal valve at the back of the mouth lets them open their jaws underwater without flooding the airway.',
      ['Air flows in one direction through parts of the crocodilian lung, like in birds.', 'Shifting the lungs forward or back also lets them adjust how they float.'],
      [...ids.lungs, ...ids.airway, 'diaphragmaticus', 'palatal-valve']),
    digestion: T('Digestion', 'Crocodiles eat fish, birds and large mammals such as antelope and zebra. Their stomach acid is among the strongest of any vertebrate, dissolving bones, and they swallow stones (gastroliths) that may help grind food or act as ballast.',
      ['A large crocodile can survive many months without eating.', 'Crocodiles have no urinary bladder.'],
      [...ids.digestive, 'gastroliths']),
    skeleton: T('Skeleton', 'Crocodiles can sprawl like lizards or lift their bodies high off the ground in a "high walk" with legs held more upright.',
      ['On land they can briefly gallop; in water the tail does nearly all the swimming.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones]),
  },
  rootTopics: ['ambush', 'heart', 'breathing', 'digestion', 'skeleton'],
};
