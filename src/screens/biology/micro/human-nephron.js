// Micro scene: a nephron, the kidney's filtering unit — glomerulus inside Bowman's capsule, proximal tubule,
// loop of Henle dipping into the medulla, distal tubule and collecting duct, with its blood supply.
// Filtrate (yellow) flows along the tubule; reabsorbed water and nutrients (cyan) return to the blood.
export default {
  id: 'human-nephron',
  title: 'Nephron',
  scale: '≈ 0.2 mm (glomerulus), loop shortened',
  caption: 'Blood is filtered in the glomerulus into Bowman’s capsule; as the filtrate flows through the tubules and the loop of Henle, water, salts and glucose are reabsorbed, and what is left drains into the collecting duct as urine.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#120d14');
    root.add(new THREE.HemisphereLight('#fff4f0', '#2c2030', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(2, 5, 7); root.add(sun);

    let seed = 71;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tmp = new THREE.Object3D();
    const tube = (pts, r, mat, segs = 64, rs = 6) => { const c = new THREE.CatmullRomCurve3(pts); root.add(new THREE.Mesh(G(new THREE.TubeGeometry(c, segs, r, rs, false)), mat)); return c; };

    // ---- backdrop: cortex and medulla
    const BOUND = 0.9;
    const cortex = new THREE.Mesh(G(new THREE.BoxGeometry(9, 3.4, 0.2)), M({ color: '#4a2430', transparent: true, opacity: 0.55, depthWrite: false }));
    cortex.position.set(0, BOUND + 1.7, -1.4); root.add(cortex);
    const medulla = new THREE.Mesh(G(new THREE.BoxGeometry(9, 5, 0.2)), M({ color: '#2e1c34', transparent: true, opacity: 0.55, depthWrite: false }));
    medulla.position.set(0, BOUND - 2.5, -1.4); root.add(medulla);

    // ---- renal corpuscle
    const GC = V(-1.7, 2.8, 0);
    const capsule = new THREE.Mesh(G(new THREE.SphereGeometry(0.72, 18, 12, 0, Math.PI * 2, 0.55, Math.PI - 0.55)),
      M({ color: '#f6c6c0', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    capsule.position.copy(GC); capsule.rotation.z = 0.6; capsule.renderOrder = 3; root.add(capsule);  // opening (vascular pole) tilted up-left
    // glomerulus: a tangled knot of capillary inside the capsule
    const knot = [V(-0.75, 0.85, 0).add(GC)];
    for (let i = 0; i < 26; i++) {
      const d = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.18 + rnd() * 0.32);
      knot.push(d.add(GC));
    }
    knot.push(V(-0.45, 1.0, 0.1).add(GC));
    const glomMat = M({ color: '#d63a3a' });
    tube(knot, 0.055, glomMat, 220, 5);
    const aff = tube([V(-4.0, 4.1, 0.3), V(-3.0, 3.9, 0.2), V(-2.4, 3.65, 0), knot[0]], 0.11, M({ color: '#e0302f' }), 24);
    // efferent arteriole -> peritubular capillaries around the tubules -> vasa recta along the loop -> vein
    const effPts = [knot[knot.length - 1], V(-1.9, 4.0, 0.1), V(-1.0, 3.9, 0.5), V(0.0, 3.5, 0.55), V(0.9, 3.0, 0.5), V(0.4, 2.3, 0.6), V(-0.3, 1.9, 0.55),
      V(0.55, 1.3, 0.45), V(0.6, -1.5, 0.4), V(0.7, -3.4, 0.35), V(1.0, -3.85, 0.3), V(1.3, -3.4, 0.35), V(1.25, -1.5, 0.4), V(1.2, 1.2, 0.45), V(0.6, 3.7, 0.4), V(-1.0, 4.4, 0.3), V(-4.0, 4.5, 0.1)];
    const capC = new THREE.CatmullRomCurve3(effPts);
    {
      const TS = 160; const RS = 4;
      const geo = G(new THREE.TubeGeometry(capC, TS, 0.045, RS, false));
      const n = geo.attributes.position.count; const col = new Float32Array(n * 3); const c = new THREE.Color();
      const a = new THREE.Color('#d63a3a'); const b = new THREE.Color('#3d5fc4');
      for (let k = 0; k < n; k++) { c.copy(a).lerp(b, Math.floor(k / (RS + 1)) / TS); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      root.add(new THREE.Mesh(geo, M({ vertexColors: true })));
    }

    // ---- tubule segments (each shares its end point with the next)
    const pct = [V(-1.15, 2.35, 0), V(-0.7, 2.0, 0.1), V(-0.2, 2.5, -0.1), V(0.3, 2.1, 0.15), V(0.7, 2.7, -0.1), V(0.2, 3.2, 0.1), V(-0.3, 2.9, -0.15), V(0.4, 2.6, 0.2), V(0.95, 2.2, 0), V(0.4, 1.6, 0)];
    const thin = [V(0.4, 1.6, 0), V(0.35, 0.4, 0), V(0.4, -2.0, 0), V(0.5, -3.3, 0), V(0.8, -3.7, 0), V(1.05, -3.3, 0), V(1.05, -2.2, 0)];
    const thick = [V(1.05, -2.2, 0), V(1.05, 0.2, 0), V(0.95, 1.5, 0), V(-0.3, 1.75, 0.05), V(-1.05, 1.8, 0)];
    const dct = [V(-1.05, 1.8, 0), V(-1.5, 1.45, 0.1), V(-0.9, 1.2, -0.1), V(-0.3, 1.35, 0.1), V(0.4, 1.2, -0.1), V(1.4, 1.5, 0), V(2.1, 1.7, 0)];
    const cd = [V(2.4, 4.0, 0), V(2.4, 1.7, 0), V(2.45, -1.0, 0), V(2.5, -4.2, 0)];
    tube(pct, 0.11, M({ color: '#f29b8a' }), 90);
    tube(thin, 0.07, M({ color: '#f5d7c4' }), 80);
    tube(thick, 0.1, M({ color: '#f0a65a' }), 60);
    tube(dct, 0.1, M({ color: '#9fd18b' }), 70);
    tube(cd, 0.17, M({ color: '#8fb3d9' }), 40);
    // a neighbouring nephron's distal tubule joining the collecting duct higher up
    tube([V(3.6, 3.4, -0.4), V(3.0, 3.1, -0.2), V(2.4, 3.0, 0)], 0.09, M({ color: '#7fae72' }), 16);

    // ---- filtrate flowing along the whole tubule into the collecting duct
    const flowPts = [GC.clone().add(V(0.2, -0.2, 0)), ...pct, ...thin.slice(1), ...thick.slice(1), ...dct.slice(1), V(2.4, 1.6, 0), V(2.45, -1.0, 0), V(2.5, -4.2, 0)];
    const flow = new THREE.CatmullRomCurve3(flowPts);
    const FN = 56;
    const filt = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.06, 0)), B({ color: '#ffe45c' }), FN);
    root.add(filt);
    // reabsorption: cyan particles leaving the proximal tubule and the loop towards the capillaries
    const RN = 24;
    const reab = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.045, 0)), B({ color: '#7fe8ff' }), RN);
    root.add(reab);
    const reabData = Array.from({ length: RN }, (_, i) => {
      const src = i < 14 ? new THREE.CatmullRomCurve3(pct).getPointAt(0.1 + rnd() * 0.85) : new THREE.CatmullRomCurve3(thin).getPointAt(0.15 + rnd() * 0.4);
      return { a: src.clone(), b: src.clone().add(V((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.4, 0.45 + rnd() * 0.15)), ph: rnd(), sp: 0.3 + rnd() * 0.25 };
    });
    const p = new THREE.Vector3();
    function animate(t) {
      for (let i = 0; i < FN; i++) {
        const u = ((t * 0.035 + i / FN) % 1 + 1) % 1;
        flow.getPointAt(u, p);
        const s = Math.min(1, u * 30, (1 - u) * 30);
        tmp.position.copy(p); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(Math.max(0.001, s)); tmp.updateMatrix();
        filt.setMatrixAt(i, tmp.matrix);
      }
      filt.instanceMatrix.needsUpdate = true;
      reabData.forEach((r, i) => {
        const u = ((t * r.sp + r.ph) % 1 + 1) % 1;
        p.lerpVectors(r.a, r.b, u);
        tmp.position.copy(p); tmp.scale.setScalar(Math.max(0.001, Math.min(1, u * 5, (1 - u) * 5))); tmp.updateMatrix();
        reab.setMatrixAt(i, tmp.matrix);
      });
      reab.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(0.6, 0.6, 11.5);
    camera.lookAt(0.2, 0.1, 0);

    const labels = [
      { text: 'Glomerulus', pos: GC.toArray() },
      { text: 'Bowman’s capsule', pos: [GC.x - 0.6, GC.y - 0.45, 0.3] },
      { text: 'Afferent arteriole', pos: aff.getPointAt(0.3).toArray() },
      { text: 'Efferent arteriole', pos: effPts[1].toArray() },
      { text: 'Proximal tubule', pos: pct[4].toArray() },
      { text: 'Loop of Henle', pos: thin[4].toArray() },
      { text: 'Distal tubule', pos: dct[2].toArray() },
      { text: 'Collecting duct (urine)', pos: cd[2].toArray() },
      { text: 'Cortex', pos: [-3.8, 1.4, -1.3] },
      { text: 'Medulla', pos: [-3.8, -1.5, -1.3] },
    ];

    return {
      target: [0.2, 0.1, 0],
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
