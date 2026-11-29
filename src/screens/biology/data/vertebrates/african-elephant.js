// African bush elephant (Loxodonta africana), standing. Stands on y = 0, ~2 units tall.
import { COL, ell, sph, cyl, tube, limb, boneIds, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalLungs, mammalTraits } from './lib/topics.js';

const SKIN = '#8a8580', EAR = '#7d7873', IVORY = '#f3ead2';
const torso = { pos: [0, 1.2, -0.12], size: [0.9, 0.95, 1.3] };
const head = { pos: [0, 1.52, 0.6], size: [0.55, 0.62, 0.5] };
const front = [[0.27, 1.0, 0.3], [0.27, 0.52, 0.32], [0.27, 0.1, 0.33]];
const hind = [[0.27, 1.05, -0.52], [0.27, 0.52, -0.5], [0.27, 0.1, -0.48]];
const trunkUp = [[0, 1.42, 0.82], [0, 1.22, 0.97], [0, 0.95, 1.02]];
const trunkLow = [[0, 0.95, 1.02], [0, 0.65, 1.0], [0, 0.4, 0.96], [0, 0.26, 1.03]];

const outer = [
  ell('body', 'Thick wrinkled skin', 'skin', torso.pos, torso.size, SKIN),
  ell('head', 'Head', 'skin', head.pos, head.size, SKIN),
  ell('ear', 'Huge ear (radiator)', 'skin', [0.4, 1.48, 0.4], [0.06, 0.78, 0.58], EAR, { rot: [0, 0.35, 0.05], mirror: true }),
  sph('eye', 'Eye', 'skin', [0.25, 1.56, 0.78], 0.04, '#2a1a0a', { mirror: true }),
  tube('trunk', 'Trunk (nose and upper lip)', 'skin', trunkUp, 0.1, SKIN),
  tube('trunk-tip', 'Trunk tip with two "fingers"', 'skin', trunkLow, 0.06, SKIN),
  tube('tusk', 'Tusk (giant incisor)', 'skin', [[0.12, 1.3, 0.8], [0.15, 1.08, 0.95], [0.13, 0.98, 1.1]], 0.035, IVORY, null, { mirror: true }),
  ...limb('front-leg', 'Pillar-like front leg', front, 0.15, SKIN, { radii: [0.16, 0.14], boneNames: ['Humerus', 'Radius and ulna'] }),
  ...limb('hind-leg', 'Pillar-like hind leg', hind, 0.15, SKIN, { radii: [0.17, 0.14], boneNames: ['Femur', 'Tibia and fibula'] }),
  cyl('foot', 'Round foot', 'skin', [0.27, 0.07, 0.34], 0.16, 0.14, '#6f6a66', { mirror: true }),
  cyl('hind-foot', 'Hind foot', 'skin', [0.27, 0.07, -0.47], 0.15, 0.14, '#6f6a66', { mirror: true }),
  tube('tail', 'Tail with hair tuft', 'skin', [[0, 1.42, -0.76], [0, 1.15, -0.84], [0, 0.85, -0.82]], 0.025, SKIN),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.63, 0.55], size: [0.24, 0.18, 0.22] },
  neck: [[0, 1.42, 0.44], [0, 1.48, 0.52]], neckVentral: [0, -1, 0.2], neckR: 0.3,
  mouth: [0, 1.3, 0.78], airway: [0, 1.4, 0.8], tail: [[0, 1.4, -0.76], [0, 1.2, -0.83]], chambers: 4, diaphragm: true,
  heartScale: 0.9,
});
const extra = [
  tube('trunk-muscle', 'Trunk muscles (tens of thousands of bundles)', 'muscular', trunkUp.concat(trunkLow.slice(1)), 0.05, COL.muscle),
  tube('nasal-passage', 'Nasal passages through the trunk', 'respiratory', [[0, 1.45, 0.7], ...trunkUp, ...trunkLow.slice(1)], 0.02, COL.trachea, 'air'),
  tube('ear-vessels', 'Ear blood vessels (cooling)', 'circulatory', [[0.36, 1.6, 0.55], [0.42, 1.7, 0.4], [0.44, 1.5, 0.25], [0.43, 1.25, 0.3]], 0.015, COL.vein, 'venous', { mirror: true }),
  ell('molar', 'Huge grinding molar', 'skeleton', [0.1, 1.3, 0.68], [0.08, 0.1, 0.18], IVORY, { mirror: true }),
  ell('skull-sinus', 'Honeycomb air spaces in the skull', 'skeleton', [0, 1.72, 0.66], [0.38, 0.18, 0.3], '#e5dcc8', { opacity: 0.7 }),
  ell('foot-pad', 'Fatty foot cushion', 'other', [0.27, 0.06, 0.36], [0.22, 0.06, 0.24], COL.fat, { mirror: true }),
  ell('temporal-gland', 'Temporal gland', 'other', [0.28, 1.5, 0.66], [0.04, 0.08, 0.06], '#5c4033', { mirror: true }),
];
const ids = I.ids;
const legBones = [...boneIds('front-leg', 3), ...boneIds('hind-leg', 3)];

export default {
  id: 'african-elephant', name: 'African elephant', latin: 'Loxodonta africana', group: 'mammals',
  blurb: 'The largest living land animal, weighing up to about 6–7 tonnes, with a boneless, all-purpose trunk.',
  icon: '#8a8580',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Skin, ears and tusks', layers: ['skin', 'other'], topic: 'size' },
    { id: 'muscular', name: 'Trunk muscles', layers: ['muscular'], topic: 'trunk' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'lungs' },
    { id: 'circulatory', name: 'Heart and cooling', layers: ['circulatory'], topic: 'heart' },
    { id: 'skeleton', name: 'Skeleton and teeth', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'nervous', name: 'Brain and senses', layers: ['nervous'], topic: 'brain' },
  ],
  topics: {
    size: mammalTraits(['body', 'head', 'ear', 'tail'], ['ears', 'tusks', 'infrasound'],
      ['African bush elephants are the largest land animals: bulls can stand about 3–4 m tall at the shoulder.', 'A pregnancy lasts about 22 months, the longest of any mammal.']),
    trunk: T('The trunk',
      'The trunk is the elephant\'s nose fused with its upper lip. It has no bones at all: it is a muscular hydrostat, like a tongue or an octopus arm, made of tens of thousands of interwoven muscle bundles. It can uproot trees, pick up a single peanut, smell, breathe, drink and trumpet.',
      ['African elephants have two finger-like tips on the trunk; Asian elephants have one.', 'A trunk can suck up several litres of water at once and squirt it into the mouth.', 'An elephant can lift objects weighing hundreds of kilograms with its trunk.'],
      ['trunk', 'trunk-tip', 'trunk-muscle', 'nasal-passage'], ['hydrostat', 'snorkel']),
    hydrostat: T('A muscular hydrostat', 'Because muscle tissue keeps the same volume, squeezing the trunk in one direction makes it longer in another. Muscles running lengthwise, around and across the trunk work against each other to bend, stretch, twist and stiffen it with no skeleton at all.',
      ['The trunk\'s skin is folded so it can stretch.', 'Baby elephants take months to learn to control their trunks.'],
      ['trunk-muscle', 'trunk']),
    snorkel: T('Snorkel and smell', 'Elephants breathe mainly through the trunk and can use it as a snorkel while swimming. Their sense of smell is excellent: African elephants have the largest known number of smell-receptor genes of any animal studied.',
      ['They can smell water from kilometres away.', 'Elephants have around 2,000 smell-receptor genes, roughly five times as many as humans.'],
      ['nasal-passage', 'trachea', ...ids.lungs]),
    ears: T('Ears as radiators', 'Huge ears lined with a dense web of blood vessels help a big animal lose heat. Flapping cools the blood flowing through the ear, and the cooled blood returns to the body.',
      ['African elephant ears are shaped a little like the African continent.', 'Ear flapping can cool the blood by several degrees.'],
      ['ear', 'ear-vessels']),
    tusks: T('Tusks', 'Tusks are enormously enlarged upper incisor teeth made of ivory (dentine) that keep growing throughout life. Elephants use them to dig, strip bark, move things and fight.',
      ['Hunting for ivory has driven poaching; some populations now have more tuskless elephants.', 'Like people are left- or right-handed, elephants favour one tusk.'],
      ['tusk']),
    infrasound: T('Talking through the ground', 'Elephants rumble at frequencies too low for humans to hear (infrasound). These rumbles travel several kilometres through air and also through the ground, where other elephants may pick up the vibrations with sensitive feet and trunk tips.',
      ['A fatty cushion in each foot spreads the weight and may help transmit vibrations.'],
      ['foot', 'foot-pad', 'hind-foot']),
    lungs: mammalLungs([...ids.lungs, ...ids.airway, ...ids.diaphragm, 'nasal-passage'], [],
      ['Unusually, an elephant\'s lungs are attached to the chest wall by connective tissue, with no fluid-filled space around them.']),
    heart: mammalHeart4([...ids.heart, ...ids.vessels, 'ear-vessels'], ['ears'],
      ['An elephant\'s heart weighs around 12–21 kg and beats only about 30 times a minute.']),
    skeleton: T('A skeleton for carrying weight', 'Elephant legs are straight pillars with the bones stacked vertically, which supports the weight with little muscle effort. The skull is huge but lightened by honeycomb air spaces.',
      ['Elephants walk on tiptoe: the heel rests on a thick fatty pad.', 'Elephants cannot jump.'],
      [...ids.spine, ...ids.skull, ...ids.ribs, ...ids.pelvis, ...legBones, 'skull-sinus', 'molar'], ['molars']),
    molars: T('Six sets of molars', 'Elephants grind tough plants with huge, ridged molars. Instead of being replaced from below, new molars move forward along the jaw like a conveyor belt; each elephant has six sets in its life.',
      ['When the last set wears out in old age, an elephant can no longer chew properly.', 'A single molar can weigh several kilograms.'],
      ['molar']),
    digestion: T('Digesting plants', 'Elephants eat grasses, leaves, bark and fruit for up to 16–18 hours a day. Unlike cows, they ferment plant material at the end of the gut (hindgut fermentation), and they digest less than half of what they eat.',
      ['An adult may eat well over 100 kg of food a day.', 'Elephant dung spreads seeds over long distances.'],
      ids.digestive),
    brain: T('A big, social brain', 'The elephant brain weighs about 5 kg, the largest of any land animal. Elephants live in close family herds led by an old female, the matriarch, whose memory of water holes and dangers helps the herd survive.',
      ['Elephants can recognise themselves in a mirror.', 'They show interest in the bones of dead elephants.'],
      [...ids.brain, 'temporal-gland', 'spinal-cord']),
  },
  rootTopics: ['size', 'trunk', 'lungs', 'heart', 'skeleton', 'digestion', 'brain'],
};
