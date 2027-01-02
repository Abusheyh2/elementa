// Orbit lab: launch planets, moons and stars and watch gravity at work. Route: space/orbits. params: { scene } or { challenge }.
import { createLab, ball } from '../../../ui/lab.js';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, FACTS, earned } from './content.js';
import { LESSONS } from './lessons.js';

const TRAIL = 700, LY = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(4));
const years = (t) => (t === Infinity ? 'never comes back' : t < 2 ? `${Math.round(t * 365.25)} days` : `${t.toFixed(t < 20 ? 1 : 0)} years`);
const perSecond = (r) => (r * 365.25 < 1.5 ? `${(r * 365.25 * 24).toFixed(0)} hours/s` : r < 0.9 ? `${(r * 365.25).toFixed(0)} days/s` : `${r.toFixed(1)} years/s`);
const the = (b) => (/^(Sun|Moon|Comet|Black hole|Planet|Giant|Star|Asteroid)$/.test(b.name) ? `the ${b.name === 'Sun' || b.name === 'Moon' ? b.name : b.name.toLowerCase()}` : b.name);
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let w = null, log = {}, sceneId = 'inner', kind = 'planet', circle = false, rate = 0.12, paused = false, areas = false, follow = null, picked = null, view = 2, cam = [0, 0], drag = null, flashes = [], age = 0, hits = 0, pan = null;
  const stars = Array.from({ length: 190 }, () => [Math.random(), Math.random(), Math.random()]);

  lab = createLab(root, ctx, { key: 'elementa.orbits.v1', label: 'Space. Drag to launch the chosen body', CHALLENGES, DISCOVERIES, LESSONS,
    css: '.lab-view canvas { cursor:crosshair; }',
    teach: { load: (r) => { const world = r.make(); start(world, world); paused = true; renderFoot(); lab.say(''); }, play: () => { paused = false; renderFoot(); }, hold: () => { paused = true; renderFoot(); }, world: () => w },
    open: (c) => { if (c) start(c.make(), c); }, leave: () => { renderBar(); },
    act: {
      scene: (id) => { lab.openChallenge(null); sceneId = id; start(M.scene(id), M.SCENES.find((s) => s.id === id)); },
      kind: (k) => { kind = k; renderBar(); }, circle: () => { circle = !circle; renderBar(); }, pause: () => { paused = !paused; renderFoot(); },
      areas: () => { areas = !areas; renderFoot(); if (areas && !picked) { const e = (b) => { const c = M.centerOf(w, b), o = c && M.orbit(b, c); return o?.bound ? o.e : -1; }; picked = w.bodies.filter((b) => e(b) >= 0).sort((a, b) => e(b) - e(a))[0] || null; side(true); } if (areas) lab.say('Every slice took the same time, and every slice has the same area.'); }, again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(M.scene(sceneId), M.SCENES.find((s) => s.id === sceneId))),
      zoom: (v) => zoom(+v), follow: () => { follow = follow === picked ? null : picked; side(true); }, remove: () => { w.bodies = w.bodies.filter((b) => b !== picked); w.stamp++; if (follow === picked) follow = null; picked = null; side(true); },
    },
    slide: { rate: (v) => { rate = 10 ** v; }, mass: (v) => { if (picked && w.bodies.includes(picked)) { M.setMass(w, picked, 10 ** v); side(true); } } },
  });

  function start(world, s) {
    w = world; log = {}; hits = 0; flashes = []; follow = picked = null; cam = [0, 0]; view = s.view; rate = s.rate; drag = null; paused = false; if (s.circle !== undefined) circle = s.circle;
    renderBar(); renderFoot(); side(true); lab.say(lab.challenge ? 'Choose a place, drag to set direction and speed, and let go.' : 'Drag to launch. Click a body to read its orbit.');
  }
  function renderBar() {
    const lock = lab.challenge?.circle === false;
    lab.bar(`<span class="lb">Launch</span>${Object.entries(M.KINDS).map(([k, v]) => lab.button('kind', k, `<i class="c" style="background:rgb(${v.rgb})"></i>${v.name}`, kind === k, FACTS[k])).join('')}
      <button class="btn small${circle && !lock ? ' active' : ''}" data-act="circle" aria-pressed="${circle && !lock}"${lock ? ' disabled title="Off in this challenge: find the right speed yourself"' : ' title="Give every new body the speed of a circle, whatever you drag"'}>Round orbit</button>
      <span class="grow"></span>${lab.challenge ? '' : `<select class="btn small" aria-label="Scene">${M.SCENES.map((s) => `<option value="${s.id}"${s.id === sceneId ? ' selected' : ''}>${s.name}</option>`).join('')}</select>`}${lab.button('again', '', lab.challenge ? 'Start again' : 'Reset')}`);
  }
  lab.listen(root, 'change', (e) => { if (e.target.matches('select')) { sceneId = e.target.value; start(M.scene(sceneId), M.SCENES.find((s) => s.id === sceneId)); } });
  function renderFoot() {
    lab.foot(`<div class="row">${lab.button('pause', '', paused ? 'Play' : 'Pause', paused)}${lab.button('zoom', 0.8, '+', undefined, 'Closer (mouse wheel)')}${lab.button('zoom', 1.25, '−', undefined, 'Farther away (mouse wheel)')}${lab.button('areas', '', 'Equal areas', areas, 'Shade what the line to the star sweeps over in equal times')}</div>${lab.slider('rate', 'Time', -2.6, 1.3, 0.02, Math.log10(rate), (v) => perSecond(10 ** v))}${lab.slider('mass', 'Mass', -8, 1.7, 0.02, Math.log10(Math.max(1e-8, (picked && w.bodies.includes(picked) ? picked : w.bodies[0])?.mass || 1e-8)), (v) => (picked && w.bodies.includes(picked) ? heavy(10 ** v) : 'select a body')).replace('<input', picked && w.bodies.includes(picked) ? '<input' : '<input disabled')}`);
  }
  const scale = () => Math.min(lab.W, lab.H) / 2 / view * 0.92, X = (x) => lab.W / 2 + (x - cam[0]) * scale(), Y = (y) => lab.H / 2 - (y - cam[1]) * scale(), back = ([a, b]) => [(a - lab.W / 2) / scale() + cam[0], (lab.H / 2 - b) / scale() + cam[1]];
  function zoom(f, at) { const before = at && back(at); view = Math.max(0.001, Math.min(80, view * f)); if (at && !follow) { const now = back(at); cam = [cam[0] + before[0] - now[0], cam[1] + before[1] - now[1]]; } }

  // ---------------------------------------------------------------- launching: 60 pixels of dragging are the speed of a circle
  const center = (p) => M.centerOf(w, { x: p[0], y: p[1], mass: kind === 'hole' ? 20 : M.KINDS[kind].mass });
  function shot() {
    const [x, y] = drag.at, c = center(drag.at); let vx = c?.vx || 0, vy = c?.vy || 0; const r = c ? Math.hypot(x - c.x, y - c.y) : 1, round = c ? Math.sqrt(M.G * (c.mass + M.KINDS[kind].mass) / r) : M.KMS * 0.3;
    const dx = drag.to[0] - drag.from[0], dy = drag.from[1] - drag.to[1], len = Math.hypot(dx, dy);
    if (circle && lab.challenge?.circle !== false && c) { const s = ((x - c.x) * dy - (y - c.y) * dx) < 0 ? -1 : 1; vx += -(y - c.y) / r * round * s; vy += (x - c.x) / r * round * s; } else if (len > 6) { vx += dx / 60 * round; vy += dy / 60 * round; }
    const b = M.fromKind(kind, x, y, vx, vy); return { b, c, r, round, v: c ? Math.hypot(vx - c.vx, vy - c.vy) : Math.hypot(vx, vy) };
  }
  /** The dotted line. A short flight is worked out once more, so that it gets all its dots. */
  function aim(s, T) { w.px = 1 / scale(); const path = M.predict(w, s.b, T, 200, s.c?.id); return path.hit && path.length < 120 ? Object.assign(M.predict(w, s.b, path.hit.t, 200, s.c?.id), { hit: path.hit }) : path; }
  const hit = (p) => w.bodies.map((b) => [Math.hypot(X(b.x) - p[0], Y(b.y) - p[1]) - b.size, b]).filter(([d]) => d < 7).sort((a, b) => a[0] - b[0])[0]?.[1];
  lab.listen(lab.canvas, 'pointerdown', (e) => {
    const p = lab.pos(e); lab.canvas.setPointerCapture(e.pointerId); lab.canvas.focus({ preventScroll: true });
    if (e.button) { pan = { p, cam }; follow = null; return; }
    const b = hit(p); if (b) { picked = b; side(true); return; } drag = { from: p, to: p, at: back(p) };
  });
  lab.listen(lab.canvas, 'pointermove', (e) => { const p = lab.pos(e); if (pan) cam = [pan.cam[0] - (p[0] - pan.p[0]) / scale(), pan.cam[1] + (p[1] - pan.p[1]) / scale()]; else if (drag) drag.to = p; });
  lab.listen(lab.canvas, 'pointerup', () => {
    pan = null; if (!drag) return; const { b, c, r, v } = shot(); drag = null;
    if (w.bodies.filter((q) => !q.debris).length > 60) { lab.say('That is enough bodies for one system. Start again, or remove some.', 'bad'); return; }
    M.add(w, b); b.from = r; picked = w.bodies[w.bodies.length - 1]; Object.assign(picked, { from: r, speed: v * M.KMS, startEnergy: c ? M.orbit(picked, c).energy : 0, star: c }); ctx.sfx.place(); lab.say(''); side(true);
  });
  lab.listen(lab.canvas, 'pointercancel', () => { drag = pan = null; }); lab.listen(lab.canvas, 'contextmenu', (e) => e.preventDefault());
  lab.listen(lab.canvas, 'wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 0.03 : 0.0012)), lab.pos(e)); }, { passive: false });
  lab.listen(window, 'keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); paused = !paused; renderFoot(); } else if (e.key === 'Delete' && picked) { w.bodies = w.bodies.filter((b) => b !== picked); w.stamp++; picked = follow = null; side(true); } });

  // ---------------------------------------------------------------- the panel
  const heavy = (m) => { const many = (n, s) => `${n.toLocaleString('en-US')} ${s}${n === 1 ? '' : 's'}`, r = (x) => +x.toPrecision(3); return m > 0.05 ? many(r(m), 'Sun') : m > 1e-4 ? many(r(m / M.JUPITER), 'Jupiter') : m ? many(r(m / M.EARTH), 'Earth') : 'almost nothing'; };
  let shown = null;
  function side(now) {
    if (!now && ++age % 12) return; const sel = picked && w.bodies.includes(picked) ? picked : null; if (sel !== shown) { shown = sel; renderFoot(); }
    if (drag) { const s = shot(); const f = s.v / s.round; lab.side(`<section><h3>Launch</h3><div class="ti">${M.KINDS[kind].name}</div><dl><dt>Distance</dt><dd>${LY(s.r)} AU</dd><dt>Speed</dt><dd>${(s.v * M.KMS).toFixed(2)} km/s</dd><dt>A circle needs</dt><dd>${(s.round * M.KMS).toFixed(2)} km/s</dd><dt>Escape needs</dt><dd>${(s.round * Math.SQRT2 * M.KMS).toFixed(2)} km/s</dd></dl><p>${f < 0.05 ? 'Without speed it falls straight in.' : f < 0.97 ? 'Too slow for a circle: it will dip closer.' : f < 1.03 ? 'Just right for a circle, if you aim sideways.' : f < Math.SQRT2 ? 'Faster than a circle: it will swing out farther.' : 'Fast enough to leave for good.'}</p></section>`); return; }
    const b = picked && w.bodies.includes(picked) ? picked : null, c = b && M.centerOf(w, b), o = c && M.orbit(b, c), who = b ? M.pulls(w, b).slice(0, 3) : [];
    lab.side(b ? `<section><h3>Selected</h3><div class="ti">${b.name}</div><dl><dt>Mass</dt><dd>${heavy(b.mass)}</dd>${o ? `<dt>Goes around</dt><dd>${c.name}</dd><dt>Distance</dt><dd>${LY(o.r)} AU</dd><dt>Speed</dt><dd>${(o.v * M.KMS).toFixed(2)} km/s</dd><dt>One round</dt><dd>${years(o.period)}</dd><dt>Nearest</dt><dd>${LY(o.near)} AU</dd><dt>Farthest</dt><dd>${o.bound ? `${LY(o.far)} AU` : 'no limit'}</dd><dt>Eccentricity</dt><dd>${o.e.toFixed(3)}</dd>` : ''}</dl>
        ${o ? `<p>${!o.bound ? 'Faster than the escape speed.' : o.e < 0.05 ? 'Almost a circle.' : o.e < 0.5 ? 'An ellipse.' : 'A long, thin ellipse, like that of a comet.'}</p>` : ''}<div class="row">${lab.button('follow', '', 'Follow', follow === b)}${lab.button('remove', '', 'Remove')}</div></section>${who.length ? `<section><h3>Why it moves like this</h3><p>${!o ? 'It is the heaviest body here, so the others hardly move it.' : o.bound && o.near * 149597870 < c.km + b.km ? `${b.name} falls almost straight toward ${the(c)}. It hardly moves sideways, so this time it will not miss.` : o.bound ? `${b.name} falls toward ${the(c)} all the time (<b style="color:#ff8a8a">red arrow</b>), but it also moves sideways (<b style="color:#7ee0a8">green arrow</b>), so it keeps missing.` : `${b.name} is too fast: ${the(c)} bends its path, but cannot bring it back.`}</p><dl>${who.map((q) => `<dt>Pull of ${the(q.o)}</dt><dd>${q.part > 0.9995 ? '100' : q.part < 0.001 ? 'below 0.1' : (q.part * 100).toFixed(1)}%</dd>`).join('')}</dl></section>` : ''}`
      : `<section><h3>How it works</h3><p>Every body pulls on every other one. Drag to launch: the longer the arrow, the faster. The dotted line shows where it will go.</p><p>Click a body to see its orbit in numbers. Drag with the right mouse button to move the view, and turn the wheel to zoom.</p></section>${lab.challenge ? '' : `<section><h3>${M.SCENES.find((s) => s.id === sceneId).name}</h3><p>${M.SCENES.find((s) => s.id === sceneId).about}</p></section>`}`);
  }

  // ---------------------------------------------------------------- drawing
  function draw(now) {
    const { g, W, H } = lab; g.fillStyle = '#070b18'; g.fillRect(0, 0, W, H);
    for (const [a, b, c] of stars) { g.globalAlpha = 0.25 + 0.5 * c * (0.7 + 0.3 * Math.sin(now / 900 + a * 40)); g.fillStyle = c > 0.9 ? '#ffd9a0' : '#cfdcff'; g.fillRect(Math.round((a * W - cam[0] * scale() * 0.02 * c + W * 9) % W), Math.round((b * H + cam[1] * scale() * 0.02 * c + H * 9) % H), 2, 2); } g.globalAlpha = 1;
    if (areas && picked && w.bodies.includes(picked)) sweep(g, picked);
    for (const b of w.bodies) {
      const T = b.trail, ref = follow && follow !== b ? follow : null; g.fillStyle = `rgb(${b.rgb.map((v) => Math.max(60, v))})`;
      for (let i = 0; i < T.length; i++) { g.globalAlpha = 0.06 + 0.6 * i / T.length; const q = T[i], px = X(ref ? q[0] - q[2] + ref.x : q[0]), py = Y(ref ? q[1] - q[3] + ref.y : q[1]); if (px > -2 && py > -2 && px < W && py < H) g.fillRect(Math.round(px / 2) * 2, Math.round(py / 2) * 2, 2, 2); }
    }
    g.globalAlpha = 1;
    const names = [];      // places that already carry a name, so that names never pile up
    for (const b of w.bodies) {
      const x = X(b.x), y = Y(b.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) { edge(g, x, y, b); continue; }
      if (b.comet) { const s = M.centerOf(w, b), d = Math.hypot(b.x - s.x, b.y - s.y), n = Math.min(60, 60 / Math.max(0.5, d)); for (let k = 1; k < n; k++) { g.globalAlpha = 0.7 * (1 - k / n); g.fillStyle = '#bfe8ff'; g.fillRect(x + (b.x - s.x) / d * k * 2, y - (b.y - s.y) / d * k * 2, 2, 2); } g.globalAlpha = 1; }
      if (b.kind === 'star') { for (const [k, al] of [[2.2, 0.08], [1.6, 0.14]]) { g.globalAlpha = al; ball(g, x, y, b.size * (k + 0.06 * Math.sin(now / 400 + b.id)), b.rgb, 0, 0, 2); } g.globalAlpha = 1; ball(g, x, y, b.size, b.rgb, 0, 0); ball(g, x, y, b.size * 0.6, [255, 245, 200], 0, 0); }
      else if (b.kind === 'hole') { ball(g, x, y, b.size + 4, [255, 150, 60], 0, 0); ball(g, x, y, b.size, [0, 0, 0], 0, 0); }
      else { const s = M.centerOf(w, b), d = s ? Math.hypot(s.x - b.x, s.y - b.y) || 1 : 1; ball(g, x, y, b.size, b.rgb, s ? (s.x - b.x) / d : 0, s ? (b.y - s.y) / d : 0); if (b.name === 'Saturn') { g.fillStyle = '#c9b98a'; g.fillRect(Math.round(x) - b.size * 2, Math.round(y), b.size * 4, 2); } }
      if (b === picked) { g.strokeStyle = '#ffd166'; g.lineWidth = 2; const s = b.size + 6; g.strokeRect(Math.round(x) - s, Math.round(y) - s, 2 * s, 2 * s); }
      if ((!b.mine && !b.debris) || b === picked) names.push([b, x, y + b.size + 15]);
    }
    { const free = []; for (const [b, x, below] of names.sort((p, q) => (q[0] === picked) - (p[0] === picked) || q[0].mass - p[0].mass)) { const half = b.name.length * 3.6 + 3, y = [below, below - 2 * b.size - 28].find((v) => !free.some(([a, c, h]) => Math.abs(c - v) < 14 && Math.abs(a - x) < h + half)); if (y === undefined) continue; free.push([x, y, half]); lab.text(b.name, x, y, { size: 12, color: b === picked ? '#ffd166' : '#aab3dc', back: false }); } }
    if (picked && w.bodies.includes(picked) && !drag) {      // what moves it: speed in green, pull in red
      const b = picked, c = M.centerOf(w, b), [ax, ay] = M.pull(w.bodies, b.x, b.y, b), f = Math.hypot(ax, ay), vx = b.vx - (c?.vx || 0), vy = b.vy - (c?.vy || 0), v = Math.hypot(vx, vy), arrow = (x, y, n, color) => { const l = Math.hypot(x, y) || 1, a = Math.atan2(-y, x), x0 = X(b.x) + x / l * (b.size + 8), y0 = Y(b.y) - y / l * (b.size + 8), x1 = x0 + x / l * n, y1 = y0 - y / l * n; g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); for (const q of [2.6, -2.6]) { g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a + q) * 8, y1 + Math.sin(a + q) * 8); } g.stroke(); };
      if (c && f) { const o = M.orbit(b, c), round = Math.sqrt(M.G * (b.mass + c.mass) / o.r); arrow(ax, ay, 34, '#ff8a8a'); arrow(vx, vy, Math.min(90, 40 * v / round), '#7ee0a8'); }
    }
    for (const f of flashes) { const q = (now - f.at) / 700; if (q < 1) { g.globalAlpha = 1 - q; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, d = 6 + q * 34 * (0.6 + 0.4 * (k % 3)); g.fillStyle = k % 2 ? '#ffd166' : '#ff7a3a'; g.fillRect(X(f.on?.x ?? f.x) + Math.cos(a) * d - 2, Y(f.on?.y ?? f.y) + Math.sin(a) * d - 2, 4, 4); } } } g.globalAlpha = 1; flashes = flashes.filter((f) => now - f.at < 700);
    if (drag) {
      const s = shot(), o = s.c && M.orbit(s.b, s.c), T = Math.min(60, lab.challenge?.ahead || (o ? (o.bound ? o.period * 1.02 : Math.sqrt(s.r ** 3 / s.c.mass) * 2) : 1)), path = aim(s, T);
      path.forEach(([x, y], i) => { if (i % 2) return; g.globalAlpha = 0.9 - 0.6 * i / 200; g.fillStyle = path.hit ? '#ff8a8a' : '#ffd166'; g.fillRect(Math.round(X(x)) - 1, Math.round(Y(y)) - 1, 3, 3); }); g.globalAlpha = 1;
      ball(g, X(drag.at[0]), Y(drag.at[1]), M.KINDS[kind].size, M.KINDS[kind].rgb, 0, 0);
      const x0 = X(drag.at[0]), y0 = Y(drag.at[1]), k = 60 / s.round, x1 = x0 + (s.b.vx - (s.c?.vx || 0)) * k, y1 = y0 - (s.b.vy - (s.c?.vy || 0)) * k, a = Math.atan2(y1 - y0, x1 - x0); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); for (const q of [2.6, -2.6]) { g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a + q) * 9, y1 + Math.sin(a + q) * 9); } g.stroke();
      if (path.hit) { const h = path.hit, r = h.size + 4; g.strokeStyle = '#ff8a8a'; g.lineWidth = 2; g.strokeRect(X(h.x) - r, Y(h.y) - r, 2 * r, 2 * r); g.globalAlpha = 0.5; ball(g, X(h.x), Y(h.y), h.size, h.rgb, 0, 0); g.globalAlpha = 1; lab.text(`Hits ${h.name} here, in ${years(h.t)}`, X(h.x), Y(h.y) - r - 12, { size: 12, color: '#ff8a8a' }); }
      else if (path.near && path.near.d * scale() < 110) { const h = path.near; g.globalAlpha = 0.45; ball(g, X(h.x), Y(h.y), h.size, h.rgb, 0, 0); g.globalAlpha = 1; lab.text(`${h.name} will be here`, X(h.x), Y(h.y) - h.size - 12, { size: 12, color: '#aab3dc' }); }
    }
    const unit = 10 ** Math.round(Math.log10(view * 0.4)), px = unit * scale(), km = unit * 149.6; g.fillStyle = '#8d97c4'; g.fillRect(W - 16 - px, H - 18, px, 2); g.fillRect(W - 16 - px, H - 22, 2, 8); g.fillRect(W - 18, H - 22, 2, 8); lab.text(unit >= 0.01 ? `${unit} AU` : `${(km * 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })} km`, W - 16 - px / 2, H - 32, { size: 12, color: '#aab3dc', back: false });
    lab.text(w.t < 3 ? `${Math.floor(w.t * 365.25)} days` : `${w.t.toFixed(1)} years`, 12, H - 18, { size: 13, align: 'left', color: '#aab3dc', back: false });
  }
  /** Something outside the picture: a small arrow on the edge. */
  function edge(g, x, y, b) { if (b.debris || (b.kind === 'asteroid' && !b.mine)) return; const a = Math.atan2(y - lab.H / 2, x - lab.W / 2), q = Math.min((lab.W / 2 - 12) / Math.abs(Math.cos(a) || 1e-9), (lab.H / 2 - 12) / Math.abs(Math.sin(a) || 1e-9)); g.fillStyle = `rgb(${b.rgb})`; g.fillRect(lab.W / 2 + Math.cos(a) * q - 3, lab.H / 2 + Math.sin(a) * q - 3, 6, 6); }
  /** Kepler's second law: eight slices of one orbit that took the same time. */
  function sweep(g, b) {
    const c = M.centerOf(w, b), o = c && M.orbit(b, c); if (!o?.bound || o.e > 0.99) { return; }
    const at = (MA) => { let E = MA; for (let k = 0; k < 30; k++) E -= (E - o.e * Math.sin(E) - MA) / (1 - o.e * Math.cos(E)); const p = o.a * (Math.cos(E) - o.e), q = o.a * Math.sqrt(1 - o.e ** 2) * Math.sin(E) * o.turn, s = Math.sin(o.tilt), k = Math.cos(o.tilt); return [X(c.x + p * k - q * s), Y(c.y + p * s + q * k)]; };
    for (let n = 0; n < 12; n++) { g.fillStyle = n % 2 ? 'rgba(127,208,255,.20)' : 'rgba(255,209,102,.20)'; g.beginPath(); g.moveTo(X(c.x), Y(c.y)); for (let k = 0; k <= 16; k++) g.lineTo(...at((n + k / 16) / 12 * 2 * Math.PI)); g.closePath(); g.fill(); }
  }

  // ---------------------------------------------------------------- every frame
  lab.loop((dt, now) => {
    if (!paused && !drag) {
      w.px = 1 / scale(); M.run(w, dt * rate, 1500);
      for (const b of w.bodies) { const ref = M.centerOf(w, b), last = b.trail[b.trail.length - 1], q = [b.x, b.y, 0, 0]; if (follow && follow !== b) { q[2] = follow.x; q[3] = follow.y; } if (!last || Math.hypot(X(last[0]) - X(b.x), Y(last[1]) - Y(b.y)) > 2 || (ref && follow)) { b.trail.push(q); if (b.trail.length > TRAIL) b.trail.shift(); } }
      for (const b of w.bodies) if (b.mine && b.star && w.bodies.includes(b.star)) M.watch(w, log, b, b.star);
      if (w.hits.length > hits) { for (const h of w.hits.slice(hits)) { flashes.push({ x: h.x, y: h.y, at: now, on: h.big }); if (h.torn) lab.say(`${h.small.name} is torn apart. The black hole pulls its near side much harder than its far side.`, 'good'); else if (h.small.mine || h.big.mine) lab.say(`${h.small.name} hit ${the(h.big)} at ${(h.speed * M.KMS).toFixed(1)} km/s.`, 'good'); } hits = w.hits.length; ctx.sfx.boom(); if (picked && !w.bodies.includes(picked)) { picked = null; side(true); } }
      for (const k of earned(w, log)) lab.discover(k);
      if (lab.challenge && !lab.over && lab.challenge.check(w, log) === 'won') lab.won();
    }
    if (follow) { if (w.bodies.includes(follow)) cam = [follow.x, follow.y]; else follow = null; }
    draw(now); side();
  });
  leave = () => { kept = lab.challenge ? kept : { w, sceneId, view, rate }; };
  if (params.challenge) lab.openChallenge(params.challenge); else if (kept && !params.scene) { sceneId = kept.sceneId; start(kept.w, kept); } else { sceneId = M.SCENES.some((s) => s.id === params.scene) ? params.scene : 'inner'; start(M.scene(sceneId), M.SCENES.find((s) => s.id === sceneId)); }
  if (params.lesson) lab.openLesson(params.lesson);
}
export default { id: 'orbits', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
