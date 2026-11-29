// A centric diatom (Coscinodiscus). Real diameter ≈ 30–500 µm.
import { cyl, sph, ell, box, tor, tube, T, PI, ids } from './_kit.js';

const Y = 1;
const flat = { rot: [PI / 2, 0, 0] };
const GLASS = '#bfe6f0';
const parts = [
  cyl('epitheca', 'Epitheca (larger top half of the glass shell)', 'skin', [0, Y + 0.08, 0], 0.9, 0.28, GLASS, { opacity: 0.35 }),
  cyl('hypotheca', 'Hypotheca (smaller bottom half)', 'skin', [0, Y - 0.1, 0], 0.86, 0.24, '#aedbe8', { opacity: 0.35 }),
];
[0.25, 0.5, 0.75].forEach((R, i) => parts.push(tor(`pore-ring-${i + 1}`, 'Rings of pores (areolae)', 'skin', [0, Y + 0.222, 0], R, 0.014, '#7fb8c8', flat)));
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * PI * 2;
  parts.push(box(`rib-${i + 1}`, 'Radial silica ribs', 'skin', [0.5 * Math.cos(a), Y + 0.222, 0.5 * Math.sin(a)], [0.72, 0.012, 0.018], '#8fc6d4', { rot: [0, -a, 0] }));
}
parts.push(
  tor('girdle-1', 'Girdle band (where the halves overlap)', 'skin', [0, Y + 0.03, 0], 0.9, 0.016, '#9fd0dd', flat),
  tor('girdle-2', 'Girdle band (where the halves overlap)', 'skin', [0, Y - 0.03, 0], 0.88, 0.016, '#9fd0dd', flat),
  ell('vacuole', 'Large central vacuole', 'organs', [0, Y, 0], [1.4, 0.24, 1.4], '#e6f4ff', { opacity: 0.25 }),
  sph('nucleus', 'Nucleus', 'organs', [0, Y, 0], 0.2, '#7b5ea7'),
);
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * PI * 2 + 0.2; const R = 0.62 + 0.1 * (i % 2);
  parts.push(ell(`plastid-${i + 1}`, 'Plastid (golden-brown chloroplast)', 'organs', [R * Math.cos(a), Y + (i % 2 ? 0.07 : -0.07), R * Math.sin(a)], [0.16, 0.04, 0.12], '#b8862b', { rot: [0, -a, 0] }));
}
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * PI * 2 + 0.6;
  parts.push(tube(`strand-${i + 1}`, 'Cytoplasmic strand', 'other', [[0.1 * Math.cos(a), Y, 0.1 * Math.sin(a)], [0.35 * Math.cos(a + 0.15), Y + 0.03, 0.35 * Math.sin(a + 0.15)], [0.65 * Math.cos(a), Y, 0.65 * Math.sin(a)]], 0.01, '#d9ecc8'));
}
[[0.35, 0.05, -0.3], [-0.4, -0.04, 0.25], [0.15, 0.06, 0.45]].forEach((p, i) => {
  parts.push(sph(`oil-${i + 1}`, 'Oil droplet (food store, helps float)', 'digestive', [p[0], Y + p[1], p[2]], 0.08, '#f6d36b'));
});

export default {
  id: 'diatom', name: 'Diatom', latin: 'Coscinodiscus sp.', group: 'microorganisms',
  blurb: 'A single-celled alga (30–500 µm) living inside an intricate box of glass; diatoms make a large share of the oxygen we breathe.',
  icon: '#b8862b',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Glass shell (frustule)', layers: ['skin'], topic: 'frustule' },
    { id: 'organs', name: 'Inside the cell', layers: ['organs', 'other', 'digestive'], topic: 'photosynthesis' },
  ],
  topics: {
    frustule: T('A house of glass', 'A diatom lives inside a frustule: two overlapping halves of silica (glass) that fit together like a pill box or a petri dish. The glass is perforated by beautiful patterns of tiny pores that let water, gases and nutrients in and out.',
      ['Each species has its own pore pattern, used to identify it.', 'Diatoms take up dissolved silicon from water to build their shells.'],
      ['epitheca', 'hypotheca', 'girdle-1', 'girdle-2', ...ids('pore-ring', 3), ...ids('rib', 12)], ['division', 'diatomite']),
    division: T('Shrinking with every split', 'When a diatom divides, each daughter keeps one half of the parent shell as its lid and builds a new, smaller bottom half inside. So one line of descendants gets smaller each generation, until a special cell (auxospore) regrows to full size, usually after sexual reproduction.',
      ['This size rule is called the MacDonald–Pfitzer rule.', 'In good conditions diatoms can divide about once a day.'],
      ['epitheca', 'hypotheca', 'nucleus']),
    diatomite: T('Diatomaceous earth', 'When diatoms die, their glass shells sink and can pile up into thick deposits of white rock called diatomite. Ground up, it is used in filters, as a mild abrasive and in pest control. Alfred Nobel used it to make nitroglycerin safer in his dynamite.',
      ['Some diatomite deposits are hundreds of metres thick.', 'Diatoms have existed for well over 100 million years.'],
      ['epitheca', 'hypotheca']),
    photosynthesis: T('Golden photosynthesisers', 'Diatoms photosynthesise with golden-brown plastids coloured by the pigment fucoxanthin, which captures blue-green light that penetrates water well. They store food as oils and a sugar called chrysolaminarin.',
      ['Diatoms are thought to produce roughly 20% of the oxygen made on Earth each year.', 'Oil droplets also help them float near the sunlit surface.'],
      [...ids('plastid', 8), ...ids('oil', 3)], ['oxygen', 'food-web'], 'life-chloroplast'),
    oxygen: T('Oxygen and carbon', 'Floating diatoms in oceans, lakes and rivers fix huge amounts of carbon dioxide into sugar. When they sink, they carry carbon to the deep sea, helping regulate Earth’s climate.',
      ['Diatoms are among the most important groups of phytoplankton.', 'Each year they turn billions of tonnes of carbon into living matter.'],
      ids('plastid', 8)),
    'food-web': T('Base of the food web', 'Diatoms are eaten by tiny animals such as copepods and krill, which are eaten by fish, seabirds and whales. Spring “blooms” of diatoms kick-start ocean food webs every year.',
      ['Some diatoms make a toxin (domoic acid) that can poison shellfish.', 'There are tens of thousands of diatom species.'],
      ['nucleus', 'vacuole', ...ids('strand', 4)]),
  },
  rootTopics: ['frustule', 'photosynthesis'],
};
