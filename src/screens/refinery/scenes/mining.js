// Mining (method 'mining'): break the ore out of a rock face, then wash/pan away the light rock.
import * as THREE from 'three';
import { lambert, box, cyl, createParticles, makeLabel } from '../stage.js';
import { platform, createThrower, bakeStatic } from '../kit.js';
import { clamp, colorOr, mixHex } from '../util.js';
import { createTimers, shortOre } from './common.js';

const CAM = { pos: [6.5, 5.5, 9.5], target: [0, 1.4, 0] };

export function buildMining(stage, el, { sfx }) {
  const W = stage.world;
  const timers = createTimers();
  const name = el.name || el.symbol;
  const lname = name.toLowerCase();
  const metalHex = colorOr(el.color, '#c8ccd2');
  const oreHex = colorOr(el.oreColor, '#8a7a6a');
  const ore = shortOre(el);
  const dense = (Number(el.density) || 3) > 4;

  platform(W);

  // rock face of voxels; some voxels are ore (veins of the element/mineral color)
  const cells = [];
  for (let x = -3; x <= 1; x++) for (let y = 0; y < 5; y++) for (let z = -2; z <= 0; z++) {
    if (y > 3 && (x < -2 || z < -1)) continue;
    const vein = Math.abs(x + y * 0.6 - 0.2) < 0.7 && z === 0;
    cells.push({ p: new THREE.Vector3(x * 0.5 - 0.6, y * 0.5 + 0.25, z * 0.5 + 0.2), vein, alive: true });
  }
  const rock = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), lambert('#ffffff'), cells.length);
  const m = new THREE.Matrix4(); const c = new THREE.Color();
  cells.forEach((cl, i) => {
    m.makeTranslation(cl.p.x, cl.p.y, cl.p.z); rock.setMatrixAt(i, m);
    rock.setColorAt(i, c.set(cl.vein ? mixHex(oreHex, metalHex, 0.35 + Math.random() * 0.2) : mixHex('#6a6470', '#4a4652', Math.random())));
  });
  W.add(rock);
  const breakable = cells.map((cl, i) => i).filter((i) => cells[i].p.z > 0).sort((a, b) => cells[b].p.y - cells[a].p.y);

  // pickaxe
  const pick = new THREE.Group(); pick.position.set(1.4, 1.2, 1.2);
  pick.add(box(0.1, 1.4, 0.1, lambert('#8a5a34'), 0, 0, 0));
  pick.add(box(0.9, 0.12, 0.12, lambert('#9aa2b8'), -0.3, 0.65, 0));
  W.add(pick);
  let swing = 0;

  // washing pan + water trough
  const PX = 2.8; const PZ = 1.6;
  W.add(box(2.2, 0.4, 1.2, lambert('#5a4632'), PX, 0.2, PZ));
  W.add(box(2.0, 0.08, 1.0, new THREE.MeshLambertMaterial({ color: '#3a8ad8', transparent: true, opacity: 0.7 }), PX, 0.42, PZ));
  const pan = new THREE.Group(); pan.position.set(PX, 0.75, PZ);
  pan.add(cyl(0.7, 0.45, 0.2, 10, lambert('#8a8f9e'), 0, 0, 0));
  const gravel = cyl(0.6, 0.6, 0.06, 10, lambert('#7a7066'), 0, 0.1, 0); pan.add(gravel);
  const nuggets = [];
  for (let i = 0; i < 5; i++) {
    const n = box(0.12, 0.08, 0.1, lambert(metalHex, { emissive: new THREE.Color(metalHex).multiplyScalar(0.15) }), (Math.random() - 0.5) * 0.6, 0.14, (Math.random() - 0.5) * 0.6);
    n.visible = false; pan.add(n); nuggets.push(n);
  }
  W.add(pan);
  const panLabel = makeLabel(el.symbol, 0.5, '#ffd166'); panLabel.position.set(PX, 1.8, PZ); panLabel.visible = false; W.add(panLabel);

  const thrower = createThrower(W, 60);
  const dust = createParticles(W, { count: 120, opacity: 0.8 });
  const splash = createParticles(W, { count: 120, opacity: 0.7 });

  let hits = 0; let gravelAmt = 0; let swirl = 0;
  const HITS = 6;

  const steps = [
    {
      title: `Dig out the ${ore}`,
      text: `Break the ${ore} out of the rock face. The bright veins are the ${lname}-bearing ore.`,
      controls: [{ id: 'swing', label: 'Swing pickaxe', primary: true }],
      action(id, api) {
        if (hits >= HITS || swing > 0.3) return;
        hits++; swing = 1;
        api.blip(hits * 2);
        sfx.place();
        for (let k = 0; k < 3; k++) {
          const i = breakable[(hits - 1) * 3 + k];
          if (i == null) continue;
          const cl = cells[i]; cl.alive = false;
          m.makeScale(0, 0, 0); rock.setMatrixAt(i, m);
          rock.getColorAt(i, c);
          thrower.throw({ from: cl.p, to: new THREE.Vector3(PX + (Math.random() - 0.5) * 0.5, 0.9, PZ + (Math.random() - 0.5) * 0.5), color: '#' + c.getHexString(), dur: 0.8, arc: 1.5, size: 0.3, delay: 0.1, onLand: () => { gravelAmt = Math.min(1, gravelAmt + 1 / (HITS * 3)); } });
          for (let d = 0; d < 6; d++) dust.spawn({ x: cl.p.x, y: cl.p.y, z: cl.p.z + 0.2, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 2, vz: Math.random() * 2, gravity: 4, life: 0.8, size: 0.07, color: '#9a9088', floor: 0.05 });
        }
        rock.instanceMatrix.needsUpdate = true;
        api.progress(hits / HITS);
        if (hits >= HITS) { api.disable('swing'); timers.after(1.0, () => api.next()); }
      },
    },
    {
      title: 'Wash it in the pan',
      text: dense
        ? `Hold to swirl the pan under water. ${name} is heavy (${el.density} g/cm³), so it sinks and stays while light sand washes away.`
        : `Hold to swirl the crushed ore under water to wash away dirt and clay.`,
      controls: [{ id: 'swirl', label: 'Hold to swirl', primary: true, hold: true }],
      enter() { this.prog = 0; },
      update(dt, api) {
        if (api.held('swirl')) {
          this.prog += dt / 4; swirl += dt * 6;
          if (Math.random() < dt * 8) splash.spawn({ x: PX + (Math.random() - 0.5) * 1.2, y: 0.9, z: PZ + (Math.random() - 0.5) * 1.2, vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random(), vz: (Math.random() - 0.5) * 1.5, gravity: 5, life: 0.6, size: 0.06, color: Math.random() < 0.5 ? '#7fc0ff' : '#9a8a78', floor: 0.45 });
          if (Math.random() < dt * 3) sfx.pour();
          if (Math.random() < dt * 4) api.blip(Math.round(this.prog * 12));
        }
        const p = clamp(this.prog);
        gravelAmt = Math.max(0.15, 1 - p);
        nuggets.forEach((n, i) => { n.visible = p > i * 0.15; });
        api.progress(p);
        if (p >= 1 && !this.done) { this.done = true; panLabel.visible = true; timers.after(0.6, () => api.next()); }
      },
      auto(dt, api) { api.hold('swirl', true); },
    },
  ];

  bakeStatic(W, [pick, pan]);

  function update(dt, t) {
    timers.update(dt);
    thrower.update(dt);
    swing = Math.max(0, swing - dt * 3);
    pick.rotation.z = 0.9 - Math.sin(swing * Math.PI) * 1.4;
    gravel.scale.set(1, Math.max(0.05, gravelAmt * 2), 1);
    gravel.material.color.set(mixHex('#7a7066', metalHex, 1 - gravelAmt));
    pan.rotation.y = swirl;
    pan.position.y = 0.75 + Math.sin(swirl * 2) * 0.03;
    dust.update(dt); splash.update(dt);
    if (panLabel.visible) panLabel.position.y = 1.8 + Math.sin(t * 3) * 0.05;
  }

  return {
    steps, update, cam: CAM,
    intro: `Mine ${lname} from ${ore}. ${steps.length} quick steps, about 12 s.`,
    dispose() { timers.clear(); },
  };
}
