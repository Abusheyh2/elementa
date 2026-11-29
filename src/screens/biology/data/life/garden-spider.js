// European garden spider (female). Real body length ≈ 6–20 mm; legs spread ~2 units.
import { ell, sph, cone, tube, T, ids } from './_kit.js';

const M = { mirror: true };
const BROWN = '#7a5230';
// legs: attachment z, direction in xz, length
const LEGS = [[0.46, [0.5, 0.85], 0.8], [0.4, [0.85, 0.45], 0.8], [0.32, [0.92, -0.3], 0.6], [0.24, [0.6, -0.8], 0.75]];
const legs = LEGS.map(([z, d, L], i) => {
  const n = Math.hypot(d[0], d[1]); const dx = d[0] / n, dz = d[1] / n;
  const b = [0.16, 0.42, z];
  const at = (f, y) => [b[0] + dx * L * f, y, b[2] + dz * L * f];
  return tube(`leg-${i + 1}`, `Leg ${i + 1} (seven segments)`, 'skin', [b, at(0.3, 0.74), at(0.72, 0.36), at(1, 0.0)], 0.022, '#6a4528', M);
});
const parts = [
  ell('cephalothorax', 'Cephalothorax (head-chest)', 'skin', [0, 0.45, 0.35], [0.4, 0.28, 0.48], BROWN),
  ell('abdomen', 'Abdomen (opisthosoma)', 'skin', [0, 0.6, -0.25], [0.75, 0.65, 0.85], '#a0703c'),
  sph('cross-1', 'White cross marking', 'skin', [0, 0.89, -0.05], 0.08, '#f4efe6'),
  sph('cross-2', 'White cross marking', 'skin', [0, 0.925, -0.22], 0.08, '#f4efe6'),
  sph('cross-3', 'White cross marking', 'skin', [0, 0.89, -0.42], 0.08, '#f4efe6'),
  sph('cross-4', 'White cross marking', 'skin', [0, 0.79, -0.6], 0.07, '#f4efe6'),
  sph('cross-arm', 'White cross marking', 'skin', [0.15, 0.888, -0.15], 0.07, '#f4efe6', M),
  sph('eye-median-front', 'Median eye', 'nervous', [0.035, 0.54, 0.55], 0.04, '#111111', M),
  sph('eye-median-back', 'Median eye', 'nervous', [0.035, 0.57, 0.5], 0.04, '#111111', M),
  sph('eye-lateral-front', 'Lateral eye', 'nervous', [0.11, 0.51, 0.52], 0.035, '#111111', M),
  sph('eye-lateral-back', 'Lateral eye', 'nervous', [0.12, 0.52, 0.47], 0.03, '#111111', M),
  ell('chelicera', 'Chelicera with fang', 'skin', [0.05, 0.36, 0.6], [0.07, 0.14, 0.08], '#4a2f1a', M),
  tube('pedipalp', 'Pedipalp (feeler)', 'skin', [[0.08, 0.38, 0.55], [0.15, 0.36, 0.68], [0.16, 0.2, 0.76]], 0.02, '#6a4528', M),
  ...legs,
  cone('spinneret-front', 'Spinneret', 'other', [0.035, 0.37, -0.6], 0.025, 0.08, '#d8c7a8', { mirror: true, rot: [-2.21, 0, 0] }),
  cone('spinneret-back', 'Spinneret', 'other', [0.03, 0.4, -0.63], 0.022, 0.07, '#d8c7a8', { mirror: true, rot: [-2.21, 0, 0] }),
  tube('dragline', 'Dragline silk thread', 'other', [[0, 0.35, -0.64], [0, 0.2, -0.85], [0, 0.0, -1.05]], 0.005, '#ffffff'),
  // ---- inside
  ell('silk-gland', 'Silk glands', 'other', [0.1, 0.5, -0.4], [0.12, 0.12, 0.22], '#f5f5f5', M),
  ell('venom-gland', 'Venom gland', 'organs', [0.05, 0.47, 0.48], [0.06, 0.06, 0.12], '#9be15d', M),
  ell('brain', 'Fused nerve mass (brain)', 'nervous', [0, 0.42, 0.38], [0.18, 0.12, 0.2], '#f4d35e'),
  ell('book-lung', 'Book lung', 'respiratory', [0.1, 0.42, 0.0], [0.1, 0.06, 0.12], '#e6b8c4', M),
  tube('heart', 'Heart (tube in the abdomen)', 'circulatory', [[0, 0.82, -0.52], [0, 0.86, -0.25], [0, 0.8, 0.0]], 0.03, '#4a7fc1', { flow: 'arterial' }),
  tube('aorta', 'Anterior aorta', 'circulatory', [[0, 0.8, 0.0], [0, 0.55, 0.25], [0, 0.5, 0.45]], 0.015, '#4a7fc1', { flow: 'arterial' }),
  ell('sucking-stomach', 'Sucking stomach', 'digestive', [0, 0.5, 0.3], [0.12, 0.1, 0.14], '#e8a07c'),
  ell('midgut', 'Midgut diverticula (digestive gland)', 'digestive', [0, 0.62, -0.22], [0.5, 0.4, 0.55], '#c49a6c', { opacity: 0.7 }),
  tube('malpighian', 'Malpighian tubules', 'urinary', [[0.03, 0.5, -0.45], [0.12, 0.48, -0.5], [0.06, 0.52, -0.56]], 0.008, '#e8e1b0', M),
  ell('ovary', 'Ovary', 'reproductive', [0, 0.45, -0.3], [0.3, 0.12, 0.25], '#f7b267'),
];

export default {
  id: 'garden-spider', name: 'European garden spider', latin: 'Araneus diadematus', group: 'invertebrates',
  blurb: 'An orb-weaving arachnid (body 6–20 mm) with a white cross on its back that spins a new silk web almost every day.',
  icon: '#a0703c',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Exoskeleton and legs', layers: ['skin'], topic: 'body-plan' },
    { id: 'silk', name: 'Silk factory', layers: ['other'], topic: 'silk' },
    { id: 'nervous', name: 'Eyes and nerves', layers: ['nervous'], topic: 'senses' },
    { id: 'inside', name: 'Lungs, heart and gut', layers: ['respiratory', 'circulatory', 'digestive', 'urinary', 'organs', 'reproductive'], topic: 'inside' },
  ],
  topics: {
    'body-plan': T('Arachnid body plan', 'Spiders are arachnids, not insects: they have two body parts (a cephalothorax and an abdomen), eight legs, and no antennae or wings. In front are pedipalps for feeling and chelicerae tipped with fangs.',
      ['Insects have six legs and three body parts.', 'Spider legs extend with hydraulic pressure of hemolymph instead of extensor muscles.'],
      ['cephalothorax', 'abdomen', 'cross-1', 'cross-2', 'cross-3', 'cross-4', 'cross-arm', 'pedipalp', 'chelicera', ...ids('leg', 4)], ['legs']),
    legs: T('Hydraulic legs', 'Muscles bend spider legs, but there are no muscles to straighten some joints. Instead the spider raises its hemolymph pressure to push the legs out — which is why dead spiders curl up.',
      ['Each leg has seven segments.', 'Leg hairs and slit sensors feel vibrations in the web.'],
      ids('leg', 4)),
    silk: T('Silk factory', 'Silk starts as a liquid protein in glands in the abdomen. It is pulled through spinnerets, where it lines up into a solid thread. Orb weavers have several gland types making different silks: strong dragline, stretchy capture spiral, sticky glue and egg-sac silk.',
      ['Weight for weight, dragline silk is stronger than steel and tougher than Kevlar.', 'Spiders often eat their old web to recycle the protein.'],
      ['silk-gland', 'spinneret-front', 'spinneret-back', 'dragline'], ['orb-web'], 'life-spider-silk'),
    'orb-web': T('Building an orb web', 'The spider first floats a bridge line on the breeze, then adds a frame and spokes, a temporary spiral, and finally the sticky capture spiral. A garden spider can build its web in under an hour, usually at night or early morning.',
      ['The sticky spiral is covered with glue droplets.', 'The spider waits at the hub or in a retreat with a signal line.'],
      ['dragline', 'spinneret-front']),
    senses: T('Eyes and vibration sense', 'Orb weavers have eight eyes but poor eyesight; they “see” their world mostly through vibrations. Slit-shaped sensors in the leg exoskeleton tell the spider exactly where something is struggling in the web.',
      ['Jumping spiders, by contrast, have excellent eyesight.', 'The nervous system is fused into one mass in the cephalothorax.'],
      ['eye-median-front', 'eye-median-back', 'eye-lateral-front', 'eye-lateral-back', 'brain']),
    inside: T('Book lungs and blue blood', 'Spiders breathe with book lungs — stacks of thin plates like the pages of a book — plus some tracheae. A tube heart in the abdomen pumps hemolymph containing copper-based hemocyanin, which is blue when oxygenated.',
      ['Spiders liquefy prey outside the body: venom and digestive juices dissolve it, then the sucking stomach pumps it in.', 'Garden spider venom is harmless to people.'],
      ['book-lung', 'heart', 'aorta', 'sucking-stomach', 'midgut', 'malpighian', 'venom-gland', 'ovary'], ['digestion']),
    digestion: T('Digesting outside the body', 'A spider bites with its fangs, injecting venom that paralyses prey, then wraps it in silk. Digestive enzymes are poured onto or into the prey, and the liquid soup is sucked up by a muscular pumping stomach and stored in branched gut pouches.',
      ['Spiders can survive weeks without food.', 'Many spiders eat insect pests in gardens.'],
      ['venom-gland', 'chelicera', 'sucking-stomach', 'midgut']),
  },
  rootTopics: ['body-plan', 'silk', 'senses', 'inside'],
};
