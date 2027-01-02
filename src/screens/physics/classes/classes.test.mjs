// Checks every class before anybody watches it: the numbers are worked out again, and every picture is played through a recorder that
// knows where words and formulas stand: nothing may leave the board, overlap, flash by or be NaN. Run: node src/screens/physics/classes/classes.test.mjs
import assert from 'node:assert/strict';
import { CLASSES } from './list.js';
import { SCENES, CHALLENGES } from '../motion/content.js';
import { LESSONS } from '../motion/lessons.js';
import { existsSync, statSync } from 'node:fs';
import { LINES } from './voice/lines.js';
import { stage, clock, length, bead, W, H } from './stage.js';

const wide = (s, size) => [...s].reduce((a, c) => a + (/[ilj.,:;'’!|]/.test(c) ? 0.28 : /[mwMW—]/.test(c) ? 0.83 : /[A-Z]/.test(c) ? 0.72 : c === ' ' ? 0.3 : 0.5), 0) * size;
function recorder() {
  const say = [], g = { font: '10px x', globalAlpha: 1, measureText: (s) => ({ width: wide(s, parseFloat(g.font)) }) }, num = (name) => (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${name} gets ${a}`); };
  for (const m of ['moveTo', 'lineTo', 'arc', 'fillRect', 'strokeRect', 'rect', 'fillText']) g[m] = num(m); for (const m of ['beginPath', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'setLineDash']) g[m] = () => {}; return [g, say];
}
for (const { id, next: { go, params: p } } of CLASSES) { if (go !== 'physics/motion') continue; for (const [key, all] of [['scene', SCENES], ['challenge', CHALLENGES], ['lesson', LESSONS]]) if (p[key]) assert.ok(all.some((x) => x.id === p[key]), `${id}: no ${key} ${p[key]}`); if (p.level) assert.ok(LESSONS.find((l) => l.id === p.lesson).levels[p.level]); }
assert.equal(new Set(CLASSES.map((c) => c.id)).size, CLASSES.length); const problems = []; let total = 0;
for (const c of CLASSES) {
  assert.ok(c.id && c.title && c.lead && c.next?.go && c.beats.length >= 6, c.id); for (const [what, got, want, tol = 1e-9] of c.facts()) assert.ok(Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)), `${c.id}, ${what}: ${got}, not ${want}`); assert.ok(c.facts().length >= 2, `${c.id} proves its numbers`);
  for (const b of c.beats) { assert.ok(b.say.split(' ').length < 42, `${c.id}: too long to follow: ${b.say}`); assert.ok(!/—|&/.test(b.say)); const [file, secs] = LINES[b.say] || [], mp3 = new URL(`./voice/${file}.mp3`, import.meta.url); assert.ok(file === `${c.id}-${c.beats.indexOf(b)}` && existsSync(mp3), `no voice for "${b.say}": run tools/record-voice.py`); assert.ok(Math.abs(statSync(mp3).size / 7000 - secs) < 0.5 && secs > b.say.length / 28 && secs < b.say.length / 8, `${file}: ${secs} s is a strange length`); if (b.ask) assert.ok(b.ask.options[b.ask.right] && b.ask.options.length > 1 && c.beats.indexOf(b) < c.beats.length - 1, `${c.id}: a question needs an answer`); }
  const durs = c.beats.map(length), end = durs.reduce((a, b) => a + b, 0), [g] = recorder(), S = stage(g); total += end; let words = []; S.saw = (s, x, y, w, h, a) => { if (a > 0.5 && s.trim()) words.push({ s, x, y, w, h }); }; const seen = new Map();
  for (let t = 0; t <= end; t += 0.1) {
    words = []; S.clear(); try { c.draw(S, clock(durs, t)); } catch (e) { throw new Error(`${c.id} at ${t.toFixed(1)} s: ${e.message}`); } const b = clock(durs, t).b;
    for (const q of words) { if (q.x < 16 || q.y < 8 || q.x + q.w > W - 16 || q.y + q.h > H - 4) problems.push(`${c.id} beat ${b}: "${q.s}" leaves the board (${Math.round(q.x)}, ${Math.round(q.y)}, ${Math.round(q.w)} wide)`); seen.set(q.s, (seen.get(q.s) || 0) + 0.1); }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) { const p = words[i], q = words[j], ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), oy = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (ox > 5 && oy > 6) problems.push(`${c.id} beat ${b}: "${p.s}" and "${q.s}" overlap`); }
  }
  for (const [s, time] of seen) if (time < 1.4 && s.length > 4) problems.push(`${c.id}: "${s}" is only there for ${time.toFixed(1)} s`);
}
const list = [...new Set(problems)]; if (list.length) { console.log(list.join('\n')); process.exitCode = 1; }
{ const b = bead((x) => 1 - x, 0, 1, 9.81); assert.ok(Math.abs(b.time - Math.sqrt(2 * Math.SQRT2 / (9.81 * Math.SQRT1_2))) < 0.002, `slide down 45 degrees: ${b.time}`); assert.ok(b(b.time) > 0.999 && Math.abs(b(2 * b.time)) < 0.001); }
console.log(`${list.length ? 'PROBLEMS' : 'ok'} - ${CLASSES.length} classes, ${(total / 60).toFixed(0)} minutes`);
