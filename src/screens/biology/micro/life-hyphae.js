// Micro scene: a fungal mycelium growing from a spore across food. Hyphae extend only at their tips and branch;
// nuclei stream toward the tips; septa divide the threads; a stalk rises and releases a cloud of spores.
export default {
  id: 'life-hyphae',
  title: 'Hyphae and spores',
  scale: '≈ 0.2 mm',
  caption: 'A fungus is a network (mycelium) of thread-like hyphae that grow at their tips, branch, and release enzymes to digest food around them. When ready, a spore-bearing structure rises and scatters spores to start new colonies.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#14110c');
    const O = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0); const Z = new THREE.Vector3(0, 0, 1);
    let seed = 77; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const TS = 24; const RS = 6;

    // substrate (food) and the original spore
    const food = new THREE.Mesh(G(new THREE.CylinderGeometry(4.6, 4.6, 0.2, 28)), M('#5a4630')); food.position.y = -0.16; root.add(food);
    const spore0 = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.16, 1)), M('#3b2a1a')); spore0.position.y = 0.05; root.add(spore0);

    // build the branching tree
    const segs = [];
    const hyMat = M('#f3efe2');
    const grow = (p0, ang, len, depth, t0) => {
      const pts = [p0.clone()];
      let a = ang; const q = p0.clone(); const n = 6;
      for (let i = 1; i <= n; i++) {
        a += (rnd() - 0.5) * 0.45;
        q.set(q.x + Math.cos(a) * len / n, 0.04 + 0.03 * Math.sin(i + depth), q.z + Math.sin(a) * len / n);
        pts.push(q.clone());
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = G(new THREE.TubeGeometry(curve, TS, Math.max(0.025, 0.055 - depth * 0.012), RS, false));
      const mesh = new THREE.Mesh(geo, hyMat); root.add(mesh);
      const dur = len * 1.1;
      const seg = { curve, geo, mesh, t0, dur, depth };
      segs.push(seg);
      if (depth < 2) {
        [2, 4].forEach((j, k) => {
          const side = (k === 0 ? 1 : -1) * (0.6 + rnd() * 0.4);
          grow(pts[j], a + side, len * 0.62, depth + 1, t0 + dur * (j / n));
        });
      }
    };
    for (let i = 0; i < 4; i++) grow(new THREE.Vector3(0, 0.04, 0), (i / 4) * Math.PI * 2 + 0.3, 2.2, 0, 0.3 * i);
    const total = Math.max(...segs.map((s) => s.t0 + s.dur));

    // growing tips, septa, nuclei
    const tips = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.07, 0)), M('#fff8d0', { emissive: '#3a3010' }), segs.length);
    tips.frustumCulled = false; root.add(tips);
    const septa = [];
    segs.forEach((s) => { if (s.depth < 2) [0.3, 0.6, 0.9].forEach((u) => septa.push({ s, u })); });
    const sept = new THREE.InstancedMesh(G(new THREE.TorusGeometry(0.065, 0.02, 4, 10)), M('#b8a888'), septa.length);
    sept.frustumCulled = false; root.add(sept);
    const NN = 36;
    const nuc = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.035, 0)), M('#8a5cd6'), NN);
    nuc.frustumCulled = false; root.add(nuc);
    const NU = Array.from({ length: NN }, (_, i) => ({ s: segs[i % segs.length], ph: rnd() }));

    // spore-bearing stalk with sporangium + spores
    const base = segs[0].curve.getPointAt(0.55);
    const stalkCurve = new THREE.CatmullRomCurve3([base.clone(), new THREE.Vector3(base.x + 0.05, 1.0, base.z), new THREE.Vector3(base.x, 2.0, base.z + 0.05)]);
    const stalkGeo = G(new THREE.TubeGeometry(stalkCurve, TS, 0.05, RS, false));
    root.add(new THREE.Mesh(stalkGeo, hyMat));
    const spor = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.28, 1)), M('#2e2e2e')); spor.position.set(base.x, 2.15, base.z + 0.05); root.add(spor);
    const NS = 24;
    const spores = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.045, 0)), M('#4a4a4a'), NS);
    spores.frustumCulled = false; root.add(spores);
    const SP = Array.from({ length: NS }, () => ({ d: new THREE.Vector3(rnd() - 0.5, rnd() * 0.6 + 0.1, rnd() - 0.5).normalize(), ph: rnd() }));

    const STALK0 = total * 0.7; const STALK_D = 2.0; const CYCLE = total + 7;
    const pt = new THREE.Vector3(); const tg = new THREE.Vector3();
    const range = (geo, f) => geo.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, f)) * TS) * RS * 6);
    const update = (dt, t) => {
      const c = t % CYCLE;
      segs.forEach((s, i) => {
        const f = Math.max(0, Math.min(1, (c - s.t0) / s.dur));
        s.f = f; range(s.geo, f);
        s.mesh.visible = f > 0;
        if (f > 0 && f < 1) { s.curve.getPointAt(f, pt); O.position.copy(pt); O.scale.set(1, 1, 1); } else { O.position.set(0, -5, 0); O.scale.set(0.001, 0.001, 0.001); }
        O.quaternion.set(0, 0, 0, 1); O.updateMatrix(); tips.setMatrixAt(i, O.matrix);
      });
      septa.forEach((sp, i) => {
        const on = (sp.s.f || 0) > sp.u + 0.05;
        sp.s.curve.getPointAt(sp.u, pt); sp.s.curve.getTangentAt(sp.u, tg);
        O.position.copy(pt); O.quaternion.setFromUnitVectors(Z, tg.normalize());
        const k = on ? 1 : 0.001; O.scale.set(k, k, k); O.updateMatrix(); sept.setMatrixAt(i, O.matrix);
      });
      NU.forEach((n, i) => {
        const f = n.s.f || 0;
        const u = ((t * 0.08 + n.ph) % 1) * f;
        n.s.curve.getPointAt(Math.max(0.001, u), pt); O.position.copy(pt); O.quaternion.set(0, 0, 0, 1);
        const k = f > 0.05 ? 1 : 0.001; O.scale.set(k, k, k); O.updateMatrix(); nuc.setMatrixAt(i, O.matrix);
      });
      const sf = (c - STALK0) / STALK_D;
      range(stalkGeo, sf);
      const sk = Math.max(0.001, Math.min(1, (sf - 1) * 2));
      spor.scale.set(sk, sk, sk);
      SP.forEach((s, i) => {
        const u = ((c - STALK0 - STALK_D - 0.6) * 0.25 + s.ph) % 1;
        const live = c > STALK0 + STALK_D + 0.6;
        O.position.set(spor.position.x + s.d.x * u * 3, spor.position.y + s.d.y * u * 2.5, spor.position.z + s.d.z * u * 3);
        O.quaternion.set(0, 0, 0, 1);
        const k = live ? Math.min(1, (1 - u) * 4) : 0.001; O.scale.set(k, k, k); O.updateMatrix(); spores.setMatrixAt(i, O.matrix);
      });
      [tips, sept, nuc, spores].forEach((im) => { im.instanceMatrix.needsUpdate = true; });
    };
    update(0, 0);

    camera.position.set(1.5, 5.2, 6.2);
    camera.lookAt(0, 0.4, 0);
    return {
      update,
      target: [0, 0.4, 0],
      labels: [
        { text: 'Spore (start)', pos: [0, 0.2, 0] },
        { text: 'Hypha', pos: [1.2, 0.1, 0.5] },
        { text: 'Growing tip', pos: [2.6, 0.1, 1.4] },
        { text: 'Branch point', pos: [-1.1, 0.1, 0.6] },
        { text: 'Septum (cross-wall)', pos: [0.7, 0.1, 0.2] },
        { text: 'Mycelium', pos: [-2.4, 0.1, -1.4] },
        { text: 'Spore case on a stalk', pos: [1.2, 2.2, 0.7] },
        { text: 'Spores drift away', pos: [1.2, 3.4, 0.7] },
      ],
      dispose() {
        scene.remove(root);
        tips.dispose(); sept.dispose(); nuc.dispose(); spores.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
