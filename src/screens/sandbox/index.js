// Sandbox screen: 3D voxel falling-sand world. UI + glue between the sim worker and the three.js view.
import { buildMaterials } from './materials.js';
import { W, H, D, BRUSH_RADII } from './grid.js';
import { TEMP_STOPS } from './mesher.js';
import { createView } from './renderer.js';
import { raycastGrid, rayPlaneCell } from './pick.js';
import { describeEvent } from './discoveries.js';
import { CSS } from './style.js';

const DIMS = [W, H, D];
const BRUSH_MS = 60;          // repeat rate while the mouse button is held
const CARD_GAP_MS = 3500;     // min gap between discovery cards
const SFX_GAP = { boom: 350, fizz: 260, blip: 160, place: 90, pour: 400 };
const TOOLS = [
  { id: 'place', label: 'Place', key: 'Q' },
  { id: 'erase', label: 'Erase', key: 'E' },
  { id: 'heat', label: 'Heat', key: 'H' },
  { id: 'cool', label: 'Cool', key: 'C' },
];
const SPEEDS = [0.25, 0.5, 1, 2];  // multiples of the calm default tick rate
const CURSOR_COLOR = { place: '#ffd166', erase: '#ff5c5c', heat: '#ff8a5c', cool: '#7fd0ff' };

let active = null;

export default {
  id: 'sandbox',
  mount(root, ctx, params) {
    active?.destroy();
    active = mountSandbox(root, ctx, params || {});
  },
  unmount() {
    active?.destroy();
    active = null;
  },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function mountSandbox(root, ctx, params) {
  const M = buildMaterials(ctx.ELEMENTS);
  const cleanups = [];
  const on = (el, ev, fn, opts) => { el.addEventListener(ev, fn, opts); cleanups.push(() => el.removeEventListener(ev, fn, opts)); };

  // ------------------------------------------------------------ state
  const ui = {
    tool: 'place', brush: 1, view: 'normal', paused: false, tab: 'materials', speed: 1,
    matId: M.id('sand'),
  };
  if (params.symbol && M.elId(params.symbol) && ctx.state.isUnlocked(params.symbol)) {
    ui.matId = M.elId(params.symbol); ui.tab = 'elements';
  }
  // occupancy from the worker: 0 air, 1 gas (see-through), 2 solid/liquid. Used for picking.
  const grid = { occ: new Uint8Array(W * H * D), ready: false, probe: null };
  let probeIdx = -1;
  let pointer = null;      // { x, y } last client position over the canvas
  let stroke = null;       // active left-button stroke
  let hoverDirty = true;
  let raf = 0;
  let destroyed = false;
  const cardQueue = [];
  const queued = new Set();
  let lastCard = 0;
  const lastSfx = {};

  // ------------------------------------------------------------ DOM
  const style = document.createElement('style');
  style.textContent = CSS;
  root.appendChild(style);
  const wrap = document.createElement('div');
  wrap.className = 'sbx';
  wrap.innerHTML = `
    <div class="sbx-canvas"></div>
    <div class="panel sbx-tools">
      <div class="title">Tools</div>
      <div class="sbx-grid2">${TOOLS.map((t) => `<button class="btn small" data-tool="${t.id}" title="${t.label} (${t.key})">${t.label}</button>`).join('')}</div>
      <div class="title">Brush</div>
      <div class="sbx-row">${[1, 2, 3].map((n) => `<button class="btn small" data-brush="${n}" title="Brush radius ${BRUSH_RADII[n - 1]} (${n})">${n}</button>`).join('')}</div>
      <div class="title">View</div>
      <div class="sbx-row"><button class="btn small" data-view="normal">Normal</button><button class="btn small" data-view="temp" title="Temperature view (T)">Heat</button></div>
      <div class="title">Speed</div>
      <div class="sbx-row sbx-speed">${SPEEDS.map((v) => `<button class="btn small" data-speed="${v}" title="Simulation speed ${v}x">${v === 0.25 ? '¼' : v === 0.5 ? '½' : v}×</button>`).join('')}</div>
      <div class="title">World</div>
      <div class="sbx-grid2">
        <button class="btn small" data-act="pause" title="Pause (P)">Pause</button>
        <button class="btn small" data-act="clear">Clear</button>
      </div>
      <button class="btn small primary" data-act="volcano">Volcano demo</button>
      <button class="btn small" data-act="reset">Starter scene</button>
    </div>
    <div class="panel sbx-info">
      <div class="sbx-hover"><span class="sbx-sw"></span><span class="sbx-hname">Point at something</span></div>
      <div class="sbx-htemp"></div>
      <div class="sbx-stats"></div>
    </div>
    <div class="panel sbx-legend" hidden>
      <div class="title">Temperature</div>
      <div class="sbx-ramp"></div>
      <div class="sbx-ramp-lbl"><span>-270 °C</span><span>25</span><span>700</span><span>4000+</span></div>
    </div>
    <div class="sbx-help">Left: use tool · Right-drag: rotate · Middle-drag: pan · Wheel: zoom · Q/E/H/C tools · 1-3 brush · T heat view · P pause</div>
    <div class="panel sbx-hotbar">
      <div class="sbx-tabs">
        <button class="btn small" data-tab="materials">Materials</button>
        <button class="btn small" data-tab="elements">Elements</button>
        <span class="sbx-sel"></span>
      </div>
      <div class="sbx-tiles"></div>
      <div class="sbx-hint"></div>
    </div>`;
  root.appendChild(wrap);
  const $ = (sel) => wrap.querySelector(sel);
  const canvasHost = $('.sbx-canvas');
  const tilesEl = $('.sbx-tiles');
  const hintEl = $('.sbx-hint');
  const selEl = $('.sbx-sel');
  const hName = $('.sbx-hname'), hTemp = $('.sbx-htemp'), hSw = $('.sbx-sw'), statsEl = $('.sbx-stats');
  const legend = $('.sbx-legend');

  // stepped legend gradient matching the heat-view ramp
  {
    const n = TEMP_STOPS.length - 1;
    const parts = TEMP_STOPS.map((s, i) => `${s[1]} ${(i / (n + 1)) * 100}% ${((i + 1) / (n + 1)) * 100}%`);
    $('.sbx-ramp').style.background = `linear-gradient(90deg, ${parts.join(', ')})`;
  }

  // ------------------------------------------------------------ 3D view + worker
  const view = createView(canvasHost);
  const worker = new Worker(new URL('./sim.worker.js', import.meta.url), { type: 'module' });
  worker.onerror = (e) => { console.error('Sandbox worker error', e.message || e); };
  worker.onmessage = (e) => {
    const d = e.data;
    if (destroyed) return;
    if (d.type === 'probe') { setProbe(d.probe); return; }
    if (d.type !== 'frame') return;
    const set = d.set;
    view.applyFrame(set, d.counts);
    grid.occ.set(set.occ);
    grid.ready = true;
    hoverDirty = true;
    setProbe(d.probe);
    const st = d.stats;
    statsEl.textContent = `${st.voxels.toLocaleString('en-US')} voxels · sim ${st.ms.toFixed(1)} ms · mesh ${st.meshMs.toFixed(1)} ms${st.paused ? ' · paused' : ''}`;
    if (d.events?.length) handleEvents(d.events);
    // hand the buffers back for reuse
    worker.postMessage({ type: 'recycle', set }, [set.litP, set.litC, set.glowP, set.glowC, set.transP, set.transC, set.occ].map((a) => a.buffer));
  };
  worker.postMessage({ type: 'init', elements: ctx.ELEMENTS, scene: 'default' });

  const ro = new ResizeObserver(() => view.resize(root.clientWidth, root.clientHeight));
  ro.observe(root);
  view.resize(root.clientWidth, root.clientHeight);

  // ------------------------------------------------------------ discoveries + sound
  function playSfx(name) {
    const now = performance.now();
    if (now - (lastSfx[name] || 0) < (SFX_GAP[name] || 200)) return;
    lastSfx[name] = now;
    const fn = ctx.sfx[name];
    if (typeof fn === 'function') fn.call(ctx.sfx);
  }

  function handleEvents(events) {
    for (const [code, arg] of events) {
      if (code === 'sfx') { playSfx(arg); continue; }
      const card = describeEvent(code, arg, ctx);
      if (!card || queued.has(card.id) || ctx.state.hasDiscovery(card.id)) continue;
      if (cardQueue.length >= 6) continue; // it will fire again later
      queued.add(card.id);
      cardQueue.push(card);
    }
  }

  function pumpCards(now) {
    if (!cardQueue.length || now - lastCard < CARD_GAP_MS) return;
    const card = cardQueue.shift();
    queued.delete(card.id);
    lastCard = now;
    if (ctx.state.discover(card.id)) {
      ctx.showDiscovery({ title: card.title, subtitle: card.subtitle, text: card.text, equation: card.equation, color: card.color });
      playSfx(card.sound || 'place');
    }
  }

  // ------------------------------------------------------------ hotbar
  function tileHtml(d) {
    const on = d.id === ui.matId ? ' on' : '';
    if (d.element) {
      return `<div class="tile sbx-el${on}" data-mat="${d.id}" title="${esc(d.name)}" style="box-shadow: inset 0 4px 0 ${esc(d.color)}"><b>${esc(d.sym)}</b><span>${d.element.z}</span></div>`;
    }
    return `<div class="tile sbx-tile${on}" data-mat="${d.id}" title="${esc(d.name)}"><i style="background:${esc(d.color)}"></i><span>${esc(d.name)}</span></div>`;
  }

  function renderHotbar() {
    wrap.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
    if (ui.tab === 'materials') {
      tilesEl.innerHTML = M.hotbar().map(tileHtml).join('');
      hintEl.textContent = 'Materials behave by their real properties: density, melting and boiling points, conductivity.';
    } else {
      const unlocked = new Set(ctx.state.unlocked());
      const els = ctx.ELEMENTS.filter((e) => unlocked.has(e.symbol) && M.elId(e.symbol));
      tilesEl.innerHTML = els.map((e) => tileHtml(M.defs[M.elId(e.symbol)])).join('') ||
        '<span class="muted">No elements available yet.</span>';
      const locked = Math.max(0, ctx.ELEMENTS.length - els.length);
      hintEl.textContent = locked ? `${locked} locked. Unlock more in the Refinery and Accelerator.` : 'All 118 elements unlocked.';
    }
    renderSelection();
  }

  function renderSelection() {
    const d = M.defs[ui.matId];
    selEl.innerHTML = d ? `Selected: <span style="color:var(--c-gold)">${esc(d.name)}</span>` : '';
    tilesEl.querySelectorAll('.tile').forEach((t) => t.classList.toggle('on', +t.dataset.mat === ui.matId));
  }

  function renderTools() {
    wrap.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === ui.tool));
    wrap.querySelectorAll('[data-brush]').forEach((b) => b.classList.toggle('active', +b.dataset.brush === ui.brush));
    wrap.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === ui.view));
    wrap.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('active', +b.dataset.speed === ui.speed));
    const p = $('[data-act="pause"]');
    p.textContent = ui.paused ? 'Resume' : 'Pause';
    p.classList.toggle('on', ui.paused);
    legend.hidden = ui.view !== 'temp';
    hoverDirty = true;
  }

  const setTool = (t) => { ui.tool = t; renderTools(); };
  const setBrush = (n) => { ui.brush = n; renderTools(); };
  const setView = (v) => { ui.view = v; worker.postMessage({ type: 'view', mode: v }); renderTools(); };
  const setPaused = (p) => { ui.paused = p; worker.postMessage({ type: 'pause', paused: p }); renderTools(); };
  // nobody can see a hidden tab: stop the simulation from using the CPU (and from running ahead)
  on(document, 'visibilitychange', () => worker.postMessage({ type: 'pause', paused: document.hidden || ui.paused }));

  on(wrap, 'click', (e) => {
    const b = e.target.closest('button, .tile');
    if (!b || !wrap.contains(b)) return;
    if (b.dataset.tool) { setTool(b.dataset.tool); ctx.sfx.click(); }
    else if (b.dataset.brush) { setBrush(+b.dataset.brush); ctx.sfx.click(); }
    else if (b.dataset.view) { setView(b.dataset.view); ctx.sfx.click(); }
    else if (b.dataset.speed) { ui.speed = +b.dataset.speed; worker.postMessage({ type: 'speed', speed: ui.speed }); renderTools(); ctx.sfx.click(); }
    else if (b.dataset.tab) { ui.tab = b.dataset.tab; renderHotbar(); ctx.sfx.click(); }
    else if (b.dataset.mat) { ui.matId = +b.dataset.mat; setTool('place'); renderSelection(); ctx.sfx.blip(520); }
    else if (b.dataset.act === 'pause') { setPaused(!ui.paused); ctx.sfx.click(); }
    else if (b.dataset.act === 'clear') { worker.postMessage({ type: 'clear' }); ctx.sfx.click(); }
    else if (b.dataset.act === 'volcano') {
      worker.postMessage({ type: 'scene', name: 'volcano' });
      if (ui.paused) setPaused(false);
      ctx.sfx.pour(); ctx.toast('Volcano demo: watch the lava reach the lake');
    } else if (b.dataset.act === 'reset') { worker.postMessage({ type: 'scene', name: 'default' }); ctx.sfx.click(); }
  });

  cleanups.push(ctx.state.on('unlock', () => { if (ui.tab === 'elements') renderHotbar(); }));

  // ------------------------------------------------------------ picking
  const blocks = (i) => grid.occ[i] === 2;
  const nonEmpty = (i) => grid.occ[i] !== 0;
  const cellIndex = (c) => c[0] + c[2] * W + c[1] * W * D;
  const radius = () => BRUSH_RADII[ui.brush - 1] ?? 1;

  /** Target cell for the current tool at a screen point (null if none). */
  function targetAt(x, y, lock) {
    if (!grid.ready) return null;
    const { o, d } = view.rayAt(x, y);
    if (ui.tool === 'place') {
      if (lock) return { cell: rayPlaneCell(DIMS, o, d, lock.axis, lock.coord), normal: null };
      const h = raycastGrid(DIMS, blocks, o, d);
      return h && h.place ? { cell: h.place, normal: h.normal } : null;
    }
    const h = raycastGrid(DIMS, nonEmpty, o, d);
    if (!h) return null;
    return { cell: h.hit || h.place, normal: h.normal };
  }

  function applyBrush() {
    if (!stroke || !pointer) return;
    let t = targetAt(pointer.x, pointer.y, stroke.lock);
    if (!t || !t.cell) return;
    if (ui.tool === 'place' && !stroke.lock && t.normal) {
      // lock painting to the layer we started on, so dragging doesn't build a tower toward the camera
      const axis = t.normal[0] ? 0 : t.normal[1] ? 1 : 2;
      stroke.lock = { axis, coord: t.cell[axis] };
    }
    const [x, y, z] = t.cell;
    worker.postMessage({ type: 'brush', tool: ui.tool, x, y, z, r: radius(), mat: ui.matId });
    if (ui.tool === 'place') playSfx('place');
    stroke.last = performance.now();
  }

  function updateHover() {
    hoverDirty = false;
    if (!pointer || !grid.ready) {
      view.setCursor(null);
      if (probeIdx !== -1) { probeIdx = -1; worker.postMessage({ type: 'probe', i: -1 }); }
      renderProbe();
      return;
    }
    const t = stroke && ui.tool === 'place' ? targetAt(pointer.x, pointer.y, stroke.lock) : targetAt(pointer.x, pointer.y, null);
    view.setCursor(t?.cell || null, radius(), CURSOR_COLOR[ui.tool]);
    // readout: first non-empty voxel under the cursor (gases included); values come from a worker probe
    const { o, d } = view.rayAt(pointer.x, pointer.y);
    const h = raycastGrid(DIMS, nonEmpty, o, d);
    const i = h ? cellIndex(h.hit || h.place) : -1;
    if (i !== probeIdx) { probeIdx = i; grid.probe = null; worker.postMessage({ type: 'probe', i }); }
    renderProbe();
  }

  function setProbe(p) {
    if (p && p.i === probeIdx) { grid.probe = p; renderProbe(); }
  }

  function renderProbe() {
    if (probeIdx < 0) { hName.textContent = pointer ? 'Nothing here' : 'Point at something'; hTemp.textContent = ''; hSw.style.background = 'transparent'; return; }
    const p = grid.probe;
    if (!p) return;
    hName.textContent = M.nameAt(p.m, p.t);
    hSw.style.background = p.m ? (M.defs[p.m]?.color || '#999') : 'transparent';
    hTemp.textContent = `${(p.t - 273.15).toFixed(0)} °C`;
    hTemp.style.color = p.t > 373 ? 'var(--c-orange)' : p.t < 273 ? 'var(--c-blue)' : 'var(--c-gold)';
  }

  // ------------------------------------------------------------ input
  const canvas = view.canvas;
  on(canvas, 'pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; hoverDirty = true; });
  on(canvas, 'pointerleave', () => { if (!stroke) { pointer = null; hoverDirty = true; } });
  on(canvas, 'pointerdown', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (e.button !== 0) return;
    e.preventDefault();
    stroke = { lock: null, last: 0, id: e.pointerId };
    applyBrush();
  });
  const endStroke = (e) => { if (stroke && (!e || e.pointerId === stroke.id)) { stroke = null; hoverDirty = true; } };
  on(window, 'pointerup', endStroke);
  on(window, 'pointercancel', endStroke);
  on(window, 'blur', () => endStroke());
  on(window, 'keydown', (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key.toLowerCase() === k);
    if (tool) setTool(tool.id);
    else if (k === '1' || k === '2' || k === '3') setBrush(+k);
    else if (k === 't') setView(ui.view === 'temp' ? 'normal' : 'temp');
    else if (k === 'p') setPaused(!ui.paused);
  });

  // ------------------------------------------------------------ loop
  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    if (stroke && now - stroke.last >= BRUSH_MS) applyBrush();
    if (hoverDirty) updateHover();
    pumpCards(now);
    view.frame(now);
  }
  raf = requestAnimationFrame(frame);

  renderTools();
  renderHotbar();

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      try { worker.postMessage({ type: 'stop' }); } catch (_) { /* already gone */ }
      worker.terminate();
      ro.disconnect();
      cleanups.forEach((fn) => { try { fn(); } catch (_) { /* ignore */ } });
      view.dispose();
      wrap.remove();
      style.remove();
    },
  };
}
