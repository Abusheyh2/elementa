// Human (Homo sapiens): the most detailed organism of the Life explorer.
// Owner: bio-human. Spec: CONTRACT.md "Biology organism spec".
//
// Coordinates: y up, feet on y=0, ~1.8 units tall, the body faces +z. The person's anatomical LEFT side is +x
// (a person facing +z has their left hand at +x), so the heart sits at +x, the liver at -x — matching the
// contract's heart example. Mirrored parts (mirror:true) are authored on the +x side.
// Tube points are always listed in the direction of flow (arteries: heart -> body, veins: body -> heart,
// nerves: centre -> periphery, food: mouth -> anus, air: nose -> lungs), so the engine's pulses travel the right way.
// Plain data module: no imports. A few repeated structures (vertebrae, ribs, gut coils) are generated below.

const P = [];
const add = (o) => { P.push(o); return o; };
const r3 = (v) => Math.round(v * 10000) / 10000;
const R = (a) => a.map(r3);

// ---------------------------------------------------------------- colors
const C = {
  skin: '#d9a27c', skinDark: '#c98d68', hair: '#3b2a20', lip: '#b86b5e',
  bone: '#e9dec4', boneDark: '#d8c9a6', disc: '#9cc8d6', cartilage: '#c9e2e6', tooth: '#fbf7ea',
  artery: '#d63031', vein: '#3d5fc4', heart: '#b8323a', heartL: '#a5262f', heartAtrium: '#c84a52', valve: '#f5e6c8',
  lung: '#eb9aa6', lungDark: '#df8795', airway: '#f1d2c6', diaphragm: '#b5474f',
  liver: '#8e3b2e', stomach: '#e3937c', gut: '#e7a58c', colon: '#c98a6a', pancreas: '#e8c27a', gall: '#4f8a3a',
  bile: '#7fae4a', spleen: '#7a2e4a', mouth: '#c9646b',
  kidney: '#9b3b33', bladder: '#e0b25a', ureter: '#e8c870',
  brain: '#e8b9bd', brainDark: '#d9a0a8', cerebellum: '#d79aa6', stem: '#e6c8a8', cord: '#f3e19a', nerve: '#f2d64b',
  eye: '#f4f4f0', muscle: '#c0392b',
};
const MUSCLE_OP = 0.55;

// ================================================================= SKIN
add({ id: 'head', name: 'Head', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.68, 0.01], size: [0.17, 0.245, 0.216], color: C.skin });
add({ id: 'face-lower', name: 'Jaw and chin', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.595, 0.035], size: [0.134, 0.098, 0.15], color: C.skin });
add({ id: 'hair', name: 'Hair', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.747, -0.022], size: [0.19, 0.16, 0.225], color: C.hair });
add({ id: 'nose', name: 'Nose', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.66, 0.118], size: [0.028, 0.045, 0.034], rot: [-0.35, 0, 0], color: C.skin });
add({ id: 'eye-front', name: 'Eye', layer: 'skin', shape: 'ellipsoid', pos: [0.033, 1.69, 0.104], size: [0.032, 0.017, 0.016], color: C.eye, mirror: true });
add({ id: 'eye-iris', name: 'Iris and pupil', layer: 'skin', shape: 'sphere', pos: [0.033, 1.69, 0.108], size: [0.013], color: '#3a2a1c', mirror: true });
add({ id: 'eyebrow', name: 'Eyebrow', layer: 'skin', shape: 'ellipsoid', pos: [0.034, 1.71, 0.106], size: [0.042, 0.008, 0.012], rot: [0, 0, 0.08], color: C.hair, mirror: true });
add({ id: 'lips', name: 'Lips', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.61, 0.108], size: [0.05, 0.016, 0.018], color: C.lip });
add({ id: 'ear', name: 'Ear', layer: 'skin', shape: 'ellipsoid', pos: [0.09, 1.68, -0.005], size: [0.02, 0.06, 0.036], color: C.skinDark, mirror: true });
add({ id: 'neck', name: 'Neck', layer: 'skin', shape: 'cylinder', pos: [0, 1.53, -0.008], size: [0.06, 0.14], color: C.skin });
add({ id: 'shoulders', name: 'Shoulders', layer: 'skin', shape: 'capsule', pos: [0, 1.445, -0.015], size: [0.055, 0.385], rot: [0, 0, Math.PI / 2], color: C.skin });
add({ id: 'shoulder-muscle', name: 'Shoulder (deltoid)', layer: 'skin', shape: 'ellipsoid', pos: [0.21, 1.415, -0.012], size: [0.1, 0.15, 0.11], color: C.skin, mirror: true });
add({ id: 'pectoral', name: 'Chest muscle (pectoral)', layer: 'skin', shape: 'ellipsoid', pos: [0.078, 1.35, 0.095], size: [0.16, 0.12, 0.07], color: C.skin, mirror: true });
add({ id: 'chest', name: 'Chest (thorax)', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.29, 0], size: [0.35, 0.515, 0.29], color: C.skin });
add({ id: 'abdomen', name: 'Abdomen', layer: 'skin', shape: 'ellipsoid', pos: [0, 1.06, 0.005], size: [0.296, 0.4, 0.21], color: C.skin });
add({ id: 'hips', name: 'Hips', layer: 'skin', shape: 'ellipsoid', pos: [0, 0.92, -0.01], size: [0.345, 0.25, 0.23], color: C.skin });
add({ id: 'buttock', name: 'Buttock (gluteus)', layer: 'skin', shape: 'ellipsoid', pos: [0.078, 0.885, -0.072], size: [0.155, 0.17, 0.15], color: C.skin, mirror: true });
add({ id: 'upper-arm', name: 'Upper arm', layer: 'skin', shape: 'capsule', pos: [0.224, 1.28, -0.01], size: [0.037, 0.346], color: C.skin, mirror: true });
add({ id: 'biceps', name: 'Upper arm muscles', layer: 'skin', shape: 'ellipsoid', pos: [0.224, 1.29, 0], size: [0.088, 0.21, 0.1], color: C.skin, mirror: true });
add({ id: 'forearm', name: 'Forearm', layer: 'skin', shape: 'capsule', pos: [0.232, 0.985, 0], size: [0.027, 0.29], color: C.skin, mirror: true });
add({ id: 'forearm-muscle', name: 'Forearm muscles', layer: 'skin', shape: 'ellipsoid', pos: [0.231, 1.045, 0], size: [0.078, 0.19, 0.08], color: C.skin, mirror: true });
add({ id: 'hand', name: 'Hand', layer: 'skin', shape: 'ellipsoid', pos: [0.235, 0.77, 0.004], size: [0.07, 0.17, 0.036], color: C.skin, mirror: true });
add({ id: 'thumb', name: 'Thumb', layer: 'skin', shape: 'capsule', pos: [0.215, 0.79, 0.032], size: [0.012, 0.075], rot: [-0.35, 0, 0.1], color: C.skin, mirror: true });
add({ id: 'thigh', name: 'Thigh', layer: 'skin', shape: 'capsule', pos: [0.095, 0.68, 0], size: [0.062, 0.452], color: C.skin, mirror: true });
add({ id: 'thigh-muscle', name: 'Thigh muscles', layer: 'skin', shape: 'ellipsoid', pos: [0.098, 0.74, 0.002], size: [0.16, 0.36, 0.175], color: C.skin, mirror: true });
add({ id: 'lower-leg', name: 'Lower leg', layer: 'skin', shape: 'capsule', pos: [0.095, 0.282, -0.005], size: [0.039, 0.444], color: C.skin, mirror: true });
add({ id: 'calf', name: 'Calf', layer: 'skin', shape: 'ellipsoid', pos: [0.096, 0.365, -0.022], size: [0.103, 0.25, 0.115], color: C.skin, mirror: true });
add({ id: 'foot', name: 'Foot', layer: 'skin', shape: 'ellipsoid', pos: [0.1, 0.041, 0.04], size: [0.1, 0.083, 0.278], color: C.skin, mirror: true });

// ================================================================= SKELETON
add({ id: 'skull', name: 'Skull (cranium)', layer: 'skeleton', shape: 'ellipsoid', pos: [0, 1.71, -0.003], size: [0.148, 0.17, 0.18], color: C.bone, opacity: 0.9 });
add({ id: 'facial-bones', name: 'Facial bones (maxilla, cheekbones)', layer: 'skeleton', shape: 'box', pos: [0, 1.638, 0.05], size: [0.09, 0.065, 0.055], color: C.bone });
add({ id: 'mandible', name: 'Mandible (lower jaw)', layer: 'skeleton', shape: 'tube', radius: 0.01, color: C.bone,
  points: [[0.054, 1.64, -0.015], [0.045, 1.593, 0.003], [0.031, 1.579, 0.049], [0, 1.575, 0.068], [-0.031, 1.579, 0.049], [-0.045, 1.593, 0.003], [-0.054, 1.64, -0.015]] });

// spine: centre line of the vertebral bodies (y, z) — cervical lordosis, thoracic kyphosis, lumbar lordosis
const SPINE = [[1.60, -0.022], [1.54, -0.018], [1.475, -0.035], [1.40, -0.055], [1.32, -0.068], [1.20, -0.06], [1.13, -0.045], [1.04, -0.025], [0.975, -0.035]];
function spineZ(y) {
  if (y >= SPINE[0][0]) return SPINE[0][1];
  for (let i = 0; i < SPINE.length - 1; i++) {
    const [y0, z0] = SPINE[i]; const [y1, z1] = SPINE[i + 1];
    if (y <= y0 && y >= y1) return z0 + (z1 - z0) * (y0 - y) / (y0 - y1);
  }
  return SPINE[SPINE.length - 1][1];
}
const spineTilt = (y) => Math.atan2(spineZ(y + 0.01) - spineZ(y - 0.01), 0.02);   // rot x so the body follows the curve

const VERTS = [];
for (let i = 0; i < 7; i++) VERTS.push({ id: `c${i + 1}`, name: `C${i + 1} cervical vertebra`, y: 1.60 - i * 0.02083, r: 0.011 + i * 0.0005, h: 0.014 });
for (let i = 0; i < 12; i++) VERTS.push({ id: `t${i + 1}`, name: `T${i + 1} thoracic vertebra`, y: 1.452 - i * 0.02727, r: 0.0135 + i * 0.0004, h: 0.019 });
for (let i = 0; i < 5; i++) VERTS.push({ id: `l${i + 1}`, name: `L${i + 1} lumbar vertebra`, y: 1.118 - i * 0.032, r: 0.02 + i * 0.0007, h: 0.023 });
const VERT_IDS = []; const DISC_IDS = [];
VERTS.forEach((v, i) => {
  const id = `vertebra-${v.id}`;
  VERT_IDS.push(id);
  add({ id, name: v.name, layer: 'skeleton', shape: 'cylinder', pos: R([0, v.y, spineZ(v.y)]), size: R([v.r, v.h]), rot: R([spineTilt(v.y), 0, 0]), color: C.bone });
  // intervertebral disc in the gap above this vertebra
  if (i > 0) {
    const prev = VERTS[i - 1];
    const top = prev.y - prev.h / 2; const bot = v.y + v.h / 2;
    if (top - bot > 0.003) {
      const y = (top + bot) / 2;
      const did = `disc-${v.id}`;
      DISC_IDS.push(did);
      add({ id: did, name: `Intervertebral disc above ${v.id.toUpperCase()}`, layer: 'skeleton', shape: 'cylinder', pos: R([0, y, spineZ(y)]),
        size: R([(v.r + prev.r) / 2 * 0.96, (top - bot) * 0.92]), rot: R([spineTilt(y), 0, 0]), color: C.disc });
    }
  }
});
add({ id: 'spinous-processes', name: 'Spinous processes (back of the vertebrae)', layer: 'skeleton', shape: 'tube', radius: 0.006, color: C.boneDark,
  points: VERTS.filter((_, i) => i % 2 === 0).map((v) => R([0, v.y - 0.004, spineZ(v.y) - v.r - (v.id[0] === 'c' ? 0.014 : 0.03)])) });
add({ id: 'sacrum', name: 'Sacrum', layer: 'skeleton', shape: 'cone', pos: [0, 0.925, -0.065], size: [0.042, 0.1], rot: [Math.PI + 0.45, 0, 0], color: C.bone });
add({ id: 'coccyx', name: 'Coccyx (tailbone)', layer: 'skeleton', shape: 'cone', pos: [0, 0.866, -0.088], size: [0.012, 0.035], rot: [Math.PI + 0.9, 0, 0], color: C.bone });

// rib cage: 12 pairs. Ribs 1–7 reach the sternum (true ribs), 8–10 join the cartilage above (false ribs),
// 11–12 end freely (floating ribs). Each rib follows an ellipse from the spine around to the front while sloping down.
const RIB_W = [0.075, 0.105, 0.125, 0.137, 0.146, 0.152, 0.156, 0.157, 0.152, 0.14, 0.122, 0.10];
const RIB_END = [2.95, 2.95, 2.95, 2.95, 2.95, 2.95, 2.95, 2.6, 2.45, 2.3, 1.65, 1.3];
const sternumZ = (y) => 0.095 + (1.335 - y) * 0.151;
const RIB_IDS = [];
const RIB_ENDS = [];
for (let i = 0; i < 12; i++) {
  const yp = VERTS[7 + i].y;                       // articulates with thoracic vertebra T(i+1)
  let ya;
  if (i < 7) ya = 1.43 + i * (1.24 - 1.43) / 6;
  else if (i < 10) ya = [1.2, 1.175, 1.15][i - 7];
  else ya = yp - (i === 10 ? 0.05 : 0.04);
  const zback = spineZ(yp) - 0.03;
  const zf = i < 7 ? sternumZ(ya) : 0.105;
  const Dz = (zf - zback) / 2; const zc = (zf + zback) / 2;
  const phi0 = 0.22; const phi1 = RIB_END[i];
  const pts = [];
  const N = 8;
  for (let k = 0; k <= N; k++) {
    const u = k / N; const phi = phi0 + (phi1 - phi0) * u;
    pts.push(R([RIB_W[i] * Math.sin(phi), yp - (yp - ya) * Math.pow(u, 1.15), zc - Dz * Math.cos(phi)]));
  }
  RIB_ENDS.push(pts[pts.length - 1]);
  const kind = i < 7 ? 'true rib' : i < 10 ? 'false rib' : 'floating rib';
  const id = `rib-${i + 1}`;
  RIB_IDS.push(id);
  add({ id, name: `Rib ${i + 1} (${kind})`, layer: 'skeleton', shape: 'tube', radius: i === 0 ? 0.005 : 0.0055, points: pts, color: C.bone, mirror: true });
}
add({ id: 'costal-cartilage', name: 'Costal cartilage (lower ribs)', layer: 'skeleton', shape: 'tube', radius: 0.004, color: C.cartilage, mirror: true,
  points: [RIB_ENDS[9], RIB_ENDS[8], RIB_ENDS[7], R([(RIB_ENDS[7][0] + RIB_ENDS[6][0]) / 2, RIB_ENDS[6][1] - 0.012, RIB_ENDS[6][2] - 0.002]), RIB_ENDS[6]] });
add({ id: 'sternum', name: 'Sternum (breastbone)', layer: 'skeleton', shape: 'box', pos: [0, 1.335, 0.095], size: [0.035, 0.22, 0.012], rot: [-0.15, 0, 0], color: C.bone });
add({ id: 'clavicle', name: 'Clavicle (collarbone)', layer: 'skeleton', shape: 'tube', radius: 0.0065, color: C.bone, mirror: true,
  points: [[0.02, 1.445, 0.072], [0.08, 1.453, 0.054], [0.14, 1.462, 0.015], [0.175, 1.467, -0.01]] });
add({ id: 'scapula', name: 'Scapula (shoulder blade)', layer: 'skeleton', shape: 'box', pos: [0.09, 1.37, -0.088], size: [0.085, 0.13, 0.012], rot: [0.08, -0.35, 0], color: C.bone, mirror: true });
add({ id: 'humerus', name: 'Humerus', layer: 'skeleton', shape: 'capsule', pos: [0.222, 1.28, -0.012], size: [0.013, 0.296], color: C.bone, mirror: true });
add({ id: 'humeral-head', name: 'Head of humerus (shoulder joint)', layer: 'skeleton', shape: 'sphere', pos: [0.21, 1.42, -0.012], size: [0.042], color: C.bone, mirror: true });
add({ id: 'radius', name: 'Radius', layer: 'skeleton', shape: 'capsule', pos: [0.246, 0.985, 0.002], size: [0.009, 0.238], color: C.bone, mirror: true });
add({ id: 'ulna', name: 'Ulna', layer: 'skeleton', shape: 'capsule', pos: [0.22, 0.99, -0.006], size: [0.009, 0.253], color: C.bone, mirror: true });
add({ id: 'carpals', name: 'Carpals (wrist bones)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.235, 0.843, 0.004], size: [0.05, 0.026, 0.02], color: C.bone, mirror: true });
add({ id: 'metacarpals', name: 'Metacarpals (palm bones)', layer: 'skeleton', shape: 'box', pos: [0.236, 0.797, 0.004], size: [0.05, 0.062, 0.012], color: C.bone, mirror: true });
const FINGERS = [
  { id: 'finger-little', name: 'Little finger phalanges', x: 0.222, tip: 0.712 },
  { id: 'finger-ring', name: 'Ring finger phalanges', x: 0.231, tip: 0.7 },
  { id: 'finger-middle', name: 'Middle finger phalanges', x: 0.24, tip: 0.693 },
  { id: 'finger-index', name: 'Index finger phalanges', x: 0.249, tip: 0.702 },
];
FINGERS.forEach((f) => add({ id: f.id, name: f.name, layer: 'skeleton', shape: 'tube', radius: 0.0048, color: C.bone, mirror: true,
  points: [0, 1, 2].map((k) => R([f.x, 0.764 - (0.764 - f.tip) * k / 2, 0.004 + 0.002 * k])) }));
add({ id: 'thumb', name: 'Thumb phalanges', layer: 'skeleton', shape: 'tube', radius: 0.005, color: C.bone, mirror: true,
  points: [[0.257, 0.83, 0.004], [0.266, 0.797, 0.005], [0.267, 0.772, 0.006]] });
add({ id: 'pelvic-ring', name: 'Pelvic brim (pubis and ischium ring)', layer: 'skeleton', shape: 'torus', pos: [0, 0.915, 0.0025], size: [0.062, 0.014], rot: [-0.87, 0, 0], color: C.bone });
add({ id: 'ilium', name: 'Ilium (hip bone wing)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.116, 0.985, -0.032], size: [0.028, 0.1, 0.1], rot: [0, 0.35, -0.25], color: C.bone, mirror: true });
add({ id: 'ischium', name: 'Ischium (sitting bone)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.06, 0.845, -0.02], size: [0.03, 0.055, 0.04], color: C.bone, mirror: true });
add({ id: 'femoral-head', name: 'Head of femur (hip joint)', layer: 'skeleton', shape: 'sphere', pos: [0.088, 0.905, 0.0], size: [0.046], color: C.bone, mirror: true });
add({ id: 'femur', name: 'Femur (thigh bone)', layer: 'skeleton', shape: 'tube', radius: 0.013, color: C.bone, mirror: true,
  points: [[0.09, 0.903, 0.0], [0.118, 0.875, -0.005], [0.108, 0.75, 0.008], [0.098, 0.6, 0.008], [0.093, 0.53, 0.0]] });
add({ id: 'femoral-condyles', name: 'Femoral condyles (knee end of femur)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.093, 0.51, -0.005], size: [0.06, 0.04, 0.05], color: C.bone, mirror: true });
add({ id: 'patella', name: 'Patella (kneecap)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.093, 0.515, 0.042], size: [0.04, 0.045, 0.016], color: C.bone, mirror: true });
add({ id: 'tibial-plateau', name: 'Tibial plateau (top of the shinbone)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.092, 0.475, -0.003], size: [0.06, 0.022, 0.05], color: C.bone, mirror: true });
add({ id: 'tibia', name: 'Tibia (shinbone)', layer: 'skeleton', shape: 'capsule', pos: [0.09, 0.275, 0.005], size: [0.013, 0.386], color: C.bone, mirror: true });
add({ id: 'fibula', name: 'Fibula', layer: 'skeleton', shape: 'capsule', pos: [0.117, 0.27, -0.012], size: [0.007, 0.354], color: C.bone, mirror: true });
add({ id: 'tarsals', name: 'Tarsals (ankle bones)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.1, 0.045, -0.01], size: [0.055, 0.04, 0.09], color: C.bone, mirror: true });
add({ id: 'calcaneus', name: 'Calcaneus (heel bone)', layer: 'skeleton', shape: 'ellipsoid', pos: [0.1, 0.03, -0.05], size: [0.035, 0.035, 0.05], color: C.bone, mirror: true });
add({ id: 'metatarsals', name: 'Metatarsals', layer: 'skeleton', shape: 'box', pos: [0.104, 0.035, 0.07], size: [0.065, 0.016, 0.075], color: C.bone, mirror: true });
add({ id: 'toe-bones', name: 'Toe phalanges', layer: 'skeleton', shape: 'box', pos: [0.104, 0.032, 0.125], size: [0.05, 0.012, 0.035], color: C.bone, mirror: true });

// ================================================================= CIRCULATORY
// heart: four chambers (left side of the heart sits towards +x, apex points down, left and forward)
add({ id: 'right-atrium', name: 'Right atrium', layer: 'circulatory', shape: 'ellipsoid', pos: [-0.032, 1.3, 0.03], size: [0.05, 0.06, 0.05], color: C.heartAtrium, opacity: 0.88 });
add({ id: 'left-atrium', name: 'Left atrium', layer: 'circulatory', shape: 'ellipsoid', pos: [0.02, 1.315, -0.005], size: [0.065, 0.04, 0.045], color: C.heartAtrium, opacity: 0.88 });
add({ id: 'right-ventricle', name: 'Right ventricle', layer: 'circulatory', shape: 'ellipsoid', pos: [0.01, 1.255, 0.06], size: [0.075, 0.085, 0.055], rot: [-0.3, 0, 0.6], color: C.heart, opacity: 0.88 });
add({ id: 'left-ventricle', name: 'Left ventricle', layer: 'circulatory', shape: 'ellipsoid', pos: [0.045, 1.25, 0.03], size: [0.065, 0.105, 0.065], rot: [-0.4, 0, 0.7], color: C.heartL, opacity: 0.88 });
add({ id: 'tricuspid-valve', name: 'Tricuspid valve', layer: 'circulatory', shape: 'torus', pos: [-0.015, 1.28, 0.045], size: [0.011, 0.003], rot: [1.2, 0, 0.5], color: C.valve, emissive: '#3a2a10' });
add({ id: 'mitral-valve', name: 'Mitral valve', layer: 'circulatory', shape: 'torus', pos: [0.03, 1.29, 0.015], size: [0.011, 0.003], rot: [1.2, 0, -0.5], color: C.valve, emissive: '#3a2a10' });
add({ id: 'pulmonary-valve', name: 'Pulmonary valve', layer: 'circulatory', shape: 'torus', pos: [0.012, 1.303, 0.068], size: [0.009, 0.0025], rot: [1.3, 0, 0], color: C.valve, emissive: '#3a2a10' });
add({ id: 'aortic-valve', name: 'Aortic valve', layer: 'circulatory', shape: 'torus', pos: [0.012, 1.302, 0.04], size: [0.009, 0.0025], rot: [1.4, 0, 0.3], color: C.valve, emissive: '#3a2a10' });
add({ id: 'coronary-left', name: 'Left coronary artery', layer: 'circulatory', shape: 'tube', radius: 0.0028, color: C.artery, flow: 'arterial',
  points: [[0.015, 1.305, 0.05], [0.04, 1.292, 0.072], [0.058, 1.258, 0.074], [0.07, 1.215, 0.058]] });
add({ id: 'coronary-right', name: 'Right coronary artery', layer: 'circulatory', shape: 'tube', radius: 0.0028, color: C.artery, flow: 'arterial',
  points: [[0.005, 1.302, 0.055], [-0.025, 1.285, 0.062], [-0.042, 1.255, 0.045], [-0.03, 1.22, 0.04]] });
// great vessels
add({ id: 'aorta', name: 'Aorta', layer: 'circulatory', shape: 'tube', radius: 0.012, color: C.artery, flow: 'arterial',
  points: [[0.015, 1.3, 0.04], [-0.008, 1.345, 0.035], [-0.005, 1.39, 0.025], [0.025, 1.41, -0.005], [0.033, 1.395, -0.035], [0.032, 1.35, -0.052],
    [0.03, 1.25, -0.055], [0.018, 1.15, -0.035], [0.01, 1.08, -0.01], [0.005, 1.0, 0.012]] });
add({ id: 'brachiocephalic-trunk', name: 'Brachiocephalic trunk', layer: 'circulatory', shape: 'tube', radius: 0.0065, color: C.artery, flow: 'arterial',
  points: [[0.005, 1.403, 0.02], [-0.015, 1.428, 0.015], [-0.025, 1.442, 0.008]] });
add({ id: 'carotid-artery', name: 'Common carotid artery', layer: 'circulatory', shape: 'tube', radius: 0.0045, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.025, 1.425, 0.008], [0.03, 1.5, 0.02], [0.033, 1.57, 0.012], [0.03, 1.62, -0.005], [0.022, 1.66, -0.005]] });
add({ id: 'jugular-vein', name: 'Internal jugular vein', layer: 'circulatory', shape: 'tube', radius: 0.005, color: C.vein, flow: 'venous', mirror: true,
  points: [[0.05, 1.65, -0.02], [0.045, 1.57, 0.0], [0.045, 1.5, 0.008], [0.045, 1.445, 0.0]] });
add({ id: 'brachiocephalic-veins', name: 'Brachiocephalic veins', layer: 'circulatory', shape: 'tube', radius: 0.006, color: C.vein, flow: 'venous',
  points: [[0.045, 1.445, 0.0], [0.01, 1.44, 0.025], [-0.035, 1.435, 0.022]] });
add({ id: 'superior-vena-cava', name: 'Superior vena cava', layer: 'circulatory', shape: 'tube', radius: 0.0095, color: C.vein, flow: 'venous',
  points: [[-0.035, 1.435, 0.022], [-0.036, 1.38, 0.025], [-0.035, 1.335, 0.028]] });
add({ id: 'inferior-vena-cava', name: 'Inferior vena cava', layer: 'circulatory', shape: 'tube', radius: 0.0105, color: C.vein, flow: 'venous',
  points: [[0.0, 0.995, -0.005], [-0.02, 1.03, -0.005], [-0.022, 1.1, -0.01], [-0.028, 1.17, -0.005], [-0.032, 1.22, 0.01], [-0.035, 1.26, 0.022]] });
add({ id: 'pulmonary-trunk', name: 'Pulmonary trunk', layer: 'circulatory', shape: 'tube', radius: 0.0105, color: C.vein, flow: 'venous',
  points: [[0.01, 1.3, 0.07], [0.025, 1.345, 0.06], [0.025, 1.37, 0.035]] });
add({ id: 'left-pulmonary-artery', name: 'Left pulmonary artery (oxygen-poor blood)', layer: 'circulatory', shape: 'tube', radius: 0.0075, color: C.vein, flow: 'venous',
  points: [[0.025, 1.37, 0.035], [0.05, 1.365, 0.005], [0.085, 1.345, -0.01]] });
add({ id: 'right-pulmonary-artery', name: 'Right pulmonary artery (oxygen-poor blood)', layer: 'circulatory', shape: 'tube', radius: 0.0075, color: C.vein, flow: 'venous',
  points: [[0.025, 1.37, 0.035], [-0.01, 1.36, 0.008], [-0.05, 1.352, -0.005], [-0.085, 1.34, -0.01]] });
add({ id: 'pulmonary-veins', name: 'Pulmonary veins (oxygen-rich blood)', layer: 'circulatory', shape: 'tube', radius: 0.0055, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.09, 1.31, -0.018], [0.06, 1.314, -0.012], [0.03, 1.315, -0.006]] });
add({ id: 'subclavian-artery', name: 'Subclavian and brachial artery', layer: 'circulatory', shape: 'tube', radius: 0.0045, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.025, 1.425, 0.0], [0.08, 1.455, 0.0], [0.15, 1.45, -0.005], [0.2, 1.39, 0.0], [0.21, 1.25, 0.012], [0.222, 1.12, 0.018], [0.236, 0.97, 0.014], [0.238, 0.86, 0.01], [0.238, 0.78, 0.008]] });
add({ id: 'subclavian-vein', name: 'Subclavian, axillary and brachial veins', layer: 'circulatory', shape: 'tube', radius: 0.005, color: C.vein, flow: 'venous', mirror: true,
  points: [[0.236, 0.79, 0.002], [0.234, 0.86, -0.006], [0.233, 0.97, -0.016], [0.238, 1.12, -0.014], [0.242, 1.25, -0.012], [0.218, 1.38, -0.015], [0.15, 1.44, -0.02], [0.09, 1.448, -0.012], [0.045, 1.445, 0.0]] });
add({ id: 'common-iliac-artery', name: 'Iliac artery', layer: 'circulatory', shape: 'tube', radius: 0.0075, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.0, 1.0, 0.012], [0.035, 0.965, 0.01], [0.06, 0.925, 0.02], [0.075, 0.885, 0.035]] });
add({ id: 'femoral-artery', name: 'Femoral, popliteal and tibial arteries', layer: 'circulatory', shape: 'tube', radius: 0.0062, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.075, 0.885, 0.035], [0.08, 0.82, 0.04], [0.085, 0.7, 0.03], [0.083, 0.58, -0.01], [0.086, 0.5, -0.031], [0.09, 0.42, -0.027], [0.088, 0.25, -0.028], [0.095, 0.09, -0.025], [0.1, 0.04, 0.02], [0.105, 0.03, 0.09]] });
add({ id: 'femoral-vein', name: 'Tibial, popliteal and femoral veins', layer: 'circulatory', shape: 'tube', radius: 0.0068, color: C.vein, flow: 'venous', mirror: true,
  points: [[0.105, 0.03, 0.08], [0.1, 0.045, 0.01], [0.098, 0.09, -0.035], [0.098, 0.25, -0.036], [0.096, 0.42, -0.036], [0.097, 0.5, -0.04], [0.09, 0.58, -0.02], [0.072, 0.7, 0.03], [0.068, 0.82, 0.035], [0.063, 0.885, 0.03]] });
add({ id: 'iliac-vein', name: 'Iliac vein', layer: 'circulatory', shape: 'tube', radius: 0.008, color: C.vein, flow: 'venous', mirror: true,
  points: [[0.063, 0.885, 0.03], [0.048, 0.925, 0.012], [0.025, 0.965, 0.0], [0.0, 0.995, -0.005]] });
add({ id: 'renal-artery', name: 'Renal artery', layer: 'circulatory', shape: 'tube', radius: 0.0038, color: C.artery, flow: 'arterial', mirror: true,
  points: [[0.012, 1.11, -0.016], [0.03, 1.107, -0.04], [0.043, 1.104, -0.062]] });
add({ id: 'renal-vein', name: 'Renal vein', layer: 'circulatory', shape: 'tube', radius: 0.0042, color: C.vein, flow: 'venous', mirror: true,
  points: [[0.043, 1.092, -0.06], [0.025, 1.09, -0.03], [0.0, 1.088, 0.005]] });
add({ id: 'hepatic-portal-vein', name: 'Hepatic portal vein (gut to liver)', layer: 'circulatory', shape: 'tube', radius: 0.0055, color: C.vein, flow: 'venous',
  points: [[0.03, 1.0, 0.03], [0.0, 1.04, 0.022], [-0.03, 1.08, 0.016], [-0.045, 1.1, 0.015]] });
add({ id: 'spleen', name: 'Spleen', layer: 'circulatory', shape: 'ellipsoid', pos: [0.104, 1.14, -0.036], size: [0.028, 0.08, 0.05], rot: [0, -0.4, -0.2], color: C.spleen });

// ================================================================= RESPIRATORY
add({ id: 'nasal-cavity', name: 'Nasal cavity', layer: 'respiratory', shape: 'ellipsoid', pos: [0, 1.66, 0.075], size: [0.025, 0.04, 0.05], color: C.airway, opacity: 0.85 });
add({ id: 'pharynx', name: 'Pharynx (throat)', layer: 'respiratory', shape: 'tube', radius: 0.008, color: C.airway, flow: 'air',
  points: [[0, 1.66, 0.06], [0, 1.65, 0.03], [0, 1.615, 0.022], [0, 1.575, 0.03]] });
add({ id: 'larynx', name: 'Larynx (voice box)', layer: 'respiratory', shape: 'box', pos: [0, 1.555, 0.028], size: [0.032, 0.035, 0.028], color: C.cartilage });
add({ id: 'trachea', name: 'Trachea (windpipe)', layer: 'respiratory', shape: 'tube', radius: 0.0105, color: C.airway, flow: 'air',
  points: [[0, 1.545, 0.026], [0, 1.48, 0.015], [0, 1.4, 0.0], [0, 1.37, -0.008]] });
add({ id: 'left-bronchus', name: 'Left main bronchus', layer: 'respiratory', shape: 'tube', radius: 0.0075, color: C.airway, flow: 'air',
  points: [[0, 1.37, -0.008], [0.04, 1.35, -0.015], [0.07, 1.335, -0.018]] });
add({ id: 'right-bronchus', name: 'Right main bronchus', layer: 'respiratory', shape: 'tube', radius: 0.0085, color: C.airway, flow: 'air',
  points: [[0, 1.37, -0.008], [-0.03, 1.345, -0.012], [-0.05, 1.322, -0.014]] });
const LOBAR = [
  ['bronchus-lul', 'Left upper lobe bronchus', [[0.07, 1.335, -0.018], [0.085, 1.37, -0.005], [0.095, 1.41, 0.005]]],
  ['bronchus-lll', 'Left lower lobe bronchus', [[0.07, 1.335, -0.018], [0.09, 1.29, -0.035], [0.1, 1.24, -0.045]]],
  ['bronchus-rul', 'Right upper lobe bronchus', [[-0.04, 1.333, -0.013], [-0.075, 1.37, -0.005], [-0.088, 1.41, 0.0]]],
  ['bronchus-rml', 'Right middle lobe bronchus', [[-0.05, 1.322, -0.014], [-0.07, 1.3, 0.02], [-0.085, 1.285, 0.045]]],
  ['bronchus-rll', 'Right lower lobe bronchus', [[-0.05, 1.322, -0.014], [-0.08, 1.28, -0.035], [-0.092, 1.235, -0.045]]],
];
LOBAR.forEach(([id, name, points]) => add({ id, name, layer: 'respiratory', shape: 'tube', radius: 0.0045, color: C.airway, flow: 'air', points }));
add({ id: 'right-lung-upper', name: 'Right lung, upper lobe', layer: 'respiratory', shape: 'ellipsoid', pos: [-0.085, 1.39, 0.0], size: [0.095, 0.15, 0.16], color: C.lung, opacity: 0.8 });
add({ id: 'right-lung-middle', name: 'Right lung, middle lobe', layer: 'respiratory', shape: 'ellipsoid', pos: [-0.085, 1.285, 0.045], size: [0.09, 0.08, 0.11], color: C.lungDark, opacity: 0.8 });
add({ id: 'right-lung-lower', name: 'Right lung, lower lobe', layer: 'respiratory', shape: 'ellipsoid', pos: [-0.09, 1.28, -0.04], size: [0.1, 0.17, 0.15], color: C.lung, opacity: 0.8 });
add({ id: 'left-lung-upper', name: 'Left lung, upper lobe (with lingula)', layer: 'respiratory', shape: 'ellipsoid', pos: [0.09, 1.37, 0.005], size: [0.085, 0.18, 0.15], color: C.lung, opacity: 0.8 });
add({ id: 'left-lung-lower', name: 'Left lung, lower lobe', layer: 'respiratory', shape: 'ellipsoid', pos: [0.095, 1.275, -0.035], size: [0.09, 0.17, 0.15], color: C.lungDark, opacity: 0.8 });
add({ id: 'diaphragm', name: 'Diaphragm', layer: 'respiratory', shape: 'ellipsoid', pos: [0, 1.175, -0.005], size: [0.29, 0.03, 0.22], color: C.diaphragm, opacity: 0.85 });

// ================================================================= DIGESTIVE
add({ id: 'mouth', name: 'Mouth (oral cavity)', layer: 'digestive', shape: 'ellipsoid', pos: [0, 1.6, 0.045], size: [0.05, 0.015, 0.04], color: C.mouth });
add({ id: 'tongue', name: 'Tongue', layer: 'digestive', shape: 'ellipsoid', pos: [0, 1.593, 0.04], size: [0.035, 0.012, 0.05], color: '#d4707a' });
add({ id: 'teeth', name: 'Teeth', layer: 'digestive', shape: 'tube', radius: 0.0055, color: C.tooth,
  points: [[0.028, 1.604, 0.035], [0.022, 1.604, 0.058], [0, 1.604, 0.07], [-0.022, 1.604, 0.058], [-0.028, 1.604, 0.035]] });
add({ id: 'salivary-gland', name: 'Parotid salivary gland', layer: 'digestive', shape: 'ellipsoid', pos: [0.055, 1.622, -0.008], size: [0.016, 0.038, 0.028], color: '#e7c08f', mirror: true });
add({ id: 'esophagus', name: 'Esophagus (gullet)', layer: 'digestive', shape: 'tube', radius: 0.009, color: C.stomach, flow: 'food',
  points: [[0, 1.6, 0.03], [0, 1.6, 0.01], [0, 1.53, -0.012], [0, 1.45, -0.022], [0.004, 1.38, -0.03], [0.008, 1.3, -0.035], [0.02, 1.21, -0.025], [0.04, 1.17, -0.008], [0.06, 1.155, 0.0]] });
add({ id: 'stomach', name: 'Stomach', layer: 'digestive', shape: 'tube', radius: 0.03, color: C.stomach, flow: 'food',
  points: [[0.07, 1.14, -0.005], [0.09, 1.125, 0.02], [0.075, 1.08, 0.045], [0.035, 1.065, 0.055], [-0.012, 1.075, 0.045]] });
add({ id: 'duodenum', name: 'Duodenum', layer: 'digestive', shape: 'tube', radius: 0.0115, color: C.gut, flow: 'food',
  points: [[-0.012, 1.075, 0.045], [-0.042, 1.065, 0.028], [-0.05, 1.035, 0.008], [-0.03, 1.005, 0.02], [0.01, 1.0, 0.03], [0.04, 1.015, 0.022]] });
add({ id: 'liver', name: 'Liver', layer: 'digestive', shape: 'ellipsoid', pos: [-0.04, 1.105, 0.015], size: [0.21, 0.12, 0.12], rot: [0, 0, 0.18], color: C.liver });
add({ id: 'gallbladder', name: 'Gallbladder', layer: 'digestive', shape: 'ellipsoid', pos: [-0.06, 1.055, 0.06], size: [0.025, 0.05, 0.025], rot: [0.5, 0, 0], color: C.gall });
add({ id: 'bile-duct', name: 'Common bile duct', layer: 'digestive', shape: 'tube', radius: 0.0025, color: C.bile,
  points: [[-0.06, 1.07, 0.045], [-0.05, 1.055, 0.03], [-0.047, 1.04, 0.015]] });
add({ id: 'pancreas', name: 'Pancreas', layer: 'digestive', shape: 'tube', radius: 0.012, color: C.pancreas,
  points: [[-0.028, 1.035, 0.008], [0.015, 1.05, 0.015], [0.06, 1.07, -0.018], [0.095, 1.09, -0.025]] });

// small intestine (jejunum + ileum): one long coiled tube packed in rows across the central abdomen
const SI = [[0.04, 1.015, 0.022], [0.07, 1.003, 0.04]];
for (let k = 0; k < 5; k++) {
  const y = 0.99 - k * 0.023;
  const dir = k % 2 === 0 ? -1 : 1;
  for (let j = 0; j <= 8; j++) {
    const x = dir * (-0.08 + j * 0.02);
    SI.push(R([x, y + 0.004 * Math.sin(j * 1.7 + k), 0.045 + 0.022 * Math.sin(x * 60 + k * 1.3)]));
  }
}
SI.push([-0.09, 0.91, 0.035], [-0.1, 0.918, 0.032]);
add({ id: 'small-intestine', name: 'Small intestine (jejunum and ileum)', layer: 'digestive', shape: 'tube', radius: 0.011, color: C.gut, flow: 'food', points: SI });
add({ id: 'cecum', name: 'Cecum', layer: 'digestive', shape: 'sphere', pos: [-0.108, 0.915, 0.032], size: [0.036], color: C.colon });
add({ id: 'appendix', name: 'Appendix', layer: 'digestive', shape: 'tube', radius: 0.0035, color: C.colon,
  points: [[-0.1, 0.9, 0.04], [-0.09, 0.88, 0.048], [-0.078, 0.872, 0.05]] });
add({ id: 'large-intestine', name: 'Large intestine (colon)', layer: 'digestive', shape: 'tube', radius: 0.016, color: C.colon, flow: 'food',
  points: [[-0.108, 0.925, 0.03], [-0.115, 0.98, 0.028], [-0.11, 1.035, 0.04], [-0.06, 1.015, 0.06], [0.0, 1.01, 0.066], [0.06, 1.03, 0.055],
    [0.105, 1.065, 0.025], [0.112, 1.0, 0.025], [0.108, 0.935, 0.028], [0.09, 0.89, 0.02], [0.055, 0.875, -0.005], [0.02, 0.88, -0.03], [0.0, 0.875, -0.045]] });
add({ id: 'rectum', name: 'Rectum and anus', layer: 'digestive', shape: 'tube', radius: 0.014, color: C.colon, flow: 'food',
  points: [[0.0, 0.875, -0.045], [0.0, 0.85, -0.052], [0.0, 0.832, -0.045], [0.0, 0.825, -0.038]] });

// ================================================================= NERVOUS
add({ id: 'frontal-lobe', name: 'Frontal lobe', layer: 'nervous', shape: 'ellipsoid', pos: [0.032, 1.74, 0.04], size: [0.058, 0.07, 0.075], color: C.brain, mirror: true });
add({ id: 'parietal-lobe', name: 'Parietal lobe', layer: 'nervous', shape: 'ellipsoid', pos: [0.032, 1.75, -0.02], size: [0.056, 0.068, 0.07], color: C.brainDark, mirror: true });
add({ id: 'temporal-lobe', name: 'Temporal lobe', layer: 'nervous', shape: 'ellipsoid', pos: [0.048, 1.695, 0.012], size: [0.04, 0.04, 0.08], color: '#e3aab3', mirror: true });
add({ id: 'occipital-lobe', name: 'Occipital lobe', layer: 'nervous', shape: 'ellipsoid', pos: [0.028, 1.72, -0.062], size: [0.05, 0.058, 0.05], color: '#dca0b0', mirror: true });
add({ id: 'cerebellum', name: 'Cerebellum', layer: 'nervous', shape: 'ellipsoid', pos: [0, 1.662, -0.05], size: [0.09, 0.042, 0.055], color: C.cerebellum });
add({ id: 'brainstem', name: 'Brainstem', layer: 'nervous', shape: 'cylinder', pos: [0, 1.645, -0.02], size: [0.012, 0.06], rot: [0.2, 0, 0], color: C.stem });
const CORD = [[0, 1.616, -0.026]];
for (let y = 1.59; y >= 1.13; y -= 0.04) CORD.push(R([0, y, spineZ(y) - 0.024]));
add({ id: 'spinal-cord', name: 'Spinal cord', layer: 'nervous', shape: 'tube', radius: 0.0055, color: C.cord, flow: 'neural', points: CORD });
add({ id: 'cauda-equina', name: 'Cauda equina (lower nerve roots)', layer: 'nervous', shape: 'tube', radius: 0.004, color: C.cord, flow: 'neural',
  points: [R([0, 1.13, spineZ(1.13) - 0.024]), R([0, 1.06, spineZ(1.06) - 0.034]), R([0, 0.99, spineZ(0.99) - 0.034]), [0, 0.95, -0.075]] });
add({ id: 'eye', name: 'Eye', layer: 'nervous', shape: 'sphere', pos: [0.032, 1.7, 0.088], size: [0.024], color: C.eye, mirror: true });
add({ id: 'optic-nerve', name: 'Optic nerve', layer: 'nervous', shape: 'tube', radius: 0.0025, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.032, 1.7, 0.076], [0.02, 1.698, 0.045], [0.0, 1.695, 0.025]] });
add({ id: 'median-nerve', name: 'Brachial plexus and median nerve', layer: 'nervous', shape: 'tube', radius: 0.0032, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.012, 1.47, -0.058], [0.06, 1.455, -0.035], [0.13, 1.44, -0.02], [0.207, 1.37, -0.01], [0.205, 1.24, -0.006], [0.215, 1.11, 0.0], [0.23, 0.96, 0.006], [0.234, 0.84, 0.006], [0.236, 0.76, 0.004]] });
add({ id: 'radial-nerve', name: 'Radial nerve', layer: 'nervous', shape: 'tube', radius: 0.0028, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.012, 1.45, -0.062], [0.07, 1.44, -0.05], [0.15, 1.43, -0.025], [0.205, 1.38, -0.026], [0.238, 1.25, -0.032], [0.245, 1.12, -0.012], [0.258, 0.97, 0.0], [0.258, 0.86, 0.002]] });
add({ id: 'sciatic-nerve', name: 'Sciatic and tibial nerve', layer: 'nervous', shape: 'tube', radius: 0.0045, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.02, 0.93, -0.075], [0.06, 0.87, -0.075], [0.09, 0.79, -0.06], [0.1, 0.65, -0.042], [0.106, 0.52, -0.044], [0.11, 0.4, -0.038], [0.11, 0.25, -0.04], [0.105, 0.1, -0.035], [0.105, 0.04, 0.01], [0.11, 0.03, 0.07]] });
add({ id: 'femoral-nerve', name: 'Femoral nerve', layer: 'nervous', shape: 'tube', radius: 0.003, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.03, 1.02, -0.035], [0.06, 0.95, 0.0], [0.09, 0.885, 0.035], [0.098, 0.82, 0.045], [0.1, 0.72, 0.045]] });
add({ id: 'vagus-nerve', name: 'Vagus nerve', layer: 'nervous', shape: 'tube', radius: 0.0022, color: C.nerve, flow: 'neural', mirror: true,
  points: [[0.012, 1.64, -0.025], [0.038, 1.56, -0.008], [0.038, 1.48, -0.005], [0.03, 1.4, -0.018], [0.016, 1.3, -0.022], [0.03, 1.2, -0.015], [0.055, 1.15, 0.02], [0.07, 1.12, 0.045]] });

// ================================================================= URINARY
add({ id: 'kidney', name: 'Kidney', layer: 'urinary', shape: 'ellipsoid', pos: [0.065, 1.105, -0.07], size: [0.05, 0.11, 0.035], rot: [0, 0, -0.15], color: C.kidney, mirror: true });
add({ id: 'adrenal-gland', name: 'Adrenal gland', layer: 'urinary', shape: 'cone', pos: [0.058, 1.17, -0.068], size: [0.013, 0.022], color: '#e0a64a', mirror: true });
add({ id: 'ureter', name: 'Ureter', layer: 'urinary', shape: 'tube', radius: 0.0028, color: C.ureter, mirror: true,
  points: [[0.045, 1.09, -0.058], [0.04, 1.0, -0.04], [0.045, 0.92, -0.02], [0.03, 0.87, 0.0], [0.018, 0.86, 0.01]] });
add({ id: 'bladder', name: 'Urinary bladder', layer: 'urinary', shape: 'ellipsoid', pos: [0, 0.855, 0.015], size: [0.07, 0.055, 0.055], color: C.bladder });
add({ id: 'urethra', name: 'Urethra', layer: 'urinary', shape: 'tube', radius: 0.0028, color: C.ureter,
  points: [[0, 0.83, 0.02], [0, 0.82, 0.026], [0, 0.813, 0.03]] });

// ================================================================= MUSCULAR
const mus = (id, name, pos, size, extra = {}) => add({ id, name, layer: 'muscular', shape: 'ellipsoid', pos, size, color: C.muscle, opacity: MUSCLE_OP, mirror: true, ...extra });
mus('pectoralis', 'Pectoralis major', [0.062, 1.36, 0.095], [0.095, 0.085, 0.02], { rot: [0, 0, -0.25] });
mus('deltoid', 'Deltoid', [0.215, 1.39, -0.01], [0.06, 0.12, 0.075]);
mus('biceps', 'Biceps brachii', [0.222, 1.25, 0.012], [0.032, 0.15, 0.032]);
mus('triceps', 'Triceps brachii', [0.226, 1.26, -0.036], [0.034, 0.16, 0.03]);
mus('forearm-flexors', 'Forearm flexors', [0.232, 1.0, 0.01], [0.04, 0.17, 0.026]);
mus('rectus-abdominis', 'Rectus abdominis ("six-pack")', [0.03, 1.075, 0.097], [0.05, 0.25, 0.022]);
mus('external-oblique', 'External oblique', [0.135, 1.06, 0.0], [0.025, 0.16, 0.1]);
mus('trapezius', 'Trapezius', [0.05, 1.4, -0.082], [0.1, 0.125, 0.022]);
mus('gluteus-maximus', 'Gluteus maximus', [0.068, 0.882, -0.066], [0.08, 0.1, 0.046]);
mus('quadriceps', 'Quadriceps femoris', [0.1, 0.69, 0.03], [0.07, 0.3, 0.055]);
mus('hamstrings', 'Hamstrings', [0.095, 0.68, -0.035], [0.06, 0.28, 0.045]);
mus('gastrocnemius', 'Gastrocnemius (calf)', [0.097, 0.36, -0.03], [0.055, 0.15, 0.045]);
mus('tibialis-anterior', 'Tibialis anterior', [0.108, 0.29, 0.025], [0.022, 0.24, 0.022]);
add({ id: 'sternocleidomastoid', name: 'Sternocleidomastoid', layer: 'muscular', shape: 'tube', radius: 0.007, color: C.muscle, opacity: MUSCLE_OP, mirror: true,
  points: [[0.058, 1.63, -0.03], [0.04, 1.53, 0.022], [0.02, 1.465, 0.048]] });

// ================================================================= TOPICS
const ids = (...groups) => groups.flat();
const SKIN_IDS = ['head', 'face-lower', 'hair', 'nose', 'lips', 'ear', 'neck', 'shoulders', 'chest', 'abdomen', 'hips', 'upper-arm', 'forearm', 'hand', 'thigh', 'lower-leg', 'foot'];
const HEART = ['right-atrium', 'left-atrium', 'right-ventricle', 'left-ventricle'];
const VALVES = ['tricuspid-valve', 'mitral-valve', 'pulmonary-valve', 'aortic-valve'];
const LUNGS = ['right-lung-upper', 'right-lung-middle', 'right-lung-lower', 'left-lung-upper', 'left-lung-lower'];
const BRONCHI = ['left-bronchus', 'right-bronchus', ...LOBAR.map((l) => l[0])];
const LOBES = ['frontal-lobe', 'parietal-lobe', 'temporal-lobe', 'occipital-lobe'];
const NERVES = ['median-nerve', 'radial-nerve', 'sciatic-nerve', 'femoral-nerve', 'vagus-nerve', 'optic-nerve'];
const ARTERIES = ['aorta', 'brachiocephalic-trunk', 'carotid-artery', 'subclavian-artery', 'common-iliac-artery', 'femoral-artery', 'renal-artery', 'coronary-left', 'coronary-right'];
const VEINS = ['superior-vena-cava', 'inferior-vena-cava', 'jugular-vein', 'brachiocephalic-veins', 'subclavian-vein', 'iliac-vein', 'femoral-vein', 'renal-vein', 'hepatic-portal-vein'];
const MUSCLES = ['pectoralis', 'deltoid', 'biceps', 'triceps', 'forearm-flexors', 'rectus-abdominis', 'external-oblique', 'trapezius', 'gluteus-maximus', 'quadriceps', 'hamstrings', 'gastrocnemius', 'tibialis-anterior', 'sternocleidomastoid'];
const HAND = ['carpals', 'metacarpals', 'thumb', ...FINGERS.map((f) => f.id)];
const FOOT = ['tarsals', 'calcaneus', 'metatarsals', 'toe-bones'];

const topics = {
  skeleton: {
    title: 'Skeleton',
    text: 'An adult skeleton has about 206 bones that hold the body up, protect soft organs and act as levers for the muscles. Bones are living organs: they store calcium and phosphate, and the red marrow inside many of them makes all of your blood cells.',
    facts: ['A newborn has around 300 bony pieces; many fuse together as the child grows.', 'More than half of all your bones are in your hands and feet.', 'Bone is constantly rebuilt — roughly 10% of the adult skeleton is replaced every year.'],
    parts: P.filter((p) => p.layer === 'skeleton').map((p) => p.id),
    children: [], micro: null,
  },
  circulatory: {
    title: 'Blood circulation',
    text: 'The heart pumps blood through a closed network of vessels that reaches every living cell. Blood delivers oxygen, nutrients and hormones and carries away carbon dioxide and wastes. Humans have a double circulation: blood passes through the heart twice on each full lap of the body.',
    facts: ['At rest the heart pumps about 5 litres of blood every minute.', 'An adult has about 5 litres of blood.', 'Laid end to end, your blood vessels would stretch roughly 100,000 km.'],
    parts: ids(HEART, ARTERIES, VEINS, ['pulmonary-trunk', 'left-pulmonary-artery', 'right-pulmonary-artery', 'pulmonary-veins']),
    children: [], micro: null,
  },
  respiratory: {
    title: 'Breathing',
    text: 'The respiratory system brings air deep into the lungs so that oxygen can enter the blood and carbon dioxide can leave it. Air flows through the nose, throat, larynx and trachea, then along ever-smaller branching airways to millions of tiny air sacs.',
    facts: ['An adult at rest takes about 12–20 breaths a minute.', 'You breathe roughly 10,000 litres of air every day.', 'The right lung has three lobes; the left has two, leaving room for the heart.'],
    parts: ids(['nasal-cavity', 'pharynx', 'larynx', 'trachea', 'diaphragm'], BRONCHI, LUNGS),
    children: [], micro: null,
  },
  digestive: {
    title: 'Digestion',
    text: 'The digestive system breaks food down into molecules small enough to be absorbed into the blood. Food travels through a muscular tube about 8–9 metres long, from the mouth to the anus, helped by the liver, gallbladder and pancreas.',
    facts: ['A meal usually takes between 24 and 72 hours to pass all the way through.', 'Your gut is home to roughly 40 trillion bacteria.', 'The small intestine does most of the absorbing.'],
    parts: ['mouth', 'teeth', 'tongue', 'esophagus', 'stomach', 'duodenum', 'liver', 'gallbladder', 'pancreas', 'small-intestine', 'large-intestine', 'cecum', 'appendix', 'rectum'],
    children: [], micro: null,
  },
  nervous: {
    title: 'Nervous system',
    text: 'The nervous system is the body’s fast control network. The brain and spinal cord form the central nervous system; nerves branching out from them carry electrical signals to and from every part of the body.',
    facts: ['The brain contains about 86 billion neurons.', 'The fastest nerve signals travel at about 120 m/s.', 'The brain is about 2% of body weight but uses about 20% of its energy.'],
    parts: ids(LOBES, ['cerebellum', 'brainstem', 'spinal-cord', 'cauda-equina', 'eye'], NERVES),
    children: [], micro: null,
  },
  muscular: {
    title: 'Muscles',
    text: 'Muscles move the body by contracting — they can only pull, never push, so they work in opposing pairs. There are more than 600 skeletal muscles, attached to bones by tendons.',
    facts: ['Muscle makes up about 40% of body weight.', 'The gluteus maximus is the largest muscle in the body.', 'Muscles produce most of the heat that keeps you at 37 °C.'],
    parts: MUSCLES.slice(),
    children: [], micro: null,
  },
  urinary: {
    title: 'Urinary system',
    text: 'The kidneys filter the blood, removing waste such as urea and balancing water, salts and acidity. The waste leaves as urine, which flows down the ureters to be stored in the bladder.',
    facts: ['The kidneys filter about 180 litres of blood plasma every day.', 'Only about 1–2 litres of that becomes urine; the rest is reabsorbed.', 'You can live a normal life with just one healthy kidney.'],
    parts: ['kidney', 'ureter', 'bladder', 'urethra', 'adrenal-gland'],
    children: [], micro: null,
  },
  cells: {
    title: 'Cells',
    text: 'Every part of the body is built from cells — about 30 trillion of them in an adult, of some 200 different types. Each cell is a tiny, self-running factory surrounded by a membrane and directed by the DNA in its nucleus.',
    facts: ['Red blood cells make up about 84% of all the cells in your body by number.', 'The largest human cell is the egg cell, just visible to the naked eye.', 'Your body makes about 3.8 million new cells every second.'],
    parts: ['liver', 'left-ventricle', 'quadriceps'],
    children: [], micro: 'human-cell',
  },
  skin: {
    title: 'Skin and body',
    text: 'Skin is the body’s largest organ: it keeps water in and germs out, senses touch, heat and pain, and helps control body temperature by sweating. Its outer layer is constantly renewed from below.',
    facts: ['An adult’s skin covers about 2 m² and weighs about 4 kg.', 'You shed tens of thousands of dead skin cells every minute.', 'Skin color mostly comes from the pigment melanin.'],
    parts: SKIN_IDS.slice(),
    children: [], micro: null,
  },
};

// ---------------------------------------------------------------- deeper topics
const T = (title, text, facts, parts, children = [], micro = null) => ({ title, text, facts, parts, children, micro });
Object.assign(topics, {
  // ---- skeletal
  skull: T('Skull',
    'The skull is made of 22 bones. Eight interlocking cranial bones form a protective case around the brain, and 14 facial bones shape the face and hold the teeth. The mandible (lower jaw) is the only skull bone that can move.',
    ['The cranial bones are joined by wiggly seams called sutures.', 'A baby’s skull has soft gaps (fontanelles) that close by about age two.', 'The hyoid bone in the neck is the only bone not jointed to any other bone.'],
    ['skull', 'facial-bones', 'mandible', 'teeth']),
  spine: T('Spine',
    'The vertebral column is a stack of 33 vertebrae: 7 cervical (neck), 12 thoracic (chest), 5 lumbar (lower back), plus the fused sacrum and coccyx. Cartilage discs between the vertebrae absorb shocks, and the column’s gentle S-curve acts like a spring. A canal through the vertebrae protects the spinal cord.',
    ['Almost all mammals, including giraffes, have exactly 7 neck vertebrae.', 'The lumbar vertebrae are the biggest because they carry the most weight.', 'You are about 1 cm taller in the morning, because your discs re-expand overnight.'],
    ids(VERT_IDS, DISC_IDS, ['spinous-processes', 'sacrum', 'coccyx'])),
  ribcage: T('Rib cage',
    'Twelve pairs of ribs curve from the thoracic vertebrae around the chest. The top seven pairs attach to the sternum by cartilage (true ribs), pairs 8–10 join the cartilage above them (false ribs), and pairs 11–12 end freely (floating ribs). The flexible cage protects the heart and lungs and moves with every breath.',
    ['Men and women have the same number of ribs: 24.', 'Costal cartilage lets the rib cage spring outward when you breathe in.', 'About 1 in 200 people has an extra “cervical rib” in the neck.'],
    ids(RIB_IDS, ['sternum', 'costal-cartilage'])),
  'long-bones': T('Long bones',
    'Long bones such as the femur, humerus and tibia are longer than they are wide and work as levers. Each has a hollow shaft of hard compact bone filled with yellow marrow, and spongy bone with red marrow at the ends. Growth plates near the ends let children’s bones lengthen.',
    ['Growth plates close in the late teens, which is when you stop growing taller.', 'Long-bone shafts are hollow tubes — strong but light, like bicycle frames.'],
    ['femur', 'humerus', 'radius', 'ulna', 'tibia', 'fibula'], ['femur-topic', 'arm-bones', 'bone-tissue']),
  'femur-topic': T('Femur',
    'The femur (thigh bone) is the longest and strongest bone in the body, about a quarter of your height. Its ball-shaped head fits into the hip socket and its lower end forms the knee with the tibia, protected in front by the patella (kneecap).',
    ['A femur can support around 30 times your body weight.', 'The patella is a sesamoid bone: it grows inside a tendon.'],
    ['femur', 'femoral-head', 'femoral-condyles', 'patella', 'tibial-plateau']),
  'arm-bones': T('Arm bones',
    'The upper arm has one bone, the humerus; the forearm has two, the radius (thumb side) and the ulna (little-finger side). The radius can roll around the ulna, which lets you turn your palm up and down. The shoulder is a ball-and-socket joint — the most mobile joint in the body.',
    ['The “funny bone” is actually the ulnar nerve passing behind the elbow.', 'Each hand has 27 bones.'],
    ['humerus', 'humeral-head', 'radius', 'ulna', 'scapula', 'clavicle', ...HAND]),
  pelvis: T('Pelvis',
    'The pelvis is a ring of bone formed by the two hip bones (each made of the ilium, ischium and pubis fused together) and the sacrum. It carries the weight of the upper body to the legs and supports the organs of the lower abdomen. The ball of each femur sits in a deep socket of the hip bone.',
    ['The female pelvis is typically wider and rounder, an adaptation for childbirth.', 'When you sit, your weight rests on the ischial tuberosities, or “sitting bones”.'],
    ['pelvic-ring', 'ilium', 'ischium', 'sacrum', 'coccyx', 'femoral-head']),
  'hands-feet': T('Hands and feet',
    'Hands and feet together contain 106 of the body’s 206 bones. Each hand has 8 carpals, 5 metacarpals and 14 phalanges; each foot has 7 tarsals, 5 metatarsals and 14 phalanges. The opposable thumb lets us grip precisely, while the arched foot acts as a shock-absorbing spring.',
    ['The calcaneus (heel bone) is the largest bone in the foot.', 'The thumb has two phalanges; every other finger has three.'],
    ids(HAND, FOOT)),
  'bone-tissue': T('Bone tissue',
    'Bone is a living composite: collagen fibres give it flexibility and calcium phosphate crystals (hydroxyapatite) give it hardness. Compact bone forms the dense outer layer, while spongy bone inside is a light lattice of struts. Osteoblasts build new bone, osteoclasts break old bone down, and osteocytes maintain it.',
    ['Weight for weight, bone is stronger than steel in compression.', 'About 99% of the body’s calcium is stored in bones and teeth.', 'Exercise makes bones denser; astronauts lose bone mass in weightlessness.'],
    ['femur', 'humerus', 'tibia'], ['osteon']),
  osteon: T('Osteon',
    'Compact bone is built from osteons (Haversian systems): cylinders about 0.2 mm wide made of concentric rings of mineralised matrix called lamellae. A central canal carries blood vessels and nerves. Bone cells (osteocytes) live in tiny spaces between the rings and pass nutrients to each other through hair-thin channels called canaliculi.',
    ['Osteons run lengthwise along long bones, lining up with the forces the bone carries.', 'Volkmann’s canals connect neighbouring central canals sideways.', 'Osteocytes can live for decades inside the mineral.'],
    ['femur', 'tibia', 'humerus'], [], 'human-osteon'),
  joints: T('Joints',
    'Joints are where bones meet. Synovial joints such as the knee, hip and shoulder are lined with smooth cartilage and lubricated by synovial fluid, and held together by ligaments. Hinge joints (knee, elbow) bend in one plane; ball-and-socket joints (hip, shoulder) rotate in all directions.',
    ['The knee is the largest joint in the body.', 'Cartilage has no blood vessels, so it heals very slowly.'],
    ['femoral-condyles', 'tibial-plateau', 'patella', 'femoral-head', 'humeral-head', 'pelvic-ring']),

  // ---- circulatory
  heart: T('Heart',
    'The heart is a muscular pump about the size of a fist, sitting in the middle of the chest and tilted to the left. It is really two pumps side by side: the right side sends blood to the lungs and the left side sends it to the rest of the body. Coronary arteries on its surface supply the heart muscle itself.',
    ['It beats about 100,000 times a day and around 3 billion times in a lifetime.', 'Its own pacemaker, the sinoatrial node, starts every beat without input from the brain.', 'A heart attack happens when a coronary artery is blocked.'],
    ids(HEART, VALVES, ['coronary-left', 'coronary-right']), ['heart-chambers', 'heart-valves', 'heartbeat']),
  'heart-chambers': T('Four chambers',
    'The heart has two upper chambers, the atria, that receive blood, and two lower chambers, the ventricles, that pump it out. The right atrium collects oxygen-poor blood from the body; the right ventricle pumps it to the lungs. The left atrium receives oxygen-rich blood from the lungs and the left ventricle pumps it to the whole body.',
    ['The left ventricle wall is about three times thicker than the right, because it pumps blood around the entire body.', 'A wall called the septum keeps oxygen-rich and oxygen-poor blood apart.'],
    HEART.slice()),
  'heart-valves': T('Heart valves',
    'Four one-way valves keep blood flowing in the right direction. The tricuspid and mitral valves sit between the atria and ventricles; the pulmonary and aortic valves guard the exits to the arteries. The “lub-dub” sound of a heartbeat is the noise of these valves snapping shut.',
    ['“Lub” is the tricuspid and mitral valves closing; “dub” is the aortic and pulmonary valves closing.', 'Valve flaps are held by tendon-like cords so they cannot flip inside out.'],
    VALVES.slice()),
  heartbeat: T('Heartbeat',
    'Each beat starts as an electrical impulse from the sinoatrial node in the right atrium. The atria contract first, pushing blood into the ventricles; a brief delay at the atrioventricular node lets them fill before the ventricles contract. The relaxing phase is called diastole and the pumping phase systole.',
    ['A resting adult heart rate is typically 60–100 beats per minute.', 'An ECG records the heart’s electrical activity through the skin.'],
    ids(HEART, ['coronary-left', 'coronary-right'])),
  'blood-vessels': T('Blood vessels',
    'Blood travels in three kinds of vessel. Arteries carry blood away from the heart under high pressure, veins bring it back, and microscopic capillaries connect the two inside every tissue. Only in the capillaries is the wall thin enough for exchange with the cells.',
    ['The aorta is about 2.5 cm wide; a capillary is narrower than a hair — about 5–10 µm.', 'About 70% of your blood is in the veins at any moment.'],
    ids(ARTERIES, VEINS), ['arteries', 'veins', 'capillaries']),
  arteries: T('Arteries',
    'Arteries have thick, elastic, muscular walls that stretch with each heartbeat and recoil to keep blood moving — the pulse you can feel at your wrist or neck. They branch from the aorta into ever-smaller arteries and arterioles. Almost all carry oxygen-rich blood; the pulmonary arteries are the exception.',
    ['The aorta is the largest artery in the body.', 'Blood pressure is measured in arteries: about 120/80 mmHg is typical.'],
    ARTERIES.slice()),
  veins: T('Veins',
    'Veins carry blood back to the heart at low pressure, so their walls are thinner and they contain one-way valves to stop blood flowing backwards. In the legs, squeezing muscles push venous blood upward. The superior and inferior venae cavae empty into the right atrium.',
    ['Veins look blue through skin, but venous blood is actually dark red.', 'The hepatic portal vein carries nutrient-rich blood from the gut to the liver first.'],
    VEINS.slice()),
  capillaries: T('Capillaries',
    'Capillaries are the smallest blood vessels, with walls just one cell thick. Red blood cells squeeze through them in single file. Oxygen, glucose and other nutrients diffuse out to the tissues while carbon dioxide and wastes diffuse in.',
    ['There are about 10 billion capillaries in the body.', 'No cell is more than about 0.1 mm from a capillary.'],
    ['subclavian-artery', 'femoral-artery', 'femoral-vein', 'subclavian-vein'], [], 'human-capillary'),
  blood: T('Blood',
    'Blood is a liquid tissue. About 55% of it is plasma — water carrying salts, proteins, nutrients, hormones and wastes. The rest is cells: red blood cells, white blood cells and cell fragments called platelets, all made in the red bone marrow.',
    ['Blood makes up about 7–8% of body weight.', 'Bone marrow makes about 2 million red blood cells every second.'],
    ids(HEART, ['aorta', 'inferior-vena-cava', 'spleen']), ['red-blood-cells', 'white-blood-cells', 'platelets', 'plasma', 'spleen-topic']),
  'red-blood-cells': T('Red blood cells',
    'Red blood cells (erythrocytes) are flexible biconcave discs about 7–8 µm across, packed with the protein haemoglobin, which binds oxygen and makes blood red. They lose their nucleus as they mature, leaving more room for haemoglobin, and the disc shape gives a large surface for gas exchange.',
    ['Each red blood cell holds about 270 million haemoglobin molecules.', 'A red blood cell lives about 120 days and then is recycled, mostly in the spleen and liver.', 'Iron in haemoglobin is what actually binds the oxygen.'],
    ['aorta', 'carotid-artery', 'femoral-artery'], [], 'human-red-blood-cells'),
  'white-blood-cells': T('White blood cells',
    'White blood cells (leukocytes) defend the body against infection. Neutrophils and macrophages swallow bacteria, lymphocytes make antibodies and kill infected cells, and others fight parasites or trigger inflammation. They can squeeze out of capillaries to reach infected tissue.',
    ['There is roughly 1 white blood cell for every 600–700 red blood cells.', 'Neutrophils are the most common type and live only a day or two.'],
    ['spleen', 'aorta']),
  platelets: T('Platelets',
    'Platelets are tiny cell fragments that seal damaged blood vessels. At a wound they become sticky, clump into a plug and trigger a chain of clotting proteins that weave a mesh of fibrin to form a clot.',
    ['A microlitre of blood holds about 150,000–400,000 platelets.', 'Platelets live only about 7–10 days.'],
    ['aorta', 'femoral-artery']),
  plasma: T('Plasma',
    'Plasma is the straw-coloured liquid part of blood, about 92% water. It carries dissolved glucose, amino acids, salts, hormones, antibodies and clotting proteins, plus carbon dioxide (mostly as bicarbonate) and urea on their way to be removed.',
    ['Plasma makes up about 55% of blood volume.', 'Most carbon dioxide travels in plasma as bicarbonate ions.'],
    ['aorta', 'inferior-vena-cava', 'hepatic-portal-vein']),
  'spleen-topic': T('Spleen',
    'The spleen, tucked under the left ribs, filters the blood. It removes old and damaged red blood cells, recycles their iron, and stores white blood cells and platelets. It is also part of the immune system, helping fight blood-borne infections.',
    ['The spleen is about the size of a fist.', 'People can live without a spleen, but are more prone to some infections.'],
    ['spleen']),
  'double-circulation': T('Double circulation',
    'Blood flows in two loops, both driven by the heart. In the pulmonary circuit, the right ventricle sends oxygen-poor blood to the lungs, which return it oxygen-rich to the left atrium. In the systemic circuit, the left ventricle pumps it to the body, and it returns oxygen-poor to the right atrium. Keeping the loops separate lets the body receive blood at high pressure.',
    ['A full lap of both circuits takes about a minute at rest.', 'Fish have a single circulation: their blood goes through the heart only once per lap.'],
    ids(HEART, ['pulmonary-trunk', 'left-pulmonary-artery', 'right-pulmonary-artery', 'pulmonary-veins', 'aorta', 'superior-vena-cava', 'inferior-vena-cava']),
    ['pulmonary-circuit', 'systemic-circuit']),
  'pulmonary-circuit': T('Pulmonary circuit',
    'The pulmonary circuit is the short loop between the heart and the lungs. The pulmonary arteries carry oxygen-poor blood from the right ventricle to the lungs — the only arteries with oxygen-poor blood — and the pulmonary veins bring oxygen-rich blood back to the left atrium.',
    ['Blood pressure in the pulmonary circuit is several times lower than in the systemic circuit.', 'All of your blood passes through the lungs about once a minute at rest.'],
    ['right-ventricle', 'pulmonary-trunk', 'left-pulmonary-artery', 'right-pulmonary-artery', 'pulmonary-veins', 'left-atrium', ...LUNGS]),
  'systemic-circuit': T('Systemic circuit',
    'The systemic circuit delivers oxygen-rich blood from the left ventricle through the aorta and its branches to every organ, from the brain to the toes. After passing through the capillaries, oxygen-poor blood returns through veins to the venae cavae and the right atrium.',
    ['The brain receives about 15% of the heart’s output.', 'Blood leaves the left ventricle at about 1 m/s.'],
    ids(['left-ventricle', 'right-atrium'], ARTERIES, VEINS)),

  // ---- respiratory
  airways: T('Airways',
    'Air enters through the nose or mouth, where it is warmed, moistened and filtered. It passes the pharynx and the larynx (voice box) into the trachea, which splits into two main bronchi, one for each lung. The airways keep branching about 23 times, like an upside-down tree.',
    ['Rings of cartilage keep the trachea from collapsing.', 'The epiglottis flap covers the larynx when you swallow so food goes down the esophagus.', 'Tiny hairs (cilia) sweep trapped dust and mucus up and out of the airways.'],
    ids(['nasal-cavity', 'pharynx', 'larynx', 'trachea'], BRONCHI), ['trachea-topic', 'bronchi']),
  'trachea-topic': T('Trachea and larynx',
    'The larynx sits at the top of the trachea and contains the vocal cords, which vibrate to make your voice. The trachea is a 10–12 cm tube held open by C-shaped rings of cartilage and lined with mucus and cilia that trap and remove particles.',
    ['The trachea is about 2 cm wide.', 'Men’s larynxes are usually larger, giving deeper voices and an “Adam’s apple”.'],
    ['larynx', 'trachea', 'pharynx']),
  bronchi: T('Bronchi',
    'The trachea divides into the left and right main bronchi. The right bronchus is wider, shorter and steeper, so inhaled objects more often lodge there. Each main bronchus splits into lobar bronchi — three on the right, two on the left — and then into smaller and smaller branches.',
    ['The branching point of the trachea is called the carina.', 'Bronchi are lined with smooth muscle that tightens during an asthma attack.'],
    BRONCHI.slice(), ['bronchioles']),
  bronchioles: T('Bronchioles',
    'Bronchioles are airways narrower than about 1 mm. They have no cartilage, only smooth muscle that can widen or narrow them to control airflow. The smallest, the terminal and respiratory bronchioles, lead into alveolar ducts lined with air sacs.',
    ['Each lung contains roughly 30,000 terminal bronchioles.', 'Asthma inhalers relax the smooth muscle around the bronchioles.'],
    ids(LOBAR.map((l) => l[0]), LUNGS), ['alveoli']),
  alveoli: T('Alveoli',
    'Alveoli are tiny, grape-like air sacs at the ends of the airways, each about 0.2 mm across and wrapped in a net of capillaries. Their walls and the capillary walls are each just one cell thick, so oxygen diffuses from the air into the blood and carbon dioxide diffuses out in under a second.',
    ['The lungs contain about 480 million alveoli.', 'Their total surface area is about 70 m², roughly half a tennis court.', 'A thin film of surfactant stops the alveoli from collapsing.'],
    LUNGS.slice(), ['gas-exchange'], 'human-alveoli'),
  'gas-exchange': T('Gas exchange',
    'Gases move by diffusion, from high to low concentration. Air in the alveoli is rich in oxygen, while blood arriving from the body is oxygen-poor, so oxygen crosses into the blood and binds to haemoglobin. Carbon dioxide is more concentrated in the blood, so it moves the other way and is breathed out.',
    ['The barrier between air and blood is only about 0.5 µm thick.', 'Breathed-out air still contains about 16% oxygen, compared with 21% in fresh air.'],
    ids(LUNGS, ['left-pulmonary-artery', 'right-pulmonary-artery', 'pulmonary-veins']), [], 'human-alveoli'),
  lungs: T('Lungs',
    'The two lungs fill most of the chest and surround the heart. The right lung has three lobes and the left only two, with a notch for the heart. They are spongy and light because they are mostly air, and are wrapped in a slippery double membrane called the pleura.',
    ['The left lung is about 10% smaller than the right, making room for the heart.', 'Total lung capacity is about 6 litres in an adult.'],
    LUNGS.slice()),
  breathing: T('Diaphragm and breathing',
    'Breathing in is active: the dome-shaped diaphragm contracts and flattens while the intercostal muscles lift the ribs, enlarging the chest so air rushes in. Breathing out at rest is passive: the muscles relax and the elastic lungs recoil. The brainstem sets the rhythm, mainly by sensing carbon dioxide levels in the blood.',
    ['A hiccup is a sudden involuntary spasm of the diaphragm.', 'It is rising CO₂, not falling oxygen, that makes you feel the urge to breathe.'],
    ['diaphragm', ...RIB_IDS, 'brainstem', ...LUNGS]),

  // ---- digestive
  'mouth-teeth': T('Mouth and teeth',
    'Digestion begins in the mouth. Teeth cut and grind food — incisors bite, canines tear, premolars and molars crush. Saliva moistens food and contains the enzyme amylase, which starts breaking starch into sugar, and the tongue shapes the food into a ball (bolus) for swallowing.',
    ['Adults have 32 teeth; children have 20 milk teeth.', 'Tooth enamel is the hardest substance in the body.', 'You make about 1–1.5 litres of saliva a day.'],
    ['mouth', 'teeth', 'tongue', 'salivary-gland', 'mandible']),
  esophagus: T('Esophagus and peristalsis',
    'The esophagus is a muscular tube about 25 cm long that carries food from the throat to the stomach. It moves food by peristalsis: waves of muscle contraction squeeze the bolus along, so swallowing works even upside down. A ring of muscle at the bottom stops stomach acid from coming back up.',
    ['Food takes only about 5–8 seconds to travel down the esophagus.', 'Heartburn happens when stomach acid leaks back into the esophagus.'],
    ['esophagus', 'pharynx']),
  stomach: T('Stomach',
    'The stomach is a stretchy muscular bag that stores food and churns it with gastric juice. Its lining secretes hydrochloric acid, which kills germs, and the enzyme pepsin, which starts digesting proteins. After a few hours the food has become a soupy liquid called chyme, released bit by bit into the small intestine.',
    ['Stomach acid has a pH of about 1.5–3.5.', 'An adult stomach can stretch to hold about 1–1.5 litres.', 'A layer of mucus protects the stomach from digesting itself.'],
    ['stomach', 'duodenum'], ['gastric-pits']),
  'gastric-pits': T('Gastric pits',
    'The stomach lining is dotted with millions of tiny gastric pits leading into gastric glands. Mucous cells line the pits and make protective mucus; deeper down, parietal cells pump out hydrochloric acid and chief cells release pepsinogen, which acid turns into the active enzyme pepsin.',
    ['There are about 3.5 million gastric pits in the stomach lining.', 'Parietal cells pump out acid with over a million times more H⁺ ions than blood.'],
    ['stomach'], [], 'human-gastric-pits'),
  liver: T('Liver',
    'The liver is the largest internal organ and the body’s chemical factory. It makes bile to help digest fats, stores glucose as glycogen, builds blood proteins, and breaks down toxins, alcohol and old red blood cells. Nutrient-rich blood from the gut reaches it first through the hepatic portal vein.',
    ['The liver performs more than 500 different jobs.', 'It can regrow to full size even after most of it is removed.', 'It weighs about 1.5 kg.'],
    ['liver', 'hepatic-portal-vein', 'gallbladder', 'bile-duct'], ['gallbladder-topic']),
  'gallbladder-topic': T('Gallbladder and bile',
    'The gallbladder is a small pouch under the liver that stores and concentrates bile. When a fatty meal arrives in the duodenum, it squeezes bile down the bile duct. Bile salts break fat into tiny droplets (emulsification) so enzymes can digest it faster.',
    ['Bile is green-yellow; its pigments come from recycled haemoglobin.', 'Gallstones form when substances in bile crystallise.'],
    ['gallbladder', 'bile-duct', 'liver', 'duodenum']),
  pancreas: T('Pancreas',
    'The pancreas lies behind the stomach and has two jobs. It sends digestive juice rich in enzymes (amylase, lipase and proteases) and alkaline bicarbonate into the duodenum, and its islets of Langerhans release the hormones insulin and glucagon to control blood sugar.',
    ['The pancreas makes about 1.5 litres of digestive juice a day.', 'Type 1 diabetes happens when the cells that make insulin are destroyed.'],
    ['pancreas', 'duodenum']),
  'small-intestine': T('Small intestine',
    'The small intestine is a coiled tube about 6 metres long — the duodenum, jejunum and ileum. Enzymes from the pancreas and the intestinal wall finish digesting food into sugars, amino acids, fatty acids and glycerol, and almost all nutrients are absorbed here into the blood and lymph.',
    ['It is called “small” because it is narrow (about 2.5 cm), not short.', 'Food spends about 3–5 hours in the small intestine.'],
    ['small-intestine', 'duodenum'], ['villi']),
  villi: T('Villi',
    'The inner wall of the small intestine is covered in millions of finger-like villi, each about 0.5–1 mm tall, which hugely increase the surface for absorption. Inside each villus is a network of capillaries that absorbs sugars and amino acids, and a central lymph vessel, the lacteal, that absorbs fats.',
    ['Each square millimetre of lining holds about 10–40 villi.', 'Absorbed sugars and amino acids go straight to the liver through the hepatic portal vein.', 'The cells covering the villi are replaced every 3–5 days.'],
    ['small-intestine'], ['microvilli'], 'human-villi'),
  microvilli: T('Microvilli',
    'Each cell on the surface of a villus — an enterocyte — has thousands of microscopic projections called microvilli on its top surface, forming the “brush border”. Each microvillus is about 1 µm tall and stiffened by a core of actin filaments. Digestive enzymes sit in the brush-border membrane, and transport proteins pull nutrients into the cell.',
    ['A single enterocyte can have around 3,000 microvilli.', 'Folds, villi and microvilli together give the gut lining an absorbing area of about 30 m².', 'Lactase, the enzyme that digests milk sugar, is a brush-border enzyme.'],
    ['small-intestine'], [], 'human-microvilli'),
  'large-intestine': T('Large intestine',
    'The large intestine (colon) is about 1.5 metres long and frames the small intestine. It absorbs water and salts from the leftover material, turning it into solid faeces, which are stored in the rectum. Trillions of bacteria living here ferment fibre and make vitamins such as vitamin K.',
    ['Food residue spends 12–48 hours or more in the large intestine.', 'Gut bacteria make up roughly half the mass of faeces.'],
    ['large-intestine', 'cecum', 'appendix', 'rectum'], ['appendix-topic', 'gut-microbiome']),
  'appendix-topic': T('Appendix',
    'The appendix is a narrow finger-shaped pouch, about 8–10 cm long, hanging from the cecum where the small and large intestines meet. It contains lymphoid tissue and may act as a safe house for helpful gut bacteria. Appendicitis is a painful, sometimes dangerous inflammation of the appendix.',
    ['The appendix sits in the lower right of the abdomen.', 'Removing the appendix causes no obvious problems.'],
    ['appendix', 'cecum']),
  'gut-microbiome': T('Gut microbiome',
    'The colon is home to tens of trillions of microbes from hundreds of species. They break down fibre we cannot digest into short-chain fatty acids that feed the colon wall, make some vitamins, train the immune system and crowd out harmful germs.',
    ['Your gut bacteria weigh about 0.2 kg.', 'Diet can change the mix of gut microbes within days.'],
    ['large-intestine', 'cecum']),

  // ---- nervous
  brain: T('Brain',
    'The brain is the control centre of the body. It processes information from the senses, stores memories, produces thoughts and emotions, and sends commands to the muscles. Its three main parts are the cerebrum, the cerebellum and the brainstem.',
    ['An adult brain weighs about 1.3–1.4 kg.', 'The brain itself cannot feel pain — it has no pain receptors.', 'It is about 75% water.'],
    ids(LOBES, ['cerebellum', 'brainstem']), ['cerebrum', 'cerebellum-topic', 'brainstem-topic']),
  cerebrum: T('Cerebrum',
    'The cerebrum is the largest part of the brain, split into left and right hemispheres joined by the corpus callosum. Its wrinkled outer layer, the cerebral cortex, handles thinking, language, memory, voluntary movement and the senses. Each hemisphere controls the opposite side of the body.',
    ['The cortex is only 2–4 mm thick, but its folds give it the area of a large pillowcase.', 'The corpus callosum contains about 200 million nerve fibres.'],
    LOBES.slice(), ['frontal-lobe-topic', 'parietal-lobe-topic', 'temporal-lobe-topic', 'occipital-lobe-topic']),
  'frontal-lobe-topic': T('Frontal lobe',
    'The frontal lobe, behind the forehead, is involved in planning, decision-making, personality and self-control. Its motor cortex sends commands to voluntary muscles, and on the left side Broca’s area helps produce speech.',
    ['The frontal lobe is the last part of the brain to fully mature, in the mid-20s.', 'It is the largest of the four lobes.'],
    ['frontal-lobe']),
  'parietal-lobe-topic': T('Parietal lobe',
    'The parietal lobe, at the top and back of the head, processes touch, temperature and pain from the body in its somatosensory cortex. It also combines the senses to work out where your body is in space.',
    ['Body parts with many touch receptors, like lips and fingertips, get the largest areas of the somatosensory cortex.', 'Damage to the right parietal lobe can make people ignore the left side of the world.'],
    ['parietal-lobe']),
  'temporal-lobe-topic': T('Temporal lobe',
    'The temporal lobes, at the sides near the ears, process hearing and help recognise faces, objects and language — Wernicke’s area on the left helps understand speech. Deep inside, the hippocampus is vital for forming new memories.',
    ['The hippocampus is named after the Greek for “seahorse” because of its shape.', 'Sound signals from each ear reach the hearing cortex on both sides.'],
    ['temporal-lobe']),
  'occipital-lobe-topic': T('Occipital lobe',
    'The occipital lobe at the back of the head is the visual centre. It receives signals from the eyes and turns them into the images you see, detecting shape, colour and motion.',
    ['Each occipital lobe sees the opposite half of the visual field.', 'A blow to the back of the head can make you “see stars” by jolting the visual cortex.'],
    ['occipital-lobe', 'optic-nerve', 'eye']),
  'cerebellum-topic': T('Cerebellum',
    'The cerebellum (“little brain”) sits under the back of the cerebrum. It coordinates movement, balance and posture, and fine-tunes skills learned by practice, such as riding a bike or playing an instrument.',
    ['The cerebellum is about 10% of the brain’s volume but holds over half of its neurons.', 'Alcohol affects the cerebellum early, which is why drunk people lose balance.'],
    ['cerebellum']),
  'brainstem-topic': T('Brainstem',
    'The brainstem connects the brain to the spinal cord. It runs automatic life-support functions — breathing, heart rate, blood pressure, swallowing and sleep–wake cycles — and all signals between brain and body pass through it.',
    ['Ten of the twelve pairs of cranial nerves, including the vagus nerve, start in the brainstem.', 'Its three parts are the midbrain, the pons and the medulla oblongata.'],
    ['brainstem', 'vagus-nerve']),
  'spinal-cord': T('Spinal cord',
    'The spinal cord is a bundle of nerve tissue about 45 cm long running down the vertebral canal from the brainstem to the lower back. It relays messages between the brain and the body through 31 pairs of spinal nerves, and handles simple reflexes by itself.',
    ['The cord ends at about the first lumbar vertebra; below it, nerve roots form the “horse’s tail” (cauda equina).', 'It is about as thick as a finger.'],
    ['spinal-cord', 'cauda-equina', ...VERT_IDS], ['reflexes']),
  reflexes: T('Reflexes',
    'A reflex is a fast, automatic response that does not wait for the brain. In a reflex arc, a sensory neuron carries a signal into the spinal cord, a relay neuron passes it on, and a motor neuron sends it straight back out to a muscle — pulling your hand off a hot stove before you even feel the pain.',
    ['The knee-jerk reflex takes only about 50 milliseconds.', 'The brain is informed after the reflex has already happened.'],
    ['spinal-cord', 'sciatic-nerve', 'femoral-nerve', 'quadriceps']),
  nerves: T('Nerves',
    'Nerves are cable-like bundles of nerve fibres (axons) wrapped in connective tissue. Sensory fibres carry information to the brain and spinal cord; motor fibres carry commands to muscles and glands. The autonomic nerves, such as the vagus nerve, control organs automatically.',
    ['The sciatic nerve is the longest and thickest nerve in the body — about as wide as a thumb at its start.', 'There are 12 pairs of cranial nerves and 31 pairs of spinal nerves.'],
    NERVES.slice(), ['neuron', 'autonomic']),
  neuron: T('Neuron',
    'A neuron is a cell specialised to carry electrical signals. Branching dendrites collect signals, the cell body holds the nucleus, and a long axon carries impulses away. Many axons are wrapped in a fatty myelin sheath with small gaps, the nodes of Ranvier, so the impulse jumps from node to node much faster.',
    ['Some axons, from the spine to the toes, are about 1 m long.', 'Myelinated axons conduct signals up to about 100 times faster than unmyelinated ones.', 'In the body’s nerves, myelin is made by Schwann cells.'],
    ['median-nerve', 'sciatic-nerve', 'spinal-cord'], ['synapse'], 'human-neuron'),
  synapse: T('Synapse',
    'A synapse is the junction where one neuron passes its signal to the next cell. When an impulse reaches the axon terminal, vesicles release chemical messengers (neurotransmitters) into a tiny gap, the synaptic cleft. They bind to receptors on the next cell and trigger or block a new signal.',
    ['The synaptic cleft is only about 20 nanometres wide.', 'The brain has an estimated 100 trillion synapses.', 'Many drugs work by changing how neurotransmitters act at synapses.'],
    ['median-nerve', 'radial-nerve'], [], 'human-neuron'),
  autonomic: T('Autonomic nervous system',
    'The autonomic nervous system controls the organs without conscious thought. The sympathetic division prepares the body for action (“fight or flight”) — faster heart, wider airways, slower digestion — while the parasympathetic division, carried largely by the vagus nerve, calms the body (“rest and digest”).',
    ['The vagus nerve wanders from the brainstem all the way to the abdomen; “vagus” means “wandering”.', 'Adrenaline from the adrenal glands boosts the fight-or-flight response.'],
    ['vagus-nerve', 'brainstem', ...HEART, 'stomach']),
  eyes: T('Eyes',
    'The eyes focus light with the cornea and lens onto the retina, a layer of light-sensitive cells at the back of the eye. Rods work in dim light and cones detect colour. The optic nerves carry the signals to the brain, and the two nerves partly cross so each side of the brain gets input from both eyes.',
    ['Each retina has about 120 million rods and 6 million cones.', 'The image on the retina is upside down; the brain flips it.'],
    ['eye', 'optic-nerve', 'occipital-lobe']),

  // ---- muscular
  'muscle-types': T('Three muscle types',
    'The body has three kinds of muscle. Skeletal muscle moves the bones and is under voluntary control; it looks striped (striated) under a microscope. Cardiac muscle, found only in the heart, is also striated but contracts automatically. Smooth muscle lines hollow organs such as the gut, blood vessels and bladder and works without conscious control.',
    ['Cardiac muscle never tires the way skeletal muscle does.', 'Smooth muscle moves food along the gut by peristalsis.'],
    ['quadriceps', 'biceps', 'left-ventricle', 'right-ventricle', 'stomach', 'small-intestine']),
  'skeletal-muscle': T('Skeletal muscle',
    'A skeletal muscle is a bundle of bundles: the muscle is made of fascicles, each fascicle of long muscle fibres, each fibre packed with myofibrils. Tendons attach the muscle to bone, so when the fibres shorten they pull the bone and move a joint.',
    ['The smallest skeletal muscle, the stapedius in the ear, is about 1 mm long.', 'The Achilles tendon is the strongest tendon in the body.'],
    MUSCLES.slice(), ['muscle-fiber']),
  'muscle-fiber': T('Muscle fibre',
    'A muscle fibre is a single huge cell, up to several centimetres long, with many nuclei along its edge. It is filled with myofibrils — chains of repeating contractile units called sarcomeres — and with mitochondria that supply energy. When a nerve signal arrives, calcium is released inside the fibre and the myofibrils contract.',
    ['One muscle fibre can contain hundreds to thousands of myofibrils.', 'A motor neuron and all the fibres it controls are called a motor unit.'],
    ['quadriceps', 'biceps'], ['sarcomere'], 'human-muscle-fiber'),
  sarcomere: T('Sarcomere',
    'The sarcomere is the basic unit of contraction, about 2–3 µm long, bounded by Z-discs. Thick myosin filaments sit in the middle and thin actin filaments reach in from each Z-disc. Using energy from ATP, myosin heads grab actin and pull it inward — the sliding filament mechanism — so the sarcomere shortens while the filaments themselves stay the same length.',
    ['The alternating thick and thin filament zones make the stripes seen in skeletal muscle.', 'Each myosin head can pull about 5–10 nm per stroke.', 'Rigor mortis happens because, without ATP, myosin cannot let go of actin.'],
    ['quadriceps', 'biceps'], [], 'human-muscle-fiber'),
  'muscle-pairs': T('Muscles work in pairs',
    'Because muscles can only pull, they are arranged in antagonistic pairs. To bend the elbow the biceps contracts while the triceps relaxes; to straighten it, the triceps contracts and the biceps relaxes. The quadriceps and hamstrings do the same for the knee.',
    ['Opposing muscles also hold joints steady: both partners tense slightly to keep you upright.', 'Muscles that bend a joint are called flexors; those that straighten it are extensors.'],
    ['biceps', 'triceps', 'quadriceps', 'hamstrings', 'humerus', 'femur']),

  // ---- urinary
  kidneys: T('Kidneys',
    'The two bean-shaped kidneys sit against the back wall of the abdomen, partly protected by the lowest ribs. Each receives blood through a renal artery, filters it in about a million nephrons, and sends clean blood back through the renal vein. They also control blood pressure and make a hormone that boosts red blood cell production.',
    ['The kidneys receive about 20% of the heart’s output.', 'Each kidney is about 11 cm long — roughly the size of a fist.', 'The adrenal glands on top of the kidneys make adrenaline.'],
    ['kidney', 'renal-artery', 'renal-vein', 'adrenal-gland'], ['nephron']),
  nephron: T('Nephron',
    'The nephron is the kidney’s filtering unit. In the glomerulus, a knot of capillaries, blood pressure pushes water and small molecules into Bowman’s capsule. As this filtrate flows through the tubules and the loop of Henle, useful substances such as glucose, salts and most of the water are reabsorbed into the blood, leaving urea and excess salts to become urine in the collecting duct.',
    ['Each kidney has about 1 million nephrons.', 'About 99% of the filtered water is reabsorbed.', 'The hormone ADH controls how much water the collecting ducts take back.'],
    ['kidney'], [], 'human-nephron'),
  'bladder-topic': T('Ureters and bladder',
    'Urine trickles from each kidney down a ureter, pushed by peristalsis, into the bladder — a stretchy muscular bag in the pelvis. Stretch sensors signal when it is filling, and urine leaves through the urethra when the sphincter muscles relax.',
    ['An adult bladder comfortably holds about 300–500 ml.', 'Ureters are about 25–30 cm long.'],
    ['ureter', 'bladder', 'urethra']),

  // ---- cells
  mitochondrion: T('Mitochondrion',
    'Mitochondria are the cell’s power stations. In aerobic respiration they use oxygen to break down sugars and fats, storing the energy in ATP. Their inner membrane is folded into cristae, which hold the ATP synthase enzymes, and they carry their own small circle of DNA — a clue that they descend from bacteria engulfed long ago.',
    ['A heart or liver cell can contain thousands of mitochondria.', 'You inherit your mitochondrial DNA only from your mother.', 'Your body recycles roughly its own weight in ATP every day.'],
    ['left-ventricle', 'quadriceps', 'liver'], [], 'human-mitochondrion'),
  nucleus: T('Nucleus and DNA',
    'The nucleus holds the cell’s DNA, packed into 46 chromosomes. Genes in the DNA are copied into messenger RNA, which leaves through pores in the double nuclear membrane to guide the building of proteins. The nucleolus inside makes ribosomes.',
    ['Stretched out, the DNA in one cell would be about 2 metres long.', 'Humans have roughly 20,000 protein-coding genes.'],
    ['liver', 'quadriceps'], [], 'human-cell'),
  'er-golgi': T('ER and Golgi apparatus',
    'The rough endoplasmic reticulum is a folded membrane studded with ribosomes that build proteins. The proteins move in small vesicles to the Golgi apparatus, a stack of flattened sacs that modifies, sorts and packages them, then ships them to where they are needed or out of the cell.',
    ['Smooth ER, without ribosomes, makes lipids and detoxifies drugs, especially in liver cells.', 'Pancreas cells have lots of rough ER because they export digestive enzymes.'],
    ['pancreas', 'liver'], [], 'human-cell'),
  'cell-membrane': T('Cell membrane',
    'The cell membrane is a thin double layer of phospholipids, about 7–10 nm thick, with proteins floating in it. It controls what enters and leaves the cell: small molecules like oxygen slip through, while ions, sugars and larger molecules need special channel and pump proteins.',
    ['The membrane is fluid — its molecules constantly drift sideways.', 'Cholesterol in the membrane keeps it from becoming too stiff or too floppy.'],
    ['small-intestine', 'kidney'], [], 'human-cell'),
  'cell-types': T('Cell types',
    'Cells specialise for their jobs. Neurons have long axons for signalling, muscle fibres are packed with contractile proteins, red blood cells lose their nucleus to carry more oxygen, and intestinal cells grow microvilli to absorb food. All come from one fertilised egg, with the same DNA but different genes switched on.',
    ['There are around 200 major cell types in the human body.', 'Stem cells can divide to make new specialised cells.'],
    ['median-nerve', 'quadriceps', 'small-intestine', 'aorta']),
});
topics.skeleton.children = ['skull', 'spine', 'ribcage', 'long-bones', 'pelvis', 'hands-feet', 'joints'];
topics.circulatory.children = ['heart', 'blood-vessels', 'blood', 'double-circulation'];
topics.respiratory.children = ['airways', 'lungs', 'breathing'];
topics.digestive.children = ['mouth-teeth', 'esophagus', 'stomach', 'liver', 'pancreas', 'small-intestine', 'large-intestine'];
topics.nervous.children = ['brain', 'spinal-cord', 'nerves', 'eyes'];
topics.muscular.children = ['muscle-types', 'skeletal-muscle', 'muscle-pairs'];
topics.urinary.children = ['kidneys', 'bladder-topic'];
topics.cells.children = ['mitochondrion', 'nucleus', 'er-golgi', 'cell-membrane', 'cell-types'];

export default {
  id: 'human',
  name: 'Human',
  latin: 'Homo sapiens',
  group: 'mammals',
  blurb: 'A bipedal primate with a big brain — explore every organ system down to single cells.',
  icon: '#e0b48a',
  model: { parts: P },
  systems: [
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Muscles', layers: ['muscular', 'skeleton'], topic: 'muscular' },
    { id: 'circulatory', name: 'Blood circulation', layers: ['circulatory'], topic: 'circulatory' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'respiratory' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestive' },
    { id: 'nervous', name: 'Nervous system', layers: ['nervous'], topic: 'nervous' },
    { id: 'urinary', name: 'Urinary system', layers: ['urinary'], topic: 'urinary' },
    { id: 'cells', name: 'Cells', layers: ['skin'], topic: 'cells' },
  ],
  topics,
  rootTopics: ['skeleton', 'circulatory', 'respiratory', 'digestive', 'nervous', 'muscular', 'urinary', 'cells', 'skin'],
};
