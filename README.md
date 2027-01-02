<p align="center">
  <a href="https://abusheyh2.github.io/elementa/"><img src="docs/media/banner.webp" alt="Elementa: learn science by causing it. A pixel volcano erupts next to a lake." width="100%"></a>
</p>

<p align="center">
  <a href="https://abusheyh2.github.io/elementa/"><b>▶ Play it in your browser</b></a>
  &nbsp;·&nbsp; <a href="#the-labs">The labs</a>
  &nbsp;·&nbsp; <a href="#run-it-yourself">Run it yourself</a>
  &nbsp;·&nbsp; <a href="#is-the-science-real">Is the science real?</a>
</p>

Elementa is a science game you learn from by making things happen. Smelt copper, wire it into a circuit, and split the
light it makes into a rainbow. Blow up a tower and watch the pressure wave. Launch a planet, split a continent, breed a
golden dragon, and find out what happens to an island with too many foxes.

Nothing to install, no account, and it is made to run on old computers.

<p align="center">
  <img src="docs/media/demolition.gif" alt="A spark sets off TNT under a concrete tower, and the tower crumbles" width="720">
  <br><sub>One spark, two blocks of TNT. Every dot has its own position, speed and temperature.</sub>
</p>

## The labs

<table>
  <tr>
    <td width="50%"><img src="docs/media/sandbox.webp" alt="Sandbox: an electric arc jumps to a copper wire next to a water tank"><br>
      <b>🧪 Sandbox</b><br>A 2D world of powders, liquids and gases with real temperatures, air pressure and electricity. The world is sealed: the air keeps the heat that lava and fires give it, and fires use up its oxygen. 50 materials, all 118 elements, and a panel that tells you what reacts with what.</td>
    <td width="50%"><img src="docs/media/structure.webp" alt="Structure lab: a truck crosses a steel truss bridge"><br>
      <b>🏗️ Structure lab</b><br>Draw bridges and towers like in CAD, then test them with a truck, wind, snow or an earthquake. Bars bend, buckle and snap. Ten bridge levels to beat.</td>
  </tr>
  <tr>
    <td><img src="docs/media/motion.webp" alt="Motion lab: a weight pulls a block up a ramp over a pulley, with forces as arrows"><br>
      <b>🎢 Motion lab</b><br>Draw tracks by hand, add balls, blocks, springs, pendulums and pulleys, and let go. Arrows show every force in newtons, a live graph draws speed and height, and a chart shows where the energy goes.</td>
    <td><img src="docs/media/waves.webp" alt="Wave tank: waves pass two gaps and make a striped pattern"><br>
      <b>🌊 Wave tank</b><br>Make waves, block them, bend them, and listen with the ear. Interference, the Doppler effect, sonic booms and resonance, from one equation.</td>
  </tr>
  <tr>
    <td><img src="docs/media/ecosystem.webp" alt="Ecosystem: a world with forests, villages and rain clouds"><br>
      <b>🦊 Ecosystem</b><br>A world to play god in. Raise islands out of the sea, send rain, earthquakes and meteors, and set wolves, sheep or people free. They decide for themselves: societies mine ore, smelt bronze, trade, quarrel and make peace, all the way from stone tools to radio masts.</td>
    <td><img src="docs/media/genetics.webp" alt="Genetics lab: green and golden pixel dragons with their babies"><br>
      <b>🐉 Genetics lab</b><br>Breed dragons by Mendel's rules, and edit a gene letter by letter in the real genetic code.</td>
  </tr>
  <tr>
    <td><img src="docs/media/orbits.webp" alt="Orbit lab: a comet on a long ellipse with slices of equal area"><br>
      <b>🪐 Orbit lab</b><br>Real gravity in real units. Launch planets, make comets, give a planet two suns, or steal speed from a giant.</td>
    <td><img src="docs/media/plates.webp" alt="Plate lab: a sinking plate, a volcano and a chain of islands over a hot spot"><br>
      <b>🌋 Plate lab</b><br>Move the plates of Earth and let millions of years run: oceans open, slabs sink, volcanoes line up, and mountains rise and wear away.</td>
  </tr>
  <tr>
    <td><img src="docs/media/optics.webp" alt="Engineering lab: light from a circuit board goes through a prism"><br>
      <b>🔦 Engineering lab</b><br>Lasers, lenses and prisms on one bench with working circuit boards. Light can drive a circuit, and a circuit can make light.</td>
    <td><img src="docs/media/biology.webp" alt="Life explorer: villi of the small intestine under a microscope"><br>
      <b>🔬 Life explorer</b><br>52 living things in 3D, from a whole body down to cells, with 21 microscope scenes.</td>
  </tr>
  <tr>
    <td><img src="docs/media/refinery.webp" alt="Refinery: a cut-open blast furnace with ore, coke and limestone"><br>
      <b>🏭 Refinery</b><br>Get elements out of real ores: blast furnace, molten salt, liquid air and more.</td>
    <td><img src="docs/media/elements.webp" alt="The periodic table with iron selected"><br>
      <b>⚛️ Elements and Accelerator</b><br>The full periodic table with 3D atoms. Smash nuclei together to make the ones nature does not have.</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/media/classes.webp" alt="A class: beads on a growing circle find the fastest slide"><br>
      <b>🎬 Classes</b><br>Short animated films that show one idea at a time, from the slope of a graph to an endless ladder of resistors and one electron with two slits. They ask you before they tell you, and every number in them is checked by a test.</td>
  </tr>
</table>

**How you learn here:** you predict what will happen, try it, and compare. Quests connect the labs, and everything you
find goes into your journal, with hints for what you have not found yet.

## Try this first

1. **Sandbox → Scenes → Demolition.** Pick *Spark* and click the red TNT. Do it again in the *Air* view.
2. **Structure lab.** Let the loose square fold in the wind, add one diagonal bar, and run it again.
3. **The quests on the home page.** *From ore to rainbow* takes about five minutes, *Build a world* about fifteen.

On an old computer, pick **Efficiency** at the top right. **Performance** uses everything your monitor can show.

## Run it yourself

There is no build step and nothing to install except Python 3.

```bash
git clone https://github.com/Abusheyh2/elementa.git
cd elementa
python3 serve.py
```

Then open http://localhost:8080. Everything is bundled, so it also works offline.

Run the tests with Node.js (made with version 22):

```bash
for t in $(git ls-files '*.test.mjs'); do node $t; done
```

## Is the science real?

The engines are written from scratch and checked against textbook results:

| Lab | What it computes | Checked against |
|---|---|---|
| Structure lab | bending, buckling and vibration with finite elements | beam sag, Euler buckling, wind force, resonance |
| Engineering lab | circuits, and light rays through real glass types | Ohm's law, Snell's law, focal lengths |
| Sandbox | moving dots, heat, air pressure, reactions | melting and boiling points, density, reactivity, conservation of heat |
| Accelerator | nuclear reactions and energies | published experiments |
| Motion lab | rolling, sliding, collisions, springs, pendulums, pulleys | 5/7 g on a slope, friction μ·N, momentum, two weights on a pulley, T = 2π√(l/g), conservation of energy |
| Wave tank | the wave equation on 57 600 points | speed, wavelength, Doppler formula, silent angles behind two gaps |
| Ecosystem | every animal on its own | swings of hunters and prey, carrying capacity, selection, alloys, trade and eras |
| Genetics lab | inheritance and the standard genetic code | 3 : 1, 9 : 3 : 3 : 1, codon table |
| Orbit lab | gravity between all bodies | years of the planets, escape speed, Kepler's laws |
| Plate lab | crust that floats on the mantle | height of continents, depth of the sea floor by age |

Games need shortcuts, and we say where they are. Time runs faster than in nature, steel in the Structure lab snaps
where real steel would bend first, current in the Sandbox travels in pulses, and the Plate lab shows two plates in a
flat cut. Dragons are not real, but their genes work like yours. Found a mistake? Please open an issue.

## For contributors

| Start here | What it is |
|---|---|
| [docs/HANDOFF.md](docs/HANDOFF.md) | where the project stands, decisions, and what is next |
| [CONTRACT.md](CONTRACT.md) | rules and APIs for every screen |
| `src/screens/` | one folder per lab; engines have no interface code and can be tested alone |
| `src/screens/sandbox/engine.cpp` | the fast part of the Sandbox in C++; after a change run `tools/build-engine.sh` (the built file is included, so playing needs no build) |
| `tools/perf.mjs` | measures frame rate on a simulated slow computer (needs Playwright) |

## Thanks

[three.js](https://threejs.org) (MIT), and the fonts Silkscreen, IBM Plex Sans and Inter (SIL Open Font License) and the formula fonts of
[KaTeX](https://katex.org) (MIT); the voice of the classes
was made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0); their
licenses are in `vendor/`. The Sandbox was inspired by [Powder Game 2](https://dan-ball.jp/en/javagame/dust2/) and
[Sandboxels](https://neal.fun/sandboxels/). No code or art was taken from either.

Made by [Abusheyh2](https://github.com/Abusheyh2) with [Claude Code](https://claude.com/claude-code).
