// E. coli bacterium. Real size ≈ 2 µm long, 0.5 µm wide (magnified ~a million times).
import { cap, sph, ell, cyl, tor, tube, T, PI, rng, add, mulv, norm, cross, ids, seg } from './_kit.js';

const Y = 1; const R = 0.35;
const r = rng(5);
const parts = [
  cap('outer-membrane', 'Outer membrane', 'skin', [0, Y, 0], R, 2.0, '#7fb3d5', { rot: [PI / 2, 0, 0], opacity: 0.3 }),
  cap('cell-wall', 'Cell wall (thin peptidoglycan layer)', 'skin', [0, Y, 0], 0.33, 1.96, '#a3d9a5', { rot: [PI / 2, 0, 0], opacity: 0.22 }),
  cap('inner-membrane', 'Inner (plasma) membrane', 'organs', [0, Y, 0], 0.31, 1.92, '#d8e8f5', { rot: [PI / 2, 0, 0], opacity: 0.18 }),
];
// nucleoid: a tangled closed loop of DNA
const loop = [];
for (let i = 0; i <= 14; i++) {
  const a = (i / 14) * PI * 2;
  const k = i === 14 ? 0 : i;
  const j = [0.06, -0.05, 0.04, -0.07, 0.05, 0.02, -0.04, 0.07, -0.06, 0.03, -0.02, 0.06, -0.05, 0.04][k];
  loop.push([0.13 * Math.cos(a * 2) + j, Y + 0.12 * Math.sin(a * 3) * 0.8 + j * 0.5, 0.55 * Math.sin(a) + j]);
}
parts.push(tube('nucleoid', 'Nucleoid (circular chromosome)', 'organs', loop, 0.016, '#f4d35e'));
parts.push(tor('plasmid-1', 'Plasmid (small DNA ring)', 'organs', [0.15, Y + 0.12, -0.6], 0.06, 0.012, '#ff9f43', { rot: [0.5, 0.3, 0] }));
parts.push(tor('plasmid-2', 'Plasmid (small DNA ring)', 'organs', [-0.14, Y - 0.1, 0.62], 0.05, 0.012, '#ff9f43', { rot: [1.2, 0, 0.4] }));
for (let i = 0; i < 10; i++) {
  const a = r() * PI * 2; const rr = 0.12 + r() * 0.13; const z = (r() - 0.5) * 1.4;
  parts.push(sph(`ribosome-${i + 1}`, 'Ribosomes (protein factories)', 'organs', [rr * Math.cos(a), Y + rr * Math.sin(a), z], 0.045, '#c0392b'));
}
// pili (fimbriae)
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * PI * 2 + 0.3; const z = -0.55 + (i % 5) * 0.28;
  const n = [Math.cos(a), Math.sin(a), 0];
  const p0 = [R * n[0], Y + R * n[1], z];
  parts.push(tube(`pilus-${i + 1}`, 'Pili (fimbriae) for sticking', 'other', [p0, add(p0, mulv(n, 0.16))], 0.006, '#cfe3f0'));
}
parts.push(tube('sex-pilus', 'Sex pilus (for conjugation)', 'other', [[0, Y + R, 0.25], [0.05, Y + 0.6, 0.35], [0.12, Y + 0.85, 0.5]], 0.012, '#9fd3f0'));
// flagella: helical tubes trailing backwards
[[0.0, 0.5], [2.1, 0.0], [3.6, -0.35], [5.2, 0.25]].forEach(([phi, z0], i) => {
  const n = [Math.cos(phi), Math.sin(phi), 0];
  const start = [0.34 * n[0], Y + 0.34 * n[1], z0];
  const b = norm([n[0] * 0.35, n[1] * 0.35, -1]);
  const u = norm(cross(b, [0, 0, 1])); const v = cross(b, u);
  const pts = [];
  for (let k = 0; k <= 12; k++) {
    const amp = k === 0 ? 0 : 0.06;
    pts.push(add(add(start, mulv(b, k * 0.11)), add(mulv(u, amp * Math.cos(k * 1.1)), mulv(v, amp * Math.sin(k * 1.1)))));
  }
  parts.push(tube(`flagellum-${i + 1}`, 'Flagellum (spinning propeller)', 'other', pts, 0.01, '#e8f0ff'));
  parts.push(cyl(`motor-${i + 1}`, 'Flagellar motor', 'other', start, 0.03, 0.05, '#7d5ba6', { rot: [0, 0, phi - PI / 2] }));
});
// a bacteriophage landing on the cell (viruses: to be expanded)
parts.push(
  seg('phage-tail', 'Bacteriophage tail', 'other', 'cylinder', [-0.18, Y + 0.3, -0.1], [-0.3, Y + 0.56, -0.12], 0.018, '#b0b8d0'),
  ell('phage-head', 'Bacteriophage head (holds viral DNA)', 'other', [-0.34, Y + 0.65, -0.125], [0.12, 0.15, 0.12], '#c9d1ea'),
  tube('phage-fibres', 'Bacteriophage tail fibres', 'other', [[-0.27, Y + 0.24, -0.02], [-0.18, Y + 0.31, -0.1], [-0.1, Y + 0.3, -0.2]], 0.006, '#b0b8d0'),
);

export default {
  id: 'e-coli', name: 'E. coli bacterium', latin: 'Escherichia coli', group: 'microorganisms',
  blurb: 'A rod-shaped bacterium about 2 µm long that lives in our intestines — mostly harmless, and the best-studied living thing on Earth.',
  icon: '#7fb3d5',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Cell envelope', layers: ['skin'], topic: 'envelope' },
    { id: 'organs', name: 'Inside the cell', layers: ['organs'], topic: 'inside' },
    { id: 'other', name: 'Flagella, pili and phage', layers: ['other'], topic: 'movement' },
  ],
  topics: {
    envelope: T('Cell envelope', 'E. coli is Gram-negative: it has an inner membrane, a thin wall of peptidoglycan mesh, and an outer membrane studded with sugars and pores. The wall keeps the cell from bursting as water flows in.',
      ['Gram-negative bacteria do not keep the purple Gram stain.', 'The outer membrane blocks many antibiotics, including plain penicillin.'],
      ['outer-membrane', 'cell-wall', 'inner-membrane'], ['peptidoglycan'], 'life-bacterium'),
    peptidoglycan: T('Peptidoglycan wall', 'Peptidoglycan is a single giant molecule: sugar chains cross-linked by short peptides into a net that wraps the whole cell. Penicillin-type antibiotics stop the cross-links forming, so growing bacteria burst.',
      ['Human cells have no peptidoglycan, so these drugs target bacteria only.', 'The enzyme lysozyme in tears breaks peptidoglycan.'],
      ['cell-wall'], [], 'life-bacterium'),
    inside: T('No nucleus', 'Bacteria are prokaryotes: there is no nucleus and no membrane-bound organelles. The single circular chromosome is folded into a region called the nucleoid, surrounded by thousands of ribosomes making proteins.',
      ['Stretched out, the chromosome would be about 1.5 mm long — roughly 700 times the cell.', 'It holds about 4.6 million base pairs and ~4,300 genes.'],
      ['nucleoid', ...ids('ribosome', 10)], ['plasmids']),
    plasmids: T('Plasmids', 'Many bacteria carry extra small rings of DNA called plasmids. They copy themselves independently and often carry useful genes, such as antibiotic resistance, that can be passed to other bacteria.',
      ['Scientists use plasmids to put genes into bacteria — for example to make human insulin.', 'Plasmid transfer can happen between different species.'],
      ['plasmid-1', 'plasmid-2', 'sex-pilus']),
    movement: T('Swimming with flagella', 'Each flagellum is a stiff helical propeller turned at its base by a rotary motor powered by a flow of protons across the membrane. When the motors turn one way the flagella bundle together and the cell swims straight; reversing makes it tumble and change direction.',
      ['The motor can spin more than 100 times per second.', 'This “run and tumble” lets E. coli swim toward food.'],
      [...ids('flagellum', 4), ...ids('motor', 4)], ['pili'], 'life-bacterium'),
    pili: T('Pili and conjugation', 'Hundreds of short hair-like fimbriae let E. coli stick to surfaces such as the gut lining. A longer sex pilus can pull two bacteria together so a copy of a plasmid passes from one to the other — conjugation.',
      ['Conjugation is a major way antibiotic resistance spreads.', 'Some disease-causing strains use pili to attach to the bladder.'],
      [...ids('pilus', 10), 'sex-pilus']),
    reproduction: T('Binary fission', 'A bacterium copies its chromosome, grows longer and pinches in the middle to become two identical cells. In ideal lab conditions E. coli can divide about every 20 minutes, so one cell could in theory become millions in a few hours.',
      ['Mutations during copying create variation for natural selection.', 'In the gut, growth is much slower than in the lab.'],
      ['nucleoid', 'cell-wall'], ['resistance']),
    resistance: T('Antibiotic resistance', 'When antibiotics are used, rare resistant bacteria survive and multiply, and resistance genes can also jump between cells on plasmids. Resistant infections are a growing global health problem, so antibiotics should be used only when needed.',
      ['Antibiotics do not work against viruses such as colds and flu.', 'Resistance can arise by mutation or by gene transfer.'],
      ['plasmid-1', 'plasmid-2', 'outer-membrane']),
    gut: T('Life in the gut', 'E. coli lives in the lower intestine of warm-blooded animals, where most strains are harmless or helpful, for example by making vitamin K₂ and crowding out harmful microbes. A few strains, such as O157:H7, cause food poisoning.',
      ['Our gut holds trillions of bacteria of hundreds of species.', 'E. coli in water is a sign of faecal contamination.'],
      ['outer-membrane'], ['viruses']),
    viruses: T('Viruses that infect bacteria', 'Bacteriophages are viruses that attack bacteria. A phage lands on the cell with its tail fibres, injects its DNA, and hijacks the cell to build new phages until it bursts. (Viruses will be expanded in a future section.)',
      ['Phages are the most abundant biological entities on Earth.', 'Phage therapy uses viruses to treat resistant bacterial infections.'],
      ['phage-head', 'phage-tail', 'phage-fibres']),
  },
  rootTopics: ['envelope', 'inside', 'movement', 'reproduction', 'gut'],
};
