// Micro scene: a leaf (mesophyll) plant cell with its neighbours. Chloroplasts stream around the big central vacuole.
export default {
  id: 'life-plant-cell',
  title: 'Plant cell',
  scale: '≈ 50 µm',
  caption: 'A box-like plant cell: a stiff cellulose wall, a huge water-filled vacuole that keeps the cell firm, and green chloroplasts carried around the edge by streaming cytoplasm.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0c1a12');
    const mesh = (geo, mat, p = [0, 0, 0], parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); parent.add(m); return m; };
    const O = new THREE.Object3D();

    // cell wall: translucent box + crisp edges; neighbour cells drawn as edge outlines only
    const W = 4, H = 3, D = 3;
    mesh(G(new THREE.BoxGeometry(W, H, D)), TM('#8bc34a', 0.16, { side: THREE.DoubleSide }));
    const edgeMat = new THREE.LineBasicMaterial({ color: '#5f8f2a' }); mats.push(edgeMat);
    const edges = G(new THREE.EdgesGeometry(G(new THREE.BoxGeometry(W, H, D))));
    root.add(new THREE.LineSegments(edges, edgeMat));
    const nbMat = new THREE.LineBasicMaterial({ color: '#2f5a24' }); mats.push(nbMat);
    [[-W, 0, 0], [0, 0, -D], [0, H, 0]].forEach((p) => { const l = new THREE.LineSegments(edges, nbMat); l.position.set(p[0], p[1], p[2]); root.add(l); });
    // membrane just inside the wall
    mesh(G(new THREE.BoxGeometry(W - 0.16, H - 0.16, D - 0.16)), TM('#d9f2c4', 0.1));
    // plasmodesmata: little channels through the wall to the neighbour
    const pdGeo = G(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6));
    const pdMat = M('#3e6b2a');
    [[0.6, 0.3], [-0.5, -0.6], [0.1, 0.8]].forEach(([y, z]) => { const m = mesh(pdGeo, pdMat, [-W / 2, y, z]); m.rotation.z = Math.PI / 2; });

    // central vacuole
    const vac = mesh(G(new THREE.SphereGeometry(1, 20, 14)), TM('#7fc8f0', 0.32));
    vac.scale.set(1.55, 1.1, 1.1);
    // nucleus pushed to the side, with nucleolus
    const nuc = mesh(G(new THREE.IcosahedronGeometry(0.42, 1)), M('#8a5cd6'), [1.45, 0.9, 0.85]);
    mesh(G(new THREE.IcosahedronGeometry(0.15, 0)), M('#4a2a8a'), [0.12, 0.12, 0.3], nuc);
    // golgi stack
    const golgiMat = M('#ffd166');
    for (let i = 0; i < 4; i++) { const g = mesh(G(new THREE.CylinderGeometry(0.22 - i * 0.02, 0.22 - i * 0.02, 0.03, 10)), golgiMat, [-1.5, -1.05 + i * 0.06, 1.1]); g.rotation.x = 0.3; }
    // mitochondria
    const mito = new THREE.InstancedMesh(G(new THREE.CapsuleGeometry(0.07, 0.2, 2, 6)), M('#ff8a5c'), 6);
    [[-1.7, 1.2, -1.1], [1.7, -1.2, -1.0], [-1.7, -1.2, 0.2], [0.4, 1.25, -1.2], [1.75, 0.2, -1.2], [-0.8, -1.25, -1.2]].forEach((p, i) => {
      O.position.set(p[0], p[1], p[2]); O.rotation.set(i, i * 0.7, 0.4); O.updateMatrix(); mito.setMatrixAt(i, O.matrix);
    });
    root.add(mito);

    // chloroplasts streaming in the thin layer of cytoplasm around the vacuole (cyclosis)
    const N = 18;
    const chl = new THREE.InstancedMesh(G(new THREE.SphereGeometry(1, 10, 6)), M('#2e9e3e'), N);
    chl.frustumCulled = false;
    root.add(chl);
    const zs = []; const ph = [];
    for (let i = 0; i < N; i++) { zs.push(-1.05 + (i % 6) * 0.42); ph.push((i / N) * Math.PI * 2 * 3.1); }
    const place = (t) => {
      for (let i = 0; i < N; i++) {
        const a = ph[i] + t * 0.18;
        O.position.set(1.76 * Math.cos(a), 1.27 * Math.sin(a), zs[i]);
        O.rotation.set(0, 0, a + Math.PI / 2);
        O.scale.set(0.24, 0.1, 0.16);
        O.updateMatrix(); chl.setMatrixAt(i, O.matrix);
      }
      chl.instanceMatrix.needsUpdate = true;
    };
    place(0);

    camera.position.set(4.6, 3.4, 6.2);
    camera.lookAt(0, 0, 0);
    return {
      update(dt, t) { place(t); nuc.rotation.y = t * 0.1; },
      labels: [
        { text: 'Cell wall (cellulose)', pos: [W / 2, H / 2, D / 2] },
        { text: 'Central vacuole', pos: [0, 1.1, 0] },
        { text: 'Chloroplast', pos: [1.76, 0, 1.05] },
        { text: 'Nucleus', pos: [1.45, 1.32, 0.85] },
        { text: 'Mitochondrion', pos: [-1.7, -1.2, 0.2] },
        { text: 'Golgi apparatus', pos: [-1.5, -0.9, 1.1] },
        { text: 'Plasmodesmata', pos: [-W / 2, 0.6, 0.3] },
        { text: 'Neighbouring cell', pos: [-W, H / 2, D / 2] },
      ],
      dispose() {
        scene.remove(root);
        mito.dispose(); chl.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
