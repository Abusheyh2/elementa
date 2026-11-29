// Atlantic blue crab. Real carapace up to ~23 cm wide; model ~2 units across.
import { ell, sph, cone, tube, T, PI } from './_kit.js';

const M = { mirror: true };
const SHELL = '#5e7d66'; const BLUE = '#3d7cc9';
const walk = [0.15, 0.0, -0.15].map((z, i) => tube(`walking-leg-${i + 1}`, 'Walking leg', 'skin',
  [[0.45, 0.33, z], [0.72, 0.45, z - 0.04], [0.9, 0.22, z - 0.1], [0.97, 0.0, z - 0.14]], 0.03, '#6f8f78', M));
const parts = [
  ell('carapace', 'Carapace (shell)', 'skin', [0, 0.4, 0], [1.4, 0.32, 0.75], SHELL),
  cone('lateral-spine', 'Lateral spine', 'skin', [0.82, 0.42, 0.05], 0.05, 0.28, SHELL, { mirror: true, rot: [0, 0, -PI / 2] }),
  tube('eyestalk', 'Eyestalk', 'skin', [[0.12, 0.48, 0.32], [0.15, 0.58, 0.4]], 0.02, SHELL, M),
  sph('eye', 'Compound eye on a stalk', 'nervous', [0.15, 0.6, 0.41], 0.06, '#1c1c1c', M),
  tube('antenna', 'Antenna', 'skin', [[0.05, 0.48, 0.36], [0.08, 0.56, 0.5]], 0.006, '#4d6b55', M),
  tube('cheliped', 'Cheliped (claw arm)', 'skin', [[0.3, 0.35, 0.3], [0.55, 0.38, 0.45], [0.48, 0.38, 0.7]], 0.05, BLUE, M),
  ell('claw', 'Claw (palm)', 'skin', [0.42, 0.38, 0.8], [0.14, 0.12, 0.3], BLUE, { mirror: true, rot: [0, 0.5, 0] }),
  cone('claw-finger-fixed', 'Fixed finger', 'skin', [0.36, 0.34, 0.97], 0.03, 0.18, '#f2f2f2', { mirror: true, rot: [PI / 2, 0, 0] }),
  cone('claw-finger-movable', 'Movable finger (dactyl)', 'skin', [0.36, 0.41, 0.97], 0.03, 0.18, '#f2f2f2', { mirror: true, rot: [PI / 2, 0, 0] }),
  ...walk,
  tube('swimming-leg', 'Swimming leg', 'skin', [[0.4, 0.35, -0.25], [0.65, 0.4, -0.4], [0.75, 0.38, -0.5]], 0.03, '#6f8f78', M),
  ell('paddle', 'Swimming paddle', 'skin', [0.8, 0.38, -0.55], [0.2, 0.02, 0.14], '#7aa0c8', { mirror: true, rot: [0, 0.6, 0] }),
  ell('apron', 'Apron (folded abdomen)', 'reproductive', [0, 0.24, -0.05], [0.3, 0.04, 0.45], '#e8e3d0'),
  // ---- inside
  ell('heart', 'Heart', 'circulatory', [0, 0.47, -0.15], [0.16, 0.08, 0.12], '#c9a0c9'),
  tube('artery', 'Anterior artery', 'circulatory', [[0, 0.48, -0.1], [0, 0.48, 0.1], [0, 0.46, 0.3]], 0.015, '#7aa6d9', { flow: 'arterial' }),
  tube('lateral-artery', 'Artery to the legs', 'circulatory', [[0.05, 0.47, -0.15], [0.3, 0.42, -0.05], [0.5, 0.36, 0.05]], 0.012, '#7aa6d9', { mirror: true, flow: 'arterial' }),
  ell('gill', 'Gills (in the gill chamber)', 'respiratory', [0.35, 0.4, 0.0], [0.3, 0.12, 0.4], '#d9c9b0', { mirror: true, rot: [0, 0.3, 0] }),
  ell('stomach', 'Stomach with gastric mill (teeth)', 'digestive', [0, 0.45, 0.2], [0.16, 0.12, 0.14], '#e8a07c'),
  ell('hepatopancreas', 'Hepatopancreas (“mustard”)', 'digestive', [0.22, 0.44, 0.08], [0.28, 0.1, 0.32], '#d4a62a', M),
  tube('intestine', 'Intestine', 'digestive', [[0, 0.44, 0.15], [0, 0.43, -0.1], [0, 0.32, -0.25]], 0.015, '#d9a066', { flow: 'food' }),
  sph('brain', 'Brain', 'nervous', [0, 0.42, 0.33], 0.06, '#f4d35e'),
  tube('connective', 'Nerve connective', 'nervous', [[0, 0.42, 0.33], [0, 0.32, 0.15], [0, 0.3, 0.0]], 0.01, '#ffd43b', { flow: 'neural' }),
  ell('ganglion', 'Thoracic ganglion mass', 'nervous', [0, 0.3, 0.0], [0.15, 0.04, 0.15], '#ffd43b'),
  sph('green-gland', 'Green gland (antennal kidney)', 'urinary', [0.07, 0.42, 0.3], 0.05, '#7fb069', M),
  ell('gonad', 'Gonad', 'reproductive', [0.15, 0.47, -0.05], [0.12, 0.05, 0.2], '#f7b267', M),
  ell('claw-muscle', 'Claw closer muscle', 'muscular', [0.42, 0.38, 0.8], [0.09, 0.08, 0.2], '#e7b4a8', { mirror: true, rot: [0, 0.5, 0] }),
];

export default {
  id: 'blue-crab', name: 'Blue crab', latin: 'Callinectes sapidus', group: 'invertebrates',
  blurb: 'A swimming crab of Atlantic coasts (shell up to ~23 cm wide) with bright blue claws and paddle-shaped back legs.',
  icon: '#3d7cc9',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Exoskeleton and limbs', layers: ['skin', 'muscular'], topic: 'molting' },
    { id: 'respiratory', name: 'Gills and blood', layers: ['respiratory', 'circulatory'], topic: 'gills' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive', 'urinary'], topic: 'digestion' },
    { id: 'nervous', name: 'Nerves and eyes', layers: ['nervous'], topic: 'senses' },
    { id: 'reproductive', name: 'Reproduction', layers: ['reproductive'], topic: 'life-cycle' },
  ],
  topics: {
    molting: T('Armour that must be shed', 'A crab’s exoskeleton of chitin hardened with calcium carbonate cannot grow. To get bigger the crab molts: it grows a soft new shell underneath, splits the old one open at the back and backs out, then swells with water before the new shell hardens.',
      ['Blue crabs molt about 20 times in their lives.', 'Freshly molted “soft-shell crabs” are eaten whole in some places.', 'Hardening takes a few days; the crab hides while it is soft.'],
      ['carapace', 'lateral-spine'], ['claws', 'swimming']),
    claws: T('Claws', 'The first pair of legs are chelipeds ending in strong claws, used for feeding, fighting and defence. A big closer muscle inside the claw snaps the movable finger against the fixed one. Mature females have red-tipped claws.',
      ['Crabs can drop a trapped limb (autotomy) and regrow it over several molts.', 'Callinectes sapidus means “savoury beautiful swimmer”.'],
      ['cheliped', 'claw', 'claw-finger-fixed', 'claw-finger-movable', 'claw-muscle']),
    swimming: T('Swimming crab', 'The last pair of legs are flattened into paddles that scull like propellers, letting blue crabs swim fast — sideways, forwards or even backwards. The other three pairs are for walking.',
      ['Blue crabs can migrate hundreds of kilometres in estuaries.', 'Crabs walk sideways because their leg joints bend that way most easily.'],
      ['swimming-leg', 'paddle', 'walking-leg-1', 'walking-leg-2', 'walking-leg-3']),
    gills: T('Gills and blue blood', 'Feathery gills sit in chambers under the sides of the shell; a paddle near the mouth beats to pull water over them. The hemolymph carries oxygen with copper-based hemocyanin, giving it a bluish tint. Crabs have an open circulation with a heart in the back.',
      ['Crabs can survive a while out of water if their gills stay moist.', 'Green glands near the antennae act as kidneys.'],
      ['gill', 'heart', 'artery', 'lateral-artery', 'green-gland']),
    digestion: T('Teeth in the stomach', 'Crabs tear food with claws and mouthparts, then grind it in a gastric mill — a set of hard teeth inside the stomach. The hepatopancreas (the yellow “mustard”) makes digestive enzymes and stores fat.',
      ['Blue crabs eat clams, fish, plants and even other crabs.', 'The gastric mill is driven by muscles attached to the stomach wall.'],
      ['stomach', 'hepatopancreas', 'intestine']),
    senses: T('Eyes and nerves', 'Compound eyes on movable stalks give a wide view and can fold into sockets for protection. The nervous system is a brain plus a fused ganglion mass in the thorax that controls the legs.',
      ['Crabs can detect polarised light.', 'Sensory hairs on legs and mouthparts taste and smell.'],
      ['eye', 'eyestalk', 'antenna', 'brain', 'connective', 'ganglion']),
    'life-cycle': T('Life cycle', 'Females mate once, right after their final molt, and store sperm to fertilise several broods. Each brood is a spongy mass of up to millions of eggs carried under the apron. Larvae (zoeae) drift as plankton for weeks before becoming tiny crabs.',
      ['Males have a narrow T-shaped apron; mature females have a wide rounded one.', 'Females move to salty water near the ocean to release larvae.'],
      ['apron', 'gonad']),
  },
  rootTopics: ['molting', 'gills', 'digestion', 'senses', 'life-cycle'],
};
