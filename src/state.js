const KEY = 'elementa.save.v1';
const START = ['H', 'C', 'N', 'O', 'Na', 'Cl', 'Fe', 'Si', 'Ca', 'Cu'];

const listeners = new Map();
let data = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { unlocked: new Set(d.unlocked || START), discoveries: new Set(d.discoveries || []) };
    }
  } catch (_) { /* storage unavailable */ }
  return { unlocked: new Set(START), discoveries: new Set() };
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ unlocked: [...data.unlocked], discoveries: [...data.discoveries] }));
  } catch (_) { /* ignore */ }
}

function emit(evt, payload) {
  (listeners.get(evt) || []).forEach((fn) => { try { fn(payload); } catch (e) { console.error(e); } });
}

export const state = {
  isUnlocked: (sym) => data.unlocked.has(sym),
  unlocked: () => [...data.unlocked],
  unlock(sym, source = 'sandbox') {
    if (data.unlocked.has(sym)) return false;
    data.unlocked.add(sym); save(); emit('unlock', { symbol: sym, source });
    return true;
  },
  hasDiscovery: (id) => data.discoveries.has(id),
  discoveries: () => [...data.discoveries],
  discover(id) {
    if (data.discoveries.has(id)) return false;
    data.discoveries.add(id); save(); emit('discover', { id });
    return true;
  },
  on(evt, fn) {
    if (!listeners.has(evt)) listeners.set(evt, []);
    listeners.get(evt).push(fn);
    return () => listeners.set(evt, listeners.get(evt).filter((f) => f !== fn));
  },
  reset() { data = { unlocked: new Set(START), discoveries: new Set() }; save(); emit('unlock', { symbol: null, source: 'reset' }); },
  unlockAll(symbols) { symbols.forEach((s) => data.unlocked.add(s)); save(); emit('unlock', { symbol: null, source: 'debug' }); },
};
