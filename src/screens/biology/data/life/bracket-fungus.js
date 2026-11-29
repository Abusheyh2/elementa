// Artist's bracket fungus on a dead tree trunk. Real brackets ≈ 10–60 cm across.
import { ell, sph, cyl, tube, T, ids } from './_kit.js';

const TZ = -0.45;          // trunk centre z (brackets face +z)
const BR = [[0.1, 1.35, 1], [-0.15, 0.95, 0.8], [0.15, 0.58, 0.62]];
const parts = [
  cyl('bark', 'Bark of a dead tree trunk', 'skin', [0, 1.0, TZ], 0.4, 2.0, '#6d5a45', { opacity: 0.9 }),
  cyl('wood', 'Wood being decayed', 'other', [0, 1.0, TZ], 0.36, 1.96, '#c9a77a', { opacity: 0.55 }),
  ell('white-rot', 'White-rot zone (lignin digested away)', 'other', [0, 1.0, TZ + 0.1], [0.4, 1.3, 0.3], '#f1e6cf', { opacity: 0.5 }),
];
BR.forEach(([x, y, s], i) => {
  const zc = -0.1 + (s - 1) * 0.12;
  parts.push(
    ell(`bracket-${i + 1}`, 'Bracket (perennial fruiting body)', 'skin', [x, y + 0.03 * s, zc], [0.9 * s, 0.2 * s, 0.75 * s], '#7a5a3a'),
    ell(`growth-zone-${i + 1}`, 'Growth zones on the upper crust', 'skin', [x, y + 0.08 * s, zc - 0.03], [0.7 * s, 0.14 * s, 0.6 * s], '#8e6d48'),
    ell(`pores-${i + 1}`, 'Pore surface (white, spores shoot from here)', 'organs', [x, y - 0.04 * s, zc], [0.86 * s, 0.1 * s, 0.72 * s], '#f2ede0'),
  );
});
parts.push(
  ell('tube-layers', 'Stacked tube layers (one per year)', 'organs', [0.1, 1.33, 0.05], [0.5, 0.1, 0.25], '#b88e5c', { opacity: 0.8 }),
  ell('spore-dust', 'Brown spore dust on a lower bracket', 'reproductive', [-0.15, 1.072, -0.12], [0.45, 0.02, 0.3], '#7b4a2a', { opacity: 0.8 }),
);
[[0.2, 0.45, 0.25], [0.0, 0.35, 0.2], [0.3, 0.25, 0.1], [-0.1, 0.18, 0.3], [0.15, 0.1, 0.2]].forEach((p, i) => {
  parts.push(sph(`spore-${i + 1}`, 'Falling spore (magnified)', 'reproductive', p, 0.03, '#8a5a3a'));
});
for (let i = 0; i < 5; i++) {
  const x = -0.24 + 0.12 * i; const w = i % 2 ? 0.05 : -0.05;
  parts.push(tube(`mycelium-${i + 1}`, 'Mycelium threading through the wood', 'other',
    [[x, 0.1, TZ + w], [x + w, 0.6, TZ - w], [x - w, 1.1, TZ + w], [x, 1.6, TZ - w], [x + w, 1.9, TZ]], 0.012, '#fbfaf5'));
}
BR.forEach(([x, y], i) => {
  parts.push(tube(`feeder-${i + 1}`, 'Hyphae feeding the bracket', 'other', [[x * 0.5, y - 0.1, TZ], [x * 0.8, y - 0.02, TZ + 0.25], [x, y, -0.1]], 0.014, '#fbfaf5', { flow: 'food' }));
});

export default {
  id: 'bracket-fungus', name: 'Artist’s bracket', latin: 'Ganoderma applanatum', group: 'fungi',
  blurb: 'A woody shelf fungus (10–60 cm) that slowly rots dead trees from the inside and adds a new spore layer every year.',
  icon: '#7a5a3a',
  model: { parts },
  systems: [
    { id: 'bracket', name: 'Brackets', layers: ['skin', 'organs'], topic: 'bracket' },
    { id: 'spores', name: 'Spores', layers: ['reproductive'], topic: 'spores' },
    { id: 'mycelium', name: 'Mycelium in the wood', layers: ['other'], topic: 'decay' },
  ],
  topics: {
    bracket: T('A shelf that grows for years', 'Unlike soft mushrooms, this bracket is tough and woody and can live for many years. Each growing season it adds a new layer of spore tubes beneath the old ones, so a cut bracket shows yearly layers, a bit like tree rings.',
      ['Large brackets can be over half a metre across.', 'The hard brown top crust protects the living tissue.'],
      [...ids('bracket', 3), ...ids('growth-zone', 3), 'tube-layers'], ['pores', 'artist']),
    pores: T('Pores instead of gills', 'The white underside is covered in tiny pores — the openings of vertical tubes. The tubes are lined with basidia that make spores, which drop out of the pores and are carried off by air currents.',
      ['There can be several pores per millimetre.', 'Brackets grow level, so the tubes point straight down and spores can fall out.'],
      ids('pores', 3), [], 'life-hyphae'),
    artist: T('Living sketch pad', 'Scratching the fresh white pore surface crushes the tubes and turns the marks brown permanently. People draw pictures on the brackets, which is how the artist’s bracket got its name.',
      ['Drawn brackets can be dried and kept for years.', 'The fungus is not edible: it is as tough as wood.'],
      ids('pores', 3)),
    spores: T('Trillions of spores', 'Ganoderma applanatum is one of the most productive spore makers known: a single bracket has been estimated to release about 30 billion spores a day for six months — trillions a year. The brown dust that coats the top of lower brackets and the trunk is spores.',
      ['Air currents around the warm bracket carry spores upward.', 'Only a tiny fraction of spores ever start a new fungus.'],
      ['spore-dust', ...ids('spore', 5)]),
    decay: T('Wood decay', 'Hidden inside the trunk, the mycelium digests wood. This is a white-rot fungus: it can break down lignin, the tough glue of wood, as well as cellulose, leaving pale stringy wood behind.',
      ['Fungi are almost the only organisms that can fully break down lignin.', 'Without wood-rotting fungi, dead trees would pile up for centuries.'],
      ['wood', 'white-rot', 'bark', ...ids('mycelium', 5), ...ids('feeder', 3)], ['recycling', 'networks']),
    recycling: T('Forest recyclers', 'By rotting dead wood, bracket fungi return carbon and minerals to the soil and create soft wood that beetles, birds and other animals use for food and nests. Some Ganoderma species can also attack weakened living trees.',
      ['Dead wood supports a huge share of forest species.', 'Hollow trees are often the work of fungi.'],
      ['wood', ...ids('feeder', 3)]),
    networks: T('Mycelium networks', 'Mycelium spreads as a branching network that can cover huge areas. A honey fungus (Armillaria ostoyae) in Oregon covers about 9 square kilometres and may be thousands of years old, making it one of the largest organisms on Earth.',
      ['Mycelium grows only at the tips of its hyphae.', 'Many soil fungi link trees in mycorrhizal networks.'],
      ids('mycelium', 5), [], 'life-hyphae'),
  },
  rootTopics: ['bracket', 'spores', 'decay'],
};
