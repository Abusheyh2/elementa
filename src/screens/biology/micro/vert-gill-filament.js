// Micro scene: gill filaments with lamellae, showing countercurrent flow of water and blood.
import { makeKit } from '../data/vertebrates/lib/micro-kit.js';

export default {
  id: 'vert-gill-filament',
  title: 'Gill filaments',
  scale: '≈ 1 mm',
  caption: 'Water (blue) flows between the thin lamellae one way while blood (red) flows through them the opposite way, so blood always meets fresher water and picks up oxygen all along.',
  build(THREE, scene, camera) {
    const K = makeKit(THREE, scene, '#0a1c2a');
    const { G, M, B, mesh, inst, setI } = K;
    const FZ = [-0.95, 0, 0.95];   // filament positions along z
    const NL = 14;                  // lamellae per side per filament
    const H = 2.6;                  // filament height
    const lamY = (k) => -1.15 + (k + 0.5) * (H - 0.2) / NL;
    // gill arch
    mesh(G(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 12)), M({ color: '#d98c8c' }), [0, -1.45, 0], [Math.PI / 2, 0, 0]);
    // filaments
    const filGeo = G(new THREE.BoxGeometry(0.16, H, 0.34));
    FZ.forEach((z) => mesh(filGeo, M({ color: '#c0392b' }), [0, -0.15, z]));
    // lamellae: thin plates sticking out on both sides of each filament, stacked along the filament
    const lamGeo = G(new THREE.BoxGeometry(0.56, 0.035, 0.3));
    const lam = inst(lamGeo, M({ color: '#ff8a8a', transparent: true, opacity: 0.85 }), FZ.length * NL * 2);
    let n = 0;
    FZ.forEach((z) => { for (let k = 0; k < NL; k++) for (const sx of [-1, 1]) setI(lam, n++, [sx * 0.36, lamY(k), z]); });
    lam.instanceMatrix.needsUpdate = true;

    // water particles: travel in -x... no: water crosses the lamellae along z? We show flow across the plate width (x).
    // Water flows from +x to -x between lamellae; blood inside lamellae flows from -x to +x.
    const NW = 90, NBp = 84;
    const dot = G(new THREE.IcosahedronGeometry(0.035, 0));
    const water = inst(dot, B({ color: '#7fd0ff' }), NW);
    const blood = inst(dot, B({ color: '#ffffff' }), NBp);
    const wp = [], bp = [];
    for (let i = 0; i < NW; i++) wp.push({ x: K.rnd() * 1.4 - 0.7, k: Math.floor(K.rnd() * NL), f: Math.floor(K.rnd() * 3), side: K.rnd() < 0.5 ? -1 : 1, z: (K.rnd() - 0.5) * 0.2 });
    for (let i = 0; i < NBp; i++) bp.push({ x: K.rnd() * 0.5, k: Math.floor(K.rnd() * NL), f: Math.floor(K.rnd() * 3), side: K.rnd() < 0.5 ? -1 : 1 });
    const cLow = new THREE.Color('#6a4c93'); const cHigh = new THREE.Color('#ff2b2b'); const c = new THREE.Color();
    // arrows
    const arrowMat = B({ color: '#7fd0ff' });
    const coneG = G(new THREE.ConeGeometry(0.09, 0.22, 8));
    mesh(G(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6)), arrowMat, [0, 1.55, 1.6], [0, 0, Math.PI / 2]);
    mesh(coneG, arrowMat, [-0.6, 1.55, 1.6], [0, 0, Math.PI / 2]);
    const bMat = B({ color: '#ff4d4d' });
    mesh(G(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6)), bMat, [0, 1.3, 1.6], [0, 0, Math.PI / 2]);
    mesh(coneG, bMat, [0.6, 1.3, 1.6], [0, 0, -Math.PI / 2]);

    camera.position.set(2.6, 1.4, 4.2);
    camera.lookAt(0, 0, 0);
    return {
      update(dt) {
        const d = Math.min(dt, 0.05);
        wp.forEach((p, i) => {
          p.x -= d * 0.5;
          if (p.x < -0.75) { p.x = 0.75; p.k = Math.floor(K.rnd() * NL); }
          const y = lamY(p.k) + (H - 0.2) / NL / 2;
          setI(water, i, [p.x + p.side * 0.0, y, FZ[p.f] + p.z]);
        });
        bp.forEach((p, i) => {
          p.x += d * 0.18;
          if (p.x > 0.56) p.x = 0;
          const x = p.side < 0 ? -0.08 - (0.56 - p.x) : 0.08 + p.x; // left plates: blood also moves toward +x
          setI(blood, i, [x, lamY(p.k), FZ[p.f]]);
          c.copy(cLow).lerp(cHigh, Math.min(1, (x + 0.64) / 1.28));
          blood.setColorAt(i, c);
        });
        water.instanceMatrix.needsUpdate = true;
        blood.instanceMatrix.needsUpdate = true;
        if (blood.instanceColor) blood.instanceColor.needsUpdate = true;
      },
      labels: [
        { text: 'Gill arch', pos: [0, -1.45, -1.7] },
        { text: 'Gill filament', pos: [0, 1.15, -0.95] },
        { text: 'Lamellae', pos: [0.64, 0.4, 0] },
        { text: 'Water flow', pos: [-0.75, 1.62, 1.6] },
        { text: 'Blood flow (countercurrent)', pos: [0.75, 1.22, 1.6] },
      ],
      dispose() { K.dispose(); },
    };
  },
};
