// Micro scene: a slice through a leaf blade, top to bottom: cuticle, upper epidermis, palisade mesophyll,
// spongy mesophyll around a vein, lower epidermis with a stoma. CO₂ drifts in, water vapour drifts out.
export default {
  id: 'life-leaf-cross-section',
  title: 'Leaf cross-section',
  scale: '≈ 0.2 mm thick',
  caption: 'Light enters from above into column-shaped palisade cells crowded with chloroplasts; below, loosely packed spongy cells leave air spaces that connect to a stoma, where CO₂ enters and water vapour escapes. A vein brings water and carries sugar away.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const B = (color, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, ...o }); mats.push(m); return m; };
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0c1712');
    const O = new THREE.Object3D();
    let seed = 4; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const inst = (geo, mat, list, fn) => {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      list.forEach((p, i) => { O.position.set(p[0], p[1], p[2]); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); if (fn) fn(p, i); O.updateMatrix(); im.setMatrixAt(i, O.matrix); });
      root.add(im); return im;
    };
    const VEIN = [-1.2, -0.15];
    const STOMA = [0.75, -1.05];

    // cuticles
    const cut = new THREE.Mesh(G(new THREE.BoxGeometry(6.2, 0.06, 2.2)), TM('#e8f5c8', 0.45)); cut.position.y = 1.47; root.add(cut);
    const cut2 = new THREE.Mesh(G(new THREE.BoxGeometry(6.2, 0.04, 2.2)), TM('#e8f5c8', 0.35)); cut2.position.y = -1.18; root.add(cut2);
    // epidermis
    const up = []; const low = [];
    for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) {
      const x = -2.75 + i * 0.5; const z = -0.75 + k * 0.5;
      up.push([x, 1.3, z]);
      if (!(i === 7 && (k === 1 || k === 2))) low.push([x, -1.05, z]);
    }
    const epiGeo = G(new THREE.BoxGeometry(0.47, 0.24, 0.47));
    inst(epiGeo, M('#dff0c0'), up);
    inst(G(new THREE.BoxGeometry(0.47, 0.18, 0.47)), M('#d6ebb6'), low);
    // palisade mesophyll + chloroplasts
    const pal = []; const chl = [];
    for (let i = 0; i < 15; i++) for (let k = 0; k < 5; k++) {
      const p = [-2.8 + i * 0.4, 0.72, -0.8 + k * 0.4]; pal.push(p);
      for (let c = 0; c < 3; c++) { const a = c * 2.1 + i + k; chl.push([p[0] + 0.12 * Math.cos(a), p[1] - 0.22 + c * 0.22, p[2] + 0.12 * Math.sin(a)]); }
    }
    inst(G(new THREE.CapsuleGeometry(0.17, 0.5, 2, 8)), TM('#8fd16a', 0.55), pal);
    inst(G(new THREE.IcosahedronGeometry(0.055, 0)), M('#1f7a2c'), chl);
    // spongy mesophyll (loose, with air spaces)
    const sp = []; const spChl = [];
    for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) for (let l = 0; l < 2; l++) {
      const p = [-2.7 + i * 0.6 + (rnd() - 0.5) * 0.25, -0.62 + l * 0.45 + (rnd() - 0.5) * 0.12, -0.75 + k * 0.5 + (rnd() - 0.5) * 0.15];
      if (Math.hypot(p[0] - VEIN[0], p[1] - VEIN[1]) < 0.75) continue;
      if (Math.abs(p[0] - STOMA[0]) < 0.35 && p[1] < -0.4 && Math.abs(p[2]) < 0.45) continue;
      p.push(0.17 + rnd() * 0.08); sp.push(p);
      spChl.push([p[0] + 0.1, p[1] + 0.05, p[2] + 0.08]);
    }
    inst(G(new THREE.IcosahedronGeometry(1, 1)), TM('#b6e08e', 0.6), sp, (p) => { O.scale.set(p[3], p[3] * 0.85, p[3]); });
    inst(G(new THREE.IcosahedronGeometry(0.05, 0)), M('#2a8a35'), spChl);
    // vein: bundle sheath ring, xylem (top), phloem (bottom), running along z
    const sheath = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; sheath.push([VEIN[0] + 0.48 * Math.cos(a), VEIN[1] + 0.42 * Math.sin(a), 0]); }
    const alongZ = () => { O.rotation.set(Math.PI / 2, 0, 0); };
    inst(G(new THREE.CylinderGeometry(0.13, 0.13, 2.2, 7)), M('#c6e3a0'), sheath, alongZ);
    inst(G(new THREE.CylinderGeometry(0.09, 0.09, 2.24, 8, 1, true)), M('#5d8fc4', { side: THREE.DoubleSide }), [[-1.38, 0.0, 0], [-1.18, 0.07, 0], [-0.98, 0.0, 0], [-1.2, -0.1, 0]], alongZ);
    inst(G(new THREE.CylinderGeometry(0.06, 0.06, 2.22, 6)), M('#e6a23c'), [[-1.4, -0.32, 0], [-1.25, -0.38, 0], [-1.1, -0.36, 0], [-0.98, -0.28, 0], [-1.32, -0.24, 0], [-1.1, -0.24, 0]], alongZ);
    // stoma: two kidney-shaped guard cells (half tori) around a pore
    const gcGeo = G(new THREE.TorusGeometry(0.2, 0.085, 6, 10, Math.PI));
    const gcMat = M('#7fcf5a');
    const gc1 = new THREE.Mesh(gcGeo, gcMat); gc1.rotation.x = -Math.PI / 2;
    const gc2 = new THREE.Mesh(gcGeo, gcMat); gc2.rotation.set(-Math.PI / 2, 0, Math.PI);
    [gc1, gc2].forEach((g) => { g.position.set(STOMA[0], STOMA[1], 0); root.add(g); });

    // light rays
    const rayMat = B('#fff4a0', { transparent: true, opacity: 0.35, depthWrite: false });
    const rayGeo = G(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5));
    [-2.2, -0.6, 1.0, 2.4].forEach((x) => { const r = new THREE.Mesh(rayGeo, rayMat); r.position.set(x, 2.3, 0.3); root.add(r); });
    // gas particles
    const mk = (color, n) => { const im = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.05, 0)), M(color), n); im.frustumCulled = false; root.add(im); return im; };
    const co2 = mk('#a5adb6', 10); const h2o = mk('#6ec6ff', 10);
    const P = Array.from({ length: 10 }, () => ({ ph: rnd(), dx: (rnd() - 0.5) * 1.6, dz: (rnd() - 0.5) * 1.2 }));
    const set = (im, i, x, y, z, s) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.set(s, s, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
    const update = (dt, t) => {
      const open = 0.5 + 0.5 * Math.sin(t * 0.6);
      gc1.position.z = -0.02 - open * 0.06; gc2.position.z = 0.02 + open * 0.06;
      P.forEach((p, i) => {
        const u = (t * 0.2 + p.ph) % 1;
        const k = u < 0.4 ? 0 : (u - 0.4) / 0.6;
        set(co2, i, STOMA[0] + p.dx * k, -1.9 + u * 1.6, p.dz * k, open > 0.15 ? Math.min(1, (1 - u) * 6) : 0);
        const v = (t * 0.2 + p.ph + 0.5) % 1;
        const j = v < 0.6 ? 1 - v / 0.6 : 0;
        set(h2o, i, STOMA[0] + p.dx * j * 0.8, -0.35 - v * 1.6, p.dz * j * 0.8, open > 0.15 ? Math.min(1, v * 8, (1 - v) * 4) : 0);
      });
      co2.instanceMatrix.needsUpdate = true; h2o.instanceMatrix.needsUpdate = true;
      rayMat.opacity = 0.25 + 0.15 * Math.sin(t * 2);
    };
    update(0, 0);

    camera.position.set(4.2, 2.6, 6.4);
    camera.lookAt(0, 0.1, 0);
    return {
      update,
      target: [0, 0.1, 0],
      labels: [
        { text: 'Waxy cuticle', pos: [2.6, 1.5, 1.1] },
        { text: 'Upper epidermis', pos: [-2.75, 1.3, 1.0] },
        { text: 'Palisade mesophyll', pos: [2.4, 0.72, 0.9] },
        { text: 'Spongy mesophyll', pos: [2.1, -0.4, 0.8] },
        { text: 'Air space', pos: [0.75, -0.6, 0.0] },
        { text: 'Xylem (water)', pos: [-1.18, 0.07, 1.1] },
        { text: 'Phloem (sugar)', pos: [-1.25, -0.38, 1.1] },
        { text: 'Guard cells', pos: [0.75, -1.1, 0.25] },
        { text: 'Stoma: CO₂ in, water out', pos: [0.75, -1.7, 0] },
        { text: 'Sunlight', pos: [-0.6, 3.0, 0.3] },
      ],
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
