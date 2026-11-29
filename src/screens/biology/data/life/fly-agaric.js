// Fly agaric mushroom with its underground mycelium and a birch root partner. Real cap 8–20 cm across.
import { ell, sph, box, cyl, cone, tor, tube, T, PI, onEll, ids } from './_kit.js';

const CAP = { pos: [0, 1.3, 0], size: [1.4, 0.5, 1.4] };
const warts = [sph('wart-1', 'White wart (veil remnant)', 'skin', onEll(CAP.pos, CAP.size, [0, 1, 0]), 0.09, '#f7f3ea')];
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * PI * 2; const b = a + PI / 5;
  warts.push(sph(`wart-${i + 2}`, 'White wart (veil remnant)', 'skin', onEll(CAP.pos, CAP.size, [0.5 * Math.cos(a), 0.85, 0.5 * Math.sin(a)]), 0.085, '#f7f3ea'));
  warts.push(sph(`wart-${i + 7}`, 'White wart (veil remnant)', 'skin', onEll(CAP.pos, CAP.size, [0.82 * Math.cos(b), 0.55, 0.82 * Math.sin(b)]), 0.075, '#f7f3ea'));
}
const gills = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * PI * 2;
  gills.push(box(`gill-${i + 1}`, 'Gills (spore-making plates)', 'organs', [0.3 * Math.cos(a), 1.0, 0.3 * Math.sin(a)], [0.46, 0.08, 0.012], '#f5f0e1', { rot: [0, -a, 0] }));
}
const myc = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * PI * 2 + 0.2; const c = Math.cos(a), s = Math.sin(a);
  myc.push(tube(`mycelium-${i + 1}`, 'Mycelium (network of hyphae)', 'other',
    [[0.08 * c, 0.0, 0.08 * s], [0.35 * c + 0.08 * s, -0.08, 0.35 * s - 0.08 * c], [0.6 * c - 0.05 * s, -0.12, 0.6 * s + 0.05 * c], [0.9 * c, -0.2, 0.9 * s]], 0.01, '#f2efe6'));
}
const parts = [
  ell('cap', 'Cap (pileus)', 'skin', CAP.pos, CAP.size, '#d32f2f'),
  ...warts,
  cyl('gill-layer', 'Gill layer (underside of cap)', 'organs', [0, 1.08, 0], 0.55, 0.12, '#f5f0e1'),
  ...gills,
  cyl('stipe', 'Stem (stipe)', 'organs', [0, 0.55, 0], 0.1, 1.05, '#f3efe2'),
  cone('ring', 'Ring (annulus, remains of the partial veil)', 'organs', [0, 0.86, 0], 0.17, 0.12, '#fbf8ef'),
  ell('volva', 'Volva (bulb at the base)', 'organs', [0, 0.1, 0], [0.3, 0.22, 0.3], '#efe9da'),
  tor('volva-ring', 'Warty rings on the bulb', 'skin', [0, 0.18, 0], 0.13, 0.025, '#f7f3ea', { rot: [PI / 2, 0, 0] }),
  tube('hyphal-strand-1', 'Hyphal strands (food transport)', 'circulatory', [[0.03, 0.0, 0], [0.04, 0.5, 0.02], [0.03, 1.05, 0]], 0.012, '#e6dcc8', { flow: 'food' }),
  tube('hyphal-strand-2', 'Hyphal strands (food transport)', 'circulatory', [[-0.03, 0.0, 0.02], [-0.04, 0.5, 0.0], [-0.03, 1.05, 0.02]], 0.012, '#e6dcc8', { flow: 'food' }),
  sph('spore-1', 'Spore falling from the gills', 'reproductive', [0.25, 0.85, 0.2], 0.025, '#ffffff'),
  sph('spore-2', 'Spore falling from the gills', 'reproductive', [-0.3, 0.75, 0.1], 0.022, '#ffffff'),
  sph('spore-3', 'Spore falling from the gills', 'reproductive', [0.1, 0.65, -0.32], 0.02, '#ffffff'),
  sph('spore-4', 'Spore falling from the gills', 'reproductive', [-0.15, 0.9, -0.25], 0.024, '#ffffff'),
  ...myc,
  tube('birch-root', 'Birch tree root (partner)', 'other', [[-1.0, -0.15, 0.4], [-0.4, -0.2, 0.55], [0.3, -0.25, 0.6], [0.95, -0.35, 0.5]], 0.04, '#8a6a4a'),
  ell('mantle-1', 'Fungal mantle around a root tip (mycorrhiza)', 'other', [0.35, -0.25, 0.6], [0.14, 0.1, 0.1], '#f2efe6', { opacity: 0.7 }),
  ell('mantle-2', 'Fungal mantle around a root tip (mycorrhiza)', 'other', [-0.4, -0.2, 0.55], [0.14, 0.1, 0.1], '#f2efe6', { opacity: 0.7 }),
];

export default {
  id: 'fly-agaric', name: 'Fly agaric', latin: 'Amanita muscaria', group: 'fungi',
  blurb: 'The classic red-and-white toadstool (cap 8–20 cm), a poisonous mushroom that lives in partnership with birch and pine roots.',
  icon: '#d32f2f',
  model: { parts },
  systems: [
    { id: 'fruit', name: 'Mushroom (fruiting body)', layers: ['skin', 'organs'], topic: 'mushroom' },
    { id: 'spores', name: 'Spores', layers: ['reproductive'], topic: 'gills-spores' },
    { id: 'mycelium', name: 'Mycelium and roots', layers: ['other', 'circulatory'], topic: 'mycelium' },
  ],
  topics: {
    mushroom: T('What is a mushroom?', 'A mushroom is only the fruiting body of a much larger fungus hidden underground, like an apple on a tree. It is built entirely from tightly packed threads called hyphae and exists to release spores.',
      ['The mushroom may last only days; the mycelium can live for decades.', 'Fungal cell walls contain chitin, the same material as insect exoskeletons.'],
      ['cap', 'stipe', 'volva', 'ring', 'hyphal-strand-1', 'hyphal-strand-2'], ['veil', 'kingdom']),
    veil: T('Warts, ring and bulb', 'A young fly agaric is wrapped in a white skin, the universal veil, like an egg. As the cap expands the veil breaks into the white warts on the red cap and the warty bulb at the base. A second veil protecting the gills becomes the ring on the stem.',
      ['Rain can wash the warts off.', 'A volva and ring are typical of Amanita mushrooms — including deadly ones.'],
      [...ids('wart', 11), 'volva', 'volva-ring', 'ring']),
    kingdom: T('A kingdom of its own', 'Fungi are neither plants nor animals. They cannot photosynthesise; instead they release enzymes into their surroundings and absorb the digested food. DNA shows fungi are actually more closely related to animals than to plants.',
      ['Fungi store energy as glycogen, like animals, not starch.', 'There may be several million fungal species, most undescribed.'],
      ['cap', 'stipe']),
    'gills-spores': T('Gills and spores', 'Under the cap hang hundreds of thin gills. Their surfaces are lined with club-shaped cells (basidia) that each make four spores and shoot them off; spores fall between the gills and drift away on the wind.',
      ['A single mushroom can release hundreds of millions of spores or more.', 'Fly agaric spores are white — a spore print shows this.'],
      ['gill-layer', ...ids('gill', 8), ...ids('spore', 4)], [], 'life-hyphae'),
    mycelium: T('The hidden mycelium', 'Below ground, a web of hyphae spreads through the soil, absorbing water and nutrients. When conditions are right — usually autumn — the mycelium knots together to build mushrooms.',
      ['Hyphae are only a few thousandths of a millimetre wide.', 'A teaspoon of forest soil can hold many metres of hyphae.'],
      ids('mycelium', 6), ['mycorrhiza'], 'life-hyphae'),
    mycorrhiza: T('Trading with trees', 'Fly agaric is mycorrhizal: its hyphae wrap the tips of birch, pine and spruce roots. The fungus supplies water and minerals such as nitrogen and phosphorus; the tree pays with sugars from photosynthesis.',
      ['Most land plants form partnerships with fungi.', 'That is why fly agarics grow in rings or groups near particular trees.'],
      ['birch-root', 'mantle-1', 'mantle-2', ...ids('mycelium', 6)]),
    toxins: T('Poison and folklore', 'Fly agaric contains ibotenic acid and muscimol, which cause sickness, confusion and hallucinations. Its name comes from the old European practice of soaking it in milk to attract and kill flies.',
      ['Never eat wild mushrooms unless an expert identifies them.', 'Its red-and-white look inspired many fairy-tale toadstools.'],
      ['cap', ...ids('wart', 11)]),
  },
  rootTopics: ['mushroom', 'gills-spores', 'mycelium', 'toxins'],
};
