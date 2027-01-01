// three.js view of the voxel grid: 3 instanced meshes (lit / glow / translucent), ground, bounds, cursor.
// Instances use a compact 8-byte format (Uint8 position+scale, Uint8 sRGB color) expanded in the vertex
// shader, so per-frame uploads stay small even with hundreds of thousands of voxels.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAPS } from './mesher.js';
import { W, H, D, VOX, WORLD } from './grid.js';
import { createAdaptive } from '../../ui/quality.js';

function setRange(attr, count) {
  if (attr.addUpdateRange) { attr.clearUpdateRanges(); attr.addUpdateRange(0, count); }
  else { attr.updateRange.offset = 0; attr.updateRange.count = count; }
  attr.needsUpdate = true;
}

/** Patch a built-in material so it reads per-instance iPos / iCol attributes. */
function voxelize(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHalf = { value: new THREE.Vector3(W / 2, 0, D / 2) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 iPos;\nattribute vec4 iCol;\nuniform vec3 uHalf;\nvarying vec3 vICol;')
      .replace('#include <begin_vertex>',
        'vec3 transformed = position * (iPos.w / 200.0) + iPos.xyz + 0.5 - uHalf;\nvICol = pow(iCol.rgb, vec3(2.2));');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vICol;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vICol;');
  };
  material.customProgramCacheKey = () => 'sbx-voxel';
  return material;
}

function makeVoxelMesh(box, index, material, cap) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = index;
  g.setAttribute('position', box.getAttribute('position'));
  g.setAttribute('normal', box.getAttribute('normal'));
  const pos = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, false);
  const col = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, true);
  pos.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', pos);
  g.setAttribute('iCol', col);
  g.instanceCount = 0;
  const m = new THREE.Mesh(g, voxelize(material));
  m.scale.setScalar(VOX);
  m.frustumCulled = false;  // instances are placed in the shader; geometry bounds are meaningless
  m.visible = false;
  return { mesh: m, geo: g, pos, col };
}

export function createView(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const quality = createAdaptive(renderer);
  renderer.setClearColor(0x0b0f1c, 1);
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.imageRendering = 'pixelated';
  host.appendChild(canvas);

  const BW = W * VOX, BH = H * VOX, BD = D * VOX;   // box size in world units
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 800);
  const k = WORLD / 48;
  camera.position.set(58 * k, 52 * k, 66 * k);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 8 * k, 0);
  // left button is reserved for tools
  controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.enableDamping = true;
  controls.dampingFactor = 0.2;
  controls.minDistance = 8 * k;
  controls.maxDistance = 190 * k;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.update();

  // flat, 3-tone look: top faces bright, two side directions at distinct shades
  scene.add(new THREE.AmbientLight(0xc4ccff, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(0.55, 1, 0.3);
  scene.add(sun);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const litMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const transMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false });
  // Only cube sides that can face the camera are drawn: with the camera beyond the whole box on an
  // axis, every voxel hides the far side, so its vertices need not be processed at all.
  const faceIndex = box.index.clone().setUsage(THREE.DynamicDrawUsage);
  const FACES = Array.from({ length: 6 }, (_, f) => box.index.array.slice(f * 6, f * 6 + 6));   // +x -x +y -y +z -z
  const limits = [[-BW / 2, BW / 2], [0, BH], [-BD / 2, BD / 2]];
  let faceMask = 63, faceCount = 36;
  function updateFaces() {
    const p = [camera.position.x, camera.position.y, camera.position.z];
    let mask = 0;
    for (let a = 0; a < 3; a++) {
      if (p[a] > limits[a][0]) mask |= 1 << (a * 2);
      if (p[a] < limits[a][1]) mask |= 2 << (a * 2);
    }
    if (mask === faceMask) return;
    faceMask = mask;
    faceCount = 0;
    FACES.forEach((tri, f) => { if (mask & (1 << f)) { faceIndex.array.set(tri, faceCount); faceCount += 6; } });
    faceIndex.needsUpdate = true;
    Object.values(buckets).forEach((b) => b.geo.setDrawRange(0, faceCount));
  }
  const buckets = {
    lit: makeVoxelMesh(box, faceIndex, litMat, CAPS.lit),
    glow: makeVoxelMesh(box, faceIndex, glowMat, CAPS.glow),
    trans: makeVoxelMesh(box, faceIndex, transMat, CAPS.trans),
  };
  buckets.trans.mesh.renderOrder = 2;
  scene.add(buckets.lit.mesh, buckets.glow.mesh, buckets.trans.mesh);

  // ground slab + grid + faint box bounds
  const groundGeo = new THREE.BoxGeometry(BW + 6 * k, 1, BD + 6 * k);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x151b30 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.5;
  const grid = new THREE.GridHelper(Math.max(BW, BD), Math.max(W, D) / 8, 0x34406a, 0x222a48);
  grid.position.y = 0.01;
  const boundsGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(BW, BH, BD));
  const boundsMat = new THREE.LineBasicMaterial({ color: 0x3a4566, transparent: true, opacity: 0.45 });
  const bounds = new THREE.LineSegments(boundsGeo, boundsMat);
  bounds.position.y = BH / 2;
  scene.add(ground, grid, bounds);

  // tool cursor
  const cursorGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04));
  const cursorMat = new THREE.LineBasicMaterial({ color: 0xffd166 });
  const cursor = new THREE.LineSegments(cursorGeo, cursorMat);
  cursor.visible = false;
  scene.add(cursor);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let needsRender = true;
  controls.addEventListener('change', () => { needsRender = true; });

  function upload(b, P, Cc, n) {
    b.geo.instanceCount = n;
    b.mesh.visible = n > 0;
    if (n > 0) {
      b.pos.array.set(P.subarray(0, n * 4));
      b.col.array.set(Cc.subarray(0, n * 4));
      setRange(b.pos, n * 4);
      setRange(b.col, n * 4);
    }
  }

  return {
    canvas, camera, controls,
    /** Copy a worker frame into the instanced meshes. */
    applyFrame(set, counts) {
      upload(buckets.lit, set.litP, set.litC, counts.lit);
      upload(buckets.glow, set.glowP, set.glowC, counts.glow);
      upload(buckets.trans, set.transP, set.transC, counts.trans);
      needsRender = true;
    },
    /** Ray through a pixel, in grid coordinates (cells; x,z in 0..W/D, y up from the floor). */
    rayAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const { origin: o, direction: d } = raycaster.ray;
      return { o: [o.x / VOX + W / 2, o.y / VOX, o.z / VOX + D / 2], d: [d.x, d.y, d.z] };
    },
    /** Show the brush outline: cell in grid coords, r = radius in cells. */
    setCursor(cell, r, color) {
      if (!cell) { if (cursor.visible) { cursor.visible = false; needsRender = true; } return; }
      cursor.visible = true;
      cursor.position.set((cell[0] + 0.5 - W / 2) * VOX, (cell[1] + 0.5) * VOX, (cell[2] + 0.5 - D / 2) * VOX);
      cursor.scale.setScalar((2 * r + 1) * VOX);
      cursorMat.color.set(color);
      needsRender = true;
    },
    resize(w, h) {
      if (!w || !h) return;
      renderer.setSize(w, h, true);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      needsRender = true;
    },
    /** Called every animation frame; renders only when something changed. */
    frame(now) {
      if (controls.update()) needsRender = true;
      if (!quality.frame(now, needsRender)) return;
      updateFaces();
      needsRender = false;
      renderer.render(scene, camera);
    },
    dispose() {
      controls.dispose();
      quality.dispose();
      Object.values(buckets).forEach((b) => b.geo.dispose());
      [box, groundGeo, boundsGeo, cursorGeo].forEach((g) => g.dispose());
      [litMat, glowMat, transMat, groundMat, boundsMat, cursorMat].forEach((m) => m.dispose());
      grid.geometry.dispose(); grid.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
