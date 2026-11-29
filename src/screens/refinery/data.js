// Refinery-specific reference data + fallbacks used while the shared element data is incomplete.

export const METHODS = {
  smelting: {
    label: 'Blast furnace', scene: 'furnace',
    about: 'Heat the ore with carbon. Carbon monoxide pulls the oxygen out of the ore and leaves the metal behind.',
  },
  'electrolysis-molten': {
    label: 'Molten electrolysis', scene: 'electrolysis',
    about: 'Melt a salt so its ions can move, then push an electric current through it to split the metal from the rest.',
  },
  'electrolysis-water': {
    label: 'Water electrolysis', scene: 'electrolysis',
    about: 'Pass a current through water or brine: gases bubble off at the electrodes.',
  },
  'air-separation': {
    label: 'Liquid air', scene: 'airsep',
    about: 'Cool air until it turns liquid, then let it warm up. Each gas boils off at its own temperature.',
  },
  mining: {
    label: 'Mining', scene: 'mining',
    about: 'Found as a native element or a simple mineral. Miners dig, crush and wash the ore; dense pieces sink and stay behind.',
  },
  displacement: {
    label: 'Displacement furnace', scene: 'furnace',
    about: 'A more reactive metal pushes this element out of its compound, like iron nails in copper sulfate turning copper-coated.',
  },
  reactor: {
    label: 'Nuclear reactor', scene: null,
    about: 'Made inside nuclear reactors when fuel nuclei absorb neutrons; tiny amounts are separated chemically from spent fuel.',
  },
  accelerator: {
    label: 'Accelerator', scene: null,
    about: 'Too unstable to find in nature. It is made atom by atom by smashing nuclei together in a particle accelerator.',
  },
};

export const METHOD_ORDER = ['smelting', 'electrolysis-molten', 'electrolysis-water', 'air-separation', 'mining', 'displacement', 'reactor', 'accelerator'];
export const REFINABLE = new Set(['smelting', 'electrolysis-molten', 'electrolysis-water', 'air-separation', 'mining', 'displacement']);

// Source salt fed to a molten-salt cell (formula, melting point in K).
export const SALTS = {
  Li: { formula: 'LiCl', meltK: 878 },
  Na: { formula: 'NaCl', meltK: 1074 },
  K: { formula: 'KCl', meltK: 1043 },
  Rb: { formula: 'RbCl', meltK: 991 },
  Cs: { formula: 'CsCl', meltK: 919 },
  Be: { formula: 'BeCl₂', meltK: 672 },
  Mg: { formula: 'MgCl₂', meltK: 987 },
  Ca: { formula: 'CaCl₂', meltK: 1045 },
  Sr: { formula: 'SrCl₂', meltK: 1147 },
  Ba: { formula: 'BaCl₂', meltK: 1235 },
  Al: { formula: 'Al₂O₃ in cryolite', meltK: 1233 },
  La: { formula: 'LaCl₃', meltK: 1131 },
  Ce: { formula: 'CeCl₃', meltK: 1090 },
  Pr: { formula: 'PrCl₃', meltK: 1059 },
  Nd: { formula: 'Nd₂O₃ in fluorides', meltK: 1300 },
  Cl: { formula: 'NaCl', meltK: 1074 },
  F: { formula: 'KF·HF', meltK: 345 },
};

// Gases in liquid air, for the separation column (boiling points in K).
export const AIR_GASES = [
  { symbol: 'He', formula: 'He', boilK: 4 },
  { symbol: 'Ne', formula: 'Ne', boilK: 27 },
  { symbol: 'N', formula: 'N₂', boilK: 77 },
  { symbol: 'Ar', formula: 'Ar', boilK: 87 },
  { symbol: 'O', formula: 'O₂', boilK: 90 },
  { symbol: 'Kr', formula: 'Kr', boilK: 120 },
  { symbol: 'Xe', formula: 'Xe', boilK: 165 },
];

// Gas colors for bubbles and collection jars.
export const GAS_COLORS = { 'Cl₂': '#c8e04a', 'F₂': '#efe98a', 'O₂': '#e4f4ff', 'H₂': '#ffffff', 'CO₂': '#e8e8e8', 'N₂': '#f0f4ff' };

// CPK-style atom colors for the atom view; other atoms use the element's own color.
export const ATOM_COLORS = {
  H: '#f4f4f4', C: '#3a3a42', N: '#3f6bff', O: '#ff3b30', F: '#9cf05a', Cl: '#3fd24a', Br: '#a52a2a', I: '#8a2be2',
  S: '#ffd630', P: '#ff8c1a', Na: '#a66bff', K: '#8f40d4', Mg: '#4ee04e', Ca: '#58c8a8', Al: '#c0b0b0',
  Si: '#e8c890', Fe: '#e07a3a', Cu: '#e0894a', Zn: '#8f90c8', Sn: '#7a8fa0', Pb: '#5a5d78', Ti: '#bfc2c7',
};

// Minimal real data for the showcase elements so the screen works before shared data lands.
// Shared data (ctx.bySymbol) always wins field by field.
const F = (o) => o;
export const FALLBACK = {
  H: F({ z: 1, symbol: 'H', name: 'Hydrogen', mass: 1.008, period: 1, group: 1, category: 'nonmetal', density: 0.00008988, meltK: 14, boilK: 20, phase: 'gas', color: '#dfe9ff', glow: '#ff7eb0', flame: null, flameName: null, ore: 'Water', oreColor: '#3a7bd5', method: 'electrolysis-water', equation: '2H₂O → 2H₂ + O₂', fact: 'Hydrogen is the most abundant element in the universe: about three of every four atoms.' }),
  N: F({ z: 7, symbol: 'N', name: 'Nitrogen', mass: 14.007, period: 2, group: 15, category: 'nonmetal', density: 0.0012506, meltK: 63, boilK: 77, phase: 'gas', color: '#c8d8ff', glow: '#d27cff', flame: null, flameName: null, ore: 'Air (78%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'Liquid nitrogen at 77 K is cold enough to freeze a flower so it shatters like glass.' }),
  O: F({ z: 8, symbol: 'O', name: 'Oxygen', mass: 15.999, period: 2, group: 16, category: 'nonmetal', density: 0.001429, meltK: 54, boilK: 90, phase: 'gas', color: '#bfe0ff', glow: null, flame: null, flameName: null, ore: 'Air (21%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'Liquid oxygen is pale blue and sticks to the poles of a strong magnet.' }),
  Ne: F({ z: 10, symbol: 'Ne', name: 'Neon', mass: 20.18, period: 2, group: 18, category: 'noble-gas', density: 0.0008999, meltK: 25, boilK: 27, phase: 'gas', color: '#ffd0c0', glow: '#ff5a1f', flame: null, flameName: null, ore: 'Air (0.0018%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'Real neon signs only glow orange-red; other colors come from other gases or coatings.' }),
  Na: F({ z: 11, symbol: 'Na', name: 'Sodium', mass: 22.99, period: 3, group: 1, category: 'alkali-metal', density: 0.968, meltK: 371, boilK: 1156, phase: 'solid', color: '#d8d8d0', glow: null, flame: '#ffc81e', flameName: 'bright yellow-orange', ore: 'Rock salt (halite)', oreColor: '#e8dcd0', method: 'electrolysis-molten', equation: '2NaCl → 2Na + Cl₂', fact: 'Sodium is soft enough to cut with a butter knife and reacts violently with water.' }),
  Al: F({ z: 13, symbol: 'Al', name: 'Aluminium', mass: 26.982, period: 3, group: 13, category: 'post-transition', density: 2.7, meltK: 933, boilK: 2792, phase: 'solid', color: '#c4cad0', glow: null, flame: null, flameName: null, ore: 'Bauxite', oreColor: '#b0603a', method: 'electrolysis-molten', equation: '2Al₂O₃ → 4Al + 3O₂', fact: 'Aluminium was once more precious than gold; Napoleon III served his best guests on aluminium plates.' }),
  Cl: F({ z: 17, symbol: 'Cl', name: 'Chlorine', mass: 35.45, period: 3, group: 17, category: 'halogen', density: 0.003214, meltK: 172, boilK: 239, phase: 'gas', color: '#c8e04a', glow: null, flame: null, flameName: null, ore: 'Brine (salt water)', oreColor: '#bcd8e8', method: 'electrolysis-water', equation: '2NaCl + 2H₂O → 2NaOH + H₂ + Cl₂', fact: 'Adding chlorine to drinking water since the early 1900s has saved millions of lives.' }),
  Ar: F({ z: 18, symbol: 'Ar', name: 'Argon', mass: 39.95, period: 3, group: 18, category: 'noble-gas', density: 0.0017837, meltK: 84, boilK: 87, phase: 'gas', color: '#d8c8ff', glow: '#b56cff', flame: null, flameName: null, ore: 'Air (0.93%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'Argon is almost 1% of every breath you take, far more than carbon dioxide.' }),
  Fe: F({ z: 26, symbol: 'Fe', name: 'Iron', mass: 55.845, period: 4, group: 8, category: 'transition-metal', density: 7.874, meltK: 1811, boilK: 3134, phase: 'solid', color: '#8a8d91', glow: null, flame: '#ffb347', flameName: 'orange-gold sparks', ore: 'Hematite, rust', oreColor: '#8b3a2a', method: 'smelting', equation: 'Fe₂O₃ + 3CO → 2Fe + 3CO₂', fact: 'Earth’s core is mostly iron, and it makes the planet’s magnetic field.' }),
  Cu: F({ z: 29, symbol: 'Cu', name: 'Copper', mass: 63.546, period: 4, group: 11, category: 'transition-metal', density: 8.96, meltK: 1358, boilK: 2835, phase: 'solid', color: '#c87533', glow: null, flame: '#3cd28c', flameName: 'green', ore: 'Chalcocite', oreColor: '#3a3d44', method: 'smelting', equation: 'Cu₂S + O₂ → 2Cu + SO₂', fact: 'The Statue of Liberty is made of copper; its green color is a patina that formed over decades.' }),
  Sn: F({ z: 50, symbol: 'Sn', name: 'Tin', mass: 118.71, period: 5, group: 14, category: 'post-transition', density: 7.287, meltK: 505, boilK: 2875, phase: 'solid', color: '#d4d6d8', glow: null, flame: '#a8c8ff', flameName: 'pale blue', ore: 'Cassiterite', oreColor: '#3b2a22', method: 'smelting', equation: 'SnO₂ + 2C → Sn + 2CO', fact: 'Bending a bar of tin makes a crackling sound called the tin cry.' }),
  Kr: F({ z: 36, symbol: 'Kr', name: 'Krypton', mass: 83.798, period: 4, group: 18, category: 'noble-gas', density: 0.003733, meltK: 116, boilK: 120, phase: 'gas', color: '#e0e8ff', glow: '#f0f0ff', flame: null, flameName: null, ore: 'Air (0.0001%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'From 1960 to 1983 the meter was defined by the orange-red light of krypton-86.' }),
  Xe: F({ z: 54, symbol: 'Xe', name: 'Xenon', mass: 131.29, period: 5, group: 18, category: 'noble-gas', density: 0.005887, meltK: 161, boilK: 165, phase: 'gas', color: '#d0e0ff', glow: '#6fa8ff', flame: null, flameName: null, ore: 'Air (0.000009%)', oreColor: '#cfe8ff', method: 'air-separation', equation: null, fact: 'Xenon flash lamps and car headlights glow a bright blue-white.' }),
};
