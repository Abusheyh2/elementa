// Micro scene: a motor-type neuron — dendrites, cell body, axon hillock, myelinated axon with nodes of Ranvier,
// axon terminals and a synapse onto the next cell. A nerve impulse jumps from node to node (saltatory conduction)
// and triggers neurotransmitter release across the synaptic cleft.
export default {
  id: 'human-neuron',
  title: 'Neuron and synapse',
  scale: '≈ 100 µm (cell body ≈ 20 µm)',
  caption: 'Dendrites collect signals, the cell body integrates them, and the impulse races along the myelinated axon by jumping between nodes of Ranvier, then releases neurotransmitters at the synapse.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#0d1020');
    root.add(new THREE.HemisphereLight('#eef0ff', '#2a2040', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(2, 5, 6); root.add(sun);

    let seed = 31;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const tmp = new THREE.Object3D();

    // ---- cell body (soma) with nucleus
    const SOMA = V(-3.0, 0, 0);
    const soma = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.62, 1)), M({ color: '#9b6bd6', transparent: true, opacity: 0.82 }));
    soma.position.copy(SOMA); soma.scale.set(1.1, 0.95, 0.95); root.add(soma);
    const nucleus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.28, 1)), M({ color: '#4b2c86' }));
    nucleus.position.copy(SOMA).add(V(-0.05, 0.05, 0.12)); root.add(nucleus);
    const nucleolus = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.09, 0)), M({ color: '#ff9ad5' }));
    nucleolus.position.copy(nucleus.position).add(V(0.08, 0.06, 0.2)); root.add(nucleolus);

    // ---- dendrites: recursive branching, drawn as instanced cylinder segments with joint spheres
    const segs = []; const tips = [];
    function branch(from, dir, len, r, depth) {
      const to = from.clone().addScaledVector(dir, len);
      segs.push({ a: from, b: to, r });
      if (depth === 0) { tips.push(to); return; }
      for (let k = 0; k < 2; k++) {
        const nd = dir.clone().applyAxisAngle(V(0, 0, 1), (k ? 1 : -1) * (0.35 + rnd() * 0.3)).applyAxisAngle(V(1, 0, 0), (rnd() - 0.5) * 0.9).normalize();
        branch(to, nd, len * 0.68, r * 0.62, depth - 1);
      }
    }
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI * 0.5 + (i / 5) * Math.PI + (rnd() - 0.5) * 0.2;     // spread over the left side
      const dir = V(Math.cos(ang), Math.sin(ang), (rnd() - 0.5) * 0.8).normalize();
      branch(SOMA.clone().addScaledVector(dir, 0.5), dir, 0.75 + rnd() * 0.2, 0.1, 2);
    }
    const segGeo = G(new THREE.CylinderGeometry(1, 1, 1, 6, 1));
    const jointGeo = G(new THREE.IcosahedronGeometry(1, 0));
    const dendMat = M({ color: '#a77be0' });
    const dend = new THREE.InstancedMesh(segGeo, dendMat, segs.length);
    const joints = new THREE.InstancedMesh(jointGeo, dendMat, segs.length);
    const d = new THREE.Vector3();
    segs.forEach((s, i) => {
      d.subVectors(s.b, s.a); const L = d.length();
      tmp.position.copy(s.a).addScaledVector(d, 0.5); tmp.quaternion.setFromUnitVectors(UP, d.normalize()); tmp.scale.set(s.r, L, s.r); tmp.updateMatrix();
      dend.setMatrixAt(i, tmp.matrix);
      tmp.position.copy(s.b); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(s.r * 1.05); tmp.updateMatrix();
      joints.setMatrixAt(i, tmp.matrix);
    });
    root.add(dend, joints);

    // ---- axon hillock + axon (gently curved)
    const hillock = new THREE.Mesh(G(new THREE.ConeGeometry(0.26, 0.55, 8, 1)), M({ color: '#b48ae6' }));
    hillock.rotation.z = -Math.PI / 2; hillock.position.copy(SOMA).add(V(0.82, 0, 0)); root.add(hillock);
    const axonPts = [];
    for (let i = 0; i <= 10; i++) { const x = -2.15 + i * 0.5; axonPts.push(V(x, 0.35 * Math.sin((x + 2.15) * 0.55), 0.15 * Math.sin(x * 0.8))); }
    const axon = new THREE.CatmullRomCurve3(axonPts);
    const AX_LEN = axon.getLength();
    root.add(new THREE.Mesh(G(new THREE.TubeGeometry(axon, 80, 0.065, 6, false)), M({ color: '#f1cf6a' })));

    // myelin segments (Schwann cells) with nodes of Ranvier between them
    const SEG = 0.62; const GAP = 0.13;
    const myelin = []; const nodes = [];
    let s = 0.18;
    while (s + SEG < AX_LEN - 0.15) { myelin.push(s + SEG / 2); s += SEG; nodes.push(s + GAP / 2); s += GAP; }
    const myGeo = G(new THREE.CapsuleGeometry(0.19, SEG - 0.38 > 0 ? SEG - 0.38 : 0.01, 2, 10));
    const my = new THREE.InstancedMesh(myGeo, M({ color: '#f3efe2' }), myelin.length);
    const schwannN = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.075, 0)), M({ color: '#7d6bb8' }), myelin.length);
    const p = new THREE.Vector3(); const tg = new THREE.Vector3();
    myelin.forEach((m, i) => {
      const u = m / AX_LEN; axon.getPointAt(u, p); tg.copy(axon.getTangentAt(u));
      tmp.position.copy(p); tmp.quaternion.setFromUnitVectors(UP, tg); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); my.setMatrixAt(i, tmp.matrix);
      tmp.position.copy(p).add(V(0, 0.19, 0.04)); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.set(1.4, 0.7, 1); tmp.updateMatrix(); schwannN.setMatrixAt(i, tmp.matrix);
    });
    root.add(my, schwannN);
    const nodePos = nodes.map((n) => axon.getPointAt(n / AX_LEN).clone());
    const nodeRing = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.09, 0.09, GAP * 0.8, 8, 1)), M({ color: '#ffd84a', emissive: '#3a2a00' }), nodes.length);
    nodes.forEach((n, i) => { const u = n / AX_LEN; tmp.position.copy(nodePos[i]); tmp.quaternion.setFromUnitVectors(UP, axon.getTangentAt(u)); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); nodeRing.setMatrixAt(i, tmp.matrix); });
    root.add(nodeRing);

    // ---- axon terminals, boutons and the next cell
    const END = axonPts[axonPts.length - 1].clone();
    const POST_X = 4.25;
    const boutons = [V(POST_X - 0.42, 0.75, 0.25), V(POST_X - 0.4, 0.15, -0.3), V(POST_X - 0.42, -0.45, 0.3), V(POST_X - 0.45, -0.95, -0.15)];
    const termMat = M({ color: '#e7c55a' });
    boutons.forEach((b) => {
      const mid = END.clone().lerp(b, 0.5).add(V(0, 0, 0.1));
      root.add(new THREE.Mesh(G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([END, mid, b]), 12, 0.045, 5, false)), termMat));
    });
    const bout = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.2, 1)), M({ color: '#f0b84a' }), boutons.length);
    boutons.forEach((b, i) => { tmp.position.copy(b); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); bout.setMatrixAt(i, tmp.matrix); });
    root.add(bout);
    // the next neuron's dendrite, receiving the synapses
    const post = new THREE.CatmullRomCurve3([V(POST_X + 0.45, -2.2, 0), V(POST_X, -0.6, 0), V(POST_X + 0.05, 0.8, 0), V(POST_X + 0.5, 2.2, 0.2)]);
    root.add(new THREE.Mesh(G(new THREE.TubeGeometry(post, 30, 0.2, 8, false)), M({ color: '#4fc3b0' })));
    // receptors (small dots on the next cell, facing each bouton)
    const rec = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.045, 0)), M({ color: '#1f7a6c' }), boutons.length * 3);
    boutons.forEach((b, i) => { for (let k = 0; k < 3; k++) { tmp.position.set(POST_X - 0.17, b.y + (k - 1) * 0.08, b.z * 0.4); tmp.quaternion.set(0, 0, 0, 1); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); rec.setMatrixAt(i * 3 + k, tmp.matrix); } });
    root.add(rec);

    // ---- the impulse: spark + glow, plus neurotransmitter particles
    const spark = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.12, 1)), B({ color: '#fff7a0' }));
    const glow = new THREE.Mesh(G(new THREE.IcosahedronGeometry(0.32, 1)), B({ color: '#ffe14a', transparent: true, opacity: 0.35, depthWrite: false }));
    root.add(spark, glow);
    const NT = 36;
    const nt = new THREE.InstancedMesh(G(new THREE.OctahedronGeometry(0.035, 0)), B({ color: '#ff6fb1' }), NT);
    root.add(nt);
    const ntData = Array.from({ length: NT }, (_, i) => ({ b: i % boutons.length, oy: (rnd() - 0.5) * 0.3, oz: (rnd() - 0.5) * 0.3, dl: rnd() * 0.4 }));

    const tip = tips[Math.floor(tips.length / 2)];
    const T_DEND = 0.6; const T_SOMA = 0.25; const T_NODE = 0.14; const T_TERM = 0.3; const T_REL = 1.2;
    const T_AX = (nodes.length + 1) * T_NODE;
    const PERIOD = T_DEND + T_SOMA + T_AX + T_TERM + T_REL + 0.9;
    const AX_START = axon.getPointAt(0).clone();
    const q = new THREE.Vector3();
    function animate(t) {
      const ph = ((t % PERIOD) + PERIOD) % PERIOD;
      let vis = true; let k = ph;
      if (k < T_DEND) q.lerpVectors(tip, SOMA, k / T_DEND);
      else if ((k -= T_DEND) < T_SOMA) q.lerpVectors(SOMA, AX_START, k / T_SOMA);
      else if ((k -= T_SOMA) < T_AX) {
        const n = Math.floor(k / T_NODE);                       // saltatory: sit at a node, then jump to the next
        const f = (k % T_NODE) / T_NODE;
        const from = n === 0 ? AX_START : nodePos[Math.min(n - 1, nodePos.length - 1)];
        const to = n >= nodePos.length ? END : nodePos[n];
        q.lerpVectors(from, to, f < 0.7 ? 0 : (f - 0.7) / 0.3);
      } else if ((k -= T_AX) < T_TERM) q.lerpVectors(END, boutons[1], k / T_TERM);
      else vis = false;
      spark.visible = vis; glow.visible = vis;
      if (vis) { spark.position.copy(q); glow.position.copy(q); glow.scale.setScalar(1 + 0.25 * Math.sin(t * 30)); }
      // neurotransmitter release after the impulse reaches the terminals
      const rel = ph - (T_DEND + T_SOMA + T_AX + T_TERM);
      ntData.forEach((n, i) => {
        const u = (rel - n.dl) / (T_REL - 0.4);
        let sc = 0;
        if (u > 0 && u < 1) {
          const b = boutons[n.b];
          tmp.position.set(b.x + 0.18 + u * (POST_X - 0.2 - b.x - 0.18), b.y + n.oy * u, b.z * (1 - 0.6 * u) + n.oz * u);
          sc = Math.min(1, u * 8, (1 - u) * 8);
        } else tmp.position.set(0, 0, 0);
        tmp.quaternion.set(0, 0, 0, 1); tmp.scale.setScalar(Math.max(0.001, sc)); tmp.updateMatrix(); nt.setMatrixAt(i, tmp.matrix);
      });
      nt.instanceMatrix.needsUpdate = true;
    }
    animate(0);

    camera.position.set(0.4, 2.4, 11.5);
    camera.lookAt(0.3, 0, 0);

    const mid = Math.floor(myelin.length / 2);
    const labels = [
      { text: 'Dendrites', pos: tips[2].toArray() },
      { text: 'Cell body (soma)', pos: [SOMA.x, SOMA.y - 0.62, SOMA.z + 0.3] },
      { text: 'Nucleus', pos: nucleus.position.toArray() },
      { text: 'Axon hillock', pos: hillock.position.toArray() },
      { text: 'Myelin sheath (Schwann cell)', pos: axon.getPointAt(myelin[mid] / AX_LEN).clone().add(V(0, 0.2, 0)).toArray() },
      { text: 'Node of Ranvier', pos: nodePos[Math.min(2, nodePos.length - 1)].toArray() },
      { text: 'Axon terminal', pos: boutons[0].toArray() },
      { text: 'Synaptic cleft', pos: [POST_X - 0.2, boutons[2].y, 0.15] },
      { text: 'Next neuron', pos: [POST_X + 0.5, 2.0, 0.2] },
    ];

    return {
      target: [0.3, 0, 0],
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
