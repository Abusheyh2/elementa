// Komodo dragon (Varanus komodoensis), walking. Stands on y = 0, ~2 units long.
import { COL, ell, sph, seg, tube, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { reptileHeart3, reptileScales } from './lib/topics.js';

const SKIN = '#6e6a55', DARK = '#4f4b3b';
const torso = { pos: [0, 0.32, 0.02], size: [0.48, 0.3, 0.74] };
const head = { pos: [0, 0.34, 0.64], size: [0.22, 0.16, 0.3] };
const front = [[0.19, 0.28, 0.3], [0.32, 0.2, 0.36], [0.31, 0.03, 0.42]];
const hind = [[0.19, 0.29, -0.28], [0.34, 0.22, -0.24], [0.33, 0.03, -0.32]];

const outer = [
  ell('body', 'Bead-like scales', 'skin', torso.pos, torso.size, SKIN),
  seg('neck', 'Long neck', 'skin', 'capsule', [0, 0.33, 0.32], [0, 0.35, 0.56], 0.11, SKIN),
  ell('head', 'Head', 'skin', head.pos, head.size, SKIN),
  ell('snout', 'Snout', 'skin', [0, 0.32, 0.8], [0.15, 0.11, 0.18], SKIN),
  ell('jowls', 'Throat (gular pouch)', 'skin', [0, 0.27, 0.55], [0.18, 0.1, 0.22], '#7d7862'),
  sph('eye', 'Eye', 'skin', [0.09, 0.38, 0.7], 0.035, '#2a1a0a', { mirror: true }),
  seg('tongue-out', 'Forked yellow tongue', 'skin', 'cylinder', [0, 0.3, 0.87], [0, 0.29, 0.98], 0.012, '#f2c94c'),
  seg('tongue-tip', 'Tongue fork', 'skin', 'cone', [0, 0.29, 0.98], [0.035, 0.28, 1.05], 0.01, '#f2c94c', { mirror: true }),
  ...limb('front-leg', 'Front leg', front, 0.055, SKIN, { radii: [0.06, 0.05], boneNames: ['Humerus', 'Forearm bones'] }),
  ...limb('hind-leg', 'Hind leg', hind, 0.065, SKIN, { radii: [0.07, 0.055], boneNames: ['Femur', 'Shin bones'] }),
  seg('claws', 'Curved claws', 'skin', 'cone', [0.31, 0.03, 0.43], [0.32, 0.01, 0.51], 0.035, '#2b2620', { mirror: true }),
  seg('hind-claws', 'Hind claws', 'skin', 'cone', [0.33, 0.03, -0.31], [0.35, 0.01, -0.23], 0.04, '#2b2620', { mirror: true }),
  tube('tail', 'Muscular tail', 'skin', [[0, 0.33, -0.3], [0, 0.29, -0.55], [0.05, 0.22, -0.78]], 0.1, SKIN),
  tube('tail-tip', 'Tail tip', 'skin', [[0.05, 0.22, -0.78], [0.12, 0.14, -0.95], [0.2, 0.08, -1.08]], 0.05, DARK),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 0.38, 0.6], size: [0.05, 0.04, 0.08] },
  neck: [[0, 0.33, 0.36], [0, 0.34, 0.46], [0, 0.35, 0.54]], neckVentral: [0, -1, 0], neckR: 0.1,
  mouth: [0, 0.3, 0.86], tail: [[0, 0.33, -0.4], [0.03, 0.25, -0.75], [0.15, 0.11, -1.02]],
  chambers: 3, diaphragm: false, bladder: false, heartScale: 1.1,
});
const extra = [
  ell('venom-gland', 'Venom gland (lower jaw)', 'digestive', [0.07, 0.28, 0.72], [0.04, 0.035, 0.12], COL.venom, { mirror: true }),
  seg('teeth', 'Serrated, shark-like teeth', 'skeleton', 'cylinder', [0, 0.29, 0.62], [0, 0.29, 0.84], 0.055, '#fffbe8'),
  ell('vomeronasal', 'Jacobson\'s organ', 'nervous', [0, 0.31, 0.8], [0.04, 0.02, 0.05], '#ffd43b'),
  ell('osteoderms', 'Bony chain-mail (osteoderms) in the skin', 'other', torso.pos, [0.46, 0.28, 0.7], '#cdbf9a', { opacity: 0.35 }),
  ell('gular-muscle', 'Throat pump muscles', 'muscular', [0, 0.27, 0.5], [0.14, 0.06, 0.16], COL.muscle),
  ell('eggs', 'Eggs (can develop without a father)', 'reproductive', [0.08, 0.27, -0.15], [0.12, 0.1, 0.2], '#f5f0e0', { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'komodo-dragon', name: 'Komodo dragon', latin: 'Varanus komodoensis', group: 'reptiles',
  blurb: 'The largest living lizard, up to about 3 m long, an Indonesian predator with a venomous bite.',
  icon: '#6e6a55',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Scales and armour', layers: ['skin', 'other'], topic: 'giant' },
    { id: 'digestive', name: 'Venom and feeding', layers: ['digestive'], topic: 'venom' },
    { id: 'nervous', name: 'Smell', layers: ['nervous'], topic: 'smell' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton and teeth', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'reproductive', name: 'Virgin births', layers: ['reproductive'], topic: 'parthenogenesis' },
  ],
  topics: {
    giant: T('The largest lizard',
      'Komodo dragons live on only a few Indonesian islands, including Komodo, Rinca and Flores. Large males can reach about 3 m and 70 kg or more. They are top predators, ambushing deer, pigs and water buffalo.',
      ['Young Komodos live in trees for their first years to avoid being eaten by adults.', 'They can run in short bursts at up to about 20 km/h.'],
      ['body', 'head', 'tail', 'tail-tip'], ['armour']),
    armour: reptileScales(['body', 'osteoderms'], [],
      ['Under the scales, Komodos have tiny bones called osteoderms that form a kind of chain mail.']),
    venom: T('A venomous bite',
      'Komodo dragons have serrated teeth that slice deep wounds, and glands in the lower jaw that release venom into them. The venom stops blood from clotting and lowers blood pressure, so the prey weakens from blood loss and shock, and the dragon can follow it until it collapses.',
      ['It was long thought that dirty bacteria in the mouth killed prey; venom is now known to play the major role.', 'The teeth are often coated in the dragon\'s own blood from its gums.'],
      ['venom-gland', 'teeth'], ['feeding']),
    feeding: T('Huge meals', 'A Komodo can eat up to about 80% of its body weight in one meal, swallowing big chunks with a flexible skull and expanding stomach. Later it coughs up a pellet of hair, horns and teeth.',
      ['After a big meal it may not eat again for weeks.', 'Komodos also eat carrion (dead animals).'],
      [...ids.digestive]),
    smell: T('Smelling with the tongue', 'Like snakes, Komodos flick their forked tongue to collect scent molecules and pass them to Jacobson\'s organ in the roof of the mouth. They can detect a carcass from several kilometres away when the wind is right.',
      ['The forked tip lets them sense which direction a smell is coming from.'],
      ['tongue-out', 'tongue-tip', 'vomeronasal', 'brain']),
    breathing: T('Breathing while running', 'Most lizards cannot breathe properly while running, because the same muscles bend the body and expand the chest. Monitor lizards solve this with a throat pump: muscles in the throat push extra air into the lungs.',
      ['In other monitor lizards, air has been shown to flow one way through parts of the lungs, a little like in birds.'],
      [...ids.lungs, ...ids.airway, 'gular-muscle', 'jowls']),
    heart: reptileHeart3([...ids.heart, ...ids.vessels], [],
      ['In monitor lizards, ridges in the ventricle separate the blood so well that body blood pressure is much higher than lung blood pressure, a bit like in mammals.']),
    skeleton: T('Skeleton', 'Komodos have strong, sprawling legs with long curved claws for digging burrows and tearing prey, and a powerful tail used for balance and defence.',
      ['The skull is light but very resistant to the forces of pulling back on prey.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones, 'teeth']),
    parthenogenesis: T('Virgin births', 'Female Komodo dragons kept alone in zoos have laid eggs that hatched without any male, a process called parthenogenesis. All of these babies were male, because of the way sex chromosomes work in lizards.',
      ['This may let a single female start a new population on an empty island.', 'Komodo nests are often dug into the mounds of megapode birds.'],
      ['eggs']),
  },
  rootTopics: ['giant', 'venom', 'smell', 'breathing', 'heart', 'skeleton', 'parthenogenesis'],
};
