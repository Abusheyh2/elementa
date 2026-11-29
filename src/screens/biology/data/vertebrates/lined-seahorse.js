// Lined seahorse (Hippocampus erectus), adult male, upright. Centered near y = 1, ~2 units tall.
import { COL, ell, sph, seg, cone, tor, tube, fin, T } from './lib/kit.js';
import { heart } from './lib/bodies.js';
import { fishGills, fishSwimBladder } from './lib/topics.js';

const SKIN = '#e0a040', DARK = '#b8772a';
const tailA = [[0, 0.78, -0.03], [0, 0.55, -0.06], [0, 0.36, -0.02], [0, 0.22, 0.08]];
const tailB = [[0, 0.22, 0.08], [0, 0.18, 0.2], [0, 0.24, 0.3], [0, 0.34, 0.31], [0, 0.4, 0.24], [0, 0.37, 0.16], [0, 0.3, 0.17]];
const rings = [1.38, 1.26, 1.14, 1.02, 0.9].map((y, i) =>
  tor(`ring${i + 1}`, 'Bony plate ring', 'skin', [0, y, 0.01], 0.17 - Math.abs(y - 1.14) * 0.12, 0.015, DARK, { rot: [Math.PI / 2, 0, 0] }));
const ringIds = rings.map((r) => r.id);

const outer = [
  ell('trunk', 'Trunk with bony plates', 'skin', [0, 1.14, 0], [0.34, 0.68, 0.38], SKIN),
  ell('belly', 'Brood pouch (male)', 'skin', [0, 0.9, 0.08], [0.3, 0.38, 0.34], '#e9b45e'),
  ...rings,
  ell('neck', 'Neck', 'skin', [0, 1.55, -0.01], [0.22, 0.26, 0.24], SKIN, { rot: [-0.2, 0, 0] }),
  ell('head', 'Head (bent at a right angle)', 'skin', [0, 1.75, 0.08], [0.22, 0.24, 0.32], SKIN),
  seg('snout', 'Tube snout', 'skin', 'cylinder', [0, 1.74, 0.22], [0, 1.7, 0.56], 0.045, SKIN),
  cone('coronet', 'Coronet (crown)', 'skin', [0, 1.9, 0.04], 0.05, 0.12, DARK),
  sph('eye', 'Independently moving eye', 'skin', [0.1, 1.78, 0.16], 0.065, '#2a1a0a', { mirror: true }),
  tube('tail', 'Tail (square, armoured)', 'skin', tailA, 0.07, SKIN),
  tube('tail-curl', 'Prehensile tail tip', 'skin', tailB, 0.045, SKIN),
  fin('dorsal-fin', 'Dorsal fin (main propeller)', 'skin', [0, 1.2, -0.19], [0, 0.95, -0.22], 0.16, 0.02, '#f3d29a', { opacity: 0.8 }),
  fin('pectoral-fin', 'Pectoral fin (steering)', 'skin', [0.11, 1.56, -0.03], [0.2, 1.62, -0.09], 0.09, 0.015, '#f3d29a', { mirror: true, opacity: 0.8 }),
];

const H = heart([0, 1.4, 0.07], 0.07, 2, 0, { bulbusName: 'Bulbus arteriosus' });
const internal = [
  ell('skull', 'Skull', 'skeleton', [0, 1.75, 0.07], [0.17, 0.19, 0.24], COL.bone),
  seg('snout-bones', 'Snout bones', 'skeleton', 'cylinder', [0, 1.74, 0.22], [0, 1.7, 0.54], 0.02, COL.bone),
  tube('spine', 'Backbone', 'skeleton', [[0, 1.66, -0.02], [0, 1.45, -0.07], [0, 1.15, -0.1], [0, 0.85, -0.08], ...tailA.slice(1), ...tailB.slice(1, 5)], 0.022, COL.bone),
  ell('gills', 'Tufted gills', 'respiratory', [0.07, 1.6, 0.03], [0.06, 0.12, 0.08], COL.gill, { mirror: true }),
  ...H.parts,
  tube('ventral-aorta', 'Ventral aorta (to gills)', 'circulatory', [[0, 1.42, 0.11], [0, 1.52, 0.08], [0, 1.6, 0.04]], 0.012, COL.vein, 'venous'),
  tube('dorsal-aorta', 'Dorsal aorta (to body)', 'circulatory', [[0, 1.62, 0.0], [0, 1.45, -0.04], [0, 1.1, -0.06], [0, 0.8, -0.05]], 0.012, COL.artery, 'arterial'),
  ell('swim-bladder', 'Swim bladder', 'organs', [0, 1.25, -0.06], [0.12, 0.28, 0.1], COL.swim, { opacity: 0.6 }),
  tube('esophagus', 'Esophagus', 'digestive', [[0, 1.7, 0.55], [0, 1.72, 0.3], [0, 1.62, 0.08], [0, 1.45, 0.02]], 0.014, COL.stomach, 'food'),
  tube('intestine', 'Intestine (no stomach)', 'digestive', [[0, 1.45, 0.02], [0.06, 1.3, 0.05], [-0.06, 1.18, 0.06], [0.06, 1.06, 0.03], [0, 0.96, -0.03], [0, 0.82, -0.06]], 0.018, COL.gut, 'food'),
  ell('liver', 'Liver', 'digestive', [0, 1.33, 0.04], [0.16, 0.1, 0.12], COL.liver),
  ell('kidney', 'Kidney', 'urinary', [0, 1.18, -0.11], [0.05, 0.3, 0.05], COL.kidney),
  ell('brain', 'Brain', 'nervous', [0, 1.78, 0.04], [0.08, 0.07, 0.1], COL.brain),
  tube('spinal-cord', 'Spinal cord', 'nervous', [[0, 1.78, 0.04], [0, 1.64, -0.03], [0, 1.44, -0.08], [0, 1.15, -0.11], [0, 0.85, -0.09], [0, 0.6, -0.07]], 0.01, COL.cord, 'neural'),
  ell('pouch', 'Brood pouch with embryos', 'reproductive', [0, 0.9, 0.1], [0.24, 0.3, 0.26], '#f7c98a', { opacity: 0.7 }),
  ell('embryos', 'Developing young', 'reproductive', [0, 0.9, 0.12], [0.16, 0.2, 0.16], '#ffe8a8'),
  ell('testis', 'Testis', 'reproductive', [0, 1.05, -0.02], [0.06, 0.12, 0.06], COL.ovary),
];

export default {
  id: 'lined-seahorse', name: 'Lined seahorse', latin: 'Hippocampus erectus', group: 'fish',
  blurb: 'An upright, armoured fish with a horse-like head and a gripping tail, in which the male gives birth.',
  icon: '#e0a040',
  model: { parts: [...outer, ...internal] },
  systems: [
    { id: 'outer', name: 'Armour, fins and tail', layers: ['skin'], topic: 'body-plan' },
    { id: 'reproductive', name: 'Male pregnancy', layers: ['reproductive'], topic: 'pregnancy' },
    { id: 'digestive', name: 'Feeding', layers: ['digestive'], topic: 'feeding' },
    { id: 'respiratory', name: 'Gills', layers: ['respiratory'], topic: 'gills' },
    { id: 'organs', name: 'Swim bladder', layers: ['organs'], topic: 'swim-bladder' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'tail' },
    { id: 'nervous', name: 'Eyes and brain', layers: ['nervous'], topic: 'eyes' },
  ],
  topics: {
    'body-plan': T('A very strange fish',
      'A seahorse is a true bony fish, but it swims upright, has its head bent at a right angle to its body, and has no scales: instead its body is encased in rings of bony plates under the skin. It has no tail fin and no pelvic fins.',
      ['Seahorses belong to the same family as pipefish and seadragons.', 'They can change colour to match their surroundings.'],
      ['trunk', 'head', 'neck', 'coronet', ...ringIds], ['swimming', 'tail', 'eyes']),
    swimming: T('Slow swimmers',
      'Seahorses are among the slowest fish. A small dorsal fin on the back flutters rapidly to push them along, and the pectoral fins behind the head steer. They change depth by adjusting the gas in their swim bladder.',
      ['The dorsal fin can beat around 30–70 times per second.', 'The dwarf seahorse is often called the slowest fish, at about 1.5 metres per hour.'],
      ['dorsal-fin', 'pectoral-fin', 'swim-bladder'], ['swim-bladder']),
    tail: T('Gripping tail',
      'Instead of swimming most of the time, a seahorse wraps its prehensile tail around seagrass or coral and waits. The tail is built from square bony segments that slide past each other, making it flexible yet resistant to crushing.',
      ['Engineers study the square seahorse tail to design flexible robot arms.', 'Seahorse pairs sometimes hold tails during their morning greeting dance.'],
      ['tail', 'tail-curl', 'spine']),
    eyes: T('Eyes that move separately',
      'Like a chameleon, a seahorse can move each eye independently, watching for prey with one while keeping track of predators with the other.',
      ['The bony coronet on the head is unique to each individual, like a fingerprint.'],
      ['eye', 'brain', 'coronet']),
    pregnancy: T('Male pregnancy',
      'In seahorses the male gets pregnant. After a courtship dance, the female transfers her eggs into the male\'s brood pouch, where he fertilises them. The pouch works like a womb: it supplies oxygen, controls salt levels and may provide some nutrients until the young are born.',
      ['A lined seahorse pregnancy lasts about 2–3 weeks.', 'A large male can give birth to hundreds, sometimes over a thousand, tiny young.', 'The newborn seahorses are fully formed miniatures and get no further care.'],
      ['pouch', 'embryos', 'belly', 'testis'], ['courtship']),
    courtship: T('Courtship dance', 'Pairs court for several days, changing colour, swimming side by side and spiralling around a holdfast. In many species the pair greets each other every morning during the breeding season.',
      ['The female passes her eggs through a short tube into the male\'s pouch in a few seconds.'],
      ['pouch', 'tail-curl']),
    feeding: T('Snout like a pipette',
      'Seahorses suck tiny shrimp and plankton into their tube-shaped snout. With a sudden head flick they bring the snout to the prey in a few thousandths of a second, then create suction that pulls it in.',
      ['Seahorses have no stomach and no teeth, so food passes through quickly.', 'Because of this, they must eat very often, many times a day.'],
      ['snout', 'esophagus', 'intestine', 'liver']),
    gills: fishGills(['gills'], [], ['Seahorses have tufted gills arranged in little clusters, unlike the comb-like gills of most fish.']),
    'swim-bladder': fishSwimBladder(['swim-bladder'], [], ['A seahorse with a faulty swim bladder cannot stay upright.']),
    heart: T('Heart and blood', 'Seahorses have the typical fish two-chambered heart, pumping blood forward to the gills and then on to the body in a single loop.',
      ['The heart sits just below the gills in the "chest".'], [...H.ids, 'ventral-aorta', 'dorsal-aorta']),
  },
  rootTopics: ['body-plan', 'pregnancy', 'feeding', 'gills', 'heart'],
};
