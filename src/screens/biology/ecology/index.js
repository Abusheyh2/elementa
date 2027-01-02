// Ecosystem: worlds with plants, animals and societies, and the tools of a small god. Route: bio/ecology. params: { challenge }.
import { createLab } from '../../../ui/lab.js';
import { getQuality } from '../../../ui/quality.js';
import * as M from './model.js';
import * as L from './land.js';
import { KINDS } from './animals.js';
import { addPerson, most } from './people.js';
import { ERAS, GOODS, LAWS, TEMPERS, foes, inspire, mood, wanted } from './nations.js';
import { createPainter } from './draw.js';
import { CHALLENGES, DISCOVERIES, earned, livingWorld } from './content.js';

// group, tool, name, color, help, seconds between two uses while the button is held
const TOOLS = [
  ['animals', 'rabbit', 'Rabbits', '#c9a27a', 'Set rabbits free. Hold and drag for more', 0.09], ['animals', 'deer', 'Deer', '#a8693a', 'Deer eat grass and leaves, and hide from wolves in the forest', 0.16], ['animals', 'sheep', 'Sheep', '#f4f1ea', 'Sheep climb mountains, where wolves do not like to go. People can tame them', 0.16], ['animals', 'fox', 'Foxes', '#ff7a2e', 'Foxes hunt rabbits, and keep away from wolves', 0.22], ['animals', 'wolf', 'Wolves', '#8b8f9c', 'Wolves hunt in packs. Some of them stay with people and become dogs', 0.25], ['animals', 'bear', 'Bears', '#57422e', 'Bears eat berries and fish, and sleep when the world is white', 0.3], ['animals', 'fish', 'Fish', '#5cc8ff', 'Set fish free in the water. Bears and people catch them', 0.12], ['animals', 'bird', 'Birds', '#dfe4f0', 'Birds carry seeds, and new trees grow far away from the forest', 0.16], ['animals', 'clear', 'Catch', '#8d97c4', 'Take everybody inside the circle out of the world', 0.05],
  ['people', 'person', 'People', '#f0c8a0', 'Set people free. They look for good land and found a society of their own', 0.16], ['people', 'calm', 'Peace', '#7ee0a8', 'Calms the villages in the circle: wars end, and they like their neighbors more', 0.5], ['people', 'anger', 'Hate', '#ff5a5a', 'Makes the villages in the circle angry at all their neighbors', 0.5], ['people', 'idea', 'Inspire', '#ffd166', 'Gives the villages in the circle a good idea. They learn faster', 0.4],
  ['land', 'raise', 'Raise', '#8fce6a', 'Lifts the ground: out of the sea grows a beach, then a meadow, then a mountain', 0.04], ['land', 'sink', 'Sink', '#2f6fb8', 'Lowers the ground, down to the bottom of the sea', 0.04], ['land', 'meadow', 'Meadow', '#5b9a48', 'Make land where grass grows', 0], ['land', 'tree', 'Forest', '#2f7a3a', 'Plant trees on the meadow', 0.05], ['land', 'sand', 'Sand', '#dcc78c', 'Nothing grows on sand, but chips are made from it', 0], ['land', 'rock', 'Rock', '#8a8690', 'Make mountains. Some of them have ore inside', 0], ['land', 'ore', 'Ore', '#e2783e', 'Mountains with copper, tin, iron and coal', 0], ['land', 'water', 'Water', '#3f8fd0', 'Dig lakes and rivers, or flood the land', 0],
  ['forces', 'cloud', 'Rain', '#7fb4e8', 'Make a rain cloud. Hold it, and it gets darker and rains harder, but only there', 0.28], ['forces', 'bolt', 'Lightning', '#ffe66a', 'Strikes one place. Dry grass and trees catch fire', 0.3], ['forces', 'fire', 'Fire', '#ff6a2a', 'Set the ground on fire. Wet ground does not burn', 0.1], ['forces', 'quake', 'Earthquake', '#c08a5a', 'The ground breaks and houses fall. In the sea it starts a tsunami', 1.6], ['forces', 'meteor', 'Meteor', '#b06a4a', 'A rock from space', 0.9],
];
const GROUPS = [['animals', 'Animals'], ['people', 'People'], ['land', 'Land'], ['forces', 'Forces']], LANDS = new Set(['raise', 'sink', 'meadow', 'tree', 'sand', 'rock', 'ore', 'water']), BRUSH = new Set([...LANDS, 'clear', 'cloud', 'fire', 'calm', 'anger', 'idea']), HELP = (t) => TOOLS.find((x) => x[1] === t)[4];
const PLACES = [['world', 'Living world'], ['nature', 'World without people'], ['bare', 'Empty world'], ['island', 'Small island'], ['empty', 'Empty island']], NAMES = { rabbit: 'Rabbits', deer: 'Deer', sheep: 'Sheep', fox: 'Foxes', wolf: 'Wolves', dog: 'Dogs', bear: 'Bears', fish: 'Fish', bird: 'Birds' };
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let k = null, tool = 'rabbit', group = 'animals', size = 5, place = 'world', speed = 1, paused = false, owed = 0, run = {}, known = {}, added = { rabbits: 0 }, mouse = null, held = false, age = 0, next = 0, flashes = [], falling = [], shake = 0, chosen = null, labels = [], told = null; const painter = createPainter();

  lab = createLab(root, ctx, { key: 'elementa.ecology.v1', label: 'World', CHALLENGES, DISCOVERIES, css: '.lab-view canvas { cursor:crosshair; } .lab-bar { gap:4px; } .lab-bar .btn { padding-left:7px; padding-right:7px; } .lab-bar .sep { margin:2px 1px; } .lab-bar i.c { margin-right:5px; } .lab-foot { gap:6px 10px; flex-wrap:nowrap; } .lab-foot label { flex:1 1 90px; gap:6px; } .lab-foot .row { flex:none; flex-wrap:nowrap; gap:4px; } .lab-foot input[type=range] { flex:1 1 30px; width:30px; min-width:30px; } .lab-foot output { min-width:52px; } .lab-foot select { max-width:130px; } @media (max-width:1500px) { .lab-bar i.c { display:none; } } .lab-side canvas { height:110px; image-rendering:pixelated; } .lab-side canvas.fur { height:54px; } .eco-n { display:flex; align-items:center; gap:8px; width:100%; text-align:left; } .eco-n small { margin-left:auto; color:var(--c-muted); font-size:12px; } .lab-side .eco-k { grid-template-columns:repeat(2, auto 1fr); } .eco-bar { height:8px; background:#0a0f1e; border:var(--px) solid var(--c-line); } .eco-bar i { display:block; height:100%; background:var(--c-gold); }',
    open: (c) => { if (c) { const t = c.tools?.[0] || 'rabbit'; tool = t; group = TOOLS.find((x) => x[1] === t)[0]; if (t === 'cloud') size = 9; start(c.make()); } }, leave: () => { renderBar(); renderFoot(); },
    act: {
      tool: (t) => { tool = t; renderBar(); renderFoot(); lab.say(HELP(t)); }, group: (g) => { group = g; if (TOOLS.find((x) => x[1] === tool)[0] !== g) tool = TOOLS.find((x) => x[0] === g && allowed(x[1]))[1]; renderBar(); renderFoot(); lab.say(HELP(tool)); }, pause: () => { paused = !paused; renderFoot(); }, snow: () => { k.snow = !k.snow; touch(); renderFoot(); lab.say(k.snow ? 'The climate gets colder. Over 5 years the ground turns white.' : 'It gets warmer, and the snow slowly melts.'); },
      look: (v) => zoomAt(+v, [lab.W / 2, lab.H / 2]), again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(fresh())), nation: (id) => { chosen = +id; side(); },
    },
    slide: { speed: (v) => { speed = v; }, rain: (v) => { k.rain = v; known.rain = true; touch(); }, size: (v) => { size = v; } },
  });
  const touch = () => { known.hands = k.t; }, allowed = (t) => !lab?.challenge || (lab.challenge.tools || ['rabbit', 'fox', 'clear']).includes(t);
  const fresh = () => { const seed = 1 + Math.floor(Math.random() * 1e6); return place === 'world' ? livingWorld(seed, 4) : place === 'nature' ? livingWorld(seed, 0) : place === 'bare' ? M.createIsland({ seed, wild: true, big: true, rabbits: 0, foxes: 0 }) : place === 'empty' ? M.createIsland({ seed, rabbits: 0, foxes: 0 }) : M.createIsland({ seed }); };
  function start(island) { k = island; run = {}; known = { hands: null, start: M.shade(k), foxes: false, rain: false, people: k.people.length > 0 }; flashes = []; falling = []; shake = 0; added = { rabbits: 0 }; owed = 0; paused = false; chosen = null; told = k.news.at(-1); k.events.length = 0; cam = [k.W / 2, k.H / 2]; zoom = 1; renderBar(); renderFoot(); side(); lab.say(lab.challenge ? '' : 'Turn the mouse wheel to look closer, and drag with the right button to move around.'); }
  function renderBar() {
    const mine = TOOLS.filter((t) => allowed(t[1])), groups = GROUPS.filter(([g]) => mine.some((t) => t[0] === g));
    lab.bar(`${groups.length > 1 ? `${groups.map(([g, n]) => lab.button('group', g, n, group === g)).join('')}<span class="sep"></span>` : ''}${mine.filter((t) => t[0] === group).map(([, id, n, c, t]) => lab.button('tool', id, `<i class="c" style="background:${c}"></i>${n}`, tool === id, t)).join('')}`);
  }
  lab.listen(root, 'change', (e) => { if (e.target.matches('select')) { place = e.target.value; start(fresh()); } });
  function renderFoot() { lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.challenge?.rain ? '' : lab.button('snow', '', 'Snow', k.snow, 'Let the climate get colder')}${lab.button('look', 1.5, '+', undefined, 'Closer (mouse wheel)')}${lab.button('look', 0.67, '−', undefined, 'Farther away (mouse wheel)')}</div>${lab.slider('speed', 'Speed', 0.5, 12, 0.5, speed, (v) => `${v}×`)}${lab.challenge?.rain ? '' : lab.slider('rain', 'Rain', 0, 2, 0.05, k.rain, (v) => (v < 0.03 ? 'none' : v < 0.6 ? 'drought' : v < 1.35 ? 'normal' : 'heavy'))}${lab.slider('size', 'Brush', 2, 14, 1, size, (v) => `${v * 4} m`)}<div class="row">${lab.challenge ? '' : `<select class="btn small" aria-label="Place">${PLACES.map(([id, n]) => `<option value="${id}"${place === id ? ' selected' : ''}>${n}</option>`).join('')}</select>`}${lab.button('again', '', lab.challenge ? 'Start again' : 'New')}</div>`); }

  // ---------------------------------------------------------------- pointer
  let zoom = 1, cam = [64, 36], pan = null;      // cam: the tile in the middle of the picture
  const whole = () => Math.min(lab.W / k.W, lab.H / k.H), scale = () => whole() * zoom, hold = (c, size, span) => (span >= size ? size / 2 : Math.max(span / 2, Math.min(size - span / 2, c)));      // the world never leaves the picture
  const ox = () => lab.W / 2 - hold(cam[0], k.W, lab.W / scale()) * scale(), oy = () => lab.H / 2 - hold(cam[1], k.H, lab.H / scale()) * scale(), inBounds = () => [hold(cam[0], k.W, lab.W / scale()), hold(cam[1], k.H, lab.H / scale())];
  function zoomAt(f, p) { const a = [(p[0] - ox()) / scale(), (p[1] - oy()) / scale()]; zoom = Math.max(1, Math.min(4, zoom * f)); cam = [a[0] - (p[0] - lab.W / 2) / scale(), a[1] - (p[1] - lab.H / 2) / scale()]; cam = inBounds(); }
  const everybody = () => k.rabbits.length + k.foxes.length + k.people.length + k.animals.length;
  function use(now) {
    if (!mouse || now < next || !allowed(tool)) return; const [x, y] = mouse, limit = lab.challenge?.most, wait = TOOLS.find((t) => t[1] === tool)[5]; next = now + wait * 1000; if (!L.inside(k, Math.floor(x), Math.floor(y))) return;
    if (tool === 'clear') { const n = everybody(); L.clearAt(k, x, y, size); if (everybody() < n) { ctx.sfx.place(); touch(); } return; }
    if (tool === 'rabbit' && limit && added.rabbits >= limit.rabbits) { lab.say(limit.rabbits ? `Those were all ${limit.rabbits} rabbits.` : 'You cannot add rabbits in this challenge.', 'bad'); return; }
    if (LANDS.has(tool)) { const [a, b] = last || mouse, n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / (size * 0.5))); for (let q = 1; q <= n; q++) L.shape(k, a + (x - a) * q / n, b + (y - b) * q / n, size, tool); last = [x, y]; known.land ||= tool === 'raise'; touch(); return; }
    touch();
    if (tool === 'cloud') { const c = L.cloud(k, x, y, size + 2); if (c.power > 2.5 && Math.random() < 0.15) ctx.sfx.pour(); return; }
    if (tool === 'bolt') { L.lightning(k, x, y); flashes.push({ x, y, t: 0, seed: Math.random() * 99 }); ctx.sfx.boom(); return; }
    if (tool === 'fire') { L.setFire(k, x, y, size * 0.6); ctx.sfx.fizz(); return; }
    if (tool === 'meteor') { falling.push({ x, y, t: 0 }); ctx.sfx.fizz(); return; }
    if (tool === 'quake') { const sea = L.quake(k, x, y); known.quake = k.t; lab.say(sea ? 'An earthquake at sea. A tsunami runs toward the coasts.' : k.fell + k.stood ? `The ground breaks. ${k.fell} of ${k.fell + k.stood} buildings fall.` : 'The ground breaks.', 'bad'); return; }
    if (tool === 'calm' || tool === 'anger' || tool === 'idea') { const n = tool === 'idea' ? inspire(k, x, y, size) : mood(k, x, y, size, tool === 'calm' ? 1 : -1); painter.spark(x, y, TOOLS.find((t) => t[1] === tool)[3], 14, 40); if (n) { ctx.sfx.place(); side(); } else lab.say('There is no village in the circle.', 'bad'); return; }
    if (tool === 'person') { if (k.people.length >= most(k) - 10) { lab.say('The world is full of people.', 'bad'); return; } if (addPerson(k, x + (k.rnd() - 0.5) * 2, y + (k.rnd() - 0.5) * 2)) { known.people = true; ctx.sfx.place(); } else lab.say('People cannot stand on water.', 'bad'); return; }
    let some = false; for (let n = tool === 'rabbit' || tool === 'fish' || tool === 'bird' ? 3 : 1; n; n--) if (M.put(k, tool, x + (k.rnd() - 0.5) * 4, y + (k.rnd() - 0.5) * 4)) { some = true; if (tool === 'fox') known.foxes = true; else if (tool === 'rabbit') added.rabbits++; }
    if (some) ctx.sfx.place(); else if (KINDS[tool]) lab.say(tool === 'fish' ? 'Fish need water, and there may be enough of them already.' : 'They cannot live here, or there are enough of them already.', 'bad');
  }
  let last = null;
  const at = (e) => { const p = lab.pos(e); return [(p[0] - ox()) / scale(), (p[1] - oy()) / scale()]; };
  lab.listen(lab.canvas, 'wheel', (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), lab.pos(e)); mouse = at(e); }, { passive: false }); lab.listen(lab.canvas, 'contextmenu', (e) => e.preventDefault());
  lab.listen(lab.canvas, 'pointerdown', (e) => {
    if (e.button) { pan = { p: lab.pos(e), cam: inBounds() }; lab.canvas.setPointerCapture(e.pointerId); return; } const p = lab.pos(e), hit = labels.find((l) => Math.abs(p[0] - l.x) < l.w && Math.abs(p[1] - l.y) < 11); if (hit) { chosen = hit.id; ctx.sfx.click(); side(); return; }
    mouse = at(e); held = true; last = null; lab.canvas.setPointerCapture(e.pointerId); next = 0; use(performance.now());
  });
  lab.listen(lab.canvas, 'pointermove', (e) => { if (pan) { const p = lab.pos(e); cam = [pan.cam[0] - (p[0] - pan.p[0]) / scale(), pan.cam[1] - (p[1] - pan.p[1]) / scale()]; } mouse = at(e); });
  for (const t of ['pointerup', 'pointercancel']) lab.listen(lab.canvas, t, () => { held = false; pan = null; }); lab.listen(lab.canvas, 'pointerleave', () => { if (!held) mouse = null; });
  lab.listen(root, 'pointerdown', (e) => { const b = e.target.closest('[data-act=nation]'); if (b && +b.dataset.v !== chosen) { chosen = +b.dataset.v; side(); } });      // not on click: the list is renewed several times a second, and a click needs the same button twice
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- picture
  /** Lightning and meteors, drawn on top of the world. */
  function effects(P, hash, dt) {
    const Z = painter.Z;
    for (const e of flashes) { e.t += dt; if (e.t < 0.28 && !e.ring) { let x = e.x * Z + (hash(e.seed | 0) - 0.5) * 30, y = -4; const X = e.x * Z, Y = e.y * Z, n = 14; for (let q = 1; q <= n; q++) { const a = x + (X - x) * q / n + (hash((e.seed * 13 | 0) + q) - 0.5) * 14 * (1 - q / n), b = y + (Y - y) * q / n; const s = Math.max(1, Math.round(Math.hypot(a - x, b - y))); for (let w = 0; w <= s; w++) { P('#bcd4ff', x + (a - x) * w / s - 1, y + (b - y) * w / s, 3, 1); P('#ffffff', x + (a - x) * w / s, y + (b - y) * w / s, 1, 1); } x = a; y = b; } } } flashes = flashes.filter((e) => e.t < 0.5);
    for (const e of falling) { e.t += dt; const q = Math.min(1, e.t / 0.7), x = e.x * Z + (1 - q) * 120, y = e.y * Z - (1 - q) * 190; for (let n = 0; n < 16; n++) P(n < 5 ? '#fff3b0' : n < 10 ? '#ff9a2e' : '#9a4a2a', x + n * 2.4, y - n * 3.8, Math.ceil(5 - n / 4), Math.ceil(5 - n / 4)); P('#5a3a30', x - 2, y - 2, 6, 6); if (q === 1) { L.meteor(k, e.x, e.y); shake = 0.5; painter.spark(e.x, e.y, '#ffb43a', 24, 70); flashes.push({ x: e.x, y: e.y, t: 0.3, ring: true }); ctx.sfx.boom(); } } falling = falling.filter((e) => e.t < 0.7);
  }
  function draw(now, f, dt) {
    for (const e of k.events) { if (e.kind === 'quake') { shake = 1.3; painter.spark(e.x, e.y, '#8a6a4a', 26, 60); ctx.sfx.boom(); } else painter.spark(e.x, e.y, e.kind === 'war' ? '#ff5a5a' : '#ffd166', 20, 45); } k.events.length = 0;
    const { g, W, H } = lab, z = scale(); painter.draw(k, f, now, dt, { low: getQuality() === 'low', paused, brush: held && mouse && LANDS.has(tool) ? [...mouse, size] : null, over: (P, hash) => effects(P, hash, dt) }); g.fillStyle = '#123a68'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; shake = Math.max(0, shake - dt); const q = Math.min(1, shake) * 12; g.drawImage(painter.canvas, ox() + (Math.random() - 0.5) * q, oy() + (Math.random() - 0.5) * q, k.W * z, k.H * z);
    if (flashes.some((e) => e.t < 0.07 && !e.ring)) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, H); }
    labels = []; for (const v of [...k.villages].sort((a, b) => b.pop - a.pop)) { if (!v.pop) continue; const war = foes(k, v.nation).length, text = `${v.name} ${v.pop}${war ? ' ⚔' : ''}`, x = ox() + v.x * z, y = oy() + v.y * z - 6.5 * z, w = text.length * 3.6 + 6; if (labels.some((l) => Math.abs(l.x - x) < l.w + w && Math.abs(l.y - y) < 20)) continue; labels.push({ x, y, w, id: v.nation.id }); lab.text(text, x, y, { size: 12, color: v.nation.color }); }
    if (mouse) { const t = TOOLS.find((x) => x[1] === tool); g.strokeStyle = tool === 'clear' ? '#ffffff' : t[3]; g.lineWidth = 2; const r = (BRUSH.has(tool) ? (tool === 'cloud' ? size + 2 : tool === 'fire' ? size * 0.6 : size) : tool === 'meteor' ? 4 : tool === 'quake' ? 17 : 1.6) * z, flat = tool === 'cloud' ? 0.66 : 1; g.beginPath(); g.ellipse(ox() + mouse[0] * z, oy() + mouse[1] * z, r, r * flat, 0, 0, 7); g.stroke(); }
    lab.text(`Year ${(k.t / M.YEAR + 1).toFixed(0)}`, 14, H - 18, { align: 'left' });
  }
  const row = (a, b, cls = '') => `<dt>${a}</dt><dd${cls ? ` class="${cls}"` : ''}>${b}</dd>`, feeling = (p) => (p.war ? ['at war', 'bad'] : p.v > 70 ? ['friends', 'good'] : p.v > 25 ? ['friendly', 'good'] : p.v > -20 ? ['neutral', ''] : p.v > -55 ? ['tense', 'bad'] : ['hate', 'bad']);
  /** Everything about one society. */
  function society(n) {
    const up = ERAS[n.era + 1], goods = Object.keys(GOODS).filter((m) => n.stock[m] >= 1), miss = up ? wanted(n).filter((m) => m !== 'stone') : [], others = k.nations.filter((m) => m !== n).map((m) => [m, k.pacts[n.id < m.id ? `${n.id}-${m.id}` : `${m.id}-${n.id}`]]).filter((q) => q[1]);
    return `<section><h3>${n.name}</h3><dl>${row('Era', ERAS[n.era].name)}${row('Character', TEMPERS[n.temper].name)}${row('People', `${n.pop} in ${n.towns} ${n.towns === 1 ? 'village' : 'villages'}`)}${row('Soldiers', n.soldiers)}${row('Food', `${Math.round(n.food)}${n.food < n.pop * 0.4 ? ', hungry' : ''}`, n.food < n.pop * 0.4 ? 'bad' : '')}${row('Wars', `${n.won} won, ${n.lostWars} lost`)}${row('Trips to trade', n.traded)}</dl>
      <p>${ERAS[n.era].text}.</p>${up ? `<dl>${row('Next', up.name)}${row('Knowledge', `${Math.floor(n.know)} of ${up.know}`)}${Object.keys(up.need).map((m) => row(GOODS[m], `${Math.floor(n.stock[m] || 0)} of ${up.need[m]}`)).join('')}${miss.length ? row('Looking for', miss.map((m) => GOODS[m].toLowerCase()).join(', ')) : ''}</dl><div class="eco-bar"><i style="width:${Math.min(100, 100 * n.know / up.know).toFixed(0)}%"></i></div>` : ''}</section>
      ${goods.length ? `<section><h3>In the store</h3><dl class="eco-k">${goods.map((m) => row(GOODS[m], Math.floor(n.stock[m]))).join('')}</dl></section>` : ''}
      <section><h3>Laws</h3>${Object.keys(LAWS).map((l) => `<p>${LAWS[l][n.laws[l]]}.</p>`).join('')}</section>
      ${others.length ? `<section><h3>Neighbors</h3><dl>${others.map(([m, p]) => row(`<i class="c" style="background:${m.color}"></i>${m.name}`, `${feeling(p)[0]}${p.phone ? ', by radio' : ''}`, feeling(p)[1])).join('')}</dl></section>` : ''}`;
  }
  function side() {
    const x = mouse && Math.floor(mouse[0]), y = mouse && Math.floor(mouse[1]), i = mouse && L.inside(k, x, y) ? y * k.W + x : -1, wet = i >= 0 ? L.water(k, i) : 0, people = [...k.nations].filter((n) => n.pop).sort((a, b) => b.pop - a.pop), crowd = known.people || k.people.length, pick = people.find((n) => n.id === chosen) || people[0];
    const herds = { rabbit: k.rabbits.length, fox: k.foxes.length, ...(k.animals.length ? k.zoo : {}) }, B = L.BUILT, WORKS = { [B.field]: 'field', [B.house]: 'house', [B.fireplace]: 'village square', [B.smelter]: 'smelter', [B.tower]: 'watchtower', [B.mill]: 'mill', [B.factory]: 'factory', [B.plant]: 'power plant', [B.mast]: 'radio mast' };
    lab.side(`<section><h3>In this world</h3><canvas class="pop" width="140" height="55"></canvas><dl class="eco-k">${Object.keys(NAMES).filter((n) => herds[n] || n === 'rabbit' || n === 'fox').map((n) => row(`<i class="c" style="background:${{ rabbit: '#e9c9a0', dog: '#a8693a', bird: '#dfe4f0' }[n] || TOOLS.find((t) => t[1] === n)?.[3]}"></i>${NAMES[n]}`, herds[n] || 0)).join('')}${crowd ? row('<i class="c" style="background:#8fb4ff"></i>People', k.people.length) : ''}${row('<i class="c" style="background:#6fae52"></i>Grass', `${Math.round(100 * (k.log.at(-1)?.[2] ?? k.meadow * 0.7) / (k.meadow || 1))}%`)}${k.burning ? row('Burning', k.burning, 'bad') : ''}</dl></section>
      ${crowd ? `<section><h3>Societies</h3>${people.length ? people.slice(0, 8).map((n) => `<button class="btn small eco-n${n === pick ? ' active' : ''}" data-act="nation" data-v="${n.id}" aria-pressed="${n === pick}"><i class="c" style="background:${n.color};margin:0"></i>${n.name}<small>${ERAS[n.era].name}, ${n.pop}</small></button>`).join('') : '<p>Nobody has settled yet.</p>'}</section>` : ''}
      ${k.news.length ? `<section><h3>News</h3>${k.news.slice(-3).reverse().map((n) => `<p class="${n.mood}">Year ${Math.floor(n.t / M.YEAR) + 1}: ${n.text}</p>`).join('')}</section>` : ''}
      ${pick ? society(pick) : ''}
      ${i >= 0 ? `<section><h3>Under the pointer</h3><dl>${row('Ground', k.built[i] === B.field ? `field, ${Math.round(k.crop[i] * 100)}% ripe` : WORKS[k.built[i]] || (k.ore[i] ? `rock with ${GOODS[L.ORE[k.ore[i]]].toLowerCase()}` : k.tree[i] ? 'tree' : ['water', 'meadow', 'rock', 'sand'][k.land[i]]))}${k.land[i] ? row('Height', `${Math.round((k.high[i] - L.SEA) * 900)} m`) + row('Water', wet < 0.25 ? 'bone dry' : wet < 0.7 ? 'dry' : wet < 1.4 ? 'normal' : wet < 2.6 ? 'wet' : 'soaked') : row('Depth', `${Math.round((L.SEA - k.high[i]) * 900)} m`)}</dl></section>` : ''}
      ${k.rabbits.length && (!people.length || k.snow) ? `<section><h3>Fur of the rabbits</h3><canvas class="fur" width="140" height="27"></canvas><p>Average ${M.shade(k).toFixed(2)}, from 0 = dark to 1 = white. The mark shows the color of the ground: a rabbit close to it is hard to see.</p></section>` : ''}`);
    const c = root.querySelector('.pop'), q = c.getContext('2d'), L2 = k.log.slice(-420), top = Math.max(100, ...L2.map((v) => v[0])), ft = Math.max(20, ...L2.map((v) => v[1])) * 1.6; q.fillStyle = '#0a0f1e'; q.fillRect(0, 0, 140, 55); q.fillStyle = '#1d2947'; for (let y = 11; y < 55; y += 11) q.fillRect(0, y, 140, 1);
    for (const [i, color, m] of [[2, '#3f6b33', k.meadow * 1.15], [0, '#e9c9a0', top * 1.05], [1, '#ff7a2e', ft], [4, '#8fb4ff', Math.max(40, ...L2.map((v) => v[4])) * 1.3]]) { q.fillStyle = color; let last = null; for (let x = 0; x < 140; x++) { const v = L2[Math.floor(L2.length - 1 - (139 - x) * 3)]; if (!v || (i === 4 && !crowd)) continue; const y = 54 - Math.round(v[i] / m * 52); last ??= y; q.fillRect(x, Math.min(y, last), 1, Math.abs(y - last) + 1); last = y; } }
    if (!root.querySelector('.fur')) return; const fc = root.querySelector('.fur').getContext('2d'), bins = new Array(20).fill(0); for (const a of k.rabbits) bins[Math.min(19, (a.fur * 20) | 0)]++; const fm = Math.max(4, ...bins); fc.fillStyle = '#0a0f1e'; fc.fillRect(0, 0, 140, 27);
    bins.forEach((n, i) => { const v = 92 + (i + 0.5) / 20 * 160, h = Math.ceil(n / fm * 21); fc.fillStyle = `rgb(${v | 0},${(v * 0.9) | 0},${(v * 0.8) | 0})`; fc.fillRect(i * 7, 23 - h, 6, h); }); fc.fillStyle = '#ffd166'; fc.fillRect(Math.round(k.ground * 138), 23, 3, 4);
  }
  lab.loop((dt, now) => {
    if (held) use(now);
    if (!paused) { const from = performance.now(); for (owed = Math.min(14, owed + dt * 10 * speed); owed >= 1; owed--) { if (performance.now() - from > 11) { owed = Math.min(owed, 1); break; }      // a slow computer gets a slower world, not a stuttering one
      M.tick(k); if (lab.challenge && !lab.over && k.t % 10 === 0) { const r = lab.challenge.check(k, run); if (r === 'won') lab.won(); else if (r) lab.lost(r); } } if (k.foxes.length > 2) known.foxes ||= known.hands != null; }
    draw(now, paused ? 1 : Math.min(1, owed), dt); if (++age % 15) return; if (k.news.length && k.news.at(-1) !== told) { told = k.news.at(-1); if (k.t - told.t < 100) lab.say(told.text, told.mood); } side(); if (age % 60 === 0) for (const d of earned(k, known)) lab.discover(d);
  });
  leave = () => { kept = lab.challenge ? kept : k; };
  if (params.challenge) lab.openChallenge(params.challenge); else start(kept || fresh());
}
export default { id: 'ecology', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
