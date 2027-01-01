// Rotating atom model (owned by elements): simplified Bohr model or electron-cloud orbitals.
//   const v = createAtomViewer(parent, element, { locked: false, mode: 'bohr' });
//   v.setElement(element, { locked, orbital }); v.setMode('bohr' | 'cloud'); v.getMode();
//   v.setOrbital({ sub: 'all' | '3d', orb: null | index }); v.destroy();
// Light on integrated GPUs: one small renderer, low-poly spheres, 3 instanced draws,
// a few line loops, and one THREE.Points draw (<= ~21k points) for the cloud.
import * as THREE from 'three';
import { createAdaptive } from './quality.js';
import { electronConfig, ORBITAL_COLORS, orbitalOcc } from './periodicTable.js';
import { nextFrame, cancelFrame } from './frames.js';

const MAX_NUCLEONS = 90;     // visible spheres; the cluster keeps growing for heavy atoms
const MAX_ELECTRONS = 120;
const AUTO_SPIN = 0.12;      // rad/s, slow turntable

const COL = {
  proton: 0xff4d4d, neutron: 0x9aa3b5, electron: 0x8fdcff, glow: 0x2f9bff, ring: 0x4a86d0,
  lockNucA: 0x262c42, lockNucB: 0x30374f, lockElectron: 0x3a4566, lockRing: 0x2a3150,
};

// Shell tilts [x, y] in radians, so rings cross like the classic atom icon.
const TILTS = [[0.2, 0], [1.05, 0.5], [-0.95, 1.3], [0.55, 2.2], [-0.4, 2.9], [1.3, 0.25], [-1.25, 1.9], [0.8, 1.0]];

// Close-packed (fcc) lattice points sorted by distance from a slightly offset origin:
// taking the first n gives a natural ball-shaped cluster.
const PACK = (() => {
  const pts = [];
  const o = [0.11, 0.07, 0.05];
  const s = Math.SQRT1_2;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) {
    if ((i + j + k) & 1) continue;
    const p = [i * s, j * s, k * s];
    const d = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
    pts.push({ p, d });
  }
  pts.sort((a, b) => a.d - b.d);
  return pts.slice(0, MAX_NUCLEONS).map((x) => x.p);
})();

function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pure Bohr layout math (exported for tests). */
export function atomLayout(element) {
  if (!element) return { nucleons: [], radius: 0, shells: [], sphereR: 0 };
  const z = Math.max(1, element.z | 0);
  let n = element.neutrons;
  if (n == null) n = element.mass ? Math.max(0, Math.round(element.mass) - z) : z;
  const total = z + n;
  const visible = Math.min(total, MAX_NUCLEONS);
  const radius = Math.max(0.3, 0.32 * Math.cbrt(total));
  const chosen = PACK.slice(0, visible);
  const c = [0, 0, 0];
  chosen.forEach((p) => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; });
  c[0] /= visible; c[1] /= visible; c[2] /= visible;
  let maxD = 0;
  chosen.forEach((p) => { maxD = Math.max(maxD, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); });
  const scale = radius / (maxD + 0.5);
  const protons = Math.max(1, Math.min(visible, Math.round(visible * z / total)));
  const kinds = Array.from({ length: visible }, (_, i) => i < protons);
  const r = rng(z);
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const nucleons = chosen.map((p, i) => ({
    x: (p[0] - c[0]) * scale, y: (p[1] - c[1]) * scale, z: (p[2] - c[2]) * scale, proton: kinds[i],
  }));
  const shellArr = Array.isArray(element.shells) ? element.shells.filter((x) => x > 0) : [];
  const shells = shellArr.map((count, k) => ({
    // calm orbits: inner shell ~5 s per revolution, outer shells slower
    count, radius: radius + 0.6 + k * 0.55, speed: (Math.PI * 2) / (5 * Math.pow(k + 1, 0.9)), phase: k * 1.7,
  }));
  return { nucleons, radius, shells, sphereR: 0.5 * scale * 1.02, protons: z, neutrons: n };
}

// ---------------------------------------------------------------------------
// Electron cloud: points sampled from hydrogen-like |psi|^2 per occupied orbital.

// Real angular functions (unnormalized), in Hund's filling order per l.
const ANGULAR = [
  [() => 1],
  [(x, y, z) => z, (x) => x, (x, y) => y],                                  // pz px py
  [(x, y, z) => 3 * z * z - 1, (x, y, z) => x * z, (x, y, z) => y * z,      // dz2 dxz dyz
    (x, y) => x * y, (x, y) => x * x - y * y],                              // dxy dx2-y2
  [(x, y, z) => z * (5 * z * z - 3), (x, y, z) => x * (5 * z * z - 1), (x, y, z) => y * (5 * z * z - 1),
    (x, y, z) => x * y * z, (x, y, z) => z * (x * x - y * y), (x, y) => x * (x * x - 3 * y * y),
    (x, y) => y * (3 * x * x - y * y)],
];
// Max of f^2 over the unit sphere (numeric), for rejection sampling.
const ANG_MAX = ANGULAR.map((fs) => fs.map((f) => {
  let m = 0;
  const N = 4000, ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const z = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - z * z), a = i * ga;
    const v = f(r * Math.cos(a), r * Math.sin(a), z);
    m = Math.max(m, v * v);
  }
  return m * 1.03;
}));

const radialCache = new Map();
// Inverse-CDF table for P(r) = r^2 R_nl(r)^2 (hydrogen, Bohr radii).
function radialTable(n, l) {
  const key = n * 10 + l;
  if (radialCache.has(key)) return radialCache.get(key);
  const bins = 512, rmax = 3 * n * n + 6 * n, dr = rmax / bins;
  const k = n - l - 1, alpha = 2 * l + 1;
  const cdf = new Float64Array(bins);
  const sign = new Int8Array(bins);
  let acc = 0;
  for (let i = 0; i < bins; i++) {
    const r = (i + 0.5) * dr, x = (2 * r) / n;
    let L0 = 1, L1 = 1 + alpha - x, L = k === 0 ? L0 : L1;
    for (let j = 1; j < k; j++) { const L2 = ((2 * j + 1 + alpha - x) * L1 - (j + alpha) * L0) / (j + 1); L0 = L1; L1 = L2; L = L2; }
    const R = Math.pow(x, l) * Math.exp(-r / n) * L;
    acc += r * r * R * R;
    cdf[i] = acc;
    sign[i] = L < 0 ? -1 : 1;
  }
  for (let i = 0; i < bins; i++) cdf[i] /= acc;
  const t = { cdf, sign, dr, bins };
  radialCache.set(key, t);
  return t;
}
function sampleBin(t, rand) {
  const u = rand();
  let lo = 0, hi = t.bins - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (t.cdf[mid] < u) lo = mid + 1; else hi = mid; }
  return lo;
}

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [srgbToLinear(((n >> 16) & 255) / 255), srgbToLinear(((n >> 8) & 255) / 255), srgbToLinear((n & 255) / 255)];
}

/**
 * Pure: sample the electron cloud of an element (exported for tests).
 * sel: { sub: 'all' | '3d' (a subshell label), orb: null | orbital index within that subshell }.
 *  - 'all': every occupied orbital; valence bright, core faint (~6.5k points)
 *  - subshell: its occupied orbitals (~4–7k points)
 *  - single orbital: that orbital's shape, even if empty (~4k points)
 * Colors are RGBA (normal alpha blending, so dense areas never white out); the lighter /
 * darker shade of each type color marks the + / − phase of the wavefunction.
 * Returns { positions, colors (RGBA), count, radius } where radius is the display extent
 * (93rd percentile of the highlighted points) used to fit the camera.
 */
export function sampleCloud(element, { locked = false, sel = null } = {}) {
  const empty = { positions: new Float32Array(0), colors: new Float32Array(0), count: 0, radius: 1 };
  if (!element) return empty;
  const cfg = electronConfig(element);
  const sub = sel && sel.sub && sel.sub !== 'all' ? cfg.subshells.find((x) => x.label === sel.sub) : null;
  const orbitals = [];
  if (sub && sel.orb != null && sel.orb >= 0 && sel.orb < 2 * sub.l + 1) {
    orbitals.push({ n: sub.n, l: sub.l, i: sel.orb, emph: true, pts: 4000 });
  } else if (sub) {
    const occ = [];
    for (let i = 0; i < 2 * sub.l + 1; i++) if (orbitalOcc(sub.l, sub.count, i)) occ.push(i);
    const each = Math.round(Math.min(7000, Math.max(4000, 1500 * occ.length)) / occ.length);
    occ.forEach((i) => orbitals.push({ n: sub.n, l: sub.l, i, emph: true, pts: each }));
  } else {
    const maxN = Math.max(...cfg.subshells.map((x) => x.n));
    const hasOuterP = cfg.subshells.some((x) => x.n === maxN && x.l === 1);
    for (const s of cfg.subshells) {
      const m = 2 * s.l + 1;
      const full = s.count === 2 * m;
      // valence bright; filled f (and filled d under an outer p shell) stay faint
      const emph = s.valence && !(full && ((s.l === 3) || (s.l === 2 && hasOuterP)));
      for (let i = 0; i < m; i++) {
        const occ = orbitalOcc(s.l, s.count, i);
        if (occ) orbitals.push({ n: s.n, l: s.l, i, occ, emph });
      }
    }
    const wE = orbitals.filter((o) => o.emph).reduce((a, o) => a + o.occ, 0) || 1;
    const wI = orbitals.filter((o) => !o.emph).reduce((a, o) => a + o.occ, 0) || 1;
    // a spherical valence s cloud hides shaped lobes inside it: thin it when lobes exist
    const shapedValence = orbitals.some((o) => o.emph && o.l > 0);
    orbitals.forEach((o) => {
      o.pts = o.emph ? Math.min(2500, Math.round(5000 * o.occ / wE))
        : Math.max(20, Math.min(250, Math.round(1500 * o.occ / wI)));
      if (o.emph && o.l === 0 && shapedValence) o.pts = Math.round(o.pts * 0.4);
    });
  }
  const single = orbitals.length === 1;
  const total = orbitals.reduce((a, o) => a + o.pts, 0);
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 4);
  const rand = rng((element.z | 0) * 31 + 5 + (sub ? sub.n * 7 + sub.l : 0) + (sel?.orb ?? 0) * 3);
  const gray = hexRgb('#8d97c4');
  const radii = [];
  let p = 0;
  for (const o of orbitals) {
    const f = ANGULAR[o.l][o.i], M = ANG_MAX[o.l][o.i];
    const tab = radialTable(o.n, o.l);
    const scale = 0.5 / o.n;                          // display radius grows ~ n
    const base = locked ? gray : hexRgb(ORBITAL_COLORS['spdf'[o.l]]);
    const light = base.map((c) => c + (1 - c) * 0.45);
    const dark = base.map((c) => c * 0.5);
    const alpha = locked ? (o.emph ? 0.22 : 0.07) : (o.emph ? (single ? 0.55 : 0.42) : 0.12);
    for (let j = 0; j < o.pts; j++) {
      let x = 0, y = 0, z = 0, v = 1;
      for (let tries = 0; tries < 200; tries++) {
        z = 2 * rand() - 1;
        const a = rand() * Math.PI * 2, rr = Math.sqrt(1 - z * z);
        x = rr * Math.cos(a); y = rr * Math.sin(a);
        v = f(x, y, z);
        if (v * v >= rand() * M) break;
      }
      const bin = sampleBin(tab, rand);
      const r = (bin + rand()) * tab.dr * scale;
      // swap so "z" lobes point up (three.js y is up)
      positions[p * 3] = x * r; positions[p * 3 + 1] = z * r; positions[p * 3 + 2] = y * r;
      const c = (v * tab.sign[bin] >= 0) ? light : dark;
      colors[p * 4] = c[0]; colors[p * 4 + 1] = c[1]; colors[p * 4 + 2] = c[2];
      colors[p * 4 + 3] = alpha * (0.8 + rand() * 0.4);
      if (o.emph) radii.push(r);
      p++;
    }
  }
  radii.sort((a, b) => a - b);
  const radius = radii.length ? radii[Math.floor(radii.length * 0.93)] : 1;
  return { positions, colors, count: total, radius: Math.max(0.3, radius) };
}

// ---------------------------------------------------------------------------

export function createAtomViewer(parent, element, { locked = false, mode = 'bohr', orbital = null } = {}) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:relative;width:100%;height:100%;min-height:80px;touch-action:pan-y;cursor:grab;';
  parent.appendChild(wrap);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    console.warn('Atom viewer: WebGL unavailable', e);
    wrap.style.cursor = 'default';
    wrap.innerHTML = '<div class="placeholder" style="font-size:13px">3D view unavailable</div>';
    return { setElement() {}, setMode() {}, setOrbital() {}, getMode: () => mode, destroy() { wrap.remove(); } };
  }
  const quality = createAdaptive(renderer);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;image-rendering:pixelated;';
  wrap.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 5, 6);
  scene.add(sun);

  const atom = new THREE.Group();
  scene.add(atom);

  // nucleus
  const nucG = new THREE.Group();
  atom.add(nucG);
  const nucGeo = new THREE.IcosahedronGeometry(1, 1);
  const nucMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const nuc = new THREE.InstancedMesh(nucGeo, nucMat, MAX_NUCLEONS);
  nuc.count = 0;
  nucG.add(nuc);

  // Bohr electrons + glow
  const bohr = new THREE.Group();
  atom.add(bohr);
  const eGeo = new THREE.IcosahedronGeometry(1, 1);
  const eMat = new THREE.MeshBasicMaterial({ color: COL.electron });
  const eMesh = new THREE.InstancedMesh(eGeo, eMat, MAX_ELECTRONS);
  eMesh.count = 0; eMesh.frustumCulled = false;
  bohr.add(eMesh);
  const gMat = new THREE.MeshBasicMaterial({ color: COL.glow, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  const gMesh = new THREE.InstancedMesh(eGeo, gMat, MAX_ELECTRONS);
  gMesh.count = 0; gMesh.frustumCulled = false;
  bohr.add(gMesh);
  const ringMat = new THREE.LineBasicMaterial({ color: COL.ring, transparent: true, opacity: 0.6 });
  const ringGroup = new THREE.Group();
  bohr.add(ringGroup);
  let rings = [];          // { line, geo }

  // electron cloud (built lazily)
  const cloudMat = new THREE.PointsMaterial({
    size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false,
  });
  let cloudGeo = null, cloud = null, cloudKey = '', cloudR = 1;
  let orbSel = { sub: 'all', orb: null };

  let layout = null;
  let shellQuats = [];
  let isLocked = locked;
  let curEl = element;
  let curMode = mode === 'cloud' ? 'cloud' : 'bohr';
  if (orbital) orbSel = { sub: orbital.sub || 'all', orb: orbital.orb ?? null };

  const m4 = new THREE.Matrix4();
  const v3 = new THREE.Vector3();
  const qI = new THREE.Quaternion();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();

  function clearRings() {
    rings.forEach(({ line, geo }) => { ringGroup.remove(line); geo.dispose(); });
    rings = [];
  }

  function buildCloud() {
    const key = `${curEl?.z || 0}|${isLocked}|${orbSel.sub}|${orbSel.orb ?? ''}`;
    if (key === cloudKey && cloud) return;
    cloudKey = key;
    if (cloud) { atom.remove(cloud); cloudGeo.dispose(); cloud = null; cloudGeo = null; }
    const c = sampleCloud(curEl, { locked: isLocked, sel: orbSel });
    cloudR = c.radius;
    if (!c.count) return;
    cloudGeo = new THREE.BufferGeometry();
    cloudGeo.setAttribute('position', new THREE.BufferAttribute(c.positions, 3));
    cloudGeo.setAttribute('color', new THREE.BufferAttribute(c.colors, 4));
    cloudGeo.computeBoundingSphere();
    cloud = new THREE.Points(cloudGeo, cloudMat);
    cloud.frustumCulled = false;
    atom.add(cloud);
  }

  function applyMode() {
    const isCloud = curMode === 'cloud';
    if (isCloud) buildCloud();
    if (cloud) cloud.visible = isCloud;
    bohr.visible = !isCloud;
    gMesh.visible = !isCloud && !isLocked;
    if (isCloud && layout && layout.radius) {
      const target = Math.max(0.03, cloudR * 0.03);   // nucleus is tiny next to the cloud
      nucG.scale.setScalar(target / layout.radius);
    } else {
      nucG.scale.setScalar(1);
    }
    fitCamera();
  }

  function build(el, lk) {
    curEl = el;
    isLocked = !!lk;
    layout = atomLayout(el);
    // nucleus
    nuc.count = layout.nucleons.length;
    const sr = layout.sphereR;
    const r = rng((el?.z || 1) + 7);
    layout.nucleons.forEach((p, i) => {
      v3.set(p.x, p.y, p.z); s3.set(sr, sr, sr);
      m4.compose(v3, qI, s3);
      nuc.setMatrixAt(i, m4);
      if (isLocked) col.setHex(r() < 0.5 ? COL.lockNucA : COL.lockNucB);
      else col.setHex(p.proton ? COL.proton : COL.neutron);
      nuc.setColorAt(i, col);
    });
    nuc.instanceMatrix.needsUpdate = true;
    if (nuc.instanceColor) nuc.instanceColor.needsUpdate = true;
    nuc.computeBoundingSphere?.();
    // rings
    clearRings();
    shellQuats = layout.shells.map((s, k) => {
      const t = TILTS[k % TILTS.length];
      return new THREE.Quaternion().setFromEuler(new THREE.Euler(t[0], t[1], 0));
    });
    layout.shells.forEach((s, k) => {
      const pts = [];
      const seg = 72;
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * s.radius, 0, Math.sin(a) * s.radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.LineLoop(geo, ringMat);
      line.quaternion.copy(shellQuats[k]);
      ringGroup.add(line);
      rings.push({ line, geo });
    });
    ringMat.color.setHex(isLocked ? COL.lockRing : COL.ring);
    ringMat.opacity = isLocked ? 0.55 : 0.6;
    eMat.color.setHex(isLocked ? COL.lockElectron : COL.electron);
    const total = layout.shells.reduce((a, s) => a + s.count, 0);
    eMesh.count = Math.min(total, MAX_ELECTRONS);
    gMesh.count = eMesh.count;
    applyMode();
    popT = 0;
  }

  function outerRadius() {
    if (curMode === 'cloud') return cloudR;
    if (!layout) return 1;
    const last = layout.shells[layout.shells.length - 1];
    return (last ? last.radius : layout.radius) + 0.25;
  }

  let w = 0, h = 0;
  function fitCamera() {
    if (!w || !h) return;
    camera.aspect = w / h;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const half = Math.min(vFov, hFov) / 2;
    const R = outerRadius();
    const dist = R / Math.sin(half) * (curMode === 'cloud' ? 1 / 0.7 : 1.04);
    camera.position.set(0, 0, dist);
    camera.near = Math.max(0.05, dist - R * 3);
    camera.far = dist + R * 3 + 1;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  function resize() {
    const r = wrap.getBoundingClientRect();
    const nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw < 2 || nh < 2) { w = 0; h = 0; return; }   // hidden: loop pauses
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    renderer.setSize(w, h, false);
    fitCamera();
    if (!running) renderOnce();
  }

  // --- animation ---
  let yaw = 0.4, pitch = 0.35, dragging = false, lastX = 0, lastY = 0;
  let popT = 1, time = 0, last = 0, raf = 0, running = false;
  let inView = true;

  function updateElectrons(t) {
    if (!layout || !bohr.visible) return;
    let idx = 0;
    const er = 0.1 + Math.min(0.04, (layout.radius || 0) * 0.015);
    layout.shells.forEach((s, k) => {
      const q = shellQuats[k];
      for (let i = 0; i < s.count && idx < MAX_ELECTRONS; i++, idx++) {
        const a = s.phase + (i / s.count) * Math.PI * 2 + t * s.speed;
        v3.set(Math.cos(a) * s.radius, 0, Math.sin(a) * s.radius).applyQuaternion(q);
        s3.set(er, er, er);
        m4.compose(v3, qI, s3);
        eMesh.setMatrixAt(idx, m4);
        s3.multiplyScalar(2.4);
        m4.compose(v3, qI, s3);
        gMesh.setMatrixAt(idx, m4);
      }
    });
    eMesh.instanceMatrix.needsUpdate = true;
    gMesh.instanceMatrix.needsUpdate = true;
  }

  function renderOnce() {
    if (!w || !h) return;
    atom.rotation.set(pitch, yaw, 0);
    const p = Math.min(1, popT / 0.28);
    const sc = 0.7 + 0.3 * (Math.floor(p * 4) / 4);   // stepped pop-in
    atom.scale.setScalar(sc);
    updateElectrons(time);
    renderer.render(scene, camera);
  }

  function frame(now) {
    raf = nextFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    popT += dt;
    if (!dragging) yaw += dt * AUTO_SPIN;
    if (quality.frame(now)) renderOnce();
  }

  function shouldRun() { return inView && !document.hidden && w > 0 && h > 0; }
  function syncLoop() {
    const want = shouldRun();
    if (want && !running) { running = true; last = 0; raf = nextFrame(frame); }
    else if (!want && running) { running = false; cancelFrame(raf); raf = 0; }
  }

  const ro = new ResizeObserver(() => { resize(); syncLoop(); });
  ro.observe(wrap);
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      syncLoop();
    });
    io.observe(wrap);
  }
  const onVis = () => syncLoop();
  document.addEventListener('visibilitychange', onVis);

  function onDown(e) {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    wrap.style.cursor = 'grabbing';
    try { wrap.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  }
  function onMove(e) {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.012;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - lastY) * 0.012));
    lastX = e.clientX; lastY = e.clientY;
    if (!running) renderOnce();
  }
  function onUp(e) {
    dragging = false; wrap.style.cursor = 'grab';
    try { wrap.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  }
  wrap.addEventListener('pointerdown', onDown);
  wrap.addEventListener('pointermove', onMove);
  wrap.addEventListener('pointerup', onUp);
  wrap.addEventListener('pointercancel', onUp);

  build(element, locked);
  resize();
  syncLoop();

  let destroyed = false;
  return {
    setElement(el, { locked: lk = false, orbital = null } = {}) {
      if (destroyed) return;
      if (orbital) orbSel = { sub: orbital.sub || 'all', orb: orbital.orb ?? null };
      build(el, lk);
      if (!running) renderOnce();
    },
    setMode(m) {
      if (destroyed) return;
      const next = m === 'cloud' ? 'cloud' : 'bohr';
      if (next === curMode) return;
      curMode = next;
      applyMode();
      popT = 0;
      if (!running) renderOnce();
    },
    getMode: () => curMode,
    /** sel: { sub: 'all' | '2p', orb: null | index } — what the cloud shows. */
    setOrbital(sel) {
      if (destroyed) return;
      orbSel = { sub: (sel && sel.sub) || 'all', orb: sel && sel.orb != null ? sel.orb : null };
      if (curMode === 'cloud') { applyMode(); popT = 0; if (!running) renderOnce(); }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      running = false;
      cancelFrame(raf);
      quality.dispose();
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      wrap.removeEventListener('pointerdown', onDown);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerup', onUp);
      wrap.removeEventListener('pointercancel', onUp);
      clearRings();
      if (cloudGeo) cloudGeo.dispose();
      cloudMat.dispose();
      nuc.dispose(); eMesh.dispose(); gMesh.dispose();
      nucGeo.dispose(); eGeo.dispose();
      nucMat.dispose(); eMat.dispose(); gMat.dispose(); ringMat.dispose();
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch (_) { /* ignore */ }
      wrap.remove();
    },
  };
}
