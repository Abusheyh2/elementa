// Ringed caecilian (Siphonops annulatus), a limbless burrowing amphibian lying in an S-curve on the ground.
// Stands on y = 0, ~2 units long. Organs are tubes that follow the body path.
import { COL, ell, sph, tor, tube, pathTools, T } from './lib/kit.js';
import { amphSkin, amphHeart3 } from './lib/topics.js';

const BLUE = '#3d4f6e', RING = '#e8eef5';
const Y = 0.075;
const PATH = [];
for (let i = 0; i <= 24; i++) {
  const z = 0.95 - (i / 24) * 1.9;
  PATH.push([0.22 * Math.sin((i / 24) * Math.PI * 2.2), Y, z]);
}
const { at, dir, section } = pathTools(PATH);
const R = 0.075;

const rings = [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92].map((f, i) => {
  const d = dir(f);
  return tor(`annulus${i + 1}`, 'Skin ring (annulus)', 'skin', at(f), R * 1.02, 0.012, RING, { rot: [0, Math.atan2(d[0], d[2]), 0] });
});
const ringIds = rings.map((r) => r.id);
const head = at(0.02);
const hd = dir(0.02);
const hrot = { rot: [0, Math.atan2(hd[0], hd[2]), 0] };

const outer = [
  tube('body', 'Smooth, slimy skin', 'skin', section(0.03, 0.985, 26), R, BLUE),
  ...rings,
  ell('head', 'Bony, bullet-shaped head', 'skin', head, [0.15, 0.13, 0.2], BLUE, hrot),
  ell('snout', 'Snout (overhangs the mouth)', 'skin', [head[0], Y + 0.005, head[2] + 0.1], [0.11, 0.09, 0.08], '#4a5d80'),
  sph('eye', 'Tiny eye under the skin', 'skin', [head[0] + 0.05, Y + 0.04, head[2] + 0.05], 0.018, '#202633', { mirror: true }),
  sph('tentacle', 'Sensory tentacle', 'skin', [head[0] + 0.045, Y + 0.0, head[2] + 0.11], 0.016, '#f5d76e', { mirror: true }),
];

const hc = at(0.2);
// heart is off the midline here (the body curves), so build the chambers explicitly instead of mirroring
const H = {
  ids: ['heart-atrium-R', 'heart-atrium-L', 'heart-ventricle'],
  parts: [
    ell('heart-atrium-R', 'Right atrium', 'circulatory', [hc[0] + 0.018, hc[1] + 0.02, hc[2] + 0.01], [0.03, 0.03, 0.035], '#d9534f'),
    ell('heart-atrium-L', 'Left atrium', 'circulatory', [hc[0] - 0.018, hc[1] + 0.02, hc[2] + 0.01], [0.03, 0.03, 0.035], '#d9534f'),
    ell('heart-ventricle', 'Ventricle (single)', 'circulatory', [hc[0], hc[1] - 0.01, hc[2] - 0.01], [0.05, 0.045, 0.06], COL.heart),
  ],
};
const internal = [
  ell('skull', 'Heavily built skull (a digging ram)', 'skeleton', head, [0.12, 0.1, 0.17], COL.bone, hrot),
  tube('spine', 'Backbone with ribs (up to 200+ vertebrae)', 'skeleton', section(0.06, 0.98, 26, 0.03), 0.018, COL.bone),
  ...H.parts,
  tube('aorta', 'Aorta', 'circulatory', section(0.2, 0.8, 16, 0.02), 0.01, COL.artery, 'arterial'),
  tube('vena-cava', 'Vena cava', 'circulatory', section(0.8, 0.21, 16, -0.015), 0.01, COL.vein, 'venous'),
  tube('trachea', 'Trachea', 'respiratory', section(0.04, 0.2, 6, -0.01), 0.012, COL.trachea, 'air'),
  tube('lung', 'Long right lung (left lung tiny)', 'respiratory', section(0.2, 0.55, 10, 0.01), 0.03, COL.lung, 'air', { opacity: 0.8 }),
  tube('esophagus', 'Esophagus', 'digestive', section(0.03, 0.32, 8, -0.025), 0.016, COL.stomach, 'food'),
  tube('liver', 'Long liver', 'digestive', section(0.28, 0.5, 8, -0.02), 0.026, COL.liver),
  tube('stomach', 'Stomach', 'digestive', section(0.32, 0.45, 5, -0.03), 0.028, COL.stomach, 'food'),
  tube('intestine', 'Intestine', 'digestive', section(0.45, 0.93, 12, -0.025), 0.02, COL.gut, 'food'),
  tube('kidney', 'Long kidneys', 'urinary', section(0.55, 0.9, 8, 0.035), 0.014, COL.kidney),
  ell('brain', 'Brain', 'nervous', [head[0], Y + 0.02, head[2]], [0.05, 0.04, 0.08], COL.brain, hrot),
  tube('spinal-cord', 'Spinal cord', 'nervous', section(0.03, 0.95, 26, 0.04), 0.008, COL.cord, 'neural'),
  ell('tooth-glands', 'Glands at the base of the teeth', 'digestive', [head[0], Y - 0.03, head[2] + 0.06], [0.08, 0.025, 0.05], COL.venom),
  ell('skin-glands', 'Skin glands', 'other', at(0.5), [0.16, 0.16, 0.2], '#ffd43b', { opacity: 0.35 }),
  tube('mothers-skin', 'Lipid-rich outer skin layer (food for the young)', 'reproductive', section(0.1, 0.9, 20, 0.0), R * 1.04, '#f3e3c3', null, { opacity: 0.3 }),
  ell('oviduct', 'Oviduct and eggs', 'reproductive', at(0.75), [0.07, 0.06, 0.16], '#f5f0e0'),
];

export default {
  id: 'ringed-caecilian', name: 'Ringed caecilian', latin: 'Siphonops annulatus', group: 'amphibians',
  blurb: 'A legless, worm-like South American amphibian that burrows in soil and feeds its babies on its own skin.',
  icon: '#3d4f6e',
  model: { parts: [...outer, ...internal] },
  systems: [
    { id: 'outer', name: 'Burrowing body', layers: ['skin', 'other'], topic: 'burrowing' },
    { id: 'reproductive', name: 'Skin-feeding young', layers: ['reproductive'], topic: 'parenting' },
    { id: 'nervous', name: 'Senses', layers: ['nervous'], topic: 'senses' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Feeding', layers: ['digestive'], topic: 'feeding' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
  ],
  topics: {
    burrowing: T('Not a worm, not a snake',
      'Caecilians are amphibians, like frogs and salamanders, but they have no legs and live mostly underground. Their skin is folded into rings (annuli), which makes them look like earthworms, and they push through soil using their hard, pointed head like a battering ram.',
      ['There are about 200 species of caecilians, found in tropical regions.', 'Some caecilians live in water; most burrow in soil.'],
      ['body', 'head', 'snout', ...ringIds], ['skin', 'skeleton']),
    skin: amphSkin(['body', 'skin-glands', ...ringIds], [],
      ['Caecilian skin glands produce mucus and toxins that may protect them from predators underground.']),
    skeleton: T('Skeleton', 'The skull is compact and strongly built from fused bones to withstand burrowing. The very long backbone has ribs on almost every vertebra, and there are no traces of limbs or limb girdles.',
      ['Caecilians move by pushing the backbone forward inside the skin, a little like a piston in a tube.'],
      ['skull', 'spine']),
    senses: T('Tentacles and tiny eyes', 'Underground, eyes are of little use: a caecilian\'s small eyes lie under skin or even bone and probably only sense light and dark. Instead, caecilians have a unique pair of sensory tentacles between the eyes and nostrils that carry smells to the nose.',
      ['The tentacle is found in no other animal group.', 'The genus name Siphonops refers to its tube-like snout features.'],
      ['tentacle', 'eye', 'brain', 'spinal-cord']),
    parenting: T('Babies that eat their mother\'s skin',
      'Ringed caecilian mothers guard their young, and the babies feed by peeling off and eating their mother\'s outer layer of skin, which becomes thick and rich in fat for this purpose. They use special baby teeth to scrape it off. Mothers have also been found to feed their young a milk-like fluid from the cloaca.',
      ['The mother\'s skin regrows in a few days and can be eaten again.', 'Caecilian "milk feeding" was reported in 2024, the first known case in an egg-laying amphibian.'],
      ['mothers-skin', 'oviduct']),
    breathing: T('Breathing', 'Most caecilians breathe with lungs and through the skin. As in snakes, the right lung is long and the left one is tiny, an adaptation to a slender body.',
      ['One caecilian species, Atretochoana eiselti, has no lungs at all.'],
      ['lung', 'trachea', 'body'], ['skin']),
    heart: amphHeart3([...H.ids, 'aorta', 'vena-cava'], []),
    feeding: T('Underground hunter', 'Caecilians eat earthworms, termites and other soil animals, gripping them with backward-curving teeth. Glands at the base of the teeth in this species may produce venom, which would make caecilians among the very few venomous amphibians.',
      ['Some caecilians twist their whole body to tear off pieces of prey, like crocodiles do.'],
      ['esophagus', 'stomach', 'intestine', 'liver', 'tooth-glands']),
  },
  rootTopics: ['burrowing', 'parenting', 'senses', 'breathing', 'heart', 'feeding'],
};
