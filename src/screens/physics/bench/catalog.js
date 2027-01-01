// Palette catalog: names, editable fields and short, accurate explanations for every bench object.
import { MATERIALS, refractiveIndex } from '../optics/spectrum.js';
import { paramsOf, lensFocal } from '../optics/elements.js';

const MAT_OPTS = Object.entries(MATERIALS).map(([k, m]) => [k, m.name]);
const WL = { key: 'wavelength', label: 'Wavelength', kind: 'range', min: 380, max: 750, step: 1, unit: 'nm', spectrum: true };
const WL_PRESETS = { kind: 'presets', key: 'wavelength', items: [['Red 650', 650], ['Green 532', 532], ['Blue 450', 450]] };
const LEN = (max = 300, min = 20) => ({ key: 'length', label: 'Length', kind: 'range', min, max, step: 1, unit: 'mm' });
const MAT = { key: 'material', label: 'Material', kind: 'select', options: MAT_OPTS };

export const GROUPS = [
  { id: 'sources', name: 'Light sources' },
  { id: 'mirrors', name: 'Mirrors' },
  { id: 'glass', name: 'Lenses and glass' },
  { id: 'tools', name: 'Beam tools' },
  { id: 'detect', name: 'Detectors' },
  { id: 'circuits', name: 'Circuit boards' },
];

export const CATALOG = {
  laser: { name: 'Laser', group: 'sources', fields: [WL, WL_PRESETS, { key: 'power', label: 'Power', kind: 'range', min: 1, max: 2000, step: 1, unit: 'mW' }],
    info: 'A laser emits a narrow beam of a single wavelength (monochromatic light). The wavelength sets the color: about 380 nm is violet, 750 nm is deep red.',
    formula: 'c = f·λ,  photon energy E = hc/λ' },
  flashlight: { name: 'White light beam', group: 'sources', fields: [{ key: 'width', label: 'Beam width', kind: 'range', min: 0, max: 200, step: 1, unit: 'mm' }, { key: 'power', label: 'Power', kind: 'range', min: 10, max: 2000, step: 10, unit: 'mW' }],
    info: 'White light is a mix of all visible wavelengths. Each color bends by a slightly different amount in glass, so a prism can spread white light into a spectrum.',
    formula: 'visible light: λ ≈ 380–750 nm' },
  lamp: { name: 'Light bulb', group: 'sources', fields: [{ key: 'power', label: 'Power', kind: 'range', min: 50, max: 5000, step: 50, unit: 'mW' }, { key: 'rays', label: 'Rays drawn', kind: 'range', min: 12, max: 180, step: 4, unit: '' }],
    info: 'A small bulb sends white light out in every direction, so the light spreads out and gets weaker with distance. In 3D space the intensity falls with the square of the distance.',
    formula: 'I = P / (4πr²)' },
  led: { name: 'LED', group: 'sources', fields: [WL, WL_PRESETS, { key: 'cone', label: 'Cone half-angle', kind: 'range', min: 2, max: 45, step: 1, unit: '°' }, { key: 'power', label: 'Power', kind: 'range', min: 1, max: 500, step: 1, unit: 'mW' }],
    info: 'A light-emitting diode shines a cone of nearly one color. The color is set by the band gap of its semiconductor: a bigger gap gives bluer light.',
    formula: 'λ ≈ hc / E_gap' },
  sun: { name: 'Sunlight', group: 'sources', fields: [{ key: 'width', label: 'Beam width', kind: 'range', min: 40, max: 600, step: 10, unit: 'mm' }, { key: 'power', label: 'Power', kind: 'range', min: 100, max: 10000, step: 100, unit: 'mW' }],
    info: 'The Sun is so far away that its rays arrive almost perfectly parallel. Sunlight contains the whole visible spectrum, which is why raindrops can split it into a rainbow.',
    formula: 'solar constant ≈ 1361 W/m²' },

  mirror: { name: 'Flat mirror', group: 'mirrors', fields: [LEN(300)],
    info: 'A flat mirror reflects light so that the angle of reflection equals the angle of incidence. Both angles are measured from the normal, the line perpendicular to the surface.',
    formula: 'θᵣ = θᵢ' },
  concave: { name: 'Concave mirror', group: 'mirrors', fields: [{ key: 'radius', label: 'Radius of curvature', kind: 'range', min: 80, max: 1000, step: 5, unit: 'mm' }, { key: 'aperture', label: 'Size', kind: 'range', min: 20, max: 300, step: 2, unit: 'mm' }],
    info: 'A concave mirror curves inward like a bowl. Rays parallel to its axis reflect through the focal point F, halfway between the mirror and its center of curvature. Big apertures blur the focus (spherical aberration).',
    formula: 'f = R/2,  1/f = 1/dₒ + 1/dᵢ' },
  convex: { name: 'Convex mirror', group: 'mirrors', fields: [{ key: 'radius', label: 'Radius of curvature', kind: 'range', min: 80, max: 1000, step: 5, unit: 'mm' }, { key: 'aperture', label: 'Size', kind: 'range', min: 20, max: 300, step: 2, unit: 'mm' }],
    info: 'A convex mirror bulges outward and spreads light apart. Reflected rays look as if they come from a virtual focus behind the mirror, giving a wide view (like car side mirrors).',
    formula: 'f = −R/2' },

  lens: { name: 'Converging lens', group: 'glass', fields: [{ key: 'radius', label: 'Surface radius', kind: 'range', min: 50, max: 800, step: 5, unit: 'mm' }, { key: 'aperture', label: 'Diameter', kind: 'range', min: 20, max: 200, step: 2, unit: 'mm' }, MAT],
    info: 'A converging (convex) lens is thicker in the middle. Refraction at its two curved surfaces bends parallel rays to meet at the focal point F. The focal length follows from the lensmaker’s equation.',
    formula: '1/f = (n−1)[1/R₁ − 1/R₂ + (n−1)d/(nR₁R₂)],  1/f = 1/dₒ + 1/dᵢ' },
  dlens: { name: 'Diverging lens', group: 'glass', fields: [{ key: 'radius', label: 'Surface radius', kind: 'range', min: 50, max: 800, step: 5, unit: 'mm' }, { key: 'aperture', label: 'Diameter', kind: 'range', min: 20, max: 200, step: 2, unit: 'mm' }, MAT],
    info: 'A diverging (concave) lens is thinner in the middle. It spreads parallel rays apart as if they came from a virtual focus on the incoming side, so its focal length is negative.',
    formula: '1/f = (n−1)[1/R₁ − 1/R₂ + (n−1)d/(nR₁R₂)],  f < 0' },
  prism: { name: 'Prism', group: 'glass', fields: [{ key: 'apex', label: 'Apex angle', kind: 'range', min: 20, max: 100, step: 1, unit: '°' }, { key: 'size', label: 'Base', kind: 'range', min: 40, max: 300, step: 2, unit: 'mm' }, MAT],
    info: 'A prism refracts light twice. The refractive index depends on wavelength (dispersion), so violet bends more than red and white light fans out into a spectrum.',
    formula: 'n₁ sin θ₁ = n₂ sin θ₂,  n(λ) = A + B/λ²' },
  block: { name: 'Glass block', group: 'glass', fields: [{ key: 'width', label: 'Width', kind: 'range', min: 10, max: 400, step: 2, unit: 'mm' }, { key: 'height', label: 'Height', kind: 'range', min: 10, max: 400, step: 2, unit: 'mm' }, MAT],
    info: 'Light bends toward the normal when it enters glass and away from it when it leaves. With parallel faces the beam exits parallel to how it came in, just shifted sideways.',
    formula: 'n₁ sin θ₁ = n₂ sin θ₂' },
  semi: { name: 'Semicircular block', group: 'glass', fields: [{ key: 'radius', label: 'Radius', kind: 'range', min: 30, max: 200, step: 2, unit: 'mm' }, MAT],
    info: 'Aim light at the center of the flat face: it crosses the curved side without bending. If it meets the flat face at more than the critical angle, none escapes and all of it reflects. This is total internal reflection.',
    formula: 'sin θc = n₂ / n₁' },
  fiber: { name: 'Optical fiber', group: 'glass', fields: [{ key: 'bend', label: 'Bend angle', kind: 'range', min: 0, max: 180, step: 1, unit: '°' }, { key: 'radius', label: 'Bend radius', kind: 'range', min: 40, max: 400, step: 2, unit: 'mm' }, { key: 'width', label: 'Thickness', kind: 'range', min: 4, max: 30, step: 1, unit: 'mm' }, { key: 'lead', label: 'Straight ends', kind: 'range', min: 10, max: 300, step: 2, unit: 'mm' }, MAT],
    info: 'An optical fiber guides light by total internal reflection: the light keeps striking the wall beyond the critical angle, so it cannot escape, even around gentle bends. Internet cables carry data this way.',
    formula: 'sin θc = n_outside / n_core' },

  splitter: { name: 'Beam splitter', group: 'tools', fields: [LEN(200), { key: 'reflect', label: 'Reflected part', kind: 'range', min: 0, max: 1, step: 0.05, unit: '%', pct: true }],
    info: 'A beam splitter is a half-silvered mirror: part of the light reflects and the rest passes straight through. Interferometers use them to split and recombine beams.',
    formula: 'P_r = R·P,  P_t = (1 − R)·P' },
  filter: { name: 'Color filter', group: 'tools', fields: [LEN(200), { key: 'center', label: 'Passes color', kind: 'range', min: 380, max: 750, step: 1, unit: 'nm', spectrum: true }, { key: 'band', label: 'Band width', kind: 'range', min: 10, max: 300, step: 5, unit: 'nm' }],
    info: 'A color filter transmits only a band of wavelengths and absorbs the rest. White light comes out colored; a laser outside the band is blocked completely.',
    formula: 'passes λ₀ ± Δλ/2' },
  grating: { name: 'Diffraction grating', group: 'tools', fields: [LEN(200), { key: 'lines', label: 'Lines per mm', kind: 'range', min: 100, max: 1500, step: 50, unit: '/mm' }],
    info: 'A grating has hundreds of fine slits per millimetre. Waves from the slits interfere and add up only in certain directions, the orders m = 0, ±1, ±2. Longer wavelengths spread out further.',
    formula: 'd·sin θ = m·λ' },
  blocker: { name: 'Blocker', group: 'tools', fields: [LEN(300, 10)],
    info: 'An opaque block absorbs light and casts a shadow, because light travels in straight lines.',
    formula: '' },
  slit: { name: 'Aperture / slit', group: 'tools', fields: [LEN(300, 20), { key: 'gap', label: 'Opening', kind: 'range', min: 1, max: 200, step: 1, unit: 'mm' }],
    info: 'An aperture lets only part of a beam through. In this ray model it simply trims the beam; a real slit about as narrow as the wavelength would also diffract the light.',
    formula: '' },

  screen: { name: 'Screen', group: 'detect', fields: [LEN(600, 20)],
    info: 'A white screen shows where light lands. Colored spots reveal spectra, focal points and diffraction orders.',
    formula: '' },
  meter: { name: 'Light meter', group: 'detect', fields: [],
    info: 'A light meter measures the total optical power striking its sensor face, in watts, and shows the mixed color of that light.',
    formula: '1 W = 1 J/s' },

  board: { name: 'Circuit board', group: 'circuits', fields: [],
    info: 'A circuit board on the bench. Light sensors (photodiode, solar cell, LDR) feed light power from the bench into the circuit; laser diodes and LEDs in the circuit shine back onto the bench.',
    formula: 'P = V·I' },
  'port-in': { name: 'Light sensor', group: null, fields: [],
    info: 'Linked to a circuit board. The light power hitting its front face is sent into the circuit every frame. Drag it anywhere and rotate it to face the light.',
    formula: 'solar cell: P_electric ≈ η · P_light' },
  'port-out': { name: 'Light emitter', group: null, fields: [],
    info: 'Linked to a circuit board. It shines when the circuit powers its bulb, LED or laser diode. A bulb gives white light, the others a single color. Drag and rotate it to aim the beam.',
    formula: 'E = hc/λ' },
};

export const fmtPower = (w) => {
  if (!w || w < 1e-7) return '0 W';
  if (w >= 1) return `${w.toFixed(2)} W`;
  if (w >= 1e-3) return `${(w * 1000).toFixed(w >= 0.1 ? 0 : 1)} mW`;
  return `${(w * 1e6).toFixed(0)} µW`;
};

// computed facts for the side panel (plain text lines)
export function facts(obj) {
  const p = paramsOf(obj);
  const out = [];
  const nLine = (mat) => {
    const n = refractiveIndex(mat, 550);
    out.push(`n = ${n.toFixed(3)} at 550 nm (violet ${refractiveIndex(mat, 400).toFixed(3)}, red ${refractiveIndex(mat, 700).toFixed(3)})`);
    out.push(`critical angle θc = ${(Math.asin(1 / n) * 180 / Math.PI).toFixed(1)}°`);
  };
  switch (obj.type) {
    case 'lens': case 'dlens': {
      const f = lensFocal(obj, 550);
      out.push(`focal length f = ${f.toFixed(0)} mm (green light)`);
      out.push(`R₁ = ${obj.type === 'lens' ? '+' : '−'}${p.radius}, R₂ = ${obj.type === 'lens' ? '−' : '+'}${p.radius} mm`);
      out.push(`n = ${refractiveIndex(p.material, 550).toFixed(3)}; blue focuses at ${lensFocal(obj, 450).toFixed(0)} mm, red at ${lensFocal(obj, 650).toFixed(0)} mm`);
      break;
    }
    case 'concave': out.push(`focal length f = R/2 = ${(p.radius / 2).toFixed(0)} mm`); break;
    case 'convex': out.push(`focal length f = −R/2 = −${(p.radius / 2).toFixed(0)} mm (virtual)`); break;
    case 'prism': {
      nLine(p.material);
      const n = refractiveIndex(p.material, 550), A = (p.apex * Math.PI) / 180;
      const s = n * Math.sin(A / 2);
      if (s < 1) out.push(`minimum deviation ${((2 * Math.asin(s) - A) * 180 / Math.PI).toFixed(1)}° for green`);
      break;
    }
    case 'block': case 'semi': case 'fiber': nLine(p.material); break;
    case 'grating': {
      const d = 1000 / p.lines;
      out.push(`slit spacing d = ${d.toFixed(2)} µm`);
      for (const [nm, wl] of [['red', 650], ['green', 532], ['violet', 405]]) {
        const s = wl / 1000 / d;
        out.push(`${nm} ${wl} nm: m = 1 at ${s < 1 ? (Math.asin(s) * 180 / Math.PI).toFixed(1) + '°' : 'none'}`);
      }
      break;
    }
    case 'laser': case 'led': {
      const E = 1239.84 / p.wavelength;
      out.push(`photon energy ${E.toFixed(2)} eV, frequency ${(299792.458 / p.wavelength).toFixed(0)} THz`);
      break;
    }
    case 'filter': out.push(`passes ${Math.round(p.center - p.band / 2)}–${Math.round(p.center + p.band / 2)} nm`); break;
    default: break;
  }
  return out;
}
