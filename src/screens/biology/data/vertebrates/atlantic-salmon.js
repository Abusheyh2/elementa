// Atlantic salmon (Salmo salar), sea-run adult. Horizontal, centered at y = 1, ~2 units long.
import { COL, ell, sph, fin, tube, T } from './lib/kit.js';
import { fishInternals } from './lib/bodies.js';
import { fishGills, fishHeart, fishSwimBladder, fishLateralLine, fishScales } from './lib/topics.js';

const BACK = '#3d5a6c', SILVER = '#c9d3da', BELLY = '#f1f3f2', FIN = '#5f6f78';
const body = { pos: [0, 1, 0.02], size: [0.3, 0.42, 1.65] };
const spots = [[0.1, 1.13, 0.45], [0.12, 1.08, 0.3], [0.09, 1.15, 0.15], [0.12, 1.1, 0.6]].map((p, i) =>
  sph(`spot${i + 1}`, 'Black X-shaped spot', 'skin', p, 0.03, '#1b1f22', { mirror: true }));

const outer = [
  ell('body', 'Silver flanks', 'skin', body.pos, body.size, SILVER),
  ell('back', 'Blue-green back', 'skin', [0, 1.08, 0.04], [0.26, 0.28, 1.55], BACK),
  ell('belly', 'White belly', 'skin', [0, 0.92, 0.04], [0.26, 0.24, 1.45], BELLY),
  ell('head', 'Head', 'skin', [0, 1.01, 0.76], [0.24, 0.3, 0.4], SILVER),
  ell('snout', 'Snout and jaws', 'skin', [0, 0.99, 0.94], [0.16, 0.16, 0.18], '#9fadb6'),
  ell('operculum', 'Gill cover (operculum)', 'skin', [0.1, 0.98, 0.66], [0.07, 0.24, 0.16], '#b8c4cc', { mirror: true }),
  sph('eye', 'Eye', 'skin', [0.1, 1.06, 0.86], 0.06, '#151515', { mirror: true }),
  ...spots,
  fin('dorsal-fin', 'Dorsal fin', 'skin', [0, 1.24, 0.12], [0, 1.4, -0.1], 0.2, 0.025, FIN),
  fin('adipose-fin', 'Adipose fin (small, fleshy, no rays)', 'skin', [0, 1.15, -0.52], [0, 1.2, -0.6], 0.06, 0.02, FIN),
  fin('pectoral-fin', 'Pectoral fin', 'skin', [0.12, 0.88, 0.58], [0.24, 0.8, 0.38], 0.12, 0.02, FIN, { mirror: true }),
  fin('pelvic-fin', 'Pelvic fin', 'skin', [0.06, 0.82, -0.08], [0.12, 0.76, -0.24], 0.08, 0.02, FIN, { mirror: true }),
  fin('anal-fin', 'Anal fin', 'skin', [0, 0.84, -0.44], [0, 0.74, -0.58], 0.12, 0.02, FIN),
  ell('peduncle', 'Tail stalk', 'skin', [0, 1.0, -0.78], [0.1, 0.16, 0.3], SILVER),
  fin('caudal-upper', 'Tail fin (upper)', 'skin', [0, 1.01, -0.88], [0, 1.24, -1.04], 0.16, 0.02, FIN),
  fin('caudal-lower', 'Tail fin (lower)', 'skin', [0, 0.99, -0.88], [0, 0.76, -1.04], 0.16, 0.02, FIN),
];

const I = fishInternals(body, {
  gill: { x: 0.08, y: 0.98, z0: 0.58, z1: 0.7, h: 0.2 }, head: { pos: [0, 1.02, 0.78], size: [0.2, 0.24, 0.34] },
  brain: { pos: [0, 1.07, 0.76], size: [0.06, 0.05, 0.12] }, tail: [[0, 1.0, -0.86], [0, 1.0, -0.98]], mouth: [0, 0.98, 1.0],
  heartPos: [0, 0.88, 0.5],
});
const extra = [
  tube('pneumatic-duct', 'Pneumatic duct (swim bladder to gut)', 'organs', [[0, 1.08, 0.3], [0, 1.03, 0.36], [0, 0.98, 0.36]], 0.012, COL.swim, 'air'),
  ell('olfactory', 'Olfactory organ (homing by smell)', 'nervous', [0.04, 1.03, 0.98], [0.04, 0.03, 0.05], '#f7a8c0', { mirror: true }),
  ell('red-flesh', 'Pink-red muscle (astaxanthin)', 'muscular', [0.07, 1.02, 0.0], [0.07, 0.26, 1.2], '#f08a6c', { mirror: true }),
  ell('ovary', 'Ovary with eggs (spawning season)', 'reproductive', [0.06, 0.94, 0.0], [0.07, 0.12, 0.5], COL.ovary, { mirror: true }),
];
const ids = I.ids;

export default {
  id: 'atlantic-salmon', name: 'Atlantic salmon', latin: 'Salmo salar', group: 'fish',
  blurb: 'A powerful migratory fish that hatches in rivers, grows up at sea and returns, often to its birth river, to spawn.',
  icon: '#c9d3da',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Scales and fins', layers: ['skin'], topic: 'scales' },
    { id: 'respiratory', name: 'Gills and salt balance', layers: ['respiratory'], topic: 'osmoregulation' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'organs', name: 'Swim bladder', layers: ['organs'], topic: 'swim-bladder' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'urinary', name: 'Kidneys', layers: ['urinary'], topic: 'kidney' },
    { id: 'nervous', name: 'Senses and homing', layers: ['nervous'], topic: 'migration' },
    { id: 'muscular', name: 'Muscles', layers: ['muscular'], topic: 'flesh' },
    { id: 'reproductive', name: 'Spawning', layers: ['reproductive'], topic: 'spawning' },
  ],
  topics: {
    migration: T('An epic migration',
      'Atlantic salmon are anadromous: they hatch in freshwater rivers, migrate to the ocean to feed and grow, and then swim back upriver to breed. After one to four years at sea, often in waters off Greenland or Norway, most return to the very river where they hatched.',
      ['They may travel thousands of kilometres at sea.', 'Salmon can leap waterfalls more than 3 m high on the way upstream.', 'Adults stop eating once they enter freshwater to spawn.'],
      ['olfactory', 'brain', ...ids.lateral, 'body'], ['homing', 'life-stages']),
    homing: T('Finding the way home',
      'At sea, salmon are thought to navigate using Earth\'s magnetic field, the sun and ocean currents. Near the coast they switch to smell: each river has a unique chemical "scent" that young salmon memorised before leaving, and they follow it back upstream.',
      ['Experiments in which salmon\'s noses were blocked showed they could no longer find their home stream.', 'Imprinting on the home-river smell happens mainly during the smolt stage.'],
      ['olfactory', 'brain']),
    'life-stages': T('From egg to adult',
      'Eggs hatch into alevins that live off a yolk sac in the gravel, then become fry and parr with dark "finger" marks on their sides. After one to several years the parr turn silver and become smolts, ready for the sea; the change, called smoltification, reshapes their gills, kidneys and colour.',
      ['Fish that return after one winter at sea are called grilse.', 'Unlike most Pacific salmon, some Atlantic salmon survive spawning and return to spawn again.'],
      ['body', ...ids.gills, 'kidney'], ['osmoregulation']),
    osmoregulation: T('Fresh water and salt water',
      'In a river, the salmon\'s blood is saltier than the water, so water floods in and salts leak out: it drinks almost nothing, makes lots of dilute urine, and pumps salt in through its gills. At sea the problem reverses, so it drinks seawater and special cells in the gills (ionocytes) pump excess salt out, while the kidneys save water.',
      ['The same fish can switch between both modes, which very few fish can do.', 'Ionocytes use the enzyme Na⁺/K⁺-ATPase as their salt pump.'],
      [...ids.gills, 'kidney'], ['gills', 'kidney']),
    gills: fishGills(ids.gills, [], ['Salmon gills also hold the salt-pumping ionocytes.']),
    kidney: T('Kidneys', 'The long, dark kidney runs under the backbone. In freshwater it produces large volumes of very dilute urine to get rid of excess water; at sea it makes small amounts of urine to save water.',
      ['Freshwater fish can produce urine equal to several percent of their body weight per day.'],
      ['kidney']),
    heart: fishHeart([...ids.heart, ...ids.vessels], []),
    'swim-bladder': fishSwimBladder([...ids.buoyancy, 'pneumatic-duct'], [],
      ['Salmon have an open swim bladder connected to the gut by a duct, so they can gulp or burp air to adjust it.']),
    digestion: T('Digestion', 'At sea, salmon are fast-growing predators of fish such as herring and sand eels and of shrimp-like krill. A stomach, a coiled intestine with many finger-like pouches (pyloric caeca) and the liver digest this protein-rich diet.',
      ['Salmon can grow several kilograms in a single year at sea.'], ids.digestive),
    flesh: T('Pink flesh', 'Salmon flesh gets its pink-orange colour from astaxanthin, a pigment the fish obtains by eating krill and shrimp. The colour is stored in the muscle and later passed into the eggs.',
      ['Astaxanthin is an antioxidant.', 'The muscle is arranged in zig-zag blocks (myomeres) that bend the body from side to side.'],
      ['red-flesh']),
    spawning: T('Spawning', 'In autumn the female digs a nest (redd) in clean gravel with her tail and lays thousands of eggs, which a male fertilises. Breeding males develop a hooked lower jaw called a kype.',
      ['A large female may lay over 10,000 eggs.', 'Eggs develop over the winter and hatch in spring.'],
      ['ovary', 'caudal-upper', 'caudal-lower', 'snout']),
    scales: fishScales(['body', 'back', 'belly', 'spot1', 'spot2', 'spot3', 'spot4'], ['fins', 'lateral-line'],
      ['Scientists read salmon scale rings to see how many years a fish spent in the river and at sea.']),
    fins: T('Fins, including the adipose fin', 'Besides the usual fins, salmon have a small fleshy adipose fin between the dorsal fin and the tail. It has no bony rays, but it may help sense water flow near the tail.',
      ['Trout, salmon and catfish all have adipose fins.'],
      ['adipose-fin', 'dorsal-fin', 'pectoral-fin', 'pelvic-fin', 'anal-fin', 'caudal-upper', 'caudal-lower']),
    'lateral-line': fishLateralLine(ids.lateral, []),
  },
  rootTopics: ['migration', 'osmoregulation', 'heart', 'swim-bladder', 'digestion', 'flesh', 'spawning', 'scales'],
};
