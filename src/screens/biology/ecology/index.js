// Ecosystem: an island with grass, rabbits and foxes. Route: bio/ecology. params: { challenge }.
import { createLab } from '../../../ui/lab.js';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned } from './content.js';

const TOOLS = [['rabbit', 'Rabbit', '#c9a27a', 'Set rabbits free. Hold and drag for more'], ['fox', 'Fox', '#ff7a2e', 'Set foxes free'], ['clear', 'Catch', '#8d97c4', 'Catch all animals under the circle and take them off the island']];
const Z = 3, CATCH = 5;      // picture points per tile; radius of the net in tiles
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let k = M.createIsland({ seed: 1 + Math.floor(Math.random() * 1e6) }), tool = 'rabbit', speed = 1, paused = false, owed = 0, run = {}, known = {}, added = { rabbits: 0 }, mouse = null, held = false, age = 0, next = 0;
  const small = document.createElement('canvas'), sg = small.getContext('2d', { alpha: false }); small.width = M.W * Z; small.height = M.H * Z;
  const ground = document.createElement('canvas'), gg = ground.getContext('2d'); ground.width = M.W; ground.height = M.H; const image = gg.createImageData(M.W, M.H), px = new Uint32Array(image.data.buffer);

  lab = createLab(root, ctx, { key: 'elementa.ecology.v1', label: 'Island', CHALLENGES, DISCOVERIES, css: '.lab-view canvas { cursor:crosshair; } .lab-side canvas { height:150px; image-rendering:pixelated; } .lab-side canvas.fur { height:54px; }',
    open: (c) => { if (c) start(c.make()); }, leave: () => { renderBar(); renderFoot(); },
    act: {
      tool: (t) => { tool = t; renderBar(); lab.say(TOOLS.find((x) => x[0] === t)[3]); }, pause: () => { paused = !paused; renderFoot(); }, snow: () => { k.snow = !k.snow; touch(); renderFoot(); lab.say(k.snow ? 'The climate gets colder. Over 5 years the ground turns white.' : 'It gets warmer, and the snow slowly melts.'); },
      again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(M.createIsland({ seed: 1 + Math.floor(Math.random() * 1e6) }))), empty: () => { start(M.createIsland({ rabbits: 0, foxes: 0, seed: 1 + Math.floor(Math.random() * 1e6) })); },
    },
    slide: { speed: (v) => { speed = v; }, rain: (v) => { k.rain = v; known.rain = true; touch(); } },
  });
  const touch = () => { known.hands = k.t; };
  function start(island) { k = island; run = {}; known = { hands: null, start: M.shade(k), foxes: false, rain: false }; added = { rabbits: 0 }; owed = 0; paused = false; renderBar(); renderFoot(); side(); lab.say(lab.challenge ? '' : 'Watch the herds, or step in: add animals, catch some, change the rain.'); }
  function renderBar() { lab.bar(`${TOOLS.map(([id, n, c, t]) => `<button class="btn small${tool === id ? ' active' : ''}" data-act="tool" data-v="${id}" aria-pressed="${tool === id}" title="${t}"><i class="c" style="background:${c}"></i>${n}</button>`).join('')}<span class="grow"></span>${lab.challenge ? '' : lab.button('empty', '', 'Empty island')}${lab.button('again', '', lab.challenge ? 'Start again' : 'New island')}`); }
  function renderFoot() { lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.button('snow', '', 'Snow', k.snow, 'Let the climate get colder')}</div>${lab.slider('speed', 'Speed', 0.5, 12, 0.5, speed, (v) => `${v}×`)}${lab.slider('rain', 'Rain', 0, 2, 0.05, k.rain, (v) => (v < 0.03 ? 'none' : v < 0.6 ? 'drought' : v < 1.35 ? 'normal' : 'a lot'))}`); }

  // ---------------------------------------------------------------- pointer
  const scale = () => Math.min(lab.W / M.W, lab.H / M.H), ox = () => (lab.W - M.W * scale()) / 2, oy = () => (lab.H - M.H * scale()) / 2;
  function use(now) {
    if (!mouse || now < next) return; const [x, y] = mouse, most = lab.challenge?.most; next = now + (tool === 'fox' ? 220 : 90);
    if (tool === 'clear') { const n = k.rabbits.length + k.foxes.length; M.clearAt(k, x, y, CATCH); if (k.rabbits.length + k.foxes.length < n) { ctx.sfx.place(); touch(); } return; }
    if (tool === 'rabbit' && most && added.rabbits >= most.rabbits) { lab.say(most.rabbits ? `Those were all ${most.rabbits} rabbits.` : 'You cannot add rabbits in this challenge.', 'bad'); return; }
    for (let n = tool === 'fox' ? 1 : 3; n; n--) if (M.put(k, tool, x + (k.rnd() - 0.5) * 4, y + (k.rnd() - 0.5) * 4)) { touch(); if (tool === 'fox') known.foxes = true; else added.rabbits++; }
    ctx.sfx.place();
  }
  const at = (e) => { const p = lab.pos(e); return [(p[0] - ox()) / scale(), (p[1] - oy()) / scale()]; };
  lab.listen(lab.canvas, 'pointerdown', (e) => { mouse = at(e); held = true; lab.canvas.setPointerCapture(e.pointerId); next = 0; use(performance.now()); }); lab.listen(lab.canvas, 'pointermove', (e) => { mouse = at(e); });
  for (const t of ['pointerup', 'pointercancel']) lab.listen(lab.canvas, t, () => { held = false; }); lab.listen(lab.canvas, 'pointerleave', () => { if (!held) mouse = null; });
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- drawing
  const hash = (i) => ((i * 2654435761) >>> 0) / 4294967296;
  function land(now) {
    const white = Math.max(0, Math.min(1, (k.ground - 0.25) / 0.7)), wave = Math.floor(now / 420);
    for (let y = 0, i = 0; y < M.H; y++) for (let x = 0; x < M.W; x++, i++) {
      const l = k.land[i], h = hash(i); let r, g, b;
      if (l === M.LAND.water) { const shore = (x && k.land[i - 1]) || (x < M.W - 1 && k.land[i + 1]) || (y && k.land[i - M.W]) || (y < M.H - 1 && k.land[i + M.W]), s = hash(i + wave * 977) > 0.95 ? 26 : 0; [r, g, b] = shore ? [70, 140, 190] : [24 + s, 74 + s, 136 + s]; }
      else { if (l === M.LAND.rock) [r, g, b] = [120 + h * 22, 116 + h * 22, 122 + h * 22]; else { const q = Math.round(k.grass[i] * 5) / 5; r = 142 - q * 84 + h * 12; g = 112 + q * 38 + h * 14; b = 66 - q * 8; } const w = white * (0.8 + 0.2 * h); r += (232 - r) * w; g += (238 - g) * w; b += (248 - b) * w; }
      px[i] = 0xff000000 | b << 16 | g << 8 | r;
    }
    gg.putImageData(image, 0, 0); sg.imageSmoothingEnabled = false; sg.drawImage(ground, 0, 0, M.W * Z, M.H * Z);
  }
  function animals(f, now) {
    const P = (c, x, y, w, h) => { sg.fillStyle = c; sg.fillRect(x, y, w, h); }, all = [...k.rabbits.map((a) => [a, 0]), ...k.foxes.map((a) => [a, 1])].sort((p, q) => p[0].y - q[0].y);
    for (const [a, fox] of all) {
      const moved = Math.hypot(a.x - a.px, a.y - a.py) > 0.1, x = Math.round((a.px + (a.x - a.px) * f) * Z), hop = moved && Math.floor(now / 110 + a.dir * 9) % 2 ? 1 : 0, y = Math.round((a.py + (a.y - a.py) * f) * Z) - (fox ? 0 : hop), d = a.face, young = a.age < 60;
      if (fox) { P('rgba(0,0,0,.28)', x - 4, y + 2, 9, 1); P('#e8641e', x - 3, y - 1, 6, 3); P('#e8641e', x + (d > 0 ? 3 : -5), y - 3, 3, 3); P('#ffffff', x + (d > 0 ? 5 : -5), y - 1, 1, 1); P('#7a2e0c', x + (d > 0 ? 3 : -3), y - 4, 1, 1); P('#ffb07a', x + (d > 0 ? -6 : 3), y - 2, 3, 2); P('#5a2410', x - 3 + hop, y + 2, 1, 1); P('#5a2410', x + 2 - hop, y + 2, 1, 1); continue; }
      const v = 92 + a.fur * 160, c = `rgb(${v | 0},${(v * (0.8 + 0.2 * a.fur)) | 0},${(v * (0.62 + 0.38 * a.fur)) | 0})`; P('rgba(0,0,0,.25)', x - 2, y + 2, young ? 3 : 5, 1); P(c, x - 2, y, young ? 3 : 4, 2); P(c, x + (d > 0 ? 1 : -3), y - 1, 2, 2); P(c, x + (d > 0 ? 1 : -2), y - 3, 1, 2); P('#ffffff', x + (d > 0 ? -3 : 2), y, 1, 1);
    }
  }
  function draw(now, f) {
    const { g, W, H } = lab, z = scale(); land(now); animals(f, now); g.fillStyle = '#123a68'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.drawImage(small, ox(), oy(), M.W * z, M.H * z);
    if (k.snow || k.ground > 0.3) { g.fillStyle = '#ffffff'; const n = k.snow ? 70 : 20; for (let i = 0; i < n; i++) { const s = 20 + 30 * hash(i); g.globalAlpha = 0.75; g.fillRect((hash(i + 9) * W + now / 50 * (0.4 + hash(i + 3)) + Math.sin(now / 700 + i) * 12) % W, (hash(i + 5) * H + now / 1000 * s) % H, 3, 3); } g.globalAlpha = 1; }
    else if (k.rain > 1.35) { g.fillStyle = 'rgba(190,220,255,.5)'; for (let i = 0; i < 90; i++) g.fillRect((hash(i) * W - now / 12 + W * 1e4) % W, (hash(i + 7) * H + now / 2.4) % H, 2, 9); }
    if (mouse) { g.strokeStyle = tool === 'clear' ? '#ffffff' : TOOLS.find((t) => t[0] === tool)[2]; g.lineWidth = 2; const r = (tool === 'clear' ? CATCH : 2) * z; g.strokeRect(ox() + mouse[0] * z - r, oy() + mouse[1] * z - r, 2 * r, 2 * r); }
    lab.text(`Year ${(k.t / M.YEAR + 1).toFixed(0)}`, 14, H - 18, { align: 'left' });
  }
  function side() {
    lab.side(`<section><h3>On the island</h3><canvas class="pop" width="140" height="75"></canvas><dl><dt><i class="c" style="background:#e9c9a0"></i>Rabbits</dt><dd>${k.rabbits.length}</dd><dt><i class="c" style="background:#ff7a2e"></i>Foxes</dt><dd>${k.foxes.length}</dd><dt><i class="c" style="background:#6fae52"></i>Grass</dt><dd>${Math.round(100 * (k.log.at(-1)?.[2] ?? k.meadow * 0.7) / k.meadow)}%</dd><dt>Eaten by foxes</dt><dd>${k.eaten}</dd><dt>Starved</dt><dd>${k.starved}</dd></dl></section>
      <section><h3>Fur of the rabbits</h3><canvas class="fur" width="140" height="27"></canvas><p>Average ${M.shade(k).toFixed(2)}, from 0 = dark to 1 = white. The mark shows the color of the ground: a rabbit close to it is hard to see.</p></section>`);
    const c = root.querySelector('.pop'), q = c.getContext('2d'), L = k.log.slice(-420), top = Math.max(100, ...L.map((v) => v[0])), ft = Math.max(20, ...L.map((v) => v[1])) * 1.6; q.fillStyle = '#0a0f1e'; q.fillRect(0, 0, 140, 75); q.fillStyle = '#1d2947'; for (let y = 15; y < 75; y += 15) q.fillRect(0, y, 140, 1);
    for (const [i, color, m] of [[2, '#3f6b33', k.meadow * 1.15], [0, '#e9c9a0', top * 1.05], [1, '#ff7a2e', ft]]) { q.fillStyle = color; let last = null; for (let x = 0; x < 140; x++) { const v = L[Math.floor(L.length - 1 - (139 - x) * 3)]; if (!v) continue; const y = 74 - Math.round(v[i] / m * 72); last ??= y; q.fillRect(x, Math.min(y, last), 1, Math.abs(y - last) + 1); last = y; } }
    const fc = root.querySelector('.fur').getContext('2d'), bins = new Array(20).fill(0); for (const a of k.rabbits) bins[Math.min(19, (a.fur * 20) | 0)]++; const fm = Math.max(4, ...bins); fc.fillStyle = '#0a0f1e'; fc.fillRect(0, 0, 140, 27);
    bins.forEach((n, i) => { const v = 92 + (i + 0.5) / 20 * 160, h = Math.ceil(n / fm * 21); fc.fillStyle = `rgb(${v | 0},${(v * 0.9) | 0},${(v * 0.8) | 0})`; fc.fillRect(i * 7, 23 - h, 6, h); }); fc.fillStyle = '#ffd166'; fc.fillRect(Math.round(k.ground * 138), 23, 3, 4);
  }
  lab.loop((dt, now) => {
    if (held) use(now);
    if (!paused) { for (owed = Math.min(14, owed + dt * 10 * speed); owed >= 1; owed--) { M.tick(k); if (lab.challenge && !lab.over && k.t % 10 === 0) { const r = lab.challenge.check(k, run); if (r === 'won') lab.won(); else if (r) lab.lost(r); } } if (k.foxes.length > 2) known.foxes ||= known.hands != null; }
    draw(now, paused ? 1 : Math.min(1, owed)); if (++age % 15) return; side(); if (age % 60 === 0) for (const d of earned(k, known)) lab.discover(d);
  });
  leave = () => { kept = lab.challenge ? kept : k; };
  if (params.challenge) lab.openChallenge(params.challenge); else start(kept || k);
}
export default { id: 'ecology', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
