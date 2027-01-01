// Wave tank: make waves, draw walls and shallow water, and listen with the ear. Route: physics/waves. params: { scene } or { challenge }.
import { createLab } from '../../../ui/lab.js';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned } from './content.js';

const TOOLS = [['tap', 'Tap', 'Let a drop fall into the water'], ['wall', 'Wall', 'Draw walls. Waves bounce off'], ['low', 'Shallow water', 'Draw shallow places. Waves are half as fast there'], ['clear', 'Erase', 'Remove walls and shallow water'], ['source', 'Source', 'Put a wave maker into the water. Click one to remove it']];
const TONE = 110;      // the ear plays 3 waves per second as 330 Hz
const DEEP_C = [20, 74, 138], LOW_C = [34, 128, 150];
let lab = null, voice = null, kept = null, leave = null;      // kept: the tank the player left, until they come back

function mount(root, ctx, params = {}) {
  let k = M.scene('two'), sceneId = 'two', tool = 'tap', paused = false, sound = false, hands = false, owed = 0, gain = 1, drag = null, age = 0, size = 3, run = {}, mouse = null;
  const small = document.createElement('canvas'), sg = small.getContext('2d', { alpha: false }); small.width = M.W; small.height = M.H; const image = sg.createImageData(M.W, M.H), px = new Uint32Array(image.data.buffer);
  const locked = (what) => !!lab.challenge?.lock?.includes(what), can = (t) => !(t === 'source' && locked('sources')) && !(t === 'wall' && locked('wall')) && !(['wall', 'low', 'clear'].includes(t) && locked('draw'));

  lab = createLab(root, ctx, { key: 'elementa.waves.v1', label: 'Water tank', CHALLENGES, DISCOVERIES, css: '.lab-view canvas { cursor:crosshair; } .lab-side canvas { height:96px; image-rendering:pixelated; }',
    open: (c) => { if (c) start(c.make()); }, leave: () => { renderBar(); renderFoot(); },
    act: {
      tool: (t) => { tool = t; renderBar(); lab.say(TOOLS.find((x) => x[0] === t)[2]); }, pause: () => { paused = !paused; renderFoot(); }, again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(M.scene(sceneId))),
      sound: () => { sound = !sound; renderFoot(); if (sound) voice ||= ctx.sfx.voice(); else voice?.set(0, 0); }, calm: () => { k.u.fill(0); k.old.fill(0); },
    },
    slide: { beats: (v) => { hands = true; for (const s of k.sources) s.f = v; }, speed: (v) => { hands = true; const s = k.sources[0]; if (s) { s.vx = v; s.vy = 0; } }, brush: (v) => { size = v; } },
  });
  function start(tank) { k = tank; run = {}; hands = false; gain = 1; drag = null; if (!can(tool)) tool = ['low', 'wall', 'tap'].find(can); renderBar(); renderFoot(); lab.say(lab.challenge ? '' : 'Tap the water, draw with a tool, or drag the ear and the wave makers.'); }
  function renderBar() {
    lab.bar(`${TOOLS.map(([id, n, t]) => `<button class="btn small${tool === id ? ' active' : ''}" data-act="tool" data-v="${id}" aria-pressed="${tool === id}" title="${t}"${can(id) ? '' : ' disabled'}>${n}</button>`).join('')}<span class="grow"></span>
      ${lab.challenge ? '' : `<select class="btn small" aria-label="Tank">${M.SCENES.map((s) => `<option value="${s.id}"${s.id === sceneId ? ' selected' : ''}>${s.name}</option>`).join('')}</select>`}${lab.button('calm', '', 'Calm the water')}${lab.button('again', '', 'Start again')}`);
  }
  lab.listen(root, 'change', (e) => { if (e.target.matches('select')) { sceneId = e.target.value; start(M.scene(sceneId)); lab.say(M.SCENES.find((s) => s.id === sceneId).note); } });
  function renderFoot() {
    const s = k.sources[0];
    lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.button('sound', '', 'Listen', sound, 'Play what the ear hears, 110 times higher')}</div>
      ${s && !locked('beats') ? lab.slider('beats', 'Waves per second', 1, 6, 0.05, s.f, (v) => v.toFixed(2)) : ''}${s && !s.line && (!locked('sources') || locked('beats')) ? lab.slider('speed', 'Source moves', 0, 100, 1, Math.abs(s.vx), (v) => `${v} cm/s`) : ''}${lab.slider('brush', 'Brush', 1, 12, 1, size, (v) => `${v * 2 + 1} cm`)}`);
  }

  // ---------------------------------------------------------------- pointer
  const scale = () => Math.min(lab.W / M.W, lab.H / M.H), ox = () => (lab.W - M.W * scale()) / 2, oy = () => (lab.H - M.H * scale()) / 2, back = ([x, y]) => [(x - ox()) / scale(), (y - oy()) / scale()];
  function near([x, y]) {
    if (k.ear && !locked('ear') && Math.hypot(k.ear.x - x, k.ear.y - y) < 9) return { ear: true };
    const s = k.sources.find((q) => (q.line ? Math.abs(q.x - x) < 6 && Math.abs(q.y - y) < q.line : Math.hypot(q.x - x, q.y - y) < 8)); return s && !locked('sources') ? { s } : null;
  }
  lab.listen(lab.canvas, 'pointerdown', (e) => {
    const p = back(lab.pos(e)); lab.canvas.setPointerCapture(e.pointerId); lab.canvas.focus({ preventScroll: true }); const hit = near(p); hands = true;
    if (hit) { drag = { ...hit, p, moved: false }; return; }
    if (tool === 'source') { if (k.sources.length < 6) { k.sources.push(M.source(p[0], p[1], { f: k.sources[0]?.f || 3 })); ctx.sfx.place(); renderFoot(); } else lab.say('Six wave makers are enough for this tank.', 'bad'); return; }
    drag = { p, draw: tool }; if (tool === 'tap') { M.tap(k, ...p); ctx.sfx.blip(300); } else if (can(tool)) M.paint(k, ...p, ...p, size, tool);
  });
  lab.listen(lab.canvas, 'pointermove', (e) => {
    const p = back(lab.pos(e)); mouse = p; if (!drag) return; drag.moved ||= Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 2;
    if (drag.ear) M.moveEar(k, ...p); else if (drag.s) { drag.s.x = Math.max(4, Math.min(M.W - 5, p[0])); drag.s.y = Math.max(4, Math.min(M.H - 5, p[1])); } else if (drag.draw === 'tap') { if (Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 7) { M.tap(k, ...p, 0.9); drag.p = p; } } else if (can(drag.draw)) { M.paint(k, ...drag.p, ...p, size, drag.draw); drag.p = p; }
  });
  lab.listen(lab.canvas, 'pointerup', () => { if (drag?.s && !drag.moved && tool === 'source') { k.sources = k.sources.filter((s) => s !== drag.s); renderFoot(); } drag = null; }); lab.listen(lab.canvas, 'pointercancel', () => { drag = null; }); lab.listen(lab.canvas, 'pointerleave', () => { mouse = null; });
  lab.listen(window, 'keydown', (e) => { if (e.key === ' ' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); paused = !paused; renderFoot(); } });

  // ---------------------------------------------------------------- drawing
  function water(dt) {
    const { u, wall, low } = k; let m = 0; for (let i = 0; i < M.N; i += 7) m += u[i] * u[i]; const big = Math.sqrt(m / (M.N / 7)); gain += (Math.min(9, 0.62 / (big + 0.02)) - gain) * Math.min(1, dt * 1.5);
    for (let y = 0, i = 0; y < M.H; y++) for (let x = 0; x < M.W; x++, i++) {
      if (wall[i]) { const top = y === 0 || !wall[i - M.W]; px[i] = top ? 0xffb8a49c : (x * 7 + y * 13) % 5 ? 0xff7d6b64 : 0xff88766e; continue; }
      const c = low[i] ? LOW_C : DEEP_C, v = Math.max(-1.6, Math.min(1.6, u[i] * gain)), s = x < M.W - 1 && y < M.H - 1 ? Math.max(-1, Math.min(1, (u[i] - u[i + 1] * 0.5 - u[i + M.W] * 0.5) * gain * 2.2)) : 0, q = Math.round((v * 0.55 + s * 0.75) * 6) / 6;
      const r = c[0] + q * 62, g = c[1] + q * 84, b = c[2] + q * 76; px[i] = 0xff000000 | (b < 0 ? 0 : b > 255 ? 255 : b) << 16 | (g < 0 ? 0 : g > 255 ? 255 : g) << 8 | (r < 0 ? 0 : r > 255 ? 255 : r);
    }
    sg.putImageData(image, 0, 0);
  }
  function draw(now) {
    const { g, W, H } = lab, z = scale(), X = (x) => ox() + x * z, Y = (y) => oy() + y * z, block = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    g.fillStyle = '#0a0f1e'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.drawImage(small, ox(), oy(), M.W * z, M.H * z);
    for (const s of k.sources) {
      const x = X(s.x), bob = s.on ? Math.sin(2 * Math.PI * s.turns) * 3 : 0;
      if (s.line) { block('#05070e', x - 7 + bob, Y(s.y - s.line) - 2, 14, s.line * 2 * z + 4); block('#ffd166', x - 5 + bob, Y(s.y - s.line), 10, s.line * 2 * z); block('#c9973a', x + 1 + bob, Y(s.y - s.line), 4, s.line * 2 * z); continue; }
      const y = Y(s.y) + bob; if (s.vx || s.vy) { const d = s.vx < 0 ? -1 : 1; block('#05070e', x - 17, y - 2, 34, 12); block('#e8ecff', x - 15, y, 30, 4); block('#ff8a5c', x - 11, y + 4, 22, 4); block('#05070e', x - 7 * d - 6, y - 12, 12, 11); block('#ffd166', x - 7 * d - 4, y - 10, 8, 9); block('#ffffff', x + 13 * d - 2, y - 4, 4, 4); } else { block('#05070e', x - 8, y - 8, 16, 16); block('#ffd166', x - 6, y - 6, 12, 12); block('#fff3c4', x - 6, y - 6, 12, 4); }
    }
    if (k.ear) { const x = X(k.ear.x), y = Y(k.ear.y) - Math.max(-6, Math.min(6, (k.ear.last || 0) * gain * 5)); block('#05070e', x - 9, y - 11, 18, 22); block('#ff9ab8', x - 7, y - 9, 14, 12); block('#ff9ab8', x - 5, y + 3, 8, 6); block('#c9567c', x - 3, y - 5, 6, 8); block('#ff9ab8', x - 1, y - 3, 4, 4); lab.text('Ear', x, y + 20, { size: 12, color: '#ffd9e6' }); }
    if (mouse && !drag && ['wall', 'low', 'clear'].includes(tool) && can(tool)) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; const r = (size + 0.5) * z; g.strokeRect(X(mouse[0]) - r, Y(mouse[1]) - r, 2 * r, 2 * r); }
    block('#dfe6ff', X(M.W) - 16 - 50 * z, Y(M.H) - 16, 50 * z, 2); lab.text('50 cm', X(M.W) - 16 - 25 * z, Y(M.H) - 28, { size: 12 });
  }
  function side() {
    const e = k.ear, s = k.sources.find((q) => q.on);
    lab.side(`<section><h3>What the ear hears</h3><canvas width="140" height="48"></canvas><dl><dt>Waves per second</dt><dd>${e?.f ? e.f.toFixed(1) : '–'}</dd><dt>Strength</dt><dd>${!e || e.loud < 0.01 ? 'silent' : e.loud < 0.05 ? 'very weak' : e.loud < 0.3 ? 'weak' : e.loud < 1.2 ? 'medium' : 'strong'} (${(e?.loud || 0).toFixed(2)})</dd></dl></section>
      <section><h3>Waves</h3><dl><dt>Speed</dt><dd>63 cm/s, in shallow water 31</dd>${s ? `<dt>Source makes</dt><dd>${s.f.toFixed(2)} per second</dd><dt>Wavelength</dt><dd>${(M.DEEP / s.f).toFixed(1)} cm</dd>` : ''}</dl><p class="eq">speed = wavelength × waves per second</p></section>`);
    const c = root.querySelector('.lab-side canvas'), q = c.getContext('2d'), w = e?.wave || [], top = Math.max(0.15, ...w.map(Math.abs)); q.fillStyle = '#0a0f1e'; q.fillRect(0, 0, 140, 48); q.fillStyle = '#26325a'; q.fillRect(0, 24, 140, 1); q.fillStyle = '#7fd0ff';
    for (let x = 0, last = 24; x < 140; x++) { const v = w[Math.round(w.length - 1 - (139 - x) * 480 / 140)]; if (v === undefined) continue; const y = Math.round(24 - v / top * 21); q.fillRect(x, Math.min(y, last), 1, Math.abs(y - last) + 1); last = y; }
  }
  lab.loop((dt, now) => {
    if (!paused) for (owed = Math.min(0.1, owed + dt); owed >= M.H_STEP; owed -= M.H_STEP) M.step(k);
    water(dt); draw(now); if (++age % 6) return;
    side(); voice?.set(sound && !paused && k.ear?.f ? k.ear.f * TONE : 0, sound && !paused ? Math.min(1, (k.ear?.loud || 0) * 2.5) : 0);
    if (paused) return; for (const d of earned(k, { hands })) lab.discover(d); if (lab.challenge && !lab.over && lab.challenge.check(k, run) === 'won') lab.won();
  });
  leave = () => { kept = lab.challenge ? kept : { k, sceneId }; };
  if (params.challenge) lab.openChallenge(params.challenge); else if (kept && !params.scene) { sceneId = kept.sceneId; start(kept.k); } else { sceneId = M.SCENES.some((s) => s.id === params.scene) ? params.scene : 'two'; start(M.scene(sceneId)); }
}
export default { id: 'waves', mount, unmount() { leave?.(); lab?.end(); lab = null; voice?.stop(); voice = null; } };
