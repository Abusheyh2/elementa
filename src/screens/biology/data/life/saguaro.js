// Saguaro cactus. Real height up to ~12–14 m; model ~1.9 units with shallow roots below y=0.
import { sph, cyl, cone, ell, tube, T, PI, ids } from './_kit.js';

const GREEN = '#4f8a4a';
const ribs = []; const woody = []; const spines = []; const roots = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * PI * 2; const c = Math.cos(a), s = Math.sin(a);
  ribs.push(tube(`rib-${i + 1}`, 'Pleated rib (expands to store water)', 'skin', [[0.17 * c, 0.0, 0.17 * s], [0.17 * c, 0.9, 0.17 * s], [0.17 * c, 1.7, 0.17 * s], [0.12 * c, 1.82, 0.12 * s]], 0.022, '#447a40'));
  roots.push(tube(`root-${i + 1}`, 'Shallow spreading root', 'other', [[0.05 * c, -0.02, 0.05 * s], [0.5 * c, -0.06, 0.5 * s], [0.95 * c, -0.08, 0.95 * s]], 0.018, '#a08060'));
  if (i < 6) {
    const b = (i / 6) * PI * 2 + 0.3;
    woody.push(tube(`woody-rod-${i + 1}`, 'Woody rod (internal skeleton)', 'skeleton', [[0.08 * Math.cos(b), 0.0, 0.08 * Math.sin(b)], [0.08 * Math.cos(b), 1.75, 0.08 * Math.sin(b)]], 0.012, '#b8925a'));
  }
}
[[0.2, 0.4], [1.0, 0.8], [2.2, 1.2], [3.3, 0.6], [4.5, 1.5], [5.6, 1.0]].forEach(([a, y], i) => {
  spines.push(cone(`spines-${i + 1}`, 'Spine cluster (areole)', 'skin', [0.2 * Math.cos(a), y, 0.2 * Math.sin(a)], 0.012, 0.09, '#d9d2c0', { rot: [0, -a, -PI / 2] }));
});
const parts = [
  cyl('column', 'Main stem (column)', 'skin', [0, 0.85, 0], 0.17, 1.7, GREEN),
  sph('crown', 'Growing tip (crown)', 'skin', [0, 1.7, 0], 0.34, GREEN),
  ...ribs,
  tube('arm-1', 'Arm', 'skin', [[0.12, 0.75, 0], [0.42, 0.8, 0], [0.55, 0.95, 0], [0.55, 1.35, 0]], 0.11, GREEN),
  sph('arm-1-tip', 'Arm tip', 'skin', [0.55, 1.35, 0], 0.22, GREEN),
  tube('arm-2', 'Arm', 'skin', [[-0.1, 0.95, 0.06], [-0.38, 1.0, 0.14], [-0.48, 1.15, 0.18], [-0.48, 1.45, 0.18]], 0.1, GREEN),
  sph('arm-2-tip', 'Arm tip', 'skin', [-0.48, 1.45, 0.18], 0.2, GREEN),
  ...spines,
  sph('flower-1', 'Flower (opens at night)', 'reproductive', [0.06, 1.88, 0.05], 0.11, '#fbf8ef'),
  sph('flower-1-centre', 'Stamens (pollen)', 'reproductive', [0.06, 1.93, 0.05], 0.045, '#f7d04a'),
  sph('flower-2', 'Flower (opens at night)', 'reproductive', [-0.08, 1.86, -0.04], 0.1, '#fbf8ef'),
  sph('flower-2-centre', 'Stamens (pollen)', 'reproductive', [-0.08, 1.91, -0.04], 0.04, '#f7d04a'),
  sph('flower-3', 'Flower (opens at night)', 'reproductive', [0.55, 1.5, 0.02], 0.09, '#fbf8ef'),
  sph('flower-3-centre', 'Stamens (pollen)', 'reproductive', [0.55, 1.55, 0.02], 0.035, '#f7d04a'),
  ell('fruit', 'Red fruit', 'reproductive', [0.02, 1.86, -0.12], [0.07, 0.1, 0.07], '#c0392b'),
  cyl('water-tissue', 'Water-storage tissue (spongy pulp)', 'organs', [0, 0.85, 0], 0.15, 1.66, '#a8d08d', { opacity: 0.6 }),
  ...woody,
  tube('xylem', 'Xylem (water)', 'circulatory', [[0.04, -0.05, 0], [0.04, 1.0, 0], [0.04, 1.7, 0]], 0.012, '#5aa0d8', { flow: 'air' }),
  tube('phloem', 'Phloem (sugar)', 'circulatory', [[-0.04, 1.7, 0], [-0.04, 1.0, 0], [-0.04, -0.05, 0]], 0.012, '#e0a030', { flow: 'food' }),
  ell('nest-hole', 'Woodpecker nest cavity (“saguaro boot”)', 'other', [0, 1.2, 0.165], [0.07, 0.09, 0.03], '#2a1d10'),
  tube('taproot', 'Taproot', 'other', [[0, 0, 0], [0, -0.3, 0], [0, -0.55, 0]], 0.04, '#a08060'),
  ...roots,
];

export default {
  id: 'saguaro', name: 'Saguaro cactus', latin: 'Carnegiea gigantea', group: 'plants',
  blurb: 'A giant desert cactus of the Sonoran Desert (up to ~12 m tall) that stores tonnes of water and can live for about 150–200 years.',
  icon: '#4f8a4a',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Stem, ribs and spines', layers: ['skin'], topic: 'water-storage' },
    { id: 'inside', name: 'Water tissue and woody rods', layers: ['organs', 'skeleton'], topic: 'water-storage' },
    { id: 'transport', name: 'Xylem and phloem', layers: ['circulatory'], topic: 'cam' },
    { id: 'roots', name: 'Roots and wildlife', layers: ['other'], topic: 'roots' },
    { id: 'reproductive', name: 'Flowers and fruit', layers: ['reproductive'], topic: 'life-history' },
  ],
  topics: {
    'water-storage': T('Living water tank', 'The saguaro’s stem is mostly spongy tissue that soaks up water after rain. A ring of woody rods inside acts as a skeleton, holding up a plant that can weigh several tonnes when full.',
      ['A large saguaro can be about 90% water by weight.', 'It can take up hundreds of litres of water after one big storm.'],
      ['column', 'crown', 'water-tissue', ...ids('woody-rod', 6)], ['pleats', 'roots']),
    pleats: T('Accordion pleats', 'The ribs fold like an accordion. When the cactus fills with water the pleats spread and the stem swells; in drought they fold closer together. The ribs also shade part of the stem.',
      ['You can see a saguaro get fatter after the summer rains.', 'Adult saguaros usually have 12–30 ribs.'],
      ids('rib', 8)),
    roots: T('Shallow, wide roots', 'Most roots lie only about 10 cm deep but spread out as far as the cactus is tall, so they catch rain before it evaporates. A single taproot about a metre deep helps anchor the giant.',
      ['New “rain roots” can grow within hours after a rainstorm.', 'Roots shrink back in drought to save water.'],
      ['taproot', ...ids('root', 8)], [], 'life-root-hair'),
    cam: T('Night-time photosynthesis', 'Cacti use CAM photosynthesis: they open their stomata only at night, when it is cool, and store CO₂ as malic acid. By day the stomata stay shut to save water and the stored CO₂ is released inside for photosynthesis.',
      ['CAM stands for crassulacean acid metabolism.', 'The green stem, not leaves, does the photosynthesis.'],
      ['column', 'xylem', 'phloem'], ['spines', 'stomata'], 'life-chloroplast'),
    stomata: T('Stomata that open at night', 'Cactus stomata are sunk into the waxy skin and open in the dark. This can cut water loss to a small fraction of what a normal leafy plant would lose for the same amount of growth.',
      ['Guard cells swell to open each pore.', 'A thick waxy cuticle waterproofs the skin.'],
      ['column'], [], 'life-stomata'),
    spines: T('Spines', 'Spines are modified leaves. They defend the water store from thirsty animals, shade the skin, trap a layer of still air that reduces drying, and can collect dew.',
      ['Spines grow in clusters from bumps called areoles.', 'Saguaro spines can be 5–7 cm long.'],
      ids('spines', 6)),
    'life-history': T('A slow life', 'A saguaro may be only a few centimetres tall after ten years, often sheltered under a “nurse” tree. Its first flowers appear after decades, and arms usually only after 50–100 years. White flowers open at night and close the next afternoon, pollinated by bats, birds and bees.',
      ['Saguaros can live 150–200 years.', 'The saguaro blossom is Arizona’s state flower.'],
      ['flower-1', 'flower-1-centre', 'flower-2', 'flower-2-centre', 'flower-3', 'flower-3-centre', 'fruit', 'arm-1', 'arm-1-tip', 'arm-2', 'arm-2-tip'], ['ecology']),
    ecology: T('Desert apartment block', 'Gila woodpeckers and gilded flickers carve nest holes; the cactus seals the wound with hard tissue (a “saguaro boot”). Owls, finches and other animals later move into the old holes, and many animals eat the red fruit.',
      ['Tohono O’odham people traditionally harvest the fruit.', 'The fruit holds about 2,000 tiny black seeds.'],
      ['nest-hole', 'fruit']),
  },
  rootTopics: ['water-storage', 'cam', 'life-history'],
};
