// Shared three.js stage for refinery dioramas: renderer, camera, orbit, particles, helpers.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { smooth } from './util.js';
import { FONT_BODY } from '../../ui/fonts.js';
import { createAdaptive, wantsAntialias } from '../../ui/quality.js';
import { nextFrame, cancelFrame } from '../../ui/frames.js';

const BG = '#0d1222';

export function disposeObject(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { if (!m.map?.userData?.shared) m.map?.dispose?.(); m.dispose?.(); }
  });
}

/** Flat-shaded low-poly material. */
export const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
export const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

export function cyl(rTop, rBot, h, seg, mat, x = 0, y = 0, z = 0, open = false, thetaStart = 0, thetaLen = Math.PI * 2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open, thetaStart, thetaLen), mat);
  m.position.set(x, y, z);
  return m;
}

const labelCache = new Map();
/** Crisp label texture (shared, cached for the session). */
export function labelTexture(text, fg = '#ffffff', bg = null) {
  const key = `${text}|${fg}|${bg}`;
  if (labelCache.has(key)) return labelCache.get(key);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = `500 28px ${FONT_BODY}`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 16;
  c.width = Math.max(32, w); c.height = 40;
  ctx.font = font;
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#05070e';
  ctx.fillText(text, c.width / 2 + 2, c.height / 2 + 2);
  ctx.fillStyle = fg;
  ctx.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.aspect = c.width / c.height;
  // only cache (and share) once the font is ready, so early labels don't keep a fallback font
  tex.userData.shared = document.fonts?.check?.(font) !== false;
  if (tex.userData.shared) labelCache.set(key, tex);
  return tex;
}

/** Sprite label; height in world units. Uses a shared texture (not disposed with the scene). */
export function makeLabel(text, height = 0.35, fg = '#ffffff', bg = null) {
  const tex = labelTexture(text, fg, bg);
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const s = new THREE.Sprite(mat);
  s.renderOrder = 10;
  s.scale.set(height * tex.userData.aspect, height, 1);
  return s;
}

/** Pool of voxel particles in one InstancedMesh. */
export function createParticles(parent, { count = 300, additive = false, opacity = 1 } = {}) {
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: additive || opacity < 1, opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive && opacity >= 1,
  });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, count);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const P = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    P.push({ alive: false });
    mesh.setColorAt(i, col.set('#ffffff'));
    dummy.scale.setScalar(0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  parent.add(mesh);
  let cursor = 0;
  return {
    mesh,
    spawn(o) {
      const i = cursor; cursor = (cursor + 1) % count;
      const p = P[i];
      p.alive = true; p.x = o.x; p.y = o.y; p.z = o.z;
      p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
      p.life = p.max = o.life || 1; p.size = o.size || 0.08;
      p.g = o.gravity || 0; p.drag = o.drag || 0; p.grow = o.grow || 0;
      p.floor = o.floor ?? -Infinity; p.wobble = o.wobble || 0; p.t = Math.random() * 6;
      mesh.setColorAt(i, col.set(o.color || '#ffffff'));
      mesh.instanceColor.needsUpdate = true;
    },
    update(dt) {
      let changed = false;
      for (let i = 0; i < count; i++) {
        const p = P[i];
        if (!p.alive) continue;
        changed = true;
        p.life -= dt;
        if (p.life <= 0) { p.alive = false; dummy.scale.setScalar(0); dummy.position.set(0, -99, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); continue; }
        p.vy -= p.g * dt;
        const k = Math.max(0, 1 - p.drag * dt);
        p.vx *= k; p.vy *= k; p.vz *= k;
        p.t += dt;
        p.x += (p.vx + Math.sin(p.t * 9) * p.wobble) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < p.floor) { p.y = p.floor; p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; }
        const f = p.life / p.max;
        const s = p.size * (p.grow ? 1 + (1 - f) * p.grow : Math.min(1, f * 3));
        dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(s); dummy.rotation.set(p.t, p.t * 0.7, 0);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    },
    clear() { for (const p of P) p.life = 0; },
  };
}

export function createStage(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: wantsAntialias(), powerPreference: 'high-performance' });
  const quality = createAdaptive(renderer);
  renderer.domElement.className = 'rf-canvas';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 22, 48);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  camera.position.set(8, 6.5, 11);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 3; controls.maxDistance = 24;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.42;
  controls.target.set(0, 2, 0);

  const hemi = new THREE.HemisphereLight('#cfe0ff', '#3a2418', 1.6);
  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(6, 12, 8);
  scene.add(hemi, sun);

  const world = new THREE.Group();
  scene.add(world);

  const flash = document.createElement('div');
  flash.className = 'rf-flash';
  host.appendChild(flash);

  const stage = {
    THREE, renderer, scene, camera, controls, world, hemi, sun, host,
    view: null,           // optional { scene, camera } override (atom view)
    onFrame: null,        // (dt, t) => void
    width: 1, height: 1,
    tween: null,
  };

  let dirty = true;
  function resize() {
    dirty = true;
    const w = Math.max(1, host.clientWidth); const h = Math.max(1, host.clientHeight);
    stage.width = w; stage.height = h;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (stage.view?.camera) { stage.view.camera.aspect = w / h; stage.view.camera.updateProjectionMatrix(); }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  /** Smoothly move the camera; returns a promise-like callback. */
  stage.flyTo = (pos, target, dur = 1.2, done) => {
    stage.tween = {
      t: 0, dur, done,
      p0: camera.position.clone(), p1: new THREE.Vector3(...pos),
      t0: controls.target.clone(), t1: new THREE.Vector3(...target),
    };
    controls.enabled = false;
  };

  stage.flash = (color = '#ffffff') => {
    flash.style.background = color;
    flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
  };

  stage.setView = (v) => {
    stage.view = v;
    dirty = true;
    if (v?.camera) { v.camera.aspect = stage.width / stage.height; v.camera.updateProjectionMatrix(); }
  };

  stage.clearWorld = () => {
    disposeObject(world);
    world.clear();
    stage.view = null;
    stage.tween = null;
    controls.enabled = true;
    dirty = true;
  };

  // Scenes just mutate objects, so compare a cheap fingerprint of everything that can show on screen.
  let lastPrint = NaN;
  function fingerprint() {
    let h = 0; let k = 1;
    const add = (v) => { k = (k % 97) + 1; h += v * k; };
    const visit = (o) => {
      // hidden things often keep wobbling; what they do cannot be seen
      add(o.visible ? 1 : 2);
      if (!o.visible) return;
      const p = o.position; const q = o.quaternion; const s = o.scale;
      add(p.x); add(p.y); add(p.z); add(q.x); add(q.y); add(q.z); add(s.x); add(s.y); add(s.z);
      const m = o.material;
      if (m) {
        add(m.opacity); add(m.color.r); add(m.color.g); add(m.color.b);
        if (m.emissive) { add(m.emissive.r); add(m.emissive.g); add(m.emissive.b); }
      }
      if (o.isInstancedMesh) { add(o.instanceMatrix.version); add(o.instanceColor?.version || 0); }
      if (o.isLight) { add(o.intensity); add(o.color.r); add(o.color.g); add(o.color.b); }
      o.children.forEach(visit);
    };
    visit(world);
    return h;
  }

  let raf = 0; let last = performance.now(); let time = 0;
  function frame(now) {
    raf = nextFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    try { stage.onFrame?.(dt, time); } catch (e) { console.error(e); }
    const tw = stage.tween;
    if (tw) {
      tw.t += dt * (stage.speed || 1);
      const k = smooth(tw.t / tw.dur);
      camera.position.lerpVectors(tw.p0, tw.p1, k);
      controls.target.lerpVectors(tw.t0, tw.t1, k);
      camera.lookAt(controls.target);
      if (tw.t >= tw.dur) { stage.tween = null; controls.enabled = true; tw.done?.(); }
      dirty = true;
    } else { controls.dampingFactor = 1 - 0.92 ** (dt * 60); if (controls.update()) dirty = true; }
    const v = stage.view;
    if (v) dirty = true;                       // the atom view never stops moving
    else {
      const print = fingerprint();
      if (print !== lastPrint) { lastPrint = print; dirty = true; }
    }
    if (!quality.frame(now, dirty)) return;
    dirty = false;
    renderer.render(v?.scene || scene, v?.camera || camera);
  }
  raf = nextFrame(frame);

  stage.dispose = () => {
    cancelFrame(raf);
    quality.dispose();
    ro.disconnect();
    controls.dispose();
    disposeObject(scene);
    renderer.dispose();
    renderer.forceContextLoss?.();
    renderer.domElement.remove();
    flash.remove();
  };
  return stage;
}
