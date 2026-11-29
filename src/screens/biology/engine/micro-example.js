// Example micro scene: a generic animal cell (cut-away). Reference implementation of the micro-scene
// format in CONTRACT.md and the fallback demo for close-ups that are not built yet.
export default {
  id: 'micro-example',
  title: 'Animal cell',
  scale: '≈ 20 µm',
  caption: 'A cut-away animal cell: the nucleus holds DNA, mitochondria release energy, and the ER and Golgi build and ship proteins.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#0b1a22');
    scene.add(new THREE.HemisphereLight('#eaf6ff', '#2a2440', 1.6));
    const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(3, 4, 5); scene.add(sun);

    // membrane: 3/4 sphere so we can see inside, plus a thin cytoplasm fill
    const membrane = new THREE.Mesh(G(new THREE.SphereGeometry(2, 24, 16, 0, Math.PI * 1.5)),
      M({ color: '#7ee0a8', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    membrane.rotation.y = Math.PI * 0.25;
    root.add(membrane);
    const cyto = new THREE.Mesh(G(new THREE.SphereGeometry(1.94, 20, 14, 0, Math.PI * 1.5)),
      M({ color: '#2f6f63', transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false }));
    cyto.rotation.y = Math.PI * 0.25;
    root.add(cyto);

    // nucleus + nucleolus + nuclear pores
    const nucleus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.75, 2)), M({ color: '#8a5cd6' }));
    nucleus.position.set(-0.15, 0.05, -0.1);
    root.add(nucleus);
    const nucleolus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.3, 1)), M({ color: '#4a2a8a' }));
    nucleolus.position.set(0.25, 0.25, 0.55);
    nucleus.add(nucleolus);

    // rough ER: stacked partial tori hugging the nucleus
    const erMat = M({ color: '#d47bd0' });
    for (let i = 0; i < 4; i++) {
      const er = new THREE.Mesh(G(new THREE.TorusGeometry(0.95 + i * 0.13, 0.04, 5, 28, Math.PI * 1.1)), erMat);
      er.position.copy(nucleus.position);
      er.rotation.set(Math.PI / 2 + 0.2, 0, 2.6 + i * 0.05);
      root.add(er);
    }

    // golgi: curved flattened stack
    const golgiMat = M({ color: '#ffd166' });
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Mesh(G(new THREE.TorusGeometry(0.5 - i * 0.04, 0.045, 4, 16, Math.PI * 0.8)), golgiMat);
      g.position.set(0.95 + i * 0.09, -0.55, 0.65);
      g.rotation.set(0.3, -0.6, 3.6);
      g.scale.set(1, 1, 0.5);
      root.add(g);
    }

    // mitochondria (instanced capsules) with seeded placement
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const mitoGeo = G(new THREE.CapsuleGeometry(0.11, 0.32, 3, 8));
    const mito = new THREE.InstancedMesh(mitoGeo, M({ color: '#ff8a5c' }), 9);
    const tmp = new THREE.Object3D();
    const mitoPos = [];
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2; const y = (rnd() - 0.5) * 2; const r = 1.25 + rnd() * 0.4;
      tmp.position.set(Math.cos(a) * r, y * 0.9, Math.sin(a) * r);
      tmp.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      tmp.updateMatrix();
      mito.setMatrixAt(i, tmp.matrix);
      mitoPos.push(tmp.position.clone());
    }
    root.add(mito);

    // lysosomes + ribosomes
    const lyso = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.11, 0)), M({ color: '#ff5c8a' }), 5);
    for (let i = 0; i < 5; i++) {
      const a = rnd() * Math.PI * 2;
      tmp.position.set(Math.cos(a) * 1.1, (rnd() - 0.5) * 1.6, Math.sin(a) * 1.1);
      tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); lyso.setMatrixAt(i, tmp.matrix);
    }
    root.add(lyso);
    const RIBO = 160;
    const ribo = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.03, 0)), new THREE.MeshBasicMaterial({ color: '#e8ecff' }), RIBO);
    mats.push(ribo.material);
    const riboBase = [];
    for (let i = 0; i < RIBO; i++) {
      const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.95 + rnd() * 0.85);
      riboBase.push(v);
    }
    root.add(ribo);

    // centrioles
    const cMat = M({ color: '#7fd0ff' });
    const cGeo = G(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 9));
    const c1 = new THREE.Mesh(cGeo, cMat); c1.position.set(0.7, 0.75, -0.6); root.add(c1);
    const c2 = new THREE.Mesh(cGeo, cMat); c2.position.set(0.78, 0.75, -0.6); c2.rotation.z = Math.PI / 2; root.add(c2);

    camera.position.set(3.4, 2.1, 4.2);
    camera.lookAt(0, 0, 0);

    return {
      update(dt, t) {
        for (let i = 0; i < RIBO; i++) {
          const b = riboBase[i];
          tmp.position.set(b.x + Math.sin(t * 0.8 + i) * 0.02, b.y + Math.cos(t * 0.7 + i * 1.3) * 0.02, b.z);
          tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); ribo.setMatrixAt(i, tmp.matrix);
        }
        ribo.instanceMatrix.needsUpdate = true;
        nucleus.rotation.y = t * 0.05;
      },
      labels: [
        { text: 'Nucleus', pos: [-0.15, 0.85, -0.1] },
        { text: 'Mitochondrion', pos: mitoPos[0].toArray() },
        { text: 'Golgi apparatus', pos: [1.1, -0.55, 0.7] },
        { text: 'Rough ER', pos: [-1.0, 0.2, 0.4] },
        { text: 'Cell membrane', pos: [0, 2, 0] },
        { text: 'Centrioles', pos: [0.74, 0.9, -0.6] },
      ],
      dispose() {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        scene.remove(root);
      },
    };
  },
};
