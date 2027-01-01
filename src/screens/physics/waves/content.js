// Texts, challenges and discoveries of the Wave tank. check(tank, run) is called several times a second: 'won' or null.
import { scene, createTank, source, ear, paint, DEEP, W } from './model.js';

// How strong the waves are at the ear of a challenge before the player does anything. Measured; the test checks them.
export const OPEN = { quiet: 0.152, harbor: 2.02, focus: 1.62 };

/** True once fn has held for `s` seconds without a break. */
const held = (k, run, ok, s) => { if (!ok) run.since = null; else run.since ??= k.t; return run.since != null && k.t - run.since >= s; };
const steady = (k, s = 2) => k.ear && k.ear.since > s;
export const CHALLENGES = [
  { id: 'quiet', title: 'A quiet place', goal: 'Both sources stay on. Drag the ear to a place at least 60 cm away from them where the water hardly moves.', lock: ['sources'], make: () => scene('two'),
    hint: 'Look for the calm lines between the beams. There, a crest from one source always meets a trough from the other.',
    why: 'Where one path is half a wavelength longer, crest meets trough and they cancel. This is interference. Headphones with noise cancelling make silence in the same way.',
    check: (k) => (k.sources.length === 2 && steady(k) && k.sources.every((s) => s.on && Math.hypot(s.x - k.ear.x, s.y - k.ear.y) > 60) && k.t > 6 && k.ear.loud < 0.45 * OPEN.quiet ? 'won' : null) },
  { id: 'harbor', title: 'Calm harbor', goal: 'The boat (the ear) must lie calm while the waves roll in. Build a wall, but leave the boat where it is.', lock: ['ear', 'sources'], make() { const k = createTank(); k.sources = [source(32, 90, { line: 66, f: 3 })]; k.ear = ear(215, 90); return k; },
    hint: 'A wall close to the boat protects it better than one far away. Make it longer than one wavelength.',
    why: 'Behind the wall lies a shadow. It is not perfectly calm, because waves bend around the ends of the wall. Long waves bend more, so they reach deeper into the shadow.',
    check: (k, run) => (held(k, run, k.t > 6 && k.ear.loud < 0.3 * OPEN.harbor, 2) ? 'won' : null) },
  { id: 'corner', title: 'Around the corner', goal: 'No wave gets past this wall. Open one small gap (at most 22 cm wide) so that the ear hears something.', lock: ['ear', 'sources'], make() { const k = createTank(); paint(k, 131, 0, 131, 179, 2, 'wall'); k.sources = [source(32, 90, { line: 66, f: 2.5 })]; k.ear = ear(235, 145); return k; },
    hint: 'Use Erase with a small brush. The gap does not have to be in line with the ear.',
    why: 'Behind a gap about as wide as the wave is long, the wave spreads out in all directions. That is diffraction, and it is why you can hear somebody around a corner. Light has very short waves, so you cannot see them.',
    check: (k, run) => { let open = 0; for (let y = 0; y < 180; y++) if (!k.wall[y * W + 131]) open++; return held(k, run, open > 0 && open <= 22 && k.ear.loud > 0.1, 1) ? 'won' : null; } },
  { id: 'tune', title: 'Find the silent tone', goal: 'Waves reach the ear through two gaps. Leave everything in place and change only the beats per second until the ear hears almost nothing.', lock: ['ear', 'sources', 'draw'], make() { const k = scene('slits'); k.sources[0].f = 3.6; k.ear = ear(215, 148); return k; },
    hint: 'The path through one gap is longer than through the other. You need the wave for which the difference is half a wavelength. Turn slowly and wait a moment after each change.',
    why: 'The two paths differ by a fixed length. When that is half a wavelength, the two waves cancel. Thomas Young did this with light in 1801 and measured its wavelength, a few ten-thousandths of a millimeter.',
    check: (k, run) => { if (run.f !== k.sources[0].f) { run.f = k.sources[0].f; run.at = k.t; } return k.t - run.at > 5 && k.t > 7 && k.ear.loud < 0.115 ? 'won' : null; } },
  { id: 'focus', title: 'Catch the wave', goal: 'Make the waves at the ear at least 1.6 times as high as they arrive, with nothing but shallow water.', lock: ['ear', 'sources', 'wall'], make() { const k = createTank(); k.sources = [source(32, 90, { line: 66, f: 4 })]; k.ear = ear(205, 90); return k; },
    hint: 'Waves are slower over shallow water. Draw a shape like a lentil, thick in the middle, so that the middle of the wave falls behind.',
    why: 'The middle of the wave loses time in the shallow water, so the wave comes out curved and runs together in one point. A glass lens does the same with light: light is slower in glass.',
    check: (k, run) => { let low = 0; for (const v of k.low) low += v; return held(k, run, k.t > 5 && low > 60 && k.ear.loud > 1.6 * OPEN.focus, 1) ? 'won' : null; } },
  { id: 'doppler', title: 'Higher pitch', goal: 'The boat makes 3 waves per second. Let it move so that the ear hears at least 4 per second, without changing the beats.', lock: ['beats', 'sources'], make() { const k = createTank(); k.sources = [source(45, 90, { f: 3 })]; k.ear = ear(270, 90); return k; },
    hint: 'Give the boat some speed with the slider. In front of a moving boat the waves are squeezed together.',
    why: 'The boat runs after its own waves, so they come closer together in front and farther apart behind. That is the Doppler effect. An ambulance sounds higher when it comes and lower when it leaves, and astronomers measure the speed of stars with it.',
    check: (k) => (k.sources[0]?.f === 3 && k.ear.f >= 4 && k.ear.f < 12 && steady(k, 1) ? 'won' : null) },
];
const B = '#5cc8ff';
export const DISCOVERIES = {
  cancel: { id: 'phys-wave-interference', title: 'Wave plus wave is nothing', subtitle: 'Interference', color: B, equation: 'path difference = (n + ½)·λ', how: 'Put the ear on a calm line between two sources that are both on.', text: 'Waves add up. Where crest meets crest they get higher, and where crest meets trough they cancel. Particles cannot do that, so interference is the proof that something is a wave.' },
  bend: { id: 'phys-wave-diffraction', title: 'Around the corner', subtitle: 'Diffraction', color: '#7ee0a8', equation: '', how: 'Put the ear behind a wall with a narrow gap, off to the side.', text: 'After a narrow gap a wave spreads in all directions. The narrower the gap compared with the wavelength, the wider it spreads. This is why you hear people around a corner before you see them.' },
  slow: { id: 'phys-wave-refraction', title: 'Bent by shallow water', subtitle: 'Refraction', color: '#8fe0e0', equation: 'sin α / sin β = c₁ / c₂', how: 'Draw a patch of shallow water in front of the ear and watch the waves get shorter and turn.', text: 'Waves are slower in shallow water. A wave that arrives at an angle is slowed on one side first and turns. That is why sea waves always arrive almost parallel to the beach, and how lenses bend light.' },
  doppler: { id: 'phys-wave-doppler', title: 'Higher in front, lower behind', subtitle: 'The Doppler effect', color: '#ffd166', equation: 'f = f₀ / (1 − v / c)', how: 'Let a source move and listen in front of it.', text: 'A moving source squeezes its waves together in front and stretches them behind. Ambulances, speed cameras and the red light of distant galaxies all show it.' },
  boom: { id: 'phys-wave-boom', title: 'Faster than its own waves', subtitle: 'Sonic boom', color: '#ff8a5c', equation: 'sin θ = c / v', how: 'Make a boat faster than 63 cm/s, the speed of the waves.', text: 'When the source is faster than the waves, they cannot run ahead. They pile up into one sharp, V-shaped front. Fast boats make one in shallow water, and a jet makes one in the air: the sonic boom.' },
  swing: { id: 'phys-wave-standing', title: 'The box sings along', subtitle: 'Resonance', color: '#b58cff', equation: 'L = n · λ / 2', how: 'In the closed box, change the beats per second slowly until the water swings high.', text: 'Waves run back and forth between the walls. At certain beats every round trip arrives just in time to help the next one, and the water swings higher and higher without moving along. Every guitar, flute and organ pipe works like this.' },
};
/** Discoveries that the tank shows right now. o.hands: the player has changed something. */
export function earned(k, o) {
  const out = [], e = k.ear, on = k.sources.filter((s) => s.on); if (!o.hands || !e || k.t < 1) return out;
  const far = on.length > 0 && on.every((s) => Math.hypot(s.x - e.x, s.y - e.y) > 50), moving = on.find((s) => s.vx || s.vy);
  if (moving && Math.hypot(moving.vx, moving.vy) > DEEP * 1.1) out.push('boom');
  if (steady(k, 3) && k.t > 5 && far && !moving) {
    if (on.length === 2 && !on.some((s) => s.line) && e.loud < 0.04 * (on[0].a + on[1].a) / 2) out.push('cancel');
    const wallBetween = on.length === 1 && between(k, on[0], e); if (wallBetween === 'wall' && e.loud > 0.1) out.push('bend'); if (wallBetween === 'low' && e.loud > 0.07) out.push('slow');
  }
  if (moving && on.length === 1 && e.f && Math.abs(e.f / moving.f - 1) > 0.15 && e.f < 12 && steady(k, 1)) out.push('doppler');
  if (k.t > 9 && on.length === 1 && !moving && e.loud > 0.56 * on[0].a && boxed(k, on[0])) out.push('swing');
  return out;
}
/** What lies on the straight line from a source to the ear. */
function between(k, s, e) { let low = 0; for (let q = 0; q <= 200; q++) { const i = Math.round(s.y + (e.y - s.y) * q / 200) * W + Math.round(s.x + (e.x - s.x) * q / 200); if (k.wall[i]) return 'wall'; low += k.low[i]; } return low > 8 ? 'low' : ''; }
const boxed = (k, s) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { for (let q = 1; q < 320; q++) { const x = Math.round(s.x) + a * q, y = Math.round(s.y) + b * q; if (x < 0 || y < 0 || x >= W || y >= 180) return false; if (k.wall[y * W + x]) return true; } return false; });
