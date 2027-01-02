// The melted skin: closed, cut up by part, and nothing pokes out. Run: node src/screens/biology/engine/skin.test.mjs
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fuseSkin } from './skin.js';
import { mirrorIds, validateOrganism } from './spec.js';

const DIR = new URL('../data/vertebrates/', import.meta.url), files = [...readdirSync(DIR).filter((f) => f.endsWith('.js')).map((f) => new URL(f, DIR)), new URL('../data/human.js', import.meta.url)]; let slowest = 0;
for (const f of files) {
  const raw = (await import(f)).default, org = validateOrganism(raw).organism, solids = [];
  for (const part of org.model.parts) for (const [n, id] of (part.mirror ? mirrorIds(part) : [part.id]).entries()) { const s = n ? -1 : 1, tube = part.shape === 'tube'; solids.push({ id, part, rgb: [1, 0.5, 0], pos: tube ? null : [s * part.pos[0], part.pos[1], part.pos[2]], rot: tube ? null : [part.rot[0], s * part.rot[1], s * part.rot[2]], pts: tube ? part.points.map((p) => [s * p[0], p[1], p[2]]) : null }); }
  const t = performance.now(), skin = fuseSkin(solids); slowest = Math.max(slowest, performance.now() - t); assert.ok(skin.size >= 3, `${org.id}: ${skin.size} parts`);
  const edges = new Map(), at = (m, i) => [0, 1, 2].map((q) => m.position[i * 3 + q].toFixed(5)).join(); let faces = 0;
  for (const m of skin.values()) { assert.ok([...m.position, ...m.normal, ...m.color].every(Number.isFinite), org.id); for (let i = 0; i < m.index.length; i += 3) { const v = [0, 1, 2].map((q) => at(m, m.index[i + q])); faces++; for (let q = 0; q < 3; q++) { const a = v[q], b = v[(q + 1) % 3]; if (a === b) continue; const key = a < b ? `${a}|${b}` : `${b}|${a}`; edges.set(key, (edges.get(key) || 0) + 1); } } }
  const open = [...edges.values()].filter((n) => n === 1).length; assert.ok(open < edges.size * 0.002, `${org.id}: the surface has holes (${open} of ${edges.size})`); assert.ok(faces > 2000 && faces < 90000, `${org.id}: ${faces} faces`);
  for (const s of solids) { if (s.part.layer === 'skin' || !s.pos || skin.keeps(s.part)) continue; for (let a = 0; a < 6; a++) { const p = s.pos.map((v, i) => v + (i === a % 3 ? (a < 3 ? 1 : -1) * 0.1 : 0)); assert.ok(skin.depth(skin.tuck(p)) < 0.5 * skin.cell, `${org.id}: ${s.id} stays inside`); } }
}
console.log(`ok - skins of ${files.length} animals, the slowest takes ${slowest.toFixed(0)} ms`);
