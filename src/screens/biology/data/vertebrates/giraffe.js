// Giraffe (Giraffa camelopardalis), standing. Stands on y = 0, ~2 units tall.
import { COL, ell, sph, seg, cyl, box, tube, limb, boneIds, inB, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalLungs, mammalTraits } from './lib/topics.js';

const COAT = '#e3b26a', PATCH = '#8a4b22';
const torso = { pos: [0, 1.0, -0.06], size: [0.3, 0.36, 0.62], rot: [-0.22, 0, 0] };
const head = { pos: [0, 1.82, 0.5], size: [0.12, 0.14, 0.26] };
const front = [[0.09, 0.98, 0.18], [0.09, 0.5, 0.2], [0.09, 0.06, 0.2]];
const hind = [[0.09, 0.95, -0.3], [0.09, 0.48, -0.38], [0.09, 0.06, -0.33]];
const neckPts = [[0, 1.12, 0.2], [0, 1.32, 0.27], [0, 1.52, 0.34], [0, 1.72, 0.42]];
const patches = [[0.15, 1.05, 0.05], [0.14, 0.98, -0.18], [0.14, 1.12, -0.05], [0.12, 0.92, 0.1], [0.06, 1.38, 0.31], [0.055, 1.6, 0.39]].map((p, i) =>
  ell(`patch${i + 1}`, 'Coat patch', 'skin', p, [0.03, 0.09, 0.1], PATCH, { mirror: true }));

const outer = [
  ell('body', 'Patterned coat', 'skin', torso.pos, torso.size, COAT, { rot: torso.rot }),
  ...patches,
  tube('neck', 'Long neck', 'skin', neckPts, 0.07, COAT),
  box('mane', 'Short mane', 'skin', [0, 1.5, 0.27], [0.02, 0.06, 0.62], PATCH, { rot: [-1.2, 0, 0] }),
  ell('head', 'Head', 'skin', head.pos, head.size, COAT, { rot: [0.35, 0, 0] }),
  ell('muzzle', 'Muzzle', 'skin', [0, 1.76, 0.62], [0.09, 0.09, 0.12], '#c8955a'),
  cyl('ossicone', 'Ossicone (skin-covered horn)', 'skin', [0.035, 1.93, 0.44], 0.013, 0.1, COAT, { mirror: true }),
  sph('ossicone-tip', 'Hair tuft on ossicone', 'skin', [0.035, 1.985, 0.44], 0.03, '#2b1b10', { mirror: true }),
  ell('ear', 'Ear', 'skin', [0.08, 1.88, 0.42], [0.08, 0.03, 0.04], COAT, { mirror: true }),
  sph('eye', 'Large eye', 'skin', [0.055, 1.86, 0.5], 0.03, '#1a120c', { mirror: true }),
  ...limb('front-leg', 'Long front leg', front, 0.045, COAT, { radii: [0.05, 0.035], boneNames: ['Upper front-leg bones', 'Long cannon bone'] }),
  ...limb('hind-leg', 'Long hind leg', hind, 0.045, COAT, { radii: [0.055, 0.035], boneNames: ['Femur and tibia', 'Long cannon bone'] }),
  cyl('hoof', 'Hoof (two toes)', 'skin', [0.09, 0.03, 0.21], 0.04, 0.06, '#3a2a1e', { mirror: true }),
  cyl('hind-hoof', 'Hind hoof', 'skin', [0.09, 0.03, -0.33], 0.04, 0.06, '#3a2a1e', { mirror: true }),
  tube('tail', 'Tail with tuft', 'skin', [[0, 1.0, -0.38], [0, 0.85, -0.42], [0, 0.66, -0.41]], 0.012, COAT),
  tube('tongue-out', 'Dark, grasping tongue', 'skin', [[0, 1.73, 0.66], [0, 1.72, 0.72], [0.02, 1.76, 0.77]], 0.012, '#3b2e4a'),
];

const I = tetraInternals(torso, {
  head: { pos: head.pos, size: head.size }, skullRot: [0.35, 0, 0],
  brain: { pos: [0, 1.85, 0.46], size: [0.07, 0.06, 0.09] },
  neck: neckPts, neckVentral: [0, -0.35, 0.94], neckR: 0.07,
  mouth: [0, 1.74, 0.64], tail: [[0, 1.0, -0.36], [0, 0.9, -0.4]], chambers: 4, diaphragm: true, heartScale: 1.25,
});
const extra = [
  tube('jugular', 'Jugular vein (with valves)', 'circulatory', [[0, 1.8, 0.5], [0.025, 1.7, 0.45], [0.025, 1.5, 0.37], [0.025, 1.3, 0.3], [0.02, 1.14, 0.24], inB(torso, 0.1, -0.1, 0.6)], 0.012, COL.vein, 'venous'),
  ell('rete', 'Rete mirabile (blood-flow buffer)', 'circulatory', [0, 1.8, 0.47], [0.05, 0.04, 0.06], '#ff6b6b'),
  ell('rumen', 'Rumen (fermenting stomach)', 'digestive', inB(torso, -0.25, -0.05, -0.15), [0.14, 0.2, 0.2], '#c9a46a', { rot: torso.rot }),
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => seg(`neck-vertebra${i + 1}`, 'Neck vertebra (one of only 7)', 'skeleton', 'cylinder',
    [0, 1.13 + i * 0.09, 0.2 + i * 0.033], [0, 1.2 + i * 0.09, 0.225 + i * 0.033], 0.03, COL.bone)),
  ell('leg-skin', 'Tight leg skin (natural compression sock)', 'other', [0.09, 0.3, 0.2], [0.08, 0.5, 0.08], '#d6a35e', { mirror: true, opacity: 0.4 }),
];
const vertIds = [1, 2, 3, 4, 5, 6, 7].map((i) => `neck-vertebra${i}`);
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'giraffe', name: 'Giraffe', latin: 'Giraffa camelopardalis', group: 'mammals',
  blurb: 'The tallest living animal, up to about 5.5 m, whose heart must pump blood two metres uphill to its brain.',
  icon: '#e3b26a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Coat and body', layers: ['skin', 'other'], topic: 'height' },
    { id: 'circulatory', name: 'Heart and blood pressure', layers: ['circulatory'], topic: 'blood-pressure' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'neck' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'lungs' },
    { id: 'digestive', name: 'Ruminant digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'nervous', name: 'Brain and senses', layers: ['nervous'], topic: 'senses' },
  ],
  topics: {
    height: mammalTraits(['body', 'neck', 'head', ...patches.map((p) => p.id)], ['coat', 'neck'],
      ['Males can reach about 5.5 m tall; their legs alone are taller than most people.', 'Giraffes are now usually split into several species by scientists.']),
    coat: T('Patterned coat', 'Each giraffe\'s patch pattern is unique, like a fingerprint. The dark patches have a network of blood vessels and sweat glands beneath them and may act as heat-releasing "windows".',
      ['Calves inherit patch shape from their mothers.', 'The ossicones are bony knobs covered in skin and hair, not true horns.'],
      [...patches.map((p) => p.id), 'body', 'ossicone', 'ossicone-tip']),
    neck: T('Seven long vertebrae',
      'Despite a neck up to about 2 m long, a giraffe has only seven neck vertebrae, the same number as a mouse or a human. Each vertebra is simply very long, up to about 25 cm.',
      ['Males fight by swinging their necks and clubbing each other with their heads ("necking").', 'The long neck lets giraffes browse leaves other animals cannot reach.'],
      [...vertIds, 'neck', 'spine'], ['skeleton']),
    skeleton: T('Skeleton', 'Long legs and neck put the head high above the ground. The leg bones below the knee (cannon bones) are especially long.',
      ['A giraffe has to splay its front legs or bend them to drink.', 'Giraffes can gallop at up to about 50–60 km/h over short distances.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones, ...vertIds]),
    'blood-pressure': T('Blood pressure at the top',
      'To push blood about two metres up the neck to the brain, a giraffe\'s heart produces roughly twice the blood pressure of a human\'s, among the highest of any animal. The left ventricle has a very thick muscular wall to generate this pressure.',
      ['A giraffe heart weighs around 11 kg and is about 60 cm long.', 'Typical blood pressure is around 200–300 mmHg at the heart.'],
      [...ids.heart, ...ids.vessels, 'jugular'], ['head-down', 'legs-pressure']),
    'head-down': T('Bending down to drink', 'When a giraffe lowers its head to drink, blood would rush to the brain. Valves in the jugular vein stop blood flowing backward, and a net of tiny vessels at the base of the brain (the rete mirabile) helps to smooth out pressure changes.',
      ['When it lifts its head again, the brain is protected from a sudden drop in pressure.'],
      ['jugular', 'rete', 'carotid']),
    'legs-pressure': T('Natural compression socks', 'With such high pressure, blood would pool in the long legs and leak into the tissues. Very tight, thick skin and fascia around the lower legs act like the compression stockings worn by pilots and astronauts.',
      ['Thick-walled leg arteries also resist the pressure.'],
      ['leg-skin', 'front-leg2', 'hind-leg2']),
    lungs: mammalLungs([...ids.lungs, ...ids.airway, ...ids.diaphragm], [],
      ['The long trachea adds a lot of "dead space", so giraffes take slow, deep breaths.']),
    digestion: T('Ruminant digestion', 'Giraffes are ruminants like cows: they have a four-chambered stomach. Leaves are fermented by microbes in the first chamber, the rumen, then regurgitated and chewed again as cud before passing on.',
      ['Giraffes eat mostly acacia leaves, stripping them from thorny branches.', 'They can eat around 30 kg of leaves a day.'],
      [...ids.digestive, 'rumen', 'tongue-out'], ['tongue']),
    tongue: T('A 45 cm tongue', 'The prehensile tongue, around 45–50 cm long, wraps around branches to strip off leaves. Its dark colour may protect it from sunburn, and thick saliva coats any swallowed thorns.',
      ['Tough lips and mouth lining help it eat thorny acacia.'],
      ['tongue-out']),
    senses: T('A lookout with sharp eyes', 'From their height, giraffes spot predators such as lions far away, and other animals often watch giraffes as an early warning system.',
      ['Giraffes sleep only a few hours a day, often in short naps.'],
      [...ids.brain, 'eye', 'spinal-cord']),
  },
  rootTopics: ['height', 'blood-pressure', 'skeleton', 'lungs', 'digestion', 'senses'],
};
