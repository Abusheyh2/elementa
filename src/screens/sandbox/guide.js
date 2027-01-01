// What the picker says about each material, and what reacts with what. Pure data + lookups, node-tested.
// r: [[other key, what happens], ...]; '@Na' is an element. Each pair is written once and found from both sides.
const G = {
  sand: ['Small grains of quartz. Piles up, sinks in water.', [['seed', 'wet sand can sprout a seed']]],
  salt: ['Sodium chloride crystals.', [['water', 'dissolves into salt water, which conducts current']]],
  soil: ['Ground for plants.', [['water', 'turns into mud'], ['seed', 'grows if the soil is wet']]],
  rubble: ['What is left when stone or concrete breaks.', []],
  rust: ['Iron oxide. Crumbly and weak, unlike iron.', [['acid', 'slowly dissolves']]],
  ash: ['Minerals that cannot burn. So light that wind carries it away.', []],
  snow: ['Loose ice crystals. Melts at 0 °C.', [['fire', 'melts'], ['lava', 'turns to steam and obsidian']]],
  chalk: ['Calcium carbonate, like shells and limestone.', [['acid', 'fizzes and gives off carbon dioxide'], ['vinegar', 'fizzes slowly']]],
  soda: ['Sodium bicarbonate, a weak base from the kitchen.', [['vinegar', 'foams up with carbon dioxide'], ['acid', 'foams up with carbon dioxide']]],
  bluestone: ['Blue crystals of copper sulfate.', [['water', 'dissolves into a blue solution']]],
  cuso4: ['Copper ions in water.', [['@Fe', 'iron takes the place of copper, and copper metal appears'], ['@Zn', 'copper metal appears'], ['@Cu', 'nothing: it is copper already']]],
  cement: ['Grey powder that hardens with water, even under water.', [['water', 'sets into concrete after a while']]],
  water: ['Freezes at 0 °C and boils at 100 °C. Very pure water hardly conducts.', [['lava', 'makes obsidian and steam'], ['wire', 'a live wire splits it into hydrogen and oxygen'], ['fire', 'puts it out'], ['oil', 'does not mix: oil floats'], ['plant', 'is taken up and makes it grow']]],
  saltwater: ['Conducts current because of its free ions. Boil it and the salt stays behind.', [['@Fe', 'makes iron rust faster'], ['wire', 'carries the current across']]],
  oil: ['Lighter than water and burns very hot.', [['fire', 'catches fire'], ['co2', 'smothers the flames']]],
  acid: ['Hydrochloric acid. Eats metals that are more reactive than hydrogen.', [['lye', 'they cancel out: salt water and heat'], ['@Fe', 'dissolves it and makes hydrogen'], ['@Zn', 'dissolves it and makes hydrogen'], ['@Cu', 'nothing happens'], ['@Au', 'nothing happens'], ['indicator', 'turns it red']]],
  lye: ['Sodium hydroxide solution, a strong base.', [['indicator', 'turns it purple']]],
  vinegar: ['A weak acid: about 5% acetic acid in water.', [['indicator', 'turns it orange']]],
  soap: ['Blow on it to make bubbles.', [['fan', 'makes bubbles'], ['indicator', 'turns it blue: soap is a weak base']]],
  indicator: ['Changes color with pH. Green is neutral, red is acid, purple is base.', [['co2', 'turns slightly yellow: carbon dioxide makes a weak acid'], ['soda', 'turns blue']]],
  mud: ['Wet soil. Dries when it gets warm.', [['seed', 'sprouts'], ['fire', 'dries it out']]],
  lava: ['Molten rock at about 1200 °C. Sets into stone when it cools, and the air keeps the heat.', [['wood', 'sets it on fire'], ['ice', 'makes obsidian and steam'], ['thermite', 'is hot enough to light it']]],
  steam: ['Water as a gas. It rises to the lid, gives its heat to the air and rains back down.', []],
  smoke: ['Tiny particles from a fire.', []],
  co2: ['Heavier than air, so it pools in low places. Fires go out in it.', [['fire', 'smothers it'], ['plant', 'is turned into oxygen']]],
  methane: ['Natural gas. Lighter than air.', [['fire', 'burns in a flash'], ['wire', 'a spark lights it']]],
  stone: ['Solid rock. Melts at about 1200 °C.', [['tnt', 'breaks into gravel']]],
  concrete: ['Hard, and strong when squeezed.', [['tnt', 'cracks into gravel']]],
  glass: ['Melted sand. Shatters easily.', [['gunpowder', 'shatters']]],
  obsidian: ['Volcanic glass from lava that cooled very fast.', []],
  ice: ['Frozen water. It floats.', [['salt', 'salt water freezes at a lower temperature']]],
  dryice: ['Solid carbon dioxide at −78 °C. Turns straight into gas.', [['water', 'bubbles away as carbon dioxide']]],
  wall: ['Cannot be broken, burned or melted. Blocks air and heat.', []],
  fire: ['Needs fuel, air and heat. Take one away and it stops.', [['wood', 'burns'], ['coal', 'burns slowly and for long'], ['fuse', 'lights it'], ['gunpowder', 'explodes'], ['tnt', 'explodes'], ['@Cu', 'burns blue-green'], ['@Mg', 'burns blinding white'], ['@H', 'goes off with a bang']]],
  spark: ['Glowing specks at about 900 °C. Tiny, but hot enough to light many fuels.', [['gunpowder', 'sets it off'], ['methane', 'lights it'], ['fuse', 'lights it'], ['wire', 'sends current into it'], ['water', 'goes out']]],
  gunpowder: ['Carries its own oxygen, so it burns in an instant.', [['wire', 'a spark sets it off'], ['lava', 'explodes']]],
  tnt: ['A strong explosive. Breaks stone and concrete.', [['fuse', 'sets it off from a safe distance'], ['wire', 'a live wire sets it off']]],
  fuse: ['A slow burning cord.', [['wire', 'a live wire lights it']]],
  thermite: ['Rust mixed with aluminium. Needs great heat to start, then makes molten iron.', [['@Mg', 'burning magnesium lights it']]],
  coal: ['Mostly carbon from ancient plants.', []],
  vent: ['Pushes up lava until its heat runs out. Put it deep inside a mountain.', []],
  wire: ['Copper conducts very well. Copper melts at 1085 °C.', [['battery', 'carries its current'], ['lamp', 'lights it'], ['@Ne', 'a live wire makes it glow orange-red']]],
  battery: ['Sends out pulses of current. Real circuits need a complete loop: try them in the Engineering lab.', []],
  lamp: ['Lights up when current reaches it.', []],
  seed: ['Plant it in mud or wet soil at a mild temperature.', []],
  plant: ['Grows with water, and turns carbon dioxide into oxygen.', [['fire', 'burns']]],
  wood: ['Burns at about 300 °C and leaves ash.', []],
  fan: ['Blows air. Choose the direction below.', [['fire', 'pushes the flames'], ['ash', 'blows it away']]],
  turbine: ['Lets gas through, turns with it and makes current. The gas needs a pressure difference: seal the space around the turbine, so that it has no other way out.', [['steam', 'pushes through it and cools down: this is how power plants work'], ['fan', 'blows on it and makes current, like a wind turbine'], ['wire', 'takes its current away'], ['lamp', 'lights up when the turbine turns']]],
  source: ['Keeps making whatever touches it first. It adds new matter and heat to the closed world.', []],
  drain: ['Swallows everything that touches it, and its heat.', []],
  alumina: ['Aluminium oxide, left over from thermite.', []], mgo: ['White ash from burning magnesium.', []], bubble: ['A thin skin of soapy water around air.', []],
};

const SINGLE = {       // elements with more to try than their family
  O: [['coal', 'burns in it even where the air has run out'], ['@H', 'a spark makes them explode into steam']], H: [['fire', 'goes off with a bang'], ['@O', 'a spark makes them explode into steam']],
  Fe: [['water', 'rusts slowly'], ['saltwater', 'rusts faster'], ['acid', 'dissolves and makes hydrogen']], Cu: [['battery', 'carries its current'], ['acid', 'nothing: copper does not react']],
};
const AIR_NOTE = 'Air becomes liquid too: hold the Cool tool on it.';
const ELEMENT_NOTES = {
  'alkali-metal': [['water', 'reacts, more violently the heavier the metal'], ['@Cl', 'makes a salt']],
  'alkaline-earth': [['water', 'bubbles slowly'], ['acid', 'dissolves and makes hydrogen']],
  'noble-gas': [['wire', 'glows near a live wire']],
  halogen: [['@Na', 'makes a salt']],
};

export function guideFor(d) {
  if (!d) return { text: '', reacts: [] };
  if (!d.element) { const g = G[d.key] || ['', []]; return { text: g[0], reacts: g[1] }; }
  return { text: `${d.element.fact || ''}${['O', 'N', 'Ar'].includes(d.sym) ? ` ${AIR_NOTE}` : ''}`, reacts: SINGLE[d.sym] || ELEMENT_NOTES[d.category] || [] };
}
const nameOf = (d) => (d.element ? `@${d.sym}` : d.key);
/** What happens between two materials, or null if the guide does not say. */
export function between(a, b) {
  if (!a || !b) return null;
  for (const [x, y] of [[a, b], [b, a]]) { const hit = guideFor(x).reacts.find(([k]) => k === nameOf(y)); if (hit) return hit[1]; }
  return null;
}
/** Every partner of a material: [[key, result], ...], written on either side. */
export function partners(M, d) {
  const mine = guideFor(d).reacts.slice(), seen = new Set(mine.map(([k]) => k)), me = nameOf(d);
  for (const o of M.defs) if (o && o !== d && !o.element) for (const [k, t] of guideFor(o).reacts) if (k === me && !seen.has(o.key)) { seen.add(o.key); mine.push([o.key, t]); }
  return mine;
}
export const byRef = (M, ref) => M.defs[ref[0] === '@' ? M.elId(ref.slice(1)) : M.id(ref)];
export const KEYS = Object.keys(G);
