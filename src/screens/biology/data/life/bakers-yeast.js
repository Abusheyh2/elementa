// Baker's yeast: one budding cell. Real size ≈ 5–10 µm (shown hugely magnified).
import { ell, sph, cap, tor, tube, T, onEll, euler, alignZ, rng, ids } from './_kit.js';

const MOTHER = { pos: [0, 0.8, 0], size: [1.1, 1.3, 1.1] };
const BUD = [0.235, 1.68, 0];
const scar = (id, n) => tor(id, 'Bud scar (chitin ring)', 'skin', onEll(MOTHER.pos, MOTHER.size, n), 0.08, 0.022, '#c9b46a', { rot: euler(alignZ(n)) });
const r = rng(11);
const mito = []; const co2 = [];
[[0.28, 0.95, 0.2], [-0.3, 1.0, -0.1], [0.2, 0.45, -0.25], [-0.15, 0.5, 0.3]].forEach((p, i) => {
  mito.push(cap(`mitochondrion-${i + 1}`, 'Mitochondrion', 'organs', p, 0.05, 0.22, '#e07a5f', { rot: [r() * 3, r() * 3, r() * 3] }));
});
[[0.75, 1.1, 0.3], [0.9, 1.45, -0.1], [-0.75, 1.3, 0.2], [-0.85, 0.7, -0.3]].forEach((p, i) => {
  co2.push(sph(`co2-${i + 1}`, 'CO₂ bubble (from fermentation)', 'other', p, 0.09 + 0.03 * (i % 2), '#e8f4ff', { opacity: 0.45 }));
});
const parts = [
  ell('cell-wall', 'Cell wall (glucans and chitin)', 'skin', MOTHER.pos, MOTHER.size, '#e8d9a8', { opacity: 0.3 }),
  ell('membrane', 'Cell membrane', 'skin', MOTHER.pos, [1.04, 1.24, 1.04], '#f2e6c0', { opacity: 0.2 }),
  sph('bud', 'Bud (daughter cell)', 'skin', BUD, 0.58, '#eadcae', { opacity: 0.35 }),
  scar('bud-scar-1', [-0.6, 0.5, 0.62]),
  scar('bud-scar-2', [0.5, -0.3, 0.8]),
  sph('nucleus', 'Nucleus', 'organs', [0, 0.92, 0], 0.36, '#7b5ea7'),
  sph('nucleolus', 'Nucleolus', 'organs', [0.08, 0.98, 0.12], 0.12, '#4a2a8a'),
  ell('dividing-nucleus', 'Nucleus stretching into the bud (mitosis)', 'organs', [0.13, 1.3, 0], [0.12, 0.42, 0.12], '#7b5ea7', { rot: [0, 0, -0.3] }),
  sph('bud-nucleus', 'Daughter nucleus', 'organs', [0.22, 1.62, 0], 0.18, '#7b5ea7'),
  sph('vacuole', 'Vacuole (storage and recycling)', 'organs', [-0.12, 0.55, 0.05], 0.45, '#9ad0f5', { opacity: 0.7 }),
  ...mito,
  tube('er', 'Endoplasmic reticulum', 'organs', [[-0.25, 0.85, 0.1], [-0.22, 1.08, -0.05], [0.0, 1.15, -0.2], [0.24, 1.0, -0.1], [0.25, 0.78, 0.12]], 0.018, '#d47bd0'),
  ell('golgi', 'Golgi apparatus', 'organs', [0.3, 0.7, 0.18], [0.16, 0.05, 0.12], '#ffd166'),
  sph('lipid-1', 'Lipid droplet (fat store)', 'digestive', [-0.32, 0.75, -0.25], 0.08, '#f6d36b'),
  sph('lipid-2', 'Lipid droplet (fat store)', 'digestive', [0.35, 0.5, 0.15], 0.07, '#f6d36b'),
  sph('glycogen', 'Glycogen granules (sugar store)', 'digestive', [-0.05, 0.3, -0.25], 0.09, '#f2efe6'),
  ...co2,
  sph('ethanol', 'Ethanol (alcohol) molecules leaving', 'other', [0.7, 0.45, -0.2], 0.06, '#c9f0c0', { opacity: 0.6 }),
];

export default {
  id: 'bakers-yeast', name: 'Baker’s yeast', latin: 'Saccharomyces cerevisiae', group: 'fungi',
  blurb: 'A single-celled fungus (5–10 µm) that makes bread rise and beer and wine ferment — and a favourite model organism of biologists.',
  icon: '#e8d9a8',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Cell wall and membrane', layers: ['skin'], topic: 'cell' },
    { id: 'organs', name: 'Organelles', layers: ['organs'], topic: 'organelles' },
    { id: 'digestive', name: 'Food stores', layers: ['digestive'], topic: 'respiration' },
    { id: 'other', name: 'Fermentation products', layers: ['other'], topic: 'fermentation' },
  ],
  topics: {
    cell: T('A fungus with one cell', 'Yeasts are fungi that live as single oval cells instead of threads. Each cell has a tough wall of glucans, mannoproteins and chitin outside its membrane, and inside it is a true eukaryotic cell with a nucleus and organelles, like ours.',
      ['About 1,500 yeast species are known; S. cerevisiae is the most famous.', 'A gram of baker’s yeast contains billions of cells.'],
      ['cell-wall', 'membrane'], ['organelles', 'model-organism']),
    organelles: T('Organelles', 'The nucleus holds the DNA on 16 chromosomes. Mitochondria release energy using oxygen, the ER and Golgi make and ship proteins, and a large vacuole stores nutrients and breaks down old materials.',
      ['Yeast vacuoles do the job that lysosomes do in animal cells.', 'Yeast can live without its mitochondria working, by fermenting.'],
      ['nucleus', 'nucleolus', 'vacuole', ...ids('mitochondrion', 4), 'er', 'golgi'], [], 'life-yeast-budding'),
    'model-organism': T('A lab superstar', 'Yeast grows fast, is safe and shares many genes with humans, so scientists use it to study how cells divide, age and repair DNA. In 1996 it became the first eukaryote to have its whole genome sequenced.',
      ['Its genome has about 6,000 genes and 12 million DNA base pairs.', 'Several Nobel Prizes were won with yeast research, including on the cell cycle and autophagy.'],
      ['nucleus']),
    budding: T('Budding', 'Yeast reproduces by budding: a small bump grows on the mother cell, the nucleus divides and one copy moves into the bud, then a wall seals the two apart. In good conditions this takes about 90 minutes.',
      ['Each bud leaves a ring-shaped scar of chitin on the mother.', 'Counting scars tells how many daughters a mother has made — usually up to about 20–30.'],
      ['bud', 'dividing-nucleus', 'bud-nucleus', 'bud-scar-1', 'bud-scar-2'], ['sex'], 'life-yeast-budding'),
    sex: T('Spores and mating', 'Yeast can live with one or two sets of chromosomes. When starving, diploid cells undergo meiosis to make four tough spores inside a sac (ascus). Spores of opposite mating types (a and α) can later fuse.',
      ['This makes yeast an ascomycete, a relative of Penicillium and morels.', 'Mating types attract each other with chemical signals called pheromones.'],
      ['nucleus', 'cell-wall']),
    fermentation: T('Fermentation', 'Given sugar, yeast often ferments it even when oxygen is present: C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂. In bread the carbon dioxide gas gets trapped in the dough and makes it rise; in beer and wine the ethanol is the point.',
      ['The alcohol in bread dough evaporates during baking.', 'Humans have used yeast for baking and brewing for thousands of years.'],
      [...ids('co2', 4), 'ethanol'], [], 'life-yeast-budding'),
    respiration: T('Respiration and food stores', 'With oxygen and little sugar, yeast switches to aerobic respiration in its mitochondria, which releases far more energy per sugar molecule than fermentation. Spare energy is stored as glycogen and fat droplets.',
      ['Aerobic respiration yields about 15 times more ATP per glucose than fermentation.', 'Brewers sometimes add oxygen early on so yeast can multiply.'],
      ['glycogen', 'lipid-1', 'lipid-2', ...ids('mitochondrion', 4)]),
  },
  rootTopics: ['cell', 'budding', 'fermentation', 'respiration'],
};
