// Barn owl (Tyto alba), perched upright. Stands on y = 0, ~2 units tall.
import { COL, ell, sph, seg, inB, T } from './lib/kit.js';
import { birdInternals } from './lib/bodies.js';
import { birdAirSacs, birdHollowBones, birdKeel, birdHeart, birdCropGizzard } from './lib/topics.js';

const P = -1.2; // body long axis mostly vertical, leaning forward
const torso = { pos: [0, 0.98, -0.02], size: [0.72, 0.62, 1.15], rot: [P, 0, 0] };
const head = { pos: [0, 1.7, 0.1], size: [0.62, 0.56, 0.5] };
const GOLD = '#d9a75a', WHITE = '#f5efe3', GREY = '#a7a3a0';

const outer = [
  ell('body', 'Golden-buff back', 'skin', torso.pos, torso.size, GOLD, { rot: [P, 0, 0] }),
  ell('breast', 'White speckled breast', 'skin', inB(torso, 0, -0.25, 0.05), [0.64, 0.5, 1.05], WHITE, { rot: [P, 0, 0] }),
  ell('head', 'Head', 'skin', head.pos, head.size, GOLD),
  ell('ruff', 'Facial ruff (rim of stiff feathers)', 'skin', [0.13, 1.69, 0.3], [0.34, 0.5, 0.1], '#c79a5b', { rot: [0, 0, -0.35], mirror: true }),
  ell('facial-disc', 'Heart-shaped facial disc', 'skin', [0.12, 1.69, 0.34], [0.29, 0.44, 0.07], WHITE, { rot: [0, 0, -0.35], mirror: true }),
  ell('disc-point', 'Facial disc (chin)', 'skin', [0, 1.5, 0.33], [0.16, 0.14, 0.07], WHITE),
  ell('ridge', 'Feathered ridge between the eyes', 'skin', [0, 1.72, 0.38], [0.05, 0.2, 0.05], '#e6c79a'),
  sph('eye', 'Dark forward-facing eye', 'skin', [0.1, 1.71, 0.37], 0.08, '#120c08', { mirror: true }),
  seg('beak', 'Small hooked beak', 'skin', 'cone', [0, 1.63, 0.38], [0, 1.55, 0.4], 0.03, '#e8d6c0'),
  ell('wing', 'Folded wing', 'skin', [0.31, 0.96, -0.08], [0.12, 0.95, 0.4], GOLD, { rot: [0.3, 0, 0], mirror: true }),
  ell('wing-grey', 'Grey wing feathers', 'skin', [0.33, 1.05, -0.07], [0.08, 0.5, 0.3], GREY, { rot: [0.3, 0, 0], mirror: true }),
  ell('tail', 'Short tail', 'skin', [0, 0.42, -0.32], [0.28, 0.07, 0.3], GOLD, { rot: [0.6, 0, 0] }),
  seg('leg', 'Long white-feathered leg', 'skin', 'capsule', [0.12, 0.64, 0.03], [0.12, 0.08, 0.12], 0.055, WHITE, { mirror: true }),
  seg('toe-front', 'Toes', 'skin', 'cylinder', [0.12, 0.05, 0.12], [0.14, 0.02, 0.28], 0.018, '#8f8a80', { mirror: true }),
  seg('toe-rev', 'Reversible outer toe', 'skin', 'cylinder', [0.12, 0.05, 0.12], [0.22, 0.02, 0.0], 0.018, '#8f8a80', { mirror: true }),
  seg('talon', 'Talon', 'skin', 'cone', [0.14, 0.03, 0.28], [0.14, 0.0, 0.33], 0.014, '#1f1f1f', { mirror: true }),
];

const I = birdInternals(torso, {
  head, neck: [[0, 1.42, 0.08], [0, 1.5, 0.09], [0, 1.58, 0.1]], neckVentral: [0, -0.3, 1], mouth: [0, 1.6, 0.36],
  brain: { pos: [0, 1.76, 0.06], size: [0.22, 0.18, 0.22] }, crop: null, tail: [[0, 0.46, -0.24]], gizzardScale: 0.9,
});
const extra = [
  ell('eyeball', 'Tubular eyeball (fixed in the socket)', 'nervous', [0.1, 1.71, 0.3], [0.13, 0.13, 0.15], '#f3e9d2', { mirror: true }),
  sph('ear-high', 'Ear opening (higher, aims upward)', 'nervous', [0.22, 1.76, 0.22], 0.05, '#ff9f1c'),
  sph('ear-low', 'Ear opening (lower, aims downward)', 'nervous', [-0.22, 1.63, 0.22], 0.05, '#ff9f1c'),
  seg('auditory-nerve', 'Auditory nerve', 'nervous', 'cylinder', [0.2, 1.74, 0.18], [0.06, 1.74, 0.08], 0.012, COL.nerve, { mirror: true }),
  ell('neck-vertebrae', 'Flexible neck (14 vertebrae)', 'skeleton', [0, 1.5, 0.06], [0.08, 0.26, 0.08], COL.bone),
  seg('wing-bones', 'Wing bones (hollow)', 'skeleton', 'cylinder', [0.3, 1.35, 0.0], [0.32, 0.6, -0.15], 0.014, COL.bone, { mirror: true }),
  seg('leg-bones', 'Leg bones', 'skeleton', 'cylinder', [0.12, 0.55, 0.05], [0.12, 0.06, 0.12], 0.012, COL.bone, { mirror: true }),
  ell('pellet', 'Pellet forming in the gizzard', 'digestive', inB(torso, -0.15, -0.28, -0.18), [0.08, 0.08, 0.13], '#6b6259', { rot: [P, 0, 0] }),
];
const ids = I.ids;

export default {
  id: 'barn-owl', name: 'Barn owl', latin: 'Tyto alba', group: 'birds',
  blurb: 'A pale, heart-faced night hunter that can find a mouse in total darkness by sound alone.',
  icon: '#d9a75a',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Silent feathers', layers: ['skin'], topic: 'silent-flight' },
    { id: 'nervous', name: 'Hearing and sight', layers: ['nervous'], topic: 'hearing' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Flight muscles', layers: ['muscular'], topic: 'keel' },
    { id: 'respiratory', name: 'Breathing', layers: ['respiratory'], topic: 'breathing' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Digestion and pellets', layers: ['digestive'], topic: 'digestion' },
  ],
  topics: {
    hearing: T('Hunting by ear',
      'Barn owls have some of the most sensitive hearing measured in any animal. In experiments they caught mice in complete darkness, guided only by rustling sounds. The heart-shaped face collects sound like a satellite dish, and the brain compares tiny differences in timing and loudness between the two ears to pinpoint prey.',
      ['They can locate a sound to within about 1–2 degrees.', 'Their brain detects time differences between the ears of a few millionths of a second.', 'They can hunt mice hidden under snow or leaf litter.'],
      ['ear-high', 'ear-low', 'auditory-nerve', 'brain', 'facial-disc', 'ruff'], ['facial-disc', 'asymmetric-ears']),
    'facial-disc': T('The facial disc',
      'The pale heart-shaped face is made of stiff, densely packed feathers arranged in two dish-shaped troughs. Like a parabolic microphone, it funnels sound toward the ear openings hidden behind its rim, and the owl can change its shape slightly with facial muscles.',
      ['Removing the ruff feathers makes a barn owl much worse at locating sounds.', 'The disc also gives the barn owl its nickname, "ghost owl".'],
      ['facial-disc', 'ruff', 'disc-point']),
    'asymmetric-ears': T('Lopsided ears',
      'A barn owl\'s two ear openings are at different heights and point in different directions: one is aimed slightly upward and the other slightly downward. A sound from above is therefore a little louder in one ear, so loudness tells the owl the height of its prey while timing tells it left from right.',
      ['Combining the two cues gives the owl a precise 2D "sound map" in its brain.', 'Asymmetric ears evolved several times in different owl groups.'],
      ['ear-high', 'ear-low', 'auditory-nerve']),
    'silent-flight': T('Silent flight',
      'Owls fly almost without a sound, so prey cannot hear them coming and they can keep listening while they fly. Their wings are large for their body weight, so they glide slowly, and their feathers have three noise-cutting features: a comb of stiff serrations on the leading edge, a soft fringe on the trailing edge, and a velvety surface.',
      ['The comb breaks up the swirling air that makes a "whoosh" sound.', 'Engineers have copied owl feather serrations to make quieter fan blades and wind turbines.', 'The trade-off: owl feathers are not very waterproof, so barn owls struggle to hunt in rain.'],
      ['wing', 'wing-grey', 'tail', 'body'], ['feathers']),
    feathers: T('Velvet-soft feathers',
      'Each feather is built of barbs and hooked barbules like other birds\' feathers, but owl feathers have long, hair-like extensions on top that make the surface velvety. This soft surface muffles the rubbing of feathers against each other.',
      ['Barn owl feathers lack much of the waterproof oil other birds have.'],
      ['wing', 'body'], [], 'vert-feather'),
    vision: T('Eyes for the dark',
      'Owl eyes are tube-shaped rather than round and are fixed in their sockets, so an owl must turn its whole head to look around. The retina is packed with light-sensitive rods for seeing in dim light, and both eyes face forward for good depth perception.',
      ['Owls can turn their heads about 270 degrees, thanks to 14 neck vertebrae (humans have 7).', 'Special blood vessel reservoirs keep the brain supplied while the neck is twisted.'],
      ['eyeball', 'eye', 'neck-vertebrae'], []),
    skeleton: T('Skeleton', 'The barn owl has long legs for reaching into grass, light hollow wing bones and a long, very flexible neck.',
      ['The outer toe can swing backward, giving two toes forward and two back for a strong grip.'],
      [...ids.skeleton, 'wing-bones', 'leg-bones', 'neck-vertebrae'], ['hollow-bones', 'keel', 'vision']),
    'hollow-bones': birdHollowBones(['wing-bones', 'furcula', 'synsacrum'], []),
    keel: birdKeel([...ids.muscles, ...ids.keel], []),
    breathing: birdAirSacs([...ids.lungs, ...ids.airsacs, ...ids.airway], []),
    heart: birdHeart([...ids.heart, ...ids.vessels], []),
    digestion: birdCropGizzard([...ids.digestive, 'pellet'], ['pellets'],
      ['Owls have no crop, so prey goes straight to the stomach.', 'A barn owl may eat several thousand rodents in its lifetime.']),
    pellets: T('Owl pellets',
      'Barn owls usually swallow small prey whole. Their stomach acid is weaker than that of hawks, so bones, teeth and fur stay mostly intact and are packed into a pellet in the gizzard, which the owl coughs up about 10 hours later.',
      ['Scientists study pellets to find out which small mammals live in an area.', 'A single pellet can contain the skulls of several voles or mice.'],
      ['pellet', 'gizzard', 'proventriculus']),
  },
  rootTopics: ['hearing', 'silent-flight', 'vision', 'skeleton', 'breathing', 'heart', 'digestion'],
};
