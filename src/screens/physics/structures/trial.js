// One test run: builds the simulation, applies the loads over time and decides pass or fail. Pure JS, no DOM.
import { createSim, G } from './engine.js';
import { SITES, nodeById } from './model.js';

export const SETTLE = 1.5;             // seconds in which gravity fades in, so nothing is dropped
const AXLE = 3, TRUCK_SPEED = 3.5;
export const DEFAULT_SETTINGS = { wind: 25, truck: 10, snow: 1.5, quake: 0.3, freq: 0 };

/** Earthquakes shake at roughly 0.3 to 10 times a second; aim at the natural sway within that. */
export const quakeFreq = (natural) => Math.round(10 * Math.min(10, Math.max(0.3, natural || 1))) / 10;

/** kind: gravity | truck | wind | snow | quake. strict: any broken bar is a failure. sag: how far a joint may move, in m. */
export function createTrial(design, kind, settings = {}, { strict = false, sag = Infinity, secs = 8 } = {}) {
  const set = { ...DEFAULT_SETTINGS, ...settings };
  const site = SITES[design.site];
  const sim = createSim(design, { groundY: site.groundY });
  const natural = sim.naturalFrequency();
  const home = new Map(design.nodes.map((n) => [n.id, n]));
  const freq = set.freq || quakeFreq(natural);
  const lockedJoints = [...new Set(design.bars.filter((b) => b.locked).flatMap((b) => [b.a, b.b]))].map((id) => ({ id, y: nodeById(design, id).y }));
  const x0 = site.gap ? -3 : Math.min(0, ...design.nodes.map((n) => n.x)) - 1;
  const x1 = site.gap ? site.gap : Math.max(0, ...design.nodes.map((n) => n.x));
  // implicit steps damp fast swaying, so shaking needs finer ones to keep resonance honest
  const trial = { sim, h: kind === 'quake' ? 1 / 480 : 1 / 120, kind, set, natural, freq, status: 'running', reason: '', wind: 0, snow: 0, shakeX: 0, truck: null, sway: 0 };

  const roadY = (x) => { const r = sim.roadAt(x), g = site.groundY(x); return r && r.y > g - 0.6 ? Math.max(r.y, g > -1 ? g : -99) : g; };
  const end = (status, reason) => { if (trial.status === 'running') { trial.status = status; trial.reason = reason; } };

  trial.step = (dt) => {
    const t = sim.t, on = t - SETTLE, ramp = (s) => Math.max(0, Math.min(1, on / s));
    const loads = { gravity: Math.min(1, t / SETTLE) };
    if (kind === 'wind') {
      trial.wind = loads.wind = set.wind * ramp(3) * (1 + 0.1 * Math.sin(1.7 * t) * Math.sin(0.6 * t));   // gusts
    } else if (kind === 'snow') {
      trial.snow = ramp(4); loads.snow = set.snow * 1000 * trial.snow;
    } else if (kind === 'quake' && on > 0) {
      const w = 2 * Math.PI * freq, a = set.quake * G * ramp(1.5) * (on < secs ? 1 : 0);
      loads.quake = a * Math.sin(w * on);
      trial.shakeX = -a / (w * w) * Math.sin(w * on);
    } else if (kind === 'truck' && on > 0) {
      const back = x0 + TRUCK_SPEED * on, front = back + AXLE, f = set.truck * 1000 * G / 2;
      const ys = [back, front].map(roadY);
      trial.truck = { back, front, ys };
      loads.axles = [{ x: back, f }, { x: front, f }];
      if (ys.some((y) => y < -2.5)) end('failed', 'The truck fell into the gap.');
      else if (back > x1 + 0.5) end('passed', '');
    }
    sim.step(dt, loads);
    for (let i = 0; i < sim.nodes.length; i++) if (sim.nodes[i].joint != null) trial.sway = Math.max(trial.sway, t > SETTLE ? Math.hypot(sim.X[i] - home.get(sim.nodes[i].joint).x, sim.Y[i] - home.get(sim.nodes[i].joint).y) : 0);
    if (strict && sim.breaks.length) end('failed', 'A bar broke.');
    if (trial.sway > sag) end('failed', `The road sags more than ${sag * 100} cm.`);
    if (lockedJoints.some((l) => l.y - sim.jointPos(l.id)[1] > 1)) end('failed', lockedJoints.length > 3 ? 'It folded.' : 'The mission part came down.');
    if (design.bars.length && lockedJoints.length && sim.bars.some((b, i) => b.broken && design.bars[i].locked)) end('failed', 'A mission part broke.');
    if (kind !== 'truck' && on > secs + (kind === 'quake' ? 1 : 0)) end('passed', '');
  };
  return trial;
}
