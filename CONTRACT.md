# Elementa — shared contract

Read this before touching anything. Several people (agents) build this game in parallel.
**Only edit files inside the area you own.** If you need something from another area, code
against the API below; do not edit the other area's files.

## The game (one paragraph)
Elementa is an educational 3D sandbox about the periodic table. Four screens:
- **Sandbox** — 2D powder world (400×224 dots). Drop materials/elements, watch real-ish physics and
  chemistry (falling sand, flowing liquids, heat transfer, phase changes, reactions). New reactions
  trigger discovery cards.
- **Refinery** — separate 3D diorama menu where the player extracts an element from its source
  (rust/hematite → iron in a blast furnace, rock salt → sodium by molten electrolysis, air → N/O/Ar
  by liquid-air separation). Same scene is recolored per element using real data (ore color, flame
  test color, glow by melting point). Has an "atom view" zoom for the iron reaction.
- **Elements** — periodic table + per-element panel with real data and a rotating 3D Bohr atom.
- **Accelerator** — a menu (not built in-world): pick target + beam + energy, fire, anticipation
  sequence, then miss-with-hint or success. On success the element tile flies into the periodic table.

## Visual rules (important)
- **UI is pixel art at 2x**: `Silkscreen` (`--font-hd`) for headings, `IBM Plex Sans` (`--font-body`) for all
  other text, already loaded. Silkscreen has capitals only, so never use it for element symbols, formulas
  or units (Co vs CO, µm vs µM). Canvas text uses `FONT_BODY` from `src/ui/fonts.js`.
  Hard edges, no border-radius, no blur, no soft shadows. Borders are multiples of 2px. Use the CSS
  variables and classes in `styles.css` (`.panel`, `.btn`, `.tile`, `.hd`, colors `--c-*`).
- **3D views render sharp at 1x**: `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
  Flat/simple shading (MeshLambert or MeshBasic/flat-shaded Standard), stylized, vivid colors.
- Target hardware: **Intel integrated graphics (i5-12450H, no dGPU)**. Keep draw calls low
  (InstancedMesh), avoid heavy post-processing, no shadows maps.
- Sentence case in UI text. Game is always dark-themed.

## Tech
- Plain ES modules, **no build step**. Served by `python3 -m http.server 8080` from the project root.
- Three.js via import map in `index.html`: `import * as THREE from 'three'` and
  `import { OrbitControls } from 'three/addons/controls/OrbitControls.js'` (three@0.160.0).
- Do **not** use the browser pane / browser tools — the manager does all in-browser testing.
  Verify your code with `node --check <file>` and, where possible, small node tests of pure logic.

## File ownership
| Area | Owner | Files |
|---|---|---|
| Shell, state, sound, overlays, data merge | manager | `index.html`, `styles.css`, `src/main.js`, `src/state.js`, `src/audio/sfx.js`, `src/ui/overlay.js`, `data/elements.js` |
| Element data 1–59 | data-1 | `data/elements-1.js` |
| Element data 60–118 | data-2 | `data/elements-2.js` |
| Sandbox | sandbox | `src/screens/sandbox/**` |
| Refinery | refinery | `src/screens/refinery/**` |
| Elements menu, periodic table, atom viewer | elements | `src/screens/elements.js`, `src/ui/periodicTable.js`, `src/ui/atomViewer.js` |
| Accelerator | accelerator | `src/screens/accelerator/**` |

## Screen module API
Each screen's entry file default-exports:
```js
export default {
  id: 'sandbox',                // 'sandbox' | 'refinery' | 'elements' | 'accelerator'
  mount(root, ctx, params) {},  // root: empty <div> filling the area under the top bar
  unmount() {},                 // MUST stop animation loops, workers, listeners, dispose GL
};
```
Entry files: `src/screens/sandbox/index.js`, `src/screens/refinery/index.js`,
`src/screens/elements.js`, `src/screens/accelerator/index.js`.
`root` is `position:relative`, fills the remaining viewport; use its size (and a ResizeObserver).

### ctx (passed to mount)
```js
ctx.ELEMENTS        // array of 118 element objects (schema below), sorted by z
ctx.bySymbol(sym)   // -> element or undefined
ctx.byZ(z)          // -> element or undefined
ctx.state           // see state API
ctx.sfx             // see sound API
ctx.go(screenId, params)  // switch screen, e.g. ctx.go('elements', { symbol: 'Fe' })
ctx.showDiscovery({ title, subtitle, text, equation, color })  // small achievement, top-right; optional symbol/tag
ctx.showCard({ ...same fields })  // full card, only when the player asks to read it
ctx.toast(text)     // small transient message
```

### state API (`src/state.js`)
```js
state.isUnlocked(sym) -> bool
state.unlocked() -> string[]             // symbols
state.unlock(sym, source)                // source: 'start'|'refinery'|'accelerator'|'sandbox'; emits 'unlock'
state.hasDiscovery(id) -> bool
state.discover(id) -> bool               // true if new; emits 'discover'
state.discoveries() -> string[]
state.on(event, fn) -> unsubscribe       // events: 'unlock' {symbol, source}, 'discover' {id}
```
Starting unlocked: H C N O Na Cl Fe Si Ca Cu. Persisted in localStorage.

### sound API (`src/audio/sfx.js`) — chiptune, synthesized
`sfx.click() sfx.place() sfx.fizz() sfx.pour() sfx.boom() sfx.miss() sfx.unlock() sfx.blip(freq)`,
`const h = sfx.hum(); h.setLevel(0..1); h.stop();` (rising accelerator hum).

### Periodic table component (`src/ui/periodicTable.js`, owned by elements)
```js
import { createPeriodicTable } from '../ui/periodicTable.js';
const t = createPeriodicTable(ctx, { compact: false, onSelect: (sym) => {} });
parent.appendChild(t.el);
t.getSlotRect(sym)   // DOMRect of that element's cell (for fly-in animations)
t.refresh()          // re-read unlocked state
t.highlight(sym)     // brief flash on a cell
t.destroy()
```

### Atom viewer (`src/ui/atomViewer.js`, owned by elements)
```js
import { createAtomViewer } from '../ui/atomViewer.js';
const v = createAtomViewer(canvasParent, element, { locked: false });
v.setElement(element, { locked }); v.destroy();
```

## Element object schema (`data/elements-1.js` / `-2.js` default-export arrays)
```js
{
  z: 26, symbol: 'Fe', name: 'Iron',
  mass: 55.845,                 // standard atomic weight (most stable isotope mass for synthetic)
  neutrons: 30,                 // most common / most stable isotope's neutron count
  group: 8, period: 4,          // group null for lanthanides/actinides
  xpos: 8, ypos: 4,             // periodic-table grid position: 18 columns; La–Lu at ypos 9 xpos 3..17,
                                // Ac–Lr at ypos 10 xpos 3..17 (La at 9/3 ... Lu 9/17; Ac 10/3 ... Lr 10/17)
  category: 'transition-metal', // alkali-metal | alkaline-earth | transition-metal | post-transition |
                                // metalloid | nonmetal | halogen | noble-gas | lanthanide | actinide | unknown
  shells: [2, 8, 14, 2],        // electrons per shell, real configuration
  density: 7.874,               // g/cm3 (gases at STP in g/cm3, e.g. H 0.00008988); null if unknown
  meltK: 1811, boilK: 3134,     // kelvin; null if unknown
  phase: 'solid',               // at 298 K: solid | liquid | gas ; predicted value for superheavies
  electronegativity: 1.83,      // Pauling, null if none
  radioactive: false,
  halfLifeSec: null,            // null = stable; seconds for most stable isotope otherwise
  halfLife: null,               // human string e.g. '4.47 billion years', '0.7 ms'
  color: '#8a8d91',             // appearance color of the pure element (gases: tint used for rendering)
  glow: null,                   // discharge/radioactive glow color hex or null (Ne '#ff5a1f', Ar '#b56cff', U '#7dff6a')
  flame: '#ffb347', flameName: 'orange-gold sparks', // flame test color or null/'none'
  ore: 'Hematite, rust', oreColor: '#8b3a2a',
  method: 'smelting',           // mining | smelting | electrolysis-molten | electrolysis-water |
                                // air-separation | displacement | reactor | accelerator
  equation: 'Fe₂O₃ + 3CO → 2Fe + 3CO₂',   // key extraction reaction, unicode subscripts; null if none
  discoveredBy: 'Known since antiquity', year: null,   // year number or null for ancient
  fact: 'Earth’s core is mostly iron, and it makes the planet’s magnetic field.' // 1 sentence, accurate
}
```
`data/elements.js` (manager) merges both files and exports `ELEMENTS`, `bySymbol`, `byZ`, `phaseAt(el, K)`.

---

# v2: Elementa is now a game for ALL sciences

**Journal** (`src/screens/journal/`, route `journal`) lists every discovery. `catalog.js` holds the "how to find it"
hint for each one; `catalog.test.mjs` fails if a lab can award a discovery the journal does not know, so add a hint
whenever you add a discovery. Discoveries must be earned: never award one for something a screen shows by default.

The app is a hub (`src/screens/hub.js`) with sections. Routes are `section/screen`:
`chem/sandbox`, `chem/refinery`, `chem/elements`, `chem/accelerator`, `physics/lab`, `bio/explorer`, `hub`.
`ctx.go()` accepts full routes or the old single words (`'elements'` → `chem/elements`). `ctx.SECTIONS` lists sections.
Screen modules keep the same API (`default { mount(root, ctx, params), unmount() }`).
New entry files: `src/screens/physics/index.js` and `src/screens/biology/index.js`.

**Quests** (`src/quests/`): `quests.js` holds the content and pure progress logic, `runner.js` the strip and dialogs.
Every step is predict, do, compare. Labs report what the player did with `ctx.state.signal(name, data)`; current
signals are `refined {symbol, auto}`, `bulb-lit {circuit}` and `rainbow {bench}`.

**Speed**: animate with `nextFrame` / `cancelFrame` from `src/ui/frames.js`, never `requestAnimationFrame` (one clock; the speed menu sets 24, 60 or all frames
the monitor can show; tested). Move things by the time that passed, never by a fixed amount per frame.
WebGL views use `createAdaptive` from `src/ui/quality.js` (resolution follows the frame rate) and draw only
when something changed. Measure with `node tools/perf.mjs`; an idle screen should show 0 renders.

**Sandbox** (`src/screens/sandbox/`): a 2D world of free-moving dots on a coarse air grid (see `docs/superpowers/specs`).
The world is closed and heat is conserved: `sim.heat()` equals the sum of `sim.ledger`, whatever happens (tested). The air (`air.js`) holds an
amount of gas, heat and oxygen per cell; pressure follows from p ~ m·T. In the normal view green means higher and blue lower pressure than average.
`sim.js` holds the rules in JavaScript (chemistry, fire, current, tools). `engine.cpp` holds the loops over all dots and air cells, compiled
to `engine.wasm` with `tools/build-engine.sh`; both work on the same memory, which `engine.js` shows as typed arrays. The engine packs one number per
pixel, and `gpu.js` (WebGL 2) turns it into the picture; `paint.js` draws the same picture without a graphics card, so change colors in both.
`materials.js`, `sim.js`, `air.js`, `paint.js`, `scenes.js`, `challenges.js` and `guide.js` are DOM-free and tested (`await loadEngine()` first); the world
runs and draws in `sim.worker.js`. A new material needs a table row, a guide text and, if it reacts, a rule in `react()`; if it reacts only
with certain partners, list them where `sim.js` fills `picky`. Open the page with `?anygpu` to use GPU drawing even where the GPU is only imitated.

**Structure lab** (`src/screens/physics/structures/`): `engine.js` is a 2D frame solver (corotational beam elements,
implicit steps), `trial.js` runs one test, `model.js` holds editing, templates, missions and bridge levels, `content.js` the texts.
The first three are DOM-free and tested against textbook formulas; keep them that way. Signal: `structure-tested
{kind, passed, mission}`.

**Labs on the shared frame** (`src/ui/lab.js`, used by `physics/motion`, `physics/waves`, `bio/ecology`, `bio/genetics`, `space/orbits`, `space/plates`):
`createLab(root, ctx, options)` builds the bar, the canvas, the controls, the side panel and the challenges; its head comment lists the API. A lab brings
`CHALLENGES` (`{ id, title, goal, hint, why, make(), check() }`) and `DISCOVERIES` (`{ key: { id, title, subtitle, text, equation, color, how } }`). Add the lab to
`SECTIONS` in `src/main.js` and its discoveries to `LABS` in `src/screens/journal/catalog.js`; the journal test fails if you forget. A solved challenge sends the
signal `lab-challenge {lab: save key, id}`, which quests listen to. Open one directly with `ctx.go('space/orbits', { challenge: 'circle' })`.

## Updated file ownership (v2)
| Area | Owner | Files |
|---|---|---|
| Shell, hub, nav, state, sound, overlays | manager | `index.html`, `styles.css`, `src/main.js`, `src/screens/hub.js`, `src/state.js`, `src/audio/sfx.js`, `src/ui/overlay.js`, `serve.py` |
| Physics: circuit engine + circuit editor | circuits | `src/screens/physics/circuits/**` |
| Physics: lab page, bench, optics | lab | `src/screens/physics/index.js`, `src/screens/physics/bench/**`, `src/screens/physics/optics/**` |
| Biology: explorer engine, viewer, UI, micro-scene loader | bio-engine | `src/screens/biology/index.js`, `src/screens/biology/engine/**`, `src/screens/biology/data/index.js` |
| Biology: human (deep detail) | bio-human | `src/screens/biology/data/human.js`, `src/screens/biology/micro/human-*.js` |
| Biology: mammals (non-human), birds, fish, reptiles, amphibians | bio-vertebrates | `src/screens/biology/data/vertebrates/**`, `src/screens/biology/micro/vert-*.js` |
| Biology: insects, other invertebrates, plants, fungi, microorganisms | bio-life | `src/screens/biology/data/life/**`, `src/screens/biology/micro/life-*.js` |
(Chemistry areas unchanged from v1.)

## Physics lab contract (circuits ↔ lab)
The lab is a 2D top-down pixel-art workbench (crisp, 1x rendering for rays; pixel UI 2x). Optics objects
(lasers, lamps, lenses, mirrors, prisms, gratings, filters, splitters, screens, detectors) and **circuit boards**
sit on the bench. Clicking a circuit board opens the close-up circuit editor (overlay over the bench).

`src/screens/physics/circuits/index.js` (owned by circuits) exports:
```js
export const COMPONENTS;                 // [{ type, name, category, icon, params:{...defaults}, port?: 'light-out'|'light-in' }]
export const PRESETS;                    // [{ id, name, description, circuit }]  example circuits
export function createCircuit(json);     // -> circuit model (plain JSON-serializable object; json optional)
export function stepCircuit(circuit, dt, inputs = {}); // advances the simulation by dt seconds.
      // inputs: { [portId]: number }  light power in watts arriving at 'light-in' components (photodiode, solar cell, LDR)
      // returns { ports: { [portId]: { kind:'light-out', power /*W*/, wavelength /*nm*/, on:bool } | { kind:'light-in' } },
      //           summary: { ok:bool, error?:string } }
export function listPorts(circuit);      // -> [{ portId, kind:'light-out'|'light-in', label, type }]
export function openCircuitEditor(host, circuit, ctx, { onClose, onChange }); // full editor UI in host element
      // -> { close(), destroy() }. Editor runs its own live simulation while open and calls onChange(circuit) on edits.
export function drawCircuitThumbnail(g2d, circuit, x, y, w, h); // tiny schematic preview on the bench
```
Port components (laser diode, LED, lamp emit light; photodiode, solar cell, LDR receive light) have a stable
`portId` inside the circuit. On the bench, the lab shows each port as a small linked device at the board's edge
(draggable, with a cable drawn to the board) so light from the circuit can enter the optics world and light from
the optics world can drive the circuit. The lab calls `stepCircuit` every frame for each board.

## Biology organism spec (data files ↔ engine)
Coordinate system: y up, organism faces +z, x is left(−)/right(+). Units: the organism's body fits roughly in a
2-unit-tall (or 2-unit-long for horizontal animals) box centered on x=0,z=0, standing on y=0 (fish/microbes: centered at y=1).
Each data file default-exports one organism (or an array of organisms):
```js
export default {
  id: 'human', name: 'Human', latin: 'Homo sapiens',
  group: 'mammals',   // mammals | birds | fish | reptiles | amphibians | insects | invertebrates | plants | fungi | microorganisms
  blurb: 'One sentence.',
  icon: '#e0b48a',    // accent color for its tile
  model: {
    parts: [
      { id: 'heart', name: 'Heart', layer: 'circulatory', shape: 'ellipsoid',
        pos: [0.05, 1.32, 0.04], size: [0.12, 0.14, 0.1],   // size = full extents (x,y,z) for box/ellipsoid; [radius, length] for capsule/cylinder/cone
        rot: [0, 0, 0.3], color: '#c0392b',
        mirror: false,    // true = also create the x-mirrored copy (left/right pair), same id + '-L'/'-R' naming handled by engine
        opacity: 1, emissive: null },
      { id: 'aorta', name: 'Aorta', layer: 'circulatory', shape: 'tube', radius: 0.02,
        points: [[0.05,1.4,0.04],[0.02,1.5,0.0],[-0.03,1.4,-0.03],[-0.03,1.0,-0.04]],  // smooth curve through points
        color: '#d63031', flow: 'arterial' },  // flow: 'arterial'|'venous'|'neural'|'air'|'food'|null -> animated pulses along tube
      // shapes: 'box' | 'ellipsoid' | 'sphere' (size=[d]) | 'capsule' | 'cylinder' | 'cone' | 'torus' (size=[R, r]) | 'tube'
    ],
  },
  // layers (engine toggles): 'skin' | 'muscular' | 'skeleton' | 'organs' | 'circulatory' | 'respiratory' | 'digestive' | 'nervous' | 'urinary' | 'reproductive' | 'other'
  // 'skin' parts are drawn semi-transparent when any inner system is selected.
  systems: [ { id: 'circulatory', name: 'Blood circulation', layers: ['circulatory'], topic: 'circulatory' } ],
  topics: {
    circulatory: { title: 'Blood circulation', text: '2–4 accurate sentences.', facts: ['short fact', '...'],
                   parts: ['heart', 'aorta'],          // part ids highlighted when this topic is open
                   children: ['heart', 'blood'],       // drill-down topic ids
                   micro: null },                      // micro scene id, e.g. 'human-villi'
    // ...
  },
  rootTopics: ['circulatory', 'skeleton', ...],        // shown when the organism is first opened
};
```
Micro scenes (the "microscope view" of a structure: microvilli, alveoli, neuron, chloroplast...) live in
`src/screens/biology/micro/<id>.js`, id prefix = owner (`human-`, `vert-`, `life-`). Each default-exports:
```js
export default {
  id: 'human-microvilli', title: 'Microvilli', scale: '≈ 1 µm',   // scale label shown in the corner
  caption: 'One sentence describing what you see.',
  build(THREE, scene, camera) {       // add meshes to scene; set camera position; return handle
    return { update(dt, t) {}, labels: [{ text: 'Brush border', pos: [x, y, z] }], dispose() {} };
  },
};
```
The engine loads it with a dynamic import when the topic's "Look closer" button is pressed, renders it in a
microscope-style circular view (pixel UI frame, sharp 1x 3D), and draws the labels. Micro scenes should look like
stylized scientific illustrations of the real structure (correct arrangement and proportions), low-poly, flat shaded.
Target: Intel integrated graphics — keep each scene light (instancing for repeated cells/villi).
