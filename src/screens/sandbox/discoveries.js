// Discovery cards for sim events. describeEvent(code, arg, ctx) -> card or null.
// A card: { id, title, subtitle, text, equation, color, sound }.

const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const sub = (n) => String(n).split('').map((c) => SUB[c] || c).join('');
const C = (k) => Math.round(k - 273.15).toLocaleString('en-US');

const HALIDE = { F: 'fluoride', Cl: 'chloride', Br: 'bromide', I: 'iodide', At: 'astatide', Ts: 'tennesside' };

const FIXED = {
  'lava-water': { id: 'sbx-obsidian', title: 'Obsidian', subtitle: 'Lava meets water', color: '#6b4fa0', sound: 'fizz',
    text: 'Water chills lava so fast that its atoms have no time to line up into crystals. The result is obsidian, a natural volcanic glass, while the water flashes to steam.',
    equation: 'lava + H₂O → obsidian + steam' },
  'lava-cool': { id: 'sbx-lava-rock', title: 'Igneous rock', subtitle: 'Lava hardens', color: '#7d818c',
    text: 'Lava that loses its heat slowly crystallizes into solid rock. Much of Earth’s crust formed this way.',
    equation: 'lava → rock (below ≈ 700 °C)' },
  'rock-melt': { id: 'sbx-rock-melt', title: 'Magma', subtitle: 'Rock melts', color: '#ff5a14',
    text: 'Above roughly 1200 °C most rock melts back into a glowing liquid, like the magma deep under volcanoes.',
    equation: 'rock → lava (≈ 1200 °C)' },
  'water-freeze': { id: 'sbx-freeze', title: 'Freezing', subtitle: 'Water becomes ice at 0 °C', color: '#c4e8ff',
    text: 'Water molecules lock into a hexagonal crystal. Ice is about 9% less dense than liquid water, which is why it floats.',
    equation: 'H₂O(l) → H₂O(s)' },
  'ice-melt': { id: 'sbx-melt', title: 'Melting', subtitle: 'Ice becomes water at 0 °C', color: '#c4e8ff',
    text: 'Heat shakes water molecules loose from the crystal. While ice melts, the energy goes into breaking bonds instead of raising the temperature.',
    equation: 'H₂O(s) → H₂O(l)' },
  'water-boil': { id: 'sbx-boil', title: 'Boiling', subtitle: 'Water becomes steam at 100 °C', color: '#e6eef5', sound: 'fizz',
    text: 'At 100 °C (at sea-level pressure) water molecules have enough energy to escape as a gas. Steam takes up about 1,700 times more space than the liquid.',
    equation: 'H₂O(l) → H₂O(g)' },
  'steam-condense': { id: 'sbx-condense', title: 'Condensation', subtitle: 'Steam becomes water', color: '#3f7fe6',
    text: 'As steam cools below 100 °C it turns back into droplets and gives back the heat it absorbed. Clouds and rain form the same way.',
    equation: 'H₂O(g) → H₂O(l)' },
  'fire-wood': { id: 'sbx-fire', title: 'Combustion', subtitle: 'Wood burns', color: '#ff8a3a', sound: 'fizz',
    text: 'Wood ignites around 300 °C. Its cellulose reacts with oxygen in the air, releasing heat, smoke and gases, and leaves ash: the minerals that cannot burn.',
    equation: 'C₆H₁₀O₅ + 6O₂ → 6CO₂ + 5H₂O' },
  'oil-fire': { id: 'sbx-oil-fire', title: 'Oil fire', subtitle: 'Hydrocarbons burn', color: '#ff8a3a', sound: 'fizz',
    text: 'Oil is made of hydrocarbons that burn very hot. Water does not put out an oil fire: the oil floats on top and keeps burning.',
    equation: 'hydrocarbon + O₂ → CO₂ + H₂O' },
  'oil-float': { id: 'sbx-oil-float', title: 'Floating oil', subtitle: 'Density in action', color: '#9a6a1e',
    text: 'Oil (about 0.85 g/cm³) is less dense than water (1.00 g/cm³) and the two do not mix, so oil always ends up on top.',
    equation: 'ρ oil 0.85 < ρ water 1.00 g/cm³' },
  extinguish: { id: 'sbx-extinguish', title: 'Putting out fire', subtitle: 'Water vs flame', color: '#3f7fe6', sound: 'fizz',
    text: 'Water soaks up a lot of heat as it turns to steam, cooling the fuel below its ignition point.',
    equation: 'H₂O(l) + heat → H₂O(g)' },
  rust: { id: 'sbx-rust', title: 'Rust', subtitle: 'Iron corrodes', color: '#a9472b',
    text: 'Iron slowly reacts with oxygen and water to form flaky, hydrated iron oxide. Salt water makes it rust several times faster.',
    equation: '4Fe + 3O₂ + 6H₂O → 4Fe(OH)₃' },
  'h2-o2': { id: 'sbx-hydrogen-oxygen', title: 'Hydrogen + oxygen', subtitle: 'Boom!', color: '#ffd166', sound: 'boom',
    text: 'Heat gives hydrogen and oxygen enough energy to react explosively, releasing a lot of energy. The only product is water.',
    equation: '2H₂ + O₂ → 2H₂O' },
  'h2-burn': { id: 'sbx-hydrogen-burn', title: 'Burning hydrogen', subtitle: 'Hydrogen meets a flame', color: '#ffd166', sound: 'boom',
    text: 'Hydrogen burns with the oxygen in the air and makes only water vapour, which is why it is used as a clean rocket fuel.',
    equation: '2H₂ + O₂ → 2H₂O' },
  'mg-burn': { id: 'sbx-magnesium', title: 'Burning magnesium', subtitle: 'Blinding white light', color: '#ffffff', sound: 'fizz',
    text: 'Hot magnesium burns at over 3000 °C with a brilliant white flame and leaves white magnesium oxide. Early camera flashes used it.',
    equation: '2Mg + O₂ → 2MgO' },
  'sand-glass': { id: 'sbx-glass', title: 'Glass', subtitle: 'Sand melts', color: '#a6dde6',
    text: 'Sand is mostly silica (SiO₂). Melted at around 1700 °C and cooled, it becomes glass: a solid whose atoms are frozen in a disordered jumble.',
    equation: 'SiO₂(crystal) → SiO₂(glass)' },
  'salt-dissolve': { id: 'sbx-saltwater', title: 'Dissolving', subtitle: 'Salt + water', color: '#4f9bc4',
    text: 'Polar water molecules pull Na⁺ and Cl⁻ ions out of the crystal. Salt water freezes below 0 °C and boils above 100 °C.',
    equation: 'NaCl(s) → Na⁺(aq) + Cl⁻(aq)' },
  'brine-evaporate': { id: 'sbx-brine', title: 'Evaporation', subtitle: 'Salt left behind', color: '#f3f1ea',
    text: 'Boiling drives off the water, but salt cannot evaporate, so it stays behind as crystals. Sea salt is made this way.',
    equation: 'NaCl(aq) → NaCl(s) + H₂O(g)' },
};

/** Map a sim event to a discovery card. Returns null for events without a card. */
export function describeEvent(code, arg, ctx) {
  if (FIXED[code]) return FIXED[code];
  const [a, b] = String(arg || '').split('|');
  const el = a ? ctx.bySymbol(a) : null;
  const name = el?.name || a;
  const color = el?.color || '#7ee0a8';

  switch (code) {
    case 'alkali-water': {
      const v = Math.max(0, Math.min(4, (el?.period || 3) - 2));
      const verb = ['fizzes', 'pops', 'bursts into flame', 'explodes', 'explodes violently'][v];
      const how = [
        `${name} reacts gently with water, fizzing as it gives off hydrogen gas.`,
        `${name} reacts fast enough to melt itself and pop as it gives off hydrogen.`,
        `${name} reacts so fast that the hydrogen catches fire${el?.flameName && el.flameName !== 'none' ? ` with a ${el.flameName} flame` : ''}.`,
        `${name} reacts explosively the moment it touches water.`,
        `${name} reacts explosively the moment it touches water.`,
      ][v];
      return { id: `sbx-alkali-water-${a}`, title: `${name} ${verb}`, subtitle: 'Alkali metal + water', color: el?.flame || color,
        sound: v >= 3 ? 'boom' : 'fizz',
        text: `${how} Going down group 1, the single outer electron sits farther from the nucleus and is easier to lose, so each metal is more violent than the one above.`,
        equation: `2${a} + 2H₂O → 2${a}OH + H₂` };
    }
    case 'alkaline-water':
      return { id: `sbx-alkaline-water-${a}`, title: `${name} and water`, subtitle: 'Alkaline earth metal + water', color, sound: 'fizz',
        text: `Group 2 metals must give up two electrons, so they react more calmly than group 1. ${name} slowly bubbles out hydrogen.`,
        equation: `${a} + 2H₂O → ${a}(OH)₂ + H₂` };
    case 'alkali-halogen': {
      const hal = ctx.bySymbol(b);
      const salt = `${name} ${HALIDE[b] || 'halide'}`;
      return { id: `sbx-salt-${a}${b}`, title: salt.charAt(0).toUpperCase() + salt.slice(1), subtitle: `${name} + ${hal?.name || b}`,
        color: '#f3f1ea', sound: 'fizz',
        text: `${name} hands its one outer electron to ${hal?.name?.toLowerCase() || b}. The oppositely charged ions snap together into an ionic crystal: a salt.${a === 'Na' && b === 'Cl' ? ' This one is table salt.' : ''}`,
        equation: `2${a} + ${b}₂ → 2${a}${b}` };
    }
    case 'acid-metal':
      return { id: 'sbx-acid-metal', title: 'Acid attack', subtitle: `${name} + hydrochloric acid`, color: '#b8f040', sound: 'fizz',
        text: 'Metals more reactive than hydrogen push it out of the acid, forming a dissolved metal chloride and bubbles of hydrogen gas. Copper, silver and gold do not react.',
        equation: 'metal + HCl → metal chloride + H₂' };
    case 'radio-heat':
      return { id: 'sbx-radioactive-heat', title: 'Radioactive heat', subtitle: `${name} warms itself`, color: el?.glow || '#7dff6a',
        text: 'Unstable nuclei release energy as they decay, and that energy ends up as heat. The same process keeps Earth’s interior hot and powers some space probes.',
        equation: el?.halfLife ? `half-life of ${a}: ${el.halfLife}` : '' };
    case 'decay-alpha':
      return { id: 'sbx-alpha-decay', title: 'Alpha decay', subtitle: b ? `${name} becomes ${ctx.bySymbol(b)?.name || b}` : name, color: '#7dff6a', sound: 'blip',
        text: 'The nucleus throws out an alpha particle (2 protons and 2 neutrons, a helium nucleus), so the element moves two places back in the periodic table.',
        equation: `${a} → ${b || '?'} + ⁴He` };
    case 'decay-beta':
      return { id: 'sbx-beta-decay', title: 'Beta decay', subtitle: b ? `${name} becomes ${ctx.bySymbol(b)?.name || b}` : name, color: '#7dff6a', sound: 'blip',
        text: 'A neutron in the nucleus turns into a proton and shoots out an electron, so the element moves one place forward in the periodic table.',
        equation: `${a} → ${b || '?'} + e⁻` };
    case 'noble':
      return { id: 'sbx-noble-gas', title: 'Noble gas', subtitle: `${name} glows`, color: el?.glow || color,
        text: 'Noble gases have full outer electron shells, so they almost never react with anything. In an electric discharge they glow, which is how neon signs work.',
        equation: '' };
    case 'flame':
      return { id: `sbx-flame-${a}`, title: 'Flame test', subtitle: `${name} burns ${el?.flameName || 'colored'}`, color: el?.flame || color,
        text: 'Heat lifts electrons to higher energy levels. When they fall back they emit light in colors unique to each element. Chemists use this to identify metals, and fireworks use it for color.',
        equation: '' };
    case 'el-melt':
      return el && { id: `sbx-melt-${a}`, title: `${name} melts`, subtitle: `Melting point ${C(el.meltK)} °C`, color,
        text: `${name} turns from solid to liquid at ${C(el.meltK)} °C (${Math.round(el.meltK)} K). ${el.fact || ''}`.trim(), equation: `${a}(s) → ${a}(l)` };
    case 'el-boil':
      return el && { id: `sbx-boil-${a}`, title: `${name} boils`, subtitle: `Boiling point ${C(el.boilK)} °C`, color,
        text: `${name} turns into a gas at ${C(el.boilK)} °C (${Math.round(el.boilK)} K).`, equation: `${a}(l) → ${a}(g)` };
    case 'el-sublime':
      return el && { id: `sbx-sublime-${a}`, title: `${name} sublimes`, subtitle: 'Straight from solid to gas', color,
        text: `At normal pressure ${name.toLowerCase()} skips the liquid phase and turns directly into a gas.`, equation: `${a}(s) → ${a}(g)` };
    case 'el-condense':
      return el && { id: `sbx-condense-${a}`, title: `Liquid ${name.toLowerCase()}`, subtitle: `Condenses below ${C(el.boilK)} °C`, color,
        text: 'Cool a gas enough and its particles slow down until they cling together as a liquid.', equation: `${a}(g) → ${a}(l)` };
    case 'el-freeze':
      return el && { id: `sbx-freeze-${a}`, title: `Solid ${name.toLowerCase()}`, subtitle: `Freezes below ${C(el.meltK)} °C`, color,
        text: `${name} locks into a solid at ${C(el.meltK)} °C (${Math.round(el.meltK)} K).`, equation: `${a}(l) → ${a}(s)` };
    case 'el-burn': {
      const info = {
        C: ['Carbon burns in oxygen to form carbon dioxide.', 'C + O₂ → CO₂'],
        S: ['Sulfur burns with a blue flame, making choking sulfur dioxide.', 'S + O₂ → SO₂'],
        P: ['White phosphorus catches fire in air just above room temperature, so it is stored under water.', `P${sub(4)} + 5O₂ → P${sub(4)}O${sub(10)}`],
      }[a] || [`${name} burns in air.`, ''];
      return { id: `sbx-burn-${a}`, title: `${name} burns`, subtitle: 'Combustion', color: '#ff8a3a', sound: 'fizz', text: info[0], equation: info[1] };
    }
    default:
      return null;
  }
}
