// Structure lab: draw a frame like in CAD, then test it with weight, a truck, wind, snow or an earthquake.
// Route: physics/structures. params: { mission: id }
import { MATERIALS } from './materials.js';
import * as M from './model.js';
import { designStats, createSim } from './engine.js';
import { createTrial, quakeFreq, DEFAULT_SETTINGS } from './trial.js';
import { createDrawing, stressColor } from './draw.js';
import { CSS } from './style.js';
import { getQuality, onQuality } from '../../../ui/quality.js';
import { MATERIAL_INFO, TEST_INFO, FAILURE_INFO, TIPS, MISSIONS_TEXT, DISCOVERIES } from './content.js';
import { nextFrame, cancelFrame } from '../../../ui/frames.js';
import { esc } from '../../../ui/overlay.js';

const KEY = 'elementa.structures.v1';
const TESTS = {
  gravity: null,
  truck: { key: 'truck', label: 'Weight', min: 2, max: 40, step: 1, fmt: (v) => `${v} t` },
  wind: { key: 'wind', label: 'Speed', min: 5, max: 80, step: 1, fmt: (v) => `${v} m/s (${Math.round(v * 3.6)} km/h)` },
  snow: { key: 'snow', label: 'Load', min: 0.5, max: 6, step: 0.5, fmt: (v) => `${v} kPa` },
  quake: { key: 'quake', label: 'Strength', min: 0.05, max: 1, step: 0.05, fmt: (v) => `${v} g` },
};
const FREQ = { key: 'freq', label: 'Shakes per second', min: 0.3, max: 10, step: 0.1, fmt: (v) => `${v} Hz` };
const TOOLS = [['bar', 'Draw bar', 'B'], ['move', 'Select', 'V'], ['joint', 'Joint', 'J'], ['delete', 'Delete', 'X']];
const TOOL_HELP = {
  bar: 'Drag from grid point to grid point to draw a bar. Bars that touch the ground are anchored.',
  move: 'Click a bar or joint to see its details. Drag a joint to move it, or empty space to pan.',
  joint: 'Click a joint to weld it or make it a pin. On the ground: pin, fixed or roller.',
  delete: 'Click a bar or joint to remove it.',
};
const JOINT_NAME = { pin: 'Pin support: holds, but can turn', fixed: 'Fixed support: cannot turn', roller: 'Roller: can slide sideways' };
const clone = (v) => JSON.parse(JSON.stringify(v));
const force = (n) => `${(Math.abs(n) / 1000).toFixed(Math.abs(n) < 1e4 ? 1 : 0)} kN`;

let stop = null;

function mount(root, ctx, params = {}) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  root.innerHTML = `<div class="sl">
    <div class="panel sl-left"></div>
    <div class="sl-main"><div class="sl-bar"></div><div class="sl-view"><canvas tabindex="0" aria-label="Drafting board"></canvas><div class="sl-msg" role="status"></div><div class="panel sl-menu" hidden></div></div><div class="sl-test"></div></div>
    <div class="panel sl-side"></div></div>`;
  const $ = (s) => root.querySelector(s);
  const left = $('.sl-left'), bar = $('.sl-bar'), cv = $('canvas'), msg = $('.sl-msg'), menu = $('.sl-menu'), testEl = $('.sl-test'), side = $('.sl-side'), view = $('.sl-view');
  const D = createDrawing(cv.getContext('2d'));

  // ---------------------------------------------------------------- state
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  const store = { free: null, missions: {}, done: [], guesses: {}, ...saved };
  let design = null, mission = null, edited = false, undo = [], redo = [];
  let tool = 'bar', mat = 'steel', size = MATERIALS.steel.size;
  const ui = { hover: null, selBar: null, selNode: null, preview: null };
  let kind = 'wind', set = { ...DEFAULT_SETTINGS }, trial = null, result = null, enlarge = true;
  let dirty = true, raf = 0, last = 0, acc = 0, sized = false, menuOpen = null, sideAge = 0, natural = null;

  const persist = () => {
    if (mission) store.missions[mission.id] = design; else store.free = design;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) { /* storage unavailable */ }
  };
  const fromTab = (e) => { if (e.key === KEY && e.newValue) { const { missions, done, guesses } = JSON.parse(e.newValue); Object.assign(store, { missions, done, guesses }); } };      // another tab saved
  window.addEventListener('storage', fromTab);
  const say = (text, cls = '') => { msg.innerHTML = text ? `<span class="${cls}">${esc(text)}</span>` : ''; };
  const discover = (key) => { const d = DISCOVERIES[key]; if (ctx.state.discover(d.id)) { ctx.showDiscovery(d); ctx.sfx.unlock(); } };

  function open(d, m = null, { fresh = true } = {}) {
    stopTrial(true);
    design = clone(d); mission = m; undo = []; redo = []; edited = !fresh; result = null; natural = null;
    Object.assign(ui, { selBar: null, selNode: null, preview: null });
    if (m) { kind = m.test; set = { ...DEFAULT_SETTINGS, ...m.settings }; }
    if (sized) fit();
    menu.hidden = true; menuOpen = null; say(TOOL_HELP[tool]); renderAll();
  }
  function change(fn) {
    const before = clone(design), err = fn();
    if (err) { design = before; say(err, 'bad'); ctx.sfx.miss(); dirty = true; return false; }
    undo.push(before); if (undo.length > 100) undo.shift(); redo = [];
    edited = true; result = null; natural = null; persist(); dirty = true; renderSide(); renderBar(); if (kind === 'quake') renderTest();
    return true;
  }
  function history(from, to) { if (!from.length) return; to.push(clone(design)); design = from.pop(); ui.selBar = ui.selNode = null; natural = null; result = null; persist(); dirty = true; ctx.sfx.click(); renderAll(); }
  function fit() {
    const v = M.SITES[design.site].view.slice();
    for (const n of design.nodes) { v[0] = Math.min(v[0], n.x - 1.5); v[2] = Math.max(v[2], n.x + 1.5); v[3] = Math.max(v[3], n.y + 1.5); }
    D.fit(v); dirty = true;
  }

  // ---------------------------------------------------------------- panels
  function renderLeft() {
    const m = MATERIALS[mat];
    left.innerHTML = `<div><h3>Tools</h3><div class="grp">${TOOLS.map(([id, name, key]) => `<button class="btn small${tool === id ? ' active' : ''}" data-tool="${id}" aria-pressed="${tool === id}" title="${name} (${key})">${name}</button>`).join('')}</div></div>
      <div><h3>Material</h3><div class="mats">${Object.entries(MATERIALS).filter(([, x]) => !x.hidden).map(([id, x]) => `<button class="btn small${mat === id ? ' active' : ''}" data-mat="${id}" aria-pressed="${mat === id}"><i style="background:${x.color}"></i>${x.name}</button>`).join('')}</div></div>
      ${m.sizes.length > 1 ? `<div><h3>Thickness</h3><div class="sizes">${m.sizes.map((s) => `<button class="btn small${s === size ? ' active' : ''}" data-size="${s}" aria-pressed="${s === size}" title="${Math.round(s * 100)} cm">${Math.round(s * 100)}<span class="muted"> cm</span></button>`).join('')}</div></div>` : ''}
      <p class="mi" style="margin:0;font-size:13px;line-height:1.5;color:var(--c-soft)">${esc(MATERIAL_INFO[mat])}</p>`;
  }
  function renderBar() {
    const b = (act, label, extra = '') => `<button class="btn small${extra}" data-act="${act}">${label}</button>`, off = trial ? ' disabled' : '';
    bar.innerHTML = `${b('missions', 'Missions ▾', menuOpen === 'missions' ? ' active' : ' primary')}${b('levels', 'Bridge levels ▾', menuOpen === 'levels' ? ' active' : ' primary')}${b('examples', 'Examples ▾', menuOpen === 'examples' ? ' active' : '')}<span class="grow"></span>
      <button class="btn small" data-act="undo"${undo.length && !trial ? '' : ' disabled'}>Undo</button><button class="btn small" data-act="redo"${redo.length && !trial ? '' : ' disabled'}>Redo</button>
      <button class="btn small" data-act="mirror"${off} title="Copy the design to the other side">Mirror</button>${b('3d', '3D view', D.tilt ? ' active' : '')}${b('fit', 'Fit view')}<button class="btn small" data-act="clear"${off}>Clear</button>`;
  }
  function renderTest() {
    const range = (c) => (c ? `<label>${c.label}<input type="range" data-set="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${set[c.key] || quakeFreq(natural ??= calcNatural())}"${mission || trial ? ' disabled' : ''}><output>${c.fmt(+(set[c.key] || quakeFreq(natural)))}</output></label>` : '');
    testEl.innerHTML = `${mission || trial ? '' : `<div class="kinds">${Object.keys(TESTS).map((k) => `<button class="btn small${kind === k ? ' active' : ''}" data-kind="${k}" aria-pressed="${kind === k}"${trial ? ' disabled' : ''}>${TEST_INFO[k].title}</button>`).join('')}</div>`}
      ${range(TESTS[kind])}${kind === 'quake' ? range(FREQ) : ''}
      ${trial ? `<button class="btn small${enlarge ? ' active' : ''}" data-act="enlarge" aria-pressed="${enlarge}" title="Small movements are drawn up to 20 times larger">Enlarge bending</button>` : ''}
      <button class="btn ${trial ? '' : 'primary'}" data-act="run">${trial ? 'Back to building' : 'Run test'}</button>`;
  }
  const calcNatural = () => { try { return design.bars.length ? createSim(design).naturalFrequency() : 0; } catch (_) { return 0; } };

  function renderSide() {
    const st = designStats(design), out = [];
    if (mission) {
      const t = MISSIONS_TEXT[mission.id], guess = store.guesses[mission.id], won = result?.status === 'passed' && st.cost <= mission.budget;
      out.push(`<section><h3>${M.LEVELS.includes(mission) ? `Level ${M.LEVELS.indexOf(mission) + 1} of ${M.LEVELS.length}` : 'Mission'}${store.done.includes(mission.id) ? ' (done)' : ''}</h3><div class="ti">${esc(t.title)}</div><p>${esc(t.brief)}</p>
        <ul>${mission.goals.map((g) => `<li class="${won ? 'ok' : ''}">${esc(g)}</li>`).join('')}<li class="${won ? 'ok' : ''}">Cost at most ${mission.budget.toLocaleString('en-US')}</li></ul></section>`);
      if (!guess && t.ask) out.push(`<section><h3>First, a prediction</h3><p>${esc(t.ask)}</p><div class="opts">${t.options.map((o) => `<button class="btn small" data-guess="${o.id}">${esc(o.text)}</button>`).join('')}</div></section>`);
    }
    if (result) out.unshift(resultHtml(st));
    const b = design.bars.find((x) => x.id === ui.selBar), n = design.nodes.find((x) => x.id === ui.selNode);
    if (b) {
      const m = MATERIALS[b.mat], live = trial?.sim.bars.find((x) => x.id === b.id);
      out.push(`<section><h3>Bar</h3><div class="ti">${m.name}</div><dl><dt>Length</dt><dd>${M.barLength(design, b).toFixed(2)} m</dd><dt>Thickness</dt><dd>${Math.round(b.size * 100)} cm</dd><dt>Weight</dt><dd>${Math.round(m.section(b.size).m * M.barLength(design, b))} kg</dd>
        ${live ? `<dt>${live.N < 0 ? 'Pushed with' : 'Pulled with'}</dt><dd>${force(live.N)}</dd><dt>Load</dt><dd>${live.broken ? 'broken' : `${Math.round(live.util * 100)}% of its limit`}</dd>` : ''}</dl>
        ${trial || b.locked ? (b.locked ? '<p class="muted">Part of the mission, so it cannot be changed.</p>' : '') : `<div class="row">${m.sizes.length > 1 ? '<button class="btn small" data-act="thinner">Thinner</button><button class="btn small" data-act="thicker">Thicker</button>' : ''}<button class="btn small" data-act="swap">Change to ${MATERIALS[mat].name.toLowerCase()}</button><button class="btn small" data-act="del">Delete</button></div>`}</section>`);
    } else if (n && !trial) {
      out.push(`<section><h3>Joint</h3><p>${esc(n.support ? JOINT_NAME[n.support] : n.weld ? 'Welded: the bars keep their angle' : 'Pinned: the bars can turn here')}</p>
        <div class="row"><label>x <input type="number" step="0.5" data-xy="x" value="${n.x}"></label><label>y <input type="number" step="0.5" data-xy="y" value="${n.y}"></label></div>
        <div class="row"><button class="btn small" data-act="cycle">${n.support ? 'Change support' : n.weld ? 'Make it a pin' : 'Weld it'}</button></div></section>`);
    }
    const worst = trial ? Math.max(0, ...trial.sim.bars.map((x) => (x.broken ? 0 : x.util))) : 0;
    out.push(`<section><h3>${trial ? 'Live' : 'Design'}</h3>${trial ? `<div class="sl-meter" title="Hardest-working bar"><i style="width:${Math.min(100, worst * 100)}%;background:${stressColor(worst)}"></i></div>` : ''}
      <dl>${trial ? `<dt>Hardest-working bar</dt><dd>${Math.round(worst * 100)}%</dd><dt>Broken</dt><dd>${trial.sim.bars.filter((x) => x.broken).length}</dd>` : ''}
      <dt>Bars</dt><dd>${design.bars.length}</dd><dt>Weight</dt><dd>${st.mass < 1000 ? `${Math.round(st.mass)} kg` : `${(st.mass / 1000).toFixed(1)} t`}</dd>
      <dt>Cost</dt><dd class="${mission && st.cost > mission.budget ? 'over' : ''}">${Math.round(st.cost).toLocaleString('en-US')}${mission ? ` of ${mission.budget.toLocaleString('en-US')}` : ''}</dd>
      ${design.bars.length ? `<dt>Natural sway</dt><dd>${(natural ??= calcNatural()) ? `${natural.toFixed(1)} Hz` : 'loose, it will fold'}</dd>` : ''}</dl></section>`);
    if (!mission && !b && !n && !result) {
      const i = TEST_INFO[kind];
      out.push(`<section><h3>Test</h3><div class="ti">${esc(i.title)}</div><p>${esc(i.text)}</p><div class="eq">${esc(i.equation)}</div></section><section><h3>Tip</h3><p>${esc(TIPS[design.bars.length % TIPS.length])}</p></section>`);
    }
    if (!side.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') side.innerHTML = out.join('');
  }
  function resultHtml(st) {
    const r = result, ok = r.status === 'passed', over = mission && st.cost > mission.budget, f = r.mode && FAILURE_INFO[r.mode];
    let h = `<section><h3>Result</h3><div class="ti" style="color:${ok && !over ? 'var(--c-green)' : '#ff8a8a'}">${ok ? (over ? 'It holds, but costs too much' : r.breaks && !mission ? 'Still standing, with damage' : 'It holds') : esc(r.reason)}</div>
      <p>Hardest-working bar: ${Math.round(r.peak * 100)}% of its limit. The joints moved up to ${r.sway < 0.1 ? `${(r.sway * 1000).toFixed(1)} mm` : `${r.sway.toFixed(1)} m`}.</p>`;
    if (r.loose && !ok) h += '<p>This frame is loose: its joints can turn without any bar changing length. Add a diagonal to make triangles.</p>';
    else if (f) h += `<p><b>${esc(f.title)}.</b> ${esc(f.text)}</p><p>${esc(f.fix)}</p>`;
    if (mission) {
      const t = MISSIONS_TEXT[mission.id], g = t.options?.find((o) => o.id === store.guesses[mission.id]), a = t.options?.find((o) => o.id === t.answer);
      if (ok && !over) {
        const next = listOf(mission).find((m) => !store.done.includes(m.id));
        h += `${a ? `<dl><dt>You said</dt><dd>${esc(g?.text)}</dd><dt>It was</dt><dd>${esc(a.text)}</dd></dl>` : ''}<p>${esc(t.result)}</p>${next ? `<div class="row"><button class="btn primary" data-mission="${next.id}">Next: ${esc(MISSIONS_TEXT[next.id].title)}</button></div>` : '<p>That was the last one. Design something of your own.</p>'}`;
      } else if (!over) h += `<p>${esc(t.hint)}</p>`;
    }
    return `${h}</section>`;
  }
  function renderMenu() {
    menu.hidden = !menuOpen;
    if (!menuOpen) return;
    const list = menuOpen === 'levels' ? M.LEVELS : M.MISSIONS;
    menu.innerHTML = menuOpen !== 'examples'
      ? `<h3>${menuOpen === 'levels' ? 'Bridge levels' : 'Missions'}</h3>${list.map((m, i) => `<button class="btn" data-mission="${m.id}">${i + 1}. ${esc(MISSIONS_TEXT[m.id].title)}${store.done.includes(m.id) ? ' ✓' : ''}<small>${esc(m.goals.join('. '))}.</small></button>`).join('')}<button class="btn" data-free="1">Free building<small>No rules. Your own design is saved here.</small></button>`
      : `<h3>Examples</h3>${M.TEMPLATES.map((t) => `<button class="btn" data-template="${t.id}">${esc(t.name)}</button>`).join('')}<h3 style="margin-top:8px">Empty board</h3>${Object.entries(M.SITES).filter(([, s]) => s.name).map(([id, s]) => `<button class="btn" data-site="${id}">${s.name}</button>`).join('')}`;
    menu.querySelector('button')?.focus({ preventScroll: true });
  }
  const renderAll = () => { renderLeft(); renderBar(); renderTest(); renderSide(); renderMenu(); dirty = true; };
  const listOf = (m) => (M.LEVELS.includes(m) ? M.LEVELS : M.MISSIONS);
  const startMission = (id) => { const m = [...M.MISSIONS, ...M.LEVELS].find((x) => x.id === id); if (m) open(store.missions[id] || m.start(), m, { fresh: !store.missions[id] }); };

  // ---------------------------------------------------------------- testing
  function runTrial() {
    if (!design.bars.length) { say('Draw something first.', 'bad'); return; }
    if (mission) {
      if (MISSIONS_TEXT[mission.id].ask && !store.guesses[mission.id]) { say('Make a prediction first. It is in the panel with the mission.', 'bad'); side.querySelector('[data-guess]')?.focus(); return; }
      const need = mission.need(design); if (need) { say(need, 'bad'); ctx.sfx.miss(); return; }
    }
    if (kind === 'truck' && !design.bars.some((b) => b.mat === 'deck')) { say('The truck needs a road. Draw some road deck first.', 'bad'); return; }
    trial = createTrial(design, kind, set, { strict: mission?.strict, sag: mission?.sag });
    Object.assign(trial, { X0: trial.sim.X.slice(), Y0: trial.sim.Y.slice(), design, site: design.site, peak: 0, heard: 0, over: 0 });
    result = null; acc = 0; last = 0; ui.preview = ui.hover = null;
    say(`${TEST_INFO[kind].title} test running`); ctx.sfx.click(); renderBar(); renderTest(); renderSide(); dirty = true;
  }
  function stopTrial(quiet) { if (!trial) return; trial = null; if (!quiet) { say(TOOL_HELP[tool]); renderBar(); renderTest(); renderSide(); dirty = true; } }
  function finish() {
    const s = trial.sim, { cost } = designStats(design);
    result = { status: trial.status, reason: trial.reason, sway: trial.sway, peak: trial.peak, breaks: s.breaks.length, mode: s.breaks[0]?.mode, loose: !trial.natural };
    const ok = result.status === 'passed', win = ok && (!mission || cost <= mission.budget);
    say(win ? 'It holds.' : ok ? 'It holds, but it costs too much.' : result.reason, win ? 'good' : 'bad');
    if (win) ctx.sfx.unlock(); else ctx.sfx.miss();
    if (mission && win && !store.done.includes(mission.id)) store.done.push(mission.id);
    persist();
    if (edited) {                              // ready-made designs award nothing
      const whole = ok && !s.breaks.length;
      if (win && mission?.id === 'square') discover('triangle');
      if (whole && kind === 'truck' && M.SITES[design.site].gap >= 12) discover('bridge');
      if (whole && kind === 'wind' && set.wind >= 40) discover('storm');
      if (kind === 'quake' && trial.natural && Math.abs(trial.freq / trial.natural - 1) < 0.15) discover('resonance');
    }
    ctx.state.signal('structure-tested', { kind, passed: win, mission: mission?.id || null });
    renderSide(); side.scrollTop = 0;
  }
  function frame(now) {
    raf = nextFrame(frame);
    if (trial) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now; acc += dt;
      const h = trial.h;
      while (acc >= h) { acc -= h; trial.step(h); }
      for (const b of trial.sim.bars) if (!b.broken) trial.peak = Math.max(trial.peak, b.util);
      if (trial.sim.breaks.length > trial.heard) {
        if (!trial.heard) trial.peak = Math.max(1, trial.peak);
        trial.heard = trial.sim.breaks.length; ctx.sfx.boom();
        if (edited) { discover('first_collapse'); if (trial.sim.breaks.some((b) => b.mode === 'buckling')) discover('buckled'); }
      }
      // enlarge small movements so bending can be seen, but show a collapse at its real size
      let move = 0; for (let i = 0; i < trial.X0.length; i++) move = Math.max(move, Math.abs(trial.sim.X[i] - trial.X0[i]), Math.abs(trial.sim.Y[i] - trial.Y0[i]));
      const zoom = enlarge && !trial.sim.breaks.length ? Math.max(1, Math.min(20, 0.5 / (move || 1e-9))) : 1;
      D.trial(trial, zoom, dt);
      if (trial.status !== 'running' && !result) finish();
      if (now - sideAge > 250 && !result) { sideAge = now; renderSide(); }
      return;
    }
    if (!dirty) return;
    dirty = false; D.design(design, ui);
  }

  // ---------------------------------------------------------------- pointer
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const grid = (p) => D.toWorld(...p).map(M.snap);
  const pointers = new Map(); let drag = null, pinch = 0;
  function pick(p) {
    const [x, y] = D.toWorld(...p), r = Math.max(0.25, 14 / D.cam.z);
    let best = null, bd = r;
    for (const n of design.nodes) { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = { node: n }; } }
    if (best) return best;
    for (const b of design.bars) { const { dist } = M.barDistance(design, b, x, y); if (dist < bd) { bd = dist; best = { bar: b }; } }
    return best;
  }
  cv.addEventListener('pointerdown', (e) => {
    const p = pos(e); pointers.set(e.pointerId, p); cv.setPointerCapture(e.pointerId); cv.focus({ preventScroll: true });
    if (menuOpen) { menuOpen = null; renderMenu(); renderBar(); }
    if (pointers.size === 2) { drag = null; ui.preview = null; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
    if (D.tilt) { drag = { mode: 'tilt', p, from: D.tilt }; return; }
    const hit = pick(p);
    if (e.button || trial || (tool === 'move' && !hit)) {
      if (trial && hit?.bar) { ui.selBar = hit.bar.id; renderSide(); } else if (!e.button && !trial) { ui.selBar = ui.selNode = null; renderSide(); }
      drag = { mode: 'pan', p, cx: D.cam.x, cy: D.cam.y }; dirty = true; return;
    }
    if (tool === 'bar') { const [x, y] = hit?.node ? [hit.node.x, hit.node.y] : grid(p); drag = { mode: 'bar', x, y }; ui.preview = { x1: x, y1: y, x2: x, y2: y, mat, size }; }
    else if (tool === 'move') { ui.selNode = hit.node?.id ?? null; ui.selBar = hit.bar?.id ?? null; if (hit.node) drag = { mode: 'node', id: hit.node.id, before: clone(design) }; renderSide(); }
    else if (tool === 'joint') { if (hit?.node) { change(() => M.cycleJoint(design, hit.node.id)); ctx.sfx.click(); ui.selNode = hit.node.id; ui.selBar = null; renderSide(); } else say('Click on a joint, where bars meet.', 'bad'); }
    else if (hit) removeHit(hit);
    dirty = true;
  });
  function removeHit(hit) {
    if (hit.bar?.locked || (hit.node && design.bars.some((b) => b.locked && (b.a === hit.node.id || b.b === hit.node.id)))) { say('This part belongs to the mission.', 'bad'); return; }
    change(() => { if (hit.bar) M.removeBar(design, hit.bar.id); else M.removeNode(design, hit.node.id); }); ui.selBar = ui.selNode = null; ctx.sfx.click(); renderSide();
  }
  cv.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) D.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d; dirty = true; return; }
    const g = grid(p);
    if (!drag) { if (!trial && !D.tilt && e.pointerType === 'mouse') { const key = g.join(); if (key !== ui.key) { ui.key = key; ui.hover = g; dirty = true; } } return; }
    if (drag.mode === 'pan') { D.cam.x = drag.cx - (p[0] - drag.p[0]) / D.cam.z; D.cam.y = drag.cy + (p[1] - drag.p[1]) / D.cam.z; }
    else if (drag.mode === 'tilt') D.setTilt(Math.max(-1.2, Math.min(1.2, drag.from + (p[0] - drag.p[0]) / 300)) || 0.01);
    else if (drag.mode === 'bar') { Object.assign(ui.preview, { x2: g[0], y2: g[1], bad: Math.hypot(g[0] - drag.x, g[1] - drag.y) > M.MAX_BAR || g[1] < M.SITES[design.site].groundY(g[0]) - 0.01 }); ui.hover = g; }
    else if (drag.mode === 'node') { const err = M.moveNode(design, drag.id, ...g); if (err) say(err, 'bad'); else { say(''); drag.moved = true; } }
    dirty = true;
  });
  const up = (e) => {
    pointers.delete(e.pointerId); pinch = 0;
    const d = drag; drag = null;
    if (d?.mode === 'bar' && ui.preview) {
      const { x1, y1, x2, y2 } = ui.preview; ui.preview = null;
      if (e.type === 'pointerup' && change(() => M.addBar(design, x1, y1, x2, y2, mat, size))) { ctx.sfx.place(); say(''); }
    } else if (d?.mode === 'node' && d.moved) { const now = design; design = d.before; change(() => { design = now; }); ctx.sfx.place(); }
    dirty = true;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { if (!drag) { ui.hover = ui.key = null; dirty = true; } });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('wheel', (e) => { e.preventDefault(); D.zoomAt(...pos(e), Math.exp(-e.deltaY * (e.deltaMode ? 0.03 : 0.0015))); dirty = true; }, { passive: false });

  // ---------------------------------------------------------------- buttons and keys
  const ACT = {
    missions: () => { menuOpen = menuOpen === 'missions' ? null : 'missions'; renderMenu(); renderBar(); },
    levels: () => { menuOpen = menuOpen === 'levels' ? null : 'levels'; renderMenu(); renderBar(); },
    examples: () => { menuOpen = menuOpen === 'examples' ? null : 'examples'; renderMenu(); renderBar(); },
    undo: () => history(undo, redo), redo: () => history(redo, undo),
    mirror: () => { if (change(() => M.mirror(design))) ctx.sfx.place(); },
    '3d': () => { D.setTilt(D.tilt ? 0 : 0.55); ui.hover = null; dirty = true; renderBar(); if (!trial) say(D.tilt ? '3D view. Drag to turn it. Switch it off to keep drawing.' : TOOL_HELP[tool]); },
    fit,
    clear: () => change(() => { design = mission ? mission.start() : M.emptyDesign(design.site); ui.selBar = ui.selNode = null; }),
    enlarge: () => { enlarge = !enlarge; renderTest(); },
    run: () => (trial ? stopTrial() : runTrial()),
    del: () => removeHit({ bar: design.bars.find((b) => b.id === ui.selBar) }),
    swap: () => change(() => { const b = design.bars.find((x) => x.id === ui.selBar); b.mat = mat; b.size = size; }),
    cycle: () => change(() => M.cycleJoint(design, ui.selNode)),
    thinner: () => resize(-1), thicker: () => resize(1),
  };
  function resize(by) {
    const b = design.bars.find((x) => x.id === ui.selBar), s = MATERIALS[b.mat].sizes, i = s.indexOf(b.size) + by;
    if (s[i]) change(() => { b.size = s[i]; }); else say(by > 0 ? 'That is the thickest one.' : 'That is the thinnest one.', 'bad');
  }
  const setTool = (t) => { tool = t; if (!trial) say(TOOL_HELP[t]); renderLeft(); dirty = true; };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset, had = b.closest('.sl-left, .sl-bar, .sl-test') && Object.entries(d)[0];
    if (d.act !== 'run') ctx.sfx.click();
    if (d.act) ACT[d.act](); else if (d.tool) setTool(d.tool);
    else if (d.mat) { mat = d.mat; size = MATERIALS[mat].size; if (tool !== 'bar') setTool('bar'); renderLeft(); renderSide(); }
    else if (d.size) { size = +d.size; renderLeft(); } else if (d.kind) { kind = d.kind; result = null; renderTest(); renderSide(); }
    else if (d.guess) { store.guesses[mission.id] = d.guess; persist(); renderSide(); say('Noted. Now build it and run the test.'); }
    else if (d.mission) startMission(d.mission); else if (d.free) open(store.free || M.emptyDesign(), null, { fresh: !store.free });
    else if (d.template) { if (d.template === 'truss') kind = 'truck'; open(M.TEMPLATES.find((t) => t.id === d.template).make()); } else if (d.site) open(M.emptyDesign(d.site));
    if (had && !b.isConnected) root.querySelector(`[data-${had[0]}="${had[1]}"]`)?.focus({ preventScroll: true });   // panels are redrawn; keep the keyboard place
  });
  root.addEventListener('input', (e) => { const k = e.target.dataset.set; if (k) { set[k] = +e.target.value; e.target.nextElementSibling.textContent = (k === 'freq' ? FREQ : TESTS[kind]).fmt(set[k]); } });
  root.addEventListener('change', (e) => {
    const k = e.target.dataset.xy; if (!k) return;
    const n = design.nodes.find((x) => x.id === ui.selNode), v = M.snap(+e.target.value); if (!n || !Number.isFinite(v)) return;
    e.target.blur(); change(() => M.moveNode(design, n.id, k === 'x' ? v : n.x, k === 'y' ? v : n.y)); renderSide();
  });
  const onKey = (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) { if (trial) return; if (k === 'z') { e.preventDefault(); if (e.shiftKey) ACT.redo(); else ACT.undo(); } else if (k === 'y') { e.preventDefault(); ACT.redo(); } return; }
    const t = TOOLS.find((x) => x[2].toLowerCase() === k);
    if (t) setTool(t[0]);
    else if (k === 'escape') { if (menuOpen) { menuOpen = null; renderMenu(); renderBar(); } else if (trial) stopTrial(); else { ui.preview = null; drag = null; ui.selBar = ui.selNode = null; renderSide(); dirty = true; } }
    else if ((k === 'delete' || k === 'backspace') && !trial && (ui.selBar || ui.selNode)) removeHit({ bar: design.bars.find((b) => b.id === ui.selBar), node: design.nodes.find((n) => n.id === ui.selNode) });
  };
  window.addEventListener('keydown', onKey);

  const resizeCanvas = () => {
    const w = view.clientWidth, h = view.clientHeight, r = getQuality() === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5); if (!w || !h) return;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r); D.resize(w, h, r);
    if (!sized) { sized = true; fit(); } dirty = true;
  };
  const ro = new ResizeObserver(resizeCanvas);
  ro.observe(view);
  const offQuality = onQuality(resizeCanvas);

  if (params.mission) startMission(params.mission);
  else if (store.free?.bars?.length) open(store.free, null, { fresh: false });
  else { const next = M.MISSIONS.find((m) => !store.done.includes(m.id)); if (next) startMission(next.id); else open(M.emptyDesign()); }
  raf = nextFrame(frame);
  stop = () => { cancelFrame(raf); ro.disconnect(); offQuality(); window.removeEventListener('keydown', onKey); window.removeEventListener('storage', fromTab); style.remove(); };
}

export default { id: 'structures', mount, unmount() { stop?.(); stop = null; } };
