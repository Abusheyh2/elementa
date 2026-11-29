// Real superheavy-element synthesis reactions (one primary discovery reaction per element,
// plus a few historical alternates). Pure data, no DOM — also imported by the node test.
//
// Decay chains: half-lives are rounded literature values. Chains for Og, Lv, Fl, Ts, Mc, Nh
// follow the published discovery events. Chains marked "approx" in a comment are plausible
// alpha sequences through known isotopes, simplified for the game.
// Terminal `mode`: 'SF' spontaneous fission, 'EC' electron capture, '…' keeps decaying.

// Heavy targets: the isotope used as target material in the lab.
export const TARGETS = [
  { symbol: 'Au', z: 79, name: 'Gold', A: 197 },
  { symbol: 'Pb', z: 82, name: 'Lead', A: 208 },
  { symbol: 'Bi', z: 83, name: 'Bismuth', A: 209 },
  { symbol: 'Pu', z: 94, name: 'Plutonium', A: 244 },
  { symbol: 'Am', z: 95, name: 'Americium', A: 243 },
  { symbol: 'Cm', z: 96, name: 'Curium', A: 248 },
  { symbol: 'Bk', z: 97, name: 'Berkelium', A: 249 },
  { symbol: 'U', z: 92, name: 'Uranium', A: 238 },
  { symbol: 'Cf', z: 98, name: 'Californium', A: 249 },
  { symbol: 'Es', z: 99, name: 'Einsteinium', A: 253 },
].sort((a, b) => a.z - b.z);

// Beam ions. `A` is the default isotope; a recipe may use another (Ni-64 for Rg).
export const BEAMS = [
  { symbol: 'He', z: 2, name: 'Helium (alpha)', A: 4 },
  { symbol: 'B', z: 5, name: 'Boron', A: 10 },
  { symbol: 'C', z: 6, name: 'Carbon', A: 12 },
  { symbol: 'N', z: 7, name: 'Nitrogen', A: 15 },
  { symbol: 'O', z: 8, name: 'Oxygen', A: 18 },
  { symbol: 'Ne', z: 10, name: 'Neon', A: 22 },
  { symbol: 'Ca', z: 20, name: 'Calcium', A: 48 },
  { symbol: 'Cr', z: 24, name: 'Chromium', A: 54 },
  { symbol: 'Fe', z: 26, name: 'Iron', A: 58 },
  { symbol: 'Ni', z: 28, name: 'Nickel', A: 62 },
  { symbol: 'Zn', z: 30, name: 'Zinc', A: 70 },
];

// Names for products (fallback when element data files are still empty).
export const HEAVY = {
  85: ['At', 'Astatine'], 87: ['Fr', 'Francium'],
  100: ['Fm', 'Fermium'], 101: ['Md', 'Mendelevium'], 102: ['No', 'Nobelium'], 103: ['Lr', 'Lawrencium'],
  104: ['Rf', 'Rutherfordium'], 105: ['Db', 'Dubnium'], 106: ['Sg', 'Seaborgium'], 107: ['Bh', 'Bohrium'],
  108: ['Hs', 'Hassium'], 109: ['Mt', 'Meitnerium'], 110: ['Ds', 'Darmstadtium'], 111: ['Rg', 'Roentgenium'],
  112: ['Cn', 'Copernicium'], 113: ['Nh', 'Nihonium'], 114: ['Fl', 'Flerovium'], 115: ['Mc', 'Moscovium'],
  116: ['Lv', 'Livermorium'], 117: ['Ts', 'Tennessine'], 118: ['Og', 'Oganesson'],
};

const step = (A, symbol, z, halfLife, mode) => ({ A, symbol, z, halfLife, mode });

export const RECIPES = [
  {
    id: 'Rf', product: 'Rf', z: 104, name: 'Rutherfordium', A: 257,
    target: { symbol: 'Cf', z: 98, A: 249 }, beam: { symbol: 'C', z: 6, A: 12 }, neutrons: 4,
    lab: 'Berkeley (LBNL)', year: 1969,
    note: 'Named after Ernest Rutherford. Berkeley and Dubna argued for years over who made it first.',
    chain: [step(257, 'Rf', 104, '4.7 s', 'α'), step(253, 'No', 102, '1.6 min', 'α'), step(249, 'Fm', 100, '2.6 min', 'EC')],
  },
  {
    id: 'Db', product: 'Db', z: 105, name: 'Dubnium', A: 260,
    target: { symbol: 'Cf', z: 98, A: 249 }, beam: { symbol: 'N', z: 7, A: 15 }, neutrons: 4,
    lab: 'Berkeley (LBNL)', year: 1970,
    note: 'Named after Dubna, the Russian town that is home to the JINR lab.',
    chain: [step(260, 'Db', 105, '1.5 s', 'α'), step(256, 'Lr', 103, '27 s', 'α'), step(252, 'Md', 101, '2.3 min', 'EC')],
  },
  {
    id: 'Sg', product: 'Sg', z: 106, name: 'Seaborgium', A: 263,
    target: { symbol: 'Cf', z: 98, A: 249 }, beam: { symbol: 'O', z: 8, A: 18 }, neutrons: 4,
    lab: 'Berkeley (LBNL)', year: 1974,
    note: 'Named after Glenn Seaborg while he was still alive, a first for an element.',
    chain: [step(263, 'Sg', 106, '0.9 s', 'α'), step(259, 'Rf', 104, '3 s', 'α'), step(255, 'No', 102, '3.1 min', 'α'), step(251, 'Fm', 100, '5.3 h', 'EC')],
  },
  {
    id: 'Bh', product: 'Bh', z: 107, name: 'Bohrium', A: 262,
    target: { symbol: 'Bi', z: 83, A: 209 }, beam: { symbol: 'Cr', z: 24, A: 54 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1981,
    note: 'Named after Niels Bohr. GSI used "cold fusion": gentle collisions that boil off just one neutron.',
    chain: [step(262, 'Bh', 107, '84 ms', 'α'), step(258, 'Db', 105, '4.4 s', 'α'), step(254, 'Lr', 103, '13 s', 'α'), step(250, 'Md', 101, '52 s', 'EC')],
  },
  {
    id: 'Hs', product: 'Hs', z: 108, name: 'Hassium', A: 265,
    target: { symbol: 'Pb', z: 82, A: 208 }, beam: { symbol: 'Fe', z: 26, A: 58 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1984,
    note: 'Named after Hesse, the German state where GSI is located.',
    chain: [step(265, 'Hs', 108, '1.9 ms', 'α'), step(261, 'Sg', 106, '0.18 s', 'α'), step(257, 'Rf', 104, '4.7 s', 'α'), step(253, 'No', 102, '1.6 min', '…')],
  },
  {
    id: 'Mt', product: 'Mt', z: 109, name: 'Meitnerium', A: 266,
    target: { symbol: 'Bi', z: 83, A: 209 }, beam: { symbol: 'Fe', z: 26, A: 58 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1982,
    note: 'Named after Lise Meitner. The discovery rested on a single atom.',
    chain: [step(266, 'Mt', 109, '1.7 ms', 'α'), step(262, 'Bh', 107, '84 ms', 'α'), step(258, 'Db', 105, '4.4 s', 'α'), step(254, 'Lr', 103, '13 s', '…')],
  },
  {
    id: 'Ds', product: 'Ds', z: 110, name: 'Darmstadtium', A: 269,
    target: { symbol: 'Pb', z: 82, A: 208 }, beam: { symbol: 'Ni', z: 28, A: 62 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1994,
    note: 'Named after Darmstadt, the city that is home to GSI.',
    chain: [step(269, 'Ds', 110, '0.18 ms', 'α'), step(265, 'Hs', 108, '1.9 ms', 'α'), step(261, 'Sg', 106, '0.18 s', 'α'), step(257, 'Rf', 104, '4.7 s', '…')],
  },
  {
    id: 'Rg', product: 'Rg', z: 111, name: 'Roentgenium', A: 272,
    target: { symbol: 'Bi', z: 83, A: 209 }, beam: { symbol: 'Ni', z: 28, A: 64 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1994,
    note: 'Named after Wilhelm Röntgen, who discovered X-rays.',
    chain: [step(272, 'Rg', 111, '2 ms', 'α'), step(268, 'Mt', 109, '21 ms', 'α'), step(264, 'Bh', 107, '0.44 s', 'α'), step(260, 'Db', 105, '1.5 s', '…')],
  },
  {
    id: 'Cn', product: 'Cn', z: 112, name: 'Copernicium', A: 277,
    target: { symbol: 'Pb', z: 82, A: 208 }, beam: { symbol: 'Zn', z: 30, A: 70 }, neutrons: 1,
    lab: 'GSI Darmstadt', year: 1996,
    note: 'Named after Nicolaus Copernicus, who put the Sun at the center.',
    chain: [step(277, 'Cn', 112, '0.7 ms', 'α'), step(273, 'Ds', 110, '0.17 ms', 'α'), step(269, 'Hs', 108, '10 s', 'α'), step(265, 'Sg', 106, '9 s', '…')],
  },
  {
    id: 'Nh', product: 'Nh', z: 113, name: 'Nihonium', A: 278,
    target: { symbol: 'Bi', z: 83, A: 209 }, beam: { symbol: 'Zn', z: 30, A: 70 }, neutrons: 1,
    lab: 'RIKEN, Japan', year: 2004,
    note: 'Named after Nihon (Japan). RIKEN ran the beam for about nine years and saw three atoms.',
    chain: [step(278, 'Nh', 113, '1.4 ms', 'α'), step(274, 'Rg', 111, '6 ms', 'α'), step(270, 'Mt', 109, '6 ms', 'α'), step(266, 'Bh', 107, '1 s', 'α'), step(262, 'Db', 105, '34 s', 'SF')],
  },
  {
    id: 'Fl', product: 'Fl', z: 114, name: 'Flerovium', A: 289,
    target: { symbol: 'Pu', z: 94, A: 244 }, beam: { symbol: 'Ca', z: 20, A: 48 }, neutrons: 3,
    lab: 'Dubna (JINR)', year: 1998,
    note: 'Named after the Flerov lab at Dubna. Calcium-48 beams opened the road to the heaviest elements.',
    chain: [step(289, 'Fl', 114, '2 s', 'α'), step(285, 'Cn', 112, '28 s', 'α'), step(281, 'Ds', 110, '13 s', 'SF')],
  },
  {
    id: 'Mc', product: 'Mc', z: 115, name: 'Moscovium', A: 288,
    target: { symbol: 'Am', z: 95, A: 243 }, beam: { symbol: 'Ca', z: 20, A: 48 }, neutrons: 3,
    lab: 'Dubna (JINR) + LLNL', year: 2003,
    note: 'Named after the Moscow region. Its decay chain passes through five more superheavies.',
    chain: [step(288, 'Mc', 115, '0.17 s', 'α'), step(284, 'Nh', 113, '0.9 s', 'α'), step(280, 'Rg', 111, '4.6 s', 'α'), step(276, 'Mt', 109, '0.7 s', 'α'), step(272, 'Bh', 107, '10 s', 'α'), step(268, 'Db', 105, '29 h', 'SF')],
  },
  {
    id: 'Lv', product: 'Lv', z: 116, name: 'Livermorium', A: 293,
    target: { symbol: 'Cm', z: 96, A: 248 }, beam: { symbol: 'Ca', z: 20, A: 48 }, neutrons: 3,
    lab: 'Dubna (JINR) + LLNL', year: 2000,
    note: 'Named after Lawrence Livermore National Laboratory in California.',
    chain: [step(293, 'Lv', 116, '57 ms', 'α'), step(289, 'Fl', 114, '2 s', 'α'), step(285, 'Cn', 112, '28 s', 'α'), step(281, 'Ds', 110, '13 s', 'SF')],
  },
  {
    id: 'Ts', product: 'Ts', z: 117, name: 'Tennessine', A: 294,
    target: { symbol: 'Bk', z: 97, A: 249 }, beam: { symbol: 'Ca', z: 20, A: 48 }, neutrons: 3,
    lab: 'Dubna (JINR) + ORNL + LLNL', year: 2010,
    note: 'Named after Tennessee. Oak Ridge spent months making just 22 mg of berkelium for the target.',
    chain: [step(294, 'Ts', 117, '51 ms', 'α'), step(290, 'Mc', 115, '0.65 s', 'α'), step(286, 'Nh', 113, '9.5 s', 'α'), step(282, 'Rg', 111, '100 s', 'α'), step(278, 'Mt', 109, '7 s', 'α'), step(274, 'Bh', 107, '54 s', 'α'), step(270, 'Db', 105, '1 h', 'SF')],
  },
  {
    id: 'Og', product: 'Og', z: 118, name: 'Oganesson', A: 294,
    target: { symbol: 'Cf', z: 98, A: 249 }, beam: { symbol: 'Ca', z: 20, A: 48 }, neutrons: 3,
    lab: 'Dubna (JINR) + LLNL', year: 2002,
    note: 'Named after Yuri Oganessian. Only about five atoms have ever been made.',
    chain: [step(294, 'Og', 118, '0.7 ms', 'α'), step(290, 'Lv', 116, '8 ms', 'α'), step(286, 'Fl', 114, '0.12 s', 'SF')],
  },
  // Lighter accelerator-made elements (Z 85–103). Half-lives rounded; chains approx (first steps only).
  {
    id: 'At', product: 'At', z: 85, name: 'Astatine', A: 211,
    target: { symbol: 'Bi', z: 83, A: 209 }, beam: { symbol: 'He', z: 2, A: 4 }, neutrons: 2,
    lab: 'Berkeley (Corson, MacKenzie & Segrè)', year: 1940,
    note: 'Made by firing alpha particles at bismuth. Less than a gram exists in Earth’s whole crust at any moment.',
    chain: [step(211, 'At', 85, '7.2 h', 'α'), step(207, 'Bi', 83, '32 y', 'EC')],
  },
  {
    id: 'Fr', product: 'Fr', z: 87, name: 'Francium', A: 210,
    target: { symbol: 'Au', z: 79, A: 197 }, beam: { symbol: 'O', z: 8, A: 18 }, neutrons: 5,
    lab: 'Modern route (discovered by Marguerite Perey, 1939, in actinium decay)', year: 1939,
    note: 'Labs make francium by hitting gold with oxygen ions, then trap a few thousand atoms with lasers to study them.',
    chain: [step(210, 'Fr', 87, '3.2 min', 'α'), step(206, 'At', 85, '30 min', 'EC')],
  },
  {
    id: 'Md', product: 'Md', z: 101, name: 'Mendelevium', A: 256,
    target: { symbol: 'Es', z: 99, A: 253 }, beam: { symbol: 'He', z: 2, A: 4 }, neutrons: 1,
    lab: 'Berkeley (Ghiorso, Seaborg et al.)', year: 1955,
    note: 'The first element made one atom at a time: only 17 atoms were detected in the discovery.',
    chain: [step(256, 'Md', 101, '77 min', 'EC'), step(256, 'Fm', 100, '2.6 h', 'SF')],
  },
  {
    id: 'No', product: 'No', z: 102, name: 'Nobelium', A: 256,
    target: { symbol: 'U', z: 92, A: 238 }, beam: { symbol: 'Ne', z: 10, A: 22 }, neutrons: 4,
    lab: 'Dubna (JINR)', year: 1966,
    note: 'Named after Alfred Nobel. Labs in Stockholm, Berkeley and Dubna all claimed it before Dubna’s result held up.',
    chain: [step(256, 'No', 102, '2.9 s', 'α'), step(252, 'Fm', 100, '25 h', '…')],
  },
  {
    id: 'Lr', product: 'Lr', z: 103, name: 'Lawrencium', A: 258,
    target: { symbol: 'Cf', z: 98, A: 252 }, beam: { symbol: 'B', z: 5, A: 10 }, neutrons: 4,
    lab: 'Berkeley (Ghiorso et al.)', year: 1961,
    note: 'Named after Ernest Lawrence, who invented the cyclotron particle accelerator.',
    chain: [step(258, 'Lr', 103, '3.9 s', 'α'), step(254, 'Md', 101, '10 min', 'EC')],
  },
  // Historical alternate: Berkeley's 1970 route to a longer-lived Rf isotope.
  {
    id: 'Rf-261', product: 'Rf', z: 104, name: 'Rutherfordium', A: 261,
    target: { symbol: 'Cm', z: 96, A: 248 }, beam: { symbol: 'O', z: 8, A: 18 }, neutrons: 5,
    lab: 'Berkeley (LBNL)', year: 1970,
    note: 'A second route to rutherfordium: this isotope lives over a minute, long enough to study its chemistry.',
    chain: [step(261, 'Rf', 104, '68 s', 'α'), step(257, 'No', 102, '25 s', 'α'), step(253, 'Fm', 100, '3 d', 'EC')],
  },
];

export const recipeFor = (targetSym, beamSym) =>
  RECIPES.find((r) => r.target.symbol === targetSym && r.beam.symbol === beamSym) || null;

export const recipeForProduct = (sym) => RECIPES.find((r) => r.product === sym) || null;

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
export const iso = (A, symbol) => `${sup(A)}${symbol}`;

export const equationOf = (r) =>
  `${iso(r.target.A, r.target.symbol)} + ${iso(r.beam.A, r.beam.symbol)} → ${iso(r.A, r.product)} + ${r.neutrons}n`;
