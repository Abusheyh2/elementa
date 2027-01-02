// Sandbox screen: a 2D powder world. This file is the interface; the world itself runs in sim.worker.js.
// Route: chem/sandbox. params: { symbol } puts an element in hand, { scene } opens a scene or challenge.
import { buildMaterials, GROUPS, SPECIALS, KIND, AMBIENT } from './materials.js';
import { describeEvent } from './discoveries.js';
import { guideFor, partners, between, byRef } from './guide.js';
import { SCENES } from './scenes.js';
import { CHALLENGES } from './challenges.js';
import { createPeriodicTable } from '../../ui/periodicTable.js';
import { getQuality, onQuality } from '../../ui/quality.js';
import { CSS } from './style.js';
import { nextFrame, cancelFrame } from '../../ui/frames.js';
import { esc } from '../../ui/overlay.js';

const W = 400, H = 224, KEY = 'elementa.sandbox.v1';
const TOOLS = [
  ['place', 'Draw', 'B', 'Draw with the material of the button you press'], ['line', 'Line', 'L', 'Draw a straight line'], ['fill', 'Fill', 'F', 'Fill an empty space. In the open it fills up to the height where you click'],
  ['erase', 'Erase', 'E', 'Remove dots'], ['wind', 'Wind', 'W', 'Drag to blow the air along'], ['oxygen', 'Add oxygen', 'O', 'Blow pure oxygen into the air. Its share goes up, and so does the pressure'], ['drag', 'Grab', 'D', 'Drag loose dots around'], ['mix', 'Mix', 'M', 'Stir dots together'],
  ['heat', 'Heat', 'H', '25 degrees warmer every second. With Shift 75'], ['cool', 'Cool', 'C', 'Cool things down. With Shift everything freezes at once, to -270 °C'], ['incinerate', 'Incinerate', 'I', 'A million degrees at a time. Keep your distance'], ['spark', 'Spark', 'S', 'Send current into metal, or set off explosives'],
];
const MAX_SIZE = 80, SPEEDS = [[0.25, '¼×'], [0.5, '½×'], [1, '1×'], [2, '2×']], VIEWS = [['normal', 'Normal'], ['heat', 'Heat'], ['air', 'Air']];
const SFX_GAP = { boom: 300, fizz: 240, blip: 260, place: 110 };
const C = (k) => `${Math.round(k - 273.15).toLocaleString('en-US')} °C`;
const STATE = { [KIND.SOLID]: 'Solid', [KIND.CHUNK]: 'Solid', [KIND.POWDER]: 'Powder', [KIND.LIQUID]: 'Liquid', [KIND.GAS]: 'Gas', [KIND.FIRE]: 'Flame' };

let stop = null, kept = null;      // kept: the world the player left, until they come back

function mount(root, ctx, params = {}) {
  const M = buildMaterials(ctx.ELEMENTS);
  const offs = [], on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };
  const store = { done: [], recent: [], slots: [null, null, null], ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })() };
  const saveSoon = () => { clearTimeout(saving); saving = setTimeout(persist, 400); }; let saving = 0;      // saved worlds are big: not on every step of the slider
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch (_) { return false; } };

  // A "hand" is what a mouse button draws with: a material, sometimes at a special temperature.
  const hand = (id, temp) => ({ id, temp });
  const slots = { a: hand(M.id('sand')), b: hand(M.id('water')) };
  let active = 'a', tool = 'place', size = Math.max(1, Math.min(MAX_SIZE, store.size | 0 || 5)), view = 'normal', speed = 1, paused = false, boost = false, shift = false, dir = 0, group = 'powder', query = '', shown = null, pop = null, challenge = null, result = null;
  let stroke = null, pointer = null, dead = false, waiting = false, oneStep = false, last = 0, raf = 0, sideKey = '';
  if (params.symbol && M.elId(params.symbol) && ctx.state.isUnlocked(params.symbol)) slots.a = hand(M.elId(params.symbol));

  const style = document.createElement('style'); style.textContent = CSS; root.appendChild(style);
  const wrap = document.createElement('div'); wrap.className = 'pw';
  wrap.innerHTML = `<div class="panel pw-pick"><div class="pw-tabs"></div><div class="pw-menu"></div><div class="pw-tiles"></div></div>
    <div class="pw-world"><canvas class="dots" width="${W}" height="${H}"></canvas><canvas class="top" width="${W}" height="${H}" tabindex="0" aria-label="Powder world"></canvas><div class="pw-stats"></div><div class="pw-note" role="status"></div></div>
    <div class="panel pw-side"></div><div class="panel pw-tools"></div><div class="panel pw-pt" hidden></div>`;
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s), tabs = $('.pw-tabs'), tiles = $('.pw-tiles'), world = $('.pw-world'), top = $('.top'), side = $('.pw-side'), bar = $('.pw-tools'), ptBox = $('.pw-pt'), menu = $('.pw-menu'), note = $('.pw-note'), statBox = $('.pw-stats');
  const dots = $('.dots'), tg = top.getContext('2d');
  tabs.innerHTML = `<input type="search" placeholder="Search materials" aria-label="Search materials (/)"><span style="display:contents"></span>`;
  const search = tabs.querySelector('input'), tabBox = tabs.querySelector('span');

  // ---------------------------------------------------------------- worker
  const worker = new Worker(new URL('./sim.worker.js', import.meta.url), { type: 'module' });
  const tell = (type, o = {}) => worker.postMessage({ type, ...o });
  let probe = null, probedAt = 0, stats = null, whole = null, can = [0, 0];
  const failed = (why) => { console.error('Sandbox worker:', why); note.innerHTML = '<div class="pw-goal lost">The sandbox stopped working. Reload the page to start it again.</div>'; };
  worker.onerror = (e) => failed(e.message || e);
  worker.onmessage = ({ data: d }) => {
    if (dead) return;
    if (d.type === 'frame') {
      waiting = false; probe = d.probe; stats = d.stats; whole = d.all || whole; if (can[0] !== d.can[0] || can[1] !== d.can[1]) { can = d.can; renderBar(); }
      if (d.events.length) events(d.events);
      const now = performance.now(); if (now - probedAt > 120) { probedAt = now; renderProbe(); }      // new text makes the browser lay out the page again: not on every frame
    } else if (d.type === 'pixels') dots.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.pixels), W, H), 0, 0);
    else if (d.type === 'ready') wrap.dataset.drawnBy = d.gpu ? 'gpu' : 'cpu'; else if (d.type === 'failed') failed(d.why);
    else if (d.type === 'filled') { if (d.n) { ctx.sfx.place(); } else ctx.toast('Click on an empty place to fill it'); }
    else if (d.type === 'saved') { store.slots[d.slot] = { json: d.json, dots: d.dots, when: new Date().toLocaleDateString() }; if (persist()) ctx.toast('World saved'); else { store.slots[d.slot] = null; ctx.toast('No room left in this browser to save'); } renderPop(); }
    else if (d.type === 'loaded') ctx.toast(d.ok ? 'World loaded' : 'This save could not be opened');
    else if (d.type === 'left') ACT.leave();
    else if (d.type === 'challenge') { result = d; if (d.won) { ctx.sfx.unlock(); if (!store.done.includes(d.id)) { store.done.push(d.id); persist(); } } else ctx.sfx.miss(); renderNote(); }
  };
  const canvas = dots.transferControlToOffscreen?.();      // the worker draws straight into the page
  Promise.resolve(kept).then((world) => worker.postMessage({ type: 'init', elements: ctx.ELEMENTS, scene: 'starter', world, canvas, anyGpu: new URLSearchParams(location.search).has('anygpu') }, canvas ? [canvas] : []));

  on(window, 'storage', (e) => { if (e.key === KEY && e.newValue) { Object.assign(store, JSON.parse(e.newValue)); if (pop) renderPop(); } });      // another tab saved

  const heard = {};
  const play = (n) => { const t = performance.now(); if (t - (heard[n] || 0) < (SFX_GAP[n] || 200)) return; heard[n] = t; ctx.sfx[n]?.(); };
  const cards = []; let lastCard = -9999;
  function events(list) {
    for (const [code, arg] of list) {
      if (code === 'sfx') { play(arg); continue; }
      const c = describeEvent(code, arg, ctx);
      if (c && !ctx.state.hasDiscovery(c.id) && cards.length < 6 && !cards.some((x) => x.id === c.id) && hands > 0) cards.push(c);   // earned only after the player did something
    }
  }
  const touch = matchMedia('(pointer: coarse)').matches;
  let hands = 0;      // strokes made in this world
  function showCards(now) { if (!cards.length || now - lastCard < 1800) return; const c = cards.shift(); lastCard = now; if (ctx.state.discover(c.id)) { ctx.showDiscovery(c); play(c.sound || 'place'); if (c.id.startsWith('sbx-condense-')) { level(); renderPicker(); } } }      // a new liquid to draw with

  // ---------------------------------------------------------------- picker
  const nameOf = (h) => (h.temp ? SPECIALS.find((s) => M.elId(s[1]) === h.id && s[2] === h.temp)?.[0] : null) || M.defs[h.id].name;
  const colorOf = (h) => (h.temp ? SPECIALS.find((s) => M.elId(s[1]) === h.id)?.[4] : null) || M.defs[h.id].color;
  const same = (a, b) => a.id === b.id && (a.temp || 0) === (b.temp || 0);
  const tile = (h) => `<button class="btn pw-tile${same(h, slots.a) ? ' a' : ''}${same(h, slots.b) ? ' b' : ''}" data-mat="${h.id}" data-temp="${h.temp || ''}"><i style="background:${esc(colorOf(h))}"></i>${esc(nameOf(h))}</button>`;
  function renderPicker() {
    tabBox.innerHTML = `${GROUPS.map(([k, n]) => `<button class="btn small${!query && group === k ? ' active' : ''}" data-group="${k}" aria-pressed="${!query && group === k}">${n}</button>`).join('')}
      <button class="btn small${ptBox.hidden ? '' : ' active'}" data-act="table" aria-expanded="${!ptBox.hidden}">Elements ▾</button>${store.recent.length ? `<button class="btn small${!query && group === 'recent' ? ' active' : ''}" data-group="recent">Recent</button>` : ''}`;
    const made = (s) => M.elId(s[1]) && ctx.state.hasDiscovery(`sbx-condense-${s[1]}`); let list;
    if (query) {
      const q = query.toLowerCase(), hit = (n) => n.toLowerCase().includes(q);
      list = M.defs.filter((d) => d && !d.element && d.g && hit(d.name)).map((d) => hand(d.id));
      list.push(...SPECIALS.filter((s) => hit(s[0]) && made(s)).map((s) => hand(M.elId(s[1]), s[2])), ...ctx.ELEMENTS.filter((e) => ctx.state.isUnlocked(e.symbol) && (hit(e.name) || e.symbol.toLowerCase() === q)).map((e) => hand(M.elId(e.symbol))));
      const locked = ctx.ELEMENTS.filter((e) => !ctx.state.isUnlocked(e.symbol) && (hit(e.name) || e.symbol.toLowerCase() === q)).slice(0, 4);
      tiles.innerHTML = list.slice(0, 40).map(tile).join('') + locked.map((e) => `<button class="btn pw-tile" data-locked="${e.symbol}" style="color:var(--c-muted)">${esc(e.name)} (locked)</button>`).join('') || '<span class="muted">Nothing with that name.</span>';
      return;
    }
    if (group === 'recent') list = store.recent.map(([k, t]) => hand(byRef(M, k)?.id, t)).filter((h) => h.id);
    else list = [...M.inGroup(group).filter((d) => !d.element || ctx.state.isUnlocked(d.sym)).map((d) => hand(d.id)), ...SPECIALS.filter((s) => s[3] === group && made(s)).map((s) => hand(M.elId(s[1]), s[2]))];
    tiles.innerHTML = list.map(tile).join('');
  }
  /** All groups get the height of the fullest one, so that the world does not move when the group changes. */
  function level() {
    if (query) return;
    const was = group; let most = 0; tiles.style.minHeight = '';
    for (const [g] of GROUPS) { group = g; renderPicker(); most = Math.max(most, tiles.offsetHeight); }
    group = was; renderPicker(); tiles.style.minHeight = `${most}px`;
  }
  function take(h, slot = active) {
    slots[slot] = h; const d = M.defs[h.id], key = d.element ? `@${d.sym}` : d.key;
    store.recent = [[key, h.temp], ...store.recent.filter(([k, t]) => k !== key || t !== h.temp)].slice(0, 12); persist();
    if (!['place', 'line', 'fill'].includes(tool)) setTool('place');
    shown = null; ctx.sfx.blip(520); renderPicker(); renderSide();
  }
  let table = null;
  function toggleTable(openIt = ptBox.hidden) {
    ptBox.hidden = !openIt;
    if (openIt && !table) { ptBox.innerHTML = '<p class="muted" style="margin:0 0 8px;font-size:14px">Pick an element. Locked ones open the periodic table, where you can unlock them.</p>'; table = createPeriodicTable(ctx, { compact: true, onSelect: (s) => { if (ctx.state.isUnlocked(s)) { take(hand(M.elId(s))); toggleTable(false); } else ctx.go('chem/elements', { symbol: s }); } }); ptBox.appendChild(table.el); }
    if (openIt) { const r = wrap.querySelector('[data-act="table"]')?.getBoundingClientRect(), w = wrap.getBoundingClientRect(); if (r) ptBox.style.top = `${r.bottom - w.top + 6}px`; }
    renderPicker();
  }

  // ---------------------------------------------------------------- side panel
  function renderSide() {
    const a = M.defs[slots.a.id], b = M.defs[slots.b.id], h = shown || slots[active], d = M.defs[h.id], t = h.temp || M.placeT[h.id], k = M.kindOf(h.id, t), gd = guideFor(d), mix = a !== b && between(a, b), list = partners(M, d).slice(0, 9);
    const key = [slots.a.id, slots.a.temp, slots.b.id, slots.b.temp, active, h.id, h.temp, dir, ctx.state.unlocked().length].join(); if (key === sideKey) return; sideKey = key;
    const slot = (s, label) => `<button class="btn pw-slot ${s}${active === s ? ' sel' : ''}" data-slot="${s}" aria-pressed="${active === s}"><small><i style="background:${esc(colorOf(slots[s]))}"></i>${label}</small><span${/\S{12}/.test(nameOf(slots[s])) ? ' class="long"' : ''}>${esc(nameOf(slots[s]))}</span></button>`;
    const rows = [['State', STATE[k]], ['Density', k === KIND.GAS || k === KIND.FIRE ? null : `${M.densityAt(h.id, t, k).toFixed(2)} g/cm³`], ['Placed at', Math.abs(t - AMBIENT) > 3 ? C(t) : null],
      ...(d.element ? [['Melts', M.meltK[d.id] ? C(M.meltK[d.id]) : null], ['Boils', M.boilK[d.id] ? C(M.boilK[d.id]) : null]] : [['Catches fire', M.burn[d.id] ? C(M.burn[d.id].at) : null]]), ['Conducts heat', M.k[d.id] ? `${+M.k[d.id].toPrecision(2)} W/(m·K)` : null], ['Conducts current', M.elec[d.id] ? 'Yes' : null]].filter((r) => r[1]);
    side.innerHTML = `<div class="pw-slots">${slot('a', touch ? 'Material 1' : 'Left button')}<button class="btn small" data-act="swap" title="Swap (X)">⇄</button>${slot('b', touch ? 'Material 2' : 'Right button')}</div>
      ${mix ? `<div class="pw-mixes">${esc(a.name)} + ${esc(b.name.toLowerCase())}: ${esc(mix)}.</div>` : ''}
      ${d.key === 'fan' ? `<div class="pw-dirs">Blows ${['→', '↓', '←', '↑'].map((s, i) => `<button class="btn small${dir === i ? ' active' : ''}" data-dir="${i}" aria-label="${['right', 'down', 'left', 'up'][i]}">${s}</button>`).join('')}</div>` : ''}
      <h3>${esc(nameOf(h))}</h3><p>${esc(gd.text)}</p><dl>${rows.map(([n, v]) => `<dt>${n}</dt><dd>${v}</dd>`).join('')}</dl>
      ${list.length ? `<h3>Try it with</h3><ul>${list.map(([ref, text]) => { const o = byRef(M, ref), open = !o.element || ctx.state.isUnlocked(o.sym); return `<li><button class="btn" ${open ? `data-with="${o.id}"` : `data-locked="${o.sym}"`}${open ? '' : ' style="color:var(--c-muted)"'}>${esc(o.name)}</button><span>${esc(text)}${open ? '' : ' (locked)'}</span></li>`; }).join('')}</ul>` : ''}`;
  }
  /** Measurements beside the world. Rows are always there (a dash when empty), so nothing jumps around. */
  function renderProbe() {
    const on = probe && pointer, air = on && !probe.m, row = (n, v, cls = '') => `<span class="r"><i>${n}</i><b class="${cls}">${v ?? '–'}</b></span>`;
    const s = `<div class="pw-probe"><h3>${on ? esc(M.nameAt(probe.m, probe.t)) : touch ? 'Touch the world' : 'Point at the world'}</h3>${row('Temp', on ? C(probe.t) : null)}${row('Pressure', air ? `${Math.max(0, probe.atm).toFixed(2)} atm` : null, air ? (probe.high > 0.3 ? 'hi' : probe.high < -0.3 ? 'lo' : '') : '')}${row('Oxygen', air ? `${Math.round(probe.o * 100)}%` : null)}</div>
      <div class="pw-air" title="The world is sealed: the air keeps all the heat it gets"><h3>All the air</h3>${row('Temp', whole ? C(whole.T) : null)}${row('Pressure', whole ? `${whole.atm.toFixed(2)} atm` : null)}${row('Oxygen', whole ? `${(whole.oxygen * 100).toFixed(1)}%` : null)}</div>
      <small>${stats ? `${stats.dots.toLocaleString('en-US')} dots<br>${stats.ms.toFixed(1)} ms per step` : ''}</small>`;
    if (statBox._s !== s) { statBox.innerHTML = s; statBox._s = s; }
  }

  // ---------------------------------------------------------------- tool bar, scenes, notes
  function renderBar() {
    const btn = (attr, v, label, on, title) => `<button class="btn small${on ? ' active' : ''}" data-${attr}="${v}" aria-pressed="${!!on}"${title ? ` title="${esc(title)}"` : ''}>${label}</button>`;
    bar.innerHTML = `<div class="g">${TOOLS.map(([id, n, k, t]) => btn('tool', id, n, tool === id, `${t} (${k})`)).join('')}</div>
      <div class="g"><span class="lb">Size</span>${btn('act', 'smaller', '−', false, 'Smaller ([ or mouse wheel)')}<input type="range" class="pw-size" min="1" max="${MAX_SIZE}" value="${size}" aria-label="Brush size">${btn('act', 'bigger', '+', false, 'Bigger (] or mouse wheel)')}<output>${size}</output></div>
      <div class="g"><button class="btn small pw-boost${boost || shift ? ' active' : ''}" data-act="boost" aria-pressed="${boost}" title="Make every tool stronger (hold Shift)">Boost</button></div>
      <div class="g"><span class="lb">View</span>${VIEWS.map(([id, n], i) => btn('view', id, n, view === id, `${n} view (${i + 1})`)).join('')}</div>
      <div class="g">${btn('act', 'pause', paused ? 'Play' : 'Pause', paused, 'Pause (space)')}${paused ? btn('act', 'step', 'Step', false, 'One step (.)') : ''}${SPEEDS.map(([v, n]) => btn('speed', v, n, speed === v)).join('')}</div>
      <span class="grow"></span><div class="g"><button class="btn small" data-act="undo" title="Undo (Ctrl+Z)"${can[0] ? '' : ' disabled'}>Undo</button><button class="btn small" data-act="redo" title="Redo (Ctrl+Y)"${can[1] ? '' : ' disabled'}>Redo</button>${btn('act', 'fresh', 'Fresh air', false, 'Replace the air: 25 °C, 1 atm, 21% oxygen')}${btn('act', 'clear', 'Clear')}</div>
`;
    menu.innerHTML = `<button class="btn small primary" data-pop="challenges" aria-expanded="${pop === 'challenges'}">Challenges ▾</button>${btn('pop', 'scenes', 'Scenes ▾', pop === 'scenes')}${btn('pop', 'saves', 'Saves ▾', pop === 'saves')}<div class="panel pw-pop" hidden></div>`;
    renderPop();
  }
  function renderPop() {
    const el = menu.querySelector('.pw-pop'); el.hidden = !pop; if (!pop) return;
    el.innerHTML = pop === 'scenes' ? `<h3>Scenes</h3>${SCENES.map(([id, n, t]) => `<button class="btn" data-scene="${id}">${n}<small>${t}</small></button>`).join('')}`
      : pop === 'challenges' ? `<h3>Challenges</h3>${CHALLENGES.map((c) => `<button class="btn" data-scene="${c.id}">${c.title}${store.done.includes(c.id) ? ' ✓' : ''}<small>${c.goal}</small></button>`).join('')}`
      : `<h3>Saved worlds</h3>${store.slots.map((s, i) => `<div class="row"><span>${i + 1}. ${s ? `${s.dots.toLocaleString('en-US')} dots, ${esc(s.when)}` : 'empty'}</span><button class="btn small" data-save="${i}">${s ? 'Overwrite' : 'Save here'}</button>${s ? `<button class="btn small" data-load="${i}">Open</button>` : ''}</div>`).join('')}`;
  }
  function renderNote() {
    if (!challenge) { note.innerHTML = ''; return; }
    const r = result, next = CHALLENGES.find((c) => !store.done.includes(c.id) && c.id !== challenge.id);
    note.innerHTML = `<div class="pw-goal${r ? (r.won ? ' won' : ' lost') : ''}"><b>${esc(r ? (r.won ? 'Solved' : 'Not this way') : challenge.title)}</b><br>${esc(r ? r.text : challenge.goal)}<div class="row">
      ${r?.won ? (next ? `<button class="btn small primary" data-scene="${next.id}">Next: ${esc(next.title)}</button>` : '') : `<button class="btn small" data-scene="${challenge.id}">Start again</button>${r ? '' : '<button class="btn small" data-act="hint">Hint</button>'}`}<button class="btn small" data-act="leave">${r?.won ? 'Keep playing' : 'Leave'}</button></div></div>`;
  }
  function openScene(id) { challenge = CHALLENGES.find((c) => c.id === id) || null; result = null; pop = null; hands = 0; cards.length = 0; paused = false; tell('scene', { name: id }); renderBar(); renderNote(); }
  const strong = () => boost || shift;
  function showBoost() { const b = bar.querySelector('.pw-boost'); b.classList.toggle('active', strong()); b.setAttribute('aria-pressed', boost); drawTop(); }
  function setShift(on) { if (shift !== on) { shift = on; showBoost(); } }
  /** One step smaller or bigger; big brushes take big steps. */
  const resize = (d) => { const at = d < 0 ? size - 1 : size, step = at < 20 ? 1 : at < 40 ? 2 : 4; setSize(size + d * step); };
  /** Brush size in dots, 1 to MAX_SIZE. Only the slider and its number change, so the slider can be dragged. */
  function setSize(n) { size = store.size = Math.max(1, Math.min(MAX_SIZE, n)); saveSoon(); const s = bar.querySelector('.pw-size'); if (s) { s.value = size; s.parentNode.querySelector('output').textContent = size; } drawTop(); }
  function setTool(t) { tool = t; renderBar(); drawTop(); }

  const ACT = {
    table: () => toggleTable(), swap: () => { [slots.a, slots.b] = [slots.b, slots.a]; renderPicker(); renderSide(); },
    smaller: () => resize(-1), bigger: () => resize(1), boost: () => { boost = !boost; showBoost(); },
    pause: () => { paused = !paused; renderBar(); }, step: () => { paused = true; oneStep = true; }, undo: () => tell('undo'), redo: () => tell('redo'),
    fresh: () => { tell('fresh'); ctx.toast('Fresh air let in'); }, clear: () => { challenge = null; renderNote(); tell('clear'); }, leave: () => { challenge = result = null; renderNote(); }, hint: () => ctx.toast(challenge.hint, 6000),
  };
  on(wrap, 'click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) { if (pop && !e.target.closest('.pw-pop')) { pop = null; renderPop(); } return; }
    const d = b.dataset, attr = Object.keys(d)[0], val = d[attr];
    if (d.mat) { take(hand(+d.mat, +d.temp || undefined)); } else ctx.sfx.click();
    if (d.group) { group = d.group; query = search.value = ''; renderPicker(); } else if (d.tool) setTool(d.tool); else if (d.view) { view = d.view; renderBar(); } else if (d.speed) { speed = +d.speed; renderBar(); }
    else if (d.slot) { active = d.slot; shown = null; renderSide(); } else if (d.with) take(hand(+d.with), active === 'a' ? 'b' : 'a'); else if (d.locked) ctx.go('chem/elements', { symbol: d.locked });
    else if (d.dir) { dir = +d.dir; renderSide(); } else if (d.pop) { pop = pop === d.pop ? null : d.pop; renderBar(); } else if (d.scene) openScene(d.scene);
    else if (d.save) tell('save', { slot: +d.save }); else if (d.load) { challenge = null; pop = null; renderBar(); renderNote(); tell('load', { json: store.slots[+d.load].json }); } else if (d.act) ACT[d.act]();
    if (attr && !b.isConnected) wrap.querySelector(`[data-${attr}="${val}"]`)?.focus({ preventScroll: true });
  });
  on(tiles, 'contextmenu', (e) => { const b = e.target.closest('[data-mat]'); e.preventDefault(); if (b) take(hand(+b.dataset.mat, +b.dataset.temp || undefined), 'b'); });
  on(tiles, 'pointerover', (e) => { const b = e.target.closest('[data-mat]'); if (e.pointerType === 'mouse' && b) { shown = hand(+b.dataset.mat, +b.dataset.temp || undefined); renderSide(); } });
  on(tiles, 'pointerleave', () => { if (shown) { shown = null; renderSide(); } });
  on(search, 'input', () => { query = search.value.trim(); renderPicker(); });
  on(search, 'keydown', (e) => { if (e.key === 'Enter') tiles.querySelector('[data-mat]')?.click(); else if (e.key === 'Escape') { query = search.value = ''; renderPicker(); top.focus(); } e.stopPropagation(); });

  // ---------------------------------------------------------------- drawing in the world
  const at = (e) => { const r = top.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const radius = () => (size - 1) / 2;
  function drawTop() {
    tg.clearRect(0, 0, W, H); if (!pointer) return;
    const [x, y] = pointer.map(Math.floor), n = tool === 'fill' ? 1 : size, lo = (n - 1) >> 1, s = stroke?.slot || active;      // the square that the brush covers, see square() in sim.js
    if (tool === 'line' && stroke) { const dx = x - stroke.x0, dy = y - stroke.y0, k = Math.max(1, Math.abs(dx), Math.abs(dy)); tg.fillStyle = colorOf(slots[s]); tg.globalAlpha = 0.6; for (let q = 0; q <= k; q++) { const a = Math.round(stroke.x0 + dx * q / k) - lo, b = Math.round(stroke.y0 + dy * q / k) - lo; tg.clearRect(a, b, n, n); tg.fillRect(a, b, n, n); } tg.globalAlpha = 1; }
    tg.fillStyle = tool === 'erase' ? '#ff5c5c' : tool === 'incinerate' ? '#ff4a1f' : tool === 'heat' ? '#ff8a5c' : tool === 'cool' || tool === 'wind' || tool === 'oxygen' ? '#7fd0ff' : tool === 'spark' ? '#fff2a0' : '#ffffff';
    const a = x - lo - 1, b = y - lo - 1; tg.fillRect(a, b, n + 2, 1); tg.fillRect(a, b + n + 1, n + 2, 1); tg.fillRect(a, b, 1, n + 2); tg.fillRect(a + n + 1, b, 1, n + 2);      // a frame just outside it
    if (strong()) for (const [u, v] of [[a - 1, b - 1], [a + n, b - 1], [a - 1, b + n], [a + n, b + n]]) tg.fillRect(u, v, 3, 3);      // boosted: heavy corners
  }
  const opts = (slot, dx = 0, dy = 0) => { const h = slots[slot]; return { mat: h.id, temp: h.temp, dir: M.defs[h.id].key === 'fan' ? dir : 0, dx, dy, strong: strong() }; };
  function send(x0, y0, x1, y1, seconds = 1 / 60) { tell('stroke', { tool: tool === 'line' ? 'place' : tool, x0, y0, x1, y1, r: radius(), o: { ...opts(stroke.slot, x1 - x0, y1 - y0), seconds } }); if (tool === 'place') play('place'); else if (tool === 'spark') play('blip'); else if (tool === 'incinerate') play('fizz'); }
  on(top, 'pointerdown', (e) => {
    if (e.button === 1) { e.preventDefault(); if (probe?.m) take(hand(probe.m)); return; }
    e.preventDefault(); top.focus({ preventScroll: true }); top.setPointerCapture(e.pointerId); pointer = at(e); if (!ptBox.hidden) toggleTable(false); if (pop) { pop = null; renderPop(); }
    const slot = e.button === 2 ? 'b' : e.pointerType === 'mouse' ? 'a' : active, [x, y] = pointer;
    tell('begin'); hands++; stroke = { slot, x0: Math.floor(x), y0: Math.floor(y), x, y, id: e.pointerId };
    if (tool === 'fill') { const h = slots[slot]; tell('fill', { x: Math.floor(x), y: Math.floor(y), mat: h.id, temp: h.temp }); stroke = null; } else if (tool !== 'line') send(x, y, x, y);
    drawTop();
  });
  on(top, 'pointermove', (e) => { pointer = at(e); if (e.pointerType === 'mouse') setShift(e.shiftKey); if (stroke && stroke.id === e.pointerId && tool !== 'line' && tool !== 'heat') { send(stroke.x, stroke.y, pointer[0], pointer[1]); [stroke.x, stroke.y] = pointer; stroke.moved = performance.now(); } drawTop(); });
  const end = (e) => { if (!stroke || e.pointerId !== stroke.id) return; if (tool === 'line' && e.type === 'pointerup') { send(stroke.x0, stroke.y0, pointer[0], pointer[1]); ctx.sfx.place(); } stroke = null; if (e.pointerType !== 'mouse') pointer = null; drawTop(); };
  on(top, 'pointerup', end); on(top, 'pointercancel', end); on(top, 'pointerleave', () => { if (!stroke) { pointer = null; drawTop(); renderProbe(); } });
  on(top, 'contextmenu', (e) => e.preventDefault());
  let rolled = 0;
  on(top, 'wheel', (e) => { e.preventDefault(); const d = e.deltaY || e.deltaX;      // with Shift some browsers scroll sideways
    rolled += e.deltaMode ? d * 40 : d; if (Math.abs(rolled) < 50) return; resize(-Math.sign(rolled)); rolled = 0; }, { passive: false });
  on(bar, 'input', (e) => { if (e.target.matches('.pw-size')) setSize(+e.target.value); });
  on(bar, 'pointerup', (e) => { if (e.target.matches('.pw-size')) e.target.blur(); });       // give the keys back to the world
  on(window, 'keydown', (e) => { if (e.key === 'Shift' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) setShift(true); });
  on(window, 'keyup', (e) => { if (e.key === 'Shift') setShift(false); }); on(window, 'blur', () => setShift(false));
  on(window, 'keydown', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); ACT[e.shiftKey ? 'redo' : 'undo'](); } else if (k === 'y') { e.preventDefault(); ACT.redo(); } return; }
    const t = TOOLS.find((x) => x[2].toLowerCase() === k);
    if (t) setTool(t[0]); else if (k === 'x') ACT.swap(); else if (k === '[') ACT.smaller(); else if (k === ']') ACT.bigger(); else if (k === '.') { ACT.step(); renderBar(); } else if (k === '/') { e.preventDefault(); search.focus(); }
    else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ACT.pause(); } else if ('123'.includes(k)) { view = VIEWS[+k - 1][0]; renderBar(); } else if (k === 'escape') { pop = null; renderPop(); if (!ptBox.hidden) toggleTable(false); }
  });

  // ---------------------------------------------------------------- size and loop
  // The stats use the empty strip left of the world. Where there is none (phones, small windows) they become a bar above it.
  const STATS_W = 150;
  const fit = () => {
    const w = world.clientWidth, h = world.clientHeight; if (!w || !h) return;
    const bar = w < 600 ? 44 : 26, beside = Math.min((w - 12 - STATS_W) / W, (h - 16) / H), above = Math.min((w - 12) / W, (h - 16 - bar) / H), col = beside >= above, s = Math.max(0.1, beside, above);
    const cw = Math.floor(W * s), ch = Math.floor(H * s), x0 = col ? STATS_W : 0, y0 = col ? 0 : bar, left = x0 + ((w - x0 - cw) >> 1), y = y0 + ((h - y0 - ch) >> 1) + 2;
    for (const c of world.querySelectorAll('canvas')) Object.assign(c.style, { width: `${cw}px`, height: `${ch}px`, left: `${left}px`, top: `${y}px` });
    const sharp = getQuality() === 'low' ? W / cw : Math.min(window.devicePixelRatio || 1, 1600 / cw); tell('size', { w: Math.round(cw * sharp), h: Math.round(ch * sharp) });
    statBox.className = `pw-stats ${col ? 'col' : 'bar'}`; Object.assign(statBox.style, { width: `${col ? left - 8 : w}px`, top: `${col ? 0 : Math.max(0, y - bar - 6)}px` });
    Object.assign(note.style, { left: `${left + 8}px`, right: `${w - left - cw + 8}px`, top: `${y + 8}px` });
  };
  const ro = new ResizeObserver(fit); ro.observe(world); on(window, 'resize', level); offs.push(onQuality(fit));
  offs.push(ctx.state.on('unlock', () => { table?.refresh(); sideKey = ''; level(); renderPicker(); renderSide(); }));
  function frame(now) {
    if (dead) return; raf = nextFrame(frame);
    showCards(now);
    if (waiting) return;                                   // the worker is still busy: skip a beat instead of piling up work
    const low = getQuality() === 'low';
    const dt = last ? (now - last) / 1000 : 1 / 60; last = now; waiting = true;
    if (stroke && tool === 'heat') { send(stroke.x, stroke.y, ...pointer, Math.min(0.1, dt)); [stroke.x, stroke.y] = pointer; }      // by the clock, so that every screen and every hand heats equally fast
    else if (stroke && tool !== 'line' && !(now - (stroke.moved || 0) < 40)) send(stroke.x, stroke.y, stroke.x, stroke.y);     // holding still keeps pouring
    tell('frame', { dt, speed, paused, step: oneStep, view, glow: !low, at: pointer ? pointer.map(Math.floor) : null });
    oneStep = false;
  }
  level(); renderPicker(); renderSide(); renderBar(); renderProbe(); fit();
  if (params.scene) openScene(params.scene);
  raf = nextFrame(frame);
  stop = () => { dead = true; cancelFrame(raf); const older = kept;
    kept = new Promise((done) => { worker.onmessage = ({ data: d }) => { if (d.type === 'kept') done(d.json); }; setTimeout(done, 3000, older); }).finally(() => worker.terminate()); tell('keep');
    ro.disconnect(); offs.forEach((f) => f?.()); table?.destroy(); wrap.remove(); style.remove(); };
}

export default { id: 'sandbox', mount(root, ctx, params) { stop?.(); mount(root, ctx, params || {}); }, unmount() { stop?.(); stop = null; } };
