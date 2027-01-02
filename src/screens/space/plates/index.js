// Plate lab: a cut through Earth's crust. Pull plates apart, push them together, place a hot spot. Route: space/plates. params: { scene } or { challenge }.
import { createLab } from '../../../ui/lab.js';
import * as M from './model.js';
import { SCENES, CHALLENGES, DISCOVERIES, earned } from './content.js';
import { LESSONS } from './lessons.js';

const SEA = 50, UP = 4.4, KINK = -11, DEEP = 2.9;      // row of the sea level; points per km above KINK; km per point below it
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const row = (z) => (z > KINK ? SEA - z * UP : SEA - KINK * UP + (KINK - z) / DEEP), depth = (r) => (r < SEA - KINK * UP ? (SEA - r) / UP : KINK - (r - SEA + KINK * UP) * DEEP);
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let k = null, sceneId = 'pangaea', rate = 1.5, paused = false, known = {}, mouse = null, placing = false, age = 0, owed = 0, t = 0, sparks = [];
  const small = document.createElement('canvas'), s = small.getContext('2d', { alpha: false }); small.width = M.N * 2;

  lab = createLab(root, ctx, { key: 'elementa.plates.v1', label: 'A cut through the crust of Earth', CHALLENGES, DISCOVERIES, LESSONS,
    teach: { load: (r) => { start(r.make()); rate = k.rate; renderFoot(); lab.say(''); }, play: () => { k.speed = k.go; paused = false; renderFoot(); }, hold: () => { paused = true; renderFoot(); }, world: () => k },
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
  const km = (e) => { const [x, y] = lab.pos(e); return [((x / lab.W - 0.5) * 2 * M.N - k.view) * M.DX, depth(y / lab.H * small.height)]; };
  lab.listen(lab.canvas, 'pointermove', (e) => { mouse = km(e); }); lab.listen(lab.canvas, 'pointerleave', () => { mouse = null; });
  lab.listen(lab.canvas, 'pointerdown', (e) => { mouse = km(e); if (!placing) return; if (Math.abs(mouse[0]) < 80) { lab.say('A little farther from the boundary, please.', 'bad'); return; } k.plume = Math.round(mouse[0]); placing = false; touch(); ctx.sfx.place(); renderBar(); lab.say('Now let the plate move over it.'); });
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- drawing: one point is one piece of a plate, 5 km wide
  // thousands of small rectangles per picture: written into memory, that is ten times faster than asking the canvas for each
  let image = null, px = null; const inks = new Map(), ink = (c) => { let v = inks.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); v = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; inks.set(c, v); } return v; };
  const P = (c, x, y, w = 1, h = 1) => { const W = small.width, x0 = Math.max(0, Math.round(x)), x1 = Math.min(W, Math.round(x) + Math.round(w)), y0 = Math.max(0, Math.round(y)), y1 = Math.min(small.height, Math.round(y) + Math.round(h)), v = ink(c); for (let b = y0; b < y1; b++) for (let a = b * W + x0, e = b * W + x1; a < e; a++) px[a] = v; };
  const dot = (c, x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < small.width && y < small.height) px[y * small.width + x] = ink(c); };
  const BEND = 14;      // the sea floor starts to bend this many pieces before the trench
  /** The way down: the surface of the sinking plate from where it starts to bend. One step is one piece (5 km). */
  function wayDown(mid, d, top, steep) { const out = []; let x = mid - d * BEND - (d < 0 ? 1 : 0), y = top; for (let n = 0; n < 190; n++) { const q = Math.min(1, n / 36), a = 1.1 * steep * q * q * (3 - 2 * q); out.push([x, y, -d * Math.sin(a), Math.cos(a)]); x += d * Math.cos(a); y += Math.sin(a); } return out; }
  /** One plate that bends and slides into the mantle. from, to: the part that is there; piece(n): what lies n steps along the way. */
  function slab(way, from, to, crust, mantle, piece) {
    for (let n = from; n < to; n += 0.5) {
      const a = way[Math.floor(n)], b = way[Math.min(way.length - 1, Math.floor(n) + 1)], f = n % 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, thin = Math.min(1, n / 70), c = crust + (8 - crust) * thin, m = mantle + (30 - mantle) * thin, p = piece(Math.floor(n)), mark = p && p.id % 9 === 0, hot = n > 128 ? 2 : n > 104 ? 1 : 0;
      for (let q = 0; q < c + m; q += 0.6) dot(q < c ? (q < 1 ? '#7d889c' : p?.up ? '#56627a' : mark ? '#4b5467' : '#39404f') : [mark ? '#57483a' : '#6b5b48', mark ? '#6a4632' : '#7c5640', mark ? '#8a4526' : '#96502e'][hot], x + a[2] * q, y + a[3] * q);
    }
  }
  let tip = 0, path = null;
  function picture() {
    const W = small.width, H = small.height, mid = M.N + Math.round(k.view), sea = row(0), hot = ['#e8702a', '#d85a20', '#c6481a', '#b23a16', '#9c3014'], of = (side, i) => side[Math.min(side.length - 1, i)];
    for (let i = 0; i < 6; i++) P(['#4f86c6', '#5f95cf', '#74a6d8', '#8ab8e2', '#a2c9ea', '#b9d8f0'][i], 0, Math.round(i * sea / 6), W, Math.ceil(sea / 6) + 1);
    for (let i = 0; i < 9; i++) { const x = ((hash(i) * W + t * (1 + hash(i + 3) * 2)) % (W + 40)) - 20, y = 3 + hash(i + 7) * 17; P('#ffffff', x, y, 9 + (i % 3) * 4, 2); P('#eaf3fb', x + 2, y - 1, 6, 1); }
    for (let y = Math.round(sea) + 6; y < H; y++) P(hot[Math.min(4, Math.max(0, Math.floor((y - sea - 30) / ((H - sea) / 6))))], 0, y, W, 1);
    for (let i = 0; i < 150; i++) { const d = k.speed >= 0 ? 1 : -1, v = 3 + 4 * hash(i + 2), x = (hash(i) * W - d * Math.sign(hash(i) - 0.5) * t * v * Math.min(1, Math.abs(k.speed) / 5) + W * 40) % W, y = row(KINK) + 20 + hash(i + 5) * (H - row(KINK) - 22); P(i % 3 ? '#f08a3c' : '#a83a18', x, y, 2, 1); }      // the slow current in the mantle
    if (k.plume !== null) { const x = mid + k.plume / M.DX; for (let y = H - 1; y > row(-60); y -= 1) { const w = 2 + Math.sin(y * 0.3 - t * 5) + (y < row(-70) ? 5 : 0); P('#ffb043', x - w, y, 2 * w, 1); P('#ffe08a', x - w / 3, y, Math.max(1, w * 0.7), 1); } }
    const lidOf = (p) => row(-(p.kind === 'sea' ? 12 + 9 * Math.sqrt(Math.min(100, p.age)) : 115)), sink = k.slab && (k.slab.side === 'L' ? k.L : k.R), d = k.slab?.side === 'R' ? -1 : 1, top = new Float32Array(W).fill(1e9); path = null;
    if (k.broken) { const q = k.broken, e = q.side === 'R' ? -1 : 1, way = wayDown(mid, e, row(-6), 1); slab(way, BEND + q.from / M.DX, Math.min(189, BEND + q.length / M.DX), 20, 34, (n) => q.pieces[Math.max(0, Math.floor(n - BEND - q.from / M.DX))]); }
    if (sink) {
      const p = { ...of(sink, BEND), lava: 0, mud: 0 }, y0 = row(M.height(p)), low = row(M.base(p)), len = k.slab.length / M.DX, steep = Math.min(1, 0.25 + len / 45); path = wayDown(mid, d, y0, steep); const to = Math.min(189, BEND + len); tip = depth(path[Math.floor(to)][1]);
      slab(path, 0, to, low - y0, Math.max(6, lidOf(p) - low), (n) => (n < BEND ? sink[BEND - 1 - n] : k.slab.pieces[n - BEND])); for (let n = 0; n < path.length; n++) { const x = Math.round(path[n][0]); for (const a of [x, x + d]) if (a >= 0 && a < W) top[a] = Math.min(top[a], n <= to + 4 ? path[n][1] : 1e9); }
    }
    const front = sink ? top[Math.max(0, Math.min(W - 1, d > 0 ? mid : mid - 1))] : 0;      // how deep the trench is
    for (let x = 0; x < W; x++) {
      const i = x < mid ? mid - 1 - x : x - mid, left = x < mid, side = left ? k.L : k.R;
      if (sink === side && i < BEND) { P('#1f5fa8', x, sea, 1, Math.ceil(top[x] - sea)); P('#4f93d8', x, sea + (Math.sin(x * 0.5 + t * 2) > 0.6 ? 1 : 0), 1, 1); continue; }      // here the plate already bends: only water above it
      const p = of(side, i), over = sink && sink !== side, edge = over && i < 11 ? (1 - i / 11) ** 2 * Math.min(1, k.slab.length / 60) : 0, h0 = M.height(p), y = row(h0) * (1 - edge) + front * edge, h = edge ? depth(y) : h0, under = over ? Math.max(top[x], y + 1) : 1e9;
      const rock = Math.min(under, y + (p.mud + p.lava) * (p.kind === 'sea' ? UP * 0.62 : 2)), bottom = Math.min(under, row(h0 - p.t - p.lava - p.mud)), lid = Math.min(under, lidOf(p));
      P(p.age < 6 && p.kind === 'sea' ? '#8a5c40' : p.id % 9 === 0 ? '#57483a' : '#6b5b48', x, bottom, 1, Math.max(0, lid - bottom)); if (h < 0) { P('#1f5fa8', x, sea, 1, Math.ceil(y - sea)); P('#4f93d8', x, sea + (Math.sin(x * 0.5 + t * 2) > 0.6 ? 1 : 0), 1, 1); }
      const len = bottom - rock; if (p.kind === 'sea') { P(p.up ? '#56627a' : p.id % 9 === 0 ? '#4b5467' : '#39404f', x, rock, 1, len + 1); P('#7d889c', x, rock, 1, 1); } else { const fold = Math.max(0, p.t - 40) / 9; for (let b = 0; b < len; b += 1) { const q = Math.floor((b + Math.sin(x * 0.35) * fold * 2.4 + Math.sin(x * 0.13 + 2) * fold * 2) / 5); P(['#a98f6c', '#98805f', '#b59c78', '#8d7558'][((q % 4) + 4) % 4], x, rock + b); } }
      if (p.lava > 0.3) { P('#4a2f2a', x, y, 1, rock - y + 1); if (p.id % 5 === 0) P('#6e4238', x, y + 2, 1, 2); } else if (p.mud > 0.3) P(p.shells && p.id % 7 === 0 ? '#f4ecd2' : '#d9bf86', x, y, 1, Math.max(1, rock - y));
      if (h > 0) { const green = h < 2.6 && p.lava < 1; P(h > 4.3 ? '#ffffff' : green ? '#5b9a48' : '#8a8078', x, y, 1, h > 4.3 ? 3 : 2); if (green && hash(p.id) > 0.82) P('#2f6b32', x, y - 2, 1, 2); }
      if (p.shells && h > 1.5 && p.id % 9 === 0) P('#ffe9b8', x, y + 4);
    }
    if (sink) for (let n = 0; n < BEND + 10; n++) {      // islands and mud ride on the plate, until the trench scrapes them off
      const p = n < BEND ? sink[BEND - 1 - n] : k.slab.pieces[n - BEND], w = path[n]; if (!p || n > BEND + k.slab.length / M.DX) break; const up = (p.lava + p.mud) * UP * 0.62 * Math.max(0, 1 - Math.max(0, n - BEND + 2) / 10); for (let q = 0; q < up; q += 0.6) { dot(p.lava > 0.3 ? '#4a2f2a' : '#d9bf86', w[0] - w[2] * q * 0.6, w[1] - q); dot(p.lava > 0.3 ? '#4a2f2a' : '#d9bf86', w[0] - w[2] * q * 0.6 + d * 0.6, w[1] - q); }
    }
    if (sink && k.slab.length > 300 && k.speed > 0.4) { const x = mid + d * 30, y = top[Math.max(0, Math.min(W - 1, x))], up = row(M.height(of(d > 0 ? k.R : k.L, 30))); if (y < H) for (let n = 0; n < 9; n++) { const q = (n / 9 + t * 0.16) % 1; P(q > 0.7 ? '#ff5a1e' : '#ffa23c', x + Math.sin(q * 9 + n) * 2, y - q * (y - up - 4), 2, 2); } }
    for (const [x, kind] of k.fires) { const p = M.at(k, x), h = M.height(p), at = mid + x / M.DX, y = row(h); if (kind === 'ridge') { P('#ffb043', at - 2, y, 4, 2); P('#ff6a1e', at - 1, y, 2, Math.max(2, row(h - 40) - y)); continue; } if (kind === 'plume' || p.lava > 1) { P('#ff6a1e', at - 1, y, 2, 4); if (!paused && hash(t * 13 + x) > 0.35) sparks.push({ x: at, y, vx: (Math.random() - 0.5) * 9, vy: -9 - Math.random() * 12, wet: h < 0, age: 0 }); } }
    for (const q of k.quakes) { const on = q.along === undefined ? null : path?.[BEND + Math.floor(q.along / M.DX)]; if (q.along !== undefined && !on) continue; const x = on ? on[0] : mid + q.x / M.DX, y = on ? on[1] + 2 : row(-q.depth), r = Math.round(1 + q.old * 5), c = q.old < 0.5 ? '#fff096' : '#c9b06a'; for (let a = -r; a <= r; a += q.old < 0.5 ? 1 : 2) { P(c, x + a, y - r); P(c, x + a, y + r); P(c, x - r, y + a); P(c, x + r, y + a); } P('#ffffff', x, y); }
    for (const q of sparks) P(q.wet ? '#dff2ff' : q.age < 0.35 ? '#ffe27a' : q.age < 0.8 ? '#ff7a1e' : '#6e6672', q.x, q.y, q.age > 0.8 ? 2 : 1, 1);
  }
  function draw(dt) {
    const { g, W, H } = lab, h = Math.max(120, Math.round(H / (W / small.width))); if (small.height !== h || !px) { small.height = h; image = s.createImageData(small.width, h); px = new Uint32Array(image.data.buffer); }
    for (const q of sparks) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.wet ? -2 : 16) * dt; if (q.age > 0.8) { q.vy = -5; q.vx *= 0.97; } } sparks = sparks.filter((q) => q.age < (q.wet ? 0.7 : 1.7)).slice(-160);
    picture(); s.putImageData(image, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H); const z = W / small.width, X = (x) => W / 2 + (x / M.DX + k.view) * z, Y = (v) => row(v) * z, note = (text, x, v) => lab.text(text, Math.max(60, Math.min(W - 60, X(x))), Y(v), { size: 12 });
    for (const v of [5, 0, -5]) lab.text(v ? `${v > 0 ? '' : '−'}${Math.abs(v)} km` : 'Sea level', 8, Y(v), { size: 11, align: 'left' }); for (const v of [-50, -100, -200]) if (row(v) < small.height - 4) lab.text(`−${-v} km`, 8, Y(v), { size: 11, align: 'left' });
    const w = M.ocean(k); if (k.speed < -0.3 && w > 60) note('Mid-ocean ridge', 0, -1.2); else if (k.slab && k.slab.length > 40) { note('Trench', 0, 1.6); if (k.slab.length > 330) note('Sinking plate', (k.slab.side === 'L' ? 1 : -1) * 205, -150); } else if (k.broken && k.broken.from < 300) note('The sunken plate breaks off', (k.broken.side === 'L' ? 1 : -1) * 190, -170); if (!k.slab && k.top > 3.2 && k.L[0].kind === 'land') note('Folded mountains', 0, Math.min(9, k.top + 1.6)); if (k.plume !== null) note('Hot spot', k.plume, -215);
    if (k.speed) for (const d of [-1, 1]) { if (k.slab && k.speed > 0 && (k.slab.side === 'L' ? d > 0 : d < 0)) continue;      // the picture stands still with the upper plate
      const dir = -d * Math.sign(k.speed), x = W / 2 + d * W * 0.36, y = Y(-7.2), l = 16 + Math.abs(k.speed) * 4; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - dir * l, y); g.lineTo(x + dir * l, y); g.moveTo(x + dir * (l - 10), y - 9); g.lineTo(x + dir * l, y); g.lineTo(x + dir * (l - 10), y + 9); g.stroke(); }
    if (placing && mouse) { g.strokeStyle = '#ffb043'; g.lineWidth = 2; g.strokeRect(X(mouse[0]) - 12, 0, 24, H); }
  }
  function side() {
    const p = mouse && M.at(k, mouse[0]), h = p && M.height(p), f = (v) => (Math.abs(v) < 0.05 ? '0 km' : `${v.toFixed(1)} km`);
    lab.side(`<section><h3>World</h3><dl><dt>Time</dt><dd>${k.t.toFixed(0)} million years</dd><dt>Highest place</dt><dd>${f(k.top)}</dd><dt>Ocean</dt><dd>${M.ocean(k) ? `${M.ocean(k)} km wide` : 'none here'}</dd>${k.slab ? `<dt>Sinking plate</dt><dd>${tip < -260 ? 'more than 250' : Math.round(Math.max(0, -tip))} km deep</dd>` : ''}</dl></section>
      <section><h3>Under the pointer</h3>${p ? `<dl><dt>Surface</dt><dd>${h >= 0 ? `${f(h)} high` : `${f(-h)} deep`}</dd><dt>Crust</dt><dd>${p.kind === 'land' ? 'continent' : 'sea floor'}, ${Math.round(p.t + p.lava + p.mud)} km thick</dd>${p.kind === 'sea' ? `<dt>Age</dt><dd>${p.age < 1 ? 'brand new' : `${Math.round(p.age)} million years`}</dd>` : ''}${p.lava > 0.3 ? `<dt>Lava</dt><dd>${f(p.lava)}</dd>` : ''}${p.mud > 0.3 ? `<dt>Mud and sand</dt><dd>${f(p.mud)}</dd>` : ''}</dl>${p.shells && h > 0 ? '<p class="good">This rock was once under the sea. There are shells in it.</p>' : ''}` : '<p>Point at the crust to measure it.</p>'}</section>
      <section><h3>Good to know</h3><p>Heights are drawn about 13 times larger than depths, or you could not see the mountains. One step to the side is 5 km.</p></section>`);
  }
  let mute = 0;
  lab.loop((dt) => {
    t += dt; if (!paused) { const was = k.quakes.length; for (owed = Math.min(0.5, owed + dt * rate); owed >= 0.02; owed -= 0.02) M.step(k, 0.02); if (k.quakes.length > was && t > mute) { const q = k.quakes.at(-1); mute = t + 1.2; if ((q.depth ?? q.along) < 60) ctx.sfx.pour(); } }
    draw(dt); if (++age % 10) return; side(); if (age % 30) return; for (const d of earned(k, known)) lab.discover(d); if (lab.challenge && !lab.over && lab.challenge.check(k) === 'won') lab.won();
  });
  leave = () => { kept = lab.challenge ? kept : { k, sceneId }; };
  if (params.challenge) lab.openChallenge(params.challenge); else if (kept && !params.scene) { sceneId = kept.sceneId; start(kept.k); } else { sceneId = SCENES.some((q) => q.id === params.scene) ? params.scene : 'pangaea'; start(SCENES.find((q) => q.id === sceneId).make()); }
  if (params.lesson) lab.openLesson(params.lesson);
}
export default { id: 'plates', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
