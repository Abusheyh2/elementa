// Common earthworm (lumbricus). Real length up to ~25 cm; front end stretched a little for clarity.
import { ell, sph, cyl, tor, cone, tube, T, ids } from './_kit.js';

const M = { mirror: true };
const Y = 0.1;
const segZ = [0.86, 0.72, 0.58, 0.2, 0.06, -0.08, -0.22, -0.36, -0.5, -0.64, -0.78, -0.9];
const rings = segZ.map((z, i) => tor(`segment-${i + 1}`, 'Segment groove', 'skin', [0, Y, z], 0.087, 0.008, '#a8604e'));
const archZ = [0.82, 0.785, 0.75, 0.715, 0.68];
const arches = archZ.map((z, i) => tube(`aortic-arch-${i + 1}`, 'Aortic arch (“heart”)', 'circulatory',
  [[0, 0.152, z], [0.05, 0.13, z], [0.062, Y, z], [0.05, 0.07, z], [0, 0.05, z]], 0.009, '#c0392b', { mirror: true, flow: 'arterial' }));
const nephZ = [0.1, -0.3, -0.7];
const neph = nephZ.map((z, i) => ell(`nephridium-${i + 1}`, 'Nephridium (kidney tubule, one pair per segment)', 'urinary', [0.055, 0.075, z], [0.03, 0.04, 0.05], '#e8e1b0', M));
const setae = [0.3, -0.15, -0.6].map((z, i) => cone(`seta-${i + 1}`, 'Setae (bristles for grip)', 'skin', [0.06, 0.025, z], 0.006, 0.04, '#5a3a2a', { mirror: true, rot: [0, 0, -2.5] }));
const parts = [
  tube('body', 'Moist skin (breathing surface)', 'skin', [[0, Y, 0.98], [0, Y, 0.5], [0, Y, 0], [0, Y, -0.5], [0, Y, -0.98]], 0.085, '#d4927e'),
  sph('prostomium', 'Prostomium (lip over the mouth)', 'skin', [0, Y, 0.98], 0.17, '#d98a76'),
  sph('pygidium', 'Tail end with anus', 'skin', [0, Y, -0.98], 0.165, '#c98370'),
  ...rings,
  cyl('clitellum', 'Clitellum (saddle)', 'reproductive', [0, Y, 0.38], 0.1, 0.18, '#c96b5a', { rot: [Math.PI / 2, 0, 0] }),
  ...setae,
  tube('muscle-layers', 'Circular and longitudinal muscles', 'muscular', [[0, Y, 0.95], [0, Y, 0], [0, Y, -0.95]], 0.078, '#d98c8c', { opacity: 0.35 }),
  // ---- digestion
  ell('pharynx', 'Pharynx (sucking mouth)', 'digestive', [0, Y, 0.9], [0.1, 0.1, 0.12], '#e0a37a'),
  tube('oesophagus', 'Oesophagus', 'digestive', [[0, Y, 0.84], [0, Y, 0.64]], 0.025, '#d9a066', { flow: 'food' }),
  ell('crop', 'Crop (storage)', 'digestive', [0, Y, 0.6], [0.11, 0.11, 0.1], '#d9a066'),
  ell('gizzard', 'Gizzard (grinds food with grit)', 'digestive', [0, Y, 0.5], [0.12, 0.12, 0.1], '#a0522d'),
  tube('intestine', 'Intestine', 'digestive', [[0, Y, 0.45], [0, Y, 0], [0, Y, -0.97]], 0.04, '#b5835a', { flow: 'food' }),
  // ---- circulation (closed)
  tube('dorsal-vessel', 'Dorsal blood vessel (pumps forward)', 'circulatory', [[0, 0.152, -0.95], [0, 0.152, 0], [0, 0.152, 0.9]], 0.012, '#d63031', { flow: 'arterial' }),
  tube('ventral-vessel', 'Ventral blood vessel (flows backward)', 'circulatory', [[0, 0.05, 0.9], [0, 0.05, 0], [0, 0.05, -0.95]], 0.011, '#d63031', { flow: 'arterial' }),
  ...arches,
  // ---- nerves
  sph('cerebral-ganglia', 'Cerebral ganglia (brain)', 'nervous', [0, 0.15, 0.93], 0.05, '#f4d35e'),
  tube('connective', 'Nerve ring around the pharynx', 'nervous', [[0, 0.15, 0.93], [0.045, Y, 0.92], [0, 0.04, 0.9]], 0.008, '#ffd43b', M),
  tube('nerve-cord', 'Ventral nerve cord', 'nervous', [[0, 0.035, 0.9], [0, 0.035, 0], [0, 0.035, -0.95]], 0.009, '#ffd43b', { flow: 'neural' }),
  ...neph,
  ell('seminal-vesicle', 'Seminal vesicle', 'reproductive', [0.05, 0.125, 0.66], [0.04, 0.05, 0.05], '#f7b267', M),
  ell('ovary', 'Ovary', 'reproductive', [0.045, 0.08, 0.62], [0.03, 0.03, 0.03], '#f4a3a8', M),
];

export default {
  id: 'earthworm', name: 'Earthworm', latin: 'Lumbricus terrestris', group: 'invertebrates',
  blurb: 'A segmented soil engineer (up to about 25 cm long) that breathes through its skin and has five pairs of pumping “hearts”.',
  icon: '#d4927e',
  model: { parts },
  systems: [
    { id: 'skin', name: 'Segments and skin', layers: ['skin', 'muscular'], topic: 'segments' },
    { id: 'circulatory', name: 'Closed circulation', layers: ['circulatory'], topic: 'circulation' },
    { id: 'digestive', name: 'Gut', layers: ['digestive'], topic: 'digestion' },
    { id: 'nervous', name: 'Nerves and kidneys', layers: ['nervous', 'urinary'], topic: 'nerves' },
    { id: 'reproductive', name: 'Reproduction', layers: ['reproductive'], topic: 'reproduction' },
  ],
  topics: {
    segments: T('A body of rings', 'An earthworm is built from 100–150 similar segments. Each segment has its own muscles, nerve branches, pairs of kidney tubules and bristles, separated by internal walls. Fluid inside each segment acts as a hydrostatic skeleton.',
      ['Worms belong to the annelids, “little rings”.', 'Lost tail segments can sometimes regrow.'],
      ['body', 'prostomium', 'pygidium', ...ids('segment', 12)], ['movement', 'skin-breathing']),
    movement: T('Peristalsis', 'To crawl, circular muscles squeeze segments long and thin while longitudinal muscles pull others short and fat. Tiny bristles (setae) anchor the fat segments, so waves of contraction pass along the body and push it forward.',
      ['Each segment has four pairs of setae.', 'A worm can push against soil with many times its own weight.'],
      ['muscle-layers', 'seta-1', 'seta-2', 'seta-3']),
    'skin-breathing': T('Breathing through skin', 'Earthworms have no lungs or gills. Oxygen dissolves in the mucus on their moist skin and diffuses into blood vessels just beneath it. If the skin dries out, the worm suffocates.',
      ['Worms come up after heavy rain partly because waterlogged soil holds little oxygen.', 'Their blood contains dissolved hemoglobin, like ours.'],
      ['body']),
    circulation: T('Closed circulation', 'Unlike insects, worms keep their blood inside vessels. The dorsal vessel pumps blood forward; five pairs of muscular aortic arches near the front push it down into the ventral vessel, which carries it back along the body.',
      ['The aortic arches are often called the worm’s five hearts.', 'Blood flows through capillaries in every segment.'],
      ['dorsal-vessel', 'ventral-vessel'], ['aortic-arches']),
    'aortic-arches': T('Five “hearts”', 'The aortic arches loop around the oesophagus in segments 7 to 11. They contract rhythmically and have valves that keep blood moving one way — from the dorsal to the ventral vessel.',
      ['They are not true hearts, but they do the pumping job.', 'Valves in the dorsal vessel stop backflow.'],
      ids('aortic-arch', 5)),
    digestion: T('A soil-eating gut', 'Worms swallow soil and rotting leaves. Food is stored in the crop, ground up by sand grains in the muscular gizzard, and digested in the long intestine. What comes out are nutrient-rich casts.',
      ['The gizzard does the job of teeth.', 'Worm casts are richer in plant nutrients than the surrounding soil.'],
      ['pharynx', 'oesophagus', 'crop', 'gizzard', 'intestine'], ['soil-engineers']),
    'soil-engineers': T('Soil engineers', 'By burrowing and eating, earthworms mix and aerate soil, let rain soak in and drag leaves underground where they rot. Charles Darwin spent decades studying them and called them some of the most important animals in history.',
      ['Darwin estimated that worms bring more than 10 tonnes of soil per acre to the surface each year.', 'Lumbricus terrestris burrows can be 2 m deep.'],
      ['intestine', 'body']),
    nerves: T('Nerves and kidneys', 'A small brain above the pharynx connects by a nerve ring to a ventral nerve cord with a cluster of neurons in every segment. Most segments also contain a pair of nephridia that filter wastes out of body fluid.',
      ['Giant nerve fibres let a worm snap back into its burrow very fast.', 'Worms sense light with cells in their skin.'],
      ['cerebral-ganglia', 'connective', 'nerve-cord', ...ids('nephridium', 3)]),
    reproduction: T('Hermaphrodites', 'Each worm has both male and female organs. Two worms line up head to tail and swap sperm. Later the clitellum secretes a mucus ring that slides off over the head, collecting eggs and stored sperm, and seals into a cocoon.',
      ['A cocoon holds a few eggs; often only one hatches.', 'The clitellum shows a worm is mature.'],
      ['clitellum', 'seminal-vesicle', 'ovary']),
  },
  rootTopics: ['segments', 'circulation', 'digestion', 'nerves', 'reproduction'],
};
