// Micro scene: an insect breathing system. Air enters a spiracle in the cuticle, flows down a trachea stiffened
// by spiral taenidia, and branches into fine tracheoles that end on flight-muscle cells.
export default {
  id: 'life-insect-trachea',
  title: 'Tracheal system',
  scale: '≈ 0.5 mm',
  caption: 'Insects have no lungs: air enters through spiracles and travels through branching tubes (tracheae) whose spiral rings keep them open. The finest tubes, tracheoles, deliver oxygen straight to each muscle cell.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#121019');
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const O = new THREE.Object3D();
    let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // cuticle wall with a spiracle (valve ring + opening)
    const wall = new THREE.Mesh(G(new THREE.BoxGeometry(0.3, 4, 3)), TM('#8a6a3a', 0.45)); wall.position.set(-3.3, 0, 0); root.add(wall);
    const spir = new THREE.Mesh(G(new THREE.TorusGeometry(0.32, 0.09, 6, 16)), M('#4a3220')); spir.position.set(-3.15, 0.3, 0); spir.rotation.y = Math.PI / 2; root.add(spir);
    const valveMat = M('#6b4a2a');
    const valveA = new THREE.Mesh(G(new THREE.BoxGeometry(0.05, 0.3, 0.6)), valveMat); valveA.position.set(-3.1, 0.45, 0); root.add(valveA);
    const valveB = new THREE.Mesh(G(new THREE.BoxGeometry(0.05, 0.3, 0.6)), valveMat); valveB.position.set(-3.1, 0.15, 0); root.add(valveB);

    // branching tree: trunk -> 3 branches -> 3 tracheoles each
    const trunk = [V(-3.1, 0.3, 0), V(-2.2, 0.35, 0.1), V(-1.2, 0.2, 0)];
    const ends = [V(0.2, 1.2, -0.5), V(0.3, 0.1, 0.4), V(0.1, -1.0, -0.2)];
    const tubeMat = TM('#dde8f2', 0.55, { side: THREE.DoubleSide });
    const fineMat = M('#cfe0ee');
    const paths = [];
    const tube = (pts, r, mat) => { const c = new THREE.CatmullRomCurve3(pts); root.add(new THREE.Mesh(G(new THREE.TubeGeometry(c, 24, r, 8, false)), mat)); return c; };
    const trunkCurve = tube(trunk, 0.24, tubeMat);
    const ringPos = [];
    for (let i = 1; i < 20; i++) ringPos.push({ c: trunkCurve, u: i / 20, r: 0.245 });
    const fibres = [];
    ends.forEach((e, bi) => {
      const mid = V(-0.6, (trunk[2].y + e.y) / 2 + 0.1, (e.z) / 2);
      const bPts = [trunk[2], mid, e];
      const bc = tube(bPts, 0.12, tubeMat);
      for (let i = 1; i < 8; i++) ringPos.push({ c: bc, u: i / 8, r: 0.125 });
      for (let k = 0; k < 3; k++) {
        const tip = V(e.x + 1.4 + rnd() * 0.5, e.y + (k - 1) * 0.45, e.z + (rnd() - 0.5) * 0.6);
        const tPts = [e, V((e.x + tip.x) / 2, (e.y + tip.y) / 2 + 0.1, (e.z + tip.z) / 2), tip];
        tube(tPts, 0.035, fineMat);
        paths.push(new THREE.CatmullRomCurve3([...trunk, ...bPts.slice(1), ...tPts.slice(1)]));
        fibres.push(tip);
      }
    });
    // taenidia: spiral thickening rings inside the tubes (instanced)
    const rings = new THREE.InstancedMesh(G(new THREE.TorusGeometry(1, 0.08, 4, 14)), M('#8aa0b8'), ringPos.length);
    const Z = V(0, 0, 1); const tg = V(0, 0, 0);
    ringPos.forEach((rp, i) => {
      O.position.copy(rp.c.getPointAt(rp.u)); tg.copy(rp.c.getTangentAt(rp.u));
      O.quaternion.setFromUnitVectors(Z, tg.normalize()); O.scale.set(rp.r, rp.r, rp.r); O.updateMatrix(); rings.setMatrixAt(i, O.matrix);
    });
    root.add(rings);
    // flight-muscle fibres where tracheoles end
    const muscle = new THREE.InstancedMesh(G(new THREE.CapsuleGeometry(0.22, 1.6, 2, 8)), M('#c0504d'), fibres.length);
    fibres.forEach((p, i) => { O.position.set(p.x + 0.2, p.y, p.z); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); muscle.setMatrixAt(i, O.matrix); });
    root.add(muscle);
    // mitochondria dots on the muscle (where the oxygen is used)
    const mito = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.06, 0)), M('#ffb36b'), fibres.length * 2);
    fibres.forEach((p, i) => { [0.4, -0.4].forEach((dy, k) => { O.position.set(p.x + 0.2, p.y + 0.2, p.z + dy); O.scale.set(1, 1, 1); O.updateMatrix(); mito.setMatrixAt(i * 2 + k, O.matrix); }); });
    root.add(mito);

    // air molecules travelling along random root->tip paths
    const NA = 40;
    const air = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.05, 0)), M('#9fe3ff'), NA);
    air.frustumCulled = false; root.add(air);
    const A = Array.from({ length: NA }, (_, i) => ({ p: paths[i % paths.length], ph: rnd() }));
    const pt = V(0, 0, 0);
    const update = (dt, t) => {
      A.forEach((a, i) => {
        const u = (t * 0.12 + a.ph) % 1;
        a.p.getPointAt(u, pt);
        O.position.set(pt.x - 0.6 * (1 - Math.min(1, u * 8)), pt.y, pt.z); O.quaternion.set(0, 0, 0, 1);
        const s = Math.min(1, (1 - u) * 6); O.scale.set(s, s, s); O.updateMatrix(); air.setMatrixAt(i, O.matrix);
      });
      air.instanceMatrix.needsUpdate = true;
      const v = 0.08 * Math.sin(t * 1.5);         // spiracle valves flutter open and shut
      valveA.position.y = 0.5 + v; valveB.position.y = 0.1 - v;
    };
    update(0, 0);

    camera.position.set(-0.4, 1.6, 6.8);
    camera.lookAt(-0.6, 0, 0);
    return {
      update,
      target: [-0.6, 0, 0],
      labels: [
        { text: 'Spiracle (valved opening)', pos: [-3.15, 0.65, 0] },
        { text: 'Cuticle', pos: [-3.3, -1.6, 1.2] },
        { text: 'Trachea', pos: [-2.2, 0.6, 0.1] },
        { text: 'Taenidia (spiral rings)', pos: [-1.6, 0.0, 0.15] },
        { text: 'Tracheoles', pos: [1.0, 1.6, -0.5] },
        { text: 'Flight muscle cells', pos: [2.1, -1.2, -0.2] },
        { text: 'Air flows in', pos: [-3.6, 0.3, 0] },
      ],
      dispose() {
        scene.remove(root);
        rings.dispose(); muscle.dispose(); mito.dispose(); air.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
