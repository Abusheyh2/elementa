// Male fern: sporophyte with fronds, plus a tiny gametophyte (prothallus, real size ~5 mm) on the ground.
import { ell, sph, cap, tor, tube, T, PI, along, ids } from './_kit.js';

const fronds = []; const pinnae = []; const rachisPts = [];
const LENS = [[0.3, 0.5], [0.5, 0.42], [0.68, 0.32], [0.85, 0.2]];
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * PI * 2 + 0.2; const c = Math.cos(a), s = Math.sin(a);
  const pts = [[0.05 * c, 0.05, 0.05 * s], [0.3 * c, 0.8, 0.3 * s], [0.7 * c, 1.22, 0.7 * s], [0.98 * c, 1.12, 0.98 * s]];
  rachisPts.push(pts);
  fronds.push(tube(`frond-${i + 1}`, 'Frond stalk (rachis)', 'skin', pts, 0.016, '#4f7a2a'));
  LENS.forEach(([t, L], j) => {
    pinnae.push(ell(`pinna-${i + 1}-${j + 1}`, 'Pinnae (leaflets)', 'organs', along(pts, t), [L, 0.012, 0.085], j % 2 ? '#3f8f3a' : '#4a9a40', { rot: [0, -(a + PI / 2), 0] }));
  });
}
// sori under the two lower pinnae of frond 1
const a0 = 0.2;
const perp = [-Math.sin(a0), 0, Math.cos(a0)];
const sori = [];
[[0.3, -0.16], [0.3, 0.16], [0.3, -0.08], [0.5, 0.12], [0.5, -0.12], [0.5, 0.06]].forEach(([t, o], k) => {
  const p = along(rachisPts[0], t);
  sori.push(ell(`sorus-${k + 1}`, 'Sorus (spore cluster, under the leaflet)', 'reproductive', [p[0] + perp[0] * o, p[1] - 0.014, p[2] + perp[2] * o], [0.045, 0.012, 0.045], '#8b5a2b'));
});
const roots = [0, 1.6, 3.2, 4.7].map((a, i) => tube(`root-${i + 1}`, 'Root', 'other', [[0.1 * Math.cos(a), 0.0, 0.1 * Math.sin(a)], [0.25 * Math.cos(a), -0.15, 0.25 * Math.sin(a)], [0.32 * Math.cos(a), -0.35, 0.32 * Math.sin(a)]], 0.01, '#6b4a2b'));
const G = [0.75, 0.012, -0.62];
const parts = [
  ...fronds, ...pinnae, ...sori,
  tube('fiddlehead-stalk', 'Young frond stalk', 'skin', [[0, 0.03, 0], [0.02, 0.18, 0.01], [0, 0.28, 0]], 0.014, '#8fbf4a'),
  tor('fiddlehead', 'Fiddlehead (curled young frond)', 'organs', [0, 0.34, 0], 0.06, 0.022, '#8fbf4a'),
  cap('rhizome', 'Rhizome (underground stem)', 'other', [0, 0.02, 0], 0.06, 0.32, '#6b4a2b', { rot: [0, 0, PI / 2] }),
  ...roots,
  tube('xylem', 'Xylem (water)', 'circulatory', rachisPts[1], 0.007, '#5aa0d8', { flow: 'air' }),
  tube('phloem', 'Phloem (sugar)', 'circulatory', rachisPts[1].slice().reverse().map((p) => [p[0] + 0.01, p[1] - 0.012, p[2]]), 0.006, '#e0a030', { flow: 'food' }),
  sph('spore-1', 'Released spore', 'reproductive', [0.55, 0.85, 0.35], 0.02, '#8b5a2b'),
  sph('spore-2', 'Released spore', 'reproductive', [0.66, 0.7, 0.3], 0.018, '#8b5a2b'),
  sph('spore-3', 'Released spore', 'reproductive', [0.6, 0.55, 0.42], 0.016, '#8b5a2b'),
  ell('gametophyte', 'Gametophyte (heart-shaped prothallus, shown enlarged)', 'reproductive', G, [0.16, 0.012, 0.13], '#7fd36a'),
  sph('archegonium', 'Archegonium (makes the egg)', 'reproductive', [G[0], 0.024, G[2] + 0.03], 0.02, '#e07a5f'),
  sph('antheridium', 'Antheridium (makes swimming sperm)', 'reproductive', [G[0] + 0.04, 0.022, G[2] - 0.03], 0.016, '#f4d35e'),
  tube('young-sporophyte', 'New sporophyte growing from the gametophyte', 'organs', [[G[0], 0.02, G[2] + 0.03], [G[0] - 0.01, 0.12, G[2] + 0.04], [G[0] + 0.03, 0.2, G[2] + 0.05]], 0.006, '#4f9a35'),
  ell('young-leaf', 'First tiny frond', 'organs', [G[0] + 0.05, 0.2, G[2] + 0.05], [0.07, 0.008, 0.04], '#4f9a35'),
];

export default {
  id: 'fern', name: 'Male fern', latin: 'Dryopteris filix-mas', group: 'plants',
  blurb: 'A woodland fern (fronds up to ~1.5 m) with no flowers or seeds: it spreads by spores and lives two separate lives.',
  icon: '#4a9a40',
  model: { parts },
  systems: [
    { id: 'fronds', name: 'Fronds', layers: ['organs', 'skin'], topic: 'fronds' },
    { id: 'transport', name: 'Vascular tissue', layers: ['circulatory'], topic: 'vascular' },
    { id: 'reproductive', name: 'Spores and gametophyte', layers: ['reproductive'], topic: 'generations' },
    { id: 'roots', name: 'Rhizome and roots', layers: ['other'], topic: 'rhizome' },
  ],
  topics: {
    generations: T('Two lives', 'Ferns alternate between two separate plants. The big leafy fern (sporophyte) makes spores; a spore grows into a tiny heart-shaped gametophyte that makes eggs and sperm. A fertilised egg grows into a new big fern. This is called alternation of generations.',
      ['The gametophyte is only about 5 mm across and lives on its own.', 'Mosses do the same, but their main plant is the gametophyte.'],
      ['gametophyte', 'young-sporophyte', 'young-leaf', ...ids('sorus', 6)], ['spores', 'gametophyte-topic']),
    spores: T('Sori and spores', 'Brown dots under the leaflets are sori: clusters of spore cases covered by a kidney-shaped flap (indusium). When ripe, the cases snap open like catapults and fling dust-fine spores into the air.',
      ['One fern can release millions of spores.', 'Spores contain a single cell, unlike seeds, which hold an embryo and food.'],
      [...ids('sorus', 6), 'spore-1', 'spore-2', 'spore-3']),
    'gametophyte-topic': T('The tiny gametophyte', 'The prothallus is a thin green heart that photosynthesises for itself. It grows archegonia (egg chambers) and antheridia (sperm makers). Sperm must swim through a film of water to the egg, so ferns need damp places to reproduce.',
      ['Fern sperm have many whip-like flagella.', 'The new sporophyte at first feeds from the gametophyte, which then dies.'],
      ['gametophyte', 'archegonium', 'antheridium', 'young-sporophyte', 'young-leaf']),
    fronds: T('Fronds', 'Fern leaves are called fronds, divided into leaflets (pinnae). Each new frond starts as a tightly coiled fiddlehead that unrolls as it grows — a pattern called circinate vernation.',
      ['The fiddlehead shape protects the delicate growing tip.', 'Fronds photosynthesise just like other leaves.'],
      [...ids('frond', 5), 'fiddlehead', 'fiddlehead-stalk', ...pinnae.map((p) => p.id)], ['leaf-cells'], 'life-leaf-cross-section'),
    'leaf-cells': T('Fern cells', 'Fern cells have cellulose walls, a big central vacuole and chloroplasts, like other plant cells. Chlorophyll in the chloroplasts captures light energy for photosynthesis.',
      ['Ferns grow well in shade, with large thin leaves to catch weak light.', 'Some ferns can survive drying out almost completely.'],
      pinnae.map((p) => p.id), [], 'life-plant-cell'),
    vascular: T('Ancient plumbing', 'Ferns were among the first plants with true vascular tissue: xylem pipes for water and phloem for sugars. This let plants grow tall on land for the first time, long before seeds evolved.',
      ['Ferns first appeared more than 360 million years ago.', 'Coal forests of the Carboniferous were full of giant tree ferns, horsetails and club mosses.'],
      ['xylem', 'phloem'], [], 'life-xylem-phloem'),
    rhizome: T('Rhizome and roots', 'The fern’s true stem is a short rhizome at or below ground. Fronds grow up from it in a ring and roots grow down. The rhizome survives winter and sends up fresh fiddleheads every spring.',
      ['There are about 10,000 species of fern.', 'Bracken spreads across hillsides by long rhizomes.'],
      ['rhizome', ...ids('root', 4)]),
  },
  rootTopics: ['generations', 'fronds', 'vascular', 'rhizome'],
};
