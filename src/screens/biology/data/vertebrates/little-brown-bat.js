// Little brown bat (Myotis lucifugus), flying with wings spread. Centered at y = 1, wingspan ~2.3 units.
import { COL, ell, sph, seg, tube, T } from './lib/kit.js';
import { tetraInternals } from './lib/bodies.js';
import { mammalHeart4, mammalLungs, mammalTraits } from './lib/topics.js';

const FUR = '#7a5a3a', MEM = '#4b3a35', Y = 1.03;
const torso = { pos: [0, 1, 0.0], size: [0.2, 0.18, 0.42] };
const head = { pos: [0, 1.02, 0.28], size: [0.15, 0.14, 0.17] };
const sh = [0.08, Y, 0.1], el = [0.33, Y + 0.01, 0.2], wr = [0.62, Y + 0.01, 0.3];
const d3 = [1.15, Y, 0.22], d4 = [1.0, Y, -0.12], d5 = [0.72, Y, -0.3];
const hip = [0.07, 0.99, -0.15], foot = [0.26, 0.99, -0.34];
const bone = (id, name, a, b, r) => seg(id, name, 'skeleton', 'cylinder', a, b, r, COL.bone, { mirror: true });
const finger = (id, name, a, b, r) => seg(id, name, 'skin', 'capsule', a, b, r, '#3b2c27', { mirror: true });
// membrane panel: flat ellipse fitted to a quad (a,b,c,d) in the wing plane
const panel = (id, name, pts, scale = 1.06) => {
  const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const dx = (pts[1][0] - pts[0][0] + pts[2][0] - pts[3][0]) / 2, dz = (pts[1][2] - pts[0][2] + pts[2][2] - pts[3][2]) / 2;
  const w = Math.hypot(dx, dz) * scale;
  const ang = Math.atan2(-dz, dx);
  const ex = (pts[3][0] - pts[0][0] + pts[2][0] - pts[1][0]) / 2, ez = (pts[3][2] - pts[0][2] + pts[2][2] - pts[1][2]) / 2;
  const h = Math.hypot(ex, ez) * scale;
  return ell(id, name, 'skin', c, [w, 0.012, h], MEM, { rot: [0, ang, 0], mirror: true, opacity: 0.88 });
};

const outer = [
  ell('body', 'Furry body', 'skin', torso.pos, torso.size, FUR),
  ell('head', 'Head', 'skin', head.pos, head.size, FUR),
  ell('snout', 'Snout', 'skin', [0, 1.0, 0.37], [0.08, 0.07, 0.08], '#5b4330'),
  ell('ear', 'Ear', 'skin', [0.05, 1.12, 0.27], [0.03, 0.12, 0.06], '#3b2c27', { rot: [-0.2, 0, -0.3], mirror: true }),
  ell('tragus', 'Tragus (ear flap that guides echoes)', 'skin', [0.045, 1.09, 0.3], [0.012, 0.05, 0.02], '#5b4330', { rot: [-0.2, 0, -0.2], mirror: true }),
  sph('eye', 'Small eye', 'skin', [0.045, 1.05, 0.34], 0.022, '#111111', { mirror: true }),
  finger('arm', 'Forearm', el, wr, 0.016),
  finger('upper-arm', 'Upper arm', sh, el, 0.022),
  finger('finger3', 'Third finger (wing tip)', wr, d3, 0.007),
  finger('finger4', 'Fourth finger', wr, d4, 0.007),
  finger('finger5', 'Fifth finger', wr, d5, 0.007),
  finger('thumb', 'Clawed thumb', wr, [0.65, Y + 0.02, 0.36], 0.008),
  panel('propatagium', 'Front membrane (propatagium)', [[0.08, Y, 0.13], el, wr, [0.38, Y, 0.24]], 1.0),
  panel('plagiopatagium', 'Arm membrane (plagiopatagium)', [[0.08, Y, -0.12], [0.05, Y, 0.09], d5, el]),
  panel('chiro-a', 'Hand membrane (between fingers)', [wr, d3, d4, [0.8, Y, 0.06]]),
  panel('chiro-b', 'Hand membrane (between fingers 4 and 5)', [wr, d4, d5, [0.6, Y, -0.05]]),
  ell('uropatagium', 'Tail membrane (uropatagium)', 'skin', [0, 0.995, -0.32], [0.42, 0.01, 0.24], MEM, { opacity: 0.88 }),
  finger('leg', 'Hind leg', hip, foot, 0.012),
  seg('claws', 'Feet with claws (for hanging)', 'skin', 'cone', foot, [0.3, 0.99, -0.38], 0.012, '#2b1f1a', { mirror: true }),
];

const I = tetraInternals(torso, {
  head, brain: { pos: [0, 1.04, 0.26], size: [0.08, 0.07, 0.08] },
  neck: [[0, 1.02, 0.17], [0, 1.02, 0.2]], neckVentral: [0, -1, 0], neckR: 0.06,
  mouth: [0, 0.99, 0.37], tail: [[0, 1.0, -0.24], [0, 1.0, -0.4]], chambers: 4, diaphragm: true, ribs: 4, heartScale: 1.3,
});
const extra = [
  bone('humerus', 'Humerus', sh, el, 0.008),
  bone('radius', 'Radius (forearm)', el, wr, 0.006),
  bone('digit3', 'Finger bones (digit 3)', wr, d3, 0.004),
  bone('digit4', 'Finger bones (digit 4)', wr, d4, 0.004),
  bone('digit5', 'Finger bones (digit 5)', wr, d5, 0.004),
  bone('femur', 'Leg bones (rotated backwards)', hip, foot, 0.005),
  ell('larynx', 'Larynx (makes ultrasonic calls)', 'respiratory', [0, 0.99, 0.22], [0.04, 0.035, 0.04], '#9fc5e8'),
  ell('cochlea', 'Enlarged cochlea (inner ear)', 'nervous', [0.045, 1.02, 0.25], [0.03, 0.03, 0.03], '#ff9f1c', { mirror: true }),
  ell('flight-muscle', 'Chest flight muscles', 'muscular', [0.05, 0.96, 0.08], [0.08, 0.1, 0.16], COL.muscle, { mirror: true }),
  ell('brown-fat', 'Brown fat (rewarming after hibernation)', 'other', [0, 1.06, 0.06], [0.1, 0.03, 0.1], '#a0522d'),
];
const ids = I.ids;
const wingBones = ['humerus', 'radius', 'digit3', 'digit4', 'digit5'];
const membranes = ['propatagium', 'plagiopatagium', 'chiro-a', 'chiro-b', 'uropatagium'];

export default {
  id: 'little-brown-bat', name: 'Little brown bat', latin: 'Myotis lucifugus', group: 'mammals',
  blurb: 'A tiny North American bat, weighing less than 15 g, that hunts flying insects at night by echolocation.',
  icon: '#7a5a3a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Wings', layers: ['skin'], topic: 'flight' },
    { id: 'nervous', name: 'Echolocation', layers: ['nervous'], topic: 'echolocation' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'hand-wing' },
    { id: 'muscular', name: 'Flight muscles', layers: ['muscular'], topic: 'flight' },
    { id: 'circulatory', name: 'Heart and metabolism', layers: ['circulatory'], topic: 'heart' },
    { id: 'respiratory', name: 'Breathing and calls', layers: ['respiratory'], topic: 'lungs' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'other', name: 'Hibernation', layers: ['other'], topic: 'hibernation' },
  ],
  topics: {
    flight: T('The only flying mammals',
      'Bats are the only mammals capable of true, flapping flight. Their wing is a thin, stretchy double layer of skin (the patagium) spread between very long fingers, the arm, the body and the legs. Bats can change the wing\'s shape with every beat by bending their fingers, which makes them extremely agile fliers.',
      ['The wing membrane contains elastic fibres, tiny muscles and sensitive touch hairs that sense airflow.', 'Wing membranes heal quickly from small tears.', 'Little brown bats can catch insects in their wing or tail membrane and scoop them into the mouth.'],
      [...membranes, 'arm', 'upper-arm', 'finger3', 'finger4', 'finger5', 'flight-muscle'], ['hand-wing', 'mammal']),
    'hand-wing': T('A wing made from a hand',
      'A bat wing has the same bones as a human arm and hand: humerus, radius, wrist and five fingers. Fingers two to five are hugely elongated to support the membrane, while the short thumb stays free with a claw for climbing.',
      ['The order name Chiroptera means "hand-wing".', 'The hind legs are rotated so the knees point backwards, which helps bats hang upside down.'],
      [...wingBones, 'femur', 'thumb', ...ids.spine, ...ids.skull, ...ids.ribs], ['hanging']),
    hanging: T('Hanging upside down', 'Bats roost hanging by their feet. A tendon locking mechanism keeps the toes clenched without muscle effort, so a sleeping bat can hang for hours, and even dead bats may stay hanging.',
      ['To take off, a bat simply lets go and drops into flight.'],
      ['claws', 'leg', 'femur']),
    mammal: mammalTraits(['body', 'head'], [], ['Bats make up about one in five of all mammal species.', 'Females usually give birth to a single pup a year and feed it milk.']),
    echolocation: T('Seeing with sound',
      'Little brown bats find insects in the dark by echolocation. They shout rapid ultrasonic calls from the larynx, too high for humans to hear, and listen to the echoes. The timing of an echo tells the distance to an object, and changes in the echo reveal its size, shape and movement.',
      ['Their calls sweep down from roughly 80 to 40 kHz.', 'When closing in on prey the bat speeds up its calls into a "feeding buzz" of up to about 200 calls per second.', 'Bats are not blind: they have small but working eyes.'],
      ['larynx', 'cochlea', 'ear', 'tragus', 'brain'], ['ears'], 'vert-echolocation'),
    ears: T('Ears tuned to echoes', 'Large, mobile ears and the pointed tragus funnel echoes into an enlarged cochlea. A tiny muscle in the middle ear briefly dampens hearing during each loud call, so the bat is not deafened by its own voice and can hear the faint echo.',
      ['A bat\'s call can be louder than a smoke alarm, but it is too high-pitched for us to hear.'],
      ['ear', 'tragus', 'cochlea']),
    heart: mammalHeart4([...ids.heart, ...ids.vessels], ['hibernation'],
      ['In flight a little brown bat\'s heart can beat over 1,000 times a minute.']),
    lungs: mammalLungs([...ids.lungs, ...ids.airway, ...ids.diaphragm, 'larynx'], [],
      ['Bats time their calls with their wingbeats and breaths, so calling costs almost no extra energy in flight.']),
    digestion: T('An insect diet', 'Little brown bats eat midges, mosquitoes, moths and other flying insects, and can eat a large fraction of their body weight in a night. Their digestive system is short and fast, so food passes through in under an hour, keeping the bat light.',
      ['Insect-eating bats save farmers huge sums by eating crop pests.'],
      ids.digestive),
    hibernation: T('Hibernation and white-nose syndrome', 'In winter there are no insects, so little brown bats hibernate in caves and mines. Their body temperature falls to near that of the cave and the heart slows to just a few beats per minute, while brown fat is used to rewarm during brief arousals.',
      ['Since 2006, a fungal disease called white-nose syndrome has killed millions of hibernating bats in North America, and the little brown bat is among the worst affected.', 'One wild little brown bat was recorded living 34 years.'],
      ['brown-fat', ...ids.heart]),
  },
  rootTopics: ['flight', 'echolocation', 'heart', 'lungs', 'digestion', 'hibernation'],
};
