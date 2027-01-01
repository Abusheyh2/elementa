# 2D powder sandbox

**Why.** The 3D voxel sandbox is clumsy to draw in and heavy to run. Replace it with a 2D world of free-moving
dots, in the spirit of Powder Game 2 (air and pressure) and Sandboxels (temperature, categories, element info),
while keeping what is ours: 118 real elements, real melting points, equations and the journal.

**Approaches.** Flatten the old voxel engine (least work, stiff motion); *free-moving dots with a coarse air grid,
chemistry rewritten on top* (chosen: best feel); view the 3D world from the side (rejected: still coarse).

**Goals.** Dots with velocity; air with pressure, wind and warm updrafts; explosions; heat; phase changes; current;
a picker with groups, search, periodic table, info and "reacts with"; two materials at once; undo, saves, scenes,
challenges. No three.js on this screen. 60 fps on a 4x slowed CPU.

**Not included.** Stickmen, animals, online sharing. No code, art or names copied from either game.

**Parts.** `materials.js` data, `guide.js` texts and reactions for the picker, `air.js` + `sim.js` engine (no DOM,
node-tested), `paint.js` pixels, `sim.worker.js` loop, `scenes.js`, `challenges.js`, `index.js` UI.

**Simplifications to be honest about.** Current travels as pulses, not as a closed circuit (the Engineering lab
does real circuits). Time scales are compressed.
