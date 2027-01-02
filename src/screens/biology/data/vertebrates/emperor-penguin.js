// Emperor penguin (Aptenodytes forsteri), standing upright. Stands on y = 0, ~2 units tall.
import { COL, ell, sph, seg, tube, inB, T } from './lib/kit.js';
import { birdInternals } from './lib/bodies.js';
import { birdAirSacs, birdKeel, birdHeart, birdCropGizzard } from './lib/topics.js';

const UP = -Math.PI / 2;
// upright torso: local z (length) points up, local y (height) = front-back depth, dorsal faces -z
const torso = { pos: [0, 0.92, 0], size: [0.85, 0.75, 1.55], rot: [UP, 0, 0] };
const head = { pos: [0, 1.79, 0.08], size: [0.36, 0.34, 0.4] };
const BLACK = '#1c1f26', WHITE = '#f7f7f2';

const outer = [
  ell('body', 'Black back plumage', 'skin', torso.pos, torso.size, BLACK, { rot: [UP, 0, 0] }),
  ell('belly', 'White belly', 'skin', [0, 0.88, 0.09], [0.76, 1.36, 0.6], WHITE),
  ell('breast', 'Yellow upper breast', 'skin', [0, 1.42, 0.22], [0.48, 0.32, 0.24], '#f7e3a1'),
  ell('neck', 'Neck', 'skin', [0, 1.6, 0.03], [0.5, 0.42, 0.48], BLACK),
  ell('head', 'Black head', 'skin', head.pos, head.size, BLACK),
  ell('ear-patch', 'Orange-yellow ear patch', 'skin', [0.15, 1.7, 0.1], [0.07, 0.17, 0.13], '#f5b335', { mirror: true }),
  sph('eye', 'Eye', 'skin', [0.13, 1.83, 0.2], 0.04, '#3a2a1a', { mirror: true }),
  seg('beak', 'Long beak', 'skin', 'cone', [0, 1.77, 0.25], [0, 1.69, 0.52], 0.045, '#15171c'),
  seg('mandible-plate', 'Orange lower-beak plate', 'skin', 'cylinder', [0.0, 1.735, 0.27], [0, 1.69, 0.42], 0.024, '#f28c38'),
  ell('flipper', 'Flipper (stiff wing)', 'skin', [0.45, 1.05, -0.02], [0.07, 0.78, 0.22], BLACK, { rot: [0, 0, 0.18], mirror: true }),
  seg('leg', 'Short feathered leg', 'skin', 'capsule', [0.15, 0.4, 0], [0.15, 0.04, 0.12], 0.065, BLACK, { mirror: true }),
  ell('foot', 'Foot', 'skin', [0.15, 0.05, 0.17], [0.15, 0.08, 0.24], '#222326', { mirror: true }),
  seg('tail', 'Stiff tail (used as a prop)', 'skin', 'cone', [0, 0.32, -0.28], [0, 0.1, -0.48], 0.09, BLACK),
  ell('blubber', 'Fat layer (blubber)', 'other', [0, 0.92, 0], [0.8, 1.47, 0.7], COL.fat, { opacity: 0.35 }),
];

const I = birdInternals(torso, {
  head, neck: [[0, 1.5, 0.0], [0, 1.6, 0.03], [0, 1.7, 0.06]], neckVentral: [0, 0, 1], mouth: [0, 1.76, 0.25],
  brain: { pos: [0, 1.84, 0.05], size: [0.16, 0.13, 0.17] }, crop: null, tail: [[0, 0.18, -0.25]], heartScale: 1.1,
});
const extra = [
  seg('flipper-bones', 'Flipper bones (solid, flattened)', 'skeleton', 'cylinder', [0.4, 1.38, 0.0], [0.5, 0.72, -0.02], 0.02, COL.bone, { mirror: true }),
  seg('leg-bones', 'Short leg bones', 'skeleton', 'cylinder', [0.15, 0.4, 0.0], [0.15, 0.06, 0.12], 0.02, COL.bone, { mirror: true }),
  ell('salt-gland', 'Salt gland (above the eye)', 'urinary', [0.08, 1.88, 0.15], [0.05, 0.03, 0.09], '#7fd1b9', { mirror: true }),
  tube('flipper-artery', 'Flipper heat-exchange vessels', 'circulatory', [[0.05, 1.18, 0.12], [0.3, 1.3, 0.02], [0.45, 1.05, -0.02], [0.52, 0.8, -0.02]], 0.014, COL.artery, 'arterial'),
  tube('flipper-artery-L', 'Flipper heat-exchange vessels (left)', 'circulatory', [[-0.05, 1.18, 0.12], [-0.3, 1.3, 0.02], [-0.45, 1.05, -0.02], [-0.52, 0.8, -0.02]], 0.014, COL.artery, 'arterial'),
  sph('egg', 'Egg on the feet (in season)', 'reproductive', [0, 0.16, 0.25], 0.16, '#efe9dc'),
  ell('brood-pouch', 'Brood pouch (skin fold)', 'reproductive', [0, 0.26, 0.26], [0.36, 0.14, 0.24], '#2a2d35', { opacity: 0.6 }),
];
const ids = I.ids;

export default {
  id: 'emperor-penguin', name: 'Emperor penguin', latin: 'Aptenodytes forsteri', group: 'birds',
  blurb: 'The largest penguin, about 1.1 m tall, which breeds on Antarctic sea ice in the dark of winter.',
  icon: '#f5b335',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Feathers and fat', layers: ['skin', 'other'], topic: 'insulation' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Swimming muscles', layers: ['muscular'], topic: 'swimming' },
    { id: 'respiratory', name: 'Breathing and diving', layers: ['respiratory'], topic: 'diving' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'urinary', name: 'Salt and water', layers: ['urinary'], topic: 'salt' },
    { id: 'reproductive', name: 'Breeding', layers: ['reproductive'], topic: 'breeding' },
  ],
  topics: {
    insulation: T('Beating the Antarctic cold',
      'Emperor penguins breed in winter, when air temperatures fall below −40 °C and winds can exceed 150 km/h. Several layers keep them warm: dense, overlapping feathers with downy bases that trap air, a thick layer of fat, heat-saving blood vessels and, above all, huddling.',
      ['They are the only animals that breed on the open Antarctic sea ice in winter.', 'Their outer feather surface can be colder than the surrounding air, so they lose almost no heat through it.'],
      ['body', 'belly', 'blubber', 'flipper'], ['feathers', 'huddle', 'countercurrent']),
    feathers: T('Waterproof feather coat',
      'Penguin feathers are short, stiff and lance-shaped, packed tightly all over the body with no bare patches. Their downy bases and tiny afterfeathers trap a layer of air, and the bird squeezes this air out before a deep dive, which also helps it sink.',
      ['Penguins oil their feathers from a preen gland near the tail to keep them waterproof.', 'Emperors replace all their feathers in one catastrophic moult each year and cannot swim until it is done.'],
      ['body', 'belly'], [], 'vert-feather'),
    huddle: T('Huddling',
      'Males incubating eggs pack together in huddles of hundreds or thousands. The birds slowly shuffle so everyone takes turns on the windy edge and in the warm centre, where temperatures can rise above 30 °C.',
      ['Huddling can cut each bird\'s energy use roughly in half.', 'A huddle moves like a slow wave as birds shuffle a few centimetres at a time.'],
      ['body']),
    countercurrent: T('Heat-exchanging blood vessels',
      'In the flippers, legs and nasal passages, warm arteries run right beside cold veins. Heat passes from the outgoing blood to the returning blood, so the feet and flippers stay just above freezing while the core stays near 38 °C.',
      ['This countercurrent trick is the same principle fish use in their gills, only for heat instead of oxygen.'],
      ['flipper-artery', 'flipper-artery-L', 'flipper', 'foot']),
    swimming: T('Flying underwater',
      'Penguin wings have become stiff flippers. The bones are flattened and the joints nearly locked, and the big chest muscles power both the up- and downstroke, so the penguin "flies" through water rather than air.',
      ['Emperors usually swim at around 2–3 m/s.', 'Their keel and flight muscles are large, just like those of flying birds.'],
      [...ids.muscles, 'flipper', 'flipper-bones'], ['keel']),
    keel: birdKeel([...ids.muscles, ...ids.keel], []),
    skeleton: T('Heavy, solid bones',
      'Unlike most birds, penguins have solid, dense bones without air spaces. Heavy bones act like a diver\'s weight belt and help them stay underwater instead of bobbing to the surface.',
      ['Penguins evolved from flying ancestors and lost flight more than 60 million years ago.', 'Their legs sit far back on the body, which is why they stand upright and waddle.'],
      [...ids.skeleton, 'flipper-bones', 'leg-bones'], []),
    diving: T('Deep diving',
      'Emperor penguins are the deepest-diving birds, reaching over 500 m and staying under for more than 20 minutes. During a dive the heart slows dramatically and blood flow is cut to non-essential organs, while the muscles run on oxygen stored in myoglobin.',
      ['Recorded dives exceed 560 m.', 'Their heart rate can drop to just a few beats per minute on long dives.', 'Breathing out air before diving reduces the risk of decompression sickness.'],
      [...ids.lungs, ...ids.airsacs, ...ids.airway], ['air-sacs']),
    'air-sacs': birdAirSacs([...ids.airsacs, ...ids.lungs], [], ['Penguins exhale before diving, leaving less air in the air sacs and less buoyancy to fight.']),
    heart: birdHeart([...ids.heart, ...ids.vessels], ['countercurrent'],
      ['On long dives an emperor\'s heart can slow to a handful of beats per minute.']),
    digestion: birdCropGizzard(ids.digestive, ['chick-milk'],
      ['Emperors eat fish, krill and squid caught on dives.', 'Penguins have no crop; food is stored in the stomach.']),
    'chick-milk': T('Feeding the chick',
      'If the chick hatches before the female returns, the starving father feeds it a protein- and fat-rich secretion from his esophagus, sometimes called "penguin milk". Later both parents bring back fish and squid in their stomachs and regurgitate them.',
      ['By then the male may have fasted for about four months.'],
      ['esophagus', 'proventriculus']),
    salt: T('Salt gland',
      'Penguins drink seawater and swallow salty prey. Glands above the eyes pull excess salt out of the blood and release a concentrated salty fluid through the nostrils, which the bird sneezes or shakes off.',
      ['Seabirds\' salt glands can excrete fluid far saltier than seawater.'],
      ['salt-gland', ...ids.kidneys]),
    breeding: T('Egg on the feet',
      'The female lays a single egg in May or June and leaves to feed at sea. The male balances the egg on his feet under a warm fold of belly skin (the brood pouch) for about 65 days, eating nothing and losing up to around 40% of his weight.',
      ['Males fast for about 115 days from arriving at the colony to the hatching.', 'The chick also rides on the parent\'s feet until it can control its own temperature.'],
      ['egg', 'brood-pouch', 'foot'], ['huddle']),
  },
  rootTopics: ['insulation', 'diving', 'swimming', 'skeleton', 'heart', 'digestion', 'salt', 'breeding'],
};
