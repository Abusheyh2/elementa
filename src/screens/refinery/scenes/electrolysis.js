// Electrolysis cell (methods 'electrolysis-molten' and 'electrolysis-water').
// Molten: load salt, melt it, switch on current, collect. Water: fill, switch on, collect.
import * as THREE from 'three';
import { lambert, basic, box, cyl, createParticles, makeLabel } from '../stage.js';
import { platform, pile, createThrower, bakeStatic } from '../kit.js';
import { SALTS, GAS_COLORS } from '../data.js';
import { clamp, smooth, colorOr, mixHex, blackbodyHex, glowIntensity, createHeater, createBandScore, parseEquation } from '../util.js';
import { pipeBetween, createTimers, hotGaugeColor, shortOre, fmtK } from './common.js';

const CAM = { pos: [7, 6, 10], target: [0, 1.8, 0] };
const TANK = { w: 3.6, d: 2.2, h: 1.7, y0: 0.7, wall: 0.14 };
const MOLTEN_SALT_DENSITY = 1.75;

function gasColor(f) { return GAS_COLORS[f] || '#e8f6ff'; }

export function buildElectrolysis(stage, el, { sfx }) {
  const W = stage.world;
  const timers = createTimers();
  const water = el.method === 'electrolysis-water';
  const name = el.name || el.symbol;
  const lname = name.toLowerCase();
  const eqText = el.equation || '';
  const eq = parseEquation(eqText, el.symbol);
  const isGasEl = el.phase === 'gas' || (el.boilK != null && el.boilK < 300);
  const metalHex = colorOr(el.color, '#c8ccd2');
  const oreHex = colorOr(el.oreColor, water ? '#3a7bd5' : '#e8dcd0');
  const salt = SALTS[el.symbol] || { formula: eq?.reactants?.[0]?.formula || 'salt', meltK: 1000 };
  const ore = shortOre(el);

  // ---- what forms where ----
  const has = (f) => eqText.includes(f) || eqText.includes(f.replace('₂', '2'));
  const anodeGas = has('Cl₂') ? 'Cl₂' : has('F₂') ? 'F₂' : 'O₂';
  let cathode; // { kind: 'gas'|'pool'|'plate', formula, color }
  if (el.symbol === 'H' || (isGasEl && el.symbol !== 'H' && (water || has('H₂')))) cathode = { kind: 'gas', formula: 'H₂', color: gasColor('H₂') };
  else if (isGasEl) cathode = { kind: 'pool', formula: 'metal', color: '#c8ccd2' };
  else if (water) cathode = { kind: 'plate', formula: el.symbol, color: metalHex };
  else cathode = { kind: 'pool', formula: el.symbol, color: metalHex };
  const anode = { kind: 'gas', formula: el.symbol !== 'H' && isGasEl ? (el.symbol === 'O' ? 'O₂' : `${el.symbol}₂`) : anodeGas };
  anode.color = isGasEl && el.symbol !== 'H' ? colorOr(el.color, gasColor(anode.formula)) : gasColor(anode.formula);
  const productAt = el.symbol === 'H' ? 'cathode' : isGasEl ? 'anode' : 'cathode';
  const floats = (Number(el.density) || 3) < MOLTEN_SALT_DENSITY;
  const vBand = water ? [2, 3.5] : [4, 6];
  // what goes into the cell: a water solution, or a salt (named by formula, made from the ore)
  const source = water ? (/water|brine/.test(ore) ? ore : has('Cl') ? 'brine' : 'solution') : salt.formula;

  platform(W);

  // ---- tank on a burner base ----
  const { w, d, h, y0, wall } = TANK;
  const steel = lambert('#4a5068');
  W.add(box(w + 0.6, y0, d + 0.6, lambert('#5a3a30'), 0, y0 / 2, 0));         // brick base
  W.add(box(w, wall, d, steel, 0, y0 + wall / 2, 0));
  W.add(box(wall, h, d, steel, -w / 2 + wall / 2, y0 + h / 2, 0));
  W.add(box(wall, h, d, steel, w / 2 - wall / 2, y0 + h / 2, 0));
  W.add(box(w, h, wall, steel, 0, y0 + h / 2, -d / 2 + wall / 2));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.18, depthWrite: false }));
  glass.position.set(0, y0 + h / 2, d / 2 - 0.03); glass.renderOrder = 2; W.add(glass);
  W.add(box(w + 0.1, 0.08, 0.1, steel, 0, y0 + h, d / 2 - 0.03));
  // burner flames peeking out of the base (molten only)
  const flames = [];
  if (!water) {
    const fm = basic(mixHex('#ff8a2a', colorOr(el.flame, '#ffb347'), 0.5));
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 5), fm);
      f.position.set(-1.4 + i * 0.7, 0.3, d / 2 + 0.31);
      W.add(f); flames.push(f);
    }
    W.add(box(w + 0.62, 0.2, 0.1, lambert('#2a1a14'), 0, 0.12, d / 2 + 0.3));
  }

  // ---- contents ----
  const innerW = w - wall * 2; const innerD = d - wall * 2; const bottom = y0 + wall;
  const bedMat = lambert(oreHex);
  const bed = box(innerW, 1, innerD, bedMat, 0, bottom, 0); bed.geometry.translate(0, 0.5, 0); bed.scale.y = 0.001; bed.visible = false;
  const liqMat = new THREE.MeshLambertMaterial({ color: water ? '#3a8ad8' : oreHex, transparent: true, opacity: water ? 0.55 : 0.9, emissive: new THREE.Color('#000000'), depthWrite: false });
  const liquid = box(innerW, 1, innerD - 0.08, liqMat, 0, bottom, -0.02); liquid.geometry.translate(0, 0.5, 0); liquid.scale.y = 0.001; liquid.visible = false; liquid.renderOrder = 1;
  W.add(bed, liquid);
  let level = 0;      // 0..1 of fill height
  const FULL = 1.15;  // world units of liquid when full
  const surface = () => bottom + level * FULL;

  // ---- electrodes ----
  const EX = 0.95;
  const cathodeMat = lambert('#9aa0b0'); const anodeMat = lambert('#2c2c34');
  const rodC = box(0.24, 2.3, 0.24, cathodeMat, -EX, 2.15, 0);
  const rodA = box(0.24, 2.3, 0.24, anodeMat, EX, 2.15, 0);
  W.add(rodC, rodA);
  W.add(box(w + 0.4, 0.14, 0.2, lambert('#6a4a2a'), 0, 3.35, 0));
  const lc = makeLabel('cathode −', 0.28, '#7fd0ff'); lc.position.set(-EX, 3.75, 0);
  const la = makeLabel('anode +', 0.28, '#ff8a5c'); la.position.set(EX, 3.75, 0);
  W.add(lc, la);
  const plate = box(0.34, 1.0, 0.34, lambert(metalHex), -EX, bottom + 0.55, 0); plate.scale.set(0.8, 0.001, 0.8); plate.visible = false; W.add(plate);

  // gas collection tubes (inverted) over gas-producing electrodes
  const tubes = {};
  function makeTube(x, color) {
    const g = new THREE.Group();
    const tH = 1.5;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, tH, 10, 1, true), new THREE.MeshLambertMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    tube.renderOrder = 3;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), tube.material);
    cap.position.y = tH / 2;
    const gasMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 10), gasMat);
    gas.geometry.translate(0, -0.5, 0); gas.position.y = tH / 2; gas.scale.y = 0.001; gas.renderOrder = 2;
    g.add(tube, cap, gas);
    g.position.set(x, 0, 0);
    W.add(g);
    return { g, gas, tH, fill: 0 };
  }
  const tubeY = () => bottom + FULL * 0.9 + 0.55;
  if (cathode.kind === 'gas') tubes.cathode = makeTube(-EX, cathode.color);
  if (anode.kind === 'gas') tubes.anode = makeTube(EX, anode.color);
  Object.values(tubes).forEach((t) => { t.g.visible = false; });

  // metal pool collecting at the cathode (floats on the salt if lighter, sinks if denser)
  const poolMat = lambert(cathode.color, { emissive: new THREE.Color('#000000') });
  const pool = cyl(0.55, 0.6, 0.12, 8, poolMat, -EX, 0, 0); pool.scale.set(0.001, 1, 0.001); pool.visible = false; W.add(pool);
  let made = 0; // 0..1 production

  // ---- power supply ----
  const PX = 3.3; const PZ = -0.6;
  W.add(box(1.4, 1.1, 1.0, lambert('#2f3654'), PX, 0.55, PZ));
  W.add(box(1.2, 0.3, 0.06, basic('#0b1a10'), PX, 0.85, PZ + 0.51));
  const dial = new THREE.Group(); dial.position.set(PX, 0.42, PZ + 0.52);
  dial.add(cyl(0.22, 0.22, 0.08, 10, lambert('#c8ccd8'), 0, 0, 0)); dial.children[0].rotation.x = Math.PI / 2;
  const pointer = box(0.04, 0.18, 0.04, basic('#ff5c5c'), 0, 0.09, 0.06);
  dial.add(pointer); W.add(dial);
  const lamp = box(0.12, 0.12, 0.06, basic('#3a2020'), PX + 0.45, 0.42, PZ + 0.52); W.add(lamp);
  const wireR = lambert('#ff5c5c'); const wireB = lambert('#2a2a36');
  W.add(pipeBetween([PX - 0.4, 1.1, PZ], [EX + 0.3, 3.6, 0], 0.06, wireR));
  W.add(pipeBetween([EX + 0.3, 3.6, 0], [EX, 3.3, 0], 0.06, wireR));
  W.add(pipeBetween([PX - 0.6, 1.1, PZ - 0.3], [-EX - 0.3, 3.7, -0.3], 0.06, wireB));
  W.add(pipeBetween([-EX - 0.3, 3.7, -0.3], [-EX, 3.3, 0], 0.06, wireB));
  let volts = 0;

  // ---- source pile + thrower ----
  const src = pile(W, -3.6, 2.2, oreHex, 24);
  const srcLabel = makeLabel(water ? source : ore, 0.3, '#e8ecff');
  srcLabel.position.copy(src.top()).add(new THREE.Vector3(0, 0.6, 0)); W.add(srcLabel);
  const thrower = createThrower(W, 60);
  const bubbles = createParticles(W, { count: 220, opacity: 0.75 });
  const sparks = createParticles(W, { count: 60, additive: true });

  // ---- product display ----
  const product = new THREE.Group(); product.visible = false; W.add(product);
  const DISPLAY = new THREE.Vector3(1.6, 0, 2.6);
  if (productAt === 'anode' || cathode.kind === 'gas' && productAt === 'cathode') {
    const gc = productAt === 'anode' ? anode.color : cathode.color;
    product.add(cyl(0.32, 0.32, 0.9, 10, new THREE.MeshLambertMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.45, 0));
    product.add(cyl(0.28, 0.28, 0.8, 10, basic(gc, { transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.45, 0));
    product.add(cyl(0.34, 0.34, 0.1, 10, lambert('#6a4a2a'), 0, 0.95, 0));
  } else {
    product.add(box(0.9, 0.3, 0.5, lambert(metalHex), 0, 0.15, 0));
  }
  const productLabel = makeLabel(el.symbol, 0.5, '#ffd166'); productLabel.position.y = 1.5; product.add(productLabel);

  // ---- temperature visuals ----
  let T = 300; let fire = 0;
  const meltK = salt.meltK;
  function applyLiquid() {
    if (water) return;
    const molten = T >= meltK;
    const I = glowIntensity(T);
    const g = blackbodyHex(T);
    bedMat.color.set(mixHex(oreHex, g, I * 0.7));
    liqMat.color.set(mixHex(mixHex(oreHex, '#ffffff', 0.2), g, Math.min(1, I * 1.2 + 0.15)));
    liqMat.emissive.set(g).multiplyScalar(I * 0.8 + (molten ? 0.08 : 0));
    poolMat.emissive.set(g).multiplyScalar(I * 0.4);
  }

  function loadStep() {
    const quota = water ? 2 : 3;
    let count = 0; let landed = 0;
    return {
      title: water ? `Fill with ${source}` : `Load ${source}`,
      text: water
        ? `Pour ${source} into the cell. Pure water barely conducts, so dissolved ions carry the current.`
        : `Shovel ${source} (from ${ore}) into the cell. A solid salt can't conduct: its ions are locked in a crystal.`,
      controls: [{ id: 'add', label: water ? `Pour ${source}` : `Add ${source}`, primary: true }],
      action(id, api) {
        if (count >= quota) return;
        count++;
        api.blip(count * 3);
        src.take(count / quota);
        if (count >= quota) api.disable('add');
        const n = 6; let l = 0;
        for (let i = 0; i < n; i++) {
          thrower.throw({
            from: src.top(), to: new THREE.Vector3((Math.random() - 0.5) * 2.4, bottom + 0.3, (Math.random() - 0.5) * 1.2),
            color: water ? '#5aa8f0' : mixHex(oreHex, '#ffffff', Math.random() * 0.2), dur: 0.7, delay: i * 0.06, arc: 2.2, size: water ? 0.14 : 0.22,
            onLand: () => {
              if (++l < n) return;
              landed++;
              api.progress(landed / quota);
              if (water) { level = Math.min(0.85, landed / quota * 0.85); sfx.pour(); } else { bedLevel = landed / quota * 0.75; sfx.place(); }
              if (landed >= quota) timers.after(0.4, () => api.next());
            },
          });
        }
      },
    };
  }

  let bedLevel = 0;
  const meltBand = [meltK + 10, meltK + 10 + Math.max(60, Math.round(meltK * 0.08))];
  const meltMax = Math.round(meltBand[1] * 1.3);
  const meltStep = {
    title: `Melt the ${source}`,
    text: `${salt.formula} melts at ${fmtK(meltK)}. Once molten, its ions can move and carry current. Keep it in the green band (${meltBand[0]}–${meltBand[1]} K).`,
    gauge: { label: 'Temp', min: 300, max: meltMax, band: meltBand, color: hotGaugeColor, markers: [{ k: meltK, label: 'melts', hl: true }, ...(Number(el.meltK) < meltMax && Number(el.meltK) > 300 ? [{ k: Number(el.meltK), label: `${el.symbol} melts` }] : [])] },
    controls: [{ id: 'heat', label: 'Hold to heat', primary: true, hold: true }],
    enter(api) {
      this.heater = createHeater({ max: meltMax }); this.heater.set(T);
      this.score = createBandScore(meltBand[0], meltBand[1]); this.prog = 0; this.t = 0;
    },
    action() { this.heater.pump(); },
    update(dt, api) {
      if (api.held('heat')) { this.t += dt; if (this.t > 1 / 6) { this.t = 0; this.heater.pump(); api.blip(Math.round((T - 300) / (meltMax - 300) * 12)); } }
      T = this.heater.update(dt); fire = this.heater.fire;
      const inside = this.score.update(T, dt);
      if (inside) this.prog += dt / 4;
      const meltF = clamp((T - (meltK - 150)) / 150);
      bedLevel = Math.max(0, 0.75 * (1 - meltF));
      level = Math.max(level, 0.8 * meltF);
      api.temp(T); api.progress(this.prog);
      if (inside) api.status('Molten! Hold it here.', 'good');
      else if (T > meltBand[1]) api.status('Too hot: wasting fuel and fuming.', 'bad');
      else api.status(T >= meltK ? 'Just melted, a little more.' : 'Still solid, keep heating.', 'warn');
      if (this.prog >= 1) { api.score(this.score.score, 10, 'melt'); api.next(); }
    },
    auto(dt, api) { api.hold('heat', T < (meltBand[0] + meltBand[1]) / 2); },
  };

  const currentStep = {
    title: 'Switch on the current',
    text: `Turn the power dial into the green zone (${vBand[0]}–${vBand[1]} V). `
      + (cathode.kind === 'pool' ? `${floats && cathode.formula !== 'metal' ? `Liquid ${lname} is lighter than the salt and floats up at the cathode` : `Liquid metal collects at the cathode`}; ` : cathode.kind === 'plate' ? `${name} plates onto the cathode; ` : 'Hydrogen bubbles off the cathode; ')
      + `${anode.formula} bubbles off the anode.`,
    gauge: { label: 'Volts', unit: 'V', decimals: 1, min: 0, max: 10, band: vBand, color: (v) => (v > vBand[1] ? '#ff8a5c' : v >= vBand[0] ? '#7ee0a8' : '#7fd0ff') },
    controls: [{ type: 'slider', id: 'volts', label: 'Power', min: 0, max: 10, step: 0.1, value: 0, unit: 'V' }],
    enter(api) {
      this.hum = sfx.hum(); this.prog = 0; this.score = createBandScore(vBand[0], vBand[1]);
      Object.values(tubes).forEach((t) => { t.g.visible = true; });
      api.temp(0);
    },
    action(id, api, v) { volts = v; api.temp(v); },
    update(dt, api) {
      const inside = this.score.update(volts, dt);
      const rate = volts < vBand[0] ? 0 : inside ? 1 : 0.6;
      this.prog += (dt / 6) * rate;
      made = clamp(this.prog);
      this.hum.setLevel(volts / 10 * 0.6);
      api.progress(this.prog);
      if (volts < vBand[0]) api.status(volts < 0.5 ? 'Power is off.' : `Not enough voltage to split ${salt.formula} yet.`, 'warn');
      else if (inside) api.status('Splitting! Ions are moving to the electrodes.', 'good');
      else api.status('Too much current: the cell heats up and wastes energy.', 'bad');
      bubbleRate = rate;
      if (rate > 0 && Math.random() < dt * 2) api.blip(Math.round(made * 12) + (Math.random() < 0.5 ? 0 : 7));
      if (this.prog >= 1) { api.score(this.score.score, 10, 'current'); api.next(); }
    },
    auto(dt, api) {
      if (volts === 0) { const v = (vBand[0] + vBand[1]) / 2; api.setSlider('volts', v); volts = v; api.temp(v); }
    },
    exit() { this.hum?.stop(); this.hum = null; bubbleRate = 0; },
  };

  const productName = productAt === 'anode' ? anode.formula : cathode.kind === 'gas' ? 'H₂' : lname;
  const collectStep = {
    title: `Collect the ${productName}`,
    text: productAt === 'cathode' && cathode.kind !== 'gas'
      ? `Scoop the ${lname} off the cathode before it reacts with air.`
      : `Seal the gas jar: ${productName} is ${productAt === 'anode' && anode.color !== '#e8f6ff' ? 'colored' : 'colorless'} and lighter than the liquid, so it collected at the top of the tube.`,
    controls: [{ id: 'collect', label: productAt === 'cathode' && cathode.kind !== 'gas' ? `Collect ${lname}` : 'Seal the jar', primary: true }],
    enter() { this.t = -1; volts = 0; },
    action(id, api) { if (this.t < 0) { this.t = 0; api.disable('collect'); sfx.click(); api.blip(12); } },
    update(dt, api) {
      if (this.t < 0) return;
      this.t += dt;
      const f = clamp(this.t / 1.2);
      const from = productAt === 'anode' ? new THREE.Vector3(EX, 2.6, 0) : new THREE.Vector3(-EX, 2.6, 0);
      product.visible = true;
      product.position.lerpVectors(from, DISPLAY, smooth(f));
      product.position.y += Math.sin(f * Math.PI) * 1.2;
      if (productAt === 'cathode' && cathode.kind === 'pool') pool.scale.setScalar(Math.max(0.001, 1 - f));
      if (productAt === 'cathode' && cathode.kind === 'plate') plate.visible = f < 0.5;
      if (tubes[productAt]) tubes[productAt].gas.scale.y = Math.max(0.001, (1 - f) * tubes[productAt].fill);
      api.progress(f);
      if (f >= 1 && !this.done) { this.done = true; timers.after(0.5, () => api.next()); }
    },
  };

  const steps = water ? [loadStep(), currentStep, collectStep] : [loadStep(), meltStep, currentStep, collectStep];

  bakeStatic(W, [...flames, bed, liquid, plate, ...Object.values(tubes).map((t) => t.g), pool, dial, lamp, product]);

  // ---- per frame ----
  let bubbleRate = 0; let bubbleT = 0;
  function update(dt, t) {
    timers.update(dt);
    thrower.update(dt);
    applyLiquid();
    bed.visible = bedLevel > 0.01; bed.scale.y = Math.max(0.001, bedLevel * FULL);
    liquid.visible = level > 0.01; liquid.scale.y = Math.max(0.001, level * FULL);
    flames.forEach((f, i) => { f.scale.y = 0.5 + fire * 2 + 0.2 * Math.sin(t * 15 + i); f.visible = fire > 0.02 || T > 400; });
    // dial
    dial.rotation.z = 2.2 - (volts / 10) * 4.4;
    lamp.material.color.set(volts >= vBand[0] ? '#7ee0a8' : volts > 0 ? '#ffd166' : '#3a2020');
    // products grow with `made`
    const collecting = collectStep.t >= 0;
    if (cathode.kind === 'pool') {
      pool.visible = made > 0.01;
      if (!collecting) pool.scale.set(Math.max(0.001, made), 1, Math.max(0.001, made));
      pool.position.y = floats ? surface() + 0.02 : bottom + 0.07;
      pool.position.x = floats ? -EX - 0.1 : -0.4;
    }
    if (cathode.kind === 'plate') { if (!collecting) plate.visible = made > 0.01; plate.scale.y = Math.max(0.001, made); plate.position.y = bottom + 0.05 + made * 0.5; }
    for (const [k, tb] of Object.entries(tubes)) {
      tb.g.position.y = tubeY();
      const share = k === 'anode' && water && cathode.kind === 'gas' && anode.formula === 'O₂' ? 0.5 : 1; // 2 H₂ : 1 O₂
      if (!collecting) tb.fill = clamp(made * share) * 0.9;
      if (!(collecting && k === productAt)) tb.gas.scale.y = Math.max(0.001, tb.fill * tb.tH);
    }
    // bubbles rise from the electrodes; H₂ twice as fast as O₂ when splitting water
    bubbleT += dt * bubbleRate * 40;
    while (bubbleT > 1) {
      bubbleT -= 1;
      const side = Math.random();
      const atAnode = side < (water && cathode.kind === 'gas' && anode.formula === 'O₂' ? 0.33 : 0.5);
      const g = atAnode ? anode : cathode;
      if (g.kind !== 'gas' && !atAnode) {
        if (cathode.kind === 'pool' || cathode.kind === 'plate') {
          sparks.spawn({ x: -EX + (Math.random() - 0.5) * 0.3, y: bottom + Math.random() * level * FULL, z: (Math.random() - 0.5) * 0.3, vy: floats ? 0.6 : -0.3, life: 0.6, size: 0.05, color: mixHex(cathode.color, '#ffffff', 0.3) });
        }
        continue;
      }
      const x = (atAnode ? EX : -EX) + (Math.random() - 0.5) * 0.3;
      const y = bottom + 0.1 + Math.random() * level * FULL * 0.7;
      const vy = 0.9 + Math.random() * 0.6;
      bubbles.spawn({ x, y, z: (Math.random() - 0.5) * 0.3, vy, wobble: 0.3, life: Math.max(0.2, (surface() - y) / vy), size: 0.07 + Math.random() * 0.05, color: g.color });
    }
    if (bubbleRate > 0 && Math.random() < dt * 3) sfx.fizz();
    bubbles.update(dt); sparks.update(dt);
    if (product.visible) productLabel.position.y = 1.5 + Math.sin(t * 3) * 0.05;
  }

  return {
    steps, update, cam: CAM,
    intro: water
      ? `Split ${source} with electricity to get ${lname}. ${steps.length} steps, about 20 s.`
      : `Melt ${source} and split it with electricity to get ${lname}. ${steps.length} steps, about 25 s.`,
    dispose() { timers.clear(); },
  };
}
