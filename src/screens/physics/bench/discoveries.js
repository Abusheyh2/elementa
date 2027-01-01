// Discovery cards for the optics bench, keyed by tracer event. Also read by the journal.
export const DISCOVERIES = {
  rainbow: { id: 'phys-rainbow', title: 'Rainbow from a prism', subtitle: 'Dispersion of white light', color: '#b58cff', equation: 'n(λ) = A + B/λ²',
    text: 'Glass has a slightly higher refractive index for violet light than for red, so each color bends by a different angle and white light spreads into a spectrum.' },
  tir: { id: 'phys-tir', title: 'Total internal reflection', subtitle: 'Light trapped inside glass', color: '#7fd0ff', equation: 'sin θc = n₂ / n₁',
    text: 'Going from glass into air beyond the critical angle, light cannot get out at all and is reflected completely. Optical fibers and binocular prisms rely on this.' },
  focus: { id: 'phys-focus', title: 'Focusing light', subtitle: 'Parallel rays meet at a focus', color: '#ffd166', equation: '1/f = 1/dₒ + 1/dᵢ',
    text: 'A converging lens or a concave mirror bends parallel rays so they meet at one point, the focus. Eyes, cameras and telescopes form images this way.' },
  grating: { id: 'phys-grating', title: 'Diffraction orders', subtitle: 'Light behaves like a wave', color: '#b58cff', equation: 'd·sin θ = m·λ',
    text: 'Waves from many fine slits interfere and add up only at angles where their paths differ by a whole number of wavelengths.' },
  fiber: { id: 'phys-fiber', title: 'Light in a pipe', subtitle: 'Optical fiber', color: '#7ee0a8', equation: 'sin θc = n_outside / n_core',
    text: 'Bouncing off the walls by total internal reflection, light follows a bent strand of glass or plastic. Fiber-optic cables carry most internet traffic this way.' },
  solar: { id: 'phys-laser-power', title: 'Power by laser', subtitle: 'Light into electricity', color: '#ffd166', equation: 'I = R · P_light',
    text: 'A solar cell or photodiode turns absorbed photons into electric current, so a beam of light can carry energy through the air into a circuit.' },
  circuitLight: { id: 'phys-circuit-light', title: 'Circuit meets optics', subtitle: 'Electrons into photons', color: '#ff8a5c', equation: 'E = hc/λ',
    text: 'A laser diode or LED converts electrical energy into light. Its beam left the circuit board and entered the optics bench.' },
};
