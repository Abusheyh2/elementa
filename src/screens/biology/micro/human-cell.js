// Micro scene: a generalised human cell, cut open — membrane, nucleus with nucleolus and nuclear pores, rough and
// smooth ER, Golgi apparatus shipping vesicles to the membrane, mitochondria, lysosomes, centrioles and cytoskeleton.
export default {
  id: 'human-cell',
  title: 'Human cell',
  scale: '≈ 20 µm',
  caption: 'A cut-away human cell: DNA in the nucleus directs the cell, ribosomes on the rough ER build proteins, the Golgi packs them into vesicles, and mitochondria supply the energy.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#0c1620');
    root.add(new THREE.HemisphereLight('#eef8ff', '#2a2440', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(4, 6, 6); root.add(sun);

    let seed = 83;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const tmp = new THREE.Object3D();
    const randIn = (r) => { let v; do { v = V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (v.lengthSq() > 1); return v.multiplyScalar(r); };

    // cut-away: the quarter facing +x/+z is removed (sphere phi from PI to 2.5 PI)
    const CUT0 = Math.PI; const CUT = Math.PI * 1.5;
    const CR = 3;
    const membrane = new THREE.Mesh(G(new THREE.SphereGeometry(CR, 32, 20, CUT0, CUT)), M({ color: '#6fd3a8', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    membrane.renderOrder = 4; root.add(membrane);
    const inner = new THREE.Mesh(G(new THREE.SphereGeometry(CR - 0.08, 28, 18, CUT0, CUT)), M({ color: '#2f6f63', transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false }));
    root.add(inner);
    // membrane proteins dotted on the surface
    const MP = 70;
    const prot = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.07, 0)), M({ color: '#ffd166' }), MP);
    for (let i = 0; i < MP; i++) {
      let d; do { d = randIn(1).normalize(); } while (d.x > 0 && d.z > 0);
      tmp.position.copy(d).multiplyScalar(CR); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); prot.setMatrixAt(i, tmp.matrix);
    }
    root.add(prot);

    // nucleus: double envelope (cut the same way), nucleolus, chromatin, nuclear pores
    const NC = V(-0.4, 0.2, -0.4); const NR = 1.05;
    const env = new THREE.Mesh(G(new THREE.SphereGeometry(NR, 24, 16, CUT0, CUT)), M({ color: '#8a5cd6', side: THREE.DoubleSide }));
    env.position.copy(NC); root.add(env);
    const env2 = new THREE.Mesh(G(new THREE.SphereGeometry(NR - 0.06, 24, 16, CUT0, CUT)), M({ color: '#6a3fb8', side: THREE.DoubleSide }));
    env2.position.copy(NC); root.add(env2);
    const nucleoplasm = new THREE.Mesh(G(new THREE.SphereGeometry(NR - 0.08, 20, 14, CUT0, CUT)), M({ color: '#3a2470', side: THREE.BackSide }));
    nucleoplasm.position.copy(NC); root.add(nucleoplasm);
    const nucleolus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.36, 1)), M({ color: '#2b1557' }));
    nucleolus.position.copy(NC).add(V(0.25, 0.1, 0.2)); root.add(nucleolus);
    const CH = 26;
    const chrom = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.09, 0)), M({ color: '#c58cf0' }), CH);
    for (let i = 0; i < CH; i++) { tmp.position.copy(NC).add(randIn(0.8)); tmp.rotation.set(rnd() * 3, rnd() * 3, 0); tmp.scale.set(1.8, 0.6, 0.6); tmp.updateMatrix(); chrom.setMatrixAt(i, tmp.matrix); }
    root.add(chrom);
    const PORES = 34;
    const pores = new THREE.InstancedMesh(G(new THREE.TorusGeometry(0.06, 0.02, 3, 8)), M({ color: '#f0d0ff' }), PORES);
    for (let i = 0; i < PORES; i++) {
      let d; do { d = randIn(1).normalize(); } while (d.x > 0 && d.z > 0);
      tmp.position.copy(NC).addScaledVector(d, NR + 0.005); tmp.quaternion.setFromUnitVectors(V(0, 0, 1), d); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); pores.setMatrixAt(i, tmp.matrix);
    }
    root.add(pores);

    // rough ER: curved sheets wrapped around part of the nucleus, studded with ribosomes
    const erMat = M({ color: '#e07bc8', side: THREE.DoubleSide });
    const RIB = [];
    for (let k = 0; k < 3; k++) {
      const r = NR + 0.25 + k * 0.17;
      const sheet = new THREE.Mesh(G(new THREE.SphereGeometry(r, 20, 10, Math.PI * 1.05, Math.PI * 0.75, Math.PI * 0.3, Math.PI * 0.45)), erMat);
      sheet.position.copy(NC); root.add(sheet);
      for (let i = 0; i < 40; i++) {
        const phi = Math.PI * 1.05 + rnd() * Math.PI * 0.75; const th = Math.PI * 0.3 + rnd() * Math.PI * 0.45;
        const d = V(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
        RIB.push(NC.clone().addScaledVector(d, r + 0.03));
      }
    }
    const FREE = 90;
    for (let i = 0; i < FREE; i++) { const p = randIn(CR - 0.3); if (p.distanceTo(NC) > NR + 0.15) RIB.push(p); }
    const ribo = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.035, 0)), B({ color: '#3b2a5c' }), RIB.length);
    RIB.forEach((p, i) => { tmp.position.copy(p); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); ribo.setMatrixAt(i, tmp.matrix); });
    root.add(ribo);
    // smooth ER: winding tubules
    const serMat = M({ color: '#f3a9d6' });
    for (let k = 0; k < 3; k++) {
      const pts = []; const c = V(-1.3 + k * 0.2, -1.2 + k * 0.25, 0.6 + k * 0.2);
      for (let i = 0; i < 7; i++) pts.push(c.clone().add(V(Math.sin(i * 1.3 + k) * 0.35, i * 0.08, Math.cos(i * 1.7 + k) * 0.35)));
      root.add(new THREE.Mesh(G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 5, false)), serMat));
    }

    // Golgi apparatus: a curved stack of flattened sacs
    const GOLGI = V(1.2, -0.6, 0.4);
    const golgiMat = M({ color: '#ffb347' });
    for (let i = 0; i < 5; i++) {
      const sac = new THREE.Mesh(G(new THREE.TorusGeometry(0.55 - i * 0.05, 0.06, 4, 16, Math.PI * 0.85)), golgiMat);
      sac.position.copy(GOLGI).add(V(i * 0.11, i * 0.04, 0)); sac.rotation.set(0.4, -0.9, 3.5); sac.scale.set(1, 1, 0.55); root.add(sac);
    }
    // vesicles budding from the Golgi and travelling to the membrane
    const VN = 9;
    const ves = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.1, 1)), M({ color: '#ffd58a' }), VN);
    root.add(ves);
    const vesData = Array.from({ length: VN }, () => { const d = V(0.6 + rnd() * 0.6, -0.6 + rnd() * 1.4, 0.2 + rnd() * 0.9).normalize(); return { to: d.multiplyScalar(CR - 0.12), ph: rnd(), sp: 0.12 + rnd() * 0.08 }; });

    // mitochondria
    const MN = 10;
    const mitoGeo = G(new THREE.CapsuleGeometry(0.17, 0.5, 3, 8));
    const mito = new THREE.InstancedMesh(mitoGeo, M({ color: '#ff7a59' }), MN);
    const mitoData = [];
    for (let i = 0; i < MN; i++) {
      let p; do { p = randIn(CR - 0.6); } while (p.distanceTo(NC) < NR + 0.6 || p.distanceTo(GOLGI) < 0.8);
      mitoData.push({ p, r: V(rnd() * 3, rnd() * 3, rnd() * 3), ph: rnd() * 6 });
    }
    root.add(mito);
    // lysosomes, centrioles, microtubules
    const LN = 6;
    const lyso = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.14, 1)), M({ color: '#b04ad0' }), LN);
    for (let i = 0; i < LN; i++) { let p; do { p = randIn(CR - 0.5); } while (p.distanceTo(NC) < NR + 0.4); tmp.position.copy(p); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); lyso.setMatrixAt(i, tmp.matrix); }
    root.add(lyso);
    const CENT = V(0.7, 0.9, 0.1);
    const centMat = M({ color: '#7fe0ff' });
    const c1 = new THREE.Mesh(G(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 9, 1)), centMat); c1.position.copy(CENT); root.add(c1);
    const c2 = new THREE.Mesh(G(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 9, 1)), centMat); c2.position.copy(CENT).add(V(0.18, 0, 0)); c2.rotation.z = Math.PI / 2; root.add(c2);
    const MT = 14;
    const mt = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.012, 0.012, 1, 3, 1)), B({ color: '#9fe8ff' }), MT);
    for (let i = 0; i < MT; i++) {
      let d; do { d = randIn(1).normalize(); } while (d.dot(V(-1, -0.2, -1).normalize()) > 0.6);   // avoid running through the nucleus
      const end = d.clone().multiplyScalar(CR - 0.1); const L = end.distanceTo(CENT);
      tmp.position.copy(CENT).lerp(end, 0.5); tmp.quaternion.setFromUnitVectors(UP, end.clone().sub(CENT).normalize()); tmp.scale.set(1, L, 1); tmp.updateMatrix();
      mt.setMatrixAt(i, tmp.matrix);
    }
    root.add(mt);

    const p = new THREE.Vector3();
    function animate(t) {
      vesData.forEach((v, i) => {
        const u = ((t * v.sp + v.ph) % 1 + 1) % 1;
        p.copy(GOLGI).lerp(v.to, u);
        tmp.position.copy(p); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(Math.max(0.001, Math.min(1, u * 8, (1 - u) * 10))); tmp.updateMatrix();
        ves.setMatrixAt(i, tmp.matrix);
      });
      ves.instanceMatrix.needsUpdate = true;
      mitoData.forEach((m, i) => {
        tmp.position.copy(m.p).add(V(Math.sin(t * 0.3 + m.ph) * 0.05, Math.cos(t * 0.25 + m.ph) * 0.05, 0));
        tmp.rotation.set(m.r.x + Math.sin(t * 0.2 + m.ph) * 0.1, m.r.y, m.r.z); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
        mito.setMatrixAt(i, tmp.matrix);
      });
      mito.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(5.6, 3.6, 6.4);
    camera.lookAt(0, 0, 0);

    const labels = [
      { text: 'Cell membrane', pos: [-1.6, 2.4, -0.9] },
      { text: 'Nucleus (DNA)', pos: NC.clone().add(V(0.3, -0.75, 0.6)).toArray() },
      { text: 'Nucleolus', pos: nucleolus.position.toArray() },
      { text: 'Nuclear pore', pos: NC.clone().add(V(-0.5, 0.92, 0)).toArray() },
      { text: 'Rough ER', pos: NC.clone().add(V(-1.1, 0.6, -0.9)).toArray() },
      { text: 'Smooth ER', pos: [-1.2, -1.0, 0.9] },
      { text: 'Golgi apparatus', pos: GOLGI.toArray() },
      { text: 'Vesicle', pos: GOLGI.clone().lerp(vesData[0].to, 0.6).toArray() },
      { text: 'Mitochondrion', pos: mitoData[0].p.toArray() },
      { text: 'Centrioles', pos: CENT.toArray() },
      { text: 'Lysosome', pos: [0, 0, 0] },
    ];
    // point the lysosome label at an actual lysosome
    { const m = new THREE.Matrix4(); lyso.getMatrixAt(0, m); labels[labels.length - 1].pos = [m.elements[12], m.elements[13], m.elements[14]]; }

    return {
      target: [0, 0, 0],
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
