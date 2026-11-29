// Monarch butterfly. Real wingspan ≈ 9–10 cm; model wingspan ~2 units.
import { ell, sph, tor, tube, T, PI } from './_kit.js';

const M = { mirror: true };
const fw = { mirror: true, rot: [0, -0.35, 0.14] };
const hw = { mirror: true, rot: [0, 0.3, 0.1] };
const parts = [
  // ---- wings: black border with orange panel and white spots
  ell('forewing', 'Forewing (black border, scaled membrane)', 'skin', [0.5, 0.42, 0.14], [0.95, 0.015, 0.52], '#1a1a1a', fw),
  ell('forewing-panel', 'Forewing orange scales', 'skin', [0.48, 0.428, 0.13], [0.8, 0.015, 0.42], '#e8751a', fw),
  ell('hindwing', 'Hindwing', 'skin', [0.4, 0.4, -0.24], [0.72, 0.015, 0.56], '#1a1a1a', hw),
  ell('hindwing-panel', 'Hindwing orange scales', 'skin', [0.39, 0.408, -0.24], [0.6, 0.015, 0.44], '#f08a24', hw),
  sph('wing-spot-1', 'White spots (border)', 'skin', [0.9, 0.5, 0.42], 0.035, '#f5f5f5', M),
  sph('wing-spot-2', 'White spots (border)', 'skin', [0.95, 0.52, 0.28], 0.03, '#f5f5f5', M),
  sph('wing-spot-3', 'White spots (border)', 'skin', [0.66, 0.45, -0.48], 0.03, '#f5f5f5', M),
  sph('scent-patch', 'Scent scale patch (males)', 'reproductive', [0.33, 0.418, -0.2], 0.05, '#111111', M),
  // ---- body
  sph('head', 'Head', 'skin', [0, 0.32, 0.42], 0.14, '#1c1c1c'),
  ell('thorax', 'Thorax (with white dots)', 'skin', [0, 0.32, 0.24], [0.15, 0.15, 0.26], '#222222'),
  ell('abdomen', 'Abdomen', 'skin', [0, 0.3, -0.14], [0.11, 0.11, 0.5], '#2a2a2a'),
  sph('compound-eye', 'Compound eye', 'nervous', [0.055, 0.33, 0.45], 0.07, '#3b3b3b', M),
  tube('antenna', 'Clubbed antenna', 'skin', [[0.03, 0.36, 0.47], [0.1, 0.48, 0.66], [0.17, 0.55, 0.84]], 0.008, '#151515', M),
  ell('antenna-club', 'Antenna club', 'skin', [0.175, 0.555, 0.86], [0.03, 0.03, 0.06], '#151515', M),
  tor('proboscis', 'Coiled proboscis (drinking straw)', 'digestive', [0, 0.25, 0.47], 0.03, 0.008, '#3a3a3a', { rot: [0, PI / 2, 0] }),
  tube('leg-fore', 'Reduced foreleg (brush-foot)', 'skin', [[0.04, 0.27, 0.3], [0.07, 0.22, 0.36], [0.06, 0.2, 0.4]], 0.008, '#1c1c1c', M),
  tube('leg-mid', 'Middle leg', 'skin', [[0.05, 0.27, 0.25], [0.2, 0.22, 0.3], [0.28, 0.0, 0.38]], 0.011, '#1c1c1c', M),
  tube('leg-hind', 'Hind leg', 'skin', [[0.05, 0.27, 0.18], [0.2, 0.22, 0.08], [0.28, 0.0, -0.02]], 0.011, '#1c1c1c', M),
  sph('tarsal-taste', 'Taste receptors on the feet', 'nervous', [0.28, 0.01, 0.38], 0.025, '#ffd43b', M),
  // ---- inside
  ell('brain', 'Brain', 'nervous', [0, 0.34, 0.42], [0.08, 0.05, 0.05], '#f4d35e'),
  tube('nerve-cord', 'Ventral nerve cord', 'nervous', [[0, 0.3, 0.4], [0, 0.27, 0.24], [0, 0.27, -0.05], [0, 0.28, -0.3]], 0.008, '#ffd43b', { flow: 'neural' }),
  tube('dorsal-vessel', 'Dorsal vessel (heart)', 'circulatory', [[0, 0.34, -0.36], [0, 0.35, -0.1], [0, 0.38, 0.15], [0, 0.35, 0.38]], 0.012, '#9ccc65', { flow: 'arterial' }),
  ell('flight-muscle', 'Flight muscles', 'muscular', [0.035, 0.33, 0.24], [0.06, 0.1, 0.2], '#c0504d', M),
  tube('trachea', 'Tracheal trunk', 'respiratory', [[0.045, 0.3, 0.32], [0.045, 0.32, 0.1], [0.04, 0.3, -0.3]], 0.006, '#dde6f0', { mirror: true, flow: 'air' }),
  sph('spiracle', 'Spiracle', 'respiratory', [0.055, 0.3, -0.05], 0.018, '#111111', M),
  tube('gut', 'Gut (crop and midgut)', 'digestive', [[0, 0.28, 0.44], [0, 0.3, 0.24], [0, 0.29, 0.0], [0, 0.3, -0.34]], 0.016, '#d9a066', { flow: 'food' }),
  ell('crop', 'Crop (nectar store)', 'digestive', [0, 0.3, 0.06], [0.06, 0.06, 0.1], '#f2c27a'),
  ell('fat-body', 'Fat body (migration fuel)', 'organs', [0, 0.31, -0.18], [0.08, 0.07, 0.24], '#f6e7b0', { opacity: 0.7 }),
  ell('ovary', 'Ovaries / testes', 'reproductive', [0, 0.29, -0.3], [0.06, 0.05, 0.1], '#f7b267'),
];

export default {
  id: 'monarch-butterfly', name: 'Monarch butterfly', latin: 'Danaus plexippus', group: 'insects',
  blurb: 'A poisonous orange-and-black butterfly (wingspan about 10 cm) famous for its multi-generation migration across North America.',
  icon: '#e8751a',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Wings and exoskeleton', layers: ['skin'], topic: 'wings' },
    { id: 'nervous', name: 'Senses and navigation', layers: ['nervous'], topic: 'migration' },
    { id: 'inside', name: 'Inside the body', layers: ['circulatory', 'respiratory', 'digestive', 'muscular'], topic: 'inside' },
    { id: 'reproductive', name: 'Reproduction and fuel', layers: ['reproductive', 'organs'], topic: 'metamorphosis' },
  ],
  topics: {
    wings: T('Scaled wings', 'Butterfly and moth wings are clear membranes covered in thousands of tiny overlapping scales, like roof tiles. Pigments in the scales give the monarch its orange and black; the veins carry hemolymph and air tubes that stiffen the wing.',
      ['Lepidoptera, the butterfly order, means “scale wing”.', 'The “dust” that rubs off a butterfly’s wing is loose scales.', 'Males have a black scent patch on each hindwing.'],
      ['forewing', 'forewing-panel', 'hindwing', 'hindwing-panel', 'wing-spot-1', 'wing-spot-2', 'wing-spot-3', 'scent-patch'], ['warning-colours']),
    'warning-colours': T('Warning colours', 'Monarch caterpillars eat only milkweed, which contains toxic cardiac glycosides. They store these poisons into adulthood, and the bright orange advertises “I taste terrible”. Birds that eat one often vomit and avoid monarchs afterwards.',
      ['This bright warning signal is called aposematism.', 'The viceroy butterfly looks very similar and is also distasteful (Müllerian mimicry).'],
      ['forewing-panel', 'hindwing-panel']),
    metamorphosis: T('Complete metamorphosis', 'Monarchs go through four stages: egg, larva (caterpillar), pupa (chrysalis) and adult. The caterpillar is an eating machine; inside the chrysalis its body is largely broken down and rebuilt as a winged adult.',
      ['The caterpillar grows about 2,000 times heavier in roughly two weeks.', 'It sheds its skin five times; each stage is called an instar.'],
      ['abdomen', 'ovary', 'fat-body'], ['caterpillar', 'chrysalis']),
    caterpillar: T('Caterpillar', 'The striped caterpillar has chewing mouthparts, six true legs and extra stubby prolegs that grip leaves. Its job is to eat milkweed and grow, storing fat and toxins for the stages ahead.',
      ['Black, white and yellow stripes warn predators.', 'The two pairs of black filaments are touch-sensitive, not antennae.'],
      ['abdomen']),
    chrysalis: T('Chrysalis', 'The jade-green chrysalis hangs from a silk pad. Inside, most larval tissue dissolves while clusters of cells called imaginal discs grow into wings, legs, eyes and antennae. After about 8–15 days the adult emerges and pumps hemolymph into its wings.',
      ['The chrysalis is decorated with tiny gold-looking dots.', 'Newly emerged wings are soft and need an hour or more to harden.'],
      ['forewing', 'hindwing', 'dorsal-vessel']),
    migration: T('Great migration', 'Each autumn monarchs from eastern North America fly up to about 4,000 km to a few mountain forests in central Mexico, where millions cluster on fir trees for winter. In spring they head north again, breeding along the way.',
      ['No single butterfly makes the round trip.', 'Migrating monarchs fatten up on nectar to fuel the journey.'],
      ['forewing', 'hindwing', 'fat-body'], ['navigation', 'super-generation']),
    navigation: T('Sun compass', 'Monarchs navigate with a time-compensated sun compass: their eyes track the sun’s position and a circadian clock in the antennae corrects for the time of day. They may also sense Earth’s magnetic field on cloudy days.',
      ['Monarchs with painted-over antennae lose their sense of direction.', 'They taste with their feet to find milkweed for egg laying.'],
      ['compound-eye', 'antenna', 'antenna-club', 'brain', 'tarsal-taste']),
    'super-generation': T('The super generation', 'Summer monarchs live only 2–6 weeks. But the generation born in late summer delays breeding and lives up to 8–9 months, long enough to fly to Mexico, overwinter and start the return. Three or four short-lived generations complete the trip north.',
      ['The long-lived “Methuselah” generation is triggered by shorter days and cooler temperatures.', 'Great-great-grandchildren return to the same overwintering forests.'],
      ['fat-body', 'ovary']),
    inside: T('Inside a butterfly', 'Adults cannot chew: they sip nectar through a coiled proboscis that unrolls like a party blower. As in all insects, a tube heart pumps hemolymph forward and air tubes (tracheae) deliver oxygen directly from spiracles.',
      ['Monarchs use only four legs to stand — the front pair is tiny and tucked up.', 'The proboscis is two half-tubes zipped together.'],
      ['proboscis', 'gut', 'crop', 'dorsal-vessel', 'trachea', 'spiracle', 'flight-muscle', 'nerve-cord', 'leg-fore', 'leg-mid', 'leg-hind'], [], 'life-insect-trachea'),
  },
  rootTopics: ['wings', 'metamorphosis', 'migration', 'inside'],
};
