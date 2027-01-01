// Sandbox material table. Pure data + logic: no DOM, runs in node and in the worker.
//
// Material id 0 is air. Compounds take ids 1..99. Element with atomic number z gets id EL_BASE + z.
// Compounds have a fixed behaviour kind and explicit phase transitions (water -> ice / steam, ...).
// Elements are "dynamic": their kind (solid / liquid / gas) is derived from the cell temperature and
// the element's real meltK / boilK, so one material id covers all three phases.

export const AMBIENT = 298.15;
export const HEAT_PER_O2 = 70000;       // fuels give off nearly the same heat per oxygen used (Thornton's rule)
export const AIR_MOLAR = 28.97;          // g/mol, for gas buoyancy (ideal gas law)
export const EL_BASE = 100;             // ids must stay below 256 (stored in bytes)
export const MAX_ID = EL_BASE + 128;

export const KIND = Object.freeze({ EMPTY: 0, SOLID: 1, POWDER: 2, LIQUID: 3, GAS: 4, FIRE: 5, CHUNK: 6, DYN: 7 });
const K = KIND;

// Reaction classes: which special rule a dot runs (see sim.js react()).
const RULES = ['NONE', 'LAVA', 'SALT', 'ACID', 'SAND', 'BRINE', 'VENT', 'OIL', 'SMOKE', 'ALKALI', 'ALKEARTH', 'IRON', 'HYDROGEN', 'MAGNESIUM',
  'SOIL', 'MUD', 'SEED', 'PLANT', 'CEMENT', 'CO2', 'SOAP', 'BUBBLE', 'SODA', 'CHALK', 'BLUESTONE', 'CUSO4', 'LYE', 'INDICATOR', 'BATTERY', 'LAMP',
  'FAN', 'SOURCE', 'DRAIN', 'RADIO', 'SPARK'];
export const RC = Object.freeze(Object.fromEntries(RULES.map((k, i) => [k, i])));

// Picker groups, in order. Elements get their own periodic table.
export const GROUPS = [
  ['powder', 'Powders'], ['liquid', 'Liquids'], ['gas', 'Gases'], ['solid', 'Solids'], ['energy', 'Fire and blasts'], ['electric', 'Electric'], ['life', 'Life'], ['machine', 'Machines'],
];

// hc: heat capacity. hi / lo: [kelvin, target key, event code, latent heat]. At hi the dot stays at that temperature until it has
// taken up the latent heat, then it turns into the target; at lo it gives the heat back first. So no heat appears or vanishes.
// burn: { at: ignition K, ticks: how long a dot burns, T: flame K, catch: chance per touch, boom: pressure when it goes, out: [[key, chance], ...] }
// o2: oxygen one dot uses while it burns (a cell of fresh air holds 0.21); the heat follows from it, see HEAT_PER_O2.
// q: heat of fuels that bring their own oxygen.
// elec: conducts current. tough: air pressure that shatters it (0 = never), rubble: what it shatters into.
const COMPOUNDS = [
  // ---- powders
  { key: 'sand', g: 'powder', name: 'Sand', kind: K.POWDER, color: '#e3c88a', density: 1.6, cond: 0.03, hc: 1.6, rc: RC.SAND },
  { key: 'salt', g: 'powder', name: 'Salt', kind: K.POWDER, color: '#f3f1ea', density: 2.16, cond: 0.04, hc: 1.5, rc: RC.SALT },
  { key: 'soil', g: 'life', name: 'Soil', kind: K.POWDER, color: '#6b4a2f', density: 1.3, cond: 0.02, hc: 1.6, rc: RC.SOIL, slip: 0.4 },
  { key: 'rubble', g: 'powder', name: 'Gravel', kind: K.POWDER, color: '#8b8f99', density: 2.6, cond: 0.04, hc: 5, slip: 0.5, hi: [1500, 'lava', 'rock-melt', 1800] },
  { key: 'rust', g: 'powder', name: 'Rust', kind: K.POWDER, color: '#a9472b', density: 5.2, cond: 0.03, hc: 1.5 },
  { key: 'ash', g: 'powder', name: 'Ash', kind: K.POWDER, color: '#a29d97', density: 0.6, cond: 0.02, hc: 1, drag: 0.12 },
  { key: 'snow', g: 'powder', name: 'Snow', kind: K.POWDER, color: '#f4fbff', density: 0.3, cond: 0.02, hc: 2, placeT: 263, slip: 0.3, drag: 0.1, hi: [273.15, 'water', 'ice-melt', 70] },
  { key: 'chalk', g: 'powder', name: 'Chalk', kind: K.POWDER, color: '#fbfaf2', density: 2.7, cond: 0.03, hc: 1.6, rc: RC.CHALK },
  { key: 'soda', g: 'powder', name: 'Baking soda', kind: K.POWDER, color: '#eef0ff', density: 2.2, cond: 0.03, hc: 1.5, rc: RC.SODA },
  { key: 'bluestone', g: 'powder', name: 'Copper sulfate', kind: K.POWDER, color: '#2f7df0', density: 2.3, cond: 0.03, hc: 1.5, rc: RC.BLUESTONE },
  { key: 'cement', g: 'powder', name: 'Cement', kind: K.POWDER, color: '#b9b7ae', density: 1.5, cond: 0.03, hc: 1.6, rc: RC.CEMENT },
  { key: 'mgo', name: 'Magnesium oxide', kind: K.POWDER, color: '#f6f6f2', density: 3.58, cond: 0.03, hc: 1.5 },
  { key: 'alumina', name: 'Aluminium oxide', kind: K.POWDER, color: '#d9d4d0', density: 3.95, cond: 0.03, hc: 1.5 },
  // ---- liquids
  { key: 'water', g: 'liquid', name: 'Water', kind: K.LIQUID, color: '#3f7fe6', density: 1.0, cond: 0.05, hc: 4, lo: [273.15, 'ice', 'water-freeze', 70], hi: [373.15, 'steam', 'water-boil', 240] },
  { key: 'saltwater', g: 'liquid', name: 'Salt water', kind: K.LIQUID, color: '#4f9bc4', density: 1.03, cond: 0.05, hc: 4, rc: RC.BRINE, elec: 1, hi: [374.8, 'steam', 'brine-evaporate', 240] },
  { key: 'oil', g: 'liquid', name: 'Oil', kind: K.LIQUID, color: '#9a6a1e', density: 0.85, cond: 0.03, hc: 2.5, visc: 0.6, rc: RC.OIL,
    burn: { at: 530, o2: 0.2, ticks: 90, T: 1250, catch: 0.2, out: [['smoke', 0.3]] } },
  { key: 'acid', g: 'liquid', name: 'Acid (HCl)', kind: K.LIQUID, color: '#b8f040', density: 1.18, cond: 0.05, hc: 3.5, rc: RC.ACID, elec: 1, hi: [383, 'steam', 'acid-boil', 240] },
  { key: 'lye', g: 'liquid', name: 'Lye (NaOH)', kind: K.LIQUID, color: '#a9b6ff', density: 1.2, cond: 0.05, hc: 3.5, rc: RC.LYE, elec: 1, hi: [391, 'steam', 'acid-boil', 240] },
  { key: 'vinegar', g: 'liquid', name: 'Vinegar', kind: K.LIQUID, color: '#f0e3b0', density: 1.01, cond: 0.05, hc: 4, hi: [373.6, 'steam', 'acid-boil', 240] },
  { key: 'soap', g: 'liquid', name: 'Soapy water', kind: K.LIQUID, color: '#9fd8ff', density: 1.0, cond: 0.05, hc: 4, rc: RC.SOAP, hi: [373.15, 'steam', 'water-boil', 240] },
  { key: 'indicator', g: 'liquid', name: 'pH indicator', kind: K.LIQUID, color: '#3fbf5f', density: 1.0, cond: 0.05, hc: 4, rc: RC.INDICATOR, hi: [373.15, 'steam', 'acid-boil', 240] },
  { key: 'mud', g: 'life', name: 'Mud', kind: K.LIQUID, color: '#4b3221', density: 1.7, cond: 0.04, hc: 3, visc: 0.04, rc: RC.MUD },
  { key: 'lava', g: 'energy', name: 'Lava', kind: K.LIQUID, color: '#ff5a14', density: 2.6, cond: 0.02, hc: 5, placeT: 1500, glow: true, visc: 0.25, rc: RC.LAVA, lo: [1000, 'stone', 'lava-cool', 1800] },
  { key: 'cuso4', name: 'Copper sulfate solution', kind: K.LIQUID, color: '#1f8fe0', density: 1.1, cond: 0.05, hc: 4, rc: RC.CUSO4, elec: 1, hi: [375, 'bluestone', 'acid-boil', 240] },
  // ---- gases
  { key: 'steam', g: 'gas', name: 'Steam', kind: K.GAS, color: '#c9d6e6', molar: 18.02, cond: 0.02, hc: 0.6, placeT: 420, lo: [373.15, 'water', 'steam-condense', 240] },
  { key: 'smoke', g: 'gas', name: 'Smoke', kind: K.GAS, color: '#5a5a66', molar: 27, cond: 0.02, hc: 0.5, placeT: 420, rc: RC.SMOKE },
  { key: 'co2', g: 'gas', name: 'Carbon dioxide', kind: K.GAS, color: '#7f93a8', molar: 44.01, cond: 0.015, hc: 0.8, rc: RC.CO2, lo: [194.7, 'dryice', 'co2-freeze', 200] },
  { key: 'methane', g: 'gas', name: 'Methane', kind: K.GAS, color: '#b98f8f', molar: 16.04, cond: 0.02, hc: 0.8,
    burn: { at: 810, o2: 0.03, ticks: 4, T: 2000, catch: 0.5, boom: 1.1, out: [['co2', 0.3], ['steam', 0.4]] } },
  // ---- solids
  { key: 'stone', g: 'solid', name: 'Stone', kind: K.SOLID, color: '#7d818c', density: 2.7, cond: 0.05, hc: 5, tough: 14, rubble: 'rubble', hi: [1500, 'lava', 'rock-melt', 1800] },
  { key: 'concrete', g: 'solid', name: 'Concrete', kind: K.SOLID, color: '#a3a39c', density: 2.4, cond: 0.04, hc: 2, tough: 20, rubble: 'rubble' },
  { key: 'glass', g: 'solid', name: 'Glass', kind: K.SOLID, color: '#a6dde6', density: 2.5, cond: 0.03, hc: 2, tough: 5, rubble: 'sand' },
  { key: 'obsidian', g: 'solid', name: 'Obsidian', kind: K.SOLID, color: '#4a3a6a', density: 2.4, cond: 0.04, hc: 5, tough: 16, rubble: 'rubble', hi: [1500, 'lava', 'rock-melt', 1800] },
  { key: 'ice', g: 'solid', name: 'Ice', kind: K.SOLID, color: '#c4e8ff', density: 0.917, cond: 0.08, hc: 2, placeT: 258, buoyant: true, tough: 6, rubble: 'snow', hi: [273.15, 'water', 'ice-melt', 70] },
  { key: 'dryice', g: 'solid', name: 'Dry ice', kind: K.CHUNK, color: '#e6f2ff', density: 1.56, cond: 0.04, hc: 3, placeT: 190, hi: [194.7, 'co2', 'dry-ice', 200] },
  { key: 'wall', g: 'solid', name: 'Wall', kind: K.SOLID, color: '#5b6484', density: 9, cond: 0, hc: 9 },
  // ---- fire and blasts
  { key: 'fire', g: 'energy', name: 'Fire', kind: K.FIRE, color: '#ffb43a', cond: 0.2, hc: 0.15, placeT: 1150, glow: true },
  { key: 'spark', g: 'energy', name: 'Sparks', kind: K.FIRE, color: '#fff2a0', cond: 0.05, hc: 0.05, placeT: 1200, glow: true, rc: RC.SPARK },
  { key: 'gunpowder', g: 'energy', name: 'Gunpowder', kind: K.POWDER, color: '#6b6b70', density: 1.7, cond: 0.03, hc: 1,
    burn: { at: 700, ticks: 2, T: 2300, catch: 0.6, boom: 3.2, event: 'blast', out: [['smoke', 0.35]] } },
  { key: 'tnt', g: 'energy', name: 'TNT', kind: K.SOLID, color: '#c8402f', density: 1.65, cond: 0.02, hc: 1.4,
    burn: { at: 560, ticks: 1, T: 2800, catch: 0.5, boom: 11, event: 'blast', out: [['smoke', 0.2]] } },
  { key: 'fuse', g: 'energy', name: 'Fuse', kind: K.SOLID, color: '#b59a62', density: 1, cond: 0.005, hc: 1, burn: { at: 500, q: 900, ticks: 4, T: 1300, catch: 0.5, spread: 1, out: [['ash', 0.1]] } },
  { key: 'thermite', g: 'energy', name: 'Thermite', kind: K.POWDER, color: '#8a4636', density: 3.5, cond: 0.05, hc: 1.5,
    burn: { at: 1250, q: 4600, ticks: 30, T: 2750, catch: 0.25, event: 'thermite', out: [['@Fe', 0.55], ['alumina', 1]] } },
  { key: 'coal', g: 'energy', name: 'Coal', kind: K.POWDER, color: '#26262c', density: 1.35, cond: 0.03, hc: 1.5, slip: 0.5, burn: { at: 720, o2: 0.3, ticks: 700, T: 1400, catch: 0.05, out: [['co2', 0.6], ['ash', 0.5]] } },
  { key: 'vent', g: 'energy', name: 'Lava vent', kind: K.SOLID, color: '#c2300f', density: 3, cond: 0.05, hc: 5, placeT: 1600, glow: true, rc: RC.VENT },
  // ---- electric
  { key: 'wire', g: 'electric', name: 'Copper wire', kind: K.SOLID, color: '#d9824a', density: 8.96, cond: 0.16, hc: 1.5, elec: 1, hi: [1357.8, '@Cu', 'wire-melt', 0] },
  { key: 'battery', g: 'electric', name: 'Battery', kind: K.SOLID, color: '#4fbf6f', density: 3, cond: 0.03, hc: 2, rc: RC.BATTERY },
  { key: 'lamp', g: 'electric', name: 'Lamp', kind: K.SOLID, color: '#6a6440', density: 2.5, cond: 0.03, hc: 2, rc: RC.LAMP, tough: 5, rubble: 'sand' },
  // ---- life
  { key: 'seed', g: 'life', name: 'Seed', kind: K.POWDER, color: '#c9a24a', density: 1.1, cond: 0.02, hc: 1.5, rc: RC.SEED, burn: { at: 520, o2: 0.03, ticks: 40, T: 1100, catch: 0.1, out: [['ash', 0.4]] } },
  { key: 'plant', g: 'life', name: 'Plant', kind: K.SOLID, color: '#3fae4a', density: 0.8, cond: 0.01, hc: 3, rc: RC.PLANT, burn: { at: 540, o2: 0.05, ticks: 60, T: 1100, catch: 0.06, out: [['ash', 0.25], ['smoke', 0.4]] } },
  { key: 'wood', g: 'life', name: 'Wood', kind: K.SOLID, color: '#8b5a2b', density: 0.6, cond: 0.008, hc: 2, tough: 12, rubble: 'wood', burn: { at: 570, o2: 0.15, ticks: 260, T: 1150, catch: 0.1, out: [['ash', 0.4], ['smoke', 0.4]] } },
  // ---- machines
  { key: 'fan', g: 'machine', name: 'Fan', kind: K.SOLID, color: '#7fd0ff', density: 3, cond: 0, hc: 5, rc: RC.FAN },
  { key: 'source', g: 'machine', name: 'Copier', kind: K.SOLID, color: '#ffd166', density: 3, cond: 0, hc: 5, rc: RC.SOURCE },
  { key: 'drain', g: 'machine', name: 'Drain', kind: K.SOLID, color: '#30384f', density: 3, cond: 0, hc: 5, rc: RC.DRAIN },
  { key: 'bubble', name: 'Soap bubble', kind: K.GAS, color: '#bfe8ff', molar: 28, cond: 0.01, hc: 0.5, rc: RC.BUBBLE },
];

// Handy extra tiles: an element placed at a special temperature. [name, element, kelvin, group, color]
export const SPECIALS = [['Liquid nitrogen', 'N', 70, 'liquid', '#8fb4ff']];

const METAL_CATS = new Set(['alkali-metal', 'alkaline-earth', 'transition-metal', 'post-transition', 'lanthanide', 'actinide']);
// Metals less reactive than hydrogen: no reaction with hydrochloric acid.
const NOBLE_METALS = new Set(['Cu', 'Ag', 'Au', 'Pt', 'Pd', 'Hg', 'Ir', 'Os', 'Rh', 'Ru']);
const DIATOMIC = new Set(['H', 'N', 'O', 'F', 'Cl', 'Br', 'I']);
// elements that burn in air (ignition temperatures are approximate)
const BURN_EL = {
  C: { at: 970, o2: 0.3, ticks: 500, T: 1500, catch: 0.04, out: [['co2', 0.9]] },
  S: { at: 505, o2: 0.08, ticks: 90, T: 1200, catch: 0.1, out: [['smoke', 0.2]] },
  P: { at: 320, o2: 0.06, ticks: 50, T: 1600, catch: 0.3, out: [['smoke', 0.7]] },
  Mg: { at: 900, o2: 0.05, ticks: 70, T: 3000, catch: 0.15, event: 'mg-burn', out: [['mgo', 1]] },
  H: { at: 790, o2: 0.015, ticks: 2, T: 2300, catch: 0.6, boom: 1.2, out: [['steam', 0.5]] },
};
const COND_OVERRIDE = { Ag: 0.16, Cu: 0.16, Au: 0.15, Al: 0.14, W: 0.13, Pb: 0.06, Bi: 0.04, Hg: 0.05 };

export function hexToRgb(hex) {
  const h = String(hex || '#999999').replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  if (Number.isNaN(v)) return [0.6, 0.6, 0.6];
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}
export const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{3,8}$/i.test(s);

/**
 * Build the material table. `elements` is ctx.ELEMENTS (may be empty while data is loading).
 * Returns { defs[], byKey, id(key), elId(sym), kindOf(m,T), densityAt(m,T,k), nameAt(m,T), ...typed arrays }.
 */
export function buildMaterials(elements = []) {
  const defs = new Array(MAX_ID).fill(null);
  const T = {
    defs, byKey: {}, bySym: {},
    kind: new Uint8Array(MAX_ID), solidKind: new Uint8Array(MAX_ID), fixedKind: new Uint8Array(MAX_ID),
    meltK: new Float32Array(MAX_ID), boilK: new Float32Array(MAX_ID),
    density: new Float32Array(MAX_ID), liqDensity: new Float32Array(MAX_ID), molar: new Float32Array(MAX_ID),
    cond: new Float32Array(MAX_ID), sqrtCond: new Float32Array(MAX_ID), hc: new Float32Array(MAX_ID),
    loK: new Float32Array(MAX_ID), loTo: new Uint16Array(MAX_ID), hiK: new Float32Array(MAX_ID), hiTo: new Uint16Array(MAX_ID),
    burn: new Array(MAX_ID).fill(null), elec: new Uint8Array(MAX_ID), tough: new Float32Array(MAX_ID), rubble: new Uint8Array(MAX_ID),
    drag: new Float32Array(MAX_ID), slip: new Float32Array(MAX_ID), group: new Array(MAX_ID).fill(null), placeT: new Float32Array(MAX_ID), visc: new Float32Array(MAX_ID),
    rc: new Uint8Array(MAX_ID),
    inert: new Uint8Array(MAX_ID), halogen: new Uint8Array(MAX_ID), acidReactive: new Uint8Array(MAX_ID),
    isElement: new Uint8Array(MAX_ID), z: new Uint8Array(MAX_ID), violence: new Int8Array(MAX_ID),
    radHeat: new Float32Array(MAX_ID), decayP: new Float32Array(MAX_ID), glows: new Uint8Array(MAX_ID),
    hasFlame: new Uint8Array(MAX_ID), buoyant: new Uint8Array(MAX_ID),
    loEv: new Array(MAX_ID).fill(null), hiEv: new Array(MAX_ID).fill(null), hiL: new Float32Array(MAX_ID), loL: new Float32Array(MAX_ID),
    bond: new Float64Array(MAX_ID),        // heat stored in the state itself: a steam dot holds more than a water dot at 100 °C
    rgb: new Float32Array(MAX_ID * 3),     // sRGB 0..1 base color
    glowRgb: new Float32Array(MAX_ID * 3), // sRGB glow color (noble gases, radioactive) or base color
    flameRgb: new Float32Array(MAX_ID * 3),
  };
  T.cond[0] = 0.002; T.sqrtCond[0] = Math.sqrt(0.002); T.hc[0] = 0.5; // air

  const setRgb = (arr, id, hex) => { const c = hexToRgb(hex); arr[id * 3] = c[0]; arr[id * 3 + 1] = c[1]; arr[id * 3 + 2] = c[2]; };

  COMPOUNDS.forEach((c, i) => {
    const id = i + 1;
    if (c.key in T.byKey) throw new Error(`duplicate material ${c.key}`);
    const d = { ...c, id, element: null };
    defs[id] = d; T.byKey[c.key] = id;
    T.kind[id] = c.kind; T.fixedKind[id] = c.kind; T.solidKind[id] = c.kind;
    T.density[id] = c.density ?? 0; T.liqDensity[id] = c.density ?? 0; T.molar[id] = c.molar ?? 0;
    T.cond[id] = c.cond; T.sqrtCond[id] = Math.sqrt(c.cond); T.hc[id] = c.hc;
    T.elec[id] = c.elec ?? 0; T.tough[id] = c.tough ?? 0; T.drag[id] = c.drag ?? 0; T.slip[id] = c.slip ?? 0.8; T.group[id] = c.g || null; T.placeT[id] = c.placeT ?? AMBIENT; T.visc[id] = c.visc ?? 1;
    T.rc[id] = c.rc ?? RC.NONE;
    T.glows[id] = c.glow ? 1 : 0;
    T.buoyant[id] = c.buoyant ? 1 : 0;
    setRgb(T.rgb, id, c.color); setRgb(T.glowRgb, id, c.color);
  });
  for (const el of elements || []) {
    if (!el || !el.z || el.z > 127) continue;
    const id = EL_BASE + el.z;
    const cat = el.category || 'unknown';
    const metal = METAL_CATS.has(cat);
    const molar = (el.mass || el.z * 2.5) * (DIATOMIC.has(el.symbol) ? 2 : 1);
    const solidKind = (cat === 'nonmetal' || cat === 'halogen') ? K.POWDER : K.CHUNK;
    const fixed = el.phase === 'gas' ? K.GAS : el.phase === 'liquid' ? K.LIQUID : solidKind;
    // Condensed density: gases at STP have a gas density in the data, so estimate their liquid density.
    const dens = el.phase === 'gas' ? Math.min(5, Math.max(0.07, 0.032 * molar)) : (el.density ?? 5);
    const cond = COND_OVERRIDE[el.symbol] ?? (metal ? 0.1 : cat === 'metalloid' ? 0.06 : 0.015);
    const flameOk = isHex(el.flame) && el.flameName !== 'none';
    const d = {
      id, key: el.symbol, name: el.name, element: el, sym: el.symbol, color: el.color || '#9aa0aa',
      kind: K.DYN, category: cat, glow: el.glow || null,
    };
    defs[id] = d; T.bySym[el.symbol] = id; T.byKey[el.symbol] = id;
    T.kind[id] = K.DYN; T.solidKind[id] = solidKind; T.fixedKind[id] = fixed;
    T.meltK[id] = el.meltK ?? 0; T.boilK[id] = el.boilK ?? 0;
    T.density[id] = dens; T.liqDensity[id] = dens * 0.94; T.molar[id] = molar;
    T.cond[id] = cond; T.sqrtCond[id] = Math.sqrt(cond); T.hc[id] = metal ? 1.5 : 1.2;
    T.placeT[id] = AMBIENT; T.visc[id] = el.symbol === 'Hg' ? 1 : 0.8; T.slip[id] = 0.35;
    T.elec[id] = metal || el.symbol === 'C' ? 1 : 0;
    T.isElement[id] = 1; T.z[id] = el.z;
    T.inert[id] = cat === 'noble-gas' ? 1 : 0;
    T.halogen[id] = cat === 'halogen' ? 1 : 0;
    T.acidReactive[id] = metal && cat !== 'alkali-metal' && !NOBLE_METALS.has(el.symbol) ? 1 : 0;
    T.hasFlame[id] = flameOk ? 1 : 0;
    if (cat === 'alkali-metal') { T.rc[id] = RC.ALKALI; T.violence[id] = Math.max(0, Math.min(4, (el.period || 3) - 2)); }
    else if (el.symbol === 'Mg') T.rc[id] = RC.MAGNESIUM;
    else if (cat === 'alkaline-earth' && el.symbol !== 'Be') { T.rc[id] = RC.ALKEARTH; T.violence[id] = -1; }
    else if (el.symbol === 'Fe') T.rc[id] = RC.IRON;
    else if (el.symbol === 'H') T.rc[id] = RC.HYDROGEN;
    if (el.radioactive) {
      const hl = el.halfLifeSec ?? 1e18;
      const lg = Math.log10(Math.max(1e-9, hl));
      T.radHeat[id] = Math.min(12, Math.max(0.3, 0.3 + (17 - lg) * 0.5)); // K per tick: shorter half-life = hotter
      // One tick = 10 game seconds, so short-lived isotopes decay in view; years-long ones effectively never.
      T.decayP[id] = hl < 1e7 ? 1 - Math.pow(2, -10 / hl) : 0;
    }
    T.glows[id] = el.glow && el.radioactive ? 1 : 0;
    setRgb(T.rgb, id, d.color);
    setRgb(T.glowRgb, id, el.glow || d.color);
    if (flameOk) setRgb(T.flameRgb, id, el.flame);
  }

  // links between materials, once every key exists ('@Fe' = the element iron)
  const find = (k) => (k[0] === '@' ? T.bySym[k.slice(1)] : T.byKey[k]) || 0;
  const link = (id, b) => { if (b) T.burn[id] = { spread: 0, boom: 0, o2: 0, ...b, q: b.q || (b.o2 || 0) * HEAT_PER_O2, out: b.out.map(([k, p]) => [find(k), p]) }; };
  COMPOUNDS.forEach((c, i) => {
    const id = i + 1;
    if (c.lo) { T.loK[id] = c.lo[0]; T.loTo[id] = find(c.lo[1]); T.loEv[id] = c.lo[2]; T.loL[id] = c.lo[3] || 0; }
    if (c.hi) { T.hiK[id] = c.hi[0]; T.hiTo[id] = find(c.hi[1]); T.hiEv[id] = c.hi[2]; T.hiL[id] = c.hi[3] || 0; }
    if (c.rubble) T.rubble[id] = find(c.rubble);
    link(id, c.burn);
  });
  for (const [sym, b] of Object.entries(BURN_EL)) if (T.bySym[sym]) link(T.bySym[sym], b);

  // Follow the transitions and give every state its stored heat, so that heat before = heat after + latent heat.
  const done = new Set(['water', 'stone', 'co2', 'bluestone', 'cuso4'].map((k) => T.byKey[k]));
  for (let pass = 0; pass < 4; pass++) for (let id = 1; id < EL_BASE; id++) {
    for (const [K0, to, L] of [[T.hiK[id], T.hiTo[id], T.hiL[id]], [T.loK[id], T.loTo[id], -T.loL[id]]]) {
      if (!K0 || !to) continue;
      const jump = (T.hc[id] - T.hc[to]) * (K0 - AMBIENT) + L;       // bond[to] - bond[id]
      if (done.has(id) && !done.has(to)) { T.bond[to] = T.bond[id] + jump; done.add(to); } else if (!done.has(id) && done.has(to)) { T.bond[id] = T.bond[to] - jump; done.add(id); }
    }
  }

  const { kind, boilK, meltK, fixedKind, solidKind: sk, molar: mol, density, liqDensity } = T;

  /** Behaviour kind of material m at temperature t (kelvin). */
  T.kindOf = function kindOf(m, t) {
    const k = kind[m];
    if (k !== K.DYN) return k;
    const b = boilK[m], mk = meltK[m];
    if (b > 0 && t >= b) return K.GAS;
    if (mk > 0 && t >= mk) return K.LIQUID;
    if (b === 0 && mk === 0) return fixedKind[m];
    if (mk === 0 && fixedKind[m] === K.GAS) return K.LIQUID; // e.g. helium below its boiling point
    return sk[m];
  };
  /** Density in g/cm3 at temperature t; gases follow the ideal gas law. */
  T.densityAt = function densityAt(m, t, k) {
    if (k === K.GAS || k === K.FIRE) return (mol[m] || AIR_MOLAR) / 22414 * 273.15 / Math.max(t, 20);
    if (k === K.LIQUID && kind[m] === K.DYN) return liqDensity[m];
    return density[m];
  };
  T.id = (key) => T.byKey[key] || 0;
  T.elId = (sym) => T.bySym[sym] || 0;
  T.nameAt = function nameAt(m, t) {
    if (m === 0) return 'Air';
    const d = defs[m]; if (!d) return 'Unknown';
    if (!d.element) return d.name;
    const k = T.kindOf(m, t);
    return `${d.name} (${k === K.GAS ? 'gas' : k === K.LIQUID ? 'liquid' : 'solid'})`;
  };
  /** Compounds of one picker group, in table order. */
  T.inGroup = (g) => defs.filter((d) => d && !d.element && d.g === g);
  return T;
}
