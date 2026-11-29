// Ocellaris clownfish (Amphiprion ocellaris). Horizontal, centered at y = 1, ~2 units long.
import { COL, ell, sph, fin, T } from './lib/kit.js';
import { fishInternals } from './lib/bodies.js';
import { fishGills, fishHeart, fishSwimBladder, fishLateralLine, fishScales } from './lib/topics.js';

const ORANGE = '#ff7a1a', WHITE = '#fbfbf7', BLACK = '#141414';
const body = { pos: [0, 1, 0], size: [0.42, 0.9, 1.6] };
const band = (id, name, z, thick) => {
  const k = Math.sqrt(Math.max(0.05, 1 - (z / 0.8) ** 2));
  return [
    ell(`${id}-edge`, `${name} black edge`, 'skin', [0, 1, z], [0.42 * k * 1.05, 0.9 * k * 1.05, thick + 0.04], BLACK),
    ell(id, name, 'skin', [0, 1, z], [0.42 * k * 1.08, 0.9 * k * 1.08, thick], WHITE),
  ];
};

const outer = [
  ell('body', 'Orange body', 'skin', body.pos, body.size, ORANGE),
  ...band('band-head', 'Head band', 0.42, 0.13),
  ...band('band-mid', 'Middle band', -0.02, 0.16),
  ...band('band-tail', 'Tail band', -0.64, 0.08),
  sph('eye', 'Eye', 'skin', [0.15, 1.15, 0.58], 0.11, '#c45a10', { mirror: true }),
  sph('pupil', 'Pupil', 'skin', [0.19, 1.15, 0.6], 0.055, BLACK, { mirror: true }),
  ell('lips', 'Mouth', 'skin', [0, 0.98, 0.79], [0.1, 0.07, 0.06], '#e0661a'),
  fin('dorsal-spiny', 'Spiny dorsal fin', 'skin', [0, 1.46, 0.28], [0, 1.5, -0.08], 0.24, 0.03, ORANGE),
  fin('dorsal-soft', 'Soft dorsal fin', 'skin', [0, 1.47, -0.12], [0, 1.38, -0.56], 0.32, 0.03, ORANGE),
  fin('caudal-fin', 'Rounded tail fin', 'skin', [0, 1, -0.74], [0, 1, -1.04], 0.55, 0.03, ORANGE),
  fin('caudal-edge', 'Black fin edge', 'skin', [0, 1, -0.98], [0, 1, -1.06], 0.5, 0.025, BLACK),
  fin('pectoral-fin', 'Pectoral fin', 'skin', [0.19, 0.95, 0.32], [0.33, 0.86, 0.12], 0.2, 0.025, ORANGE, { mirror: true }),
  fin('pelvic-fin', 'Pelvic fin', 'skin', [0.06, 0.62, 0.25], [0.1, 0.45, 0.08], 0.12, 0.025, ORANGE, { mirror: true }),
  fin('anal-fin', 'Anal fin', 'skin', [0, 0.6, -0.25], [0, 0.5, -0.5], 0.2, 0.03, ORANGE),
  ell('mucus', 'Protective mucus coat', 'other', body.pos, [0.46, 0.94, 1.64], '#bfefff', { opacity: 0.25 }),
];

const I = fishInternals(body, {
  gill: { x: 0.1, y: 1.0, z0: 0.4, z1: 0.53, h: 0.4 }, head: { pos: [0, 1.07, 0.55], size: [0.3, 0.45, 0.4] },
  brain: { pos: [0, 1.17, 0.55], size: [0.1, 0.1, 0.14] }, tail: [[0, 1, -0.8], [0, 1, -0.95]], mouth: [0, 1.0, 0.79],
});
const extra = [
  ell('gonad', 'Gonad (testis that can become an ovary)', 'reproductive', [0.06, 0.98, -0.25], [0.08, 0.14, 0.3], COL.ovary),
];
const ids = I.ids;

export default {
  id: 'clownfish', name: 'Clownfish', latin: 'Amphiprion ocellaris', group: 'fish',
  blurb: 'A small orange-and-white reef fish that lives safely among the stinging tentacles of sea anemones.',
  icon: '#ff7a1a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Skin, mucus and fins', layers: ['skin', 'other'], topic: 'anemone' },
    { id: 'respiratory', name: 'Gills', layers: ['respiratory'], topic: 'gills' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'organs', name: 'Swim bladder', layers: ['organs'], topic: 'swim-bladder' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'nervous', name: 'Senses', layers: ['nervous'], topic: 'lateral-line' },
    { id: 'reproductive', name: 'Changing sex', layers: ['reproductive'], topic: 'sex-change' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
  ],
  topics: {
    anemone: T('Living in a sea anemone',
      'Clownfish shelter among the tentacles of large sea anemones, which are armed with stinging cells that kill other small fish. The anemone protects the clownfish and its eggs from predators; in return the clownfish chases off anemone-eating fish, cleans its host and fertilises it with nutrients from its waste.',
      ['This two-way partnership is called mutualism.', 'Ocellaris clownfish live with only a few anemone species, such as the magnificent sea anemone.', 'A clownfish rarely strays more than a few metres from its anemone.'],
      ['body', 'mucus'], ['mucus', 'bands']),
    mucus: fishScales(['mucus', 'body'], [],
      ['A clownfish\'s special mucus coat stops the anemone\'s stinging cells from firing, probably by lacking the chemical cues that trigger them.', 'New clownfish often "acclimatise" by touching the anemone gently many times at first.']),
    bands: T('Three white bands',
      'The ocellaris clownfish has three white bands edged in thin black lines on a bright orange body. The bright pattern may help clownfish recognise their own species and stand out against their anemone.',
      ['Each clownfish species has its own number and shape of bands.', 'Juveniles gain their bands one at a time, from head to tail.'],
      ['band-head', 'band-mid', 'band-tail', 'band-head-edge', 'band-mid-edge', 'band-tail-edge']),
    'sex-change': T('Born male, can become female',
      'Clownfish live in small groups with a strict size hierarchy: the largest fish is the breeding female, the second largest the breeding male, and the rest are non-breeding males. If the female dies, the breeding male changes sex and becomes female, and the next largest male takes his place.',
      ['Changing from male to female is called protandry.', 'The change is permanent: a female cannot change back.', 'Smaller males stay small on purpose, avoiding fights with bigger fish.'],
      ['gonad'], ['eggs']),
    eggs: T('Egg care',
      'The pair lays hundreds of eggs on a rock right next to the anemone. The father guards them, fanning fresh water over them with his fins and removing bad eggs, until they hatch after about a week.',
      ['Larvae drift in the plankton for a week or two before settling on a reef and finding an anemone.'],
      ['gonad', 'pectoral-fin']),
    gills: fishGills(ids.gills, []),
    heart: fishHeart([...ids.heart, ...ids.vessels], []),
    'swim-bladder': fishSwimBladder(ids.buoyancy, []),
    digestion: T('Digestion', 'Clownfish are omnivores: they eat tiny zooplankton, algae and leftovers from the anemone\'s meals. Food passes from the stomach to a coiled intestine, with the liver supplying bile.',
      ['Their waste provides nitrogen that feeds the anemone\'s symbiotic algae.'], ids.digestive),
    'lateral-line': fishLateralLine([...ids.lateral, ...ids.nerves], []),
    skeleton: T('Bony skeleton', 'Like most fish alive today, the clownfish is a bony fish (teleost): it has a skeleton of true bone, thin ribs and stiff spines supporting the front of the dorsal fin.',
      ['The spines in the front dorsal fin are sharp; the rear fin rays are soft and flexible.'],
      [...ids.skeleton, 'dorsal-spiny']),
  },
  rootTopics: ['anemone', 'sex-change', 'gills', 'heart', 'swim-bladder', 'digestion', 'lateral-line', 'skeleton'],
};
