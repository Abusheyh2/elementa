// The moving pictures of the main page: a landscape for the top and one small picture per science.
// Everything is drawn in big pixels on small canvases, so it costs next to nothing. t is in seconds.
const TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };      // always the same "random" number for n
const dot = (g, color, x, y, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };
const disc = (g, color, x, y, r) => { for (let b = -Math.ceil(r); b <= r; b++) { const a = Math.floor(Math.sqrt(Math.max(0, r * r - b * b))); dot(g, color, x - a, y + b, 2 * a + 1, 1); } };
function line(g, color, x0, y0, x1, y1) { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) dot(g, color, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); }

const RAINBOW = ['#ff5a5a', '#ff9a3c', '#ffe066', '#6ae07a', '#5cc8ff', '#7f7bff', '#c07bff'];

/** Places in the landscape that open a lab: [name, route, params, left, right] in pixels. Filled by landscape(). */
export function landscape(g, W, H, t, mouse) {
  const ground = H - 9, spots = [], wide = W > 250, look = mouse ? (mouse[0] / W - 0.5) * 4 : 0;
  // sky, stars that follow the mouse a little, now and then a shooting star
  ['#080c1c', '#0b1126', '#101832', '#16203f'].forEach((c, i) => dot(g, c, 0, Math.round(i * H / 4), W, Math.ceil(H / 4)));
  for (let i = 0; i < W / 5; i++) { const b = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.3 + hash(i)) + i)); g.globalAlpha = b; dot(g, hash(i + 9) > 0.85 ? '#ffd9a0' : '#cfdcff', (hash(i + 3) * W + look * (0.3 + hash(i + 5)) + W) % W, hash(i + 7) * (H - 24)); }
  g.globalAlpha = 1;
  { const n = Math.floor(t / 9), p = (t % 9) / 0.8; if (p < 1) for (let k = 0; k < 9; k++) { g.globalAlpha = (1 - k / 9) * (1 - p); dot(g, '#ffffff', W * (0.35 + 0.4 * hash(n)) + p * 60 - k * 2, 4 + 14 * hash(n + 1) + p * 16 - k * 0.55); } g.globalAlpha = 1; }

  // sun and planets
  if (wide) {
    const cx = Math.round(W * 0.8), cy = 17, orbits = [[11, 3, '#c9b28a', 1, 5], [20, 5.5, '#6fb4ff', 1.6, 9], [31, 8.5, '#ff8a5c', 1.3, 15], [44, 11.5, '#e0c08a', 2.6, 27]];
    for (const [a, b] of orbits) for (let q = 0; q < a * 3; q++) { const w = q / (a * 3) * TAU; dot(g, '#26325a', cx + Math.cos(w) * a, cy + Math.sin(w) * b); }
    const at = orbits.map(([a, b, c, r, T], i) => { const w = t / T * TAU + i * 2; return [cx + Math.cos(w) * a, cy + Math.sin(w) * b, c, r, Math.sin(w), i]; });
    const planets = (front) => at.forEach(([x, y, c, r, d, i]) => { if (d > 0 === front) { if (i === 3) line(g, '#a08a60', x - 5, y + 1, x + 5, y - 1); disc(g, c, x, y, r); } });
    planets(false); disc(g, '#ff9a2e', cx, cy, 4.4 + 0.3 * Math.sin(t * 2)); disc(g, '#ffe27a', cx, cy, 3.2); planets(true);
    spots.push(['Orbit lab', 'space/orbits', {}, cx - 46, cx + 46, 2, 31]);
  }
  // far hills and the ground
  for (let x = 0; x < W; x++) { const h = 7 + 4 * Math.sin(x / 23 + 1) + 3 * Math.sin(x / 9.5); dot(g, '#131c36', x, ground - h, 1, h); }
  dot(g, '#22321f', 0, ground, W, H - ground); dot(g, '#4c7a3f', 0, ground, W, 1); for (let i = 0; i < W / 3; i++) dot(g, '#375a2f', hash(i + 40) * W, ground + 2 + hash(i + 41) * 6);

  // volcano with a fountain of lava
  { const cx = Math.round(W * (wide ? 0.37 : 0.72)), top = ground - 23; for (let y = 0; y <= 23; y++) { const half = 4 + y * 0.95 + Math.sin(y * 1.7); dot(g, y % 5 ? '#3d3540' : '#463c49', cx - half, top + y, 2 * half, 1); dot(g, '#564a58', cx - half, top + y, 2, 1); }
    for (let k = 0; k < 26; k++) { const p = (t * 0.55 + hash(k)) % 1, a = (hash(k + 50) - 0.5) * 17, v = 16 + 11 * hash(k + 90); dot(g, p < 0.3 ? '#ffe27a' : p < 0.6 ? '#ff9a2e' : '#e0401a', cx + a * p * 1.5, top - v * p * 1.9 + 34 * p * p); }
    for (let k = 0; k < 9; k++) { const p = (t * 0.09 + k / 9) % 1; g.globalAlpha = 0.45 * (1 - p); disc(g, '#8b8594', cx + 1 + p * 15 + Math.sin(t * 0.7 + k) * 2, top - 6 - p * 26, 1 + p * 3); } g.globalAlpha = 1;
    for (let y = 0; y < 22; y++) { const x = cx + Math.sin(y * 0.55) * 1.6 + y * 0.32; dot(g, (y * 0.5 - t * 5) % 5 > -2 ? '#ff7a1e' : '#ffb43a', x, top + y, 2, 1); }
    dot(g, '#ffd070', cx - 3, top, 7, 1); spots.push(['Sandbox', 'chem/sandbox', { scene: 'volcano' }, cx - 24, cx + 24, top - 16, H]); }

  // a river, a truss bridge and a truck
  if (wide) { const x0 = Math.round(W * 0.47), n = 5, s = 9, x1 = x0 + n * s, road = ground - 1; dot(g, '#173a72', x0 + 1, ground, x1 - x0 - 1, H - ground);
    for (let k = 0; k < 14; k++) dot(g, '#3f7fe6', x0 + 2 + (hash(k) * (x1 - x0 - 6) + t * 3 * (0.5 + hash(k + 2))) % (x1 - x0 - 5), ground + 2 + (k % 6), 3);
    const trip = (t % 11) / 7, tx = x0 - 22 + trip * (x1 - x0 + 46), sag = (x) => (trip < 1 && x > x0 && x < x1 ? 1.6 * Math.max(0, 1 - Math.abs(x - tx - 4) / 18) : 0);
    const P = (i, up) => [x0 + i * s, road - (up ? 9 : 0) + sag(x0 + i * s)];
    for (let i = 1; i < n; i++) { line(g, '#9fb4d8', ...P(i, 0), ...P(i, 1)); if (i < n - 1) line(g, '#9fb4d8', ...P(i, 1), ...P(i + 1, 1)); line(g, '#7f93b8', ...P(i, 1), ...P(i < n / 2 ? i + 1 : i - 1, 0)); } line(g, '#9fb4d8', ...P(0, 0), ...P(1, 1)); line(g, '#9fb4d8', ...P(n - 1, 1), ...P(n, 0));
    for (let i = 0; i < n; i++) line(g, '#ff8a5c', ...P(i, 0), ...P(i + 1, 0));
    if (trip < 1) { const y = road - 1 + sag(tx + 4); dot(g, '#e8ecff', tx, y - 5, 7, 4); dot(g, '#ffd166', tx + 7, y - 4, 3, 3); dot(g, '#05070e', tx + 1, y - 1, 2, 2); dot(g, '#05070e', tx + 7, y - 1, 2, 2); }
    spots.push(['Structure lab', 'physics/structures', {}, x0 - 6, x1 + 6, road - 14, H]); }

  // white light meets a prism
  if (wide) { const x = Math.round(W * 0.72), y = ground - 10; dot(g, '#7a84ad', x - 27, y - 2, 6, 5); dot(g, '#e8ecff', x - 21, y - 1, 1, 3); dot(g, '#4a5378', x - 25, y + 3, 2, 7);
    g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3); line(g, '#ffffff', x - 20, y, x - 4, y); g.globalAlpha = 1;
    RAINBOW.forEach((c, i) => { const swing = (i - 3) * (1.35 + 0.25 * Math.sin(t * 0.8)); line(g, c, x + 3, y + i * 0.3 - 1, x + 25, y + swing); });
    for (let b = 0; b < 12; b++) dot(g, b === 11 ? '#bfe8ff' : '#5f8fb8', x - b * 0.6, y - 7 + b, b * 1.2 + 1, 1); dot(g, '#dff4ff', x, y - 7, 1, 3); dot(g, '#4a5378', x - 1, y + 5, 3, 5);
    spots.push(['Engineering lab', 'physics/lab', {}, x - 29, x + 28, y - 12, H]); }

  // a tree in the wind, birds, and a strand of DNA
  { const x = Math.round(W * (wide ? 0.08 : 0.16)), y = ground; dot(g, '#6b4a2f', x, y - 11, 2, 11); for (let k = 0; k < 74; k++) { const a = hash(k) * TAU, r = Math.sqrt(hash(k + 20)) * 8, h = r * Math.sin(a) * 0.8; dot(g, ['#3fae4a', '#2f8f3c', '#70d65c'][k % 3], x + r * Math.cos(a) + Math.sin(t * 1.3 + k * 0.05) * (8 - h) * 0.09, y - 16 + h, 2, 1); }
    for (let k = 0; k < 3; k++) { const bx = (t * 7 + k * 9) % (W + 60) - 30, by = H * 0.36 + k * 3 + Math.sin(t + k) * 2, up = Math.sin(t * 9 + k * 2) > 0 ? -1 : 0; dot(g, '#c6d0f0', bx, by); dot(g, '#c6d0f0', bx - 1, by + up); dot(g, '#c6d0f0', bx + 1, by + up); }
    spots.push(['Life explorer', 'bio/explorer', {}, x - 12, x + 12, y - 26, H]); if (!wide) return spots;
    const dx = Math.round(W * 0.92); for (let b = 0; b < 27; b++) { const w = b * 0.36 + t * 1.1, a = Math.cos(w) * 6, front = Math.sin(w) > 0; if (b % 3 === 0) line(g, ['#ff8ab3', '#ffd166', '#7fd0ff', '#7ee0a8'][(b / 3) % 4], dx - a, y - 1 - b, dx + a, y - 1 - b); dot(g, front ? '#e8ecff' : '#7a84ad', dx + a, y - 1 - b, 2, 1); dot(g, front ? '#7a84ad' : '#e8ecff', dx - a, y - 1 - b, 2, 1); }
    spots.push(['Genetics lab', 'bio/genetics', {}, dx - 9, dx + 10, y - 28, H]); }
  return spots;
}

// ---------------------------------------------------------------- small pictures
/** Grains that really fall: a tiny cousin of the Sandbox. */
function powder(W, H) {
  const cell = new Uint8Array(W * H), C = ['', '#e3c88a', '#3f7fe6', '#ff7a1e', '#7ee0a8']; let owed = 0, kind = 1, turn = 0;
  return (g, t, dt) => {
    for (owed = Math.min(6, owed + dt * 40); owed >= 1; owed--) {
      turn++; if (turn % 150 === 0) kind = 1 + kind % 4; if (turn % 900 === 0) cell.fill(0);
      for (let k = 0; k < 3; k++) { const x = Math.round(W / 2 + Math.sin(turn / 61) * W * 0.36 + (Math.random() - 0.5) * 9); if (!cell[x]) cell[x] = kind; }
      for (let y = H - 2; y >= 0; y--) for (let k = 0; k < W; k++) { const q = turn & 1 ? k : W - 1 - k, i = y * W + q, m = cell[i]; if (!m) continue; const d = i + W, s = turn + q & 1 ? 1 : -1; if (!cell[d]) { cell[d] = m; cell[i] = 0; } else if (q + s >= 0 && q + s < W && !cell[d + s]) { cell[d + s] = m; cell[i] = 0; } else if (m === 2 && q + s >= 0 && q + s < W && !cell[i + s]) { cell[i + s] = m; cell[i] = 0; } }
    }
    for (let i = 0; i < cell.length; i++) if (cell[i]) dot(g, C[cell[i]], i % W, (i / W) | 0);
  };
}
/** Pendulums of slightly different length drift apart into waves and come back together. */
const pendulums = (W, H) => (g, t) => {
  const n = Math.floor(W / 9); dot(g, '#55618a', 0, 0, W, 1);
  for (let i = 0; i < n; i++) { const a = 0.75 * Math.cos(TAU * t * (12 + i) / 40), L = H * 0.84 - i * 0.35, x0 = (i + 0.5) * W / n, x = x0 + Math.sin(a) * L * 0.55, y = Math.cos(a) * L; line(g, '#33406b', x0, 1, x, y); disc(g, RAINBOW[i % 7], x, y, 1.5); }
};
const helix = (W, H) => (g, t) => {
  const mid = H / 2 - 0.5, r = H * 0.38, pairs = ['#ff8ab3', '#7ee0a8', '#ffd166', '#7fd0ff'];
  for (let x = 0; x < W; x++) { const w = x * 0.16 + t * 1.4, y = Math.sin(w) * r, z = Math.cos(w); if (x % 4 === 0) { const c = Math.floor(hash(x) * 4); dot(g, pairs[c], x, mid + Math.min(0, y), 1, Math.abs(y)); dot(g, pairs[(c + 2) % 4], x, mid + Math.min(0, -y), 1, Math.abs(y)); } dot(g, z > 0 ? '#e8ecff' : '#5a679a', x, mid + y, 1, 2); dot(g, z > 0 ? '#5a679a' : '#e8ecff', x, mid - y, 1, 2); }
};
/** A comet on a long ellipse: fast near the sun, slow far away (Kepler's second law). */
const comet = (W, H) => (g, t) => {
  const e = 0.72, a = W * 0.36, b = H * 0.36, cx = W * 0.44, cy = H / 2, sun = cx + a * e;
  const track = (M) => { let E = M; for (let k = 0; k < 9; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return [cx + a * Math.cos(E), cy + b * Math.sin(E)]; };
  for (let i = 0; i < W / 4; i++) dot(g, '#33406b', hash(i) * W, hash(i + 5) * H);
  for (let q = 0; q < 70; q++) dot(g, '#26325a', cx + a * Math.cos(q / 70 * TAU), cy + b * Math.sin(q / 70 * TAU));
  const M = (t / 8 % 1) * TAU; for (let k = 16; k >= 0; k--) { g.globalAlpha = 1 - k / 17; dot(g, k ? '#6fb4ff' : '#ffffff', ...track(M - k * 0.035), k ? 1 : 2, k ? 1 : 2); } g.globalAlpha = 1;
  disc(g, '#ff9a2e', sun, cy, 3.4); disc(g, '#ffe27a', sun, cy, 2.2);
};
export const PICTURES = { chem: powder, physics: pendulums, bio: helix, space: comet };
