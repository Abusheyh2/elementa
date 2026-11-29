// Humpback anglerfish (Melanocetus johnsonii), adult female. Horizontal, centered at y = 1, ~2 units long.
import { COL, ell, sph, seg, tube, fin, T } from './lib/kit.js';
import { fishInternals } from './lib/bodies.js';
import { fishGills, fishHeart, fishLateralLine } from './lib/topics.js';

const BLACK = '#1d1a1f', FIN = '#2a262c';
const body = { pos: [0, 1, -0.05], size: [0.8, 0.9, 1.0] };
const teeth = [];
const tooth = (id, name, a, b) => teeth.push(seg(id, name, 'skin', 'cone', a, b, 0.022, '#f2f0e6', { mirror: true }));
// upper jaw teeth point down/back, lower jaw teeth point up/back
[[0.08, 0.6], [0.2, 0.55], [0.3, 0.45]].forEach(([x, z], i) => tooth(`tooth-up${i + 1}`, 'Fang (upper jaw)', [x, 1.1, z], [x * 0.9, 0.98, z - 0.06]));
[[0.1, 0.66], [0.22, 0.6], [0.32, 0.5]].forEach(([x, z], i) => tooth(`tooth-low${i + 1}`, 'Fang (lower jaw)', [x, 0.72, z], [x * 0.9, 0.88, z - 0.06]));
const toothIds = teeth.map((t) => t.id);

const outer = [
  ell('body', 'Soft black body', 'skin', body.pos, body.size, BLACK),
  ell('head-hump', 'Humped head', 'skin', [0, 1.12, 0.12], [0.76, 0.78, 0.8], BLACK),
  ell('mouth', 'Huge mouth', 'skin', [0, 0.92, 0.5], [0.66, 0.36, 0.22], '#3b0f1a'),
  ell('lower-jaw', 'Protruding lower jaw', 'skin', [0, 0.74, 0.44], [0.74, 0.26, 0.42], BLACK),
  ...teeth,
  sph('eye', 'Small eye', 'skin', [0.26, 1.2, 0.42], 0.05, '#4a4d55', { mirror: true }),
  tube('illicium', 'Illicium (fishing rod, a modified fin spine)', 'skin', [[0, 1.48, 0.25], [0, 1.72, 0.36], [0, 1.78, 0.58], [0, 1.66, 0.76]], 0.016, '#2f2b33'),
  sph('esca', 'Esca (glowing lure)', 'skin', [0, 1.6, 0.8], 0.14, '#bff9ff', { emissive: '#4ff0ff' }),
  fin('pectoral-fin', 'Pectoral fin', 'skin', [0.36, 0.95, -0.15], [0.5, 0.92, -0.32], 0.16, 0.02, FIN, { mirror: true }),
  fin('dorsal-fin', 'Soft dorsal fin', 'skin', [0, 1.36, -0.32], [0, 1.3, -0.52], 0.12, 0.02, FIN),
  fin('anal-fin', 'Anal fin', 'skin', [0, 0.7, -0.35], [0, 0.72, -0.52], 0.1, 0.02, FIN),
  ell('peduncle', 'Tail stalk', 'skin', [0, 1.0, -0.6], [0.2, 0.26, 0.3], BLACK),
  fin('caudal-fin', 'Tail fin', 'skin', [0, 1.0, -0.66], [0, 1.0, -0.98], 0.42, 0.025, FIN),
];

const I = fishInternals(body, {
  gill: { x: 0.18, y: 0.98, z0: 0.08, z1: 0.24, h: 0.32 }, head: { pos: [0, 1.14, 0.2], size: [0.5, 0.45, 0.5] },
  brain: { pos: [0, 1.25, 0.18], size: [0.08, 0.06, 0.12] }, tail: [[0, 1.0, -0.62], [0, 1.0, -0.82]], mouth: [0, 0.92, 0.55],
  swimBladder: false, ribs: false, heartPos: [0, 0.8, 0.04],
});
const extra = [
  ell('stomach-stretch', 'Stretchy stomach (holds huge prey)', 'digestive', [0, 0.86, -0.2], [0.46, 0.4, 0.44], COL.stomach, { opacity: 0.55 }),
  sph('bacteria', 'Glowing bacteria inside the lure', 'other', [0, 1.6, 0.8], 0.09, '#4ff0ff', { emissive: '#4ff0ff' }),
  ell('male', 'Dwarf male (attached, not to scale)', 'reproductive', [0, 0.66, -0.25], [0.07, 0.07, 0.16], '#5a5560'),
  ell('ovary', 'Ovary', 'reproductive', [0.12, 0.98, -0.3], [0.12, 0.14, 0.22], COL.ovary, { mirror: true }),
];
const ids = I.ids;

export default {
  id: 'humpback-anglerfish', name: 'Humpback anglerfish', latin: 'Melanocetus johnsonii', group: 'fish',
  blurb: 'A deep-sea predator that dangles a glowing lure in total darkness and can swallow prey larger than itself.',
  icon: '#4ff0ff',
  model: { parts: [...outer, ...I.parts, ...extra] },
  systems: [
    { id: 'outer', name: 'Lure, jaws and skin', layers: ['skin', 'other'], topic: 'lure' },
    { id: 'digestive', name: 'Giant meals', layers: ['digestive'], topic: 'feeding' },
    { id: 'reproductive', name: 'Tiny males', layers: ['reproductive'], topic: 'males' },
    { id: 'respiratory', name: 'Gills', layers: ['respiratory'], topic: 'gills' },
    { id: 'circulatory', name: 'Heart and blood', layers: ['circulatory'], topic: 'heart' },
    { id: 'nervous', name: 'Senses', layers: ['nervous'], topic: 'senses' },
    { id: 'skeleton', name: 'Skeleton', layers: ['skeleton'], topic: 'deep-sea' },
  ],
  topics: {
    lure: T('A glowing fishing lure',
      'The female carries a fishing rod on her head: the illicium, a long spine that evolved from the first ray of the dorsal fin. At its tip is the esca, a fleshy bulb filled with glowing bacteria. In the pitch-black deep sea, small fish and shrimp swim toward the light, straight into her mouth.',
      ['The bacteria live only in anglerfish lures and get food and shelter in return for their light.', 'The angler can wiggle the lure to make it look like a small animal.'],
      ['illicium', 'esca', 'bacteria'], ['bioluminescence']),
    bioluminescence: T('Light from bacteria',
      'The esca\'s light is bioluminescence: a chemical reaction in symbiotic bacteria in which the enzyme luciferase makes the molecule luciferin give off blue-green light. Blue-green light travels furthest through seawater, and most deep-sea animals can see only this colour.',
      ['Around three-quarters of deep-sea animals are thought to make their own light.', 'Young anglerfish have no bacteria; they pick them up from the surrounding water.'],
      ['esca', 'bacteria']),
    feeding: T('Swallowing giant prey',
      'Food is scarce in the deep sea, so the anglerfish cannot afford to miss a meal. Its huge mouth, long backward-pointing fangs, hinged jaws and stretchy stomach let it swallow prey up to about twice its own length.',
      ['The fangs can fold inward, letting prey slide in but not out.', 'Anglers save energy by drifting and waiting instead of chasing.'],
      [...toothIds, 'mouth', 'lower-jaw', 'stomach-stretch', ...ids.digestive], ['teeth']),
    teeth: T('Needle-like fangs', 'The long, thin, glassy teeth curve back toward the throat. They act as a trap: once prey is inside, every struggle moves it further in.',
      ['Deep-sea fish teeth are often see-through, which may stop them from reflecting light and giving the hunter away.'],
      toothIds),
    males: T('Tiny males',
      'Male anglerfish are dwarfs, only a few centimetres long, while females can reach about 18 cm. Males have large nostrils to smell the female\'s chemical signals. In some anglerfish families the male bites on and fuses permanently with the female; in humpback anglerfish the male is thought to attach only temporarily to mate.',
      ['In fusing species, the male\'s blood vessels join the female\'s and he becomes a sperm supplier for life.', 'Finding a mate in the vast dark ocean is so hard that this strategy guarantees a partner.'],
      ['male', 'ovary']),
    'deep-sea': T('Built for the deep', 'Humpback anglerfish live mostly from about 200 to 1,500 m deep, where there is no sunlight, the water is cold and the pressure is enormous. Their bones are thin and weak and their muscles watery, and they have no swim bladder; a light, watery body helps them float without spending energy.',
      ['The water pressure at 1,000 m is about 100 times that at the surface.', 'A low-energy body suits a place where meals may be weeks apart.'],
      [...ids.skeleton, 'body']),
    gills: fishGills(ids.gills, []),
    heart: fishHeart([...ids.heart, ...ids.vessels], []),
    senses: fishLateralLine([...ids.lateral, 'brain', 'eye'], [], ['In the dark, anglerfish rely more on the lateral line than on their small eyes.']),
  },
  rootTopics: ['lure', 'feeding', 'males', 'deep-sea', 'gills', 'heart', 'senses'],
};
