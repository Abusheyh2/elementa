// Circuit editor: palette, grid schematic with live simulation, parameter/explain side panel,
// oscilloscope, presets, undo. Opens inside `host` (the lab passes a full-screen element).
import { COMPONENTS, COMP_BY_TYPE, CATEGORIES, terminalPositions, partBox, formatSI, parseSI, wavelengthCSS } from './components.js';
import { PRESETS } from './presets.js';
import { getSim, advance, resetSim, computeWireCurrents, FAST_DT, FAST_N, SLOW_DT, SLOW_N } from './solver.js';
import { drawPart, voltColor, PROBE_COLORS, INK, INK_DIM, SEL, circuitBounds } from './draw.js';
import { EXAMPLES, compileProgram } from './chip.js';
import { CSS } from './editor.css.js';
import { FONT_BODY } from '../../../ui/fonts.js';

const PREFIX = {
  battery: 'B', dcsource: 'PSU', acsource: 'AC', isource: 'I', solar: 'SC', resistor: 'R', potentiometer: 'RV', varres: 'VR',
  capacitor: 'C', inductor: 'L', fuse: 'F', transformer: 'T', relay: 'K', diode: 'D', zener: 'Z', npn: 'Q', led: 'LED', bulb: 'LMP',
  motor: 'M', buzzer: 'BZ', laser: 'LD', sevenseg: 'DS', switch: 'S', button: 'BTN', photodiode: 'PD', ldr: 'LDR', ammeter: 'A',
  voltmeter: 'V', probe: 'P', and: 'U', or: 'U', nand: 'U', nor: 'U', xor: 'U', not: 'U', dff: 'U', chip: 'MCU', ground: '',
};
const SHORT = {
  dcsource: 'Supply', acsource: 'AC', isource: 'I source', solar: 'Solar', potentiometer: 'Pot', varres: 'Var. R', transformer: 'Transform.',
  relay: 'Relay', zener: 'Zener', npn: 'NPN', bulb: 'Bulb', motor: 'Motor', laser: 'Laser', sevenseg: '7-seg', button: 'Button',
  photodiode: 'Photodiode', ldr: 'LDR', probe: 'Probe', and: 'AND', or: 'OR', nand: 'NAND', nor: 'NOR', xor: 'XOR', not: 'NOT', dff: 'Flip-flop', chip: 'Chip',
};
const SI_UNITS = new Set(['Ω', 'F', 'H', 'V', 'A', 'W', 'Hz', 'J', 'C']);
const ZOOMS = [10, 12, 14, 16, 20, 24, 28, 32, 40];
const TDIVS = [[0.001, '1 ms'], [0.005, '5 ms'], [0.02, '20 ms'], [0.1, '0.1 s'], [0.5, '0.5 s'], [2, '2 s']];
const VDIVS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const SPEEDS = [[1, '1×'], [0.25, '¼×'], [0.05, '1/20×']];
const LIGHT_IN = new Set(['photodiode', 'ldr', 'solar']);

const DISCOVERIES = {
  lit: { id: 'phys-first-circuit', title: 'First circuit!', text: 'Current only flows round a complete loop. Your loop lit something up.', equation: 'I = V / R', color: '#ffd166' },
  short: { id: 'phys-short', title: 'Short circuit', text: 'A path with almost no resistance lets a huge current flow. Real batteries get hot and wires can melt — fuses exist to stop this.', equation: 'I = ε / r', color: '#ff5c5c' },
  fuse: { id: 'phys-fuse', title: 'Fuse blown', text: 'Too much current heated the fuse wire until it melted and broke the circuit, protecting everything else.', equation: 'P = I²R', color: '#ff8a5c' },
  burn: { id: 'phys-led-burnout', title: 'Burned out!', text: 'Without a resistor an LED takes far too much current and destroys itself. Use R = (V − Vf) / I.', equation: 'R = (V − Vf) / I', color: '#ff5c5c' },
  cap: { id: 'phys-cap-charged', title: 'Capacitor charged', text: 'Charge piled up on the plates until the capacitor voltage matched the supply and the current stopped.', equation: 'Q = CV', color: '#7fd0ff' },
  chip: { id: 'phys-first-program', title: 'Your first program ran', text: 'The chip read your code line by line and switched its outputs. That is what every computer does, billions of times a second.', color: '#ffd166' },
  logic: { id: 'phys-logic', title: 'Logic gate', text: 'Gates turn voltages into 1s and 0s. Combine them and you can add numbers, remember bits and build a computer.', color: '#7fd0ff' },
  laser: { id: 'phys-laser', title: 'Laser light', text: 'Above the threshold current, stimulated emission makes a beam of a single colour.', equation: 'P = η (I − Iₜₕ)', color: '#ff5c5c' },
  motor: { id: 'phys-motor', title: 'Electric motor', text: 'A current in a magnetic field feels a force. The motor turns electrical energy into motion.', equation: 'F = BIL', color: '#7ee0a8' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function openCircuitEditor(host, circuit, ctx = {}, { onClose, onChange } = {}) {
  const S = (name, ...a) => { try { ctx.sfx?.[name]?.(...a); } catch (_) { /* ignore */ } };
  if (!Array.isArray(circuit.parts)) circuit.parts = [];
  if (!Array.isArray(circuit.wires)) circuit.wires = [];
  if (!Number.isFinite(circuit.nextId)) circuit.nextId = 1;

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'ce-root';
  root.innerHTML = `
  <div class="ce-win panel">
    <div class="ce-top">
      <span class="hd ce-title">Circuit board</span>
      <input class="ce-name" maxlength="40" spellcheck="false" title="Circuit name">
      <button class="btn small" data-act="presets">Examples</button>
      <span class="ce-sep"></span>
      <button class="btn small" data-act="pause">Pause</button>
      <button class="btn small" data-act="speed" title="Simulation speed">Speed 1×</button>
      <button class="btn small" data-act="flow" title="Which way the dots move">Conventional current</button>
      <button class="btn small" data-act="reset" title="Discharge capacitors, replace fuses, restart chips">Reset</button>
      <span class="ce-sep"></span>
      <button class="btn small" data-act="undo" title="Undo (Ctrl+Z)">Undo</button>
      <button class="btn small" data-act="clear">Clear</button>
      <span class="ce-spacer"></span>
      <button class="btn small primary" data-act="close" title="Close (Esc)">Close ✕</button>
    </div>
    <div class="ce-body">
      <div class="ce-pal"></div>
      <div class="ce-stage">
        <canvas class="ce-cv"></canvas>
        <div class="ce-mode"><button class="btn small" data-act="build">Build</button><button class="btn small" data-act="play">Play</button></div>
        <div class="ce-zoom"><button class="btn small" data-act="zout">−</button><button class="btn small" data-act="zin">+</button><button class="btn small" data-act="fit">Fit</button></div>
        <div class="ce-tip" hidden></div>
        <div class="ce-status"><span class="ce-hint"></span><span class="ce-err"></span><span class="ce-time"></span></div>
        <div class="ce-menu panel" hidden></div>
      </div>
      <div class="ce-side"></div>
    </div>
    <div class="ce-scope" hidden>
      <div class="ce-scope-hd"><span class="hd">Oscilloscope</span><span class="ce-tdiv"></span><span class="ce-vdiv muted"></span><span class="ce-vals"></span></div>
      <div class="ce-scope-wrap"><canvas></canvas></div>
    </div>
  </div>`;
  host.appendChild(root);

  const $ = (sel) => root.querySelector(sel);
  const cv = $('.ce-cv'), g = cv.getContext('2d');
  const stage = $('.ce-stage'), tip = $('.ce-tip'), side = $('.ce-side'), menu = $('.ce-menu');
  const hintEl = $('.ce-hint'), errEl = $('.ce-err'), timeEl = $('.ce-time');
  const scopeBox = $('.ce-scope'), scv = scopeBox.querySelector('canvas'), sg = scv.getContext('2d');
  const nameIn = $('.ce-name');
  nameIn.value = circuit.name || '';

  const ac = new AbortController();
  const on = (el, ev, fn, opt = {}) => el.addEventListener(ev, fn, { ...opt, signal: ac.signal });

  // ------------------------------------------------------------------ state
  let sim = getSim(circuit);
  sim.editorOpen = true;
  const view = { ox: 40, oy: 40, G: 20 };
  let mode = 'build';           // 'build' | 'play'
  let tool = { kind: 'select' }; // select | place {type, rot} | wire
  let drag = null;
  let selection = null;         // { kind:'part'|'wire', id }
  let hover = null;
  let mouse = { x: -1, y: -1, gx: 0, gy: 0, inside: false };
  let paused = false, speedIdx = 0, electronFlow = false, tdivIdx = 2;
  let destroyed = false, raf = 0, lastT = performance.now(), budget = 1;
  let changeTimer = 0, undo = [];
  let vRange = [0, 5];
  let edgePhase = new Float64Array(0);
  let sparks = new Map();        // part id -> time until
  let lastBuzz = 0, lastSideRead = 0, labels = new Map();
  let W = 0, H = 0, SW = 0, SH = 0, fitted = false;

  // ------------------------------------------------------------------ helpers
  function relabel() {
    labels = new Map();
    const cnt = {};
    for (const p of circuit.parts) {
      const pre = PREFIX[p.type] ?? '';
      if (!pre) continue;
      cnt[pre] = (cnt[pre] || 0) + 1;
      labels.set(p.id, p.label || pre + cnt[pre]);
    }
  }
  const findPart = (id) => circuit.parts.find((p) => p.id === id);
  const findWire = (id) => circuit.wires.find((w) => w.id === id);
  const toGrid = (x, y) => [(x - view.ox) / view.G, (y - view.oy) / view.G];
  const toScreen = (gx, gy) => [Math.round(view.ox + gx * view.G), Math.round(view.oy + gy * view.G)];

  function snapshot() { return JSON.stringify({ parts: circuit.parts, wires: circuit.wires, nextId: circuit.nextId, name: circuit.name }); }
  function pushUndo() { undo.push(snapshot()); if (undo.length > 80) undo.shift(); }
  function doUndo() {
    const s = undo.pop();
    if (!s) { ctx.toast?.('Nothing to undo'); return; }
    const o = JSON.parse(s);
    circuit.parts = o.parts; circuit.wires = o.wires; circuit.nextId = o.nextId; circuit.name = o.name;
    nameIn.value = circuit.name || '';
    if (selection && !(selection.kind === 'part' ? findPart(selection.id) : findWire(selection.id))) selection = null;
    commit(true);
    S('click');
  }
  function commit(structural = true) {
    if (structural) circuit.rev = (circuit.rev || 0) + 1;
    relabel();
    scheduleChange();
    renderSide();
    updateScopeVisibility();
  }
  function scheduleChange() {
    clearTimeout(changeTimer);
    changeTimer = setTimeout(flushChange, 350);
  }
  function flushChange() {
    clearTimeout(changeTimer); changeTimer = 0;
    try { onChange && onChange(circuit); } catch (e) { console.error(e); }
  }
  const newId = (pre) => pre + (circuit.nextId++);

  function normalizeWires() {
    const out = [];
    for (const w of circuit.wires) {
      if (w.x1 === w.x2 && w.y1 === w.y2) continue;
      if (w.x1 !== w.x2 && w.y1 !== w.y2) {
        out.push({ id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y1 });
        out.push({ id: newId('w'), x1: w.x2, y1: w.y1, x2: w.x2, y2: w.y2 });
      } else out.push(w);
    }
    circuit.wires = out;
  }

  // ------------------------------------------------------------------ hit testing (grid units)
  function segDist(px, py, w) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
    const L = dx * dx + dy * dy || 1;
    const t = clamp(((px - w.x1) * dx + (py - w.y1) * dy) / L, 0, 1);
    return Math.hypot(px - (w.x1 + t * dx), py - (w.y1 + t * dy));
  }
  function onWirePoint(x, y) {
    return circuit.wires.some((w) => (w.y1 === w.y2 && y === w.y1 && x >= Math.min(w.x1, w.x2) && x <= Math.max(w.x1, w.x2)) ||
      (w.x1 === w.x2 && x === w.x1 && y >= Math.min(w.y1, w.y2) && y <= Math.max(w.y1, w.y2)));
  }
  function hitTest(gx, gy, opts = {}) {
    if (!opts.noTerm) {
      let best = null, bd = 0.42;
      for (const p of circuit.parts) {
        terminalPositions(p).forEach(([tx, ty], k) => {
          const d = Math.hypot(gx - tx, gy - ty);
          if (d < bd) { bd = d; best = { kind: 'terminal', part: p, k, x: tx, y: ty }; }
        });
      }
      if (best) return best;
    }
    for (let i = circuit.parts.length - 1; i >= 0; i--) {
      const p = circuit.parts[i];
      const b = partBox(p);
      if (gx >= b[0] - 0.15 && gx <= b[2] + 0.15 && gy >= b[1] - 0.15 && gy <= b[3] + 0.15) return { kind: 'part', part: p };
    }
    let bw = null, bd = 0.32;
    for (const w of circuit.wires) { const d = segDist(gx, gy, w); if (d < bd) { bd = d; bw = w; } }
    if (bw) return { kind: 'wire', wire: bw, x: Math.round(gx), y: Math.round(gy) };
    return null;
  }

  // ------------------------------------------------------------------ palette
  function buildPalette() {
    const pal = $('.ce-pal');
    pal.innerHTML = '';
    for (const cat of CATEGORIES) {
      const defs = COMPONENTS.filter((d) => d.category === cat);
      if (!defs.length) continue;
      const h = document.createElement('h4'); h.textContent = cat; pal.appendChild(h);
      const wrap = document.createElement('div'); wrap.className = 'ce-tiles'; pal.appendChild(wrap);
      for (const d of defs) {
        const t = document.createElement('button');
        t.className = 'tile'; t.title = d.name; t.dataset.type = d.type;
        const c = document.createElement('canvas'); c.width = 48; c.height = 30;
        const cg = c.getContext('2d');
        if (d.tool) {
          cg.strokeStyle = INK; cg.lineWidth = 2;
          cg.beginPath(); cg.moveTo(6, 22); cg.lineTo(24, 22); cg.lineTo(24, 8); cg.lineTo(42, 8); cg.stroke();
          cg.fillStyle = SEL; cg.fillRect(4, 20, 4, 4); cg.fillRect(40, 6, 4, 4);
        } else {
          const b = d.box, bw = b[2] - b[0], bh = b[3] - b[1];
          const G = Math.max(3, Math.min(10, Math.floor(Math.min(44 / bw, 26 / bh))));
          drawPart(cg, { type: d.type, x: 0, y: 0, rot: 0, params: d.params }, Math.round(24 - (b[0] + bw / 2) * G), Math.round(15 - (b[1] + bh / 2) * G), G, { ink: INK });
        }
        const s = document.createElement('span'); s.textContent = SHORT[d.type] || d.name;
        t.append(c, s);
        on(t, 'click', () => {
          S('click');
          if (d.tool) tool = tool.kind === 'wire' ? { kind: 'select' } : { kind: 'wire' };
          else tool = tool.kind === 'place' && tool.type === d.type ? { kind: 'select' } : { kind: 'place', type: d.type, rot: 0 };
          setMode('build', true);
          markPalette();
          if (tool.kind === 'place') showExplain(d);
        });
        wrap.appendChild(t);
      }
    }
  }
  function markPalette() {
    root.querySelectorAll('.ce-pal .tile').forEach((t) => {
      const ty = t.dataset.type;
      t.classList.toggle('on', (tool.kind === 'place' && tool.type === ty) || (tool.kind === 'wire' && ty === 'wire'));
    });
  }

  // ------------------------------------------------------------------ side panel
  function showExplain(def) {
    if (selection) return;
    side.innerHTML = `<h3>${esc(def.name)}</h3><div class="ce-explain">${esc(def.explain)}</div>
      <p class="muted" style="font-size:13px">Click on the board to place it. Press <b>R</b> to rotate before placing, <b>Esc</b> to cancel. Hold Shift to place several.</p>`;
  }

  function sliderToVal(m, s) {
    if (m.log) return m.min * Math.pow(m.max / m.min, s / 1000);
    let v = m.min + (m.max - m.min) * s / 1000;
    if (m.step) v = Math.round(v / m.step) * m.step;
    return +v.toFixed(6);
  }
  function valToSlider(m, v) {
    if (m.log) return Math.round(1000 * Math.log(clamp(v, m.min, m.max) / m.min) / Math.log(m.max / m.min));
    return Math.round(1000 * (clamp(v, m.min, m.max) - m.min) / (m.max - m.min));
  }
  const fmtParam = (m, v) => (SI_UNITS.has(m.unit) ? formatSI(v, m.unit) : `${+(+v).toPrecision(4)}${m.unit ? ' ' + m.unit : ''}`);

  function renderSide() {
    if (destroyed) return;
    const sel = selection;
    if (!sel) return renderHelp();
    if (sel.kind === 'wire') {
      const w = findWire(sel.id);
      if (!w) { selection = null; return renderHelp(); }
      side.innerHTML = `<h3>Wire</h3><div class="ce-explain">${esc(COMP_BY_TYPE.wire.explain)}</div>
        <h5>Live</h5><div class="ce-read" data-read></div>
        <div class="ce-actions"><button class="btn small" data-a="del">Delete (Del)</button></div>`;
      side.querySelector('[data-a=del]').onclick = () => deleteSelection();
      updateReadouts(true);
      return;
    }
    const part = findPart(sel.id);
    if (!part) { selection = null; return renderHelp(); }
    const def = COMP_BY_TYPE[part.type];
    let html = `<h3>${esc(labels.get(part.id) || '')} ${esc(def.name)}</h3><div class="ce-explain">${esc(def.explain)}</div>`;
    const keys = Object.keys(def.meta || {});
    if (keys.length) html += '<h5>Settings</h5>';
    for (const k of keys) {
      const m = def.meta[k];
      if (!m) continue;
      if (m.kind === 'program') { html += `<div class="ce-param" data-k="${k}"></div>`; continue; }
      html += `<div class="ce-param" data-k="${k}"></div>`;
    }
    html += `<h5>Live</h5><div class="ce-read" data-read></div>
      <div class="ce-actions">
        <button class="btn small" data-a="rot">Rotate (R)</button>
        <button class="btn small" data-a="del">Delete (Del)</button>
        ${part.type === 'fuse' || part.type === 'led' || part.type === 'laser' ? '<button class="btn small" data-a="fix">Replace part</button>' : ''}
      </div>`;
    side.innerHTML = html;
    for (const k of keys) {
      const m = def.meta[k];
      const box = side.querySelector(`.ce-param[data-k="${k}"]`);
      if (!m || !box) continue;
      buildParam(box, part, k, m);
    }
    side.querySelector('[data-a=rot]').onclick = () => rotateSelection();
    side.querySelector('[data-a=del]').onclick = () => deleteSelection();
    const fix = side.querySelector('[data-a=fix]');
    if (fix) fix.onclick = () => { const st = sim.states.get(part.id); if (st) { st.blown = false; st.T = 0; st.burnt = false; st.heat = 0; } S('click'); };
    updateReadouts(true);
  }

  function buildParam(box, part, k, m) {
    const p = part.params;
    if (m.kind === 'bool') {
      box.innerHTML = `<div class="lbl"><span>${esc(m.label)}</span></div><div class="row"><button class="btn small">${p[k] ? 'On' : 'Off'}</button></div>`;
      const b = box.querySelector('button');
      b.classList.toggle('on', !!p[k]);
      b.onclick = () => { pushUndo(); p[k] = !p[k]; b.textContent = p[k] ? 'On' : 'Off'; b.classList.toggle('on', !!p[k]); S('click'); scheduleChange(); };
      return;
    }
    if (m.kind === 'select') {
      box.innerHTML = `<div class="lbl"><span>${esc(m.label)}</span></div><div class="opts"></div>`;
      const opts = box.querySelector('.opts');
      for (const o of m.options) {
        const b = document.createElement('button');
        b.className = 'btn small' + (p[k] === o ? ' on' : '');
        b.innerHTML = (PROBE_COLORS[o] ? `<span class="ce-swatch" style="background:${PROBE_COLORS[o]}"></span> ` : '') + esc(o);
        b.onclick = () => { pushUndo(); p[k] = o; opts.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); S('click'); scheduleChange(); };
        opts.appendChild(b);
      }
      return;
    }
    if (m.kind === 'program') return buildProgram(box, part, k);
    const isWl = k === 'wl';
    box.innerHTML = `<div class="lbl"><span>${esc(m.label)}</span>${isWl ? `<span class="ce-swatch" style="background:${wavelengthCSS(p[k])}"></span>` : ''}</div>
      <div class="row"><input type="range" min="0" max="1000" step="1"><input type="text" spellcheck="false"></div>`;
    const r = box.querySelector('input[type=range]'), tx = box.querySelector('input[type=text]'), sw = box.querySelector('.ce-swatch');
    r.value = valToSlider(m, +p[k]);
    tx.value = fmtParam(m, +p[k]);
    let undoPushed = false;
    const set = (v) => {
      if (!undoPushed) { pushUndo(); undoPushed = true; }
      if (m.step === 1) v = Math.round(v);
      p[k] = v; tx.value = fmtParam(m, v); tx.classList.remove('bad');
      if (sw) sw.style.background = wavelengthCSS(v);
      scheduleChange();
    };
    r.oninput = () => set(sliderToVal(m, +r.value));
    r.onchange = () => { undoPushed = false; };
    const commitText = () => {
      const v = parseSI(tx.value.replace(m.unit, ''));
      if (!Number.isFinite(v)) { tx.classList.add('bad'); return; }
      const c = clamp(v, m.min, m.max);
      set(c); r.value = valToSlider(m, c); undoPushed = false;
    };
    tx.onkeydown = (e) => { if (e.key === 'Enter') { commitText(); tx.blur(); } e.stopPropagation(); };
    tx.onchange = commitText;
  }

  function buildProgram(box, part, k) {
    box.innerHTML = `<div class="lbl"><span>Program</span><span class="muted">runs every 1 ms</span></div>
      <textarea class="ce-code" spellcheck="false" autocomplete="off"></textarea>
      <div class="ce-errs"></div>
      <h5>Examples</h5><div class="opts"></div>
      <h5>Language</h5>
      <ul class="ce-help">
        <li><b>out1 = 1</b>, <b>count = count + 1</b></li>
        <li><b>toggle out2</b>, <b>wait 200ms</b></li>
        <li><b>every 500ms toggle out3</b></li>
        <li><b>if in1 &gt; 0.5 then out1 = 1 else out1 = 0</b></li>
        <li>blocks: <b>if … then</b> / <b>else</b> / <b>end</b>, <b>while … end</b>, <b>every 1s … end</b></li>
        <li><b>and or not</b>, <b>&gt; &lt; == !=</b>, <b>+ − * / %</b>, <b>bit(x, n)</b>, <b>floor</b>, <b>random()</b>, <b>time</b></li>
        <li>in1–in4 read 0–1 (fraction of supply); out1–out4 take 0–1.</li>
      </ul>`;
    const ta = box.querySelector('textarea'), errs = box.querySelector('.ce-errs'), opts = box.querySelector('.opts');
    ta.value = part.params[k] || '';
    const showErrs = () => {
      const r = compileProgram(ta.value);
      errs.innerHTML = r.ok ? `<div class="okmsg">✓ Program OK${r.writesOut ? '' : ' (it never sets out1–out4)'}</div>`
        : r.errors.map((e) => `<div data-line="${e.line}">Line ${e.line}: ${esc(e.msg)}</div>`).join('');
      errs.querySelectorAll('[data-line]').forEach((d) => {
        d.onclick = () => {
          const ln = +d.dataset.line, lines = ta.value.split('\n');
          let s = 0; for (let i = 0; i < ln - 1; i++) s += lines[i].length + 1;
          ta.focus(); ta.setSelectionRange(s, s + (lines[ln - 1] || '').length);
        };
      });
    };
    let t = 0, pushed = false;
    ta.oninput = () => {
      if (!pushed) { pushUndo(); pushed = true; }
      clearTimeout(t);
      t = setTimeout(() => { part.params[k] = ta.value; pushed = false; scheduleChange(); }, 300);
      showErrs();
    };
    ta.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); ta.oninput(); }
      if (e.key === 'Escape') ta.blur();
    };
    for (const ex of EXAMPLES) {
      const b = document.createElement('button');
      b.className = 'btn small'; b.textContent = ex.name;
      b.onclick = () => { pushUndo(); ta.value = ex.code; part.params[k] = ex.code; showErrs(); S('click'); scheduleChange(); };
      opts.appendChild(b);
    }
    showErrs();
  }

  function renderHelp() {
    side.innerHTML = `<h3>${tool.kind === 'wire' ? 'Wire tool' : 'How to build'}</h3>
      <ul class="ce-help">
        <li>Pick a part on the left, then click the board to <b>place</b> it.</li>
        <li><b>Drag from a terminal</b> (end of a part) to another to draw a wire.</li>
        <li><b>Drag</b> a part to move it. <b>R</b> or right-click rotates, <b>Del</b> deletes.</li>
        <li>Click a part to see what it does and change its values.</li>
        <li>In <b>Play</b> mode click switches, hold buttons, and click light sensors to shine a torch on them.</li>
        <li>Drag empty space to pan, mouse wheel to zoom.</li>
      </ul>
      <h5>Wire colour = voltage</h5>
      <div class="ce-legend"></div><div class="ce-legend-l"><span data-vmin></span><span data-vmax></span></div>
      <h5>Moving dots</h5>
      <p class="ce-help" style="padding:0">Dots show <b>${electronFlow ? 'electron flow' : 'conventional current'}</b> (${electronFlow ? 'electrons move from − to +' : 'from + to −'}). Faster dots mean more current.</p>
      <h5>Circuit</h5><div class="ce-read" data-read></div>`;
    updateReadouts(true);
  }

  function rd(rows) { return rows.map(([a, b, warn]) => `<span>${esc(a)}</span><span class="${warn ? 'warn' : ''}">${esc(b)}</span>`).join(''); }

  function updateReadouts(force) {
    const box = side.querySelector('[data-read]');
    if (!box) return;
    const now = performance.now();
    if (!force && now - lastSideRead < 200) return;
    lastSideRead = now;
    const vmin = side.querySelector('[data-vmin]'), vmax = side.querySelector('[data-vmax]');
    if (vmin) { vmin.textContent = formatSI(vRange[0], 'V'); vmax.textContent = formatSI(vRange[1], 'V'); }
    if (!selection) {
      box.innerHTML = rd([['Parts', String(circuit.parts.length)], ['Wires', String(circuit.wires.length)], ['Time', `${sim.t.toFixed(2)} s`],
        ['Status', sim.summary.ok ? 'running' : (sim.summary.short ? 'short circuit!' : 'error'), !sim.summary.ok]]);
      return;
    }
    if (selection.kind === 'wire') {
      const w = findWire(selection.id);
      const info = w && wireInfo(w);
      box.innerHTML = info ? rd([['Voltage', formatSI(info.v, 'V')], ['Current', formatSI(Math.abs(info.i), 'A')]]) : '';
      return;
    }
    const part = findPart(selection.id);
    if (!part) return;
    box.innerHTML = rd(readouts(part));
  }

  function readouts(part) {
    const st = sim.states.get(part.id);
    const p = part.params;
    if (!st) return [['Status', 'not simulated yet']];
    const V = st.V || 0, I = st.I || 0, P = st.P || 0;
    const base = [['Voltage', formatSI(V, 'V')], ['Current', formatSI(I, 'A')], ['Power', formatSI(P, 'W')]];
    const light = sim.light[part.id] || 0;
    switch (part.type) {
      case 'battery': case 'dcsource': case 'acsource':
        return [['Terminal voltage', formatSI(V, 'V')], ['Current out', formatSI(-I, 'A')], ['Power delivered', formatSI(-P, 'W')],
          ...(part.type === 'dcsource' ? [['Mode', st.cc ? 'current limit (CC)' : 'constant voltage (CV)', st.cc]] : []),
          ...(st.short ? [['Warning', 'short circuit!', true]] : [])];
      case 'capacitor': return [...base, ['Charge Q = CV', formatSI(st.q || 0, 'C')], ['Energy ½CV²', formatSI(0.5 * (+p.C) * V * V, 'J')]];
      case 'inductor': return [...base, ['Energy ½LI²', formatSI(0.5 * (+p.L) * I * I, 'J')]];
      case 'motor': return [...base, ['Speed', `${Math.round(Math.abs(st.w || 0) * 60 / (2 * Math.PI))} rpm`], ['Back-EMF kω', formatSI((+p.k) * (st.w || 0), 'V')]];
      case 'bulb': return [...base, ['Brightness', `${Math.round(100 * Math.max(0, P) / (+p.ratedW || 1))}%`], ['Resistance', formatSI((+p.ratedV) ** 2 / (+p.ratedW), 'Ω')]];
      case 'led': return [...base, ['Brightness', st.burnt ? 'burned out' : `${Math.round(100 * Math.max(0, I) / 0.02)}%`, st.burnt], ['Light output', formatSI(st.burnt ? 0 : Math.max(0, 0.1 * I * V), 'W')]];
      case 'laser': {
        const pw = st.burnt ? 0 : Math.max(0, (+p.slope) * (I - (+p.Ith)));
        return [...base, ['Beam power', formatSI(pw, 'W')], ['State', st.burnt ? 'burned out' : pw > 0 ? 'lasing' : 'below threshold', st.burnt]];
      }
      case 'fuse': return [['Current', formatSI(I, 'A')], ['Heating', st.blown ? 'blown' : `${Math.round(100 * clamp(st.T || 0, 0, 1))}%`, st.blown]];
      case 'ldr': return [...base, ['Resistance', formatSI(st.R || +p.Rdark, 'Ω')], ['Light received', formatSI(light, 'W')]];
      case 'photodiode': case 'solar': return [...base, ['Light received', formatSI(light, 'W')], ['Photocurrent', formatSI((+p.resp) * light, 'A')]];
      case 'npn': {
        const vce = V, sat = vce < 0.25 && st.Ib > 1e-6, off = st.Ib < 1e-7;
        return [['Base current Ib', formatSI(st.Ib || 0, 'A')], ['Collector current Ic', formatSI(I, 'A')], ['Ic / Ib', st.Ib > 1e-9 ? (I / st.Ib).toFixed(0) : '—'],
          ['Vce', formatSI(vce, 'V')], ['State', off ? 'off (cut-off)' : sat ? 'on (saturated)' : 'amplifying (active)']];
      }
      case 'transformer': return [['Primary voltage', formatSI(V, 'V')], ['Secondary voltage', formatSI(st.V2 || 0, 'V')], ['Primary current', formatSI(I, 'A')], ['Secondary current', formatSI(st.I2 || 0, 'A')]];
      case 'relay': return [['Coil current', formatSI(I, 'A')], ['Contacts', st.on ? 'closed' : 'open'], ['Switched current', formatSI(st.Isw || 0, 'A')]];
      case 'and': case 'or': case 'nand': case 'nor': case 'xor': case 'not':
        return [['Inputs', (st.ins || []).slice(0, part.type === 'not' ? 1 : 2).join(' ')], ['Output', st.out ? '1 (high)' : '0 (low)'], ['Output voltage', formatSI(V, 'V')]];
      case 'dff': return [['Q', String(st.q)], ['Q̄', String(st.q ? 0 : 1)], ['Clock', st.clk ? 'high' : 'low']];
      case 'sevenseg': return [['Lit segments', st.seg ? ['a', 'b', 'c', 'd', 'e', 'f', 'g'].filter((_, i) => st.seg[i] > 0.1).join(' ') || 'none' : 'none']];
      case 'chip': {
        const c = st.chip;
        if (!st.prog) return [['Status', 'starting']];
        if (!st.prog.ok) return [['Status', 'program has errors', true]];
        const rows = [['Status', `running (${c.passes} passes)`]];
        const net = sim.net;
        const el = net && net.els.find((e) => e.part === part);
        const vcc = +p.vcc || 5;
        for (let i = 0; i < 4; i++) {
          const n = el ? el.n[i] : -1;
          const v = n >= 0 ? sim.x[n] : 0;
          rows.push([`in${i + 1}`, (v / vcc).toFixed(2)]);
        }
        for (let i = 0; i < 4; i++) rows.push([`out${i + 1}`, (+c.outs[i]).toFixed(2)]);
        Object.keys(c.vars).slice(0, 8).forEach((k) => rows.push([k, String(+(+c.vars[k]).toPrecision(5))]));
        return rows;
      }
      case 'probe': return [['Voltage (to ground)', formatSI(V, 'V')]];
      case 'ammeter': return [['Reading', formatSI(I, 'A')]];
      case 'voltmeter': return [['Reading', formatSI(V, 'V')]];
      case 'ground': return [['Voltage', '0 V (reference)']];
      default: return base;
    }
  }

  // ------------------------------------------------------------------ actions
  function setMode(m, quiet) {
    mode = m;
    $('[data-act=build]').classList.toggle('on', m === 'build');
    $('[data-act=play]').classList.toggle('on', m === 'play');
    stage.classList.toggle('play', m === 'play');
    if (m === 'play') { tool = { kind: 'select' }; markPalette(); }
    if (!quiet) S('click');
    updateHint();
  }
  function rotateSelection() {
    if (tool.kind === 'place') { tool.rot = (tool.rot + 1) % 4; S('click'); return; }
    if (selection?.kind !== 'part') return;
    const p = findPart(selection.id);
    if (!p) return;
    pushUndo();
    const before = terminalPositions(p);
    p.rot = ((p.rot || 0) + 1) % 4;
    const after = terminalPositions(p);
    // keep attached wires attached
    for (const w of circuit.wires) {
      before.forEach(([x, y], k) => {
        if (w.x1 === x && w.y1 === y) { w.x1 = after[k][0]; w.y1 = after[k][1]; }
        else if (w.x2 === x && w.y2 === y) { w.x2 = after[k][0]; w.y2 = after[k][1]; }
      });
    }
    normalizeWires();
    S('click');
    commit();
  }
  function deleteSelection() {
    if (!selection) return;
    pushUndo();
    if (selection.kind === 'part') circuit.parts = circuit.parts.filter((p) => p.id !== selection.id);
    else circuit.wires = circuit.wires.filter((w) => w.id !== selection.id);
    selection = null;
    S('click');
    commit();
  }
  function placePart(type, gx, gy, rot) {
    const def = COMP_BY_TYPE[type];
    pushUndo();
    const p = { id: newId('p'), type, x: gx, y: gy, rot, params: JSON.parse(JSON.stringify(def.params)) };
    circuit.parts.push(p);
    selection = { kind: 'part', id: p.id };
    S('place');
    commit();
    return p;
  }
  function addWire(sx, sy, ex, ey, dir) {
    if (sx === ex && sy === ey) return;
    pushUndo();
    const cx = dir === 'v' ? sx : ex, cy = dir === 'v' ? ey : sy;
    const segs = [[sx, sy, cx, cy], [cx, cy, ex, ey]].filter(([a, b, c, d]) => a !== c || b !== d);
    for (const [x1, y1, x2, y2] of segs) circuit.wires.push({ id: newId('w'), x1, y1, x2, y2 });
    S('click');
    commit();
  }
  function loadPreset(pr) {
    pushUndo();
    const c = JSON.parse(JSON.stringify(pr.circuit));
    circuit.parts = c.parts; circuit.wires = c.wires; circuit.nextId = c.nextId; circuit.name = c.name;
    nameIn.value = circuit.name;
    selection = null;
    resetSimulation();
    commit();
    fitView();
    menu.hidden = true;
    S('click');
    ctx.toast?.(pr.name);
  }
  function resetSimulation() {
    const inputs = sim.lastInputs;
    resetSim(circuit);
    sim = getSim(circuit);
    sim.editorOpen = true;
    sim.lastInputs = inputs || {};
    for (const p of circuit.parts) if (p.type === 'button') p.params.pressed = false;
  }
  function fitView() {
    const b = circuitBounds(circuit);
    if (!b || !W) { view.G = 20; view.ox = Math.round(W / 2 - 10 * 20); view.oy = Math.round(H / 2 - 8 * 20); return; }
    const bw = b[2] - b[0] + 4, bh = b[3] - b[1] + 4;
    let G = ZOOMS[0];
    for (const z of ZOOMS) if (z * bw <= W - 20 && z * bh <= H - 70) G = z;
    view.G = G;
    view.ox = Math.round(W / 2 - ((b[0] + b[2]) / 2) * G);
    view.oy = Math.round((H - 30) / 2 - ((b[1] + b[3]) / 2) * G);
  }
  function zoomAt(dir, sx = W / 2, sy = H / 2) {
    const i = ZOOMS.indexOf(view.G);
    const ni = clamp((i < 0 ? 4 : i) + dir, 0, ZOOMS.length - 1);
    const G = ZOOMS[ni];
    if (G === view.G) return;
    const [gx, gy] = toGrid(sx, sy);
    view.G = G;
    view.ox = Math.round(sx - gx * G); view.oy = Math.round(sy - gy * G);
  }
  function updateHint() {
    let h;
    if (tool.kind === 'place') h = `Click to place ${COMP_BY_TYPE[tool.type].name.toLowerCase()} · R rotate · Esc cancel`;
    else if (tool.kind === 'wire') h = 'Drag between points to draw wires · Esc to stop';
    else if (mode === 'play') h = 'Play: click switches, hold buttons, click light sensors for a torch. Hover anything to measure it.';
    else h = 'Drag from a terminal to wire · drag parts to move · R rotate · Del delete · Ctrl+Z undo';
    hintEl.textContent = h;
  }

  // ------------------------------------------------------------------ top bar
  on(root, 'click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    switch (a) {
      case 'close': close(); break;
      case 'presets': menu.hidden = !menu.hidden; S('click'); break;
      case 'pause': paused = !paused; b.textContent = paused ? 'Resume' : 'Pause'; b.classList.toggle('on', paused); S('click'); break;
      case 'speed': speedIdx = (speedIdx + 1) % SPEEDS.length; b.textContent = 'Speed ' + SPEEDS[speedIdx][1]; S('click'); break;
      case 'flow': electronFlow = !electronFlow; b.textContent = electronFlow ? 'Electron flow' : 'Conventional current'; b.classList.toggle('on', electronFlow); S('click'); if (!selection) renderHelp(); break;
      case 'reset': resetSimulation(); S('click'); renderSide(); break;
      case 'undo': doUndo(); break;
      case 'clear': if (circuit.parts.length || circuit.wires.length) { pushUndo(); circuit.parts = []; circuit.wires = []; selection = null; resetSimulation(); commit(); S('click'); ctx.toast?.('Board cleared (Undo brings it back)'); } break;
      case 'build': setMode('build'); break;
      case 'play': setMode('play'); break;
      case 'zin': zoomAt(1); S('click'); break;
      case 'zout': zoomAt(-1); S('click'); break;
      case 'fit': fitView(); S('click'); break;
    }
  });
  on(nameIn, 'input', () => { circuit.name = nameIn.value; scheduleChange(); });
  on(nameIn, 'keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') nameIn.blur(); });

  menu.innerHTML = '<h3 class="hd" style="font-size:13px;color:var(--c-gold);margin:2px 0 8px">Example circuits</h3>' +
    PRESETS.map((p, i) => `<button class="btn small" data-preset="${i}">${esc(p.name)}<small>${esc(p.description)}</small></button>`).join('') +
    '<p class="muted" style="font-size:12px;margin:4px 0 0">Loading an example replaces this board. Undo brings your circuit back.</p>';
  menu.style.left = '10px'; menu.style.top = '40px';
  on(menu, 'click', (e) => { const b = e.target.closest('[data-preset]'); if (b) loadPreset(PRESETS[+b.dataset.preset]); });

  // ------------------------------------------------------------------ pointer input
  function pointerPos(e) {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * (cv.width / Math.max(1, r.width)), y = (e.clientY - r.top) * (cv.height / Math.max(1, r.height));
    const [gx, gy] = toGrid(x, y);
    mouse = { x, y, gx, gy, inside: true };
    return mouse;
  }
  on(cv, 'contextmenu', (e) => e.preventDefault());
  on(cv, 'pointerdown', (e) => {
    menu.hidden = true;
    const m = pointerPos(e);
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    const sx = Math.round(m.gx), sy = Math.round(m.gy);
    if (e.button === 2) {
      if (tool.kind !== 'select') { tool = { kind: 'select' }; markPalette(); updateHint(); renderSide(); return; }
      const h = hitTest(m.gx, m.gy, { noTerm: true });
      if (h && h.kind === 'part' && mode === 'build') { selection = { kind: 'part', id: h.part.id }; rotateSelection(); }
      return;
    }
    if (e.button === 1) { drag = { kind: 'pan', x0: m.x, y0: m.y, ox: view.ox, oy: view.oy, moved: true }; return; }
    if (mode === 'play') {
      const h = hitTest(m.gx, m.gy, { noTerm: true });
      if (h && h.kind === 'part') {
        const p = h.part;
        if (p.type === 'switch') { p.params.closed = !p.params.closed; S('click'); scheduleChange(); }
        else if (p.type === 'button') { p.params.pressed = true; drag = { kind: 'button', part: p }; S('click'); }
        else if (LIGHT_IN.has(p.type)) { p.params.torch = !p.params.torch; S('blip', p.params.torch ? 880 : 440); scheduleChange(); }
        selection = { kind: 'part', id: p.id };
        renderSide();
        return;
      }
      if (h && h.kind === 'wire') { selection = { kind: 'wire', id: h.wire.id }; renderSide(); return; }
      drag = { kind: 'pan', x0: m.x, y0: m.y, ox: view.ox, oy: view.oy, moved: false };
      return;
    }
    if (tool.kind === 'place') {
      placePart(tool.type, sx, sy, tool.rot);
      if (!e.shiftKey) { tool = { kind: 'select' }; markPalette(); updateHint(); }
      return;
    }
    const h = hitTest(m.gx, m.gy);
    if (h && h.kind === 'terminal') { drag = { kind: 'wire', sx: h.x, sy: h.y, ex: h.x, ey: h.y, dir: null }; return; }
    if (tool.kind === 'wire') { drag = { kind: 'wire', sx, sy, ex: sx, ey: sy, dir: null }; return; }
    if (h && h.kind === 'part') {
      selection = { kind: 'part', id: h.part.id };
      const terms = terminalPositions(h.part);
      const att = [];
      for (const w of circuit.wires) terms.forEach(([x, y]) => { if (w.x1 === x && w.y1 === y) att.push([w, 1]); if (w.x2 === x && w.y2 === y) att.push([w, 2]); });
      drag = { kind: 'move', part: h.part, gx0: m.gx, gy0: m.gy, x0: h.part.x, y0: h.part.y, att: att.map(([w, end]) => [w, end, end === 1 ? w.x1 : w.x2, end === 1 ? w.y1 : w.y2]), moved: false, snap: snapshot() };
      renderSide();
      return;
    }
    if (h && h.kind === 'wire') {
      selection = { kind: 'wire', id: h.wire.id };
      drag = { kind: 'wirepending', sx: h.x, sy: h.y, x0: m.x, y0: m.y, onWire: onWirePoint(h.x, h.y) };
      renderSide();
      return;
    }
    drag = { kind: 'pan', x0: m.x, y0: m.y, ox: view.ox, oy: view.oy, moved: false };
  });
  on(cv, 'pointermove', (e) => {
    const m = pointerPos(e);
    if (!drag) { hover = hitTest(m.gx, m.gy, { noTerm: mode === 'play' }); return; }
    if (drag.kind === 'pan') {
      if (Math.abs(m.x - drag.x0) + Math.abs(m.y - drag.y0) > 3) drag.moved = true;
      view.ox = Math.round(drag.ox + m.x - drag.x0); view.oy = Math.round(drag.oy + m.y - drag.y0);
    } else if (drag.kind === 'move') {
      const dx = Math.round(m.gx - drag.gx0), dy = Math.round(m.gy - drag.gy0);
      if (dx || dy || drag.moved) {
        drag.moved = true;
        drag.part.x = drag.x0 + dx; drag.part.y = drag.y0 + dy;
        for (const [w, end, ox, oy] of drag.att) { if (end === 1) { w.x1 = ox + dx; w.y1 = oy + dy; } else { w.x2 = ox + dx; w.y2 = oy + dy; } }
        circuit.rev = (circuit.rev || 0) + 1;
      }
    } else if (drag.kind === 'wire') {
      drag.ex = Math.round(m.gx); drag.ey = Math.round(m.gy);
      if (!drag.dir && (drag.ex !== drag.sx || drag.ey !== drag.sy)) drag.dir = Math.abs(drag.ex - drag.sx) >= Math.abs(drag.ey - drag.sy) ? 'h' : 'v';
    } else if (drag.kind === 'wirepending') {
      if (Math.abs(m.x - drag.x0) + Math.abs(m.y - drag.y0) > 6 && drag.onWire) drag = { kind: 'wire', sx: drag.sx, sy: drag.sy, ex: Math.round(m.gx), ey: Math.round(m.gy), dir: null };
    }
  });
  const endDrag = () => {
    const d = drag; drag = null;
    if (!d) return;
    if (d.kind === 'pan' && !d.moved && mode === 'build') { if (selection) { selection = null; renderSide(); } }
    if (d.kind === 'pan' && !d.moved && mode === 'play') { selection = null; renderSide(); }
    if (d.kind === 'move' && d.moved) { undo.push(d.snap); if (undo.length > 80) undo.shift(); normalizeWires(); S('place'); commit(); }
    if (d.kind === 'wire') addWire(d.sx, d.sy, d.ex, d.ey, d.dir || 'h');
    if (d.kind === 'button') { d.part.params.pressed = false; }
  };
  on(cv, 'pointerup', endDrag);
  on(cv, 'pointercancel', endDrag);
  on(cv, 'pointerleave', () => { mouse.inside = false; hover = null; });
  on(cv, 'wheel', (e) => {
    e.preventDefault();
    const m = pointerPos(e);
    const h = mode === 'play' ? hitTest(m.gx, m.gy, { noTerm: true }) : null;
    const dir = e.deltaY < 0 ? 1 : -1;
    if (h && h.kind === 'part' && h.part.type === 'potentiometer') { h.part.params.pos = +clamp(h.part.params.pos + dir * 0.05, 0, 1).toFixed(2); scheduleChange(); renderSide(); return; }
    if (h && h.kind === 'part' && h.part.type === 'varres') { const md = COMP_BY_TYPE.varres.meta.R; h.part.params.R = clamp(h.part.params.R * (dir > 0 ? 1.25 : 0.8), md.min, md.max); scheduleChange(); renderSide(); return; }
    zoomAt(dir, m.x, m.y);
  }, { passive: false });

  on(window, 'keydown', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (drag) { drag = null; return; }
      if (!menu.hidden) { menu.hidden = true; return; }
      if (tool.kind !== 'select') { tool = { kind: 'select' }; markPalette(); updateHint(); renderSide(); return; }
      close();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); doUndo(); return; }
    if (e.key === 'r' || e.key === 'R') { if (mode === 'build') rotateSelection(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (mode === 'build') { e.preventDefault(); deleteSelection(); } return; }
    if (e.key === 'w' || e.key === 'W') { tool = tool.kind === 'wire' ? { kind: 'select' } : { kind: 'wire' }; setMode('build', true); markPalette(); updateHint(); }
  }, { capture: true });

  // ------------------------------------------------------------------ resize
  const ro = new ResizeObserver(() => resize());
  ro.observe(stage); ro.observe(scopeBox);
  function resize() {
    const r = stage.getBoundingClientRect();
    const nw = Math.max(50, Math.floor(r.width) - 4), nh = Math.max(50, Math.floor(r.height) - 4);
    if (nw !== W || nh !== H) { W = cv.width = nw; H = cv.height = nh; cv.style.width = nw + 'px'; cv.style.height = nh + 'px'; }
    if (!fitted && W >= 200 && H >= 150) { fitted = true; fitView(); }
    const sr = scopeBox.querySelector('.ce-scope-wrap').getBoundingClientRect();
    const sw = Math.max(10, Math.floor(sr.width)), sh = Math.max(10, Math.floor(sr.height));
    if (sw !== SW || sh !== SH) { SW = scv.width = sw; SH = scv.height = sh; scv.style.width = sw + 'px'; scv.style.height = sh + 'px'; }
  }

  // ------------------------------------------------------------------ wire info
  function edgeVoltage(e) { const n = sim.net.pointNode[e.a]; return n < 0 ? 0 : sim.x[n]; }
  function wireInfo(w) {
    const net = sim.net;
    if (!net) return null;
    const I = sim.edgeI;
    let v = null, i = 0;
    net.edges.forEach((e, k) => { if (e.wire === w.id) { v = edgeVoltage(e); if (Math.abs(I[k]) > Math.abs(i)) i = I[k]; } });
    return v === null ? null : { v, i };
  }

  // ------------------------------------------------------------------ drawing
  function drawGrid() {
    g.fillStyle = '#0b0f1c'; g.fillRect(0, 0, W, H);
    const G = view.G;
    const x0 = Math.floor(-view.ox / G), x1 = Math.ceil((W - view.ox) / G), y0 = Math.floor(-view.oy / G), y1 = Math.ceil((H - view.oy) / G);
    const s = G >= 20 ? 2 : 1;
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const major = gx % 5 === 0 && gy % 5 === 0;
        g.fillStyle = major ? '#2a3150' : '#182036';
        g.fillRect(view.ox + gx * G - (major ? s : 0), view.oy + gy * G - (major ? s : 0), major ? 2 * s : s, major ? 2 * s : s);
      }
    }
  }

  function draw(dtReal, now) {
    drawGrid();
    const G = view.G, net = sim.net;
    const lw = G >= 20 ? 3 : 2;
    let I = null;
    // voltage range (smoothed)
    if (net && sim.x) {
      let mn = 0, mx = 0;
      for (let i = 0; i < sim.nNodes; i++) { const v = sim.x[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
      mn = Math.max(mn, -100); mx = Math.min(mx, 100);
      if (mx - mn < 1) mx = mn + 1;
      vRange[0] += (mn - vRange[0]) * 0.1; vRange[1] += (mx - vRange[1]) * 0.1;
      I = computeWireCurrents(sim);
      if (edgePhase.length !== net.edges.length) edgePhase = new Float64Array(net.edges.length);
    }
    const hoverNode = hover && hover.kind === 'wire' && net ? (() => { const e = net.edges.find((ed) => ed.wire === hover.wire.id); return e ? net.pointNode[e.a] : null; })() : null;
    // wires
    g.lineCap = 'square';
    if (net && net.edges.length) {
      net.edges.forEach((e, k) => {
        const v = edgeVoltage(e);
        const selW = selection && selection.kind === 'wire' && selection.id === e.wire;
        const nodeHi = hoverNode !== null && net.pointNode[e.a] === hoverNode;
        const [x1, y1] = toScreen(e.x1, e.y1), [x2, y2] = toScreen(e.x2, e.y2);
        if (selW || nodeHi) { g.strokeStyle = selW ? SEL : '#e8ecff'; g.lineWidth = lw + 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
        g.strokeStyle = voltColor(v, vRange[0], vRange[1]); g.lineWidth = lw;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      });
      // current dots
      if (I) {
        const dotGap = Math.max(12, G * 0.9);
        g.fillStyle = electronFlow ? '#9fe0ff' : '#ffe08a';
        const ds = G >= 20 ? 4 : 3;
        net.edges.forEach((e, k) => {
          const cur = I[k];
          const a = Math.abs(cur);
          if (a < 1e-6) return;
          const sp = Math.min(140, 26 * Math.log10(1 + a * 1e4)) * (cur > 0 ? 1 : -1) * (electronFlow ? -1 : 1) * (paused ? 0 : 1) * (G / 20);
          edgePhase[k] = (edgePhase[k] + sp * dtReal) % dotGap;
          const [x1, y1] = toScreen(e.x1, e.y1), [x2, y2] = toScreen(e.x2, e.y2);
          const L = Math.hypot(x2 - x1, y2 - y1);
          if (L < 1) return;
          let ph = edgePhase[k]; if (ph < 0) ph += dotGap;
          for (let d = ph; d < L; d += dotGap) {
            const f = d / L;
            g.fillRect(Math.round(x1 + (x2 - x1) * f) - ds / 2, Math.round(y1 + (y2 - y1) * f) - ds / 2, ds, ds);
          }
        });
      }
      // junction dots + open terminals
      const deg = new Uint8Array(net.px.length);
      for (const e of net.edges) { deg[e.a]++; deg[e.b]++; }
      for (let p = 0; p < net.px.length; p++) {
        const d = deg[p] + (net.termAt[p] ? net.termAt[p].length : 0);
        if (d >= 3) {
          const [x, y] = toScreen(net.px[p], net.py[p]);
          g.fillStyle = voltColor(pointV(p), vRange[0], vRange[1]);
          g.fillRect(x - 3, y - 3, 6, 6);
        }
      }
    } else {
      g.strokeStyle = INK_DIM; g.lineWidth = lw;
      for (const w of circuit.wires) { const [x1, y1] = toScreen(w.x1, w.y1), [x2, y2] = toScreen(w.x2, w.y2); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    }
    // parts
    const t = sim.t;
    const termColor = (part, el) => (k) => {
      if (!el) return INK;
      const n = el.n[k];
      return voltColor(n < 0 ? 0 : sim.x[n], vRange[0], vRange[1]);
    };
    const elOf = new Map();
    if (net) for (const el of net.els) elOf.set(el.part.id, el);
    for (const p of circuit.parts) {
      const [ox, oy] = toScreen(p.x, p.y);
      const b = partBox(p);
      if (ox + (b[2] - p.x + 2) * G < 0 || ox + (b[0] - p.x - 2) * G > W || oy + (b[3] - p.y + 2) * G < 0 || oy + (b[1] - p.y - 2) * G > H) continue;
      const el = elOf.get(p.id);
      const selP = selection && selection.kind === 'part' && selection.id === p.id;
      const hov = hover && hover.kind === 'part' && hover.part === p;
      drawPart(g, p, ox, oy, G, { st: el ? el.st : null, selected: selP, colorOf: termColor(p, el), time: t, label: labels.get(p.id), ink: hov ? '#ffffff' : INK });
      if (mode === 'build' && net) {
        terminalPositions(p).forEach(([tx, ty], k) => {
          const pi = net.pts.get(tx + ',' + ty);
          const conn = pi !== undefined && ((net.termAt[pi] && net.termAt[pi].length > 1) || net.edges.some((e) => e.a === pi || e.b === pi));
          if (!conn) { const [sx, sy] = toScreen(tx, ty); g.strokeStyle = INK_DIM; g.lineWidth = 1; g.strokeRect(sx - 2.5, sy - 2.5, 5, 5); }
        });
      }
      const st = el && el.st;
      if (st && (st.short || (sparks.get(p.id) || 0) > now)) drawSparks(ox, oy, G);
    }
    // hover terminal
    if (hover && hover.kind === 'terminal' && mode === 'build') {
      const [sx, sy] = toScreen(hover.x, hover.y);
      g.fillStyle = SEL; g.fillRect(sx - 4, sy - 4, 8, 8);
    }
    // wire preview
    if (drag && drag.kind === 'wire') {
      const dir = drag.dir || 'h';
      const cx = dir === 'v' ? drag.sx : drag.ex, cy = dir === 'v' ? drag.ey : drag.sy;
      const [a, b] = toScreen(drag.sx, drag.sy), [c, d] = toScreen(cx, cy), [e2, f] = toScreen(drag.ex, drag.ey);
      g.strokeStyle = SEL; g.lineWidth = lw; g.setLineDash([6, 4]);
      g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e2, f); g.stroke(); g.setLineDash([]);
      g.fillStyle = SEL; g.fillRect(e2 - 3, f - 3, 6, 6);
    }
    // ghost part
    if (tool.kind === 'place' && mouse.inside) {
      const gx = Math.round(mouse.gx), gy = Math.round(mouse.gy);
      const [ox, oy] = toScreen(gx, gy);
      g.globalAlpha = 0.55;
      drawPart(g, { type: tool.type, x: gx, y: gy, rot: tool.rot, params: COMP_BY_TYPE[tool.type].params }, ox, oy, G, { selected: true });
      g.globalAlpha = 1;
    }
    if (tool.kind === 'wire' && mouse.inside && !drag) {
      const [sx, sy] = toScreen(Math.round(mouse.gx), Math.round(mouse.gy));
      g.fillStyle = SEL; g.fillRect(sx - 3, sy - 3, 6, 6);
    }
    if (!circuit.parts.length) {
      g.fillStyle = INK_DIM; g.font = `16px ${FONT_BODY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Empty board — pick a part on the left, or open Examples', W / 2, H / 2);
    }
  }
  function pointV(p) { const n = sim.net.pointNode[p]; return n < 0 ? 0 : sim.x[n]; }
  function drawSparks(ox, oy, G) {
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2, r0 = G * (0.3 + Math.random() * 0.5), r1 = r0 + G * (0.3 + Math.random() * 0.6);
      g.strokeStyle = Math.random() < 0.5 ? '#fff6c2' : '#ffd166'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(Math.round(ox + Math.cos(a) * r0), Math.round(oy + Math.sin(a) * r0)); g.lineTo(Math.round(ox + Math.cos(a) * r1), Math.round(oy + Math.sin(a) * r1)); g.stroke();
    }
  }

  // ------------------------------------------------------------------ tooltip
  function updateTip() {
    if (!hover || drag || !mouse.inside || tool.kind === 'place') { tip.hidden = true; return; }
    let html = '';
    if (hover.kind === 'part' || hover.kind === 'terminal') {
      const p = hover.part, def = COMP_BY_TYPE[p.type], st = sim.states.get(p.id);
      html = `<b>${esc(labels.get(p.id) || '')} ${esc(def.name)}</b>`;
      if (hover.kind === 'terminal') {
        const el = sim.net && sim.net.els.find((e) => e.part === p);
        const n = el ? el.n[hover.k] : -1;
        html += `<br>terminal ${esc(def.names[hover.k] || '')}: ${formatSI(n < 0 ? 0 : sim.x[n], 'V')}`;
      } else if (st) {
        const rows = readouts(p).slice(0, 4);
        html += '<br>' + rows.map(([a, b]) => `${esc(a)}: ${esc(b)}`).join('<br>');
      }
    } else if (hover.kind === 'wire') {
      const info = wireInfo(hover.wire);
      html = info ? `<b>Wire</b><br>Voltage: ${formatSI(info.v, 'V')}<br>Current: ${formatSI(Math.abs(info.i), 'A')}` : '<b>Wire</b>';
    }
    tip.innerHTML = html;
    tip.hidden = false;
    const tx = mouse.x + 16, ty = mouse.y + 14;
    tip.style.left = Math.min(tx, W - tip.offsetWidth - 6) + 'px';
    tip.style.top = Math.min(ty, H - tip.offsetHeight - 30) + 'px';
  }

  // ------------------------------------------------------------------ oscilloscope
  function updateScopeVisibility() {
    const has = circuit.parts.some((p) => p.type === 'probe');
    if (scopeBox.hidden === has) { scopeBox.hidden = !has; setTimeout(resize, 0); }
  }
  function buildScopeHeader() {
    const box = scopeBox.querySelector('.ce-tdiv');
    box.innerHTML = TDIVS.map(([, l], i) => `<button class="btn small${i === tdivIdx ? ' on' : ''}" data-td="${i}">${l}/div</button>`).join(' ');
    box.onclick = (e) => { const b = e.target.closest('[data-td]'); if (!b) return; tdivIdx = +b.dataset.td; buildScopeHeader(); S('click'); };
  }
  function drawScope() {
    if (scopeBox.hidden || !SW) return;
    const w = SW, h = SH;
    sg.fillStyle = '#07120c'; sg.fillRect(0, 0, w, h);
    sg.fillStyle = '#163222';
    for (let i = 0; i <= 10; i++) sg.fillRect(Math.round(i * (w - 1) / 10), 0, 1, h);
    for (let j = 0; j <= 8; j++) sg.fillRect(0, Math.round(j * (h - 1) / 8), w, 1);
    sg.fillStyle = '#245038'; sg.fillRect(0, Math.round((h - 1) / 2), w, 1);
    const tdiv = TDIVS[tdivIdx][0], win = tdiv * 10;
    const useFast = win <= FAST_N * FAST_DT * 0.999;
    const dt = useFast ? FAST_DT : SLOW_DT;
    const probes = (sim.net ? sim.net.els : []).filter((e) => e.type === 'probe');
    // vertical scale
    let amax = 0;
    const n = Math.round(win / dt);
    for (const el of probes) {
      const st = el.st, ring = useFast ? st.fast : st.slow, idx = useFast ? st.fi : st.si, cnt = Math.min(useFast ? st.fc : st.sc, n), N = ring.length;
      for (let k = 0; k < cnt; k++) { const v = Math.abs(ring[(idx - 1 - k + N * 2) % N]); if (v > amax) amax = v; }
    }
    let vdiv = VDIVS[VDIVS.length - 1];
    for (const d of VDIVS) if (d * 3.8 >= amax) { vdiv = d; break; }
    scopeBox.querySelector('.ce-vdiv').textContent = formatSI(vdiv, 'V') + '/div';
    const vals = [];
    for (const el of probes) {
      const st = el.st, ring = useFast ? st.fast : st.slow, idx = useFast ? st.fi : st.si, cnt = Math.min(useFast ? st.fc : st.sc, n), N = ring.length;
      const col = PROBE_COLORS[el.part.params.color] || PROBE_COLORS.yellow;
      sg.fillStyle = col;
      // min/max per pixel column, newest sample at the right edge
      let lastY = null;
      for (let px = w - 1; px >= 0; px--) {
        const k0 = Math.floor((w - 1 - px) * n / w), k1 = Math.floor((w - px) * n / w);
        if (k0 >= cnt) break;
        let mn = Infinity, mx = -Infinity;
        for (let k = k0; k < Math.max(k0 + 1, Math.min(k1, cnt)); k++) { const v = ring[(idx - 1 - k + N * 2) % N]; if (v < mn) mn = v; if (v > mx) mx = v; }
        let y0 = Math.round(h / 2 - mx / vdiv * (h / 8)), y1 = Math.round(h / 2 - mn / vdiv * (h / 8));
        if (lastY !== null) { y0 = Math.min(y0, lastY); y1 = Math.max(y1, lastY); }
        y0 = clamp(y0, 0, h - 2); y1 = clamp(y1, 0, h - 2);
        sg.fillRect(px, y0, 1, Math.max(2, y1 - y0 + 1));
        lastY = Math.round(h / 2 - (mn + mx) / 2 / vdiv * (h / 8));
      }
      vals.push(`<span style="color:${col}">${esc(labels.get(el.part.id) || 'P')} ${formatSI(st.V || 0, 'V')}</span>`);
    }
    const vb = scopeBox.querySelector('.ce-vals');
    const html = vals.join('');
    if (vb._h !== html) { vb.innerHTML = html; vb._h = html; }
  }

  // ------------------------------------------------------------------ events -> sounds + discoveries
  function handleEvents(now) {
    const evs = sim.events.splice(0);
    for (const ev of evs) {
      if (ev.type === 'short' || ev.type === 'fuse' || ev.type === 'burn') { S('boom'); sparks.set(ev.id, now + 600); }
      if (ev.type === 'chip' || ev.type === 'logic') S('blip', 990);
      discover(ev.type);
    }
    // bulbs count as a first circuit too
    if (!discover.litDone) {
      for (const p of circuit.parts) {
        if (p.type !== 'bulb') continue;
        const st = sim.states.get(p.id);
        if (st && st.P > 0.3 * (+p.params.ratedW || 1)) { discover('lit'); break; }
      }
    }
    // buzzer
    if (now - lastBuzz > 260) {
      const buzzing = circuit.parts.some((p) => p.type === 'buzzer' && Math.abs(sim.states.get(p.id)?.V || 0) > 2);
      if (buzzing && !paused) { S('blip', 1320); lastBuzz = now; }
    }
  }
  function discover(type) {
    const d = DISCOVERIES[type];
    if (!d) return;
    if (type === 'lit') discover.litDone = true;
    try {
      if (ctx.state?.discover?.(d.id)) ctx.showDiscovery?.({ title: d.title, subtitle: 'Physics · circuits', text: d.text, equation: d.equation, color: d.color });
    } catch (_) { /* ignore */ }
  }

  // ------------------------------------------------------------------ loop
  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    const dtReal = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    if (!paused && dtReal > 0) {
      const t0 = performance.now();
      advance(circuit, dtReal * SPEEDS[speedIdx][0] * budget, sim.lastInputs);
      const el = performance.now() - t0;
      budget = el > 16 ? Math.max(0.1, budget * 0.8) : Math.min(1, budget * 1.05);
    }
    try {
      handleEvents(now);
      draw(dtReal, now);
      drawScope();
      updateTip();
      updateReadouts(false);
    } catch (e) { console.error(e); }
    const s = sim.summary;
    const err = s.ok ? (s.warning || '') : s.error || 'error';
    if (errEl.textContent !== err) errEl.textContent = err;
    timeEl.textContent = `t = ${sim.t.toFixed(2)} s${paused ? ' (paused)' : ''}${budget < 0.95 && !paused ? ' (slowed)' : ''}`;
  }

  // ------------------------------------------------------------------ open / close
  let closed = false;
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    ac.abort();
    ro.disconnect();
    if (changeTimer) flushChange();
    for (const p of circuit.parts) if (p.type === 'button') p.params.pressed = false;
    sim.editorOpen = false;
    getSim(circuit).editorOpen = false;
    root.remove();
    style.remove();
  }
  function close() {
    if (closed) return;
    closed = true;
    S('click');
    destroy();
    try { onClose && onClose(); } catch (e) { console.error(e); }
  }

  relabel();
  buildPalette();
  buildScopeHeader();
  setMode('build', true);
  updateScopeVisibility();
  renderSide();
  resize();
  raf = requestAnimationFrame(frame);
  return { close, destroy };
}
