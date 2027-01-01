// Refinery screen: extract elements from their sources in small interactive 3D dioramas.
import * as THREE from 'three';
import { createStage, lambert, box, makeLabel } from './stage.js';
import { createRunner } from './runner.js';
import { platform } from './kit.js';
import { METHODS, METHOD_ORDER, REFINABLE, FALLBACK } from './data.js';
import { pitchForMass, gradeFor, colorOr } from './util.js';
import { buildFurnace } from './scenes/furnace.js';
import { buildElectrolysis } from './scenes/electrolysis.js';
import { buildAirSep } from './scenes/airsep.js';
import { buildMining } from './scenes/mining.js';

const BUILDERS = { furnace: buildFurnace, electrolysis: buildElectrolysis, airsep: buildAirSep, mining: buildMining };
const BEST_KEY = 'elementa.refinery.best.v1';
const SCORE_NAMES = { heat: 'Furnace heat', pour: 'Pour', melt: 'Melting', current: 'Current', tap: 'Tap timing' };
const CHECK_SVG = '<svg class="rf-check" viewBox="0 0 7 6" shape-rendering="crispEdges"><path fill="currentColor" d="M6 0h1v2H6zM5 2h1v1H5zM4 3h1v1H4zM3 4h1v1H3zM2 5h1v1H2zM1 4h1v1H1zM0 3h1v1H0z"/></svg>';

const PHONE = '(max-width: 760px)';
// symbol chips are tinted with the element color, so pick black or white lettering per chip
function inkFor(hex) {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex);
  if (!m) return '';
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.179 ? ';color:#000;text-shadow:none' : '';
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const closedGroups = new Set(['accelerator']);
// Mining a gas (helium from natural gas) has no pick-and-pan scene: show its info card.
const isPlayable = (e) => REFINABLE.has(e.method) && !(e.method === 'mining' && e.phase === 'gas');

function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (_) { return {}; }
}
function saveBest(best) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (_) { /* storage unavailable */ }
}

let S = null; // live screen state while mounted

export default {
  id: 'refinery',

  mount(root, ctx, params = {}) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('./refinery.css', import.meta.url).href;
    document.head.appendChild(css);

    root.innerHTML = `
      <div class="rf-root">
        <aside class="panel rf-side">
          <div class="title">Refinery</div>
          <div class="rf-sub">Extract elements from their real sources.</div>
          <div class="rf-list"></div>
        </aside>
        <section class="rf-main">
          <div class="rf-hud"></div>
        </section>
      </div>`;
    const listEl = root.querySelector('.rf-list');
    const main = root.querySelector('.rf-main');
    const hud = root.querySelector('.rf-hud');

    const stage = createStage(main);
    main.insertBefore(stage.renderer.domElement, hud);
    const best = loadBest();

    S = { root, css, stage, runner: null, scene: null, el: null, unsub: null, overlays: [], best };

    // ----- element data (shared data wins, fallback fills gaps) -----
    const resolve = (sym) => {
      const d = ctx.bySymbol?.(sym); const f = FALLBACK[sym];
      if (!d) return f;
      if (!f) return d;
      const out = { ...f };
      for (const [k, v] of Object.entries(d)) if (v != null) out[k] = v;
      return out;
    };
    const allElements = () => {
      const syms = new Set([...(ctx.ELEMENTS || []).map((e) => e.symbol), ...Object.keys(FALLBACK)]);
      return [...syms].map(resolve).filter((e) => e && e.method && METHODS[e.method]).sort((a, b) => a.z - b.z);
    };

    // ----- side list -----
    function renderList() {
      const els = allElements();
      const html = METHOD_ORDER.map((m) => {
        const items = els.filter((e) => e.method === m);
        if (!items.length) return '';
        const done = items.filter((e) => ctx.state.isUnlocked(e.symbol)).length;
        const rows = items.map((e) => {
          const unlocked = ctx.state.isUnlocked(e.symbol);
          const playable = isPlayable(e);
          const pct = best[e.symbol];
          const st = unlocked
            ? `<span class="st ok">${pct ? pct.toFixed(1) + '%' : ''}${CHECK_SVG}</span>`
            : playable ? '<span class="st ready">ready</span>' : '<span class="st info">info</span>';
          const col = colorOr(e.color, '#5a6488');
          return `<div class="rf-item${S.el?.symbol === e.symbol ? ' on' : ''}" data-sym="${esc(e.symbol)}" title="${esc(e.name)}">
            <span class="rf-sym" style="background:${esc(col)}${inkFor(col)}">${esc(e.symbol)}</span>
            <span class="nm">${esc(e.name)}<small>${esc(e.ore || '')}</small></span>${st}</div>`;
        }).join('');
        return `<div class="rf-group${closedGroups.has(m) ? ' closed' : ''}" data-m="${m}">
          <button class="rf-group-hd" type="button"><span class="arrow">${closedGroups.has(m) ? '+' : '-'}</span>${esc(METHODS[m].label)}<span class="n">${done}/${items.length}</span></button>
          <div class="rf-items">${rows}</div></div>`;
      }).join('');
      const x = listEl.scrollLeft;
      listEl.innerHTML = html || '<div class="muted">Element data is loading…</div>';
      // phones show the list as a sideways strip: keep its place and the selected element in view
      const on = listEl.querySelector('.rf-item.on');
      if (matchMedia(PHONE).matches) {
        listEl.scrollLeft = x;
        if (on) {
          const a = on.getBoundingClientRect(), b = listEl.getBoundingClientRect();
          if (a.left < b.left || a.right > b.right) listEl.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
        }
      }
    }
    listEl.addEventListener('click', (e) => {
      const hd = e.target.closest('.rf-group-hd');
      if (hd) {
        const m = hd.parentElement.dataset.m;
        if (closedGroups.has(m)) closedGroups.delete(m); else closedGroups.add(m);
        ctx.sfx.click(); renderList(); return;
      }
      const it = e.target.closest('.rf-item');
      if (it) { ctx.sfx.click(); select(it.dataset.sym); }
    });

    // ----- overlays (top bar, result / info cards) -----
    function clearOverlays() { S.overlays.forEach((o) => o.remove()); S.overlays = []; }
    function overlay(cls, html) {
      const d = document.createElement('div');
      d.className = cls; d.innerHTML = html;
      hud.appendChild(d); S.overlays.push(d);
      return d;
    }
    function topBar(el) {
      const bar = overlay('panel rf-top', `<button class="btn" data-a="restart" type="button">Restart</button><button class="btn" data-a="table" type="button">View in periodic table</button>`);
      bar.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'restart') { ctx.sfx.click(); select(el.symbol); }
        if (a === 'table') { ctx.sfx.click(); ctx.go('elements', { symbol: el.symbol }); }
      });
    }

    // ----- scene lifecycle -----
    function teardownScene() {
      S.runner?.stop();
      S.scene?.dispose?.();
      S.scene = null;
      stage.clearWorld();
    }

    function buildScene(el) {
      teardownScene();
      const builder = isPlayable(el) ? BUILDERS[METHODS[el.method]?.scene] : null;
      if (!builder) { showcase(el); return null; }
      const scene = builder(stage, el, { lookup: resolve, sfx: ctx.sfx });
      S.scene = scene;
      stage.camera.position.set(...scene.cam.pos);
      stage.controls.target.set(...scene.cam.target);
      stage.controls.update();
      fitPortrait();
      return scene;
    }

    // dioramas are framed for a wide view; zoom out on a tall phone screen so the sides stay visible
    function fitPortrait() {
      const aspect = main.clientWidth / (main.clientHeight || 1);
      stage.camera.zoom = matchMedia(PHONE).matches ? Math.min(1, Math.max(0.55, aspect)) : 1;
      stage.camera.updateProjectionMatrix();
    }

    function showcase(el) {
      // simple pedestal for elements without a playable scene
      platform(stage.world);
      stage.world.add(box(1.6, 1.2, 1.6, lambert('#3a4566'), 0, 0.6, 0));
      const cube = box(1, 1, 1, lambert(colorOr(el.color, '#8d97c4'), { emissive: new THREE.Color(colorOr(el.glow, '#000000')) }), 0, 2, 0);
      stage.world.add(cube);
      const lab = makeLabel(el.symbol, 0.7, '#ffd166'); lab.position.set(0, 3.2, 0); stage.world.add(lab);
      S.scene = { update(dt, t) { cube.rotation.y = t * 0.6; cube.position.y = 2 + Math.sin(t * 2) * 0.08; }, dispose() {} };
      stage.camera.position.set(5, 4.5, 7); stage.controls.target.set(0, 1.8, 0); stage.controls.update();
      fitPortrait();
    }

    function select(sym) {
      const el = resolve(sym) || resolve('Fe');
      if (!el) return;
      S.el = el;
      clearOverlays();
      renderList();
      if (S.runner) S.runner.destroy();
      S.runner = createRunner(hud, { sfx: ctx.sfx, pitch: pitchForMass(el.mass), onComplete: (r) => complete(el, r) });
      const scene = buildScene(el);
      topBar(el);
      if (!scene) { S.runner.hide(); infoCard(el); return; }
      showIntro(el, scene);
    }

    function showIntro(el, scene) {
      const unlocked = ctx.state.isUnlocked(el.symbol);
      const buttons = [{ label: 'Start', primary: true, onClick: () => start(el, false) }];
      if (unlocked) buttons.push({ label: 'Auto-refine', onClick: () => start(el, true) });
      S.runner.showIntro({
        kicker: `${METHODS[el.method].label} · ${unlocked ? 'already unlocked' : 'ready to extract'}`,
        title: `${el.name} (${el.symbol})`,
        text: `${scene.intro}\nSource: ${el.ore || 'unknown'}.${el.equation ? `\n${el.equation}` : ''}`,
        buttons,
      });
    }

    function start(el, auto) {
      clearOverlays();
      const scene = buildScene(el);   // fresh scene every run
      topBar(el);
      S.runner.start(scene.steps, { auto });
    }

    function complete(el, result) {
      const newly = ctx.state.unlock(el.symbol, 'refinery');
      ctx.state.signal('refined', { symbol: el.symbol, auto: result.auto });
      const prev = best[el.symbol] || 0;
      if (!result.auto && result.purity > prev) { best[el.symbol] = result.purity; saveBest(best); }
      if (newly) {
        ctx.sfx.unlock();
        ctx.showDiscovery({ symbol: el.symbol, tag: 'Element extracted', title: el.name, subtitle: `${el.symbol} · #${el.z}`, text: el.fact, equation: el.equation, color: colorOr(el.color, '#7ee0a8') });
      } else {
        [0, 4, 7, 12].forEach((s, i) => setTimeout(() => ctx.sfx.blip(pitchForMass(el.mass) * Math.pow(2, s / 12)), i * 90));
      }
      renderList();
      S.runner.hide();
      const next = allElements().find((e) => isPlayable(e) && !ctx.state.isUnlocked(e.symbol));
      const scores = result.scores.map((s) => `<span>${esc(SCORE_NAMES[s.label] || s.label)}</span><span>${Math.round(s.value * 100)}%</span>`).join('');
      const card = overlay('panel rf-card', `
        <div class="bar" style="background:${esc(colorOr(el.color, '#7ee0a8'))}"></div>
        <div class="kick">${result.auto ? 'Auto-refined' : newly ? 'Element extracted' : 'Refined again'}</div>
        <div class="big">${esc(el.name)} <span class="muted">${esc(el.symbol)}</span></div>
        <div class="rf-purity"><b>${result.purity.toFixed(1)}%</b><span>purity · ${esc(gradeFor(result.purity))}${prev && !result.auto ? ` · best ${Math.max(prev, result.purity).toFixed(1)}%` : ''}</span></div>
        ${scores ? `<div class="rf-scores">${scores}</div>` : ''}
        ${el.fact ? `<div class="txt">${esc(el.fact)}</div>` : ''}
        <div class="rf-buttons">
          <button class="btn primary" data-a="table" type="button">View in periodic table</button>
          <button class="btn" data-a="again" type="button">Refine again</button>
          ${next ? `<button class="btn" data-a="next" type="button">Next: ${esc(next.name)}</button>` : ''}
        </div>`);
      card.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        ctx.sfx.click();
        if (a === 'table') ctx.go('elements', { symbol: el.symbol });
        if (a === 'again') select(el.symbol);
        if (a === 'next') select(next.symbol);
      });
    }

    function infoCard(el) {
      const m = { ...(METHODS[el.method] || { label: el.method, about: '' }) };
      if (el.method === 'mining' && el.phase === 'gas') m.about = 'Collected from natural gas wells, where it builds up underground, then purified by cooling until everything else turns liquid.';
      const isAcc = el.method === 'accelerator';
      const card = overlay('panel rf-card', `
        <div class="bar" style="background:${esc(colorOr(el.color, '#8d97c4'))}"></div>
        <div class="kick">${esc(m.label)}</div>
        <div class="big">${esc(el.name)} <span class="muted">${esc(el.symbol)} · #${el.z}</span></div>
        <div class="txt">${esc(m.about)}</div>
        ${el.ore ? `<div class="txt">Source: ${esc(el.ore)}</div>` : ''}
        ${el.equation ? `<div class="eq">${esc(el.equation)}</div>` : ''}
        ${el.fact ? `<div class="txt">${esc(el.fact)}</div>` : ''}
        <div class="rf-buttons">
          ${isAcc ? '<button class="btn primary" data-a="acc" type="button">Go to the accelerator</button>'
    : ctx.state.isUnlocked(el.symbol) ? '<button class="btn" type="button" disabled>Already extracted</button>'
      : `<button class="btn primary" data-a="quick" type="button">${el.method === 'reactor' ? 'Run the reactor' : 'Collect it'}</button>`}
        </div>
        <div class="rf-quick" hidden>
          <div class="txt rf-quick-msg"></div>
          <div style="height:12px;border:var(--px) solid var(--c-line);background:var(--c-line-dark);margin-top:6px"><div class="rf-quick-bar" style="height:100%;width:0;background:var(--c-gold)"></div></div>
          <button class="btn" data-a="table" type="button">View in periodic table</button>
        </div>`);
      card.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'acc') { ctx.sfx.click(); ctx.go('accelerator', { symbol: el.symbol }); }
        if (a === 'table') { ctx.sfx.click(); ctx.go('elements', { symbol: el.symbol }); }
        if (a === 'quick') quickExtract(el, card, e.target.closest('button'));
      });
    }

    // Simplified extraction for methods without a 3D scene (reactor elements, helium from gas wells):
    // a short stepped progress sequence that teaches the real process, then unlocks the element.
    function quickExtract(el, card, btn) {
      btn.disabled = true;
      const box = card.querySelector('.rf-quick'); const msg = card.querySelector('.rf-quick-msg'); const bar = card.querySelector('.rf-quick-bar');
      const steps = el.method === 'reactor'
        ? ['Loading uranium fuel into the core…', 'Neutrons are absorbed by heavy nuclei…', 'Nuclei decay into heavier elements…', `Chemically separating ${el.name.toLowerCase()} from spent fuel…`]
        : ['Drilling into a natural gas well…', 'Cooling the gas until everything else turns liquid…', `Collecting pure ${el.name.toLowerCase()}…`];
      box.hidden = false;
      let i = 0;
      const tick = () => {
        if (!card.isConnected) return;
        if (i < steps.length) {
          msg.textContent = steps[i]; bar.style.width = `${((i + 1) / steps.length) * 100}%`;
          ctx.sfx.blip(pitchForMass(el.mass) * (1 + i * 0.12)); i++;
          setTimeout(tick, 650);
          return;
        }
        msg.textContent = `${el.name} extracted.`;
        if (ctx.state.unlock(el.symbol, 'refinery')) {
          ctx.sfx.unlock();
          ctx.showDiscovery({ symbol: el.symbol, tag: 'Element extracted', title: el.name, subtitle: `${el.symbol} · #${el.z}`, text: el.fact, equation: el.equation, color: colorOr(el.color, '#7ee0a8') });
        }
        btn.textContent = 'Already extracted';
        renderList();
      };
      tick();
    }

    // ----- frame loop -----
    stage.onFrame = (dt, t) => {
      const sp = S?.runner?.speed || 1;
      stage.speed = sp;
      S?.scene?.update(dt * sp, t);
      S?.runner?.update(dt * sp);
    };

    S.unsub = ctx.state.on('unlock', () => renderList());
    select(params.symbol && resolve(params.symbol) ? params.symbol : 'Fe');
  },

  unmount() {
    if (!S) return;
    S.unsub?.();
    S.runner?.destroy();
    S.scene?.dispose?.();
    S.stage.dispose();
    S.css.remove();
    S.root.innerHTML = '';
    S = null;
  },
};
