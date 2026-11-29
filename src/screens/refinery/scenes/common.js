// Small helpers shared by the scene modules.
import * as THREE from 'three';
import { DRAPER_K, mixHex, blackbodyHex } from '../util.js';

/** Box stretched between two points (pipes, troughs, wires). */
export function pipeBetween(a, b, thick, mat) {
  const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, len), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B);
  return m;
}

/** Tiny scheduler driven by the (possibly sped-up) scene clock. */
export function createTimers() {
  let list = [];
  return {
    after(sec, fn) { list.push({ t: sec, fn }); },
    update(dt) {
      if (!list.length) return;
      const due = [];
      list = list.filter((x) => { x.t -= dt; if (x.t <= 0) { due.push(x); return false; } return true; });
      due.forEach((x) => x.fn());
    },
    clear() { list = []; },
  };
}

export function glowName(K) {
  if (K < DRAPER_K) return 'no visible glow';
  if (K < 1000) return 'a dull red glow';
  if (K < 1250) return 'cherry red';
  if (K < 1450) return 'bright orange';
  if (K < 1700) return 'yellow';
  return 'white-hot';
}

/** Gauge fill color for hot things: cool slate -> black-body colors. */
export const hotGaugeColor = (K) => (K < 800 ? mixHex('#4a5578', '#7a1a08', Math.max(0, (K - 300) / 500)) : blackbodyHex(K));
/** Gauge fill color for cryogenic temperatures: icy blue when cold. */
export const coldGaugeColor = (K) => mixHex('#bff0ff', '#4a6aa8', Math.min(1, K / 300));

export function shortOre(el) {
  const s = String(el.ore || 'ore').split(/[,(;]/)[0].trim();
  return s.length > 18 ? 'ore' : s.toLowerCase();
}

export const fmtK = (K) => `${Math.round(K)} K`;
