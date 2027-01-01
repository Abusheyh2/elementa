// Reusable diorama pieces: voxel platform, rubble piles, thrown chunks, cutaway shells.
import * as THREE from 'three';
import { lambert, box } from './stage.js';
import { mixHex, colorOr, blackbodyHex, glowIntensity } from './util.js';

/**
 * Merge meshes that never change into one per material type and side, with their colors baked into
 * the vertices, to save draw calls. `keep` lists objects (with their children) and materials that the
 * scene animates or hides later; those, and see-through or glowing ones, are left alone.
 */
export function bakeStatic(root, keep = []) {
  const skip = new Set(keep);
  const groups = new Map();
  root.updateMatrixWorld(true);
  const visit = (o) => {
    if (skip.has(o)) return;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && o.visible && !skip.has(m) && !m.transparent && !m.map && !(m.emissive && m.emissive.getHex())) {
      const key = `${m.type}|${m.side}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    }
    o.children.forEach(visit);
  };
  visit(root);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m4 = new THREE.Matrix4();
  for (const meshes of groups.values()) {
    const parts = meshes.map((mesh) => {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return { mesh, g: g.applyMatrix4(m4.multiplyMatrices(toRoot, mesh.matrixWorld)) };
    });
    const total = parts.reduce((n, p) => n + p.g.attributes.position.count, 0);
    const pos = new Float32Array(total * 3); const nor = new Float32Array(total * 3); const col = new Float32Array(total * 3);
    let at = 0;
    for (const { mesh, g } of parts) {
      pos.set(g.attributes.position.array, at * 3);
      nor.set(g.attributes.normal.array, at * 3);
      const c = mesh.material.color;
      for (let i = 0; i < g.attributes.position.count; i++, at++) col.set([c.r, c.g, c.b], at * 3);
      g.dispose();
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const first = meshes[0].material;
    const mat = first.clone();
    mat.color.set('#ffffff');
    mat.vertexColors = true;
    root.add(new THREE.Mesh(geo, mat));
  }
}

/** Stepped voxel platform the diorama sits on. */
export function platform(parent, w = 15, d = 11) {
  const g = new THREE.Group();
  g.add(box(w, 0.6, d, lambert('#262d48'), 0, -0.3, 0));
  g.add(box(w + 0.8, 0.4, d + 0.8, lambert('#1b2138'), 0, -0.8, 0));
  g.add(box(w + 1.6, 0.4, d + 1.6, lambert('#141a2e'), 0, -1.2, 0));
  // checker tiles as one instanced mesh
  const tiles = [];
  for (let x = -w / 2 + 0.5; x < w / 2; x += 1) for (let z = -d / 2 + 0.5; z < d / 2; z += 1) if (((x + z + 100) | 0) % 2 === 0) tiles.push([x, z]);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.04, 0.98), lambert('#2d3556'), tiles.length);
  const m = new THREE.Matrix4();
  tiles.forEach(([x, z], i) => inst.setMatrixAt(i, m.makeTranslation(x, 0.02, z)));
  g.add(inst);
  parent.add(g);
  return g;
}

/** Mound of voxel chunks. Returns { mesh, take(fraction) } to shrink it as it's used. */
export function pile(parent, x, z, color, n = 22, size = 0.32) {
  const geo = new THREE.BoxGeometry(size, size, size);
  const mesh = new THREE.InstancedMesh(geo, lambert('#ffffff'), n);
  const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const c = new THREE.Color();
  const slots = [];
  for (let i = 0; i < n; i++) {
    const layer = i < n * 0.55 ? 0 : i < n * 0.85 ? 1 : 2;
    const r = (0.9 - layer * 0.3) * Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    const p = new THREE.Vector3(x + Math.cos(a) * r, size / 2 + layer * size * 0.85, z + Math.sin(a) * r);
    q.setFromEuler(new THREE.Euler(Math.random(), Math.random(), Math.random()));
    const s = 0.7 + Math.random() * 0.6;
    slots.push({ p, q: q.clone(), s });
    m.compose(p, q, new THREE.Vector3(s, s, s));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(mixHex(color, Math.random() < 0.5 ? '#000000' : '#ffffff', Math.random() * 0.22)));
  }
  parent.add(mesh);
  const order = slots.map((s, i) => i).sort((a, b) => slots[b].p.y - slots[a].p.y);
  let shown = n;
  return {
    mesh,
    top: () => new THREE.Vector3(x, size * 2.2, z),
    take(frac) {
      const keep = Math.max(0, Math.round(n * (1 - frac)));
      for (let k = 0; k < n; k++) {
        const i = order[k]; const sl = slots[i];
        const vis = k >= n - keep;
        m.compose(sl.p, sl.q, new THREE.Vector3().setScalar(vis ? sl.s : 0));
        mesh.setMatrixAt(i, m);
      }
      shown = keep;
      mesh.instanceMatrix.needsUpdate = true;
      return shown;
    },
  };
}

/** Chunks flying on parabolic arcs (ore into a furnace, salt into a tank...). */
export function createThrower(parent, count = 80) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lambert('#ffffff'), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, new THREE.Color('#fff')); }
  parent.add(mesh);
  const live = []; let cursor = 0;
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  return {
    throw({ from, to, color, dur = 0.8, size = 0.22, arc = 1.6, delay = 0, onLand }) {
      const i = cursor; cursor = (cursor + 1) % count;
      mesh.setColorAt(i, col.set(color)); mesh.instanceColor.needsUpdate = true;
      live.push({ i, from: from.clone(), to: to.clone(), dur, size, arc, t: -delay, onLand, spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0) });
    },
    update(dt) {
      if (!live.length) return;
      for (let k = live.length - 1; k >= 0; k--) {
        const c = live[k];
        c.t += dt;
        const f = Math.max(0, c.t / c.dur);
        if (f >= 1) { mesh.setMatrixAt(c.i, zero); live.splice(k, 1); c.onLand?.(); continue; }
        if (c.t < 0) { mesh.setMatrixAt(c.i, zero); continue; }
        dummy.position.lerpVectors(c.from, c.to, f);
        dummy.position.y += Math.sin(f * Math.PI) * c.arc;
        dummy.rotation.set(c.spin.x * f, c.spin.y * f, 0);
        dummy.scale.setScalar(c.size);
        dummy.updateMatrix(); mesh.setMatrixAt(c.i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    get busy() { return live.length > 0; },
  };
}

/** Put a mesh built around the Y axis into a group rotated so its arc starts at cylinder angle `theta`. */
export function arcGroup(mesh, theta) {
  const g = new THREE.Group();
  mesh.rotation.x = -Math.PI / 2;
  g.rotation.y = theta - Math.PI / 2;
  g.add(mesh);
  return g;
}

/** Quad between two radii along a tapered wall at angle theta (cutaway wall section). */
function cutFace(theta, y0, y1, ro0, ri0, ro1, ri1) {
  const s = Math.sin(theta); const c = Math.cos(theta);
  const pos = new Float32Array([
    ro0 * s, y0, ro0 * c, ri0 * s, y0, ri0 * c, ri1 * s, y1, ri1 * c,
    ro0 * s, y0, ro0 * c, ri1 * s, y1, ri1 * c, ro1 * s, y1, ro1 * c,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Tapered octagonal wall with a slice cut away (so we can see inside).
 * Returns { group, inner } where `inner` is the inside material (to make it glow).
 */
export function cutawayShell({ y0, y1, r0, r1, thick = 0.25, seg = 8, start, len, outer, inner, cut }) {
  const g = new THREE.Group();
  const h = y1 - y0; const ym = (y0 + y1) / 2;
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, seg, 1, true, start, len), outer);
  o.position.y = ym;
  const i = new THREE.Mesh(new THREE.CylinderGeometry(r1 - thick, r0 - thick, h, seg, 1, true, start, len), inner);
  i.position.y = ym;
  g.add(o, i);
  for (const th of [start, start + len]) g.add(new THREE.Mesh(cutFace(th, y0, y1, r0, r0 - thick, r1, r1 - thick), cut));
  return g;
}

/** Top/bottom annulus for a cutaway shell. */
export function cutawayRing({ y, rIn, rOut, seg = 8, start, len, mat }) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, seg, 1, 0, len), mat);
  const g = arcGroup(ring, start);
  g.position.y = y;
  return g;
}

/** Color of molten metal at K: its own color blended toward its black-body glow. */
export function moltenColors(el, K) {
  const base = colorOr(el.color, '#b8bcc4');
  const i = glowIntensity(K);
  const glow = blackbodyHex(K);
  return { color: mixHex(base, glow, Math.min(1, i * 1.1)), emissive: glow, intensity: i };
}
