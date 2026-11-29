// Micro scene: a stoma in the leaf epidermis, seen from below the leaf. The two guard cells swell and bow apart
// (pore opens, gases flow) and then go limp (pore closes) in a slow cycle.
export default {
  id: 'life-stomata',
  title: 'Stoma and guard cells',
  scale: '≈ 30 µm',
  caption: 'Two kidney-shaped guard cells control each pore. When they take up water they swell and bow apart, opening the stoma for CO₂ to enter and water vapour to leave; when they lose water the pore closes.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0c1712');
    const O = new THREE.Object3D();
    let seed = 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // mesophyll seen through the gaps + dark substomatal chamber
    const base = new THREE.Mesh(G(new THREE.BoxGeometry(9, 0.1, 7)), M('#2f5d2a')); base.position.y = -0.2; root.add(base);
    const pore = new THREE.Mesh(G(new THREE.CircleGeometry(1, 20)), M('#0a120c')); pore.rotation.x = -Math.PI / 2; pore.position.y = -0.14; root.add(pore);
    // pavement (epidermal) cells: hexagonal tiles, no chloroplasts
    const cells = [];
    for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) {
      const x = i * 0.87 + (j % 2 ? 0.435 : 0); const z = j * 0.75;
      if (Math.abs(x) < 1.25 && Math.abs(z) < 1.1) continue;
      if (Math.hypot(x, z * 1.15) > 4.4) continue;
      cells.push([x + (rnd() - 0.5) * 0.06, z + (rnd() - 0.5) * 0.06]);
    }
    const pav = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.47, 0.47, 0.22, 6)), M('#d8eec0'), cells.length);
    cells.forEach(([x, z], i) => { O.position.set(x, 0, z); O.rotation.set(0, (rnd() - 0.5) * 0.15, 0); O.scale.set(1, 1, 1); O.updateMatrix(); pav.setMatrixAt(i, O.matrix); });
    root.add(pav);
    // subsidiary cells hugging the stoma
    const subGeo = G(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 7));
    const subMat = M('#c9e6ad');
    [[-1.15, 0], [1.15, 0], [0, -1.15], [0, 1.15], [-0.85, 0.85], [0.85, 0.85], [-0.85, -0.85], [0.85, -0.85]].forEach(([x, z]) => { const s = new THREE.Mesh(subGeo, subMat); s.position.set(x, -0.02, z); s.scale.set(1, 1, 0.8); root.add(s); });

    // guard cells: half tori with chloroplasts inside
    const gcGeo = G(new THREE.TorusGeometry(0.55, 0.22, 8, 14, Math.PI));
    const gcMat = M('#86d260', { transparent: true, opacity: 0.85 });
    const chlGeo = G(new THREE.IcosahedronGeometry(0.07, 0));
    const chlMat = M('#1f7a2c');
    const mkGuard = (flip) => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(gcGeo, gcMat); m.rotation.set(-Math.PI / 2, 0, flip ? Math.PI : 0); g.add(m);
      for (let k = 0; k < 6; k++) {
        const a = 0.25 + k * 0.53; const c = new THREE.Mesh(chlGeo, chlMat);
        c.position.set(0.55 * Math.cos(a), 0.05 * (k % 2 ? 1 : -1), (flip ? 1 : -1) * 0.55 * Math.sin(a)); g.add(c);
      }
      const nuc = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.09, 0)), M('#8a5cd6')); nuc.position.set(0, 0.04, (flip ? 1 : -1) * 0.55); g.add(nuc);
      root.add(g); return g;
    };
    const gA = mkGuard(false); const gB = mkGuard(true);

    // gases: CO2 (grey) sinking in, water vapour (blue) rising out
    const mk = (color, n) => { const im = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.06, 0)), M(color), n); im.frustumCulled = false; root.add(im); return im; };
    const co2 = mk('#aab2bb', 10); const h2o = mk('#6ec6ff', 10);
    const P = Array.from({ length: 10 }, () => ({ ph: rnd(), a: rnd() * 6.28, r: 0.6 + rnd() * 1.2 }));
    const set = (im, i, x, y, z, s) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.set(s, s, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
    let open = 0;
    const update = (dt, t) => {
      const c = (t % 10) / 10;                 // 10 s cycle: open, hold, close, hold
      open = c < 0.25 ? c / 0.25 : c < 0.5 ? 1 : c < 0.75 ? 1 - (c - 0.5) / 0.25 : 0;
      open = open * open * (3 - 2 * open);
      const sep = 0.02 + open * 0.17;
      gA.position.z = -sep; gB.position.z = sep;
      const sw = 1 + open * 0.12;
      gA.scale.set(1 - open * 0.06, sw, sw); gB.scale.set(1 - open * 0.06, sw, sw);
      pore.scale.set(0.5, Math.max(0.02, sep * 1.6), 1);
      P.forEach((p, i) => {
        const u = (t * 0.25 + p.ph) % 1;
        const s = open > 0.2 ? Math.min(1, u * 6, (1 - u) * 6) : 0;
        set(co2, i, Math.cos(p.a) * p.r * (1 - u), 1.8 - u * 2.0, Math.sin(p.a) * p.r * (1 - u) * 0.3, s);
        const v = (t * 0.25 + p.ph + 0.5) % 1;
        set(h2o, i, Math.cos(p.a + 1) * p.r * v, -0.1 + v * 2.0, Math.sin(p.a + 1) * p.r * v * 0.3, open > 0.2 ? Math.min(1, v * 6, (1 - v) * 6) : 0);
      });
      co2.instanceMatrix.needsUpdate = true; h2o.instanceMatrix.needsUpdate = true;
    };
    update(0, 0);

    camera.position.set(0.6, 5.2, 3.4);
    camera.lookAt(0, 0, 0);
    return {
      update,
      labels: [
        { text: 'Guard cell', pos: [0.55, 0.15, -0.6] },
        { text: 'Stoma (pore)', pos: [0, 0, 0] },
        { text: 'Chloroplasts in guard cells', pos: [-0.45, 0.12, 0.55] },
        { text: 'Epidermal cell', pos: [2.6, 0.12, 1.5] },
        { text: 'Water vapour out', pos: [-0.8, 1.4, 0.2] },
        { text: 'CO₂ in', pos: [0.9, 1.4, -0.2] },
      ],
      dispose() {
        scene.remove(root);
        pav.dispose(); co2.dispose(); h2o.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
