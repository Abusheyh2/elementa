// Run: node src/screens/physics/circuits/solver.test.mjs
import { createCircuit, stepCircuit, listPorts, PRESETS, COMPONENTS } from './index.js';
import { getSim } from './solver.js';
import { compileProgram, createChipState, runChip, EXAMPLES } from './chip.js';
import { ledForwardVoltage, parseSI, formatSI } from './components.js';

let pass = 0, fail = 0;
function check(name, cond, info = '') {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (info ? '  -> ' + info : '')); }
}
const near = (a, b, rel) => Math.abs(a - b) <= Math.abs(b) * rel;
const st = (c, id) => getSim(c).states.get(id);
function run(c, seconds, dt = 0.01, inputs) { let r; for (let t = 0; t < seconds - 1e-12; t += dt) r = stepCircuit(c, dt, inputs); return r; }

// series loop: parts placed end to end on y=0, closed with a wire along y=3; ground on the return wire
function loop(specs) {
  const parts = specs.map(([type, params, rot = 0], i) => ({ id: 'p' + (i + 1), type, x: 4 * i + 2, y: 0, rot, params }));
  const n = specs.length;
  parts.push({ id: 'g', type: 'ground', x: 1, y: 3, rot: 0, params: {} });
  return createCircuit({ parts, wires: [{ x1: 4 * n, y1: 0, x2: 4 * n, y2: 3 }, { x1: 4 * n, y1: 3, x2: 0, y2: 3 }, { x1: 0, y1: 3, x2: 0, y2: 0 }] });
}

console.log('Resistors');
{
  // battery '+' is its left terminal (x=0): current leaves there and runs round the loop right-to-left,
  // so diodes in loop() are rotated 180° (rot 2) to be forward biased.
  const c = loop([['battery', { emf: 9, r: 0.001 }], ['resistor', { R: 100 }], ['resistor', { R: 200 }]]);
  run(c, 0.05);
  const I = Math.abs(st(c, 'p2').I);
  check('series 100+200 Ω: I = V/(R1+R2)', near(I, 9 / 300.001, 1e-3), I);
  check('series: V across 200 Ω = 6 V', near(Math.abs(st(c, 'p3').V), 6, 1e-3), st(c, 'p3').V);
}
{
  // parallel: battery vertical at x=0, two resistors vertical at x=6 and x=10 between rails y=0 and y=6
  const c = createCircuit({
    parts: [
      { id: 'b', type: 'battery', x: 0, y: 3, rot: 1, params: { emf: 12, r: 0.001 } },
      { id: 'r1', type: 'resistor', x: 6, y: 3, rot: 1, params: { R: 100 } },
      { id: 'r2', type: 'resistor', x: 10, y: 3, rot: 1, params: { R: 300 } },
      { id: 'a', type: 'ammeter', x: 3, y: 0, rot: 0, params: {} },
    ],
    wires: [{ x1: 0, y1: 1, x2: 0, y2: 0 }, { x1: 0, y1: 0, x2: 1, y2: 0 }, { x1: 5, y1: 0, x2: 10, y2: 0 }, { x1: 10, y1: 0, x2: 10, y2: 1 }, { x1: 6, y1: 0, x2: 6, y2: 1 },
      { x1: 0, y1: 5, x2: 0, y2: 6 }, { x1: 0, y1: 6, x2: 10, y2: 6 }, { x1: 10, y1: 6, x2: 10, y2: 5 }, { x1: 6, y1: 6, x2: 6, y2: 5 }],
  });
  run(c, 0.05);
  const I = Math.abs(st(c, 'a').I);
  check('parallel 100 || 300 Ω = 75 Ω: I = 0.16 A', near(I, 12 / 75, 2e-3), I);
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'divider').circuit);
  run(c, 0.05);
  const vm = c.parts.find((p) => p.type === 'voltmeter');
  check('voltage divider reads 3.00 V', near(Math.abs(st(c, vm.id).V), 3, 2e-3), st(c, vm.id).V);
}

console.log('Transients');
{
  const c = loop([['battery', { emf: 9, r: 0.01 }], ['resistor', { R: 10000 }], ['capacitor', { C: 100e-6 }]]);
  let t = 0, tHit = null;
  const target = 9 * (1 - Math.exp(-1));
  while (t < 3) { stepCircuit(c, 0.001); t += 0.001; if (tHit === null && Math.abs(st(c, 'p3').V) >= target) tHit = t; }
  check('RC charging reaches 63.2% at t = RC = 1 s (±2%)', tHit !== null && near(tHit, 1.0, 0.02), tHit);
  check('capacitor charge Q = CV', near(Math.abs(st(c, 'p3').q), 100e-6 * Math.abs(st(c, 'p3').V), 1e-6));
}
{
  const c = loop([['battery', { emf: 10, r: 0.001 }], ['resistor', { R: 10 }], ['inductor', { L: 0.1, r: 0.001 }]]);
  let t = 0, iTau = null;
  while (t < 0.1) { stepCircuit(c, 0.0005); t += 0.0005; if (iTau === null && t >= 0.01 - 1e-9) iTau = Math.abs(st(c, 'p3').I); }
  const iEnd = Math.abs(st(c, 'p3').I);
  check('RL current at t = L/R is 63.2% of final (±2%)', near(iTau / iEnd, 1 - Math.exp(-1), 0.02), iTau / iEnd);
  check('RL final current = V/R', near(iEnd, 10 / 10.002, 2e-3), iEnd);
}

console.log('Semiconductors');
{
  const c = loop([['battery', { emf: 9, r: 0 }], ['resistor', { R: 330 }], ['led', { wl: 630, maxI: 0.03 }, 2]]);
  run(c, 0.1);
  const I = Math.abs(st(c, 'p3').I), vf = ledForwardVoltage(630);
  check('LED + resistor: I ≈ (V − Vf)/R (±5%)', near(I, (9 - vf) / 330, 0.05), `${I} vs ${(9 - vf) / 330}`);
  check('LED light-out port reports power', (() => { const r = stepCircuit(c, 0.01); return r.ports.p3 && r.ports.p3.kind === 'light-out' && r.ports.p3.on && r.ports.p3.wavelength === 630; })());
  const c2 = loop([['battery', { emf: 9, r: 0.5 }], ['led', { wl: 470, maxI: 0.03 }, 2]]);
  const r2 = run(c2, 0.5);
  check('LED without resistor burns out (no crash)', st(c2, 'p2').burnt === true && r2.summary.ok !== undefined, JSON.stringify(r2.summary));
  check('blue LED needs more voltage than red', ledForwardVoltage(470) > ledForwardVoltage(630) + 0.8);
}
{
  const c = loop([['battery', { emf: 12, r: 0.01 }], ['resistor', { R: 1000 }], ['zener', { Vz: 5.1 }]]);
  // zener at rot 0 is reverse biased in loop() (see note above)
  run(c, 0.05);
  const v = Math.abs(st(c, 'p3').V);
  check('Zener holds ≈ Vz when reverse biased', near(v, 5.1, 0.04), v);
}
{
  // NPN in active region: Vcc 10 V -> Rc 100 Ω -> C; base from Vcc via 1 MΩ; emitter to ground
  const c = createCircuit({
    parts: [
      { id: 'v', type: 'battery', x: 0, y: 6, rot: 1, params: { emf: 10, r: 0.001 } },
      { id: 'rc', type: 'resistor', x: 9, y: 2, rot: 1, params: { R: 100 } },
      { id: 'rb', type: 'resistor', x: 4, y: 4, rot: 1, params: { R: 1e6 } },
      { id: 'q', type: 'npn', x: 8, y: 6, rot: 0, params: { beta: 100 } },
      { id: 'g', type: 'ground', x: 0, y: 10, rot: 0, params: {} },
    ],
    wires: [{ x1: 0, y1: 4, x2: 0, y2: 0 }, { x1: 0, y1: 0, x2: 9, y2: 0 }, { x1: 4, y1: 0, x2: 4, y2: 2 }, { x1: 4, y1: 6, x2: 6, y2: 6 },
      { x1: 9, y1: 8, x2: 9, y2: 10 }, { x1: 9, y1: 10, x2: 0, y2: 10 }, { x1: 0, y1: 10, x2: 0, y2: 8 }],
  });
  run(c, 0.05);
  const q = st(c, 'q');
  check('NPN active region: Ic ≈ β·Ib', q.Ib > 0 && near(q.I / q.Ib, 100, 0.05), `${q.I} / ${q.Ib}`);
}

console.log('Logic');
function gateCircuit(type, a, b) {
  // A at (0,-1), B at (0,1) for 2-input gates centred at (2,0); output Y at (4,0) -> 10 kΩ -> ground
  const parts = [
    { id: 'src', type: 'dcsource', x: -6, y: 4, rot: 1, params: { V: 5, limit: 1 } },
    { id: 'g0', type: 'ground', x: -6, y: 6, rot: 0, params: {} },
    { id: 'u', type, x: 2, y: 0, rot: 0, params: { vcc: 5 } },
    { id: 'rl', type: 'resistor', x: 6, y: 0, rot: 0, params: { R: 10000 } },
    { id: 'g1', type: 'ground', x: 8, y: 0, rot: 0, params: {} },
  ];
  const wires = [{ x1: -6, y1: 2, x2: -6, y2: -4 }];
  const ins = type === 'not' ? [[0, 0, a]] : [[0, -1, a], [0, 1, b]];
  ins.forEach(([x, y, v], i) => {
    if (v) wires.push({ x1: x, y1: y, x2: -6 + 0, y2: y }); // to the + rail at x=-6
    else parts.push({ id: 'gi' + i, type: 'ground', x, y, rot: 0, params: {} });
  });
  return createCircuit({ parts, wires });
}
const TT = { and: [0, 0, 0, 1], or: [0, 1, 1, 1], nand: [1, 1, 1, 0], nor: [1, 0, 0, 0], xor: [0, 1, 1, 0] };
for (const [type, tt] of Object.entries(TT)) {
  const got = [];
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const c = gateCircuit(type, a, b);
    run(c, 0.01, 0.005);
    const s = st(c, 'u');
    got.push(s.V > 2.5 ? 1 : 0);
  }
  check(`${type.toUpperCase()} truth table`, got.join('') === tt.join(''), got.join(''));
}
{
  const got = [0, 1].map((a) => { const c = gateCircuit('not', a, 0); run(c, 0.01, 0.005); return st(c, 'u').V > 2.5 ? 1 : 0; });
  check('NOT truth table', got.join('') === '10', got.join(''));
  const c = gateCircuit('and', 1, 1); run(c, 0.01, 0.005);
  check('logic high output ≈ supply', near(st(c, 'u').V, 5 * 10000 / 10025, 0.01), st(c, 'u').V);
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'flip-flop').circuit);
  const sw = c.parts.find((p) => p.type === 'switch'), btn = c.parts.find((p) => p.type === 'button'), ff = c.parts.find((p) => p.type === 'dff');
  run(c, 0.05);
  const q0 = st(c, ff.id).q;
  sw.params.closed = true; run(c, 0.05);
  const q1 = st(c, ff.id).q;
  btn.params.pressed = true; run(c, 0.05); btn.params.pressed = false; run(c, 0.05);
  const q2 = st(c, ff.id).q;
  sw.params.closed = false; run(c, 0.05);
  const q3 = st(c, ff.id).q;
  check('D flip-flop latches D on clock edge and holds it', q0 === 0 && q1 === 0 && q2 === 1 && q3 === 1, [q0, q1, q2, q3].join(''));
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'half-adder').circuit);
  const [sa, sb] = c.parts.filter((p) => p.type === 'switch');
  const leds = c.parts.filter((p) => p.type === 'led');
  const out = [];
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    sa.params.closed = !!a; sb.params.closed = !!b; run(c, 0.05);
    out.push(`${st(c, leds[0].id).I > 0.002 ? 1 : 0}${st(c, leds[1].id).I > 0.002 ? 1 : 0}`);
  }
  check('half adder preset: sum/carry', out.join(' ') === '00 10 10 01', out.join(' '));
}

console.log('Chip interpreter');
{
  const prog = compileProgram(EXAMPLES[0].code);
  check('blinker compiles', prog.ok, JSON.stringify(prog.errors));
  const s = createChipState();
  const toggles = []; let prev = 0;
  for (let t = 0; t <= 3.0001; t += 0.001) { runChip(prog, s, t, [0, 0, 0, 0]); if (s.outs[0] !== prev) { toggles.push(+t.toFixed(3)); prev = s.outs[0]; } }
  const gaps = toggles.slice(1).map((v, i) => v - toggles[i]);
  check('blinker toggles every 500 ms', toggles.length >= 5 && gaps.every((g) => Math.abs(g - 0.5) < 0.0015) && Math.abs(toggles[0] - 0.5) < 0.002, toggles.join(','));
  for (const ex of EXAMPLES) check(`example "${ex.name}" compiles`, compileProgram(ex.code).ok, JSON.stringify(compileProgram(ex.code).errors));
  const bad = compileProgram('out1 = 1\nif in1 > then out2 = 1\nin1 = 3\nwhile 1\nwait\nfoo bar');
  const lines = bad.errors.map((e) => e.line);
  check('errors carry line numbers', !bad.ok && lines.includes(2) && lines.includes(3) && lines.includes(5) && lines.includes(6) && lines.includes(4), JSON.stringify(bad.errors));
  const p2 = compileProgram('x = 0\nwhile x < 5\n  x = x + 1\n  wait 10ms\nend\nout1 = x == 5 and not (in1 > 0.5)\nif x >= 5 then out2 = 1 else out2 = 0');
  const s2 = createChipState();
  for (let t = 0; t < 0.2; t += 0.001) runChip(p2, s2, t, [0, 0, 0, 0]);
  check('while / wait / and / not / single-line if-else', p2.ok && s2.outs[0] === 1 && s2.outs[1] === 1, JSON.stringify(p2.errors) + ' ' + s2.outs);
  const inf = compileProgram('while 1\n x = x + 1\nend');
  const s3 = createChipState(); runChip(inf, s3, 0, [0, 0, 0, 0]);
  check('infinite loop is cut off by the step budget', s3.vars.x > 100);
  const cnt = compileProgram(EXAMPLES[2].code); const s4 = createChipState();
  for (let t = 0; t <= 5.0005; t += 0.001) runChip(cnt, s4, t, [0, 0, 0, 0]);
  check('binary counter shows 5 = 0101 after 5 s', s4.outs.join('') === '1010', s4.outs.join(''));
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'chip-blinker').circuit);
  const led = c.parts.find((p) => p.type === 'led');
  const times = []; let prev = false;
  for (let t = 0; t < 2.6; t += 0.01) { stepCircuit(c, 0.01); const on = st(c, led.id).I > 0.002; if (on !== prev) { times.push(+getSim(c).t.toFixed(2)); prev = on; } }
  check('chip blinker preset toggles the LED at 0.5 s period', times.length >= 4 && times.slice(1).every((v, i) => Math.abs(v - times[i] - 0.5) < 0.02), times.join(','));
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'light-alarm').circuit);
  const pd = c.parts.find((p) => p.type === 'photodiode'), bz = c.parts.find((p) => p.type === 'buzzer');
  run(c, 0.5);
  const quiet = Math.abs(st(c, bz.id).V) < 0.5;
  let loud = false;
  for (let t = 0; t < 1; t += 0.01) { stepCircuit(c, 0.01, { [pd.id]: 0.003 }); if (Math.abs(st(c, bz.id).V) > 2) loud = true; }
  check('light alarm: silent in the dark, buzzes with 3 mW of bench light', quiet && loud);
}

console.log('Bad states');
{
  const c = createCircuit({ parts: [{ id: 'b', type: 'battery', x: 0, y: 0, rot: 0, params: { emf: 9, r: 0.5 } }], wires: [{ x1: -2, y1: 0, x2: -2, y2: 2 }, { x1: -2, y1: 2, x2: 2, y2: 2 }, { x1: 2, y1: 2, x2: 2, y2: 0 }] });
  const r = run(c, 0.1);
  check('short circuit -> summary.ok=false, short=true, readable error', r.summary.ok === false && r.summary.short === true && /short/i.test(r.summary.error), JSON.stringify(r.summary));
  check('short circuit current finite (= ε/r)', near(Math.abs(st(c, 'b').I), 18, 0.01), st(c, 'b').I);
  const c2 = createCircuit({ parts: [{ id: 's', type: 'dcsource', x: 0, y: 0, rot: 0, params: { V: 12, limit: 2 } }], wires: [{ x1: -2, y1: 0, x2: -2, y2: 2 }, { x1: -2, y1: 2, x2: 2, y2: 2 }, { x1: 2, y1: 2, x2: 2, y2: 0 }] });
  const r2 = run(c2, 0.1);
  check('shorted bench supply limits current to its limit', near(Math.abs(st(c2, 's').I), 2, 1e-3) && r2.summary.short, st(c2, 's').I);
  const c3 = createCircuit({ parts: [{ id: 'r', type: 'resistor', x: 0, y: 0, rot: 0, params: { R: 100 } }, { id: 'c', type: 'capacitor', x: 10, y: 0, rot: 0, params: { C: 1e-6 } }], wires: [] });
  const r3 = run(c3, 0.05);
  check('floating parts with no source are fine', r3.summary.ok && Number.isFinite(st(c3, 'r').V));
  const c4 = createCircuit(); const r4 = run(c4, 0.05);
  check('empty circuit ok', r4.summary.ok);
  const c5 = createCircuit({ parts: [{ id: 'i', type: 'isource', x: 0, y: 0, rot: 0, params: { I: 0.01, vmax: 30 } }], wires: [] });
  run(c5, 0.05);
  check('open current source clamps to compliance voltage', Math.abs(st(c5, 'i').V) < 31, st(c5, 'i').V);
  const c6 = loop([['battery', { emf: 9, r: 0.01 }], ['fuse', { rating: 0.5 }], ['resistor', { R: 2 }]]);
  run(c6, 0.3);
  check('fuse blows above its rating and opens the circuit', st(c6, 'p2').blown && Math.abs(st(c6, 'p3').I) < 1e-6);
  const c7 = createCircuit({ parts: [{ id: 'x', type: 'nonsense', x: 0, y: 0 }, { id: 'r', type: 'resistor', x: 'a', y: 0 }], wires: [{ x1: 0, y1: 0, x2: 'q', y2: 1 }] });
  check('createCircuit drops invalid parts/wires', c7.parts.length === 0 && c7.wires.length === 0);
}

console.log('Presets + API');
for (const pr of PRESETS) {
  const c = createCircuit(pr.circuit);
  const r = run(c, 1.0, 1 / 60);
  const finite = c.parts.every((p) => { const s = st(c, p.id); return !s || Number.isFinite(s.V ?? 0) && Number.isFinite(s.I ?? 0); });
  check(`preset "${pr.name}" runs cleanly`, r.summary.ok && finite, JSON.stringify(r.summary));
}
{
  const c = createCircuit(PRESETS.find((p) => p.id === 'battery-bulb').circuit);
  run(c, 0.1);
  const bulb = c.parts.find((p) => p.type === 'bulb');
  check('battery + bulb: P ≈ ε²R/(R+r)²', near(st(c, bulb.id).P, 36 * 20 / (20.501 ** 2), 0.01), st(c, bulb.id).P);
  const c2 = createCircuit(PRESETS.find((p) => p.id === 'series-parallel').circuit);
  run(c2, 0.1);
  const bulbs = c2.parts.filter((p) => p.type === 'bulb').map((p) => st(c2, p.id).P);
  check('series bulbs dimmer than parallel bulbs', bulbs[0] < bulbs[2] / 3 && near(bulbs[0], bulbs[1], 0.01) && near(bulbs[2], bulbs[3], 0.01), bulbs.map((x) => x.toFixed(3)).join(','));
  const c3 = createCircuit(PRESETS.find((p) => p.id === 'transistor-switch').circuit);
  const sw = c3.parts.find((p) => p.type === 'switch'), b3 = c3.parts.find((p) => p.type === 'bulb');
  run(c3, 0.1); const off = st(c3, b3.id).P;
  sw.params.closed = true; run(c3, 0.1); const on = st(c3, b3.id).P;
  check('transistor switch turns bulb on', off < 0.01 && on > 0.6, `${off} -> ${on}`);
  const c4 = createCircuit(PRESETS.find((p) => p.id === 'laser-driver').circuit);
  const r4 = run(c4, 0.2);
  const lp = listPorts(c4);
  const port = r4.ports[lp[0].portId];
  check('laser driver: light-out port ≈ 6 mW at 650 nm', lp.length === 1 && lp[0].kind === 'light-out' && port.on && port.wavelength === 650 && port.power > 0.003 && port.power < 0.01, JSON.stringify(port));
  const c5 = createCircuit(PRESETS.find((p) => p.id === 'solar-motor').circuit);
  run(c5, 2);
  const m = c5.parts.find((p) => p.type === 'motor');
  check('solar cell drives the motor', st(c5, m.id).w > 50, st(c5, m.id).w);
  const c6 = createCircuit(PRESETS.find((p) => p.id === 'transformer').circuit);
  let vmax = 0; for (let t = 0; t < 0.5; t += 0.005) { stepCircuit(c6, 0.005); if (t > 0.3) vmax = Math.max(vmax, Math.abs(st(c6, c6.parts.find((p) => p.type === 'transformer').id).V2)); }
  check('transformer 2:1 gives ≈ half the amplitude', vmax > 4.5 && vmax < 6.3, vmax);
  const json = JSON.parse(JSON.stringify(c6));
  const c7 = createCircuit(json);
  check('circuit is JSON round-trippable', JSON.stringify(c7) === JSON.stringify(createCircuit(json)) && c7.parts.length === c6.parts.length);
  check('every component has explain text and terminals', COMPONENTS.every((d) => d.explain && d.explain.length > 20 && (d.tool || d.terms.length)));
  check('SI parsing/formatting', parseSI('10k') === 1e4 && Math.abs(parseSI('100µF') - 1e-4) < 1e-12 && parseSI('4.7M') === 4.7e6 && Math.abs(parseSI('2.2m') - 0.0022) < 1e-12 && formatSI(1e-4, 'F') === '100 µF' && formatSI(10000, 'Ω') === '10 kΩ');
}
{
  // performance: a mid-size nonlinear board
  const c = createCircuit(PRESETS.find((p) => p.id === 'half-adder').circuit);
  const t0 = performance.now();
  for (let i = 0; i < 120; i++) stepCircuit(c, 1 / 60);
  const ms = (performance.now() - t0) / 120;
  console.log(`  info half-adder: ${ms.toFixed(2)} ms per 1/60 s frame`);
  check('solver fast enough (< 6 ms per frame for a logic board)', ms < 6, ms);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
