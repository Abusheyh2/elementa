// Canvas drawing for the structure lab. World: metres, y up. cam = { x, y (world at the centre), z (px per metre) }.
import { FONT_BODY } from '../../../ui/fonts.js';
import { BAY, MATERIALS } from './materials.js';
import { SITES, nodeById } from './model.js';
import { windAt } from './engine.js';

const INK = '#e8ecff', DIM = '#98a2cc', GOLD = '#ffd166';
/** green -> gold -> red as a bar gets close to failing */
export function stressColor(u) {
  const t = Math.max(0, Math.min(1, u)), a = t < 0.6 ? [[88, 204, 150], [255, 209, 102], t / 0.6] : [[255, 209, 102], [255, 80, 80], (t - 0.6) / 0.4];
  return `rgb(${a[0].map((v, i) => Math.round(v + (a[1][i] - v) * a[2])).join(',')})`;
}
const thick = (mat, size, z) => Math.max(mat.cable ? 1.5 : 3, Math.min(0.9, mat.sheet ? 0.22 : size * 1.1) * z);

export function createDrawing(g) {
  let W = 1, H = 1, dpr = 1, cam = { x: 5, y: 5, z: 40 }, tilt = 0;    // tilt: 0 = drawing, otherwise radians of the 3D view
  const streaks = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }));
  const sx = (x, d = 0) => W / 2 + ((x - cam.x) * Math.cos(tilt) + d * Math.sin(tilt)) * cam.z;
  const sy = (y, d = 0) => H / 2 - (y - cam.y + (tilt ? d * 0.38 * Math.cos(tilt) : 0)) * cam.z;
  const toWorld = (px, py) => [(px - W / 2) / cam.z + cam.x, (H / 2 - py) / cam.z + cam.y];

  function text(s, x, y, { color = INK, size = 13, align = 'center', bg = 'rgba(11,15,28,.85)' } = {}) {
    g.font = `500 ${size}px ${FONT_BODY}`; g.textAlign = align; g.textBaseline = 'middle';
    const w = g.measureText(s).width, x0 = align === 'center' ? x - w / 2 : x;
    if (bg) { g.fillStyle = bg; g.fillRect(Math.round(x0 - 5), Math.round(y - size / 2 - 4), Math.round(w + 10), size + 8); }
    g.fillStyle = color; g.fillText(s, x, y);
  }
  const line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  const quad = (...p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); };

  function paper(showGrid) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0d1324'; g.fillRect(0, 0, W, H);
    if (!showGrid) return;
    const [x0, y1] = toWorld(0, 0), [x1, y0] = toWorld(W, H);
    const minor = cam.z * 0.5 >= 9;
    for (const [step, color] of [[minor ? 0.5 : 1, '#162038'], [1, '#1d2947'], [5, '#2f3f6b']]) {
      g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const p = Math.round(sx(x)) + 0.5; g.moveTo(p, 0); g.lineTo(p, H); }
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const p = Math.round(sy(y)) + 0.5; g.moveTo(0, p); g.lineTo(W, p); }
      g.stroke();
    }
  }
  function rulers() {
    const [x0, y1] = toWorld(0, 0), [x1, y0] = toWorld(W, H), step = cam.z < 26 ? 5 : cam.z < 45 ? 2 : 1;
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) if (sx(x) > 34) text(`${x}`, sx(x), H - 10, { color: DIM, size: 11, bg: null });
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) if (sy(y) < H - 22 && sy(y) > 60) text(`${y} m`, 8, sy(y), { color: DIM, size: 11, align: 'left', bg: null });
  }

  function ground(site, d0, d1) {
    const far = 400, col = ['#3a4a35', '#55704a'];
    const block = (xa, xb, top, bottom) => {
      g.fillStyle = col[0]; quad([sx(xa, d0), sy(top, d0)], [sx(xb, d0), sy(top, d0)], [sx(xb, d0), sy(bottom, d0)], [sx(xa, d0), sy(bottom, d0)]);
      if (tilt) { g.fillStyle = '#46603d'; quad([sx(xa, d0), sy(top, d0)], [sx(xb, d0), sy(top, d0)], [sx(xb, d1), sy(top, d1)], [sx(xa, d1), sy(top, d1)]); }
      g.fillStyle = col[1]; g.fillRect(sx(xa, d0), sy(top, d0), (sx(xb) - sx(xa)), 4);
    };
    const { gap, rise, island, closed, bed } = SITES[site];
    if (gap) {
      if (closed) { const [a, b] = closed === 'below' ? [-0.3, bed + 1.5] : [20, 0.3]; g.fillStyle = 'rgba(255,92,92,.13)'; g.fillRect(sx(0, d0), sy(a, d0), sx(gap) - sx(0), (a - b) * cam.z); }
      g.fillStyle = '#1c4a86'; g.fillRect(sx(0, d0), sy(bed + 1.5, d0), sx(gap) - sx(0), 2.5 * cam.z);
      block(-far, 0, 0, -far); block(gap, far, rise, -far); block(0, gap, bed, -far); if (island) block(...island, -far);
    } else block(-far, far, 0, -far);
  }

  function support(x, y, kind, d) {
    const px = sx(x, d), py = sy(y, d), r = Math.max(6, Math.min(12, cam.z * 0.22));
    g.fillStyle = '#8d97c4'; g.strokeStyle = '#05070e'; g.lineWidth = 2;
    if (kind === 'fixed') { g.fillRect(px - r * 1.3, py, r * 2.6, r); g.strokeRect(px - r * 1.3, py, r * 2.6, r); return; }
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - r, py + r * 1.3); g.lineTo(px + r, py + r * 1.3); g.closePath(); g.fill(); g.stroke();
    if (kind === 'roller') { g.fillStyle = GOLD; for (const k of [-0.6, 0.6]) { g.beginPath(); g.arc(px + k * r, py + r * 1.7, r * 0.35, 0, 7); g.fill(); } }
  }
  function joint(x, y, weld, d, hot) {
    const r = Math.max(3.5, Math.min(6, cam.z * 0.12)), px = sx(x, d), py = sy(y, d);
    g.fillStyle = hot ? GOLD : weld ? '#b58cff' : INK; g.strokeStyle = '#05070e'; g.lineWidth = 2;
    g.beginPath(); if (weld) g.rect(px - r, py - r, 2 * r, 2 * r); else g.arc(px, py, r, 0, 7);
    g.fill(); g.stroke();
  }
  /** pts: polyline of a bar in world metres */
  function bar(pts, mat, size, color, d, { hot, slack, dash } = {}) {
    const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(sx(x, d), sy(y, d)) : g.moveTo(sx(x, d), sy(y, d)))); };
    const w = thick(mat, size, cam.z); g.lineCap = 'butt'; g.lineJoin = 'round';
    if (hot) { g.strokeStyle = GOLD; g.lineWidth = w + 8; path(); g.stroke(); }
    g.strokeStyle = '#05070e'; g.lineWidth = w + 3; path(); g.stroke();
    if (slack || dash) g.setLineDash([6, 5]);
    g.strokeStyle = color; g.lineWidth = w; path(); g.stroke(); g.setLineDash([]);
    if (mat.road && !tilt) { g.strokeStyle = 'rgba(5,7,14,.45)'; g.lineWidth = Math.max(1, w * 0.16); g.setLineDash([10, 8]); path(); g.stroke(); g.setLineDash([]); }
  }
  const sheets = (list, color) => {                // roof, wall and road surfaces between the two frames of the 3D view
    for (const [p, q, mat, c] of list) { g.fillStyle = color || c; g.globalAlpha = mat.road ? 0.9 : 0.45; quad([sx(p[0], 0), sy(p[1], 0)], [sx(q[0], 0), sy(q[1], 0)], [sx(q[0], BAY), sy(q[1], BAY)], [sx(p[0], BAY), sy(p[1], BAY)]); g.globalAlpha = 1; }
  };

  function truck(t, tonnes) {
    const [a, b] = [t.back, t.front], [ya, yb] = t.ys, ang = Math.atan2(ya - yb, b - a), d = tilt ? BAY / 2 : 0;
    g.save(); g.translate(sx(a, d), sy(ya, d) - 2); g.rotate(ang); const z = cam.z;
    g.fillStyle = '#05070e'; g.fillRect(-1 * z, -2.35 * z, 5.1 * z, 2 * z);
    g.fillStyle = '#ff8a5c'; g.fillRect(-0.9 * z, -2.25 * z, 3.3 * z, 1.75 * z);
    g.fillStyle = '#ffd166'; g.fillRect(2.55 * z, -1.9 * z, 1.45 * z, 1.4 * z); g.fillStyle = '#7fd0ff'; g.fillRect(3.2 * z, -1.7 * z, 0.65 * z, 0.55 * z);
    for (const x of [0, 3]) { g.fillStyle = '#05070e'; g.beginPath(); g.arc(x * z, -0.42 * z, 0.44 * z, 0, 7); g.fill(); g.fillStyle = '#8d97c4'; g.beginPath(); g.arc(x * z, -0.42 * z, 0.2 * z, 0, 7); g.fill(); }
    g.restore(); text(`${tonnes} t`, sx((a + b) / 2, d) - 0.1 * z, sy((ya + yb) / 2, d) - 1.35 * z, { bg: null, color: '#0b0f1c', size: 14 });
  }
  function windLines(v, dt) {
    const k = Math.min(1, v / 60); g.strokeStyle = '#cfe6ff'; g.lineWidth = 2; g.globalAlpha = 0.15 + 0.35 * k;
    g.beginPath();
    const n = Math.round(20 + 50 * k);
    for (let i = 0; i < n; i++) {
      const p = streaks[i], yw = toWorld(0, p.y * H)[1]; p.x += windAt(v, yw) * p.s * dt * cam.z / W * 0.5; if (p.x > 1.1) { p.x = -0.1; p.y = Math.random(); }
      if (yw < 0) continue;
      const len = (0.01 + 0.06 * k * p.s) * W, x = p.x * W, y = Math.round(p.y * H); g.moveTo(x, y); g.lineTo(x + len, y);
    }
    g.stroke(); g.globalAlpha = 1;
  }
  function snowFall(amount, dt) {
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.8;
    for (let i = 0; i < 50 * amount; i++) { const p = streaks[i]; p.y += dt * 0.16 * p.s; if (p.y > 1) { p.y = 0; p.x = Math.random(); } if (toWorld(0, p.y * H)[1] > 0) g.fillRect(Math.round(p.x * W), Math.round(p.y * H), 3, 3); }
    g.globalAlpha = 1;
  }

  return {
    toWorld, sx, sy, text,
    get cam() { return cam; },
    setTilt(a) { tilt = a; },
    get tilt() { return tilt; },
    resize(w, h, ratio) { W = w; H = h; dpr = ratio; },
    fit([x0, y0, x1, y1]) { cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(8, Math.min(90, Math.min(W / (x1 - x0), (H - 50) / (y1 - y0)))) }; },
    zoomAt(px, py, f) { const [wx, wy] = toWorld(px, py); cam.z = Math.max(8, Math.min(160, cam.z * f)); const [nx, ny] = toWorld(px, py); cam.x += wx - nx; cam.y += wy - ny; },

    /** The design on the drafting board. ui: { hover, selBar, selNode, preview, mode } */
    design(d, ui) {
      paper(!tilt); ground(d.site, 0, BAY);
      const at = (id) => { const n = nodeById(d, id); return [n.x, n.y]; };
      for (const depth of tilt ? [BAY, 0] : [0]) {
        g.globalAlpha = depth ? 0.55 : 1;
        for (const b of d.bars) { const m = MATERIALS[b.mat]; bar([at(b.a), at(b.b)], m, b.size, m.color, depth, { hot: !tilt && ui.selBar === b.id }); }
        if (depth) { g.globalAlpha = 1; sheets(d.bars.filter((b) => MATERIALS[b.mat].sheet).map((b) => [at(b.a), at(b.b), MATERIALS[b.mat], MATERIALS[b.mat].color])); crossBars(d.nodes.map((n) => [n.x, n.y])); }
      }
      for (const n of d.nodes) { if (n.support) support(n.x, n.y, n.support, 0); joint(n.x, n.y, n.weld || n.support === 'fixed', 0, ui.selNode === n.id); }
      if (tilt) return;
      for (const b of d.bars) if (b.locked) { const p = at(b.a), q = at(b.b); g.fillStyle = '#05070e'; g.fillRect(sx((p[0] + q[0]) / 2) - 5, sy((p[1] + q[1]) / 2) - 5, 10, 10); g.fillStyle = GOLD; g.fillRect(sx((p[0] + q[0]) / 2) - 3, sy((p[1] + q[1]) / 2) - 2, 6, 5); }
      rulers();
      if (ui.preview) {
        const { x1, y1, x2, y2, mat, size, bad } = ui.preview, L = Math.hypot(x2 - x1, y2 - y1);
        bar([[x1, y1], [x2, y2]], MATERIALS[mat], size, bad ? '#ff5c5c' : MATERIALS[mat].color, 0, { dash: true });
        const deg = Math.round(Math.abs(Math.atan2(y2 - y1, Math.abs(x2 - x1)) * 180 / Math.PI));
        if (L) text(`${L.toFixed(2)} m   ${deg}°`, sx((x1 + x2) / 2), sy((y1 + y2) / 2) - 24, { color: bad ? '#ff8a8a' : GOLD });
      }
      if (ui.hover) {
        const [x, y] = ui.hover, px = sx(x), py = sy(y); g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(px - 6, py - 6, 12, 12);
        g.strokeStyle = 'rgba(255,209,102,.25)'; g.lineWidth = 1; line([px, 0], [px, H]); line([0, py], [W, py]);
      }
    },

    /** A running test. zoomed: how much small movements are enlarged. */
    trial(t, zoomed, dt) {
      const { sim } = t, { X, Y } = sim;
      paper(false);
      const shake = t.shakeX || 0; cam.x -= shake; ground(t.site, 0, BAY);
      if (t.wind) windLines(t.wind, dt);
      const px = (i) => (t.X0[i] == null || zoomed === 1 ? X[i] : t.X0[i] + (X[i] - t.X0[i]) * zoomed);
      const py = (i) => (t.Y0[i] == null || zoomed === 1 ? Y[i] : t.Y0[i] + (Y[i] - t.Y0[i]) * zoomed);
      const ps = (e) => [[px(e.i), py(e.i)], [px(e.j), py(e.j)]];
      for (const depth of tilt ? [BAY, 0] : [0]) {
        g.globalAlpha = depth ? 0.55 : 1;
        sim.bars.forEach((b, k) => {
          const c = b.broken ? '#6b7396' : stressColor(b.util), size = t.design.bars[k].size;
          if (!b.broken) bar([ps(sim.els[b.els[0]])[0], ...b.els.map((e) => ps(sim.els[e])[1])], b.mat, size, c, depth, { slack: sim.els[b.els[0]].slack });
          else for (const e of b.els) bar(ps(sim.els[e]), b.mat, size, c, depth);
        });
        if (depth) { g.globalAlpha = 1; sheets(sim.els.filter((e) => sim.bars[e.bar].mat.sheet).map((e) => [...ps(e), sim.bars[e.bar].mat, stressColor(sim.bars[e.bar].util)])); }
      }
      sim.nodes.forEach((n, i) => { if (n.joint == null) return; if (n.ry) support(X[i], Y[i], n.rt ? 'fixed' : n.rx ? 'pin' : 'roller', 0); joint(px(i), py(i), n.welded, 0); });
      if (t.snow) snowFall(t.snow, dt);
      if (t.truck) truck(t.truck, t.set.truck);
      for (const b of sim.breaks) { const age = sim.t - b.t; if (age < 0.5) { const r = (0.2 + age * 2) * cam.z; g.strokeStyle = age < 0.25 ? '#ffffff' : '#ff5c5c'; g.lineWidth = 3; g.strokeRect(sx(b.x) - r / 2, sy(b.y) - r / 2, r, r); } }
      cam.x += shake;
    },
  };
  function crossBars(pts) { g.strokeStyle = '#55618a'; g.lineWidth = 3; for (const [x, y] of pts) line([sx(x, 0), sy(y, 0)], [sx(x, BAY), sy(y, BAY)]); }
}
