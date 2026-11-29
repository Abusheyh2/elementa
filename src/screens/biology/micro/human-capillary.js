// Micro scene: a capillary bed between an arteriole and a venule. Red blood cells pass in single file through
// capillaries one cell thick; oxygen (yellow) diffuses out to the tissue cells and carbon dioxide (violet) diffuses in.
export default {
  id: 'human-capillary',
  title: 'Capillary bed',
  scale: '≈ 100 µm',
  caption: 'Blood from an arteriole fans out into a network of capillaries one cell thick, where oxygen and nutrients leave for the tissue cells and carbon dioxide enters, then drains into a venule.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#111320');
    root.add(new THREE.HemisphereLight('#fff6ee', '#2b2236', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(2, 5, 7); root.add(sun);

    let seed = 53;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const tmp = new THREE.Object3D();
    const red = new THREE.Color('#e0302f'); const purple = new THREE.Color('#8a3fa8'); const blue = new THREE.Color('#3f63d6');
    const grad = (c, u) => (u < 0.5 ? c.copy(red).lerp(purple, u * 2) : c.copy(purple).lerp(blue, (u - 0.5) * 2));
    function gradTube(curve, radius, segs = 48, rs = 6, u0 = 0, u1 = 1) {
      const geo = G(new THREE.TubeGeometry(curve, segs, radius, rs, false));
      const n = geo.attributes.position.count; const col = new Float32Array(n * 3); const c = new THREE.Color();
      for (let k = 0; k < n; k++) { grad(c, u0 + (u1 - u0) * (Math.floor(k / (rs + 1)) / segs)); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return geo;
    }
    const vcMat = M({ vertexColors: true });

    // ---- arteriole (left) and venule (right)
    const artC = new THREE.CatmullRomCurve3([V(-6, 3.2, -0.6), V(-4.2, 1.6, 0), V(-3.8, -0.4, 0.2), V(-4.4, -2.8, 0)]);
    const venC = new THREE.CatmullRomCurve3([V(4.4, -2.8, 0), V(3.8, -0.4, 0.2), V(4.2, 1.6, 0), V(6, 3.2, -0.6)]);
    root.add(new THREE.Mesh(gradTube(artC, 0.42, 40, 10, 0, 0.05), vcMat));
    root.add(new THREE.Mesh(gradTube(venC, 0.5, 40, 10, 0.95, 1), vcMat));
    // smooth muscle rings around the arteriole
    const ringN = 9;
    const rings = new THREE.InstancedMesh(G(new THREE.TorusGeometry(0.46, 0.06, 4, 14)), M({ color: '#a8505a' }), ringN);
    for (let i = 0; i < ringN; i++) { const u = 0.08 + i * 0.1; tmp.position.copy(artC.getPointAt(u)); tmp.quaternion.setFromUnitVectors(V(0, 0, 1), artC.getTangentAt(u)); tmp.updateMatrix(); rings.setMatrixAt(i, tmp.matrix); }
    root.add(rings);

    // ---- capillaries: wiggly paths from the arteriole to the venule, plus a few cross-links
    const caps = [];
    const NCAP = 7;
    for (let i = 0; i < NCAP; i++) {
      const ua = 0.12 + i * 0.12; const uv = 0.88 - i * 0.12 + (rnd() - 0.5) * 0.04;
      const a = artC.getPointAt(ua); const b = venC.getPointAt(uv);
      const pts = [a];
      for (let k = 1; k < 6; k++) {
        const f = k / 6; const p = a.clone().lerp(b, f);
        p.y += Math.sin(f * Math.PI) * (i - 3) * 0.25 + (rnd() - 0.5) * 0.45; p.z += (rnd() - 0.5) * 1.2;
        pts.push(p);
      }
      pts.push(b);
      const curve = new THREE.CatmullRomCurve3(pts);
      caps.push({ curve, len: curve.getLength() });
      root.add(new THREE.Mesh(gradTube(curve, 0.11, 56, 5), vcMat));
    }
    for (let i = 0; i < NCAP - 1; i++) {
      const u = 0.3 + rnd() * 0.4; const a = caps[i].curve.getPointAt(u); const b = caps[i + 1].curve.getPointAt(u + (rnd() - 0.5) * 0.1);
      const mid = a.clone().lerp(b, 0.5).add(V(0, 0, (rnd() - 0.5) * 0.6));
      root.add(new THREE.Mesh(gradTube(new THREE.CatmullRomCurve3([a, mid, b]), 0.08, 12, 4, u, u), vcMat));
    }
    // precapillary sphincters at the start of each capillary
    const sph = new THREE.InstancedMesh(G(new THREE.TorusGeometry(0.15, 0.05, 4, 10)), M({ color: '#c0605a' }), NCAP);
    root.add(sph);
    const sphPos = caps.map((c) => ({ p: c.curve.getPointAt(0.05).clone(), t: c.curve.getTangentAt(0.05).clone() }));

    // ---- tissue cells around the capillaries
    const TN = 22;
    const tissue = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.55, 1)), M({ color: '#e6c79c', transparent: true, opacity: 0.85 }), TN);
    const tissueNuc = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.2, 0)), M({ color: '#8a6bc4' }), TN);
    const cellsPos = [];
    for (let i = 0; i < TN; i++) {
      const x = -2.8 + (i % 6) * 1.12 + (rnd() - 0.5) * 0.3; const y = -2.4 + Math.floor(i / 6) * 1.55 + (rnd() - 0.5) * 0.3;
      const z = (i % 2 ? -1.1 : 1.0) + (rnd() - 0.5) * 0.3;
      const p = V(x, y, z); cellsPos.push(p);
      tmp.position.copy(p); tmp.rotation.set(rnd() * 3, rnd() * 3, 0); tmp.scale.set(1, 0.75, 0.8); tmp.updateMatrix(); tissue.setMatrixAt(i, tmp.matrix);
      tmp.scale.set(1, 1, 1); tmp.updateMatrix(); tissueNuc.setMatrixAt(i, tmp.matrix);
    }
    root.add(tissueNuc, tissue);

    // ---- red blood cells in single file (colour shifts from bright to dark red as they unload oxygen)
    const PER = 6;
    const rbcGeo = G(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10, 1));
    const rbc = new THREE.InstancedMesh(rbcGeo, M({ color: '#ffffff' }), NCAP * PER);
    root.add(rbc);
    const dark = new THREE.Color('#7a1a3a'); const bright = new THREE.Color('#ff3b3b'); const cc = new THREE.Color();
    // ---- gas particles: O₂ out of the capillaries to the cells, CO₂ from the cells into the capillaries
    const GN = 28;
    const o2 = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.06, 0)), B({ color: '#ffe45c' }), GN);
    const co2 = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.06, 0)), B({ color: '#c9a0ff' }), GN);
    root.add(o2, co2);
    const gas = Array.from({ length: GN * 2 }, () => ({ c: Math.floor(rnd() * NCAP), u: 0.15 + rnd() * 0.7, cell: Math.floor(rnd() * TN), ph: rnd(), sp: 0.25 + rnd() * 0.2 }));

    const p = new THREE.Vector3(); const q = new THREE.Vector3();
    function animate(t) {
      caps.forEach((c, i) => {
        for (let k = 0; k < PER; k++) {
          const u = ((t * 0.55 / c.len * 3 + k / PER + i * 0.13) % 1 + 1) % 1;
          c.curve.getPointAt(u, p);
          tmp.position.copy(p); tmp.quaternion.setFromUnitVectors(UP, c.curve.getTangentAt(u));
          tmp.scale.set(1, 1, 1); tmp.updateMatrix();
          rbc.setMatrixAt(i * PER + k, tmp.matrix);
          rbc.setColorAt(i * PER + k, cc.copy(bright).lerp(dark, u));
        }
        const s = 1 + 0.15 * Math.sin(t * 1.5 + i);
        tmp.position.copy(sphPos[i].p); tmp.quaternion.setFromUnitVectors(V(0, 0, 1), sphPos[i].t); tmp.scale.set(s, s, 1); tmp.updateMatrix();
        sph.setMatrixAt(i, tmp.matrix);
      });
      rbc.instanceMatrix.needsUpdate = true; if (rbc.instanceColor) rbc.instanceColor.needsUpdate = true;
      sph.instanceMatrix.needsUpdate = true;
      gas.forEach((g, i) => {
        const isO2 = i < GN;
        const u = ((t * g.sp + g.ph) % 1 + 1) % 1;
        caps[g.c].curve.getPointAt(g.u, p); q.copy(cellsPos[g.cell]);
        if (isO2) p.lerp(q, u * 0.85); else { q.lerp(p, u * 0.85); p.copy(q); }
        tmp.position.copy(p); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(Math.max(0.001, Math.min(1, u * 6, (1 - u) * 6))); tmp.updateMatrix();
        (isO2 ? o2 : co2).setMatrixAt(isO2 ? i : i - GN, tmp.matrix);
      });
      o2.instanceMatrix.needsUpdate = true; co2.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(0.6, 1.4, 11.5);
    camera.lookAt(0, 0.1, 0);

    const labels = [
      { text: 'Arteriole (O₂-rich)', pos: artC.getPointAt(0.25).toArray() },
      { text: 'Venule (O₂-poor)', pos: venC.getPointAt(0.75).toArray() },
      { text: 'Capillary (one cell thick)', pos: caps[3].curve.getPointAt(0.5).toArray() },
      { text: 'Red blood cells in single file', pos: caps[1].curve.getPointAt(0.35).toArray() },
      { text: 'Precapillary sphincter', pos: sphPos[5].p.toArray() },
      { text: 'Tissue cells', pos: cellsPos[20].toArray() },
      { text: 'O₂ out (yellow), CO₂ in (violet)', pos: caps[5].curve.getPointAt(0.6).toArray() },
    ];

    return {
      target: [0, 0.1, 0],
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
