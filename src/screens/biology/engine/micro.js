// Microscope view: loads a micro scene module (src/screens/biology/micro/<id>.js) and renders it in a
// round "microscope" viewport with a chunky pixel bezel, scale tag, caption and projected labels.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createAdaptive } from '../../../ui/quality.js';
import { nextFrame, cancelFrame } from '../../../ui/frames.js';

export const EXAMPLE_MICRO_ID = 'micro-example';

/** Loads a micro scene module. Throws if missing or malformed. */
export async function loadMicro(id) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(String(id))) throw new Error(`bad micro id "${id}"`);
  const mod = id === EXAMPLE_MICRO_ID ? await import('./micro-example.js') : await import(`../micro/${id}.js`);
  const def = mod?.default;
  if (!def || typeof def.build !== 'function') throw new Error(`micro scene "${id}" has no build()`);
  return def;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * openMicroscope(host, microId, { onClose, onLoaded(def), title })
 * host: positioned element to cover (the 3D stage). Returns { close() }.
 */
export function openMicroscope(host, microId, { onClose = () => {}, onLoaded = () => {}, title = '', sfx = null } = {}) {
  const el = document.createElement('div');
  el.className = 'bio-micro';
  el.innerHTML = `
    <div class="bio-scope">
      <div class="bio-scope-gl"></div>
      <canvas class="bio-scope-bezel"></canvas>
      <canvas class="bio-scope-lines"></canvas>
      <div class="bio-scope-labels"></div>
      <div class="bio-scope-msg hd">Focusing…</div>
      <div class="bio-scope-scale"></div>
    </div>
    <div class="bio-scope-info panel">
      <div class="bio-scope-head"><span class="hd bio-scope-title">${esc(title)}</span>
        <button class="btn small bio-scope-close" title="Close (Esc)">Close</button></div>
      <div class="bio-scope-cap soft"></div>
    </div>`;
  host.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const glHost = $('.bio-scope-gl');
  const lines = $('.bio-scope-lines');
  const labelsEl = $('.bio-scope-labels');
  const bezel = $('.bio-scope-bezel');
  const msg = $('.bio-scope-msg');
  const scope = $('.bio-scope');

  let renderer = null; let scene = null; let camera = null; let controls = null; let handle = null;
  let raf = 0; let closed = false; let D = 0; let idleTimer = 0; let quality = null;
  let labelEls = [];
  const v3 = new THREE.Vector3();

  function layout() {
    const w = host.clientWidth; const h = host.clientHeight;
    const info = $('.bio-scope-info').offsetHeight || 80;
    let d = Math.floor(Math.min(w - 32, h - info - 36, 600) / 4) * 4;
    d = Math.max(160, d);
    if (d === D) return;
    D = d;
    scope.style.width = scope.style.height = `${D}px`;
    lines.width = D; lines.height = D;
    drawBezel();
    if (renderer) renderer.setSize(D, D);
  }

  function drawBezel() {
    const P = 4;                         // one bezel "pixel" = 4 css px
    const n = Math.ceil(D / P);
    bezel.width = n; bezel.height = n;
    const g = bezel.getContext('2d');
    const img = g.createImageData(n, n);
    const c = (n - 1) / 2; const R = n / 2;
    const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const cols = { dark: hex('#05070e'), line: hex('#3a4566'), hi: hex('#7d89b8'), mid: hex('#4c5880'), lo: hex('#262d4a'), gold: hex('#ffd166') };
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - c; const dy = y - c;
        const r = Math.sqrt(dx * dx + dy * dy);
        let col = null;
        const ring = R - r;              // distance in from the outer edge
        if (ring < 0) col = null;
        else if (ring < 1) col = cols.dark;
        else if (ring < 5) {
          const lit = (-dx - dy) / (r || 1);   // light from top-left
          col = ring < 2 ? cols.line : lit > 0.35 ? cols.hi : lit < -0.35 ? cols.lo : cols.mid;
          // tick marks on the ring
          const ang = Math.atan2(dy, dx);
          if (ring >= 2.5 && ring < 4 && Math.abs(Math.sin(ang * 12)) < 0.12) col = cols.dark;
        } else if (ring < 6) col = cols.dark;
        if (!col) continue;
        const i = (y * n + x) * 4;
        img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }

  function close() {
    if (closed) return;
    closed = true;
    cancelFrame(raf);
    clearTimeout(idleTimer);
    ro.disconnect();
    teardownScene();
    el.remove();
    onClose();
  }
  $('.bio-scope-close').addEventListener('click', () => { sfx?.click(); close(); });

  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();

  function showMissing(id, err) {
    console.info(`[bio] micro scene "${id}" not available:`, err?.message || err);
    msg.innerHTML = `This close-up is coming soon<br><button class="btn small bio-scope-demo">See an example cell</button>`;
    msg.classList.add('show');
    $('.bio-scope-cap').textContent = 'The microscope slide for this structure is still being prepared.';
    msg.querySelector('.bio-scope-demo').addEventListener('click', () => { sfx?.click(); start(EXAMPLE_MICRO_ID); });
  }

  async function start(id) {
    msg.textContent = 'Focusing…';
    msg.classList.add('show');
    let def;
    try { def = await loadMicro(id); } catch (e) { if (!closed) showMissing(id, e); return; }
    if (closed) return;
    try { build(def); } catch (e) {
      console.warn(`[bio] micro scene "${id}" failed to build`, e);
      teardownScene();
      showMissing(id, e);
      return;
    }
    msg.classList.remove('show');
    $('.bio-scope-title').textContent = def.title || title || id;
    $('.bio-scope-cap').textContent = def.caption || '';
    $('.bio-scope-scale').textContent = def.scale || '';
    $('.bio-scope-scale').style.display = def.scale ? '' : 'none';
    onLoaded(def, id);
  }

  function teardownScene() {
    cancelFrame(raf);
    try { handle?.dispose?.(); } catch (e) { console.warn('[bio] micro dispose failed', e); }
    handle = null;
    if (scene) {
      // safety net: dispose whatever the scene module left behind (double dispose is harmless)
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose?.(); });
      });
      scene.clear();
      scene = null;
    }
    controls?.dispose(); controls = null;
    quality?.dispose(); quality = null;
    if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); renderer = null; }
    labelsEl.innerHTML = ''; labelEls = [];
    lines.getContext('2d').clearRect(0, 0, lines.width, lines.height);
  }

  function build(def) {
    teardownScene();
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
    quality = createAdaptive(renderer);
    renderer.setSize(D, D);
    glHost.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.01, 500);
    camera.position.set(0, 0.6, 4);
    camera.lookAt(0, 0, 0);
    handle = def.build(THREE, scene, camera) || {};
    if (!scene.background) scene.background = new THREE.Color('#0c1a26');
    let hasLight = false;
    scene.traverse((o) => { if (o.isLight) hasLight = true; });
    if (!hasLight) {
      scene.add(new THREE.HemisphereLight('#e8f2ff', '#30264a', 1.6));
      const d = new THREE.DirectionalLight('#ffffff', 1.6); d.position.set(2, 4, 3); scene.add(d);
    }
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    controls.screenSpacePanning = true;
    const tgt = Array.isArray(handle.target) && handle.target.length === 3 ? handle.target : [0, 0, 0];
    controls.target.set(tgt[0], tgt[1], tgt[2]);
    const dist = camera.position.distanceTo(controls.target);
    controls.minDistance = dist * 0.25;
    controls.maxDistance = dist * 3;
    controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleTimer); });
    controls.addEventListener('end', () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (controls) controls.autoRotate = true; }, 4000); });
    controls.update();

    const labels = (Array.isArray(handle.labels) ? handle.labels : []).filter((l) => l && l.text && Array.isArray(l.pos) && l.pos.length === 3);
    labelEls = labels.map((l) => {
      const d = document.createElement('div');
      d.className = 'bio-mlabel';
      d.textContent = l.text;
      labelsEl.appendChild(d);
      return { el: d, pos: new THREE.Vector3(l.pos[0], l.pos[1], l.pos[2]) };
    });

    const clock = { last: performance.now(), t: 0 };
    const loop = (now) => {
      raf = nextFrame(loop);
      const dt = Math.min(0.05, (now - clock.last) / 1000);
      clock.last = now; clock.t += dt;
      controls.dampingFactor = 1 - 0.9 ** (dt * 60); controls.update(dt);
      try { handle.update?.(dt, clock.t); } catch (e) { console.warn('[bio] micro update failed', e); handle.update = null; }
      if (!quality.frame(now)) return;
      renderer.render(scene, camera);
      drawLabels();
    };
    raf = nextFrame(loop);
  }

  function drawLabels() {
    const g = lines.getContext('2d');
    g.clearRect(0, 0, D, D);
    if (!labelEls.length) return;
    const c = D / 2; const R = D / 2 - 26;
    g.lineWidth = 2;
    g.strokeStyle = '#ffd166';
    g.fillStyle = '#ffd166';
    for (const L of labelEls) {
      v3.copy(L.pos).project(camera);
      const inFront = v3.z < 1 && v3.z > -1;
      const ax = (v3.x * 0.5 + 0.5) * D; const ay = (-v3.y * 0.5 + 0.5) * D;
      const dx = ax - c; const dy = ay - c;
      const r = Math.hypot(dx, dy);
      if (!inFront || r > R) { L.el.style.display = 'none'; continue; }
      L.el.style.display = '';
      const ux = r > 1 ? dx / r : 0.7; const uy = r > 1 ? dy / r : -0.7;
      const push = Math.min(46, Math.max(18, R - r));
      const lx = Math.round(ax + ux * push); const ly = Math.round(ay + uy * push);
      const right = ux >= 0;
      g.beginPath();
      g.moveTo(Math.round(ax) + 0.5, Math.round(ay) + 0.5);
      g.lineTo(lx + 0.5, ly + 0.5);
      g.stroke();
      g.fillRect(Math.round(ax) - 2, Math.round(ay) - 2, 4, 4);
      if (!L.w) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
      const w = L.w; const h = L.h;
      let x = right ? lx + 2 : lx - w - 2;
      let y = ly - h / 2;
      x = Math.max(4, Math.min(D - w - 4, x));
      y = Math.max(4, Math.min(D - h - 4, y));
      L.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  start(microId);
  return { close };
}
