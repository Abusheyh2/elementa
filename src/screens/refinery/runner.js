// Step runner + pixel HUD (step card, action bar, progress, gauge) over the diorama.
import { clamp, purityFrom } from './util.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SEGMENTS = 20;
const AUTO_SPEED = 4;

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function createRunner(hud, { sfx, pitch = 600, onComplete }) {
  const stepEl = h('div', 'panel rf-step');
  const bannerEl = h('div', 'panel rf-banner');
  const gaugeEl = h('div', 'panel rf-gauge');
  const actionsEl = h('div', 'panel rf-actions');
  hud.append(stepEl, bannerEl, gaugeEl, actionsEl);
  bannerEl.hidden = true; gaugeEl.hidden = true;

  let steps = []; let idx = -1; let step = null; let auto = false; let running = false;
  let scores = []; let autoTimer = 0;
  const held = new Set();
  const controls = new Map(); // id -> { el, def, input? }
  let gaugeCfg = null; let gaugeParts = null;
  let progressBlocks = []; let progressLabel = null; let lastProgress = -1;

  // ---------- gauge ----------
  function buildGauge(cfg) {
    gaugeCfg = cfg;
    if (!cfg) { gaugeEl.hidden = true; gaugeParts = null; return; }
    gaugeEl.hidden = false;
    const span = cfg.max - cfg.min;
    const pct = (k) => clamp((k - cfg.min) / span) * 100;
    const marks = (cfg.markers || []).filter((m) => m.k >= cfg.min && m.k <= cfg.max)
      .map((m) => `<div class="rf-mark${m.hl ? ' hl' : ''}" style="bottom:${pct(m.k)}%"><span>${esc(m.label)}</span></div>`).join('');
    const band = cfg.band ? `<div class="rf-band" style="bottom:${pct(cfg.band[0])}%;height:${pct(cfg.band[1]) - pct(cfg.band[0])}%"></div>` : '';
    gaugeEl.innerHTML = `<div class="hd rf-g-title">${esc(cfg.label || 'Temp')}</div>
      <div class="rf-therm">${band}<div class="rf-fill"></div>${marks}</div>
      <div class="rf-g-val hd">-</div>`;
    gaugeParts = { fill: gaugeEl.querySelector('.rf-fill'), val: gaugeEl.querySelector('.rf-g-val'), therm: gaugeEl.querySelector('.rf-therm') };
  }
  function setGauge(v) {
    if (!gaugeParts) return;
    const cfg = gaugeCfg;
    const H = gaugeParts.therm.clientHeight || 200;
    const px = Math.round((clamp((v - cfg.min) / (cfg.max - cfg.min)) * H) / 4) * 4;
    gaugeParts.fill.style.height = px + 'px';
    gaugeParts.fill.style.background = cfg.color ? cfg.color(v) : 'var(--c-orange)';
    const inBand = cfg.band && v >= cfg.band[0] && v <= cfg.band[1];
    gaugeParts.val.textContent = `${(+v).toFixed(cfg.decimals || 0)} ${cfg.unit || 'K'}`;
    gaugeParts.val.classList.toggle('ok', !!inBand);
  }

  // ---------- step card ----------
  function renderStepCard() {
    const chips = steps.map((s, i) => `<span class="rf-chip${i < idx ? ' done' : i === idx ? ' on' : ''}" title="${esc(s.title)}">${i + 1}</span>`).join('');
    stepEl.innerHTML = `<div class="rf-chips">${chips}${auto ? '<span class="rf-auto hd">Auto</span>' : ''}</div>
      <div class="hd rf-step-title">${esc(step.title)}</div>
      <div class="rf-step-text"></div><div class="rf-status"></div>`;
    stepEl.classList.remove('pop'); void stepEl.offsetWidth; stepEl.classList.add('pop');
    setText(step.text);
  }
  function setText(t) { const e = stepEl.querySelector('.rf-step-text'); if (e) e.innerHTML = esc(t || '').replace(/\n/g, '<br>'); }
  function setStatus(t, tone = '') {
    const e = stepEl.querySelector('.rf-status');
    if (!e) return;
    e.className = 'rf-status ' + tone;
    e.textContent = t || '';
  }

  // ---------- action bar ----------
  function renderActions(defs = [], showProgress = true, label = 'Progress') {
    controls.clear();
    actionsEl.innerHTML = '';
    actionsEl.hidden = !defs.length && !showProgress;
    if (showProgress) {
      const wrap = h('div', 'rf-progress');
      progressLabel = h('span', 'rf-p-label hd', esc(label));
      const bar = h('div', 'rf-p-bar');
      progressBlocks = [];
      for (let i = 0; i < SEGMENTS; i++) { const b = h('i'); bar.appendChild(b); progressBlocks.push(b); }
      wrap.append(progressLabel, bar);
      actionsEl.appendChild(wrap);
      lastProgress = -1;
    } else progressBlocks = [];
    if (!defs.length) return;
    const row = h('div', 'rf-buttons');
    for (const d of defs) {
      if (d.type === 'slider') {
        const lab = h('label', 'rf-slider');
        lab.innerHTML = `<span class="hd">${esc(d.label)}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step || 0.1}" value="${d.value ?? d.min}"><b>${esc(fmt(d, d.value ?? d.min))}</b>`;
        const input = lab.querySelector('input'); const out = lab.querySelector('b');
        input.addEventListener('input', () => { out.textContent = fmt(d, +input.value); step?.action?.(d.id, api, +input.value); });
        row.appendChild(lab);
        controls.set(d.id, { el: lab, def: d, input });
        continue;
      }
      const b = h('button', 'btn' + (d.primary ? ' primary' : ''), esc(d.label));
      b.type = 'button';
      if (d.hold) {
        const up = () => held.delete(d.id);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.disabled) return; held.add(d.id); press(d.id); });
        b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      } else {
        b.addEventListener('click', () => press(d.id));
      }
      row.appendChild(b);
      controls.set(d.id, { el: b, def: d });
    }
    actionsEl.appendChild(row);
  }
  const fmt = (d, v) => (d.format ? d.format(v) : `${(+v).toFixed(1)}${d.unit ? ' ' + d.unit : ''}`);

  function press(id) {
    const c = controls.get(id);
    if (!step || !c || c.el.disabled) return;
    step.action?.(id, api);
  }

  function setProgress(p) {
    const n = Math.round(clamp(p) * SEGMENTS);
    if (n === lastProgress) return;
    lastProgress = n;
    progressBlocks.forEach((b, i) => b.classList.toggle('on', i < n));
  }

  // ---------- keyboard: space/enter = first button ----------
  function firstButton() {
    for (const c of controls.values()) if (c.el.tagName === 'BUTTON' && !c.el.disabled) return c;
    return null;
  }
  function onKey(e) {
    if (e.target?.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    const c = firstButton();
    if (!c) return;
    e.preventDefault();
    if (e.type === 'keydown') {
      if (e.repeat && !c.def.hold) return;
      if (c.def.hold) { if (!held.has(c.def.id)) { held.add(c.def.id); press(c.def.id); } } else press(c.def.id);
    } else held.delete(c.def.id);
  }
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  // ---------- step api ----------
  const api = {
    get auto() { return auto; },
    progress: setProgress,
    temp: setGauge,
    gauge: buildGauge,
    text: setText,
    status: setStatus,
    banner(html) { bannerEl.hidden = !html; if (html) bannerEl.innerHTML = html; },
    held: (id) => held.has(id),
    hold(id, on) { if (on) held.add(id); else held.delete(id); },
    disable(id, on = true) { const c = controls.get(id); if (c) { c.el.disabled = on; if (c.input) c.input.disabled = on; if (on) held.delete(id); } },
    label(id, text) { const c = controls.get(id); if (c && c.el.tagName === 'BUTTON') c.el.textContent = text; },
    setSlider(id, v) { const c = controls.get(id); if (c?.input) { c.input.value = v; c.el.querySelector('b').textContent = fmt(c.def, v); } },
    press,
    score(value, weight, label = '') { scores.push({ value: clamp(value), weight, label }); },
    blip(semi = 0) { sfx.blip(pitch * Math.pow(2, semi / 12)); },
    next() { if (running) advance(); },
  };

  function advance() {
    if (step) { try { step.exit?.(api); } catch (e) { console.error(e); } }
    held.clear();
    idx++;
    if (idx >= steps.length) {
      running = false; step = null;
      buildGauge(null); api.banner(null);
      onComplete?.({ purity: purityFrom(scores), scores, auto });
      return;
    }
    step = steps[idx];
    autoTimer = 0;
    stepEl.hidden = false;
    renderStepCard();
    renderActions(step.controls || [], step.progress !== false, step.progressLabel || 'Progress');
    buildGauge(step.gauge || null);
    setProgress(0);
    step.enter?.(api);
  }

  return {
    get speed() { return running && auto ? AUTO_SPEED : 1; },
    get running() { return running; },
    start(list, opts = {}) {
      steps = list; idx = -1; step = null; scores = []; auto = !!opts.auto; running = true;
      advance();
    },
    update(dt) {
      if (!running || !step) return;
      if (auto) {
        if (step.auto) step.auto(dt, api);
        else {
          autoTimer += dt;
          if (autoTimer > 0.35) { autoTimer = 0; const c = firstButton(); if (c) press(c.def.id); }
        }
      }
      step?.update?.(dt, api);
    },
    showIntro({ title, kicker, text, buttons = [] }) {
      running = false; step = null; steps = [];
      buildGauge(null); api.banner(null);
      stepEl.hidden = false;
      stepEl.innerHTML = `<div class="rf-kicker hd">${esc(kicker || '')}</div><div class="hd rf-step-title">${esc(title)}</div><div class="rf-step-text">${esc(text || '').replace(/\n/g, '<br>')}</div>`;
      stepEl.classList.remove('pop'); void stepEl.offsetWidth; stepEl.classList.add('pop');
      renderActions([], false);
      if (buttons.length) {
        actionsEl.hidden = false;
        const row = h('div', 'rf-buttons');
        for (const b of buttons) {
          const el = h('button', 'btn' + (b.primary ? ' primary' : ''), esc(b.label));
          el.type = 'button';
          el.addEventListener('click', () => { sfx.click(); b.onClick(); });
          row.appendChild(el);
        }
        actionsEl.appendChild(row);
      }
    },
    hide() { stepEl.hidden = true; actionsEl.hidden = true; gaugeEl.hidden = true; bannerEl.hidden = true; },
    show() { stepEl.hidden = false; },
    stop() {
      if (step) { try { step.exit?.(api); } catch (e) { console.error(e); } }
      running = false; step = null; held.clear();
    },
    destroy() {
      this.stop();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      hud.innerHTML = '';
    },
  };
}
