// Micro scene: a lengthwise cut-away of a vascular bundle. Left: xylem vessels (dead, hollow, ringed with lignin)
// with water rising. Right: phloem sieve tubes with sieve plates and companion cells, with sugar flowing down.
export default {
  id: 'life-xylem-phloem',
  title: 'Xylem and phloem',
  scale: '≈ 100 µm',
  caption: 'Xylem vessels are stacks of dead, hollow cells strengthened by lignin rings; water and minerals are pulled up through them. Phloem sieve tubes are living cells joined by perforated sieve plates; companion cells help load sugar that flows to where it is needed.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0d1612');
    const O = new THREE.Object3D();
    let seed = 17; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const H = 6; const Y0 = -3;
    const XY = [[-1.7, 0.42], [-0.75, 0.36]];      // xylem vessel x, radius
    const PH = [0.6, 0.3]; const CC = [1.15, 0.13]; // sieve tube, companion cell

    // xylem vessels: open-ended cylinders (vessel elements) with lignin rings and perforation rims
    const vesselMat = TM('#9fc6e8', 0.28, { side: THREE.DoubleSide });
    const ringList = []; const rimList = [];
    XY.forEach(([x, r]) => {
      for (let k = 0; k < 4; k++) {
        const v = new THREE.Mesh(G(new THREE.CylinderGeometry(r, r, 1.46, 12, 1, true)), vesselMat);
        v.position.set(x, Y0 + 0.75 + k * 1.5, 0); root.add(v);
        rimList.push([x, Y0 + k * 1.5, r]);
        for (let j = 1; j < 6; j++) ringList.push([x, Y0 + k * 1.5 + j * 0.25, r]);
      }
    });
    const rings = new THREE.InstancedMesh(G(new THREE.TorusGeometry(1, 0.06, 4, 14)), M('#7a5230'), ringList.length);
    ringList.forEach(([x, y, r], i) => { O.position.set(x, y, 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(r, r, 1); O.updateMatrix(); rings.setMatrixAt(i, O.matrix); });
    root.add(rings);
    const rims = new THREE.InstancedMesh(G(new THREE.TorusGeometry(1, 0.1, 4, 14)), M('#5a3a20'), rimList.length);
    rimList.forEach(([x, y, r], i) => { O.position.set(x, y, 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(r, r, 1.4); O.updateMatrix(); rims.setMatrixAt(i, O.matrix); });
    root.add(rims);

    // phloem: sieve tube elements (living), sieve plates, companion cells with nuclei
    const sieveMat = TM('#bde3a3', 0.3, { side: THREE.DoubleSide });
    const plateMat = M('#5f8f3a');
    const ccMat = TM('#9ccc65', 0.55);
    const nucMat = M('#8a5cd6');
    for (let k = 0; k < 4; k++) {
      const y = Y0 + 0.75 + k * 1.5;
      const s = new THREE.Mesh(G(new THREE.CylinderGeometry(PH[1], PH[1], 1.46, 10, 1, true)), sieveMat); s.position.set(PH[0], y, 0); root.add(s);
      const plate = new THREE.Mesh(G(new THREE.CylinderGeometry(PH[1], PH[1], 0.05, 10)), plateMat); plate.position.set(PH[0], Y0 + k * 1.5, 0); root.add(plate);
      const cc = new THREE.Mesh(G(new THREE.CapsuleGeometry(CC[1], 1.1, 2, 8)), ccMat); cc.position.set(CC[0], y, 0); root.add(cc);
      const n = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.08, 0)), nucMat); n.position.set(CC[0], y + 0.2, 0); root.add(n);
    }
    const topPlate = new THREE.Mesh(G(new THREE.CylinderGeometry(PH[1], PH[1], 0.05, 10)), plateMat); topPlate.position.set(PH[0], Y0 + H, 0); root.add(topPlate);
    // sieve pores: dark dots on the plates
    const pores = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 5)), M('#1d2a14'), 5 * 5);
    let pi = 0;
    for (let k = 0; k <= 4; k++) for (let j = 0; j < 5; j++) {
      const a = j * 1.26; const rr = j === 0 ? 0 : 0.17;
      O.position.set(PH[0] + rr * Math.cos(a), Y0 + k * 1.5, rr * Math.sin(a)); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); pores.setMatrixAt(pi++, O.matrix);
    }
    root.add(pores);
    // a few parenchyma cells and the cambium strip between xylem and phloem
    const cam = new THREE.Mesh(G(new THREE.BoxGeometry(0.16, H, 0.7)), TM('#e7f0a0', 0.35)); cam.position.set(-0.1, 0, 0); root.add(cam);

    // flows: water (blue) up xylem, sugar (orange) down phloem
    const mk = (color, n, size) => { const im = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(size, 0)), M(color), n); im.frustumCulled = false; root.add(im); return im; };
    const NW = 36; const NS = 18;
    const water = mk('#4fb3ff', NW, 0.07); const sugar = mk('#ffb347', NS, 0.06);
    const W = Array.from({ length: NW }, (_, i) => ({ v: i % 2, ph: rnd(), a: rnd() * 6.28, r: rnd() * 0.22 }));
    const S = Array.from({ length: NS }, () => ({ ph: rnd(), a: rnd() * 6.28, r: rnd() * 0.15 }));
    const set = (im, i, x, y, z) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
    const update = (dt, t) => {
      W.forEach((p, i) => { const u = (t * 0.12 + p.ph) % 1; set(water, i, XY[p.v][0] + p.r * Math.cos(p.a), Y0 + u * H, p.r * Math.sin(p.a)); });
      S.forEach((p, i) => { const u = (t * 0.06 + p.ph) % 1; set(sugar, i, PH[0] + p.r * Math.cos(p.a), Y0 + H - u * H, p.r * Math.sin(p.a)); });
      water.instanceMatrix.needsUpdate = true; sugar.instanceMatrix.needsUpdate = true;
    };
    update(0, 0);

    camera.position.set(3.2, 1.4, 7.4);
    camera.lookAt(-0.3, 0, 0);
    return {
      update,
      target: [-0.3, 0, 0],
      labels: [
        { text: 'Xylem vessel (dead, hollow)', pos: [-1.7, 2.2, 0.42] },
        { text: 'Lignin rings', pos: [-0.75, -1.25, 0.36] },
        { text: 'Water and minerals rise', pos: [-1.2, 2.9, 0] },
        { text: 'Sieve tube (living)', pos: [0.6, 1.6, 0.3] },
        { text: 'Sieve plate', pos: [0.6, 0, 0.3] },
        { text: 'Companion cell', pos: [1.15, -0.5, 0.13] },
        { text: 'Sugar flows to roots and fruits', pos: [0.6, -2.6, 0] },
        { text: 'Cambium', pos: [-0.1, -2.2, 0.35] },
      ],
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
