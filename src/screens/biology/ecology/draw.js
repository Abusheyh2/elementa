// The picture of the world: one buffer of pixels, scaled up by the screen. The ground follows the heights pixel by pixel and is renewed in strips,
// because it changes slowly; everything that stands or moves is drawn on top of it in every frame.
import { LAND, BUILT, SEA, BEACH, HILL, FADE, water } from './land.js';

const hash = (i) => { i = Math.imul(i ^ i >>> 15, 0x2c1b3c6d); i = Math.imul(i ^ i >>> 12, 0x297a2d39); return ((i ^ i >>> 15) >>> 0) / 4294967296; };      // mixes well: neighbours must not look related, or stripes appear
const inks = new Map(), ink = (c) => { let v = inks.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); inks.set(c, v = (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0); } return v; };
/** A sprite: rows of letters, a color for each letter. 'T' is the color of its people. It stands on the middle of its lowest row. */
const sprite = (colors, ...rows) => { const w = Math.max(...rows.map((r) => r.length)), list = []; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== ' ') list.push(x - (w >> 1), y - rows.length + 1, c === 'T' ? 0 : ink(colors[c])); })); return { w, h: rows.length, list }; };

const LEAF = { a: '#2c6a2e', b: '#3d8a3a', c: '#5cae4a', d: '#7cc65c', t: '#5a3d26', u: '#3f2a1a' }, SNOWY = { a: '#8fa5ad', b: '#c4d3d8', c: '#e6eff2', d: '#ffffff', t: '#5a3d26', u: '#3f2a1a' };
const TREES = [LEAF, SNOWY].map((c) => [
  [sprite(c, '.b', 'at')], [sprite(c, '.cb.', 'cbba', '.at.'), sprite(c, '.c.', '.b.', 'cba', '.t.')],
  [sprite(c, '..dcb..', '.dccbb.', 'dccbbba', 'cbcbbaa', '.bbaaa.', '...t...', '...u...'), sprite(c, '...c...', '..cb...', '..cba..', '.ccba..', '..cbba.', '.ccbba.', 'ccbbbaa', '...t...'), sprite(c, '..dcc..', '.dccbb.', '.ccbba.', 'dcbbbaa', '.cbbaa.', '..bta..', '...t...', '...u...')],
]);
const W = { w: '#e8dcc4', v: '#cdbd9f', s: '#9c8a70', d: '#4a3424', k: '#2b2230', y: '#d9b45a', z: '#b08a3c', g: '#8fc7e8', n: '#ffe08a', r: '#a5533a', q: '#7f3c2c', e: '#8f949e', f: '#6c707c', h: '#b4bac6', o: '#ff8a2e', i: '#ffd36a', b: '#5f7fa8', c: '#9fd0f0', m: '#3c4250', l: '#d84a3a', x: '#ffffff', t: '#6b4a2f' };
/** Houses by era, and the other buildings. */
const HOUSES = [
  sprite(W, '....y....', '...yyz...', '..yyyzz..', '.yyTTTzz.', 'yyyyyzzzz', '.tv.d.vt.'),
  sprite(W, '.TTTTTTT.', 'vvvvvvvvs', 'wwwwwwwvs', 'wgwwdwgvs', 'wwwwdwwvs'),
  sprite(W, '...TTT...', '..TTTTT..', '.TTTTTTT.', 'TTTTTTTTT', '.wwwwwvs.', '.wgwdwvs.', '.wwwdwvs.'),
  sprite(W, '..e.T....', '..eTTT...', '..TTTTT..', '.TTTTTTT.', 'TTTTTTTTT', '.heheefe.', '.hnedehf.', '.ehedeef.'),
  sprite(W, '.q....q..', '.qTTTTqT.', '.TTTTTTTT', '.rrrrrrrq', '.rnrnrnrq', '.rrrrrrrq', '.rnrdrnrq', '.rrrdrrrq'),
  sprite(W, '..TTTTTT.', '.hhhhhhhf', '.hnhnhnhf', '.hhhhhhhf', '.hnhghnhf', '.hhhhhhhf', '.hghnhnhf', '.hhhhhhhf', '.hnhdhnhf', '.hhhdhhhf'),
  sprite(W, '....x....', '...TTTT..', '..bbbbbm.', '..cbcbcm.', '..bbbbbm.', '..cncbcm.', '..bbbbbm.', '..cbcncm.', '..bbbbbm.', '..ncbcbm.', '..bbbbbm.', '..cbdbcm.', '..bbdbbm.'),
];
const WORKS = {
  [BUILT.smelter]: [sprite(W, '..ss...', '.sffs..', '.seefs.', 'seooefs', 'seiooes'), sprite(W, '...ee..', '...ef..', '.rrrrq.', 'rrrrrqq', 'rooorqq', 'riiorqq')],
  [BUILT.tower]: [sprite(W, '.t.t.t.', '.ttttt.', '.vtvtv.', '..ttt..', '..tdt..', '..ttt..', '..tdt..'), sprite(W, 'e.e.e.e', 'eeeeeef', '.ehehf.', '.hekef.', '.ehehf.', '.hehef.', '.ehkhf.', '.hekef.'), sprite(W, '...x...', '..hhh..', '...m...', '.mmmmm.', 'mhhhhhm', 'mfkfkfm', 'mffffff')],
  [BUILT.mill]: [sprite(W, '...T...', '..TTT..', '..wwv..', '..wwv..', '.wwwvv.', '.wwgvv.', '.wwwvv.', '.wwdvv.')],
  [BUILT.factory]: [sprite(W, '.q..q......', '.r..r......', '.r..r..T..T', '.r..r.TTTTT', 'rrrrrrrrrrq', 'rnrnrnrnrnq', 'rrrrrrrrrrq', 'rnrnrdrnrnq', 'rrrrrdrrrrq')],
  [BUILT.plant]: [sprite(W, '.xhh...xhh.', '.hhe...hhe.', '..he....he.', '..hh....hh.', '.xhhe..xhhe', '.hhhefThhhe', 'mmmmmmmmmmm', 'miimiimiimm')],
  [BUILT.mast]: [sprite(W, '...l...', '...m...', '..hmh..', '.h.m.h.', '...l...', '..mmm..', '..m.m..', '..lml..', '.m.m.m.', '.mm.mm.', '.m...m.', 'TT...TT')],
};
const A = { a: '#a8693a', b: '#7d4a28', c: '#e9d3b0', k: '#2a1c18', g: '#8b8f9c', h: '#62666f', i: '#c4c8d2', w: '#f4f1ea', v: '#d5cfc2', s: '#57422e', t: '#3c2c1e', p: '#f0a8a0', h2: '#fff' };
const BEASTS = {
  deer: [sprite(A, '.....c.c', '......cc', '.....aak', 'aaaaaaa.', 'caaaab..', '.b...b..', '.b...b..'), sprite(A, '.....c.c', '......cc', '.....aak', 'aaaaaaa.', 'caaaab..', '..b.b...', '.b...b..')],
  sheep: [sprite(A, '.wwww..', 'wwwwwkk', 'vwwwvk.', '.k..k..'), sprite(A, '.wwww..', 'wwwwwkk', 'vwwwvk.', '..kk...')],
  wolf: [sprite(A, '.....g.g', 'g..gggki', '.gggggg.', '.hi..h..', '.h...h..'), sprite(A, '.....g.g', 'g..gggki', '.gggggg.', '..hih...', '.h...h..')],
  dog: [sprite(A, '....b.b', 'b.aaaak', '.aaaaT.', '.c..c..'), sprite(A, '....b.b', '.baaaak', '.aaaaT.', '..cc...')],
  bear: [sprite(A, '..sss....', '.ssssssss', 'sssssssst', 'ssssssss.', '.ts..ts..', '.tt..tt..'), sprite(A, '..sss....', '.ssssssss', 'sssssssst', 'ssssssss.', '..ts.ts..', '..tt..tt.')],
};
const SKIN = ['#f2cfa4', '#d9a87a', '#a8744c', '#6e4a32'], DIRT = [[140, 108, 74], [150, 140, 126], [72, 74, 84]];      // paths: trodden, paved, asphalt

export function createPainter() {
  let Z = 3, w = 0, h = 0, px, base, noise, image, row = 0, drops = [], sparks = [], wave = []; const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { alpha: false });
  function fit(k) { Z = k.W > 128 ? 3 : 4; w = k.W * Z; h = k.H * Z; canvas.width = w; canvas.height = h; image = g.createImageData(w, h); px = new Uint32Array(image.data.buffer); base = new Uint32Array(w * h); noise = new Float32Array(w * h); for (let i = 0; i < noise.length; i++) noise[i] = hash(i + 7); drops = []; sparks = []; }
  const P = (c, x, y, a = 1, b = 1) => { x = Math.round(x); y = Math.round(y); const v = ink(c); for (let q = Math.max(0, y); q < Math.min(h, y + b); q++) for (let p = Math.max(0, x); p < Math.min(w, x + a); p++) px[q * w + p] = v; };
  /** Mix a color into a row of pixels: m from 0 to 1. */
  const mix = (r, gg, b, x, y, len, m) => { y = Math.round(y); if (y < 0 || y >= h) return; x = Math.round(x); const n = 1 - m; for (let p = Math.max(0, x) + y * w, e = Math.min(w, x + Math.round(len)) + y * w; p < e; p++) { const v = px[p]; px[p] = (0xff000000 | ((v >> 16 & 255) * n + b * m) << 16 | ((v >> 8 & 255) * n + gg * m) << 8 | ((v & 255) * n + r * m)) >>> 0; } };
  const shade = (x, y, len) => mix(0, 0, 20, x, y, len, 0.3);
  function stamp(s, x, y, flip, team) { const l = s.list, t = team ? ink(team) : 0; x = Math.round(x); y = Math.round(y); for (let i = 0; i < l.length; i += 3) { const X = x + (flip ? -l[i] : l[i]), Y = y + l[i + 1]; if (X >= 0 && Y >= 0 && X < w && Y < h) px[Y * w + X] = l[i + 2] || t; } }
  const line = (c, x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) P(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };

  function ground(k, now, from, to, left = 0, right = w) {
    const { high, land, grass, built, crop, path, scar, tree, wet, W, H } = k, white = Math.max(0, Math.min(1, (k.ground - 0.25) / 0.7)), surf = now / 900, owner = new Map(k.villages.map((v) => [v.id & 255, v.nation.era]));
    for (let y = from; y < to; y++) {
      const ty = (y + 0.5) / Z - 0.5, y0 = Math.max(0, Math.floor(ty)), y1 = Math.min(H - 1, y0 + 1), fy = Math.max(0, ty - y0), ey = Math.floor(y / Z);
      for (let x = left, p = y * w + left; x < right; x++, p++) {
        const tx = (x + 0.5) / Z - 0.5, x0 = Math.max(0, Math.floor(tx)), x1 = Math.min(W - 1, x0 + 1), fx = Math.max(0, tx - x0), n = noise[p], m = noise[(p * 7 + 131) % noise.length], a = high[y0 * W + x0] * (1 - fx) + high[y0 * W + x1] * fx, b = high[y1 * W + x0] * (1 - fx) + high[y1 * W + x1] * fx, z = a * (1 - fy) + b * fy + (n - 0.5) * 0.008;
        const exact = ey * W + Math.floor(x / Z); let r, gg, bb;
        if (z < SEA) {
          const d = Math.min(1, (SEA - z) / 0.3), q = Math.round(Math.sqrt(d) * 7 + (n - 0.5) * 0.9) / 7; r = 92 - 72 * q; gg = 184 - 122 * q; bb = 208 - 78 * q; if (SEA - z < 0.006 + 0.005 * Math.sin(surf + x * 0.05 + y * 0.03)) { r = 222; gg = 240; bb = 244; }      // surf
        } else {
          const jx = Math.max(0, Math.min(W - 1, Math.floor(x / Z + (n - 0.5) * 1.3))), jy = Math.max(0, Math.min(H - 1, Math.floor(y / Z + (m - 0.5) * 1.3))), i = jy * W + jx, sx = Math.min(W - 1, x1 + 1), light = Math.max(-1, Math.min(1, (z - (high[y1 * W + sx] * 0.5 + high[Math.min(H - 1, y1 + 1) * W + x1] * 0.5)) * -9));      // light from the upper left
          if (built[exact] === BUILT.field) { const c = crop[exact], line = (y % Z) === 0 || Z > 3 && y % 2 === 0; r = 122 + c * 104; gg = 88 + c * 92; bb = 54 + c * 16; if (line) { r -= 22; gg -= 18; bb -= 10; } else if (c > 0.3 && n > 0.6) { r += 18; gg += 22; } }
          else if (z < BEACH) { r = 226 + n * 14; gg = 206 + n * 12; bb = 150 + n * 14; if (wet[i] > 1.2) { r -= 30; gg -= 28; bb -= 18; } }
          else if (z > HILL) { const q = Math.floor((z - HILL) * 24 + n * 0.8) % 2 ? 9 : 0, t = Math.min(1, (z - HILL) / 0.3); r = 118 + q + n * 14 + t * 30; gg = 110 + q + n * 13 + t * 32; bb = 108 + q + n * 13 + t * 40; if (z > 0.93 + n * 0.03) { r = 236; gg = 242; bb = 250; } const o = k.ore[exact]; if (o && m > 0.58) [r, gg, bb] = [[226, 120, 62], [214, 220, 232], [168, 62, 44], [34, 32, 40]][o - 1]; }
          else {
            const q = land[i] === LAND.meadow ? Math.round(grass[i] * 6) / 6 : 0.5, has = water(k, i), dry = Math.max(0, 1 - has * 1.6) * q, lush = Math.min(1, Math.max(0, has - 1) * 0.45); r = 150 - q * 72 + n * 15 + dry * 84 - lush * 26; gg = 122 + q * 46 + n * 14 + dry * 16 - lush * 8; bb = 74 - q * 8 + lush * 8 + n * 5;
            if (q > 0.7 && m > 0.987 && white < 0.3) { const f = hash(p); r = f > 0.5 ? 250 : 236; gg = f > 0.7 ? 226 : f > 0.3 ? 240 : 150; bb = f > 0.5 ? 120 : 190; }      // flowers
            if (grass[i] < 0.07 && tree[i] === 0 && !path[i] && k.lastFire && k.t - k.lastFire < 200) { r = 56 + n * 18; gg = 48 + n * 14; bb = 44 + n * 12; }
          }
          if (path[i] > 56 && built[exact] !== BUILT.field && z >= BEACH) { const e = path[i] > 84 ? owner.get(k.owner[i]) ?? 0 : 0, c = DIRT[e > 4 ? 2 : e > 2 ? 1 : 0], q = Math.min(0.9, (path[i] - 44) / 70); r += (c[0] + n * 16 - r) * q; gg += (c[1] + n * 14 - gg) * q; bb += (c[2] + n * 12 - bb) * q; }
          r += light * 26; gg += light * 26; bb += light * 20; if (scar[i] > 0) { const q = scar[i] / 255; r += (38 - r) * q; gg += (28 - gg) * q; bb += (30 - bb) * q; }
          if (wet[i] > 2.6 && m > 1.25 - wet[i] * 0.16) { r = 84; gg = 142; bb = 190; } const s = white * (0.82 + 0.18 * n) * (built[exact] === BUILT.field ? 0.6 : 1); if (s) { r += (234 - r) * s; gg += (240 - gg) * s; bb += (250 - bb) * s; }
        }
        base[p] = (0xff000000 | (bb > 255 ? 255 : bb < 0 ? 0 : bb) << 16 | (gg > 255 ? 255 : gg < 0 ? 0 : gg) << 8 | (r > 255 ? 255 : r < 0 ? 0 : r)) >>> 0;
      }
    }
  }
  const at = (a, f) => [(a.px + (a.x - a.px) * f) * Z, (a.py + (a.y - a.py) * f) * Z], moves = (a, now) => Math.hypot(a.x - a.px, a.y - a.py) > 0.08 && Math.floor(now / 120 + (a.look || 0) * 9 + a.age) % 2;
  const smoke = (x, y, now, seed, dark, n = 3) => { for (let i = 0; i < n; i++) { const q = (now / 1900 + i / n + seed) % 1, c = dark ? 70 : 205, s = 1 + Math.round(q * 3); for (let b = 0; b < s; b++) mix(c, c, c + 8, x + q * 5 + Math.sin(now / 500 + i) - s / 2, y - q * 15 - b, s, 0.6 * (1 - q)); } };

  const BEAST = {
    rabbit: (a, now, x, y) => { y -= moves(a, now) ? 1 : 0; const d = a.face, young = a.age < 60, v = 92 + a.fur * 160, c = `#${[v, v * (0.8 + 0.2 * a.fur), v * (0.62 + 0.38 * a.fur)].map((q) => ((q / 8 | 0) * 8).toString(16).padStart(2, '0')).join('')}`; shade(x - 2, y + 2, young ? 3 : 5); P(c, x - 2, y, young ? 3 : 4, 2); P(c, x + (d > 0 ? 1 : -3), y - 1, 2, 2); P(c, x + (d > 0 ? 1 : -2), y - 3, 1, 2); P('#ffffff', x + (d > 0 ? -3 : 2), y); },
    fox: (a, now, x, y) => { const hop = moves(a, now) ? 1 : 0, d = a.face; shade(x - 4, y + 2, 9); P('#e8641e', x - 3, y - 1, 6, 3); P('#e8641e', x + (d > 0 ? 3 : -5), y - 3, 3, 3); P('#ffffff', x + (d > 0 ? 5 : -5), y - 1); P('#7a2e0c', x + (d > 0 ? 3 : -3), y - 4); P('#ffb07a', x + (d > 0 ? -6 : 3), y - 2, 3, 2); P('#5a2410', x - 3 + hop, y + 2); P('#5a2410', x + 2 - hop, y + 2); },
    fish: (a, now, x, y) => { mix(20, 40, 90, x - 2, y, 4, 0.45); mix(20, 40, 90, x + (a.face > 0 ? -3 : 2), y - 1, 1, 0.4); if (hash(a.age >> 4) > 0.97) P('#e6f6ff', x, y - 1, 2, 1); },
    bird: (a, now, x, y) => { const up = Math.sin(now / 75 + a.look * 40); shade(x - 1, y + 9, 3); P('#f4f6fb', x, y - 3, 2, 1); P('#dfe4f0', x - 2, y - 3 + (up > 0 ? -1 : 1), 2, 1); P('#dfe4f0', x + 2, y - 3 + (up > 0 ? -1 : 1), 2, 1); P('#e8a33c', x + (a.face > 0 ? 2 : -1), y - 3); },
    person(a, now, x, y, k) {
      const n = a.home?.nation || a.nation, c = n?.color || '#c8ccd8', e = n?.era || 0, step = moves(a, now), small = a.age < 500, job = a.job?.kind, busy = job && !step && job !== 'rest', t = small ? 1 : 2, d = a.face > 0;
      if (job === 'trade' || a.back) {      // on the road: a donkey, a cart, a truck
        shade(x - 4, y + 2, 9); if (e >= 4) { P(c, x - 4, y - 3, 6, 4); P('#dfe6f2', x + (d ? 2 : -6), y - 2, 2, 3); P('#9fd0f0', x + (d ? 3 : -6), y - 2); P('#1c1a24', x - 3, y + 1, 2, 1); P('#1c1a24', x + 1, y + 1, 2, 1); return; }
        P(e >= 2 ? '#8a5a34' : '#8b7a6c', x - (d ? 6 : -3), y - 1, 4, 2); P('#d9bf86', x - (d ? 6 : -3), y - 2, 3, 1); P('#3c2c1e', x - (d ? 6 : -3), y + 1); P('#3c2c1e', x - (d ? 3 : -6), y + 1);
      }
      shade(x - 1, y + 2, 4); P(e > 4 ? '#2c3550' : '#4a3a34', x + (step ? 1 : 0), y + 1); P(c, x, y + 1 - t, 2, t); P(SKIN[a.look], x, y - 1 - t, 2, 2);
      if (a.soldier) { P(e === 0 ? '#3a2a20' : e === 1 ? '#d99a4a' : e < 4 ? '#c6ccd8' : '#4f6244', x - (e > 3 ? 1 : 0), y - 2 - t, e > 3 ? 4 : 2, 1); const X = x + (d ? 3 : -2); if (e < 3) { P('#7a5636', X, y - 4, 1, 6); P(e ? '#e8ecf4' : '#a8a49c', X, y - 5); } else if (e === 3) { P('#7a5636', X, y - 3, 1, 4); P('#e8ecff', X + (d ? -1 : 1), y - 2, 1, 2); } else P('#22242e', d ? x + 1 : x - 2, y - 1, 3, 1); if (a.hp < 9) { P('#3a1a1a', x - 1, y - 7, 4, 1); P('#ff6a5a', x - 1, y - 7, Math.ceil(a.hp / 2.5), 1); } return; }
      P(['#3a2a20', '#5a3a22', '#20202a', '#8a5a2c'][(a.look + (a.age >> 9)) & 3], x, y - 2 - t, 2, 1); if (a.carry) P({ food: '#f0c040', wood: '#8a5a34', copper: '#e2783e', tin: '#d6dce8', ore: '#a83e2c', coal: '#22202a', sand: '#ecd8a0' }[a.what] || '#a9a6a8', x - 2 + (d ? 0 : 4), y - t, 2, 2); if (busy) P(job === 'fish' ? '#b98a5a' : '#cfd6e8', x + (d ? 2 : -1), y - 1 - (Math.floor(now / 200) & 1) * 2, 1, job === 'fish' ? 3 : 2);
    },
  };

  function standing(k, f, now) {
    const { W, H } = k, rows = Array.from({ length: H }, () => []), put = (a, kind) => rows[Math.max(0, Math.min(H - 1, Math.floor(a.y)))].push(a, kind), winter = k.ground > 0.6 ? 1 : 0, owners = new Map(k.villages.map((v) => [v.id & 255, v]));
    for (const a of k.rabbits) put(a, 'rabbit'); for (const a of k.foxes) put(a, 'fox'); for (const a of k.animals) { if (a.kind === 'fish') BEAST.fish(a, now, ...at(a, f)); else if (a.kind !== 'bird') put(a, a.home && a.kind === 'wolf' ? 'dog' : a.kind); } for (const a of k.people) put(a, 'person');
    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, i++) {
        const t = k.tree[i], b = k.built[i], X = x * Z + (Z >> 1), Y = y * Z + Z - 1; if (t) { const c = hash(i), set = TREES[winter][t > 150 ? 2 : t > 60 ? 1 : 0]; if (t > 60) shade(X - 2, Y + 1, 5); stamp(set[Math.floor(c * set.length)], X + Math.round(c * 2 - 1), Y); }
        if (k.fire[i]) { const q = hash(i + Math.floor(now / 90) * 131), big = k.fire[i] > 12 ? 2 : 1; P('#c8381a', X - 1, Y - 1, 3, 2); P('#ff8a2a', X - 1 + Math.floor(q * 2), Y - 2 - big, 2, big + 2); P('#ffe27a', X, Y - 1 - Math.floor(q * 3)); if (q > 0.8) smoke(X, Y - 4, now, q, true, 1); }
        if (!b || b === BUILT.field) continue; const v = owners.get(k.owner[i]), team = v?.nation.color || '#8a6a5a', e = v?.nation.era || 0;
        if (b === BUILT.fireplace) { if (e < 3) { P('#6b4a2f', X - 2, Y, 5, 1); P('#ff9a2e', X - 1, Y - 2 - (Math.floor(now / 160) & 1), 3, 2); P('#ffe27a', X, Y - 1); } else { P('#9aa0ae', X - 3, Y - 1, 7, 2); P('#6fc2ee', X - 2, Y - 1, 5, 1); P('#dff4ff', X, Y - 3 - (Math.floor(now / 200) & 1), 1, 2); } P('#d8dcec', X + 5, Y - 11, 1, 12); P(team, X + 6, Y - 11 + (Math.floor(now / 300) & 1), 5, 3); continue; }
        const set = b === BUILT.house ? HOUSES[e] : WORKS[b][Math.min(WORKS[b].length - 1, b === BUILT.tower ? (e < 2 ? 0 : e < 5 ? 1 : 2) : e < 3 ? 0 : 1)]; shade(X - (set.w >> 1), Y + 1, set.w + 1); stamp(set, X, Y, false, team); if (winter && b === BUILT.house) P('#f4f8fc', X - 2, Y - set.h + 1, 5, 1);
        if (b === BUILT.house && e < 5 && hash(i) > 0.55) smoke(X + 2, Y - set.h, now, hash(i), false, 2); if (b === BUILT.smelter) { smoke(X, Y - 6, now, hash(i), true); if (Math.random() < 0.05) sparks.push({ x: X, y: Y - 5, vx: (Math.random() - 0.5) * 14, vy: -14, t: 0 }); } if (b === BUILT.factory) { smoke(X - 4, Y - 9, now, 0.2, true, 4); smoke(X - 1, Y - 9, now, 0.6, true, 4); } if (b === BUILT.plant) { smoke(X - 3, Y - 8, now, 0.1, false, 4); smoke(X + 4, Y - 8, now, 0.5, false, 4); }
        if (b === BUILT.mill) { const q = now / 700; for (let n = 0; n < 4; n++) { const s = q + n * 1.571; line('#f4f1ea', X, Y - 6, X + Math.cos(s) * 5, Y - 6 + Math.sin(s) * 5); } } if (b === BUILT.mast && now % 1600 < 800) P('#ff5a4a', X - 1, Y - 12, 3, 2);
      }
      const r = rows[y]; for (let q = 0; q < r.length; q += 2) { const a = r[q], kind = r[q + 1], p = at(a, f), X = Math.round(p[0]), Y = Math.round(p[1]); if (BEAST[kind]) BEAST[kind](a, now, X, Y, k); else { const s = BEASTS[kind][moves(a, now) ? 1 : 0]; shade(X - (s.w >> 1), Y + 2, s.w); stamp(s, X, Y + 1, a.face < 0, a.home?.nation.color || '#c05a4a'); } }
    }
  }
  /** Wires between the houses of a village with power, and signals between the masts. */
  function wires(k, now) {
    const masts = []; for (const v of k.villages) { if (!v.has?.[BUILT.mast]) continue; const i = k.built.indexOf(BUILT.mast); for (let j = i; j >= 0; j = k.built.indexOf(BUILT.mast, j + 1)) if (k.owner[j] === (v.id & 255)) { masts.push([(j % k.W + 0.5) * Z, (Math.floor(j / k.W) + 1) * Z - 12]); break; } }
    for (let n = 0; n < masts.length; n++) { const q = (now / 2200 + n * 0.37) % 1, [x, y] = masts[n]; for (let a = 0; a < 20; a++) { const s = a / 20 * 6.283, r = 3 + q * 12, X = x + Math.cos(s) * r, Y = y + Math.sin(s) * r * 0.7; mix(130, 220, 255, X, Y, 1, 0.8 * (1 - q)); } const m = masts[(n + 1) % masts.length]; if (masts.length > 1) for (let b = 0; b < 3; b++) { const s = (now / 1500 + b / 3) % 1, X = x + (m[0] - x) * s, Y = y + (m[1] - y) * s - Math.sin(s * 3.14) * 22; P('#9be8ff', X, Y, 2, 1); mix(155, 232, 255, X - 2, Y, 2, 0.4); } }
    if (!masts.length) return; const s = (now / 16000) % 1, x = -14 + s * (w + 28), y = h * 0.14 - Math.sin(s * 3.14) * 14; P('#3f6fd0', x - 6, y, 4, 2); P('#e8ecff', x - 1, y - 1, 3, 4); P('#3f6fd0', x + 3, y, 4, 2); if (now % 900 < 120) P('#ffffff', x, y - 3);      // the first satellite
  }
  const here = (c) => Math.max(0, Math.min(1, (c.age || 0) / FADE, c.life / FADE)), rise = (c) => c.r * 0.66 * Z + 12 + c.r * 0.6;      // clouds come and go softly, and float so high that all their rain falls below them
  /** Rain falls only below a cloud. Every drop leaves the bottom of the cloud and lands on its own place, with a splash. */
  function sky(k, now, dt, low, paused) {
    const snow = k.snow && k.ground > 0.5, most = low ? 60 : 170, want = k.clouds.map((c) => c.r * c.r * 0.1 * here(c) * c.power ** 1.5), fair = paused ? 0 : Math.min(1, most / (want.reduce((a, b) => a + b, 0) || 1)) * dt * 60;      // new drops per frame; if there are too many, every cloud gives up the same share
    for (const [n, c] of k.clouds.entries()) {
      for (let q = Math.floor(want[n] * fair + Math.random()); q > 0; q--) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r, y = (c.y + Math.sin(a) * d * 0.66) * Z, under = c.y * Z - rise(c) + 2; drops.push({ x: (c.x + Math.cos(a) * d * 0.86) * Z, y, h: Math.max(3, y - under - Math.random() * 3), v: 110 + Math.random() * 40 }); }
      for (let y = Math.floor(-c.r * 0.66 * Z); y < c.r * 0.66 * Z; y++) { const half = c.r * Z * Math.sqrt(1 - (y / (c.r * 0.66 * Z)) ** 2); mix(8, 16, 44, c.x * Z - half, c.y * Z + y, 2 * half, Math.min(0.3, 0.06 + c.power * 0.05) * here(c)); }      // its shadow is where it rains
    }
    for (const d of drops) { if (d.h > 0) { P(snow ? '#ffffff' : '#a9d2ff', d.x, d.y - d.h, 1, snow ? 1 : d.h > 3 ? 3 : 2); d.h -= d.v * dt * (snow ? 0.3 : 1); } else { P('#d6ecff', d.x - 1, d.y); P('#d6ecff', d.x + 1, d.y); d.h -= dt * 30; } } drops = drops.filter((d) => d.h > -4);
    for (const c of k.clouds) {
      const dark = Math.max(0.36, 1.03 - c.power * 0.15), X = Math.round(c.x * Z), Y = Math.round(c.y * Z - rise(c)); let shape = shapes.get(c); if (shape?.r !== c.r) shapes.set(c, shape = puffs(c));
      for (const { q, m, rows } of shape) { const v = Math.min(255, 250 * q * dark); for (const [y, a, b] of rows) mix(v * 0.97, v * 0.985, Math.min(255, v * 1.03), X + a, Y + y, b - a, m * here(c) * (c.mine ? 0.95 : 0.72)); }
    }
  }
  /** The shape of a cloud: three layers of rows [y, left, right], seen from the middle of its flat bottom. */
  const shapes = new WeakMap(); function puffs(c) {
    const S = Math.floor(c.seed), n = 7, out = [[0.82, 0, 0.8], [0.93, 2, 0.85], [1, 4, 0.9]].map(([q, lift, m]) => {
      const top = new Map(); for (let b = 0; b < n; b++) { const e = b / (n - 1) - 0.5, rr = c.r * Z * (0.27 + 0.24 * hash(S + b * 31)) * (1 - 0.8 * Math.abs(e)), cx = e * 1.5 * c.r * Z, cy = -rr * 0.3 - lift; for (let y = Math.round(-rr * 0.86); y <= rr * 0.3; y++) { const half = rr * Math.sqrt(Math.max(0, 1 - (y / (rr * 0.86)) ** 2)), at = Math.round(cy + y), o = top.get(at) || [1e9, -1e9]; o[0] = Math.min(o[0], cx - half * (1 - lift * 0.02)); o[1] = Math.max(o[1], cx + half * (1 - lift * 0.06)); top.set(at, o); } }
      return { q, m, rows: [...top].map(([y, [a, b]]) => [y, Math.round(a), Math.round(b)]) };
    }); out.r = c.r; return out;
  }
  return {
    canvas, get Z() { return Z; }, spark: (x, y, color, n = 8, v = 30) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.4 + Math.random()); sparks.push({ x: x * Z, y: y * Z, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 6, t: 0, color }); } },
    P, hash,
    /** f: how far between two ticks, over(P, hash): more to draw on top, brush: [x, y, r] in tiles, where the ground changes right now. */
    draw(k, f, now, dt, { low, paused, over, brush }) {
      if (w !== k.W * (k.W > 128 ? 3 : 4) || k !== this.world) { this.world = k; fit(k); ground(k, now, 0, h); } const part = Math.ceil(h / 24); if (brush) { const [x, y, r] = brush.map((v) => v * Z), d = r + 3 * Z, c = (v, m) => Math.round(Math.max(0, Math.min(m, v))); ground(k, now, c(y - d, h), c(y + d, h), c(x - d, w), c(x + d, w)); } ground(k, now, row, Math.min(h, row + part)); row = row + part >= h ? 0 : row + part;
      px.set(base); for (let n = 0; n < 130; n++) { const q = hash(n + Math.floor(now / 1300 + hash(n)) * 977), i = Math.floor(q * k.land.length); if (!k.land[i] && k.high[i] < SEA - 0.03) mix(200, 232, 255, i % k.W * Z, Math.floor(i / k.W) * Z + 1, 3, 0.35); }
      for (const q of k.waves) for (let a = 0, n = Math.ceil(q.r * 18); a < n; a++) { const s = a / n * 6.2832, X = (q.x + Math.cos(s) * (q.r + f)) * Z, Y = (q.y + Math.sin(s) * (q.r + f)) * Z, i = Math.floor(Y / Z) * k.W + Math.floor(X / Z); if (X < 0 || Y < 0 || X >= w || Y >= h || k.high[i] > SEA + 0.08 * (1 - q.r / 75)) continue; mix(240, 250, 255, X, Y, 2, 0.9 * (1 - q.r / 75)); mix(60, 130, 190, X, Y + 1, 2, 0.6 * (1 - q.r / 75)); }
      standing(k, f, now); for (const s of k.shots) { const q = Math.min(1, (k.t + f - s.t) / 2), X = (s.x + (s.X - s.x) * q) * Z, Y = (s.y + (s.Y - s.y) * q) * Z - (s.era < 4 ? Math.sin(q * 3.14) * 5 : 0) - 2; if (s.era < 2) { if (q < 0.5) P('#ffffff', s.X * Z - 1, s.Y * Z - 3, 3, 1); } else if (s.era < 4) P('#f4e3c0', X, Y, 2, 1); else { P('#ffe27a', X, Y, 2, 1); if (q < 0.2) P('#ffffff', s.x * Z, s.y * Z - 2, 2, 2); } }
      wires(k, now); for (const a of k.animals) if (a.kind === 'bird') BEAST.bird(a, now, ...at(a, f));
      for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; P(s.color || (s.t < 0.3 ? '#ffe27a' : '#ff7a2e'), s.x, s.y); } sparks = sparks.filter((s) => s.t < 0.8); sky(k, now, dt, low, paused); over?.(P, hash); g.putImageData(image, 0, 0);
    },
  };
}
