// Penicillium: a blue-green colony on an agar dish (≈ 9 cm dish) with one spore brush shown magnified ~500×.
import { cyl, ell, sph, tor, tube, T, PI, add, mulv, norm, cross, ids } from './_kit.js';

const parts = [
  cyl('dish', 'Petri dish with agar', 'other', [0, 0.03, 0], 0.95, 0.06, '#d8e6ee', { opacity: 0.4 }),
  ell('colony', 'Penicillium colony (blue-green)', 'other', [0, 0.08, 0], [0.5, 0.06, 0.5], '#4f9a8a'),
  cyl('halo', 'Inhibition zone: penicillin diffusing out', 'other', [0, 0.065, 0], 0.45, 0.01, '#d8f0ff', { opacity: 0.35 }),
];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * PI * 2 + 0.2; const r = 0.7 + 0.12 * (i % 2);
  parts.push(sph(`bacteria-${i + 1}`, 'Bacterial colony (Staphylococcus)', 'other', [r * Math.cos(a), 0.07, r * Math.sin(a)], 0.08 + 0.03 * (i % 3) / 2, '#f3ead2'));
}
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * PI * 2 + 0.5;
  parts.push(tube(`hypha-${i + 1}`, 'Hypha in the agar', 'other', [[0.05 * Math.cos(a), 0.06, 0.05 * Math.sin(a)], [0.25 * Math.cos(a + 0.3), 0.05, 0.25 * Math.sin(a + 0.3)], [0.42 * Math.cos(a), 0.05, 0.42 * Math.sin(a)]], 0.008, '#e8efe0'));
}
const TOPP = [0, 1.1, 0];
parts.push(
  tube('conidiophore', 'Conidiophore (spore stalk, magnified)', 'organs', [[0, 0.1, 0], [0.02, 0.6, 0], [0, 1.1, 0]], 0.035, '#e8efe0'),
  tor('septum-1', 'Septum (cross-wall in the hypha)', 'organs', [0.012, 0.45, 0], 0.037, 0.008, '#a9b8a0', { rot: [PI / 2, 0, 0] }),
  tor('septum-2', 'Septum (cross-wall in the hypha)', 'organs', [0.014, 0.8, 0], 0.037, 0.008, '#a9b8a0', { rot: [PI / 2, 0, 0] }),
);
const phialideIds = []; const conidiaIds = []; const metulaIds = [];
for (let k = 0; k < 3; k++) {
  const a = (k / 3) * PI * 2;
  const d = norm([0.4 * Math.cos(a), 1, 0.4 * Math.sin(a)]);
  const mEnd = add(TOPP, mulv(d, 0.16));
  metulaIds.push(`metula-${k + 1}`);
  parts.push(tube(`metula-${k + 1}`, 'Metula (branch of the brush)', 'organs', [TOPP, mEnd], 0.025, '#dfe9d6'));
  const side = norm(cross(d, [0, 1, 0]));
  [-1, 1].forEach((sg, j) => {
    const e = norm(add(d, mulv(side, 0.3 * sg)));
    const pEnd = add(mEnd, mulv(e, 0.12));
    const pid = `phialide-${k + 1}-${j + 1}`;
    phialideIds.push(pid);
    parts.push(tube(pid, 'Phialide (spore-making nozzle)', 'reproductive', [mEnd, add(mEnd, mulv(e, 0.06)), pEnd], 0.018, '#cfe0c4'));
    for (let c = 0; c < 3; c++) {
      const cid = `conidium-${k + 1}-${j + 1}-${c + 1}`;
      conidiaIds.push(cid);
      parts.push(sph(cid, 'Conidium (asexual spore) in a chain', 'reproductive', add(pEnd, mulv(e, 0.045 + 0.085 * c)), 0.08, c === 2 ? '#3f8a7a' : '#4f9a8a'));
    }
  });
}

export default {
  id: 'penicillium', name: 'Penicillium mould', latin: 'Penicillium rubens (chrysogenum group)', group: 'fungi',
  blurb: 'The blue-green mould behind penicillin, the first widely used antibiotic; its microscopic spore brushes (shown magnified) are about 0.1 mm tall.',
  icon: '#4f9a8a',
  model: { parts },
  systems: [
    { id: 'dish', name: 'Colony and dish', layers: ['other'], topic: 'penicillin' },
    { id: 'brush', name: 'Spore brush', layers: ['organs', 'reproductive'], topic: 'brush' },
  ],
  topics: {
    penicillin: T('Discovery of penicillin', 'In 1928 Alexander Fleming returned from holiday to find a mould growing on a dish of Staphylococcus bacteria. Around the mould was a clear ring where the bacteria had died. The mould was releasing a substance he named penicillin.',
      ['Howard Florey and Ernst Chain turned penicillin into a medicine around 1940.', 'Fleming, Florey and Chain shared the 1945 Nobel Prize.', 'A strain from a mouldy cantaloupe in Peoria, USA, boosted wartime production.'],
      ['colony', 'halo', ...ids('bacteria', 8)], ['how-it-works', 'resistance']),
    'how-it-works': T('How penicillin works', 'Bacteria build a mesh-like cell wall of peptidoglycan. Penicillin blocks the enzymes that cross-link this mesh, so growing bacteria develop weak walls and burst. Human cells have no such wall, so penicillin leaves them alone.',
      ['The mould probably uses penicillin to fight competing bacteria in the soil.', 'Penicillin is a β-lactam antibiotic, named after its four-atom ring.'],
      ['halo', ...ids('bacteria', 8)], [], 'life-bacterium'),
    resistance: T('Antibiotic resistance', 'Some bacteria make enzymes (β-lactamases) that destroy penicillin. Every time antibiotics are used, resistant bacteria survive and multiply, so resistance spreads. Using antibiotics only when needed, and finishing the prescribed course, slows this down.',
      ['Fleming warned about resistance in his 1945 Nobel lecture.', 'Bacteria can share resistance genes on plasmids.'],
      ids('bacteria', 8)),
    brush: T('The little brush', 'Penicillium makes asexual spores (conidia) on brush-shaped structures. A stalk branches into metulae, each carrying bottle-shaped phialides that pump out chains of spores. Penicillus is Latin for “little brush”.',
      ['The colony colour comes from millions of pigmented spores.', 'One colony can release enormous numbers of airborne spores.'],
      ['conidiophore', ...metulaIds, ...phialideIds, ...conidiaIds], ['hyphae']),
    hyphae: T('Septate hyphae', 'The colony is a mycelium of thin branching hyphae growing through the agar. Unlike bread mould, Penicillium hyphae are divided by cross-walls called septa, which have pores that let cytoplasm pass.',
      ['Penicillium is an ascomycete, a relative of baker’s yeast.', 'Hyphae release enzymes and absorb the digested food.'],
      [...ids('hypha', 4), 'septum-1', 'septum-2', 'conidiophore'], [], 'life-hyphae'),
    foods: T('Moulds we eat', 'Other Penicillium species are used to make cheese: P. roqueforti forms the blue veins in Roquefort and Stilton, and P. camemberti forms the white rind of Camembert and Brie. Others are pests, like the green mould on old oranges.',
      ['Blue cheese is pierced with needles to let air reach the mould.', 'Penicillium digitatum causes citrus green mould.'],
      ['colony']),
  },
  rootTopics: ['penicillin', 'brush', 'foods'],
};
