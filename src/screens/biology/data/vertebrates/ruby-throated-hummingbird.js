// Ruby-throated hummingbird (Archilochus colubris), adult male hovering. Centered near y = 1.
import { COL, ell, sph, seg, tube, inB, T } from './lib/kit.js';
import { birdInternals } from './lib/bodies.js';
import { birdFeathers, birdAirSacs, birdHollowBones, birdKeel, birdCropGizzard } from './lib/topics.js';

const P = -0.65;
const torso = { pos: [0, 0.98, -0.08], size: [0.4, 0.38, 0.8], rot: [P, 0, 0] };
const head = { pos: [0, 1.36, 0.3], size: [0.3, 0.29, 0.32] };
const GREEN = '#2e8b57', RUBY = '#d1103a', WING = '#8e9a94';
const r = { rot: [P, 0, 0] };

const outer = [
  ell('body', 'Emerald back', 'skin', torso.pos, torso.size, GREEN, r),
  ell('belly', 'Grey-white belly', 'skin', inB(torso, 0, -0.3, 0), [0.34, 0.26, 0.7], '#e3e6e1', r),
  ell('head', 'Green crown', 'skin', head.pos, head.size, '#2a7a4e'),
  ell('gorget', 'Ruby throat (gorget)', 'skin', [0, 1.22, 0.36], [0.24, 0.2, 0.14], RUBY, { emissive: '#3a0010' }),
  sph('eye', 'Eye', 'skin', [0.12, 1.4, 0.39], 0.055, COL.eye, { mirror: true }),
  sph('eye-spot', 'White spot behind the eye', 'skin', [0.13, 1.4, 0.33], 0.035, '#f2f2f2', { mirror: true }),
  seg('bill', 'Long, thin bill', 'skin', 'cylinder', [0, 1.36, 0.45], [0, 1.28, 1.0], 0.016, '#1b1b1b'),
  ell('wing', 'Wing (blur of the figure-8 stroke)', 'skin', [0.55, 1.16, -0.02], [0.78, 0.018, 0.2], WING, { rot: [0, -0.12, 0.18], mirror: true, opacity: 0.75 }),
  ell('tail', 'Forked tail', 'skin', inB(torso, 0, 0, -1.45), [0.26, 0.04, 0.42], '#24493a', r),
  seg('foot', 'Tiny tucked foot', 'skin', 'cylinder', [0.06, 0.74, 0.0], [0.06, 0.7, 0.06], 0.014, '#2b2b2b', { mirror: true }),
];

const I = birdInternals(torso, {
  head, neck: [[0, 1.17, 0.18], [0, 1.24, 0.24], [0, 1.3, 0.29]], neckVentral: [0, -0.5, 0.8], mouth: [0, 1.33, 0.45],
  brain: { pos: [0, 1.4, 0.27], size: [0.15, 0.13, 0.16] }, crop: [0.04, 1.18, 0.27],
  tail: [inB(torso, 0, 0.2, -1.12)], heartScale: 1.6, keelScale: 1.3,
});
const extra = [
  tube('tongue', 'Forked tongue (nectar trap)', 'digestive', [[0, 1.33, 0.4], [0, 1.31, 0.6], [0, 1.29, 0.85], [0, 1.27, 1.06]], 0.006, '#ff8fa3', 'food'),
  seg('humerus', 'Short humerus (swivel shoulder)', 'skeleton', 'cylinder', [0.14, 1.14, 0.0], [0.24, 1.16, 0.0], 0.014, COL.bone, { mirror: true }),
  seg('hand-bones', 'Long hand bones', 'skeleton', 'cylinder', [0.24, 1.16, 0.0], [0.62, 1.22, -0.03], 0.009, COL.bone, { mirror: true }),
  ell('fat', 'Fat stores (migration fuel)', 'other', inB(torso, 0, -0.45, -0.3), [0.26, 0.12, 0.36], COL.fat, { ...r, opacity: 0.6 }),
];
const ids = I.ids;

export default {
  id: 'ruby-throated-hummingbird', name: 'Ruby-throated hummingbird', latin: 'Archilochus colubris', group: 'birds',
  blurb: 'A 3-gram nectar feeder that hovers on wings beating about 50 times a second and crosses the Gulf of Mexico non-stop.',
  icon: '#d1103a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Wings and feathers', layers: ['skin'], topic: 'hovering' },
    { id: 'muscular', name: 'Flight muscles', layers: ['muscular'], topic: 'muscles' },
    { id: 'circulatory', name: 'Heart and metabolism', layers: ['circulatory'], topic: 'metabolism' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'digestive', name: 'Nectar digestion', layers: ['digestive'], topic: 'nectar' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'other', name: 'Fat and migration', layers: ['other'], topic: 'migration' },
  ],
  topics: {
    hovering: T('Hovering',
      'Hummingbirds can hover in place, fly backwards and even briefly upside down. Their wings swing forward and back in a flat figure-of-eight, and the wing flips over at the end of each stroke so it makes lift on both the forward and the back stroke, a bit like an insect.',
      ['A ruby-throat beats its wings about 50–55 times per second.', 'About three-quarters of the lift comes from the downstroke and a quarter from the upstroke.', 'Hummingbirds are the only birds that can sustain backward flight.'],
      ['wing', 'humerus', 'hand-bones', 'tail'], ['wing-joint', 'gorget']),
    'wing-joint': T('A swivelling shoulder',
      'A hummingbird wing is mostly "hand": the arm bones are very short and the hand bones long. A special ball-and-socket shoulder lets the whole stiff wing rotate almost 180 degrees, which is what allows it to turn over and keep making lift on the backstroke.',
      ['The wrist and elbow joints are nearly fixed, so the wing moves as one rigid blade.'],
      ['humerus', 'hand-bones', 'wing']),
    gorget: birdFeathers(['gorget', 'head', 'body'], [],
      ['The ruby throat contains no red pigment: tiny layered structures in the feather barbules reflect red light only at certain angles.', 'From the side the gorget can look black.']),
    muscles: T('Giant flight muscles',
      'The flight muscles make up about a quarter to a third of a hummingbird\'s body weight, and the upstroke muscle is unusually large, because the backstroke also produces lift. The muscle cells are packed with mitochondria and burn sugar at the highest rate measured in vertebrates.',
      ['Hummingbirds can fuel hovering almost entirely with sugar they ate minutes earlier.', 'Their keel is very deep for their size.'],
      [...ids.muscles, ...ids.keel], ['keel']),
    keel: birdKeel([...ids.muscles, ...ids.keel], []),
    metabolism: T('Living in the fast lane',
      'For its size, a hummingbird has one of the highest metabolic rates of any animal. Its heart is the largest relative to body size of any bird and can beat over 1,200 times a minute in flight, and it breathes around 250 times a minute even at rest.',
      ['A hummingbird must eat roughly its own weight in nectar each day.', 'A resting heart rate is still around 250 beats per minute.'],
      [...ids.heart, ...ids.vessels], ['torpor']),
    torpor: T('Torpor: night-time power saving',
      'Burning energy so fast means a hummingbird could starve overnight. On cold nights it enters torpor: its body temperature drops by up to about 20 °C and its heartbeat slows to around 50 beats per minute, cutting energy use dramatically until morning.',
      ['Waking from torpor takes about 20 minutes of shivering.', 'Torpor is like a mini hibernation, done every night when needed.'],
      ['heart-atria', 'heart-ventricles']),
    breathing: birdAirSacs([...ids.lungs, ...ids.airsacs, ...ids.airway], []),
    nectar: T('Drinking nectar',
      'The long bill reaches deep into tubular flowers, and the tongue does the drinking. Its forked tip has fringed edges that spread open in nectar and then curl shut, trapping the liquid, and the tongue flicks in and out about 15–20 times a second.',
      ['The tongue can stretch beyond the tip of the bill.', 'Hummingbirds also catch small insects and spiders for protein.', 'They pollinate many flowers, especially red tubular ones.'],
      ['tongue', 'bill', ...ids.digestive], ['crop-gut']),
    'crop-gut': birdCropGizzard(ids.digestive, [], ['Nectar sugar passes from gut to blood in minutes.']),
    skeleton: T('Skeleton', 'The skeleton is tiny and light, with short legs and feet used only for perching: hummingbirds cannot walk or hop.',
      ['Their legs are so small that they shuffle sideways on a perch.'],
      [...ids.skeleton, 'humerus', 'hand-bones'], ['hollow-bones']),
    'hollow-bones': birdHollowBones(['humerus', 'hand-bones', 'furcula'], []),
    migration: T('Crossing the Gulf of Mexico',
      'Before migrating, a ruby-throat feeds heavily and can nearly double its weight with fat. Many then fly non-stop across the Gulf of Mexico, about 800 km, in roughly 18–22 hours on the way to Central America for the winter.',
      ['Ruby-throats are the only hummingbirds that breed in eastern North America.', 'Fat is a far denser fuel than sugar, which is why it is stored for long flights.'],
      ['fat']),
  },
  rootTopics: ['hovering', 'muscles', 'metabolism', 'nectar', 'breathing', 'skeleton', 'migration'],
};
