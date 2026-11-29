import A from './elements-1.js';
import B from './elements-2.js';

export const ELEMENTS = [...A, ...B].sort((a, b) => a.z - b.z);

const SYM = new Map(ELEMENTS.map((e) => [e.symbol, e]));
const Z = new Map(ELEMENTS.map((e) => [e.z, e]));

export const bySymbol = (s) => SYM.get(s);
export const byZ = (z) => Z.get(z);

// Phase of an element at temperature K, from its real melting/boiling points.
export function phaseAt(el, K) {
  if (!el) return 'solid';
  if (el.boilK != null && K >= el.boilK) return 'gas';
  if (el.meltK != null && K >= el.meltK) return 'liquid';
  if (el.meltK == null && el.boilK == null) return el.phase || 'solid';
  return 'solid';
}
