// Texts, challenges and discoveries of the Genetics lab. check(s) looks at the lab: { stable, litter, born, gene, touched, claim }.
import { dragon, looks, copies, effect, letters, translate, GREEN, edit } from './model.js';

export const BROKEN = edit.set(GREEN, 15, 'T');      // AAA (Lys) became TAA (stop)
const is = (d, want) => { const l = looks(d); return Object.entries(want).every(([k, v]) => (k === 'sex' ? d.sex === v : l[k] === v)); };
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const CHALLENGES = [
  { id: 'gold', title: 'A golden surprise', goal: 'Both dragons are green. Breed them until a golden baby hatches.', mode: 'breed', make: () => ({ stable: [dragon('f', 'Gg WW hh PP FF'), dragon('m', 'Gg WW hh PP F')] }),
    hint: 'Just keep breeding. Each egg has a chance of 1 in 4.', why: 'Both parents carry a hidden copy of the golden gene. Green wins whenever there is at least one green copy, so gold only shows when a baby gets the golden copy from both sides: one time in four. Gregor Mendel found this with peas in 1865.',
    check: (s) => (s.born.some((d) => is(d, { color: 'golden' })) ? 'won' : null) },
  { id: 'carrier', title: 'Who hides the gold?', goal: 'One of the three green mothers carries a hidden golden gene. Find out who by breeding, select her, and press "She carries gold".', mode: 'breed', secret: true, claim: 'She carries gold',
    make: (rnd = Math.random) => ({ stable: [...shuffle([dragon('f', 'Gg WW hh PP FF'), dragon('f', 'GG WW Hh PP FF'), dragon('f', 'GG Ww hh Pp FF')], rnd), dragon('m', 'gg WW hh PP F')] }),
    hint: 'The golden father can only give golden copies. So a golden baby proves that its mother gave one too.', why: 'You did a test cross. The golden parent hides nothing, so the babies show what the other parent gave. One golden baby is proof. Green babies only are never a proof, but after ten of them you can be 99.9% sure.',
    check: (s) => (!s.claim ? null : s.claim.sex === 'f' && copies(s.claim, 'color') === 1 && s.claim.gen === 0 ? 'won' : 'No, she has two green copies. Breed more before you decide.') },
  { id: 'half', title: 'In between', goal: 'Breed a baby with short horns.', mode: 'breed', make: () => ({ stable: [dragon('f', 'GG WW HH PP FF'), dragon('m', 'GG WW hh PP F'), dragon('f', 'gg Ww HH pp FF'), dragon('m', 'Gg ww hh Pp F')] }),
    hint: 'Pair long horns with no horns.', why: 'For horns, no copy wins. One copy makes half as much horn as two. This is called incomplete dominance. Snapdragons do the same: red and white parents have pink flowers.',
    check: (s) => (s.born.some((d) => is(d, { horns: 'short horns' })) ? 'won' : null) },
  { id: 'dream', title: 'Dream dragon', goal: 'Breed a golden dragon with wings and long horns. Nobody here has all three.', mode: 'breed', make: () => ({ stable: [dragon('f', 'gg ww hh PP FF'), dragon('m', 'GG WW HH PP F')] }),
    hint: 'The children all look the same: green, with short horns. Keep a son and a daughter, and breed those two. Keep the best of their babies and go on.', why: 'In the first generation everything golden disappears, and in the second it is back. Genes do not mix like paint. They stay whole, hide, and come out again in new combinations. Breeders of dogs, apples and wheat have used this for thousands of years.',
    check: (s) => (s.born.some((d) => is(d, { color: 'golden', wings: 'wings', horns: 'long horns' })) ? 'won' : null) },
  { id: 'fire', title: 'Daughter of fire', goal: 'Only the father breathes fire. Breed a daughter that does too.', mode: 'breed', make: () => ({ stable: [dragon('f', 'GG WW Hh PP FF'), dragon('m', 'GG WW Hh PP f')] }),
    hint: 'The first daughters do not breathe fire, but every one of them carries the gene. Keep one, and pair her with a fire-breathing male.', why: 'The fire gene sits on the X chromosome. A son has only one X, so one copy is enough. A daughter needs two, one from each parent. Red-green color blindness works the same way: it affects about 1 in 12 men but only 1 in 200 women.',
    check: (s) => (s.born.some((d) => is(d, { fire: 'breathes fire', sex: 'f' })) ? 'won' : null) },
  { id: 'repair', title: 'Repair the gene', goal: 'This golden dragon has a broken gene for green. Repair it with a single change.', mode: 'gene', make: () => ({ gene: BROKEN, stable: [] }),
    hint: 'Read the words of three letters. One of them says Stop much too early.', why: 'One wrong letter made a stop sign in the middle, so the cell built only half of the enzyme. Many inherited diseases work like this. With tools such as CRISPR, doctors can now repair single letters in real cells.',
    check: (s) => (s.touched && effect(s.gene).works === 1 && letters(s.gene, BROKEN) === 1 && s.gene.length === GREEN.length ? 'won' : null) },
  { id: 'silent', title: 'Secret message', goal: 'Change at least 4 letters of the gene, but keep exactly the same protein.', mode: 'gene', make: () => ({ gene: GREEN, stable: [] }),
    hint: 'Most building blocks have several words. Often the third letter does not matter: GCT, GCC, GCA and GCG all mean Ala.', why: 'There are 64 words of three letters but only 20 building blocks, so most of them have more than one word. That is why many mutations change nothing at all.',
    check: (s) => (letters(s.gene, GREEN) >= 4 && s.gene.length === GREEN.length && translate(s.gene).acids === translate(GREEN).acids && translate(s.gene).stopped ? 'won' : null) },
];

const P = '#ff8ab3';
export const DISCOVERIES = {
  hidden: { id: 'bio-gen-recessive', title: 'The hidden copy', subtitle: 'Dominant and recessive', color: '#ffd166', equation: 'Gg × Gg → ¼ GG, ½ Gg, ¼ gg', how: 'Get a golden baby from two green parents.', text: 'Everybody has two copies of almost every gene. A recessive one stays invisible as long as a dominant one is there, and can come back generations later. That is how two parents with brown eyes can have a child with blue eyes.' },
  ratio: { id: 'bio-gen-ratio', title: 'Three to one', subtitle: 'Mendel\'s count', color: '#7ee0a8', equation: '', how: 'Breed two green carriers until you have 40 babies, and count.', text: 'Every single baby is chance, but many babies come close to three green ones for each golden one. Mendel counted more than 7000 peas and found 2.96 to 1. That is how he guessed that genes come in pairs, long before anybody had seen one.' },
  half: { id: 'bio-gen-incomplete', title: 'Neither one wins', subtitle: 'Incomplete dominance', color: P, equation: 'HH × hh → Hh', how: 'Pair a dragon with long horns and one without any.', text: 'Not every gene has a winner. Here one copy gives half the effect. Most traits of people, such as height or skin color, are the sum of hundreds of genes with small effects.' },
  linked: { id: 'bio-gen-x', title: 'On the X', subtitle: 'Sex-linked inheritance', color: '#ff8a5c', equation: '', how: 'Get a fire-breathing son from two parents that do not breathe fire.', text: 'Sons get their only X from their mother, so a hidden gene on it always shows. That is why color blindness and some blood diseases are much more common in men.' },
  stop: { id: 'bio-gen-stop', title: 'Full stop', subtitle: 'Nonsense mutation', color: '#ff5c7a', equation: 'TGG → TGA', how: 'In the gene editor, turn a word into TAA, TAG or TGA.', text: 'Three of the 64 words mean stop. If one appears too early, the cell builds only a piece of the protein, and it usually does not work.' },
  silent: { id: 'bio-gen-silent', title: 'A change that changes nothing', subtitle: 'Silent mutation', color: '#7fd0ff', equation: 'GCT = GCC = GCA = GCG = Ala', how: 'In the gene editor, change a letter so that the protein stays the same.', text: 'Most building blocks have several words, which often differ only in the third letter. So a part of all mutations has no effect. You carry about 60 new mutations that neither of your parents has.' },
  shift: { id: 'bio-gen-frameshift', title: 'All words shifted', subtitle: 'Frameshift', color: '#b58cff', equation: 'THE CAT ATE → THC ATA TE', how: 'In the gene editor, delete or insert a single letter.', text: 'The cell reads three letters at a time and never looks back. Delete one, and every word after it is wrong. Deleting three in a row is much less bad.' },
};
/** What the last litter or the last edit has shown. o: { mother, father, babies, tally, gene, touched } */
export function earned(o) {
  const out = []; if (o.babies?.length) { const { mother: m, father: f, babies: b } = o, l = looks;
    if (l(m).color === 'green' && l(f).color === 'green' && b.some((d) => l(d).color === 'golden')) out.push('hidden'); if (o.tally >= 40) out.push('ratio');
    if (copies(m, 'horns') + copies(f, 'horns') === 2 && copies(m, 'horns') !== 1) out.push('half'); if (l(m).fire === 'no fire' && l(f).fire === 'no fire' && b.some((d) => d.sex === 'm' && l(d).fire === 'breathes fire')) out.push('linked'); }
  if (o.touched) { const e = effect(o.gene); if (e.kind.startsWith('early stop')) out.push('stop'); if (e.kind.startsWith('silent')) out.push('silent'); if (e.kind.startsWith('frameshift') || (o.gene.length - GREEN.length) % 3) out.push('shift'); }
  return out;
}
