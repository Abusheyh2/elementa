// Texts, challenges and discoveries of the Ecosystem. check(k, run) is called several times a second: 'won', a reason why it is lost, or null.
import { createIsland, shade, YEAR } from './model.js';

const seed = () => 1 + Math.floor(Math.random() * 1e6);
export const CHALLENGES = [
  { id: 'limit', title: 'As many as possible', goal: 'Get more than 600 rabbits onto this island at the same time. You can only add 100 by hand.', most: { rabbits: 100 }, make: (s = seed()) => createIsland({ seed: s }),
    hint: 'What keeps their number down right now? Take it away, or make the grass grow better.',
    why: 'Foxes kept the herd small. Without them it grows until the food runs short, and then hunger sets the limit. Biologists call the number that an area can feed its carrying capacity.',
    check: (k) => (k.rabbits.length > 600 ? 'won' : null) },
  { id: 'settle', title: 'An empty island', goal: 'Nothing but grass here. Bring rabbits and foxes so that both are still alive 4 years after the first fox arrives.', make: (s = seed()) => createIsland({ seed: s, rabbits: 0, foxes: 0 }),
    hint: 'Foxes need a big herd. Start with rabbits, wait until there are a few hundred, and only then bring a few foxes.',
    why: 'Every hunter needs many times its own weight in prey, and the prey needs many times its weight in plants. That is why food chains are short and big hunters are rare.',
    check(k, run) { if (k.foxes.length) run.from ??= k.t; if (run.from == null) return null; if (!k.foxes.length) return 'The foxes died out. They need more rabbits at the start.'; if (!k.rabbits.length) return 'The rabbits are gone, and soon the foxes will be too.'; return k.t - run.from >= 4 * YEAR ? 'won' : null; } },
  { id: 'rescue', title: 'Too many hunters', goal: 'Only 20 rabbits are left, and 45 hungry foxes. Save the island: get at least 200 rabbits, with at least 4 foxes still alive.', most: { rabbits: 0 }, make: (s = seed()) => createIsland({ seed: s, rabbits: 20, foxes: 45 }),
    hint: 'Be quick, and do not take all the foxes. You can also bring some back later.',
    why: 'Too many hunters eat the animals that would have raised the next generation, and then they starve themselves. Fishing works the same way: catch too much now, and there is nothing left to catch.',
    check: (k) => (k.rabbits.length < 2 ? 'No rabbits are left.' : k.rabbits.length >= 200 && k.foxes.length >= 4 ? 'won' : null) },
  { id: 'white', title: 'Winter is coming', goal: 'Over 5 years the ground turns white, and dark rabbits are easy to see. Keep rabbits and foxes alive until the average fur is above 0.6. You cannot add rabbits.', most: { rabbits: 0 }, snow: true,
    make(s = seed()) { const k = createIsland({ seed: s }); k.snow = true; return k; },
    hint: 'Without foxes nothing changes: they are the reason why white fur helps. But too many foxes eat everybody. Watch the numbers, and add or remove foxes.',
    why: 'No rabbit changed its color. Young rabbits differ a little from their parents, and the ones that are hard to see live longer and have more young. Over many generations the whole herd turns white. That is natural selection, and it is how the snow hare got its winter coat.',
    check: (k) => (k.rabbits.length < 2 ? 'All rabbits were eaten.' : k.t > YEAR && k.foxes.length >= 2 && shade(k) > 0.6 ? 'won' : null) },
];

const G = '#9bd36a';
export const DISCOVERIES = {
  limit: { id: 'bio-eco-capacity', title: 'The island is full', subtitle: 'Carrying capacity', color: G, equation: '', how: 'Remove the foxes and let the rabbits multiply until the grass sets the limit.', text: 'No herd grows forever. When there are more mouths than the grass can feed, as many animals starve as are born. The number that an area can feed for long is its carrying capacity.' },
  cycle: { id: 'bio-eco-cycle', title: 'Up and down, again and again', subtitle: 'Hunters and prey', color: '#ffd166', equation: '', how: 'Bring foxes to an island full of rabbits and watch the two curves for a few years.', text: 'Many rabbits feed many young foxes. Many foxes eat most of the rabbits. Then the foxes starve, and the rabbits come back. The curve of the foxes follows the curve of the rabbits with a delay. Fur traders in Canada saw the same with hares and lynx for more than 90 years.' },
  hunger: { id: 'bio-eco-producers', title: 'Everything eats sunlight', subtitle: 'Producers', color: '#7ee0a8', equation: '', how: 'Turn the rain down to zero and watch who disappears.', text: 'Without rain the grass stops growing, then the rabbits starve, then the foxes, although no fox ever ate grass. Plants are the producers: they bring the energy of the Sun into the food web, and everybody else lives on it.' },
  overkill: { id: 'bio-eco-overhunting', title: 'Eaten out of house and home', subtitle: 'Overhunting', color: '#ff8a5c', equation: '', how: 'Bring far too many foxes to the island.', text: 'The foxes ate so much that nothing was left, and then they died out themselves. Hunters cannot plan ahead. People can: that is why there are limits on hunting and fishing.' },
  select: { id: 'bio-eco-selection', title: 'The herd changes color', subtitle: 'Natural selection', color: '#dfe6ff', equation: '', how: 'Let it snow on the island for a few years, with foxes around.', text: 'Young rabbits differ a little from their parents. Foxes catch those that stand out, so the others have more young. Nobody planned it, and no single rabbit changed, but after some years the whole herd matches the ground.' },
};
/** What the island has shown since the player changed something. start = the average fur at the beginning, hands = the tick of the last change or null. */
export function earned(k, { hands, start, foxes, rain }) {
  const out = []; if (hands == null) return out; const n = k.rabbits.length, L = k.log;
  if (!k.foxes.length && n > 600) out.push('limit'); if (rain && k.rain < 0.1 && n < 30 && k.t - hands > YEAR / 2 && k.starved > 50) out.push('hunger');
  if (foxes && !k.foxes.length && n < 40 && k.eaten > 60 && k.rain > 0.5) out.push('overkill'); if (k.snow && n > 30 && shade(k) - start > 0.3) out.push('select');
  if (foxes && k.t - hands > 2.5 * YEAR && swings(L) >= 2) out.push('cycle'); return out;
}
/** How often the foxes peaked after the rabbits had peaked. */
export function swings(log) {
  const soft = (c) => log.map((_, i) => { let m = 0, n = 0; for (let q = Math.max(0, i - 12); q <= Math.min(log.length - 1, i + 12); q++) { m += log[q][c]; n++; } return m / n; }), peaks = (a) => { const top = Math.max(...a); return a.map((v, i) => i).filter((i) => i > 25 && i < a.length - 25 && a[i] > top * 0.35 && a[i] >= Math.max(...a.slice(i - 25, i + 26)) && Math.min(...a.slice(Math.max(0, i - 110), i)) < a[i] * 0.8); };
  const r = peaks(soft(0)), f = peaks(soft(1)); return r.filter((i) => f.some((j) => j > i && j - i < 110)).length;
}
