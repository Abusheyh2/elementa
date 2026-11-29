// Model builder: normalized organism spec (engine/spec.js) -> Three.js group of low-poly meshes,
// plus animated flow pulses along tubes (instanced dots, one InstancedMesh per flow type).
// Shape conventions: cylinder/capsule/cone are built along +y (cone tip at +y), size [radius, length]
// where length is the full end-to-end length; torus lies in the XY plane; rot is Euler XYZ radians.
import * as THREE from 'three';
import { mirrorIds } from './spec.js';

export const FLOW_COLORS = { arterial: '#ff3a3a', venous: '#5a86ff', neural: '#fff27a', air: '#c9efff', food: '#f2c88a' };
const FLOW_SPEED = { arterial: 0.42, venous: 0.24, neural: 1.1, air: 0.32, food: 0.09 };   // world units / second
const FLOW_SPACING = { arterial: 0.11, venous: 0.13, neural: 0.09, air: 0.12, food: 0.16 };
const MAX_DOTS_PER_TUBE = 16;
const SAMPLES = 48;

/**
 * Builds the organism. Returns
 * { group, meshes, update(t), dispose() }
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
      case 'cylinder': return { geo: cached('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12, 1)), scale: [s[0], s[1], s[0]] };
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
    group.add(mesh);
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
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2], 'XYZ');
    mesh.scale.set(g.scale[0], g.scale[1], g.scale[2]);
  }

  for (const part of org.model.parts) {
    try {
      const ids = part.mirror ? mirrorIds(part) : [part.id];
      if (part.shape === 'tube') {
        addTube(part, part.points, ids[0]);
        if (part.mirror) addTube(part, part.points.map((p) => [-p[0], p[1], p[2]]), ids[1]);
      } else {
        addSolid(part, part.pos, part.rot, ids[0]);
        // reflection across x: position x -> -x, euler (rx, ry, rz) -> (rx, -ry, -rz)
        if (part.mirror) addSolid(part, [-part.pos[0], part.pos[1], part.pos[2]], [part.rot[0], -part.rot[1], -part.rot[2]], ids[1]);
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

  function dispose() {
    for (const g of geoCache.values()) g.dispose();
    for (const g of ownGeos) g.dispose();
    for (const m of materials) m.dispose();
    for (const im of flowMeshes) im.dispose?.();
    dotGeo.dispose();
    group.clear();
  }

  return { group, meshes, flowMeshes, update, dispose };
}
