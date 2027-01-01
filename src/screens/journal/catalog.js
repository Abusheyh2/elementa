// What the journal knows about every discovery: where it lives, how to find it, and how to rebuild
// its card from the saved id. Card texts stay with the labs that award them. No DOM here (node-tested).
import { describeEvent } from '../sandbox/discoveries.js';
import { DISCOVERIES as OPTICS } from '../physics/bench/discoveries.js';
import { DISCOVERIES as CIRCUITS } from '../physics/circuits/discoveries.js';
import { DISCOVERIES as STRUCTURES } from '../physics/structures/content.js';
import { DISCOVERIES as MOTION } from '../physics/motion/content.js';
import { DISCOVERIES as WAVES } from '../physics/waves/content.js';
import { DISCOVERIES as ECOLOGY } from '../biology/ecology/content.js';
import { DISCOVERIES as GENETICS } from '../biology/genetics/content.js';
import { DISCOVERIES as ORBITS } from '../space/orbits/content.js';
import { DISCOVERIES as PLATES } from '../space/plates/content.js';

// Labs built on src/ui/lab.js bring their hints along: [journal tab, heading, route, discoveries]. A new lab needs one line here.
export const LABS = [
  ['physics', 'Motion', 'physics/motion', MOTION],
  ['physics', 'Waves', 'physics/waves', WAVES],
  ['bio', 'The island', 'bio/ecology', ECOLOGY],
  ['bio', 'Genes', 'bio/genetics', GENETICS],
  ['space', 'Orbits', 'space/orbits', ORBITS],
  ['space', 'Plates', 'space/plates', PLATES],
];

// ---------------------------------------------------------------- chemistry (sandbox)
// Single discoveries: [event code, hint, example argument for cards that name an element]
const SINGLE = [
  ['lava-water', 'Pour water onto lava.'],
  ['lava-cool', 'Let lava lose its heat, or use the Cool tool on it.'],
  ['rock-melt', 'Hold the Heat tool on stone until it glows.'],
  ['water-freeze', 'Use the Cool tool on water.'],
  ['ice-melt', 'Put ice somewhere warm.'],
  ['water-boil', 'Use the Heat tool on water.'],
  ['steam-condense', 'Make steam, then let it cool.'],
  ['fire-wood', 'Put fire next to wood.'],
  ['oil-fire', 'Put fire next to oil.'],
  ['oil-float', 'Pour oil onto water.'],
  ['extinguish', 'Pour water onto fire.'],
  ['rust', 'Leave iron in water. Salt water is faster.'],
  ['h2-burn', 'Bring fire to hydrogen gas.'],
  ['h2-o2', 'Mix hydrogen and oxygen, then heat them.'],
  ['mg-burn', 'Extract magnesium in the Refinery, then heat it or hold lava to it.'],
  ['sand-glass', 'Hold the Heat tool on sand for a while.'],
  ['salt-dissolve', 'Drop salt into water.'],
  ['brine-evaporate', 'Boil salt water until something is left behind.'],
  ['electrolysis', 'Run wire from a battery into water.'],
  ['lamp-on', 'Connect a battery to a lamp with wire.'],
  ['turbine', 'Open the Power plant scene and set fire to the coal, or let a fan blow on a turbine.'],
  ['soda-vinegar', 'Mix baking soda and vinegar.'],
  ['chalk-acid', 'Drop chalk into acid.'],
  ['neutralize', 'Mix acid and lye.'],
  ['displacement', 'Drop iron into copper sulfate solution.'],
  ['indicator', 'Add acid or lye to pH indicator.'],
  ['co2-smother', 'Pour carbon dioxide over a fire.'],
  ['methane-burn', 'Let methane meet a flame.'],
  ['blast', 'Set off gunpowder or TNT.'],
  ['thermite', 'Light thermite with something much hotter than a flame, such as lava.'],
  ['cement-set', 'Mix cement with water and wait.'],
  ['dry-ice', 'Leave dry ice in a warm place.'],
  ['sprout', 'Plant a seed in mud.'],
  ['photosynthesis', 'Give a plant carbon dioxide.'],
  ['bubble', 'Blow wind over soapy water.'],
  ['acid-metal', 'Pour acid onto a reactive metal such as iron.', 'Fe', 'Reactive metal + hydrochloric acid'],
  ['noble', 'Extract helium, neon or argon in the Refinery, then place it.', 'Ne', 'Full electron shells'],
  ['radio-heat', 'Unlock a radioactive element such as uranium and place it.', 'U', 'Elements that warm themselves'],
  ['decay-alpha', 'Make francium or astatine in the Accelerator, place it and wait.', 'U|Th', 'Two places back in the table'],
];

// 'decay-beta' is left out on purpose: no element lighter than polonium decays fast enough to be seen in
// the sandbox, so it would be an impossible goal. The test fails if that ever changes.

// Families: one kind of discovery that can be made with many elements. Ids look like "<prefix>Fe".
export const FAMILIES = [
  { code: 'alkali-water', prefix: 'sbx-alkali-water-', title: 'Alkali metals + water', how: 'Drop sodium into water. Then try the metals below it in group 1.' },
  { code: 'alkaline-water', prefix: 'sbx-alkaline-water-', title: 'Alkaline earth metals + water', how: 'Drop calcium into water.' },
  { code: 'alkali-halogen', prefix: 'sbx-salt-', title: 'Making salts', how: 'Let an alkali metal touch a halogen. Start with sodium and chlorine.' },
  { code: 'flame', prefix: 'sbx-flame-', title: 'Flame tests', how: 'Hold fire against copper, calcium or sodium and watch the color.' },
  { code: 'el-burn', prefix: 'sbx-burn-', title: 'Burning elements', how: 'Set fire to carbon, sulfur or phosphorus.' },
  { code: 'el-melt', prefix: 'sbx-melt-', title: 'Melting elements', how: 'Heat a solid element past its melting point.' },
  { code: 'el-boil', prefix: 'sbx-boil-', title: 'Boiling elements', how: 'Keep heating a liquid element.' },
  { code: 'el-sublime', prefix: 'sbx-sublime-', title: 'Straight from solid to gas', how: 'Heat carbon or arsenic. They skip the liquid phase.' },
  { code: 'el-condense', prefix: 'sbx-condense-', title: 'Liquefied gases', how: 'Use the Cool tool on a gas such as chlorine, or hold it on the air.' },
  { code: 'el-freeze', prefix: 'sbx-freeze-', title: 'Frozen solid', how: 'Cool a liquid element until it sets.' },
];

const SANDBOX = 'chem/sandbox';

function chemistry(ctx) {
  const singles = SINGLE.map(([code, how, arg, subtitle]) => {
    const card = describeEvent(code, arg, ctx);
    return { ...card, subtitle: subtitle || card.subtitle, code, how, go: SANDBOX };
  });
  return singles;
}

/** Saved ids that belong to a family, as [{ id, card }], in periodic-table order of their element. */
export function familyFinds(fam, ids, ctx) {
  const out = [];
  for (const id of ids) {
    if (!id.startsWith(fam.prefix)) continue;
    const m = /^([A-Z][a-z]?)([A-Z][a-z]?)?$/.exec(id.slice(fam.prefix.length));
    if (!m || !ctx.bySymbol(m[1])) continue;
    const card = describeEvent(fam.code, m[2] ? `${m[1]}|${m[2]}` : m[1], ctx);
    if (card) out.push({ id, label: m[2] ? `${m[1]}${m[2]}` : m[1], z: ctx.bySymbol(m[1]).z, card });
  }
  return out.sort((a, b) => a.z - b.z);
}

// ---------------------------------------------------------------- physics
const OPTICS_HOW = {
  rainbow: ['Open the prism experiment, then turn the prism yourself.', 'prism'],
  focus: ['Open the lens experiment and move the lens or the lamp.', 'lens'],
  tir: ['Aim a laser at the flat side of a glass block, from inside, at a steep angle.', 'tir'],
  fiber: ['Send a laser down an optical fiber, then change how it bends.', 'fiber'],
  grating: ['Point a laser at a diffraction grating and change the lines per mm.', 'grating'],
  solar: ['Aim a strong laser at a solar cell that is wired to a circuit board.', 'solar'],
  circuitLight: ['Add a circuit board with an LED or laser and switch its light on.', 'alarm'],
};
const CIRCUITS_HOW = {
  lit: 'Double-click a circuit board and light a bulb or an LED.',
  logic: 'Build with a logic gate and make its output change.',
  cap: 'Charge a capacitor through a resistor.',
  motor: 'Connect a motor to a battery.',
  laser: 'Drive a laser diode with enough current.',
  chip: 'Add a chip and let its program run.',
  burn: 'Connect an LED straight to a battery, with no resistor.',
  short: 'Join both ends of a battery with just a wire.',
  fuse: 'Push too much current through a fuse.',
};
const STRUCTURES_HOW = {
  triangle: ['Make a loose square stand in the wind.', 'square'],
  bridge: ['Get a truck across the river gap without breaking a bar.', 'bridge'],
  storm: ['Build something that takes a 40 m/s wind undamaged.', 'tower'],
  resonance: ['Shake a structure at its own natural sway.', 'quake'],
  buckled: ['Push on a long, thin bar until it bows sideways and snaps.'],
  first_collapse: ['Test a design of your own until something breaks.'],
};
const structures = () => Object.entries(STRUCTURES_HOW).map(([k, [how, mission]]) => ({ ...STRUCTURES[k], code: k, how, go: 'physics/structures', params: mission ? { mission } : {} }));
const optics = () => Object.entries(OPTICS_HOW).map(([k, [how, experiment]]) => ({ ...OPTICS[k], code: k, how, go: 'physics/lab', params: { experiment } }));
const circuits = () => Object.entries(CIRCUITS_HOW).map(([k, how]) => ({ ...CIRCUITS[k], code: k, how, go: 'physics/lab' }));

const labs = () => LABS.map(([tab, title, go, list]) => ({ tab, title, list: Object.entries(list).map(([code, d]) => ({ ...d, code, go })) }));

export function buildCatalog(ctx) {
  return { labs: labs(), chemistry: chemistry(ctx), optics: optics(), circuits: circuits(), structures: structures() };
}

/** The first topic (and its organism) that opens each microscope scene. */
export function microSources(organisms) {
  const out = new Map();
  for (const o of organisms) {
    for (const [topic, t] of Object.entries(o.topics || {})) if (t?.micro && !out.has(t.micro)) out.set(t.micro, { organism: o, topic, title: t.title });
  }
  return out;
}
