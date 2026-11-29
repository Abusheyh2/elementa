// ATOM VIEW: animated spheres acting out an extraction equation.
// Generic choreography: each byproduct molecule (e.g. CO₂) is assembled at its main donor
// molecule (e.g. CO), which "grabs" the missing atoms from the ore; the target metal's atoms
// are left behind and gather into a glowing cluster.
import * as THREE from 'three';
import { parseEquation, colorOr, smooth, blackbodyHex, clamp } from './util.js';
import { ATOM_COLORS } from './data.js';
import { makeLabel, createParticles, disposeObject } from './stage.js';

const GUESS_PERIOD = { H: 1, He: 1, Li: 2, Be: 2, B: 2, C: 2, N: 2, O: 2, F: 2, Ne: 2, Na: 3, Mg: 3, Al: 3, Si: 3, P: 3, S: 3, Cl: 3, Ar: 3 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MAX_ATOMS = 40;
const GASES = new Set(['CO', 'CO2', 'SO2', 'SO3', 'O2', 'H2O', 'H2', 'Cl2', 'N2', 'F2', 'NO2', 'HCl']);
const plain = (f) => f.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));

function isLight(hex) {
  const c = new THREE.Color(hex);
  return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55;
}

function expand(terms, max, factor = 1) {
  const total = terms.reduce((s, t) => s + t.coef * t.atoms.length, 0) * factor;
  const useCoef = total <= max;
  const out = [];
  for (const t of terms) {
    const n = useCoef ? t.coef * factor : 1;
    for (let k = 0; k < n; k++) out.push(t);
  }
  return out;
}

export function createAtomView(el, lookup) {
  const eq = parseEquation(el.equation, el.symbol);
  if (!eq) return null;
  const target = el.symbol;

  const info = (sym) => lookup(sym) || {};
  const radius = (sym) => (sym === 'H' ? 0.24 : clamp(0.3 + 0.04 * ((info(sym).period ?? GUESS_PERIOD[sym] ?? 4) - 2), 0.3, 0.46));
  const atomColor = (sym) => ATOM_COLORS[sym] || colorOr(info(sym).color, '#b0b4c0');

  // ---- molecule layout (offsets in the same order as atoms) ----
  function layout(atoms) {
    const n = atoms.length;
    if (n === 1) return [V()];
    const bond = (a, b) => (radius(a) + radius(b)) * 0.92;
    if (n === 2) { const d = bond(atoms[0], atoms[1]); return [V(-d / 2), V(d / 2)]; }
    const counts = {};
    atoms.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
    const center = Object.keys(counts).find((s) => counts[s] === 1);
    if (center && n <= 7) {
      const out = []; let k = 0; const ring = n - 1;
      for (const a of atoms) {
        if (a === center) { out.push(V()); continue; }
        const ang = Math.PI + (k++ * Math.PI * 2) / ring;
        const d = bond(center, a);
        out.push(V(Math.cos(ang) * d, Math.sin(ang) * d * (ring > 2 ? 1 : 0), ring > 3 ? (k % 2 ? 0.25 : -0.25) : 0));
      }
      return out;
    }
    // two rows: first element on top, the rest below
    const first = atoms[0];
    const top = atoms.filter((a) => a === first).length; const bot = n - top;
    const sp = radius(first) * 1.7;
    let it = 0; let ib = 0;
    return atoms.map((a) => (a === first
      ? V((it++ - (top - 1) / 2) * sp, radius(first) * 0.8)
      : V((ib++ - (bot - 1) / 2) * sp, -radius(a) * 0.8, 0.12)));
  }
  const centroid = (list) => list.reduce((c, p) => c.add(p), V()).multiplyScalar(1 / Math.max(1, list.length));

  // ---- scene ----
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#170806');
  scene.add(new THREE.HemisphereLight('#ffe2c8', '#2a0e08', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(3, 6, 8); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 0.4, 11); camera.lookAt(0, -0.2, 0);
  const embers = createParticles(scene, { count: 90, additive: true });
  const geoCache = new Map();
  const geo = (r) => { if (!geoCache.has(r)) geoCache.set(r, new THREE.IcosahedronGeometry(r, 1)); return geoCache.get(r); };

  // ---- reactant instances (small equations are doubled so there is more to watch) ----
  const size = eq.reactants.reduce((s, t) => s + t.coef * t.atoms.length, 0);
  const factor = eq.balanced && size <= 14 ? 2 : 1;
  const reactants = expand(eq.reactants, MAX_ATOMS, factor);
  const ore = reactants.filter((t) => t.atoms.includes(target));
  const others = reactants.filter((t) => !t.atoms.includes(target));
  const atoms = [];
  const mols = [];
  const width = (t) => t.atoms.length * 0.55 + 0.5;
  const oreW = ore.reduce((s, t) => s + width(t), 0);
  let x = -oreW / 2;
  const placeMol = (t, pos, isOre) => {
    const offs = layout(t.atoms);
    const mol = { term: t, isOre, atoms: [] };
    t.atoms.forEach((sym, i) => {
      const r = radius(sym);
      const mat = new THREE.MeshLambertMaterial({ color: atomColor(sym), flatShading: true, transparent: true });
      const mesh = new THREE.Mesh(geo(r), mat);
      const label = makeLabel(sym, r * 1.1, isLight(atomColor(sym)) ? '#05070e' : '#ffffff');
      mesh.add(label);
      const p = pos.clone().add(offs[i]);
      const a = { sym, mol, mesh, r, keys: [{ t: 0, p: p.clone(), o: 1 }], used: false, seed: Math.random() * 10 };
      mesh.position.copy(p);
      scene.add(mesh);
      mol.atoms.push(a); atoms.push(a);
    });
    mols.push(mol);
  };
  for (const t of ore) { placeMol(t, V(x + width(t) / 2, 0.2, 0), true); x += width(t); }
  const R = Math.max(2.7, oreW / 2 + 1.6);
  others.forEach((t, i) => {
    const ang = Math.PI / 2 + (i + 0.5) * (Math.PI * 2) / others.length;
    placeMol(t, V(Math.cos(ang) * R, Math.sin(ang) * R * 0.62 + 0.2, (i % 2) * 0.6 - 0.3), false);
  });

  // ---- timeline ----
  const last = (a) => a.keys[a.keys.length - 1];
  const key = (a, t, p, o) => {
    const L = last(a);
    if (t < L.t) t = L.t;
    a.keys.push({ t, p: p.clone(), o: o ?? L.o });
  };
  const hold = (a, t) => { const L = last(a); if (t > L.t) a.keys.push({ t, p: L.p.clone(), o: L.o }); };

  const captions = [{ t: 0, text: `Inside the furnace, hot gas meets the ore: ${eq.text}` }];
  const products = expand(eq.products, MAX_ATOMS, factor);
  const byproducts = products.filter((t) => !t.atoms.every((a) => a === target));
  const targetCount = products.filter((t) => t.atoms.every((a) => a === target)).reduce((s, t) => s + t.atoms.length, 0);
  const avail = (m) => m.atoms.filter((a) => !a.used);
  const STEP = byproducts.length > 3 ? Math.max(0.45, 4.8 / byproducts.length) : 1.05; const T0 = 1.5;

  byproducts.forEach((prod, k) => {
    const need = {};
    prod.atoms.forEach((s) => { need[s] = (need[s] || 0) + 1; });
    const overlap = (m) => { const c = { ...need }; let n = 0; for (const a of avail(m)) if (c[a.sym] > 0) { c[a.sym]--; n++; } return n; };
    const donor = mols.filter((m) => overlap(m) > 0)
      .sort((a, b) => (a.isOre - b.isOre) || overlap(b) - overlap(a))[0]; // the reducer acts
    if (!donor) return;
    const taken = [];
    for (const a of avail(donor)) if (need[a.sym] > 0) { need[a.sym]--; a.used = true; taken.push(a); }
    const dc = centroid(taken.map((a) => last(a).p.clone()));
    const borrowed = [];
    for (const sym of Object.keys(need)) {
      while (need[sym] > 0) {
        const pool = atoms.filter((a) => !a.used && a.sym === sym)
          .sort((a, b) => (b.mol.isOre - a.mol.isOre) || (last(a).p.distanceTo(dc) - last(b).p.distanceTo(dc)));
        if (!pool.length) break;
        pool[0].used = true; borrowed.push(pool[0]); need[sym]--;
      }
    }
    const t0 = T0 + k * STEP;
    const bc = borrowed.length ? centroid(borrowed.map((a) => last(a).p.clone())) : dc;
    const at = dc.clone().lerp(bc, 0.5);
    const offs = layout(prod.atoms);
    const group = [...taken, ...borrowed];
    const slots = prod.atoms.map((s, i) => ({ s, p: offs[i], free: true }));
    const gas = GASES.has(plain(prod.formula));
    const drift = gas ? V((at.x >= 0 ? 1 : -1) * 1.2, 4.2, 0.5) : V((at.x >= 0 ? 1 : -1) * 4.5, -1.2, 0.5);
    for (const a of group) {
      const slot = slots.find((sl) => sl.free && sl.s === a.sym) || slots.find((sl) => sl.free) || { p: V() };
      slot.free = false;
      const dest = at.clone().add(slot.p);
      const start = borrowed.includes(a) ? t0 + 0.35 : t0;
      hold(a, start);
      key(a, t0 + 0.95, dest);
      key(a, t0 + 1.25, dest);
      key(a, t0 + 3.0, dest.clone().add(drift), 0);
    }
    const stolen = borrowed.filter((a) => a.mol.isOre);
    const counts = {};
    stolen.forEach((a) => { counts[a.sym] = (counts[a.sym] || 0) + 1; });
    const list = Object.entries(counts).map(([sym, n]) => `${n} ${sym}`).join(' + ');
    const same = byproducts.filter((p) => p.formula === prod.formula);
    const nth = same.length > 1 ? ` (${byproducts.slice(0, k).filter((p) => p.formula === prod.formula).length + 1}/${same.length})` : '';
    const fate = gas ? `${prod.formula} gas escapes` : `${prod.formula} forms slag`;
    const what = list && stolen[0] ? `${donor.term.formula} takes ${list} from ${stolen[0].mol.term.formula} → ${fate}${nth}` : `${fate}${nth}`;
    captions.push({ t: t0, text: what });
  });

  const tf = T0 + byproducts.length * STEP + 0.5;
  const metal = atoms.filter((a) => !a.used && a.sym === target).slice(0, Math.max(1, targetCount || 99));
  const cols = Math.ceil(Math.sqrt(metal.length));
  metal.forEach((a, i) => {
    a.used = true; a.metal = true;
    const cx = (i % cols) - (cols - 1) / 2; const cy = Math.floor(i / cols);
    hold(a, tf);
    key(a, tf + 1.2, V(cx * a.r * 1.9, -1.7 + cy * a.r * 1.7, 0));
  });
  for (const a of atoms) if (!a.used) { hold(a, tf); key(a, tf + 0.8, last(a).p, 0); }
  captions.push({ t: tf, text: `${metal.length} ${target} atom${metal.length === 1 ? '' : 's'} left behind: liquid ${String(el.name || target).toLowerCase()} trickles down.` });
  const duration = tf + 2.6;

  // ---- playback ----
  const hot = new THREE.Color(blackbodyHex(1900));
  const metalColor = new THREE.Color(colorOr(el.color, '#c0c4cc'));
  let time = 0; let emberT = 0;
  function sample(a, t) {
    const K = a.keys;
    if (t <= K[0].t) return K[0];
    for (let i = 1; i < K.length; i++) {
      if (t <= K[i].t) {
        const A = K[i - 1]; const B = K[i];
        const f = B.t > A.t ? smooth((t - A.t) / (B.t - A.t)) : 1;
        return { p: A.p.clone().lerp(B.p, f), o: A.o + (B.o - A.o) * f };
      }
    }
    return K[K.length - 1];
  }

  function update(dt) {
    time += dt;
    const intro = smooth(time / 0.6);
    for (const a of atoms) {
      const s = sample(a, time);
      const jit = a.metal && time > tf + 1.2 ? 0.015 : 0.05;
      a.mesh.position.set(
        s.p.x + Math.sin(time * 23 + a.seed) * jit,
        s.p.y + Math.cos(time * 19 + a.seed * 2) * jit,
        s.p.z,
      );
      a.mesh.scale.setScalar(intro);
      a.mesh.material.opacity = s.o;
      a.mesh.visible = s.o > 0.02;
      a.mesh.children[0].material.opacity = s.o;
      if (a.metal && time > tf) {
        const g = 0.5 + 0.5 * Math.sin(time * 6);
        a.mesh.material.color.copy(metalColor).lerp(hot, 0.55 + g * 0.25);
        a.mesh.material.emissive.copy(hot).multiplyScalar(0.25 + 0.2 * g);
      }
    }
    emberT += dt;
    while (emberT > 0.06) {
      emberT -= 0.06;
      embers.spawn({ x: (Math.random() - 0.5) * 12, y: -3.5, z: -2 - Math.random() * 2, vy: 1 + Math.random() * 1.5, vx: (Math.random() - 0.5) * 0.4, life: 3, size: 0.06, color: Math.random() < 0.5 ? '#ff7a1a' : '#ffcc4e' });
    }
    embers.update(dt);
    camera.position.x = Math.sin(time * 0.35) * 1.1;
    camera.lookAt(0, -0.2, 0);
    return time;
  }

  function caption(t = time) {
    let c = captions[0].text;
    for (const e of captions) if (t >= e.t) c = e.text;
    return c;
  }

  return {
    scene, camera, duration, equation: eq.text, update, caption,
    get time() { return time; },
    reset() { time = 0; },
    dispose() { disposeObject(scene); geoCache.forEach((g) => g.dispose()); },
  };
}
