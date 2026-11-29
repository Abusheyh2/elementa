// The engineering lab bench: a pannable/zoomable 2D workbench with optics objects and
// circuit boards. Owns DOM, input, the render loop, undo, panels and the circuits bridge.
import { traceScene } from '../optics/tracer.js';
import { localParts, paramsOf, DEFAULTS, BOARD_W, BOARD_H } from '../optics/elements.js';
import { piecePoints } from '../optics/geometry.js';
import { rgbCss, wavelengthToRGB, colorName } from '../optics/spectrum.js';
import { CATALOG, GROUPS, facts, fmtPower } from './catalog.js';
import { EXPERIMENTS } from './experiments.js';
import * as D from './draw.js';
import { LAB_CSS } from './style.js';

const DEG = Math.PI / 180;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const normAng = (a) => { a %= Math.PI * 2; return a < 0 ? a + Math.PI * 2 : a; };

const DISCOVERIES = {
  rainbow: { id: 'phys-rainbow', title: 'Rainbow from a prism', subtitle: 'Dispersion of white light', color: '#b58cff', equation: 'n(λ) = A + B/λ²',
    text: 'Glass has a slightly higher refractive index for violet light than for red, so each color bends by a different angle and white light spreads into a spectrum.' },
  tir: { id: 'phys-tir', title: 'Total internal reflection', subtitle: 'Light trapped inside glass', color: '#7fd0ff', equation: 'sin θc = n₂ / n₁',
    text: 'Going from glass into air beyond the critical angle, light cannot get out at all and is reflected completely. Optical fibers and binocular prisms rely on this.' },
  focus: { id: 'phys-focus', title: 'Focusing light', subtitle: 'Parallel rays meet at a focus', color: '#ffd166', equation: '1/f = 1/dₒ + 1/dᵢ',
    text: 'A converging lens or a concave mirror bends parallel rays so they meet at one point, the focus. Eyes, cameras and telescopes form images this way.' },
  grating: { id: 'phys-grating', title: 'Diffraction orders', subtitle: 'Light behaves like a wave', color: '#b58cff', equation: 'd·sin θ = m·λ',
    text: 'Waves from many fine slits interfere and add up only at angles where their paths differ by a whole number of wavelengths.' },
  fiber: { id: 'phys-fiber', title: 'Light in a pipe', subtitle: 'Optical fiber', color: '#7ee0a8', equation: 'sin θc = n_outside / n_core',
    text: 'Bouncing off the walls by total internal reflection, light follows a bent strand of glass or plastic. Fiber-optic cables carry most internet traffic this way.' },
  solar: { id: 'phys-laser-power', title: 'Power by laser', subtitle: 'Light into electricity', color: '#ffd166', equation: 'I = R · P_light',
    text: 'A solar cell or photodiode turns absorbed photons into electric current, so a beam of light can carry energy through the air into a circuit.' },
  circuitLight: { id: 'phys-circuit-light', title: 'Circuit meets optics', subtitle: 'Electrons into photons', color: '#ff8a5c', equation: 'E = hc/λ',
    text: 'A laser diode or LED converts electrical energy into light. Its beam left the circuit board and entered the optics bench.' },
};

export function createBench(root, ctx, { circuitsPromise, params = {} } = {}) {
  // ------------------------------------------------------------ setup
  const disposers = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); disposers.push(() => el.removeEventListener(ev, fn, opt)); };
  const style = document.createElement('style');
  style.textContent = LAB_CSS;
  document.head.appendChild(style);

  root.innerHTML = `
    <div class="lab">
      <aside class="panel lab-pal"></aside>
      <div class="lab-main">
        <canvas class="lab-cv"></canvas>
        <div class="lab-bar">
          <button class="btn small primary" data-bar="exp">Experiments ▾</button>
          <button class="btn small" data-bar="angles">Show angles</button>
          <span class="grow"></span>
          <button class="btn small" data-bar="undo" title="Ctrl+Z">Undo</button>
          <button class="btn small" data-bar="redo" title="Ctrl+Y">Redo</button>
          <button class="btn small" data-bar="fit">Fit view</button>
          <button class="btn small" data-bar="clear">Clear</button>
        </div>
        <div class="panel lab-menu" hidden></div>
        <div class="lab-hint">Drag to pan · wheel zoom · R rotate · Del delete · Ctrl+Z undo</div>
      </div>
      <aside class="panel lab-side"></aside>
      <div class="lab-editor" hidden></div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const main = $('.lab-main'), cv = $('.lab-cv'), g = cv.getContext('2d');
  const pal = $('.lab-pal'), side = $('.lab-side'), menu = $('.lab-menu'), hint = $('.lab-hint');

  // ------------------------------------------------------------ state
  let objects = [];
  let selId = null;
  let nextId = 1;
  const cam = { x: 0, y: 0, zoom: 1, W: 1, H: 1 };
  let dpr = 1;
  let showAngles = false;
  let trace = { segs: [], detectors: {}, screens: {}, events: {}, angles: [] };
  let dirty = true, needsRender = true;
  let expIndex = 0;
  let circuits = null, circuitsState = 'loading';
  const boardRT = new Map();          // board id -> { thumb, res, err }
  let editing = null;
  const undoStack = [], redoStack = [];
  let raf = 0, lastT = 0, thumbAt = 0, liveAt = 0, destroyed = false;
  let placing = null, drag = null, spaceDown = false, paramEditing = false;
  let lastNudge = 0, lastWheelRot = 0, placeCount = 0, sized = false;
  const seen = new Set();
  const invalidate = () => { needsRender = true; };
  const byId = (id) => objects.find((o) => o.id === id);

  // ------------------------------------------------------------ objects
  function addObj(type, x, y, angle = 0, params = {}) {
    const o = { id: 'o' + nextId++, type, x, y, angle, params: { ...clone(DEFAULTS[type] || {}), ...clone(params) } };
    objects.push(o);
    return o;
  }

  function addBoard(presetId, x, y, angle = 0, circuitJson) {
    if (!circuits) {
      ctx.toast(circuitsState === 'missing' ? 'Circuit boards are not available yet' : 'Circuit boards are still loading…');
      return null;
    }
    const preset = presetId ? (circuits.PRESETS || []).find((p) => p.id === presetId) : null;
    let circuit;
    try { circuit = circuits.createCircuit(circuitJson ? clone(circuitJson) : preset ? clone(preset.circuit) : undefined); }
    catch (err) { console.error(err); ctx.toast('Could not create that circuit'); return null; }
    const o = { id: 'o' + nextId++, type: 'board', x, y, angle, params: {}, circuit, name: preset ? preset.name : 'Circuit board' };
    objects.push(o);
    syncPorts(o);
    return o;
  }

  // keep one bench device per circuit port (light-in on the left edge, light-out on the right)
  function syncPorts(board) {
    if (!circuits) return;
    let ports = [];
    try { ports = circuits.listPorts(board.circuit) || []; } catch (err) { console.error(err); }
    const keep = new Set(ports.map((p) => p.portId));
    const existing = objects.filter((o) => o.boardId === board.id);
    objects = objects.filter((o) => o.boardId !== board.id || keep.has(o.portId));
    if (selId && !byId(selId)) selId = null;
    const c = Math.cos(board.angle), s = Math.sin(board.angle);
    const sides = [[ports.filter((p) => p.kind === 'light-in'), -1], [ports.filter((p) => p.kind === 'light-out'), 1]];
    for (const [list, sideSign] of sides) {
      list.forEach((p, i) => {
        const d = existing.find((o) => o.portId === p.portId);
        if (d) { d.label = p.label; d.ptype = p.type; return; }
        const ly = (i - (list.length - 1) / 2) * 36, lx = sideSign * (BOARD_W / 2 + 40);
        objects.push({
          id: 'o' + nextId++, type: p.kind === 'light-in' ? 'port-in' : 'port-out',
          x: board.x + lx * c - ly * s, y: board.y + lx * s + ly * c, angle: board.angle + (sideSign < 0 ? Math.PI : 0),
          params: {}, boardId: board.id, portId: p.portId, label: p.label || p.portId, ptype: p.type,
        });
      });
    }
    dirty = true;
  }

  const devicesOf = (b) => objects.filter((o) => o.boardId === b.id);
  const rtOf = (b) => { let r = boardRT.get(b.id); if (!r) { r = { thumb: null, res: null, err: null }; boardRT.set(b.id, r); } return r; };

  // ------------------------------------------------------------ undo
  function snapshot() {
    return JSON.stringify({
      nextId,
      objects: objects.map((o) => ({ id: o.id, type: o.type, x: o.x, y: o.y, angle: o.angle, params: o.params,
        boardId: o.boardId, portId: o.portId, label: o.label, ptype: o.ptype, name: o.name, circuit: o.circuit })),
    });
  }
  function restore(str) {
    const d = JSON.parse(str);
    nextId = d.nextId;
    objects = d.objects.map((o) => {
      if (o.type === 'board' && circuits && o.circuit) { try { o.circuit = circuits.createCircuit(o.circuit); } catch (_) { /* keep JSON */ } }
      return o;
    });
    for (const id of [...boardRT.keys()]) if (!byId(id)) boardRT.delete(id);
    if (selId && !byId(selId)) selId = null;
    dirty = true; thumbAt = 0;
    renderPanel();
  }
  function pushUndo(snap) { undoStack.push(snap); if (undoStack.length > 60) undoStack.shift(); redoStack.length = 0; }
  const checkpoint = () => pushUndo(snapshot());
  function undo() {
    if (!undoStack.length) { ctx.toast('Nothing to undo'); return; }
    redoStack.push(snapshot()); restore(undoStack.pop()); ctx.sfx.click();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot()); restore(redoStack.pop()); ctx.sfx.click();
  }

  // ------------------------------------------------------------ geometry helpers
  function localBounds(o) {
    if (o.type === 'lamp') return [-14, -14, 14, 15];
    if (o.type === 'sun') { const w = Math.max(paramsOf(o).width / 2, 20); return [-36, -w, 4, w]; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const part of localParts(o)) for (const pc of part.pieces) for (const [x, y] of piecePoints(pc, 8)) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!isFinite(x0)) return [-10, -10, 10, 10];
    if (x1 - x0 < 10) { const m = (x0 + x1) / 2; x0 = m - 5; x1 = m + 5; }
    if (y1 - y0 < 10) { const m = (y0 + y1) / 2; y0 = m - 5; y1 = m + 5; }
    return [x0, y0, x1, y1];
  }
  function toLocal(o, wx, wy) {
    const c = Math.cos(o.angle), s = Math.sin(o.angle), dx = wx - o.x, dy = wy - o.y;
    return [dx * c + dy * s, -dx * s + dy * c];
  }
  function hitTest(wx, wy) {
    const pad = (6 * dpr) / cam.zoom;
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      const [lx, ly] = toLocal(o, wx, wy);
      const b = localBounds(o);
      if (lx >= b[0] - pad && lx <= b[2] + pad && ly >= b[1] - pad && ly <= b[3] + pad) return o;
    }
    return null;
  }
  function handlePos(o) {
    const b = localBounds(o);
    const r = Math.max(Math.abs(b[2]), Math.abs(b[0]) * 0.2) + (22 * dpr) / cam.zoom;
    return [o.x + Math.cos(o.angle) * r, o.y + Math.sin(o.angle) * r];
  }
  const evPos = (e) => {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr];
  };

  function fit() {
    if (!objects.length) { cam.x = 0; cam.y = 0; cam.zoom = dpr; invalidate(); return; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const o of objects) {
      const b = localBounds(o), c = Math.cos(o.angle), s = Math.sin(o.angle);
      for (const [lx, ly] of [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]) {
        const x = o.x + lx * c - ly * s, y = o.y + lx * s + ly * c;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    const m = 70;
    cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 + 10;
    cam.zoom = Math.max(0.1 * dpr, Math.min(4 * dpr, Math.min(cam.W / (x1 - x0 + 2 * m), (cam.H - 60 * dpr) / (y1 - y0 + 2 * m))));
    invalidate();
  }

  // ------------------------------------------------------------ circuits bridge
  function stepBoards(dt) {
    if (!circuits) return;
    for (const b of objects) {
      if (b.type !== 'board') continue;
      const devs = devicesOf(b);
      const inputs = {};
      for (const d of devs) if (d.type === 'port-in') inputs[d.portId] = trace.detectors[d.id]?.power || 0;
      const rt = rtOf(b);
      let res = null;
      try { res = circuits.stepCircuit(b.circuit, dt, inputs); rt.err = null; }
      catch (err) { rt.err = String(err && err.message || err); if (!rt.logged) { console.error(err); rt.logged = true; } }
      rt.res = res;
      for (const d of devs) {
        if (d.type !== 'port-out') continue;
        const p = res && res.ports && res.ports[d.portId];
        const em = { on: !!(p && p.on && p.power > 0), power: (p && p.power) || 0, wavelength: (p && p.wavelength) || 650 };
        const old = d.emit;
        if (!old || old.on !== em.on || Math.abs(old.power - em.power) > Math.max(1e-5, 0.02 * old.power) || Math.abs(old.wavelength - em.wavelength) > 0.5) {
          d.emit = em; dirty = true;
        }
      }
    }
  }

  function refreshThumbs() {
    for (const b of objects) {
      if (b.type !== 'board') continue;
      const rt = rtOf(b);
      if (!rt.thumb) { rt.thumb = document.createElement('canvas'); rt.thumb.width = 288; rt.thumb.height = 156; }
      const tg = rt.thumb.getContext('2d');
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.clearRect(0, 0, rt.thumb.width, rt.thumb.height);
      if (!circuits) continue;
      try { tg.save(); circuits.drawCircuitThumbnail(tg, b.circuit, 0, 0, rt.thumb.width, rt.thumb.height); tg.restore(); }
      catch (err) { if (!rt.thumbLogged) { console.error(err); rt.thumbLogged = true; } }
    }
  }

  function boardStatus(b) {
    const rt = boardRT.get(b.id);
    if (!circuits || !rt) return 'off';
    if (rt.err || (rt.res && rt.res.summary && rt.res.summary.ok === false)) return 'error';
    return rt.res && rt.res.summary && rt.res.summary.ok ? 'ok' : 'off';
  }

  function openEditor(b) {
    if (!circuits || editing || typeof circuits.openCircuitEditor !== 'function') return;
    const wrap = $('.lab-editor');
    wrap.hidden = false;
    wrap.innerHTML = '<div class="host"></div><button class="btn small back">◂ Back to bench</button>';
    checkpoint();
    editing = { board: b, handle: null, wrap };
    const backBtn = wrap.querySelector('.back');
    backBtn.addEventListener('click', () => { ctx.sfx.click(); closeEditor(true); });
    ctx.sfx.click();
    try {
      const h = circuits.openCircuitEditor(wrap.querySelector('.host'), b.circuit, ctx, {
        onClose: () => closeEditor(false),
        onChange: (c) => { if (c && editing && editing.board === b) b.circuit = c; },
      });
      if (editing) editing.handle = h;
    } catch (err) {
      console.error(err); ctx.toast('The circuit editor failed to open'); closeEditor(false);
    }
  }

  function closeEditor(callClose) {
    if (!editing) return;
    const e = editing;
    editing = null;
    if (callClose) { try { e.handle && e.handle.close && e.handle.close(); } catch (err) { console.error(err); } }
    try { e.handle && e.handle.destroy && e.handle.destroy(); } catch (err) { console.error(err); }
    e.wrap.innerHTML = ''; e.wrap.hidden = true;
    if (objects.includes(e.board)) syncPorts(e.board);
    dirty = true; thumbAt = 0; lastT = 0;
    renderPanel();
  }

  function pickPreset(matchers) {
    const P = circuits.PRESETS || [];
    const hasIn = (p) => { try { return (circuits.listPorts(circuits.createCircuit(clone(p.circuit))) || []).some((q) => q.kind === 'light-in'); } catch (_) { return false; } };
    for (const re of matchers) {
      const hit = P.find((p) => re.test(`${p.id} ${p.name} ${p.description}`) && hasIn(p));
      if (hit) return hit.id;
    }
    const any = P.find(hasIn);
    return any ? any.id : null;
  }

  // ------------------------------------------------------------ tracing + discoveries
  function retrace() {
    try { trace = traceScene(objects, { angles: showAngles }); }
    catch (err) { console.error(err); trace = { segs: [], detectors: {}, screens: {}, events: {}, angles: [] }; }
    const ev = { ...trace.events };
    for (const o of objects) {
      if (o.type === 'port-in' && (trace.detectors[o.id]?.laserPower || 0) > 1e-3) ev.solar = true;
      if (o.type === 'port-out' && o.emit && o.emit.on) ev.circuitLight = true;
    }
    for (const k in ev) {
      if (seen.has(k) || !DISCOVERIES[k]) continue;
      seen.add(k);
      const d = DISCOVERIES[k];
      try {
        if (ctx.state && ctx.state.discover && ctx.state.discover(d.id)) {
          ctx.showDiscovery({ title: d.title, subtitle: d.subtitle, text: d.text, equation: d.equation, color: d.color });
          ctx.sfx.unlock();
        }
      } catch (err) { console.error(err); }
    }
  }

  // ------------------------------------------------------------ rendering
  function drawObjAt(o, extra = {}) {
    g.save();
    D.setWorld(g, cam);
    g.translate(o.x, o.y);
    g.rotate(o.angle);
    if (extra.alpha) g.globalAlpha = extra.alpha;
    const opt = {};
    if (o.type === 'meter' || o.type === 'port-in') opt.reading = trace.detectors[o.id];
    if (o.type === 'board') { const rt = boardRT.get(o.id); opt.thumb = rt && rt.thumb; opt.status = boardStatus(o); }
    D.drawObject(g, o, dpr / cam.zoom, opt);
    D.drawFocalMarks(g, o, dpr / cam.zoom, o.id === selId);
    g.restore();
  }

  function drawCables() {
    for (const d of objects) {
      if (!d.boardId) continue;
      const b = byId(d.boardId);
      if (!b) continue;
      const [lx, ly] = toLocal(b, d.x, d.y);
      const ax = Math.max(-BOARD_W / 2, Math.min(BOARD_W / 2, lx)), ay = Math.max(-BOARD_H / 2, Math.min(BOARD_H / 2, ly));
      const c = Math.cos(b.angle), s = Math.sin(b.angle);
      const [s1x, s1y] = D.worldToScreen(cam, b.x + ax * c - ay * s, b.y + ax * s + ay * c);
      const [s2x, s2y] = D.worldToScreen(cam, d.x, d.y);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.lineCap = 'square';
      g.strokeStyle = '#05070e'; g.lineWidth = 5 * dpr;
      g.beginPath(); g.moveTo(s1x, s1y); g.lineTo(s2x, s2y); g.stroke();
      g.strokeStyle = d.type === 'port-in' ? '#3f7fae' : '#b0603a'; g.lineWidth = 2 * dpr; g.stroke();
      g.fillStyle = '#c9a24a'; g.fillRect(Math.round(s1x - 3 * dpr), Math.round(s1y - 3 * dpr), Math.round(6 * dpr), Math.round(6 * dpr));
    }
  }

  function drawLabels() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const o of objects) {
      const [sx, sy] = D.worldToScreen(cam, o.x, o.y);
      if (sx < -200 || sy < -200 || sx > cam.W + 200 || sy > cam.H + 200) continue;
      const below = (mm) => sy + mm * cam.zoom + 12 * dpr;
      if (o.type === 'meter' || o.type === 'port-in') {
        const r = trace.detectors[o.id];
        const txt = (o.type === 'port-in' ? (o.label || 'sensor') + ': ' : '') + fmtPower(r ? r.power : 0);
        D.drawText(g, txt, sx, below(18), dpr, { align: 'center', size: 11, color: r && r.power > 0 ? '#7fd0ff' : '#8d97c4' });
      } else if (o.type === 'port-out') {
        const em = o.emit;
        D.drawText(g, `${o.label || 'emitter'}: ${em && em.on ? fmtPower(em.power) : 'off'}`, sx, below(12), dpr, { align: 'center', size: 11, color: em && em.on ? '#ff8a5c' : '#8d97c4' });
      } else if (o.type === 'board') {
        const st = boardStatus(o);
        D.drawText(g, o.name + (circuits ? '' : ' (loading…)'), sx, sy - (BOARD_H / 2) * cam.zoom - 12 * dpr, dpr, { align: 'center', size: 12, color: st === 'error' ? '#ff5c5c' : '#7ee0a8' });
      }
      if (o.id === selId) {
        const c = Math.cos(o.angle), s = Math.sin(o.angle);
        for (const [lx, ly, f] of D.focalLabelPoints(o)) {
          if (f == null) continue;
          const [fx, fy] = D.worldToScreen(cam, o.x + lx * c - ly * s, o.y + lx * s + ly * c);
          D.drawText(g, `F  f = ${f.toFixed(0)} mm`, fx + 8 * dpr, fy - 12 * dpr, dpr, { size: 11, color: '#ffd166' });
        }
      }
    }
  }

  function drawSelection() {
    const o = byId(selId);
    if (!o) return;
    const b = localBounds(o), pad = (5 * dpr) / cam.zoom;
    g.save();
    D.setWorld(g, cam);
    g.translate(o.x, o.y); g.rotate(o.angle);
    g.strokeStyle = '#ffd166'; g.lineWidth = (2 * dpr) / cam.zoom; g.setLineDash([(5 * dpr) / cam.zoom, (4 * dpr) / cam.zoom]);
    g.strokeRect(b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad);
    g.restore();
    const [hx, hy] = D.worldToScreen(cam, ...handlePos(o));
    const [cx, cy] = D.worldToScreen(cam, o.x, o.y);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = 'rgba(255,209,102,0.6)'; g.lineWidth = dpr; g.setLineDash([]);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke();
    const s = Math.round(10 * dpr);
    g.fillStyle = '#3b2f12'; g.fillRect(Math.round(hx - s / 2), Math.round(hy - s / 2), s, s);
    g.strokeStyle = '#ffd166'; g.lineWidth = 2 * dpr; g.strokeRect(Math.round(hx - s / 2), Math.round(hy - s / 2), s, s);
  }

  function render() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    D.drawGrid(g, cam);
    drawCables();
    for (const o of objects) drawObjAt(o);
    D.drawBeams(g, cam, trace.segs, dpr);
    D.drawScreenHits(g, cam, trace.screens, dpr);
    if (showAngles) D.drawAngles(g, cam, trace.angles, dpr);
    drawSelection();
    drawLabels();
    if (placing && placing.moved && placing.over) {
      const ghost = { id: '_ghost', type: placing.spec.type, x: placing.wx, y: placing.wy, angle: 0, params: clone(DEFAULTS[placing.spec.type] || {}), name: 'Circuit board' };
      drawObjAt(ghost, { alpha: 0.55 });
    }
  }

  function frame(t) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60;
    lastT = t;
    if (!sized) return;
    // keep feeding bench light to circuits even while the editor is open (it records the inputs)
    stepBoards(dt);
    if (dirty) { dirty = false; retrace(); needsRender = true; }
    if (editing) return;               // bench hidden behind the circuit editor: skip drawing
    if (circuits && t - thumbAt > 250 && objects.some((o) => o.type === 'board')) { thumbAt = t; refreshThumbs(); needsRender = true; }
    if (t - liveAt > 150) { liveAt = t; updateLive(); }
    if (needsRender) { needsRender = false; render(); }
  }

  // ------------------------------------------------------------ palette
  function iconCanvas(type) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 40;
    const ig = c.getContext('2d');
    const o = { id: '_icon', type, x: 0, y: 0, angle: 0, params: clone(DEFAULTS[type] || {}) };
    if (type === 'flashlight') o.params.width = 24;
    if (type === 'sun') o.params.width = 60;
    if (type === 'screen' || type === 'mirror' || type === 'splitter' || type === 'filter' || type === 'grating' || type === 'blocker' || type === 'slit') o.angle = Math.PI / 2;
    if (type === 'fiber') Object.assign(o.params, { lead: 40, radius: 60, bend: 90, width: 12 });
    const b = localBounds(o);
    const c0 = Math.cos(o.angle), s0 = Math.sin(o.angle);
    const pts = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(([x, y]) => [x * c0 - y * s0, x * s0 + y * c0]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    const sc = Math.min(56 / bw, 32 / bh);
    const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
    ig.setTransform(sc, 0, 0, sc, 32 - mx * sc, 20 - my * sc);
    ig.rotate(o.angle);
    try { D.drawObject(ig, o, 1 / sc, {}); } catch (_) { /* icon only */ }
    return c;
  }

  function buildPalette() {
    let html = '';
    for (const grp of GROUPS) {
      html += `<div class="grp-hd">${grp.name}</div><div class="grp" data-grp="${grp.id}">`;
      if (grp.id !== 'circuits') {
        for (const [type, cat] of Object.entries(CATALOG)) {
          if (cat.group === grp.id) html += `<button class="btn lab-item" data-type="${type}" title="${esc(cat.name)}"><span class="ic" data-ic="${type}"></span><span>${esc(cat.name)}</span></button>`;
        }
      }
      html += '</div>';
    }
    html += `<div class="foot"><b>To be expanded</b>Future engineering benches: mechanics, magnetism and motors, waves and sound, thermodynamics.</div>`;
    pal.innerHTML = html;
    pal.querySelectorAll('[data-ic]').forEach((el) => el.replaceWith(iconCanvas(el.dataset.ic)));
    fillCircuitPalette();
  }

  function fillCircuitPalette() {
    const el = pal.querySelector('[data-grp="circuits"]');
    if (!el) return;
    if (circuitsState === 'loading') {
      el.innerHTML = '<button class="btn lab-item loading" disabled><span>Loading…</span></button>';
      return;
    }
    if (circuitsState === 'missing') {
      el.innerHTML = '<div class="muted" style="font-size:12px;line-height:1.4">Circuit boards are not available yet.</div>';
      return;
    }
    let html = `<button class="btn lab-item" data-type="board" title="An empty board to build your own circuit"><span class="ic"></span><span>Blank board</span></button>`;
    for (const p of circuits.PRESETS || []) {
      html += `<button class="btn lab-item" data-type="board" data-preset="${esc(p.id)}" title="${esc(p.description || '')}"><span class="ic"></span><span>${esc(p.name)}</span></button>`;
    }
    el.innerHTML = html;
    el.querySelectorAll('.ic').forEach((ic) => ic.replaceWith(iconCanvas('board')));
  }

  function freeSpot() {
    const k = placeCount++ % 6;
    return [Math.round(cam.x + (k - 2.5) * 22), Math.round(cam.y + ((k % 3) - 1) * 22)];
  }

  function place(spec, x, y) {
    const snap = snapshot();
    let o;
    if (spec.type === 'board') {
      o = addBoard(spec.preset || null, x, y);
      if (!o) return;
    } else {
      o = addObj(spec.type, x, y, 0, {});
    }
    pushUndo(snap);
    selId = o.id;
    dirty = true;
    ctx.sfx.place();
    renderPanel();
  }

  // ------------------------------------------------------------ side panel
  function fieldHtml(f, o) {
    const p = paramsOf(o);
    if (f.kind === 'range') {
      const v = p[f.key];
      return `<div class="fld"><label>${esc(f.label)} <span data-val="${f.key}">${fmtVal(f, v)}</span></label>
        <input type="range" class="${f.spectrum ? 'spec' : ''}" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}"></div>`;
    }
    if (f.kind === 'select') {
      return `<div class="fld"><label>${esc(f.label)}</label><select data-key="${f.key}">${f.options.map(([k, n]) => `<option value="${k}"${p[f.key] === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
    }
    if (f.kind === 'presets') {
      return `<div class="row">${f.items.map(([n, v]) => `<button class="btn small" data-preset-key="${f.key}" data-preset-val="${v}"><span class="sw" style="background:${rgbCss(wavelengthToRGB(v))}"></span> ${esc(n)}</button>`).join('')}</div>`;
    }
    return '';
  }
  function fmtVal(f, v) {
    if (f.pct) return `${Math.round(v * 100)} %`;
    if (f.spectrum) return `${Math.round(v)} nm (${colorName(v)})`;
    return `${Number(v).toFixed(f.step < 1 ? 2 : 0)} ${f.unit}`.trim();
  }
  const findField = (o, key) => (CATALOG[o.type]?.fields || []).find((f) => f.key === key);

  function renderPanel() {
    const o = byId(selId);
    if (!o) {
      const ex = EXPERIMENTS[expIndex];
      side.innerHTML = `
        <div class="nm">${esc(ex ? ex.name : 'Engineering lab')}</div>
        <p>${esc(ex ? ex.text : '')}</p>
        <div class="title">Controls</div>
        <ul class="help">
          <li>Drag a part from the palette onto the bench, or click it to drop it in the middle.</li>
          <li>Drag parts to move them. Rotate with the square handle, the R key (Shift+R back) or Shift+wheel.</li>
          <li>Pan by dragging empty space, right/middle drag or Space+drag. Wheel zooms.</li>
          <li>Del deletes, Ctrl+Z undoes, Ctrl+Y redoes, Ctrl+D duplicates, arrows nudge.</li>
          <li>Double-click a circuit board to open its circuit.</li>
        </ul>
        <p class="muted" style="font-size:13px">Click any part to see the physics behind it.</p>`;
      return;
    }
    const cat = CATALOG[o.type] || { name: o.type, fields: [], info: '' };
    const fs = facts(o);
    let html = `<div class="nm">${esc(cat.name)}${o.label ? ` · ${esc(o.label)}` : ''}${o.type === 'board' ? ` · ${esc(o.name)}` : ''}</div>
      <p>${esc(cat.info)}</p>
      ${cat.formula ? `<div class="formula">${esc(cat.formula)}</div>` : ''}
      <div class="live" data-live></div>
      <div class="facts" data-facts>${fs.map(esc).join('<br>')}</div>`;
    for (const f of cat.fields) html += fieldHtml(f, o);
    const deg = Math.round(normAng(o.angle) / DEG) % 360;
    html += `<div class="fld"><label>Rotation <span data-val="angle">${deg}°</span></label><input type="range" data-key="angle" min="0" max="359" step="1" value="${deg}"></div>`;
    if (o.type === 'board') {
      html += `<div class="row"><button class="btn primary" data-act="open"${circuits ? '' : ' disabled'}>Open circuit</button></div><div class="ports" data-ports></div>`;
    }
    html += `<div class="row">
      <button class="btn small" data-act="rotl">⟲ 15°</button><button class="btn small" data-act="rotr">⟳ 15°</button>
      ${o.boardId ? '' : '<button class="btn small" data-act="dup">Duplicate</button><button class="btn small" data-act="del">Delete</button>'}
    </div>`;
    if (o.boardId) html += '<p class="muted" style="font-size:12px">Linked to its circuit board by a cable. Edit the circuit to add or remove ports.</p>';
    side.innerHTML = html;
    updateLive();
  }

  function updateLive() {
    const o = byId(selId);
    if (!o) return;
    const el = side.querySelector('[data-live]');
    if (!el) return;
    let html = '';
    if (o.type === 'meter' || o.type === 'port-in') {
      const r = trace.detectors[o.id];
      const col = r && r.power > 0 ? rgbCss([r.r / r.power, r.g / r.power, r.b / r.power]) : '#1d3a6a';
      html = `<span class="sw" style="background:${col}"></span> Power: ${fmtPower(r ? r.power : 0)}`;
    } else if (o.type === 'screen') {
      const hits = trace.screens[o.id] || [];
      html = `${hits.length} ray${hits.length === 1 ? '' : 's'} landing, ${fmtPower(hits.reduce((a, h) => a + h.p, 0))}`;
    } else if (o.type === 'port-out') {
      const em = o.emit;
      html = em && em.on ? `<span class="sw" style="background:${rgbCss(wavelengthToRGB(em.wavelength))}"></span> Shining: ${fmtPower(em.power)} at ${Math.round(em.wavelength)} nm` : 'Off (the circuit is not driving it)';
    } else if (o.type === 'board') {
      const rt = boardRT.get(o.id);
      const st = boardStatus(o);
      html = !circuits ? 'Circuit engine loading…' : st === 'error' ? `<span class="err">Problem: ${esc((rt && rt.err) || (rt && rt.res && rt.res.summary && rt.res.summary.error) || 'circuit error')}</span>` : st === 'ok' ? 'Circuit running' : 'Circuit idle';
      const pe = side.querySelector('[data-ports]');
      if (pe) {
        const devs = devicesOf(o);
        pe.innerHTML = devs.length ? devs.map((d) => d.type === 'port-in'
          ? `▸ ${esc(d.label)}: receives ${fmtPower(trace.detectors[d.id]?.power || 0)}`
          : `◂ ${esc(d.label)}: ${d.emit && d.emit.on ? 'emits ' + fmtPower(d.emit.power) : 'off'}`).join('<br>') : 'No light ports. Add a solar cell, photodiode, LDR, LED or laser diode in the circuit to link it to the bench.';
      }
    } else if (o.type === 'laser' || o.type === 'led') {
      html = `<span class="sw" style="background:${rgbCss(wavelengthToRGB(paramsOf(o).wavelength))}"></span> ${colorName(paramsOf(o).wavelength)} light`;
    }
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  function onSideInput(e) {
    const el = e.target;
    const o = byId(selId);
    if (!o || !el.dataset || !el.dataset.key) return;
    const key = el.dataset.key;
    if (el.tagName === 'SELECT') return;
    if (!paramEditing) { checkpoint(); paramEditing = true; }
    const v = parseFloat(el.value);
    if (key === 'angle') {
      o.angle = v * DEG;
      side.querySelector('[data-val="angle"]').textContent = `${v}°`;
    } else {
      o.params[key] = v;
      const f = findField(o, key);
      const lab = side.querySelector(`[data-val="${key}"]`);
      if (lab && f) lab.textContent = fmtVal(f, v);
      const fe = side.querySelector('[data-facts]');
      if (fe) fe.innerHTML = facts(o).map(esc).join('<br>');
    }
    dirty = true;
  }
  function onSideChange(e) {
    const el = e.target;
    const o = byId(selId);
    paramEditing = false;
    if (!o || el.tagName !== 'SELECT') return;
    checkpoint();
    o.params[el.dataset.key] = el.value;
    dirty = true;
    renderPanel();
  }
  function onSideClick(e) {
    const o = byId(selId);
    const pb = e.target.closest('[data-preset-key]');
    if (pb && o) {
      checkpoint();
      o.params[pb.dataset.presetKey] = parseFloat(pb.dataset.presetVal);
      ctx.sfx.click(); dirty = true; renderPanel();
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b || !o) return;
    ctx.sfx.click();
    const act = b.dataset.act;
    if (act === 'open') openEditor(o);
    else if (act === 'rotl' || act === 'rotr') rotateSel(act === 'rotl' ? -15 : 15);
    else if (act === 'del') deleteSel();
    else if (act === 'dup') duplicateSel();
  }

  // ------------------------------------------------------------ actions
  function select(id) {
    if (selId === id) return;
    selId = id;
    renderPanel();
    invalidate();
  }
  function rotateSel(deg) {
    const o = byId(selId);
    if (!o) return;
    checkpoint();
    o.angle = normAng(o.angle + deg * DEG);
    dirty = true;
    syncAngleField(o);
  }
  function syncAngleField(o) {
    const deg = Math.round(normAng(o.angle) / DEG) % 360;
    const inp = side.querySelector('input[data-key="angle"]');
    if (inp) inp.value = deg;
    const lab = side.querySelector('[data-val="angle"]');
    if (lab) lab.textContent = `${deg}°`;
  }
  function deleteSel() {
    const o = byId(selId);
    if (!o) return;
    if (o.boardId) { ctx.toast('This device is linked to a circuit board'); return; }
    checkpoint();
    objects = objects.filter((x) => x !== o && x.boardId !== o.id);
    boardRT.delete(o.id);
    selId = null;
    dirty = true;
    ctx.sfx.click();
    renderPanel();
  }
  function duplicateSel() {
    const o = byId(selId);
    if (!o || o.boardId) return;
    const snap = snapshot();
    let n;
    if (o.type === 'board') n = addBoard(null, o.x + 30, o.y + 30, o.angle, o.circuit);
    else n = addObj(o.type, o.x + 24, o.y + 24, o.angle, o.params);
    if (!n) return;
    if (o.type === 'board') n.name = o.name;
    pushUndo(snap);
    selId = n.id; dirty = true; ctx.sfx.place(); renderPanel();
  }
  function clearBench() {
    if (!objects.length) return;
    checkpoint();
    objects = []; selId = null; boardRT.clear();
    dirty = true; renderPanel();
    ctx.toast('Bench cleared (Ctrl+Z to undo)');
  }

  async function loadExperiment(i, initial = false) {
    const ex = EXPERIMENTS[i];
    if (!ex) return;
    if (ex.needsCircuits && !circuits && circuitsState === 'loading') {
      ctx.toast('Loading circuit boards…');
      try { await circuitsPromise; } catch (_) { /* handled elsewhere */ }
      await Promise.resolve();
      if (destroyed) return;
    }
    if (!initial) checkpoint();
    objects = []; selId = null; boardRT.clear();
    const api = {
      add: (type, x, y, a, p) => addObj(type, x, y, a * DEG, p),
      board: (matchers, x, y) => (circuits ? addBoard(pickPreset(matchers), x, y) : null),
      ports: (b) => ({ ins: devicesOf(b).filter((d) => d.type === 'port-in'), outs: devicesOf(b).filter((d) => d.type === 'port-out') }),
      move: (d, x, y, a) => { d.x = x; d.y = y; d.angle = a * DEG; },
    };
    try { ex.build(api); } catch (err) { console.error(err); }
    if (ex.needsCircuits && !circuits) ctx.toast('Circuit boards are not available yet, so this bench has no board');
    expIndex = i;
    showAngles = !!ex.angles;
    $('[data-bar="angles"]').classList.toggle('on', showAngles);
    if (sized) fit();
    dirty = true;
    renderPanel();
    if (!initial) ctx.toast(ex.name);
  }

  function buildMenu() {
    menu.innerHTML = EXPERIMENTS.map((ex, i) =>
      `<button class="btn small" data-exp="${i}">${i + 1}. ${esc(ex.name)}<small>${esc(ex.text.split('. ')[0])}.</small></button>`).join('');
  }

  // ------------------------------------------------------------ input: palette
  on(pal, 'pointerdown', (e) => {
    const b = e.target.closest('.lab-item[data-type]');
    if (!b || b.disabled || e.button !== 0) return;
    e.preventDefault();
    placing = { spec: { type: b.dataset.type, preset: b.dataset.preset || null }, x0: e.clientX, y0: e.clientY, moved: false, over: false, wx: 0, wy: 0 };
    ctx.sfx.click();
  });
  on(window, 'pointermove', (e) => {
    if (!placing) return;
    if (!placing.moved && Math.hypot(e.clientX - placing.x0, e.clientY - placing.y0) > 5) placing.moved = true;
    const r = cv.getBoundingClientRect();
    placing.over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (placing.over) {
      const [wx, wy] = D.screenToWorld(cam, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr);
      placing.wx = Math.round(wx); placing.wy = Math.round(wy);
    }
    invalidate();
  });
  on(window, 'pointerup', () => {
    if (!placing) return;
    const p = placing;
    placing = null;
    if (p.moved && p.over) place(p.spec, p.wx, p.wy);
    else if (!p.moved) { const [x, y] = freeSpot(); place(p.spec, x, y); }
    invalidate();
  });

  // ------------------------------------------------------------ input: canvas
  on(cv, 'contextmenu', (e) => e.preventDefault());
  on(cv, 'pointerdown', (e) => {
    menu.hidden = true;
    // give keyboard shortcuts back to the bench after using a slider/button
    const ae = document.activeElement;
    if (ae && ae !== document.body && root.contains(ae) && ae.blur) ae.blur();
    const [sx, sy] = evPos(e);
    const [wx, wy] = D.screenToWorld(cam, sx, sy);
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    if (e.button === 1 || e.button === 2 || spaceDown) {
      e.preventDefault();
      drag = { mode: 'pan', sx, sy, cx: cam.x, cy: cam.y };
      cv.style.cursor = 'grabbing';
      return;
    }
    if (e.button !== 0) return;
    const sel = byId(selId);
    if (sel) {
      const [hx, hy] = D.worldToScreen(cam, ...handlePos(sel));
      if (Math.hypot(sx - hx, sy - hy) < 10 * dpr) {
        drag = { mode: 'rotate', o: sel, snap: snapshot(), moved: false };
        return;
      }
    }
    const o = hitTest(wx, wy);
    if (o) {
      select(o.id);
      const linked = o.type === 'board' ? devicesOf(o).map((d) => ({ d, dx: d.x - o.x, dy: d.y - o.y })) : [];
      drag = { mode: 'move', o, ox: wx - o.x, oy: wy - o.y, sx, sy, snap: snapshot(), moved: false, linked };
      cv.style.cursor = 'grabbing';
      return;
    }
    select(null);
    drag = { mode: 'pan', sx, sy, cx: cam.x, cy: cam.y };
  });
  on(cv, 'pointermove', (e) => {
    const [sx, sy] = evPos(e);
    const [wx, wy] = D.screenToWorld(cam, sx, sy);
    if (!drag) {
      if (spaceDown) { cv.style.cursor = 'grab'; return; }
      const sel = byId(selId);
      let cur = 'default';
      if (sel) { const [hx, hy] = D.worldToScreen(cam, ...handlePos(sel)); if (Math.hypot(sx - hx, sy - hy) < 10 * dpr) cur = 'alias'; }
      if (cur === 'default' && hitTest(wx, wy)) cur = 'grab';
      cv.style.cursor = cur;
      return;
    }
    if (drag.mode === 'pan') {
      cam.x = drag.cx - (sx - drag.sx) / cam.zoom;
      cam.y = drag.cy - (sy - drag.sy) / cam.zoom;
      invalidate();
    } else if (drag.mode === 'move') {
      if (!drag.moved && Math.hypot(sx - drag.sx, sy - drag.sy) < 3 * dpr) return;
      drag.moved = true;
      drag.o.x = Math.round((wx - drag.ox) * 2) / 2;
      drag.o.y = Math.round((wy - drag.oy) * 2) / 2;
      for (const l of drag.linked) { l.d.x = drag.o.x + l.dx; l.d.y = drag.o.y + l.dy; }
      dirty = true;
    } else if (drag.mode === 'rotate') {
      drag.moved = true;
      const step = (e.shiftKey ? 15 : 1) * DEG;
      drag.o.angle = normAng(Math.round(Math.atan2(wy - drag.o.y, wx - drag.o.x) / step) * step);
      syncAngleField(drag.o);
      dirty = true;
    }
  });
  const endDrag = () => {
    if (!drag) return;
    if ((drag.mode === 'move' || drag.mode === 'rotate') && drag.moved) { pushUndo(drag.snap); ctx.sfx.place(); }
    drag = null;
    cv.style.cursor = spaceDown ? 'grab' : 'default';
  };
  on(cv, 'pointerup', endDrag);
  on(cv, 'pointercancel', endDrag);
  on(cv, 'dblclick', (e) => {
    const [sx, sy] = evPos(e);
    const o = hitTest(...D.screenToWorld(cam, sx, sy));
    if (o && o.type === 'board') openEditor(o);
  });
  on(cv, 'wheel', (e) => {
    e.preventDefault();
    let delta = e.deltaY || e.deltaX;
    if (e.deltaMode === 1) delta *= 16;
    const [sx, sy] = evPos(e);
    if (e.shiftKey) {
      const o = byId(selId) || hitTest(...D.screenToWorld(cam, sx, sy));
      if (!o) return;
      if (performance.now() - lastWheelRot > 700) checkpoint();
      lastWheelRot = performance.now();
      if (selId !== o.id) select(o.id);
      o.angle = normAng(o.angle + Math.sign(delta) * 5 * DEG);
      syncAngleField(o);
      dirty = true;
      return;
    }
    const [wx, wy] = D.screenToWorld(cam, sx, sy);
    const f = Math.exp(-Math.max(-300, Math.min(300, delta)) * 0.0015);
    cam.zoom = Math.max(0.08 * dpr, Math.min(12 * dpr, cam.zoom * f));
    cam.x = wx - (sx - cam.W / 2) / cam.zoom;
    cam.y = wy - (sy - cam.H / 2) / cam.zoom;
    invalidate();
  }, { passive: false });

  // ------------------------------------------------------------ input: keyboard
  const typing = (t) => t && (t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type !== 'range'));
  on(window, 'keydown', (e) => {
    if (editing || destroyed || typing(e.target)) return;
    const k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    const onRange = e.target && e.target.tagName === 'INPUT';
    if (k === ' ') { if (!onRange) { e.preventDefault(); spaceDown = true; cv.style.cursor = 'grab'; } return; }
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (mod && (k === 'd' || k === 'D')) { e.preventDefault(); duplicateSel(); return; }
    if (mod) return;
    if (k === 'Escape') { if (placing) placing = null; else if (!menu.hidden) menu.hidden = true; else select(null); invalidate(); return; }
    if (onRange) return;
    if (k === 'r' || k === 'R') { rotateSel(e.shiftKey ? -15 : 15); return; }
    if (k === 'Delete' || k === 'Backspace') { if (selId) { e.preventDefault(); deleteSel(); } return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k] && selId) {
      e.preventDefault();
      const o = byId(selId);
      if (performance.now() - lastNudge > 800) checkpoint();
      lastNudge = performance.now();
      const s = e.shiftKey ? 10 : 1;
      o.x += arrows[k][0] * s; o.y += arrows[k][1] * s;
      if (o.type === 'board') for (const d of devicesOf(o)) { d.x += arrows[k][0] * s; d.y += arrows[k][1] * s; }
      dirty = true;
    }
  });
  on(window, 'keyup', (e) => {
    if (e.key === ' ') {
      if (spaceDown && !typing(e.target)) e.preventDefault();
      spaceDown = false;
      if (!drag) cv.style.cursor = 'default';
    }
  });
  on(window, 'blur', () => { spaceDown = false; placing = null; });

  // ------------------------------------------------------------ toolbar, menu, side
  on($('.lab-bar'), 'click', (e) => {
    const b = e.target.closest('[data-bar]');
    if (!b) return;
    ctx.sfx.click();
    const a = b.dataset.bar;
    if (a === 'exp') { menu.hidden = !menu.hidden; return; }
    menu.hidden = true;
    if (a === 'angles') { showAngles = !showAngles; b.classList.toggle('on', showAngles); dirty = true; }
    else if (a === 'undo') undo();
    else if (a === 'redo') redo();
    else if (a === 'fit') fit();
    else if (a === 'clear') clearBench();
  });
  on(menu, 'click', (e) => {
    const b = e.target.closest('[data-exp]');
    if (!b) return;
    ctx.sfx.click();
    menu.hidden = true;
    loadExperiment(+b.dataset.exp);
  });
  on(side, 'input', onSideInput);
  on(side, 'change', onSideChange);
  on(side, 'click', onSideClick);

  // ------------------------------------------------------------ sizing
  const ro = new ResizeObserver(() => {
    dpr = Math.max(1, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(main.clientWidth * dpr)), h = Math.max(1, Math.round(main.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) {
      const oldDpr = cam.W > 1 ? cam.dpr : dpr;
      cv.width = w; cv.height = h;
      cam.W = w; cam.H = h;
      if (!sized) { sized = true; cam.dpr = dpr; fit(); }
      else if (oldDpr !== dpr) { cam.zoom *= dpr / oldDpr; cam.dpr = dpr; }
      invalidate();
    }
  });
  ro.observe(main);

  // ------------------------------------------------------------ circuits module
  Promise.resolve(circuitsPromise).then((mod) => {
    if (destroyed) return;
    const need = ['createCircuit', 'stepCircuit', 'listPorts', 'openCircuitEditor', 'drawCircuitThumbnail'];
    if (!mod || need.some((n) => typeof mod[n] !== 'function')) throw new Error('circuits module is missing part of its API');
    circuits = mod;
    circuitsState = 'ready';
    fillCircuitPalette();
    // boards restored from undo before the module arrived
    for (const o of objects) if (o.type === 'board') { try { o.circuit = circuits.createCircuit(o.circuit); } catch (_) { /* keep */ } syncPorts(o); }
    dirty = true; thumbAt = 0;
    renderPanel();
  }).catch((err) => {
    if (destroyed) return;
    console.warn('[lab] circuit boards unavailable:', err);
    circuitsState = 'missing';
    fillCircuitPalette();
    renderPanel();
  });

  // ------------------------------------------------------------ go
  buildPalette();
  buildMenu();
  let startExp = 0;
  if (params && params.experiment != null) {
    const i = typeof params.experiment === 'number' ? params.experiment : EXPERIMENTS.findIndex((x) => x.id === params.experiment);
    if (i >= 0 && i < EXPERIMENTS.length) startExp = i;
  }
  loadExperiment(startExp, true);
  hint.textContent = 'Drag empty space to pan · wheel zoom · R rotate · Del delete · Ctrl+Z undo';
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      if (destroyed) return;
      closeEditor(true);
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const d of disposers) { try { d(); } catch (_) { /* ignore */ } }
      disposers.length = 0;
      style.remove();
      boardRT.clear();
      root.innerHTML = '';
    },
  };
}
