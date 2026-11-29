// Micro scene: one column-shaped enterocyte (intestinal absorptive cell) with its brush border of microvilli.
export default {
  id: 'human-microvilli',
  title: 'Microvilli (brush border)',
  scale: '≈ 1 µm (one microvillus)',
  caption: 'An intestinal cell crowned by a dense brush border of microvilli, each stiffened by an actin core; nutrients enter at the tips and leave the cell at its base towards the blood.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#0e1622');
    root.add(new THREE.HemisphereLight('#f2f6ff', '#2c2440', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(4, 7, 5); root.add(sun);

    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tmp = new THREE.Object3D();

    // ---- the cell: hexagonal column, apical surface at y = TOP
    const CR = 1.5; const TOP = 2; const BOT = -3;
    const cell = new THREE.Mesh(G(new THREE.CylinderGeometry(CR, CR, TOP - BOT, 6, 1)),
      M({ color: '#f0b39a', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    cell.position.y = (TOP + BOT) / 2; cell.renderOrder = 3; root.add(cell);
    const apical = new THREE.Mesh(G(new THREE.CircleGeometry(CR * 0.995, 6)), M({ color: '#f3c0a6', side: THREE.DoubleSide }));
    apical.rotation.set(-Math.PI / 2, 0, Math.PI / 2); apical.position.y = TOP - 0.005; root.add(apical);
    const basal = new THREE.Mesh(G(new THREE.CircleGeometry(CR * 0.995, 6)), M({ color: '#c9806c', side: THREE.DoubleSide }));
    basal.rotation.set(Math.PI / 2, 0, Math.PI / 2); basal.position.y = BOT; root.add(basal);
    // basement membrane under the cell
    const bm = new THREE.Mesh(G(new THREE.CylinderGeometry(CR * 1.15, CR * 1.15, 0.12, 6)), M({ color: '#8b6fb0' }));
    bm.position.y = BOT - 0.08; root.add(bm);

    // tight junction belt + terminal web just under the apical surface
    const tj = new THREE.Mesh(G(new THREE.TorusGeometry(CR, 0.06, 4, 6)), M({ color: '#ffd166', emissive: '#3a2c00' }));
    tj.rotation.set(Math.PI / 2, 0, Math.PI / 2); tj.position.y = TOP - 0.15; root.add(tj);
    const web = new THREE.Mesh(G(new THREE.CylinderGeometry(CR * 0.94, CR * 0.94, 0.1, 6)), M({ color: '#b85c7a', transparent: true, opacity: 0.6 }));
    web.position.y = TOP - 0.25; root.add(web);

    // nucleus (basal), Golgi above it, mitochondria scattered
    const nucleus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.62, 2)), M({ color: '#7a4fc9' }));
    nucleus.scale.set(1, 1.45, 1); nucleus.position.set(0, -1.75, 0); root.add(nucleus);
    const nucleolus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.2, 1)), M({ color: '#3f2478' }));
    nucleolus.position.set(0.18, -1.55, 0.4); root.add(nucleolus);
    const golgiMat = M({ color: '#ffb347' });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Mesh(G(new THREE.TorusGeometry(0.42 - i * 0.05, 0.04, 3, 14, Math.PI * 0.9)), golgiMat);
      g.position.set(0, -0.55 + i * 0.1, 0.1); g.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); root.add(g);
    }
    const MITO = 12;
    const mito = new THREE.InstancedMesh(G(new THREE.CapsuleGeometry(0.1, 0.3, 2, 6)), M({ color: '#ff7a59' }), MITO);
    for (let i = 0; i < MITO; i++) {
      const a = rnd() * Math.PI * 2; const r = 0.5 + rnd() * 0.6;
      tmp.position.set(Math.cos(a) * r, -0.2 + rnd() * 1.9, Math.sin(a) * r);
      tmp.rotation.set(rnd() * 0.6, rnd() * 3, rnd() * 0.6); tmp.updateMatrix(); mito.setMatrixAt(i, tmp.matrix);
    }
    root.add(mito);

    // ---- brush border: microvilli on a hexagonal grid clipped to the apical hexagon
    const MVH = 0.8; const MVR = 0.045; const SP = 0.15;
    const inHex = (x, z, r) => {
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; if (x * Math.sin(a) + z * Math.cos(a) > r * Math.cos(Math.PI / 6)) return false; }
      return true;
    };
    const spots = [];
    for (let row = -14; row <= 14; row++) {
      for (let col = -14; col <= 14; col++) {
        const x = col * SP + (row % 2 ? SP / 2 : 0); const z = row * SP * 0.866;
        if (inHex(x, z, CR - 0.08)) spots.push({ x, z, h: MVH * (0.92 + rnd() * 0.16), ph: rnd() * 6.28 });
      }
    }
    const NV = spots.length;
    const mvGeo = G(new THREE.CapsuleGeometry(MVR, MVH - 2 * MVR, 2, 6)); mvGeo.translate(0, MVH / 2, 0);
    const coreGeo = G(new THREE.CylinderGeometry(0.014, 0.014, MVH + 0.22, 3, 1)); coreGeo.translate(0, (MVH + 0.22) / 2 - 0.25, 0);
    const mv = new THREE.InstancedMesh(mvGeo, M({ color: '#ffd2bd', transparent: true, opacity: 0.6, depthWrite: false }), NV);
    const core = new THREE.InstancedMesh(coreGeo, M({ color: '#c0306a' }), NV);
    mv.renderOrder = 4;
    root.add(core, mv);
    function placeMicrovilli(t) {
      for (let i = 0; i < NV; i++) {
        const s = spots[i];
        tmp.position.set(s.x, TOP, s.z);
        tmp.rotation.set(0.025 * Math.sin(t * 1.3 + s.ph), 0, 0.025 * Math.cos(t * 1.1 + s.ph));
        tmp.scale.set(1, s.h / MVH, 1);
        tmp.updateMatrix();
        mv.setMatrixAt(i, tmp.matrix); core.setMatrixAt(i, tmp.matrix);
      }
      mv.instanceMatrix.needsUpdate = true; core.instanceMatrix.needsUpdate = true;
    }
    placeMicrovilli(0);
    // glycocalyx: faint fuzzy coat over the tips
    const gly = new THREE.Mesh(G(new THREE.CylinderGeometry(CR - 0.02, CR - 0.02, 0.22, 6)), M({ color: '#9fe3c8', transparent: true, opacity: 0.16, depthWrite: false }));
    gly.position.y = TOP + MVH + 0.06; gly.renderOrder = 5; root.add(gly);

    // ---- nutrients: arrive at the tips, cross the cell, leave at the base
    const PN = 36;
    const pGeo = G(new THREE.OctahedronGeometry(0.06, 0));
    const glucose = new THREE.InstancedMesh(pGeo, B({ color: '#ffe14a' }), PN / 2);
    const amino = new THREE.InstancedMesh(pGeo, B({ color: '#7dff9a' }), PN / 2);
    root.add(glucose, amino);
    const parts = [];
    const spawn = (p, life) => {
      const s = spots[Math.floor(rnd() * NV)];
      p.a = new THREE.Vector3(s.x + (rnd() - 0.5) * 0.8, TOP + 2.2 + rnd() * 1.2, s.z + (rnd() - 0.5) * 0.8);
      p.b = new THREE.Vector3(s.x, TOP + s.h, s.z);
      p.c = new THREE.Vector3(s.x * 0.6, BOT - 0.2, s.z * 0.6);
      p.life = life; p.dur = 6 + rnd() * 3;
    };
    for (let i = 0; i < PN; i++) { const p = {}; spawn(p, rnd() * 8); parts.push(p); }
    const v = new THREE.Vector3();
    function placeParticles(dt) {
      parts.forEach((p, i) => {
        p.life += dt; if (p.life > p.dur) spawn(p, 0);
        const u = p.life / p.dur;
        if (u < 0.4) v.lerpVectors(p.a, p.b, u / 0.4); else v.lerpVectors(p.b, p.c, (u - 0.4) / 0.6);
        const s = Math.min(1, p.life * 2, (p.dur - p.life) * 2);
        tmp.position.copy(v); tmp.rotation.set(0, p.life * 2, 0); tmp.scale.setScalar(Math.max(0.001, s)); tmp.updateMatrix();
        (i % 2 ? amino : glucose).setMatrixAt(i >> 1, tmp.matrix);
      });
      glucose.instanceMatrix.needsUpdate = true; amino.instanceMatrix.needsUpdate = true;
    }
    placeParticles(0);

    camera.position.set(4.6, 3.8, 6.2);
    camera.lookAt(0, 0.4, 0);

    const labels = [
      { text: 'Brush border (microvilli)', pos: [-0.6, TOP + MVH + 0.1, 0.9] },
      { text: 'Actin core', pos: [0.9, TOP + 0.35, 0.6] },
      { text: 'Glycocalyx', pos: [0.4, TOP + MVH + 0.18, -1.0] },
      { text: 'Tight junction', pos: [CR * 0.87, TOP - 0.15, CR * 0.5] },
      { text: 'Terminal web', pos: [-CR * 0.8, TOP - 0.25, CR * 0.3] },
      { text: 'Mitochondria', pos: [0.8, 0.6, 0.4] },
      { text: 'Golgi apparatus', pos: [0, -0.45, 0.5] },
      { text: 'Nucleus', pos: [0, -1.75, 0.62] },
      { text: 'Base: nutrients exit to blood', pos: [0, BOT - 0.1, CR] },
    ];

    return {
      target: [0, 0.4, 0],
      labels,
      update(dt, t) { placeMicrovilli(t); placeParticles(Math.min(dt, 0.1)); },
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
