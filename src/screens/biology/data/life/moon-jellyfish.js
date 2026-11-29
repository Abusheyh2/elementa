// Moon jellyfish (medusa). Real bell ≈ 25–40 cm across; model bell 1.6 units.
import { ell, sph, tor, tube, T, PI, ids } from './_kit.js';

const BELL_Y = 1.35;
const flat = { rot: [PI / 2, 0, 0] };
const tentacles = []; const canals = []; const rhopalia = []; const gonads = []; const oralArms = [];
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * PI * 2 + 0.1;
  const c = Math.cos(a), s = Math.sin(a);
  const w = 0.03 * (i % 2 ? 1 : -1);
  tentacles.push(tube(`tentacle-${i + 1}`, 'Marginal tentacle (stinging cells)', 'skin',
    [[0.78 * c, 1.27, 0.78 * s], [0.8 * c + w, 1.1, 0.8 * s], [0.79 * c - w, 0.95, 0.79 * s], [0.8 * c, 0.8, 0.8 * s]], 0.008, '#f1e9ff', { opacity: 0.8 }));
}
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * PI * 2;
  const c = Math.cos(a), s = Math.sin(a);
  canals.push(tube(`radial-canal-${i + 1}`, 'Radial canal (carries food to the rim)', 'digestive',
    [[0.14 * c, 1.3, 0.14 * s], [0.42 * c, 1.31, 0.42 * s], [0.72 * c, 1.27, 0.72 * s]], 0.01, '#f2c88a', { flow: 'food' }));
  rhopalia.push(sph(`rhopalium-${i + 1}`, 'Rhopalium (balance and light sensor)', 'nervous', [0.8 * Math.cos(a + PI / 8), 1.28, 0.8 * Math.sin(a + PI / 8)], 0.045, '#f4d35e'));
}
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * PI * 2 + PI / 4;
  gonads.push(tor(`gonad-${i + 1}`, 'Gonad (horseshoe-shaped ring)', 'reproductive', [0.3 * Math.cos(a), 1.32, 0.3 * Math.sin(a)], 0.11, 0.03, '#d98fd0', flat));
  const c = Math.cos(a + PI / 4), s = Math.sin(a + PI / 4);
  oralArms.push(tube(`oral-arm-${i + 1}`, 'Frilly oral arm', 'digestive',
    [[0.05 * c, 1.12, 0.05 * s], [0.14 * c + 0.04 * s, 0.85, 0.14 * s - 0.04 * c], [0.18 * c - 0.04 * s, 0.6, 0.18 * s + 0.04 * c], [0.22 * c, 0.38, 0.22 * s]], 0.035, '#eef2ff', { opacity: 0.7 }));
}
const parts = [
  ell('bell', 'Bell (umbrella of jelly)', 'skin', [0, BELL_Y, 0], [1.6, 0.5, 1.6], '#cfe8ff', { opacity: 0.35 }),
  ell('mesoglea', 'Mesoglea (jelly layer, mostly water)', 'other', [0, BELL_Y + 0.04, 0], [1.4, 0.34, 1.4], '#e3f2ff', { opacity: 0.2 }),
  tor('bell-muscle', 'Ring muscle of the bell', 'muscular', [0, 1.2, 0], 0.68, 0.02, '#f0b8c8', { rot: [PI / 2, 0, 0], opacity: 0.8 }),
  ...tentacles,
  ...oralArms,
  sph('mouth', 'Mouth (also the exit for waste)', 'digestive', [0, 1.12, 0], 0.08, '#c9a6e0'),
  ell('stomach', 'Stomach (gastric cavity)', 'digestive', [0, 1.3, 0], [0.3, 0.1, 0.3], '#e8c0e8', { opacity: 0.8 }),
  ...canals,
  tor('ring-canal', 'Ring canal', 'digestive', [0, 1.27, 0], 0.72, 0.01, '#f2c88a', flat),
  ...gonads,
  ...rhopalia,
  tor('nerve-net', 'Nerve net (marginal nerve ring)', 'nervous', [0, 1.25, 0], 0.76, 0.008, '#ffd43b', flat),
];

export default {
  id: 'moon-jellyfish', name: 'Moon jellyfish', latin: 'Aurelia aurita', group: 'invertebrates',
  blurb: 'A see-through cnidarian (bell 25–40 cm) with no brain, heart or bones, which hunts plankton with stinging cells.',
  icon: '#cfe8ff',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Bell and tentacles', layers: ['skin', 'muscular', 'other'], topic: 'body-plan' },
    { id: 'digestive', name: 'Gastric system', layers: ['digestive'], topic: 'feeding' },
    { id: 'nervous', name: 'Nerve net', layers: ['nervous'], topic: 'nerve-net' },
    { id: 'reproductive', name: 'Gonads', layers: ['reproductive'], topic: 'life-cycle' },
  ],
  topics: {
    'body-plan': T('Bag of jelly', 'A jellyfish is built from two thin cell layers with a thick jelly (mesoglea) in between. It has radial symmetry — no front or back — and one opening that serves as both mouth and anus.',
      ['A moon jelly is about 95% water or more.', 'It has no brain, heart, blood, bones or eyes as we know them.', 'Its four rings are the gonads, seen through the clear bell.'],
      ['bell', 'mesoglea', 'mouth'], ['swimming']),
    swimming: T('Pulsing swim', 'A ring of muscle around the bell rim contracts and pushes water out, then the elastic jelly springs back. Each pulse also creates a swirling vortex the jelly can “push off”, making it one of the most energy-efficient swimmers.',
      ['Moon jellies are weak swimmers and mostly drift with currents.', 'Pulsing also sweeps plankton toward the tentacles.'],
      ['bell-muscle', 'bell']),
    feeding: T('Plankton feeding', 'Small animals stick to mucus on the bell and tentacles and are stung. Cilia move the food to the oral arms, which carry it to the mouth. Digested food travels out to the rim through branching radial canals.',
      ['Moon jellies eat zooplankton, fish eggs and larvae.', 'Their gut is called a gastrovascular cavity: it digests and distributes food.'],
      ['oral-arm-1', 'oral-arm-2', 'oral-arm-3', 'oral-arm-4', 'mouth', 'stomach', 'ring-canal', ...ids('radial-canal', 8)], ['nematocysts']),
    nematocysts: T('Stinging cells', 'Tentacles are packed with cnidocytes, each holding a nematocyst: a capsule with a coiled, barbed thread. A touch fires the thread in less than a microsecond, piercing prey and injecting venom.',
      ['Nematocyst firing is one of the fastest movements in biology, with accelerations over 5 million g.', 'Moon jelly stings are usually too weak to hurt humans.'],
      ids('tentacle', 16), [], 'life-nematocyst'),
    'nerve-net': T('A brainless nervous system', 'Instead of a brain, nerves form a net through the body and a ring around the rim. Eight rhopalia in notches on the rim sense light and gravity (with tiny crystals called statoliths) and set the rhythm of the pulses.',
      ['Cnidarians were among the first animals to have nerves.', 'Removing the rhopalia stops the bell from pulsing regularly.'],
      ['nerve-net', ...ids('rhopalium', 8)]),
    'life-cycle': T('Two lives: polyp and medusa', 'Adult medusae release sperm and eggs; larvae settle on a surface and grow into tiny polyps. In spring each polyp splits into a stack of discs (strobilation) that swim off as baby jellyfish called ephyrae.',
      ['One polyp can release many ephyrae and live for years.', 'Polyps can also clone themselves by budding.'],
      ids('gonad', 4)),
  },
  rootTopics: ['body-plan', 'feeding', 'nerve-net', 'life-cycle'],
};
