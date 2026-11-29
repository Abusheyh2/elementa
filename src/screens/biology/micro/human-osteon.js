// Micro scene: an osteon (Haversian system) of compact bone, cut open to show concentric lamellae around the central
// canal with its blood vessels and nerve, osteocytes in lacunae linked by canaliculi, and a Volkmann's canal.
export default {
  id: 'human-osteon',
  title: 'Osteon (compact bone)',
  scale: '≈ 200 µm (osteon width)',
  caption: 'Compact bone is built of osteons: rings of mineralised lamellae around a central canal carrying blood vessels and a nerve, with bone cells (osteocytes) living in tiny lacunae linked by canaliculi.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#15131a');
    root.add(new THREE.HemisphereLight('#fffaf0', '#302838', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(4, 7, 5); root.add(sun);

    let seed = 61;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tmp = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0);

    const H = 4; const TOPY = H / 2;
    const CANAL = 0.3;
    const radii = [CANAL, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.68];
    const colA = M({ color: '#efe3c6', side: THREE.DoubleSide });
    const colB = M({ color: '#d9c49a', side: THREE.DoubleSide });
    const KEEP0 = Math.PI / 2; const KEEP = Math.PI * 1.5;        // a quarter wedge facing the camera is removed

    // outer surface and central canal wall
    const outer = new THREE.Mesh(G(new THREE.CylinderGeometry(radii[radii.length - 1], radii[radii.length - 1], H, 40, 1, true, KEEP0, KEEP)), M({ color: '#e6d5ae', side: THREE.DoubleSide }));
    root.add(outer);
    const canalWall = new THREE.Mesh(G(new THREE.CylinderGeometry(CANAL, CANAL, H, 20, 1, true)), M({ color: '#8a5a4a', side: THREE.DoubleSide }));
    root.add(canalWall);
    // lamellae: concentric rings on the top face, and stripes on both cut faces
    const cutGeo = G(new THREE.PlaneGeometry(1, 1));
    const cutA = new THREE.InstancedMesh(cutGeo, colA, radii.length * 2); const cutB = new THREE.InstancedMesh(cutGeo, colB, radii.length * 2);
    let na = 0; let nb = 0;
    for (let i = 0; i < radii.length - 1; i++) {
      const r0 = radii[i]; const r1 = radii[i + 1]; const mat = i % 2 ? colB : colA;
      const ring = new THREE.Mesh(G(new THREE.RingGeometry(r0, r1, 40, 1, 0, KEEP)), mat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = TOPY; root.add(ring);
      const target = i % 2 ? cutB : cutA;
      // cut face along +z (plane x = 0) and along +x (plane z = 0)
      tmp.position.set(0, 0, (r0 + r1) / 2); tmp.rotation.set(0, Math.PI / 2, 0); tmp.scale.set(r1 - r0, H, 1); tmp.updateMatrix();
      target.setMatrixAt(i % 2 ? nb++ : na++, tmp.matrix);
      tmp.position.set((r0 + r1) / 2, 0, 0); tmp.rotation.set(0, 0, 0); tmp.updateMatrix();
      target.setMatrixAt(i % 2 ? nb++ : na++, tmp.matrix);
    }
    cutA.count = na; cutB.count = nb;
    root.add(cutA, cutB);

    // Volkmann's canal: a sideways channel along the +x cut face, with a small vessel inside
    const VY = -0.9;
    const vk = new THREE.Mesh(G(new THREE.CylinderGeometry(0.13, 0.13, radii[radii.length - 1] - CANAL + 0.4, 10, 1)), M({ color: '#6e4438' }));
    vk.rotation.z = Math.PI / 2; vk.position.set((radii[radii.length - 1] + CANAL) / 2 + 0.2, VY, 0.005); root.add(vk);
    const vkVessel = new THREE.Mesh(G(new THREE.CylinderGeometry(0.06, 0.06, radii[radii.length - 1] - CANAL + 0.5, 6, 1)), M({ color: '#d63031' }));
    vkVessel.rotation.z = Math.PI / 2; vkVessel.position.copy(vk.position); vkVessel.position.z = 0.03; root.add(vkVessel);

    // contents of the central canal: artery, vein, nerve (sticking out of the top a little)
    const vessel = (x, z, r, color) => { const m = new THREE.Mesh(G(new THREE.CylinderGeometry(r, r, H + 0.8, 8, 1)), M({ color })); m.position.set(x, 0.4, z); root.add(m); return m; };
    vessel(0.1, 0.06, 0.08, '#d63031');
    vessel(-0.1, 0.02, 0.1, '#3d5fc4');
    vessel(0.02, -0.14, 0.045, '#f2d64b');

    // osteocytes in lacunae on the visible faces, with canaliculi radiating out
    const lac = []; // { p: Vector3, dir: Vector3 (radial), n: Vector3 (surface normal) }
    for (let i = 1; i < radii.length - 1; i++) {
      const r = radii[i];
      const nTop = Math.round(r * 7);
      for (let k = 0; k < nTop; k++) {               // on the top face
        const th = KEEP0 + (k + 0.5) * (KEEP / nTop) + (rnd() - 0.5) * 0.15;
        lac.push({ p: new THREE.Vector3(Math.sin(th) * r, TOPY + 0.01, Math.cos(th) * r), dir: new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), n: new THREE.Vector3(0, 1, 0) });
      }
      for (let k = 0; k < 3; k++) {                  // on each cut face
        const y = -1.5 + k * 1.2 + (rnd() - 0.5) * 0.3;
        lac.push({ p: new THREE.Vector3(0.01, y, r), dir: new THREE.Vector3(0, 0, 1), n: new THREE.Vector3(1, 0, 0) });
        lac.push({ p: new THREE.Vector3(r, y + 0.5, 0.01), dir: new THREE.Vector3(1, 0, 0), n: new THREE.Vector3(0, 0, 1) });
      }
    }
    const lacMesh = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(1, 0)), M({ color: '#5b3a6e' }), lac.length);
    const canMesh = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.008, 0.008, 1, 3, 1)), B({ color: '#6b4a5a' }), lac.length * 4);
    const q = new THREE.Quaternion(); const tang = new THREE.Vector3(); const dd = new THREE.Vector3();
    lac.forEach((L, i) => {
      tang.crossVectors(L.n, L.dir).normalize();          // along the lamella
      tmp.position.copy(L.p); q.setFromUnitVectors(UP, L.n); tmp.quaternion.copy(q);
      // flattened lens shape lying along the lamella
      tmp.scale.set(0.06, 0.02, 0.06); tmp.updateMatrix();
      lacMesh.setMatrixAt(i, tmp.matrix);
      for (let k = 0; k < 4; k++) {
        const ang = (k < 2 ? 0 : Math.PI) + (k % 2 ? 0.5 : -0.5) + (rnd() - 0.5) * 0.4;
        dd.copy(L.dir).multiplyScalar(Math.cos(ang)).addScaledVector(tang, Math.sin(ang) * 0.6).normalize();
        tmp.position.copy(L.p).addScaledVector(dd, 0.09); tmp.quaternion.setFromUnitVectors(UP, dd); tmp.scale.set(1, 0.14, 1); tmp.updateMatrix();
        canMesh.setMatrixAt(i * 4 + k, tmp.matrix);
      }
    });
    root.add(lacMesh, canMesh);

    // neighbouring osteons (whole, shorter), embedded in interstitial bone
    const nbrs = [[-3.0, -0.6, 1.3], [-1.2, -3.0, 1.2], [2.2, -2.5, 1.25], [-2.6, 2.4, 1.15]];
    nbrs.forEach(([x, z, R], j) => {
      const h = H - 0.6 - j * 0.15;
      const body = new THREE.Mesh(G(new THREE.CylinderGeometry(R, R, h, 28, 1)), M({ color: '#e2cfa3' }));
      body.position.set(x, -0.3 - j * 0.075, z); root.add(body);
      for (let k = 0; k < 4; k++) {
        const r0 = 0.25 + k * (R - 0.25) / 4; const r1 = 0.25 + (k + 1) * (R - 0.25) / 4;
        const ring = new THREE.Mesh(G(new THREE.RingGeometry(r0, r1, 28, 1)), k % 2 ? colB : colA);
        ring.rotation.x = -Math.PI / 2; ring.position.set(x, body.position.y + h / 2 + 0.005, z); root.add(ring);
      }
      const hole = new THREE.Mesh(G(new THREE.CircleGeometry(0.25, 12)), M({ color: '#6e4438' }));
      hole.rotation.x = -Math.PI / 2; hole.position.set(x, body.position.y + h / 2 + 0.006, z); root.add(hole);
    });

    // blood flowing in the central canal (up the artery, down the vein)
    const DOTS = 12;
    const dots = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.05, 0)), B({ color: '#ffd0d0' }), DOTS);
    root.add(dots);
    function animate(t) {
      for (let i = 0; i < DOTS; i++) {
        const up = i % 2 === 0;
        const u = ((t * 0.25 + i / DOTS) % 1 + 1) % 1;
        const y = -H / 2 - 0.1 + (up ? u : 1 - u) * (H + 0.8);
        tmp.position.set(up ? 0.1 : -0.1, y, up ? 0.06 + 0.09 : 0.02 + 0.11); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(1); tmp.updateMatrix();
        dots.setMatrixAt(i, tmp.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(4.8, 4.6, 6.8);
    camera.lookAt(0, 0.2, 0);

    const labels = [
      { text: 'Osteon (Haversian system)', pos: [-1.2, TOPY, -1.2] },
      { text: 'Central canal', pos: [0, TOPY + 0.45, 0] },
      { text: 'Lamellae', pos: [0, 0.6, 1.2] },
      { text: 'Osteocyte in lacuna', pos: lac[lac.length - 1].p.toArray() },
      { text: 'Canaliculi', pos: [Math.sin(2.4) * 1.1, TOPY, Math.cos(2.4) * 1.1] },
      { text: 'Volkmann’s canal', pos: [1.5, VY, 0.1] },
      { text: 'Artery, vein and nerve', pos: [0.1, TOPY + 0.8, 0.06] },
    ];

    return {
      target: [0, 0.2, 0],
      labels,
      update(dt, t) { animate(t); },
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
