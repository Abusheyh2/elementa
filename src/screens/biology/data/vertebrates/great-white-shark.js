// Great white shark (Carcharodon carcharias). Horizontal, centered at y = 1, ~2 units long (faces +z).
import { COL, ell, box, sph, seg, fin, T } from './lib/kit.js';
import { fishInternals } from './lib/bodies.js';
import { fishGills, fishHeart } from './lib/topics.js';

const GREY = '#6e7b85', WHITE = '#eef0f0';
const body = { pos: [0, 1, 0.05], size: [0.42, 0.48, 1.5] };
const surfX = (z, y = 1) => 0.21 * Math.sqrt(Math.max(0, 1 - ((z - 0.05) / 0.75) ** 2 - ((y - 1) / 0.24) ** 2));

const slits = [0.5, 0.455, 0.41, 0.365, 0.32].map((z, i) =>
  box(`gill-slit${i + 1}`, 'Gill slit', 'skin', [surfX(z, 0.97) + 0.004, 0.97, z], [0.012, 0.17 - i * 0.008, 0.012], '#3c4248', { mirror: true, rot: [0.15, 0, 0] }));
const slitIds = slits.map((s) => s.id);
const amp = [[0.06, 0.95, 0.92], [0.1, 1.0, 0.86], [0.05, 1.06, 0.93], [0.12, 0.96, 0.8]].map((p, i) =>
  sph(`ampullae${i + 1}`, 'Ampullae of Lorenzini (electric sensors)', 'nervous', p, 0.026, '#ffd43b', { mirror: true }));
const ampIds = amp.map((a) => a.id);

const outer = [
  ell('body', 'Grey back', 'skin', body.pos, body.size, GREY),
  ell('belly', 'White belly (countershading)', 'skin', [0, 0.93, 0.08], [0.4, 0.34, 1.36], WHITE),
  ell('snout', 'Conical snout', 'skin', [0, 1.02, 0.75], [0.3, 0.3, 0.45], GREY),
  sph('eye', 'Eye', 'skin', [0.125, 1.1, 0.72], 0.04, '#0d0d0d', { mirror: true }),
  ell('mouth', 'Mouth', 'skin', [0, 0.9, 0.7], [0.22, 0.05, 0.16], '#5a2a32'),
  box('teeth', 'Serrated triangular teeth', 'skin', [0, 0.915, 0.775], [0.18, 0.035, 0.02], '#ffffff'),
  ...slits,
  fin('dorsal-fin', 'First dorsal fin', 'skin', [0, 1.18, 0.14], [0, 1.58, -0.06], 0.3, 0.04, GREY),
  fin('pectoral-fin', 'Pectoral fin', 'skin', [0.16, 0.9, 0.36], [0.64, 0.7, 0.12], 0.24, 0.035, GREY, { mirror: true }),
  fin('pelvic-fin', 'Pelvic fin', 'skin', [0.08, 0.84, -0.4], [0.2, 0.76, -0.55], 0.1, 0.025, GREY, { mirror: true }),
  fin('dorsal-fin2', 'Second dorsal fin', 'skin', [0, 1.1, -0.6], [0, 1.2, -0.69], 0.06, 0.02, GREY),
  fin('anal-fin', 'Anal fin', 'skin', [0, 0.9, -0.62], [0, 0.82, -0.7], 0.06, 0.02, GREY),
  ell('peduncle', 'Tail stalk with keel', 'skin', [0, 1.0, -0.78], [0.14, 0.16, 0.36], GREY),
  fin('caudal-upper', 'Tail fin (upper lobe)', 'skin', [0, 1.02, -0.9], [0, 1.42, -1.1], 0.15, 0.03, GREY),
  fin('caudal-lower', 'Tail fin (lower lobe)', 'skin', [0, 0.98, -0.9], [0, 0.66, -1.04], 0.14, 0.03, GREY),
];

const I = fishInternals(body, {
  shark: true, gill: { x: 0.12, y: 0.97, z0: 0.32, z1: 0.5, h: 0.22 }, gillCount: 5,
  head: { pos: [0, 1.03, 0.68], size: [0.26, 0.24, 0.34] }, brain: { pos: [0, 1.07, 0.64], size: [0.07, 0.05, 0.13] },
  tail: [[0, 1.02, -0.86], [0, 1.2, -1.0]], mouth: [0, 0.92, 0.74], spineStart: [0, 1.07, 0.56],
});
const extra = [
  ...amp,
  ell('olfactory', 'Olfactory bulb (smell)', 'nervous', [0.05, 1.04, 0.8], [0.05, 0.04, 0.07], '#f7a8c0', { mirror: true }),
  ell('red-muscle', 'Warm red swimming muscle', 'muscular', [0.11, 1.03, -0.15], [0.07, 0.12, 0.7], '#9b2335', { mirror: true }),
  ell('white-muscle', 'White swimming muscle', 'muscular', [0.12, 1.0, 0.1], [0.08, 0.26, 0.9], '#e9b3a6', { mirror: true }),
  seg('jaw', 'Jaw cartilage (loosely attached)', 'skeleton', 'cylinder', [-0.1, 0.92, 0.68], [0.1, 0.92, 0.68], 0.02, COL.cartilage),
  seg('pectoral-cartilage', 'Fin cartilage', 'skeleton', 'cylinder', [0.12, 0.92, 0.33], [0.5, 0.76, 0.18], 0.012, COL.cartilage, { mirror: true }),
];
const ids = I.ids;

export default {
  id: 'great-white-shark', name: 'Great white shark', latin: 'Carcharodon carcharias', group: 'fish',
  blurb: 'The largest predatory fish, up to about 6 m long, with a skeleton of cartilage and senses that can detect the electricity of a heartbeat.',
  icon: '#6e7b85',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Skin, fins and teeth', layers: ['skin'], topic: 'skin' },
    { id: 'nervous', name: 'Senses', layers: ['nervous'], topic: 'senses' },
    { id: 'respiratory', name: 'Gills', layers: ['respiratory'], topic: 'gills' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'digestive', name: 'Liver and digestion', layers: ['digestive'], topic: 'liver' },
    { id: 'skeleton', name: 'Cartilage skeleton', layers: ['skeleton'], topic: 'skeleton' },
    { id: 'muscular', name: 'Warm muscles', layers: ['muscular'], topic: 'warm' },
  ],
  topics: {
    skin: T('Skin of tiny teeth',
      'Shark skin feels like sandpaper because it is covered in thousands of dermal denticles: tiny tooth-like scales made of dentine and enamel. Their grooved shape channels water along the body, reducing drag, and the grey back and white belly (countershading) make the shark hard to see from above or below.',
      ['Denticles and teeth share the same origin; shark teeth are enlarged denticles.', 'Swimsuits and ship coatings have copied denticle shapes to reduce drag.'],
      ['body', 'belly', 'snout', 'dorsal-fin', 'caudal-upper', 'caudal-lower'], ['denticles', 'teeth', 'fins'], 'vert-dermal-denticles'),
    denticles: T('Dermal denticles',
      'Each denticle has a flat base in the skin and a ridged crown that points toward the tail. The ridges break up small swirls of water near the skin, so the shark slips through the water more efficiently and quietly.',
      ['Rubbing a shark from tail to head feels very rough; from head to tail it feels smooth.', 'Denticles also make it hard for barnacles and algae to attach.'],
      ['body', 'belly'], [], 'vert-dermal-denticles'),
    teeth: T('Conveyor-belt teeth',
      'A great white has about 300 serrated, triangular teeth arranged in several rows. Only the front rows are used; behind them new teeth are constantly growing and move forward like a conveyor belt to replace any that break or fall out.',
      ['A shark may go through thousands of teeth in its lifetime.', 'The jaws are only loosely attached to the skull, so they can be thrust forward when biting.'],
      ['teeth', 'mouth', 'jaw']),
    fins: T('Fins and tail',
      'The tall first dorsal fin and the paired pectoral fins keep the shark stable and let it steer, while the crescent-shaped tail drives it forward. A great white\'s tail lobes are almost equal in size and the tail stalk has a keel, a design shared with fast swimmers such as tuna.',
      ['Great whites can burst to around 40 km/h when attacking.', 'Sharks cannot swim backwards.'],
      ['dorsal-fin', 'dorsal-fin2', 'pectoral-fin', 'pelvic-fin', 'anal-fin', 'caudal-upper', 'caudal-lower', 'peduncle']),
    senses: T('A sensory super-predator',
      'Great whites hunt with a chain of senses: smell and the lateral line detect prey from far away, then vision takes over closer in, and in the final moments electroreceptors guide the bite. The brain is small but the parts handling smell are large.',
      ['Sharks can smell tiny traces of blood and fish oil carried by currents.', 'Great whites often lift their heads out of the water to look around (spy-hopping).'],
      [...ampIds, 'olfactory', 'brain', 'eye', ...ids.lateral], ['electroreception', 'lateral-line', 'smell']),
    electroreception: T('Ampullae of Lorenzini',
      'The dark pores on a shark\'s snout lead to jelly-filled canals ending in sensory cells. These ampullae of Lorenzini detect the faint electric fields produced by the muscles and heartbeat of prey, even when it is hidden in sand.',
      ['They can sense fields of a few billionths of a volt per centimetre.', 'Sharks may also use them to sense Earth\'s magnetic field for navigation.', 'The jelly in the canals is one of the most proton-conductive natural materials known.'],
      ampIds, [], 'vert-ampullae'),
    'lateral-line': T('Lateral line',
      'A line of pressure-sensing canals runs along each side of the shark\'s body and over its head. It picks up the vibrations of struggling or injured fish from a distance.',
      ['Low-frequency splashes are especially attractive to sharks.'],
      ids.lateral),
    smell: T('Sense of smell',
      'Water flows through the nostrils under the snout over folded sensory tissue, sending signals to large olfactory bulbs. Smell lets a shark follow an odour trail upstream toward food.',
      ['Each nostril samples a different side, helping the shark steer toward the stronger smell.'],
      ['olfactory', 'snout']),
    gills: fishGills([...ids.gills, ...slitIds], [],
      ['Sharks have five to seven separate gill slits; a great white has five on each side.', 'Great whites must keep swimming so water is forced over their gills (ram ventilation).']),
    heart: fishHeart([...ids.heart, ...ids.vessels], [],
      ['In sharks the outflow chamber is the conus arteriosus, which has valves to stop backflow.']),
    liver: T('Giant oily liver',
      'Sharks have no swim bladder. Instead, a huge liver filled with low-density oil (rich in squalene) gives them lift. In a great white the liver can make up about a quarter of the body weight, and it also stores energy for long journeys.',
      ['Oil is lighter than water, so the liver acts as a float.', 'Sharks also get lift from their pectoral fins and tail as they swim, which is another reason they keep moving.'],
      ['liver'], ['spiral-valve']),
    'spiral-valve': T('Spiral valve intestine',
      'Instead of a long coiled intestine, sharks have a short intestine with a corkscrew-shaped fold inside, the spiral valve. Food spirals slowly through it, giving a large surface for absorption in a short space.',
      ['After a big meal a great white may not need to feed again for weeks.'],
      ['spiral-valve', 'stomach', 'intestine']),
    skeleton: T('Cartilage skeleton',
      'Sharks belong to the cartilaginous fishes: their skeleton is made of flexible, lightweight cartilage strengthened with mineral deposits, not bone. This makes them lighter and more flexible than a bony skeleton would.',
      ['Sharks have no ribs to speak of, so a large shark out of water can be crushed by its own weight.', 'Shark vertebrae have growth bands that scientists count to estimate age; great whites can live 70 years or more.'],
      [...ids.skeleton, 'jaw', 'pectoral-cartilage']),
    warm: T('Warm-bodied shark',
      'Unlike most fish, great whites keep their swimming muscles, stomach, brain and eyes warmer than the surrounding sea. A network of blood vessels (a rete mirabile) passes heat from blood leaving the muscles to cold blood arriving from the gills.',
      ['Their stomach can be over 10 °C warmer than the water.', 'Warm muscles contract faster, giving more speed and endurance in cold water.'],
      ['red-muscle', 'white-muscle']),
  },
  rootTopics: ['skin', 'senses', 'gills', 'heart', 'liver', 'skeleton', 'warm'],
};
