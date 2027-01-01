// Body viewer: renderer, orbit camera, lights, floor, layer/x-ray/highlight state, picking, camera focus.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildModel } from './model.js';
import { createAdaptive } from '../../../ui/quality.js';
import { nextFrame, cancelFrame } from '../../../ui/frames.js';

const FADED_OPACITY = 0.13;
const SKIN_FOCUS_OPACITY = 0.14;
const VIEW_DIR = new THREE.Vector3(0.85, 0.42, 1).normalize();

/**
 * createViewer(host, { onHover(info|null, clientX, clientY), onPick(info|null) })
 * info = { meshId, partId, name, layer }
 */
export function createViewer(host, { onHover = () => {}, onPick = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  const quality = createAdaptive(renderer);
  renderer.setClearColor('#0f1529');
  const canvas = renderer.domElement;
  canvas.className = 'bio-gl';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0f1529');
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
  camera.position.set(2.4, 1.8, 3.2);

  scene.add(new THREE.HemisphereLight('#e2ecff', '#3a2c4c', 1.7));
  const sun = new THREE.DirectionalLight('#ffffff', 1.9);
  sun.position.set(2.5, 5, 3.5);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#9fc4ff', 0.6);
  rim.position.set(-3, 2, -4);
  scene.add(rim);

  // floor disc + polar grid (scaled to the organism)
  const floor = new THREE.Group();
  const discGeo = new THREE.CircleGeometry(1, 40);
  const discMat = new THREE.MeshBasicMaterial({ color: '#161e38' });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI / 2;
  const grid = new THREE.PolarGridHelper(1, 8, 4, 48, '#2b3660', '#222b4d');
  grid.position.y = 0.002;
  floor.add(disc, grid);
  scene.add(floor);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.screenSpacePanning = true;
  controls.minDistance = 0.06;
  controls.maxDistance = 14;
  controls.target.set(0, 1, 0);

  let model = null;
  let layers = new Set();
  let skin = 1;
  let highlight = null;     // Set of mesh/part ids, or null
  let hovered = null;       // mesh
  let anim = null;          // camera tween
  let paused = false;
  let raf = 0;
  let t = 0;
  let last = performance.now();
  let destroyed = false;
  let dirty = true;         // something changed that is not yet on screen

  // ------------------------------------------------------------ sizing
  let width = 1; let height = 1;
  function resize() {
    const w = Math.max(1, host.clientWidth); const h = Math.max(1, host.clientHeight);
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // ------------------------------------------------------------ state
  function isHi(ud) { return !!highlight && (highlight.has(ud.meshId) || highlight.has(ud.partId)); }

  function applyState() {
    if (!model) return;
    for (const mesh of model.meshes) {
      const ud = mesh.userData; const m = mesh.material;
      const skinPart = ud.layer === 'skin';
      const hi = isHi(ud);
      let op = ud.baseOpacity;
      let dim = 'normal';
      if (highlight) {
        if (hi) dim = 'hi';
        else { op = skinPart ? Math.min(op * skin, SKIN_FOCUS_OPACITY) : Math.min(op, FADED_OPACITY); dim = 'faded'; }
      } else if (skinPart) op *= skin;
      mesh.visible = (layers.has(ud.layer) || hi) && op > 0.02;
      m.opacity = op;
      m.depthWrite = op > 0.95;
      mesh.renderOrder = skinPart ? 10 : dim === 'faded' ? 5 : 0;
      ud.dim = dim;
      ud.hi = hi;
      ud.effOpacity = op;
    }
    redraw(true);
  }

  function redraw(resort = false) {
    if (model.commit(hovered) || resort) model.sort(camera);
    dirty = true;
  }

  function setOrganism(org) {
    if (model) { scene.remove(model.group); model.dispose(); model = null; }
    hovered = null; highlight = null; anim = null; dirty = true;
    if (!org) return;
    model = buildModel(org);
    scene.add(model.group);
    layers = new Set(org.model.parts.map((p) => p.layer));
    applyState();
    // floor + framing
    const box = boxOf(model.meshes);
    if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.z) * 0.75 + 0.5;
    floor.position.set((box.min.x + box.max.x) / 2, box.min.y - 0.01, (box.min.z + box.max.z) / 2);
    floor.scale.setScalar(radius);
    frameBox(box, true, VIEW_DIR);
  }

  function boxOf(meshes) {
    const box = new THREE.Box3();
    for (const m of meshes) box.expandByObject(m);
    return box;
  }

  function frameBox(box, immediate = false, dir = null) {
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const r = Math.max(sphere.radius, 0.04);
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const dist = (r / Math.sin(Math.min(vfov, hfov) / 2)) * 1.08;
    const d = dir ? dir.clone() : camera.position.clone().sub(controls.target).normalize();
    if (!Number.isFinite(d.x) || d.lengthSq() < 1e-6) d.copy(VIEW_DIR);
    const toTarget = sphere.center.clone();
    const toPos = sphere.center.clone().addScaledVector(d, dist);
    controls.maxDistance = Math.max(14, dist * 3);
    if (immediate) {
      anim = null;
      controls.target.copy(toTarget);
      camera.position.copy(toPos);
      controls.update();
      model?.sort(camera);
      dirty = true;
      return;
    }
    anim = { t0: t, dur: 0.75, fromT: controls.target.clone(), toT: toTarget, fromP: camera.position.clone(), toP: toPos };
  }

  function focus(ids) {
    if (!model) return;
    let list = model.meshes;
    if (ids && ids.size) {
      const sel = model.meshes.filter((m) => ids.has(m.userData.meshId) || ids.has(m.userData.partId));
      if (sel.length) list = sel;
    }
    frameBox(boxOf(list));
  }

  controls.addEventListener('start', () => { anim = null; });

  // ------------------------------------------------------------ picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, dirty: false, buttons: 0 };
  let down = null;

  function pickAt(clientX, clientY) {
    if (!model) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(model.meshes, false);
    let first = null;
    for (const h of hits) {
      const ud = h.object.userData;
      if (!h.object.visible) continue;
      if (ud.layer === 'skin' && ud.effOpacity < 0.5 && !ud.hi) continue;
      if (highlight && ud.hi) return h.object;
      if (!first) first = h.object;
    }
    return first;
  }
  const infoOf = (mesh) => mesh && ({ meshId: mesh.userData.meshId, partId: mesh.userData.partId, name: mesh.userData.part.name, layer: mesh.userData.layer });

  function onMove(e) {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; pointer.dirty = true; pointer.buttons = e.buttons;
  }
  function onLeave() {
    pointer.inside = false;
    if (hovered) { hovered = null; onHover(null); if (model) redraw(); }
    canvas.style.cursor = '';
  }
  function onDown(e) { down = { x: e.clientX, y: e.clientY, b: e.button }; }
  function onUp(e) {
    if (!down || down.b !== 0 || e.button !== 0) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 5) return;
    onPick(infoOf(pickAt(e.clientX, e.clientY)));
  }
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  function updateHover() {
    if (!pointer.dirty || !pointer.inside) return;
    pointer.dirty = false;
    if (pointer.buttons) { if (hovered) { hovered = null; onHover(null); if (model) redraw(); } return; }
    const m = pickAt(pointer.x, pointer.y);
    if (m !== hovered) {
      hovered = m;
      canvas.style.cursor = m ? 'pointer' : '';
      if (model) redraw();
    }
    onHover(infoOf(m), pointer.x, pointer.y);
  }

  // ------------------------------------------------------------ loop
  function frame(now) {
    raf = nextFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (paused || destroyed) return;
    t += dt;
    const tweening = !!anim;
    if (anim) {
      const k = Math.min(1, (t - anim.t0) / anim.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      controls.target.lerpVectors(anim.fromT, anim.toT, e);
      camera.position.lerpVectors(anim.fromP, anim.toP, e);
      if (k >= 1) anim = null;
    }
    controls.dampingFactor = 1 - 0.88 ** (dt * 60);
    const moved = controls.update() || tweening;
    if (moved) dirty = true;
    updateHover();
    // flow pulses and the highlight glow never stop; everything else is drawn only when it changes
    if (!quality.frame(now, dirty || (!!model && (model.flowing() || !!highlight)))) return;
    if (model) {
      if (moved) model.sort(camera);
      model.update(t);
      model.setPulse(0.22 + 0.2 * (0.5 + 0.5 * Math.sin(t * 4.2)));
    }
    dirty = false;
    renderer.render(scene, camera);
  }
  raf = nextFrame(frame);

  return {
    setOrganism,
    setLayers(set) { layers = new Set(set); applyState(); },
    getLayers() { return new Set(layers); },
    setSkinOpacity(v) { skin = Math.max(0, Math.min(1, v)); applyState(); },
    /** ids: Set of part/mesh ids or null. Returns true if anything matched. */
    setHighlight(ids, { focusCamera = true } = {}) {
      let matched = false;
      if (ids && ids.size && model) matched = model.meshes.some((m) => ids.has(m.userData.meshId) || ids.has(m.userData.partId));
      highlight = matched ? new Set(ids) : null;
      applyState();
      if (focusCamera) focus(highlight);
      return matched;
    },
    resetView() { if (model) frameBox(boxOf(model.meshes), false, VIEW_DIR); },
    pause(p) { paused = !!p; if (!p) { last = performance.now(); dirty = true; } },
    resize,
    dispose() {
      destroyed = true;
      cancelFrame(raf);
      quality.dispose();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      controls.dispose();
      if (model) { model.dispose(); model = null; }
      discGeo.dispose(); discMat.dispose();
      grid.geometry.dispose(); grid.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
