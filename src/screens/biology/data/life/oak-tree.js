// English oak. Real height 20–40 m; model ~2 units tall with roots below the ground (y < 0).
import { ell, sph, cyl, tube, T, PI, ids } from './_kit.js';

const BARK = '#5d4632'; const LEAF = '#3f8f3a';
const branches = [
  [[0, 0.8, 0], [0.3, 1.05, 0.05], [0.55, 1.25, 0.1]],
  [[0, 0.85, 0], [-0.3, 1.1, -0.05], [-0.55, 1.3, -0.05]],
  [[0, 0.9, 0], [0.05, 1.2, -0.25], [0.1, 1.45, -0.4]],
  [[0, 0.9, 0], [-0.05, 1.25, 0.25], [-0.1, 1.5, 0.35]],
  [[0, 0.88, 0], [0, 1.3, 0], [0, 1.65, 0]],
].map((p, i) => tube(`branch-${i + 1}`, 'Branch', 'skin', p, i === 4 ? 0.05 : 0.04, BARK));
const canopy = [
  [[0.55, 1.35, 0.1], [0.62, 0.46, 0.62]], [[-0.55, 1.4, -0.05], [0.62, 0.46, 0.6]], [[0.1, 1.55, -0.42], [0.6, 0.44, 0.55]],
  [[-0.1, 1.6, 0.38], [0.6, 0.44, 0.55]], [[0, 1.78, 0], [0.72, 0.5, 0.72]],
].map(([p, s], i) => ell(`leaves-${i + 1}`, 'Leaf canopy (lobed leaves)', 'organs', p, s, i % 2 ? '#4a9a40' : LEAF, { opacity: 0.88 }));
const roots = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * PI * 2 + 0.3; const c = Math.cos(a), s = Math.sin(a);
  roots.push(tube(`root-${i + 1}`, 'Lateral root', 'other', [[0.05 * c, -0.02, 0.05 * s], [0.3 * c, -0.1, 0.3 * s], [0.62 * c, -0.2, 0.62 * s], [0.85 * c, -0.35, 0.85 * s]], 0.025, '#8a6a4a'));
}
const myco = [0.3, 2.4, 4.4].map((a, i) => tube(`mycorrhiza-${i + 1}`, 'Mycorrhizal fungus threads', 'other',
  [[0.62 * Math.cos(a), -0.2, 0.62 * Math.sin(a)], [0.75 * Math.cos(a + 0.25), -0.3, 0.75 * Math.sin(a + 0.25)], [0.95 * Math.cos(a + 0.15), -0.42, 0.95 * Math.sin(a + 0.15)]], 0.006, '#f2efe6'));
const parts = [
  cyl('trunk', 'Trunk (bark)', 'skin', [0, 0.45, 0], 0.09, 0.9, BARK),
  cyl('cambium', 'Vascular cambium (growth layer)', 'circulatory', [0, 0.45, 0], 0.08, 0.88, '#9ccc65', { opacity: 0.45 }),
  sph('heartwood', 'Heartwood (dead, strong core)', 'other', [0, 0.3, 0], 0.08, '#7a5230', { opacity: 0.8 }),
  tube('xylem', 'Xylem (water up from the roots)', 'circulatory', [[0, -0.5, 0], [0, 0.1, 0], [0, 0.85, 0], [0.3, 1.07, 0.05], [0.55, 1.3, 0.1]], 0.025, '#5aa0d8', { flow: 'air' }),
  tube('phloem', 'Phloem (sugar down from the leaves)', 'circulatory', [[-0.55, 1.33, -0.05], [-0.3, 1.12, -0.05], [-0.06, 0.85, 0], [-0.07, 0.1, 0], [-0.04, -0.4, 0]], 0.02, '#e0a030', { flow: 'food' }),
  ...branches,
  ...canopy,
  ell('acorn-1', 'Acorn (seed)', 'reproductive', [0.45, 1.1, 0.36], [0.06, 0.09, 0.06], '#a67c3d'),
  sph('acorn-cup-1', 'Acorn cup', 'reproductive', [0.45, 1.14, 0.36], 0.065, '#6e5a3a'),
  ell('acorn-2', 'Acorn (seed)', 'reproductive', [-0.4, 1.15, 0.3], [0.06, 0.09, 0.06], '#a67c3d'),
  sph('acorn-cup-2', 'Acorn cup', 'reproductive', [-0.4, 1.19, 0.3], 0.065, '#6e5a3a'),
  tube('catkin-1', 'Catkin (male flowers)', 'reproductive', [[0.7, 1.2, -0.1], [0.72, 1.08, -0.12], [0.7, 0.98, -0.1]], 0.015, '#c8d86a'),
  tube('catkin-2', 'Catkin (male flowers)', 'reproductive', [[-0.2, 1.38, -0.55], [-0.22, 1.26, -0.56], [-0.2, 1.16, -0.55]], 0.015, '#c8d86a'),
  sph('gall', 'Oak apple gall (made by a gall wasp)', 'other', [0.3, 1.06, 0.05], 0.07, '#c8b07a'),
  tube('taproot', 'Taproot', 'other', [[0, 0.02, 0], [0, -0.3, 0], [0.02, -0.62, 0.02]], 0.05, '#8a6a4a'),
  ...roots,
  ...myco,
];

export default {
  id: 'oak-tree', name: 'English oak', latin: 'Quercus robur', group: 'plants',
  blurb: 'A long-lived broadleaf tree (20–40 m tall) that can live for centuries and supports more wildlife than almost any other tree in Europe.',
  icon: '#3f8f3a',
  model: { parts },
  systems: [
    { id: 'leaves', name: 'Leaves', layers: ['organs'], topic: 'photosynthesis' },
    { id: 'transport', name: 'Water and sugar transport', layers: ['circulatory'], topic: 'transport' },
    { id: 'bark', name: 'Trunk and bark', layers: ['skin'], topic: 'wood' },
    { id: 'roots', name: 'Roots and fungi', layers: ['other'], topic: 'roots' },
    { id: 'reproductive', name: 'Flowers and acorns', layers: ['reproductive'], topic: 'ecology' },
  ],
  topics: {
    photosynthesis: T('Photosynthesis', 'Leaves capture sunlight and use it to turn carbon dioxide and water into sugar, releasing oxygen: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Oaks are deciduous: they drop their leaves in autumn and grow new ones in spring.',
      ['A mature oak can carry hundreds of thousands of leaves.', 'Chlorophyll absorbs red and blue light and reflects green.'],
      ids('leaves', 5), ['leaf-structure', 'plant-cell'], 'life-chloroplast'),
    'leaf-structure': T('Inside a leaf', 'A leaf is a thin solar panel: a waxy cuticle on top, tall palisade cells packed with chloroplasts, a spongy layer with air spaces, and pores called stomata underneath. Veins bring water and carry sugar away.',
      ['Most stomata are on the underside of the leaf.', 'Oak leaves have rounded lobes.'],
      ids('leaves', 5), [], 'life-leaf-cross-section'),
    'plant-cell': T('Plant cells', 'Plant cells have a stiff cellulose cell wall, a large water-filled vacuole that pushes outward to keep the plant firm, and chloroplasts where photosynthesis happens.',
      ['Animal cells have no cell wall and no chloroplasts.', 'Wilting happens when vacuoles lose water.'],
      ids('leaves', 5), [], 'life-plant-cell'),
    transport: T('Transport tubes', 'Xylem carries water and minerals up from the roots; phloem carries sugar from the leaves to wherever it is needed, including the roots. Between them, a thin layer of dividing cells, the cambium, makes new xylem inward and new phloem outward.',
      ['Xylem cells are dead, hollow pipes; phloem cells are alive.', 'Wood is mostly old xylem.'],
      ['xylem', 'phloem', 'cambium'], ['transpiration', 'xylem-phloem']),
    transpiration: T('Transpiration', 'Water evaporates from leaves through stomata, and this pull draws a continuous column of water up the xylem from the roots — no pump needed. On a hot day a big oak can move hundreds of litres of water from soil to air.',
      ['Guard cells close the stomata when water is scarce.', 'Transpiration cools leaves, like sweating.'],
      ['xylem', ...ids('leaves', 5)], [], 'life-stomata'),
    'xylem-phloem': T('Xylem and phloem up close', 'Xylem vessels are stacked dead cells with open ends, strengthened by rings of lignin. Phloem sieve tubes are living cells joined by perforated sieve plates and kept alive by companion cells.',
      ['Lignin is what makes wood hard.', 'Aphids tap into phloem to drink sugary sap.'],
      ['xylem', 'phloem'], [], 'life-xylem-phloem'),
    wood: T('Wood and tree rings', 'Each year the cambium adds a new layer of wood: wide, pale wood in spring and dense, dark wood in summer. Counting these annual rings gives the tree’s age. The dark heartwood at the centre is dead but very strong.',
      ['Some English oaks are around 1,000 years old.', 'Oak wood built ships, houses and barrels for centuries.'],
      ['trunk', 'heartwood', 'cambium', ...ids('branch', 5)]),
    roots: T('Roots and fungal partners', 'A young oak grows a deep taproot, later joined by wide-spreading lateral roots. Tiny root hairs absorb water, and mycorrhizal fungi wrap the root tips, trading soil minerals for the tree’s sugar.',
      ['Fungal threads greatly increase the area that absorbs water and nutrients.', 'Fungal networks can link neighbouring trees.'],
      ['taproot', ...ids('root', 6), ...ids('mycorrhiza', 3)], ['root-hairs']),
    'root-hairs': T('Root hairs', 'Just behind each growing root tip, epidermal cells grow long thin hairs that push between soil grains. They give the root a huge surface area for absorbing water by osmosis and minerals by active transport.',
      ['Each root hair is a single cell.', 'Root hairs live only days to weeks and are constantly replaced.'],
      ['taproot', ...ids('root', 6)], [], 'life-root-hair'),
    ecology: T('A tree full of life', 'Oaks are wind-pollinated: dangling catkins release pollen, and fertilised flowers become acorns. In Britain, about 2,300 species are associated with oaks, including insects that make galls and jays that bury acorns — planting new oaks.',
      ['Oaks usually start producing many acorns at around 40 years old.', 'In “mast years” an oak produces a huge crop of acorns.'],
      ['acorn-1', 'acorn-cup-1', 'acorn-2', 'acorn-cup-2', 'catkin-1', 'catkin-2', 'gall']),
  },
  rootTopics: ['photosynthesis', 'transport', 'wood', 'roots', 'ecology'],
};
