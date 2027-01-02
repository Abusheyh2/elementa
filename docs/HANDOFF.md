# Elementa: handoff notes

Everything needed to continue this project in a fresh session or with a new contributor.
Read this first, then `CONTRACT.md` (rules and module APIs). Update both when something here stops being true.

## Where things are

| | |
|---|---|
| Live site | https://abusheyh2.github.io/elementa/ (GitHub Pages, deploys from `main` in 1 to 5 minutes) |
| Working branch | `claude/upbeat-mendel-bm8ifb`; `main` is only updated when the owner says so |
| Run locally | `python3 serve.py`, then open http://localhost:8080 |
| Stack | plain ES modules, no build step to run it, no dependencies to install (the sandbox engine is C++, see `tools/build-engine.sh`; its `.wasm` is committed); three.js r160 and fonts are in `vendor/` |

## What it is

A science game for students of about 14 to 18. The idea that holds it together: **learn science by causing it**. Make
something happen, see why, use it to unlock the next thing. Labs connect to each other (ore, then a circuit, then a rainbow).

| Screen | Route | What it does |
|---|---|---|
| Sandbox | `chem/sandbox` | 2D powder world: 50 materials, 118 elements, air pressure, heat, current, 7 scenes, 6 challenges |
| Refinery | `chem/refinery` | extract elements from real sources, in 3D |
| Elements | `chem/elements` | periodic table, real data, 3D atoms |
| Accelerator | `chem/accelerator` | make superheavy elements |
| Engineering lab | `physics/lab` | optics bench and circuit simulator; light links the two |
| Structure lab | `physics/structures` | draw frames like in CAD, test with truck, wind, snow, earthquake; 5 missions and 10 bridge levels |
| Motion lab | `physics/motion` | tracks, balls, blocks, springs, pendulums and pulleys, with forces, graphs and a chart of the energy; 8 challenges, 2 lessons |
| Wave tank | `physics/waves` | the wave equation on water, with walls, shallow places and an ear; 6 challenges |
| Classes | `physics/classes` | 21 short animated films drawn live: basics, advanced, and ideas after Feynman, with voice, captions and questions |
| Life explorer | `bio/explorer` | 52 organisms, 21 microscope scenes |
| Ecosystem | `bio/ecology` | a god game like WorldBox (the owner's wish): nine kinds of animals, societies with character, laws, soldiers, trade and seven eras from stone tools to radio, land that rises and sinks, weather, fire, earthquakes; 8 challenges |
| Genetics lab | `bio/genetics` | breeding dragons, and editing one gene in the real genetic code; 7 challenges |
| Orbit lab | `space/orbits` | gravity between all bodies in real units; 6 challenges |
| Plate lab | `space/plates` | a cut through the crust with two plates; 5 challenges |
| Journal | `journal` | every discovery, with hints for the missing ones |

Across screens: quests (`src/quests/`), small achievements (`src/ui/overlay.js`), speed menu (`src/ui/speedMenu.js`, `quality.js`, `frames.js`),
progress in `localStorage` (`elementa.save.v1`, `elementa.sandbox.v1`, `elementa.structures.v1`, `elementa.quality`).

## Decisions worth keeping

- **Discoveries are earned.** Nothing is awarded for what a screen shows by default. Ready-made designs and scenes award nothing until the player acts.
- **Predict, do, compare.** Quests and Structure lab missions ask for a prediction first and explain afterwards.
- **Correct science beats convenience.** Engines are tested against textbook formulas. Known simplifications are stated in the UI or below.
- **Silkscreen (heading font) has capitals only.** Never use it for symbols, formulas or units: Co would read CO, µm would read µM.
- **Small achievements, top right, never blocking.** Full texts live in the Journal. The owner asked for this explicitly.
- **Made for computers, not phones** (the owner's words). Phones should not break, but get no extra work.
- **No competition between players** (the owner's wish): no rankings or battles. Levels are the player against the river.
- **Weak computers matter.** Draw only when something changes; WebGL views adapt their resolution; Efficiency ("low" in the code) is meant for old PCs.
- **The sandbox follows two references** the owner chose: Powder Game 2 (free dots, air, pressure) and Sandboxels (temperature, categories, info). No code, art or names were copied. Left out on purpose: stickmen, animals, online sharing.
- **Newer labs share one frame,** `src/ui/lab.js`: bar, canvas, sliders, panel, challenges, discoveries, saving. Each lab is a folder with `model.js` (pure, tested), `content.js` (challenges and discoveries, with their journal hints), `index.js` (screen) and a test that solves every challenge and proves that waiting does not.
- **The old 3D sandbox was removed** in `73e2f82` and only exists in git history.

- **The sandbox is a sealed box and heat is conserved** (the owner's rule). Dots and air only swap heat; every real source (fuel, reactions, vents, current, decay, machines, tools) goes through `book()` in `sim.js`, and `sim.heat()` must equal the sum of `sim.ledger`. Tests check this. Never write to `temp[]` or the air directly: use `warm`, `turn`, `toAir`, `spawnAir` or `air.heat`.

## Known simplifications

- Sandbox current runs as pulses, not as a closed circuit; real circuits are in the Engineering lab. Time is compressed.
- Heat values in `materials.js` are real measurements, with four exceptions: conductivity is squeezed (power 0.4) because heat can move only about one dot per step; melting and boiling take 27% of the real heat, or steam would not rain down for minutes; gases and air store about 500 times too much; lava and steam have adjusted conductivities (see the comments). Convection moves the heat through a liquid, not the dots.
- Sandbox: no flames where the air is almost gone (`thin` in `sim.js`); otherwise a dying flame leaves more heat than air behind and temperatures run away.
- Sandbox heat is tracked exactly, but not the energy of movement: friction and falling do not warm anything. Reactions may change the number of dots.
- Air in the sandbox is one gas with an oxygen share (21% when fresh). The rest stands for nitrogen and argon. Carbon dioxide, steam and other gases are dots.
- Liquid air in the sandbox: one dot holds 0.2 air cells, so air shrinks about 3 times (really 700), and oxygen and nitrogen condense at the boiling points they have at 1 atm, whatever the pressure. `aux` of such a dot is its amount of air, `lat` the heat it still misses; it turns back into air when it boils. A tenth of the air always stays a gas.
- The turbine takes its current out of the heat of the gas (`ledger.current`). The energy that a fan puts into the wind is not counted.
- Ecosystem: the rules were found by trying thousands of combinations (`RULES` in `model.js`), so both herds last for years. Change them only together with the test.
- Ecosystem weather: 60% of the rain falls evenly, the rest below clouds, so that the mean follows the slider (`growLand` in `land.js`). People live about 15 years of game time and number at most 320, or 560 in big worlds (`most` in `people.js`).
- Lessons: `src/lessons.js` is the list for the main page and the notebook, `lessons.js` next to a lab holds the rounds (question, guess, moment to stop, explanation with numbers of the run), `src/ui/lab.js` shows them. A lab joins in with `LESSONS` and `teach`. `src/lessons.test.mjs` plays every round; run it with `-v` and read the numbers after changing a model.
- Life explorer bodies: `engine/skin.js` melts the skin parts of animals with a backbone into one surface. Ids decide: `PAINT` only colors, `KEEP` stays separate. Insects, plants and the rest are still built from single parts.
- Orbit lab near a black hole: planets are torn apart inside the Roche limit, and everything closer than 0.0015 AU is caught (`CATCH`), or steps would have to get tiny.
- Ecosystem files: `land.js` (height decides the kind of land, always through `lift`), `animals.js`, `people.js` (jobs), `nations.js` (eras, recipes, laws, feelings, war), `draw.js` (the picture, one pixel buffer), `index.js` (tools and panel). The small island keeps its old size, because its herds and challenges are tuned for it.
- Ecosystem societies: the owner asked for war and peace. Soldiers only fight soldiers, there is no blood, and the player can always make peace. Trade and radio spread knowledge, so lonely societies stay behind. Big empires break apart (`nationsTick`), or one society would swallow the world. Wolves and foxes can still die out where many people live.
- Orbit lab: the slingshot challenge uses a planet of ten Jupiters, because with a real Jupiter only 2 of 360 launch angles work. Everything is flat. Bodies are drawn much larger than they are, so for bodies of the player a hit counts when the pictures touch (`reach` in `model.js`).
- Plate lab: when two sea floors with continents behind them are pushed together, they become one plate that breaks at the nearest continent (`weld`), so one and the same side sinks until its ocean is gone.
- Plate lab: plates move only toward or away from each other, lava and erosion rates are chosen for a good picture, and heights are drawn 13 times larger than depths.
- Genetics lab: the enzyme for green skin is made up, but its gene is read with the real genetic code.
- Classes (`src/screens/physics/classes/`): `stage.js` draws (shapes, arrows, formulas, clock), `basics.js`, `advanced.js` and `feynman.js` hold the films, `gas.js` a small real gas for the heat class, `list.js` the order, `index.js` the list and the player. A class is `{ id, title, lead, cover, beats: [{ say, secs, ask }], facts, next, source, draw(S, k) }`; `draw` is a pure function of time, so it can be scrubbed and tested. `classes.test.mjs` works out every number again and finds words that overlap, leave the board or flash by. It cannot see shapes, so look at pictures of every step, too.
- Classes: the voice is recorded with Kokoro, an open-source voice model (`tools/record-voice.py`; the owner asked for a warm female voice). After changing a sentence run it again, or the test fails. Steps last as long as their recording.
- Feynman's lectures are under copyright: take the ideas, never his text or drawings, and link to the chapter.
- Motion lab forces are measured, not calculated: every contact, rope and pulley notes its push in `step`, and `forces()` is the mean of the last picture. Blocks are balls that do not roll (`flat`), a rope over a pulley has a fixed length and no mass.
- Motion lab: "No heat loss" makes every contact elastic and lets balls roll without slipping; rounding errors are corrected in every step.
- Motion lab: a ball on a track that crosses itself only feels the part it is rolling on, and smooth bends cost no speed.
- Beta decay cannot happen in the sandbox (no light element decays fast enough), so the journal does not list it.
- Structure lab bars snap at their strength limit; real steel would bend first. It is a 2D slice 3 m deep.

## How to check your work

```bash
for t in $(git ls-files '*.test.mjs'); do node $t > /dev/null && echo "pass $t" || echo "FAIL $t"; done
node tools/perf.mjs volcano --throttle=8 --quality=low   # needs Playwright; slows the page, not web workers
```

- Look at the screen in a real browser too, on desktop (1366x768) and phone (390x844). Most bugs so far were only visible there.
- After changing colors in `paint.js` or `gpu.js`, run `node tools/paint-check.mjs` (needs Playwright): both must draw the same picture.
- GitHub runs all tests on every push. It reports a failure but does not stop the site from being published.
- GitHub Pages skips files that start with `_` unless `.nojekyll` exists. Keep that file.
- After publishing, compare the live files with the repository before saying it works; deployment can lag.

- README images live in `docs/media/`. Retake them when a screen changes a lot.
- A pressed button must never change size (`.btn:active` uses a transform): growing by 4 px moved the whole page.

## Not done yet, in the suggested order

From the feedback of Jan 2, 2027 (the owner agreed to this plan; fixes, first lessons and mechanics are done):

1. Mechanics in the Motion lab is done. Left over: dragging along the graph to go back in time, pulleys that save force (several wheels).
2. More classes: magnets and light in physics, then chemistry and biology.
3. Particle lab: pressure, heat, melting and boiling. Later the same particles can show what happens inside the Sandbox.
4. Chemistry: molecule builder, titration, lessons for the Sandbox.
5. Biology: tree of life as the way in, the human body running and eating in X-ray, photosynthesis, flowers, an aquarium.
6. Computer science: sorting first.

1. Watch classmates play without helping them, then fix what confuses them.
2. Try a real old laptop on "Efficiency".
3. Play all sandbox challenges, Structure lab missions 2 to 5 and bridge levels by hand. Tests prove they can be solved, not that they are fun.
4. Play the six new labs and the quest "Build a world" by hand: are the challenges fun, too easy, too hard?
5. Sensors with a graph for the sandbox, and a quest that ends in the power plant.

Smaller ideas: shareable links for structures and sandbox worlds, periodic table cells are small on phones (about 19 px).

## Log

| When | What |
|---|---|
| Nov 29, 2026 | First version: chemistry, physics, biology |
| Jan 1, 2027 | Readable fonts, journal, first quest, small achievements |
| Jan 1, 2027 | Structure lab, speed work for old PCs, phone layout, contrast |
| Jan 1, 2027 | 2D powder sandbox replaces the 3D one |
| Jan 1, 2027 | Buttons no longer shift the page while held; sparks are visible and a material of their own; README with images |
| Jan 1, 2027 | Sandbox sealed with a lid; heat conserved; real air with temperature, pressure and oxygen; pressure zones and air streaks in the normal view; Fresh air button; walls one dot thick now stop air |
| Jan 1, 2027 | Sandbox stats moved out of the side panel, into the strip left of the world (a bar above it on small screens) |
| Jan 1, 2027 | Pressure noise fixed: dense air is harder to move (`air.js`), gas dots push smoothly, and the tint adapts its range |
| Jan 1, 2027 | All views draw at most 60 times a second, from one shared clock (`src/ui/frames.js`), whatever the monitor |
| Jan 1, 2027 | Speed menu in the top bar: Efficiency 24 Hz, Balanced 60 Hz, Performance as fast as the monitor. Movement follows real time everywhere |
| Jan 1, 2027 | Sandbox brush is a square of 1 to 20 dots, picked with a slider |
| Jan 1, 2027 | Sandbox engine: heavy loops in C++ (WebAssembly), drawing on the graphics card, stats text 8 times a second. About 2 to 2.6 times less work per frame in the worker and 3 times less on the page; results stayed identical to the old engine, dot by dot |
| Jan 1, 2027 | Realistic heat in the sandbox: real heat storage and conductivity in the table, convection currents in liquids (stream function in `engine.cpp`); long names fit in the two material buttons |
| Jan 1, 2027 | Sandbox: brush up to 80 dots, Boost (hold Shift, or the button) makes every tool stronger, new Incinerate tool |
| Jan 1, 2027 | Flames give back exactly the air and oxygen they are made of; before, the air inside a big fire showed up to 27% oxygen |
| Jan 1, 2027 | Audit fixes: the Sandbox world and the bench survive leaving the screen (not a reload), tabs share progress, errors in the sandbox worker are shown, Undo leaves a challenge, sound setting is remembered, unused code removed |
| Jan 1, 2027 | Ten bridge levels in the Structure lab (`LEVELS` in `model.js`, rivers in `SITES`). The test proves each one: a bare road fails, a solution fits the budget |
| Jan 1, 2027 | Sandbox: turbine and Power plant scene; very cold air becomes liquid and solid oxygen, nitrogen and argon; 15 common elements show up in the material groups once unlocked, liquid oxygen and nitrogen once made (`ELEMENT_GROUP`, `SPECIALS`). The owner wants no locked names and no clutter there |
| Jan 1, 2027 | Everything on the old roadmap: Motion lab, Wave tank, Ecosystem, Genetics lab, and the section Earth and space with Orbit lab and Plate lab. Living main page, second quest "Build a world", README for all of it |
| Jan 2, 2027 | Ecosystem became a small god game: clouds that rain where they are, wetness, forests, fire, meteors, land tools, people who farm and found villages, random worlds, two more challenges. Rain no longer moves in diagonals: the old hash made neighbours look alike |
| Jan 2, 2027 | Motion lab: balls roll on the surface of tracks, switch for heat. Plate lab: one bending plate that sinks out of the picture and breaks off. Orbit lab: swept collisions, hits where the pictures touch, preview of the impact. Ecosystem: zoom, roomier villages, fairer fire challenge |
| Jan 2, 2027 | Sandbox tools: Fill works in the open (up to the height of the click), Heat adds 25 degrees per step (Shift 75), Shift + Cool freezes everything at -270 °C at once, Incinerate adds a million degrees per step (Shift three million; limits 15 and 100 million) |
| Jan 2, 2027 | Ecosystem 2: big worlds drawn pixel by pixel from heights, deer, sheep, wolves, bears, fish, birds and dogs, hunting, mining and smelting, societies with laws, trade, war and peace, seven eras, raise and sink, ore, earthquakes and tsunamis, clouds high above their rain. Main page in morning light |
| Jan 2, 2027 | Sandbox: new tool "Add oxygen" puts oxygen into the air itself (share and pressure rise); oxygen from the gases stays a dot |
| Jan 2, 2027 | Sandbox: Heat makes things 25 degrees warmer every second (75 with Shift), by the clock and not by the picture, and makes up for the heat that leaks away (`climb` in `sim.js`) |
| Jan 2, 2027 | After feedback from two friends of the owner (fun, but it does not teach; hard to find the way): three lessons with three levels, guesses and a notebook, Learn and Play on the main page. Smooth animal bodies. Orbit lab: no more impossible speeds near black holes, torn planets, masses to change, reasons and arrows |
| Jan 2, 2027 | Motion lab becomes a mechanics lab: blocks, sandpaper, pulleys, direction of throws, forces as arrows and numbers, live graph, pause, path of the last run; 4 scenes, 2 challenges, lesson "Forces at work" |
| Jan 2, 2027 | Classes: 14 animated films with voice, captions and questions (6 basics, 5 advanced, 3 after Feynman), reached from Physics and from the main page; the test checks every number and every label |
| Jan 2, 2027 | Classes speak with a recorded, warm female voice (Kokoro) instead of the browser's robot voice; `tools/record-voice.py` makes it |
| Jan 2, 2027 | Seven more classes: waves, electricity, heat (with a simulated gas), the siren, the endless ladder, hotter than half, blowing on soup |
