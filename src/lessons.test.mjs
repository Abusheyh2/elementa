// Plays every round of every lesson: the moment to stop at really comes, and the explanation has real numbers in it. Run: node src/lessons.test.mjs [-v]
import assert from 'node:assert/strict';
import { LESSONS as LIST } from './lessons.js';
import { LESSONS as MOTION } from './screens/physics/motion/lessons.js';
import { LESSONS as ORBITS } from './screens/space/orbits/lessons.js';
import { LESSONS as PLATES } from './screens/space/plates/lessons.js';
import { createRun, run as roll } from './screens/physics/motion/model.js';
import { run as fly } from './screens/space/orbits/model.js';
import { step as drift } from './screens/space/plates/model.js';

// how each lab turns a round into a world, and what one picture (1/60 s) does to it
const PLAY = {
  'physics/motion': [MOTION, (r) => createRun(r.make()), (k, r) => roll(k, (r.time || 1) / 60), 12],
  'space/orbits': [ORBITS, (r) => r.make(), (w) => fly(w, w.rate / 60, 1e5), 25],
  'space/plates': [PLATES, (r) => { const k = r.make(); k.speed = k.go; return k; }, (k) => { for (let n = Math.ceil(k.rate / 60 / 0.02), i = 0; i < n; i++) drift(k, k.rate / 60 / n); }, 40],
};
assert.deepEqual(LIST.map((l) => l.id).sort(), Object.values(PLAY).flatMap(([all]) => all.map((l) => l.id)).sort()); const asked = new Set(); let rounds = 0;
for (const l of LIST) {
  const [all, make, frame, limit] = PLAY[l.go], lesson = all.find((x) => x.id === l.id); assert.ok(lesson, l.id); assert.equal(lesson.levels.length, l.levels); assert.equal(lesson.title, l.title);
  for (const level of lesson.levels) for (const r of level.rounds) {
    rounds++; assert.ok(!asked.has(r.ask)); asked.add(r.ask); assert.ok(r.options.length > 1 && r.options[r.right] && r.learn && r.button, r.ask);
    const w = make(r); assert.ok(!r.until(w), `starts before the end: ${r.ask}`); let t = 0; for (; t < limit * 60 && !r.until(w); t++) frame(w, r); assert.ok(t < limit * 60, `never stops: ${r.ask}`); assert.ok(t > 30, `too quick to see: ${r.ask}`);
    const text = r.tell(w); assert.ok(text.length > 60 && !/NaN|undefined|Infinity/.test(text), text); if (process.argv[2]) console.log(`[${l.id} ${level.name}] ${(t / 60).toFixed(1)} s · ${r.options[r.right]}\n   ${text}`);
  }
}
console.log(`ok - ${LIST.length} lessons, ${rounds} rounds`);
