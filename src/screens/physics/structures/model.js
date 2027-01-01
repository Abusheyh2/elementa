// Designs: editing operations, templates, missions. Pure JS, no DOM.
// Coordinates are metres, snapped to SNAP. Joints on the ground get a support by themselves.
import { MATERIALS } from './materials.js';

export const SNAP = 0.5, MAX_BARS = 120, MAX_BAR = 12;
export const snap = (v) => Math.round(v / SNAP) * SNAP;
const DEPTH = 8, ISLAND = -3;

export const SITES = {
  flat: { name: 'Flat ground', groundY: () => 0, view: [-4, -1.5, 14, 13] },
  gap: { name: 'River gap', ...river(12) },
  // the bridge levels; sites without a name are not offered as an empty board
  river6: river(6), river12: river(12), boats: river(12, { closed: 'below' }), lines: river(12, { closed: 'above' }), hill: river(12, { rise: 2 }), island: river(24, { island: [11, 13] }), river18: river(18), river30: river(30),
};
/** A river of that width. rise: how much higher the far bank is. island: from, to. closed: no bars 'below' or 'above' the road. */
function river(gap, { rise = 0, island = null, closed = null } = {}) {
  const groundY = (x) => (x < 0.01 ? 0 : x > gap - 0.01 ? rise : island && x > island[0] - 0.01 && x < island[1] + 0.01 ? ISLAND : -DEPTH);
  return { gap, rise, island: island && [...island, ISLAND], closed, bed: -DEPTH, groundY, view: [-4, -6, gap + 4, 6 + rise] };
}

export const emptyDesign = (site = 'flat') => ({ v: 1, site, nextId: 1, nodes: [], bars: [] });
const newId = (d) => d.nextId++;
export const nodeById = (d, id) => d.nodes.find((n) => n.id === id);
export const nodeAt = (d, x, y) => d.nodes.find((n) => Math.abs(n.x - x) < 0.01 && Math.abs(n.y - y) < 0.01);
export const onGround = (d, x, y) => Math.abs(y - SITES[d.site].groundY(x)) < 0.01;
export const barLength = (d, b) => { const p = nodeById(d, b.a), q = nodeById(d, b.b); return Math.hypot(q.x - p.x, q.y - p.y); };

/** Distance from a point to a bar, and how far along it (0..1). */
export function barDistance(d, b, x, y) {
  const p = nodeById(d, b.a), q = nodeById(d, b.b), dx = q.x - p.x, dy = q.y - p.y;
  const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1)));
  return { dist: Math.hypot(x - p.x - t * dx, y - p.y - t * dy), t };
}

/** Joint at a grid point; makes one if needed. A joint placed on a bar splits it and stays stiff there. */
export function ensureNode(d, x, y) {
  const old = nodeAt(d, x, y);
  if (old) return old;
  const n = { id: newId(d), x, y, weld: false, support: onGround(d, x, y) ? 'pin' : null };
  for (const b of d.bars.slice()) {
    const { dist, t } = barDistance(d, b, x, y);
    if (dist > 0.01 || t < 0.001 || t > 0.999) continue;
    d.bars.push({ ...b, id: newId(d), a: n.id });
    b.b = n.id; n.weld = true;
  }
  d.nodes.push(n);
  return n;
}

/** Returns null, or why the bar cannot be built. */
export function addBar(d, x1, y1, x2, y2, mat, size) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 0.01) return 'Drag to another grid point to draw a bar.';
  if (len > MAX_BAR + 0.01) return `Bars can be at most ${MAX_BAR} m long. Use two and join them.`;
  if (d.bars.length >= MAX_BARS) return `The limit is ${MAX_BARS} bars.`;
  const g = SITES[d.site].groundY;
  if (y1 < g(x1) - 0.01 || y2 < g(x2) - 0.01) return 'That is below the ground.';
  const a = ensureNode(d, x1, y1), b = ensureNode(d, x2, y2);
  // joints that the new bar passes through become part of it
  const on = d.nodes.filter((n) => n !== a && n !== b && barDistance({ nodes: [a, b] }, { a: a.id, b: b.id }, n.x, n.y).dist < 0.01)
    .sort((p, q) => Math.hypot(p.x - x1, p.y - y1) - Math.hypot(q.x - x1, q.y - y1));
  const chain = [a, ...on, b];
  for (let i = 1; i < chain.length; i++) {
    const p = chain[i - 1].id, q = chain[i].id;
    const same = d.bars.find((k) => (k.a === p && k.b === q) || (k.a === q && k.b === p));
    if (same?.locked) continue;                       // mission parts cannot be swapped for lighter ones
    if (same) { same.mat = mat; same.size = size; } else d.bars.push({ id: newId(d), a: p, b: q, mat, size });
  }
  return null;
}
const prune = (d) => { d.nodes = d.nodes.filter((n) => n.sign || d.bars.some((b) => b.a === n.id || b.b === n.id)); };
export function removeBar(d, id) { d.bars = d.bars.filter((b) => b.id !== id || b.locked); prune(d); }
export function removeNode(d, id) { d.bars = d.bars.filter((b) => (b.a !== id && b.b !== id) || b.locked); prune(d); }

/** Move a joint. Returns null or why not. */
export function moveNode(d, id, x, y) {
  const n = nodeById(d, id), at = nodeAt(d, x, y);
  if (d.bars.some((b) => b.locked && (b.a === id || b.b === id))) return 'This part belongs to the mission and stays where it is.';
  if (at && at !== n) return 'There is already a joint there.';
  if (y < SITES[d.site].groundY(x) - 0.01) return 'That is below the ground.';
  const old = [n.x, n.y]; n.x = x; n.y = y;
  if (d.bars.some((b) => (b.a === id || b.b === id) && barLength(d, b) > MAX_BAR + 0.01)) { [n.x, n.y] = old; return `Bars can be at most ${MAX_BAR} m long.`; }
  const g = onGround(d, x, y);
  if (g && !n.support) n.support = 'pin'; else if (!g) n.support = null;
  return null;
}
/** pin -> fixed -> roller on the ground; pinned <-> welded in the air. */
export function cycleJoint(d, id) {
  const n = nodeById(d, id);
  if (onGround(d, n.x, n.y)) n.support = { pin: 'fixed', fixed: 'roller', roller: 'pin' }[n.support] || 'pin';
  else n.weld = !n.weld;
}
/** Copy everything to the other side of the vertical line through the middle of the design (or of the river). */
export function mirror(d) {
  const xs = d.nodes.map((n) => n.x);
  if (!xs.length) return 'Draw something first.';
  const axis = SITES[d.site].gap || 2 * Math.max(...xs);
  const src = d.bars.filter((b) => !b.locked).map((b) => ({ ...b, p: { ...nodeById(d, b.a) }, q: { ...nodeById(d, b.b) } }));
  if (d.bars.length + src.length > MAX_BARS) return `The limit is ${MAX_BARS} bars.`;
  for (const b of src) {
    const err = addBar(d, axis - b.p.x, b.p.y, axis - b.q.x, b.q.y, b.mat, b.size);
    if (err) return err;
    for (const n of [b.p, b.q]) { const m = nodeAt(d, axis - n.x, n.y); if (m) { m.weld ||= n.weld; if (m.support && n.support) m.support = n.support; } }
  }
  return null;
}

// ---------------------------------------------------------------- templates
const lines = (site, list, welds = []) => {
  const d = emptyDesign(site);
  for (const [mat, size, ...pts] of list) for (let i = 1; i < pts.length; i++) addBar(d, ...pts[i - 1], ...pts[i], mat, size ?? MATERIALS[mat].size);
  for (const [x, y] of welds) { const n = nodeAt(d, x, y); if (n) n.weld = true; }
  return d;
};
export const TEMPLATES = [
  { id: 'truss', name: 'Truss bridge', make: () => lines('gap', [
    ['deck', null, [0, 0], [3, 0], [6, 0], [9, 0], [12, 0]], ['steel', 0.15, [0, 0], [3, 3], [6, 3], [9, 3], [12, 0]],
    ['steel', 0.1, [3, 0], [3, 3], [6, 0], [9, 3], [9, 0]], ['steel', 0.1, [6, 0], [6, 3]]]) },
  { id: 'tower', name: 'Lattice tower', make: () => lines('flat', [0, 1, 2, 3].flatMap((l) => {
    const y = 3 * l, a = l * 0.5, b = (l + 1) * 0.5;
    return [['steel', 0.1, [2 + a, y], [2 + b, y + 3]], ['steel', 0.1, [7 - a, y], [7 - b, y + 3]], ['steel', 0.06, [2 + b, y + 3], [7 - b, y + 3]], ['steel', 0.06, [2 + a, y], [7 - b, y + 3]]];
  })) },
  { id: 'house', name: 'House frame', make: () => lines('flat', [
    ['panel', null, [1, 0], [1, 3]], ['panel', null, [7, 0], [7, 3]], ['wood', 0.15, [1, 3], [7, 3]], ['wood', 0.15, [1, 0], [4, 3], [7, 0]],
    ['panel', null, [1, 3], [2.5, 4], [4, 5], [5.5, 4], [7, 3]], ['wood', 0.15, [4, 3], [4, 5]], ['wood', 0.15, [2.5, 4], [4, 3], [5.5, 4]]]) },
  { id: 'square', name: 'Loose square', make: () => lines('flat', [['wood', 0.15, [2, 0], [2, 4], [6, 4], [6, 0]]]) },
];

// ---------------------------------------------------------------- missions
// Each one starts with locked parts. need(d): what is missing before the test may start.
const locked = (site, bars) => () => {
  const d = emptyDesign(site);
  for (const [x1, y1, x2, y2, mat, size] of bars) addBar(d, x1, y1, x2, y2, mat, size);
  for (const b of d.bars) b.locked = true;
  return d;
};
const touches = (d, n) => d.bars.some((b) => b.locked && (b.a === n.id || b.b === n.id));
const covers = (d, b, x) => { const p = nodeById(d, b.a), q = nodeById(d, b.b); return Math.min(p.x, q.x) <= x && Math.max(p.x, q.x) >= x; };
const supported = (d) => (d.bars.some((b) => !b.locked) ? null : 'Build something first. Draw bars from the ground up.');
/** What is missing before a truck may try to cross. */
const crossing = (only) => (d) => {
  const { gap, closed } = SITES[d.site], bad = only && d.bars.find((b) => b.mat !== 'deck' && !only.includes(b.mat));
  if (bad) return `Only ${only.map((m) => MATERIALS[m].name.toLowerCase()).join(' and ')} here, plus the road deck.`;
  for (let x = 0.25; x < gap; x += 0.5) if (!d.bars.some((b) => b.mat === 'deck' && covers(d, b, x))) return 'The road deck has to cover the whole gap.';
  const outside = (n) => n.x > 0.01 && n.x < gap - 0.01 && (closed === 'below' ? n.y < -0.01 : n.y > 0.01);
  return closed && d.nodes.some(outside) ? (closed === 'below' ? 'Boats need the room. Keep everything at road height or above.' : 'Power lines hang here. Keep everything at road height or below.') : null;
};

export const MISSIONS = [
  { id: 'square', test: 'wind', settings: { wind: 25 }, budget: 500,
    start: locked('flat', [[2, 0, 2, 4, 'wood', 0.15], [2, 4, 6, 4, 'wood', 0.15], [6, 4, 6, 0, 'wood', 0.15]]),
    goals: ['Keep the square standing in a 25 m/s wind', 'Its corners must stay pinned'],
    need: (d) => (d.nodes.some((n) => (n.weld || n.support === 'fixed') && touches(d, n)) ? 'The corners must stay pinned here. Click them with the Joint tool to undo the weld.' : null) },
  { id: 'bridge', test: 'truck', settings: { truck: 10 }, budget: 9000, strict: true,
    start: locked('gap', []),
    goals: ['Road deck across the whole 12 m gap', 'A 10 tonne truck reaches the other side', 'Nothing breaks'],
    need: crossing() },
  { id: 'tower', test: 'wind', settings: { wind: 45 }, budget: 2400,
    start: locked('flat', [[4, 8, 4, 10, 'panel', 0.12]]),
    goals: ['Hold the sign 10 m up', 'Survive a 45 m/s storm'], need: supported },
  { id: 'roof', test: 'snow', settings: { snow: 2.5 }, budget: 950,
    start: locked('flat', [[1, 3, 4, 5, 'panel', 0.12], [4, 5, 7, 3, 'panel', 0.12]]),
    goals: ['Hold the roof up under deep snow (2.5 kPa)', 'Keep the room below 2.5 m free'],
    need: (d) => (d.bars.some((b) => [0.1, 0.3, 0.5, 0.7, 0.9].some((t) => { const p = nodeById(d, b.a), q = nodeById(d, b.b), x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; return x > 1.6 && x < 6.4 && y < 2.45; }))
      ? 'People need the room. Keep bars out of the space below 2.5 m.' : supported(d)) },
  { id: 'quake', test: 'quake', settings: { quake: 0.3, freq: 0 }, budget: 4500,
    start: locked('flat', [[3, 9, 6, 9, 'tank', 0.8]]),
    goals: ['Hold a 12 tonne water tank 9 m up', 'Survive shaking that matches the natural sway'], need: supported },
];

// ---------------------------------------------------------------- bridge levels
// One new idea each. Same shape as a mission, but without a prediction first.
const level = (id, site, truck, budget, goals = [], only) => ({ id, site, test: 'truck', settings: { truck }, budget, strict: true, sag: 0.1, start: locked(site, []), need: crossing(only),
  goals: [`A ${truck} tonne truck crosses the ${SITES[site].gap} m river`, 'Nothing breaks, and the road sags less than 10 cm', ...goals] });
export const LEVELS = [
  level('b1', 'river6', 5, 3000),
  level('b2', 'river6', 40, 3200),
  level('b3', 'river12', 10, 5200, ['Only wood, plus the road deck'], ['wood']),
  level('b4', 'boats', 15, 6500, ['Nothing below the road: boats']),
  level('b5', 'lines', 15, 6500, ['Nothing above the road: power lines']),
  level('b6', 'hill', 15, 6800, ['The far bank is 2 m higher']),
  level('b7', 'island', 20, 13000, ['You may build on the island']),
  level('b8', 'river18', 30, 9300),
  level('b9', 'river18', 10, 9500, ['Only cables and concrete, plus the road deck'], ['cable', 'concrete']),
  level('b10', 'river30', 20, 16000),
];
