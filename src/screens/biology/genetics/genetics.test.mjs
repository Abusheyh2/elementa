// Mendel, the genetic code, and every challenge can be solved. Run: node src/screens/biology/genetics/genetics.test.mjs
import assert from 'node:assert/strict';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, BROKEN, earned } from './content.js';

let s = 12345; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
const many = (a, b, n = 20000) => Array.from({ length: n }, () => M.child(a, b, rnd)), share = (list, f) => list.filter(f).length / list.length, near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.015, `${what}: ${a} instead of ${b}`);

{ // the famous numbers
  const m = M.dragon('f', 'Gg Ww Hh Pp Ff'), f = M.dragon('m', 'Gg Ww Hh Pp F'), kids = many(m, f), L = (d) => M.looks(d);
  near(share(kids, (d) => d.sex === 'f'), 0.5, 'daughters'); near(share(kids, (d) => L(d).color === 'golden'), 0.25, '3 : 1'); near(share(kids, (d) => L(d).color === 'green' && L(d).wings === 'wings'), 9 / 16, '9 : 3 : 3 : 1'); near(share(kids, (d) => L(d).horns === 'short horns'), 0.5, '1 : 2 : 1');
  near(share(kids.filter((d) => d.sex === 'm'), (d) => L(d).fire === 'breathes fire'), 0.5, 'sons with fire'); assert.equal(share(kids.filter((d) => d.sex === 'f'), (d) => L(d).fire === 'breathes fire'), 0, 'no daughter with fire');
  for (const want of [{ color: 'golden' }, { horns: 'long horns', wings: 'no wings' }, { fire: 'breathes fire' }, { fire: 'breathes fire', sex: 'm' }, { sex: 'f', spots: 'spots' }]) near(M.chance(m, f, want), share(kids, (d) => Object.entries(want).every(([k, v]) => (k === 'sex' ? d.sex : L(d)[k]) === v)), `chance of ${JSON.stringify(want)}`);
  assert.ok(kids.every((d) => d.g.fire.length === (d.sex === 'f' ? 2 : 1))); const q = M.square(m, f, 'color'); assert.deepEqual(q.cells.flat().map((c) => c[0]).sort(), ['GG', 'Gg', 'Gg', 'gg']);
}
{ // the code, checked against the textbook
  for (const [c, a] of Object.entries({ ATG: 'M', TGG: 'W', TAA: '*', TAG: '*', TGA: '*', TTT: 'F', GGG: 'G', AAA: 'K', GAT: 'D', CAC: 'H', AGA: 'R', ATA: 'I', CCC: 'P', TGC: 'C' })) assert.equal(M.codon(c), a, c);
  assert.equal(M.translate(M.GREEN).acids, 'MAWHEKLSG'); const e = (dna) => M.effect(dna); assert.equal(e(M.GREEN).color, 'green');
  assert.match(e(M.edit.set(M.GREEN, 5, 'C')).kind, /^silent/); assert.match(e(M.edit.set(M.GREEN, 8, 'A')).kind, /^early stop/); assert.equal(e(M.edit.set(M.GREEN, 8, 'A')).color, 'golden'); assert.match(e(M.edit.cut(M.GREEN, 7)).kind, /frameshift|no stop|early/); assert.match(e(M.edit.set(M.GREEN, 0, 'C')).kind, /^no start/);
  assert.equal(e(M.edit.set(M.GREEN, 9, 'G')).works, 0, 'the working part'); assert.equal(e(M.edit.set(M.GREEN, 18, 'A')).works, 1, 'Leu to Met is similar');
  for (let i = 0; i < M.GREEN.length; i++) for (const b of 'ACGT') { const r = e(M.edit.set(M.GREEN, i, b)); assert.ok([0, 0.5, 1].includes(r.works) && r.kind); }
}
/** Breed like a player: 6 eggs at a time. pick(stable, litter) returns the next pair. */
const breedUntil = (c, pick, most = 40) => { const st = { born: [], litter: [], ...c.make(rnd) }; for (let n = 1; n <= most; n++) { const [m, f] = pick(st); st.litter = Array.from({ length: 6 }, () => M.child(m, f, rnd)); st.born.push(...st.litter); if (c.check(st) === 'won') return n; } return 0; };
const ch = (id) => CHALLENGES.find((c) => c.id === id), first = (st) => [st.stable.find((d) => d.sex === 'f'), st.stable.find((d) => d.sex === 'm')], tries = (c, pick) => { const a = Array.from({ length: 60 }, () => breedUntil(c, pick)); assert.ok(a.every(Boolean), `${c.id} always works out`); console.log(`  ${c.id.padEnd(8)} ${(a.reduce((x, y) => x + y) / 60).toFixed(1)} litters on average, at most ${Math.max(...a)}`); };
tries(ch('gold'), first); tries(ch('half'), first);
const best = (list, sex, score) => list.filter((d) => d.sex === sex).sort((a, b) => score(b) - score(a))[0];
tries(ch('dream'), (st) => { const all = [...st.stable, ...st.born], score = (d) => (2 - M.copies(d, 'color')) + M.copies(d, 'horns') + Math.min(1, M.copies(d, 'wings')); return st.born.length ? [best(st.born, 'f', score) || first({ stable: all })[0], best(st.born, 'm', score) || first({ stable: all })[1]] : first(st); });
tries(ch('fire'), (st) => { const girl = st.born.find((d) => d.sex === 'f'); return girl ? [girl, st.stable[1]] : first(st); });
for (let n = 0; n < 40; n++) { const c = ch('carrier'), st = c.make(rnd), dad = st.stable[3], who = st.stable.slice(0, 3).find((m) => many(m, dad, 14).some((d) => M.looks(d).color === 'golden')); assert.equal(c.check({ ...st, claim: who || st.stable.find((d) => M.copies(d, 'color') === 1) }), 'won'); assert.notEqual(c.check({ ...st, claim: st.stable.find((d) => M.copies(d, 'color') === 2) }), 'won'); }
{ const c = ch('repair'), broken = BROKEN; assert.equal(M.effect(broken).color, 'golden'); assert.notEqual(c.check({ gene: broken, touched: true }), 'won'); let fixes = 0; for (let i = 0; i < broken.length; i++) for (const b of 'ACGT') if (b !== broken[i] && c.check({ gene: M.edit.set(broken, i, b), touched: true }) === 'won') fixes++; console.log(`  repair   ${fixes} single letters repair it`); assert.ok(fixes >= 1 && fixes <= 4);
  let g = M.GREEN; for (const i of [5, 14, 20, 23]) g = M.edit.set(g, i, { 5: 'C', 14: 'G', 20: 'A', 23: 'C' }[i]); assert.equal(ch('silent').check({ gene: g }), 'won'); assert.notEqual(ch('silent').check({ gene: M.GREEN }), 'won'); }
{ const m = M.dragon('f', 'Gg WW HH PP Ff'), f = M.dragon('m', 'Gg WW hh PP F'), got = new Set(earned({ mother: m, father: f, babies: many(m, f, 60), tally: 60 })); for (const k of ['hidden', 'ratio', 'half', 'linked']) assert.ok(got.has(k), k); for (const [k, g] of [['stop', M.edit.set(M.GREEN, 8, 'A')], ['silent', M.edit.set(M.GREEN, 5, 'C')], ['shift', M.edit.cut(M.GREEN, 4)]]) assert.ok(earned({ gene: g, touched: true }).includes(k), k); }
for (const d of Object.values(DISCOVERIES)) assert.ok(d.id.startsWith('bio-') && d.title && d.text && d.how);
console.log(`ok - inheritance, genetic code, ${CHALLENGES.length} challenges`);
