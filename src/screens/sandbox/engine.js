// Loads engine.wasm (built from engine.cpp) and shows its memory as typed arrays. One instance per world.
import { KIND, RC } from './materials.js';

const CAP = 400 * 224, CELLS = 100 * 56;
const F32 = Float32Array, F64 = Float64Array, I32 = Int32Array, U32 = Uint32Array, U16 = Uint16Array, U8 = Uint8Array, I8 = Int8Array;
// name, type, length: in the order of PLACES in engine.cpp
const LAYOUT = [
  ['map', I32, CAP], ...['px', 'py', 'vx', 'vy', 'temp', 'lat'].map((k) => [k, F32, CAP]), ['fuel', U16, CAP], ['mat', U8, CAP], ['life', U16, CAP], ['aux', U16, CAP], ['ph', U8, CAP], ['rest', U8, CAP], ['dir', I8, CAP], ['chg', U8, CAP],
  ...['m', 'e', 'o'].map((k) => [k, F64, CELLS]), ...['p', 't', 'u', 'v', 'gas'].map((k) => [k, F32, CELLS]), ...['block', 'shutR', 'shutD'].map((k) => [k, U8, CELLS]), ['wake', U8, 25 * 14],
  ...['meltK', 'boilK', 'density', 'liqDensity', 'molar', 'hc', 'sqrtCond', 'hiK', 'loK', 'hiL', 'loL', 'drag', 'slip', 'visc', 'tough', 'radHeat', 'swell'].map((k) => [k, F32, 256]), ['burnAt', F64, 256],
  ...['kind', 'fixedKind', 'solidKind', 'rc', 'inert', 'buoyant', 'isElement', 'look'].map((k) => [k, U8, 256]), ['above', F32, 256], ['below', F32, 256], ['picky', U8, 256], ['partner', U8, 65536],
  ['I', I32, 8], ['D', F64, 2], ['ID', I32, 8], ['pic', U32, CAP], ['tint', F32, CELLS],
];
export const TOP = 0, TICK = 1, CALM = 2, RATE = 3, RANDOM = 4;       // places in I
export const VIEW = { normal: 0, heat: 1, air: 2 };
export const LOOK = { PLAIN: 1, FIRE: 2, SPARK: 3, LAMP: 4, PLANT: 5, PH: 6, INERT: 7 };

const BUILT = '9861955b9b1f';      // stamp of engine.cpp, written by tools/build-engine.sh; also keeps browsers from mixing an old .wasm with new code
let compiled = null;
/** Must have finished before createSim(). Works in the browser, in workers and in node. */
export async function loadEngine() {
  if (compiled) return;
  const url = new URL(`./engine.wasm?${BUILT}`, import.meta.url);
  const bytes = url.protocol === 'file:' ? await (await import('node:fs/promises')).readFile(url) : await (await fetch(url)).arrayBuffer();
  compiled = await WebAssembly.compile(bytes);
}

/** calls: what the engine asks sim.js to do for single dots, see JS(...) in engine.cpp. */
export function createEngine(M, calls) {
  if (!compiled) throw new Error('await loadEngine() first');
  const x = new WebAssembly.Instance(compiled, { js: calls }).exports, mem = {};
  LAYOUT.forEach(([name, Type, n], k) => { mem[name] = new Type(x.memory.buffer, x.where(k), n); });
  for (const k of ['meltK', 'boilK', 'density', 'liqDensity', 'molar', 'hc', 'sqrtCond', 'hiK', 'loK', 'hiL', 'loL', 'drag', 'slip', 'visc', 'tough', 'radHeat', 'swell', 'kind', 'fixedKind', 'solidKind', 'rc', 'inert', 'buoyant', 'isElement']) mem[k].set(M[k]);
  M.burn.forEach((b, m) => { if (b) mem.burnAt[m] = b.at; });
  M.defs.forEach((d, m) => { if (d) mem.look[m] = { [RC.SPARK]: LOOK.SPARK, [RC.LAMP]: LOOK.LAMP, [RC.PLANT]: LOOK.PLANT, [RC.INDICATOR]: LOOK.PH }[M.rc[m]] || (M.kind[m] === KIND.FIRE ? LOOK.FIRE : M.inert[m] ? LOOK.INERT : LOOK.PLAIN); });
  ['fire', 'spark', 'smoke', 'plant', 'fan', 'water'].forEach((k, i) => { mem.ID[i] = M.id(k); });
  x.init();
  return { ...x, mem };
}
