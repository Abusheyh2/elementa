// Bald eagle (Haliaeetus leucocephalus) — soaring pose, wings spread. Body centered at y = 1.
import { COL, ell, box, sph, seg, cone, tube, T } from './lib/kit.js';
import { birdInternals } from './lib/bodies.js';
import { birdFeathers, birdAirSacs, birdHollowBones, birdKeel, birdHeart, birdCropGizzard } from './lib/topics.js';

const BROWN = '#4a3222', WHITE = '#f4f1ea', YELLOW = '#f2b705', DARK = '#3a2618';
const torso = { pos: [0, 1, 0.02], size: [0.34, 0.3, 0.64] };
const head = { pos: [0, 1.07, 0.44], size: [0.19, 0.19, 0.25] };

const fingers = [];
const fa = [-0.42, -0.2, 0.02, 0.22, 0.42];
fa.forEach((a, i) => {
  const Lf = 0.3 - Math.abs(a) * 0.12;
  const base = [1.0, 1.07, 0.06 - i * 0.03];
  fingers.push(ell(`primary${i + 1}`, 'Primary feather ("finger")', 'skin',
    [base[0] + Math.cos(a) * Lf / 2, base[1], base[2] - Math.sin(a) * Lf / 2], [Lf, 0.014, 0.065], DARK,
    { rot: [0, a, 0], mirror: true }));
});
const fingerIds = fa.map((_, i) => `primary${i + 1}`);

const outer = [
  ell('body', 'Body plumage', 'skin', torso.pos, torso.size, BROWN),
  ell('neck', 'White neck feathers', 'skin', [0, 1.04, 0.3], [0.22, 0.22, 0.22], WHITE),
  ell('head', 'White head', 'skin', head.pos, head.size, WHITE),
  ell('brow', 'Brow ridge', 'skin', [0.055, 1.12, 0.49], [0.05, 0.03, 0.08], WHITE, { mirror: true }),
  sph('eye', 'Eye', 'skin', [0.075, 1.095, 0.495], 0.036, '#f5e6a3', { mirror: true }),
  sph('pupil', 'Pupil', 'skin', [0.088, 1.095, 0.505], 0.016, COL.eye, { mirror: true }),
  box('cere', 'Cere', 'skin', [0, 1.09, 0.555], [0.07, 0.04, 0.05], '#e8c547'),
  seg('beak', 'Hooked beak', 'skin', 'cone', [0, 1.07, 0.55], [0, 1.05, 0.66], 0.046, YELLOW),
  seg('beak-hook', 'Beak hook (tears prey)', 'skin', 'cone', [0, 1.06, 0.645], [0, 1.0, 0.668], 0.018, YELLOW),
  // wings: inner arm, outer hand, slotted primaries
  ell('wing-inner', 'Inner wing (secondaries)', 'skin', [0.42, 1.05, 0.04], [0.6, 0.05, 0.38], BROWN, { mirror: true }),
  ell('wing-outer', 'Outer wing (hand)', 'skin', [0.84, 1.065, 0.05], [0.42, 0.045, 0.3], DARK, { mirror: true }),
  ell('coverts', 'Wing coverts', 'skin', [0.38, 1.075, 0.1], [0.5, 0.04, 0.2], '#5b3d29', { mirror: true }),
  ...fingers,
  ell('tail', 'White tail fan', 'skin', [0, 1.0, -0.5], [0.3, 0.035, 0.34], WHITE),
  // legs tucked back under the tail
  seg('thigh', 'Feathered leg ("trousers")', 'skin', 'capsule', [0.08, 0.93, -0.05], [0.08, 0.9, -0.2], 0.04, BROWN, { mirror: true }),
  seg('tarsus', 'Leg (tarsus)', 'skin', 'capsule', [0.08, 0.9, -0.2], [0.07, 0.9, -0.3], 0.018, YELLOW, { mirror: true }),
  seg('talon', 'Talon', 'skin', 'cone', [0.07, 0.9, -0.31], [0.07, 0.86, -0.36], 0.012, '#222', { mirror: true }),
];

const I = birdInternals(torso, {
  head, neck: [[0, 1.05, 0.26], [0, 1.06, 0.34], [0, 1.07, 0.4]], mouth: [0, 1.05, 0.54],
  brain: { pos: [0, 1.1, 0.41], size: [0.1, 0.08, 0.1] }, crop: [0.03, 0.97, 0.31],
  tail: [[0, 1.0, -0.42]], heartScale: 1.05,
});

const bones = [
  seg('humerus', 'Humerus (hollow, air-filled)', 'skeleton', 'cylinder', [0.13, 1.05, 0.15], [0.43, 1.05, 0.18], 0.014, COL.bone, { mirror: true }),
  seg('ulna', 'Radius and ulna', 'skeleton', 'cylinder', [0.43, 1.05, 0.18], [0.74, 1.06, 0.16], 0.011, COL.bone, { mirror: true }),
  seg('hand', 'Carpometacarpus (fused hand)', 'skeleton', 'cylinder', [0.74, 1.06, 0.16], [1.0, 1.07, 0.1], 0.009, COL.bone, { mirror: true }),
  seg('femur', 'Leg bones', 'skeleton', 'cylinder', [0.08, 0.93, -0.05], [0.07, 0.9, -0.3], 0.008, COL.bone, { mirror: true }),
];
const nerves = [
  ell('eyeball', 'Eyeball (huge, tubular)', 'nervous', [0.06, 1.095, 0.48], [0.065, 0.065, 0.06], '#fff2cc', { mirror: true }),
  sph('fovea', 'Two foveae (sharpest-vision pits)', 'nervous', [0.085, 1.095, 0.48], 0.015, '#ff9f1c', { mirror: true }),
  seg('optic-nerve', 'Optic nerve', 'nervous', 'cylinder', [0.05, 1.095, 0.46], [0.02, 1.1, 0.42], 0.007, COL.nerve, { mirror: true }),
];
const vessels = [
  tube('wing-artery', 'Brachial artery (to flight muscles and wing)', 'circulatory', [[0.03, 1.0, 0.22], [0.12, 1.02, 0.18], [0.42, 1.045, 0.15], [0.75, 1.055, 0.13]], 0.009, COL.artery, 'arterial'),
  tube('wing-artery-L', 'Brachial artery (left)', 'circulatory', [[-0.03, 1.0, 0.22], [-0.12, 1.02, 0.18], [-0.42, 1.045, 0.15], [-0.75, 1.055, 0.13]], 0.009, COL.artery, 'arterial'),
];

const ids = I.ids;
export default {
  id: 'bald-eagle', name: 'Bald eagle', latin: 'Haliaeetus leucocephalus', group: 'birds',
  blurb: 'North America\'s big fish-eating eagle, with a white head, yellow hooked beak and a wingspan of up to 2.3 m.',
  icon: '#f2b705',
  model: { parts: [...outer, ...I.parts, ...bones, ...nerves, ...vessels] },
  systems: [
    { id: 'outer', name: 'Feathers and wings', layers: ['skin'], topic: 'flight' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Flight muscles', layers: ['muscular'], topic: 'keel' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Digestion', layers: ['digestive'], topic: 'digestion' },
    { id: 'nervous', name: 'Eyes and brain', layers: ['nervous'], topic: 'vision' },
    { id: 'urinary', name: 'Kidneys', layers: ['urinary'], topic: 'kidneys' },
  ],
  topics: {
    flight: T('Soaring flight',
      'Bald eagles spend hours soaring on rising warm air (thermals) and updrafts with hardly a wingbeat. Their long, broad wings give lots of lift at low speed, and the separated primary feathers at each wingtip act like slotted "fingers" that reduce drag and stop the wingtip from stalling.',
      ['Wingspan: about 1.8–2.3 m; females are larger than males.', 'A bald eagle has roughly 7,000 feathers.', 'Gliding uses far less energy than flapping, so eagles hunt from the air for hours.'],
      ['wing-inner', 'wing-outer', 'coverts', ...fingerIds, 'tail'], ['feathers', 'keel', 'wingtips']),
    wingtips: T('Slotted wingtips',
      'At the wingtip the outer primary feathers spread apart, leaving gaps between them. Each separated feather works like a small wing of its own, which weakens the swirling wingtip vortex and lets the eagle fly slowly and steeply without stalling.',
      ['Aircraft designers copied this idea with upturned winglets.', 'Eagles, vultures and storks all have slotted wingtips; fast falcons have pointed ones.'],
      fingerIds),
    feathers: birdFeathers(['body', 'wing-inner', 'wing-outer', 'coverts', 'tail', 'head', 'neck', ...fingerIds], [],
      ['A bald eagle\'s feathers weigh about twice as much as its skeleton.', 'The white head and tail appear only at about 4–5 years of age.']),
    keel: birdKeel([...ids.muscles, ...ids.keel], []),
    skeleton: T('Light, strong skeleton',
      'The eagle\'s skeleton is built for flight: many bones are fused for rigidity, and the big wing bones are hollow. The whole skeleton of a bald eagle weighs only around 250–300 grams.',
      ['The fused hand bones support the primary feathers.', 'The deep keel anchors the flight muscles.'],
      [...ids.skeleton, 'humerus', 'ulna', 'hand', 'femur'], ['hollow-bones', 'keel']),
    'hollow-bones': birdHollowBones(['humerus', 'ulna', 'hand', 'furcula', 'synsacrum'], [],
      ['In eagles, air sacs extend into the humerus, so the upper arm bone is literally full of air.']),
    breathing: birdAirSacs([...ids.lungs, ...ids.airsacs, ...ids.airway], [],
      ['One-way airflow helps eagles climb to high altitude while soaring.']),
    heart: birdHeart([...ids.heart, ...ids.vessels, 'wing-artery', 'wing-artery-L'], []),
    digestion: birdCropGizzard([...ids.digestive], ['crop', 'pellets'],
      ['Bald eagles mostly eat fish, which they snatch from the water surface with their talons.']),
    crop: T('Crop: a food pantry',
      'After a big meal an eagle stores food in its crop, a stretchy pouch at the base of the neck, which can bulge visibly. It lets the bird gorge when food is available and digest it slowly later.',
      ['An eagle can eat about a kilogram at once and then go days without feeding.', 'Owls, by contrast, have no crop.'],
      ids.crop),
    pellets: T('Pellets (castings)',
      'Bones, scales and fur that cannot be digested are compacted in the gizzard into a pellet. The eagle coughs it up (casts it) a few hours after eating.',
      ['Raptors\' stomach acid is very strong and can dissolve much of the bone they swallow.'],
      ids.gizzard),
    vision: T('Eagle eyes',
      'An eagle\'s eyes are huge — about as large as a human\'s in a head far smaller — and its vision is roughly 4–5 times sharper than ours. Each eye has two foveae: a deep central one for looking sideways and a second one for looking forward with both eyes, so it can track prey far away and judge distance on the strike.',
      ['Eagles can likely spot a rabbit-sized animal from more than 3 km away.', 'Their fovea packs around 1 million cones per mm², about five times a human\'s.', 'Eagles also see ultraviolet light.'],
      ['eye', 'eyeball', 'fovea', 'optic-nerve', 'brain'], ['fovea', 'brow']),
    fovea: T('Two foveae per eye',
      'The fovea is a pit in the retina where light-detecting cones are packed most densely. Eagles have a deep, funnel-shaped central fovea that may even magnify the image slightly, plus a shallower temporal fovea aimed forward for binocular vision.',
      ['Humans have just one fovea per eye.', 'The central fovea looks out at about 45° to the side, so eagles often turn their head sideways to inspect distant objects.'],
      ['fovea', 'eyeball']),
    brow: T('Brow ridge',
      'The bony ridge over the eye gives the eagle its "fierce" look but is practical: it shades the eye from glare and protects it when tearing into prey or crashing through branches. A see-through third eyelid (nictitating membrane) also sweeps across to clean and protect the eye.',
      ['The third eyelid moves sideways across the eye, not up and down.'],
      ['brow', 'eye']),
    kidneys: T('Kidneys and uric acid',
      'Bird kidneys sit in hollows of the fused pelvis. They turn nitrogen waste into uric acid, a white paste that needs very little water to excrete, which keeps the bird light and saves water.',
      ['Bird droppings combine dark faeces with white uric acid.'],
      ids.kidneys),
  },
  rootTopics: ['flight', 'vision', 'breathing', 'skeleton', 'heart', 'digestion', 'kidneys'],
};
