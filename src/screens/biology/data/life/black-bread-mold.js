// Black bread mould growing on bread. Real sporangia ≈ 0.1–0.2 mm (shown magnified ~10×–100×).
import { box, sph, tube, T, ids } from './_kit.js';

const TOP = 0.16;
const NODES = [[-0.6, TOP, 0.0], [0.1, TOP, 0.2], [0.7, TOP, -0.1]];
const STALKS = [[0, -0.05, 0.05, 1.2], [0, 0.07, -0.04, 0.95], [1, 0.0, 0.0, 1.45], [1, -0.08, 0.06, 1.1], [1, 0.08, -0.05, 0.8], [2, 0.03, 0.04, 1.3], [2, -0.06, -0.05, 1.0]];
const parts = [box('bread', 'Bread (food source)', 'other', [0, 0.08, 0], [2.0, 0.16, 1.6], '#e3c48f', { opacity: 0.5 })];
parts.push(
  tube('stolon-1', 'Stolon (runner hypha)', 'other', [NODES[0], [-0.25, 0.42, 0.12], NODES[1]], 0.012, '#f0f0f0', { flow: 'food' }),
  tube('stolon-2', 'Stolon (runner hypha)', 'other', [NODES[1], [0.4, 0.38, 0.08], NODES[2]], 0.012, '#f0f0f0', { flow: 'food' }),
  tube('stolon-3', 'Stolon (runner hypha)', 'other', [NODES[2], [0.88, 0.3, -0.4], [0.98, TOP, -0.65]], 0.012, '#f0f0f0', { flow: 'food' }),
);
NODES.forEach((n, i) => {
  [[-0.08, 0.05], [0.07, 0.06], [0.0, -0.08]].forEach(([dx, dz], j) => {
    parts.push(tube(`rhizoid-${i + 1}-${j + 1}`, 'Rhizoid (root-like hypha, releases enzymes)', 'digestive',
      [[n[0] + dx * 1.6, 0.02, n[2] + dz * 1.6], [n[0] + dx, 0.09, n[2] + dz], n], 0.006, '#e8e0c8', { flow: 'food' }));
  });
});
STALKS.forEach(([ni, dx, dz, h], k) => {
  const n = NODES[ni];
  const top = [n[0] + dx * 2, h, n[2] + dz * 2];
  parts.push(tube(`sporangiophore-${k + 1}`, 'Sporangiophore (spore stalk)', 'organs', [n, [n[0] + dx, TOP + (h - TOP) * 0.5, n[2] + dz], top], 0.012, '#f2f2f2'));
  parts.push(sph(`sporangium-${k + 1}`, 'Sporangium (black spore case)', 'reproductive', [top[0], top[1] + 0.06, top[2]], 0.18, '#222222', { opacity: k === 2 ? 0.55 : 0.92 }));
  if (k === 2 || k === 5) parts.push(sph(`columella-${k + 1}`, 'Columella (dome inside the sporangium)', 'organs', [top[0], top[1] + 0.04, top[2]], 0.1, '#9a9a9a'));
});
const burst = [0.1, 1.51, 0.2];   // the open sporangium-3
[[0.14, 0.05, 0.02], [-0.12, 0.1, 0.06], [0.05, 0.16, -0.1], [-0.06, -0.02, 0.14], [0.18, 0.18, 0.1], [-0.16, 0.2, -0.05]].forEach((o, i) => {
  parts.push(sph(`spore-${i + 1}`, 'Spore drifting away', 'reproductive', [burst[0] + o[0], burst[1] + o[1], burst[2] + o[2]], 0.025, '#3a3a3a'));
});
parts.push(
  tube('suspensor-plus', 'Hypha of mating type +', 'reproductive', [[0.25, TOP, 0.55], [0.35, 0.24, 0.5], [0.42, 0.26, 0.48]], 0.012, '#f0f0f0'),
  tube('suspensor-minus', 'Hypha of mating type −', 'reproductive', [[0.62, TOP, 0.4], [0.52, 0.24, 0.45], [0.48, 0.26, 0.47]], 0.012, '#f0f0f0'),
  sph('zygospore', 'Zygospore (tough sexual spore)', 'reproductive', [0.45, 0.27, 0.475], 0.12, '#3b2a1a'),
);

export default {
  id: 'black-bread-mold', name: 'Black bread mould', latin: 'Rhizopus stolonifer', group: 'fungi',
  blurb: 'The fuzzy mould that turns old bread grey-black: a web of hyphae topped with pin-head spore cases about 0.1–0.2 mm across.',
  icon: '#3a3a3a',
  model: { parts },
  systems: [
    { id: 'hyphae', name: 'Hyphae (feeding web)', layers: ['other', 'digestive'], topic: 'hyphae' },
    { id: 'asexual', name: 'Spore stalks', layers: ['organs', 'reproductive'], topic: 'sporangia' },
  ],
  topics: {
    hyphae: T('Hyphae on the move', 'The mould spreads across bread with arching runner hyphae called stolons. Where a stolon touches down it anchors with a tuft of root-like rhizoids and sends up spore stalks. Rhizopus hyphae have no cross-walls, so cytoplasm and nuclei flow freely along them.',
      ['Hyphae without cross-walls are called coenocytic.', 'Rhizopus can cover a slice of bread in a few days.'],
      ['stolon-1', 'stolon-2', 'stolon-3'], ['rhizoids', 'hyphae-micro']),
    rhizoids: T('External digestion', 'Rhizoids push into the bread and release digestive enzymes that break starch and proteins into small molecules outside the mould. The hyphae then absorb this food — fungi digest first and eat second.',
      ['This is why mouldy bread goes soft and smells.', 'Fungi and bacteria are the great decomposers of dead material.'],
      [1, 2, 3].flatMap((i) => ids(`rhizoid-${i}`, 3)), [], 'life-hyphae'),
    'hyphae-micro': T('Hyphae up close', 'A hypha is a tube of cell wall filled with cytoplasm, growing only at its tip and branching as it goes. A whole network of hyphae is called a mycelium.',
      ['Hyphal tips can grow several micrometres per minute.', 'Fungal walls are made of chitin.'],
      ['stolon-1', 'stolon-2'], [], 'life-hyphae'),
    sporangia: T('Pin-head spore cases', 'Upright stalks (sporangiophores) end in round sporangia that start white and turn black as thousands of spores ripen inside. The case wall breaks and the dry spores blow away to land on new food.',
      ['A dome called the columella supports each sporangium.', 'Spores of Rhizopus are almost everywhere in the air.'],
      [...ids('sporangiophore', 7), ...ids('sporangium', 7), 'columella-3', 'columella-6', ...ids('spore', 6)], ['spoilage']),
    spoilage: T('Mould and food', 'Warmth and moisture help mould grow, which is why fridges slow spoilage. A related mould, Rhizopus oligosporus, is used on purpose to make tempeh from soybeans.',
      ['Visible mould means hyphae have spread deeper than you can see.', 'Some moulds produce toxins, so mouldy bread should be thrown away.'],
      ['bread', ...ids('sporangium', 7)]),
    sexual: T('Sexual spores', 'When two compatible strains (called + and −) meet, their hyphae grow toward each other and fuse. The fused cell becomes a dark, thick-walled zygospore that can survive drought and cold until conditions improve.',
      ['Rhizopus is a zygomycete — named after these zygospores.', 'The + and − strains look identical.'],
      ['suspensor-plus', 'suspensor-minus', 'zygospore']),
  },
  rootTopics: ['hyphae', 'sporangia', 'sexual'],
};
