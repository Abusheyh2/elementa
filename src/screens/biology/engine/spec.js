// Biology organism spec: validation, normalization and topic-tree helpers.
// Pure JS (no DOM, no three) so it can be unit-tested in node: see spec.test.mjs.

export const GROUPS = [
  { id: 'mammals', name: 'Mammals' },
  { id: 'birds', name: 'Birds' },
  { id: 'fish', name: 'Fish' },
  { id: 'reptiles', name: 'Reptiles' },
  { id: 'amphibians', name: 'Amphibians' },
  { id: 'insects', name: 'Insects' },
  { id: 'invertebrates', name: 'Invertebrates' },
  { id: 'plants', name: 'Plants' },
  { id: 'fungi', name: 'Fungi' },
  { id: 'microorganisms', name: 'Microorganisms' },
];
export const GROUP_IDS = GROUPS.map((g) => g.id);
export const groupName = (id) => GROUPS.find((g) => g.id === id)?.name || 'Other';

const GROUP_ALIASES = {
  mammal: 'mammals', bird: 'birds', fishes: 'fish', reptile: 'reptiles', amphibian: 'amphibians',
  insect: 'insects', invertebrate: 'invertebrates', plant: 'plants', fungus: 'fungi',
  microorganism: 'microorganisms', microbes: 'microorganisms', microbe: 'microorganisms',
  bacteria: 'microorganisms', protists: 'microorganisms', cells: 'microorganisms',
};

export const LAYERS = [
  { id: 'skin', name: 'Skin' },
  { id: 'muscular', name: 'Muscles' },
  { id: 'skeleton', name: 'Skeleton' },
  { id: 'organs', name: 'Organs' },
  { id: 'circulatory', name: 'Blood' },
  { id: 'respiratory', name: 'Breathing' },
  { id: 'digestive', name: 'Digestion' },
  { id: 'nervous', name: 'Nerves' },
  { id: 'urinary', name: 'Urinary' },
  { id: 'reproductive', name: 'Reproductive' },
  { id: 'other', name: 'Other' },
];
export const LAYER_IDS = LAYERS.map((l) => l.id);
const LAYER_ALIASES = { muscle: 'muscular', muscles: 'muscular', skeletal: 'skeleton', bones: 'skeleton', organ: 'organs',
  blood: 'circulatory', respiration: 'respiratory', digestion: 'digestive', nerves: 'nervous', neural: 'nervous',
  excretory: 'urinary', reproduction: 'reproductive' };

export const SHAPES = ['box', 'ellipsoid', 'sphere', 'capsule', 'cylinder', 'cone', 'torus', 'tube'];
export const FLOWS = ['arterial', 'venous', 'neural', 'air', 'food'];

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(isNum);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export const isColor = (v) => typeof v === 'string' && COLOR_RE.test(v);

// ---------------------------------------------------------------- parts

// Normalizes one part. Returns { part } or { error }. Pushes soft problems to `warn`.
export function normalizePart(raw, warn = () => {}) {
  if (!raw || typeof raw !== 'object') return { error: 'part is not an object' };
  const id = isStr(raw.id) ? raw.id : null;
  if (!id) return { error: 'part has no id' };
  const shape = typeof raw.shape === 'string' ? raw.shape.toLowerCase() : '';
  if (!SHAPES.includes(shape)) return { error: `part "${id}": unknown shape "${raw.shape}"` };
  let layer = typeof raw.layer === 'string' ? raw.layer.toLowerCase() : '';
  layer = LAYER_ALIASES[layer] || layer;
  if (!LAYER_IDS.includes(layer)) { warn(`part "${id}": unknown layer "${raw.layer}", using "other"`); layer = 'other'; }
  const color = isColor(raw.color) ? raw.color : (raw.color != null && warn(`part "${id}": bad color "${raw.color}"`), '#b0b4c8');
  const part = {
    id, name: isStr(raw.name) ? raw.name : prettify(id), layer, shape, color,
    opacity: isNum(raw.opacity) ? Math.min(1, Math.max(0.05, raw.opacity)) : 1,
    emissive: isColor(raw.emissive) ? raw.emissive : null,
    mirror: raw.mirror === true,
  };
  if (shape === 'tube') {
    const pts = Array.isArray(raw.points) ? raw.points.filter(isVec3) : [];
    if (Array.isArray(raw.points) && pts.length !== raw.points.length) warn(`part "${id}": dropped ${raw.points.length - pts.length} bad tube points`);
    if (pts.length < 2) return { error: `part "${id}": tube needs at least 2 points [x,y,z]` };
    part.points = pts.map((p) => p.slice());
    part.radius = isNum(raw.radius) && raw.radius > 0 ? raw.radius : (warn(`part "${id}": tube radius missing, using 0.02`), 0.02);
    part.flow = FLOWS.includes(raw.flow) ? raw.flow : null;
    if (raw.flow && !part.flow) warn(`part "${id}": unknown flow "${raw.flow}"`);
    return { part };
  }
  if (!isVec3(raw.pos)) {
    if (raw.pos !== undefined) return { error: `part "${id}": pos must be [x,y,z]` };
    warn(`part "${id}": no pos, using [0,0,0]`);
  }
  part.pos = isVec3(raw.pos) ? raw.pos.slice() : [0, 0, 0];
  part.rot = isVec3(raw.rot) ? raw.rot.slice() : [0, 0, 0];
  const size = normalizeSize(shape, raw.size);
  if (!size) return { error: `part "${id}": bad size ${JSON.stringify(raw.size)} for ${shape}` };
  part.size = size;
  return { part };
}

function normalizeSize(shape, s) {
  if (isNum(s)) s = [s];
  if (!Array.isArray(s) || !s.length || !s.every((v) => isNum(v) && v > 0)) return null;
  switch (shape) {
    case 'box': case 'ellipsoid':
      if (s.length === 1) return [s[0], s[0], s[0]];
      if (s.length === 3) return s.slice();
      return null;
    case 'sphere': return [s[0]];
    case 'capsule': case 'cylinder': case 'cone': case 'torus':
      return s.length >= 2 ? [s[0], s[1]] : null;
    default: return null;
  }
}

export function prettify(id) {
  const s = String(id).replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// mesh id of a mirrored copy: 'lung' -> 'lung-L' / 'lung-R' (x < 0 is the organism's left)
export function mirrorIds(part) {
  const x = part.shape === 'tube' ? part.points.reduce((a, p) => a + p[0], 0) / part.points.length : part.pos[0];
  return x < 0 ? [`${part.id}-L`, `${part.id}-R`] : [`${part.id}-R`, `${part.id}-L`];
}

export function basePartId(meshId) { return String(meshId).replace(/-(L|R)$/, ''); }

// ---------------------------------------------------------------- organism

/**
 * Validates and normalizes a raw organism object from a data file.
 * Returns { ok, organism, errors[], warnings[] }. ok=false means the organism cannot be shown.
 */
export function validateOrganism(raw, source = '?') {
  const errors = []; const warnings = [];
  const warn = (m) => warnings.push(m);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, organism: null, errors: [`${source}: export is not an organism object`], warnings };
  }
  if (!isStr(raw.id)) errors.push(`${source}: organism has no id`);
  if (!isStr(raw.name)) warn(`${source}: organism "${raw.id}" has no name`);
  let group = typeof raw.group === 'string' ? raw.group.toLowerCase() : '';
  group = GROUP_ALIASES[group] || group;
  if (!GROUP_IDS.includes(group)) { warn(`${source}: unknown group "${raw.group}"`); group = 'other'; }
  if (errors.length) return { ok: false, organism: null, errors, warnings };

  const parts = [];
  const rawParts = Array.isArray(raw.model?.parts) ? raw.model.parts : [];
  if (!rawParts.length) warn(`${source}: "${raw.id}" has no model.parts`);
  const seen = new Set();
  rawParts.forEach((rp, i) => {
    const res = normalizePart(rp, (m) => warn(`${source}: ${m}`));
    if (res.error) { warn(`${source}: skipped part #${i}: ${res.error}`); return; }
    if (seen.has(res.part.id)) warn(`${source}: duplicate part id "${res.part.id}"`);
    seen.add(res.part.id);
    parts.push(res.part);
  });
  const partIds = new Set(parts.map((p) => p.id));
  const knownPart = (pid) => partIds.has(pid) || partIds.has(basePartId(pid));

  // topics
  const topics = {};
  const rawTopics = raw.topics && typeof raw.topics === 'object' ? raw.topics : {};
  for (const [tid, rt] of Object.entries(rawTopics)) {
    if (!rt || typeof rt !== 'object') { warn(`${source}: topic "${tid}" is not an object`); continue; }
    topics[tid] = {
      id: tid,
      title: isStr(rt.title) ? rt.title : prettify(tid),
      text: typeof rt.text === 'string' ? rt.text : '',
      facts: Array.isArray(rt.facts) ? rt.facts.filter((f) => typeof f === 'string' && f) : [],
      parts: Array.isArray(rt.parts) ? rt.parts.filter((p) => typeof p === 'string') : [],
      children: Array.isArray(rt.children) ? rt.children.filter((c) => typeof c === 'string') : [],
      layers: Array.isArray(rt.layers) ? rt.layers.filter((l) => LAYER_IDS.includes(l)) : [],
      micro: isStr(rt.micro) ? rt.micro : null,
    };
  }
  for (const t of Object.values(topics)) {
    const badParts = t.parts.filter((p) => !knownPart(p));
    if (badParts.length) warn(`${source}: topic "${t.id}" lists unknown parts: ${badParts.join(', ')}`);
    t.parts = t.parts.filter(knownPart);
    const badKids = t.children.filter((c) => !topics[c]);
    if (badKids.length) warn(`${source}: topic "${t.id}" has missing children: ${badKids.join(', ')}`);
    t.children = [...new Set(t.children.filter((c) => topics[c] && c !== t.id))];
  }

  // systems
  const systems = (Array.isArray(raw.systems) ? raw.systems : []).filter((s) => s && isStr(s.id)).map((s) => ({
    id: s.id, name: isStr(s.name) ? s.name : prettify(s.id),
    layers: Array.isArray(s.layers) ? s.layers.filter((l) => LAYER_IDS.includes(l)) : [],
    topic: isStr(s.topic) && topics[s.topic] ? s.topic : null,
  }));

  // root topics
  let rootTopics = (Array.isArray(raw.rootTopics) ? raw.rootTopics : []).filter((r) => topics[r]);
  if (Array.isArray(raw.rootTopics) && rootTopics.length !== raw.rootTopics.length) warn(`${source}: some rootTopics do not exist`);
  if (!rootTopics.length) {
    const referenced = new Set(Object.values(topics).flatMap((t) => t.children));
    rootTopics = Object.keys(topics).filter((t) => !referenced.has(t));
    if (!rootTopics.length) rootTopics = Object.keys(topics);
  }

  const organism = {
    id: raw.id, name: isStr(raw.name) ? raw.name : prettify(raw.id), latin: typeof raw.latin === 'string' ? raw.latin : '',
    group, blurb: typeof raw.blurb === 'string' ? raw.blurb : '', icon: isColor(raw.icon) ? raw.icon : '#7ee0a8',
    model: { parts }, systems, topics, rootTopics, source, sample: raw.sample === true,
  };
  const tree = checkTopicTree(topics, rootTopics);
  tree.cycles.forEach((c) => warn(`${source}: topic cycle ${c.join(' > ')}`));
  return { ok: true, organism, errors, warnings };
}

// ---------------------------------------------------------------- topic tree helpers

/** Detects cycles, missing children and unreachable topics. topics: { id: { children:[] } } */
export function checkTopicTree(topics, roots = []) {
  const cycles = []; const missing = [];
  for (const [tid, t] of Object.entries(topics)) {
    for (const c of t.children || []) if (!topics[c]) missing.push({ topic: tid, child: c });
  }
  const state = new Map(); // 0/undefined new, 1 on stack, 2 done
  const stack = [];
  const visit = (id) => {
    state.set(id, 1); stack.push(id);
    for (const c of topics[id]?.children || []) {
      if (!topics[c]) continue;
      const s = state.get(c);
      if (s === 1) cycles.push([...stack.slice(stack.indexOf(c)), c]);
      else if (!s) visit(c);
    }
    stack.pop(); state.set(id, 2);
  };
  for (const id of Object.keys(topics)) if (!state.get(id)) visit(id);
  const depth = topicDepths(topics, roots);
  const unreachable = Object.keys(topics).filter((t) => !depth.has(t));
  return { cycles, missing, unreachable };
}

/** BFS depth of every topic reachable from the roots (roots = depth 0). Cycle-safe. */
export function topicDepths(topics, roots) {
  const depth = new Map();
  const queue = [];
  for (const r of roots) if (topics[r] && !depth.has(r)) { depth.set(r, 0); queue.push(r); }
  while (queue.length) {
    const id = queue.shift();
    for (const c of topics[id]?.children || []) {
      if (topics[c] && !depth.has(c)) { depth.set(c, depth.get(id) + 1); queue.push(c); }
    }
  }
  return depth;
}

/** Shortest path of topic ids from a root topic down to `topicId`; [topicId] if unreachable; null if unknown. */
export function findTopicPath(org, topicId, from = null) {
  const { topics } = org;
  if (!topics[topicId]) return null;
  const starts = from ? [from] : org.rootTopics;
  const prev = new Map();
  const queue = [];
  for (const r of starts) if (topics[r] && !prev.has(r)) { prev.set(r, null); queue.push(r); }
  while (queue.length) {
    const id = queue.shift();
    if (id === topicId) {
      const path = [];
      for (let cur = id; cur != null; cur = prev.get(cur)) path.unshift(cur);
      return path;
    }
    for (const c of topics[id].children) if (topics[c] && !prev.has(c)) { prev.set(c, id); queue.push(c); }
  }
  return from ? null : [topicId];
}

/** Topic ids that list the given part (by mesh id or base id). */
export function topicsListingPart(org, partId) {
  const base = basePartId(partId);
  return Object.values(org.topics).filter((t) => t.parts.includes(partId) || t.parts.includes(base)).map((t) => t.id);
}

/**
 * The deepest topic that lists `partId`. Prefers topics inside the currently open path's subtree,
 * then greater depth, then fewer listed parts (more specific). Returns a path array or null.
 */
export function findTopicForPart(org, partId, currentPath = []) {
  const cands = topicsListingPart(org, partId);
  if (!cands.length) return null;
  const depth = topicDepths(org.topics, org.rootTopics);
  const cur = currentPath.length ? currentPath[currentPath.length - 1] : null;
  const inSub = cur ? topicDepths(org.topics, [cur]) : new Map();
  const score = (id) => [inSub.has(id) ? 1 : 0, depth.has(id) ? depth.get(id) : -1, -org.topics[id].parts.length];
  cands.sort((a, b) => {
    const sa = score(a); const sb = score(b);
    for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sb[i] - sa[i];
    return 0;
  });
  const best = cands[0];
  if (cur && inSub.has(best)) {
    const sub = findTopicPath(org, best, cur);
    if (sub) return [...currentPath, ...sub.slice(1)];
  }
  return findTopicPath(org, best);
}

/** Breadcrumb items for an open topic path: Life › Group › Organism › topic › ... */
export function buildBreadcrumb(org, path = []) {
  const items = [{ kind: 'life', label: 'Life' }];
  if (!org) return items;
  items.push({ kind: 'group', label: groupName(org.group), id: org.group });
  items.push({ kind: 'organism', label: org.name, id: org.id });
  path.forEach((tid, i) => {
    const t = org.topics[tid];
    if (t) items.push({ kind: 'topic', label: t.title, id: tid, depth: i });
  });
  return items;
}

/**
 * Part ids (base or mirrored mesh ids) to highlight for the open path. Uses the deepest topic in the path that
 * names parts or layers; a topic linked from a system falls back to that system's layers.
 * Returns null when nothing should be highlighted.
 */
export function partsForPath(org, path = []) {
  for (let i = path.length - 1; i >= 0; i--) {
    const t = org.topics[path[i]];
    if (!t) continue;
    const set = new Set(t.parts); // mesh ids ('lung-L') or base ids ('lung'); the viewer matches both
    let layers = t.layers.slice();
    if (!set.size && !layers.length) {
      const sys = org.systems.find((s) => s.topic === t.id) || org.systems.find((s) => s.id === t.id);
      if (sys) layers = sys.layers;
      else if (LAYER_IDS.includes(t.id)) layers = [t.id];
    }
    for (const p of org.model.parts) if (layers.includes(p.layer)) set.add(p.id);
    if (set.size) return set;
  }
  return null;
}

/** Filters organisms by a search query (name, latin name, group, id). */
export function searchOrganisms(list, q) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return list.slice();
  return list.filter((o) => [o.name, o.latin, o.id, groupName(o.group)].some((v) => String(v || '').toLowerCase().includes(s)));
}

/** Layer ids actually used by an organism's parts, in canonical order. */
export function layersPresent(org) {
  const used = new Set(org.model.parts.map((p) => p.layer));
  return LAYER_IDS.filter((l) => used.has(l));
}
