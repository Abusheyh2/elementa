// Small helpers shared by the vert-* micro scenes (src/screens/biology/micro/vert-*.js).
// THREE is always passed in by the engine; nothing here imports three.

export function makeKit(THREE, scene, bg = '#0b1a24') {
  const geos = []; const mats = []; const extra = [];
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color(bg);
  const hemi = new THREE.HemisphereLight('#eaf6ff', '#2a2440', 1.5);
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(3, 5, 4);
  scene.add(hemi); scene.add(sun);
  const G = (g) => { geos.push(g); return g; };
  const M = (o) => { const m = new THREE.MeshLambertMaterial({ flatShading: true, ...o }); mats.push(m); return m; };
  const B = (o) => { const m = new THREE.MeshBasicMaterial(o); mats.push(m); return m; };
  const mesh = (geo, mat, pos, rot, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(m);
    return m;
  };
  const inst = (geo, mat, count, parent = root) => {
    const im = new THREE.InstancedMesh(geo, mat, count);
    parent.add(im);
    return im;
  };
  const tmp = new THREE.Object3D();
  /** set instance i of im from position / rotation / scale arrays */
  const setI = (im, i, p, r = [0, 0, 0], s = [1, 1, 1]) => {
    tmp.position.set(p[0], p[1], p[2]);
    tmp.rotation.set(r[0], r[1], r[2]);
    tmp.scale.set(s[0], s[1], s[2]);
    tmp.updateMatrix();
    im.setMatrixAt(i, tmp.matrix);
  };
  /** tube along points */
  const tubeMesh = (pts, radius, mat, seg = 24, parent = root) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    return mesh(G(new THREE.TubeGeometry(curve, seg, radius, 6, false)), mat, null, null, parent);
  };
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    extra.forEach((f) => f());
    scene.remove(root); scene.remove(hemi); scene.remove(sun);
  };
  return { root, G, M, B, mesh, inst, setI, tubeMesh, rnd, dispose, onDispose: (f) => extra.push(f), tmp };
}

/** Euler XYZ that turns +y into direction d (for orienting cylinders between two points). */
export function yTo(d) {
  const L = Math.hypot(d[0], d[1], d[2]) || 1;
  const x = d[0] / L, y = d[1] / L, z = d[2] / L;
  return [Math.atan2(z, y), 0, -Math.asin(Math.max(-1, Math.min(1, x)))];
}
