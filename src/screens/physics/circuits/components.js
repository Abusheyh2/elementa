// Component catalogue for the circuit engine + editor (pure data, no DOM).
// Geometry is in grid units. Terminal offsets are for rot = 0; each rot step turns 90° clockwise
// on screen (x right, y down): (dx, dy) -> (-dy, dx).

export const CATEGORIES = ['Power', 'Passive', 'Semiconductors', 'Output', 'Input/sensors', 'Measure', 'Logic', 'Chip'];

const TWO = [[-2, 0], [2, 0]];
const BOX2 = [-2, -0.9, 2, 0.9];
const GATE2 = [[-2, -1], [-2, 1], [2, 0]];
const QUAD = [[-2, -1], [-2, 1], [2, -1], [2, 1]];

// param metadata: { label, unit, min, max, log, step, kind: 'num'|'bool'|'select'|'text'|'program', options }
const M = {
  emf: { label: 'EMF', unit: 'V', min: 0.1, max: 48, step: 0.1 },
  rint: { label: 'Internal resistance', unit: 'Ω', min: 0.001, max: 100, log: true },
  V: { label: 'Voltage', unit: 'V', min: 0, max: 48, step: 0.1 },
  limit: { label: 'Current limit', unit: 'A', min: 0.01, max: 10, log: true },
  amp: { label: 'Amplitude (peak)', unit: 'V', min: 0, max: 48, step: 0.1 },
  freq: { label: 'Frequency', unit: 'Hz', min: 0.1, max: 500, log: true },
  offset: { label: 'DC offset', unit: 'V', min: -24, max: 24, step: 0.1 },
  I: { label: 'Current', unit: 'A', min: 1e-6, max: 5, log: true },
  vmax: { label: 'Max voltage (compliance)', unit: 'V', min: 1, max: 100 },
  R: { label: 'Resistance', unit: 'Ω', min: 1, max: 1e7, log: true },
  pos: { label: 'Wiper position', unit: '', min: 0, max: 1, step: 0.01 },
  C: { label: 'Capacitance', unit: 'F', min: 1e-9, max: 1, log: true },
  L: { label: 'Inductance', unit: 'H', min: 1e-4, max: 10, log: true },
  wireR: { label: 'Winding resistance', unit: 'Ω', min: 0.01, max: 100, log: true },
  closed: { label: 'Closed', kind: 'bool' },
  pressed: { label: 'Pressed', kind: 'bool' },
  rating: { label: 'Rating', unit: 'A', min: 0.01, max: 20, log: true },
  Vz: { label: 'Zener voltage', unit: 'V', min: 1.8, max: 24, step: 0.1 },
  wl: { label: 'Wavelength', unit: 'nm', min: 380, max: 950, step: 5 },
  maxI: { label: 'Max current', unit: 'A', min: 0.005, max: 1, log: true },
  beta: { label: 'Current gain β', unit: '', min: 10, max: 500, log: true },
  ratedV: { label: 'Rated voltage', unit: 'V', min: 1, max: 240 },
  ratedW: { label: 'Rated power', unit: 'W', min: 0.05, max: 100, log: true },
  motorR: { label: 'Armature resistance', unit: 'Ω', min: 0.1, max: 100, log: true },
  k: { label: 'Motor constant', unit: 'V·s', min: 0.001, max: 0.2, log: true },
  Ith: { label: 'Threshold current', unit: 'A', min: 0.001, max: 0.2, log: true },
  slope: { label: 'Slope efficiency', unit: 'W/A', min: 0.05, max: 1.5, step: 0.01 },
  resp: { label: 'Responsivity', unit: 'A/W', min: 0.05, max: 1, step: 0.01 },
  cells: { label: 'Cells in series', unit: '', min: 1, max: 36, step: 1 },
  torch: { label: 'Torch shining on it', kind: 'bool' },
  torchPower: { label: 'Torch power', unit: 'W', min: 1e-4, max: 5, log: true },
  Rdark: { label: 'Dark resistance', unit: 'Ω', min: 1e4, max: 1e7, log: true },
  ratio: { label: 'Turns ratio Ns/Np', unit: '', min: 0.01, max: 100, log: true },
  coilR: { label: 'Coil resistance', unit: 'Ω', min: 10, max: 2000, log: true },
  pullIn: { label: 'Pull-in current', unit: 'A', min: 0.001, max: 0.5, log: true },
  vcc: { label: 'Logic supply', unit: 'V', min: 1.5, max: 15, step: 0.1 },
  color: { label: 'Trace colour', kind: 'select', options: ['yellow', 'cyan', 'pink', 'green'] },
  program: { label: 'Program', kind: 'program' },
};

const meta = (...keys) => Object.fromEntries(keys.map((k) => {
  const [pk, mk] = k.split(':');
  return [pk, M[mk || pk]];
}));

export const COMPONENTS = [
  // ------------------------------------------------------------- Power
  {
    type: 'battery', name: 'Battery', category: 'Power', icon: 'BAT', color: '#ffd166',
    params: { emf: 9, r: 0.5 }, meta: meta('emf', 'r:rint'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Chemical reactions push charge round the circuit with an EMF ε. Its internal resistance r wastes some voltage, so the terminal voltage is V = ε − Ir.',
  },
  {
    type: 'dcsource', name: 'DC power supply', category: 'Power', icon: 'DC', color: '#ffd166',
    params: { V: 5, limit: 2 }, meta: meta('V', 'limit'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'A bench supply that holds a steady voltage. If the load tries to draw more than the current limit it switches to constant-current mode to protect itself.',
  },
  {
    type: 'acsource', name: 'AC source', category: 'Power', icon: 'AC', color: '#ffd166',
    params: { amp: 5, freq: 50, offset: 0 }, meta: meta('amp', 'freq', 'offset'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Produces a sine wave V = V₀·sin(2πft). Mains electricity is AC; its RMS value is V₀/√2.',
  },
  {
    type: 'isource', name: 'Current source', category: 'Power', icon: 'I', color: '#ffd166',
    params: { I: 0.01, vmax: 30 }, meta: meta('I', 'vmax'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Pushes a fixed current through whatever is connected, adjusting its voltage as needed (up to its compliance limit). The voltage it needs follows V = IR.',
  },
  {
    type: 'solar', name: 'Solar cell', category: 'Power', icon: 'SOL', color: '#ffd166', port: 'light-in',
    params: { cells: 6, resp: 0.5, torch: true, torchPower: 1 }, meta: meta('cells', 'resp', 'torch', 'torchPower'),
    terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Photons knock electrons loose in a silicon p-n junction, producing a current proportional to the light power (I = R·P). Each cell gives about 0.6 V, so cells are wired in series.',
  },
  {
    type: 'ground', name: 'Ground', category: 'Power', icon: 'GND', color: '#8d97c4',
    params: {}, meta: {}, terms: [[0, 0]], names: ['0 V'], box: [-0.8, -0.2, 0.8, 1.2],
    explain: 'The reference point we call 0 V. Every voltage in the circuit is measured relative to ground.',
  },
  // ------------------------------------------------------------- Passive
  {
    type: 'wire', name: 'Wire', category: 'Passive', icon: 'W', color: '#aab3dc', tool: true,
    params: {}, meta: {}, terms: [], names: [], box: [0, 0, 0, 0],
    explain: 'A near-perfect conductor. Every point joined by wires is at the same voltage. Drag from a terminal to draw one.',
  },
  {
    type: 'resistor', name: 'Resistor', category: 'Passive', icon: 'R', color: '#e8ecff',
    params: { R: 1000 }, meta: meta('R'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'Resists the flow of current and turns electrical energy into heat. Ohm’s law: V = IR, and the power is P = I²R.',
  },
  {
    type: 'potentiometer', name: 'Potentiometer', category: 'Passive', icon: 'POT', color: '#e8ecff',
    params: { R: 10000, pos: 0.5 }, meta: meta('R', 'pos'), terms: [[-2, 0], [2, 0], [0, 2]], names: ['A', 'B', 'W'], box: [-2, -0.9, 2, 2],
    explain: 'A resistor with a sliding contact (wiper). It splits its resistance in two, making an adjustable voltage divider: V_out = V_in · R₂/(R₁ + R₂).',
  },
  {
    type: 'varres', name: 'Variable resistor', category: 'Passive', icon: 'VR', color: '#e8ecff',
    params: { R: 1000 }, meta: meta('R'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'A resistor you can adjust while the circuit runs (a rheostat). Turning it up lowers the current: I = V/R.',
  },
  {
    type: 'capacitor', name: 'Capacitor', category: 'Passive', icon: 'C', color: '#7fd0ff',
    params: { C: 100e-6 }, meta: meta('C'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Two plates that store opposite charges: Q = CV. Through a resistor it charges as V = V₀(1 − e^(−t/RC)); RC is the time constant.',
  },
  {
    type: 'inductor', name: 'Inductor', category: 'Passive', icon: 'L', color: '#7fd0ff',
    params: { L: 0.1, r: 1 }, meta: meta('L', 'r:wireR'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'A coil that stores energy in its magnetic field and resists changes in current: V = L·dI/dt. With a resistor the current rises with time constant L/R.',
  },
  {
    type: 'fuse', name: 'Fuse', category: 'Passive', icon: 'F', color: '#ff8a5c',
    params: { rating: 1 }, meta: meta('rating'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'A thin wire that melts when the current is too high for too long, breaking the circuit before anything overheats.',
  },
  {
    type: 'transformer', name: 'Transformer', category: 'Passive', icon: 'TX', color: '#7fd0ff',
    params: { ratio: 0.1, L: 1, r: 1 }, meta: meta('ratio', 'L', 'r:wireR'), terms: QUAD, names: ['P1', 'P2', 'S1', 'S2'], box: [-2, -1.6, 2, 1.6],
    explain: 'Two coils on an iron core. A changing current in the primary induces a voltage in the secondary: Vs/Vp = Ns/Np. It only works with AC.',
  },
  {
    type: 'relay', name: 'Relay', category: 'Passive', icon: 'RLY', color: '#7fd0ff',
    params: { coilR: 100, pullIn: 0.03 }, meta: meta('coilR', 'pullIn'), terms: QUAD, names: ['coil+', 'coil−', 'COM', 'NO'], box: [-2, -1.6, 2, 1.6],
    explain: 'An electromagnet that pulls a switch closed when current flows in its coil, so a small current can control a separate, bigger circuit.',
  },
  // ------------------------------------------------------------- Semiconductors
  {
    type: 'diode', name: 'Diode', category: 'Semiconductors', icon: 'D', color: '#b58cff',
    params: {}, meta: {}, terms: TWO, names: ['A', 'K'], box: BOX2,
    explain: 'A one-way valve for current: it conducts from anode to cathode once about 0.6 V is across it, and blocks current the other way.',
  },
  {
    type: 'zener', name: 'Zener diode', category: 'Semiconductors', icon: 'Z', color: '#b58cff',
    params: { Vz: 5.1 }, meta: meta('Vz'), terms: TWO, names: ['A', 'K'], box: BOX2,
    explain: 'A diode built to break down at a precise reverse voltage Vz. Used backwards with a resistor it holds a steady voltage, which makes it a simple regulator.',
  },
  {
    type: 'npn', name: 'NPN transistor', category: 'Semiconductors', icon: 'Q', color: '#b58cff',
    params: { beta: 100 }, meta: meta('beta'), terms: [[-2, 0], [1, -2], [1, 2]], names: ['B', 'C', 'E'], box: [-2, -2, 1.4, 2],
    explain: 'A small base current controls a much bigger collector current: Ic = β·Ib. With enough base current it saturates and acts like a closed switch.',
  },
  // ------------------------------------------------------------- Output
  {
    type: 'led', name: 'LED', category: 'Output', icon: 'LED', color: '#ff5c5c', port: 'light-out',
    params: { wl: 630, maxI: 0.03 }, meta: meta('wl', 'maxI'), terms: TWO, names: ['A', 'K'], box: BOX2,
    explain: 'A diode that emits light when electrons drop across its band gap. Shorter wavelengths need more energy (E = hc/λ), so a blue LED needs a higher forward voltage than a red one. Always use a series resistor: R = (V − Vf)/I.',
  },
  {
    type: 'bulb', name: 'Light bulb', category: 'Output', icon: 'BLB', color: '#ffd166', port: 'light-out',
    params: { ratedV: 6, ratedW: 1.8 }, meta: meta('ratedV', 'ratedW'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'Current heats a thin tungsten filament until it glows white-hot. Its resistance is R = V²/P at the rated voltage, and brightness follows the power P = VI.',
  },
  {
    type: 'motor', name: 'DC motor', category: 'Output', icon: 'M', color: '#7ee0a8',
    params: { R: 5, k: 0.01 }, meta: meta('R:motorR', 'k'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Current in a coil inside a magnetic field feels a force (F = BIL) that turns the shaft. Spinning also generates a back-EMF (kω) that reduces the current as it speeds up.',
  },
  {
    type: 'buzzer', name: 'Buzzer', category: 'Output', icon: 'BZ', color: '#7ee0a8',
    params: { R: 150 }, meta: meta('R'), terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'A piezo element that vibrates and beeps when it gets more than about 2 V.',
  },
  {
    type: 'laser', name: 'Laser diode', category: 'Output', icon: 'LSR', color: '#ff5c5c', port: 'light-out',
    params: { wl: 650, Ith: 0.02, slope: 0.5, maxI: 0.12 }, meta: meta('wl', 'Ith', 'slope', 'maxI'), terms: TWO, names: ['A', 'K'], box: BOX2,
    explain: 'Above a threshold current, stimulated emission makes a narrow beam of one colour. Output power rises steeply: P = η·(I − I_th). Its beam leaves the board and enters the optics bench.',
  },
  {
    type: 'sevenseg', name: '7-segment display', category: 'Output', icon: '8', color: '#ff5c5c',
    params: {}, meta: {}, terms: [[-2, -3], [-2, -2], [-2, -1], [-2, 0], [-2, 1], [-2, 2], [-2, 3]],
    names: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], box: [-2, -3.6, 2, 3.6],
    explain: 'Seven LED bars (a–g) arranged as an 8. Lighting different bars draws any digit, e.g. 1 = b + c.',
  },
  // ------------------------------------------------------------- Input / sensors
  {
    type: 'switch', name: 'Switch', category: 'Input/sensors', icon: 'SW', color: '#e8ecff',
    params: { closed: false }, meta: meta('closed'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'Opens or closes the circuit. Current only flows round a complete loop. Click it in play mode to flip it.',
  },
  {
    type: 'button', name: 'Push button', category: 'Input/sensors', icon: 'BTN', color: '#e8ecff',
    params: { pressed: false }, meta: {}, terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'A switch that is only closed while you hold it down. Press and hold it in play mode.',
  },
  {
    type: 'photodiode', name: 'Photodiode', category: 'Input/sensors', icon: 'PD', color: '#b58cff', port: 'light-in',
    params: { resp: 0.5, torch: false, torchPower: 0.005 }, meta: meta('resp', 'torch', 'torchPower'), terms: TWO, names: ['A', 'K'], box: BOX2,
    explain: 'A diode that turns light into current: I = R·P (R ≈ 0.5 A/W for silicon). Reverse-biased with a resistor, it gives a voltage that rises with light.',
  },
  {
    type: 'ldr', name: 'Light-dependent resistor', category: 'Input/sensors', icon: 'LDR', color: '#b58cff', port: 'light-in',
    params: { Rdark: 1e6, torch: false, torchPower: 0.01 }, meta: meta('Rdark', 'torch', 'torchPower'), terms: TWO, names: ['A', 'B'], box: BOX2,
    explain: 'Light frees charge carriers in cadmium sulfide, so its resistance drops from about 1 MΩ in the dark to a few kΩ in bright light.',
  },
  // ------------------------------------------------------------- Measure
  {
    type: 'ammeter', name: 'Ammeter', category: 'Measure', icon: 'A', color: '#7ee0a8',
    params: {}, meta: {}, terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Measures current in amperes. Connect it in series (in the loop) — it has almost zero resistance.',
  },
  {
    type: 'voltmeter', name: 'Voltmeter', category: 'Measure', icon: 'V', color: '#7ee0a8',
    params: {}, meta: {}, terms: TWO, names: ['+', '−'], box: BOX2,
    explain: 'Measures the voltage (potential difference) between its two leads. Connect it in parallel — it has a huge resistance (10 MΩ) so it barely disturbs the circuit.',
  },
  {
    type: 'probe', name: 'Scope probe', category: 'Measure', icon: 'P', color: '#7ee0a8',
    params: { color: 'yellow' }, meta: meta('color'), terms: [[0, 0]], names: ['tip'], box: [-0.8, -1.6, 0.8, 0.2],
    explain: 'Records the voltage at a point (relative to ground) over time and draws it on the oscilloscope below the board.',
  },
  // ------------------------------------------------------------- Logic
  ...[
    ['and', 'AND gate', 'Output is 1 only when A and B are both 1.'],
    ['or', 'OR gate', 'Output is 1 when A or B (or both) is 1.'],
    ['nand', 'NAND gate', 'NOT-AND: output is 0 only when both inputs are 1. Any logic circuit can be built from NAND gates alone.'],
    ['nor', 'NOR gate', 'NOT-OR: output is 1 only when both inputs are 0.'],
    ['xor', 'XOR gate', 'Exclusive OR: output is 1 when the inputs are different. It adds two bits (without the carry).'],
  ].map(([type, name, ex]) => ({
    type, name, category: 'Logic', icon: type.toUpperCase(), color: '#7fd0ff',
    params: { vcc: 5 }, meta: meta('vcc'), terms: GATE2, names: ['A', 'B', 'Y'], box: [-2, -1.6, 2, 1.6],
    explain: `${ex} Inputs above half the supply count as 1; the output is driven to the supply (1) or 0 V (0).`,
  })),
  {
    type: 'not', name: 'NOT gate', category: 'Logic', icon: 'NOT', color: '#7fd0ff',
    params: { vcc: 5 }, meta: meta('vcc'), terms: TWO, names: ['A', 'Y'], box: [-2, -1, 2, 1],
    explain: 'An inverter: the output is the opposite of the input. 1 becomes 0 and 0 becomes 1.',
  },
  {
    type: 'dff', name: 'D flip-flop', category: 'Logic', icon: 'DFF', color: '#7fd0ff',
    params: { vcc: 5 }, meta: meta('vcc'), terms: QUAD, names: ['D', 'CLK', 'Q', 'Q̄'], box: [-2, -1.8, 2, 1.8],
    explain: 'One bit of memory. On each rising edge of the clock it copies D to Q and then holds it, no matter what D does until the next edge.',
  },
  // ------------------------------------------------------------- Chip
  {
    type: 'chip', name: 'Programmable chip', category: 'Chip', icon: 'µC', color: '#ffd166',
    params: { vcc: 5, program: '# Blink out1 twice a second\nevery 500ms toggle out1\n' }, meta: meta('vcc', 'program'),
    terms: [[-3, -3], [-3, -1], [-3, 1], [-3, 3], [3, -3], [3, -1], [3, 1], [3, 3]],
    names: ['in1', 'in2', 'in3', 'in4', 'out1', 'out2', 'out3', 'out4'], box: [-3, -4, 3, 4],
    explain: 'A tiny microcontroller that runs your program. Inputs read 0–1 (fraction of its supply), outputs drive 0 V to the supply. Edit its code in the panel.',
  },
];

export const COMP_BY_TYPE = Object.fromEntries(COMPONENTS.map((c) => [c.type, c]));

// ------------------------------------------------------------------ geometry helpers
export function rotOffset(dx, dy, rot) {
  switch (((rot % 4) + 4) % 4) {
    case 1: return [-dy, dx];
    case 2: return [-dx, -dy];
    case 3: return [dy, -dx];
    default: return [dx, dy];
  }
}

export function terminalPositions(part) {
  const def = COMP_BY_TYPE[part.type];
  if (!def) return [];
  return def.terms.map(([dx, dy]) => {
    const [rx, ry] = rotOffset(dx, dy, part.rot || 0);
    return [part.x + rx, part.y + ry];
  });
}

// world-space bounding box [x0,y0,x1,y1] in grid units
export function partBox(part) {
  const def = COMP_BY_TYPE[part.type];
  const b = def ? def.box : [-1, -1, 1, 1];
  const a = rotOffset(b[0], b[1], part.rot || 0);
  const c = rotOffset(b[2], b[3], part.rot || 0);
  return [part.x + Math.min(a[0], c[0]), part.y + Math.min(a[1], c[1]), part.x + Math.max(a[0], c[0]), part.y + Math.max(a[1], c[1])];
}

// ------------------------------------------------------------------ LED physics helpers
// Typical forward voltage at 20 mA by emission wavelength (nm).
const VF_TABLE = [[380, 3.4], [430, 3.2], [470, 3.1], [500, 3.05], [530, 3.0], [555, 2.25], [590, 2.1], [620, 2.0], [660, 1.85], [700, 1.75], [850, 1.45], [950, 1.25]];
export function ledForwardVoltage(wl) {
  if (wl <= VF_TABLE[0][0]) return VF_TABLE[0][1];
  for (let i = 1; i < VF_TABLE.length; i++) {
    const [w1, v1] = VF_TABLE[i];
    if (wl <= w1) {
      const [w0, v0] = VF_TABLE[i - 1];
      return v0 + (v1 - v0) * (wl - w0) / (w1 - w0);
    }
  }
  return VF_TABLE[VF_TABLE.length - 1][1];
}

// visible colour for a wavelength (approximate CIE-ish), returns [r,g,b] 0..255
export function wavelengthRGB(wl) {
  let r = 0, g = 0, b = 0;
  if (wl < 380) wl = 380;
  if (wl < 440) { r = -(wl - 440) / 60; b = 1; }
  else if (wl < 490) { g = (wl - 440) / 50; b = 1; }
  else if (wl < 510) { g = 1; b = -(wl - 510) / 20; }
  else if (wl < 580) { r = (wl - 510) / 70; g = 1; }
  else if (wl < 645) { r = 1; g = -(wl - 645) / 65; }
  else if (wl <= 780) { r = 1; }
  else { r = 0.55; g = 0.12; b = 0.12; } // infrared: shown as dim red-brown (invisible to eyes)
  let f = 1;
  if (wl < 420) f = 0.3 + 0.7 * (wl - 380) / 40;
  else if (wl > 700 && wl <= 780) f = 0.3 + 0.7 * (780 - wl) / 80;
  const k = (c) => Math.round(255 * Math.pow(c * f, 0.8));
  return [k(r), k(g), k(b)];
}

export function wavelengthCSS(wl) {
  const [r, g, b] = wavelengthRGB(wl);
  return `rgb(${r},${g},${b})`;
}

// ------------------------------------------------------------------ SI units
const PREFIX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];

export function formatSI(v, unit = '', digits = 3) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  if (v === 0) return `0 ${unit}`.trim();
  const a = Math.abs(v);
  let p = PREFIX[PREFIX.length - 1];
  for (const q of PREFIX) { if (a >= q[0] * 0.9995) { p = q; break; } }
  let s = (v / p[0]).toPrecision(digits);
  if (s.includes('e')) s = String(Number(s));
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  return `${s} ${p[1]}${unit}`.trim();
}

const PFX = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, n: 1e-9, p: 1e-12 };
// "10k" -> 10000, "100u" / "100 µF" -> 1e-4, "4.7M" -> 4.7e6, "2.2m" -> 0.0022. Returns NaN on garbage.
export function parseSI(str) {
  if (typeof str === 'number') return str;
  let s = String(str ?? '').trim().replace(/,/g, '.').replace(/\s+/g, '');
  s = s.replace(/(ohms?|Ω|Hz|V·s|W\/A|A\/W|nm|F|H|V|A|W|s)$/i, (m) => (m.length === 1 && 'mMkKunpGµμ'.includes(m) ? m : ''));
  const m = s.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([GMkKmuµμnp]?)$/);
  if (!m) return NaN;
  return parseFloat(m[1]) * (m[2] ? PFX[m[2]] : 1);
}
