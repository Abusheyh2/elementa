// Amoeba proteus. Real size ≈ 0.2–0.7 mm (just visible to the naked eye).
import { ell, sph, cap, tube, T, seg, rng, ids } from './_kit.js';

const Y = 1;
const C = [0, Y, 0];
const MEM = '#b8d8e8';
const PODS = [[[0.9, 0.05, 0.25], 0.15], [[0.55, 0.0, -0.75], 0.13], [[-0.85, -0.05, -0.35], 0.14], [[-0.5, 0.05, 0.7], 0.12], [[0.05, -0.02, -0.95], 0.11]];
const parts = [ell('membrane', 'Cell membrane (flexible, no wall)', 'skin', C, [1.0, 0.38, 0.85], MEM, { opacity: 0.35 })];
PODS.forEach(([tip, rad], i) => {
  parts.push(seg(`pseudopod-${i + 1}`, 'Pseudopod (“false foot”)', 'skin', 'capsule', [tip[0] * 0.25, Y, tip[2] * 0.25], [tip[0], Y + tip[1], tip[2]], rad, MEM, { opacity: 0.35 }));
});
// food cup: two pseudopods closing around prey
parts.push(
  seg('food-cup-1', 'Food cup pseudopod (engulfing prey)', 'skin', 'capsule', [0.2, Y, 0.3], [0.45, Y + 0.08, 0.95], 0.1, MEM, { opacity: 0.35 }),
  seg('food-cup-2', 'Food cup pseudopod (engulfing prey)', 'skin', 'capsule', [0.3, Y, 0.25], [0.8, Y + 0.08, 0.75], 0.1, MEM, { opacity: 0.35 }),
  sph('prey', 'Prey (green alga) being engulfed', 'other', [0.72, Y + 0.08, 0.98], 0.14, '#5aa84a'),
  ell('endoplasm', 'Endoplasm (flowing granular cytoplasm)', 'organs', C, [0.75, 0.26, 0.62], '#d7e9c8', { opacity: 0.3 }),
  tube('streaming', 'Cytoplasmic streaming into a pseudopod', 'other', [[-0.35, Y, -0.15], [0.1, Y + 0.02, 0.05], [0.55, Y + 0.02, 0.18], [0.85, Y + 0.04, 0.24]], 0.03, '#eaf5d8', { flow: 'food', opacity: 0.6 }),
  ell('nucleus', 'Nucleus (disc-shaped)', 'organs', [0.05, Y, 0.05], [0.22, 0.1, 0.22], '#7b5ea7'),
  sph('contractile-vacuole', 'Contractile vacuole (pumps out water)', 'urinary', [-0.3, Y + 0.05, -0.15], 0.2, '#9ad0f5', { opacity: 0.65 }),
);
[[0.25, 0.02, -0.25, 0.14], [-0.15, -0.02, 0.3, 0.11], [0.4, 0.0, 0.1, 0.09]].forEach(([x, y, z, d], i) => {
  parts.push(sph(`food-vacuole-${i + 1}`, 'Food vacuole (digesting a meal)', 'digestive', [x, Y + y, z], d, '#d9a066', { opacity: 0.75 }));
});
const r = rng(3);
for (let i = 0; i < 4; i++) {
  parts.push(cap(`mitochondrion-${i + 1}`, 'Mitochondrion', 'organs', [(r() - 0.5) * 0.6, Y + (r() - 0.5) * 0.1, (r() - 0.5) * 0.5], 0.03, 0.12, '#e07a5f', { rot: [r() * 3, r() * 3, r() * 3] }));
}
[[-0.2, 0.0, 0.05], [0.12, 0.03, -0.35], [-0.4, -0.02, 0.2]].forEach((p, i) => {
  parts.push(sph(`crystal-${i + 1}`, 'Crystals and granules', 'other', [p[0], Y + p[1], p[2]], 0.04, '#f2efe6'));
});

export default {
  id: 'amoeba', name: 'Amoeba', latin: 'Amoeba proteus', group: 'microorganisms',
  blurb: 'A shape-shifting single cell (up to ~0.7 mm, shown magnified) that crawls and catches food with flowing “false feet”.',
  icon: '#b8d8e8',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Membrane and pseudopods', layers: ['skin', 'other'], topic: 'pseudopods' },
    { id: 'organs', name: 'Organelles', layers: ['organs'], topic: 'cell' },
    { id: 'digestive', name: 'Food vacuoles', layers: ['digestive'], topic: 'phagocytosis' },
    { id: 'urinary', name: 'Water balance', layers: ['urinary'], topic: 'contractile-vacuole' },
  ],
  topics: {
    pseudopods: T('False feet', 'An amoeba has no fixed shape. It moves by pushing out pseudopods: cytoplasm streams forward into a bulge while the rear contracts. Its name comes from Proteus, a shape-changing Greek sea god.',
      ['Amoebas crawl only a few micrometres per second.', 'Pseudopods are driven by actin filaments assembling at the front — the same protein that moves our muscles.'],
      [...ids('pseudopod', 5), 'membrane'], ['streaming', 'white-cells']),
    streaming: T('Cytoplasmic streaming', 'The cytoplasm has a stiffer gel-like outer layer and a runny inner layer. At the front the runny endoplasm flows in and sets into gel; at the back gel turns back into fluid and is squeezed forward.',
      ['This sol–gel change is driven by actin and myosin.', 'You can watch the granules flow under a simple light microscope.'],
      ['streaming', 'endoplasm', 'crystal-1', 'crystal-2', 'crystal-3']),
    'white-cells': T('Amoeba-like cells in you', 'Some of your white blood cells, such as macrophages and neutrophils, crawl through tissues and swallow bacteria in exactly the same amoeboid way.',
      ['A neutrophil can engulf many bacteria before it dies.', 'Not all “amoebas” are related; amoeboid movement evolved several times.'],
      ids('pseudopod', 5)),
    phagocytosis: T('Eating by engulfing', 'To feed, the amoeba wraps pseudopods around prey such as algae, bacteria or other protists, forming a food cup. The membrane closes to make a food vacuole, which fuses with enzyme packets that digest the meal.',
      ['This “cell eating” is called phagocytosis.', 'Undigested waste is simply left behind as the cell moves on.'],
      ['food-cup-1', 'food-cup-2', 'prey', ...ids('food-vacuole', 3)]),
    'contractile-vacuole': T('Contractile vacuole', 'Fresh water constantly leaks into the amoeba by osmosis. A contractile vacuole collects the extra water, swells, then squeezes it out through the membrane, stopping the cell from bursting.',
      ['Sea-water amoebas often lack contractile vacuoles.', 'It is like a tiny bilge pump.'],
      ['contractile-vacuole']),
    cell: T('A eukaryotic cell', 'Although it is a single cell, the amoeba has a nucleus, mitochondria and other organelles, like our cells. It reproduces by splitting in two (binary fission) after the nucleus divides by mitosis.',
      ['Amoeba proteus has no known sexual reproduction.', 'It is a protist, not an animal, plant or fungus.'],
      ['nucleus', ...ids('mitochondrion', 4), 'endoplasm']),
  },
  rootTopics: ['pseudopods', 'phagocytosis', 'contractile-vacuole', 'cell'],
};
