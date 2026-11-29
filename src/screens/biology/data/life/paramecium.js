// Paramecium caudatum, a slipper-shaped ciliate. Real length ≈ 0.18–0.3 mm.
import { ell, sph, cap, tube, T, PI, add, mulv, ids } from './_kit.js';

const Y = 1;
const B = { pos: [0, Y, 0], size: [0.62, 0.55, 1.8] };
const parts = [
  ell('pellicle', 'Pellicle (stiff outer covering)', 'skin', B.pos, B.size, '#cfe3c8', { opacity: 0.35 }),
  ell('cilia-coat', 'Coat of thousands of cilia', 'other', B.pos, [0.74, 0.67, 1.92], '#eef7e8', { opacity: 0.12 }),
];
const ciliaIds = [];
[0.55, 0, -0.55].forEach((z, ri) => {
  const k = Math.sqrt(1 - (z / 0.9) ** 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + ri * 0.5;
    const n = [Math.cos(a), Math.sin(a), 0];
    const s = [0.31 * k * n[0], Y + 0.275 * k * n[1], z];
    const id = `cilium-${ri + 1}-${i + 1}`;
    ciliaIds.push(id);
    const bend = (i % 2 ? 1 : -1) * 0.03;
    parts.push(tube(id, 'Cilium (beating hair)', 'other', [s, add(add(s, mulv(n, 0.07)), [0, 0, -0.02 + bend]), add(add(s, mulv(n, 0.12)), [0, 0, -0.07])], 0.008, '#e8f5e0'));
  }
});
parts.push(
  ell('oral-groove', 'Oral groove (lined with feeding cilia)', 'digestive', [0.22, Y - 0.06, 0.15], [0.14, 0.12, 0.7], '#9cc28a', { rot: [0, 0.2, 0] }),
  tube('gullet', 'Mouth pore and gullet', 'digestive', [[0.22, Y - 0.05, -0.12], [0.12, Y - 0.04, -0.2], [0.02, Y, -0.24]], 0.03, '#b5d49a', { flow: 'food' }),
  ell('macronucleus', 'Macronucleus (everyday control)', 'organs', [-0.05, Y + 0.02, 0.05], [0.22, 0.2, 0.38], '#7b5ea7'),
  sph('micronucleus', 'Micronucleus (for sexual exchange)', 'organs', [0.07, Y + 0.06, 0.2], 0.07, '#4a2a8a'),
);
const cvIds = [];
[[0, Y + 0.18, 0.5], [0, Y + 0.18, -0.5]].forEach((c, i) => {
  parts.push(sph(`contractile-vacuole-${i + 1}`, 'Contractile vacuole (star-shaped water pump)', 'urinary', c, 0.11, '#9ad0f5', { opacity: 0.75 }));
  cvIds.push(`contractile-vacuole-${i + 1}`);
  [0, 2.1, 4.2].forEach((a, j) => {
    const id = `cv-canal-${i + 1}-${j + 1}`;
    cvIds.push(id);
    parts.push(tube(id, 'Radiating canal (collects water)', 'urinary', [c, [c[0] + 0.15 * Math.cos(a), c[1] - 0.04, c[2] + 0.15 * Math.sin(a)]], 0.012, '#9ad0f5'));
  });
});
[[0.0, -0.06, -0.3, '#d9a066'], [-0.1, -0.04, -0.05, '#c98a4b'], [-0.12, 0.0, 0.35, '#e0b080'], [0.08, -0.1, -0.5, '#b07a4a']].forEach(([x, y, z, col], i) => {
  parts.push(sph(`food-vacuole-${i + 1}`, 'Food vacuole (circulates while digesting)', 'digestive', [x, Y + y, z], 0.1, col, { opacity: 0.85 }));
});
parts.push(sph('anal-pore', 'Anal pore (cytoproct)', 'digestive', [0.14, Y - 0.15, -0.6], 0.05, '#8a6a4a'));
[[0.24, 0.1, 0.4], [-0.25, 0.08, 0.0], [0.2, 0.12, -0.35], [-0.2, -0.12, 0.45]].forEach((p, i) => {
  parts.push(cap(`trichocyst-${i + 1}`, 'Trichocysts (defensive darts)', 'other', [p[0], Y + p[1], p[2]], 0.012, 0.07, '#f4f1de', { rot: [0, 0, Math.atan2(p[1], p[0]) - PI / 2] }));
});

export default {
  id: 'paramecium', name: 'Paramecium', latin: 'Paramecium caudatum', group: 'microorganisms',
  blurb: 'A slipper-shaped pond protist (about 0.2–0.3 mm long) that swims by beating thousands of tiny cilia.',
  icon: '#9cc28a',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Pellicle and cilia', layers: ['skin', 'other'], topic: 'cilia' },
    { id: 'organs', name: 'Two kinds of nucleus', layers: ['organs'], topic: 'nuclei' },
    { id: 'digestive', name: 'Feeding', layers: ['digestive'], topic: 'feeding' },
    { id: 'urinary', name: 'Water pumps', layers: ['urinary'], topic: 'water-pumps' },
  ],
  topics: {
    cilia: T('Covered in cilia', 'Thousands of short hair-like cilia cover the cell. They beat in coordinated waves — like wind over a wheat field — pushing water backwards so the paramecium swims forward while slowly spiralling.',
      ['A paramecium swims about 1 mm per second — several body lengths each second.', 'Each cilium has a ring of 9 pairs of microtubules around a central pair.'],
      ['cilia-coat', ...ciliaIds, 'pellicle'], ['swimming', 'trichocysts'], 'life-cilia'),
    swimming: T('Bump and reverse', 'When a paramecium bumps into an obstacle, calcium rushes into the cell and the cilia briefly beat in reverse. It backs up, turns a little and tries again — the avoidance reaction.',
      ['This electrical signal works like a simple nerve impulse in a single cell.', 'Paramecia also swim toward mildly acidic water where bacteria gather.'],
      ciliaIds, [], 'life-cilia'),
    trichocysts: T('Trichocysts', 'Just under the pellicle lie thousands of trichocysts. When attacked, they shoot out long sticky threads in milliseconds, which may help push predators away.',
      ['Trichocysts can be fired by touch or by chemicals.', 'Ciliate predators such as Didinium are a major threat.'],
      ids('trichocyst', 4)),
    feeding: T('Feeding', 'Cilia lining the oral groove sweep bacteria and yeast into the mouth pore. Food is packed into food vacuoles that travel around the cell as enzymes digest them, and waste leaves through a fixed anal pore.',
      ['A paramecium can eat thousands of bacteria a day.', 'The circular movement of the vacuoles is called cyclosis.'],
      ['oral-groove', 'gullet', ...ids('food-vacuole', 4), 'anal-pore']),
    nuclei: T('Two kinds of nucleus', 'Ciliates have a big macronucleus with many copies of active genes for running the cell, and a small micronucleus that stores the germline DNA used in sex.',
      ['Paramecia reproduce by splitting across the middle (binary fission).', 'In conjugation two cells pair up and swap micronuclei.'],
      ['macronucleus', 'micronucleus']),
    'water-pumps': T('Contractile vacuoles', 'Living in fresh water means water keeps soaking in. Two star-shaped contractile vacuoles collect it through radiating canals and pump it out every few seconds.',
      ['They are found near each end of the cell.', 'In saltier water they pump more slowly.'],
      cvIds),
  },
  rootTopics: ['cilia', 'feeding', 'nuclei', 'water-pumps'],
};
