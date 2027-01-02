// Ecosystem: an island with grass, rabbits, foxes and people, and the tools of a small god. Route: bio/ecology. params: { challenge }.
import { createLab } from '../../../ui/lab.js';
import { getQuality } from '../../../ui/quality.js';
import * as M from './model.js';
import * as L from './land.js';
import { addPerson } from './people.js';
import { CHALLENGES, DISCOVERIES, earned } from './content.js';

// group, tool, name, color, help, seconds between two uses while the button is held
const TOOLS = [
  ['life', 'rabbit', 'Rabbits', '#c9a27a', 'Set rabbits free. Hold and drag for more', 0.09], ['life', 'fox', 'Foxes', '#ff7a2e', 'Set foxes free', 0.22], ['life', 'person', 'People', '#f0c8a0', 'Set people free. They look for good land, build a village and farm', 0.16], ['life', 'clear', 'Catch', '#8d97c4', 'Take everybody inside the square off the island', 0.05],
  ['land', 'meadow', 'Meadow', '#5b9a48', 'Make land where grass grows', 0], ['land', 'tree', 'Forest', '#2f7a3a', 'Plant trees on the meadow', 0.05], ['land', 'sand', 'Sand', '#dcc78c', 'Nothing grows on sand', 0], ['land', 'rock', 'Rock', '#8a8690', 'Make mountains', 0], ['land', 'water', 'Water', '#2f6fb8', 'Dig lakes and rivers, or flood the land', 0],
  ['sky', 'cloud', 'Rain', '#7fb4e8', 'Make a rain cloud. Hold it, and it gets darker and rains harder, but only there', 0.28], ['sky', 'bolt', 'Lightning', '#ffe66a', 'Strikes one place. Dry grass and trees catch fire', 0.3], ['sky', 'fire', 'Fire', '#ff6a2a', 'Set the ground on fire. Wet ground does not burn', 0.1], ['sky', 'meteor', 'Meteor', '#b06a4a', 'A rock from space', 0.9],
];
const GROUPS = [['life', 'Life'], ['land', 'Land'], ['sky', 'Sky']], BRUSH = new Set(['clear', 'meadow', 'tree', 'sand', 'rock', 'water', 'cloud', 'fire']);
const Z = 3, UP = 12;      // picture points per tile; how high clouds float, in picture points
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let k = M.createIsland({ seed: 1 + Math.floor(Math.random() * 1e6) }), tool = 'rabbit', group = 'life', size = 5, place = 'island', speed = 1, paused = false, owed = 0, run = {}, known = {}, added = { rabbits: 0 }, mouse = null, held = false, age = 0, next = 0, drops = [], flashes = [], falling = [], shake = 0;
  const small = document.createElement('canvas'), sg = small.getContext('2d', { alpha: false }); small.width = M.W * Z; small.height = M.H * Z;
  const ground = document.createElement('canvas'), gg = ground.getContext('2d'); ground.width = M.W; ground.height = M.H; const image = gg.createImageData(M.W, M.H), px = new Uint32Array(image.data.buffer);

  lab = createLab(root, ctx, { key: 'elementa.ecology.v1', label: 'Island', CHALLENGES, DISCOVERIES, css: '.lab-view canvas { cursor:crosshair; } .lab-foot label { flex-basis:150px; } .lab-side canvas { height:150px; image-rendering:pixelated; } .lab-side canvas.fur { height:54px; }',
    open: (c) => { if (c) { const t = c.tools?.[0] || 'rabbit'; tool = t; group = TOOLS.find((x) => x[1] === t)[0]; if (t === 'cloud') size = 9; start(c.make()); } }, leave: () => { renderBar(); renderFoot(); },
    act: {
      tool: (t) => { tool = t; renderBar(); renderFoot(); lab.say(TOOLS.find((x) => x[1] === t)[4]); }, group: (g) => { group = g; if (TOOLS.find((x) => x[1] === tool)[0] !== g) tool = TOOLS.find((x) => x[0] === g && allowed(x[1]))[1]; renderBar(); renderFoot(); lab.say(TOOLS.find((x) => x[1] === tool)[4]); }, pause: () => { paused = !paused; renderFoot(); }, snow: () => { k.snow = !k.snow; touch(); renderFoot(); lab.say(k.snow ? 'The climate gets colder. Over 5 years the ground turns white.' : 'It gets warmer, and the snow slowly melts.'); },
      look: (v) => zoomAt(+v, [lab.W / 2, lab.H / 2]), again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(fresh())),
    },
    slide: { speed: (v) => { speed = v; }, rain: (v) => { k.rain = v; known.rain = true; touch(); }, size: (v) => { size = v; } },
  });
  const touch = () => { known.hands = k.t; }, allowed = (t) => !lab?.challenge || (lab.challenge.tools || ['rabbit', 'fox', 'clear']).includes(t);
  const fresh = () => { const seed = 1 + Math.floor(Math.random() * 1e6); return place === 'world' ? M.createIsland({ seed, wild: true, rabbits: 260, foxes: 10 }) : place === 'empty' ? M.createIsland({ seed, rabbits: 0, foxes: 0 }) : place === 'bare' ? M.createIsland({ seed, wild: true, rabbits: 0, foxes: 0 }) : M.createIsland({ seed }); };
  function start(island) { k = island; run = {}; known = { hands: null, start: M.shade(k), foxes: false, rain: false, people: false }; drops = []; flashes = []; falling = []; shake = 0; added = { rabbits: 0 }; owed = 0; paused = false; renderBar(); renderFoot(); side(); lab.say(lab.challenge ? '' : 'Turn the mouse wheel to look closer, and drag with the right button to move around.'); }
  function renderBar() {
    const mine = TOOLS.filter((t) => allowed(t[1])), groups = GROUPS.filter(([g]) => mine.some((t) => t[0] === g));
    lab.bar(`${groups.length > 1 ? `${groups.map(([g, n]) => lab.button('group', g, n, group === g)).join('')}<span class="sep"></span>` : ''}${mine.filter((t) => t[0] === group).map(([, id, n, c, t]) => lab.button('tool', id, `<i class="c" style="background:${c}"></i>${n}`, tool === id, t)).join('')}<span class="grow"></span>
      ${lab.challenge ? '' : `<select class="btn small" aria-label="Place">${[['island', 'The island'], ['empty', 'Empty island'], ['world', 'Random world'], ['bare', 'Empty world']].map(([id, n]) => `<option value="${id}"${place === id ? ' selected' : ''}>${n}</option>`).join('')}</select>`}${lab.button('again', '', lab.challenge ? 'Start again' : 'New')}`);
  }
  lab.listen(root, 'change', (e) => { if (e.target.matches('select')) { place = e.target.value; start(fresh()); } });
  function renderFoot() { lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.challenge?.rain ? '' : lab.button('snow', '', 'Snow', k.snow, 'Let the climate get colder')}${lab.button('look', 1.5, '+', undefined, 'Closer (mouse wheel)')}${lab.button('look', 0.67, '−', undefined, 'Farther away (mouse wheel)')}</div>${lab.slider('speed', 'Speed', 0.5, 12, 0.5, speed, (v) => `${v}×`)}${lab.challenge?.rain ? '' : lab.slider('rain', 'Rain', 0, 2, 0.05, k.rain, (v) => (v < 0.03 ? 'none' : v < 0.6 ? 'drought' : v < 1.35 ? 'normal' : 'heavy'))}${lab.slider('size', 'Brush', 2, 14, 1, size, (v) => `${v * 4} m`)}`); }

  // ---------------------------------------------------------------- pointer
  let zoom = 1, cam = [M.W / 2, M.H / 2], pan = null;      // cam: the tile in the middle of the picture
  const whole = () => Math.min(lab.W / M.W, lab.H / M.H), scale = () => whole() * zoom, hold = (c, size, span) => (span >= size ? size / 2 : Math.max(span / 2, Math.min(size - span / 2, c)));      // the world never leaves the picture
  const ox = () => lab.W / 2 - hold(cam[0], M.W, lab.W / scale()) * scale(), oy = () => lab.H / 2 - hold(cam[1], M.H, lab.H / scale()) * scale();
  function zoomAt(f, p) { const a = [(p[0] - ox()) / scale(), (p[1] - oy()) / scale()]; zoom = Math.max(1, Math.min(2.6, zoom * f)); cam = [a[0] - (p[0] - lab.W / 2) / scale(), a[1] - (p[1] - lab.H / 2) / scale()]; cam = [hold(cam[0], M.W, lab.W / scale()), hold(cam[1], M.H, lab.H / scale())]; }
  function use(now) {
    if (!mouse || now < next || !allowed(tool)) return; const [x, y] = mouse, most = lab.challenge?.most, wait = TOOLS.find((t) => t[1] === tool)[5]; next = now + wait * 1000; if (!L.inside(Math.floor(x), Math.floor(y))) return;
    if (tool === 'clear') { const n = k.rabbits.length + k.foxes.length + k.people.length; L.clearAt(k, x, y, size); if (k.rabbits.length + k.foxes.length + k.people.length < n) { ctx.sfx.place(); touch(); } return; }
    if (tool === 'rabbit' && most && added.rabbits >= most.rabbits) { lab.say(most.rabbits ? `Those were all ${most.rabbits} rabbits.` : 'You cannot add rabbits in this challenge.', 'bad'); return; }
    if (['meadow', 'tree', 'sand', 'rock', 'water'].includes(tool)) { const [a, b] = last || mouse, n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / (size * 0.5))); for (let q = 1; q <= n; q++) L.shape(k, a + (x - a) * q / n, b + (y - b) * q / n, size, tool); last = [x, y]; touch(); return; }
    touch();
    if (tool === 'cloud') { const c = L.cloud(k, x, y, size + 2); if (c.power > 2.5 && Math.random() < 0.15) ctx.sfx.pour(); return; }
    if (tool === 'bolt') { L.lightning(k, x, y); flashes.push({ x, y, t: 0, seed: Math.random() * 99 }); ctx.sfx.boom(); return; }
    if (tool === 'fire') { L.setFire(k, x, y, size * 0.6); ctx.sfx.fizz(); return; }
    if (tool === 'meteor') { falling.push({ x, y, t: 0 }); ctx.sfx.fizz(); return; }
    if (tool === 'person') { if (k.people.length >= 300) { lab.say('The world is full of people.', 'bad'); return; } if (addPerson(k, x + (k.rnd() - 0.5) * 2, y + (k.rnd() - 0.5) * 2)) { known.people = true; ctx.sfx.place(); } else lab.say('People cannot stand on water.', 'bad'); return; }
    for (let n = tool === 'fox' ? 1 : 3; n; n--) if (M.put(k, tool, x + (k.rnd() - 0.5) * 4, y + (k.rnd() - 0.5) * 4)) { if (tool === 'fox') known.foxes = true; else added.rabbits++; }
    ctx.sfx.place();
  }
  let last = null;
  const at = (e) => { const p = lab.pos(e); return [(p[0] - ox()) / scale(), (p[1] - oy()) / scale()]; };
  lab.listen(lab.canvas, 'wheel', (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), lab.pos(e)); mouse = at(e); }, { passive: false }); lab.listen(lab.canvas, 'contextmenu', (e) => e.preventDefault());
  lab.listen(lab.canvas, 'pointerdown', (e) => { if (e.button) { pan = { p: lab.pos(e), cam: [hold(cam[0], M.W, lab.W / scale()), hold(cam[1], M.H, lab.H / scale())] }; lab.canvas.setPointerCapture(e.pointerId); return; } mouse = at(e); held = true; last = null; lab.canvas.setPointerCapture(e.pointerId); next = 0; use(performance.now()); }); lab.listen(lab.canvas, 'pointermove', (e) => { if (pan) { const p = lab.pos(e); cam = [pan.cam[0] - (p[0] - pan.p[0]) / scale(), pan.cam[1] - (p[1] - pan.p[1]) / scale()]; } mouse = at(e); });
  for (const t of ['pointerup', 'pointercancel']) lab.listen(lab.canvas, t, () => { held = false; pan = null; }); lab.listen(lab.canvas, 'pointerleave', () => { if (!held) mouse = null; });
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- drawing
  const hash = (i) => { i = Math.imul(i ^ i >>> 15, 0x2c1b3c6d); i = Math.imul(i ^ i >>> 12, 0x297a2d39); return ((i ^ i >>> 15) >>> 0) / 4294967296; };      // mixes well: neighbours must not look related, or stripes appear
  const P = (c, x, y, w, h) => { sg.fillStyle = c; sg.fillRect(Math.round(x), Math.round(y), w, h); }, whiteness = () => Math.max(0, Math.min(1, (k.ground - 0.25) / 0.7));
  function land(now) {
    const white = whiteness(), wave = Math.floor(now / 420), flick = Math.floor(now / 90), { LAND } = M, { BUILT } = L;
    for (let y = 0, i = 0; y < M.H; y++) for (let x = 0; x < M.W; x++, i++) {
      const l = k.land[i], h = hash(i + 7); let r, g, b;
      if (l === LAND.water) { const shore = (x && k.land[i - 1]) || (x < M.W - 1 && k.land[i + 1]) || (y && k.land[i - M.W]) || (y < M.H - 1 && k.land[i + M.W]), s = hash(i + wave * 977) > 0.95 ? 26 : 0; [r, g, b] = shore ? [70, 140, 190] : [24 + s, 74 + s, 136 + s]; }
      else {
        if (l === LAND.rock) { const high = y && k.land[i - M.W] === LAND.rock && y < M.H - 1 && k.land[i + M.W] === LAND.rock ? 16 : 0; [r, g, b] = [112 + h * 20 + high, 108 + h * 20 + high, 116 + h * 20 + high]; } else if (l === LAND.sand) [r, g, b] = [216 + h * 12, 196 + h * 12, 138 + h * 10];
        else if (k.built[i] === BUILT.field) { const q = k.crop[i], row = y & 1 ? 8 : -6; r = 116 + q * 100 + row; g = 84 + q * 92 + row; b = 50 + q * 12; }
        else { const q = Math.round(k.grass[i] * 5) / 5, has = L.water(k, i), dry = Math.max(0, 1 - has * 1.6) * q, lush = Math.min(1, Math.max(0, has - 1) * 0.45); r = 142 - q * 84 + h * 10 + dry * 90 - lush * 26; g = 112 + q * 38 + h * 12 + dry * 22 - lush * 8; b = 66 - q * 8 + lush * 10; if (k.grass[i] < 0.07 && k.lastFire && k.t - k.lastFire < 200) { r = 52 + h * 18; g = 44 + h * 14; b = 42 + h * 12; } }
        if (k.wet[i] > 2.6 && h > 1.25 - k.wet[i] * 0.16) { r = 74; g = 128; b = 176; }      // puddles after heavy rain
        if (k.fire[i]) { const f = hash(i + flick * 131); [r, g, b] = f > 0.6 ? [255, 214, 90] : f > 0.25 ? [255, 130, 40] : [205, 56, 24]; } else { const w = white * (0.8 + 0.2 * h) * (k.built[i] === BUILT.field ? 0.6 : 1); r += (232 - r) * w; g += (238 - g) * w; b += (248 - b) * w; }
      }
      px[i] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r);
    }
    gg.putImageData(image, 0, 0); sg.imageSmoothingEnabled = false; sg.drawImage(ground, 0, 0, M.W * Z, M.H * Z);
  }
  /** Everything that stands on the ground, from back to front. */
  function standing(f, now) {
    const rows = Array.from({ length: M.H + 1 }, () => []), add = (y, fn) => rows[Math.max(0, Math.min(M.H, Math.floor(y)))].push(fn), white = whiteness() > 0.5, { BUILT } = L;
    for (let i = 0; i < k.tree.length; i++) {
      const t = k.tree[i], b = k.built[i]; if (!t && b !== BUILT.house && b !== BUILT.fireplace) continue; const x = (i % M.W) * Z + 1, yy = Math.floor(i / M.W), y = yy * Z + 2;
      if (t) { const big = t > 170 ? 2 : t > 80 ? 1 : 0, c = hash(i); add(yy, () => { if (!big) { P('#3f8a3c', x, y - 1, 1, 2); return; } P('rgba(0,0,0,.25)', x - 1, y + 1, 4, 1); P('#5a3d26', x, y - 1, 1, 2); if (c > 0.5) { P(white ? '#dfe8ea' : '#2f7a3a', x - 1, y - 2 - big, 3, 1 + big); P(white ? '#f4f8fa' : '#4c9f4a', x - 1, y - 3 - big, 2, 1 + (big > 1)); } else { P('#27643a', x - 1, y - 2, 3, 1); P(white ? '#dfe8ea' : '#2f7a46', x, y - 3 - big, 1, 1 + big); P('#27643a', x - (big > 1 ? 1 : 0), y - 3, big > 1 ? 3 : 1, 1); } }); continue; }
      let v = null, d = 1e9; for (const q of k.villages) { const e = Math.hypot(q.x - i % M.W, q.y - yy); if (e < d) { d = e; v = q; } } const color = v?.color || '#a05040';
      add(yy, () => { if (b === BUILT.fireplace) { P('#6b4a2f', x - 1, y, 4, 1); P('#ff9a2e', x, y - 2 - (Math.floor(now / 160) & 1), 2, 2); P('#ffe27a', x, y - 1, 1, 1); P('#e8ecff', x + 4, y - 8, 1, 9); P(color, x + 5, y - 8 + (Math.floor(now / 300) & 1), 4, 3); return; }
        P('rgba(0,0,0,.28)', x - 2, y + 2, 7, 1); P('#d8c09a', x - 2, y - 2, 6, 4); P('#6b4a2f', x, y, 1, 2); P('#8fc7e8', x + 2, y - 1, 1, 1); P(white ? '#eef3f8' : color, x - 3, y - 4, 8, 2); P(white ? '#eef3f8' : color, x - 2, y - 5, 6, 1); if (hash(i) > 0.5) { const q = (now / 1400 + hash(i)) % 1; P(`rgba(210,210,220,${0.5 * (1 - q)})`, x + 2 + q * 2, y - 6 - q * 5, 1, 1); } });
    }
    const at = (a) => [(a.px + (a.x - a.px) * f) * Z, (a.py + (a.y - a.py) * f) * Z];
    for (const a of k.rabbits) add(a.y, () => { const moved = Math.hypot(a.x - a.px, a.y - a.py) > 0.1, p = at(a), x = Math.round(p[0]), y = Math.round(p[1]) - (moved && Math.floor(now / 110 + a.dir * 9) % 2 ? 1 : 0), d = a.face, young = a.age < 60, v = 92 + a.fur * 160, c = `rgb(${v | 0},${(v * (0.8 + 0.2 * a.fur)) | 0},${(v * (0.62 + 0.38 * a.fur)) | 0})`; P('rgba(0,0,0,.25)', x - 2, y + 2, young ? 3 : 5, 1); P(c, x - 2, y, young ? 3 : 4, 2); P(c, x + (d > 0 ? 1 : -3), y - 1, 2, 2); P(c, x + (d > 0 ? 1 : -2), y - 3, 1, 2); P('#ffffff', x + (d > 0 ? -3 : 2), y, 1, 1); });
    for (const a of k.foxes) add(a.y, () => { const p = at(a), x = Math.round(p[0]), y = Math.round(p[1]), hop = Math.hypot(a.x - a.px, a.y - a.py) > 0.1 && Math.floor(now / 110 + a.dir * 9) % 2 ? 1 : 0, d = a.face; P('rgba(0,0,0,.28)', x - 4, y + 2, 9, 1); P('#e8641e', x - 3, y - 1, 6, 3); P('#e8641e', x + (d > 0 ? 3 : -5), y - 3, 3, 3); P('#ffffff', x + (d > 0 ? 5 : -5), y - 1, 1, 1); P('#7a2e0c', x + (d > 0 ? 3 : -3), y - 4, 1, 1); P('#ffb07a', x + (d > 0 ? -6 : 3), y - 2, 3, 2); P('#5a2410', x - 3 + hop, y + 2, 1, 1); P('#5a2410', x + 2 - hop, y + 2, 1, 1); });
    const SKIN = ['#f2cfa4', '#d9a87a', '#a8744c', '#6e4a32'];
    for (const a of k.people) add(a.y, () => { const p = at(a), x = Math.round(p[0]), y = Math.round(p[1]), small = a.age < 500, step = Math.hypot(a.x - a.px, a.y - a.py) > 0.08 && Math.floor(now / 130 + a.look) % 2, busy = a.job && !step && a.job.kind !== 'rest', c = a.home?.color || a.color || '#c8ccd8', h = small ? 1 : 2; P('rgba(0,0,0,.28)', x - 1, y + 2, 4, 1); P('#3a3550', x + (step ? 1 : 0), y + 1, 1, 1); P(c, x, y + 1 - h, 2, h); P(SKIN[a.look], x, y - 1 - h, 2, 2); P('#3a2a20', x, y - 2 - h, 2, 1); if (a.carry) P(a.what === 'food' ? '#f0c040' : '#8a5a34', x - 1, y - h, 1, 2); if (busy) P('#cfd6e8', x + (a.face > 0 ? 2 : -1), y - 1 - (Math.floor(now / 200) & 1) * 2, 1, 2); });
    for (const r of rows) for (const fn of r) fn();
  }
  /** Rain falls only below a cloud. Every drop picks its own place, and lands there with a splash. */
  const here = (c) => Math.max(0, Math.min(1, (c.age || 0) / L.FADE, c.life / L.FADE));      // clouds come and go softly
  function sky(now, dt) {
    const most = getQuality() === 'low' ? 45 : 110, want = k.clouds.map((c) => c.r * c.r * 0.07 * here(c) * c.power ** 1.5), fair = paused ? 0 : Math.min(1, most / (want.reduce((a, b) => a + b, 0) || 1)) * dt * 60;      // new drops per frame; if there are too many, every cloud gives up the same share
    for (const [at, c] of k.clouds.entries()) {
      const n = want[at] * fair; for (let q = Math.floor(n + Math.random()); q > 0; q--) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r; drops.push({ x: (c.x + Math.cos(a) * d) * Z, y: (c.y + Math.sin(a) * d * 0.66) * Z, h: UP + 2 + Math.random() * 6, v: 75 + Math.random() * 30 }); }
      sg.fillStyle = `rgba(8,16,40,${Math.min(0.34, 0.07 + c.power * 0.06) * here(c)})`; for (let y = -c.r * 0.66; y < c.r * 0.66; y++) { const half = c.r * Math.sqrt(1 - (y / (c.r * 0.66)) ** 2); sg.fillRect(Math.round((c.x - half) * Z), Math.round((c.y + y) * Z), Math.round(2 * half * Z), Z); }      // its shadow is where it rains
    }
    for (const d of drops) { if (d.h > 0) { const long = d.h > 3 ? 3 : 2; P(k.snow && k.ground > 0.5 ? '#ffffff' : '#a9d2ff', d.x, d.y - d.h, 1, k.snow && k.ground > 0.5 ? 1 : long); d.h -= d.v * dt * (k.snow && k.ground > 0.5 ? 0.3 : 1); } else { P('#d6ecff', d.x - 1, d.y, 1, 1); P('#d6ecff', d.x + 1, d.y, 1, 1); d.h -= dt * 30; } } drops = drops.filter((d) => d.h > -4);
    for (const c of k.clouds) { const dark = Math.max(0.34, 1 - c.power * 0.17), v = (q) => `rgba(${(238 * q * dark) | 0},${(242 * q * dark) | 0},${(250 * Math.min(1, q * dark * 1.08)) | 0},${(c.mine ? 0.72 : 0.5) * here(c)})`; for (const [q, lift] of [[0.84, 0], [1, 2]]) { sg.fillStyle = v(q); const S = Math.floor(c.seed), n = 7; const top = new Map(); for (let b = 0; b < n; b++) { const a = (b / (n - 1) - 0.5) * 1.5 * c.r * Z, rr = c.r * Z * (0.3 + 0.17 * hash(S + b * 31)) * (1 - 0.5 * Math.abs(b / (n - 1) - 0.5)), cx = c.x * Z + a, cy = c.y * Z - UP - c.r * 0.5 + (hash(S + b * 57) - 0.5) * c.r - lift; for (let y = Math.round(-rr * 0.62); y <= rr * 0.62; y++) { const w = rr * Math.sqrt(Math.max(0, 1 - (y / (rr * 0.62)) ** 2)), row = Math.round(cy + y), o = top.get(row) || [1e9, -1e9]; o[0] = Math.min(o[0], Math.round(cx - w)); o[1] = Math.max(o[1], Math.round(cx + w)); top.set(row, o); } } for (const [row, [a, b]] of top) sg.fillRect(a, row, b - a, 1); } }
    for (const e of flashes) { e.t += dt; if (e.t < 0.28) { let x = e.x * Z + (hash(e.seed | 0) - 0.5) * 30, y = -4; const X = e.x * Z, Y = e.y * Z, n = 14; for (let q = 1; q <= n; q++) { const a = x + (X - x) * q / n + (hash((e.seed * 13 | 0) + q) - 0.5) * 14 * (1 - q / n), b = y + (Y - y) * q / n; const s = Math.max(1, Math.round(Math.hypot(a - x, b - y))); for (let w = 0; w <= s; w++) { P('#bcd4ff', x + (a - x) * w / s - 1, y + (b - y) * w / s, 3, 1); P('#ffffff', x + (a - x) * w / s, y + (b - y) * w / s, 1, 1); } x = a; y = b; } } } flashes = flashes.filter((e) => e.t < 0.5);
    for (const e of falling) { e.t += dt; const q = Math.min(1, e.t / 0.7), x = e.x * Z + (1 - q) * 120, y = e.y * Z - (1 - q) * 190; for (let n = 0; n < 16; n++) P(n < 5 ? '#fff3b0' : n < 10 ? '#ff9a2e' : '#9a4a2a', x + n * 2.4, y - n * 3.8, 5 - n / 4, 5 - n / 4); P('#5a3a30', x - 2, y - 2, 6, 6); if (q === 1) { L.meteor(k, e.x, e.y); shake = 0.5; flashes.push({ x: e.x, y: e.y, t: 0.3, ring: true }); ctx.sfx.boom(); } } falling = falling.filter((e) => e.t < 0.7);
  }
  function draw(now, f, dt) {
    const { g, W, H } = lab, z = scale(); land(now); standing(f, now); sky(now, dt); g.fillStyle = '#123a68'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; shake = Math.max(0, shake - dt); const q = shake * 14; g.drawImage(small, ox() + (Math.random() - 0.5) * q, oy() + (Math.random() - 0.5) * q, M.W * z, M.H * z);
    if (flashes.some((e) => e.t < 0.07 && !e.ring)) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, H); }
    for (const v of k.villages) if (v.pop) lab.text(`${v.name} ${v.pop}`, ox() + v.x * z, oy() + v.y * z - 4.3 * z, { size: 12, color: v.color });
    if (mouse) { const t = TOOLS.find((x) => x[1] === tool); g.strokeStyle = tool === 'clear' ? '#ffffff' : t[3]; g.lineWidth = 2; const r = (BRUSH.has(tool) ? (tool === 'cloud' ? size + 2 : tool === 'fire' ? size * 0.6 : size) : tool === 'meteor' ? 4 : 1.6) * z, flat = tool === 'cloud' ? 0.66 : 1; g.beginPath(); g.ellipse(ox() + mouse[0] * z, oy() + mouse[1] * z, r, r * flat, 0, 0, 7); g.stroke(); }
    lab.text(`Year ${(k.t / M.YEAR + 1).toFixed(0)}`, 14, H - 18, { align: 'left' });
  }
  function side() {
    const i = mouse && L.inside(Math.floor(mouse[0]), Math.floor(mouse[1])) ? Math.floor(mouse[1]) * M.W + Math.floor(mouse[0]) : -1, wet = i >= 0 ? L.water(k, i) : 0, towns = [...k.villages].filter((v) => v.pop).sort((a, b) => b.pop - a.pop), crowd = known.people || towns.length || k.people.length;
    lab.side(`<section><h3>On the island</h3><canvas class="pop" width="140" height="75"></canvas><dl><dt><i class="c" style="background:#e9c9a0"></i>Rabbits</dt><dd>${k.rabbits.length}</dd><dt><i class="c" style="background:#ff7a2e"></i>Foxes</dt><dd>${k.foxes.length}</dd>${crowd ? `<dt><i class="c" style="background:#8fb4ff"></i>People</dt><dd>${k.people.length}</dd>` : ''}<dt><i class="c" style="background:#6fae52"></i>Grass</dt><dd>${Math.round(100 * (k.log.at(-1)?.[2] ?? k.meadow * 0.7) / (k.meadow || 1))}%</dd>${k.burning ? `<dt class="bad">Burning</dt><dd class="bad">${k.burning} places</dd>` : ''}</dl></section>
      ${i >= 0 ? `<section><h3>Under the pointer</h3><dl><dt>Ground</dt><dd>${k.built[i] === L.BUILT.field ? `field, ${Math.round(k.crop[i] * 100)}% ripe` : k.built[i] ? 'house' : k.tree[i] ? 'tree' : ['water', 'meadow', 'rock', 'sand'][k.land[i]]}</dd>${k.land[i] ? `<dt>Water</dt><dd>${wet < 0.25 ? 'bone dry' : wet < 0.7 ? 'dry' : wet < 1.4 ? 'normal' : wet < 2.6 ? 'wet' : 'soaked'}</dd>` : ''}</dl></section>` : ''}
      ${towns.length ? `<section><h3>Villages</h3><dl>${towns.slice(0, 5).map((v) => `<dt><i class="c" style="background:${v.color}"></i>${v.name}</dt><dd>${v.pop} people, ${v.houses} ${v.houses === 1 ? 'house' : 'houses'}${v.food < v.pop * 0.3 ? ', hungry' : ''}</dd>`).join('')}</dl></section>` : ''}
      ${k.rabbits.length && (!towns.length || k.snow) ? `<section><h3>Fur of the rabbits</h3><canvas class="fur" width="140" height="27"></canvas><p>Average ${M.shade(k).toFixed(2)}, from 0 = dark to 1 = white. The mark shows the color of the ground: a rabbit close to it is hard to see.</p></section>` : ''}`);
    const c = root.querySelector('.pop'), q = c.getContext('2d'), L2 = k.log.slice(-420), top = Math.max(100, ...L2.map((v) => v[0])), ft = Math.max(20, ...L2.map((v) => v[1])) * 1.6; q.fillStyle = '#0a0f1e'; q.fillRect(0, 0, 140, 75); q.fillStyle = '#1d2947'; for (let y = 15; y < 75; y += 15) q.fillRect(0, y, 140, 1);
    for (const [i, color, m] of [[2, '#3f6b33', k.meadow * 1.15], [0, '#e9c9a0', top * 1.05], [1, '#ff7a2e', ft], [4, '#8fb4ff', Math.max(40, ...L2.map((v) => v[4])) * 1.3]]) { q.fillStyle = color; let last = null; for (let x = 0; x < 140; x++) { const v = L2[Math.floor(L2.length - 1 - (139 - x) * 3)]; if (!v || (i === 4 && !crowd)) continue; const y = 74 - Math.round(v[i] / m * 72); last ??= y; q.fillRect(x, Math.min(y, last), 1, Math.abs(y - last) + 1); last = y; } }
    if (!root.querySelector('.fur')) return; const fc = root.querySelector('.fur').getContext('2d'), bins = new Array(20).fill(0); for (const a of k.rabbits) bins[Math.min(19, (a.fur * 20) | 0)]++; const fm = Math.max(4, ...bins); fc.fillStyle = '#0a0f1e'; fc.fillRect(0, 0, 140, 27);
    bins.forEach((n, i) => { const v = 92 + (i + 0.5) / 20 * 160, h = Math.ceil(n / fm * 21); fc.fillStyle = `rgb(${v | 0},${(v * 0.9) | 0},${(v * 0.8) | 0})`; fc.fillRect(i * 7, 23 - h, 6, h); }); fc.fillStyle = '#ffd166'; fc.fillRect(Math.round(k.ground * 138), 23, 3, 4);
  }
  lab.loop((dt, now) => {
    if (held) use(now);
    if (!paused) { for (owed = Math.min(14, owed + dt * 10 * speed); owed >= 1; owed--) { M.tick(k); if (lab.challenge && !lab.over && k.t % 10 === 0) { const r = lab.challenge.check(k, run); if (r === 'won') lab.won(); else if (r) lab.lost(r); } } if (k.foxes.length > 2) known.foxes ||= known.hands != null; }
    draw(now, paused ? 1 : Math.min(1, owed), dt); if (++age % 15) return; side(); if (age % 60 === 0) for (const d of earned(k, known)) lab.discover(d);
  });
  leave = () => { kept = lab.challenge ? kept : k; };
  if (params.challenge) lab.openChallenge(params.challenge); else start(kept || k);
}
export default { id: 'ecology', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
