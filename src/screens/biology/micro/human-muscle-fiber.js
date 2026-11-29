// Micro scene: a skeletal muscle fibre (one long cell) packed with striped myofibrils; one myofibril is pulled out and
// magnified to show two sarcomeres contracting by the sliding filament mechanism.
export default {
  id: 'human-muscle-fiber',
  title: 'Muscle fibre and sarcomere',
  scale: '≈ 2.5 µm (one sarcomere)',
  caption: 'A muscle fibre is filled with striped myofibrils made of repeating sarcomeres; when it contracts, myosin heads pull the actin filaments towards the centre so each sarcomere shortens.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
    const root = new THREE.Group();
    scene.add(root);
    scene.background = new THREE.Color('#120e18');
    root.add(new THREE.HemisphereLight('#fff2ee', '#2e2036', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(2, 6, 7); root.add(sun);
    const tmp = new THREE.Object3D();
    const rodX = (mesh, i, x, y, z, len, r) => { tmp.position.set(x, y, z); tmp.rotation.set(0, 0, -Math.PI / 2); tmp.scale.set(r, len, r); tmp.updateMatrix(); mesh.setMatrixAt(i, tmp.matrix); };
    const unitCyl = G(new THREE.CylinderGeometry(1, 1, 1, 8, 1));

    // ---------------- left: the muscle fibre
    const FX0 = -6.2; const FX1 = -2.6; const FR = 1.4;
    const sarcolemma = new THREE.Mesh(G(new THREE.CylinderGeometry(FR, FR, FX1 - FX0, 24, 1, true)),
      M({ color: '#e8a3a0', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    sarcolemma.rotation.z = -Math.PI / 2; sarcolemma.position.x = (FX0 + FX1) / 2; sarcolemma.renderOrder = 4; root.add(sarcolemma);
    // nuclei sit at the edge of the fibre, under the membrane
    const nuc = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(1, 1)), M({ color: '#6f47b8' }), 3);
    [[-5.4, 0.9], [-4.2, 2.6], [-3.3, 4.4]].forEach(([x, a], i) => { tmp.position.set(x, Math.sin(a) * (FR - 0.12), Math.cos(a) * (FR - 0.12)); tmp.rotation.set(0, 0, 0); tmp.scale.set(0.45, 0.12, 0.16); tmp.updateMatrix(); nuc.setMatrixAt(i, tmp.matrix); });
    root.add(nuc);
    // myofibrils (hex packed) with A bands (dark), I bands (light) and Z lines
    const MF = [[0, 0]];
    for (let k = 0; k < 6; k++) MF.push([Math.cos(k * Math.PI / 3) * 0.58, Math.sin(k * Math.PI / 3) * 0.58]);
    for (let k = 0; k < 12; k++) MF.push([Math.cos(k * Math.PI / 6 + 0.26) * 1.08, Math.sin(k * Math.PI / 6 + 0.26) * 1.08]);
    const MR = 0.25; const SL = 0.7;
    const nS = Math.round((FX1 - FX0) / SL);                    // sarcomeres per myofibril inside the fibre
    const EXT = 4;                                               // extra sarcomeres on the pulled-out myofibril
    const countA = MF.length * nS + EXT; const countI = MF.length * (nS + 1) + EXT;
    const aBand = new THREE.InstancedMesh(unitCyl, M({ color: '#a8323e' }), countA);
    const iBand = new THREE.InstancedMesh(unitCyl, M({ color: '#f2b8b0' }), countI);
    const zLine = new THREE.InstancedMesh(unitCyl, M({ color: '#4a2a5e' }), countI);
    let ia = 0; let ii = 0;
    MF.forEach(([y, z], m) => {
      const n = m === 0 ? nS + EXT : nS;
      for (let j = 0; j < n; j++) rodX(aBand, ia++, FX0 + SL / 2 + j * SL, y, z, SL * 0.64, MR);
      for (let j = 0; j <= n; j++) {
        const x = FX0 + j * SL; const len = j === 0 || j === n ? SL * 0.18 : SL * 0.36;
        const cx = j === 0 ? x + len / 2 : j === n ? x - len / 2 : x;
        rodX(iBand, ii, cx, y, z, len, MR * 0.98);
        rodX(zLine, ii, x, y, z, 0.03, MR * 1.02); ii++;
      }
    });
    root.add(aBand, iBand, zLine);
    const extEnd = FX0 + (nS + EXT) * SL;

    // zoom funnel from the pulled-out myofibril to the magnified sarcomeres
    const funnel = new THREE.Mesh(G(new THREE.CylinderGeometry(1.25, MR, 0.7, 16, 1, true)), M({ color: '#9fd8ff', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    funnel.rotation.z = -Math.PI / 2; funnel.position.x = extEnd + 0.35; root.add(funnel);

    // ---------------- right: two magnified sarcomeres
    const X0 = 3.4;                       // centre Z-disc
    const THICK = 1.6; const THIN = 1.0;   // filament lengths (they never change length — they slide)
    const zDisc = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(1.15, 1.15, 0.07, 6, 1)), M({ color: '#7d5ba6' }), 3);
    const mLine = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 6, 1)), M({ color: '#f0e0ff', transparent: true, opacity: 0.35, depthWrite: false }), 2);
    root.add(zDisc, mLine);
    const thickYZ = [[0, 0]]; for (let k = 0; k < 6; k++) thickYZ.push([Math.cos(k * Math.PI / 3) * 0.62, Math.sin(k * Math.PI / 3) * 0.62]);
    const thinYZ = []; for (let k = 0; k < 6; k++) thinYZ.push([Math.cos(k * Math.PI / 3 + Math.PI / 6) * 0.36, Math.sin(k * Math.PI / 3 + Math.PI / 6) * 0.36]);
    for (let k = 0; k < 6; k++) thinYZ.push([Math.cos(k * Math.PI / 3 + Math.PI / 6) * 0.86, Math.sin(k * Math.PI / 3 + Math.PI / 6) * 0.86]);
    const myosin = new THREE.InstancedMesh(unitCyl, M({ color: '#e8743b' }), thickYZ.length * 2);
    const actin = new THREE.InstancedMesh(unitCyl, M({ color: '#4fa3e0' }), thinYZ.length * 4);
    const HEADS = 6;                          // heads per half filament
    const heads = new THREE.InstancedMesh(G(new THREE.IcosahedronGeometry(0.07, 0)), M({ color: '#ffb070' }), thickYZ.length * 2 * 2 * HEADS * 2);   // filaments x sarcomeres x sides x heads x pairs
    root.add(myosin, actin, heads);

    function sarcomeres(t) {
      const c = 0.5 - 0.5 * Math.cos(t * 1.1);           // 0 relaxed .. 1 contracted
      const L = 2.6 - 0.6 * c;
      const zs = [X0 - L, X0, X0 + L];
      zs.forEach((x, i) => { tmp.position.set(x, 0, 0); tmp.rotation.set(0, 0, -Math.PI / 2); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); zDisc.setMatrixAt(i, tmp.matrix); });
      const ms = [X0 - L / 2, X0 + L / 2];
      let im = 0; let ih = 0; let iac = 0;
      ms.forEach((mx, s) => {
        tmp.position.set(mx, 0, 0); tmp.rotation.set(0, 0, -Math.PI / 2); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); mLine.setMatrixAt(s, tmp.matrix);
        thickYZ.forEach(([y, z]) => {
          rodX(myosin, im++, mx, y, z, THICK, 0.075);
          for (let side = -1; side <= 1; side += 2) {
            for (let h = 0; h < HEADS; h++) {
              const off = 0.2 + h * ((THICK / 2 - 0.25) / HEADS);       // bare zone in the middle has no heads
              const ang = h * 2.1 + s; const stroke = 0.04 * Math.sin(t * 9 + h + s * 2) * c;
              for (let up = 0; up < 2; up++) {
                const a2 = ang + up * Math.PI;
                tmp.position.set(mx + side * (off + stroke), y + Math.cos(a2) * 0.12, z + Math.sin(a2) * 0.12);
                tmp.rotation.set(0, 0, 0); tmp.scale.set(1.3, 0.8, 0.8); tmp.updateMatrix(); heads.setMatrixAt(ih++, tmp.matrix);
              }
            }
          }
        });
      });
      // thin filaments: anchored on each Z-disc, pointing into the neighbouring sarcomere(s)
      [[zs[0], 1], [zs[1], -1], [zs[1], 1], [zs[2], -1]].forEach(([zx, dir]) => {
        thinYZ.forEach(([y, z]) => rodX(actin, iac++, zx + dir * THIN / 2, y, z, THIN, 0.035));
      });
      zDisc.instanceMatrix.needsUpdate = true; mLine.instanceMatrix.needsUpdate = true;
      myosin.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; actin.instanceMatrix.needsUpdate = true;
      return L;
    }
    sarcomeres(0);

    camera.position.set(-0.3, 3.0, 13.5);
    camera.lookAt(-0.3, 0, 0);

    const labels = [
      { text: 'Muscle fibre (one cell)', pos: [-5.0, FR, 0.3] },
      { text: 'Sarcolemma', pos: [-6.0, -FR, 0.4] },
      { text: 'Nucleus', pos: [-4.2, Math.sin(2.6) * FR, Math.cos(2.6) * FR] },
      { text: 'Myofibril', pos: [extEnd - 0.6, MR, 0] },
      { text: 'Sarcomere', pos: [X0 + 1.2, 1.35, 0] },
      { text: 'Z-disc', pos: [X0, -1.2, 0] },
      { text: 'M-line', pos: [X0 - 1.15, -1.0, 0.4] },
      { text: 'Actin (thin filament)', pos: [X0 + 0.4, 0.86, 0.3] },
      { text: 'Myosin (thick filament)', pos: [X0 + 1.2, -0.6, 0.5] },
    ];

    return {
      target: [-0.3, 0, 0],
      labels,
      update(dt, t) { sarcomeres(t); },
      dispose() {
        scene.remove(root);
        root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
