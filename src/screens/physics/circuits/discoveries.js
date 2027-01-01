// Discovery cards for the circuit editor, keyed by solver event. Also read by the journal.
export const DISCOVERIES = {
  lit: { id: 'phys-first-circuit', title: 'First circuit!', text: 'Current only flows round a complete loop. Your loop lit something up.', equation: 'I = V / R', color: '#ffd166' },
  short: { id: 'phys-short', title: 'Short circuit', text: 'A path with almost no resistance lets a huge current flow. Real batteries get hot and wires can melt — fuses exist to stop this.', equation: 'I = ε / r', color: '#ff5c5c' },
  fuse: { id: 'phys-fuse', title: 'Fuse blown', text: 'Too much current heated the fuse wire until it melted and broke the circuit, protecting everything else.', equation: 'P = I²R', color: '#ff8a5c' },
  burn: { id: 'phys-led-burnout', title: 'Burned out!', text: 'Without a resistor an LED takes far too much current and destroys itself. Use R = (V − Vf) / I.', equation: 'R = (V − Vf) / I', color: '#ff5c5c' },
  cap: { id: 'phys-cap-charged', title: 'Capacitor charged', text: 'Charge piled up on the plates until the capacitor voltage matched the supply and the current stopped.', equation: 'Q = CV', color: '#7fd0ff' },
  chip: { id: 'phys-first-program', title: 'Your first program ran', text: 'The chip read your code line by line and switched its outputs. That is what every computer does, billions of times a second.', color: '#ffd166' },
  logic: { id: 'phys-logic', title: 'Logic gate', text: 'Gates turn voltages into 1s and 0s. Combine them and you can add numbers, remember bits and build a computer.', color: '#7fd0ff' },
  laser: { id: 'phys-laser', title: 'Laser light', text: 'Above the threshold current, stimulated emission makes a beam of a single colour.', equation: 'P = η (I − Iₜₕ)', color: '#ff5c5c' },
  motor: { id: 'phys-motor', title: 'Electric motor', text: 'A current in a magnetic field feels a force. The motor turns electrical energy into motion.', equation: 'F = BIL', color: '#7ee0a8' },
};
