// Common green darner (male). Real body length ≈ 7.5 cm, wingspan ≈ 10 cm.
import { ell, cap, tor, box, tube, T, PI } from './_kit.js';

const M = { mirror: true };
const rings = [0.28, 0.14, 0.0, -0.14, -0.28, -0.42, -0.56, -0.7, -0.84].map((z, i) =>
  tor(`segment-${i + 2}`, 'Abdominal segment joint', 'skin', [0, 0.45, z], 0.052, 0.008, '#22384f'));
const parts = [
  ell('head', 'Head', 'skin', [0, 0.47, 0.86], [0.3, 0.22, 0.16], '#7cb342'),
  ell('compound-eye', 'Compound eye (wraps around the head)', 'nervous', [0.1, 0.5, 0.86], [0.2, 0.24, 0.22], '#4e7d3a', M),
  tube('antenna', 'Bristle-like antenna', 'skin', [[0.04, 0.55, 0.93], [0.07, 0.6, 0.98]], 0.006, '#333333', M),
  ell('labium', 'Labium (lower lip)', 'digestive', [0, 0.38, 0.9], [0.12, 0.05, 0.08], '#9ccc65'),
  ell('thorax', 'Thorax (tilted, green)', 'skin', [0, 0.45, 0.6], [0.24, 0.26, 0.32], '#6abf3a'),
  cap('abdomen', 'Long abdomen (blue in males)', 'skin', [0, 0.45, -0.3], 0.05, 1.2, '#4a90c8', { rot: [PI / 2, 0, 0] }),
  ...rings,
  ell('appendages', 'Claspers (tail appendages)', 'reproductive', [0, 0.45, -0.96], [0.06, 0.03, 0.1], '#1f2f40'),
  ell('forewing', 'Forewing', 'other', [0.52, 0.55, 0.62], [0.95, 0.012, 0.18], '#e6f3ff', { mirror: true, opacity: 0.35 }),
  ell('hindwing', 'Hindwing (broader base)', 'other', [0.5, 0.55, 0.45], [0.92, 0.012, 0.24], '#e6f3ff', { mirror: true, opacity: 0.35 }),
  tube('vein-fore', 'Leading-edge vein', 'other', [[0.08, 0.556, 0.68], [0.5, 0.556, 0.69], [0.97, 0.556, 0.66]], 0.006, '#3a3a3a', M),
  tube('vein-hind', 'Leading-edge vein', 'other', [[0.08, 0.556, 0.54], [0.5, 0.556, 0.55], [0.94, 0.556, 0.5]], 0.006, '#3a3a3a', M),
  box('pterostigma', 'Pterostigma (wing-tip weight)', 'other', [0.86, 0.557, 0.67], [0.06, 0.014, 0.03], '#7a5a2a', M),
  tube('leg-fore', 'Spiny foreleg', 'skin', [[0.05, 0.36, 0.7], [0.16, 0.3, 0.8], [0.22, 0.0, 0.84]], 0.014, '#2b2b2b', M),
  tube('leg-mid', 'Spiny middle leg', 'skin', [[0.06, 0.35, 0.62], [0.2, 0.3, 0.66], [0.27, 0.0, 0.66]], 0.014, '#2b2b2b', M),
  tube('leg-hind', 'Spiny hind leg', 'skin', [[0.06, 0.35, 0.54], [0.22, 0.3, 0.48], [0.29, 0.0, 0.42]], 0.014, '#2b2b2b', M),
  // ---- inside
  ell('optic-lobe', 'Optic lobe', 'nervous', [0.07, 0.5, 0.84], [0.08, 0.1, 0.08], '#f4d35e', M),
  ell('brain', 'Brain', 'nervous', [0, 0.5, 0.84], [0.08, 0.07, 0.06], '#f4d35e'),
  tube('nerve-cord', 'Ventral nerve cord', 'nervous', [[0, 0.46, 0.82], [0, 0.38, 0.6], [0, 0.42, 0.3], [0, 0.42, -0.9]], 0.01, '#ffd43b', { flow: 'neural' }),
  ell('flight-muscle', 'Direct flight muscles', 'muscular', [0.06, 0.46, 0.58], [0.1, 0.2, 0.26], '#c0504d', M),
  tube('dorsal-vessel', 'Dorsal vessel (heart)', 'circulatory', [[0, 0.485, -0.9], [0, 0.485, -0.3], [0, 0.49, 0.3], [0, 0.52, 0.6], [0, 0.5, 0.82]], 0.01, '#9ccc65', { flow: 'arterial' }),
  tube('trachea', 'Tracheal trunk', 'respiratory', [[0.08, 0.42, 0.66], [0.03, 0.45, 0.35], [0.03, 0.45, -0.85]], 0.007, '#dde6f0', { mirror: true, flow: 'air' }),
  ell('spiracle', 'Spiracle', 'respiratory', [0.11, 0.44, 0.52], [0.02, 0.03, 0.02], '#111111', M),
  tube('gut', 'Gut', 'digestive', [[0, 0.4, 0.88], [0, 0.44, 0.6], [0, 0.44, 0.2], [0, 0.44, -0.9]], 0.018, '#d9a066', { flow: 'food' }),
  ell('rectum', 'Rectum (gill chamber in the nymph)', 'respiratory', [0, 0.44, -0.86], [0.06, 0.06, 0.12], '#e8a07c'),
];

export default {
  id: 'green-darner', name: 'Common green darner', latin: 'Anax junius', group: 'insects',
  blurb: 'A large North American dragonfly (about 7.5 cm long) — an aerial hunter with near-360° vision and four independently powered wings.',
  icon: '#4a90c8',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Exoskeleton', layers: ['skin'], topic: 'life-cycle' },
    { id: 'flight', name: 'Wings and flight muscles', layers: ['other', 'muscular'], topic: 'flight' },
    { id: 'nervous', name: 'Eyes and brain', layers: ['nervous'], topic: 'vision' },
    { id: 'inside', name: 'Breathing, blood and gut', layers: ['respiratory', 'circulatory', 'digestive'], topic: 'inside' },
  ],
  topics: {
    flight: T('Master of flight', 'Dragonflies can hover, fly backwards and turn on the spot. Unlike bees and flies, each of the four wings is driven directly by its own muscles, so the fore- and hindwings can beat at different angles and timings.',
      ['Big dragonflies can fly faster than 30 km/h.', 'The dark pterostigma near each wingtip damps wing flutter in fast flight.'],
      ['forewing', 'hindwing', 'vein-fore', 'vein-hind', 'pterostigma', 'thorax'], ['direct-muscles']),
    'direct-muscles': T('Direct flight muscles', 'Muscles inside the tilted thorax attach straight to the base of each wing. This ancient design is less efficient than the clicking thorax of bees, but gives very fine control of every wing.',
      ['Dragonflies are among the oldest flying insects; relatives with 70 cm wingspans lived 300 million years ago.', 'Flight muscles make up a large part of the body mass.'],
      ['flight-muscle', 'thorax']),
    vision: T('Vision', 'The two huge compound eyes almost meet on top of the head and contain up to about 30,000 ommatidia each. Large optic lobes process motion fast enough to track a single gnat inside a swarm.',
      ['Dragonflies see ultraviolet and polarised light.', 'Their eyes cover nearly the whole sphere around them.'],
      ['compound-eye', 'optic-lobe', 'brain'], ['compound-eyes', 'hunting']),
    'compound-eyes': T('Compound eyes', 'Every ommatidium is a tiny eye with its own lens, crystalline cone and light-sensitive rhabdom. Each sees one small patch of the scene; the brain assembles the patches into a mosaic image.',
      ['Many dragonfly eyes have an upper zone of larger facets that look upward against the sky.', 'Insect vision samples images much faster than human vision.'],
      ['compound-eye'], [], 'life-compound-eye'),
    hunting: T('Interception hunting', 'Instead of chasing prey, a dragonfly predicts where it will be and flies an interception course. Its spiny legs form a basket to scoop insects out of the air, and in lab studies dragonflies caught over 90% of the prey they chased.',
      ['That makes them one of the most successful predators known.', 'Special neurons lock onto a single moving target.'],
      ['leg-fore', 'leg-mid', 'leg-hind', 'labium']),
    'life-cycle': T('Life in two worlds', 'Dragonflies have incomplete metamorphosis: egg, aquatic nymph, then adult, with no pupa. Nymphs live underwater for months to years before climbing a stem and splitting their skin to emerge as adults.',
      ['Green darners are among the few insects that migrate, over three generations each year.', 'Males clasp females with tail appendages during mating.'],
      ['abdomen', 'appendages', 'head'], ['nymph']),
    nymph: T('The underwater nymph', 'The nymph breathes through gills inside its rectum, pumping water in and out — and can squirt it to jet forward. It catches prey with a hinged lower lip (labium) that shoots out in a fraction of a second.',
      ['The extending labium is called the mask.', 'Nymphs eat tadpoles, insect larvae and even small fish.'],
      ['rectum', 'labium', 'gut']),
    inside: T('Inside a dragonfly', 'Like other insects, dragonflies breathe through spiracles and tracheae, pump hemolymph with a tube heart along the back, and have a ventral nerve cord. The long abdomen holds the gut and acts as a stabiliser in flight.',
      ['The abdomen has ten segments.', 'Hemolymph does not carry oxygen — the tracheae do.'],
      ['trachea', 'spiracle', 'dorsal-vessel', 'gut', 'nerve-cord', 'segment-2', 'segment-3', 'segment-4', 'segment-5', 'segment-6', 'segment-7', 'segment-8', 'segment-9', 'segment-10'], [], 'life-insect-trachea'),
  },
  rootTopics: ['flight', 'vision', 'life-cycle', 'inside'],
};
