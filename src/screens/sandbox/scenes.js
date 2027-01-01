// Ready-made worlds, written straight into the simulation. Pure: no DOM. y points down.
export const SCENES = [
  ['starter', 'Starter world', 'Sand, a pond, a house and a tree'],
  ['volcano', 'Volcano', 'Lava runs down into a lake. Try the Heat view'],
  ['circuit', 'Battery bench', 'A lamp, and a tank where current splits water'],
  ['power', 'Power plant', 'Set fire to the coal under the boiler and wait for steam'],
  ['demolition', 'Demolition', 'Light the fuse and stand back'],
  ['garden', 'Garden', 'Water the soil and wait'],
  ['empty', 'Empty world', 'Only air'],
];

export function kit(sim, M) {
  const { W, H } = sim, id = (k) => (k === 0 ? 0 : k[0] === '@' ? M.elId(k.slice(1)) : M.id(k));
  const box = (x0, y0, x1, y1, k, t) => { const m = id(k); for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) sim.set(x, y, m, t); };
  /** open container: inside is x0..x1, y0..y1 */
  const tub = (x0, y0, x1, y1, k = 'stone', w = 3) => { box(x0 - w, y0, x0 - 1, y1, k); box(x1 + 1, y0, x1 + w, y1, k); box(x0 - w, y1 + 1, x1 + w, y1 + w, k); };
  const ground = (fn, k) => { for (let x = 0; x < W; x++) box(x, Math.round(fn(x)), x, H - 1, k); };
  const tree = (x, y, h) => { box(x - 1, y - h, x + 1, y, 'wood'); const r = h * 0.42; for (let b = -r; b <= r; b++) for (let a = -r * 1.2; a <= r * 1.2; a++) if (a * a / 1.44 + b * b < r * r && Math.random() < 0.85) sim.set(Math.round(x + a), Math.round(y - h + b), id('plant')); };
  return { W, H, id, box, tub, ground, tree };
}

export function buildScene(sim, M, name) {
  sim.clear();
  const { W, H, box, tub, ground, tree } = kit(sim, M);
  if (name === 'starter') {
    ground(() => 204, 'stone'); box(18, 186, 92, 203, 'sand');
    tub(150, 178, 232, 200); box(150, 182, 232, 200, 'water');
    box(282, 168, 285, 203, 'wood'); box(322, 168, 325, 203, 'wood'); for (let i = 0; i < 16; i++) box(276 + i * 1.5 | 0, 167 - i, 331 - i * 1.5 | 0, 167 - i, 'wood');
    tree(364, 202, 34);
  } else if (name === 'volcano') {
    box(0, H - 8, W - 1, H - 1, 'stone'); const cx = 130, top = 74;
    for (let y = top; y < H - 8; y++) { const f = (y - top) / (H - 8 - top), half = 12 + 92 * f ** 1.35 + 1.5 * Math.sin(y / 8); box(Math.round(cx - half), y, Math.round(cx + half), y, 'stone'); }
    box(cx - 4, top - 2, cx + 4, H - 30, 0); box(cx - 4, H - 29, cx + 4, H - 27, 'vent'); box(cx - 4, top + 14, cx + 4, H - 30, 'lava');
    tub(264, 176, 372, H - 9); box(261, 186, 263, H - 9, 'stone'); box(264, 186, 372, H - 9, 'water'); for (let x = 200; x < 264; x++) box(x, 176 + ((x - 200) * 0.15 | 0), x, H - 9, 'stone'); tree(388, H - 9, 30);
  } else if (name === 'circuit') {
    box(0, H - 6, W - 1, H - 1, 'wall'); box(40, 150, 50, 166, 'battery'); box(51, 157, 128, 158, 'wire'); box(127, 110, 128, 157, 'wire'); box(122, 98, 133, 109, 'lamp');
    box(44, 167, 45, 196, 'wire'); box(45, 195, 210, 196, 'wire'); box(209, 130, 210, 196, 'wire'); box(209, 130, 250, 131, 'wire'); box(249, 130, 250, 190, 'wire');
    tub(226, 140, 330, 196, 'glass'); for (let y = 158; y <= 196; y++) for (let x = 226; x <= 330; x++) if (sim.at(x, y) < 0) sim.set(x, y, M.id('water'));
    box(211, 190, 225, 196, 0); box(222, 140, 225, 199, 'glass');
  } else if (name === 'power') {
    box(0, H - 8, W - 1, H - 1, 'stone'); box(156, H - 16, 244, H - 9, 'coal'); const f = H - 23;      // f: the copper floor of the boiler
    tub(170, 160, 230, f - 3); box(170, f - 2, 230, f, 'wire'); box(170, f - 10, 230, f - 3, 'water'); box(167, 157, 233, 159, 'stone'); box(192, 152, 208, 159, 'turbine');
    box(209, 154, 330, 154, 'wire'); for (const x of [290, 330]) { box(x, 124, x, 154, 'wire'); box(x - 5, 114, x + 5, 123, 'lamp'); } tree(60, H - 10, 34);
  } else if (name === 'demolition') {
    box(0, H - 8, W - 1, H - 1, 'stone');
    for (let f = 0; f < 4; f++) { const y = H - 9 - f * 32; box(240, y - 31, 245, y, 'concrete'); box(300, y - 31, 305, y, 'concrete'); box(240, y - 31, 305, y - 27, 'concrete'); box(246, y - 18, 299, y - 17, 'glass'); }
    box(246, H - 20, 254, H - 9, 'tnt'); box(291, H - 20, 299, H - 9, 'tnt'); box(60, H - 9, 245, H - 9, 'fuse'); box(240, H - 9, 300, H - 9, 'fuse'); box(44, H - 24, 59, H - 9, 'wood'); tree(150, H - 10, 28);
  } else if (name === 'garden') {
    ground(() => 196, 'stone'); tub(40, 172, 360, 195); box(40, 180, 360, 195, 'soil'); for (let x = 70; x < 350; x += 45) box(x, 177, x + 1, 178, 'seed'); box(170, 40, 230, 42, 'glass'); box(167, 24, 169, 42, 'glass'); box(231, 24, 233, 42, 'glass'); box(170, 28, 230, 39, 'water');
  }
}
