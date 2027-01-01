// Canvas drawing for the bench: grid, beams (additive), objects, screens, labels, angle marks.
// All drawing happens at 1x device pixels. World units are mm; cam.zoom = device px per mm.
import { localParts, paramsOf, lensFocal, BOARD_W, BOARD_H, prismVerts } from '../optics/elements.js';
import { rayRGB, wavelengthToRGB, rgbCss } from '../optics/spectrum.js';
import { piecePoints } from '../optics/geometry.js';
import { FONT_BODY } from '../../../ui/fonts.js';

const C = {
  bench: '#0d1324', gridMinor: 'rgba(58,69,102,0.22)', gridMajor: 'rgba(58,69,102,0.55)',
  body: '#2a3150', body2: '#1b2238', line: '#8d97c4', dark: '#05070e', gold: '#ffd166',
  glass: 'rgba(127,208,255,0.13)', glassLine: '#9fdcff', mirror: '#e8ecff', text: '#e8ecff', muted: '#8d97c4',
};
const GLASS_TINT = { bk7: [127, 208, 255], flint: [200, 190, 255], acrylic: [160, 240, 220], water: [90, 170, 255], diamond: [235, 245, 255] };

export function worldToScreen(cam, x, y) { return [(x - cam.x) * cam.zoom + cam.W / 2, (y - cam.y) * cam.zoom + cam.H / 2]; }
export function screenToWorld(cam, sx, sy) { return [(sx - cam.W / 2) / cam.zoom + cam.x, (sy - cam.H / 2) / cam.zoom + cam.y]; }
export function setWorld(g, cam) { const z = cam.zoom; g.setTransform(z, 0, 0, z, cam.W / 2 - cam.x * z, cam.H / 2 - cam.y * z); }

export function drawGrid(g, cam) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.bench; g.fillRect(0, 0, cam.W, cam.H);
  const [wx0, wy0] = screenToWorld(cam, 0, 0), [wx1, wy1] = screenToWorld(cam, cam.W, cam.H);
  const line = (step, color) => {
    if (step * cam.zoom < 7) return;
    g.beginPath();
    for (let x = Math.floor(wx0 / step) * step; x <= wx1; x += step) { const sx = Math.round((x - cam.x) * cam.zoom + cam.W / 2) + 0.5; g.moveTo(sx, 0); g.lineTo(sx, cam.H); }
    for (let y = Math.floor(wy0 / step) * step; y <= wy1; y += step) { const sy = Math.round((y - cam.y) * cam.zoom + cam.H / 2) + 0.5; g.moveTo(0, sy); g.lineTo(cam.W, sy); }
    g.strokeStyle = color; g.lineWidth = 1; g.stroke();
  };
  line(10, C.gridMinor);
  line(cam.zoom * 100 < 40 ? 500 : 100, C.gridMajor);
}

// ---------------------------------------------------------------- beams
const SK = { laser: 1, flashlight: 1, sun: 0.7, lamp: 0.6, led: 0.9 };
// Brightness follows the power a segment carries relative to its source ray: alpha = √(P/P₀).
// A 4 % Fresnel reflection draws at 0.2, a 50/50 splitter at 0.71, TIR (~100 %) at full strength.
// White light split into a wavelength bundle: each component carries 1/K of the power, so it is
// drawn dimmer; overlapping components add back up to bright white (additive blending).
export const SPLIT_GAIN = 0.5;
export function alphaFor(rel, sk, splitWhite) {
  rel = Math.max(0, Math.min(1, rel));
  let a = Math.sqrt(rel) * (SK[sk] ?? 1);
  // split components overlap and add up; weak ones are attenuated further so a faint
  // overlapping bundle still sums to roughly √(P/P₀) instead of saturating
  if (splitWhite) a *= SPLIT_GAIN * Math.sqrt(Math.min(1, rel / 0.3));
  return a;
}

export function drawBeams(g, cam, segs, dpr) {
  // batch by color + alpha bucket + width class: few strokes even with thousands of segments
  const groups = new Map();
  for (const s of segs) {
    const a = alphaFor(s.rel, s.sk, s.wh);
    const ab = Math.round(a * 20);
    if (ab < 1) continue;                       // too faint to see
    const wide = s.sk === 'laser' ? 2 : s.wl ? 0 : 1;   // laser | split / colored | unsplit white
    const key = (s.wl || 0) * 100 + ab * 3 + wide;
    let gr = groups.get(key);
    if (!gr) { gr = { wl: s.wl, a: ab / 20, wide, list: [] }; groups.set(key, gr); }
    gr.list.push(s);
  }
  setWorld(g, cam);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'butt';
  const z = cam.zoom;
  const GLOW = [4, 6, 7], CORE = [1.25, 2, 2];
  for (const gr of groups.values()) {
    const rgb = rayRGB(gr.wl);
    // weak beams are also thinner (relative to full power for this alpha level)
    const wf = 0.45 + 0.55 * Math.min(1, gr.a / (gr.wide === 0 && gr.wl ? SPLIT_GAIN : 1));
    g.beginPath();
    for (const s of gr.list) { g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); }
    g.strokeStyle = rgbCss(rgb, gr.a * (gr.wide ? 0.22 : 0.16));
    g.lineWidth = (GLOW[gr.wide] * wf * dpr) / z;
    g.stroke();
    g.strokeStyle = rgbCss(rgb.map((v) => Math.min(1, v * 0.85 + 0.15 * gr.a)), gr.a);
    g.lineWidth = (Math.max(1, CORE[gr.wide] * wf) * dpr) / z;
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
}

// colored spots where light lands on screens
export function drawScreenHits(g, cam, screens, dpr) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const id in screens) {
    for (const h of screens[id]) {
      const [sx, sy] = worldToScreen(cam, h.x, h.y);
      const a = Math.min(1, alphaFor(h.rel, h.sk, h.wh) * (h.wh ? 1.6 : 1));
      const s1 = Math.round(10 * dpr), s0 = Math.round(4 * dpr);
      g.fillStyle = rgbCss(h.rgb, a * 0.28); g.fillRect(Math.round(sx - s1 / 2), Math.round(sy - s1 / 2), s1, s1);
      g.fillStyle = rgbCss(h.rgb, Math.min(1, a * 1.1)); g.fillRect(Math.round(sx - s0 / 2), Math.round(sy - s0 / 2), s0, s0);
    }
  }
  g.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- objects
function pathPieces(g, pieces, closed) {
  g.beginPath();
  let first = true;
  for (const p of pieces) {
    if (p.t === 0) {
      if (first || !closed) g.moveTo(p.ax, p.ay);
      g.lineTo(p.bx, p.by);
    } else {
      const pts = piecePoints(p, 24);
      if (first || !closed) g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    }
    first = false;
  }
  if (closed) g.closePath();
}

function rect(g, x, y, w, h, fill, stroke, lw) {
  g.fillStyle = fill; g.fillRect(x, y, w, h);
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeRect(x, y, w, h); }
}

// Draws one object in its local frame. Caller sets the transform (world * translate * rotate).
// px = size of one device pixel in local units.
export function drawObject(g, obj, px, opt = {}) {
  const p = paramsOf(obj);
  const lw = 2 * px;
  g.lineJoin = 'miter';
  switch (obj.type) {
    case 'laser': {
      rect(g, -25, -8, 50, 16, C.body, C.line, lw);
      rect(g, -25, -8, 8, 16, C.body2);
      const col = rgbCss(wavelengthToRGB(p.wavelength));
      rect(g, 19, -4, 6, 8, col);
      rect(g, -12, -2, 24, 4, C.dark);
      rect(g, -10, -1, Math.max(1, 20 * Math.min(1, p.power / 300)), 2, col);
      break;
    }
    case 'flashlight': {
      const h = Math.max(p.width, 0) + 12;
      rect(g, -18, -h / 2, 36, h, C.body, C.line, lw);
      rect(g, 13, -h / 2 + 3, 5, h - 6, '#fff3d6');
      rect(g, -14, -3, 16, 6, C.dark);
      break;
    }
    case 'lamp': {
      g.fillStyle = 'rgba(255,220,140,0.25)'; g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#a06a10'; g.lineWidth = lw; g.beginPath(); g.moveTo(-4, 2); g.lineTo(-2, -2); g.lineTo(0, 2); g.lineTo(2, -2); g.lineTo(4, 2); g.stroke();
      rect(g, -4, 8, 8, 6, C.line);
      break;
    }
    case 'led': {
      const col = rgbCss(wavelengthToRGB(p.wavelength));
      rect(g, -9, -6, 8, 12, C.body, C.line, lw);
      g.fillStyle = col; g.beginPath(); g.moveTo(-1, -6); g.lineTo(2, -6); g.arc(2, 0, 6, -Math.PI / 2, Math.PI / 2); g.lineTo(-1, 6); g.closePath(); g.fill();
      rect(g, -14, -4, 5, 2, C.line); rect(g, -14, 2, 5, 2, C.line);
      break;
    }
    case 'sun': {
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(-22, 0, 12, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffd166'; g.lineWidth = lw;
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.moveTo(-22 + Math.cos(a) * 15, Math.sin(a) * 15); g.lineTo(-22 + Math.cos(a) * 20, Math.sin(a) * 20); }
      g.stroke();
      g.setLineDash([4 * px, 4 * px]); g.strokeStyle = 'rgba(255,209,102,0.6)';
      g.beginPath(); g.moveTo(0, -p.width / 2); g.lineTo(0, p.width / 2); g.stroke(); g.setLineDash([]);
      break;
    }
    case 'mirror': {
      const L = p.length / 2;
      rect(g, -5, -L, 4, 2 * L, '#3a4566');
      g.strokeStyle = '#5a6488'; g.lineWidth = px;
      g.beginPath(); for (let y = -L + 4; y < L; y += 8) { g.moveTo(-1, y); g.lineTo(-5, y + 4); } g.stroke();
      rect(g, -1.5, -L, 3, 2 * L, C.mirror);
      break;
    }
    case 'concave': case 'convex': {
      const part = localParts(obj)[0].pieces[0];
      const back = { ...part, r: part.r + (obj.type === 'concave' ? 4 : -4) };
      g.strokeStyle = '#3a4566'; g.lineWidth = 5; pathPieces(g, [back], false); g.stroke();
      g.strokeStyle = C.mirror; g.lineWidth = Math.max(3, 3 * px); pathPieces(g, [part], false); g.stroke();
      break;
    }
    case 'lens': case 'dlens': case 'prism': case 'block': case 'semi': case 'fiber': {
      const part = localParts(obj)[0];
      const t = GLASS_TINT[p.material] || GLASS_TINT.bk7;
      pathPieces(g, part.pieces, true);
      g.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},0.14)`; g.fill();
      g.strokeStyle = `rgb(${t[0]},${t[1]},${t[2]})`; g.lineWidth = lw; g.stroke();
      if (obj.type === 'prism') { // highlight apex
        const v = prismVerts(p); g.fillStyle = `rgb(${t[0]},${t[1]},${t[2]})`; g.fillRect(v[0][0] - 2 * px, v[0][1] - 2 * px, 4 * px, 4 * px);
      }
      break;
    }
    case 'splitter': {
      const L = p.length / 2;
      rect(g, -2, -L, 4, 2 * L, 'rgba(200,220,255,0.25)', 'rgba(220,235,255,0.9)', px);
      g.strokeStyle = C.mirror; g.lineWidth = lw; g.setLineDash([6 * px, 4 * px]);
      g.beginPath(); g.moveTo(0, -L); g.lineTo(0, L); g.stroke(); g.setLineDash([]);
      break;
    }
    case 'filter': {
      const L = p.length / 2, rgb = wavelengthToRGB(p.center);
      rect(g, -3, -L, 6, 2 * L, rgbCss(rgb, 0.45), rgbCss(rgb), lw);
      break;
    }
    case 'grating': {
      const L = p.length / 2;
      rect(g, -3, -L, 6, 2 * L, 'rgba(180,140,255,0.18)', '#b58cff', lw);
      g.strokeStyle = '#b58cff'; g.lineWidth = px; g.beginPath();
      const step = Math.max(2, 6 * px);
      for (let y = -L + step; y < L; y += step) { g.moveTo(-3, y); g.lineTo(3, y); }
      g.stroke();
      break;
    }
    case 'blocker': case 'slit': {
      for (const part of localParts(obj)) { pathPieces(g, part.pieces, true); g.fillStyle = '#2b2f3e'; g.fill(); g.strokeStyle = '#5a6080'; g.lineWidth = lw; g.stroke(); }
      break;
    }
    case 'screen': {
      const L = p.length / 2;
      rect(g, -2, -L, 4, 2 * L, '#c9cfe6');
      rect(g, -6, -L, 4, 2 * L, '#3a4566');
      break;
    }
    case 'meter': case 'port-in': {
      const w = obj.type === 'meter' ? 16 : 14, h = obj.type === 'meter' ? 30 : 24;
      rect(g, -w / 2, -h / 2, w, h, C.body, obj.type === 'port-in' ? '#7fd0ff' : C.line, lw);
      const r = opt.reading;
      const face = r && r.power > 1e-6 ? rgbCss([r.r / r.power, r.g / r.power, r.b / r.power]) : '#1d3a6a';
      rect(g, w / 2 - 4, -h / 2 + 2, 4, h - 4, face);
      if (obj.type === 'port-in') { // solar-cell grid
        g.strokeStyle = 'rgba(127,208,255,0.6)'; g.lineWidth = px; g.beginPath();
        for (let y = -h / 2 + 6; y < h / 2 - 2; y += 6) { g.moveTo(-w / 2 + 2, y); g.lineTo(w / 2 - 5, y); }
        g.stroke();
      } else {
        rect(g, -5, -10, 6, 12, C.dark);
      }
      break;
    }
    case 'port-out': {
      const on = obj.emit && obj.emit.on;
      const col = obj.emit && obj.emit.white ? '#fff6d8' : rgbCss(wavelengthToRGB((obj.emit && obj.emit.wavelength) || 650));
      rect(g, -15, -7, 30, 14, C.body, '#ff8a5c', lw);
      rect(g, 10, -4, 5, 8, on ? col : '#3a2020');
      rect(g, -11, -2, 16, 4, C.dark);
      break;
    }
    case 'board': {
      rect(g, -BOARD_W / 2, -BOARD_H / 2, BOARD_W, BOARD_H, '#0f3b2a', '#2f8f5a', lw);
      rect(g, -BOARD_W / 2 + 4, -BOARD_H / 2 + 4, BOARD_W - 8, BOARD_H - 8, '#123f2e');
      if (opt.thumb) {
        g.imageSmoothingEnabled = false;
        g.drawImage(opt.thumb, -BOARD_W / 2 + 8, -BOARD_H / 2 + 14, BOARD_W - 16, BOARD_H - 22);
      }
      // power indicator
      const st = opt.status || 'off';
      rect(g, BOARD_W / 2 - 14, -BOARD_H / 2 + 4, 8, 6, st === 'ok' ? '#7ee0a8' : st === 'error' ? '#ff5c5c' : '#3a4566');
      for (let i = 0; i < 6; i++) rect(g, -BOARD_W / 2 + 8 + i * 8, -BOARD_H / 2 + 5, 4, 4, '#c9a24a');
      break;
    }
    default: break;
  }
}

// small marks for focal points and labels, drawn in local frame
export function drawFocalMarks(g, obj, px, selected) {
  let fs = null;
  if (obj.type === 'lens' || obj.type === 'dlens') { const f = Math.abs(lensFocal(obj, 550)); fs = [f, -f]; }
  else if (obj.type === 'concave') fs = [paramsOf(obj).radius / 2];
  else if (obj.type === 'convex') fs = [-paramsOf(obj).radius / 2];
  if (!fs) return;
  const col = selected ? 'rgba(255,209,102,0.95)' : 'rgba(255,209,102,0.55)';
  if (selected) {
    const L = Math.max(...fs.map(Math.abs)) * 1.3;
    g.strokeStyle = 'rgba(255,209,102,0.25)'; g.lineWidth = px; g.setLineDash([4 * px, 4 * px]);
    g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.setLineDash([]);
  }
  g.strokeStyle = col; g.lineWidth = 2 * px;
  const s = 5 * px;
  g.beginPath();
  for (const f of fs) { g.moveTo(f - s, -s); g.lineTo(f + s, s); g.moveTo(f - s, s); g.lineTo(f + s, -s); }
  g.stroke();
}

export function focalLabelPoints(obj) {
  if (obj.type === 'lens' || obj.type === 'dlens') { const f = lensFocal(obj, 550); return [[Math.abs(f), 0, f], [-Math.abs(f), 0, null]]; }
  if (obj.type === 'concave') { const R = paramsOf(obj).radius; return [[R / 2, 0, R / 2]]; }
  if (obj.type === 'convex') { const R = paramsOf(obj).radius; return [[-R / 2, 0, -R / 2]]; }
  return [];
}

export function drawText(g, text, x, y, dpr, { color = C.text, size = 12, align = 'left', bg = 'rgba(11,15,28,0.8)' } = {}) {
  g.font = `${Math.round(size * dpr)}px ${FONT_BODY}`;
  g.textAlign = align; g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  const pad = 3 * dpr, h = (size + 4) * dpr;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (bg) { g.fillStyle = bg; g.fillRect(Math.round(x0 - pad), Math.round(y - h / 2), Math.round(w + pad * 2), Math.round(h)); }
  g.fillStyle = color; g.fillText(text, Math.round(x), Math.round(y));
}

export function drawAngles(g, cam, angles, dpr) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const a of angles) {
    const [sx, sy] = worldToScreen(cam, a.x, a.y);
    const L = 34 * dpr;
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = dpr; g.setLineDash([4 * dpr, 3 * dpr]);
    g.beginPath(); g.moveTo(sx + a.nx * L, sy + a.ny * L); g.lineTo(sx - a.nx * L, sy - a.ny * L); g.stroke(); g.setLineDash([]);
    const t = a.kind === 'tir' ? `θ ${a.th1.toFixed(1)}° TIR` : a.kind === 'reflect' ? `θ ${a.th1.toFixed(1)}°` : `θ₁ ${a.th1.toFixed(1)}°  θ₂ ${a.th2.toFixed(1)}°`;
    drawText(g, t, sx + a.nx * L + 4 * dpr, sy + a.ny * L, dpr, { size: 11, color: a.kind === 'tir' ? '#ff8a5c' : '#ffd166' });
  }
}

export { C as COLORS };
