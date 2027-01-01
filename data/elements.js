import A from './elements-1.js';
import B from './elements-2.js';

export const ELEMENTS = [...A, ...B].sort((a, b) => a.z - b.z);

const SYM = new Map(ELEMENTS.map((e) => [e.symbol, e]));
const Z = new Map(ELEMENTS.map((e) => [e.z, e]));

export const bySymbol = (s) => SYM.get(s);
export const byZ = (z) => Z.get(z);

