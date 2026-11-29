// Micro scene: a chloroplast cut open. Light (yellow) hits the thylakoid stacks; CO₂ (grey) comes in,
// O₂ (red) leaves, and sugar (hexagon rings) is built in the stroma by the Calvin cycle.
export default {
  id: 'life-chloroplast',
  title: 'Chloroplast',
  scale: '≈ 5 µm',
  caption: 'Inside a chloroplast, stacks of thylakoid discs (grana) capture light and split water, releasing oxygen; in the surrounding fluid (stroma) that energy turns carbon dioxide into sugar.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const B = (color) => { const m = new THREE.MeshBasicMaterial({ color }); mats.push(m); return m; };
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0b1710');
    const O = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0);
    let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // envelope: outer + inner membrane (lens shape), cut away at the front so we can look in
    const outer = new THREE.Mesh(G(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 1.55)), TM('#7cc46a', 0.28, { side: THREE.DoubleSide }));
    outer.scale.set(3.0, 1.3, 1.8); outer.rotation.y = -Math.PI * 0.27; root.add(outer);
    const inner = new THREE.Mesh(G(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 1.55)), TM('#a6dc8c', 0.22, { side: THREE.DoubleSide }));
    inner.scale.set(2.85, 1.18, 1.68); inner.rotation.y = -Math.PI * 0.27; root.add(inner);
    const stroma = new THREE.Mesh(G(new THREE.SphereGeometry(1, 20, 12)), TM('#d8f0b8', 0.12));
    stroma.scale.set(2.8, 1.12, 1.62); root.add(stroma);

    // grana: stacks of thylakoid discs (instanced)
    const GRANA = [[-1.9, -0.1, 0], [-1.0, 0, -0.6], [-0.9, 0, 0.6], [0, 0, 0], [0.9, 0, -0.6], [1.0, 0, 0.6], [1.9, -0.1, 0]];
    const PER = 6;
    const thyMat = M('#2f9a3a', { emissive: '#000000' });
    const thy = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.32, 0.32, 0.065, 14)), thyMat, GRANA.length * PER);
    GRANA.forEach((g, i) => {
      for (let k = 0; k < PER; k++) {
        O.position.set(g[0], g[1] - 0.225 + k * 0.09, g[2]); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix();
        thy.setMatrixAt(i * PER + k, O.matrix);
      }
    });
    root.add(thy);
    // stroma lamellae linking neighbouring grana
    const lamMat = M('#4bb04f');
    const lamGeo = G(new THREE.CylinderGeometry(0.035, 0.035, 1, 6));
    [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 4], [2, 5]].forEach(([a, b], j) => {
      const p = new THREE.Vector3(...GRANA[a]); const q = new THREE.Vector3(...GRANA[b]);
      p.y += (j % 3 - 1) * 0.09; q.y += (j % 3 - 1) * 0.09;
      const m = new THREE.Mesh(lamGeo, lamMat);
      m.position.copy(p).add(q).multiplyScalar(0.5);
      m.scale.set(1, p.distanceTo(q), 1);
      m.quaternion.setFromUnitVectors(UP, q.clone().sub(p).normalize());
      root.add(m);
    });
    // starch grain, DNA ring, ribosomes
    const starch = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.28, 1)), M('#f4f1e2'));
    starch.position.set(-0.45, -0.45, -0.95); starch.scale.set(1.4, 0.8, 1); root.add(starch);
    const dna = new THREE.Mesh(G(new THREE.TorusGeometry(0.18, 0.02, 4, 18)), M('#f4d35e'));
    dna.position.set(0.5, 0.4, -1.0); dna.rotation.x = 1.2; root.add(dna);
    const ribo = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.035, 0)), B('#f2e8ff'), 40);
    for (let i = 0; i < 40; i++) {
      O.position.set((rnd() - 0.5) * 4.6, (rnd() - 0.5) * 1.0, (rnd() - 0.5) * 2.4); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); ribo.setMatrixAt(i, O.matrix);
    }
    root.add(ribo);

    // particles: light, CO2, O2, sugar
    const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; root.add(im); return im; };
    const light = mk(G(new THREE.OctahedronGeometry(0.07, 0)), B('#fff27a'), 14);
    const co2 = mk(G(new THREE.IcosahedronGeometry(0.07, 0)), M('#9aa3ad'), 10);
    const o2 = mk(G(new THREE.IcosahedronGeometry(0.06, 0)), M('#ff5a5a'), 10);
    const sugar = mk(G(new THREE.TorusGeometry(0.12, 0.035, 4, 6)), M('#ffb347'), 8);
    const L = Array.from({ length: 14 }, (_, i) => ({ g: GRANA[i % GRANA.length], ph: rnd() }));
    const C = Array.from({ length: 10 }, () => ({ a: rnd() * 6.28, ph: rnd(), y: (rnd() - 0.5) * 0.6 }));
    const Ox = Array.from({ length: 10 }, (_, i) => ({ g: GRANA[(i * 3) % GRANA.length], a: rnd() * 6.28, ph: rnd() }));
    const S = Array.from({ length: 8 }, () => ({ x: (rnd() - 0.5) * 3.6, z: (rnd() - 0.5) * 1.6, ph: rnd() }));
    const set = (im, i, x, y, z, s, ry = 0) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.set(s, s, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
    const update = (dt, t) => {
      L.forEach((p, i) => { const u = (t * 0.45 + p.ph) % 1; set(light, i, p.g[0] + 0.1, 3.2 - u * 2.9, p.g[2], u > 0.92 ? 0 : 1); });
      C.forEach((p, i) => { const u = (t * 0.12 + p.ph) % 1; const r = 3.6 - u * 2.6; set(co2, i, Math.cos(p.a) * r, p.y, Math.sin(p.a) * r * 0.6, Math.min(1, (1 - u) * 5)); });
      Ox.forEach((p, i) => { const u = (t * 0.15 + p.ph) % 1; const r = 0.3 + u * 3.2; set(o2, i, p.g[0] + Math.cos(p.a) * r * 0.5, 0.3 + u * 1.8, p.g[2] + Math.sin(p.a) * r * 0.4, Math.min(1, u * 6, (1 - u) * 4)); });
      S.forEach((p, i) => { const u = (t * 0.1 + p.ph) % 1; set(sugar, i, p.x, -0.55 - u * 0.2, p.z, Math.min(1, u * 5, (1 - u) * 5), t + i); });
      [light, co2, o2, sugar].forEach((im) => { im.instanceMatrix.needsUpdate = true; });
      const glow = 0.12 + 0.1 * Math.sin(t * 3);
      thyMat.emissive.setRGB(glow * 0.6, glow, glow * 0.2);
    };
    update(0, 0);

    camera.position.set(2.6, 3.2, 5.4);
    camera.lookAt(0, 0, 0);
    return {
      update,
      labels: [
        { text: 'Granum (thylakoid stack)', pos: [0, 0.3, 0] },
        { text: 'Stroma', pos: [-1.5, -0.5, 0.9] },
        { text: 'Outer and inner membranes', pos: [-2.6, 0.4, -0.6] },
        { text: 'Light energy', pos: [1.0, 2.4, 0.6] },
        { text: 'O₂ released', pos: [1.9, 1.6, 0] },
        { text: 'Sugar made here', pos: [1.2, -0.7, 0.2] },
        { text: 'Starch grain', pos: [-0.45, -0.45, -0.95] },
        { text: 'Stroma lamella', pos: [-0.45, 0, 0.3] },
      ],
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
