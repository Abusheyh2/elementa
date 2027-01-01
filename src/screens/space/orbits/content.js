// Texts, challenges and discoveries of the Orbit lab. check(w, log) looks at the world after every frame: 'won', a reason why it is lost, or null.
import { add, createWorld, scene, EARTH, JUPITER, G, KMS, centerOf } from './model.js';

const mine = (w, log) => w.bodies.filter((b) => b.mine && log[b.id]).map((b) => ({ b, k: log[b.id] }));
const sunOnly = () => scene('empty');
export const CHALLENGES = [
  { id: 'circle', title: 'Round and round', goal: 'Launch a planet into a nearly round orbit and let it go round once. Aim and speed are up to you.', circle: false, view: 2.4, rate: 0.25, make: sunOnly,
    hint: 'Drag sideways, at a right angle to the line to the star. While you drag, the panel shows the speed that a circle needs at that place.',
    why: 'An orbit is a fall that never ends. The planet falls toward the star all the time, but it also moves sideways just fast enough to keep missing it.',
    check: (w, log) => (mine(w, log).some(({ k }) => k.round && k.shape < 0.06) ? 'won' : null) },
  { id: 'year', title: 'A two-year year', goal: 'Make a planet that needs 2 Earth years for one round. Between 1.9 and 2.1 counts.', circle: true, view: 2.4, rate: 0.3, make: sunOnly,
    hint: 'Farther out is slower, and the path is longer too. Try a circle at about 1.6 AU.',
    why: 'Kepler found the rule in 1619: the square of the year grows like the cube of the distance. 1.59 × 1.59 × 1.59 = 4 = 2 × 2. So at 1.59 times the distance of Earth, a year lasts exactly twice as long.',
    check: (w, log) => (mine(w, log).some(({ k }) => k.round && k.o.bound && k.o.period > 1.9 && k.o.period < 2.1) ? 'won' : null) },
  { id: 'comet', title: 'Make a comet', goal: 'Launch something that comes at least 9 times closer to the star than it gets at its farthest, and let it go round once.', circle: false, view: 3.2, rate: 0.3, make: sunOnly,
    hint: 'Start far out and launch it sideways, but much slower than a circle needs. Not too slow, or it hits the star.',
    why: 'Close to the star it races, far away it crawls. A line from the star to the comet sweeps over the same area every day. Real comets spend almost all their time far out in the cold.',
    check: (w, log) => (mine(w, log).some(({ k }) => k.round && k.far > 9 * k.near) ? 'won' : null) },
  { id: 'escape', title: 'Leave for good', goal: 'Launch an asteroid from inside the orbit of Mars so that it never comes back. Use less than 45 km/s.', circle: false, view: 4, rate: 0.3, make: () => scene('inner'),
    hint: 'Escape needs only 1.41 times the speed of a circle. At the distance of Earth that is 42 km/s.',
    why: 'Above the escape speed the star still pulls and slows the asteroid down, but the pull fades with distance faster than the speed does. It never stops.',
    check: (w, log) => (mine(w, log).some(({ b, k }) => b.from < 1.6 && b.speed < 45 && !k.o.bound && k.o.r > 5) ? 'won' : null) },
  { id: 'suns', title: 'Two sunsets', goal: 'Give these two suns a planet that is still with them after 10 years.', circle: true, view: 3.2, rate: 0.6,
    make() { const w = scene('binary'); w.bodies = w.bodies.filter((b) => b.mass > 0.1); return w; },
    hint: 'Close to the suns the pull changes all the time. Stay at least 3 times as far away as the suns are from each other.',
    why: 'From far away, two suns pull almost like one. Close by, every round gives the planet a different kick, until it is thrown out. Real planets with two suns, like Kepler-16b, keep the same distance.',
    check: (w, log) => (mine(w, log).some(({ b, k }) => b.kind !== 'star' && k.years >= 10 && k.o.r < 8) ? 'won' : null) },
  { id: 'sling', title: 'Steal speed from a planet', goal: 'This giant weighs ten Jupiters. Launch an asteroid too slowly to escape from the star, and let the giant throw it out.', circle: false, view: 7, rate: 1, ahead: 9,
    make() { const w = createWorld(), v = Math.sqrt(G / 5.203), s = add(w, { name: 'Sun', kind: 'star', mass: 1, km: 696000, rgb: [255, 210, 90], size: 13 }); add(w, { name: 'Giant', kind: 'giant', mass: 10 * JUPITER, km: 75000, rgb: [235, 180, 130], size: 9, x: 5.203, y: 0, vx: 0, vy: v }); s.vy = -v * 10 * JUPITER; return w; },
    hint: 'Launch from about 2 AU, 1.3 times as fast as a circle needs. Move the start around the star and watch the dotted path, until it bends at the giant and leaves the picture.',
    why: 'Passing behind a moving planet pulls the asteroid along, and it leaves faster than it came. The planet loses the same amount of momentum, far too little to notice. Voyager 2 visited four planets this way.',
    check: (w, log) => (mine(w, log).some(({ b, k }) => b.kind === 'asteroid' && b.startEnergy < 0 && !k.o.bound && k.o.r > 9) ? 'won' : null) },
];

const C = '#b58cff';
export const DISCOVERIES = {
  circle: { id: 'space-orbit-circle', title: 'Falling forever', subtitle: 'A round orbit', color: '#7fd0ff', equation: 'v = √(G·M / r)', how: 'Launch a planet at a right angle to its star, at just the right speed, and wait for one full round.',
    text: 'Your planet falls toward its star all the time, but moves sideways just fast enough to keep missing it. That is all an orbit is. The space station stays up in the same way.' },
  ellipse: { id: 'space-orbit-ellipse', title: 'Orbits are ellipses', subtitle: 'Kepler\'s first law', color: C, equation: 'r = a·(1 − e²) / (1 + e·cos θ)', how: 'Launch a planet slower than a circle needs and let it go round once.',
    text: 'A circle is only the special case. Every closed orbit is an ellipse, with the star not in the middle but in one of its two focus points. Near the star the planet is fast, far away it is slow.' },
  third: { id: 'space-orbit-third', title: 'Far planets have long years', subtitle: 'Kepler\'s third law', color: C, equation: 'T² = a³ (years, AU, one Sun)', how: 'Put two planets at different distances around one star and let both go round once.',
    text: 'The square of the year grows like the cube of the distance. Mercury needs 88 days for one round, Neptune 165 years.' },
  escape: { id: 'space-orbit-escape', title: 'Gone for good', subtitle: 'Escape speed', color: '#ff8a5c', equation: 'v = √(2·G·M / r)', how: 'Launch something 1.5 times as fast as a circle needs.',
    text: 'Above the escape speed nothing comes back. It is only 1.41 times the speed of a circle. From the surface of Earth it is 11.2 km/s.' },
  crash: { id: 'space-orbit-crash', title: 'Straight in', subtitle: 'Without sideways speed', color: '#ffd166', equation: '', how: 'Let go of a planet without giving it any speed.',
    text: 'Gravity only pulls inward. Without enough sideways speed there is no orbit, only a fall. To drop a probe into the Sun, engineers must first cancel the speed of Earth, and that is harder than leaving the solar system.' },
  sling: { id: 'space-orbit-sling', title: 'Gravity assist', subtitle: 'Speed stolen from a planet', color: '#ebb482', equation: '', how: 'Send an asteroid close behind a moving planet, so that it leaves the star for good.',
    text: 'The asteroid fell behind the planet and was pulled along. It left faster than it came, and the planet lost a tiny bit of speed. Space probes save years of travel like this.' },
  suns: { id: 'space-orbit-suns', title: 'A planet with two suns', subtitle: 'Circumbinary orbit', color: '#ffb080', equation: '', how: 'Keep a planet of your own for 5 years in the Two suns scene.',
    text: 'Seen from far enough, two suns pull almost like one, so a planet can circle both. Astronomers have found more than a dozen such planets since 2011.' },
};
/** Which discoveries the player's own bodies have just earned. */
export function earned(w, log) {
  const out = [], own = mine(w, log), stars = w.bodies.filter((b) => b.mass > 0.05);
  for (const { b, k } of own) {
    if (b.kind === 'star' || b.kind === 'hole') continue; const one = stars.length === 1;
    if (one && k.round && k.shape < 0.05) out.push('circle'); if (one && k.round && k.shape > 0.2) out.push('ellipse');
    if (b.startEnergy < 0 && !k.o.bound && k.o.r > 9 && one) out.push('sling'); else if (one && b.startEnergy > 0 && !k.o.bound && k.o.r > 3 * b.from) out.push('escape');
    if (stars.length === 2 && k.years > 5 && k.o.r < 8 && !stars.some((s) => s.mine)) out.push('suns');
  }
  const rounds = own.filter(({ k }) => k.round && k.o.bound).map(({ k }) => k.o.a); if (stars.length === 1 && rounds.length > 1 && Math.max(...rounds) > 1.3 * Math.min(...rounds)) out.push('third');
  if (w.hits.some((h) => h.small.mine && h.big.kind === 'star')) out.push('crash');
  return out;
}
export const FACTS = { asteroid: 'A rock too light to pull on anything.', planet: 'As heavy as Earth.', giant: 'As heavy as Jupiter: 318 Earths, but only a thousandth of the Sun.', star: 'Half as heavy as the Sun. It moves everything around it.', hole: 'Ten times as heavy as the Sun. From a distance it pulls like any star of that mass.' };
export { KMS, EARTH, centerOf };
