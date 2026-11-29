// Micro scene: an insect compound eye — a dome of hexagonal facets — plus a cut-out fan of single ommatidia
// showing lens, crystalline cone, pigment sleeve and light-sensitive rhabdom.
export default {
  id: 'life-compound-eye',
  title: 'Compound eye',
  scale: '≈ 1 mm (one facet ≈ 20 µm)',
  caption: 'A compound eye is a dome of thousands of tiny eyes called ommatidia. Each has its own lens and crystalline cone that focus light onto a rhabdom of light-sensitive cells, and each sees one dot of a mosaic image.',
  build(THREE, scene, camera) {
    const geos = []; const mats = [];
    const G = (g) => (geos.push(g), g);
    const M = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); mats.push(m); return m; };
    const TM = (color, opacity, o = {}) => M(color, { transparent: true, opacity, depthWrite: false, ...o });
    const root = new THREE.Group(); scene.add(root);
    scene.background = new THREE.Color('#0e1018');
    const O = new THREE.Object3D();
    const UP = new THREE.Vector3(0, 1, 0);
    const DOME = [1.1, 0, 0]; const R = 2;

    // the dome: facets placed on a spherical cap facing +z (Fibonacci spiral)
    const N = 260; const maxPolar = 1.2;
    const facets = new THREE.InstancedMesh(G(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 6)), M('#ffffff'), N);
    const dirs = [];
    const cosMax = Math.cos(maxPolar);
    for (let i = 0; i < N; i++) {
      const z = 1 - (i + 0.5) / N * (1 - cosMax);
      const r = Math.sqrt(1 - z * z); const a = i * 2.39996;
      const d = [r * Math.cos(a), r * Math.sin(a), z];
      dirs.push(d);
      O.position.set(DOME[0] + d[0] * R, DOME[1] + d[1] * R, DOME[2] + d[2] * R - 1.2);
      O.quaternion.setFromUnitVectors(UP, new THREE.Vector3(d[0], d[1], d[2]));
      O.scale.set(1, 1, 1); O.updateMatrix(); facets.setMatrixAt(i, O.matrix);
    }
    root.add(facets);
    const base = new THREE.Mesh(G(new THREE.SphereGeometry(R * 0.97, 24, 14, 0, Math.PI * 2, 0, maxPolar)), M('#2a1f2e'));
    base.rotation.x = Math.PI / 2; base.position.set(DOME[0], DOME[1], DOME[2] - 1.2); root.add(base);
    const cA = new THREE.Color('#5a3e6e'); const cB = new THREE.Color('#d9c45a'); const col = new THREE.Color();

    // cut-out fan of 7 ommatidia
    const fan = new THREE.Group(); fan.position.set(-2.4, -0.2, 0); root.add(fan);
    const lensMat = M('#bfe6ff', { transparent: true, opacity: 0.85 });
    const coneMat = M('#f2f0c8', { transparent: true, opacity: 0.85 });
    const pigMat = TM('#3a2a3e', 0.5);
    const rhabMat = M('#c04fd8', { emissive: '#000000' });
    const nerveMat = M('#ffd43b');
    const lensGeo = G(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 6));
    const coneGeo = G(new THREE.ConeGeometry(0.13, 0.4, 6));
    const pigGeo = G(new THREE.CylinderGeometry(0.15, 0.06, 1.5, 6, 1, true));
    const rhabGeo = G(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 5));
    const nerveGeo = G(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4));
    const units = [];
    for (let i = 0; i < 7; i++) {
      const ang = (i - 3) * 0.12;
      const u = new THREE.Group(); u.rotation.z = -ang; fan.add(u);
      const off = 2.4;
      const add = (geo, mat, y, rotX = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = off + y; m.rotation.x = rotX; u.add(m); return m; };
      add(lensGeo, lensMat, 0.85);
      add(coneGeo, coneMat, 0.6, Math.PI);       // cone narrows toward the rhabdom
      add(pigGeo, pigMat, -0.15);
      add(rhabGeo, rhabMat, -0.25);
      add(nerveGeo, nerveMat, -1.2);
      u.position.y = -off;
      units.push(u);
    }
    // a light ray travelling down the middle ommatidium
    const ray = new THREE.Mesh(G(new THREE.OctahedronGeometry(0.06, 0)), new THREE.MeshBasicMaterial({ color: '#fff27a' }));
    mats.push(ray.material); fan.add(ray);

    const update = (dt, t) => {
      for (let i = 0; i < N; i++) {
        const d = dirs[i];
        const w = 0.5 + 0.5 * Math.sin(t * 2.2 - (d[0] * 3 + d[1] * 2) * 2.2);   // passing light wave
        col.copy(cA).lerp(cB, w * w * 0.8);
        facets.setColorAt(i, col);
      }
      if (facets.instanceColor) facets.instanceColor.needsUpdate = true;
      const u = (t * 0.5) % 1;
      ray.position.set(0, 2.2 - u * 3.0, 0);
      ray.visible = u < 0.85;
      const g = u > 0.45 && u < 0.85 ? 0.5 : 0.0;
      rhabMat.emissive.setRGB(g * 0.6, g * 0.2, g * 0.7);
    };
    update(0, 0);

    camera.position.set(0.4, 1.6, 7.4);
    camera.lookAt(-0.3, 0, 0);
    return {
      update,
      target: [-0.3, 0, 0],
      labels: [
        { text: 'Facets (lenses)', pos: [DOME[0], DOME[1] + 0.9, DOME[2] + 0.6] },
        { text: 'Ommatidium', pos: [-2.4, 1.0, 0] },
        { text: 'Corneal lens', pos: [-2.4, 0.65, 0] },
        { text: 'Crystalline cone', pos: [-2.25, 0.4, 0] },
        { text: 'Pigment cells', pos: [-2.6, -0.4, 0] },
        { text: 'Rhabdom (light-sensitive)', pos: [-2.35, -0.6, 0] },
        { text: 'Nerve fibres to the brain', pos: [-2.4, -1.6, 0] },
      ],
      dispose() {
        scene.remove(root);
        facets.dispose();
        geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      },
    };
  },
};
