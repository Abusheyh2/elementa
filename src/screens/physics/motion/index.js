// Motion lab: draw tracks, place balls, springs and pendulums, and watch where the energy goes. Route: physics/motion. params: { scene } or { challenge }.
import { createLab, ball as drawBall } from '../../../ui/lab.js';
import * as M from './model.js';
import { SCENES, CHALLENGES, DISCOVERIES, earned } from './content.js';
import { LESSONS } from './lessons.js';

const TOOLS = [['move', 'Move', 'Drag balls, springs and ropes. Click a spring to change it'], ['line', 'Straight', 'Drag to draw a straight track'], ['free', 'Curve', 'Draw a track by hand: hills, bowls, loops'], ['light', 'Light', 'Light ball, 1 kg'], ['heavy', 'Heavy', 'Heavy ball, 5 kg'], ['rubber', 'Rubber', 'Rubber ball, 1 kg, bounces well'], ['spring', 'Spring', 'Drag to aim it. It fires when a ball touches it'], ['rope', 'Rope', 'Drag from a ball to the place where it hangs'], ['erase', 'Erase', 'Click something to remove it']];
const PARTS = [['height', 'Height', '#7fd0ff'], ['motion', 'Motion', '#ffd166'], ['spin', 'Spin', '#b58cff'], ['springs', 'Springs', '#7ee0a8'], ['heat', 'Heat and sound', '#ff6a4a']];
const copy = (v) => JSON.parse(JSON.stringify(v));
let lab = null;

function mount(root, ctx, params = {}) {
  let d = null, k = null, sceneId = 'hills', tool = 'move', surface = 'wood', speed = 1, run = {}, drag = null, picked = null, undo = [], hands = false, worlds = new Set(), mouse = null, owed = 0, heard = 0, flashes = [], age = 0, t = 0, held = false;

  lab = createLab(root, ctx, { key: 'elementa.motion.v1', label: 'Room for tracks and balls', CHALLENGES, DISCOVERIES, LESSONS, css: '.lab-side canvas.en { height:170px; image-rendering:pixelated; }',
    teach: { load: (r) => { start(r.make()); speed = r.time || 1; renderFoot(); lab.say(''); }, play: () => go(), hold: () => { held = true; side(); }, world: () => k },
    open: (c) => { if (c) start(c.make()); }, leave: () => { renderBar(); renderFoot(); },
    act: {
      tool: (v) => { tool = v; picked = null; renderBar(); lab.say(TOOLS.find((x) => x[0] === v)[2]); }, run: () => (k ? stopRun() : go()), surface: (v) => { surface = v; renderFoot(); }, undo: () => { if (undo.length) { stopRun(); d = undo.pop(); picked = null; renderBar(); save(); } },
      again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(SCENES.find((s) => s.id === sceneId).make())), lossless: () => { const was = k; change(() => { d.lossless = !d.lossless; }); renderFoot(); side(); if (was) go(); lab.say(d.lossless ? 'No more heat: the balls keep all their energy. Real life is never like this.' : 'Back to real life, where a little energy always becomes heat.'); }, clear: () => { change(() => { d.pieces = d.pieces.filter((p) => p.lock); }); },
    },
    slide: { speed: (v) => { speed = v; }, push: (v) => { const s = d.pieces.find((p) => p.type === 'spring' && (p === picked || lab.challenge)); if (s) { s.push = v; hands = true; stopRun(); } } },
  });
  const save = () => { if (!lab.challenge) { lab.store.design = d; lab.persist(); } }, can = (v) => !lab.challenge || v === 'move' || lab.challenge.tools.includes(v), movable = (p) => !p.lock && !p.basket && (!lab.challenge?.moves || lab.challenge.moves.includes(p.type));
  function start(design, mine = false) { d = design; k = null; run = {}; undo = []; picked = null; hands = mine; drag = null; if (!can(tool)) tool = 'move'; renderBar(); renderFoot(); side(); lab.say(lab.challenge ? '' : 'Press Run, or change something first.'); }
  function go() { if (!d.pieces.some((p) => p.type === 'ball')) { lab.say('Put a ball into the room first.', 'bad'); return; } held = false; k = M.createRun(copy(d)); run = {}; owed = heard = 0; flashes = []; worlds.add(d.gravity); lab.say(''); renderBar(); renderFoot(); side(); }
  function stopRun() { held = false; if (!k) return; k = null; renderBar(); renderFoot(); side(); }
  function change(fn) { const before = copy(d); stopRun(); fn(); undo.push(before); if (undo.length > 60) undo.shift(); hands = true; renderBar(); save(); }
  function renderBar() {
    lab.bar(`${TOOLS.filter(([id]) => can(id)).map(([id, n, tip]) => lab.button('tool', id, id in M.BALLS ? `<i class="c" style="background:rgb(${M.BALLS[id].color})"></i>${n}` : n, tool === id, tip)).join('')}<span class="grow"></span>
      ${lab.challenge ? '' : `<select class="btn small" data-k="scene" aria-label="Scene">${SCENES.map((s) => `<option value="${s.id}"${s.id === sceneId ? ' selected' : ''}>${s.name}</option>`).join('')}</select>`}${lab.button('again', '', lab.challenge ? 'Start again' : 'Reset')}`);
  }
  function renderFoot() {
    const s = d.pieces.find((p) => p.type === 'spring' && (p === picked || lab.challenge?.tune));
    lab.foot(`<div class="row"><button class="btn primary" data-act="run">${k ? 'Stop' : 'Run'}</button>${lab.challenge ? '' : lab.button('lossless', '', 'No heat loss', !!d.lossless, 'Nothing rubs and nothing is wasted: every ball keeps its energy for ever')}${lab.button('undo', '', 'Undo', undefined, 'Undo the last change (Ctrl+Z)')}${lab.challenge ? '' : lab.button('clear', '', 'Clear')}</div>${can('line') ? `<div class="row"><span class="lb">Track</span>${Object.entries(M.SURFACES).map(([id, v]) => lab.button('surface', id, v.name, surface === id)).join('')}</div>` : ''}
      ${lab.challenge ? `<span class="lb">${M.GRAVITY[d.gravity][0]}: ${M.GRAVITY[d.gravity][1]} m/s²</span>` : `<select class="btn small" data-k="gravity" aria-label="Gravity">${Object.entries(M.GRAVITY).map(([id, [n, g]]) => `<option value="${id}"${d.gravity === id ? ' selected' : ''}>${n}${g ? ` (${g} m/s²)` : ''}</option>`).join('')}</select>`}
      ${s ? lab.slider('push', 'Spring pushed in', 0.05, 0.6, 0.01, s.push, (v) => `${Math.round(v * 100)} cm, ${(M.SPRING_K * v * v / 2).toFixed(1)} J`) : ''}${lab.slider('speed', 'Time', 0.1, 1, 0.05, speed, (v) => (v === 1 ? 'real' : `${v.toFixed(2)}×`))}`);
  }
  lab.listen(root, 'change', (e) => { const v = e.target.value; if (e.target.dataset.k === 'scene') { sceneId = v; start(SCENES.find((s) => s.id === v).make()); lab.say(SCENES.find((s) => s.id === v).note); } else if (e.target.dataset.k === 'gravity') { const was = k; change(() => { d.gravity = v; }); renderFoot(); if (was) go(); } });

  // ---------------------------------------------------------------- building
  const [, , VW, VH] = M.VIEW, scale = () => Math.min(lab.W / (VW + 0.4), lab.H / (VH + 0.75)), ox = () => (lab.W - VW * scale()) / 2, oy = () => (lab.H + VH * scale() - 0.35 * scale()) / 2, X = (x) => ox() + x * scale(), Y = (y) => oy() - y * scale(), back = ([x, y]) => [Math.max(0, Math.min(VW, (x - ox()) / scale())), Math.max(0, Math.min(VH, (oy() - y) / scale()))];
  const nearest = (p, ok = () => true) => d.pieces.filter(ok).map((q) => [M.distance(d, q, ...p), q]).filter(([a]) => a < 0.22).sort((a, b) => a[0] - b[0] || (a[1].type === 'track') - (b[1].type === 'track'))[0]?.[1];
  /** A spring is half a meter long: its foot must not stick in the ground. */
  const onGround = (s) => { s.y = Math.max(s.y, 0.5 * Math.max(0, Math.sin(s.angle)) + 0.06); return s; };
  /** Put a ball onto the track below it, if one is close. */
  function snap(b) {
    if (d.pieces.some((p) => p.type === 'rope' && d.pieces[p.to] === b)) return; const r = M.BALLS[b.kind].r, lift = r + M.HALF + 0.002; let best = 0.5, at = null;
    for (const p of d.pieces) if (p.type === 'track' && !p.basket) for (let i = 1; i < p.points.length; i++) { const [a, c] = [p.points[i - 1], p.points[i]], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); if (!l) continue; const q = Math.max(0, Math.min(1, ((b.x - a[0]) * dx + (b.y - a[1]) * dy) / (l * l))), px = a[0] + dx * q, py = a[1] + dy * q, s = dx >= 0 ? 1 : -1, nx = -dy / l * s, ny = dx / l * s, D = Math.hypot(b.x - px, b.y - py); if (D < best && ny > 0.1) { best = D; at = [px + nx * lift, py + ny * lift]; } }
    if (at) [b.x, b.y] = at; b.y = Math.max(r, b.y); b.x = Math.max(r, Math.min(VW - r, b.x));
  }
  const count = (type) => d.pieces.filter((p) => p.type === type && !p.lock).length, full = (type) => { const m = lab.challenge?.most?.[type]; if (m === undefined || count(type) < m) return false; lab.say(`Only ${m} ${type === 'track' ? (m === 1 ? 'track' : 'tracks') : m === 1 ? 'ball' : 'balls'} here. Erase one first.`, 'bad'); return true; };
  function erase(p) { change(() => { const i = d.pieces.indexOf(p), gone = new Set([p, ...d.pieces.filter((q) => q.type === 'rope' && q.to === i)]), keep = d.pieces.filter((q) => !gone.has(q)); for (const q of keep) if (q.type === 'rope') q.ref = d.pieces[q.to]; d.pieces = keep; for (const q of keep) if (q.ref) { q.to = keep.indexOf(q.ref); delete q.ref; } }); ctx.sfx.place(); }
  lab.listen(lab.canvas, 'pointerdown', (e) => {
    const p = back(lab.pos(e)); lab.canvas.setPointerCapture(e.pointerId); lab.canvas.focus({ preventScroll: true }); if (k) stopRun();
    if (tool === 'move') { const q = nearest(p, movable); picked = q || null; if (q) { const before = copy(d); drag = { kind: 'move', q, p, before }; } else if (nearest(p, (x) => !x.basket)) lab.say(lab.challenge ? 'This part stays where it is.' : '', 'bad'); renderFoot(); return; }
    if (tool === 'erase') { const q = nearest(p, (x) => !x.lock); if (q) erase(q); return; }
    if (tool in M.BALLS) { if (full('ball')) return; change(() => { const b = M.ball(tool, ...p); d.pieces.push(b); snap(b); }); ctx.sfx.place(); return; }
    if (tool === 'rope') { const q = nearest(p, (x) => x.type === 'ball'); if (!q) { lab.say('Start the rope at a ball.', 'bad'); return; } drag = { kind: 'rope', q, p, to: p }; return; }
    if ((tool === 'line' || tool === 'free') && full('track')) return; drag = { kind: tool, p, to: p, points: [p] };
  });
  lab.listen(lab.canvas, 'pointermove', (e) => {
    const p = back(lab.pos(e)); mouse = p; if (!drag) return;
    if (drag.kind === 'move') { const q = drag.q, dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; drag.moved = true; if (q.type === 'track') q.points = q.points.map(([a, b]) => [a + dx, b + dy]); else { q.x += dx; q.y += dy; if (q.type === 'spring') onGround(q); if (q.type === 'ball') { q.x = p[0]; q.y = p[1]; snap(q); } } drag.p = p; if (++age % 3 === 0) side(); }
    else { drag.to = p; if (drag.kind === 'free') drag.points.push(p); }
  });
  lab.listen(lab.canvas, 'pointerup', () => {
    const g = drag; drag = null; if (!g) return; const far = g.to && Math.hypot(g.to[0] - g.p[0], g.to[1] - g.p[1]) > 0.25;
    if (g.kind === 'move') { if (g.moved) { undo.push(g.before); hands = true; renderBar(); save(); side(); } return; }
    if (g.kind === 'line' && far) change(() => d.pieces.push(M.track([g.p, g.to], surface))); else if (g.kind === 'free' && g.points.length > 3) change(() => d.pieces.push(M.track(M.smooth(g.points), surface)));
    else if (g.kind === 'rope' && far) change(() => { const i = d.pieces.indexOf(g.q); d.pieces = d.pieces.filter((q) => !(q.type === 'rope' && q.to === i)); d.pieces.push(M.rope(...g.to, d.pieces.indexOf(g.q))); }); else if (g.kind === 'spring') { change(() => { const s = onGround(M.spring(...g.p, far ? Math.atan2(g.to[1] - g.p[1], g.to[0] - g.p[0]) : Math.PI / 2)); d.pieces.push(s); picked = s; }); renderFoot(); } else return; ctx.sfx.place();
  });
  lab.listen(lab.canvas, 'pointercancel', () => { drag = null; }); lab.listen(lab.canvas, 'pointerleave', () => { mouse = null; });
  lab.listen(window, 'keydown', (e) => { if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (k) stopRun(); else go(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo.length && (stopRun(), d = undo.pop(), renderBar(), save()); } else if (e.key === 'Delete' && picked && !picked.lock && can('erase')) { erase(picked); picked = null; } });

  // ---------------------------------------------------------------- drawing
  function draw() {
    const { g, W, H } = lab, z = scale(), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }; g.fillStyle = '#10172b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#18213c'; for (let x = 0; x <= VW; x++) g.fillRect(Math.round(X(x)), Y(VH), 1, VH * z); for (let y = 0; y <= VH; y++) g.fillRect(X(0), Math.round(Y(y)), VW * z, 1); for (let y = 1; y <= 6; y++) lab.text(`${y} m`, X(0) + 6, Y(y) - 8, { size: 11, align: 'left', color: '#55618a', back: false });
    const sky = { earth: '#3a4a35', moon: '#6c6c74', mars: '#8a4a30', jupiter: '#8a6a4a', none: '#2a3150' }[d.gravity]; R(sky, 0, Y(0), W, H); R('#05070e', 0, Y(0), W, 2); R('#2a3150', 0, 0, X(0), H); R('#2a3150', X(VW), 0, W, H);
    const c = lab.challenge; if (c?.goalBox) { const [x0, y0, x1, y1] = c.goalBox; g.fillStyle = lab.over && k ? 'rgba(126,224,168,.3)' : 'rgba(126,224,168,.14)'; g.fillRect(X(x0), Y(y1), (x1 - x0) * z, (y1 - y0) * z); } if (c?.flag) { R('#e8ecff', X(c.flag), Y(1.1), 3, 1.1 * z); R('#7ee0a8', X(c.flag) + 3, Y(1.1) + Math.sin(t * 4) * 1.5, 22, 14); }
    const wide = 2 * M.HALF * z - 4, pts = (p, color, w, under) => { g.strokeStyle = '#05070e'; g.lineWidth = w + 4; g.lineJoin = g.lineCap = 'round'; const path = () => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b)))); g.stroke(); }; if (!under) path(); g.strokeStyle = color; g.lineWidth = w; path(); };
    for (const p of d.pieces) if (p.type === 'track') { if (p === picked) pts(p.points, '#ffffff', wide + 4); pts(p.points, p.basket ? '#7ee0a8' : M.SURFACES[p.surface].color, wide); }
    if (drag?.kind === 'line') pts([drag.p, drag.to], M.SURFACES[surface].color, wide); if (drag?.kind === 'free') pts(drag.points, M.SURFACES[surface].color, wide); if (drag?.kind === 'rope') pts([drag.p, drag.to], '#e8ecff', 2);
    const springs = k ? k.springs : d.pieces.filter((p) => p.type === 'spring').map((p) => ({ ...p, ready: true, piece: p })); if (drag?.kind === 'spring') springs.push({ x: drag.p[0], y: drag.p[1], angle: Math.atan2(drag.to[1] - drag.p[1], drag.to[0] - drag.p[0]), push: 0.3, ready: true });
    for (const s of springs) { const n = 7, len = (0.62 - (s.ready ? s.push : 0)) * z, c1 = Math.cos(s.angle), s1 = Math.sin(s.angle), bx = X(s.x) - c1 * 0.5 * z, by = Y(s.y) + s1 * 0.5 * z; g.strokeStyle = s.piece === picked ? '#ffffff' : '#7ee0a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); for (let i = 1; i <= n * 2; i++) { const q = i / (n * 2), w = (i % 2 ? 1 : -1) * 0.09 * z; g.lineTo(bx + c1 * len * q - s1 * w, by - s1 * len * q - c1 * w); } g.stroke(); R('#4f8f6c', bx - 6, by - 6, 12, 12); const tx = bx + c1 * len, ty = by - s1 * len; g.strokeStyle = '#e8ecff'; g.lineWidth = 5; g.beginPath(); g.moveTo(tx - s1 * 0.14 * z, ty - c1 * 0.14 * z); g.lineTo(tx + s1 * 0.14 * z, ty + c1 * 0.14 * z); g.stroke(); }
    const balls = k ? k.balls : d.pieces.filter((p) => p.type === 'ball').map((p) => ({ piece: p, x: p.x, y: p.y, r: M.BALLS[p.kind].r, a: 0, trail: [] }));
    for (const p of d.pieces) if (p.type === 'rope') { const at = d.pieces[p.to], b = k ? k.balls[d.pieces.filter((q) => q.type === 'ball').indexOf(at)] : at; if (!b) continue; pts([[p.x, p.y], [b.x, b.y]], p === picked ? '#ffffff' : '#c9b48a', 2, true); R('#8d97c4', X(p.x) - 5, Y(p.y) - 5, 10, 10); if (!k) lab.text(`${Math.hypot(b.x - p.x, b.y - p.y).toFixed(2)} m`, X((p.x + b.x) / 2) + 30, Y((p.y + b.y) / 2), { size: 12, color: '#c9b48a' }); }
    for (const b of balls) for (let i = b.trail.length - 1, n = 0; i >= 0; i -= 6, n++) { g.globalAlpha = Math.max(0.05, 0.75 - n * 0.006); R(`rgb(${M.BALLS[b.piece.kind].color})`, X(b.trail[i][0]) - 2, Y(b.trail[i][1]) - 2, 4, 4); } g.globalAlpha = 1;      // one point every tenth of a second: far apart = fast
    for (const b of balls) { const x = X(b.x), y = Y(b.y), r = b.r * z; if (b.piece === picked) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(x - r - 5, y - r - 5, 2 * r + 10, 2 * r + 10); } drawBall(g, x, y, r, M.BALLS[b.piece.kind].color, -0.5, -0.6); R('#10172b', x + Math.cos(b.a) * r * 0.55 - 3, y - Math.sin(b.a) * r * 0.55 - 3, 6, 6); if (k) { const v = Math.hypot(b.vx, b.vy); if (v > 0.3 && balls.length < 4) lab.text(`${v.toFixed(1)} m/s`, x, y - r - 14, { size: 12 }); } else if (!k && (b.piece === picked || (lab.challenge?.moves?.includes('ball') && !b.piece.lock))) lab.text(`${(b.y - b.r).toFixed(2)} m high`, x, y - r - 14, { size: 12, color: '#7fd0ff' }); }
    for (const f of flashes) { const q = (t - f[0]) / 0.35; if (q > 1) continue; g.globalAlpha = 1 - q; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.4, l = 5 + q * 7 * Math.min(4, f[1]); R('#ffd166', X(f[2]) + Math.cos(a) * l - 2, Y(f[3]) + Math.sin(a) * l - 2, 4, 4); } } g.globalAlpha = 1; flashes = flashes.filter((f) => t - f[0] < 0.35);
    if (mouse && !k && tool === 'erase') { const q = nearest(mouse, (p) => !p.lock); if (q?.type === 'track') pts(q.points, '#ff5c5c', 5); else if (q) { g.strokeStyle = '#ff5c5c'; g.lineWidth = 3; g.strokeRect(X(q.x) - 16, Y(q.y) - 16, 32, 32); } }
  }
  function side() {
    if (!d) return; const e = M.energy(k || M.createRun(copy(d))), pend = k?.ropes.find((s) => M.period(s));
    lab.side(`<section><h3>Energy</h3><canvas class="en" width="150" height="85"></canvas><dl>${PARTS.filter(([id]) => (id !== 'springs' || d.pieces.some((p) => p.type === 'spring')) && (id !== 'heat' || !d.lossless)).map(([id, n, c]) => `<dt><i class="c" style="background:${c}"></i>${n}</dt><dd>${e[id].toFixed(1)} J</dd>`).join('')}<dt>Together</dt><dd>${(e.sum + e.heat).toFixed(1)} J</dd></dl><p>The bar never gets taller or shorter. Energy only changes its form.</p></section>
      ${k ? `<section><h3>Now</h3><dl><dt>Time</dt><dd>${k.t.toFixed(1)} s</dd>${pend ? `<dt>One full swing</dt><dd>${M.period(pend).toFixed(2)} s</dd>` : ''}</dl></section>` : ''}`);
    bars(e);
  }
  const past = [];
  function bars(e) {
    const c = root.querySelector('.en'); if (!c) return; const q = c.getContext('2d'), total = e.sum + e.heat || 1; if (k) { if (!past.length || k.t - past.at(-1).t > 0.05) past.push({ ...e, t: k.t }); if (past.length > 118) past.shift(); } else past.length = 0;
    q.fillStyle = '#0a0f1e'; q.fillRect(0, 0, 150, 85); const col = (x, w, v) => { let y = 83; for (const [id, , color] of PARTS) { const h = v[id] / total * 80; q.fillStyle = color; q.fillRect(x, Math.round(y - h), w, Math.round(y) - Math.round(y - h)); y -= h; } }; past.forEach((v, i) => col(i + 2, 1, v)); q.fillStyle = '#3a4566'; q.fillRect(122, 2, 1, 81); col(126, 20, e);
  }
  lab.loop((dt) => {
    t += dt;
    if (k && !held) {
      owed = Math.min(0.1, owed + dt * speed); const n = Math.floor(owed * 60 + 1e-6) / 60; if (n > 0) { M.run(k, n); owed -= n; }
      for (const h of k.hits.slice(heard)) { flashes.push([t, h[1], h[2], h[3]]); if (h[1] > 1) ctx.sfx.place(); } heard = k.hits.length;
      if (++age % 4 === 0) { for (const s of earned(k, { hands, worlds })) lab.discover(s); if (lab.challenge && !lab.over) { const r = lab.challenge.check(k, d, run); if (r === 'won') lab.won(); else if (r) { lab.say(r, 'bad'); ctx.sfx.miss(); stopRun(); } } }
    }
    draw(); if (k && !held) { if (age % 12 === 0) side(); else bars(M.energy(k)); }
  });
  if (params.challenge) lab.openChallenge(params.challenge); else { const mine = !params.scene && lab.store.design?.pieces?.length ? lab.store.design : null; sceneId = SCENES.some((s) => s.id === params.scene) ? params.scene : mine ? 'empty' : 'hills'; start(mine || SCENES.find((s) => s.id === sceneId).make(), !!mine); }
  if (params.lesson) lab.openLesson(params.lesson);
}
export default { id: 'motion', mount, unmount() { lab?.end(); lab = null; } };
