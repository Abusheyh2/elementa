// Micro scene: a growing root tip in soil. Root hairs reach between soil grains; water (blue) moves in
// and up the central xylem. The root cap protects the tip as it pushes down.
export default {
  id: 'life-root-hair',
  title: 'Root hairs',
  scale: '≈ 1 mm',
  caption: 'Just behind the root tip, single epidermal cells grow into long root hairs that slip between soil grains, giving a huge surface for soaking up water and minerals, which then travel to the xylem at the centre.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#17120c');
    const O = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0);
    let seed = 31; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // root body, stele (xylem core) and cap
    const body = new THREE.Mesh(G(new THREE.CylinderGeometry(0.55, 0.5, 5, 14, 1, true)), TM('#efe2c0', 0.5, { side: THREE.DoubleSide }));
    body.position.y = 0.5; root.add(body);
    const stele = new THREE.Mesh(G(new THREE.CylinderGeometry(0.17, 0.12, 4.8, 8)), M('#6fa8dc')); stele.position.y = 0.6; root.add(stele);
    const tipZone = new THREE.Mesh(G(new THREE.SphereGeometry(0.5, 12, 8)), TM('#f3e6c6', 0.6)); tipZone.position.y = -2.0; root.add(tipZone);
    const capM = new THREE.Mesh(G(new THREE.ConeGeometry(0.52, 0.8, 12)), M('#d9b77a')); capM.position.y = -2.45; capM.rotation.x = Math.PI; root.add(capM);
    // epidermal cell outlines: rings along the root
    const ringN = 14;
    const rings = new THREE.InstancedMesh(G(new THREE.TorusGeometry(0.54, 0.015, 3, 16)), M('#cbb88a'), ringN);
    for (let i = 0; i < ringN; i++) { O.position.set(0, -1.7 + i * 0.32, 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); rings.setMatrixAt(i, O.matrix); }
    root.add(rings);

    // root hairs: thin tubes from the epidermis in the root-hair zone (y -1..2.6)
    const NH = 64;
    const hairs = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.035, 0.03, 1, 5)), M('#f6efd8'), NH);
    const hairEnds = [];
    for (let i = 0; i < NH; i++) {
      const a = rnd() * Math.PI * 2; const y = -1.0 + rnd() * 3.6;
      const len = 0.7 + rnd() * 1.1 * Math.min(1, (y + 1.2) / 1.5);   // younger hairs near the tip are shorter
      const dy = -0.15 + rnd() * 0.3; const dl = Math.hypot(1, dy);
      const d = [Math.cos(a) / dl, dy / dl, Math.sin(a) / dl];
      const p0 = [Math.cos(a) * 0.53, y, Math.sin(a) * 0.53];
      O.position.set(p0[0] + d[0] * len / 2, p0[1] + d[1] * len / 2, p0[2] + d[2] * len / 2);
      O.quaternion.setFromUnitVectors(UP, new THREE.Vector3(d[0], d[1], d[2]));
      O.scale.set(1, len, 1); O.updateMatrix(); hairs.setMatrixAt(i, O.matrix);
      hairEnds.push({ p0, d, len, end: [p0[0] + d[0] * len, p0[1] + d[1] * len, p0[2] + d[2] * len] });
      O.rotation.set(0, 0, 0);
    }
    root.add(hairs);
    // soil grains with water films
    const NS = 38;
    const soil = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(1, 0)), M('#8a6a4a'), NS);
    for (let i = 0; i < NS; i++) {
      const a = rnd() * Math.PI * 2; const r = 1.5 + rnd() * 1.8; const s = 0.18 + rnd() * 0.3;
      O.position.set(Math.cos(a) * r, -2.6 + rnd() * 5.4, Math.sin(a) * r); O.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); O.scale.set(s, s * 0.8, s); O.updateMatrix(); soil.setMatrixAt(i, O.matrix);
    }
    root.add(soil);

    // water: from soil into a hair, along it to the root, then up the stele
    const NW = 30;
    const water = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.05, 0)), M('#4fb3ff'), NW);
    water.frustumCulled = false; root.add(water);
    const W = Array.from({ length: NW }, (_, i) => ({ h: hairEnds[(i * 7) % NH], ph: rnd() }));
    const v = [0, 0, 0];
    const update = (dt, t) => {
      W.forEach((w, i) => {
        const u = (t * 0.15 + w.ph) % 1; const { p0, d, len } = w.h;
        if (u < 0.55) { const f = len * (1.25 - (u / 0.55) * 1.25); v[0] = p0[0] + d[0] * f; v[1] = p0[1] + d[1] * f; v[2] = p0[2] + d[2] * f; }
        else if (u < 0.7) { const k = 1 - ((u - 0.55) / 0.15) * 0.75; v[0] = p0[0] * k; v[1] = p0[1]; v[2] = p0[2] * k; }
        else { const k = (u - 0.7) / 0.3; v[0] = p0[0] * 0.25; v[1] = p0[1] + k * 1.8; v[2] = p0[2] * 0.25; }
        O.position.set(v[0], v[1], v[2]); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); water.setMatrixAt(i, O.matrix);
      });
      water.instanceMatrix.needsUpdate = true;
    };
    update(0, 0);

    camera.position.set(3.6, 1.0, 6.2);
    camera.lookAt(0, 0, 0);
    return {
      update,
      labels: [
        { text: 'Root hair (one cell)', pos: hairEnds[3].end },
        { text: 'Root cap', pos: [0, -2.7, 0] },
        { text: 'Growing tip', pos: [0.5, -2.0, 0] },
        { text: 'Xylem core (stele)', pos: [0, 2.9, 0] },
        { text: 'Soil particle', pos: [2.2, -1.2, 1.2] },
        { text: 'Water drawn in', pos: [-1.0, 0.5, 0.8] },
        { text: 'Epidermis', pos: [0.55, 2.8, 0] },
      ],
      dispose() {
        scene.remove(root);
        rings.dispose(); hairs.dispose(); soil.dispose(); water.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
