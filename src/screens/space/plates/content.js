// Scenes, challenges and discoveries of the Plate lab. check(k) is called several times a second: 'won' or null.
import { createCrust, ocean, islands, shellPeak, height, N, DX } from './model.js';

export const SCENES = [
  { id: 'pangaea', name: 'One big continent', note: 'Like Pangaea 200 million years ago. Pull it apart', make: () => createCrust({ left: [['land', N]], right: [['land', N]] }) },
  { id: 'atlantic', name: 'Young ocean', note: 'A ridge in the middle, like in the Atlantic', make: () => { const k = createCrust({ left: [['sea', 70, 0], ['land', 90]], right: [['sea', 70, 0], ['land', 90]], speed: -4 }); for (const s of [k.L, k.R]) for (let i = 0; i < 70; i++) { s[i].age = i * 0.28; s[i].up = Math.floor(i / 5) % 2 === 0; } return k; } },
  { id: 'andes', name: 'Ocean meets continent', note: 'Like the west coast of South America', make: () => createCrust({ left: [['sea', N, 60]], right: [['land', N]], speed: 6 }) },
  { id: 'japan', name: 'Two sea floors', note: 'The older one sinks. Islands like Japan grow', make: () => createCrust({ left: [['sea', N, 110]], right: [['sea', N, 20]], speed: 6 }) },
  { id: 'india', name: 'India and Asia', note: 'A small ocean between two continents is about to close', make: () => createCrust({ left: [['sea', 50, 70], ['land', N]], right: [['land', N]], speed: 7 }) },
  { id: 'hawaii', name: 'Hot spot', note: 'A plume from the deep burns through a moving plate', make: () => createCrust({ left: [['sea', N, 80]], right: [['land', N]], speed: 7, plume: -400 }) },
];
const scene = (id) => SCENES.find((s) => s.id === id).make();
const peak = (k, x0, x1) => { let m = -9; for (const [side, s] of [[k.L, -1], [k.R, 1]]) side.forEach((p, i) => { const x = s * i * DX; if (x >= x0 && x <= x1) m = Math.max(m, height(p)); }); return m; };
export const CHALLENGES = [
  { id: 'open', title: 'Open an ocean', goal: 'Split this continent and make a sea floor at least 400 km wide.', make: () => scene('pangaea'),
    hint: 'Pull the plates apart. First the land gets thin and sinks, and much later the sea comes in.', why: 'This is how the Atlantic was born. It still grows by 2 to 4 cm a year, about as fast as your fingernails. In East Africa a continent is splitting right now.',
    check: (k) => (ocean(k) >= 400 ? 'won' : null) },
  { id: 'andes', title: 'Mountains with fire', goal: 'Build volcanoes on land that are at least 3 km high.', make() { const k = scene('andes'); k.speed = 0; return k; },
    hint: 'Push the sea floor under the continent and wait until it is deep enough.', why: 'The sinking plate carries water down. At about 100 km it gives the water off, and wet rock melts more easily than dry rock. The melt rises and builds a row of volcanoes along the coast, like in the Andes.',
    check: (k) => (k.slab && peak(k, 60, 260) >= 3 && k.fires.some((f) => f[1] === 'arc') ? 'won' : null) },
  { id: 'roof', title: 'The roof of the world', goal: 'Build a mountain range more than 5.5 km high without any volcano.', make() { const k = scene('india'); k.speed = 0; return k; },
    hint: 'Let the ocean between the continents close, and then keep pushing. Faster plates win against the rain.', why: 'Continents are too light to sink. When two of them meet, the crust is folded and piled up to double its thickness. Most of it hangs down into the mantle like the hidden part of an iceberg. India still pushes, and the Himalayas still grow by millimeters every year.',
    check: (k) => (!k.slab && k.top > 5.5 && peak(k, -100, 100) > 5.5 ? 'won' : null) },
  { id: 'chain', title: 'Islands on a string', goal: 'Make a chain of at least 3 separate islands with a single hot spot.', make() { const k = scene('hawaii'); k.speed = 0; k.plume = null; return k; },
    hint: 'Click the sea floor to place the hot spot, and then let the plate move over it.', why: 'The hot spot stays in place while the plate moves over it like paper over a candle. Every island is older than the one before it. In Hawaii you can read the speed of the plate from the ages of the islands.',
    check: (k) => (k.plume !== null && islands(k) >= 3 ? 'won' : null) },
  { id: 'shells', title: 'Shells on the summit', goal: 'Start with one continent. Bring rock that was once under the sea more than 4 km above it.', make: () => scene('pangaea'),
    hint: 'You need the sea first: pull the continent apart, wait until mud collects along the coasts, and then close the ocean again.', why: 'Near the top of Mount Everest lies limestone with fossils of sea animals. Oceans open and close again every few hundred million years. This is called the Wilson cycle, and your continent has just been through one round.',
    check: (k) => (k.rifted > 0 && shellPeak(k) > 4 ? 'won' : null) },
];

const B = '#c99a5b';
export const DISCOVERIES = {
  ridge: { id: 'space-plate-ridge', title: 'New sea floor', subtitle: 'Mid-ocean ridge', color: '#ff8a5c', equation: '', how: 'Pull a continent apart until an ocean opens.', text: 'Between two plates that move apart, melt rises and becomes new sea floor. The farther from the ridge, the older, colder and deeper it is. The stripes show that Earth\'s magnetic field has flipped again and again: they were the proof that plates move.' },
  trench: { id: 'space-plate-subduction', title: 'Back into the deep', subtitle: 'Subduction', color: '#7fd0ff', equation: '', how: 'Push sea floor against a continent.', text: 'Old sea floor is cold and heavy, so it sinks back into the mantle. That is why no sea floor is older than about 200 million years, while continents are up to 4 billion years old. The strongest earthquakes on Earth happen where a plate goes down.' },
  fold: { id: 'space-plate-mountains', title: 'Folded, not piled', subtitle: 'Mountain building', color: B, equation: '', how: 'Let two continents run into each other.', text: 'Two continents meet and neither sinks. The crust gets twice as thick and floats higher, like a thicker piece of wood in water. For every kilometer of mountain there are about 6 kilometers of root below.' },
  chain: { id: 'space-plate-hotspot', title: 'A candle under the plate', subtitle: 'Hot spot', color: '#ffd166', equation: '', how: 'Let a moving plate pass over a hot spot.', text: 'A plume of hot rock from deep in the mantle burns through the moving plate and leaves a row of volcanoes. Hawaii is the youngest end of a chain that is 6000 km long.' },
  worn: { id: 'space-plate-erosion', title: 'Mountains do not last', subtitle: 'Erosion', color: '#7ee0a8', equation: '', how: 'Build high mountains, stop the plates and wait.', text: 'Rain, ice and wind carry every mountain grain by grain into the sea. The Appalachians were once as high as the Himalayas. Without plates that build new ones, all land would be flat.' },
  cycle: { id: 'space-plate-wilson', title: 'An ocean comes and goes', subtitle: 'The Wilson cycle', color: '#b58cff', equation: '', how: 'Open an ocean and close it again until mountains rise.', text: 'Continents split, oceans open, grow old, sink and close, and mountains mark the place where they were. All land has been joined into one supercontinent several times. The next one may come in 250 million years.' },
};
/** What this world has shown. o: { hands: the player moved something, high: greatest height so far with plates moving } */
export function earned(k, o) {
  const out = []; if (!o.hands) return out; const wide = ocean(k);
  if (k.rifted && wide > 150) { out.push('ridge'); o.opened = true; } if (k.slab && k.slab.length > 120) out.push('trench'); const mid = peak(k, -120, 120); if (!k.slab && mid > 3) { out.push('fold'); if (o.opened) out.push('cycle'); o.high = Math.max(o.high || 0, mid); }
  if (k.plume !== null && islands(k) >= 2) out.push('chain'); if (o.high > 4 && mid < o.high * 0.45 && Math.abs(k.speed) < 0.3) out.push('worn'); return out;
}
