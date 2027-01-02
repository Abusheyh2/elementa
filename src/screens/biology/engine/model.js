// Model builder: normalized organism spec (engine/spec.js) -> Three.js group of low-poly meshes,
// plus animated flow pulses along tubes (instanced dots, one InstancedMesh per flow type).
// The per-part meshes are only stand-ins for picking and state. What is drawn is one shared vertex
// buffer with a few index lists (a few draw calls instead of hundreds).
// Shape conventions: cylinder/capsule/cone are built along +y (cone tip at +y), size [radius, length]
// where length is the full end-to-end length; torus lies in the XY plane; rot is Euler XYZ radians.
import * as THREE from 'three';
import { mirrorIds } from './spec.js';
import { fuseSkin } from './skin.js';

export const FLOW_COLORS = { arterial: '#ff3a3a', venous: '#5a86ff', neural: '#fff27a', air: '#c9efff', food: '#f2c88a' };
const FLOW_SPEED = { arterial: 0.42, venous: 0.24, neural: 1.1, air: 0.32, food: 0.09 };   // world units / second
const FLOW_SPACING = { arterial: 0.11, venous: 0.13, neural: 0.09, air: 0.12, food: 0.16 };
const MAX_DOTS_PER_TUBE = 16;
const SAMPLES = 48;
const HOVER = [0.16, 0.16, 0.14];
const SMOOTH = new Set(['mammals', 'birds', 'fish', 'reptiles', 'amphibians']);

/**
 * Builds the organism. Returns
 * { group, meshes, update(t), commit(hovered), sort(camera), setPulse(v), flowing(), dispose() }
 * Change the meshes (visible, renderOrder, userData.effOpacity / hi), then commit().
 * Each mesh has userData = { meshId, partId, part, layer, baseOpacity, baseEmissive: Color }.
 */
export function buildModel(org) {
  const group = new THREE.Group();
  group.name = `organism:${org.id}`;
  const geoCache = new Map();
  const ownGeos = [];
  const materials = [];
  const meshes = [];
  const tubes = [];   // { mesh, flow, samples: Float32Array, length, dots, size }

  const cached = (key, make) => {
    let g = geoCache.get(key);
    if (!g) { g = make(); geoCache.set(key, g); }
    return g;
  };
  const k = (v) => Math.round(v * 1000);

  function geometryFor(part) {
    const s = part.size;
    switch (part.shape) {
      case 'box': return { geo: cached('box', () => new THREE.BoxGeometry(1, 1, 1)), scale: [s[0], s[1], s[2]] };
      case 'ellipsoid': return { geo: cached('sph', () => new THREE.SphereGeometry(0.5, 14, 10)), scale: [s[0], s[1], s[2]] };
      case 'sphere': return { geo: cached('sph', () => new THREE.SphereGeometry(0.5, 14, 10)), scale: [s[0], s[0], s[0]] };
      case 'cylinder': return { geo: cached('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12, 5)), scale: [s[0], s[1], s[0]] };
      case 'cone': return { geo: cached('cone', () => new THREE.ConeGeometry(1, 1, 12, 1)), scale: [s[0], s[1], s[0]] };
      // capsule [radius, length]: length = total end-to-end length incl. the round caps (like cylinder height)
      case 'capsule': return { geo: cached(`cap${k(s[0])}_${k(s[1])}`, () => new THREE.CapsuleGeometry(s[0], Math.max(0, s[1] - 2 * s[0]), 4, 12)), scale: [1, 1, 1] };
      case 'torus': return { geo: cached(`tor${k(s[0])}_${k(s[1])}`, () => new THREE.TorusGeometry(s[0], s[1], 8, 28)), scale: [1, 1, 1] };
      default: return null;
    }
  }

  function makeMaterial(part) {
    const m = new THREE.MeshLambertMaterial({
      color: part.color, flatShading: true, transparent: true, opacity: part.opacity,
      emissive: part.emissive || '#000000', depthWrite: part.opacity > 0.95,
    });
    materials.push(m);
    return m;
  }

  function addMesh(geo, part, meshId) {
    const mesh = new THREE.Mesh(geo, makeMaterial(part));
    mesh.name = meshId;
    mesh.userData = {
      meshId, partId: part.id, part, layer: part.layer,
      baseOpacity: part.opacity, baseEmissive: new THREE.Color(part.emissive || '#000000'),
    };
    if (part.layer === 'skin') mesh.renderOrder = 10;
    meshes.push(mesh);
    return mesh;
  }

  function addTube(part, points, meshId) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
    const length = curve.getLength();
    const segs = Math.min(120, Math.max(12, Math.round(length * 40), points.length * 8));
    const geo = new THREE.TubeGeometry(curve, segs, part.radius, 6, false);
    ownGeos.push(geo);
    const mesh = addMesh(geo, part, meshId);
    if (part.flow && length > 1e-4) {
      const pts = curve.getSpacedPoints(SAMPLES - 1);
      const samples = new Float32Array(SAMPLES * 3);
      pts.forEach((p, i) => { samples[i * 3] = p.x; samples[i * 3 + 1] = p.y; samples[i * 3 + 2] = p.z; });
      const n = Math.max(2, Math.min(MAX_DOTS_PER_TUBE, Math.round(length / FLOW_SPACING[part.flow])));
      tubes.push({ mesh, flow: part.flow, samples, length, dots: n, size: Math.max(part.radius * 1.35, 0.009), phase: Math.random() });
    }
  }

  function addSolid(part, pos, rot, meshId) {
    const g = geometryFor(part);
    if (!g) return;
    const mesh = addMesh(g.geo, part, meshId);
    mesh.position.set(...(melted.size ? melted.settle(part, pos) : pos));
    mesh.rotation.set(rot[0], rot[1], rot[2], 'XYZ');
    mesh.scale.set(g.scale[0], g.scale[1], g.scale[2]);
  }

  // animals with a skin of many parts: melt them into one
  const solids = []; if (SMOOTH.has(org.group)) for (const part of org.model.parts) for (const [n, id] of (part.mirror ? mirrorIds(part) : [part.id]).entries()) {
    const c = new THREE.Color(part.color), f = n ? -1 : 1, tube = part.shape === 'tube';
    solids.push({ id, part, rgb: [c.r, c.g, c.b], pos: tube ? null : [f * part.pos[0], part.pos[1], part.pos[2]], rot: tube ? null : [part.rot[0], f * part.rot[1], f * part.rot[2]], pts: tube ? new THREE.CatmullRomCurve3(part.points.map((p) => new THREE.Vector3(f * p[0], p[1], p[2])), false, 'centripetal').getPoints(Math.max(8, part.points.length * 3)).map((p) => p.toArray()) : null });
  }
  let melted = new Map(); try { if (solids.length) melted = fuseSkin(solids); } catch (e) { console.warn('[bio] the skin stays in parts', e); }
  function addMelted(part, id) {
    const m = melted.get(id); if (!m) return false; const geo = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) geo.setAttribute(n, new THREE.BufferAttribute(m[n], 3)); geo.setIndex(m.index); ownGeos.push(geo); addMesh(geo, part, id); return true;
  }

  for (const part of org.model.parts) {
    try {
      const ids = part.mirror ? mirrorIds(part) : [part.id];
      if (part.shape === 'tube') {
        if (!addMelted(part, ids[0])) addTube(part, part.points, ids[0]);
        if (part.mirror && !addMelted(part, ids[1])) addTube(part, part.points.map((p) => [-p[0], p[1], p[2]]), ids[1]);
      } else {
        if (!addMelted(part, ids[0])) addSolid(part, part.pos, part.rot, ids[0]);
        // reflection across x: position x -> -x, euler (rx, ry, rz) -> (rx, -ry, -rz)
        if (part.mirror && !addMelted(part, ids[1])) addSolid(part, [-part.pos[0], part.pos[1], part.pos[2]], [part.rot[0], -part.rot[1], -part.rot[2]], ids[1]);
      }
    } catch (e) {
      console.warn(`[bio] could not build part "${part.id}"`, e);
    }
  }

  // ---- flow pulses: one InstancedMesh per flow type
  const flowMeshes = [];
  const dotGeo = new THREE.OctahedronGeometry(1, 0);
  const byFlow = new Map();
  for (const t of tubes) {
    if (!byFlow.has(t.flow)) byFlow.set(t.flow, []);
    byFlow.get(t.flow).push(t);
  }
  for (const [flow, list] of byFlow) {
    const count = list.reduce((a, t) => a + t.dots, 0);
    const mat = new THREE.MeshBasicMaterial({ color: FLOW_COLORS[flow], toneMapped: false });
    materials.push(mat);
    const im = new THREE.InstancedMesh(dotGeo, mat, count);
    im.frustumCulled = false;
    im.renderOrder = 6;
    im.userData.flow = { flow, list, speed: FLOW_SPEED[flow] };
    flowMeshes.push(im);
    group.add(im);
  }

  const m4 = new THREE.Matrix4();
  function update(t) {
    for (const im of flowMeshes) {
      const { flow, list, speed } = im.userData.flow;
      let idx = 0;
      for (const tube of list) {
        const ud = tube.mesh.userData;
        const vis = tube.mesh.visible && ud.dim !== 'hidden';
        const dimK = ud.dim === 'faded' ? 0.45 : 1;
        for (let d = 0; d < tube.dots; d++) {
          let s = 0; let x = 0; let y = 0; let z = 0;
          if (vis) {
            const u = (((d / tube.dots) + tube.phase + (t * speed) / tube.length) % 1 + 1) % 1;
            const f = u * (SAMPLES - 1);
            const i0 = Math.floor(f); const i1 = Math.min(SAMPLES - 1, i0 + 1); const a = f - i0;
            const S = tube.samples;
            x = S[i0 * 3] + (S[i1 * 3] - S[i0 * 3]) * a;
            y = S[i0 * 3 + 1] + (S[i1 * 3 + 1] - S[i0 * 3 + 1]) * a;
            z = S[i0 * 3 + 2] + (S[i1 * 3 + 2] - S[i0 * 3 + 2]) * a;
            // fade in/out at the tube ends; neural sparks flicker
            const edge = Math.min(1, u * 8, (1 - u) * 8);
            const flick = flow === 'neural' ? (Math.sin(t * 23 + d * 7.1 + tube.phase * 40) > -0.2 ? 1.25 : 0.35) : 1;
            s = tube.size * edge * flick * dimK;
          }
          m4.makeScale(s, s, s);
          m4.setPosition(x, y, z);
          im.setMatrixAt(idx++, m4);
        }
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
  update(0);

  // ---- bones and organs stay below the melted skin
  if (melted.size) for (const mesh of meshes) {
    if (mesh.userData.layer === 'skin' || melted.keeps(mesh.userData.part)) continue; mesh.updateMatrixWorld(); const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), pos = geo.attributes.position, all = Array.from({ length: pos.count }, (_, i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]);
    const d = all.map(melted.depth); if (d.every((v) => v < -0.5 * melted.cell) || d.filter((v) => v < 2.5 * melted.cell).length < all.length * (mesh.userData.layer === 'skeleton' ? 0.3 : 0.6)) { geo.dispose(); continue; }      // nothing to do, or it belongs outside
    const flow = tubes.find((t) => t.mesh === mesh); if (flow) for (let i = 0; i < SAMPLES; i++) flow.samples.set(melted.tuck([...flow.samples.subarray(i * 3, i * 3 + 3)], flow.size), i * 3);
    all.forEach((p, i) => pos.setXYZ(i, ...melted.tuck(p))); geo.computeVertexNormals(); geo.computeBoundingSphere(); ownGeos.push(geo); mesh.geometry = geo; mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
  }

  // ---- merged drawing
  let vertexCount = 0;
  let indexCount = 0;
  const pieces = meshes.map((mesh) => {
    mesh.updateMatrixWorld();
    const geo = mesh.geometry;
    const piece = { mesh, start: vertexCount, count: geo.attributes.position.count, index: null, center: null, key: '' };
    const src = geo.index ? geo.index.array : Array.from({ length: piece.count }, (_, i) => i);
    piece.index = new Uint32Array(src.length);
    for (let i = 0; i < src.length; i++) piece.index[i] = src[i] + vertexCount;
    geo.computeBoundingSphere();
    piece.center = geo.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
    vertexCount += piece.count;
    indexCount += src.length;
    return piece;
  });
  const positions = new Float32Array(vertexCount * 3), normals = new Float32Array(vertexCount * 3), turn = new THREE.Matrix3();
  const v = new THREE.Vector3();
  for (const p of pieces) {
    const src = p.mesh.geometry.attributes.position, nor = p.mesh.geometry.attributes.normal; p.tint = p.mesh.geometry.attributes.color; turn.getNormalMatrix(p.mesh.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(src, i).applyMatrix4(p.mesh.matrixWorld).toArray(positions, (p.start + i) * 3); v.fromBufferAttribute(nor, i).applyMatrix3(turn).normalize().toArray(normals, (p.start + i) * 3); }
  }
  const position = new THREE.BufferAttribute(positions, 3), normal = new THREE.BufferAttribute(normals, 3);
  const color = new THREE.BufferAttribute(new Float32Array(vertexCount * 4), 4);   // rgb + opacity
  const glow = new THREE.BufferAttribute(new Float32Array(vertexCount * 4), 4);    // emissive rgb + highlighted
  color.setUsage(THREE.DynamicDrawUsage); glow.setUsage(THREE.DynamicDrawUsage);

  const pulse = { value: 0 };
  const batches = new Map();
  function batchFor(key, solid, order, depthWrite) {
    let b = batches.get(key);
    if (b) return b;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', position); geo.setAttribute('normal', normal);
    geo.setAttribute('color', color);
    geo.setAttribute('glow', glow);
    const index = new THREE.BufferAttribute(new Uint32Array(indexCount), 1);
    index.setUsage(THREE.DynamicDrawUsage);
    geo.setIndex(index);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: !solid, depthWrite });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPulse = pulse;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 glow;\nvarying vec4 vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uPulse;\nvarying vec4 vGlow;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGlow.rgb + vColor.rgb * vGlow.a * uPulse;');
    };
    mat.customProgramCacheKey = () => 'bio-batch';
    materials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = solid ? 0 : order - (depthWrite ? 0.1 : 0);
    group.add(mesh);
    b = { mesh, index, solid, members: [] };
    batches.set(key, b);
    return b;
  }

  function fill(b) {
    let n = 0;
    for (const p of b.members) { b.index.array.set(p.index, n); n += p.index.length; }
    b.mesh.geometry.setDrawRange(0, n);
    b.mesh.visible = n > 0;
    b.index.needsUpdate = true;
  }

  let flowing = false;
  /** Push the meshes' current state (and the hovered one) into the drawn buffers. */
  function commit(hovered = null) {
    const changed = [];
    const next = new Map();
    let regroup = false;
    for (const p of pieces) {
      const m = p.mesh; const ud = m.userData;
      const op = ud.effOpacity ?? ud.baseOpacity;
      const hov = m === hovered;
      const key = `${op}|${ud.hi ? 1 : 0}|${hov ? 1 : 0}`;
      if (key !== p.key) {
        p.key = key; changed.push(p);
        const c = m.material.color; const e = ud.baseEmissive;
        for (let i = p.start; i < p.start + p.count; i++) {
          if (p.tint) { const q = i - p.start; color.setXYZW(i, p.tint.getX(q), p.tint.getY(q), p.tint.getZ(q), op); } else color.setXYZW(i, c.r, c.g, c.b, op);
          glow.setXYZW(i, e.r + (hov ? HOVER[0] : 0), e.g + (hov ? HOVER[1] : 0), e.b + (hov ? HOVER[2] : 0), ud.hi ? 1 : 0);
        }
      }
      let batch = '';
      if (m.visible) {
        const solid = op >= 0.999;
        const depthWrite = solid || op > 0.95;
        batch = solid ? 'solid' : `${m.renderOrder}|${depthWrite}`;
        batchFor(batch, solid, m.renderOrder, depthWrite);
        if (!next.has(batch)) next.set(batch, []);
        next.get(batch).push(p);
      }
      if (batch !== p.batch) { p.batch = batch; regroup = true; }
    }
    if (regroup) for (const [key, b] of batches) { b.members = next.get(key) || []; fill(b); }
    for (const a of [color, glow]) {
      if (!changed.length) break;
      a.clearUpdateRanges();
      if (changed.length < 8) for (const p of changed) a.addUpdateRange(p.start * 4, p.count * 4);
      a.needsUpdate = true;
    }
    flowing = tubes.some((t) => t.mesh.visible);
    return regroup;
  }

  /** See-through parts have to be drawn far to near. */
  function sort(camera) {
    for (const b of batches.values()) {
      if (b.solid || b.members.length < 2) continue;
      for (const p of b.members) p.dist = p.center.distanceToSquared(camera.position);
      b.members.sort((a, c) => c.dist - a.dist);
      fill(b);
    }
  }

  function dispose() {
    for (const b of batches.values()) b.mesh.geometry.dispose();
    for (const g of geoCache.values()) g.dispose();
    for (const g of ownGeos) g.dispose();
    for (const m of materials) m.dispose();
    for (const im of flowMeshes) im.dispose?.();
    dotGeo.dispose();
    group.clear();
  }

  return {
    group, meshes, flowMeshes, update, commit, sort, dispose,
    setPulse(v) { pulse.value = v; },
    flowing: () => flowing,
  };
}
