// Module worker: owns the simulation, ticks it ~24x/s, remeshes dirty chunks and posts render buffers.
// Buffers are transferred (zero copy) and returned by the main thread with 'recycle' for reuse.

import { buildMaterials } from './materials.js';
import { createSim } from './sim.js';
import { createMesher, allocBuffers, bufferList } from './mesher.js';
import { buildScene } from './scenes.js';

const BASE_TPS = 18;          // calm default pace (1x); the UI speed control multiplies it
const MAX_IN_FLIGHT = 3;

let M = null, sim = null, mesher = null, timer = 0;
let paused = false, mode = 'normal', needFrame = true, inFlight = 0, stepMs = 0, meshMs = 0;
let probe = -1, ticks = 0, speed = 1;

function startTimer() {
  clearInterval(timer);
  timer = setInterval(loop, 1000 / (BASE_TPS * speed));
}
let pendingEvents = [];
const pool = [];

function probeInfo() {
  if (probe < 0 || probe >= sim.N) return null;
  return { i: probe, m: sim.mat[probe], t: sim.temp[probe] };
}

function sendFrame() {
  if (inFlight >= MAX_IN_FLIGHT) return false;
  const set = pool.pop() || allocBuffers(sim.N);
  const counts = mesher.assemble(set);
  let voxels = 0;
  for (let m = 1; m < sim.counts.length; m++) voxels += sim.counts[m];
  const events = pendingEvents;
  pendingEvents = [];
  postMessage({
    type: 'frame', set, counts, events, probe: probeInfo(),
    stats: { ms: stepMs, meshMs, voxels, paused, active: sim.stats.active, chunks: sim.stats.chunks },
  }, bufferList(set));
  inFlight++;
  return true;
}

function loop() {
  if (!sim) return;
  const t0 = performance.now();
  if (!paused) sim.step();
  const t1 = performance.now();
  const ev = sim.drainEvents();
  if (ev.length) pendingEvents.push(...ev);
  if (pendingEvents.length > 200) pendingEvents.splice(0, pendingEvents.length - 200);
  // remesh only when a frame can go out, otherwise dirty flags simply accumulate
  if (inFlight < MAX_IN_FLIGHT) {
    if (mesher.update(mode) > 0) needFrame = true;
    meshMs = meshMs * 0.8 + (performance.now() - t1) * 0.2;
    if ((needFrame || pendingEvents.length) && sendFrame()) needFrame = false;
  }
  // keep the hover readout fresh even when nothing visible changes
  if (++ticks % 4 === 0 && probe >= 0) postMessage({ type: 'probe', probe: probeInfo() });
  stepMs = stepMs * 0.8 + (t1 - t0) * 0.2;
}

self.onmessage = (e) => {
  const d = e.data;
  switch (d.type) {
    case 'init':
      M = buildMaterials(d.elements || []);
      sim = createSim(M);
      mesher = createMesher(M, sim);
      buildScene(sim, M, d.scene || 'default');
      paused = false; needFrame = true;
      startTimer();
      break;
    case 'speed':
      speed = Math.min(4, Math.max(0.1, +d.speed || 1));
      if (sim) startTimer();
      break;
    case 'brush':
      if (sim) sim.brush(d.tool, d.x, d.y, d.z, d.r, d.mat);
      break;
    case 'view':
      mode = d.mode === 'temp' ? 'temp' : 'normal';
      if (sim) sim.heatView = mode === 'temp';
      break;
    case 'pause': paused = !!d.paused; needFrame = true; break;
    case 'clear': if (sim) sim.clear(); break;
    case 'scene': if (sim) { sim.clear(); buildScene(sim, M, d.name); } break;
    case 'probe':
      probe = d.i ?? -1;
      if (sim && probe >= 0) postMessage({ type: 'probe', probe: probeInfo() });
      break;
    case 'recycle':
      inFlight = Math.max(0, inFlight - 1);
      if (d.set && pool.length < 2) pool.push(d.set);
      break;
    case 'stop':
      clearInterval(timer); timer = 0; sim = null;
      self.close();
      break;
    default: break;
  }
};
