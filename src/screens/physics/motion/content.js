// Scenes, challenges and discoveries of the Motion lab. check(k, d, run) looks at a running design: 'won', a reason why it is lost, or null.
import { ball, track, spring, rope, arc, onTrack, period } from './model.js';

export const slope = (from, to, x0, x1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = t * t * (3 - 2 * t); return [x0 + (x1 - x0) * t, from + (to - from) * s]; });      // a hill that starts and ends level
const inside = (b, [x0, y0, x1, y1]) => b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1, basket = (x, y = 0, w = 1.1, h = 0.9) => [x, y, x + w, y + h];
const walls = ([x0, y0, x1, y1]) => [track([[x0, y1], [x0, y0], [x1, y0], [x1, y1]], 'wood', { lock: true, basket: true })];
const rest = (k, b) => k.t > 1 && Math.hypot(b.vx, b.vy) < 0.05;
export const loopTrack = (x, R) => [...slope(6.2, 0.02, 0.4, x), ...arc(x, 0.02 + R, R, -0.25, 0.75).map(([a, b], i, all) => [a + 0.45 * i / all.length, b]), [x + 4, 0.02]];

export const SCENES = [
  { id: 'hills', name: 'Hills', note: 'Press Run and watch the energy change its form', make: () => { const hills = [...slope(5, 2.8, 0.4, 3.4), ...slope(2.8, 4.1, 3.4, 6.2).slice(1), ...slope(4.1, 2.4, 6.2, 9.2).slice(1), ...slope(2.4, 5.8, 9.2, 11.8).slice(1)]; return { gravity: 'earth', pieces: [track(hills), onTrack('heavy', hills, 0.9)] }; } },
  { id: 'empty', name: 'Empty room', note: 'Draw a track and let a ball roll', make: () => ({ gravity: 'earth', pieces: [ball('light', 1.5, 5.5)] }) },
  { id: 'loop', name: 'Looping', note: 'Why does it not fall down at the top?', make: () => ({ gravity: 'earth', pieces: [track(loopTrack(4.6, 1)), onTrack('light', loopTrack(4.6, 1), 0.8)] }) },
  { id: 'cradle', name: 'Cradle', note: 'One ball in, one ball out', make: () => { const r = 0.2, p = [0, 1, 2, 3, 4].map((i) => ball('heavy', 5.2 + i * 2 * r + 0.002 * i, 2)); p[0] = ball('heavy', 5.2 - 2.2, 2 + 3 - Math.sqrt(9 - 2.2 ** 2)); return { gravity: 'earth', pieces: [...p, ...[0, 1, 2, 3, 4].map((i) => rope(5.2 + i * 2 * r + 0.002 * i, 5, i))] }; } },
  { id: 'bounce', name: 'Bouncing', note: 'Rubber gives back most of the energy, other balls turn it into heat', make: () => ({ gravity: 'earth', pieces: [ball('light', 3, 5.5), ball('rubber', 6, 5.5), ball('heavy', 9, 5.5)] }) },
  { id: 'springs', name: 'Springs', note: 'Stored energy, let go at once', make: () => ({ gravity: 'earth', pieces: [spring(1.2, 0.5, 1.0, 0.45), ball('light', 1.2, 2.4), track([[7, 0], [7, 2.4]])] }) },
];
export const CHALLENGES = [
  { id: 'basket', title: 'Into the basket', goal: 'The ball must come to rest in the basket. You may add 2 tracks, and the ball stays where it is.', most: { track: 2 }, tools: ['line', 'free', 'erase'], goalBox: basket(9.4, 0, 1.5),
    make: () => ({ gravity: 'earth', pieces: [ball('light', 1.2, 6, { lock: true }), ...walls(basket(9.4, 0, 1.5))] }), hint: 'Draw one long slope that ends a little before the basket. Too steep, and the ball flies over it.',
    why: 'High up the ball had energy of height. On the way down it became motion, and the last of it became heat and sound in the basket. Nothing got lost, it only changed its form.',
    check: (k, d, run) => (inside(k.balls[0], basket(9.4, 0, 1.5)) && rest(k, k.balls[0]) ? 'won' : k.t > 14 ? 'The ball did not end up in the basket.' : null) },
  { id: 'jump', title: 'The right height', goal: 'Move only the ball along the track, so that it jumps into the basket.', tools: [], moves: ['ball'], goalBox: basket(8, 0, 0.9),
    make: () => ({ gravity: 'earth', pieces: [track([...slope(6.4, 2.2, 0.3, 4.2), [5, 2.2]], 'wood', { lock: true }), onTrack('heavy', [...slope(6.4, 2.2, 0.3, 4.2), [5, 2.2]], 3.4), ...walls(basket(8, 0, 0.9))] }), hint: 'The higher it starts, the faster it leaves. Twice the distance needs four times the height.',
    why: 'In the air the ball keeps its speed sideways and falls at the same time. The fall takes the same time every time, so only the speed decides how far it goes, and the height decides the speed.',
    check: (k) => (inside(k.balls[0], basket(8, 0, 0.9)) && k.balls[0].y < 0.6 ? 'won' : k.t > 8 ? 'Not in the basket. Was it too short or too far?' : null) },
  { id: 'loop', title: 'Hold on', goal: 'Get the ball through the loop and past the flag. Move only the ball, and start as low as you can: below 3.4 m.', tools: [], moves: ['ball'], flag: 7.9,
    make: () => ({ gravity: 'earth', pieces: [track(loopTrack(4.6, 1), 'wood', { lock: true }), onTrack('light', loopTrack(4.6, 1), 3.4)] }), hint: 'The loop is 2 m high, but starting at 2 m is not enough. At the top the ball still needs speed.',
    why: 'At the top the ball falls too, but the track curves down even faster, so it stays pressed against it. For that it must be fast enough there, so it has to start at least 2.7 times as high as the radius of the loop. Nobody in a roller coaster is held up there by magic.',
    check: (k, d) => (d.pieces.find((p) => p.type === 'ball').y > 3.56 ? 'Too high. Start below 3.4 m.' : k.looped && k.balls[0].x > 7.9 && k.balls[0].y < 0.5 ? 'won' : k.t > 9 ? 'It did not make it. Somewhere it was too slow.' : null) },
  { id: 'moon', title: 'Moon shot', goal: 'On the Moon, set the spring so that the ball lands in the basket. Change only how far the spring is pushed in.', tools: [], moves: [], tune: true, goalBox: basket(9.2),
    make: () => ({ gravity: 'moon', pieces: [spring(1, 0.45, Math.PI / 4, 0.3, { lock: true }), ball('light', 1.13, 0.6, { lock: true }), ...walls(basket(9.2))] }), hint: 'Push it in only half as far, and the ball has a quarter of the energy. On Earth this spring would need much more.',
    why: 'The Moon pulls six times less, so the same throw goes six times as far. Alan Shepard hit a golf ball up there in 1971. In the spring, energy grows with the square of the push: twice as far in, four times the energy.',
    check: (k) => (inside(k.balls[0], basket(9.2)) && k.balls[0].y < 0.7 ? 'won' : k.t > 14 ? 'Missed. Look where it landed and change the push a little.' : null) },
  { id: 'clock', title: 'A clock with a ball', goal: 'Build a pendulum that needs 2.0 seconds for one full swing, there and back. Between 1.95 and 2.05 counts. Move the ball.', tools: [], moves: ['ball'],
    make: () => ({ gravity: 'earth', pieces: [ball('heavy', 5.3, 3.4), rope(6, 6, 0, { lock: true })] }), hint: 'Only the length of the rope counts, not the weight and hardly the width of the swing. Pull the ball only a little to the side.',
    why: 'A pendulum of 1 meter needs 2 seconds, no matter how heavy it is. Four times as long swings half as fast. Clocks used this for 270 years. On the Moon the same clock would run 2.5 times slower.',
    check: (k) => { const p = period(k.ropes[0]); return p && Math.abs(k.ropes[0].b.x - 6) < 2.9 && p > 1.95 && p < 2.05 ? 'won' : p || k.t > 20 ? `One swing takes ${p ? p.toFixed(2) : 'more than 20'} seconds.` : null; } },
  { id: 'push', title: 'Faster than the hammer', goal: 'The ball at rest must fly off faster than 6.5 m/s, but the one that hits it may not be faster than 5 m/s. Choose the rolling ball and its height.', tools: ['light', 'heavy', 'rubber', 'erase'], moves: ['ball'], most: { ball: 1 },
    make: () => ({ gravity: 'earth', pieces: [track([...slope(5.4, 0.02, 0.4, 5), [12, 0.02]], 'ice', { lock: true }), ball('light', 7, 0.232, { lock: true })] }), hint: 'What happens when something heavy hits something light? Start at about 1.2 m.',
    why: 'In a good collision both momentum and energy stay the same. When a heavy ball hits a light one, the light one leaves almost twice as fast as the heavy one came. That is why a golf club is much heavier than the ball.',
    check(k, d, run) { const [t, a] = [k.balls.find((b) => b.piece.lock), k.balls.find((b) => !b.piece.lock)]; if (!a) return 'Put a ball on the slope first.'; if (!k.clash) run.top = Math.max(run.top || 0, Math.hypot(a.vx, a.vy)); if (run.top > 5) return `Too fast: it reached ${run.top.toFixed(1)} m/s before the hit.`; const v = Math.hypot(t.vx, t.vy); return k.clash && v > 6.5 ? 'won' : k.clash && k.t - k.clash.t > 0.4 ? `The ball left with only ${v.toFixed(1)} m/s.` : k.t > 15 ? 'They never met.' : null; } },
];

const O = '#ff8a5c';
export const DISCOVERIES = {
  energy: { id: 'phys-move-energy', title: 'Never higher than the start', subtitle: 'Conservation of energy', color: O, equation: 'm·g·h → ½·m·v²', how: 'Draw a valley with two sides and let a ball roll through it.', text: 'The ball comes almost as high as it started, but never higher. Height turns into motion and back, and a little becomes heat every time. Nobody has ever built a machine that gets around this, and that is why there is no perpetual motion.' },
  loop: { id: 'phys-move-loop', title: 'Upside down', subtitle: 'Centripetal force', color: '#b58cff', equation: 'v² ≥ g·r', how: 'Send a ball through a loop.', text: 'At the top of the loop the ball falls like everything else. But it is so fast that the track curves away under it even quicker, so it stays pressed on.' },
  swing: { id: 'phys-move-pendulum', title: 'The pendulum does not care', subtitle: 'Period of a swing', color: '#7fd0ff', equation: 'T = 2π·√(l / g)', how: 'Let a pendulum of your own length swing twice.', text: 'The weight of the ball does not matter, and the width hardly does. Only the length and gravity decide. Galileo is said to have noticed it in the cathedral of Pisa, watching a lamp.' },
  clash: { id: 'phys-move-momentum', title: 'Passing it on', subtitle: 'Momentum', color: '#7ee0a8', equation: 'm₁·v₁ + m₂·v₂ = constant', how: 'Let two balls of your choice hit each other.', text: 'In every collision the sum of mass times speed stays the same. With equal balls the first one stops and the second one takes over its whole speed.' },
  moon: { id: 'phys-move-gravity', title: 'Other worlds', subtitle: 'Gravity', color: '#dfe6ff', equation: 'g = G·M / r²', how: 'Run the same track on the Moon and on Jupiter.', text: 'The Moon pulls with a sixth of the force of Earth, Jupiter with two and a half times as much. A ball needs 2.5 times as long to fall on the Moon, but a heavy and a light ball still land together.' },
};
/** What this run has shown. o: { hands: the player built or moved something, worlds: Set of gravities tried } */
export function earned(k, o) {
  const out = []; if (!o.hands) return out;
  for (const b of k.balls) { const y0 = b.trail[0][1], T = b.trail; if (T.length > 60) { let low = 1e9; for (const [, y] of T) { low = Math.min(low, y); if (low < y0 - 1.5 && y > low + 0.62 * (y0 - low) && b.on && b.on !== 'ground' && b.on !== 'side') { out.push('energy'); break; } } } }
  if (k.looped) out.push('loop'); if (k.ropes.some((s) => period(s))) out.push('swing'); if (k.clash && !k.ropes.length) out.push('clash'); if (o.worlds?.size > 2) out.push('moon'); return out;
}
