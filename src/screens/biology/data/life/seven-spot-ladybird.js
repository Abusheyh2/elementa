// Seven-spot ladybird. Real length ≈ 5–8 mm.
import { ell, sph, tube, T, onEll } from './_kit.js';

const M = { mirror: true };
const DOME = { pos: [0, 0.36, -0.05], size: [1.3, 0.76, 1.45] };
const spot = (id, n, mirror) => sph(id, 'Black spot', 'skin', onEll(DOME.pos, DOME.size, n), 0.2, '#111111', mirror ? M : {});
const parts = [
  ell('elytra', 'Elytra (hardened wing cases)', 'skin', DOME.pos, DOME.size, '#d7261e'),
  tube('elytra-seam', 'Seam between the elytra', 'skin', [[0, 0.615, 0.5], [0, 0.745, 0], [0, 0.685, -0.45], [0, 0.535, -0.7]], 0.012, '#1a1a1a'),
  spot('spot-centre', [0, 0.75, 0.66], false),
  spot('spot-front', [0.5, 0.7, 0.5], true),
  spot('spot-middle', [0.7, 0.7, -0.05], true),
  spot('spot-rear', [0.45, 0.6, -0.65], true),
  ell('underside', 'Underside (black)', 'skin', [0, 0.22, 0], [1.1, 0.3, 1.25], '#141414'),
  ell('pronotum', 'Pronotum (shield behind the head)', 'skin', [0, 0.42, 0.66], [0.85, 0.36, 0.38], '#151515'),
  ell('pronotum-patch', 'White pronotum patch', 'skin', [0.3, 0.47, 0.73], [0.18, 0.14, 0.14], '#f5f5f5', M),
  ell('head', 'Head', 'skin', [0, 0.32, 0.86], [0.42, 0.24, 0.2], '#151515'),
  ell('eye', 'Compound eye', 'nervous', [0.15, 0.34, 0.9], [0.08, 0.1, 0.08], '#3a3a3a', M),
  tube('antenna', 'Short clubbed antenna', 'skin', [[0.12, 0.36, 0.95], [0.2, 0.42, 1.02], [0.24, 0.44, 1.06]], 0.01, '#151515', M),
  ell('mandible', 'Mandible (aphid-crunching jaw)', 'digestive', [0.06, 0.24, 0.96], [0.06, 0.05, 0.07], '#2a2a2a', M),
  tube('leg-fore', 'Foreleg', 'skin', [[0.18, 0.2, 0.55], [0.4, 0.18, 0.62], [0.48, 0.0, 0.7]], 0.022, '#141414', M),
  tube('leg-mid', 'Middle leg', 'skin', [[0.2, 0.2, 0.2], [0.48, 0.18, 0.18], [0.56, 0.0, 0.15]], 0.022, '#141414', M),
  tube('leg-hind', 'Hind leg', 'skin', [[0.2, 0.2, -0.1], [0.48, 0.18, -0.25], [0.55, 0.0, -0.38]], 0.022, '#141414', M),
  sph('reflex-blood', 'Reflex-bleeding droplet (toxic hemolymph)', 'circulatory', [0.4, 0.18, 0.62], 0.07, '#f2c230', M),
  // ---- inside
  ell('hindwing', 'Hind wing (folded under the elytra)', 'other', [0, 0.5, -0.15], [0.9, 0.02, 1.0], '#e6f3ff', { opacity: 0.5 }),
  ell('flight-muscle', 'Flight muscles', 'muscular', [0.14, 0.42, 0.42], [0.2, 0.22, 0.26], '#c0504d', M),
  ell('brain', 'Brain', 'nervous', [0, 0.35, 0.84], [0.16, 0.08, 0.08], '#f4d35e'),
  tube('nerve-cord', 'Ventral nerve cord', 'nervous', [[0, 0.33, 0.82], [0, 0.25, 0.55], [0, 0.25, 0.1], [0, 0.27, -0.45]], 0.014, '#ffd43b', { flow: 'neural' }),
  tube('dorsal-vessel', 'Dorsal vessel (heart)', 'circulatory', [[0, 0.52, -0.6], [0, 0.58, -0.2], [0, 0.56, 0.3], [0, 0.42, 0.75]], 0.018, '#c8d86a', { flow: 'arterial' }),
  tube('gut', 'Gut', 'digestive', [[0, 0.26, 0.92], [0, 0.32, 0.6], [0.08, 0.36, 0.2], [-0.08, 0.36, -0.15], [0, 0.34, -0.6]], 0.035, '#d9a066', { flow: 'food' }),
  tube('trachea', 'Tracheal trunk', 'respiratory', [[0.25, 0.32, 0.55], [0.3, 0.36, 0.1], [0.28, 0.35, -0.5]], 0.012, '#dde6f0', { mirror: true, flow: 'air' }),
  sph('spiracle', 'Spiracle', 'respiratory', [0.42, 0.3, 0.1], 0.035, '#222222', M),
  ell('fat-body', 'Fat body (winter energy store)', 'organs', [0, 0.42, -0.3], [0.6, 0.18, 0.5], '#f6e7b0', { opacity: 0.6 }),
  ell('ovary', 'Ovaries', 'reproductive', [0.15, 0.32, -0.35], [0.16, 0.1, 0.28], '#f7b267', M),
];

export default {
  id: 'seven-spot-ladybird', name: 'Seven-spot ladybird', latin: 'Coccinella septempunctata', group: 'insects',
  blurb: 'A 5–8 mm beetle (shown magnified) whose bright red warning colours hide a bitter chemical defence — and a big appetite for aphids.',
  icon: '#d7261e',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Elytra and exoskeleton', layers: ['skin'], topic: 'defence' },
    { id: 'flight', name: 'Hidden wings', layers: ['other', 'muscular'], topic: 'flight' },
    { id: 'inside', name: 'Nerves, blood, breathing', layers: ['nervous', 'circulatory', 'respiratory'], topic: 'inside' },
    { id: 'digestive', name: 'Feeding and eggs', layers: ['digestive', 'reproductive', 'organs'], topic: 'aphid-hunter' },
  ],
  topics: {
    defence: T('Chemical defence', 'A ladybird’s bright colours warn birds that it tastes foul. If attacked it plays dead and squeezes bitter yellow hemolymph from its knee joints — a trick called reflex bleeding.',
      ['The number of spots does not tell its age; it shows the species.', 'The seven-spot has three spots on each wing case plus one shared spot at the front.'],
      ['elytra', 'spot-centre', 'spot-front', 'spot-middle', 'spot-rear', 'pronotum', 'pronotum-patch'], ['warning-colours', 'reflex-bleeding']),
    'warning-colours': T('Warning colours', 'Red with black spots is a classic warning signal (aposematism). Predators that try one ladybird learn quickly and avoid similar-looking insects afterwards.',
      ['Brighter, redder ladybirds tend to carry more toxin.', 'The pattern is formed by pigments in the elytra, mainly carotenoids and melanin.'],
      ['elytra', 'spot-front', 'spot-middle', 'spot-rear']),
    'reflex-bleeding': T('Reflex bleeding', 'The yellow droplets are hemolymph containing alkaloids such as coccinelline. They taste bitter and smell bad, so ants and birds drop the beetle.',
      ['The beetle loses only a little hemolymph and quickly recovers.', 'The droplets also contain pyrazines that give a warning smell.'],
      ['reflex-blood', 'leg-fore']),
    flight: T('Folding wings', 'The red elytra are the hardened front wings; they lift up in flight but do not flap. Underneath, thin hind wings unfold like origami and do the flying, then fold neatly away again.',
      ['Beetles are named Coleoptera, “sheath wings”.', 'Wing veins act like spring-loaded hinges when unfolding.'],
      ['elytra', 'elytra-seam', 'hindwing', 'flight-muscle']),
    'aphid-hunter': T('Aphid hunter', 'Both adults and larvae eat aphids, crunching them with strong mandibles. A single seven-spot can eat thousands of aphids in its lifetime, which makes ladybirds valuable natural pest control for gardeners and farmers.',
      ['Females lay clusters of yellow eggs close to aphid colonies.', 'Adults survive winter clustered together in sheltered spots, living off fat reserves.'],
      ['mandible', 'gut', 'fat-body', 'ovary'], ['life-cycle']),
    'life-cycle': T('Life cycle', 'Ladybirds have complete metamorphosis: egg, spiky larva, pupa and adult. The larva looks nothing like the adult — dark and alligator-shaped — and moults several times before pupating on a leaf.',
      ['From egg to adult takes roughly 3–6 weeks in summer.', 'Newly emerged adults are pale yellow and colour up over hours.'],
      ['ovary', 'elytra']),
    inside: T('Inside a beetle', 'Beneath the dome sit the same insect systems as in a bee: a ventral nerve cord, a dorsal tube heart pumping hemolymph, and tracheae opening at spiracles along the sides.',
      ['Beetles are the largest animal group: about 400,000 described species.', 'Spiracles can close to save water.'],
      ['brain', 'eye', 'nerve-cord', 'dorsal-vessel', 'trachea', 'spiracle', 'underside', 'head', 'antenna', 'leg-mid', 'leg-hind'], [], 'life-insect-trachea'),
  },
  rootTopics: ['defence', 'flight', 'aphid-hunter', 'inside'],
};
