// Body-plan generators for vertebrate internals. Each returns { parts, ids } where ids groups
// the generated part ids so organism files can reference them in topics.
// Torso = { pos, size:[width, height, length], rot?:[pitch,0,0] }, long axis = local z (anterior = +z).
import { COL, ell, box, sph, seg, tube, inB, inBs, coil, ribs, ribIds, dirRot } from './kit.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function rotP(off, pitch) {
  if (!pitch) return off;
  const c = Math.cos(pitch), s = Math.sin(pitch);
  return [off[0], off[1] * c - off[2] * s, off[1] * s + off[2] * c];
}
const pr = (t) => (t.rot ? { rot: [t.rot[0], 0, 0] } : {});
const offsetPts = (pts, v) => pts.map((p) => add(p, v));

/** Heart with the right number of chambers. center x should be 0 (paired chambers are mirrored). */
export function heart(center, hs, chambers, pitch = 0, o = {}) {
  const P = (off) => add(center, rotP(mul(off, hs), pitch));
  const r = pitch ? { rot: [pitch, 0, 0] } : {};
  const parts = [];
  let ids;
  if (chambers === 2) {
    parts.push(ell('heart-sinus', 'Sinus venosus', 'circulatory', P([0, 0.25, -0.55]), mul([0.5, 0.3, 0.35], hs), COL.vein, r));
    parts.push(ell('heart-atrium', 'Atrium', 'circulatory', P([0, 0.3, -0.15]), mul([0.7, 0.45, 0.55], hs), '#d9534f', r));
    parts.push(ell('heart-ventricle', 'Ventricle', 'circulatory', P([0, -0.2, 0.05]), mul([0.65, 0.6, 0.6], hs), COL.heart, r));
    parts.push(ell('heart-bulbus', o.bulbusName || 'Bulbus arteriosus', 'circulatory', P([0, 0.0, 0.55]), mul([0.35, 0.35, 0.5], hs), '#e8768a', r));
    ids = ['heart-sinus', 'heart-atrium', 'heart-ventricle', 'heart-bulbus'];
  } else {
    parts.push(ell('heart-atria', 'Atrium', 'circulatory', P([0.24, 0.32, 0.05]), mul([0.45, 0.4, 0.45], hs), '#d9534f', { ...r, mirror: true }));
    if (chambers === 4) {
      parts.push(ell('heart-ventricles', 'Ventricle', 'circulatory', P([0.2, -0.15, 0]), mul([0.48, 0.78, 0.62], hs), COL.heart, { ...r, mirror: true }));
      ids = ['heart-atria', 'heart-ventricles'];
    } else {
      parts.push(ell('heart-ventricle', 'Ventricle (single)', 'circulatory', P([0, -0.15, 0]), mul([0.8, 0.75, 0.62], hs), COL.heart, r));
      ids = ['heart-atria', 'heart-ventricle'];
    }
  }
  return { parts, ids };
}

/**
 * Tetrapod (mammal / reptile / amphibian) internals.
 * o: neck (points torso->head), tail (points after torso), mouth, airway (trachea start; default mouth),
 *    neckVentral (unit-ish vector toward throat), neckR, head:{pos,size}, brain:{pos,size},
 *    chambers 3|4, diaphragm, bladder, ribs (count), lungScale, heartScale, lungStyle 'alveolar'|'sac', gutRows,
 *    singleLung (snakes handled elsewhere), noRibs
 */
export function tetraInternals(t, o = {}) {
  const parts = [];
  const ids = {};
  const [w, h, L] = t.size;
  const m = Math.min(w, h);
  const pitch = t.rot ? t.rot[0] : 0;
  const R = pr(t);
  const P = (u, v, z) => inB(t, u, v, z);
  const neck = o.neck || [];
  const tail = o.tail || [];
  const nv = o.neckVentral || [0, -1, 0];
  const nr = o.neckR || m * 0.25;
  const mouth = o.mouth || (neck.length ? neck[neck.length - 1] : P(0, 0, 1));
  const airway = o.airway || mouth;
  const sr = o.spineR || m * 0.055;

  // skeleton
  const spine = [...neck.slice().reverse(), P(0, 0.72, 0.7), P(0, 0.78, 0), P(0, 0.68, -0.75), ...tail];
  if (o.head) {
    const hd = o.head;
    parts.push(ell('skull', 'Skull', 'skeleton', o.skullPos || hd.pos, mul(hd.size, 0.86), COL.bone, o.skullRot ? { rot: o.skullRot } : {}));
  }
  parts.push(tube('spine', o.spineName || 'Backbone (vertebral column)', 'skeleton', spine, sr, COL.bone));
  ids.skull = o.head ? ['skull'] : [];
  ids.spine = ['spine'];
  const nRibs = o.ribs == null ? 5 : o.ribs;
  if (nRibs > 0) {
    const ws = Array.from({ length: nRibs }, (_, i) => 0.62 - i * (o.ribSpan || 0.75) / Math.max(1, nRibs - 1));
    parts.push(...ribs('rib', t, ws, 0.8, Math.max(0.006, m * 0.025)));
    ids.ribs = ribIds('rib', nRibs);
  } else ids.ribs = [];
  parts.push(ell('pelvis', 'Pelvis (hip bones)', 'skeleton', P(0, 0.2, -0.78), [w * 0.62, h * 0.32, L * 0.14], COL.bone, R));
  ids.pelvis = ['pelvis'];

  // circulatory
  const hs = m * 0.42 * (o.heartScale || 1);
  const hc = P(0, -0.3, 0.5);
  hc[0] = 0;
  const H = heart(hc, hs, o.chambers || 4, pitch);
  parts.push(...H.parts);
  ids.heart = H.ids;
  const neckV = offsetPts(neck, mul(nv, nr * 0.3));
  parts.push(tube('aorta', 'Aorta', 'circulatory', [add(hc, rotP([0, hs * 0.3, hs * 0.2], pitch)), P(-0.06, 0.25, 0.55), P(-0.03, 0.5, 0.35), P(0, 0.52, 0), P(0, 0.45, -0.7)], sr * 0.75, COL.artery, 'arterial'));
  parts.push(tube('vena-cava', 'Vena cava', 'circulatory', [P(0.12, 0.3, -0.7), P(0.14, 0.2, 0), P(0.1, -0.05, 0.3), add(hc, rotP([hs * 0.25, hs * 0.25, -hs * 0.1], pitch))], sr * 0.8, COL.vein, 'venous'));
  ids.vessels = ['aorta', 'vena-cava'];
  if (neck.length && o.head) {
    parts.push(tube('carotid', 'Carotid artery', 'circulatory', [add(hc, rotP([0, hs * 0.3, hs * 0.3], pitch)), P(-0.05, 0.1, 0.85), ...neckV.slice(1), o.head.pos], sr * 0.45, COL.artery, 'arterial'));
    ids.vessels.push('carotid');
  }

  // respiratory
  const ls = o.lungScale || 1;
  const sac = o.lungStyle === 'sac';
  parts.push(ell('lung', sac ? 'Lung (simple sac)' : 'Lung', 'respiratory', P(0.4, 0.15, 0.42), [w * 0.3 * ls, h * 0.55 * ls, L * 0.4 * ls], COL.lung, { ...R, mirror: true, opacity: sac ? 0.75 : 1 }));
  ids.lungs = ['lung'];
  const tr = [airway, ...offsetPts(neck, mul(nv, nr * 0.55)).reverse(), P(0, 0.05, 0.75), P(0, 0.08, 0.6)];
  parts.push(tube('trachea', 'Trachea (windpipe)', 'respiratory', o.tracheaPts || dedupe(tr), sr * 0.7, COL.trachea, 'air'));
  ids.airway = ['trachea'];
  if (o.diaphragm) {
    parts.push(ell('diaphragm', 'Diaphragm', 'respiratory', P(0, 0, 0.12), [w * 0.88, h * 0.88, L * 0.025], '#c96d6d', { ...R, opacity: 0.8 }));
    ids.diaphragm = ['diaphragm'];
  } else ids.diaphragm = [];

  // digestive
  parts.push(tube('esophagus', 'Esophagus', 'digestive', dedupe([mouth, ...offsetPts(neck, mul(nv, nr * 0.1)).reverse(), P(0, 0.35, 0.55), P(-0.1, 0.2, 0.2), P(-0.25, 0.05, 0.05)]), sr * 0.6, COL.stomach, 'food'));
  parts.push(ell('stomach', 'Stomach', 'digestive', P(-0.3, 0, -0.02), [w * 0.34, h * 0.36, L * 0.2], COL.stomach, R));
  parts.push(ell('liver', 'Liver', 'digestive', P(0.12, -0.25, 0.05), [w * 0.72, h * 0.4, L * 0.16], COL.liver, R));
  const g = coil(t, -0.42, 0.42, -0.6, 0.05, -0.72, -0.18, o.gutRows || 4);
  parts.push(tube('intestine', 'Intestines', 'digestive', g, sr * 0.65, COL.gut, 'food'));
  parts.push(tube('colon', o.cloaca ? 'Large intestine to cloaca' : 'Large intestine (colon)', 'digestive', [g[g.length - 1], P(0, -0.1, -0.85), P(0, 0.05, -0.97)], sr * 0.75, '#d9a066', 'food'));
  ids.digestive = ['esophagus', 'stomach', 'liver', 'intestine', 'colon'];
  ids.stomach = ['stomach'];
  ids.liver = ['liver'];
  ids.gut = ['intestine', 'colon'];

  // urinary
  parts.push(ell('kidney', 'Kidney', 'urinary', P(0.3, 0.42, -0.3), [w * 0.15, h * 0.15, L * 0.13], COL.kidney, { ...R, mirror: true }));
  ids.kidneys = ['kidney'];
  if (o.bladder !== false) {
    parts.push(ell('bladder', 'Urinary bladder', 'urinary', P(0, -0.35, -0.78), [w * 0.18, h * 0.2, L * 0.1], COL.bladder, R));
    ids.kidneys.push('bladder');
  }

  // nervous
  if (o.brain) {
    parts.push(ell('brain', 'Brain', 'nervous', o.brain.pos, o.brain.size, COL.brain, o.brain.rot ? { rot: o.brain.rot } : {}));
    ids.brain = ['brain'];
  } else ids.brain = [];
  const cord = [...(o.brain ? [o.brain.pos] : []), ...neck.slice().reverse().map((p) => add(p, mul(nv, sr * 0.2))), P(0, 0.68, 0.7), P(0, 0.72, 0), P(0, 0.62, -0.75), ...tail.slice(0, Math.max(1, Math.ceil(tail.length / 2)))];
  parts.push(tube('spinal-cord', 'Spinal cord', 'nervous', dedupe(cord), sr * 0.5, COL.cord, 'neural'));
  ids.nerves = ['spinal-cord', ...ids.brain];
  return { parts, ids };
}

/**
 * Bird internals. o: neck (points torso->head), mouth, head:{pos,size}, brain:{pos,size}, crop: world pos or null,
 * neckVentral, neckR, tail (points behind torso), heartScale, gizzardScale, keelScale
 */
export function birdInternals(t, o = {}) {
  const parts = [];
  const ids = {};
  const [w, h, L] = t.size;
  const m = Math.min(w, h);
  const pitch = t.rot ? t.rot[0] : 0;
  const R = pr(t);
  const P = (u, v, z) => inB(t, u, v, z);
  const neck = o.neck || [];
  const nv = o.neckVentral || [0, -1, 0];
  const nr = o.neckR || m * 0.25;
  const mouth = o.mouth || neck[neck.length - 1];
  const sr = o.spineR || m * 0.05;
  const ks = o.keelScale || 1;

  // skeleton
  if (o.head) parts.push(ell('skull', 'Skull', 'skeleton', o.head.pos, mul(o.head.size, 0.85), COL.bone, o.head.rot ? { rot: o.head.rot } : {}));
  parts.push(tube('spine', 'Backbone (fused in places)', 'skeleton', dedupe([...neck.slice().reverse(), P(0, 0.78, 0.65), P(0, 0.85, 0), P(0, 0.8, -0.6), P(0, 0.62, -0.92), ...(o.tail || [])]), sr, COL.bone));
  parts.push(box('keel', 'Keel (carina of the sternum)', 'skeleton', P(0, -0.74, 0.2), [w * 0.05, h * 0.26 * ks, L * 0.62], COL.bone, R));
  parts.push(ell('sternum', 'Breastbone (sternum)', 'skeleton', P(0, -0.6, 0.2), [w * 0.62, h * 0.06, L * 0.62], COL.bone, R));
  parts.push(seg('furcula', 'Wishbone (furcula)', 'skeleton', 'cylinder', P(0.42, 0.35, 0.74), P(0.04, -0.3, 0.9), Math.max(0.005, m * 0.025), COL.bone, { mirror: true }));
  parts.push(ell('synsacrum', 'Synsacrum and pelvis (fused)', 'skeleton', P(0, 0.6, -0.45), [w * 0.52, h * 0.16, L * 0.45], COL.bone, R));
  parts.push(...ribs('rib', t, [0.45, 0.25, 0.05, -0.15], 0.78, Math.max(0.005, m * 0.022)));
  if (o.head) ids.skull = ['skull'];
  ids.spine = ['spine'];
  ids.keel = ['keel', 'sternum'];
  ids.skeleton = ['spine', 'keel', 'sternum', 'furcula', 'synsacrum', ...ribIds('rib', 4), ...(o.head ? ['skull'] : [])];

  // muscles
  parts.push(ell('pectoralis', 'Pectoralis (downstroke muscle)', 'muscular', P(0.3, -0.42, 0.22), [w * 0.36, h * 0.38, L * 0.55], COL.muscle, { ...R, mirror: true }));
  parts.push(ell('supracoracoideus', 'Supracoracoideus (upstroke muscle)', 'muscular', P(0.12, -0.45, 0.25), [w * 0.14, h * 0.26, L * 0.4], '#e07a5f', { ...R, mirror: true }));
  ids.muscles = ['pectoralis', 'supracoracoideus'];

  // circulatory
  const hs = m * 0.4 * (o.heartScale || 1);
  const hc = P(0, -0.25, 0.45);
  hc[0] = 0;
  const H = heart(hc, hs, 4, pitch);
  parts.push(...H.parts);
  ids.heart = H.ids;
  const neckV = offsetPts(neck, mul(nv, nr * 0.3));
  parts.push(tube('aorta', 'Aorta (right arch)', 'circulatory', [add(hc, rotP([0, hs * 0.35, hs * 0.2], pitch)), P(0.14, 0.2, 0.55), P(0.05, 0.55, 0.4), P(0, 0.62, 0), P(0, 0.55, -0.7)], sr * 0.8, COL.artery, 'arterial'));
  parts.push(tube('vena-cava', 'Vena cava', 'circulatory', [P(0.1, 0.4, -0.6), P(0.12, 0.15, 0.1), add(hc, rotP([hs * 0.25, hs * 0.2, -hs * 0.2], pitch))], sr * 0.8, COL.vein, 'venous'));
  ids.vessels = ['aorta', 'vena-cava'];
  if (neck.length && o.head) {
    parts.push(tube('carotid', 'Carotid artery', 'circulatory', dedupe([add(hc, rotP([0, hs * 0.4, hs * 0.3], pitch)), P(0, 0.1, 0.88), ...neckV.slice(1), o.head.pos]), sr * 0.45, COL.artery, 'arterial'));
    ids.vessels.push('carotid');
  }

  // respiratory
  parts.push(ell('lung', 'Lung (rigid, with parabronchi)', 'respiratory', P(0.3, 0.55, 0.22), [w * 0.22, h * 0.18, L * 0.34], COL.lung, { ...R, mirror: true }));
  const sacO = { ...R, opacity: 0.4 };
  parts.push(ell('sac-cervical', 'Cervical air sac', 'respiratory', P(0, 0.42, 0.84), [w * 0.3, h * 0.2, L * 0.12], COL.airsac, sacO));
  parts.push(ell('sac-clavicular', 'Clavicular air sac', 'respiratory', P(0, -0.12, 0.8), [w * 0.42, h * 0.28, L * 0.14], COL.airsac, sacO));
  parts.push(ell('sac-thoracic', 'Thoracic air sac', 'respiratory', P(0.38, 0, 0.05), [w * 0.24, h * 0.34, L * 0.3], COL.airsac, { ...sacO, mirror: true }));
  parts.push(ell('sac-abdominal', 'Abdominal air sac', 'respiratory', P(0.3, 0.08, -0.5), [w * 0.34, h * 0.48, L * 0.38], COL.airsac, { ...sacO, mirror: true }));
  const sy = P(0, 0.08, 0.6);
  parts.push(tube('trachea', 'Trachea (windpipe)', 'respiratory', dedupe([mouth, ...offsetPts(neck, mul(nv, nr * 0.55)).reverse(), P(0, 0.05, 0.8), sy]), sr * 0.7, COL.trachea, 'air'));
  parts.push(sph('syrinx', 'Syrinx (voice box)', 'respiratory', sy, m * 0.08, '#9fc5e8'));
  ids.lungs = ['lung'];
  ids.airsacs = ['sac-cervical', 'sac-clavicular', 'sac-thoracic', 'sac-abdominal'];
  ids.airway = ['trachea', 'syrinx'];

  // digestive
  const pv = P(-0.08, 0.1, 0.22);
  const esoPts = [mouth, ...offsetPts(neck, mul(nv, nr * 0.15)).reverse()];
  if (o.crop) {
    parts.push(ell('crop', 'Crop', 'digestive', o.crop, [m * 0.32, m * 0.26, m * 0.28], COL.crop));
    // route the esophagus through the crop
    esoPts.splice(Math.max(1, esoPts.length - 1), 0, o.crop);
  }
  esoPts.push(P(-0.05, 0.3, 0.55), pv);
  parts.push(tube('esophagus', 'Esophagus', 'digestive', dedupe(esoPts), sr * 0.6, COL.stomach, 'food'));
  parts.push(ell('proventriculus', 'Proventriculus (glandular stomach)', 'digestive', pv, [w * 0.14, h * 0.14, L * 0.16], COL.stomach, R));
  const gz = P(-0.15, -0.28, -0.18);
  const gs = o.gizzardScale || 1;
  parts.push(ell('gizzard', 'Gizzard (muscular stomach)', 'digestive', gz, [w * 0.3 * gs, h * 0.3 * gs, L * 0.2 * gs], COL.gizzard, R));
  parts.push(ell('liver', 'Liver', 'digestive', P(0.22, -0.32, 0.18), [w * 0.26, h * 0.3, L * 0.28], COL.liver, { ...R, mirror: true }));
  const g = coil(t, -0.32, 0.32, -0.55, -0.05, -0.85, -0.35, 3);
  parts.push(tube('intestine', 'Intestines', 'digestive', [gz, ...g, P(0, -0.2, -0.93)], sr * 0.55, COL.gut, 'food'));
  parts.push(ell('cloaca', 'Cloaca', 'digestive', P(0, -0.25, -0.94), [w * 0.1, h * 0.1, L * 0.06], '#d9a066', R));
  ids.digestive = ['esophagus', 'proventriculus', 'gizzard', 'liver', 'intestine', 'cloaca', ...(o.crop ? ['crop'] : [])];
  ids.crop = o.crop ? ['crop'] : [];
  ids.gizzard = ['proventriculus', 'gizzard'];

  // urinary
  parts.push(ell('kidney', 'Kidney', 'urinary', P(0.16, 0.52, -0.45), [w * 0.12, h * 0.12, L * 0.34], COL.kidney, { ...R, mirror: true }));
  ids.kidneys = ['kidney'];

  // nervous
  if (o.brain) {
    parts.push(ell('brain', 'Brain', 'nervous', o.brain.pos, o.brain.size, COL.brain, o.brain.rot ? { rot: o.brain.rot } : {}));
    ids.brain = ['brain'];
  } else ids.brain = [];
  parts.push(tube('spinal-cord', 'Spinal cord', 'nervous', dedupe([...(o.brain ? [o.brain.pos] : []), ...neck.slice().reverse(), P(0, 0.75, 0.6), P(0, 0.8, 0), P(0, 0.75, -0.6)]), sr * 0.5, COL.cord, 'neural'));
  ids.nerves = ['spinal-cord', ...ids.brain];
  return { parts, ids };
}

/**
 * Fish internals. Body = { pos, size:[w,h,L] } horizontal along z.
 * o: shark (bool), gill:{ x, y, z0, z1, h } (world, x = half-offset of gills from midline), gillCount,
 *    head:{pos,size}, brain:{pos,size}, tail (points), heartPos (world), swimBladder (bool)
 */
export function fishInternals(b, o = {}) {
  const parts = [];
  const ids = {};
  const [w, h, L] = b.size;
  const m = Math.min(w, h);
  const P = (u, v, z) => inB(b, u, v, z);
  const shark = !!o.shark;
  const sr = o.spineR || m * 0.05;
  const boneCol = shark ? COL.cartilage : COL.bone;

  // skeleton
  if (o.head) parts.push(ell('skull', shark ? 'Chondrocranium (cartilage skull)' : 'Skull', 'skeleton', o.head.pos, mul(o.head.size, 0.8), boneCol));
  parts.push(tube('spine', shark ? 'Backbone (cartilage)' : 'Backbone', 'skeleton', dedupe([...(o.spineStart ? [o.spineStart] : [P(0, 0.2, 0.7)]), P(0, 0.28, 0.2), P(0, 0.25, -0.4), P(0, 0.15, -0.85), ...(o.tail || [])]), sr, boneCol));
  ids.skull = o.head ? ['skull'] : [];
  ids.spine = ['spine'];
  ids.skeleton = ['spine', ...ids.skull];
  if (!shark && o.ribs !== false) {
    const rs = ribs('rib', b, [0.35, 0.18, 0.01, -0.16], 0.82, Math.max(0.004, m * 0.02));
    parts.push(...rs);
    ids.ribs = ribIds('rib', 4);
    ids.skeleton.push(...ids.ribs);
  } else ids.ribs = [];

  // gills
  const gl = o.gill || { x: w * 0.3, y: b.pos[1] - h * 0.05, z0: b.pos[2] + L * 0.3, z1: b.pos[2] + L * 0.38, h: h * 0.55 };
  const gc = o.gillCount || (shark ? 5 : 4);
  ids.gills = [];
  for (let i = 0; i < gc; i++) {
    const z = gl.z0 + (gl.z1 - gl.z0) * (i / Math.max(1, gc - 1));
    parts.push(ell(`gill${i + 1}`, 'Gill arch with filaments', 'respiratory', [gl.x, gl.y, z], [w * 0.12, gl.h * (1 - Math.abs(i - (gc - 1) / 2) * 0.08), (gl.z1 - gl.z0) / gc * 0.9 + L * 0.01], COL.gill, { mirror: true, rot: [0, 0, 0.15] }));
    ids.gills.push(`gill${i + 1}`);
  }

  // circulatory
  const hp = o.heartPos || [0, gl.y - gl.h * 0.45, gl.z0 - (gl.z1 - gl.z0) * 0.6];
  const hs = m * 0.3 * (o.heartScale || 1);
  const H = heart(hp, hs, 2, 0, { bulbusName: shark ? 'Conus arteriosus' : 'Bulbus arteriosus' });
  parts.push(...H.parts);
  ids.heart = H.ids;
  const gzMid = (gl.z0 + gl.z1) / 2;
  parts.push(tube('ventral-aorta', 'Ventral aorta (to gills, oxygen-poor)', 'circulatory', [add(hp, [0, 0, hs * 0.6]), [0, gl.y - gl.h * 0.35, gzMid], [0, gl.y - gl.h * 0.3, gl.z1 + L * 0.03]], sr * 0.7, COL.vein, 'venous'));
  parts.push(tube('dorsal-aorta', 'Dorsal aorta (from gills, oxygen-rich)', 'circulatory', dedupe([[0, gl.y + gl.h * 0.35, gl.z1], [0, gl.y + gl.h * 0.45, gl.z0], P(0, 0.15, 0.2), P(0, 0.12, -0.4), P(0, 0.05, -0.85), ...(o.tail ? [add(o.tail[0], [0, -sr * 2, 0])] : [])]), sr * 0.7, COL.artery, 'arterial'));
  parts.push(tube('cardinal-vein', 'Cardinal vein (return to heart)', 'circulatory', [P(0.08, 0.05, -0.8), P(0.1, 0.05, -0.2), P(0.08, -0.1, 0.3), add(hp, [0, hs * 0.2, -hs * 0.6])], sr * 0.6, COL.vein, 'venous'));
  ids.vessels = ['ventral-aorta', 'dorsal-aorta', 'cardinal-vein'];

  // buoyancy + digestion
  if (shark) {
    parts.push(ell('liver', 'Oily liver (buoyancy)', 'digestive', P(0.18, -0.2, 0.05), [w * 0.34, h * 0.45, L * 0.55], '#d4a84b', { mirror: true }));
    ids.buoyancy = ['liver'];
    parts.push(ell('stomach', 'Stomach', 'digestive', P(-0.05, -0.05, 0.12), [w * 0.2, h * 0.25, L * 0.25], COL.stomach));
    parts.push(cylSpiral(P(0, -0.25, -0.38), P(0, -0.3, -0.62), m * 0.11));
    parts.push(tube('intestine', 'Intestine to cloaca', 'digestive', [P(-0.05, -0.05, 0.0), P(0, -0.25, -0.3), P(0, -0.3, -0.7), P(0, -0.35, -0.9)], sr * 0.6, COL.gut, 'food'));
    ids.digestive = ['stomach', 'spiral-valve', 'intestine', 'liver'];
  } else {
    if (o.swimBladder !== false) {
      parts.push(ell('swim-bladder', 'Swim bladder (gas-filled)', 'organs', P(0, 0.32, -0.08), [w * 0.32, h * 0.28, L * 0.5], COL.swim, { opacity: 0.6 }));
      ids.buoyancy = ['swim-bladder'];
    } else ids.buoyancy = [];
    parts.push(ell('liver', 'Liver', 'digestive', P(0.1, -0.3, 0.38), [w * 0.32, h * 0.25, L * 0.15], COL.liver));
    parts.push(ell('stomach', 'Stomach', 'digestive', P(-0.12, -0.18, 0.22), [w * 0.22, h * 0.22, L * 0.2], COL.stomach));
    const g = coil(b, -0.25, 0.25, -0.5, -0.15, -0.6, -0.05, 3);
    parts.push(tube('intestine', 'Intestine', 'digestive', [P(-0.12, -0.18, 0.12), ...g, P(0, -0.45, -0.75), P(0, -0.55, -0.85)], sr * 0.55, COL.gut, 'food'));
    ids.digestive = ['stomach', 'intestine', 'liver'];
  }
  parts.push(tube('esophagus', 'Esophagus', 'digestive', [o.mouth || P(0, -0.05, 0.98), [0, gl.y + gl.h * 0.05, gzMid], P(0, -0.05, 0.3), P(-0.08, -0.12, 0.22)], sr * 0.55, COL.stomach, 'food'));
  ids.digestive.push('esophagus');

  // urinary
  parts.push(ell('kidney', 'Kidney (along the backbone)', 'urinary', P(0, 0.5, -0.1), [w * 0.1, h * 0.08, L * 0.6], COL.kidney));
  ids.kidneys = ['kidney'];

  // nervous
  if (o.brain) {
    parts.push(ell('brain', 'Brain', 'nervous', o.brain.pos, o.brain.size, COL.brain));
    ids.brain = ['brain'];
  } else ids.brain = [];
  parts.push(tube('spinal-cord', 'Spinal cord', 'nervous', dedupe([...(o.brain ? [o.brain.pos] : []), P(0, 0.33, 0.6), P(0, 0.36, 0.2), P(0, 0.33, -0.4), P(0, 0.22, -0.85)]), sr * 0.5, COL.cord, 'neural'));
  const ll = (sgn) => {
    const pts = [];
    for (const z of [0.82, 0.6, 0.3, 0, -0.3, -0.6, -0.88]) {
      const v = 0.12 + z * 0.05;
      const u = Math.sqrt(Math.max(0.01, 1 - v * v - z * z)) * 1.02;
      pts.push(P(sgn * u, v, z));
    }
    return [...pts, ...(o.tail ? [add(o.tail[o.tail.length - 1], [sgn * w * 0.06, 0, 0])] : [])];
  };
  parts.push(tube('lateral-line-R', 'Lateral line (right)', 'nervous', ll(1), Math.max(0.006, m * 0.02), COL.nerve, 'neural'));
  parts.push(tube('lateral-line-L', 'Lateral line (left)', 'nervous', ll(-1), Math.max(0.006, m * 0.02), COL.nerve, 'neural'));
  ids.lateral = ['lateral-line-R', 'lateral-line-L'];
  ids.nerves = ['spinal-cord', ...ids.brain];
  return { parts, ids };
}

function cylSpiral(a, b, r) {
  return seg('spiral-valve', 'Spiral valve intestine', 'digestive', 'cylinder', a, b, r, '#e3a76f');
}

/** Remove consecutive near-duplicate points (prevents zero-length tube segments). */
export function dedupe(pts) {
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-3) out.push(p);
  }
  return out;
}

export { add, mul, rotP, dirRot, inBs };
