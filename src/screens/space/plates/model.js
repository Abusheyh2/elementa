// Two plates in a cut through the crust, 1600 km wide. Time in millions of years, lengths in km. Pure, no DOM.
// Each plate is a row of pieces 5 km wide, counted from the boundary outward. The crust floats on the mantle (isostasy): thick crust stands high.
export const DX = 5, N = 160;                 // km per piece; pieces per plate
export const CONTINENT = 35, OCEAN = 7;       // normal thickness of the crust
const EROSION = 1 / 32, SETTLE = 0.16;        // share of the height above the sea that rain takes away per million years
const ARC = 30, COLLIDE = 40;                 // where volcanoes stand behind a trench, and how wide a collision reaches, in pieces

let ids = 0;                    // every piece has a number, so that the picture can mark it and its movement can be seen
const land = (t = CONTINENT) => ({ id: ++ids, kind: 'land', t, age: 500, mud: 0, lava: 0, shells: false });
const sea = (age) => ({ id: ++ids, kind: 'sea', t: OCEAN, age, mud: 0, lava: 0, shells: false });
const fill = (side) => { while (side.length < N) side.push(again(side.at(-1))); };
const again = (p) => ({ ...p, id: ++ids });      // the world goes on beyond the edge of the picture
/** Where a continent once split from another one, its edge is thin. */
/** layout: pieces of a plate from the boundary outward, e.g. [['sea', 80], ['land', 80]] */
const plate = (layout) => { const out = []; for (const [kind, n, age = 40] of layout) for (let i = 0, coast = out.length > 0; i < n; i++) out.push(kind === 'land' ? land(coast && i < 20 ? 11 + 1.2 * i : CONTINENT) : sea(age + i * 0.15)); while (out.length < N) out.push(again(out.at(-1))); return out.slice(0, N); };
export function createCrust({ left, right, speed = 0, plume = null } = {}) { return { t: 0, L: plate(left), R: plate(right), speed, moved: 0, turn: 0, view: 0, slab: null, broken: null, opening: 0, plume, quakes: [], fires: [], marine: 0, top: 0, rifted: 0, rnd: Math.random }; }

/** Height of the surface above the sea level, in km. Continents float like ice; the sea floor sinks while it cools. */
export function height(p) {
  if (p.kind === 'land') return p.t * 0.1515 - 4.8 + p.lava * 0.55;
  return -2.5 - 0.35 * Math.sqrt(Math.min(80, p.age)) + p.lava * 0.62 + p.mud * 0.3;
}
export const base = (p) => height(p) - p.t - p.lava - p.mud;       // bottom of the crust
/** x = distance from the boundary in km (negative = left plate). */
export const at = (k, x) => { const side = x < 0 ? k.L : k.R; return side[Math.min(side.length - 1, Math.floor(Math.abs(x) / DX))]; };
/** Which side goes down: sea floor under land, the older under the younger sea floor, and once it has begun, the same side goes on. */
const sinks = (k, a, b) => (a.kind === 'land' && b.kind === 'land' ? null : a.kind === 'land' ? 'R' : b.kind === 'land' ? 'L' : k.slab ? k.slab.side : a.age > b.age ? 'L' : 'R');
export const GONE = 760;                       // a slab is out of the picture at this length

/** dt in million years. speed in cm per year = 10 km per million years: > 0 pushes the plates together, < 0 pulls them apart. */
export function step(k, dt) {
  k.t += dt; const km = k.speed * 10 * dt; k.moved += km; for (const side of [k.L, k.R]) for (const p of side) p.age += dt; k.fires = [];
  while (k.moved >= DX) { k.moved -= DX; press(k); } while (k.moved <= -DX * 2) { k.moved += DX * 2; spread(k); }
  if (k.broken) { const q = k.broken, d = 55 * dt; q.from += d; q.length = Math.min(GONE, q.length + d); if (q.from >= q.length) k.broken = null; }      // a slab that broke off sinks on by its own weight
  if (k.view) { const back = Math.sign(k.view) * Math.min(Math.abs(k.view), dt * 9); k.view -= back; }      // the picture follows the boundary
  // volcanoes: behind a trench, once the plate is deep enough to lose its water; over a rift; over a hot spot
  if (k.slab && k.slab.length > 300 && k.speed > 0.4) { const over = k.slab.side === 'L' ? k.R : k.L; for (let i = ARC - 4; i <= ARC + 4; i++) over[i].lava = Math.min(9, over[i].lava + 0.16 * dt * k.speed * Math.exp(-(((i - ARC) / 2) ** 2))); k.fires.push([(k.slab.side === 'L' ? 1 : -1) * ARC * DX, 'arc']); }
  if (k.speed < -0.3) k.fires.push([0, 'ridge']);
  if (k.plume !== null && Math.sin(k.t * 2.1) > 0.3) {      // it breaks through in bursts, so the islands stand apart
    const i = Math.floor(Math.abs(k.plume) / DX), side = k.plume < 0 ? k.L : k.R, rate = 4.6 * Math.max(0.8, Math.abs(k.speed)) * dt;
    for (let j = -6; j <= 6; j++) if (side[i + j]) side[i + j].lava += Math.max(0, Math.min(rate * Math.exp(-((j / 3) ** 2)), 12 - side[i + j].lava)); k.fires.push([k.plume, 'plume']);
  }
  // rain carries mountains into the sea
  let mud = 0; const wet = []; k.top = -99;
  for (const side of [k.L, k.R]) for (let i = 0; i < N; i++) { const p = side[i], h = height(p); if (h > k.top) k.top = h; if (h > 0) { const cut = h * EROSION * dt * 3.2; if (p.lava > 0) { const q = Math.min(p.lava, cut); p.lava -= q; mud += q * 0.4; } else if (p.kind === 'land' && p.t > CONTINENT - 1.5) { p.t -= cut * 1.6; mud += cut; } } else if (i > 0 && i < N - 1 && (height(side[i - 1]) > 0 || height(side[i + 1]) > 0 || (side[i - 1].mud > p.mud + 0.5) || side[i + 1].mud > p.mud + 0.5)) wet.push(p); }
  if (wet.length) for (const p of wet) if (p.mud < 4.5) { p.mud += Math.min(0.3, mud * SETTLE / wet.length + 0.01 * dt); p.shells = true; }
  for (const side of [k.L, k.R]) for (let i = 1; i < N - 1; i++) { const a = side[i], b = side[i + 1], d = a.t - b.t; if (a.kind === 'land' && b.kind === 'land' && Math.abs(d) > 1.2) { const q = d * 0.02 * Math.min(1, dt); a.t -= q; b.t += q; } }      // steep crust spreads under its own weight
  for (const q of k.quakes) q.old += dt; k.quakes = k.quakes.filter((q) => q.old < 1.2);
}
/** The sea floor goes to sleep: where two sea floors with continents behind them are pushed together, the old ridge dies, both become one plate, and it breaks at its weakest place, the edge of a continent. */
function weld(k) {
  const n = (side) => side.findIndex((p) => p.kind === 'land'), l = n(k.L), r = n(k.R); if (l < 1 && r < 1) return; const right = r > 0 && (l < 1 || r <= l), over = right ? k.R : k.L, down = right ? k.L : k.R, m = right ? r : l;
  down.unshift(...over.splice(0, m).reverse()); fill(over);      // may be longer than the picture is wide
  const s = right ? 1 : -1; k.view += s * m; if (k.plume !== null) k.plume -= s * m * DX; for (const q of k.quakes) if (q.along === undefined) q.x -= s * m * DX;
}
const letGo = (k) => { if (k.slab) { k.broken = { ...k.slab, from: 0 }; k.slab = null; } };
/** The plates come 5 km closer: one piece has to go somewhere. */
function press(k) {
  k.opening = 0; if (!k.slab && k.L[0].kind === 'sea' && k.R[0].kind === 'sea') weld(k); const who = sinks(k, k.L[0], k.R[0]);
  if (!who) {      // two continents: nobody sinks, the crust is folded and piled up
    letGo(k); k.turn ^= 1; const side = k.turn ? k.L : k.R, p = side.shift(); fill(side); const shells = p.shells || p.mud > 0.5; let sum = 0; for (let i = 0; i < COLLIDE; i++) sum += Math.exp(-((i / 15) ** 2));
    for (let i = 0; i < COLLIDE; i++) { const q = side[i], w = Math.exp(-((i / 15) ** 2)) / sum; if (q.kind === 'sea') { q.kind = 'land'; q.shells = true; } q.t = Math.min(76, q.t + (p.t + p.mud + p.lava) * w); if (shells && i < 12) { q.shells = true; k.marine++; } }
    if (k.turn) quake(k, (k.rnd() - 0.5) * 150, 5 + k.rnd() * 25); return;
  }
  const down = who === 'L' ? k.L : k.R, up = who === 'L' ? k.R : k.L, s = down.shift(); fill(down); if (k.slab?.side !== who) { letGo(k); k.slab = { side: who, length: 0, pieces: [] }; } k.slab.length = Math.min(GONE, k.slab.length + DX); k.slab.pieces.unshift(s); if (k.slab.pieces.length > GONE / DX) k.slab.pieces.pop();
  up[1].mud = Math.min(5, up[1].mud + s.mud * 0.25); if (s.mud > 0.3) up[1].shells = true; if (k.rnd() < 0.5) k.quakes.push({ along: k.rnd() * Math.min(520, k.slab.length), old: 0 });
}
/** The plates move 5 km each away from the boundary: new crust fills the gap. */
function spread(k) {
  const a = k.L[0], b = k.R[0]; letGo(k);
  if (k.opening < 24 && (a.kind === 'land' || b.kind === 'land')) { k.opening++; const thin = Math.max(OCEAN + 2, CONTINENT - k.opening * 1.25); for (const side of [k.L, k.R]) { side.unshift(k.opening < 21 ? land(thin) : sea(0)); side.pop(); for (let i = 1; i < 14; i++) if (side[i].kind === 'land') side[i].t = Math.max(thin, side[i].t - 0.5 * (1 - i / 14)); } k.rifted++; }
  else for (const side of [k.L, k.R]) { side.unshift({ ...sea(0), up: Math.floor(k.t / 0.9) % 2 === 0 }); side.pop(); }
  if (k.rnd() < 0.5) quake(k, (k.rnd() - 0.5) * 40, 3 + k.rnd() * 8);
}
const quake = (k, x, depth) => { k.quakes.push({ x, depth, old: 0 }); };

// ---------------------------------------------------------------- measuring
/** Width of the sea around the boundary in km, 0 if there is land. */
export function ocean(k) { let n = 0; for (const side of [k.L, k.R]) for (const p of side) { if (height(p) > -2.2) break; n++; } return n * DX; }
/** Heights above the sea that stand alone: separate islands on the sea floor. */
export function islands(k) { let n = 0, on = false; for (const p of [...k.L].reverse().concat(k.R)) { const dry = p.kind === 'sea' && height(p) > 0; if (dry && !on) n++; on = dry; } return n; }
/** Highest place whose rock was once sea floor. */
export function shellPeak(k) { let m = -9; for (const side of [k.L, k.R]) for (const p of side) if (p.shells) m = Math.max(m, height(p)); return m; }
