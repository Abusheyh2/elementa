// Micro scene: blood flowing through a small vessel (cut open) — biconcave red blood cells, white blood cells
// rolling along the wall, and tiny platelets. Flow is fastest in the middle of the vessel (laminar flow).
export default {
  id: 'human-red-blood-cells',
  title: 'Red blood cells',
  scale: '≈ 8 µm (one red blood cell)',
  caption: 'Biconcave red blood cells tumble through a small blood vessel alongside a few large white blood cells and tiny platelets; the dimpled disc shape gives a big surface for picking up oxygen.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#14090d');
    root.add(new THREE.HemisphereLight('#fff0f0', '#3a1a24', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(2, 5, 7); root.add(sun);

    let seed = 41;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tmp = new THREE.Object3D();

    // ---- vessel: back half of a tube along x so we can look inside
    const VR = 3; const LEN = 16;
    const wall = new THREE.Mesh(G(new THREE.CylinderGeometry(VR, VR, LEN, 32, 1, true, Math.PI / 2, Math.PI)), M({ color: '#b5434f', side: THREE.DoubleSide }));
    wall.rotation.z = Math.PI / 2; root.add(wall);
    const outer = new THREE.Mesh(G(new THREE.CylinderGeometry(VR + 0.35, VR + 0.35, LEN, 32, 1, true, Math.PI / 2, Math.PI)), M({ color: '#7c2333', side: THREE.DoubleSide }));
    outer.rotation.z = Math.PI / 2; root.add(outer);
    // endothelial cell nuclei: flat bumps lining the inner wall
    const EN = 40;
    const endo = new THREE.InstancedMesh(G(new THREE.SphereGeometry(0.3, 8, 4)), M({ color: '#d77a86' }), EN);
    for (let i = 0; i < EN; i++) {
      const th = Math.PI / 2 + 0.15 + rnd() * (Math.PI - 0.3);       // back half only
      const x = -LEN / 2 + 0.5 + rnd() * (LEN - 1);
      tmp.position.set(x, Math.sin(th) * (VR - 0.02), Math.cos(th) * (VR - 0.02));
      tmp.rotation.set(Math.PI / 2 - th, 0, 0); tmp.scale.set(2.2, 0.25, 1.2); tmp.updateMatrix();
      endo.setMatrixAt(i, tmp.matrix);
    }
    root.add(endo);

    // ---- red blood cell: lathe of a biconcave profile (Evans–Fung style), radius 0.6 ≈ 3.9 µm
    const RR = 0.6;
    const prof = [];
    const half = (rho) => RR * Math.sqrt(Math.max(0, 1 - rho * rho)) * (0.128 + 0.9 * rho * rho - 0.45 * rho ** 4);
    const STEPS = 12;
    for (let i = 0; i <= STEPS; i++) { const rho = Math.sin((i / STEPS) * Math.PI / 2); prof.push(new THREE.Vector2(Math.max(0.0001, rho * RR), half(rho))); }
    for (let i = STEPS - 1; i >= 0; i--) { const rho = Math.sin((i / STEPS) * Math.PI / 2); prof.push(new THREE.Vector2(Math.max(0.0001, rho * RR), -half(rho))); }
    const rbcGeo = G(new THREE.LatheGeometry(prof, 18));
    const NR = 64;
    const rbc = new THREE.InstancedMesh(rbcGeo, M({ color: '#d42a32' }), NR);
    root.add(rbc);
    const cells = [];
    for (let i = 0; i < NR; i++) {
      const r = Math.sqrt(rnd()) * (VR - 0.75); const a = rnd() * Math.PI * 2;
      cells.push({ x: -LEN / 2 + rnd() * LEN, r, a, rx: rnd() * 6, rz: rnd() * 6, wx: (rnd() - 0.5) * 1.4, wz: (rnd() - 0.5) * 1.4 });
    }
    // ---- white blood cells rolling along the wall + platelets
    const wbcGeo = G(new THREE.IcosahedronGeometry(0.85, 1));
    const wbc = new THREE.InstancedMesh(wbcGeo, M({ color: '#ece6f7' }), 2);
    const wbcNuc = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.42, 1)), M({ color: '#6e4fb3' }), 2);
    const wbcs = [{ x: -3, th: Math.PI * 0.75, spin: 0 }, { x: 4, th: Math.PI * 1.05, spin: 2 }];
    root.add(wbc, wbcNuc);
    const NP = 16;
    const plt = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.16, 0)), M({ color: '#f2b45c' }), NP);
    const plts = Array.from({ length: NP }, () => ({ x: -LEN / 2 + rnd() * LEN, r: (0.5 + rnd() * 0.45) * (VR - 0.4), a: rnd() * 6.28, s: rnd() * 6 }));
    root.add(plt);

    const VMAX = 1.6;
    const speed = (r) => VMAX * (1 - (r / VR) ** 2) + 0.1;
    const wrap = (x) => (x > LEN / 2 ? x - LEN : x);
    function animate(dt, t) {
      for (let i = 0; i < NR; i++) {
        const c = cells[i];
        c.x = wrap(c.x + speed(c.r) * dt); c.rx += c.wx * dt; c.rz += c.wz * dt;
        // fade/shrink near the open ends so cells do not pop
        const edge = Math.min(1, (LEN / 2 - Math.abs(c.x)) / 1.2);
        tmp.position.set(c.x, Math.sin(c.a) * c.r, Math.cos(c.a) * c.r);
        tmp.rotation.set(c.rx, 0, c.rz); tmp.scale.setScalar(Math.max(0.001, edge)); tmp.updateMatrix();
        rbc.setMatrixAt(i, tmp.matrix);
      }
      rbc.instanceMatrix.needsUpdate = true;
      wbcs.forEach((w, i) => {
        w.x = wrap(w.x + 0.25 * dt); w.spin -= (0.25 * dt) / 0.85;    // rolling along the wall
        const edge = Math.min(1, (LEN / 2 - Math.abs(w.x)) / 1.5);
        const rr = VR - 0.9;
        tmp.position.set(w.x, Math.sin(w.th) * rr, Math.cos(w.th) * rr);
        tmp.rotation.set(0, 0, w.spin); tmp.scale.setScalar(Math.max(0.001, edge)); tmp.updateMatrix();
        wbc.setMatrixAt(i, tmp.matrix);
        tmp.position.x += 0.12; tmp.updateMatrix(); wbcNuc.setMatrixAt(i, tmp.matrix);
      });
      wbc.instanceMatrix.needsUpdate = true; wbcNuc.instanceMatrix.needsUpdate = true;
      plts.forEach((p, i) => {
        p.x = wrap(p.x + speed(p.r) * dt); p.s += dt;
        const edge = Math.min(1, (LEN / 2 - Math.abs(p.x)) / 1.2);
        tmp.position.set(p.x, Math.sin(p.a) * p.r, Math.cos(p.a) * p.r);
        tmp.rotation.set(p.s, p.s * 0.7, 0); tmp.scale.set(edge, edge * 0.45, edge); tmp.updateMatrix();
        plt.setMatrixAt(i, tmp.matrix);
      });
      plt.instanceMatrix.needsUpdate = true;
    }
    animate(0, 0);

    camera.position.set(0.5, 1.2, 9.5);
    camera.lookAt(0, 0, 0);

    const labels = [
      { text: 'Red blood cell (biconcave disc)', pos: [-1.2, 1.0, 1.0] },
      { text: 'White blood cell', pos: [-3, Math.sin(Math.PI * 0.75) * (VR - 0.9) + 0.8, Math.cos(Math.PI * 0.75) * (VR - 0.9)] },
      { text: 'Platelets', pos: [2.2, -1.6, 0.6] },
      { text: 'Plasma', pos: [1.5, 0.3, -1.5] },
      { text: 'Vessel wall (endothelium)', pos: [-5.5, 0, -VR] },
    ];

    return {
      target: [0, 0, 0],
      labels,
      update(dt, t) { animate(Math.min(dt, 0.1), t); },
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
