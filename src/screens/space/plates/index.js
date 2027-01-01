// Plate lab: a cut through Earth's crust. Pull plates apart, push them together, place a hot spot. Route: space/plates. params: { scene } or { challenge }.
import { createLab } from '../../../ui/lab.js';
import * as M from './model.js';
import { SCENES, CHALLENGES, DISCOVERIES, earned } from './content.js';

const SEA = 50, UP = 4.4, KINK = -11, DEEP = 2.9;      // row of the sea level; points per km above KINK; km per point below it
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const row = (z) => (z > KINK ? SEA - z * UP : SEA - KINK * UP + (KINK - z) / DEEP), depth = (r) => (r < SEA - KINK * UP ? (SEA - r) / UP : KINK - (r - SEA + KINK * UP) * DEEP);
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let k = null, sceneId = 'pangaea', rate = 1.5, paused = false, known = {}, mouse = null, placing = false, age = 0, owed = 0, t = 0, sparks = [];
  const small = document.createElement('canvas'), s = small.getContext('2d', { alpha: false }); small.width = M.N * 2;

  lab = createLab(root, ctx, { key: 'elementa.plates.v1', label: 'A cut through the crust of Earth', CHALLENGES, DISCOVERIES,
    open: (c) => { if (c) start(c.make()); }, leave: () => { renderBar(); renderFoot(); },
    act: {
      pause: () => { paused = !paused; renderFoot(); }, stop: () => { k.speed = 0; touch(); renderFoot(); }, hot: () => { if (k.plume !== null) { k.plume = null; placing = false; touch(); } else placing = !placing; renderBar(); if (placing) lab.say('Click where the hot spot should be.'); },
      again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(SCENES.find((q) => q.id === sceneId).make())),
    },
    slide: { speed: (v) => { k.speed = Math.abs(v) < 0.3 ? 0 : v; touch(); }, rate: (v) => { rate = 2 ** v; } },
  });
  const touch = () => { known.hands = true; };
  function start(world) { k = world; known = {}; paused = false; placing = false; sparks = []; owed = 0; renderBar(); renderFoot(); side(); lab.say(lab.challenge ? '' : 'Move the lower slider to pull the plates apart or push them together.'); }
  function renderBar() { lab.bar(`${lab.button('hot', '', k.plume !== null ? 'Remove hot spot' : 'Hot spot', placing || k.plume !== null, 'A plume of hot rock from the deep')}<span class="grow"></span>${lab.challenge ? '' : `<select class="btn small" aria-label="Scene">${SCENES.map((q) => `<option value="${q.id}"${q.id === sceneId ? ' selected' : ''}>${q.name}</option>`).join('')}</select>`}${lab.button('again', '', 'Start again')}`); }
  lab.listen(root, 'change', (e) => { if (e.target.matches('select')) { sceneId = e.target.value; start(SCENES.find((q) => q.id === sceneId).make()); lab.say(SCENES.find((q) => q.id === sceneId).note); } });
  function renderFoot() { lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.button('stop', '', 'Stop plates')}</div>${lab.slider('speed', 'Plates', -10, 10, 0.5, k.speed, (v) => (Math.abs(v) < 0.3 ? 'still' : `${v < 0 ? '← →' : '→ ←'} ${Math.abs(v)} cm/year`))}${lab.slider('rate', 'Time', -2, 3, 0.1, Math.log2(rate), (v) => `${(2 ** v).toFixed(1)} million years/s`)}`); }

  // ---------------------------------------------------------------- pointer
  const km = (e) => { const [x, y] = lab.pos(e); return [(x / lab.W - 0.5) * 2 * M.N * M.DX, depth(y / lab.H * small.height)]; };
  lab.listen(lab.canvas, 'pointermove', (e) => { mouse = km(e); }); lab.listen(lab.canvas, 'pointerleave', () => { mouse = null; });
  lab.listen(lab.canvas, 'pointerdown', (e) => { mouse = km(e); if (!placing) return; if (Math.abs(mouse[0]) < 80) { lab.say('A little farther from the boundary, please.', 'bad'); return; } k.plume = Math.round(mouse[0]); placing = false; touch(); ctx.sfx.place(); renderBar(); lab.say('Now let the plate move over it.'); });
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- drawing: one point is one piece of a plate, 5 km wide
  // thousands of small rectangles per picture: written into memory, that is ten times faster than asking the canvas for each
  let image = null, px = null; const inks = new Map(), ink = (c) => { let v = inks.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); v = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; inks.set(c, v); } return v; };
  const P = (c, x, y, w = 1, h = 1) => { const W = small.width, x0 = Math.max(0, Math.round(x)), x1 = Math.min(W, Math.round(x) + Math.round(w)), y0 = Math.max(0, Math.round(y)), y1 = Math.min(small.height, Math.round(y) + Math.round(h)), v = ink(c); for (let b = y0; b < y1; b++) for (let a = b * W + x0, e = b * W + x1; a < e; a++) px[a] = v; };
  function picture() {
    const W = small.width, H = small.height, mid = M.N, sea = row(0), hot = ['#e8702a', '#d85a20', '#c6481a', '#b23a16', '#9c3014'];
    for (let i = 0; i < 6; i++) P(['#4f86c6', '#5f95cf', '#74a6d8', '#8ab8e2', '#a2c9ea', '#b9d8f0'][i], 0, Math.round(i * sea / 6), W, Math.ceil(sea / 6) + 1);
    for (let i = 0; i < 9; i++) { const x = ((hash(i) * W + t * (1 + hash(i + 3) * 2)) % (W + 40)) - 20, y = 3 + hash(i + 7) * 17; P('#ffffff', x, y, 9 + (i % 3) * 4, 2); P('#eaf3fb', x + 2, y - 1, 6, 1); }
    for (let y = Math.round(row(KINK)) - 30; y < H; y++) P(hot[Math.min(4, Math.max(0, Math.floor((y - sea - 30) / ((H - sea) / 6))))], 0, y, W, 1);
    for (let i = 0; i < 150; i++) { const d = k.speed >= 0 ? 1 : -1, v = 3 + 4 * hash(i + 2), x = (hash(i) * W - d * Math.sign(hash(i) - 0.5) * t * v * Math.min(1, Math.abs(k.speed) / 5) + W * 40) % W, y = row(KINK) + 20 + hash(i + 5) * (H - row(KINK) - 22); P(i % 3 ? '#f08a3c' : '#a83a18', x, y, 2, 1); }      // the slow current in the mantle
    if (k.plume !== null) { const x = mid + k.plume / M.DX; for (let y = H - 1; y > row(-60); y -= 1) { const w = 2 + Math.sin(y * 0.3 - t * 5) + (y < row(-70) ? 5 : 0); P('#ffb043', x - w, y, 2 * w, 1); P('#ffe08a', x - w / 3, y, Math.max(1, w * 0.7), 1); } }
    if (k.slab) { const d = k.slab.side === 'L' ? 1 : -1; for (let q = 0; q < k.slab.length; q += 2) { const [x, y] = M.slabAt(q), a = Math.min(0.87, q / 150), nx = -Math.sin(a), ny = Math.cos(a); for (let b = 0; b < 62; b += 3) { const px = mid + d * (x + nx * b) / M.DX, py = row(-(y + ny * b) - 7); P(b < 6 ? '#39404f' : b < 30 ? '#6b5b48' : '#5d4d3e', px, py, 2, 2); } } }
    for (let x = 0; x < W; x++) {
      const i = x < mid ? mid - 1 - x : x - mid, side = x < mid ? k.L : k.R, p = side[i], over = k.slab && (k.slab.side === 'L' ? x >= mid : x < mid), edge = over && i < 11 ? (1 - i / 11) ** 2 * Math.min(1, k.slab.length / 60) : 0, h = M.height(p) * (1 - edge) - 6.8 * edge, top = row(h), rock = top + (p.mud + p.lava) * (p.kind === 'sea' ? UP * 0.62 : 2), under = over ? Math.max(row(-M.slabAt(i * M.DX * 1.15)[1] - 7), top + 1) : 1e9, bottom = Math.min(under, row(h - p.t - p.lava - p.mud)), lid = row(-(p.kind === 'sea' ? 12 + 9 * Math.sqrt(Math.min(100, p.age)) : 115));
      if (over && i < 26) { const z = depth(under), r = row(z - 7); P('#6b5b48', x, under, 1, Math.max(1, row(z - 60) - under)); P('#39404f', x, under, 1, Math.max(3, r - under)); }      // the sea floor that bends down
      P(p.age < 6 && p.kind === 'sea' ? '#8a5c40' : '#6b5b48', x, bottom, 1, Math.max(0, Math.min(lid, under) - bottom)); if (h < 0) P('#1f5fa8', x, sea, 1, Math.ceil(top - sea)); if (h < 0) P('#4f93d8', x, sea + (Math.sin(x * 0.5 + t * 2) > 0.6 ? 1 : 0), 1, 1);
      const len = bottom - rock; if (p.kind === 'sea') { P(p.up ? '#56627a' : '#39404f', x, rock, 1, len + 1); P('#4a5266', x, rock, 1, 1); } else { const fold = Math.max(0, p.t - 40) / 9; for (let y = 0; y < len; y += 1) { const b = Math.floor((y + Math.sin(x * 0.35) * fold * 2.4 + Math.sin(x * 0.13 + 2) * fold * 2) / 5); P(['#a98f6c', '#98805f', '#b59c78', '#8d7558'][((b % 4) + 4) % 4], x, rock + y); } }
      if (p.lava > 0.3) { P('#4a2f2a', x, top, 1, rock - top + 1); if ((x * 7) % 5 === 0) P('#6e4238', x, top + 2, 1, 2); } else if (p.mud > 0.3) P(p.shells && (x * 13) % 7 === 0 ? '#f4ecd2' : '#d9bf86', x, top, 1, Math.max(1, rock - top));
      if (h > 0) { const green = h < 2.6 && p.lava < 1; P(h > 4.3 ? '#ffffff' : green ? '#5b9a48' : '#8a8078', x, top, 1, h > 4.3 ? 3 : 2); if (green && hash(x + Math.floor(k.moved)) > 0.82) P('#2f6b32', x, top - 2, 1, 2); }
      if (p.shells && h > 1.5 && (x * 13) % 9 === 0) P('#ffe9b8', x, top + 4);
    }
    if (k.slab && k.slab.length > 190) { const d = k.slab.side === 'L' ? 1 : -1, [sx, sy] = [d * 150, 105]; for (let n = 0; n < 9; n++) { const q = (n / 9 + t * 0.16) % 1; P(q > 0.7 ? '#ff5a1e' : '#ffa23c', mid + sx / M.DX + Math.sin(q * 9 + n) * 2, row(-sy + q * (sy - 6)), 2, 2); } }
    for (const [x, kind] of k.fires) { const p = M.at(k, x), h = M.height(p), px = mid + x / M.DX, y = row(h); if (kind === 'ridge') { P('#ffb043', px - 2, y, 4, 2); P('#ff6a1e', px - 1, y, 2, Math.max(2, row(h - 40) - y)); continue; } if (kind === 'plume' || p.lava > 1) { P('#ff6a1e', px - 1, y, 2, 4); if (!paused && hash(t * 13 + x) > 0.35) sparks.push({ x: px, y, vx: (Math.random() - 0.5) * 9, vy: -9 - Math.random() * 12, wet: h < 0, age: 0 }); } }
    for (const q of k.quakes) { const x = mid + q.x / M.DX, y = row(-q.depth), r = Math.round(2 + q.old * 7), c = q.old < 0.5 ? '#fff096' : '#c9b06a'; for (let a = -r; a <= r; a += q.old < 0.5 ? 1 : 2) { P(c, x + a, y - r); P(c, x + a, y + r); P(c, x - r, y + a); P(c, x + r, y + a); } P('#ffffff', x, y); }
    for (const q of sparks) P(q.wet ? '#dff2ff' : q.age < 0.35 ? '#ffe27a' : q.age < 0.8 ? '#ff7a1e' : '#6e6672', q.x, q.y, q.age > 0.8 ? 2 : 1, 1);
  }
  function draw(dt) {
    const { g, W, H } = lab, h = Math.max(120, Math.round(H / (W / small.width))); if (small.height !== h || !px) { small.height = h; image = s.createImageData(small.width, h); px = new Uint32Array(image.data.buffer); }
    for (const q of sparks) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.wet ? -2 : 16) * dt; if (q.age > 0.8) { q.vy = -5; q.vx *= 0.97; } } sparks = sparks.filter((q) => q.age < (q.wet ? 0.7 : 1.7)).slice(-160);
    picture(); s.putImageData(image, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H); const z = W / small.width, X = (x) => W / 2 + x / M.DX * z, Y = (v) => row(v) * z, note = (text, x, v) => lab.text(text, Math.max(60, Math.min(W - 60, X(x))), Y(v), { size: 12 });
    for (const v of [5, 0, -5]) lab.text(v ? `${v > 0 ? '' : '−'}${Math.abs(v)} km` : 'Sea level', 8, Y(v), { size: 11, align: 'left' }); for (const v of [-50, -100, -200]) if (row(v) < small.height - 4) lab.text(`−${-v} km`, 8, Y(v), { size: 11, align: 'left' });
    const w = M.ocean(k); if (k.speed < -0.3 && w > 60) note('Mid-ocean ridge', 0, -1.2); else if (k.slab && k.slab.length > 40) { note('Trench', 0, 1.6); if (k.slab.length > 200) note('Sinking plate', (k.slab.side === 'L' ? 1 : -1) * 205, -150); } else if (!k.slab && k.top > 3.2 && k.L[0].kind === 'land') note('Folded mountains', 0, Math.min(9, k.top + 1.6)); if (k.plume !== null) note('Hot spot', k.plume, -215);
    if (k.speed) for (const d of [-1, 1]) { const dir = -d * Math.sign(k.speed), x = X(d * 560), y = Y(-7.2), l = 16 + Math.abs(k.speed) * 4; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - dir * l, y); g.lineTo(x + dir * l, y); g.moveTo(x + dir * (l - 10), y - 9); g.lineTo(x + dir * l, y); g.lineTo(x + dir * (l - 10), y + 9); g.stroke(); }
    if (placing && mouse) { g.strokeStyle = '#ffb043'; g.lineWidth = 2; g.strokeRect(X(mouse[0]) - 12, 0, 24, H); }
  }
  function side() {
    const p = mouse && M.at(k, mouse[0]), h = p && M.height(p), f = (v) => (Math.abs(v) < 0.05 ? '0 km' : `${v.toFixed(1)} km`);
    lab.side(`<section><h3>World</h3><dl><dt>Time</dt><dd>${k.t.toFixed(0)} million years</dd><dt>Highest place</dt><dd>${f(k.top)}</dd><dt>Ocean</dt><dd>${M.ocean(k) ? `${M.ocean(k)} km wide` : 'none here'}</dd>${k.slab ? `<dt>Sinking plate</dt><dd>${Math.round(Math.max(0, M.slabAt(k.slab.length)[1]))} km deep</dd>` : ''}</dl></section>
      <section><h3>Under the pointer</h3>${p ? `<dl><dt>Surface</dt><dd>${h >= 0 ? `${f(h)} high` : `${f(-h)} deep`}</dd><dt>Crust</dt><dd>${p.kind === 'land' ? 'continent' : 'sea floor'}, ${Math.round(p.t + p.lava + p.mud)} km thick</dd>${p.kind === 'sea' ? `<dt>Age</dt><dd>${p.age < 1 ? 'brand new' : `${Math.round(p.age)} million years`}</dd>` : ''}${p.lava > 0.3 ? `<dt>Lava</dt><dd>${f(p.lava)}</dd>` : ''}${p.mud > 0.3 ? `<dt>Mud and sand</dt><dd>${f(p.mud)}</dd>` : ''}</dl>${p.shells && h > 0 ? '<p class="good">This rock was once under the sea. There are shells in it.</p>' : ''}` : '<p>Point at the crust to measure it.</p>'}</section>
      <section><h3>Good to know</h3><p>Heights are drawn about 13 times larger than depths, or you could not see the mountains. One step to the side is 5 km.</p></section>`);
  }
  let mute = 0;
  lab.loop((dt) => {
    t += dt; if (!paused) { const was = k.quakes.length; for (owed = Math.min(0.5, owed + dt * rate); owed >= 0.02; owed -= 0.02) M.step(k, 0.02); if (k.quakes.length > was && t > mute) { const q = k.quakes.at(-1); mute = t + 1.2; if (q.depth < 60) ctx.sfx.pour(); } }
    draw(dt); if (++age % 10) return; side(); if (age % 30) return; for (const d of earned(k, known)) lab.discover(d); if (lab.challenge && !lab.over && lab.challenge.check(k) === 'won') lab.won();
  });
  leave = () => { kept = lab.challenge ? kept : { k, sceneId }; };
  if (params.challenge) lab.openChallenge(params.challenge); else if (kept && !params.scene) { sceneId = kept.sceneId; start(kept.k); } else { sceneId = SCENES.some((q) => q.id === params.scene) ? params.scene : 'pangaea'; start(SCENES.find((q) => q.id === sceneId).make()); }
}
export default { id: 'plates', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
