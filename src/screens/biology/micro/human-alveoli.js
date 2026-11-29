// Micro scene: alveolar sacs at the end of a terminal bronchiole, wrapped in pulmonary capillaries.
// Oxygen (yellow) diffuses from the air into the blood; carbon dioxide (violet) diffuses out into the air.
export default {
  id: 'human-alveoli',
  title: 'Alveoli and gas exchange',
  scale: '≈ 0.2 mm (one alveolus)',
  caption: 'Grape-like alveoli at the end of a bronchiole are wrapped in capillaries: oxygen (yellow) diffuses into the blood, turning it from blue (oxygen-poor) to red, while carbon dioxide (violet) moves out into the air.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#0f1420');
    root.add(new THREE.HemisphereLight('#fff4f2', '#2a2236', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(3, 6, 6); root.add(sun);

    let seed = 23;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tmp = new THREE.Object3D();
    const tube = (pts, r, mat, segs = 32) => { const m = new THREE.Mesh(G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, 6, false)), mat); return m; };

    // ---- airway: terminal bronchiole -> respiratory bronchiole -> alveolar ducts
    const airMat = M({ color: '#efc4b8' });
    const BRANCH = V(-1.6, 1.0, 0.1);
    const bronchiolePts = [V(-4.6, 3.4, -0.4), V(-3.4, 2.5, -0.2), V(-2.4, 1.6, 0), BRANCH];
    root.add(tube(bronchiolePts, 0.34, airMat));
    const bronchiole = new THREE.CatmullRomCurve3(bronchiolePts);
    // smooth muscle rings around the bronchiole
    const ringMat = M({ color: '#c96a6a' });
    for (let i = 1; i < 6; i++) {
      const u = i / 6.5; const p = bronchiole.getPointAt(u); const tg = bronchiole.getTangentAt(u);
      const ring = new THREE.Mesh(G(new THREE.TorusGeometry(0.37, 0.04, 4, 14)), ringMat);
      ring.position.copy(p); ring.quaternion.setFromUnitVectors(V(0, 0, 1), tg); root.add(ring);
    }

    const SACS = [
      { c: V(0.4, 1.7, 0.5), duct: [BRANCH, V(-0.9, 1.5, 0.3), V(-0.2, 1.65, 0.45)] },
      { c: V(0.7, -0.5, -0.6), duct: [BRANCH, V(-0.9, 0.4, -0.2), V(0.1, -0.2, -0.5)] },
      { c: V(-0.9, -0.9, 1.2), duct: [BRANCH, V(-1.4, 0.2, 0.6), V(-1.1, -0.4, 1.0)] },
    ];
    const ALV_R = 0.42; const SHELL = 0.78; const CAP_R = 1.2;
    const alvGeo = G(new THREE.IcosahedronGeometry(ALV_R, 1));
    const alvMat = M({ color: '#f6a3ae', transparent: true, opacity: 0.58, depthWrite: false });
    const coreMat = M({ color: '#f9c6c8', transparent: true, opacity: 0.4, depthWrite: false });
    const pGeo = G(new THREE.OctahedronGeometry(0.055, 0));
    const o2Mat = B({ color: '#ffe45c' });
    const co2Mat = B({ color: '#c9a0ff' });

    const fib = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n; const r = Math.sqrt(1 - y * y); const a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); };
    // colour along a capillary: blue (arriving, O₂-poor) -> red (leaving, O₂-rich)
    const blue = new THREE.Color('#3f63d6'); const red = new THREE.Color('#e0302f');
    function capillary(points, radius) {
      const curve = new THREE.CatmullRomCurve3(points);
      const TS = 40; const RS = 4;
      const geo = G(new THREE.TubeGeometry(curve, TS, radius, RS, false));
      const n = geo.attributes.position.count; const col = new Float32Array(n * 3); const c = new THREE.Color();
      for (let k = 0; k < n; k++) {
        const u = Math.floor(k / (RS + 1)) / TS;
        c.copy(blue).lerp(red, Math.min(1, Math.max(0, (u - 0.15) / 0.6)));
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return geo;
    }
    const capMat = M({ vertexColors: true });

    const sacData = SACS.map((S, si) => {
      const g = new THREE.Group(); g.position.copy(S.c); root.add(g);
      const art = []; const ven = [];
      root.add(tube(S.duct, 0.2, airMat, 20));
      const toDuct = S.duct[1].clone().sub(S.c).normalize();
      // alveoli: a cluster on a sphere, leaving the side facing the duct open
      const dirs = [];
      for (let i = 0; i < 16; i++) { const d = fib(i, 16); if (d.dot(toDuct) < 0.72) dirs.push(d); }
      const alv = new THREE.InstancedMesh(alvGeo, alvMat, dirs.length);
      dirs.forEach((d, i) => { tmp.position.copy(d).multiplyScalar(SHELL); tmp.rotation.set(rnd() * 3, rnd() * 3, 0); tmp.scale.setScalar(0.9 + rnd() * 0.2); tmp.updateMatrix(); alv.setMatrixAt(i, tmp.matrix); });
      alv.renderOrder = 3; g.add(alv);
      const core = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.55, 1)), coreMat); core.renderOrder = 3; g.add(core);
      // capillaries: arcs hugging the cluster, from the arteriole side (blue) round to the venule side (red)
      const a0 = V(0, 0, 1).cross(toDuct).normalize(); if (a0.lengthSq() < 0.01) a0.set(1, 0, 0);
      for (let k = 0; k < 5; k++) {
        const axis = toDuct.clone().applyAxisAngle(a0, -0.6 + k * 0.3).normalize();
        const perp = V(0, 1, 0).cross(axis); if (perp.lengthSq() < 0.01) perp.set(1, 0, 0); perp.normalize();
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const ang = -2.6 + j * 0.52;
          const p = perp.clone().applyAxisAngle(axis, ang).multiplyScalar(CAP_R + 0.06 * Math.sin(j * 1.9 + k));
          p.addScaledVector(axis, (k - 2) * 0.3);
          pts.push(p);
        }
        g.add(new THREE.Mesh(capillary(pts, 0.05), capMat));
        art.push(pts[0].clone().add(S.c)); ven.push(pts[pts.length - 1].clone().add(S.c));
      }
      // gas particles (positions in the sac's local frame)
      const N2 = 14;
      const o2 = new THREE.InstancedMesh(pGeo, o2Mat, N2); const co2 = new THREE.InstancedMesh(pGeo, co2Mat, N2);
      g.add(o2, co2);
      const P = [];
      for (let i = 0; i < N2 * 2; i++) P.push({ d: dirs[Math.floor(rnd() * dirs.length)], j: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.5), ph: rnd(), sp: 0.22 + rnd() * 0.15 });
      return { g, o2, co2, P, N2, art, ven };
    });

    // pulmonary arteriole (O₂-poor, blue) feeding the capillaries and venule (O₂-rich, red) draining them
    const ART_TRUNK = [V(-4.3, 2.0, -1.6), V(-2.9, 1.0, -1.5), V(-1.6, 0.3, -1.3)];
    const VEN_TRUNK = [V(-1.7, 0.1, 1.9), V(-2.9, 0.9, 2.0), V(-4.2, 1.9, 1.9)];
    const artMat = M({ color: '#3f63d6' }); const venMat = M({ color: '#e0302f' });
    root.add(tube(ART_TRUNK, 0.14, artMat, 24));
    root.add(tube(VEN_TRUNK, 0.14, venMat, 24));
    sacData.forEach((s) => {
      root.add(tube([ART_TRUNK[2], ...s.art], 0.08, artMat, 32));
      root.add(tube([...s.ven, VEN_TRUNK[0]], 0.08, venMat, 32));
    });

    // air moving in and out of the bronchiole with each breath
    const AIRN = 18;
    const air = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.06, 0)), B({ color: '#dff6ff' }), AIRN);
    root.add(air);
    const airPh = Array.from({ length: AIRN }, () => [rnd(), (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4]);

    const pos = new THREE.Vector3();
    function animate(t) {
      const breath = Math.sin(t * 0.9);                 // + inhale, - exhale
      const sc = 1 + 0.045 * breath;
      sacData.forEach((s) => {
        s.g.scale.setScalar(sc);
        s.P.forEach((p, i) => {
          const u = ((t * p.sp + p.ph) % 1 + 1) % 1;
          const isO2 = i < s.N2;
          // O₂: from inside the alveolus out across the wall to the capillary; CO₂: the reverse
          const r = isO2 ? 0.55 + u * (CAP_R - 0.5) : CAP_R + 0.02 - u * (CAP_R - 0.45);
          pos.copy(p.d).multiplyScalar(r).addScaledVector(p.j, isO2 ? 1 - u : u);
          const k = Math.min(1, u * 6, (1 - u) * 6);
          tmp.position.copy(pos); tmp.rotation.set(0, t + i, 0); tmp.scale.setScalar(Math.max(0.001, k)); tmp.updateMatrix();
          (isO2 ? s.o2 : s.co2).setMatrixAt(isO2 ? i : i - s.N2, tmp.matrix);
        });
        s.o2.instanceMatrix.needsUpdate = true; s.co2.instanceMatrix.needsUpdate = true;
      });
      for (let i = 0; i < AIRN; i++) {
        const [ph, ox, oz] = airPh[i];
        const u = Math.min(0.999, Math.max(0, ((ph + 0.25 * Math.sin(t * 0.9 - 0.6)) % 1 + 1) % 1));
        bronchiole.getPointAt(u, pos);
        tmp.position.set(pos.x + ox, pos.y + oz * 0.5, pos.z + oz); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
        air.setMatrixAt(i, tmp.matrix);
      }
      air.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(2.8, 2.6, 8.4);
    camera.lookAt(-0.6, 0.6, 0.3);

    const s0 = SACS[0].c; const s1 = SACS[1].c; const s2 = SACS[2].c;
    const labels = [
      { text: 'Terminal bronchiole', pos: bronchiolePts[1].toArray() },
      { text: 'Alveolar duct', pos: SACS[2].duct[1].toArray() },
      { text: 'Alveolus', pos: [s0.x + 0.4, s0.y + 0.85, s0.z + 0.3] },
      { text: 'Capillary', pos: [s1.x + 0.9, s1.y - 0.6, s1.z + 0.4] },
      { text: 'O₂ into blood (yellow)', pos: [s2.x - 0.2, s2.y - 1.15, s2.z + 0.4] },
      { text: 'CO₂ out to air (violet)', pos: [s1.x + 0.2, s1.y + 1.1, s1.z + 0.6] },
      { text: 'Arteriole (O₂-poor)', pos: ART_TRUNK[1].toArray() },
      { text: 'Venule (O₂-rich)', pos: VEN_TRUNK[1].toArray() },
    ];

    return {
      target: [-0.6, 0.6, 0.3],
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
