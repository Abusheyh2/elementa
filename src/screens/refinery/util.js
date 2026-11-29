// Pure helpers for the refinery (no DOM, no three.js) so they can be tested in node.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToHex = ([r, g, b]) =>
  '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

export function mixHex(a, b, t) {
  const A = hexToRgb(a) || [0, 0, 0];
  const B = hexToRgb(b) || [0, 0, 0];
  return rgbToHex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]);
}

/** Valid '#rrggbb' color or the fallback (data uses null / 'none' for "no color"). */
export function colorOr(c, fallback) {
  return hexToRgb(c) ? c : fallback;
}

// Incandescence colors keyed by kelvin, tuned to forge/steel color charts.
// Below the Draper point (~798 K) hot objects give off almost no visible light.
const BB_STOPS = [
  [798, '#2a0400'],
  [900, '#6e0e00'],
  [1000, '#b31800'],
  [1150, '#f23a00'],
  [1300, '#ff6e0c'],
  [1450, '#ffa024'],
  [1600, '#ffcc4e'],
  [1800, '#ffeb9a'],
  [2100, '#fff8e6'],
  [3000, '#f4f6ff'],
  [6000, '#dde6ff'],
];
export const DRAPER_K = 798;

/** Black-body glow color for a temperature in kelvin, as '#rrggbb'. */
export function blackbodyHex(K) {
  if (!(K > BB_STOPS[0][0])) return BB_STOPS[0][1];
  for (let i = 1; i < BB_STOPS.length; i++) {
    const [k1, c1] = BB_STOPS[i];
    if (K <= k1) {
      const [k0, c0] = BB_STOPS[i - 1];
      return mixHex(c0, c1, (K - k0) / (k1 - k0));
    }
  }
  return BB_STOPS[BB_STOPS.length - 1][1];
}

/** 0..1 how brightly something glows at K (0 below ~750 K, ~1 white hot). */
export function glowIntensity(K) {
  return smooth((K - 750) / 1150);
}

/** Chiptune pitch for an element: light atoms squeak, heavy atoms rumble. */
export function pitchForMass(mass) {
  const m = Math.max(1, Number(mass) || 50);
  return Math.round(clamp(1400 * Math.pow(m, -0.28), 140, 1600));
}

/** Target furnace/melt temperature for a melting point: a margin above it. */
export function targetTemp(meltK) {
  const m = Number(meltK) || 1200;
  return Math.round(m + Math.max(80, m * 0.07));
}

// ---------------------------------------------------------------------------
// Chemical formulas & equations
// ---------------------------------------------------------------------------
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const SUP_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g;

export function normalizeFormula(s) {
  return String(s || '').replace(/[₀-₉]/g, (c) => SUB[c]).replace(SUP_RE, '');
}

/** 'Fe₂O₃' -> ['Fe','Fe','O','O','O']; null if it can't be parsed. Supports (...)n groups. */
export function parseFormula(raw, isSymbol = () => true) {
  let s = normalizeFormula(raw).replace(/\((s|l|g|aq)\)/g, '').replace(/\s+/g, '');
  s = s.split(/[·*.]/)[0];
  if (!s || /[^A-Za-z0-9()[\]]/.test(s)) return null;
  let i = 0;
  const num = () => { let d = ''; while (i < s.length && /\d/.test(s[i])) d += s[i++]; return d ? parseInt(d, 10) : 1; };
  const group = (closer) => {
    const out = [];
    while (i < s.length) {
      const c = s[i];
      if (c === '(' || c === '[') {
        i++;
        const inner = group(c === '(' ? ')' : ']');
        if (!inner) return null;
        const n = num();
        for (let k = 0; k < n; k++) out.push(...inner);
      } else if (c === ')' || c === ']') {
        if (c !== closer) return null;
        i++;
        return out;
      } else if (/[A-Z]/.test(c)) {
        let sym = c; i++;
        if (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
        if (!isSymbol(sym)) return null;
        const n = num();
        for (let k = 0; k < n; k++) out.push(sym);
      } else return null;
    }
    return closer ? null : out;
  };
  const atoms = group(null);
  return atoms && atoms.length ? atoms : null;
}

const IGNORE_TERM = /^(heat|energy|light|Δ|electricity|current|\d*e-?)$/i;

function parseSide(side, isSymbol) {
  const terms = [];
  for (let t of side.split(/\s\+\s|\s\+|\+\s/)) {
    t = t.trim();
    if (!t) continue;
    const plain = normalizeFormula(t).replace(/\s+/g, '');
    if (IGNORE_TERM.test(plain)) continue;
    const m = /^(\d+)?(.+)$/.exec(plain);
    const coef = m[1] ? parseInt(m[1], 10) : 1;
    const atoms = parseFormula(m[2], isSymbol);
    if (!atoms) return null;
    terms.push({ coef, formula: t.replace(/^[\d\s]+/, '').replace(/\((s|l|g|aq)\)/g, '').trim(), atoms });
  }
  return terms.length ? terms : null;
}

const countAtoms = (terms) => {
  const c = {};
  for (const t of terms) for (const a of t.atoms) c[a] = (c[a] || 0) + t.coef;
  return c;
};

/**
 * Parse a (unicode) equation like 'Fe₂O₃ + 3CO → 2Fe + 3CO₂'.
 * If it has several stages ('…; …'), pick the one producing `target` as a pure element.
 * Returns { reactants, products, balanced, text } or null.
 */
export function parseEquation(eq, target = null, isSymbol = () => true) {
  if (!eq) return null;
  const parts = String(eq).split(/;|\n|,\s(?=[A-Z0-9])/).map((p) => p.trim()).filter(Boolean);
  const parsed = [];
  for (const p of parts) {
    const sides = p.split(/→|->|⟶|=>|=/);
    if (sides.length !== 2) continue;
    const reactants = parseSide(sides[0], isSymbol);
    const products = parseSide(sides[1], isSymbol);
    if (!reactants || !products) continue;
    const a = countAtoms(reactants); const b = countAtoms(products);
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    const balanced = [...keys].every((k) => a[k] === b[k]);
    parsed.push({ reactants, products, balanced, text: p });
  }
  if (!parsed.length) return null;
  if (target) {
    const hit = parsed.find((e) => e.products.some((t) => t.atoms.every((x) => x === target)));
    if (hit) return hit;
  }
  return parsed[0];
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------
/** purity from a list of { value 0..1, weight in % } scores. */
export function purityFrom(scores) {
  let p = 99.9;
  for (const s of scores) p -= s.weight * (1 - clamp(s.value));
  return Math.round(clamp(p, 50, 99.9) * 10) / 10;
}

export function gradeFor(purity) {
  if (purity >= 99) return 'Master refiner';
  if (purity >= 95) return 'Skilled refiner';
  if (purity >= 85) return 'Apprentice';
  return 'Rough batch';
}

/** Which of several gases is boiling off at temperature K (the highest boilK <= K). */
export function boilingAt(K, gases) {
  let best = null;
  for (const g of gases) if (g.boilK <= K + 0.5 && (!best || g.boilK > best.boilK)) best = g;
  return best;
}

/**
 * Furnace/heater model. pump() adds a burst of air/heat that fades; temperature
 * rises toward an equilibrium and slowly cools back to ambient when you stop.
 */
export function createHeater({ ambient = 300, max = 2000, gain = 0.45, cool = 0.1, kick = 0.2, tau = 0.5 } = {}) {
  let u = 0; let f = 0;
  return {
    get T() { return ambient + u * (max - ambient); },
    get fire() { return f; },
    pump() { f = Math.min(1.2, f + kick); },
    update(dt) {
      f *= Math.exp(-dt / tau);
      u = clamp(u + (gain * f - cool * u) * dt);
      return ambient + u * (max - ambient);
    },
    set(T) { u = clamp((T - ambient) / (max - ambient)); },
  };
}

/** Band-hold scoring: time inside vs outside the target band once first reached. */
export function createBandScore(lo, hi) {
  let reached = false; let inT = 0; let outT = 0; let overT = 0;
  return {
    update(T, dt) {
      const inside = T >= lo && T <= hi;
      if (inside) reached = true;
      if (!reached) return inside;
      if (inside) inT += dt; else if (T > hi) overT += dt; else outT += dt;
      return inside;
    },
    get inside() { return inT; },
    get score() { const tot = inT + outT * 0.6 + overT; return tot > 0 ? inT / tot : 1; },
  };
}
