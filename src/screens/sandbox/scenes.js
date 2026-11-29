// Preset scenes written straight into the sim grid. Pure: no DOM / three.
// Coordinates are designed at the 48-cell scale and multiplied by `s` (= W / 48) so they adapt to the grid.

export function buildScene(sim, M, name) {
  const { W, H, D } = sim;
  const s = W / 48;
  const id = (k) => M.id(k);
  const fill = (x0, x1, y0, y1, z0, z1, m, t) => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
      for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z++)
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) sim.set(x, y, z, m, t);
  };
  const R = Math.round;
  const cx = W >> 1, cz = D >> 1;
  const tree = (tx, tz, h) => {
    const WOOD = id('wood'), t = R(s / 2);
    fill(tx - t, tx + t - 1 + (s > 1 ? 0 : 1), 1, h, tz - t, tz + t - 1 + (s > 1 ? 0 : 1), WOOD);
    const r = 1.6 * s, cy = h + r * 0.6;
    for (let y = R(cy - r); y <= R(cy + r); y++) for (let z = R(tz - r); z <= R(tz + r); z++) for (let x = R(tx - r); x <= R(tx + r); x++) {
      const d = Math.hypot(x - tx, (y - cy) * 1.3, z - tz);
      if (d <= r) sim.set(x, y, z, WOOD);
    }
  };

  if (name === 'volcano') {
    const STONE = id('stone'), LAVA = id('lava'), VENT = id('vent'), WATER = id('water'), SAND = id('sand');
    fill(R(3 * s), W - 1 - R(3 * s), 0, 0, R(3 * s), D - 1 - R(3 * s), STONE);   // bedrock slab
    // volcano cone: wobbly radius, a crater at the top and two grooves that steer the lava into rivulets
    const vx = cx - R(8 * s), vz = cz, HC = R(11 * s), CR = 2.3 * s;
    const grooves = [0.15, 1.2, -1.5];                    // angles (radians) of the lava channels
    for (let z = vz - R(14 * s); z <= vz + R(14 * s); z++) {
      for (let x = vx - R(14 * s); x <= vx + R(14 * s); x++) {
        const dx = x - vx, dz = z - vz, d = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
        const Rb = 11.5 * s * (1 + 0.07 * Math.sin(3 * th + 1) + 0.04 * Math.sin(7 * th + 2));
        if (d > Rb) continue;
        let h = d < CR ? HC - R(3.5 * s) : HC * Math.min(1, (Rb - d) / (Rb - CR));
        for (const g of grooves) {
          const along = dx * Math.cos(g) + dz * Math.sin(g);
          const perp = Math.abs(-dx * Math.sin(g) + dz * Math.cos(g));
          if (along > CR - 1 && perp < 0.8 * s) h -= (0.8 * s - perp) * 1.4 + 0.5;
        }
        for (let y = 1; y <= R(h); y++) sim.set(x, y, z, STONE);
      }
    }
    const floor = HC - R(3.5 * s);
    sim.set(vx, floor, vz, VENT);
    for (let y = floor + 1; y <= floor + R(1.5 * s); y++)
      for (let z = vz - R(CR); z <= vz + R(CR); z++) for (let x = vx - R(CR); x <= vx + R(CR); x++)
        if (Math.hypot(x - vx, z - vz) < CR - 0.5) sim.set(x, y, z, LAVA);
    // lake on the right with walls on three sides; the low side faces the volcano and overflows
    const lx0 = cx + R(6 * s), lx1 = W - 1 - R(4 * s), lz0 = cz - R(12 * s), lz1 = cz + R(12 * s);
    const wallH = R(4 * s);
    fill(lx1, lx1, 1, wallH, lz0 - 1, lz1 + 1, STONE);
    fill(lx0, lx1, 1, wallH, lz0 - 1, lz0 - 1, STONE);
    fill(lx0, lx1, 1, wallH, lz1 + 1, lz1 + 1, STONE);
    fill(lx0 - 1, lx0 - 1, 1, R(2 * s), lz0 - 1, lz1 + 1, STONE);
    fill(lx0, lx1 - 1, 1, R(3 * s), lz0, lz1, WATER);
    // smooth sand dune
    const dxc = cx - R(10 * s), dzc = D - R(9 * s), dr = 7 * s, dh = 6 * s;
    for (let z = R(dzc - dr); z <= R(dzc + dr); z++) for (let x = R(dxc - dr * 1.3); x <= R(dxc + dr * 1.3); x++) {
      const q = ((x - dxc) / (dr * 1.3)) ** 2 + ((z - dzc) / dr) ** 2;
      if (q >= 1) continue;
      const h = dh * (1 - q) * (1 - q * 0.3);
      for (let y = 1; y <= R(h); y++) sim.set(x, y, z, SAND);
    }
    tree(cx - R(18 * s), R(7 * s), R(5 * s));
    tree(cx + R(2 * s), R(6 * s), R(4 * s));
    tree(cx - R(1 * s), D - R(6 * s), R(5 * s));
    return;
  }

  // default: small stone island with a pool, a falling sand pile and a tree
  const STONE = id('stone'), WATER = id('water'), SAND = id('sand');
  const top = R(1.5 * s);                               // island thickness - 1
  fill(cx - R(12 * s), cx + R(12 * s) - 1, 0, top, cz - R(12 * s), cz + R(12 * s) - 1, STONE);
  // pool with a rim
  const py0 = top + 1, py1 = top + R(2 * s);
  fill(cx + R(1 * s), cx + R(10 * s), py0, py1, cz - R(11 * s), cz - R(2 * s), STONE);
  fill(cx + R(1 * s) + 1, cx + R(10 * s) - 1, py0, py1, cz - R(11 * s) + 1, cz - R(2 * s) - 1, WATER);
  // sand poured from above: it lands and piles up at its angle of repose
  fill(cx - R(8 * s), cx - R(6 * s), R(8 * s), R(18 * s), cz + R(4 * s), cz + R(6 * s), SAND);
  tree(cx - R(8 * s), cz - R(8 * s), top + R(5 * s));
}
