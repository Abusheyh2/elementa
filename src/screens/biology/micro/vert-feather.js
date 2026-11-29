// Micro scene: structure of a flight-feather vane — rachis, barbs, barbules and hooklets that zip barbs together.
import { makeKit, yTo } from '../data/vertebrates/lib/micro-kit.js';

export default {
  id: 'vert-feather',
  title: 'Feather vane',
  scale: '≈ 1 mm',
  caption: 'Barbs branch off the central shaft; tiny hooked barbules on one barb catch the ridged barbules of the next, zipping the vane into a smooth surface.',
  build(THREE, scene, camera) {
    const K = makeKit(THREE, scene, '#0d1622');
    const { G, M, mesh, inst, setI, root } = K;
    const NB = 8;           // barbs
    const NBL = 22;         // barbules per side per barb
    const ang = 0.75;       // barb angle from the rachis
    const dir = [Math.sin(ang), Math.cos(ang), 0];   // barb direction (x right, y up)
    const nrm = [Math.cos(ang), -Math.sin(ang), 0];  // perpendicular, pointing to the next-lower barb
    const BL = 3.2;         // barb length
    const gap = 0.42;       // spacing between barbs (along y on the rachis)

    // rachis (shaft)
    mesh(G(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 10)), M({ color: '#efe6cf' }), [-1.7, 0, 0]);
    // barbs
    const barbGeo = G(new THREE.CylinderGeometry(0.035, 0.05, BL, 6));
    const barbs = inst(barbGeo, M({ color: '#6b7fa8' }), NB);
    // barbules: distal (hooked, upper side) and proximal (ridged, lower side)
    const blGeo = G(new THREE.CylinderGeometry(0.012, 0.016, 0.34, 4));
    const distal = inst(blGeo, M({ color: '#9fb4dd' }), NB * NBL);
    const proximal = inst(blGeo, M({ color: '#7f93bf' }), NB * NBL);
    const hookGeo = G(new THREE.TorusGeometry(0.03, 0.009, 4, 8, Math.PI * 1.2));
    const hooks = inst(hookGeo, M({ color: '#ffd166' }), NB * NBL);

    const base = (i) => [-1.62, -1.75 + i * gap, 0];
    const offset = new Array(NB).fill(0);
    const place = () => {
      for (let i = 0; i < NB; i++) {
        const o = offset[i];
        const b = base(i);
        const c = [b[0] + dir[0] * BL / 2 - nrm[0] * o, b[1] + dir[1] * BL / 2 - nrm[1] * o, 0];
        setI(barbs, i, c, yTo(dir));
        for (let k = 0; k < NBL; k++) {
          const s = 0.25 + (k / (NBL - 1)) * (BL - 0.4);
          const p = [b[0] + dir[0] * s - nrm[0] * o, b[1] + dir[1] * s - nrm[1] * o, 0];
          // distal barbule angles up-and-out toward the next barb above (which lies along -nrm)
          const dd = [dir[0] * 0.55 - nrm[0], dir[1] * 0.55 - nrm[1], 0.15];
          const L = Math.hypot(dd[0], dd[1], dd[2]);
          const dp = [p[0] + dd[0] / L * 0.17, p[1] + dd[1] / L * 0.17, p[2] + dd[2] / L * 0.17];
          setI(distal, i * NBL + k, dp, yTo(dd));
          setI(hooks, i * NBL + k, [p[0] + dd[0] / L * 0.34, p[1] + dd[1] / L * 0.34, p[2] + dd[2] / L * 0.34], [0, 0, Math.atan2(dd[1], dd[0])]);
          // proximal barbule angles toward the barb below (+nrm)
          const pd = [dir[0] * 0.55 + nrm[0], dir[1] * 0.55 + nrm[1], -0.15];
          const Lp = Math.hypot(pd[0], pd[1], pd[2]);
          setI(proximal, i * NBL + k, [p[0] + pd[0] / Lp * 0.17, p[1] + pd[1] / Lp * 0.17, p[2] + pd[2] / Lp * 0.17], yTo(pd));
        }
      }
      barbs.instanceMatrix.needsUpdate = true;
      distal.instanceMatrix.needsUpdate = true;
      proximal.instanceMatrix.needsUpdate = true;
      hooks.instanceMatrix.needsUpdate = true;
    };
    place();

    root.position.set(-0.2, 0, 0);
    camera.position.set(0.6, 0.5, 5.2);
    camera.lookAt(0, 0, 0);
    const ZIP = 4; // the barb that unzips and re-zips
    const pB = base(ZIP);
    return {
      update(dt, t) {
        // barb pulls away from its neighbour, then snaps back as if preened
        const s = Math.sin(t * 0.7);
        offset[ZIP] = s > 0 ? s * s * 0.35 : 0;
        place();
      },
      labels: [
        { text: 'Rachis (shaft)', pos: [-1.9, 2.0, 0] },
        { text: 'Barb', pos: [pB[0] + dir[0] * 2.6 - 0.2, pB[1] + dir[1] * 2.6, 0] },
        { text: 'Hooked barbules', pos: [base(6)[0] + dir[0] * 1.6 - 0.2, base(6)[1] + dir[1] * 1.6 + 0.2, 0.1] },
        { text: 'Ridged barbules', pos: [base(1)[0] + dir[0] * 1.8, base(1)[1] + dir[1] * 1.8 - 0.25, -0.1] },
        { text: 'Unzipped gap', pos: [pB[0] + dir[0] * 1.2 + 0.2, pB[1] + dir[1] * 1.2 + 0.05, 0.2] },
      ],
      dispose() { K.dispose(); },
    };
  },
};
