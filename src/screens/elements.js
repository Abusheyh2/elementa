// Elements screen: periodic table + detail panel with a rotating Bohr atom (owned by elements).
import { createPeriodicTable, elementList, categoryColor, categoryLabel, electronConfig, ORBITAL_COLORS,
  orbitalDiagram, defaultSubshell } from '../ui/periodicTable.js';

const METHOD_LABEL = {
  mining: 'Mining (found native or as a simple mineral)',
  smelting: 'Smelting (heating ore with carbon)',
  'electrolysis-molten': 'Electrolysis of a molten salt',
  'electrolysis-water': 'Electrolysis of a water solution',
  'air-separation': 'Liquid-air separation',
  displacement: 'Displacement by a more reactive metal',
  reactor: 'Made in a nuclear reactor',
  accelerator: 'Made in a particle accelerator',
};
const REFINERY = new Set(['smelting', 'electrolysis-molten', 'electrolysis-water', 'air-separation', 'mining', 'displacement', 'reactor']);

const STYLE_ID = 'es-style';
const MODE_KEY = 'elementa.atomMode';
const CSS = `
.es { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 400px); grid-template-rows: minmax(0, 1fr);
  gap: 16px; padding: 16px; overflow: hidden; scrollbar-color: var(--c-line) var(--c-panel); }
.es-left { min-width: 0; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 4px; }
.es-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.es-top h2 { margin: 0; font-size: 18px; color: var(--c-gold); }
.es-prog { color: var(--c-green); font-size: 15px; }
.es-prog b { font-weight: 500; }
.es-bar { height: 8px; background: var(--c-line-dark); box-shadow: inset 0 0 0 var(--px) var(--c-line); margin-top: -4px; }
.es-bar i { display: block; height: 100%; background: var(--c-green); }
.es-tablebox { width: 100%; max-width: calc((var(--es-h, 600px) - 150px) * 1.75 + 36px); padding: 14px; }
.es-hint { font-size: 13px; color: var(--c-muted); margin: 0; }
.es-detail { min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; margin: 4px; }
.es-head { display: flex; gap: 14px; align-items: center; }
.es-sym { position: relative; flex: none; width: 76px; height: 84px; background: var(--cat); color: #0b0f1c; display: flex; align-items: center; justify-content: center;
  box-shadow: inset -4px -4px 0 rgba(0,0,0,.3), inset 4px 4px 0 rgba(255,255,255,.22); font-size: 36px; font-weight: 500; }
.es-sym small { position: absolute; left: 7px; top: 6px; font-size: 13px; }
.es-sym.locked { background: #0e1322; color: var(--c-muted); box-shadow: inset 0 -4px 0 var(--cat), inset 0 0 0 var(--px) var(--c-line); }
.es-name { font-size: 26px; line-height: 1.1; margin: 0; }
.es-sub { color: var(--c-soft); font-size: 14px; margin-top: 4px; }
.es-badge { display: inline-block; margin-top: 6px; font-family: var(--font-hd); font-size: 11px; padding: 2px 6px 3px; }
.es-badge.on { color: #0b0f1c; background: var(--c-green); }
.es-badge.off { color: var(--c-muted); box-shadow: inset 0 0 0 var(--px) var(--c-line); }
.es-atombox { position: relative; height: 220px; flex: none; background: #090c17; box-shadow: inset 0 0 0 var(--px) var(--c-line), inset 0 0 0 calc(var(--px) * 2) var(--c-line-dark); }
.es-atom { position: absolute; inset: 4px; }
.es-modes { display: flex; gap: 6px; margin-bottom: -4px; }
.es-cap { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--c-muted); margin-top: -6px; }
.es-cap span:last-child { white-space: nowrap; }
.es-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; color: var(--c-soft); margin-top: -4px; }
.es-legend[hidden], .es-orbs[hidden] { display: none; }
.es-orbs { display: flex; flex-direction: column; gap: 8px; }
.es-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.es-chip { font-family: var(--font-body); font-size: 13px; padding: 2px 7px 4px; background: var(--c-panel-2); color: var(--c-text);
  border: var(--px) solid var(--oc, var(--c-line)); cursor: pointer; border-radius: 0; }
.es-chip:hover { background: var(--c-panel-3); }
.es-chip.on { background: var(--oc, var(--c-gold)); color: #0b0f1c; }
.es-boxes { display: flex; flex-wrap: wrap; gap: 6px; }
.es-ob { display: flex; flex-direction: column; align-items: center; gap: 2px; background: none; border: 0; padding: 2px; cursor: pointer;
  color: var(--c-soft); font-family: var(--font-body); border-radius: 0; }
.es-ob .ar { width: 36px; height: 26px; display: flex; align-items: center; justify-content: center; border: var(--px) solid var(--oc);
  background: #090c17; color: var(--c-text); font-size: 16px; letter-spacing: -2px; }
.es-ob .nm { font-size: 12px; white-space: nowrap; }
.es-ob sub, .es-onote sub { font-size: 9px; }
.es-ob:hover .ar { background: var(--c-panel-3); }
.es-ob.on .ar { background: var(--oc); color: #0b0f1c; outline: var(--px) solid var(--c-gold); outline-offset: var(--px); }
.es-onote { font-size: 13px; color: var(--c-muted); margin: 0; line-height: 1.4; }
.es-config .big { font-size: 17px; color: var(--c-text); margin: 0 0 4px; }
.es-config p { overflow-wrap: anywhere; }
.es-stats { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 5px 14px; margin: 0; font-size: 14px; }
.es-stats dt { color: var(--c-muted); }
.es-stats dd { margin: 0; color: var(--c-text); overflow-wrap: anywhere; }
.es-stats .q { color: #7c86b3; letter-spacing: 2px; }
.es-sw { display: inline-block; width: 12px; height: 12px; margin-right: 6px; vertical-align: -1px; box-shadow: 0 0 0 var(--px) var(--c-line-dark); }
.es-eq { color: var(--c-gold); }
.es-box { background: var(--c-panel-2); padding: 10px 12px; box-shadow: inset 0 0 0 var(--px) var(--c-line); }
.es-box .hd { font-size: 12px; margin-bottom: 6px; }
.es-box p { margin: 0; font-size: 14px; line-height: 1.5; color: var(--c-soft); }
.es-fact .hd { color: var(--c-green); }
.es-unlock { box-shadow: inset 0 0 0 var(--px) var(--c-gold); }
.es-unlock .hd { color: var(--c-gold); }
.es-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.es-actions:empty { display: none; }
@media (max-width: 900px) {
  .es { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; overflow-y: auto; gap: 12px; padding: 12px; }
  .es-left, .es-detail { overflow: visible; min-height: auto; }
  .es-tablebox { max-width: none; padding: 8px; }
}
@media (max-width: 480px) {
  .es { padding: 8px; }
  .es-atombox { height: 200px; }
  .es-name { font-size: 22px; }
}
@media (pointer: coarse) {
  .es-chip, .es-ob { min-height: 40px; min-width: 40px; }
}
`;

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID; s.textContent = CSS;
  document.head.appendChild(s);
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeColor = (c) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : null);
const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '');
const swatch = (c) => (safeColor(c) ? `<span class="es-sw" style="background:${safeColor(c)}"></span>` : '');
const Q = '<span class="q">???</span>';
const sup = (k) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);

function fmtTemp(K) {
  if (K == null || !isFinite(K)) return 'Unknown';
  return `${Math.round(K - 273.15)} °C`;
}
function fmtNum(x, digits = 3) {
  if (x == null || !isFinite(x)) return null;
  if (Math.abs(x) > 0 && Math.abs(x) < 0.01) return String(Number(x.toPrecision(3)));
  return String(Number(x.toFixed(digits)));
}
function fmtYear(y) {
  if (y == null) return '';
  return y < 0 ? `${-y} BCE` : String(y);
}
function neutronsOf(el) {
  if (el.neutrons != null) return el.neutrons;
  return el.mass ? Math.max(0, Math.round(el.mass) - el.z) : null;
}

function unlockHint(el) {
  const ore = el.ore ? esc(el.ore.toLowerCase()) : 'its ore';
  switch (el.method) {
    case 'smelting': return `Smelt it in the refinery: heat ${ore} with carbon until the metal runs out.`;
    case 'electrolysis-molten': return 'Melt its salt in the refinery and split the element out with electricity.';
    case 'electrolysis-water': return 'Pull it out of a water solution with electricity in the refinery.';
    case 'air-separation': return 'Cool air in the refinery until it turns liquid, then boil off each gas one by one.';
    case 'accelerator': return 'Too unstable to dig up. Build it atom by atom: fire a beam at a target in the accelerator.';
    case 'reactor': return 'Made inside nuclear reactors when heavy atoms soak up neutrons. Run the reactor in the refinery to make it.';
    case 'mining': return el.phase === 'gas'
      ? 'Collected from natural gas wells and purified by deep cooling. Collect it in the refinery.'
      : `It turns up native or in a simple mineral${el.ore ? ` (${ore})` : ''}. Dig and pan for it in the refinery.`;
    case 'displacement': return 'Freed when a more reactive substance pushes it out of a compound. Extract it in the refinery’s displacement furnace.';
    default: return 'Keep experimenting to discover this element.';
  }
}

function actionButtons(el, primary) {
  if (REFINERY.has(el.method)) return `<button class="btn ${primary ? 'primary' : 'small'}" data-go="refinery">Go to refinery</button>`;
  if (el.method === 'accelerator') return `<button class="btn ${primary ? 'primary' : 'small'}" data-go="accelerator">Go to accelerator</button>`;
  return '';
}

function statsHtml(el, locked) {
  const rows = [];
  const row = (k, v) => rows.push(`<dt>${k}</dt><dd>${v}</dd>`);
  const n = neutronsOf(el);
  const shells = Array.isArray(el.shells) && el.shells.length ? el.shells.join(' · ') : 'Unknown';
  if (locked) {
    row('Protons / neutrons', `${el.z} p · ${Q}`);
    row('Electron shells', Q);
    row('Atomic mass', Q);
    row('Phase at 25 °C', Q);
    row('Melting point', Q);
    row('Boiling point', Q);
    row('Density', Q);
    row('Flame color', Q);
    row('Radioactive', Q);
    row('Found in', Q);
    row('Extracted by', esc(METHOD_LABEL[el.method] || 'Unknown'));
    return `<dl class="es-stats">${rows.join('')}</dl>`;
  }
  row('Protons / neutrons', `${el.z} p · ${n ?? '?'} n`);
  row('Electron shells', esc(shells));
  row('Atomic mass', el.mass != null ? `${fmtNum(el.mass)} u` : 'Unknown');
  row('Phase at 25 °C', esc(cap(el.phase) || 'Unknown'));
  row('Melting point', fmtTemp(el.meltK));
  row('Boiling point', fmtTemp(el.boilK));
  row('Density', el.density != null ? `${fmtNum(el.density)} g/cm³` : 'Unknown');
  row('Electronegativity', el.electronegativity != null ? fmtNum(el.electronegativity, 2) : 'None');
  const hasFlame = safeColor(el.flame) && el.flameName !== 'none';
  row('Flame color', hasFlame ? `${swatch(el.flame)}${esc(el.flameName || 'Colored flame')}`
    : esc(el.flameName && el.flameName !== 'none' ? el.flameName : 'No distinctive color'));
  if (safeColor(el.glow)) row('Glow', `${swatch(el.glow)}${el.radioactive ? 'Radioactive glow' : 'Glows when electrified'}`);
  row('Radioactive', el.radioactive ? `Yes · half-life ${esc(el.halfLife || 'unknown')}` : 'No, stable');
  row('Found in', el.ore ? `${swatch(el.oreColor)}${esc(el.ore)}` : 'Unknown');
  row('Extracted by', esc(METHOD_LABEL[el.method] || 'Unknown'));
  if (el.equation) row('Key equation', `<span class="es-eq">${esc(el.equation)}</span>`);
  const who = el.discoveredBy ? esc(el.discoveredBy) : 'Unknown';
  row('Discovered', el.year != null ? `${who}, ${fmtYear(el.year)}` : who);
  return `<dl class="es-stats">${rows.join('')}</dl>`;
}

let cleanup = null;

export default {
  id: 'elements',

  mount(root, ctx, params = {}) {
    injectStyle();
    const wrap = document.createElement('div');
    wrap.className = 'es';
    wrap.innerHTML = `
      <section class="es-left">
        <div class="es-top"><h2 class="hd">Periodic table</h2><span class="es-prog"></span></div>
        <div class="es-bar"><i></i></div>
        <div class="panel es-tablebox"></div>
        <p class="es-hint">Click any tile to inspect it. Locked tiles show how to discover them.</p>
      </section>
      <aside class="panel es-detail" aria-live="polite">
        <div class="es-head"></div>
        <div class="es-modes" role="group" aria-label="Atom model">
          <button class="btn small" data-mode="bohr">Bohr model</button>
          <button class="btn small" data-mode="cloud">Electron cloud</button>
        </div>
        <div class="es-atombox"><div class="es-atom"></div></div>
        <div class="es-cap"><span class="es-cap-t"></span><span>Drag to rotate</span></div>
        <div class="es-legend" hidden>${['s', 'p', 'd', 'f'].map((k) => `<span>${swatch(ORBITAL_COLORS[k])}${k}</span>`).join('')}<span class="muted">light / dark = + / − phase</span></div>
        <div class="es-orbs" hidden></div>
        <div class="es-box es-config"></div>
        <div class="es-info"></div>
      </aside>`;
    root.appendChild(wrap);

    const $ = (s) => wrap.querySelector(s);
    const prog = $('.es-prog'), bar = $('.es-bar i'), head = $('.es-head'), info = $('.es-info'), atomEl = $('.es-atom');
    const capT = $('.es-cap-t'), legend = $('.es-legend'), configEl = $('.es-config'), modesEl = $('.es-modes');
    const orbsEl = $('.es-orbs');
    let orbSel = { sub: 'all', orb: null };
    let curEl = null, curLocked = true;

    // Orbital picker: subshell chips + Hund's-rule box diagram for the chosen subshell.
    function renderOrbs() {
      orbsEl.hidden = mode !== 'cloud';
      if (orbsEl.hidden || !curEl) return;
      if (curLocked) {
        orbsEl.innerHTML = '<p class="es-onote">Discover this element to explore its orbitals.</p>';
        return;
      }
      const diag = orbitalDiagram(curEl);
      const chip = (sub, label, color, on) => `<button class="es-chip${on ? ' on' : ''}" data-sub="${sub}"${color ? ` style="--oc:${color}"` : ''}>${label}</button>`;
      let html = '<div class="es-chips">' + chip('all', 'All', null, orbSel.sub === 'all')
        + diag.map((s) => chip(s.label, s.label + sup(s.count), ORBITAL_COLORS[s.type], orbSel.sub === s.label)).join('') + '</div>';
      const s = diag.find((x) => x.label === orbSel.sub);
      if (s) {
        const oc = ORBITAL_COLORS[s.type];
        html += '<div class="es-boxes">' + s.orbitals.map((o) => `<button class="es-ob${orbSel.orb === o.i ? ' on' : ''}" data-orb="${o.i}" style="--oc:${oc}"
          title="${o.occ === 2 ? '2 electrons, paired' : o.occ === 1 ? '1 electron' : 'Empty'}"><span class="ar">${o.occ === 2 ? '↑↓' : o.occ === 1 ? '↑' : ''}</span>
          <span class="nm">${s.n}${s.type}${o.sub ? `<sub>${esc(o.sub)}</sub>` : ''}</span></button>`).join('') + '</div>';
        let note;
        if (orbSel.orb != null && s.orbitals[orbSel.orb]) {
          const o = s.orbitals[orbSel.orb];
          const name = `${s.n}${s.type}${o.sub ? `<sub>${esc(o.sub)}</sub>` : ''}`;
          note = `${name}: ${o.occ === 2 ? '2 electrons with opposite spins' : o.occ === 1 ? '1 electron' : 'empty (shape shown anyway)'}. Each orbital holds at most 2 electrons.`;
        } else {
          const m = s.orbitals.length;
          note = `${s.label}: ${s.count} electron${s.count === 1 ? '' : 's'} in ${m} orbital${m === 1 ? '' : 's'}.`
            + (m > 1 ? ' Electrons spread out one per orbital before they pair up (Hund’s rule). Tap a box to see one orbital.' : '');
        }
        html += `<p class="es-onote">${note}</p>`;
      } else {
        html += '<p class="es-onote">All occupied orbitals together. Pick a subshell to see its orbital shapes.</p>';
      }
      orbsEl.innerHTML = html;
    }
    function onOrbClick(ev) {
      const c = ev.target.closest('[data-sub],[data-orb]');
      if (!c) return;
      ctx.sfx?.click?.();
      if (c.dataset.sub) orbSel = { sub: c.dataset.sub, orb: null };
      else {
        const i = +c.dataset.orb;
        orbSel = { sub: orbSel.sub, orb: orbSel.orb === i ? null : i };
      }
      renderOrbs();
      if (viewer) viewer.setOrbital(orbSel);
    }
    orbsEl.addEventListener('click', onOrbClick);
    let mode = 'bohr';
    try { if (localStorage.getItem(MODE_KEY) === 'cloud') mode = 'cloud'; } catch (_) { /* ignore */ }

    function applyMode() {
      modesEl.querySelectorAll('[data-mode]').forEach((b) => {
        const on = b.dataset.mode === mode;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      capT.textContent = mode === 'cloud' ? 'Electron cloud: where electrons are likely to be (orbitals)' : 'Bohr model, simplified';
      legend.hidden = mode !== 'cloud';
      renderOrbs();
      if (viewer) viewer.setMode(mode);
    }
    function onModeClick(ev) {
      const b = ev.target.closest('[data-mode]');
      if (!b || b.dataset.mode === mode) return;
      ctx.sfx?.click?.();
      mode = b.dataset.mode;
      try { localStorage.setItem(MODE_KEY, mode); } catch (_) { /* ignore */ }
      applyMode();
    }
    modesEl.addEventListener('click', onModeClick);

    // Size the table by the real screen height (the top bar can wrap).
    const ro = new ResizeObserver(() => wrap.style.setProperty('--es-h', `${root.clientHeight || 600}px`));
    ro.observe(root);
    const list = elementList(ctx);
    const lookup = (sym) => {
      if (!sym) return null;
      const real = ctx.bySymbol(sym);
      if (real) return real;
      const e = list.find((x) => x.symbol === sym);   // stub while data is missing
      return e ? (e.el || { z: e.z, symbol: e.symbol, name: e.symbol, category: 'unknown' }) : null;
    };

    let selected = lookup(params.symbol) ? params.symbol : 'Fe';
    let viewer = null;
    let alive = true;

    const table = createPeriodicTable(ctx, { compact: false, onSelect: (sym) => show(sym) });
    $('.es-tablebox').appendChild(table.el);

    function updateProgress() {
      const n = ctx.state.unlocked().length;
      prog.innerHTML = `Discovered <b>${n}</b> of 118`;
      bar.style.width = `${Math.min(100, (n / 118) * 100)}%`;
    }

    function show(sym) {
      const el = lookup(sym);
      if (!el) return;
      selected = sym;
      table.select(sym);
      const locked = !ctx.state.isUnlocked(sym);
      const catC = categoryColor(el.category);
      head.innerHTML = `
        <div class="es-sym${locked ? ' locked' : ''}" style="--cat:${catC}"><small>${el.z}</small>${esc(el.symbol)}</div>
        <div>
          <h2 class="es-name">${esc(el.name || el.symbol)}</h2>
          <div class="es-sub">#${el.z} · ${esc(categoryLabel(el.category))}</div>
          <span class="es-badge ${locked ? 'off' : 'on'}">${locked ? 'Locked' : 'Discovered'}</span>
        </div>`;
      let html = '';
      if (locked) {
        html += `<div class="es-box es-unlock"><div class="hd">How to unlock</div><p>${unlockHint(el)}</p>
          <div class="es-actions">${actionButtons(el, true)}</div></div>`;
        html += statsHtml(el, true);
        html += `<div class="es-box es-fact"><div class="hd">Fun fact</div><p class="muted">Discover this element to read its fun fact.</p></div>`;
      } else {
        html += statsHtml(el, false);
        if (el.fact) html += `<div class="es-box es-fact"><div class="hd">Fun fact</div><p>${esc(el.fact)}</p></div>`;
        const btns = actionButtons(el, false);
        if (btns) html += `<div class="es-actions">${btns}</div>`;
      }
      info.innerHTML = html;
      if (locked) {
        configEl.innerHTML = `<div class="hd">Electron configuration</div><p class="big">${Q}</p>`;
      } else {
        const cfg = electronConfig(el);
        configEl.innerHTML = `<div class="hd">Electron configuration</div><p class="big">${esc(cfg.short)}</p>`
          + (cfg.short !== cfg.full ? `<p>${esc(cfg.full)}</p>` : '');
      }
      curEl = el; curLocked = locked;
      orbSel = { sub: locked ? 'all' : defaultSubshell(el), orb: null };
      renderOrbs();
      if (viewer) viewer.setElement(el, { locked, orbital: orbSel });
    }

    function onInfoClick(ev) {
      const b = ev.target.closest('[data-go]');
      if (!b) return;
      ctx.sfx?.click?.();
      ctx.go(b.dataset.go, { symbol: selected });
    }
    info.addEventListener('click', onInfoClick);

    function onKey(ev) {
      if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      const cur = list.find((e) => e.symbol === selected);
      const next = cur && list[cur.z - 1 + (ev.key === 'ArrowRight' ? 1 : -1)];
      if (!next) return;
      ev.preventDefault();
      ctx.sfx?.click?.();
      show(next.symbol);
    }
    window.addEventListener('keydown', onKey);

    const unsub = ctx.state.on('unlock', ({ symbol } = {}) => {
      table.refresh();
      updateProgress();
      if (symbol) table.highlight(symbol);
      if (!symbol || symbol === selected) show(selected);
    });

    updateProgress();
    applyMode();
    show(selected);

    // Load the 3D viewer lazily so a Three.js/CDN problem never breaks the table.
    import('../ui/atomViewer.js').then(({ createAtomViewer }) => {
      if (!alive) return;
      const el = lookup(selected);
      viewer = createAtomViewer(atomEl, el, { locked: !ctx.state.isUnlocked(selected), mode, orbital: orbSel });
    }).catch((e) => {
      console.warn('Atom viewer failed to load', e);
      if (alive) atomEl.innerHTML = '<div class="placeholder" style="font-size:13px">3D view unavailable</div>';
    });

    cleanup = () => {
      alive = false;
      unsub();
      ro.disconnect();
      modesEl.removeEventListener('click', onModeClick);
      orbsEl.removeEventListener('click', onOrbClick);
      window.removeEventListener('keydown', onKey);
      info.removeEventListener('click', onInfoClick);
      viewer?.destroy(); viewer = null;
      table.destroy();
      wrap.remove();
    };
  },

  unmount() {
    if (cleanup) { cleanup(); cleanup = null; }
  },
};
