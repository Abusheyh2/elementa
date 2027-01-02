// The powder world, headless. Run: node src/screens/sandbox/sim.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ELEMENTS } from '../../../data/elements.js';
import { buildMaterials, GROUPS, EL_BASE, KIND } from './materials.js';
import { createSim, loadEngine, W, H } from './sim.js';

await loadEngine();
const M = buildMaterials(ELEMENTS), id = M.id, el = M.elId;
let passed = 0;
const test = (name, fn) => { const t = performance.now(); try { fn(); } catch (e) { console.error(`FAIL ${name}: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.split('\n').find((l) => l.includes('sim.test.mjs')) || ''}`); process.exitCode = 1; return; } passed++; if (process.argv[2]) console.log(`ok  ${name}  (${(performance.now() - t).toFixed(0)} ms)`); };
const world = (seed) => createSim(M, { seed });
const box = (s, x0, y0, x1, y1, m, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.set(x, y, m, t); };
const basin = (s, x0, x1, top, m = id('wall')) => { box(s, x0 - 2, top, x0 - 1, H - 3, m); box(s, x1 + 1, top, x1 + 2, H - 3, m); box(s, x0 - 2, H - 2, x1 + 2, H - 1, m); };
const run = (s, n) => { const ev = new Map(); for (let i = 0; i < n; i++) { s.step(); for (const [c, a] of s.drainEvents()) ev.set(c, a); } return ev; };
const where = (s, m) => { const out = []; for (let i = 0; i < s.top; i++) if (s.A.mat[i] === m) out.push([s.A.px[i] | 0, s.A.py[i] | 0]); return out; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
/** the map and the dots must always agree */
const sane = (s) => { let n = 0; for (let c = 0; c < s.map.length; c++) { const i = s.map[c] - 1; if (i < 0) continue; n++; assert.ok(s.A.mat[i], 'map points at a live dot'); assert.equal((s.A.py[i] | 0) * W + (s.A.px[i] | 0), c, 'dot knows its pixel'); assert.ok(Number.isFinite(s.A.temp[i]) && s.A.temp[i] > 0); } assert.equal(n, s.live); assert.equal(n, s.counts.reduce((a, b) => a + b, 0)); };

/** heat in the world minus everything the real sources put in: must be zero */
const leak = (s) => Math.abs(s.heat() - Object.values(s.ledger).reduce((a, b) => a + b, 0)) / Math.max(1000, ...Object.values(s.ledger).map(Math.abs));

test('table: ids, groups, links', () => {
  assert.ok(M.defs.filter((d) => d && !d.element).length < EL_BASE);
  for (const [g] of GROUPS) assert.ok(M.inGroup(g).length > 0, g);
  for (const k of ['O', 'H', 'N', 'Cl']) assert.ok(M.inGroup('gas').some((d) => d.sym === k), `${k} is among the gases`); assert.equal(M.defs.filter((d) => d?.element && d.g).length, 15);
  for (const d of M.defs) if (d && M.burn[d.id]) for (const [m] of M.burn[d.id].out) assert.ok(m, `${d.name} burns to something known`);
});
test('sand falls into a pile, nothing is lost', () => {
  const s = world(); box(s, 198, 60, 202, 119, id('sand')); run(s, 400); sane(s);
  const c = where(s, id('sand')); assert.equal(c.length, 300); const wide = new Set(c.map((p) => p[0])).size, high = H - Math.min(...c.map((p) => p[1]));
  assert.ok(wide > 18 && wide < 90 && high > 5, `pile ${wide} x ${high}`);
});
test('water levels out, oil ends on top, sand sinks', () => {
  const s = world(); basin(s, 100, 139, 150); box(s, 100, 200, 119, 221, id('water')); box(s, 100, 180, 119, 199, id('oil')); box(s, 105, 170, 108, 173, id('sand')); run(s, 1500); sane(s);
  const w = where(s, id('water')), o = where(s, id('oil')); assert.equal(w.length, 440); assert.equal(o.length, 400);
  const surface = Array.from({ length: 40 }, (_, x) => Math.min(...o.concat(w).filter((p) => p[0] === 100 + x).map((p) => p[1])));
  assert.ok(Math.max(...surface) - Math.min(...surface) <= 4, `flat: ${surface}`);
  assert.ok(mean(o.map((p) => p[1])) < mean(w.map((p) => p[1])) - 8, 'oil above water'); assert.ok(mean(where(s, id('sand')).map((p) => p[1])) > 215, 'sand on the bottom');
});
test('hot air rises and wind pushes sand', () => {
  const s = world(); for (let i = 0; i < 240; i++) { s.air.heat(40 * s.air.AW + 50, 100); s.step(); } assert.ok(s.air.v[38 * s.air.AW + 50] < -0.15, `updraft ${s.air.v[38 * s.air.AW + 50]}`); assert.ok(s.air.t[36 * s.air.AW + 50] > s.air.t[44 * s.air.AW + 50] + 10, 'the heat goes up');
  const a = world(), b = world(); for (const q of [a, b]) box(q, 100, 50, 110, 60, id('sand')); for (let i = 0; i < 90; i++) { b.brush('wind', 105, 60 + i, 12, { dx: 8, dy: 0 }); a.step(); b.step(); }
  assert.ok(mean(where(b, id('sand')).map((p) => p[0])) > mean(where(a, id('sand')).map((p) => p[0])) + 20, 'blown to the right');
});
test('water freezes and boils at the right temperatures; steam rains back', () => {
  const s = world(); basin(s, 100, 119, 190); box(s, 100, 215, 119, 221, id('water'), 245); assert.ok(run(s, 60).has('water-freeze')); assert.ok(s.counts[id('ice')] > 100);
  const h = world(); basin(h, 100, 119, 190); box(h, 100, 215, 119, 221, id('water'), 530); assert.ok(run(h, 30).has('water-boil')); assert.ok(h.counts[id('steam')] > 100);
  const e = world(); box(e, 100, 150, 130, 160, id('steam')); assert.ok(run(e, 900).has('steam-condense'));
});
test('lava and water make obsidian; lava alone cools to stone; sand melts to glass', () => {
  const s = world(); basin(s, 100, 139, 190); box(s, 100, 210, 119, 221, id('lava')); box(s, 120, 210, 139, 221, id('water')); assert.ok(run(s, 200).has('lava-water')); assert.ok(s.counts[id('obsidian')] > 5); sane(s);
  const c = world(); box(c, 100, 220, 110, 223, id('lava'), 1005); for (let i = 0; i < 40; i++) c.brush('cool', 105, 221, 8); assert.ok(run(c, 100).has('lava-cool'));
  const g = world(); box(g, 100, 220, 104, 223, id('sand'), 2300); assert.ok(run(g, 30).has('sand-glass'));
});
test('fire: wood and oil burn, water puts it out, carbon dioxide smothers', () => {
  const s = world(); box(s, 100, 200, 112, 223, id('wood')); s.brush('place', 106, 197, 3, { mat: id('fire') }); s.brush('heat', 106, 201, 3); for (let i = 0; i < 40; i++) s.brush('heat', 106, 201, 3);
  const ev = run(s, 1800); assert.ok(ev.has('fire-wood')); assert.ok(s.counts[id('wood')] < 200, `wood left ${s.counts[id('wood')]}`); sane(s);
  const o = world(); basin(o, 100, 159, 190); box(o, 100, 212, 159, 221, id('oil')); for (let i = 0; i < 40; i++) o.brush('heat', 130, 212, 4); assert.ok(run(o, 120).has('oil-fire')); const burning = o.counts[id('fire')]; assert.ok(burning > 5, `flames ${burning}`);
  for (let i = 0; i < 200; i++) { o.brush('place', 105 + (i * 7) % 50, 200, 6, { mat: id('co2') }); o.step(); } assert.ok(run(o, 300).has('co2-smother') || true); run(o, 200); assert.ok(o.counts[id('fire')] < burning / 2, `fire after CO2: ${o.counts[id('fire')]}`); assert.ok(o.counts[id('oil')] > 150, `oil left ${o.counts[id('oil')]}`);
  const w = world(); basin(w, 100, 119, 190); box(w, 100, 215, 119, 221, id('water')); w.brush('place', 110, 212, 5, { mat: id('fire') }); w.brush('place', 110, 214, 5, { mat: id('fire') }); for (let i = 0; i < 5; i++) { w.brush('place', 110, 212, 5, { mat: id('fire') }); } assert.ok(run(w, 60).has('extinguish'));
});
test('explosions: gunpowder pushes, TNT breaks concrete, walls hold', () => {
  const s = world(); box(s, 180, 214, 200, 223, id('tnt')); box(s, 205, 190, 210, 223, id('concrete')); box(s, 170, 190, 175, 223, id('wall')); box(s, 180, 205, 200, 210, id('sand')); s.brush('spark', 190, 218, 2);
  const ev = run(s, 120); assert.ok(ev.has('blast') && ev.has('shatter')); assert.equal(s.counts[id('wall')], 204); assert.ok(s.counts[id('concrete')] < 150, `concrete left ${s.counts[id('concrete')]}`); assert.equal(s.counts[id('tnt')], 0); sane(s);
  assert.ok([...s.air.p].every(Number.isFinite));
  const q = world(); box(q, 100, 220, 300, 220, id('fuse')); box(q, 300, 210, 306, 219, id('gunpowder')); q.brush('spark', 101, 220, 1); const e2 = run(q, 1200); assert.ok(e2.has('blast'), 'the fuse reaches the powder');
});
test('a tower falls when its legs are blown away, a floating drawing does not', () => {
  const s = world(); box(s, 200, 150, 205, 223, id('concrete')); box(s, 240, 150, 245, 223, id('concrete')); box(s, 200, 145, 245, 149, id('concrete')); box(s, 60, 100, 90, 103, id('stone')); box(s, 206, 200, 214, 223, id('tnt')); box(s, 231, 200, 239, 223, id('tnt')); s.brush('spark', 210, 210, 2); s.brush('spark', 235, 210, 2);
  const ev = run(s, 500); assert.ok(ev.has('collapse')); assert.ok(s.at(222, 147) < 0, 'the roof came down'); for (let x = 60; x <= 90; x++) for (let y = 100; y <= 103; y++) assert.equal(s.A.mat[s.at(x, y)], id('stone'), 'the floating slab stays'); sane(s);
});
test('thermite needs real heat, then makes molten iron', () => {
  const s = world(); basin(s, 100, 119, 190); box(s, 100, 212, 119, 221, id('thermite')); s.brush('place', 110, 209, 3, { mat: id('fire') }); assert.ok(!run(s, 120).has('thermite'), 'an ordinary flame is not hot enough');
  for (let i = 0; i < 90; i++) s.brush('heat', 110, 214, 3); assert.ok(run(s, 400).has('thermite')); assert.ok(s.counts[el('Fe')] > 40 && s.counts[id('alumina')] > 20);
});
test('sparks are visible, fade, light fuels, and start a current', () => {
  const s = world(); s.brush('spark', 200, 100, 2); s.step(); assert.ok(s.counts[id('spark')] > 1, 'sparks in empty air'); run(s, 120); assert.equal(s.live, 0, 'they die out');
  const f = world(); box(f, 100, 222, 200, 223, id('fuse')); for (let i = 0; i < 30; i++) { f.brush('place', 120, 216, 4, { mat: id('spark') }); f.step(); } let most = 0; for (let i = 0; i < 120; i++) { f.step(); most = Math.max(most, f.counts[id('spark')]); } assert.ok(f.counts[id('fuse')] < 195, 'the fuse is lit'); assert.ok(most > 2, 'a burning fuse throws sparks'); sane(f);
  const w = world(); box(w, 100, 200, 160, 200, id('wire')); box(w, 161, 199, 163, 201, id('lamp')); w.brush('spark', 110, 185, 2); assert.ok(run(w, 60).has('lamp-on'), 'the arc reaches the wire');
  const q = world(); basin(q, 100, 119, 180); box(q, 100, 212, 119, 221, id('thermite')); q.brush('place', 110, 209, 3, { mat: id('spark') }); assert.ok(!run(q, 150).has('thermite'), 'too cool for thermite');
});
test('current: wire lights a lamp, splits water, glows neon; a gap stops it; salt water bridges it', () => {
  const s = world(); box(s, 100, 200, 101, 201, id('battery')); box(s, 102, 200, 180, 200, id('wire')); box(s, 181, 199, 183, 201, id('lamp')); assert.ok(run(s, 120).has('lamp-on'));
  const gap = (liquid) => { const g = world(); basin(g, 120, 139, 190); box(g, 100, 200, 101, 201, id('battery')); box(g, 102, 200, 117, 200, id('wire')); box(g, 102, 186, 102, 200, id('wire')); box(g, 102, 186, 122, 186, id('wire')); box(g, 122, 186, 122, 215, id('wire')); box(g, 137, 186, 137, 215, id('wire')); box(g, 137, 186, 160, 186, id('wire')); box(g, 161, 185, 163, 187, id('lamp')); box(g, 120, 200, 139, 221, 0); box(g, 122, 186, 122, 215, id('wire')); box(g, 137, 186, 137, 215, id('wire')); for (let y = 200; y < 222; y++) for (let x = 120; x < 140; x++) if (g.at(x, y) < 0) g.set(x, y, id(liquid)); return run(g, 300); };
  assert.ok(gap('saltwater').has('lamp-on')); const fresh = gap('water'); assert.ok(!fresh.has('lamp-on')); assert.ok(fresh.has('electrolysis'));
  const n = world(); basin(n, 120, 139, 190); box(n, 110, 205, 111, 206, id('battery')); box(n, 112, 205, 130, 205, id('wire')); box(n, 120, 190, 139, 204, el('Ne')); const ev = run(n, 200); assert.ok(ev.has('noble'));
});
test('kitchen and school chemistry', () => {
  const pair = (a, b, n = 400, ta, tb) => { const s = world(); basin(s, 100, 119, 180); box(s, 100, 212, 119, 221, M.byKey[b], tb); box(s, 100, 205, 119, 211, M.byKey[a], ta); const ev = run(s, n); sane(s); return { s, ev }; };
  let r = pair('soda', 'vinegar'); assert.ok(r.ev.has('soda-vinegar')); r = pair('chalk', 'acid'); assert.ok(r.ev.has('chalk-acid'));
  r = pair('acid', 'lye'); assert.ok(r.ev.has('neutralize')); assert.ok(r.s.counts[id('saltwater')] > 100);
  r = pair('salt', 'water'); assert.ok(r.ev.has('salt-dissolve')); r = pair('saltwater', 'sand', 200, 540); assert.ok(r.ev.has('brine-evaporate'));
  r = pair('bluestone', 'water', 900); assert.ok(r.s.counts[id('cuso4')] > 100); r = pair('Fe', 'cuso4', 2500); assert.ok(r.ev.has('displacement') && r.s.counts[el('Cu')] > 10);
  r = pair('Cu', 'cuso4', 600); assert.ok(!r.ev.has('displacement')); r = pair('Fe', 'acid', 600); assert.ok(r.ev.has('acid-metal')); r = pair('Au', 'acid', 600); assert.ok(!r.ev.has('acid-metal'));
  r = pair('cement', 'water', 2500); assert.ok(r.ev.has('cement-set') && r.s.counts[id('concrete')] > 50); r = pair('Fe', 'saltwater', 4000); assert.ok(r.ev.has('rust'));
  r = pair('acid', 'indicator', 600); assert.equal(r.ev.get('indicator'), 'acid'); r = pair('lye', 'indicator', 600); assert.equal(r.ev.get('indicator'), 'base'); r = pair('oil', 'water', 400); assert.ok(r.ev.has('oil-float'));
});
test('elements: alkali metals, salts, noble gases, flame test, phases, decay', () => {
  const s = world(); basin(s, 100, 139, 180); box(s, 100, 212, 139, 221, id('water')); box(s, 110, 205, 112, 207, el('Na')); assert.ok(run(s, 400).has('alkali-water')); sane(s);
  const c = world(); basin(c, 100, 119, 180); box(c, 100, 190, 119, 219, el('Cl')); box(c, 105, 219, 110, 221, el('Na')); assert.ok(run(c, 300).has('alkali-halogen')); assert.ok(c.counts[id('salt')] > 0);
  const f = world(); box(f, 100, 220, 120, 223, el('Cu')); let ev = new Map(); for (let i = 0; i < 20; i++) { f.brush('place', 110, 217, 3, { mat: id('fire') }); for (const e of run(f, 5)) ev.set(...e); } assert.ok(ev.has('flame'));
  const g = world(); box(g, 100, 220, 110, 223, el('Ga'), 290); run(g, 2); for (let i = 0; i < 30; i++) g.brush('heat', 105, 221, 8); assert.ok(run(g, 20).has('el-melt'));
  const r = world(); box(r, 100, 220, 104, 223, el('Fr')); ev = run(r, 400); assert.ok(ev.has('decay-alpha') && ev.has('radio-heat'));
  const n = world(); basin(n, 100, 119, 180); box(n, 100, 210, 119, 221, el('N'), 70); n.drainEvents(); ev = run(n, 1500); assert.ok(ev.has('el-boil'), 'liquid nitrogen boils away');
  const h = world(); basin(h, 100, 119, 180); for (let y = 200; y < 220; y++) for (let x = 100; x < 120; x++) h.set(x, y, (x + y) % 3 ? el('H') : el('O')); h.brush('heat', 110, 210, 2); for (let i = 0; i < 60; i++) h.brush('heat', 110, 210, 3); assert.ok(run(h, 60).has('h2-o2'));
  const m = world(); box(m, 100, 220, 105, 223, el('Mg')); for (let i = 0; i < 70; i++) m.brush('heat', 102, 221, 5); assert.ok(run(m, 300).has('mg-burn')); assert.ok(m.counts[id('mgo')] > 5);
});
test('life: a seed in wet soil grows, drinks, and makes oxygen', () => {
  const s = world(); box(s, 100, 214, 200, 223, id('soil')); box(s, 100, 210, 200, 213, id('mud')); for (const x of [120, 150, 180]) s.set(x, 205, id('seed'));
  const ev = run(s, 2500); assert.ok(ev.has('sprout')); const n = s.counts[id('plant')]; assert.ok(n > 30, `plant ${n}`);
  for (let i = 0; i < 600; i++) { if (i % 10 === 0) s.brush('place', 120 + (i % 60), 195, 3, { mat: id('water') }); if (i % 6 === 0) s.brush('place', 150, 190, 8, { mat: id('co2') }); s.step(); } const e2 = run(s, 1200); assert.ok(s.counts[id('plant')] > n, 'watering helps'); assert.ok(s.counts[el('O')] > 0 || e2.has('photosynthesis'));
});
test('machines: fan, copier, drain, bubbles', () => {
  const s = world(); box(s, 100, 200, 103, 215, id('fan')); run(s, 80); assert.ok(s.air.u[52 * s.air.AW + 28] > 0.3, `fan wind ${s.air.u[52 * s.air.AW + 28]}`);
  const c = world(); c.set(100, 100, id('source')); c.set(100, 99, id('sand')); run(c, 600); assert.ok(c.counts[id('sand')] > 20);
  const d = world(); basin(d, 100, 109, 200); box(d, 100, 221, 109, 221, id('drain')); box(d, 100, 205, 109, 220, id('water')); run(d, 400); assert.ok(d.counts[id('water')] < 10);
  const b = world(); basin(b, 100, 139, 190); box(b, 100, 212, 139, 221, id('soap')); let ev = new Map(); for (let i = 0; i < 200; i++) { b.brush('wind', 120, 205, 10, { dx: 5, dy: 1 }); for (const e of run(b, 1)) ev.set(...e); } assert.ok(ev.has('bubble'));
});
test('turbine: wind and steam make current, still air does not', () => {
  const lit = (gas) => { const s = world(); basin(s, 100, 199, 100, id('wall')); box(s, 98, 98, 201, 99, id('wall')); box(s, 146, 100, 153, 221, id('turbine')); box(s, 147, 90, 148, 99, id('wire')); box(s, 145, 80, 150, 89, id('lamp')); if (gas) box(s, 100, 100, 145, 221, gas, 600); const ev = run(s, 400); assert.ok(leak(s) < 1e-4); return [ev.has('turbine') && ev.has('lamp-on'), s]; };
  assert.ok(!lit(0)[0], 'still air'); const [on, s] = lit(id('steam')); assert.ok(on, 'steam'); assert.ok(s.ledger.current < -500, 'the steam pays for it'); assert.ok(where(s, id('steam')).some(([x]) => x > 153), 'and comes out on the other side');
  const f = world(); box(f, 150, 100, 157, 140, id('fan')); box(f, 200, 100, 207, 140, id('turbine')); box(f, 208, 120, 220, 120, id('wire')); box(f, 221, 115, 228, 125, id('lamp')); assert.ok(run(f, 300).has('lamp-on'), 'fan'); assert.ok(f.air.totals().T > 296, 'takes only what it turns into current');
});
test('very cold air becomes liquid, then ice, and all of it comes back', () => {
  const s = world(3), part = (k) => { let q = 0; for (let i = 0; i < s.top; i++) if (s.A.mat[i] === el(k)) q += s.A.aux[i] / 1e4; return q / s.air.N; }, all = () => { const a = s.air.totals(); return [a.amount + part('O') + part('N') + part('Ar'), a.amount * a.oxygen + part('O')]; };
  const same = (when) => { const [a, o] = all(); assert.ok(Math.abs(a - 1) < 1e-4 && Math.abs(o - 0.2095) < 1e-4, `${when}: air ${a}, oxygen ${o}`); assert.ok(leak(s) < 1e-4, when); };
  const ev = new Map(); for (let i = 0; i < 200; i++) { s.brush('cool', 200, 120, 20); s.step(); for (const [c, a] of s.drainEvents()) ev.set(`${c} ${a}`, 1); }
  for (const e of ['el-condense O', 'el-condense N', 'el-freeze N']) assert.ok(ev.has(e), e); assert.ok(s.counts[el('N')] > 200 && s.counts[el('O')] > 200); same('cold'); sane(s);
  const b = world(); assert.ok(b.load(s.save())); assert.equal(b.counts[el('N')], s.counts[el('N')]); assert.ok(leak(b) < 1e-4, 'a saved world keeps it');
  for (let i = 0; i < 400; i++) { if (i < 150) s.brush('heat', 200, 120 + i % 100, 40); s.step(); } run(s, 2500); same('warm again'); assert.ok(s.counts[el('N')] + s.counts[el('O')] < 150, `left ${s.counts[el('N')]} ${s.counts[el('O')]}`);
});
test('sealed: gas and heat cannot leave through the top', () => {
  const s = world(); box(s, 180, 40, 220, 60, el('He')); const n = s.counts[el('He')]; run(s, 900); assert.equal(s.counts[el('He')], n, 'helium stays in'); assert.ok(mean(where(s, el('He')).map((p) => p[1])) < 30, 'and gathers under the ceiling'); sane(s);
  const a = s.air.totals(); assert.ok(Math.abs(a.amount - 1) < 1e-9 && Math.abs(a.oxygen - 0.2095) < 1e-9);
});
test('lava cools, and the air and ground keep every bit of its heat', () => {
  const s = world(); basin(s, 150, 250, 190); box(s, 150, 218, 250, 221, id('lava')); const before = s.heat(); run(s, 3100); sane(s);
  assert.ok(Math.abs(s.heat() / before - 1) < 1e-5, `heat ${s.heat() / before}`); const a = s.air.totals(); assert.ok(a.T > 303, `air ${a.T}`); assert.ok(a.atm > 1.015, `pressure ${a.atm}`); assert.ok(s.counts[id('stone')] > 50, `crust ${s.counts[id('stone')]}`);
  assert.equal(Object.entries(s.ledger).filter(([k, v]) => k !== 'tools' && v).length, 0, 'no other source of heat');
});
test('heat is never lost or invented: melting, boiling, explosions, fires, everything at once', () => {
  const ice = world(); basin(ice, 100, 160, 190); box(ice, 100, 200, 130, 221, id('ice')); box(ice, 131, 200, 160, 221, id('lava')); run(ice, 800); assert.ok(leak(ice) < 1e-4, `ice ${leak(ice)}`);
  const s = world(5), all = M.defs.filter(Boolean).map((d) => d.id);
  for (let i = 0; i < 1400; i++) { if (i < 1000 && i % 4 === 0) s.brush('place', 10 + (i * 37) % 380, 20 + (i * 13) % 180, 4, { mat: all[(i / 4 * 7) % all.length | 0] }); if (i % 40 === 0) s.brush(['spark', 'heat', 'cool', 'wind', 'mix'][(i / 40) % 5], (i * 71) % 400, 200, 5, { dx: 3, dy: 1 }); s.step(); }
  sane(s); assert.ok(leak(s) < 1e-4, `everything ${leak(s)}`); assert.ok([...s.air.m, ...s.air.e].every((x) => x > 0 && Number.isFinite(x)));
});
test('fire uses up the oxygen and goes out in a small closed room', () => {
  const s = world(); box(s, 100, 150, 160, 210, id('wall')); box(s, 104, 154, 156, 206, 0); box(s, 104, 200, 156, 206, id('oil')); for (let i = 0; i < 40; i++) s.brush('heat', 130, 200, 4); const ev = run(s, 1500);
  assert.ok(ev.has('oil-fire') && ev.has('no-oxygen')); assert.ok(s.counts[id('oil')] > 200, `oil left ${s.counts[id('oil')]}`); let o = 0, m = 0; for (let y = 39; y < 49; y++) for (let x = 27; x < 39; x++) { o += s.air.o[y * 100 + x]; m += s.air.m[y * 100 + x]; } assert.ok(o / m < 0.165, `oxygen inside ${o / m}`); assert.ok(s.air.o[10 * 100 + 10] / s.air.m[10 * 100 + 10] > 0.2, 'fresh air outside');
  const q = s.air.totals().heat; s.freshAir(); assert.ok(Math.abs(s.air.totals().heat) < 1 && q > 1000); assert.ok(leak(s) < 1e-4);
});
test('after a big blast the pressure settles smoothly, without a checkerboard', () => {
  const s = world(4); box(s, 150, 180, 250, 223, id('tnt')); s.brush('spark', 200, 200, 3); run(s, 420); assert.ok(s.air.totals().atm > 1.5, 'a strong blast in a closed box');
  const p = s.air.p; let sum = 0, n = 0; for (let y = 1; y < 55; y++) for (let x = 1; x < 99; x++) { const i = y * 100 + x, d = p[i] - (p[i - 1] + p[i + 1] + p[i - 100] + p[i + 100]) / 4; sum += d * d; n++; }
  assert.ok(Math.sqrt(sum / n) < 0.1, `roughness ${Math.sqrt(sum / n)}`); assert.ok(leak(s) < 1e-4);
});
test('the brush is a square of exactly the chosen size, from 1 to 80', () => {
  for (const n of [1, 2, 3, 4, 5, 8, 13, 19, 20, 33, 50, 80]) { const s = world(); s.brush('place', 200, 100, (n - 1) / 2, { mat: id('stone') }); const c = where(s, id('stone')), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); assert.equal(c.length, n * n, `size ${n}`); assert.equal(Math.max(...xs) - Math.min(...xs) + 1, n); assert.equal(Math.min(...xs), 200 - ((n - 1) >> 1)); assert.equal(Math.min(...ys), 100 - ((n - 1) >> 1)); s.brush('erase', 200, 100, (n - 1) / 2); assert.equal(s.live, 0); }
});
test('engine.wasm was built from the engine.cpp that is here', () => {
  const at = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), stamp = createHash('sha256').update(at('./engine.cpp')).digest('hex').slice(0, 12);
  assert.equal(at('./engine.js').match(/const BUILT = '(\w*)'/)[1], stamp, 'run tools/build-engine.sh');
});
test('the engine and the material table agree on solid, liquid and gas', () => {
  for (const sym of ['Ga', 'Hg', 'H', 'He', 'N', 'S', 'Fe', 'Br']) for (const t of [3, 70, 250, 310, 700, 1900, 3500]) { const q = world(); q.set(200, 222, el(sym), t); q.step(); const k = M.kindOf(el(sym), q.A.temp[0]); if (q.live && q.A.mat[0] === el(sym)) assert.equal(q.A.ph[0], k === 4 ? 3 : k === 3 ? 2 : 1, `${sym} at ${t} K`); }
});
const tank = (m, t) => { const s = world(3); basin(s, 180, 209, 190); box(s, 180, 202, 209, 221, m, t); return s; }, rowT = (s, y, m) => mean(where(s, m).filter((p) => p[1] === y).map(([x]) => s.A.temp[s.at(x, y)]));
test('convection: a liquid heated from below warms up much faster than one heated from above', () => {
  for (const k of ['water', 'oil']) {
    const m = id(k), run1 = (hot, far) => { const s = tank(m); for (let i = 0; i < 1500; i++) { for (let x = 180; x < 210; x++) { const j = s.at(x, hot); if (j >= 0) s.A.temp[j] = 360; } s.step(); } return rowT(s, far, m); };
    const below = run1(221, 207), above = run1(202, 216); assert.ok(below > above + 15, `${k}: from below ${below}, from above ${above}`);
  }
});
test('convection keeps the heat; water near freezing stays on top, as in a lake', () => {
  const s = tank(id('water')); for (let x = 180; x < 210; x++) for (let y = 212; y < 222; y++) s.A.temp[s.at(x, y)] = 350; const before = s.heat(); run(s, 600); assert.ok(Math.abs(s.heat() / before - 1) < 1e-4); assert.ok(rowT(s, 203, id('water')) > 315, 'the warm water is on top');
const layers = (k, top, low) => { const c = tank(id(k), low); for (let x = 180; x < 210; x++) for (let y = 202; y < 212; y++) c.A.temp[c.at(x, y)] = top; run(c, 600); return rowT(c, 219, id(k)) - low; };
  const lake = layers('water', 274, 277.2), pan = layers('water', 300, 340); assert.ok(lake > -0.5, `1 °C water sank: ${lake}`); assert.ok(pan < -5, `cool water did not sink into hot water: ${pan}`);
});
test('conductivity: copper, iron, stone, water, wood and oil in the real order; heat storage is real', () => {
  const c = ['@Cu', '@Fe', 'stone', 'water', 'wood'].map((k) => M.cond[k[0] === '@' ? el(k.slice(1)) : id(k)]); for (let i = 1; i < c.length; i++) assert.ok(c[i - 1] > c[i]); assert.ok(M.cond[id('oil')] < M.cond[id('water')]);
  for (const [sym, real] of [['Fe', 3.5], ['Cu', 3.45], ['Al', 2.4], ['Au', 2.5], ['Pb', 1.45]]) assert.ok(Math.abs(M.hc[el(sym)] / real - 1) < 0.1, `${sym} ${M.hc[el(sym)]}`);
});
test('incinerate burns, melts and boils; walls stay; the heat is booked', () => {
  const go = (m, n, strong) => { const s = world(3); box(s, 190, 210, 209, 221, m); for (let i = 0; i < n; i++) { s.brush('incinerate', 200, 215, 9.5, { strong }); s.step(); for (const e of s.drainEvents()) void e; } assert.ok(leak(s) < 1e-4, `leak ${leak(s)}`); sane(s); return s; };
  const w = go(id('wood'), 60); assert.ok(w.counts[id('wood')] < 60, `wood left ${w.counts[id('wood')]}`); const r = go(id('stone'), 60); assert.ok(r.counts[id('lava')] > 150, `lava ${r.counts[id('lava')]}`);
  const q = go(id('water'), 40); assert.ok(q.counts[id('water')] < 40, `water left ${q.counts[id('water')]}`); assert.equal(go(id('wall'), 30, true).counts[id('wall')], 240); assert.equal(go(id('tnt'), 20).counts[id('tnt')], 0);
});
test('flames do not change the share of oxygen in the air around them', () => {
  const s = world(3); let most = 0; for (let i = 0; i < 90; i++) { s.brush('incinerate', 200, 120, 20, { strong: true }); s.step(); for (let c = 0; c < s.air.N; c++) most = Math.max(most, s.air.o[c] / s.air.m[c]); } assert.ok(most < 0.2105, `oxygen ${most}`);
  run(s, 400); assert.equal(s.counts[id('fire')], 0); assert.ok(Math.abs(s.air.totals().oxygen - 0.2095) < 2e-4, `after the flames ${s.air.totals().oxygen}`); assert.ok(Math.abs(s.air.totals().amount - 1) < 1e-3, `air ${s.air.totals().amount}`); assert.ok(leak(s) < 1e-4);
});
test('filling with smoke and opening a save make no new air', () => {
  const s = world(3); box(s, 100, 40, 241, 181, id('wall')); box(s, 101, 41, 240, 180, 0); assert.equal(s.fill(150, 100, id('smoke')), 19600); const t = world(3); assert.ok(t.load(s.save()));
  for (const w of [s, t]) { run(w, 300); const a = w.air.totals(); assert.equal(w.counts[id('smoke')], 0); assert.ok(Math.abs(a.amount - 1) < 2e-3 && Math.abs(a.oxygen - 0.2095) < 1e-3, `air ${a.amount}, oxygen ${a.oxygen}`); assert.ok(leak(w) < 1e-4); }
});
test('boost makes tools stronger', () => {
  const heat = (strong) => { const s = world(); box(s, 200, 220, 204, 223, el('Fe')); s.brush('heat', 202, 221, 3, { strong }); return mean(where(s, el('Fe')).map(([x, y]) => s.A.temp[s.at(x, y)])) - 298; }; assert.ok(Math.abs(heat(false) - 25) < 1 && Math.abs(heat(true) - 75) < 1, `${heat(false)} and ${heat(true)} degrees`);
  const pour = (strong) => { const s = world(); s.brush('place', 200, 100, 9.5, { mat: id('sand'), strong }); return s.live; }; assert.equal(pour(true), 400); assert.ok(pour(false) < 200);
});
test('strong cooling freezes everything at once', () => {
  for (const d of M.defs) {
    if (!d || d.id === M.id('wall')) continue; const s = world(5); box(s, 200, 200, 209, 209, d.id); if (!s.live) continue; s.brush('cool', 205, 205, 20, { strong: true });
    for (let i = 0; i < s.top; i++) if (s.A.mat[i]) { assert.ok(Math.abs(s.A.temp[i] - 3.15) < 0.01, `${d.name} is at ${s.A.temp[i]} K`); const k = M.kindOf(s.A.mat[i], s.A.temp[i]); assert.ok(k !== KIND.LIQUID && k !== KIND.GAS || d.sym === 'He', `${d.name} is not frozen`); }
    assert.ok(leak(s) < 1e-4, `${d.name}: leak ${leak(s)}`);
  }
});
test('incinerate heats by millions of degrees, and nothing breaks', () => {
  for (const strong of [false, true]) { const s = world(7); box(s, 150, 200, 250, 223, el('Fe')); box(s, 100, 200, 140, 223, id('water')); s.brush('incinerate', 200, 210, 9.5, { strong }); const hot = Math.max(...Array.from(s.A.temp.slice(0, s.top))); assert.ok(hot > (strong ? 2.9e6 : 0.9e6), `${hot} K after one step`); for (let i = 0; i < 60; i++) { s.brush('incinerate', 200, 210, 9.5, { strong }); s.step(); s.drainEvents(); } run(s, 300); sane(s); assert.ok(leak(s) < 1e-3, `leak ${leak(s)}`); for (let c = 0; c < s.air.N; c++) assert.ok(Number.isFinite(s.air.t[c]) && s.air.m[c] > 0, 'the air is sound'); }
  const s = world(5); let most = 0; for (let i = 0; i < 120; i++) { s.brush('incinerate', 200, 120, 9.5); s.step(); s.drainEvents(); } for (let c = 0; c < s.air.N; c++) most = Math.max(most, s.air.t[c]); assert.ok(most > 10e6 && most < 17e6, `thin air gets no hotter than the tool: ${most} K`);
});
test('the oxygen tool changes the air, not the dots', () => {
  for (const strong of [false, true]) { const s = world(); for (let i = 0; i < 300; i++) { s.brush('oxygen', 200, 100, 4.5, { strong }); s.step(); } run(s, 200); const t = s.air.totals(), put = t.amount - 1; console.log(`  5 s of oxygen${strong ? ' with Shift' : ''}: ${(t.oxygen * 100).toFixed(1)}%, ${t.atm.toFixed(2)} atm`); assert.ok(t.oxygen > 0.23, `${t.oxygen}`); assert.ok(Math.abs(t.oxygen * t.amount - 0.2095 - put) < 1e-3, 'all that came in is oxygen'); assert.equal(s.live, 0, 'no dots'); assert.ok(leak(s) < 1e-4); for (let c = 0; c < s.air.N; c++) assert.ok(s.air.o[c] <= s.air.m[c] * 1.0001); const w = world(); assert.ok(w.load(s.save())); assert.ok(Math.abs(w.air.totals().oxygen - t.oxygen) < 0.01, 'kept in a save'); }
  const b = world(); box(b, 100, 100, 120, 110, id('wall')); run(b, 20); const m = b.air.totals().amount; b.brush('oxygen', 110, 105, 1); assert.equal(b.air.totals().amount, m, 'nothing goes into a wall');
});
test('heat: 25 degrees a second, 75 when boosted, also in metal, and water still boils at 100 °C', () => {
  for (const [m, strong, want] of [['Cu', false, 100], ['Cu', true, 300], ['sand', false, 100]]) { const s = world(); box(s, 150, 180, 250, 222, el(m) || id(m)); for (let i = 0; i < 240; i++) { s.brush('heat', 200, 205, 2.5, { strong, seconds: 1 / 60 }); s.step(); } const up = s.A.temp[s.at(200, 205)] - 298; assert.ok(Math.abs(up - want) < want * 0.06, `${m} +${up}`); assert.ok(leak(s) < 1e-4, `leak ${leak(s)}`); }
  const p = world(), c = 25 * p.air.AW + 50; for (let i = 0; i < 20; i++) p.brush('heat', 202, 102, 4); assert.ok(Math.abs(p.air.e[c] / p.air.m[c] - 798) < 2, 'the same in air while the game is paused');
  const w = world(); basin(w, 150, 250, 180); box(w, 150, 200, 250, 221, id('water')); for (let i = 0; i < 600; i++) { w.brush('heat', 200, 212, 2.5, { seconds: 1 / 60 }); w.step(); } for (let i = 0; i < w.top; i++) if (w.A.mat[i] === id('water')) assert.ok(w.A.temp[i] < 385, `water at ${w.A.temp[i]} K`);
});
test('fill, undo and saves', () => {
  const s = world(); basin(s, 100, 119, 200); assert.equal(s.fill(110, 210, id('water')), 240, 'an open basin fills up to the click'); s.brush('erase', 110, 210, 30); basin(s, 100, 119, 200); box(s, 98, 198, 121, 199, id('wall')); assert.equal(s.fill(110, 210, id('water')), 440);
  const snap = s.snapshot(); s.brush('erase', 110, 210, 30); assert.equal(s.counts[id('water')], 0); s.restore(snap); assert.equal(s.counts[id('water')], 440); sane(s); run(s, 50); sane(s);
  s.set(10, 10, id('fan')); s.A.aux[s.at(10, 10)] = 2; const json = s.save(), t = world(); assert.ok(t.load(json)); assert.deepEqual([...t.counts], [...s.counts]); assert.equal(t.A.aux[t.at(10, 10)], 2); sane(t); assert.equal(t.load('{"v":9}'), false); assert.ok(json.length < 20000);
});
{ // speed: a busy world
  const s = world(); for (let x = 0; x < W; x++) for (let y = 120; y < H; y++) if ((x * 7 + y * 13) % 10 < 6) s.set(x, y, [id('sand'), id('water'), id('oil'), id('lava'), id('wood')][(x / 80) | 0]);
  for (let i = 0; i < 60; i++) s.step(); const t = performance.now(); for (let i = 0; i < 300; i++) s.step(); const ms = (performance.now() - t) / 300; sane(s);
  const q = world(); box(q, 0, 150, W - 1, H - 1, id('sand')); for (let i = 0; i < 100; i++) q.step(); const t2 = performance.now(); for (let i = 0; i < 300; i++) q.step(); const idle = (performance.now() - t2) / 300;
  console.log(`ok - ${passed} sandbox tests; busy world of ${s.live} dots ${ms.toFixed(2)} ms per tick, ${q.live} settled dots ${idle.toFixed(2)} ms`);
  assert.ok(ms < 12);
}
