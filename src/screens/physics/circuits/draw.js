// Schematic symbol drawing (shared by the editor and the bench thumbnail). Canvas 2D, no DOM state.
import { COMP_BY_TYPE, rotOffset, partBox, wavelengthCSS, wavelengthRGB, formatSI } from './components.js';
import { getSim } from './solver.js';

export const INK = '#d8deff';
export const INK_DIM = '#6f7aa8';
export const SEL = '#ffd166';
export const PROBE_COLORS = { yellow: '#ffe14d', cyan: '#4de8ff', pink: '#ff6bd5', green: '#7dff6a' };

// voltage -> wire colour, blue (low) -> violet -> red (high)
export function voltColor(v, vmin, vmax) {
  const span = Math.max(1e-6, vmax - vmin);
  let f = (v - vmin) / span; f = f < 0 ? 0 : f > 1 ? 1 : f;
  const stops = [[70, 120, 255], [170, 100, 230], [255, 80, 70]];
  const s = f * 2, i = Math.min(1, Math.floor(s)), u = s - i;
  const a = stops[i], b = stops[i + 1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * u)},${Math.round(a[1] + (b[1] - a[1]) * u)},${Math.round(a[2] + (b[2] - a[2]) * u)})`;
}

const TAU = Math.PI * 2;

function line(g, pts) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
}
function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); }
function arrow(g, x1, y1, x2, y2, hs = 0.25) {
  line(g, [x1, y1, x2, y2]);
  const a = Math.atan2(y2 - y1, x2 - x1);
  g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - hs * Math.cos(a - 0.5), y2 - hs * Math.sin(a - 0.5));
  g.lineTo(x2 - hs * Math.cos(a + 0.5), y2 - hs * Math.sin(a + 0.5));
  g.closePath(); g.fillStyle = g.strokeStyle; g.fill();
}
function zigzag(g, x0, x1, amp) {
  const n = 6, dx = (x1 - x0) / n;
  g.beginPath(); g.moveTo(x0, 0);
  for (let i = 0; i < n; i++) g.lineTo(x0 + dx * (i + 0.5), i % 2 ? amp : -amp);
  g.lineTo(x1, 0); g.stroke();
}
function diodeBody(g, fill) {
  g.beginPath(); g.moveTo(-0.55, -0.6); g.lineTo(-0.55, 0.6); g.lineTo(0.55, 0); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.stroke();
  line(g, [0.55, -0.6, 0.55, 0.6]);
}
// hard-edged pixel glow: concentric squares with falling alpha
function glow(g, x, y, r, rgb, k) {
  if (k <= 0.01) return;
  k = Math.min(1.4, k);
  for (let i = 4; i >= 1; i--) {
    const s = r * (0.4 + i * 0.35) * (0.6 + 0.4 * Math.min(1, k));
    g.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.12 + 0.1 * (4 - i)) * Math.min(1, k)})`;
    g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
}

function leads(g, def, colorOf) {
  // short lead from each terminal toward the body
  def.terms.forEach(([tx, ty], k) => {
    g.strokeStyle = colorOf(k);
    let ex = tx, ey = ty;
    if (Math.abs(tx) >= 2 || (def.type === 'chip' && Math.abs(tx) === 3)) ex = tx - Math.sign(tx) * (def.type === 'chip' ? 0.8 : 1);
    else if (Math.abs(ty) >= 2) ey = ty - Math.sign(ty) * (def.type === 'npn' ? 0.9 : 1);
    if (def.type === 'npn' || def.type === 'ground' || def.type === 'probe' || def.type === 'transformer' || def.type === 'relay') return;
    if (ex !== tx || ey !== ty) line(g, [tx, ty, ex, ey]);
  });
}

// Draw one part. ox, oy: screen position of the part origin; G: pixels per grid unit.
// o: { st, selected, colorOf(k), time, hover, label, showLabel, ink }
export function drawPart(g, part, ox, oy, G, o = {}) {
  const def = COMP_BY_TYPE[part.type];
  if (!def) return;
  const st = o.st || null, p = part.params || {};
  const ink = o.selected ? SEL : (o.ink || INK);
  const colorOf = o.colorOf || (() => ink);
  const texts = [];
  g.save();
  g.translate(ox, oy);
  g.rotate((part.rot || 0) * Math.PI / 2);
  g.scale(G, G);
  g.lineWidth = Math.max(1.5, G / 10) / G;
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  leads(g, def, colorOf);
  g.strokeStyle = ink; g.fillStyle = ink;
  const t = o.time || 0;
  switch (part.type) {
    case 'resistor': zigzag(g, -1, 1, 0.38); break;
    case 'varres': zigzag(g, -1, 1, 0.38); arrow(g, -0.9, 0.75, 0.95, -0.8); break;
    case 'potentiometer': {
      zigzag(g, -1, 1, 0.38);
      const px = -1 + 2 * Math.min(1, Math.max(0, +p.pos || 0));
      g.strokeStyle = colorOf(2); line(g, [0, 2, 0, 1.3, px, 1.3]);
      g.strokeStyle = ink; arrow(g, px, 1.3, px, 0.45);
      break;
    }
    case 'battery': {
      line(g, [-1, 0, -0.25, 0]); line(g, [0.25, 0, 1, 0]);
      line(g, [-0.25, -0.85, -0.25, 0.85]);
      g.lineWidth *= 2.2; line(g, [0.25, -0.45, 0.25, 0.45]);
      texts.push([-0.85, -0.75, '+']);
      break;
    }
    case 'dcsource': case 'acsource': case 'isource': {
      line(g, [-1, 0, -0.85, 0]); line(g, [0.85, 0, 1, 0]);
      circle(g, 0, 0, 0.85, '#141a2e');
      g.strokeStyle = ink;
      if (part.type === 'dcsource') { line(g, [-0.55, 0, -0.15, 0]); line(g, [-0.35, -0.2, -0.35, 0.2]); line(g, [0.2, 0, 0.55, 0]); }
      else if (part.type === 'acsource') {
        g.beginPath();
        for (let i = 0; i <= 16; i++) { const x = -0.55 + 1.1 * i / 16, y = -0.35 * Math.sin(TAU * i / 16); i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      } else arrow(g, 0.5, 0, -0.5, 0, 0.3);
      if (part.type === 'acsource') texts.push([-1.2, -0.85, '+']);
      break;
    }
    case 'solar': {
      g.fillStyle = '#1d2a5a'; g.fillRect(-1, -0.7, 2, 1.4); g.strokeRect(-1, -0.7, 2, 1.4);
      g.strokeStyle = '#5a7ad8';
      for (let i = 1; i < 4; i++) line(g, [-1 + i * 0.5, -0.7, -1 + i * 0.5, 0.7]);
      line(g, [-1, 0, 1, 0]);
      g.strokeStyle = (st && st.lit) || p.torch ? '#ffd166' : INK_DIM;
      arrow(g, -0.9, -1.6, -0.5, -0.9); arrow(g, 0.1, -1.6, 0.5, -0.9);
      texts.push([-1.4, -0.7, '+']);
      break;
    }
    case 'ground': {
      g.strokeStyle = colorOf(0); line(g, [0, 0, 0, 0.5]);
      g.strokeStyle = ink;
      line(g, [-0.7, 0.5, 0.7, 0.5]); line(g, [-0.45, 0.8, 0.45, 0.8]); line(g, [-0.2, 1.1, 0.2, 1.1]);
      break;
    }
    case 'capacitor': {
      line(g, [-1, 0, -0.25, 0]); line(g, [0.25, 0, 1, 0]);
      const C = +p.C || 0, v = st ? st.V || 0 : 0;
      const k = Math.min(1, Math.abs(v) / 9);
      if (k > 0.02) {
        const pos = v >= 0 ? -0.25 : 0.25;
        g.fillStyle = `rgba(255,92,92,${0.25 + 0.6 * k})`; g.fillRect(pos - 0.18 * (pos < 0 ? 1 : 0), -0.85 * k, 0.18, 1.7 * k);
        g.fillStyle = `rgba(80,140,255,${0.25 + 0.6 * k})`; g.fillRect(-pos - 0.18 * (-pos < 0 ? 1 : 0), -0.85 * k, 0.18, 1.7 * k);
      }
      g.lineWidth *= 1.6;
      line(g, [-0.25, -0.85, -0.25, 0.85]); line(g, [0.25, -0.85, 0.25, 0.85]);
      texts.push([-0.75, -0.75, '+']);
      void C;
      break;
    }
    case 'inductor': {
      g.beginPath();
      for (let i = 0; i < 4; i++) g.arc(-0.75 + i * 0.5, 0, 0.25, Math.PI, 0, false);
      g.stroke();
      break;
    }
    case 'fuse': {
      g.strokeRect(-1, -0.35, 2, 0.7);
      if (st && st.blown) { g.strokeStyle = '#ff5c5c'; line(g, [-1, 0, -0.25, 0.15]); line(g, [0.25, -0.15, 1, 0]); }
      else line(g, [-1, 0, 1, 0]);
      break;
    }
    case 'transformer': {
      g.strokeStyle = colorOf(0); line(g, [-2, -1, -0.9, -1]);
      g.strokeStyle = colorOf(1); line(g, [-2, 1, -0.9, 1]);
      g.strokeStyle = colorOf(2); line(g, [2, -1, 0.9, -1]);
      g.strokeStyle = colorOf(3); line(g, [2, 1, 0.9, 1]);
      g.strokeStyle = ink;
      g.beginPath(); for (let i = 0; i < 4; i++) g.arc(-0.9, -0.75 + i * 0.5, 0.25, -Math.PI / 2, Math.PI / 2, false); g.stroke();
      g.beginPath(); for (let i = 0; i < 4; i++) g.arc(0.9, -0.75 + i * 0.5, 0.25, -Math.PI / 2, Math.PI / 2, true); g.stroke();
      line(g, [-0.2, -1.3, -0.2, 1.3]); line(g, [0.2, -1.3, 0.2, 1.3]);
      break;
    }
    case 'relay': {
      g.strokeStyle = colorOf(0); line(g, [-2, -1, -1.2, -1, -1.2, -0.6]);
      g.strokeStyle = colorOf(1); line(g, [-2, 1, -1.2, 1, -1.2, 0.6]);
      g.strokeStyle = colorOf(2); line(g, [2, -1, 0.7, -1]);
      g.strokeStyle = colorOf(3); line(g, [2, 1, 0.7, 1]);
      g.strokeStyle = ink;
      g.strokeRect(-1.5, -0.6, 0.6, 1.2);
      line(g, [-1.5, 0.4, -0.9, -0.4]);
      const on = st && st.on;
      circle(g, 0.7, -1, 0.08, ink); circle(g, 0.7, 1, 0.08, ink);
      line(g, on ? [0.7, -1, 0.7, 1] : [0.7, -1, 0.15, 0.85]);
      g.setLineDash([0.15, 0.15]); line(g, [-0.9, 0, on ? 0.7 : 0.45, 0]); g.setLineDash([]);
      break;
    }
    case 'switch': {
      line(g, [-1, 0, -0.8, 0]); line(g, [0.8, 0, 1, 0]);
      circle(g, -0.8, 0, 0.1, ink); circle(g, 0.8, 0, 0.1, ink);
      const on = st ? st.on : !!p.closed;
      line(g, on ? [-0.8, 0, 0.8, 0] : [-0.8, 0, 0.6, -0.75]);
      break;
    }
    case 'button': {
      line(g, [-1, 0, -0.7, 0]); line(g, [0.7, 0, 1, 0]);
      circle(g, -0.7, 0, 0.1, ink); circle(g, 0.7, 0, 0.1, ink);
      const y = p.pressed ? -0.1 : -0.5;
      line(g, [-0.85, y, 0.85, y]); line(g, [0, y, 0, y - 0.45]); line(g, [-0.3, y - 0.45, 0.3, y - 0.45]);
      break;
    }
    case 'diode': line(g, [-1, 0, 1, 0]); diodeBody(g, '#141a2e'); break;
    case 'zener': {
      line(g, [-1, 0, -0.55, 0]); line(g, [0.55, 0, 1, 0]);
      g.beginPath(); g.moveTo(-0.55, -0.6); g.lineTo(-0.55, 0.6); g.lineTo(0.55, 0); g.closePath(); g.fillStyle = '#141a2e'; g.fill(); g.stroke();
      line(g, [0.3, -0.75, 0.55, -0.6, 0.55, 0.6, 0.8, 0.75]);
      break;
    }
    case 'led': case 'laser': case 'photodiode': {
      const wl = +p.wl || 630;
      const rgb = part.type === 'photodiode' ? [180, 140, 255] : wavelengthRGB(wl);
      let k = 0;
      if (st && !st.burnt && part.type === 'led') k = Math.min(1.5, Math.max(0, st.I) / 0.02);
      if (st && !st.burnt && part.type === 'laser') k = st.I > (+p.Ith || 0.02) ? 1.2 : Math.max(0, st.I) / (+p.Ith || 0.02) * 0.3;
      glow(g, 0, 0, 0.9, rgb, k);
      line(g, [-1, 0, -0.55, 0]); line(g, [0.55, 0, 1, 0]);
      diodeBody(g, part.type === 'photodiode' ? '#141a2e' : `rgb(${Math.round(rgb[0] * (0.35 + 0.65 * Math.min(1, k)))},${Math.round(rgb[1] * (0.35 + 0.65 * Math.min(1, k)))},${Math.round(rgb[2] * (0.35 + 0.65 * Math.min(1, k)))})`);
      if (part.type === 'led') { arrow(g, 0, -0.75, 0.55, -1.3, 0.2); arrow(g, 0.4, -0.6, 0.95, -1.15, 0.2); }
      if (part.type === 'photodiode') {
        g.strokeStyle = p.torch ? '#ffd166' : INK_DIM;
        arrow(g, 0.7, -1.4, 0.2, -0.85, 0.2); arrow(g, 1.15, -1.25, 0.65, -0.7, 0.2);
      }
      if (part.type === 'laser') {
        g.strokeStyle = k >= 1 ? wavelengthCSS(wl) : INK_DIM;
        g.lineWidth *= k >= 1 ? 2 : 1;
        arrow(g, 0, -0.7, 0, -1.6, 0.3);
      }
      if (st && st.burnt) { g.strokeStyle = '#ff5c5c'; line(g, [-0.5, -0.5, 0.5, 0.5]); line(g, [-0.5, 0.5, 0.5, -0.5]); }
      break;
    }
    case 'ldr': {
      line(g, [-1, 0, -0.6, 0]); line(g, [0.6, 0, 1, 0]);
      circle(g, 0, 0, 0.85, '#141a2e'); g.strokeStyle = ink;
      g.strokeRect(-0.6, -0.25, 1.2, 0.5);
      g.strokeStyle = p.torch ? '#ffd166' : INK_DIM;
      arrow(g, -0.6, -1.6, -0.25, -0.95, 0.2); arrow(g, 0.2, -1.6, 0.55, -0.95, 0.2);
      break;
    }
    case 'bulb': {
      const k = st ? Math.max(0, st.P) / Math.max(1e-3, +p.ratedW || 1) : 0;
      glow(g, 0, 0, 1.1, [255, 220, 140], k);
      line(g, [-1, 0, -0.85, 0]); line(g, [0.85, 0, 1, 0]);
      circle(g, 0, 0, 0.85, k > 0.05 ? `rgba(255,${Math.round(180 + 60 * Math.min(1, k))},90,${Math.min(1, 0.25 + k)})` : '#141a2e');
      g.strokeStyle = ink;
      line(g, [-0.6, -0.6, 0.6, 0.6]); line(g, [-0.6, 0.6, 0.6, -0.6]);
      break;
    }
    case 'motor': {
      line(g, [-1, 0, -0.85, 0]); line(g, [0.85, 0, 1, 0]);
      circle(g, 0, 0, 0.85, '#141a2e'); g.strokeStyle = ink;
      const a = st ? (st.angle || 0) * 0.08 : 0;
      g.strokeStyle = st && Math.abs(st.w) > 1 ? '#7ee0a8' : INK_DIM;
      for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; line(g, [0, 0, 0.6 * Math.cos(b), 0.6 * Math.sin(b)]); }
      texts.push([0, 0, 'M', 'center', ink]);
      break;
    }
    case 'buzzer': {
      line(g, [-1, 0, -0.5, 0]); line(g, [0.5, 0, 1, 0]);
      g.fillStyle = '#141a2e'; g.fillRect(-0.5, -0.6, 1, 1.2); g.strokeRect(-0.5, -0.6, 1, 1.2);
      circle(g, 0, 0, 0.25, null);
      const on = st && Math.abs(st.V) > 2;
      if (on) {
        g.strokeStyle = '#7ee0a8';
        const ph = (t * 6) % 1;
        for (let i = 0; i < 2; i++) { const r = 0.7 + ((ph + i * 0.5) % 1) * 0.6; g.beginPath(); g.arc(0, 0, r, -2.3, -0.8); g.stroke(); }
      }
      break;
    }
    case 'ammeter': case 'voltmeter': {
      line(g, [-1, 0, -0.85, 0]); line(g, [0.85, 0, 1, 0]);
      circle(g, 0, 0, 0.85, '#10261c'); g.strokeStyle = ink;
      texts.push([0, 0, part.type === 'ammeter' ? 'A' : 'V', 'center', '#7ee0a8']);
      if (st) texts.push([0, 1.45, part.type === 'ammeter' ? formatSI(st.I, 'A') : formatSI(st.V, 'V'), 'center', '#7ee0a8', true]);
      break;
    }
    case 'probe': {
      g.strokeStyle = colorOf(0); line(g, [0, 0, 0, -0.75]);
      g.strokeStyle = ink;
      circle(g, 0, -1.1, 0.35, PROBE_COLORS[p.color] || PROBE_COLORS.yellow);
      break;
    }
    case 'npn': {
      g.strokeStyle = colorOf(0); line(g, [-2, 0, -0.5, 0]);
      g.strokeStyle = colorOf(1); line(g, [1, -2, 1, -1.05]);
      g.strokeStyle = colorOf(2); line(g, [1, 2, 1, 1.05]);
      g.strokeStyle = ink;
      circle(g, 0.25, 0, 1.15, null);
      g.lineWidth *= 1.8; line(g, [-0.5, -0.7, -0.5, 0.7]); g.lineWidth /= 1.8;
      line(g, [-0.5, -0.3, 1, -1.05]);
      arrow(g, -0.5, 0.3, 1, 1.05, 0.3);
      break;
    }
    case 'and': case 'nand': case 'or': case 'nor': case 'xor': {
      const isOr = part.type !== 'and' && part.type !== 'nand';
      const out = st ? st.out : 0;
      g.strokeStyle = colorOf(0); line(g, [-2, -1, isOr ? -0.95 : -1.2, -1]);
      g.strokeStyle = colorOf(1); line(g, [-2, 1, isOr ? -0.95 : -1.2, 1]);
      const neg = part.type === 'nand' || part.type === 'nor';
      g.strokeStyle = colorOf(2); line(g, [neg ? 1.6 : 1.2, 0, 2, 0]);
      g.strokeStyle = ink; g.fillStyle = out ? '#203a2c' : '#141a2e';
      g.beginPath();
      if (!isOr) { g.moveTo(-1.2, -1.3); g.lineTo(0, -1.3); g.arc(0, 0, 1.3, -Math.PI / 2, Math.PI / 2); g.lineTo(-1.2, 1.3); g.closePath(); }
      else { g.moveTo(-1.3, -1.3); g.quadraticCurveTo(0.3, -1.3, 1.25, 0); g.quadraticCurveTo(0.3, 1.3, -1.3, 1.3); g.quadraticCurveTo(-0.7, 0, -1.3, -1.3); g.closePath(); }
      g.fill(); g.stroke();
      if (part.type === 'xor') { g.beginPath(); g.moveTo(-1.65, -1.3); g.quadraticCurveTo(-1.05, 0, -1.65, 1.3); g.stroke(); }
      if (neg) circle(g, 1.42, 0, 0.17, '#141a2e');
      texts.push([-0.15, 0, part.type.toUpperCase(), 'center', out ? '#7ee0a8' : INK_DIM, true]);
      break;
    }
    case 'not': {
      const out = st ? st.out : 0;
      g.strokeStyle = colorOf(1); line(g, [1.25, 0, 2, 0]);
      g.strokeStyle = ink; g.fillStyle = out ? '#203a2c' : '#141a2e';
      g.beginPath(); g.moveTo(-1, -0.9); g.lineTo(-1, 0.9); g.lineTo(0.85, 0); g.closePath(); g.fill(); g.stroke();
      circle(g, 1.05, 0, 0.18, '#141a2e');
      break;
    }
    case 'dff': {
      g.fillStyle = '#141a2e'; g.fillRect(-1.2, -1.7, 2.4, 3.4); g.strokeRect(-1.2, -1.7, 2.4, 3.4);
      line(g, [-1.2, 0.75, -0.85, 1, -1.2, 1.25]);
      texts.push([-0.75, -1, 'D', 'left', INK_DIM, true], [0.75, -1, 'Q', 'right', st && st.q ? '#7ee0a8' : INK_DIM, true], [0.75, 1, 'Q̄', 'right', st && !st.q ? '#7ee0a8' : INK_DIM, true]);
      break;
    }
    case 'sevenseg': {
      g.fillStyle = '#0d0f18'; g.fillRect(-1.2, -3.5, 3, 7); g.strokeRect(-1.2, -3.5, 3, 7);
      const S = [[-0.4, -2.2, 1.2, -2.2], [1.2, -2.2, 1.2, 0], [1.2, 0, 1.2, 2.2], [-0.4, 2.2, 1.2, 2.2], [-0.4, 0, -0.4, 2.2], [-0.4, -2.2, -0.4, 0], [-0.4, 0, 1.2, 0]];
      const seg = st && st.seg;
      g.lineWidth = 0.3; g.lineCap = 'square';
      S.forEach((s, i) => {
        const k = seg ? seg[i] : 0;
        g.strokeStyle = k > 0.05 ? `rgba(255,${Math.round(60 + 40 * k)},60,${0.35 + 0.65 * k})` : '#2a1a22';
        line(g, [s[0] + (s[0] === s[2] ? 0 : 0.18), s[1] + (s[1] === s[3] ? 0 : 0.18), s[2] - (s[0] === s[2] ? 0 : 0.18), s[3] - (s[1] === s[3] ? 0 : 0.18)]);
      });
      g.lineCap = 'butt';
      ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach((n, i) => texts.push([-0.95, -3 + i, n, 'left', INK_DIM, true]));
      break;
    }
    case 'chip': {
      g.fillStyle = '#1b1f30'; g.fillRect(-2.2, -4, 4.4, 8); g.strokeRect(-2.2, -4, 4.4, 8);
      g.beginPath(); g.arc(0, -4, 0.45, 0, Math.PI); g.stroke();
      const ok = !st || !st.prog || st.prog.ok;
      g.fillStyle = ok ? (st && st.prog ? '#7ee0a8' : INK_DIM) : '#ff5c5c';
      g.fillRect(1.3, -3.6, 0.4, 0.4);
      texts.push([0, 0, 'µC', 'center', '#ffd166']);
      for (let i = 0; i < 4; i++) {
        const on = st && st.chip && st.chip.outs[i] > 0.5;
        texts.push([-2.0, -3 + i * 2, 'in' + (i + 1), 'left', INK_DIM, true]);
        texts.push([2.0, -3 + i * 2, 'out' + (i + 1), 'right', on ? '#7ee0a8' : INK_DIM, true]);
      }
      break;
    }
  }
  g.restore();
  // unrotated text pass
  if (G >= 10) {
    for (const [lx, ly, s, align = 'center', color = ink, small = false] of texts) {
      const [rx, ry] = rotOffset(lx, ly, part.rot || 0);
      g.fillStyle = color;
      g.font = `${Math.round(G * (small ? 0.5 : 0.75))}px "Pixelify Sans", monospace`;
      let al = align;
      if ((part.rot || 0) % 2 === 1 && align !== 'center') al = 'center';
      if ((part.rot || 0) === 2 && align !== 'center') al = align === 'left' ? 'right' : 'left';
      g.textAlign = al; g.textBaseline = 'middle';
      g.fillText(s, Math.round(ox + rx * G), Math.round(oy + ry * G));
    }
  }
  if (o.label && G >= 14) {
    const b = partBox(part);
    g.fillStyle = INK_DIM;
    g.font = `${Math.round(G * 0.5)}px "Pixelify Sans", monospace`;
    g.textAlign = 'left'; g.textBaseline = 'bottom';
    const lx = ox + (b[0] - part.x) * G, ly = oy + (b[1] - part.y) * G - 2;
    g.fillText(o.label, Math.round(lx), Math.round(ly));
  }
}

// ------------------------------------------------------------------ bench thumbnail
export function circuitBounds(circuit) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of circuit.parts || []) {
    const b = partBox(p);
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  }
  for (const w of circuit.wires || []) {
    x0 = Math.min(x0, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); x1 = Math.max(x1, w.x1, w.x2); y1 = Math.max(y1, w.y1, w.y2);
  }
  if (!Number.isFinite(x0)) return null;
  return [x0, y0, x1, y1];
}

export function drawCircuitThumbnail(g, circuit, x, y, w, h) {
  if (!g || !circuit) return;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#0e2a1e'; g.fillRect(x, y, w, h);              // PCB green-black
  g.fillStyle = 'rgba(126,224,168,0.08)';
  for (let gx = x + 4; gx < x + w; gx += 8) for (let gy = y + 4; gy < y + h; gy += 8) g.fillRect(gx, gy, 1, 1);
  const b = circuitBounds(circuit);
  if (!b) {
    g.fillStyle = '#4f7a64'; g.font = '10px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('empty', x + w / 2, y + h / 2);
    g.restore(); return;
  }
  const pad = 4;
  const bw = Math.max(4, b[2] - b[0]), bh = Math.max(4, b[3] - b[1]);
  const s = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh, 6);
  const ox = x + (w - bw * s) / 2 - b[0] * s, oy = y + (h - bh * s) / 2 - b[1] * s;
  const X = (v) => Math.round(ox + v * s) + 0.5, Y = (v) => Math.round(oy + v * s) + 0.5;
  const sim = getSim(circuit);
  g.strokeStyle = '#d9a441'; g.lineWidth = 1;                    // copper traces
  g.beginPath();
  for (const wr of circuit.wires || []) { g.moveTo(X(wr.x1), Y(wr.y1)); g.lineTo(X(wr.x2), Y(wr.y2)); }
  g.stroke();
  for (const p of circuit.parts || []) {
    const def = COMP_BY_TYPE[p.type];
    if (!def) continue;
    const bb = partBox(p);
    const st = sim.states.get(p.id);
    // leads
    g.strokeStyle = '#d9a441';
    g.beginPath();
    const terms = def.terms.map(([dx, dy]) => { const r = rotOffset(dx, dy, p.rot || 0); return [p.x + r[0], p.y + r[1]]; });
    for (const [tx, ty] of terms) { g.moveTo(X(tx), Y(ty)); g.lineTo(X(p.x), Y(p.y)); }
    g.stroke();
    if (p.type === 'ground') continue;
    const inset = (bb[2] - bb[0]) > 2.5 || (bb[3] - bb[1]) > 2.5 ? 0.5 : 0.3;
    let rx = ox + (bb[0] + inset) * s, ry = oy + (bb[1] + inset) * s, rw = (bb[2] - bb[0] - 2 * inset) * s, rh = (bb[3] - bb[1] - 2 * inset) * s;
    if (p.type !== 'chip' && p.type !== 'sevenseg' && p.type !== 'dff' && p.type !== 'relay' && p.type !== 'transformer' && !(p.type in { and: 1, or: 1, nand: 1, nor: 1, xor: 1 })) {
      const c = Math.min(Math.max(rw, rh), Math.max(3, 1.6 * s));
      rx = ox + p.x * s - c / 2; ry = oy + p.y * s - c / 2; rw = c; rh = c;
    }
    let fill = def.color || INK;
    if (st) {
      if ((p.type === 'led' || p.type === 'laser') && !st.burnt && st.I > 0.002) fill = wavelengthCSS(+p.params.wl || 630);
      else if (p.type === 'led' || p.type === 'laser') fill = '#5a3040';
      if (p.type === 'bulb') fill = st.P > 0.05 * (+p.params.ratedW || 1) ? '#fff2a8' : '#6b6340';
    }
    g.fillStyle = '#05070e'; g.fillRect(Math.round(rx) - 1, Math.round(ry) - 1, Math.round(rw) + 2, Math.round(rh) + 2);
    g.fillStyle = fill; g.fillRect(Math.round(rx), Math.round(ry), Math.max(2, Math.round(rw)), Math.max(2, Math.round(rh)));
    if (st && ((p.type === 'bulb' && st.P > 0.05 * (+p.params.ratedW || 1)) || ((p.type === 'led' || p.type === 'laser') && !st.burnt && st.I > 0.002))) {
      g.fillStyle = 'rgba(255,240,170,0.25)';
      g.fillRect(Math.round(rx) - 3, Math.round(ry) - 3, Math.round(rw) + 6, Math.round(rh) + 6);
    }
  }
  if (sim.summary && sim.summary.short) {
    g.fillStyle = '#ff5c5c'; g.font = '10px "Pixelify Sans", monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('short!', x + 3, y + 2);
  }
  g.restore();
}
