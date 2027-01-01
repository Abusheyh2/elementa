// Pixel periodic table component (owned by elements).
// API (see CONTRACT.md):
//   const t = createPeriodicTable(ctx, { compact: false, onSelect: (sym) => {} });
//   parent.appendChild(t.el);
//   t.getSlotRect(sym) t.refresh() t.highlight(sym) t.select(sym) t.destroy()

export const CATEGORY_COLORS = {
  'alkali-metal': '#e0604a',
  'alkaline-earth': '#f0a23c',
  'transition-metal': '#5b8fd9',
  'post-transition': '#5fc0b4',
  'metalloid': '#a6c44c',
  'nonmetal': '#6ad67c',
  'halogen': '#f2dc4e',
  'noble-gas': '#b57ef0',
  'lanthanide': '#f07fb4',
  'actinide': '#d0587a',
  'unknown': '#7d86a3',
};

export const CATEGORY_LABELS = {
  'alkali-metal': 'Alkali metal',
  'alkaline-earth': 'Alkaline earth',
  'transition-metal': 'Transition metal',
  'post-transition': 'Post-transition metal',
  'metalloid': 'Metalloid',
  'nonmetal': 'Nonmetal',
  'halogen': 'Halogen',
  'noble-gas': 'Noble gas',
  'lanthanide': 'Lanthanide',
  'actinide': 'Actinide',
  'unknown': 'Unknown',
};

export const categoryColor = (cat) => CATEGORY_COLORS[cat] || CATEGORY_COLORS.unknown;
export const categoryLabel = (cat) => CATEGORY_LABELS[cat] || 'Unknown';

// Fallback symbols so the table still renders if some element data is missing.
const FALLBACK_SYMBOLS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn '
  + 'Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm '
  + 'Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu '
  + 'Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');

// Grid position from atomic number (used only if xpos/ypos are missing).
export function gridPos(z) {
  if (z === 1) return { x: 1, y: 1 };
  if (z === 2) return { x: 18, y: 1 };
  const short = (start, y) => { const i = z - start; return { x: i < 2 ? i + 1 : i + 11, y }; };
  if (z <= 10) return short(3, 2);
  if (z <= 18) return short(11, 3);
  if (z <= 36) return { x: z - 18, y: 4 };
  if (z <= 54) return { x: z - 36, y: 5 };
  const heavy = (start, y, fy) => {
    const i = z - start;
    if (i < 2) return { x: i + 1, y };
    if (i < 17) return { x: i + 1, y: fy };   // f-block: xpos 3..17
    return { x: i - 13, y };                  // xpos 4..18
  };
  if (z <= 86) return heavy(55, 6, 9);
  return heavy(87, 7, 10);
}

/** Full list of 118 entries: real data where present, stubs otherwise. */
export function elementList(ctx) {
  const out = [];
  for (let z = 1; z <= 118; z++) {
    const e = (ctx.byZ && ctx.byZ(z)) || (ctx.ELEMENTS || []).find((x) => x.z === z);
    const p = gridPos(z);
    if (e) {
      out.push({ el: e, z, symbol: e.symbol, x: e.xpos || p.x, y: e.ypos || p.y, category: e.category || 'unknown' });
    } else {
      out.push({ el: null, z, symbol: FALLBACK_SYMBOLS[z - 1], x: p.x, y: p.y, category: 'unknown' });
    }
  }
  return out;
}

function hexA(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return `rgba(125,134,163,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const STYLE_ID = 'pt-style';
const CSS = `
.pt { color: var(--c-text); }
.pt-full { width: 100%; container-type: inline-size; }
.pt-compact { width: 100%; container-type: inline-size; }
.pt-grid { display: grid; position: relative; }
.pt-full .pt-grid { grid-template-columns: repeat(18, minmax(0, 1fr)); grid-template-rows: repeat(7, auto) max(4px, 1.4cqi) auto auto; gap: max(2px, .35cqi); }
.pt-compact .pt-grid { grid-template-columns: repeat(18, minmax(0, 1fr)); grid-template-rows: repeat(7, auto) max(4px, 1.2cqi) auto auto; gap: max(2px, .3cqi); }
.pt-cell { position: relative; border: 0; margin: 0; padding: 0; min-width: 0; cursor: pointer; user-select: none;
  font-family: var(--font-body); font-weight: 500; color: #0b0f1c; background: var(--cat);
  box-shadow: inset calc(var(--px) * -1) calc(var(--px) * -1) 0 rgba(0,0,0,.30), inset var(--px) var(--px) 0 rgba(255,255,255,.22);
  display: flex; align-items: center; justify-content: center; line-height: 1; border-radius: 0; }
.pt-full .pt-cell { aspect-ratio: 1 / 1.08; }
.pt-compact .pt-cell { aspect-ratio: 1 / 1; }
.pt-cell:hover { filter: brightness(1.18); }
.pt-cell:focus-visible { outline: var(--px) dashed var(--c-text); outline-offset: 1px; z-index: 2; }
.pt-cell .pt-s { font-weight: 500; }
.pt-full .pt-s { font-size: clamp(9px, 2.2cqi, 24px); }
.pt-compact .pt-s { font-size: clamp(9px, 2.1cqi, 18px); }
.pt-cell .pt-n { position: absolute; left: 8%; top: 6%; font-size: clamp(6px, .95cqi, 12px); opacity: .92; }
.pt-cell.locked { background: #0e1322; color: #7c86b3;
  box-shadow: inset 0 calc(var(--px) * -2) 0 var(--cat-dim), inset 0 0 0 var(--px) #1d2440; }
.pt-cell.locked:hover { background: #182039; filter: none; color: var(--c-muted); }
.pt-cell.locked .pt-n { opacity: 1; }
.pt-cell.sel { outline: var(--px) solid var(--c-gold); outline-offset: var(--px); z-index: 3;
  box-shadow: inset 0 0 0 var(--px) var(--c-gold), inset 0 0 0 calc(var(--px) * 2) #05070e; }
.pt-cell.locked.sel { color: var(--c-gold); }
.pt-cell.flash { z-index: 4; animation: pt-flash .9s steps(1, end) both; }
@keyframes pt-flash {
  0%   { transform: scale(1.35); filter: brightness(2.2); outline: var(--px) solid #fff; }
  15%  { transform: scale(1.15); filter: brightness(1.2); outline: var(--px) solid var(--c-gold); }
  30%  { transform: scale(1.3);  filter: brightness(2);   outline: var(--px) solid #fff; }
  45%  { transform: scale(1.1);  filter: brightness(1.2); outline: var(--px) solid var(--c-gold); }
  60%  { transform: scale(1.2);  filter: brightness(1.7); outline: var(--px) solid #fff; }
  80%  { transform: scale(1.05); filter: brightness(1.1); outline: var(--px) solid var(--c-gold); }
  100% { transform: none; filter: none; }
}
.pt-ph { display: flex; align-items: center; justify-content: center; color: var(--c-muted); font-size: clamp(6px, .9cqi, 11px);
  box-shadow: inset 0 0 0 var(--px) #1d2440; text-align: center; line-height: 1.1; }
.pt-legend { grid-column: 3 / 13; grid-row: 1 / 4; align-self: start; display: grid; grid-template-columns: repeat(3, auto);
  gap: max(2px, .45cqi) max(6px, 1.4cqi); padding: max(2px, .5cqi) max(4px, 1.2cqi); font-size: clamp(9px, 1.25cqi, 14px); color: var(--c-soft); justify-content: start; }
.pt-legend span { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.pt-legend i { display: inline-block; width: max(8px, 1.1cqi); height: max(8px, 1.1cqi); background: var(--cat); flex: none;
  box-shadow: inset -1px -1px 0 rgba(0,0,0,.35); }
.pt-legend i.lk { background: #0e1322; box-shadow: inset 0 0 0 var(--px) #2a3150; }
@container (max-width: 680px) {
  .pt-full .pt-grid { grid-template-rows: repeat(7, auto) 6px auto auto auto; }
  .pt-legend { grid-column: 1 / -1; grid-row: 11; margin-top: 8px; grid-template-columns: repeat(2, auto); padding: 0; font-size: 12px; }
  .pt-legend i { width: 10px; height: 10px; }
  .pt-ph { font-size: 0; }
}
@container (max-width: 470px) {
  .pt-cell .pt-n { display: none; }
  .pt-full .pt-s { font-size: clamp(8px, 3cqi, 14px); }
}
`;

function injectStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID; s.textContent = CSS;
  document.head.appendChild(s);
}

export function createPeriodicTable(ctx, { compact = false, onSelect } = {}) {
  injectStyle();
  const el = document.createElement('div');
  el.className = 'pt ' + (compact ? 'pt-compact' : 'pt-full');
  const grid = document.createElement('div');
  grid.className = 'pt-grid';
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', 'Periodic table');
  el.appendChild(grid);

  const list = elementList(ctx);
  const cells = new Map();   // symbol -> { btn, entry }
  let selected = null;
  const timers = new Set();

  if (!compact) {
    const legend = document.createElement('div');
    legend.className = 'pt-legend';
    for (const [cat, label] of Object.entries(CATEGORY_LABELS)) {
      if (cat === 'unknown') continue;
      const s = document.createElement('span');
      const i = document.createElement('i');
      i.style.setProperty('--cat', CATEGORY_COLORS[cat]);
      s.appendChild(i); s.appendChild(document.createTextNode(cat === 'post-transition' ? 'Post-transition' : label));
      legend.appendChild(s);
    }
    const lk = document.createElement('span');
    lk.innerHTML = '<i class="lk"></i>Locked';
    legend.appendChild(lk);
    grid.appendChild(legend);

    for (const [row, txt] of [[6, '57–71'], [7, '89–103']]) {
      const ph = document.createElement('div');
      ph.className = 'pt-ph';
      ph.style.gridColumn = '3'; ph.style.gridRow = String(row);
      ph.textContent = txt;
      grid.appendChild(ph);
    }
  }

  for (const entry of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pt-cell';
    btn.dataset.sym = entry.symbol;
    btn.style.gridColumn = String(entry.x);
    btn.style.gridRow = String(entry.y);
    const c = categoryColor(entry.category);
    btn.style.setProperty('--cat', c);
    btn.style.setProperty('--cat-dim', hexA(c, 0.55));
    grid.appendChild(btn);
    cells.set(entry.symbol, { btn, entry });
  }

  function paint(sym) {
    const c = cells.get(sym); if (!c) return;
    const { btn, entry } = c;
    const unlocked = !!(ctx.state && ctx.state.isUnlocked(sym));
    btn.classList.toggle('locked', !unlocked);
    const name = entry.el?.name || entry.symbol;
    if (unlocked) {
      btn.innerHTML = compact ? `<b class="pt-s"></b>` : `<span class="pt-n">${entry.z}</span><b class="pt-s"></b>`;
      btn.querySelector('.pt-s').textContent = entry.symbol;
      btn.title = `${name} (${entry.z})`;
      btn.setAttribute('aria-label', `${name}, atomic number ${entry.z}`);
    } else {
      btn.innerHTML = compact ? `<b class="pt-s">?</b>` : `<span class="pt-n">${entry.z}</span><b class="pt-s">?</b>`;
      btn.title = `Undiscovered element ${entry.z}`;
      btn.setAttribute('aria-label', `Undiscovered element, atomic number ${entry.z}`);
    }
  }

  function refresh() { for (const sym of cells.keys()) paint(sym); }

  function select(sym) {
    if (selected && cells.has(selected)) cells.get(selected).btn.classList.remove('sel');
    selected = cells.has(sym) ? sym : null;
    if (selected) cells.get(selected).btn.classList.add('sel');
  }

  function highlight(sym) {
    const c = cells.get(sym); if (!c) return;
    const b = c.btn;
    b.classList.remove('flash');
    void b.offsetWidth;   // restart the animation
    b.classList.add('flash');
    const t = setTimeout(() => { b.classList.remove('flash'); timers.delete(t); }, 950);
    timers.add(t);
  }

  function getSlotRect(sym) {
    const c = cells.get(sym);
    return c ? c.btn.getBoundingClientRect() : null;
  }

  function onClick(ev) {
    const btn = ev.target.closest('.pt-cell');
    if (!btn || !grid.contains(btn)) return;
    const sym = btn.dataset.sym;
    try { ctx.sfx?.click?.(); } catch (_) { /* ignore */ }
    select(sym);
    if (onSelect) onSelect(sym);
  }
  grid.addEventListener('click', onClick);

  refresh();

  return {
    el,
    getSlotRect,
    refresh,
    highlight,
    select,
    get selected() { return selected; },
    destroy() {
      grid.removeEventListener('click', onClick);
      timers.forEach(clearTimeout); timers.clear();
      el.remove();
      cells.clear();
    },
  };
}

// ---------------------------------------------------------------------------
// Electron configuration (shared chemistry helper, no Three.js dependency).
// Used by the elements screen (text) and the atom viewer (electron cloud).
const L_LETTER = 'spdf';
/** Colors per subshell type for the electron-cloud view and its legend. */
export const ORBITAL_COLORS = { s: '#6cc8ff', p: '#ffa54a', d: '#6ee08f', f: '#d08cff' };
const MADELUNG = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1], [5, 0], [4, 2], [5, 1], [6, 0],
  [4, 3], [5, 2], [6, 1], [7, 0], [5, 3], [6, 2], [7, 1]];
// Known ground-state exceptions to the Madelung rule: subshell -> electrons.
const EXCEPTIONS = {
  24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 },
  41: { '5s': 1, '4d': 4 }, 42: { '5s': 1, '4d': 5 }, 44: { '5s': 1, '4d': 7 }, 45: { '5s': 1, '4d': 8 },
  46: { '5s': 0, '4d': 10 }, 47: { '5s': 1, '4d': 10 },
  57: { '4f': 0, '5d': 1 }, 58: { '4f': 1, '5d': 1 }, 64: { '4f': 7, '5d': 1 },
  78: { '6s': 1, '5d': 9 }, 79: { '6s': 1, '5d': 10 },
  89: { '5f': 0, '6d': 1 }, 90: { '5f': 0, '6d': 2 }, 91: { '5f': 2, '6d': 1 }, 92: { '5f': 3, '6d': 1 },
  93: { '5f': 4, '6d': 1 }, 96: { '5f': 7, '6d': 1 }, 103: { '6d': 0, '7p': 1 },
};
const NOBLE = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k) => String(k).split('').map((d) => SUP[+d]).join('');

function madelungFill(z) {
  let left = z;
  return MADELUNG.map(([n, l]) => {
    const count = Math.max(0, Math.min(left, 2 * (2 * l + 1)));
    left -= count;
    return { n, l, label: `${n}${L_LETTER[l]}`, count };
  });
}

/**
 * Electron configuration of an element.
 * Returns { subshells: [{ n, l, label, count, valence }] (filling order, count > 0),
 *           full: '1s² 2s² 2p⁶ …', short: '[Ar] 3d⁶ 4s²' }
 * Valence = subshells outside the noble-gas core.
 */
export function electronConfig(element) {
  const z = Math.max(1, Math.min(118, (element && element.z) | 0));
  const subs = madelungFill(z);
  const byLabel = new Map(subs.map((s) => [s.label, s]));
  const ex = EXCEPTIONS[z];
  if (ex) for (const [lab, c] of Object.entries(ex)) if (byLabel.has(lab)) byLabel.get(lab).count = c;
  // Reconcile with the data's real shell counts if they differ (and add up).
  const shells = element && Array.isArray(element.shells) ? element.shells : null;
  if (shells && shells.reduce((a, b) => a + b, 0) === z) {
    const perN = (n) => subs.filter((s) => s.n === n).reduce((a, s) => a + s.count, 0);
    for (let guard = 0; guard < 40; guard++) {
      let excessN = 0, deficitN = 0;
      for (let n = 1; n <= 7; n++) {
        const d = perN(n) - (shells[n - 1] || 0);
        if (d > 0 && !excessN) excessN = n;
        if (d < 0 && !deficitN) deficitN = n;
      }
      if (!excessN || !deficitN) break;
      const from = subs.filter((s) => s.n === excessN && s.count > 0).pop();
      const to = subs.find((s) => s.n === deficitN && s.count < 2 * (2 * s.l + 1));
      if (!from || !to) break;
      from.count--; to.count++;
    }
  }
  const filled = subs.filter((s) => s.count > 0);
  const noble = NOBLE.find(([nz]) => nz < z);
  const core = noble ? new Map(madelungFill(noble[0]).map((s) => [s.label, s.count])) : new Map();
  const rest = [];
  for (const s of filled) {
    const extra = s.count - (core.get(s.label) || 0);
    s.valence = extra > 0 || !noble;
    if (extra > 0) rest.push({ ...s, count: extra });
  }
  rest.sort((a, b) => a.n - b.n || a.l - b.l);
  const full = filled.map((s) => s.label + sup(s.count)).join(' ');
  const short = noble ? [`[${noble[1]}]`, ...rest.map((s) => s.label + sup(s.count))].join(' ') : full;
  return { subshells: filled, full, short };
}

// Orbital names per l, in the same order the atom viewer samples them (Hund's filling order).
// Each entry is the subscript, rendered as e.g. 2p<sub>z</sub>.
export const ORBITAL_SUBS = [
  [''],
  ['z', 'x', 'y'],
  ['z²', 'xz', 'yz', 'xy', 'x²−y²'],
  ['z³', 'xz²', 'yz²', 'xyz', 'z(x²−y²)', 'x(x²−3y²)', 'y(3x²−y²)'],
];

/** Electrons in orbital i of a subshell holding `count` electrons (Hund's rule: singles first). */
export const orbitalOcc = (l, count, i) => {
  const m = 2 * l + 1;
  return count >= m + i + 1 ? 2 : (count > i ? 1 : 0);
};

/** Orbital box diagram: subshells (filling order) with their orbitals and occupancy. */
export function orbitalDiagram(element) {
  const cfg = electronConfig(element);
  return cfg.subshells.map((s) => ({
    ...s,
    type: 'spdf'[s.l],
    orbitals: ORBITAL_SUBS[s.l].map((sub, i) => ({ i, sub, occ: orbitalOcc(s.l, s.count, i) })),
  }));
}

/**
 * Default subshell to show in the electron-cloud view: the most interesting valence subshell.
 * Partly filled valence subshells win (highest l, then highest n), e.g. O → 2p, Fe → 3d, Na → 3s;
 * if all are full, the outermost one (highest n, then highest l), e.g. Ne → 2p.
 */
export function defaultSubshell(element) {
  const subs = electronConfig(element).subshells;
  const val = subs.filter((s) => s.valence);
  const pool = val.length ? val : subs;
  const partial = pool.filter((s) => s.count < 2 * (2 * s.l + 1));
  if (partial.length) return partial.sort((a, b) => b.l - a.l || b.n - a.n)[0].label;
  return pool.slice().sort((a, b) => b.n - a.n || b.l - a.l)[0].label;
}
