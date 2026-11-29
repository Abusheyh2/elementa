// Common bottlenose dolphin (Tursiops truncatus), swimming. Horizontal, centered at y = 1, ~2 units long.
import { COL, ell, sph, seg, tube, fin, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalTraits } from './lib/topics.js';

const GREY = '#7d8b96', LIGHT = '#d9dfe3';
const torso = { pos: [0, 1, -0.02], size: [0.42, 0.42, 1.36] };
const head = { pos: [0, 1.03, 0.62], size: [0.3, 0.3, 0.4] };

const outer = [
  ell('body', 'Smooth grey skin', 'skin', torso.pos, torso.size, GREY),
  ell('belly', 'Pale belly', 'skin', [0, 0.93, 0.05], [0.36, 0.28, 1.15], LIGHT),
  ell('melon', 'Melon (rounded forehead)', 'skin', [0, 1.06, 0.68], [0.28, 0.27, 0.34], GREY),
  seg('rostrum', 'Beak (rostrum)', 'skin', 'capsule', [0, 0.97, 0.78], [0, 0.95, 1.0], 0.05, '#8e9ba5'),
  ell('mouth-line', 'Mouth line ("smile")', 'skin', [0, 0.955, 0.86], [0.1, 0.012, 0.18], '#4d5862'),
  ell('blowhole', 'Blowhole (nostril on top of the head)', 'skin', [0, 1.19, 0.5], [0.06, 0.02, 0.03], '#2b3238'),
  sph('eye', 'Eye', 'skin', [0.14, 1.02, 0.66], 0.03, '#141414', { mirror: true }),
  fin('dorsal-fin', 'Dorsal fin', 'skin', [0, 1.17, 0.02], [0, 1.42, -0.2], 0.2, 0.035, GREY),
  fin('flipper', 'Flipper (bones of a hand inside)', 'skin', [0.15, 0.9, 0.42], [0.4, 0.78, 0.24], 0.13, 0.03, GREY, { mirror: true }),
  ell('peduncle', 'Tail stock', 'skin', [0, 1.0, -0.74], [0.13, 0.2, 0.42], GREY),
  fin('fluke', 'Tail fluke (horizontal)', 'skin', [0.02, 1.0, -0.9], [0.32, 1.0, -1.04], 0.15, 0.025, GREY, { mirror: true }),
  ell('blubber', 'Blubber', 'other', torso.pos, [0.39, 0.39, 1.3], COL.fat, { opacity: 0.35 }),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.06, 0.55], size: [0.2, 0.16, 0.16] },
  neck: [[0, 1.03, 0.46], [0, 1.03, 0.5]], neckVentral: [0, -1, 0], neckR: 0.18,
  mouth: [0, 0.96, 0.82], tracheaPts: [[0, 1.18, 0.5], [0, 1.1, 0.48], [0, 1.02, 0.46], [0, 1.0, 0.36], [0, 1.02, 0.25]],
  tail: [[0, 1.02, -0.72], [0, 1.0, -0.92]], chambers: 4, diaphragm: true, lungScale: 1.1,
});
const extra = [
  ell('melon-fat', 'Melon (acoustic fat lens)', 'nervous', [0, 1.06, 0.74], [0.18, 0.15, 0.22], '#ffd27f', { opacity: 0.85 }),
  ell('phonic-lips', 'Phonic lips (click makers)', 'nervous', [0, 1.13, 0.53], [0.08, 0.04, 0.04], '#ff6b6b'),
  ell('jaw-fat', 'Lower-jaw fat (sound receiver)', 'nervous', [0.06, 0.95, 0.72], [0.04, 0.04, 0.26], '#ffe066', { mirror: true }),
  ell('ear-bone', 'Ear bones (isolated from the skull)', 'nervous', [0.08, 1.0, 0.54], [0.04, 0.04, 0.05], '#ff9f1c', { mirror: true }),
  seg('flipper-bones', 'Hand bones inside the flipper', 'skeleton', 'cylinder', [0.14, 0.92, 0.4], [0.36, 0.8, 0.26], 0.012, COL.bone, { mirror: true }),
  ell('fluke-muscle', 'Tail muscles (power stroke)', 'muscular', [0, 1.06, -0.45], [0.2, 0.18, 0.6], COL.muscle),
  ell('forestomach', 'Forestomach (first of 3 chambers)', 'digestive', [-0.1, 0.98, 0.08], [0.1, 0.12, 0.12], COL.stomach),
  tube('fluke-vessels', 'Heat-exchanging vessels in the fluke', 'circulatory', [[0, 1.0, -0.8], [0.15, 1.0, -0.95], [0.28, 1.0, -1.03]], 0.01, COL.artery, 'arterial', { mirror: true }),
];
const ids = I.ids;

export default {
  id: 'bottlenose-dolphin', name: 'Bottlenose dolphin', latin: 'Tursiops truncatus', group: 'mammals',
  blurb: 'An intelligent, social ocean mammal that breathes through a blowhole and "sees" with sound.',
  icon: '#7d8b96',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Streamlined body', layers: ['skin', 'other'], topic: 'mammal' },
    { id: 'nervous', name: 'Echolocation and brain', layers: ['nervous'], topic: 'echolocation' },
    { id: 'respiratory', name: 'Blowhole and lungs', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and diving', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Swimming muscles', layers: ['muscular'], topic: 'swimming' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
  ],
  topics: {
    mammal: mammalTraits(['body', 'belly', 'blubber'], ['swimming', 'blubber'],
      ['Dolphins evolved from land-living hoofed mammals about 50 million years ago; their closest living relatives are hippos.', 'Newborn dolphins have a few whiskers on the beak that soon fall out.']),
    swimming: T('Swimming with the tail', 'Dolphins swim by beating their horizontal tail flukes up and down, powered by huge muscles along the back and belly, unlike fish, which sweep their tails from side to side. The smooth skin and torpedo shape reduce drag.',
      ['Bottlenose dolphins cruise at about 5–11 km/h and can sprint over 30 km/h.', 'The outer skin layer is replaced every few hours to stay smooth.'],
      ['fluke', 'peduncle', 'fluke-muscle', 'dorsal-fin', 'flipper']),
    blubber: T('Blubber', 'A thick layer of fatty blubber under the skin keeps the dolphin warm in water, which draws heat away about 25 times faster than air. It also stores energy and smooths the body shape.',
      ['Blood vessels in the fins and flukes can dump heat when the dolphin is too warm.'],
      ['blubber', 'fluke-vessels']),
    echolocation: T('Echolocation',
      'Dolphins make rapid clicks by pushing air past the phonic lips below the blowhole. The fatty melon in the forehead focuses the clicks into a beam, and returning echoes are picked up by fat-filled channels in the lower jaw that conduct sound to the ears. From the echoes a dolphin learns the size, shape, distance and even internal structure of objects.',
      ['Clicks can exceed 100 kHz, far above human hearing.', 'A bottlenose dolphin can detect a small ball about 100 m away.', 'They can tell objects apart by what they are made of.'],
      ['melon-fat', 'phonic-lips', 'jaw-fat', 'ear-bone', 'brain'], ['jaw-hearing', 'brain'], 'vert-echolocation'),
    'jaw-hearing': T('Hearing through the jaw', 'Dolphins have no outer ears, only tiny pinholes. Instead, sound passes through a thin part of the lower jaw filled with special fat to the ear bones, which are cushioned in foam-filled spaces so the two ears can work separately and detect direction.',
      ['The same fats are found in the melon; they conduct sound much like water does.'],
      ['jaw-fat', 'ear-bone']),
    brain: T('A large brain and half-asleep sleep', 'Bottlenose dolphins have a large, highly folded brain and live in complex societies. Each dolphin develops its own signature whistle that works like a name. To keep breathing, a dolphin sleeps with one half of its brain at a time.',
      ['Dolphins can recognise themselves in a mirror.', 'One eye stays open during unihemispheric sleep, watching for danger.'],
      ['brain', 'spinal-cord']),
    breathing: T('Blowhole breathing',
      'A dolphin\'s nostril has moved to the top of its head, forming the blowhole, so it can breathe while barely breaking the surface. The windpipe is completely separate from the mouth, so dolphins can catch fish underwater without risk of water entering the lungs. Breathing is voluntary: a dolphin decides when to take each breath.',
      ['A dolphin replaces about 80–90% of the air in its lungs with each breath (humans: about 10–15%).', 'The blowhole is closed by a muscular flap when the dolphin dives.'],
      ['blowhole', ...ids.airway, ...ids.lungs, ...ids.diaphragm], ['diving']),
    diving: T('Diving', 'Before a dive the dolphin\'s heart slows down and blood is sent mainly to the brain and heart, while muscles rely on oxygen stored in myoglobin. The flexible ribcage lets the lungs collapse under pressure, which limits nitrogen entering the blood.',
      ['Bottlenose dolphins can dive to around 300 m.', 'Most dives last only a few minutes.'],
      [...ids.lungs, ...ids.heart, ...ids.ribs]),
    heart: mammalHeart4([...ids.heart, ...ids.vessels, 'fluke-vessels'], ['diving']),
    skeleton: T('A land skeleton reshaped', 'The flipper still contains the bones of an arm and five-fingered hand. The hind legs have almost disappeared, leaving only small pelvic bones floating in the muscle, and the neck vertebrae are short and partly fused, so a dolphin cannot turn its head much.',
      ['The tail flukes and dorsal fin contain no bones; they are stiffened by tough connective tissue.'],
      [...ids.skull, ...ids.spine, ...ids.ribs, ...ids.pelvis, 'flipper-bones']),
    digestion: T('Digestion', 'Dolphins swallow fish and squid whole, using their up to 100 cone-shaped teeth only to grip. The stomach has three chambers: a muscular forestomach that crushes food, a main stomach with digestive juices and a connecting chamber.',
      ['Dolphins get most of the water they need from their food.'],
      [...ids.digestive, 'forestomach']),
  },
  rootTopics: ['mammal', 'echolocation', 'breathing', 'heart', 'skeleton', 'digestion'],
};
