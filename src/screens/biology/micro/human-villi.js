// Micro scene: intestinal villi lining the curved wall of the small intestine.
// Each translucent villus shows its capillary loop (arteriole side red, venule side blue) and the central lacteal.
export default {
  id: 'human-villi',
  title: 'Villi of the small intestine',
  scale: '≈ 1 mm',
  caption: 'Finger-like villi line the intestinal wall; inside each, a capillary network absorbs sugars and amino acids while the central lacteal takes up fats.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#10141f');
    root.add(new THREE.HemisphereLight('#fff1ea', '#3a2433', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(3, 8, 6); root.add(sun);

    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tmp = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0);
    const Z = new THREE.Vector3(0, 0, 1);

    // ---- curved wall: mucosa / submucosa / muscle layers, the lumen is above (towards the centre of curvature)
    const R = 9; const HALF = 0.56; const DEPTH = 7.4;
    const layers = [
      { r0: R - 0.05, r1: R + 0.35, color: '#e58f8f' },    // mucosa
      { r0: R + 0.35, r1: R + 0.75, color: '#f1d1b5' },    // submucosa
      { r0: R + 0.75, r1: R + 1.2, color: '#b8434a' },     // muscularis externa
    ];
    for (const L of layers) {
      const shell = new THREE.Mesh(G(new THREE.CylinderGeometry(L.r1, L.r1, DEPTH, 40, 1, true, -HALF, HALF * 2)), M({ color: L.color, side: THREE.DoubleSide }));
      shell.rotation.x = Math.PI / 2; shell.position.y = R; root.add(shell);
      for (const zf of [-DEPTH / 2, DEPTH / 2]) {
        const face = new THREE.Mesh(G(new THREE.RingGeometry(L.r0, L.r1, 40, 1, -Math.PI / 2 - HALF, HALF * 2)), M({ color: L.color, side: THREE.DoubleSide }));
        face.position.set(0, R, zf); root.add(face);
      }
    }
    const inner = new THREE.Mesh(G(new THREE.CylinderGeometry(R - 0.05, R - 0.05, DEPTH, 40, 1, true, -HALF, HALF * 2)), M({ color: '#d77a80', side: THREE.DoubleSide }));
    inner.rotation.x = Math.PI / 2; inner.position.y = R; root.add(inner);
    // crypts of Lieberkühn: dark openings between villi
    const surf = (phi, z, lift = 0) => new THREE.Vector3(Math.sin(phi) * (R - lift), R - Math.cos(phi) * (R - lift), z);
    const normalAt = (phi) => new THREE.Vector3(-Math.sin(phi), Math.cos(phi), 0);

    // ---- villi
    const VH = 2.2; const VR = 0.27;
    const villusGeo = G(new THREE.CapsuleGeometry(VR, VH - 2 * VR, 3, 10)); villusGeo.translate(0, VH / 2 - 0.15, 0);
    const lactealGeo = G(new THREE.CapsuleGeometry(0.055, VH - 0.75, 2, 6)); lactealGeo.translate(0, (VH - 0.75) / 2 + 0.12, 0);
    const capPath = (side) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) { const y = i * 0.3; pts.push(new THREE.Vector3(side * (0.16 + 0.03 * Math.sin(i * 2.1)), y, 0.06 * Math.cos(i * 1.7) * side)); }
      pts.push(new THREE.Vector3(side * 0.1, VH - 0.32, 0.03), new THREE.Vector3(0, VH - 0.24, 0));
      return side > 0 ? pts : pts.reverse();
    };
    const artGeo = G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(capPath(1)), 24, 0.035, 4, false));
    const venGeo = G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(capPath(-1)), 24, 0.035, 4, false));
    const crossGeo = G(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 4, 1)); crossGeo.rotateZ(Math.PI / 2);

    const villi = [];
    const COLS = 13; const ROWS = 9;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const phi = -HALF + 0.05 + (c + (r % 2) * 0.5) * ((HALF * 2 - 0.1) / COLS);
        const z = -DEPTH / 2 + 0.5 + r * ((DEPTH - 1) / (ROWS - 1));
        villi.push({ phi, z, base: null, spin: rnd() * Math.PI * 2, ph: rnd() * 6.28, h: 0.85 + rnd() * 0.25 });
      }
    }
    const N = villi.length;
    villi.forEach((v) => { v.base = surf(v.phi, v.z); v.n = normalAt(v.phi); });
    const villusMesh = new THREE.InstancedMesh(villusGeo, M({ color: '#f4a6a0', transparent: true, opacity: 0.42, depthWrite: false }), N);
    const lactMesh = new THREE.InstancedMesh(lactealGeo, M({ color: '#fff4c4', emissive: '#4a4020' }), N);
    const artMesh = new THREE.InstancedMesh(artGeo, M({ color: '#e0302f' }), N);
    const venMesh = new THREE.InstancedMesh(venGeo, M({ color: '#3f63d6' }), N);
    const crossMesh = new THREE.InstancedMesh(crossGeo, M({ color: '#9a4ab0' }), N * 3);
    villusMesh.renderOrder = 2;
    root.add(lactMesh, artMesh, venMesh, crossMesh, villusMesh);
    const qa = new THREE.Quaternion(); const qs = new THREE.Quaternion(); const dir = new THREE.Vector3();
    const X = new THREE.Vector3(1, 0, 0); const t2 = new THREE.Object3D(); const base = new THREE.Vector3();
    function placeVilli(t) {
      for (let i = 0; i < N; i++) {
        const v = villi[i];
        const sway = 0.07 * Math.sin(t * 0.9 + v.ph);
        dir.copy(v.n).applyAxisAngle(Z, sway).applyAxisAngle(X, 0.05 * Math.sin(t * 0.7 + v.ph * 1.3));
        qa.setFromUnitVectors(UP, dir);
        qs.setFromAxisAngle(UP, v.spin);
        tmp.quaternion.copy(qa).multiply(qs);
        tmp.position.copy(v.base);
        tmp.scale.set(1, v.h, 1);
        tmp.updateMatrix();
        villusMesh.setMatrixAt(i, tmp.matrix); lactMesh.setMatrixAt(i, tmp.matrix);
        artMesh.setMatrixAt(i, tmp.matrix); venMesh.setMatrixAt(i, tmp.matrix);
        for (let k = 0; k < 3; k++) {
          base.copy(tmp.position).addScaledVector(dir, (0.35 + k * 0.5) * v.h);
          t2.position.copy(base); t2.quaternion.copy(tmp.quaternion); t2.updateMatrix();
          crossMesh.setMatrixAt(i * 3 + k, t2.matrix);
        }
      }
      villusMesh.instanceMatrix.needsUpdate = true; lactMesh.instanceMatrix.needsUpdate = true;
      artMesh.instanceMatrix.needsUpdate = true; venMesh.instanceMatrix.needsUpdate = true; crossMesh.instanceMatrix.needsUpdate = true;
    }
    placeVilli(0);

    // crypt openings between villus bases
    const cryptGeo = G(new THREE.CircleGeometry(0.12, 6));
    const crypts = new THREE.InstancedMesh(cryptGeo, B({ color: '#5a2330', side: THREE.DoubleSide }), N);
    for (let i = 0; i < N; i++) {
      const v = villi[i];
      const p = surf(v.phi + 0.035, v.z + 0.4, 0.01);
      tmp.position.copy(p); tmp.quaternion.setFromUnitVectors(Z, normalAt(v.phi + 0.035)); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      crypts.setMatrixAt(i, tmp.matrix);
    }
    root.add(crypts);

    // ---- nutrient particles drifting down from the lumen onto the villi (yellow: sugars/amino acids, white: fat droplets)
    const PN = 70;
    const partGeo = G(new THREE.IcosahedronGeometry(0.07, 0));
    const sugar = new THREE.InstancedMesh(partGeo, B({ color: '#ffd84a' }), PN);
    const fat = new THREE.InstancedMesh(partGeo, B({ color: '#fffbe8' }), Math.round(PN / 2));
    root.add(sugar, fat);
    const parts = [];
    const spawn = (p, life0) => {
      const v = villi[Math.floor(rnd() * N)];
      const tip = surf(v.phi, v.z).addScaledVector(normalAt(v.phi), VH * v.h * (0.4 + rnd() * 0.5));
      p.to = tip.add(new THREE.Vector3((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3));
      p.from = new THREE.Vector3(p.to.x * 0.6 + (rnd() - 0.5) * 2, 4.5 + rnd() * 2, p.to.z + (rnd() - 0.5) * 2);
      p.life = life0; p.dur = 4 + rnd() * 4;
    };
    for (let i = 0; i < PN + fat.count; i++) { const p = {}; spawn(p, rnd() * 6); parts.push(p); }
    const pos = new THREE.Vector3();
    function placeParticles(dt) {
      parts.forEach((p, i) => {
        p.life += dt;
        if (p.life > p.dur) spawn(p, 0);
        const u = Math.min(1, p.life / p.dur);
        pos.lerpVectors(p.from, p.to, u * u * (3 - 2 * u));
        const s = u > 0.92 ? (1 - u) / 0.08 : Math.min(1, p.life * 2);
        tmp.position.copy(pos); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(Math.max(0.001, s)); tmp.updateMatrix();
        if (i < PN) sugar.setMatrixAt(i, tmp.matrix); else fat.setMatrixAt(i - PN, tmp.matrix);
      });
      sugar.instanceMatrix.needsUpdate = true; fat.instanceMatrix.needsUpdate = true;
    }
    placeParticles(0);

    camera.position.set(5.5, 6.2, 9.5);
    camera.lookAt(0, 1.3, 0);

    const front = villi[Math.floor(COLS / 2) * ROWS + ROWS - 1];
    const tipOf = (v, f) => surf(v.phi, v.z).addScaledVector(normalAt(v.phi), VH * v.h * f).toArray();
    const labels = [
      { text: 'Villus', pos: tipOf(front, 1.0) },
      { text: 'Lacteal (absorbs fats)', pos: tipOf(villi[Math.floor(COLS / 2 + 2) * ROWS + ROWS - 1], 0.55) },
      { text: 'Capillary network', pos: tipOf(villi[Math.floor(COLS / 2 - 3) * ROWS + ROWS - 1], 0.4) },
      { text: 'Crypt', pos: surf(front.phi + 0.035, front.z + 0.4).toArray() },
      { text: 'Muscle layer', pos: [0, -1.0, DEPTH / 2] },
      { text: 'Submucosa', pos: [-2.3, -0.25, DEPTH / 2] },
      { text: 'Digested nutrients', pos: [0, 5, 0] },
    ];

    return {
      target: [0, 1.3, 0],
      labels,
      update(dt, t) { placeVilli(t); placeParticles(Math.min(dt, 0.1)); },
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
