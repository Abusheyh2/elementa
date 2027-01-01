// Dragons that inherit by Mendel's rules, and one gene written in the real genetic code. Pure, no DOM.
// A dragon has two copies of every gene, one from each parent. Capital letter = dominant. Fire sits on the X chromosome: sons have only one copy.
export const GENES = {
  color: { name: 'Color', big: 'G', small: 'g', show: (n) => (n ? 'green' : 'golden') },
  wings: { name: 'Wings', big: 'W', small: 'w', show: (n) => (n ? 'wings' : 'no wings') },
  horns: { name: 'Horns', big: 'H', small: 'h', show: (n) => ['no horns', 'short horns', 'long horns'][n] },      // neither letter wins: one copy gives half
  spots: { name: 'Skin', big: 'P', small: 'p', show: (n) => (n ? 'plain' : 'spots') },
  fire: { name: 'Fire', big: 'F', small: 'f', x: true, show: (n) => (n ? 'no fire' : 'breathes fire') },
};
export const KEYS = Object.keys(GENES);
let ids = 0;
/** dragon('f', 'Gg Ww hh PP Ff'): genes in the order of GENES. Sons have a single letter for fire. */
export function dragon(sex, text, o = {}) { const g = {}; text.split(' ').forEach((t, i) => { g[KEYS[i]] = [...t]; }); return { id: ++ids, sex, g, gen: 0, ...o }; }
export const copies = (d, key) => d.g[key].filter((a) => a === GENES[key].big).length;
/** What a dragon looks like. */
export const looks = (d) => Object.fromEntries(KEYS.map((k) => [k, GENES[k].show(copies(d, k))]));
export const genes = (d, key) => d.g[key].join('') + (GENES[key].x && d.sex === 'm' ? ' (only one X)' : '');
/** One egg cell or sperm cell: one copy of every gene, picked by chance. X decides the sex of the child. */
function cell(d, rnd) { const out = { x: d.sex === 'f' || rnd() < 0.5 }; for (const k of KEYS) { const a = d.g[k]; out[k] = GENES[k].x && d.sex === 'm' ? (out.x ? a[0] : null) : a[rnd() < 0.5 ? 0 : 1]; } return out; }
export function child(mother, father, rnd = Math.random) {
  const e = cell(mother, rnd), s = cell(father, rnd), g = {}, sort = (a) => a.sort((p, q) => (p < q ? -1 : 1));      // capitals first
  for (const k of KEYS) g[k] = sort([e[k], s[k]].filter(Boolean)); return { id: ++ids, sex: s.x ? 'f' : 'm', g, gen: Math.max(mother.gen, father.gen) + 1 };
}
/** The square that shows every combination of one gene: { top: father's cells, left: mother's cells, cells: [[genes, look], ...] }. */
export function square(mother, father, key) {
  const x = GENES[key].x, top = x ? [father.g[key][0], 'Y'] : father.g[key], left = mother.g[key];
  return { top, left, cells: left.map((a) => top.map((b) => { const y = b === 'Y', pair = y ? [a] : [a, b].sort((p, q) => (p < q ? -1 : 1)), n = pair.filter((q) => q === GENES[key].big).length; return [pair.join(''), `${GENES[key].show(n)}${x ? (y ? ', son' : ', daughter') : ''}`]; })) };
}
/** Chance that a child looks like `want` ({ color: 'golden', sex: 'f', ... }), from the squares. */
export function chance(mother, father, want) {
  let p = 1; const sexes = want.sex ? [want.sex] : ['f', 'm'];
  for (const [k, look] of Object.entries(want)) { if (k === 'sex' || GENES[k]?.x) continue; const c = square(mother, father, k).cells.flat(); p *= c.filter(([, l]) => l === look).length / c.length; }
  const fire = want.fire; return p * sexes.reduce((sum, s) => { if (!fire) return sum + 0.5; const col = square(mother, father, 'fire').cells.map((r) => r[s === 'f' ? 0 : 1]); return sum + 0.5 * col.filter(([, l]) => l.startsWith(fire)).length / col.length; }, 0);
}

// ---------------------------------------------------------------- one gene, letter by letter
const BASES = 'TCAG', AMINO = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';      // the standard genetic code in TCAG order
export const NAMES = { A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly', H: 'His', I: 'Ile', L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser', T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', '*': 'Stop' };
const CLASS = { A: 'oily', V: 'oily', L: 'oily', I: 'oily', M: 'oily', F: 'oily', W: 'oily', P: 'bent', G: 'small', S: 'wet', T: 'wet', N: 'wet', Q: 'wet', Y: 'wet', C: 'wet', H: 'plus', K: 'plus', R: 'plus', D: 'minus', E: 'minus' };
export const codon = (c) => (c.length === 3 ? AMINO[BASES.indexOf(c[0]) * 16 + BASES.indexOf(c[1]) * 4 + BASES.indexOf(c[2])] : null);
export const rna = (dna) => dna.replaceAll('T', 'U');
/** Read a gene from its first ATG: { start, acids: 'M...', stopped }. */
export function translate(dna) { const start = dna.indexOf('ATG'); let acids = '', stopped = false; if (start >= 0) for (let i = start; i + 3 <= dna.length; i += 3) { const a = codon(dna.slice(i, i + 3)); if (a === '*') { stopped = true; break; } acids += a; } return { start, acids, stopped }; }
/** The gene for green skin: a tiny made-up enzyme, written in real code. HEAT marks the letters that do the work. */
export const GREEN = 'ATGGCTTGGCATGAAAAACTGTCTGGTTAA';
const WORK = [2, 3, 4];      // Trp, His and Glu hold the dye: these must not change
/** What a changed gene does: { acids, works: 1 | 0.5 | 0, kind, color }. */
export function effect(dna) {
  const ok = translate(GREEN).acids, r = translate(dna), a = r.acids; let works, kind;
  if (r.start < 0) [works, kind] = [0, 'no start: the cell does not read it at all'];
  else if (a === ok && r.stopped) [works, kind] = [1, dna === GREEN ? 'this is the healthy gene' : 'silent: other letters, same protein'];
  else if (r.start !== 0) [works, kind] = [0, 'no start where it should be: the cell begins to read at a wrong place'];
  else if (!r.stopped) [works, kind] = [0, 'no stop: the protein gets too long and falls apart'];
  else if (a.length < ok.length && ok.startsWith(a)) [works, kind] = [a.length >= 8 ? 0.5 : 0, 'early stop: the protein is cut off'];
  else if (a.length !== ok.length || (dna.length - GREEN.length) % 3) [works, kind] = [0, (dna.length - GREEN.length) % 3 ? 'frameshift: every word after the change is read wrong' : 'a longer or shorter protein'];
  else { const bad = [...a].map((c, i) => [c, i]).filter(([c, i]) => c !== ok[i]), broke = bad.some(([, i]) => WORK.includes(i)), far = bad.some(([c, i]) => CLASS[c] !== CLASS[ok[i]]); [works, kind] = broke ? [0, 'changed in the part that does the work'] : far ? [0.5, 'one building block of another kind: it works badly'] : [1, 'one building block replaced by a similar one: it still works']; }
  return { ...r, works, kind, color: works === 1 ? 'green' : works ? 'pale green' : 'golden' };
}
export const edit = {
  set: (dna, i, b) => dna.slice(0, i) + b + dna.slice(i + 1), cut: (dna, i) => dna.slice(0, i) + dna.slice(i + 1), add: (dna, i, b) => dna.slice(0, i) + b + dna.slice(i),
};
export const letters = (a, b) => { let n = Math.abs(a.length - b.length); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) n++; return n; };
