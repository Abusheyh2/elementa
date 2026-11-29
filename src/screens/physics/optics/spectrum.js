// Wavelength <-> color helpers and optical materials (Cauchy dispersion).
// Pure module: no DOM, testable in node.

export const WL_MIN = 380;
export const WL_MAX = 750;

// White light is traced as one "white" ray until something wavelength-dependent
// happens (dispersive refraction, grating, filter); then it splits into this bundle.
export const WHITE_WLS = [400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700];

// Classic piecewise approximation of the visible spectrum (Dan Bruton), with
// intensity roll-off near the limits of vision. Returns [r, g, b] in 0..1.
export function wavelengthToRGB(wl) {
  let r = 0, g = 0, b = 0;
  if (wl >= 380 && wl < 440) { r = -(wl - 440) / 60; b = 1; }
  else if (wl >= 440 && wl < 490) { g = (wl - 440) / 50; b = 1; }
  else if (wl >= 490 && wl < 510) { g = 1; b = -(wl - 510) / 20; }
  else if (wl >= 510 && wl < 580) { r = (wl - 510) / 70; g = 1; }
  else if (wl >= 580 && wl < 645) { r = 1; g = -(wl - 645) / 65; }
  else if (wl >= 645 && wl <= 780) { r = 1; }
  let f = 1;
  if (wl < 380 || wl > 780) f = 0;
  else if (wl < 420) f = 0.35 + 0.65 * (wl - 380) / 40;
  else if (wl > 700) f = 0.35 + 0.65 * (780 - wl) / 80;
  const gam = 0.8;
  const c = (v) => (v <= 0 ? 0 : Math.pow(v * f, gam));
  return [c(r), c(g), c(b)];
}

export const WHITE_RGB = [1, 0.97, 0.9];

// 0 / null = white bundle
export function rayRGB(wl) { return wl ? wavelengthToRGB(wl) : WHITE_RGB; }

export function rgbCss(rgb, a = 1) {
  const to = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return a >= 1 ? `rgb(${to(rgb[0])},${to(rgb[1])},${to(rgb[2])})` : `rgba(${to(rgb[0])},${to(rgb[1])},${to(rgb[2])},${a.toFixed(3)})`;
}

export function colorName(wl) {
  if (!wl) return 'white';
  if (wl < 450) return 'violet';
  if (wl < 495) return 'blue';
  if (wl < 520) return 'cyan';
  if (wl < 565) return 'green';
  if (wl < 590) return 'yellow';
  if (wl < 625) return 'orange';
  return 'red';
}

// ---------------------------------------------------------------- materials
// Cauchy's equation n(λ) = A + B / λ², λ in micrometres.
export const MATERIALS = {
  bk7: { name: 'Crown glass (BK7)', A: 1.5046, B: 0.00420 },
  flint: { name: 'Flint glass (F2)', A: 1.5900, B: 0.01000 },
  acrylic: { name: 'Acrylic (PMMA)', A: 1.4780, B: 0.00451 },
  water: { name: 'Water', A: 1.3240, B: 0.00310 },
  diamond: { name: 'Diamond', A: 2.3790, B: 0.01310 },
};

export function refractiveIndex(mat, wlNm = 550) {
  const m = typeof mat === 'string' ? MATERIALS[mat] : mat;
  if (!m) return 1;
  const l = (wlNm || 550) / 1000;
  return m.A + m.B / (l * l);
}

export function isDispersive(mat) {
  const m = typeof mat === 'string' ? MATERIALS[mat] : mat;
  return !!m && m.B > 0;
}
