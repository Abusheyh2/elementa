// Example circuits. Coordinates are grid units; see components.js for terminal offsets.
import { EXAMPLES } from './chip.js';

function build(name, fn) {
  const parts = [], wires = [];
  let id = 1;
  const P = (type, x, y, rot = 0, params = {}) => { const p = { id: 'p' + id++, type, x, y, rot, params }; parts.push(p); return p; };
  const W = (...pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
      wires.push({ id: 'w' + id++, x1, y1, x2, y2 });
    }
  };
  fn(P, W);
  return { version: 1, name, parts, wires, nextId: id, rev: 0 };
}

const prog = (id) => EXAMPLES.find((e) => e.id === id).code;

export const PRESETS = [
  {
    id: 'battery-bulb', name: 'Battery and bulb',
    description: 'The simplest circuit: a complete loop lets current flow and the bulb lights. Flip the switch to break the loop.',
    circuit: build('Battery and bulb', (P, W) => {
      P('battery', 10, 10, 1, { emf: 6, r: 0.5 });
      P('switch', 15, 6, 0, { closed: true });
      P('bulb', 24, 10, 1, { ratedV: 6, ratedW: 1.8 });
      W([10, 8], [10, 6], [13, 6]);
      W([17, 6], [24, 6], [24, 8]);
      W([24, 12], [24, 14], [10, 14], [10, 12]);
    }),
  },
  {
    id: 'series-parallel', name: 'Series vs parallel bulbs',
    description: 'Left: two bulbs in series share the voltage, so each glows dimly. Right: in parallel each bulb gets the full voltage and glows brightly.',
    circuit: build('Series vs parallel', (P, W) => {
      P('battery', 6, 12, 1, { emf: 6, r: 0.2 });
      P('bulb', 11, 8, 0, { ratedV: 6, ratedW: 1.8 });
      P('bulb', 17, 8, 0, { ratedV: 6, ratedW: 1.8 });
      W([6, 10], [6, 8], [9, 8]);
      W([13, 8], [15, 8]);
      W([19, 8], [21, 8], [21, 16], [6, 16], [6, 14]);
      P('battery', 27, 12, 1, { emf: 6, r: 0.2 });
      P('bulb', 33, 12, 1, { ratedV: 6, ratedW: 1.8 });
      P('bulb', 39, 12, 1, { ratedV: 6, ratedW: 1.8 });
      W([27, 10], [27, 8], [39, 8], [39, 10]);
      W([33, 8], [33, 10]);
      W([27, 14], [27, 16], [39, 16], [39, 14]);
      W([33, 16], [33, 14]);
    }),
  },
  {
    id: 'rc-charging', name: 'RC charging',
    description: 'Close the switch: the capacitor charges through 10 kΩ. After one time constant (RC = 1 s) it reaches 63% of the battery voltage. Watch the scope.',
    circuit: build('RC charging', (P, W) => {
      P('battery', 6, 10, 1, { emf: 9, r: 0.01 });
      P('switch', 11, 6, 0, { closed: false });
      P('resistor', 18, 6, 0, { R: 10000 });
      P('capacitor', 24, 10, 1, { C: 100e-6 });
      P('voltmeter', 29, 10, 1, {});
      P('ground', 15, 14, 0, {});
      P('probe', 22, 6, 0, { color: 'yellow' });
      W([6, 8], [6, 6], [9, 6]);
      W([13, 6], [16, 6]);
      W([20, 6], [24, 6], [24, 8]);
      W([24, 12], [24, 14], [6, 14], [6, 12]);
      W([24, 6], [29, 6], [29, 8]);
      W([29, 12], [29, 14], [24, 14]);
    }),
  },
  {
    id: 'led-resistor', name: 'LED with current-limiting resistor',
    description: 'An LED needs a resistor to limit its current: I = (V − Vf)/R = (9 − 1.9)/330 ≈ 21 mA. Try lowering the resistance and watch out!',
    circuit: build('LED and resistor', (P, W) => {
      P('battery', 6, 10, 1, { emf: 9, r: 0.5 });
      P('resistor', 11, 6, 0, { R: 330 });
      P('led', 18, 10, 1, { wl: 630, maxI: 0.03 });
      P('ammeter', 12, 14, 2, {});
      W([6, 8], [6, 6], [9, 6]);
      W([13, 6], [18, 6], [18, 8]);
      W([18, 12], [18, 14], [14, 14]);
      W([10, 14], [6, 14], [6, 12]);
    }),
  },
  {
    id: 'divider', name: 'Voltage divider',
    description: 'Two resistors split the voltage in proportion: Vout = 9 V × 5 kΩ / (10 kΩ + 5 kΩ) = 3 V.',
    circuit: build('Voltage divider', (P, W) => {
      P('battery', 6, 10, 1, { emf: 9, r: 0.01 });
      P('resistor', 14, 7, 1, { R: 10000 });
      P('resistor', 14, 13, 1, { R: 5000 });
      P('voltmeter', 20, 13, 1, {});
      P('ground', 10, 17, 0, {});
      W([6, 8], [6, 3], [14, 3], [14, 5]);
      W([14, 9], [14, 11]);
      W([6, 12], [6, 17], [14, 17], [14, 15]);
      W([14, 10], [20, 10], [20, 11]);
      W([20, 15], [20, 17], [14, 17]);
    }),
  },
  {
    id: 'transistor-switch', name: 'Transistor switch',
    description: 'A tiny base current (about 2 mA) switches on a 100 mA collector current. Close the switch to turn the transistor, and the bulb, on.',
    circuit: build('Transistor switch', (P, W) => {
      P('battery', 4, 12, 1, { emf: 9, r: 0.2 });
      P('bulb', 20, 8, 1, { ratedV: 9, ratedW: 0.9 });
      P('npn', 19, 14, 0, { beta: 100 });
      P('switch', 10, 8, 1, { closed: false });
      P('resistor', 14, 14, 0, { R: 4700 });
      P('ground', 12, 18, 0, {});
      W([4, 10], [4, 4], [20, 4], [20, 6]);
      W([20, 10], [20, 12]);
      W([20, 16], [20, 18], [4, 18], [4, 14]);
      W([10, 4], [10, 6]);
      W([10, 10], [10, 14], [12, 14]);
      W([16, 14], [17, 14]);
    }),
  },
  {
    id: 'half-adder', name: 'Half adder (logic gates)',
    description: 'Adds two bits. XOR gives the sum, AND gives the carry: 1 + 1 = 10 in binary. Flip switches A and B.',
    circuit: build('Half adder', (P, W) => {
      P('dcsource', 2, 12, 1, { V: 5, limit: 1 });
      P('ground', 2, 14, 0, {});
      W([2, 10], [2, 8], [6, 8]);
      W([4, 8], [4, 18], [6, 18]);
      P('switch', 8, 8, 0, { closed: false });
      P('switch', 8, 18, 0, { closed: false });
      P('resistor', 12, 12, 1, { R: 10000 });
      P('ground', 12, 14, 0, {});
      P('resistor', 12, 22, 1, { R: 10000 });
      P('ground', 12, 24, 0, {});
      W([10, 8], [18, 8], [18, 9], [20, 9]);
      W([12, 8], [12, 10]);
      W([18, 9], [18, 15], [20, 15]);
      W([10, 18], [19, 18], [19, 17], [20, 17]);
      W([19, 17], [19, 11], [20, 11]);
      W([12, 18], [12, 20]);
      P('xor', 22, 10, 0, { vcc: 5 });
      P('and', 22, 16, 0, { vcc: 5 });
      P('resistor', 27, 10, 0, { R: 220 });
      P('led', 32, 10, 0, { wl: 525, maxI: 0.03 });
      P('ground', 34, 10, 0, {});
      W([24, 10], [25, 10]);
      W([29, 10], [30, 10]);
      P('resistor', 27, 16, 0, { R: 220 });
      P('led', 32, 16, 0, { wl: 630, maxI: 0.03 });
      P('ground', 34, 16, 0, {});
      W([24, 16], [25, 16]);
      W([29, 16], [30, 16]);
    }),
  },
  {
    id: 'flip-flop', name: 'Flip-flop memory',
    description: 'Set D with the switch, then press the clock button: the flip-flop remembers D. Change D afterwards and Q keeps its value until the next press.',
    circuit: build('Flip-flop memory', (P, W) => {
      P('dcsource', 2, 12, 1, { V: 5, limit: 1 });
      P('ground', 2, 14, 0, {});
      W([2, 10], [2, 8], [6, 8]);
      W([4, 8], [4, 18], [6, 18]);
      P('switch', 8, 8, 0, { closed: false });
      P('button', 8, 18, 0, {});
      P('resistor', 12, 12, 1, { R: 10000 });
      P('ground', 12, 14, 0, {});
      P('resistor', 12, 22, 1, { R: 10000 });
      P('ground', 12, 24, 0, {});
      W([10, 8], [18, 8], [18, 11], [20, 11]);
      W([12, 8], [12, 10]);
      W([10, 18], [18, 18], [18, 13], [20, 13]);
      W([12, 18], [12, 20]);
      P('dff', 22, 12, 0, { vcc: 5 });
      P('resistor', 27, 11, 0, { R: 220 });
      P('led', 32, 11, 0, { wl: 525, maxI: 0.03 });
      P('ground', 34, 11, 0, {});
      W([24, 11], [25, 11]);
      W([29, 11], [30, 11]);
      P('resistor', 27, 15, 0, { R: 220 });
      P('led', 32, 15, 0, { wl: 630, maxI: 0.03 });
      P('ground', 34, 15, 0, {});
      W([24, 13], [24, 15], [25, 15]);
      W([29, 15], [30, 15]);
    }),
  },
  {
    id: 'chip-blinker', name: 'Chip blinker',
    description: 'Your first program: the chip toggles out1 every 500 ms, blinking the LED. Open the chip to edit the code.',
    circuit: build('Chip blinker', (P, W) => {
      P('chip', 10, 10, 0, { vcc: 5, program: prog('blinker') });
      P('resistor', 16, 7, 0, { R: 220 });
      P('led', 21, 7, 0, { wl: 590, maxI: 0.03 });
      P('ground', 23, 7, 0, {});
      P('probe', 14, 7, 0, { color: 'yellow' });
      W([13, 7], [14, 7]);
      W([18, 7], [19, 7]);
    }),
  },
  {
    id: 'light-alarm', name: 'Light-activated alarm',
    description: 'A photodiode feeds the chip. When light hits it (shine the torch, or a laser on the bench), the chip sounds the buzzer and lights the warning LED.',
    circuit: build('Light alarm', (P, W) => {
      P('dcsource', 2, 10, 1, { V: 5, limit: 1 });
      P('ground', 2, 12, 0, {});
      P('photodiode', 6, 8, 3, { resp: 0.5, torch: false, torchPower: 0.005 });
      P('resistor', 6, 14, 1, { R: 10000 });
      P('ground', 6, 16, 0, {});
      W([2, 8], [2, 4], [6, 4], [6, 6]);
      W([6, 10], [6, 12]);
      W([6, 11], [9, 11], [9, 7], [11, 7]);
      P('chip', 14, 10, 0, { vcc: 5, program: prog('alarm') });
      P('buzzer', 20, 7, 0, { R: 150 });
      P('ground', 22, 7, 0, {});
      W([17, 7], [18, 7]);
      P('resistor', 20, 11, 0, { R: 220 });
      P('led', 25, 11, 0, { wl: 630, maxI: 0.03 });
      P('ground', 27, 11, 0, {});
      W([17, 11], [18, 11]);
    }),
  },
  {
    id: 'laser-driver', name: 'Laser driver',
    description: 'A battery drives a red laser diode through a 220 Ω resistor. Above its threshold current it lases; its beam comes out of the board onto the optics bench.',
    circuit: build('Laser driver', (P, W) => {
      P('battery', 6, 10, 1, { emf: 9, r: 0.5 });
      P('switch', 11, 6, 0, { closed: true });
      P('resistor', 17, 6, 0, { R: 220 });
      P('laser', 23, 10, 1, { wl: 650, Ith: 0.02, slope: 0.5, maxI: 0.12 });
      W([6, 8], [6, 6], [9, 6]);
      W([13, 6], [15, 6]);
      W([19, 6], [23, 6], [23, 8]);
      W([23, 12], [23, 14], [6, 14], [6, 12]);
    }),
  },
  {
    id: 'solar-motor', name: 'Solar cell and motor',
    description: 'Light falling on six solar cells in series drives a small motor. Turn the torch off, or light the cell from the bench, and see the motor respond.',
    circuit: build('Solar motor', (P, W) => {
      P('solar', 6, 10, 1, { cells: 6, resp: 0.5, torch: true, torchPower: 1 });
      P('motor', 16, 10, 1, { R: 5, k: 0.01 });
      P('ammeter', 11, 14, 2, {});
      W([6, 8], [6, 6], [16, 6], [16, 8]);
      W([16, 12], [16, 14], [13, 14]);
      W([9, 14], [6, 14], [6, 12]);
    }),
  },
  {
    id: 'transformer', name: 'AC transformer',
    description: 'A 12 V AC source feeds a 2:1 step-down transformer. The scope shows both waves: the secondary has half the amplitude, Vs/Vp = Ns/Np.',
    circuit: build('AC transformer', (P, W) => {
      P('acsource', 4, 10, 1, { amp: 12, freq: 50, offset: 0 });
      P('transformer', 12, 10, 0, { ratio: 0.5, L: 1, r: 1 });
      P('bulb', 20, 10, 1, { ratedV: 6, ratedW: 1.8 });
      P('ground', 6, 14, 0, {});
      P('ground', 18, 14, 0, {});
      P('probe', 6, 6, 0, { color: 'yellow' });
      P('probe', 18, 6, 0, { color: 'cyan' });
      W([4, 8], [4, 6], [8, 6], [8, 9], [10, 9]);
      W([4, 12], [4, 14], [8, 14], [8, 11], [10, 11]);
      W([14, 9], [16, 9], [16, 6], [20, 6], [20, 8]);
      W([20, 12], [20, 14], [16, 14], [16, 11], [14, 11]);
    }),
  },
];
