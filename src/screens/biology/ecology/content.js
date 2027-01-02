// Texts, challenges and discoveries of the Ecosystem. check(k, run) is called several times a second: 'won', a reason why it is lost, or null.
import { createIsland, shade, tick, YEAR, W, H } from './model.js';
import { setFire, LAND, BUILT } from './land.js';
import { addPerson } from './people.js';

const seed = () => 1 + Math.floor(Math.random() * 1e6);
/** A world with one village of settlers. */
function settled(s, o) {
  const k = createIsland({ seed: s, wild: true, rabbits: 120, foxes: 0, ...o }); let best = [64, 36], top = -1;
  for (let n = 0; n < 200; n++) { const x = 20 + k.rnd() * (W - 40), y = 14 + k.rnd() * (H - 28); let q = 0; for (let b = -9; b <= 9; b += 3) for (let a = -9; a <= 9; a += 3) { const i = Math.floor(y + b) * W + Math.floor(x + a); if (k.land[i] === LAND.meadow) q += k.tree[i] ? 1.5 : 1; } if (q > top) { top = q; best = [x, y]; } }
  for (let n = 0; n < 8; n++) addPerson(k, best[0] + k.rnd() - 0.5, best[1] + k.rnd() - 0.5); return k;
}
/** Houses and fires close to a village. */
const around = (k, v) => { let n = 0, f = 0; if (v) for (let y = Math.max(0, v.y - 26 | 0); y < Math.min(H, v.y + 26); y++) for (let x = Math.max(0, v.x - 26 | 0); x < Math.min(W, v.x + 26); x++) { const i = y * W + x; if (k.fire[i]) f++; if (k.built[i] === BUILT.house && Math.abs(x - v.x) < 14 && Math.abs(y - v.y) < 14) n++; } return { houses: n, fires: f }; };
const houses = (k) => k.villages.reduce((n, v) => n + v.houses, 0), trees = (k) => { let n = 0; for (const t of k.tree) if (t > 60) n++; return n; };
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
  { id: 'rain', title: 'Make it rain', goal: 'It hardly rains here. Help these settlers grow to 50 people within 5 years. All you have is rain clouds.', tools: ['cloud'], rain: true, make: (s = seed()) => settled(s, { rain: 0.3 }),
    hint: 'Hold the cloud over their fields, not over the forest. Hold longer, and it rains harder.', why: 'Water decides how much a field can feed, and that decides how many people can live there. The first cities stood on rivers in dry land, on the Nile, the Euphrates and the Indus, because there the water could be led to the fields.',
    check: (k) => (!k.people.length ? 'Everybody is gone.' : k.people.length >= 50 ? 'won' : k.t > 5 * YEAR ? `5 years are over, and only ${k.people.length} people live here.` : null) },
  { id: 'blaze', title: 'Fire at the village', goal: 'The dry meadow burns, and the fire runs toward the village from three sides. Protect it for 30 seconds: at least 60% of the houses must still stand.', tools: ['cloud', 'water'], rain: true,
    make(s = seed()) { const k = settled(s, { rain: 1 }); for (let t = 0; t < 1900; t++) tick(k); k.rain = 0.15; k.wet.fill(0.05); k.clouds = []; const v = k.villages.sort((a, b) => b.houses - a.houses)[0]; k.grass.forEach((g, i) => { if (k.land[i] === LAND.meadow && !k.built[i]) k.grass[i] = 0.9; }); k.main = v; k.start = around(k, v).houses; k.doused = k.made = 0; if (v) for (const [a, b] of [[-18, 0], [13, -13], [13, 13]]) setFire(k, v.x + a, v.y + b, 3); k.t0 = k.t; return k; },
    hint: 'Do not chase the flames. Make the ground wet in front of the fire, around the houses.', why: 'Fire needs fuel, air and heat. Wet grass does not get hot enough, because the water has to boil away first. Firefighters do the same: they wet or clear a strip that the fire cannot cross.',
    check(k) { const { houses: n, fires } = around(k, k.main); return n < k.start * 0.6 ? 'Too many houses burned down.' : k.t < k.t0 + 300 && (fires || k.t < k.t0 + 60) ? null : k.made ? 'won' : fires ? null : 'The fire died down by itself this time. Start again.'; } },
];

const G = '#9bd36a';
const has = { houses, trees };
export const DISCOVERIES = {
  limit: { id: 'bio-eco-capacity', title: 'The island is full', subtitle: 'Carrying capacity', color: G, equation: '', how: 'Remove the foxes and let the rabbits multiply until the grass sets the limit.', text: 'No herd grows forever. When there are more mouths than the grass can feed, as many animals starve as are born. The number that an area can feed for long is its carrying capacity.' },
  cycle: { id: 'bio-eco-cycle', title: 'Up and down, again and again', subtitle: 'Hunters and prey', color: '#ffd166', equation: '', how: 'Bring foxes to an island full of rabbits and watch the two curves for a few years.', text: 'Many rabbits feed many young foxes. Many foxes eat most of the rabbits. Then the foxes starve, and the rabbits come back. The curve of the foxes follows the curve of the rabbits with a delay. Fur traders in Canada saw the same with hares and lynx for more than 90 years.' },
  hunger: { id: 'bio-eco-producers', title: 'Everything eats sunlight', subtitle: 'Producers', color: '#7ee0a8', equation: '', how: 'Turn the rain down to zero and watch who disappears.', text: 'Without rain the grass stops growing, then the rabbits starve, then the foxes, although no fox ever ate grass. Plants are the producers: they bring the energy of the Sun into the food web, and everybody else lives on it.' },
  overkill: { id: 'bio-eco-overhunting', title: 'Eaten out of house and home', subtitle: 'Overhunting', color: '#ff8a5c', equation: '', how: 'Bring far too many foxes to the island.', text: 'The foxes ate so much that nothing was left, and then they died out themselves. Hunters cannot plan ahead. People can: that is why there are limits on hunting and fishing.' },
  farm: { id: 'bio-eco-farming', title: 'From camp to village', subtitle: 'The first farmers', color: '#f0c040', equation: '', how: 'Set people free on good land and wait until they have built 10 houses.', text: 'Hunters and gatherers need a lot of land, so there were never many of them. About 10,000 years ago people began to grow their food. A field feeds many more mouths than a forest of the same size, so villages grew, and later cities.' },
  forest: { id: 'bio-eco-forest', title: 'The last trees', subtitle: 'Using up a forest', color: '#4f9a4a', equation: '', how: 'Let people settle near a small forest and watch the trees.', text: 'They cut trees faster than new ones grew. A forest gives wood forever, but only as much as grows back each year. Foresters call that sustainable: never take more than what grows.' },
  ash: { id: 'bio-eco-fire', title: 'After the fire', subtitle: 'Succession', color: '#ff8a5c', equation: '', how: 'Burn a large meadow or forest, and come back a year later.', text: 'The black ground did not stay empty. Grass came back first, because its roots had survived, and trees follow much later. Some plants even need fire: the cones of certain pines open only in great heat.' },
  douse: { id: 'bio-eco-rain', title: 'Rain against fire', subtitle: 'Wet fuel does not burn', color: '#5cc8ff', equation: '', how: 'Put out a fire with a heavy rain cloud.', text: 'Water takes the heat away. Before wet grass can burn, all its water has to boil off, and that costs more heat than the flames next to it can give.' },
  select: { id: 'bio-eco-selection', title: 'The herd changes color', subtitle: 'Natural selection', color: '#dfe6ff', equation: '', how: 'Let it snow on the island for a few years, with foxes around.', text: 'Young rabbits differ a little from their parents. Foxes catch those that stand out, so the others have more young. Nobody planned it, and no single rabbit changed, but after some years the whole herd matches the ground.' },
};
/** What the island has shown since the player changed something. start = the average fur at the beginning, hands = the tick of the last change or null. */
export function earned(k, { hands, start, foxes, rain, people }) {
  const out = []; if (hands == null) return out; if (people && has.houses(k) >= 10) out.push('farm'); if (k.chopped > 40 && has.trees(k) < 15) out.push('forest'); if (k.scorched > 80 && !k.burning && k.t - k.lastFire > YEAR / 2) out.push('ash'); if (k.doused > 25 && k.clouds.some((c) => c.mine)) out.push('douse');
  const n = k.rabbits.length, L = k.log;
  if (!k.foxes.length && n > 600) out.push('limit'); if (rain && k.rain < 0.1 && n < 30 && k.t - hands > YEAR / 2 && k.starved > 50) out.push('hunger');
  if (foxes && !k.foxes.length && n < 40 && k.eaten > 60 && k.rain > 0.5) out.push('overkill'); if (k.snow && n > 30 && shade(k) - start > 0.3) out.push('select');
  if (foxes && k.t - hands > 2.5 * YEAR && swings(L) >= 2) out.push('cycle'); return out;
}
/** How often the foxes peaked after the rabbits had peaked. */
export function swings(log) {
  const soft = (c) => log.map((_, i) => { let m = 0, n = 0; for (let q = Math.max(0, i - 12); q <= Math.min(log.length - 1, i + 12); q++) { m += log[q][c]; n++; } return m / n; }), peaks = (a) => { const top = Math.max(...a); return a.map((v, i) => i).filter((i) => i > 25 && i < a.length - 25 && a[i] > top * 0.35 && a[i] >= Math.max(...a.slice(i - 25, i + 26)) && Math.min(...a.slice(Math.max(0, i - 110), i)) < a[i] * 0.8); };
  const r = peaks(soft(0)), f = peaks(soft(1)); return r.filter((i) => f.some((j) => j > i && j - i < 110)).length;
}
