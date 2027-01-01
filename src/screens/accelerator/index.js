// Accelerator screen: pick target + beam + energy, fire, then miss-with-hint or success.
import { TARGETS, BEAMS, HEAVY, recipeForProduct, iso, equationOf } from './recipes.js';
import { analyzeCombo, evaluateShot, suggestionFor, PITY_AFTER } from './physics.js';
import { createRing } from './ring.js';
import { CSS } from './styles.js';
import { nextFrame, cancelFrame } from '../../ui/frames.js';

// Session memory (survives leaving and re-entering the screen).
const pity = new Map();     // recipe id -> in-window failures since last success
const hinted = new Set();   // combo keys whose energy band has been revealed

// Sequence timeline, seconds from Fire.
const T_CHARGE = 2.4;
const T_TICKS = [2.7, 3.05, 3.4];
const T_FINAL = 4.4;
const FLIGHT_S = 1.25;

let api = null;

function mount(root, ctx, params = {}) {
  let mounted = true;
  let raf = 0;
  let last = performance.now();
  let table = null;
  let hum = null;
  let seq = null;            // running fire sequence
  let flight = null;         // flying tile
  let pendingUnlock = null;  // committed on landing, or on unmount if we leave mid-flight
  let idleCharge = 0;
  const timers = new Set();
  const sel = { t: null, b: null };
  let combo = analyzeCombo(null, null);
  let comboKey = '';

  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (mounted) fn(); }, ms); timers.add(id); };
  const nameOfZ = (z) => ctx.byZ?.(z)?.name || HEAVY[z]?.[1] || null;
  const tileBtn = (it, kind) =>
    `<button class="tile" data-kind="${kind}" data-sym="${it.symbol}" title="${it.name}-${it.A}"><b>${it.symbol}</b><span>${it.z}</span></button>`;

  root.innerHTML = `
    <style>${CSS}</style>
    <div class="acc">
      <section class="panel acc-setup">
        <h3>Setup</h3>
        <div class="acc-lbl">Target <span class="muted">heavy nucleus</span></div>
        <div class="acc-tiles">${TARGETS.map((t) => tileBtn(t, 't')).join('')}</div>
        <div class="acc-lbl">Beam <span class="muted">fast ion</span></div>
        <div class="acc-tiles">${BEAMS.map((b) => tileBtn(b, 'b')).join('')}</div>
        <div class="acc-note muted">All targets and beams are supplied by the reactor lab.</div>
        <div class="acc-math"></div>
        <div class="acc-iso muted"></div>
        <div class="acc-lbl">Beam energy <span class="acc-energy">— MeV</span></div>
        <div class="acc-slider"><div class="acc-band"></div><input type="range" min="0" max="100" step="1" value="0" aria-label="Beam energy in MeV (lab frame)"></div>
        <div class="acc-steps">
          <button class="btn small" data-step="-5">−5</button><button class="btn small" data-step="-1">−1</button>
          <button class="btn small" data-step="1">+1</button><button class="btn small" data-step="5">+5</button>
        </div>
        <div class="acc-hint"></div>
        <button class="btn primary acc-fire" disabled>Fire</button>
        <div class="acc-small muted">Simplified physics: real reactions, game-compressed odds.
          Energies are lab-frame beam energies.</div>
      </section>
      <section class="panel acc-center">
        <h3>Accelerator <span class="acc-reaction muted"></span></h3>
        <div class="acc-stage"><canvas></canvas></div>
        <div class="acc-charge"><div></div></div>
        <div class="acc-ticks"></div>
        <div class="acc-result"></div>
      </section>
      <section class="panel acc-tablesec">
        <h3>Periodic table</h3>
        <div class="acc-tablehost"></div>
      </section>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const wrap = $('.acc');
  const setup = $('.acc-setup');
  const mathEl = $('.acc-math');
  const isoEl = $('.acc-iso');
  const energyEl = $('.acc-energy');
  const slider = $('.acc-slider input');
  const band = $('.acc-band');
  const hintEl = $('.acc-hint');
  const fireBtn = $('.acc-fire');
  const reactionEl = $('.acc-reaction');
  const stage = $('.acc-stage');
  const canvas = $('canvas');
  const chargeFill = $('.acc-charge > div');
  const ticksEl = $('.acc-ticks');
  const resultEl = $('.acc-result');
  const tableSec = $('.acc-tablesec');
  const tableHost = $('.acc-tablehost');

  // ---- ring canvas ----
  const ring = createRing(canvas, 2);
  const fitRing = () => {
    const w = stage.clientWidth - 4; const h = stage.clientHeight - 4;
    if (w <= 0 || h <= 0) return;
    ring.resize(w, h);
    canvas.style.left = `${Math.floor((stage.clientWidth - canvas.offsetWidth) / 2)}px`;
    canvas.style.top = `${Math.floor((stage.clientHeight - canvas.offsetHeight) / 2)}px`;
  };
  const ro = new ResizeObserver(fitRing);
  ro.observe(stage);
  fitRing();

  // ---- periodic table (owned by the elements area) ----
  import('../../ui/periodicTable.js').then(({ createPeriodicTable }) => {
    if (!mounted) return;
    table = createPeriodicTable(ctx, { compact: true, onSelect: onTableSelect });
    tableHost.appendChild(table.el);
  }).catch((e) => {
    console.warn('Accelerator: periodic table unavailable', e);
    if (mounted) tableHost.innerHTML = '<div class="muted">Periodic table is still being built.</div>';
  });
  const offUnlock = ctx.state.on('unlock', () => table?.refresh());

  function onTableSelect(sym) {
    if (seq || flight) return;
    const r = recipeForProduct(sym);
    if (r) select(r.target.symbol, r.beam.symbol); else ctx.toast('This element isn’t made in an accelerator. Try the refinery.');
  }

  // ---- setup controls ----
  function select(t, b) {
    if (t !== undefined) sel.t = t;
    if (b !== undefined) sel.b = b;
    setup.querySelectorAll('.tile').forEach((el) => {
      el.classList.toggle('on', el.dataset.sym === (el.dataset.kind === 't' ? sel.t : sel.b));
    });
    updateCombo();
  }

  function updateCombo() {
    combo = analyzeCombo(sel.t, sel.b);
    const key = `${sel.t}+${sel.b}`;
    if (combo.status === 'incomplete') {
      mathEl.innerHTML = '<span class="muted">Pick a target and a beam.</span>';
      isoEl.textContent = ''; reactionEl.textContent = '';
      energyEl.textContent = '— MeV'; slider.disabled = true;
    } else {
      const { target: t, beam: b, sum } = combo;
      let tail;
      if (combo.recipe) tail = `<b>${combo.recipe.name}?</b>`;
      else if (sum > 118) tail = `<span class="bad">beyond 118: nothing that heavy is known</span>`;
      else if (sum < 104) tail = `<span class="bad">no known lab reaction makes element ${sum} this way</span>`;
      else tail = `<b>${combo.productName}?</b>`;
      mathEl.innerHTML = `${t.z} + ${b.z} = <b>${sum}</b> → ${tail}`;
      isoEl.textContent = `${iso(t.A, t.symbol)} + ${iso(b.A, b.symbol)}  (protons: target + beam)`;
      reactionEl.textContent = `${iso(t.A, t.symbol)} ← ${iso(b.A, b.symbol)}`;
      const e = combo.energy;
      if (key !== comboKey) {
        slider.min = e.min; slider.max = e.max;
        slider.value = Math.round(e.min + (e.max - e.min) * 0.3);
      }
      slider.disabled = !!seq || !!flight;
    }
    comboKey = key;
    updateEnergy();
    updateHint();
    fireBtn.disabled = combo.status === 'incomplete' || !!seq || !!flight;
  }

  function updateEnergy() {
    if (combo.status !== 'incomplete') energyEl.textContent = `${slider.value} MeV`;
  }

  function updateHint() {
    const show = combo.status !== 'incomplete' && hinted.has(comboKey);
    band.style.display = show ? 'block' : 'none';
    hintEl.textContent = '';
    if (!show) return;
    const e = combo.energy;
    const f = (x) => (x - e.min) / (e.max - e.min);
    band.style.left = `calc(8px + (100% - 16px) * ${f(e.lo)})`;
    band.style.width = `calc((100% - 16px) * ${f(e.hi) - f(e.lo)})`;
    hintEl.textContent = `Marker: the sweet spot sits just above the Coulomb barrier, about ${Math.round(e.barrier)} MeV beam energy (${Math.round(e.barrierCM)} MeV center-of-mass).`;
  }

  function nudge(d) {
    if (slider.disabled) return;
    slider.value = String(Math.min(Number(slider.max), Math.max(Number(slider.min), Number(slider.value) + d)));
    updateEnergy();
  }

  setup.addEventListener('click', (ev) => {
    const tile = ev.target.closest('.tile');
    if (tile && !tile.disabled) { ctx.sfx.click(); select(tile.dataset.kind === 't' ? tile.dataset.sym : undefined, tile.dataset.kind === 'b' ? tile.dataset.sym : undefined); return; }
    const stepBtn = ev.target.closest('[data-step]');
    if (stepBtn && !stepBtn.disabled) { ctx.sfx.blip(520); nudge(Number(stepBtn.dataset.step)); }
  });
  slider.addEventListener('input', updateEnergy);
  fireBtn.addEventListener('click', fire);

  function setBusy(b) {
    wrap.classList.toggle('busy', b);
    setup.querySelectorAll('.tile, [data-step]').forEach((el) => { el.disabled = b; });
    slider.disabled = b || combo.status === 'incomplete';
    fireBtn.disabled = b || combo.status === 'incomplete';
  }

  // ---- fire sequence ----
  function fire() {
    if (seq || flight || combo.status === 'incomplete') return;
    const energy = Number(slider.value);
    const fails = combo.recipe ? (pity.get(combo.recipe.id) || 0) : 0;
    seq = { t: 0, next: 0, humAt: -1, combo, key: comboKey, energy, shot: evaluateShot(combo, energy, fails) };
    resultEl.innerHTML = '';
    ticksEl.innerHTML = '';
    ctx.sfx.click();
    hum = ctx.sfx.hum();
    setBusy(true);
  }

  function addTick(text, cls = '') {
    const s = document.createElement('span');
    s.textContent = text;
    if (cls) s.className = cls;
    ticksEl.appendChild(s);
  }

  function updateSeq(dt) {
    const s = seq;
    s.t += dt;
    const t = s.t;
    const c = Math.min(1, t / T_CHARGE);
    chargeFill.style.width = `${Math.round(c * 50) * 2}%`;
    if (hum && t - s.humAt > 0.1) { hum.setLevel(c); s.humAt = t; }
    const slow = Math.max(0, (t - T_TICKS[2]) / (T_FINAL - T_TICKS[2]));
    ring.setCharge(t < T_CHARGE ? c : 1 - 0.7 * Math.min(1, slow));
    if (t >= T_CHARGE) ring.setStream(true);
    while (s.next < T_TICKS.length && t >= T_TICKS[s.next]) {
      if (s.next === 0) addTick('Colliding:', 'lbl');
      addTick('miss…');
      ring.effect('spark', ring.colors.muted, 0.3);
      ctx.sfx.blip(300 + s.next * 40);
      s.next++;
    }
    if (t >= T_FINAL) resolve();
  }

  function resolve() {
    const { combo: cb, energy, shot, key } = seq;
    seq = null;
    hum?.stop(); hum = null;
    ring.setStream(false);
    idleCharge = 0.3;
    chargeFill.style.width = '0%';
    const C = ring.colors;
    const recipe = cb.recipe;

    if (shot.outcome === 'success') {
      ring.effect('hit', C.gold, 0.8);
      addTick('HIT!', 'final ok');
      ctx.sfx.unlock();
      pity.set(recipe.id, 0);
      launchFlight(recipe);
      return;
    }

    ctx.sfx.miss();
    const fired = `You fired ${energy} MeV.`;
    if (shot.outcome === 'low') {
      ring.effect('bounce', C.blue, 0.6);
      addTick('bounced', 'final');
      hinted.add(key);
      showResult('Bounced off', 'var(--c-blue)',
        'The nuclei bounced off. Both are positive, so they repel (Coulomb barrier). Try more energy.', fired);
    } else if (shot.outcome === 'high') {
      ring.effect('split', C.orange, 0.7);
      addTick('split!', 'final');
      hinted.add(key);
      showResult('Too hot', 'var(--c-orange)',
        'They fused, but the new nucleus was too hot and split apart (fission). Lower the energy.', fired);
    } else if (shot.outcome === 'combo') {
      ring.effect('puff', C.muted, 0.5);
      addTick('no fusion', 'final');
      showResult('Wrong combination', 'var(--c-red)', comboExplain(cb));
    } else {
      ring.effect('puff', C.purple, 0.5);
      addTick('no fusion', 'final');
      const fails = (pity.get(recipe.id) || 0) + 1;
      pity.set(recipe.id, fails);
      const odds = `Odds per shot at this energy: ${Math.round(shot.chance * 100)}%.`;
      const ready = fails >= PITY_AFTER ? ' The beam is tuned in now: your next shot at this energy will work.' : '';
      showResult('Unlucky', 'var(--c-purple)',
        'Right energy, but fusion is rare. Real labs ran for years for a few atoms. Fire again!', odds + ready);
    }
    updateHint();
    setBusy(false);
  }

  function comboExplain(cb) {
    const { target: t, beam: b, sum } = cb;
    const sug = suggestionFor(sum);
    const how = (r) => `${iso(r.target.A, r.target.symbol)} + ${iso(r.beam.A, r.beam.symbol)} (${r.lab}, ${r.year})`;
    const head = `${t.z} + ${b.z} = ${sum} protons`;
    if (sum > 118) return `${head}. Nothing heavier than 118 has ever been made. The heaviest, oganesson, came from ${how(sug)}.`;
    if (sum < 104) {
      const n = nameOfZ(sum);
      if (sug && sug.z === sum) return `${head}${n ? ` (${n.toLowerCase()})` : ''}, but not this way. Real labs made ${sug.name.toLowerCase()} from ${how(sug)}.`;
      return `${head}${n ? ` (${n.toLowerCase()})` : ''}. This accelerator makes astatine, francium, elements 101–103 and the superheavies 104–118. For ${sug.name.toLowerCase()} (${sug.z}), real labs used ${how(sug)}.`;
    }
    return `${head} would be ${cb.productName.toLowerCase()}, but this pair is not in the lab's recipe book. Real labs used ${how(sug)}.`;
  }

  function showResult(title, color, text, extra = '') {
    resultEl.innerHTML = `
      <div class="acc-res" style="border-left-color:${color}">
        <div class="t" style="color:${color}">${title}</div>
        <p>${text}</p>${extra ? `<p class="muted">${extra}</p>` : ''}
      </div>`;
  }

  // ---- success: tile flies into the table ----
  function slotRect(sym) {
    const r = table?.getSlotRect?.(sym);
    if (r && r.width > 0 && r.height > 0) return r;
    return tableHost.getBoundingClientRect();
  }

  function scrollToShow(container, r) {
    const c = container.getBoundingClientRect();
    if (r.top < c.top) container.scrollTop -= c.top - r.top + 16;
    else if (r.bottom > c.bottom) container.scrollTop += r.bottom - c.bottom + 16;
    if (r.left < c.left) container.scrollLeft -= c.left - r.left + 16;
    else if (r.right > c.right) container.scrollLeft += r.right - c.right + 16;
  }

  function launchFlight(recipe) {
    const sym = recipe.product;
    scrollToShow(tableSec, slotRect(sym));
    scrollToShow(wrap, slotRect(sym));
    const el = document.createElement('div');
    el.className = 'tile on acc-fly';
    el.innerHTML = `<b>${sym}</b><span>${recipe.z}</span>`;
    document.body.appendChild(el);
    const c = canvas.getBoundingClientRect();
    if (!ctx.state.isUnlocked(sym)) pendingUnlock = sym;
    flight = { el, t: 0, recipe, from: { x: c.left + c.width / 2, y: c.top + c.height / 2 } };
    placeFlight(0);
  }

  function placeFlight(p) {
    const r = slotRect(flight.recipe.product);   // re-read every frame: follows scrolling
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
    const dist = Math.hypot(to.x - flight.from.x, to.y - flight.from.y);
    const x = flight.from.x + (to.x - flight.from.x) * e;
    const y = flight.from.y + (to.y - flight.from.y) * e - Math.sin(Math.PI * p) * Math.max(80, dist * 0.35);
    const endScale = Math.min(1, Math.max(0.3, r.width / 46));   // shrink to the cell size
    const scale = 1.6 + (endScale - 1.6) * p;
    const snap = (n) => Math.round(n / 2) * 2;
    flight.el.style.transform = `translate(${snap(x - 23)}px, ${snap(y - 25)}px) scale(${scale.toFixed(2)})`;
  }

  function updateFlight(dt) {
    flight.t += dt;
    const p = Math.min(1, flight.t / FLIGHT_S);
    placeFlight(Math.floor(p * 24) / 24);   // stepped, pixel-style motion
    if (p >= 1) land();
  }

  function land() {
    const { recipe, el } = flight;
    flight = null;
    el.remove();
    const sym = recipe.product;
    const isNew = !ctx.state.isUnlocked(sym);
    if (isNew) ctx.state.unlock(sym, 'accelerator');
    pendingUnlock = null;
    table?.refresh();
    table?.highlight(sym);
    ctx.sfx.blip(1046);
    showSuccess(recipe, isNew);
    setBusy(false);
  }

  function showSuccess(recipe, isNew) {
    const elData = ctx.bySymbol?.(recipe.product);
    const name = elData?.name || recipe.name;
    const isotope = iso(recipe.A, recipe.product);
    showResult(isNew ? `Created: ${name}` : `Made again: ${name}`, 'var(--c-green)',
      `${equationOf(recipe)}. Superheavy nuclei live only briefly. Watch it decay:`,
      `First made: ${recipe.lab}, ${recipe.year}. ${recipe.note}`);
    const chainEl = document.createElement('div');
    chainEl.className = 'acc-chain';
    resultEl.querySelector('.acc-res').appendChild(chainEl);
    recipe.chain.forEach((st, i) => later(() => {
      const chip = document.createElement('span');
      chip.className = 'acc-chip';
      chip.innerHTML = `<b>${iso(st.A, st.symbol)}</b><small>${st.halfLife}</small>`;
      chainEl.appendChild(chip);
      const tail = document.createElement('span');
      if (st.mode === 'α') { tail.className = 'acc-arrow'; tail.textContent = 'α →'; } else {
        tail.className = 'acc-end';
        tail.textContent = st.mode === 'SF' ? 'splits (fission)' : st.mode === 'EC' ? 'electron capture' : 'decays on…';
      }
      chainEl.appendChild(tail);
      ctx.sfx.blip(880 - i * 90);
    }, 300 + i * 650));
    if (isNew) {
      later(() => ctx.showDiscovery({
        symbol: sym, tag: 'Element created',
        title: name,
        subtitle: `Z ${recipe.z} · ${isotope}`,
        text: `${recipe.lab}, ${recipe.year}. ${recipe.note}`,
        equation: equationOf(recipe),
        color: elData?.glow || '#ffd166',
      }), 900);
    } else ctx.toast(`Made again: ${name}`);
  }

  // ---- main loop ----
  function loop(now) {
    raf = nextFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (seq) updateSeq(dt);
    else {
      idleCharge = Math.max(0, idleCharge - dt * 0.4);
      ring.setCharge(idleCharge);
    }
    if (flight) updateFlight(dt);
    ring.tick(dt);
  }
  raf = nextFrame(loop);

  // ---- initial selection ----
  const pre = params?.symbol ? recipeForProduct(params.symbol) : null;
  if (pre) select(pre.target.symbol, pre.beam.symbol); else updateCombo();

  api = {
    unmount() {
      mounted = false;
      cancelFrame(raf);
      timers.forEach(clearTimeout); timers.clear();
      hum?.stop(); hum = null;
      ro.disconnect();
      offUnlock();
      if (flight) { flight.el.remove(); flight = null; }
      if (pendingUnlock) { ctx.state.unlock(pendingUnlock, 'accelerator'); pendingUnlock = null; }
      table?.destroy(); table = null;
      root.innerHTML = '';
    },
  };
}

export default {
  id: 'accelerator',
  mount(root, ctx, params) {
    api?.unmount();
    mount(root, ctx, params);
  },
  unmount() {
    api?.unmount();
    api = null;
  },
};
