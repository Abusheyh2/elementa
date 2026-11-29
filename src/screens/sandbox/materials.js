// Sandbox material table. Pure data + logic: no DOM, no three.js, runs in node and in the worker.
//
// Material id 0 is air. Compounds take ids 1..31. Element with atomic number z gets id EL_BASE + z.
// Compounds have a fixed behaviour kind and explicit phase transitions (water -> ice / steam, ...).
// Elements are "dynamic": their kind (solid / liquid / gas) is derived from the cell temperature and
// the element's real meltK / boilK, so one material id covers all three phases.

export const AMBIENT = 298.15;
export const AIR_MOLAR = 28.97;          // g/mol, for gas buoyancy (ideal gas law)
export const EL_BASE = 32;
export const MAX_ID = EL_BASE + 128;

export const KIND = Object.freeze({ EMPTY: 0, SOLID: 1, POWDER: 2, LIQUID: 3, GAS: 4, FIRE: 5, CHUNK: 6, DYN: 7 });
const K = KIND;

// Reaction classes: which special rule a cell runs each tick.
export const RC = Object.freeze({
  NONE: 0, LAVA: 1, SALT: 2, ACID: 3, SAND: 4, BRINE: 5, VENT: 6, OIL: 7, SMOKE: 8,
  ALKALI: 9, ALKEARTH: 10, IRON: 11, HYDROGEN: 12, MAGNESIUM: 13,
});

// hi / lo: [kelvin, target key, event code]. A cell above hi (or below lo) turns into the target.
const COMPOUNDS = [
  { key: 'stone', name: 'Stone', kind: K.SOLID, color: '#7d818c', density: 2.7, cond: 0.05, hc: 2, hi: [1500, 'lava', 'rock-melt'] },
  { key: 'sand', name: 'Sand', kind: K.POWDER, color: '#e3c88a', density: 1.6, cond: 0.03, hc: 1.6, rc: RC.SAND },
  { key: 'water', name: 'Water', kind: K.LIQUID, color: '#3f7fe6', density: 1.0, cond: 0.05, hc: 4,
    lo: [273.15, 'ice', 'water-freeze'], hi: [373.15, 'steam', 'water-boil'] },
  { key: 'ice', name: 'Ice', kind: K.SOLID, color: '#c4e8ff', density: 0.917, cond: 0.08, hc: 2, placeT: 258, buoyant: true,
    hi: [273.15, 'water', 'ice-melt'] },
  { key: 'steam', name: 'Steam', kind: K.GAS, color: '#e6eef5', molar: 18.02, cond: 0.02, hc: 0.6, placeT: 393,
    escape: 0.05, relax: 0.02, lo: [373.15, 'water', 'steam-condense'] },
  { key: 'lava', name: 'Lava', kind: K.LIQUID, color: '#ff5a14', density: 2.6, cond: 0.02, hc: 20, placeT: 1500,
    glow: true, visc: 0.3, rc: RC.LAVA, lo: [1000, 'stone', 'lava-cool'] },
  { key: 'obsidian', name: 'Obsidian', kind: K.SOLID, color: '#3a2b55', density: 2.4, cond: 0.04, hc: 2, hi: [1500, 'lava', 'rock-melt'] },
  { key: 'wood', name: 'Wood', kind: K.SOLID, color: '#8b5a2b', density: 0.6, cond: 0.008, hc: 2, ignite: 570 },
  { key: 'fire', name: 'Fire', kind: K.FIRE, color: '#ffb43a', cond: 0.2, hc: 1, placeT: 1150, glow: true },
  { key: 'smoke', name: 'Smoke', kind: K.GAS, color: '#5a5a66', molar: 27, cond: 0.02, hc: 0.5, placeT: 420,
    escape: 0.15, relax: 0.03, rc: RC.SMOKE },
  { key: 'ash', name: 'Ash', kind: K.POWDER, color: '#a29d97', density: 0.6, cond: 0.02, hc: 1 },
  { key: 'rust', name: 'Rust', kind: K.POWDER, color: '#a9472b', density: 5.2, cond: 0.03, hc: 1.5 },
  { key: 'salt', name: 'Salt', kind: K.POWDER, color: '#f3f1ea', density: 2.16, cond: 0.04, hc: 1.5, rc: RC.SALT },
  { key: 'saltwater', name: 'Salt water', kind: K.LIQUID, color: '#4f9bc4', density: 1.03, cond: 0.05, hc: 4, rc: RC.BRINE },
  { key: 'glass', name: 'Glass', kind: K.SOLID, color: '#a6dde6', density: 2.5, cond: 0.03, hc: 2 },
  { key: 'oil', name: 'Oil', kind: K.LIQUID, color: '#9a6a1e', density: 0.85, cond: 0.03, hc: 2.5, ignite: 530, visc: 0.7, rc: RC.OIL },
  { key: 'acid', name: 'Acid (HCl)', kind: K.LIQUID, color: '#b8f040', density: 1.18, cond: 0.05, hc: 3.5, rc: RC.ACID,
    hi: [383, 'steam', 'acid-boil'] },
  { key: 'mgo', name: 'Magnesium oxide', kind: K.POWDER, color: '#f6f6f2', density: 3.58, cond: 0.03, hc: 1.5, hidden: true },
  { key: 'vent', name: 'Lava vent', kind: K.SOLID, color: '#c2300f', density: 3, cond: 0.05, hc: 10, placeT: 1600,
    glow: true, rc: RC.VENT, hidden: true },
];

// Order of compound tiles in the hotbar.
export const HOTBAR_ORDER = ['sand', 'water', 'stone', 'lava', 'wood', 'fire', 'ice', 'oil', 'salt', 'saltwater',
  'acid', 'glass', 'obsidian', 'rust', 'ash', 'steam', 'smoke'];

const METAL_CATS = new Set(['alkali-metal', 'alkaline-earth', 'transition-metal', 'post-transition', 'lanthanide', 'actinide']);
// Metals less reactive than hydrogen: no reaction with hydrochloric acid.
const NOBLE_METALS = new Set(['Cu', 'Ag', 'Au', 'Pt', 'Pd', 'Hg', 'Ir', 'Os', 'Rh', 'Ru']);
const DIATOMIC = new Set(['H', 'N', 'O', 'F', 'Cl', 'Br', 'I']);
const BURN_K = { C: 700, S: 505, P: 320 };          // ignition temperatures (approx.)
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
    ignite: new Float32Array(MAX_ID), placeT: new Float32Array(MAX_ID), visc: new Float32Array(MAX_ID),
    escape: new Float32Array(MAX_ID), relax: new Float32Array(MAX_ID), rc: new Uint8Array(MAX_ID),
    inert: new Uint8Array(MAX_ID), halogen: new Uint8Array(MAX_ID), acidReactive: new Uint8Array(MAX_ID),
    isElement: new Uint8Array(MAX_ID), z: new Uint8Array(MAX_ID), violence: new Int8Array(MAX_ID),
    radHeat: new Float32Array(MAX_ID), decayP: new Float32Array(MAX_ID), glowMesh: new Uint8Array(MAX_ID),
    hasFlame: new Uint8Array(MAX_ID), buoyant: new Uint8Array(MAX_ID),
    loEv: new Array(MAX_ID).fill(null), hiEv: new Array(MAX_ID).fill(null),
    rgb: new Float32Array(MAX_ID * 3),     // sRGB 0..1 base color
    glowRgb: new Float32Array(MAX_ID * 3), // sRGB glow color (noble gases, radioactive) or base color
    flameRgb: new Float32Array(MAX_ID * 3),
  };
  T.cond[0] = 0.002; T.sqrtCond[0] = Math.sqrt(0.002); T.hc[0] = 0.5; // air

  const setRgb = (arr, id, hex) => { const c = hexToRgb(hex); arr[id * 3] = c[0]; arr[id * 3 + 1] = c[1]; arr[id * 3 + 2] = c[2]; };

  COMPOUNDS.forEach((c, i) => {
    const id = i + 1;
    const d = { ...c, id, element: null };
    defs[id] = d; T.byKey[c.key] = id;
    T.kind[id] = c.kind; T.fixedKind[id] = c.kind; T.solidKind[id] = c.kind;
    T.density[id] = c.density ?? 0; T.liqDensity[id] = c.density ?? 0; T.molar[id] = c.molar ?? 0;
    T.cond[id] = c.cond; T.sqrtCond[id] = Math.sqrt(c.cond); T.hc[id] = c.hc;
    T.ignite[id] = c.ignite ?? 0; T.placeT[id] = c.placeT ?? AMBIENT; T.visc[id] = c.visc ?? 1;
    T.escape[id] = c.escape ?? 0.002; T.relax[id] = c.relax ?? 0; T.rc[id] = c.rc ?? RC.NONE;
    T.glowMesh[id] = c.glow ? 1 : 0;
    T.buoyant[id] = c.buoyant ? 1 : 0;
    setRgb(T.rgb, id, c.color); setRgb(T.glowRgb, id, c.color);
  });
  // resolve transitions after all keys exist
  COMPOUNDS.forEach((c, i) => {
    const id = i + 1;
    if (c.lo) { T.loK[id] = c.lo[0]; T.loTo[id] = T.byKey[c.lo[1]]; T.loEv[id] = c.lo[2]; }
    if (c.hi) { T.hiK[id] = c.hi[0]; T.hiTo[id] = T.byKey[c.hi[1]]; T.hiEv[id] = c.hi[2]; }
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
    T.placeT[id] = AMBIENT; T.visc[id] = el.symbol === 'Hg' ? 1 : 0.8; T.escape[id] = 0.003; T.relax[id] = 0.01;
    T.ignite[id] = BURN_K[el.symbol] ?? 0;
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
    // Radioactive solids with a glow color and noble gases render in the unlit "glow" mesh.
    T.glowMesh[id] = (el.glow && (el.radioactive || cat === 'noble-gas')) ? 1 : 0;
    setRgb(T.rgb, id, d.color);
    setRgb(T.glowRgb, id, el.glow || d.color);
    if (flameOk) setRgb(T.flameRgb, id, el.flame);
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
  /** Compound defs in hotbar order. */
  T.hotbar = () => HOTBAR_ORDER.map((k) => defs[T.byKey[k]]).filter(Boolean);
  return T;
}
