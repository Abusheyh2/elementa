// Green sea turtle (Chelonia mydas), swimming. Horizontal, centered at y = 1, ~2 units across the flippers.
import { COL, ell, sph, seg, fin, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { reptileHeart3, reptileScales } from './lib/topics.js';

const SHELL = '#6b5a3a', SCUTE = '#7d6a44', SKIN = '#7a6a45', PALE = '#e8d9a0';
const torso = { pos: [0, 0.98, 0], size: [0.84, 0.24, 1.08] };
const scutes = [
  ...[0.36, 0.18, 0, -0.18, -0.36].map((z, i) => ell(`vertebral${i + 1}`, 'Vertebral scute', 'skin', [0, 1.17 - Math.abs(z) * 0.12, z], [0.2, 0.03, 0.17], SCUTE)),
  ...[0.27, 0.09, -0.09, -0.27].map((z, i) => ell(`costal${i + 1}`, 'Costal scute', 'skin', [0.24, 1.14 - Math.abs(z) * 0.12, z], [0.22, 0.03, 0.17], SCUTE, { rot: [0, 0, -0.25], mirror: true })),
];
const scuteIds = scutes.map((s) => s.id);

const outer = [
  ell('carapace', 'Carapace (top shell)', 'skin', [0, 1.02, 0], [1.0, 0.32, 1.25], SHELL),
  ...scutes,
  ell('plastron', 'Plastron (bottom shell)', 'skin', [0, 0.9, 0], [0.84, 0.08, 1.1], PALE),
  ell('neck', 'Neck', 'skin', [0, 0.98, 0.62], [0.2, 0.16, 0.22], SKIN),
  ell('head', 'Head with large scales', 'skin', [0, 1.0, 0.78], [0.24, 0.2, 0.3], SKIN),
  seg('beak', 'Serrated beak (for seagrass)', 'skin', 'cone', [0, 0.97, 0.88], [0, 0.95, 0.96], 0.06, '#c9b27a'),
  sph('eye', 'Eye', 'skin', [0.1, 1.04, 0.84], 0.045, '#1b1b1b', { mirror: true }),
  fin('front-flipper', 'Front flipper (wing-like)', 'skin', [0.36, 0.95, 0.36], [0.98, 0.88, 0.12], 0.24, 0.04, SKIN, { mirror: true }),
  fin('rear-flipper', 'Rear flipper (rudder)', 'skin', [0.3, 0.94, -0.44], [0.52, 0.92, -0.68], 0.18, 0.035, SKIN, { mirror: true }),
  seg('tail', 'Short tail', 'skin', 'cone', [0, 0.95, -0.56], [0, 0.94, -0.72], 0.05, SKIN),
];

const I = tetraInternals(torso, {
  head: { pos: [0, 1.0, 0.78], size: [0.24, 0.2, 0.3] }, brain: { pos: [0, 1.03, 0.76], size: [0.06, 0.05, 0.09] },
  neck: [[0, 0.98, 0.56], [0, 0.99, 0.66]], neckVentral: [0, -1, 0], neckR: 0.08,
  mouth: [0, 0.97, 0.88], tail: [[0, 0.96, -0.58], [0, 0.95, -0.68]], chambers: 3, diaphragm: false, ribs: 0, lungScale: 1.1,
  spineName: 'Backbone (fused to the shell)',
});
const extra = [
  ell('carapace-bone', 'Shell bone (fused ribs and backbone)', 'skeleton', [0, 1.03, 0], [0.94, 0.26, 1.18], COL.bone, { opacity: 0.45 }),
  ell('plastron-bone', 'Plastron bone', 'skeleton', [0, 0.91, 0], [0.78, 0.05, 1.02], COL.bone, { opacity: 0.7 }),
  seg('flipper-bones', 'Long finger bones in the flipper', 'skeleton', 'cylinder', [0.36, 0.95, 0.34], [0.92, 0.88, 0.14], 0.015, COL.bone, { mirror: true }),
  ell('salt-gland', 'Salt gland (behind the eye)', 'urinary', [0.08, 1.03, 0.78], [0.05, 0.04, 0.07], '#7fd1b9', { mirror: true }),
  ell('esophageal-spines', 'Spiny esophagus lining', 'digestive', [0, 0.99, 0.5], [0.07, 0.07, 0.16], '#f0d0a0'),
  ell('swim-muscle', 'Flipper muscles', 'muscular', [0.25, 0.97, 0.3], [0.2, 0.12, 0.2], COL.muscle, { mirror: true }),
  sph('eggs', 'Eggs (nesting season)', 'reproductive', [0, 0.94, -0.3], 0.14, '#f5f0e0'),
];
const ids = I.ids;

export default {
  id: 'green-sea-turtle', name: 'Green sea turtle', latin: 'Chelonia mydas', group: 'reptiles',
  blurb: 'A large ocean turtle that grazes on seagrass and returns across oceans to nest on the beach where it hatched.',
  icon: '#6b5a3a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Shell and flippers', layers: ['skin'], topic: 'shell' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'shell-bone' },
    { id: 'respiratory', name: 'Breathing and diving', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Seagrass diet', layers: ['digestive'], topic: 'diet' },
    { id: 'urinary', name: 'Salt and water', layers: ['urinary'], topic: 'salt' },
    { id: 'nervous', name: 'Navigation', layers: ['nervous'], topic: 'navigation' },
    { id: 'reproductive', name: 'Nesting', layers: ['reproductive'], topic: 'nesting' },
  ],
  topics: {
    shell: T('The shell',
      'A turtle\'s shell is part of its skeleton, covered by horny plates called scutes. The domed carapace on top and the flat plastron below are joined at the sides. Sea turtles cannot pull their head or flippers inside the shell, but their flatter, streamlined shell glides easily through water.',
      ['Green turtles can reach over 1 m in shell length and weigh 150 kg or more.', 'They are named not for their shell but for the greenish colour of their body fat, which comes from their diet.'],
      ['carapace', 'plastron', ...scuteIds], ['scutes', 'shell-bone', 'flippers']),
    scutes: reptileScales(scuteIds, [], ['Each scute grows outward in layers.']),
    'shell-bone': T('Ribs that became a shell', 'Under the scutes lies bone. During development the ribs and backbone grow outward and fuse with bony plates in the skin to form the carapace, so a turtle\'s shoulder blades end up inside its ribcage, unlike any other animal.',
      ['A turtle cannot leave its shell; it is as much part of it as our ribs are of us.'],
      ['carapace-bone', 'plastron-bone', ...ids.spine, ...ids.skull, 'flipper-bones']),
    flippers: T('Flying through water', 'The long front flippers flap up and down like wings, "flying" the turtle through the water, while the rear flippers steer. Inside, the flipper contains the elongated bones of a hand.',
      ['Green turtles usually cruise slowly but can swim in bursts of over 30 km/h.'],
      ['front-flipper', 'rear-flipper', 'flipper-bones', 'swim-muscle']),
    breathing: T('Breathing and diving',
      'Turtles cannot expand their chest because the ribs are part of the shell. Instead, muscles around the limbs and body cavity squeeze and expand the space around the lungs. Green turtles come up to breathe every few minutes when active, but resting or sleeping turtles can stay underwater for hours.',
      ['Sea turtles have large lungs that also help control buoyancy.', 'A slower heart and cool water reduce how much oxygen they need.'],
      [...ids.lungs, ...ids.airway], []),
    heart: reptileHeart3([...ids.heart, ...ids.vessels], [], ['On long dives a turtle can slow its heartbeat to just a few beats per minute.']),
    diet: T('Seagrass grazers', 'Young green turtles eat jellyfish and other small animals, but adults are mostly vegetarian, grazing on seagrass and algae with their serrated beak. Their esophagus is lined with backward-pointing spines that let them swallow food while expelling seawater.',
      ['Grazing turtles keep seagrass meadows short and healthy, like lawn mowers.', 'Microbes in the gut help digest tough plant material.'],
      [...ids.digestive, 'beak', 'esophageal-spines']),
    salt: T('Crying salty tears', 'Sea turtles swallow a lot of salt with their food. A large salt gland behind each eye removes the extra salt and releases it as thick, salty "tears".',
      ['Nesting females on the beach often look as if they are crying.'],
      ['salt-gland', ...ids.kidneys]),
    navigation: T('Navigating the ocean', 'Green turtles migrate hundreds or thousands of kilometres between feeding areas and nesting beaches. They are thought to read Earth\'s magnetic field, using its strength and angle like a map.',
      ['Hatchlings may imprint on the magnetic signature of their birth beach.'],
      [...ids.brain, 'spinal-cord']),
    nesting: T('Nesting and temperature', 'Every few years, females return to nest on the beach where they hatched, laying around 100 eggs in a hole they dig in the sand. The temperature of the sand decides the hatchlings\' sex: warmer nests produce mostly females, cooler nests mostly males.',
      ['Warming climates are producing more female hatchlings on some beaches.', 'Hatchlings find the sea by heading toward the brighter horizon, so beach lights can lead them astray.'],
      ['eggs']),
  },
  rootTopics: ['shell', 'breathing', 'heart', 'diet', 'salt', 'navigation', 'nesting'],
};
