// Materials with real properties. Units: m, kg, N, Pa. `cost` is a rough price per kg for comparing designs.
// section(size) -> { A: area, I: second moment of area, W: section modulus, m: kg per metre, w: width facing the wind }
export const BAY = 3;              // the drawn frame stands for a slice this deep: panels and decks are 3 m wide

const solid = (rho) => (b) => ({ A: b * b, I: b ** 4 / 12, W: b ** 3 / 6, m: rho * b * b, w: b });
// square tube, wall thickness one tenth of the width
const tube = (rho) => (b) => { const i = 0.8 * b, I = (b ** 4 - i ** 4) / 12; return { A: b * b - i * i, I, W: (2 * I) / b, m: rho * (b * b - i * i), w: b }; };
const rope = (rho) => (d) => { const A = Math.PI * d * d / 4; return { A, I: 0, W: 1, m: rho * A, w: d }; };
const fixed = (s) => () => s;

export const MATERIALS = {
  wood: { name: 'Wood', color: '#c98f55', E: 11e9, tension: 24e6, compression: 21e6, cost: 1, sizes: [0.05, 0.08, 0.1, 0.15, 0.2, 0.3], size: 0.15, section: solid(450) },
  steel: { name: 'Steel', color: '#9fb4d8', E: 210e9, tension: 250e6, compression: 250e6, cost: 2, sizes: [0.04, 0.06, 0.1, 0.15, 0.2, 0.3], size: 0.1, section: tube(7850) },
  aluminium: { name: 'Aluminium', color: '#dfe6f2', E: 69e9, tension: 240e6, compression: 240e6, cost: 5, sizes: [0.04, 0.06, 0.1, 0.15, 0.2, 0.3], size: 0.1, section: tube(2700) },
  concrete: { name: 'Concrete', color: '#a8a8a2', E: 30e9, tension: 3e6, compression: 30e6, cost: 0.15, sizes: [0.15, 0.2, 0.3, 0.4, 0.6], size: 0.3, section: solid(2400) },
  cable: { name: 'Cable', color: '#ffd166', E: 160e9, tension: 1000e6, compression: 1, cost: 4, sizes: [0.01, 0.02, 0.03, 0.05], size: 0.02, cable: true, section: rope(7850) },
  panel: { name: 'Wall / roof', color: '#7ee0a8', E: 11e9, tension: 24e6, compression: 21e6, cost: 1.5, sizes: [0.12], size: 0.12, sheet: true, section: fixed({ A: 0.03, I: 2.4e-5, W: 4e-4, m: 60, w: BAY }) },
  // mission part only: a 3 m wide water tank
  tank: { name: 'Water tank', hidden: true, color: '#7fd0ff', E: 210e9, tension: 250e6, compression: 250e6, cost: 0, sizes: [0.8], size: 0.8, sheet: false, section: fixed({ A: 0.05, I: 4e-3, W: 1e-2, m: 4000, w: 0.8 }) },
  deck: { name: 'Road deck', color: '#ff8a5c', E: 210e9, tension: 250e6, compression: 250e6, cost: 1.5, sizes: [0.3], size: 0.3, sheet: true, road: true, section: fixed({ A: 0.012, I: 9e-5, W: 6e-4, m: 250, w: 0.3 }) },
};
