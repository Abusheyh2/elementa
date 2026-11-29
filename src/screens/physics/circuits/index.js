// Public API of the circuit engine + editor (see CONTRACT.md "Physics lab contract").
import { COMPONENTS as DEFS, COMP_BY_TYPE, CATEGORIES, formatSI, parseSI, wavelengthCSS } from './components.js';
import { PRESETS } from './presets.js';
import { getSim, advance, lightPorts, resetSim } from './solver.js';
import { openCircuitEditor } from './editor.js';
import { drawCircuitThumbnail } from './draw.js';
import { EXAMPLES, compileProgram } from './chip.js';

export const COMPONENTS = DEFS;
export { PRESETS, openCircuitEditor, drawCircuitThumbnail, CATEGORIES, COMP_BY_TYPE, EXAMPLES, compileProgram, formatSI, parseSI, wavelengthCSS };

// Plain JSON-serialisable model: { version, name, parts:[{id,type,x,y,rot,params}], wires:[{id,x1,y1,x2,y2}], nextId, rev }
export function createCircuit(json) {
  let src = json || {};
  if (src.circuit && !src.parts) src = src.circuit; // accept a PRESETS entry too
  try { src = JSON.parse(JSON.stringify(src)); } catch (_) { src = {}; }
  const c = { version: 1, name: typeof src.name === 'string' ? src.name : 'New circuit', parts: [], wires: [], nextId: 1, rev: 0 };
  const used = new Set();
  let maxId = 0;
  const noteId = (id) => { const m = /^[a-z]+(\d+)$/.exec(id); if (m) maxId = Math.max(maxId, +m[1]); };
  for (const p of Array.isArray(src.parts) ? src.parts : []) {
    const def = p && COMP_BY_TYPE[p.type];
    if (!def || def.tool) continue;
    const x = Math.round(+p.x), y = Math.round(+p.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    let id = typeof p.id === 'string' && p.id && !used.has(p.id) ? p.id : null;
    if (id) { used.add(id); noteId(id); }
    const params = { ...def.params };
    if (p.params && typeof p.params === 'object') {
      for (const k of Object.keys(def.params)) if (k in p.params) params[k] = p.params[k];
    }
    c.parts.push({ id, type: p.type, x, y, rot: ((Math.round(+p.rot || 0) % 4) + 4) % 4, params, ...(typeof p.label === 'string' ? { label: p.label } : {}) });
  }
  for (const w of Array.isArray(src.wires) ? src.wires : []) {
    const v = [w?.x1, w?.y1, w?.x2, w?.y2].map((n) => Math.round(+n));
    if (v.some((n) => !Number.isFinite(n))) continue;
    if (v[0] === v[2] && v[1] === v[3]) continue;
    let id = typeof w.id === 'string' && w.id && !used.has(w.id) ? w.id : null;
    if (id) { used.add(id); noteId(id); }
    c.wires.push({ id, x1: v[0], y1: v[1], x2: v[2], y2: v[3] });
  }
  c.nextId = Math.max(maxId + 1, Math.round(+src.nextId) || 1);
  for (const p of c.parts) if (!p.id) { p.id = 'p' + c.nextId++; }
  for (const w of c.wires) if (!w.id) { w.id = 'w' + c.nextId++; }
  return c;
}

// Advance by dt seconds. inputs: { [portId]: watts of light arriving at light-in parts }.
// While the editor is open on this circuit, the editor drives the simulation (no double stepping);
// this call then only records the inputs and reports the current ports.
export function stepCircuit(circuit, dt, inputs = {}) {
  const sim = getSim(circuit);
  sim.lastInputs = inputs || {};
  if (!sim.editorOpen) advance(circuit, dt, sim.lastInputs);
  let ports = {};
  try { ports = lightPorts(circuit, sim); } catch (_) { /* ignore */ }
  const s = sim.summary || { ok: true };
  return { ports, summary: { ...s } };
}

export function listPorts(circuit) {
  const out = [];
  for (const p of circuit?.parts || []) {
    const def = COMP_BY_TYPE[p.type];
    if (!def || !def.port) continue;
    let label = p.label || def.name;
    if (p.type === 'laser' || p.type === 'led') label += ` (${Math.round(+p.params?.wl || 0)} nm)`;
    out.push({ portId: p.id, kind: def.port, label, type: p.type });
  }
  return out;
}

// Extra helpers (not in the contract, safe to use): reset blown fuses / charges, read sim time.
export function resetCircuit(circuit) { resetSim(circuit); }
export function circuitTime(circuit) { return getSim(circuit).t; }
