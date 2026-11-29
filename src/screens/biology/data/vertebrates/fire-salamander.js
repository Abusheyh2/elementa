// Fire salamander (Salamandra salamandra), walking. Stands on y = 0, ~2 units long.
import { COL, ell, sph, tube, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { amphSkin, amphHeart3, amphLungs } from './lib/topics.js';

const BLACK = '#17171a', YELLOW = '#f5c518';
const torso = { pos: [0, 0.27, 0.02], size: [0.4, 0.26, 0.8] };
const head = { pos: [0, 0.29, 0.58], size: [0.34, 0.2, 0.34] };
const front = [[0.16, 0.24, 0.3], [0.28, 0.17, 0.36], [0.28, 0.03, 0.42]];
const hind = [[0.16, 0.24, -0.3], [0.29, 0.17, -0.27], [0.29, 0.03, -0.34]];
const spotPos = [[0.1, 0.39, 0.25], [0.12, 0.38, 0.05], [0.08, 0.4, -0.12], [0.12, 0.37, -0.3], [0.06, 0.32, -0.55], [0.1, 0.36, 0.62]];
const spots = spotPos.map((p, i) => ell(`spot${i + 1}`, 'Yellow warning spot', 'skin', p, [0.1, 0.05, 0.12], YELLOW, { mirror: true }));
const spotIds = spots.map((s) => s.id);

const outer = [
  ell('body', 'Glossy black skin', 'skin', torso.pos, torso.size, BLACK),
  ...spots,
  ell('head', 'Rounded head', 'skin', head.pos, head.size, BLACK),
  ell('parotoid', 'Parotoid gland', 'skin', [0.12, 0.35, 0.48], [0.1, 0.07, 0.14], YELLOW, { mirror: true }),
  sph('eye', 'Large dark eye', 'skin', [0.13, 0.35, 0.66], 0.08, '#050505', { mirror: true }),
  ...limb('front-leg', 'Front leg (4 toes)', front, 0.045, BLACK, { radii: [0.05, 0.04], boneNames: ['Humerus', 'Forearm bones'] }),
  ...limb('hind-leg', 'Hind leg (5 toes)', hind, 0.05, BLACK, { radii: [0.055, 0.045], boneNames: ['Femur', 'Shin bones'] }),
  ell('foot', 'Foot', 'skin', [0.29, 0.02, 0.45], [0.1, 0.03, 0.1], BLACK, { mirror: true }),
  ell('hind-foot', 'Hind foot', 'skin', [0.3, 0.02, -0.31], [0.11, 0.03, 0.11], BLACK, { mirror: true }),
  tube('tail', 'Tail', 'skin', [[0, 0.27, -0.36], [0.03, 0.22, -0.6], [0.1, 0.14, -0.82], [0.18, 0.08, -0.98]], 0.07, BLACK),
  sph('tail-spot', 'Tail spot', 'skin', [0.03, 0.27, -0.55], 0.08, YELLOW),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 0.32, 0.55], size: [0.08, 0.06, 0.12] },
  neck: [[0, 0.28, 0.4], [0, 0.29, 0.44]], neckVentral: [0, -1, 0], neckR: 0.1,
  mouth: [0, 0.25, 0.72], tail: [[0, 0.27, -0.42], [0.04, 0.2, -0.65], [0.15, 0.1, -0.92]],
  chambers: 3, diaphragm: false, ribs: 4, lungStyle: 'sac', cloaca: true,
});
const extra = [
  ell('dorsal-glands', 'Poison glands along the back', 'other', [0, 0.35, -0.05], [0.14, 0.06, 0.7], '#ffd43b', { opacity: 0.5 }),
  ell('larvae', 'Developing larvae (born live)', 'reproductive', [0.08, 0.23, -0.12], [0.1, 0.1, 0.3], '#8d7b5a', { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'fire-salamander', name: 'Fire salamander', latin: 'Salamandra salamandra', group: 'amphibians',
  blurb: 'A glossy black-and-yellow European salamander that squirts toxins from its skin and gives birth to live larvae.',
  icon: '#f5c518',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Skin and toxins', layers: ['skin', 'other'], topic: 'toxins' },
    { id: 'reproductive', name: 'Live birth', layers: ['reproductive'], topic: 'birth' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'digestive', name: 'Diet', layers: ['digestive'], topic: 'diet' },
  ],
  topics: {
    toxins: T('Toxic skin',
      'The yellow spots warn that the salamander is poisonous. Glands in the skin, especially the parotoid glands behind the head and rows along the back, make samandarin, a steroid alkaloid that attacks the nervous system. When threatened, a fire salamander can even squirt the toxin in jets toward an attacker.',
      ['Samandarin can cause convulsions and breathing failure in small predators.', 'Each salamander\'s spot pattern is unique and stays the same throughout its life.'],
      ['parotoid', 'dorsal-glands', ...spotIds, 'tail-spot'], ['skin', 'name']),
    skin: amphSkin(['body', 'dorsal-glands'], [],
      ['Fire salamanders are threatened by Bsal, a skin-infecting chytrid fungus that has wiped out some populations in Europe.']),
    name: T('Why "fire" salamander?', 'In the past, salamanders hibernating in logs were seen crawling out when the wood was put on a fire, giving rise to the legend that they were born from flames.',
      ['The word "salamander" was long used for a mythical fire creature.'],
      ['body']),
    birth: T('Giving birth to larvae', 'Instead of laying eggs, the female keeps the fertilised eggs inside her body for months. She then gives birth to gilled larvae in a cool stream or pool, where they live until they metamorphose into land-dwelling salamanders.',
      ['A female may give birth to 20–50 or more larvae.', 'Some populations in northern Spain give birth to fully formed little salamanders instead of larvae.', 'Females can store sperm for years.'],
      ['larvae']),
    breathing: amphLungs([...ids.lungs, ...ids.airway], [],
      ['Some other salamanders have no lungs at all and breathe only through skin and mouth.']),
    heart: amphHeart3([...ids.heart, ...ids.vessels], []),
    skeleton: T('Skeleton', 'Salamanders keep a long backbone with short ribs and a tail, and walk by bending the body from side to side, much like the earliest land vertebrates probably did.',
      ['Fire salamanders can live for more than 50 years in captivity.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones]),
    diet: T('Night-time hunter', 'Fire salamanders come out on damp nights, especially after rain, to hunt slugs, earthworms, spiders and insects, which they grab with a sticky tongue and jaws.',
      ['They spend dry days hidden under logs, stones or in burrows.'],
      ids.digestive),
  },
  rootTopics: ['toxins', 'birth', 'breathing', 'heart', 'skeleton', 'diet'],
};
