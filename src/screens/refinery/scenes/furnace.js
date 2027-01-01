// Blast furnace diorama (method 'smelting'): load ore, add coke + limestone, heat, atom view, tap, skim, cool.
import * as THREE from 'three';
import { lambert, basic, box, cyl, createParticles, makeLabel } from '../stage.js';
import { platform, pile, createThrower, cutawayShell, cutawayRing, arcGroup, moltenColors, bakeStatic } from '../kit.js';
import { createAtomView } from '../atomview.js';
import {
  clamp, lerp, smooth, colorOr, mixHex, blackbodyHex, glowIntensity, targetTemp, createHeater, createBandScore, DRAPER_K,
} from '../util.js';
import { pipeBetween, createTimers, glowName, hotGaugeColor, shortOre, fmtK } from './common.js';

const CUT = 1.415;                 // cut-away opening faces the default camera
const LEN = Math.PI * 1.5;
const THICK = 0.28;
const CAM = { pos: [8, 6.5, 11], target: [0, 2.2, 0] };
const CAM_ZOOM = { pos: [2.2, 2.3, 3.0], target: [0, 1.7, 0] };
const CAM_TAP = { pos: [6.6, 3.4, 6.6], target: [2.5, 0.5, 0.7] };
const SLICE_H = 0.3;
const SLAG_DENSITY = 2.8;

// Outer radius of the furnace wall at height y (hearth, bosh, stack, throat).
function rOuter(y) {
  if (y < 1.2) return 1.5;
  if (y < 2.0) return lerp(1.5, 1.85, (y - 1.2) / 0.8);
  if (y < 4.6) return lerp(1.85, 1.15, (y - 2.0) / 2.6);
  return 1.15;
}
const rInner = (y) => rOuter(y) - THICK - 0.02;

// The reactive metal in a displacement equation, e.g. "TiCl₄ + 2Mg → Ti + 2MgCl₂" → "magnesium".
const REDUCERS = { Cl: 'chlorine', La: 'lanthanum', Mg: 'magnesium', Al: 'aluminium', Ca: 'calcium', Na: 'sodium', K: 'potassium', Li: 'lithium', Zn: 'zinc', Fe: 'iron', C: 'carbon', H: 'hydrogen' };
function reducerOf(eq) {
  const left = String(eq || '').split('→')[0];
  if (/SO₂/.test(left)) return 'sulfur dioxide';
  for (const [sym, word] of Object.entries(REDUCERS)) {
    // a standalone reactant like "2Mg", "3H₂" or "Cl₂" (not part of a compound such as "MgCl₂")
    if (new RegExp(`(^|[\\s+\\d])${sym}[₀-₉]*(?=\\s|$)`).test(left)) return word;
  }
  return 'reactive metal';
}

export function buildFurnace(stage, el, { lookup, sfx }) {
  const W = stage.world;
  const timers = createTimers();
  const oreColor = colorOr(el.oreColor, '#7a5a48');
  const flame = colorOr(el.flame, '#ff9a3a');
  const metalHex = colorOr(el.color, '#b8bcc4');
  const meltK = Number(el.meltK) || 1200;
  const targetK = Math.max(600, targetTemp(meltK)); // reduction needs a hot furnace even for low-melting metals
  const maxK = Math.round(targetK * 1.3);
  const bandW = Math.max(50, Math.round((targetK - 300) * 0.07));
  const band = [targetK - bandW, targetK + bandW];
  const name = el.name || el.symbol;
  const lname = name.toLowerCase();
  const ore = shortOre(el);
  const sulfide = /^\d*[A-Z][a-z]?[₀-₉]*S[₀-₉]* \+/.test(el.equation || '');   // Cu₂S, HgS, PbS, Sb₂S₃: no oxygen to steal
  const metalDensity = Number(el.density) || 7;
  const slagOnTop = metalDensity > SLAG_DENSITY;
  const liquidAtRoom = meltK < 295;

  platform(W);

  // ---------------- furnace body ----------------
  const brick = lambert('#a4493a');
  const refractory = lambert('#4a2a22', { side: THREE.BackSide, emissive: new THREE.Color('#000000') });
  const section = lambert('#c8784a', { side: THREE.DoubleSide });
  const steel = lambert('#3a3f58');
  const steelD = lambert('#3a3f58', { side: THREE.DoubleSide });
  const body = new THREE.Group();
  for (const [y0, y1] of [[0, 1.2], [1.2, 2.0], [2.0, 4.6], [4.6, 5.1]]) {
    body.add(cutawayShell({ y0, y1, r0: rOuter(y0), r1: rOuter(y1), thick: THICK, start: CUT, len: LEN, outer: brick, inner: refractory, cut: section }));
  }
  body.add(cutawayRing({ y: 5.1, rIn: 1.15 - THICK, rOut: 1.15, start: CUT, len: LEN, mat: steelD }));
  body.add(cutawayRing({ y: 0.02, rIn: 0, rOut: 1.5, start: 0, len: Math.PI * 2, mat: lambert('#2a1712') }));
  // steel bands
  for (const y of [0.6, 1.6, 2.8, 3.8, 4.9]) {
    const r = rOuter(y) + 0.04;
    body.add(cyl(r, r, 0.1, 8, steelD, 0, y, 0, true, CUT, LEN));
  }
  // uptake pipes + exhaust
  const upMat = lambert('#545a72');
  const uptakes = [];
  for (const th of [3.3, 5.0]) {
    const x = Math.sin(th) * 0.8; const z = Math.cos(th) * 0.8;
    body.add(box(0.36, 1.5, 0.36, upMat, x, 5.8, z));
    uptakes.push(new THREE.Vector3(x, 6.6, z));
  }
  body.add(pipeBetween([uptakes[0].x, 6.5, uptakes[0].z], [uptakes[1].x, 6.5, uptakes[1].z], 0.36, upMat));
  const chimney = new THREE.Vector3().addVectors(uptakes[0], uptakes[1]).multiplyScalar(0.5);
  body.add(box(0.42, 0.5, 0.42, upMat, chimney.x, 6.8, chimney.z));
  W.add(body);

  // bustle pipe (hot-blast ring) + tuyeres with flames
  const bustle = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.13, 5, 18, LEN - 0.3), steel);
  const bustleG = arcGroup(bustle, CUT + 0.15); bustleG.position.y = 1.95; W.add(bustleG);
  const flameMat = basic(flame, { transparent: true, opacity: 0.92 });
  const flames = [];
  const N_TUY = 6;
  for (let i = 0; i < N_TUY; i++) {
    const th = CUT + 0.35 + (i * (LEN - 0.7)) / (N_TUY - 1);
    const s = Math.sin(th); const c = Math.cos(th);
    W.add(pipeBetween([s * 2.15, 1.9, c * 2.15], [s * 1.5, 1.35, c * 1.5], 0.12, steel));
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 5), flameMat);
    f.position.set(s * 1.05, 1.35, c * 1.05);
    f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-s, 0, -c));
    W.add(f); flames.push(f);
  }

  // bellows (blows air into the bustle pipe)
  const wood = lambert('#8a5a34'); const leather = lambert('#4a2c1c');
  const BX = 3.7; const BZ = -2.5;
  W.add(box(1.8, 0.5, 1.1, lambert('#3a2a20'), BX, 0.25, BZ));
  W.add(box(1.8, 0.1, 1.1, wood, BX, 0.55, BZ));
  const lid = new THREE.Group(); lid.position.set(BX + 0.9, 0.6, BZ);
  const lidBoard = box(1.8, 0.1, 1.1, wood, -0.9, 0.05, 0);
  lid.add(lidBoard);
  lid.add(box(0.12, 0.7, 0.12, wood, -1.55, 0.4, 0)); // handle
  const bag = box(1.6, 1, 0.95, leather, BX + 0.05, 0.6, BZ);
  W.add(lid, bag);
  const tip = [BX - 1.0, 0.55, BZ + 0.0];
  const hub = [Math.sin(2.29) * 2.15, 0.55, Math.cos(2.29) * 2.15];
  W.add(pipeBetween(tip, hub, 0.18, steel));
  W.add(pipeBetween(hub, [hub[0], 1.95, hub[2]], 0.18, steel));
  let bellow = 0;

  // ---------------- piles + thrower ----------------
  const piles = {
    ore: pile(W, -3.4, 3.0, oreColor, 26),
    coke: pile(W, -4.9, 0.4, '#24242a', 20),
    lime: pile(W, -4.4, -2.2, '#e8e4d8', 18),
  };
  // Displacement runs in the same furnace, but a reactive metal (Mg, Al, Ca, Na) does the work instead of coke.
  const displacement = el.method === 'displacement';
  const reducer = displacement ? reducerOf(el.equation) : 'coke';
  const pileLabels = [['ore', ore], ['coke', reducer], ['lime', displacement ? 'flux' : 'limestone']];
  for (const [k, txt] of pileLabels) {
    const p = piles[k].top(); const lab = makeLabel(txt, 0.32, '#e8ecff');
    lab.position.set(p.x, p.y + 0.6, p.z); W.add(lab);
  }
  const thrower = createThrower(W, 90);
  const THROAT = new THREE.Vector3(0, 5.3, 0);

  // ---------------- charge layers inside ----------------
  const charge = new THREE.Group(); W.add(charge);
  const slices = [];
  function addSlice(kind) {
    const i = slices.length;
    const y0 = 1.45 + i * SLICE_H; const y1 = y0 + SLICE_H;
    const color = kind === 'ore' ? oreColor : kind === 'coke' ? '#2a2a30' : '#ddd8c8';
    const mat = lambert(color, { emissive: new THREE.Color('#000000') });
    const m = cyl(rInner(y1), rInner(y0), SLICE_H, 8, mat, 0, (y0 + y1) / 2, 0);
    m.scale.set(0.9, 0.01, 0.9);
    charge.add(m);
    slices.push({ m, kind, mat, grow: 0, y0 });
  }

  // molten pool in the hearth
  const poolMat = lambert(metalHex, { emissive: new THREE.Color('#000000') });
  const pool = cyl(1.18, 1.18, 1, 8, poolMat, 0, 0.05, 0);
  pool.geometry.translate(0, 0.5, 0);
  pool.scale.y = 0.001; pool.visible = false;
  W.add(pool);
  let poolLevel = 0; // 0..1 (≈ 0.9 world units)

  const fireLight = new THREE.PointLight('#ff8a3a', 0, 12, 1.6);
  fireLight.position.set(0, 1.9, 0.3);
  W.add(fireLight);

  // ---------------- trough + mould ----------------
  const sand = lambert('#c9a46a');
  const MX = 3.4; const MZ = 1.3; const MW = 1.3; const MD = 0.9; const MH = 0.5;
  const tap = [Math.sin(1.75) * 1.5, 0.8, Math.cos(1.75) * 1.5];
  const trEnd = [MX - 0.35, 0.68, MZ - 0.2];
  W.add(pipeBetween([tap[0], tap[1] - 0.1, tap[2]], [trEnd[0], trEnd[1] - 0.1, trEnd[2]], 0.26, sand));
  const runner = pipeBetween(tap, trEnd, 0.12, basic('#ffffff'));
  runner.visible = false; W.add(runner);
  W.add(box(MW + 0.3, 0.08, MD + 0.3, sand, MX, 0.04, MZ));
  W.add(box(0.15, MH, MD + 0.3, sand, MX - MW / 2 - 0.075, MH / 2, MZ));
  W.add(box(0.15, MH, MD + 0.3, sand, MX + MW / 2 + 0.075, MH / 2, MZ));
  W.add(box(MW, MH, 0.15, sand, MX, MH / 2, MZ - MD / 2 - 0.075));
  W.add(box(MW, MH, 0.15, sand, MX, MH / 2, MZ + MD / 2 + 0.075));
  const FILL_Y0 = 0.08; const FILL_LINE = 0.36;  // fill 1.0 reaches this depth
  const fillLine = box(MW, 0.03, 0.03, basic('#ffd166'), MX, FILL_Y0 + FILL_LINE, MZ + MD / 2 - 0.01);
  fillLine.visible = false; W.add(fillLine);
  const ingotMat = lambert(metalHex, { emissive: new THREE.Color('#000000') });
  const ingot = box(MW - 0.02, 1, MD - 0.02, ingotMat, MX, FILL_Y0, MZ);
  ingot.geometry.translate(0, 0.5, 0); ingot.scale.y = 0.001; ingot.visible = false;
  const slagMat = lambert('#8f8676', { emissive: new THREE.Color('#000000') });
  const slag = box(MW - 0.04, 1, MD - 0.04, slagMat, MX, FILL_Y0, MZ);
  slag.geometry.translate(0, 0.5, 0); slag.scale.y = 0.001; slag.visible = false;
  const stream = cyl(0.06, 0.06, 1, 5, basic('#ffffff'), trEnd[0], 0, trEnd[2]);
  stream.geometry.translate(0, -0.5, 0); stream.visible = false;
  W.add(ingot, slag, stream);
  const mouldLabel = makeLabel('mould', 0.3, '#e8ecff'); mouldLabel.position.set(MX, 1.0, MZ + 0.6); W.add(mouldLabel);
  let fill = 0;
  let pourT = 0;
  const ingotLabel = makeLabel(el.symbol, 0.6, '#ffd166');
  ingotLabel.visible = false; W.add(ingotLabel);

  // ---------------- particles ----------------
  const sparks = createParticles(W, { count: 260, additive: true });
  const smoke = createParticles(W, { count: 90, opacity: 0.55 });

  // ---------------- atom view ----------------
  const atom = createAtomView(el, lookup);

  // ---------------- temperature visuals ----------------
  let T = 300; let fire = 0;
  const tmpC = new THREE.Color(); const tmpE = new THREE.Color();
  function applyTemp() {
    const g = blackbodyHex(T); const I = glowIntensity(T);
    tmpE.set(g);
    refractory.emissive.copy(tmpE).multiplyScalar(I * 0.75);
    for (const s of slices) {
      const k = s.kind === 'coke' ? 1.0 : s.kind === 'ore' ? 0.55 : 0.35;
      s.mat.emissive.copy(tmpE).multiplyScalar(I * k + (s.kind === 'coke' ? fire * 0.25 : 0));
    }
    const mc = moltenColors(el, T);
    poolMat.color.set(mc.color); poolMat.emissive.set(mc.emissive).multiplyScalar(mc.intensity * 0.9);
    fireLight.color.set(I > 0.05 ? g : flame);
    fireLight.intensity = (slices.length ? 3 : 0) + fire * 10 + I * 38;
  }

  // ---------------- step helpers ----------------
  function throwBatch(kind, n, onDone) {
    const from = piles[kind].top();
    const color = kind === 'ore' ? oreColor : kind === 'coke' ? '#2a2a30' : '#e8e4d8';
    let landed = 0;
    for (let i = 0; i < n; i++) {
      thrower.throw({
        from: from.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6)),
        to: THROAT.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)),
        color: mixHex(color, '#000000', Math.random() * 0.2), dur: 0.75, delay: i * 0.07, arc: 1.8, size: 0.2 + Math.random() * 0.1,
        onLand: () => { if (++landed === n) onDone(); },
      });
    }
    sfx.place();
  }

  function quotaStep({ title, text, items }) {
    let landed = 0;
    const total = items.reduce((s, it) => s + it.quota, 0);
    const counts = {};
    return {
      title, text,
      controls: items.map((it, i) => ({ id: it.id, label: it.label, primary: i === 0 })),
      enter() { items.forEach((it) => { counts[it.id] = 0; }); },
      action(id, api) {
        const it = items.find((x) => x.id === id);
        if (!it || counts[id] >= it.quota) return;
        counts[id]++;
        api.blip(counts[id] * 2 + (it.semi || 0));
        piles[it.pile].take(counts[id] / it.quota);
        if (counts[id] >= it.quota) api.disable(id);
        throwBatch(it.pile, 5, () => {
          addSlice(it.pile);
          landed++;
          api.progress(landed / total);
          if (landed >= total) timers.after(0.35, () => api.next());
        });
      },
    };
  }

  const heatText = `${name} melts at ${fmtK(meltK)}. Pump the bellows to blow air on the ${displacement ? 'charge' : 'coke'} and keep the heat in the green band (${band[0]}–${band[1]} K).`
    + (targetK < DRAPER_K ? ` That is below the Draper point (798 K), so molten ${lname} barely glows!` : ` At that heat the furnace glows ${glowName(targetK)}.`);

  const gauge = {
    label: 'Temp', min: 300, max: maxK, band, color: hotGaugeColor,
    markers: [
      { k: meltK, label: `${el.symbol} melts`, hl: true },
      ...(DRAPER_K < maxK ? [{ k: DRAPER_K, label: 'glow' }] : []),
    ],
  };

  let heater = null;
  let afterAtom = false; // charge fully melted (after the reaction step)

  const steps = [
    quotaStep({
      title: 'Load the ore',
      text: `Drop ${el.ore ? el.ore.toLowerCase() : 'ore'} into the throat at the top of the furnace. This ore holds the ${lname}, locked up with ${sulfide ? 'sulfur' : 'oxygen'}.`,
      items: [{ id: 'ore', label: `Drop ${ore}`, quota: 4, pile: 'ore' }],
    }),
    quotaStep({
      title: displacement ? `Add ${reducer} + flux` : 'Add coke + limestone',
      text: displacement
        ? `${reducer[0].toUpperCase() + reducer.slice(1)} is more reactive than ${lname}, so it grabs the oxygen or halogen and leaves ${lname} behind. The flux melts the waste into slag.`
        : sulfide ? 'Coke (nearly pure carbon) is the fuel. Limestone grabs sand and rock and turns it into slag.'
        : 'Coke (nearly pure carbon) is the fuel and makes the carbon monoxide that steals oxygen. Limestone grabs sand and rock and turns it into slag.',
      items: [
        { id: 'coke', label: `Add ${reducer}`, quota: 3, pile: 'coke' },
        { id: 'lime', label: displacement ? 'Add flux' : 'Add limestone', quota: 2, pile: 'lime', semi: 5 },
      ],
    }),
    {
      title: 'Heat it up',
      text: heatText,
      gauge,
      controls: [{ id: 'pump', label: 'Pump bellows', primary: true, hold: true }],
      enter(api) {
        heater = createHeater({ max: maxK });
        heater.set(T);
        this.score = createBandScore(band[0], band[1]);
        this.prog = 0; this.pumpT = 0;
        api.temp(T);
      },
      action(id, api) { this.pump(api); },
      pump(api) {
        heater.pump(); bellow = 1; this.pumpT = 0;
        api.blip(Math.round(((T - 300) / (maxK - 300)) * 12));
      },
      update(dt, api) {
        if (api.held('pump')) { this.pumpT += dt; if (this.pumpT > 1 / 6) this.pump(api); }
        T = heater.update(dt); fire = heater.fire;
        const inside = this.score.update(T, dt);
        if (inside) this.prog += dt / 5;
        api.progress(this.prog); api.temp(T);
        if (inside) api.status('Perfect! Hold it in the band.', 'good');
        else if (T > band[1]) api.status(displacement ? 'Too hot! Ease off the bellows.' : 'Too hot! You are burning extra coke.', 'bad');
        else api.status(T > band[0] - 200 ? 'Almost there, keep pumping.' : 'Keep pumping the bellows!', 'warn');
        if (this.prog >= 1) { api.score(this.score.score, 14, 'heat'); api.next(); }
      },
      auto(dt, api) { api.hold('pump', T < targetK); },
    },
    {
      title: 'Reaction: atom view',
      text: atom ? 'Zooming into the furnace to watch the atoms swap partners.' : sulfide ? `${/SO₂/.test(el.equation) ? 'Oxygen in the air blast carries the sulfur away as sulfur dioxide gas' : 'Added iron takes the sulfur'}; liquid ${lname} trickles down into the hearth.`
        : `Carbon monoxide pulls the oxygen out of the ${ore}; liquid ${lname} trickles down into the hearth.`,
      gauge,
      controls: atom ? [{ id: 'skip', label: 'Skip' }] : [],
      enter(api) {
        api.temp(T);
        this.phase = 'fly'; this.t = 0;
        stage.flyTo(CAM_ZOOM.pos, CAM_ZOOM.target, 1.3, () => {
          if (!atom) { this.phase = 'melt'; return; }
          stage.flash('#fff3d6'); sfx.fizz();
          atom.reset(); stage.setView(atom);
          api.banner(`<span class="hd">Atom view</span><b>${escapeHtml(atom.equation)}</b>`);
          this.phase = 'atom';
        });
      },
      action(id) { if (id === 'skip' && this.phase === 'atom') this.t = atom.duration; },
      update(dt, api) {
        this.t += this.phase === 'fly' ? 0 : dt;
        const dur = atom ? atom.duration : 4;
        const f = clamp(this.t / dur);
        meltCharge(f);
        api.progress(f);
        if (this.phase === 'atom') {
          atom.update(dt);
          api.text(atom.caption());
          if (this.t >= dur) this.finish(api);
        } else if (this.phase === 'melt' && this.t >= dur) this.finish(api);
      },
      finish(api) {
        this.phase = 'out';
        meltCharge(1);
        if (atom) { stage.flash('#fff3d6'); stage.setView(null); }
        api.banner(null);
        stage.flyTo(CAM.pos, CAM.target, 1.1, () => api.next());
      },
      auto() {},
    },
    {
      title: 'Tap the furnace',
      text: `Hold to let the molten ${lname} run into the sand mould. Stop at the gold fill line, then plug the taphole.`,
      controls: [{ id: 'pour', label: 'Hold to pour', primary: true, hold: true }, { id: 'plug', label: 'Plug taphole' }],
      enter(api) {
        fill = 0; this.plugged = false;
        api.disable('plug');
        fillLine.visible = true;
        stage.flyTo(CAM_TAP.pos, CAM_TAP.target, 1.0);
      },
      action(id, api) {
        if (id === 'plug' && !this.plugged) this.plug(api);
      },
      plug(api, overflow = false) {
        this.plugged = true;
        api.hold('pour', false);
        api.disable('pour'); api.disable('plug');
        const s = clamp(1 - Math.abs(fill - 1) * 2.5);
        api.score(s, 10, 'pour');
        api.status(overflow ? 'It overflowed the mould!' : s > 0.85 ? 'Right on the line!' : fill < 1 ? 'A bit short of the line.' : 'A bit over the line.', s > 0.85 ? 'good' : overflow ? 'bad' : 'warn');
        timers.after(0.8, () => api.next());
      },
      update(dt, api) {
        const pouring = !this.plugged && api.held('pour') && poolLevel > 0.02;
        if (pouring) {
          fill += dt * 0.34;
          poolLevel = Math.max(0, poolLevel - dt * 0.2);
          pourT -= dt;
          if (pourT <= 0) { sfx.pour(); pourT = 0.6; }
          if (fill > 0.25) api.disable('plug', false);
          if (fill > 1.2) { spill(); this.plug(api, true); }
        }
        setPour(pouring);
        api.progress(clamp(fill));
      },
      auto(dt, api) {
        if (this.plugged) return;
        if (fill < 1) api.hold('pour', true); else api.press('plug');
      },
    },
    {
      title: 'Skim the slag',
      text: slagOnTop
        ? `Slag (about ${SLAG_DENSITY} g/cm³) floats on top because it is less dense than ${lname} (${metalDensity} g/cm³). Skim it off to leave clean metal.`
        : `Here the slag (about ${SLAG_DENSITY} g/cm³) is denser than ${lname} (${metalDensity} g/cm³), so it sinks. Drain it off to leave clean metal.`,
      controls: [{ id: 'skim', label: slagOnTop ? 'Skim slag' : 'Drain slag', primary: true }],
      enter() { this.t = -1; },
      action(id, api) { if (this.t < 0) { this.t = 0; sfx.place(); api.disable('skim'); } },
      update(dt, api) {
        if (this.t < 0) return;
        this.t += dt;
        const f = clamp(this.t / 0.8);
        slag.position.x = MX + smooth(f) * 1.6;
        slag.position.y = FILL_Y0 + (slagOnTop ? fillMetalH() : 0) + Math.sin(f * Math.PI) * 0.4;
        slag.scale.x = 1 - f * 0.6;
        if (!slagOnTop) ingot.position.y = FILL_Y0 + (1 - f) * fillSlagH();
        api.progress(f);
        if (f >= 1) { slag.visible = false; api.next(); }
      },
    },
    {
      title: liquidAtRoom ? 'Let it cool' : 'Cool the ingot',
      text: liquidAtRoom
        ? `${name} melts at only ${fmtK(meltK)}, so it stays liquid even at room temperature.`
        : `The ${lname} cools from ${glowName(targetK)} back to its own color.`,
      enter() { this.t = 0; ingotLabel.visible = false; },
      update(dt, api) {
        this.t += dt;
        const f = clamp(this.t / 3);
        const K = lerp(targetK, 320, smooth(f));
        const mc = moltenColors(el, K);
        ingotMat.color.set(mc.color); ingotMat.emissive.set(mc.emissive).multiplyScalar(mc.intensity * 0.8);
        if (f > 0.6 && !liquidAtRoom) {
          const g = smooth((f - 0.6) / 0.4);
          ingot.position.y = FILL_Y0 + g * 0.7;
          ingot.rotation.y = g * 0.6;
          ingotLabel.visible = true;
          ingotLabel.position.set(MX, FILL_Y0 + g * 0.7 + fillMetalH() + 0.5, MZ);
        }
        api.progress(f);
        if (f >= 1 && !this.done) { this.done = true; timers.after(0.4, () => api.next()); }
      },
    },
  ];

  // ---------------- helpers used by steps ----------------
  function meltCharge(f) {
    if (afterAtom && f < 1) return;
    for (let i = 0; i < slices.length; i++) {
      const s = slices[i];
      const local = clamp(f * 1.6 - i * 0.08);
      const keep = s.kind === 'coke' ? 1 - local * 0.5 : 1 - local;
      s.m.scale.y = Math.max(0.001, keep);
      s.m.position.y = s.y0 + (SLICE_H * keep) / 2 - (1 - keep) * (i * SLICE_H * 0.5);
      s.m.visible = keep > 0.02;
    }
    poolLevel = Math.max(poolLevel, 0.15 + f * 0.75);
    if (f >= 1) afterAtom = true;
  }
  const fillMetalH = () => FILL_LINE * clamp(fill, 0, 1.25) * 0.85;
  const fillSlagH = () => FILL_LINE * clamp(fill, 0, 1.25) * 0.15;
  function setPour(on) {
    runner.visible = on; stream.visible = on;
    const mc = moltenColors(el, targetK);
    runner.material.color.set(mc.color); stream.material.color.set(mc.color);
    const mH = fillMetalH(); const sH = fillSlagH();
    ingot.visible = fill > 0.01; slag.visible = fill > 0.01;
    ingot.scale.y = Math.max(0.001, mH); slag.scale.y = Math.max(0.001, sH);
    ingot.position.y = FILL_Y0 + (slagOnTop ? 0 : sH);
    slag.position.y = FILL_Y0 + (slagOnTop ? mH : 0);
    ingotMat.color.set(mc.color); ingotMat.emissive.set(mc.emissive).multiplyScalar(mc.intensity * 0.8);
    slagMat.emissive.set(mc.emissive).multiplyScalar(mc.intensity * 0.25);
    const top = FILL_Y0 + mH + sH;
    stream.position.y = trEnd[1];
    stream.scale.y = Math.max(0.01, trEnd[1] - top);
    if (on && Math.random() < 0.5) {
      sparks.spawn({ x: trEnd[0], y: top + 0.05, z: trEnd[2], vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 1.5, gravity: 5, life: 0.6, size: 0.05, color: Math.random() < 0.5 ? flame : mc.emissive });
    }
  }
  function spill() {
    for (let i = 0; i < 30; i++) sparks.spawn({ x: MX + (Math.random() - 0.5) * MW, y: 0.6, z: MZ + MD / 2, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 2, vz: 1 + Math.random(), gravity: 6, life: 1, size: 0.07, floor: 0.05, color: flame });
    sfx.boom();
  }

  bakeStatic(W, [refractory, poolMat, flameMat, lid, bag, runner, fillLine, ingot, slag, stream]);

  // ---------------- per-frame ----------------
  let sparkT = 0; let smokeT = 0;
  function update(dt, t) {
    timers.update(dt);
    thrower.update(dt);
    // grow freshly added slices
    for (const s of slices) if (s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 4); s.m.scale.set(0.9 + 0.1 * s.grow, Math.max(0.01, s.grow), 0.9 + 0.1 * s.grow); }
    applyTemp();
    // flames
    const fl = 0.35 + fire * 1.4 + glowIntensity(T) * 0.5;
    flames.forEach((f, i) => { const k = fl * (0.8 + 0.25 * Math.sin(t * 17 + i * 2.1)); f.scale.set(1 + fire * 0.4, k, 1 + fire * 0.4); f.visible = slices.length > 0 || fire > 0.05; });
    // bellows
    bellow = Math.max(0, bellow - dt * 3);
    const open = 0.32 - bellow * 0.26;
    lid.rotation.z = -open;
    bag.scale.y = Math.max(0.05, 0.9 * Math.sin(open)); bag.position.y = 0.6 + bag.scale.y / 2;
    // pool
    pool.visible = poolLevel > 0.01;
    pool.scale.y = Math.max(0.001, poolLevel * 0.9);
    // sparks from the throat, flame-colored (flame test color of the element)
    const I = glowIntensity(T);
    sparkT += dt * (fire * 50 + I * 30);
    while (sparkT > 1) {
      sparkT -= 1;
      const g = Math.random();
      sparks.spawn({ x: (Math.random() - 0.5) * 0.8, y: 5.2, z: (Math.random() - 0.5) * 0.8, vx: (Math.random() - 0.5) * 1.6, vy: 2.5 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 1.6, gravity: 2.5, drag: 0.5, life: 0.9 + Math.random() * 0.6, size: 0.06 + Math.random() * 0.04, color: g < 0.6 ? flame : blackbodyHex(Math.max(T, 1300)) });
    }
    if (slices.length) {
      smokeT += dt * (1 + fire * 6 + I * 4);
      while (smokeT > 1) {
        smokeT -= 1;
        smoke.spawn({ x: chimney.x + (Math.random() - 0.5) * 0.3, y: 7.1, z: chimney.z, vx: 0.3, vy: 0.9, vz: (Math.random() - 0.5) * 0.3, life: 2.4, size: 0.22, grow: 2.5, color: mixHex('#3a3d4a', '#8a8d9a', Math.random()) });
      }
    }
    sparks.update(dt); smoke.update(dt);
    if (ingotLabel.visible) ingotLabel.position.y += Math.sin(t * 3) * 0.002;
  }

  return {
    steps, update, cam: CAM,
    intro: `Smelt ${lname} from ${ore} in a blast furnace. ${steps.length} steps, about 35 s.`,
    dispose() { timers.clear(); atom?.dispose(); },
  };
}

function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
