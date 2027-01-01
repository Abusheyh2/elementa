// Liquid-air separation (method 'air-separation'): compress, cool to liquid, warm and tap at the boiling point.
import * as THREE from 'three';
import { lambert, basic, box, cyl, createParticles, makeLabel } from '../stage.js';
import { platform, bakeStatic } from '../kit.js';
import { AIR_GASES } from '../data.js';
import { clamp, smooth, colorOr, mixHex, boilingAt } from '../util.js';
import { pipeBetween, createTimers, coldGaugeColor, fmtK } from './common.js';

const CAM = { pos: [7.5, 6.5, 10.5], target: [0.3, 2.6, 0] };
const COL = { x: 0.6, z: -0.4, r: 0.75, y0: 0.4, h: 5.8 };

export function buildAirSep(stage, el, { sfx }) {
  const W = stage.world;
  const timers = createTimers();
  const name = el.name || el.symbol;
  const lname = name.toLowerCase();
  const known = AIR_GASES.find((g) => g.symbol === el.symbol);
  const boilK = Number(el.boilK) || known?.boilK || 80;
  const formula = known?.formula || el.symbol;
  const gases = AIR_GASES.map((g) => (g.symbol === el.symbol ? { ...g, boilK } : g));
  if (!known) gases.push({ symbol: el.symbol, formula, boilK });
  const coolTarget = Math.max(1, Math.min(77, boilK) - 6);
  const win = [boilK - 2, boilK + 2.5];
  const glow = colorOr(el.glow, null);
  const gasHex = colorOr(el.color, '#dff0ff');

  platform(W);

  // ---- compressor ----
  const CX = -3.8; const CZ = 1.0;
  const metal = lambert('#4a5270');
  W.add(box(1.6, 1.0, 1.2, metal, CX, 0.5, CZ));
  const piston = box(0.5, 0.9, 0.5, lambert('#9aa2b8'), CX, 1.4, CZ);
  W.add(piston);
  W.add(cyl(0.3, 0.3, 0.6, 8, lambert('#2a2f44'), CX - 1.0, 0.75, CZ));       // intake filter
  const fly = cyl(0.55, 0.55, 0.14, 10, lambert('#c86a3a'), CX + 0.4, 0.75, CZ + 0.68);
  fly.rotation.x = Math.PI / 2; W.add(fly);
  const cLabel = makeLabel('compressor', 0.28, '#e8ecff'); cLabel.position.set(CX, 2.3, CZ); W.add(cLabel);

  // ---- cooler coil (heat exchanger) ----
  const HX = -1.7; const HZ = -0.4;
  const coilMat = lambert('#7f8ca8');
  const coil = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 4, 10), coilMat);
    t.rotation.x = Math.PI / 2; t.position.set(HX, 0.5 + i * 0.3, HZ);
    coil.add(t);
  }
  W.add(coil);
  W.add(box(0.12, 2.2, 0.12, metal, HX, 1.1, HZ));
  const pipes = lambert('#5a6488');
  W.add(pipeBetween([CX + 0.8, 0.8, CZ], [HX - 0.45, 0.5, HZ], 0.16, pipes));
  W.add(pipeBetween([HX + 0.45, 2.0, HZ], [COL.x - COL.r, 1.0, COL.z], 0.16, pipes));
  const xLabel = makeLabel('cooler', 0.28, '#e8ecff'); xLabel.position.set(HX, 2.6, HZ); W.add(xLabel);

  // ---- distillation column (glass so you can see the liquid air) ----
  const colGlass = new THREE.MeshLambertMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  const column = cyl(COL.r, COL.r, COL.h, 10, colGlass, COL.x, COL.y0 + COL.h / 2, COL.z, true);
  column.renderOrder = 3; W.add(column);
  const frostMat = lambert('#6a7898');
  for (let i = 0; i <= 8; i++) W.add(cyl(COL.r + 0.05, COL.r + 0.05, 0.1, 10, frostMat, COL.x, COL.y0 + (i * COL.h) / 8, COL.z));
  W.add(cyl(COL.r + 0.1, COL.r + 0.2, 0.3, 10, frostMat, COL.x, COL.y0 + COL.h + 0.15, COL.z));
  W.add(cyl(COL.r + 0.2, COL.r + 0.25, COL.y0, 10, metal, COL.x, COL.y0 / 2, COL.z));
  const liqMat = new THREE.MeshLambertMaterial({ color: '#a8d8ff', transparent: true, opacity: 0.8, emissive: new THREE.Color('#1a3050') });
  const liquid = cyl(COL.r - 0.05, COL.r - 0.05, 1, 10, liqMat, COL.x, COL.y0, COL.z);
  liquid.geometry.translate(0, 0.5, 0); liquid.scale.y = 0.001; liquid.visible = false; W.add(liquid);
  let liquidLevel = 0;

  // taps: lowest boiling point at the top, highest at the bottom
  const shown = gases.filter((g) => g.boilK > 3).sort((a, b) => a.boilK - b.boilK);
  const tapY = (i) => COL.y0 + COL.h - 0.6 - (i * (COL.h - 1.4)) / Math.max(1, shown.length - 1);
  let myTap = null;
  shown.forEach((g, i) => {
    const y = tapY(i);
    const mine = g.symbol === el.symbol;
    const nozzle = box(0.5, 0.14, 0.14, mine ? lambert('#ffd166') : metal, COL.x + COL.r + 0.2, y, COL.z);
    W.add(nozzle);
    const lab = makeLabel(`${g.formula} ${g.boilK} K`, 0.26, mine ? '#ffd166' : '#aab3dc');
    lab.position.set(COL.x + COL.r + 1.05, y, COL.z); W.add(lab);
    if (mine) myTap = new THREE.Vector3(COL.x + COL.r + 0.45, y, COL.z);
  });

  // ---- collection tube (a discharge tube for noble gases) ----
  const TX = 3.2; const TY = 1.0; const TZ = 1.6;
  W.add(box(1.8, 0.2, 0.5, lambert('#3a3020'), TX, 0.1, TZ));
  W.add(box(0.12, 0.8, 0.12, metal, TX - 0.7, 0.5, TZ)); W.add(box(0.12, 0.8, 0.12, metal, TX + 0.7, 0.5, TZ));
  const tubeMat = new THREE.MeshLambertMaterial({ color: '#e0f0ff', transparent: true, opacity: 0.3, depthWrite: false });
  const tube = cyl(0.2, 0.2, 1.6, 10, tubeMat, TX, TY, TZ); tube.rotation.z = Math.PI / 2; tube.renderOrder = 3; W.add(tube);
  const fillMat = basic(gasHex, { transparent: true, opacity: 0.0, depthWrite: false });
  const tubeFill = cyl(0.16, 0.16, 1.5, 10, fillMat, TX, TY, TZ); tubeFill.rotation.z = Math.PI / 2; W.add(tubeFill);
  const capMat = lambert('#9aa2b8');
  W.add(cyl(0.22, 0.22, 0.14, 10, capMat, TX - 0.85, TY, TZ).rotateZ(Math.PI / 2));
  W.add(cyl(0.22, 0.22, 0.14, 10, capMat, TX + 0.85, TY, TZ).rotateZ(Math.PI / 2));
  if (myTap) {
    W.add(pipeBetween([myTap.x, myTap.y, myTap.z], [TX - 1.2, myTap.y, myTap.z], 0.1, pipes));
    W.add(pipeBetween([TX - 1.2, myTap.y, myTap.z], [TX - 1.2, TY, TZ], 0.1, pipes));
    W.add(pipeBetween([TX - 1.2, TY, TZ], [TX - 0.9, TY, TZ], 0.1, pipes));
  }
  const tubeLight = new THREE.PointLight(glow || gasHex, 0, 6, 1.5);
  tubeLight.position.set(TX, TY + 0.4, TZ + 0.4); W.add(tubeLight);
  const tubeLabel = makeLabel(el.symbol, 0.5, '#ffd166'); tubeLabel.position.set(TX, TY + 0.8, TZ); tubeLabel.visible = false; W.add(tubeLabel);

  // ---- particles ----
  const air = createParticles(W, { count: 120, opacity: 0.8 });
  const frost = createParticles(W, { count: 200, opacity: 0.85 });
  const vapor = createParticles(W, { count: 120, opacity: 0.6 });

  // ---- state ----
  let pressure = 1; let T = 300; let compressT = 0; let airT = 0; let frostT = 0; let vaporT = 0;

  function applyCold() {
    const cold = clamp((300 - T) / 220);
    frostMat.color.set(mixHex('#6a7898', '#eaf6ff', cold));
    coilMat.color.set(mixHex('#7f8ca8', '#f0faff', cold));
    colGlass.color.set(mixHex('#cfe8ff', '#ffffff', cold));
  }

  const steps = [
    {
      title: 'Compress the air',
      text: 'Squeeze air to about 6 bar. Compressing heats it up, so cooling water takes that heat away first.',
      gauge: { label: 'Pressure', unit: 'bar', decimals: 1, min: 0, max: 8, band: [6, 8], color: () => '#7fd0ff' },
      controls: [{ id: 'press', label: 'Compress', primary: true, hold: true }],
      enter(api) { api.temp(pressure); this.t = 0; this.done = false; },
      action(id, api) { this.stroke(api); },
      stroke(api) { pressure = Math.min(8, pressure + 0.35); compressT = 1; api.blip(Math.round(pressure * 2)); },
      update(dt, api) {
        if (this.done) return;
        if (api.held('press')) { this.t += dt; if (this.t > 0.18) { this.t = 0; this.stroke(api); } }
        pressure = Math.max(1, pressure - dt * 0.12);
        api.temp(pressure); api.progress((pressure - 1) / 5);
        if (pressure >= 6) { this.done = true; api.status('6 bar reached.', 'good'); timers.after(0.3, () => api.next()); }
      },
    },
    {
      title: 'Cool it down',
      text: `Let the squeezed air expand through the cooler: expanding gas gets colder. Get below ${fmtK(coolTarget)} so the air turns liquid.`,
      gauge: { label: 'Temp', min: 0, max: 310, band: [0, coolTarget], color: coldGaugeColor, markers: [{ k: boilK, label: `${formula} boils`, hl: true }, { k: 77, label: 'N₂ boils' }].filter((m, i, a) => a.findIndex((x) => x.k === m.k) === i) },
      controls: [{ id: 'cool', label: 'Hold to expand + cool', primary: true, hold: true }],
      enter(api) { api.temp(T); this.done = false; },
      update(dt, api) {
        if (this.done) return;
        const floor = coolTarget - 10;
        if (api.held('cool')) { T -= (T - floor) * 0.6 * dt; if (Math.random() < dt * 5) api.blip(-Math.round((300 - T) / 25)); } else T = Math.min(300, T + dt * 6);
        api.temp(T); api.progress((300 - T) / (300 - coolTarget));
        api.status(T < 90 ? 'Liquid air is dripping into the column!' : api.held('cool') ? 'Frost is forming…' : 'Hold the button to keep cooling.', T < 90 ? 'good' : 'warn');
        if (T <= coolTarget) { T = coolTarget; this.done = true; timers.after(0.4, () => api.next()); }
      },
      auto(dt, api) { api.hold('cool', true); },
    },
    {
      title: `Tap the ${formula}`,
      text: `Now the liquid warms up slowly and each gas boils off at its own temperature. Press Collect when the gauge is inside the green window around ${formula}'s boiling point (${boilK} K).`,
      gauge: {
        label: 'Temp', min: coolTarget - 5, max: boilK + 25, band: win, color: coldGaugeColor,
        markers: shown.map((g) => ({ k: g.boilK, label: g.formula, hl: g.symbol === el.symbol })),
      },
      controls: [{ id: 'collect', label: 'Collect', primary: true }],
      enter(api) { this.misses = 0; this.done = false; this.msgT = 0; api.temp(T); },
      action(id, api) {
        if (this.done) return;
        if (T >= win[0] && T <= win[1]) {
          this.done = true;
          const acc = clamp(1 - Math.abs(T - boilK) / 3);
          api.score(clamp(acc * (1 - this.misses * 0.25)), 14, 'tap');
          api.status(acc > 0.7 ? `Bullseye! Pure ${formula}.` : `Got it: ${formula} collected.`, 'good');
          api.disable('collect'); api.blip(12);
          tapPuff(glow || gasHex, 30);
          timers.after(0.6, () => api.next());
        } else {
          this.misses++;
          const g = boilingAt(T, shown);
          sfx.miss();
          api.status(g && g.symbol !== el.symbol ? `That was ${g.formula} boiling off (${g.boilK} K). Wait for ${boilK} K!` : T < win[0] ? `Too early: nothing boils at ${Math.round(T)} K yet.` : 'Too late, it boiled away!', 'bad');
          tapPuff('#9aa2b8', 10);
          this.msgT = 1.6;
          T = Math.max(coolTarget, boilK - 12);
        }
      },
      update(dt, api) {
        if (this.done) return;
        const near = T > boilK - 15;
        T += dt * (near ? 3 : 14);
        if (T > win[1] + 8) { this.misses++; this.msgT = 1.6; sfx.miss(); api.status('It boiled away! Cooling down to try again.', 'bad'); T = Math.max(coolTarget, boilK - 12); }
        api.temp(T);
        api.progress(clamp((T - coolTarget) / (boilK - coolTarget)));
        this.msgT -= dt;
        if (this.msgT > 0) return;
        if (!near) api.status('Warming up…', '');
        else if (T >= win[0] && T <= win[1]) api.status(`${formula} is boiling now. Collect!`, 'good');
        else if (T < win[0]) api.status('Get ready…', 'warn');
      },
      auto(dt, api) { if (T >= boilK - 0.5 && T <= win[1]) api.press('collect'); },
    },
    {
      title: glow ? 'Light it up' : `Store the ${formula}`,
      text: glow
        ? `The tube is full of ${lname}. Push a current through it: the gas glows its own color.`
        : `${name} is collected. ${el.symbol === 'O' ? 'Liquid oxygen is pale blue and sticks to magnets.' : `Liquid ${lname} is colorless.`}`,
      controls: glow ? [{ id: 'power', label: 'Power the tube', primary: true }] : [],
      enter() { this.t = 0; this.lit = !glow; },
      action(id, api) { if (!this.lit) { this.lit = true; this.t = 0; api.disable('power'); sfx.click(); api.blip(19); } },
      update(dt, api) {
        this.t += dt;
        const fillF = clamp(this.t / 1.2);
        fillMat.opacity = this.lit && glow ? 0.95 : 0.35 * fillF + 0.05;
        tubeLabel.visible = true;
        if (this.lit && glow) {
          const f = clamp(this.t / 0.5);
          fillMat.color.set(mixHex(gasHex, glow, f));
          tubeLight.intensity = 6 * f * (0.85 + 0.15 * Math.random());
          api.progress(f);
          if (f >= 1 && !this.done) { this.done = true; timers.after(1.0, () => api.next()); }
        } else if (!glow) {
          api.progress(fillF);
          if (fillF >= 1 && !this.done) { this.done = true; timers.after(0.5, () => api.next()); }
        }
      },
    },
  ];

  function tapPuff(color, n) {
    if (!myTap) return;
    for (let i = 0; i < n; i++) vapor.spawn({ x: myTap.x + 0.2, y: myTap.y, z: myTap.z, vx: 0.8 + Math.random(), vy: (Math.random() - 0.3) * 0.8, vz: (Math.random() - 0.5) * 0.8, drag: 1.5, life: 1.2, size: 0.1, grow: 1.5, color });
  }

  bakeStatic(W, [frostMat, coilMat, piston, fly, liquid]);

  function update(dt, t) {
    timers.update(dt);
    applyCold();
    compressT = Math.max(0, compressT - dt * 4);
    piston.position.y = 1.2 + Math.sin(compressT * Math.PI) * 0.35;
    fly.rotation.y += dt * (1 + compressT * 12);
    // air drawn into the intake while compressing
    airT += dt * (compressT * 30 + (pressure > 1.2 ? 3 : 0));
    while (airT > 1) {
      airT -= 1;
      air.spawn({ x: CX - 1.9, y: 0.75 + (Math.random() - 0.5) * 0.6, z: CZ + (Math.random() - 0.5) * 0.6, vx: 1.6, life: 0.55, size: 0.06, color: '#bfe6ff' });
    }
    // frost flakes when cold
    const cold = clamp((260 - T) / 180);
    frostT += dt * cold * 40;
    while (frostT > 1) {
      frostT -= 1;
      const onCol = Math.random() < 0.6;
      const a = Math.random() * Math.PI * 2;
      frost.spawn(onCol
        ? { x: COL.x + Math.cos(a) * (COL.r + 0.1), y: COL.y0 + Math.random() * COL.h, z: COL.z + Math.sin(a) * (COL.r + 0.1), vx: Math.cos(a) * 0.2, vy: -0.4, vz: Math.sin(a) * 0.2, life: 1.6, size: 0.05, color: '#ffffff', floor: 0.05 }
        : { x: HX + Math.cos(a) * 0.55, y: 0.4 + Math.random() * 1.8, z: HZ + Math.sin(a) * 0.55, vy: -0.3, life: 1.4, size: 0.05, color: '#e8f6ff', floor: 0.05 });
    }
    // liquid air pool in the column
    if (T < 90) liquidLevel = Math.min(0.9, liquidLevel + dt * 0.3);
    else if (T > 120) liquidLevel = Math.max(T > 250 ? 0 : 0.2, liquidLevel - dt * 0.05);
    liquid.visible = liquidLevel > 0.02; liquid.scale.y = Math.max(0.001, liquidLevel);
    // boiling vapor rising up the column during the tapping step
    vaporT += dt * (T < 300 && liquidLevel > 0.1 ? 10 : 0);
    while (vaporT > 1) {
      vaporT -= 1;
      vapor.spawn({ x: COL.x + (Math.random() - 0.5) * COL.r, y: COL.y0 + liquidLevel, z: COL.z + (Math.random() - 0.5) * COL.r, vy: 0.8 + Math.random() * 0.8, wobble: 0.3, life: 2.5, size: 0.07, color: '#e8f6ff' });
    }
    air.update(dt); frost.update(dt); vapor.update(dt);
    if (tubeLabel.visible) tubeLabel.position.y = TY + 0.8 + Math.sin(t * 3) * 0.05;
  }

  return {
    steps, update, cam: CAM,
    intro: `Separate ${lname} from liquid air. ${formula} boils at ${fmtK(boilK)}. ${steps.length} steps, about 25 s.`,
    dispose() { timers.clear(); },
  };
}
