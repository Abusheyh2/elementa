// The pixel dragon: what its genes show, drawn from a small letter picture. k outline, b body, l light belly, w white, e eye, s spot (body color if plain).
const BODY = [
  '..............kkkkkk....', '.............kbbbbbbk...', '............kbbbbbbbbk..', '............kbsbbbwebbk.', '............kbbbbbwebbk.', '............kbbbbbbbbbbk', '............kbbbbbbbbbkk', '.............kbbllllllk.',
  '.....kkkkk....kbbllkkk..', '...kkbbbbbkkkkbbbllk....', '..kbbbsbbbbbbbbbblllk...', 'k.kbbbbbbsbbbbsbbblllk..', 'bkkbbsbbbbbbsbbbbblllk..', 'kbbbbbbbsbbbbbbsbbllk...', '.kkbbbbbbbbbsbbbbblk....', '...kkbbbkkkkkbbbkkk.....', '....kbbbk...kbbbk.......', '....kllk....kllk........', '.....kk......kk.........'];
const COLORS = { green: ['#58b85a', '#b9e59a', '#3a8742'], 'pale green': ['#a9cf8f', '#e0efc8', '#86ad70'], golden: ['#eeb63c', '#ffe79a', '#c98a22'] };
export const SIZE = [24, 24];
/** Draw a dragon with its feet at (x, y). z = page pixels per picture pixel, t in seconds, look from model.looks(). */
export function drawDragon(g, x, y, z, look, { t = 0, flip = false, sex = 'f', color = look.color, seed = 0 } = {}) {
  const [body, light, dark] = COLORS[color], W = 24, H = BODY.length, bob = Math.sin(t * 2.2 + seed) > 0.3 ? 1 : 0, blink = (t * 0.31 + seed * 0.37) % 1 > 0.965;
  const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; const px = flip ? W - a - w : a; g.fillRect(Math.round(x + (px - W / 2) * z), Math.round(y + (b - H) * z), Math.ceil(w * z), Math.ceil(h * z)); };
  g.globalAlpha = 0.3; P('#000000', 2, H - 0.5, 18, 1); g.globalAlpha = 1;
  for (let r = 0; r < H; r++) { const line = BODY[r], dy = r < 15 ? bob : 0; for (let c = 0; c < W;) { const ch = line[c]; let n = 1; while (line[c + n] === ch) n++; if (ch !== '.') P(ch === 'k' ? '#141021' : ch === 'l' ? light : ch === 'w' ? (blink ? body : '#ffffff') : ch === 'e' ? (blink ? dark : '#141021') : ch === 's' && look.spots === 'spots' ? dark : body, c, r + dy, n); c += n; } }
  if (sex === 'f') { P('#ff8ab3', 13, 1 + bob, 2, 1); P('#ff8ab3', 12, 0 + bob, 1, 3); P('#ff8ab3', 15, 0 + bob, 1, 3); }      // a ribbon for the girls
  else for (const c of [5, 8, 11]) P(dark, c, (c === 8 ? 7 : 8) + bob, 1, 2);                                          // spikes on the back for the boys
  const horn = look.horns === 'long horns' ? 5 : look.horns === 'short horns' ? 2 : 0; for (let k = 0; k < horn; k++) { P(k > horn - 2 ? '#ffffff' : '#e8dcc0', 16 - Math.round(k * 0.5), -k + bob, 2); P(k > horn - 2 ? '#ffffff' : '#cfc09c', 19 + Math.round(k * 0.4), -k + bob, 2); }
  if (look.wings === 'wings') { const up = Math.sin(t * 3.2 + seed) * 2.4; for (let k = 0; k < 9; k++) { const top = Math.round(3 - k * 0.55 - up * (k / 9)), h = Math.max(2, Math.round(7.5 - k * 0.62 + (k % 3 === 2 ? 1 : 0))); P('#141021', 10 - k, top + bob - 1, 1, h + 2); P(k % 3 === 0 ? dark : light, 10 - k, top + bob, 1, h); } }
  if (look.fire === 'breathes fire') { const puff = (t * 0.45 + seed * 0.21) % 1; if (puff < 0.5) for (let k = 0; k < 16; k++) { const q = (k / 16 + t * 2.6) % 1, s = 1 + q * 1.6; P(q < 0.3 ? '#fff3b0' : q < 0.65 ? '#ffb03a' : '#f0501e', 23 + q * 9, 6.5 + bob + Math.sin(k * 5.1) * q * 2.6, s, s); } }
}
export function drawEgg(g, x, y, z, k) { const P = (c, a, b, w, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x + a * z), Math.round(y + b * z), Math.ceil(w * z), Math.ceil(h * z)); }, s = Math.sin(k * 40) * (k > 0.6 ? 0.8 : 0); [[2, -10], [3, -9], [4, -8], [4, -7], [5, -6], [5, -5], [5, -4], [5, -3], [4, -2], [3, -1]].forEach(([w, b]) => { P('#141021', -w - 1 + s, b, 2 * w + 2); P('#f1e6cf', -w + s, b, 2 * w); }); for (const [a, b] of [[-2, -7], [2, -5], [-3, -3], [1, -8]]) P('#c9a8d8', a + s, b, 2, 1); }
