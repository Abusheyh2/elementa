const KEY = 'elementa.save.v1';
const START = ['H', 'C', 'N', 'O', 'Na', 'Cl', 'Fe', 'Si', 'Ca', 'Cu'];

const listeners = new Map();
const fresh = () => ({ unlocked: new Set(START), discoveries: new Set(), quest: null, questsDone: new Set() });

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { unlocked: new Set(d.unlocked || START), discoveries: new Set(d.discoveries || []), quest: d.quest || null, questsDone: new Set(d.questsDone || []) };
    }
  } catch (_) { /* storage unavailable */ }
  return fresh();
}

let data = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      unlocked: [...data.unlocked], discoveries: [...data.discoveries], quest: data.quest, questsDone: [...data.questsDone],
    }));
  } catch (_) { /* ignore */ }
}

function emit(evt, payload) {
  (listeners.get(evt) || []).forEach((fn) => { try { fn(payload); } catch (e) { console.error(e); } });
}

// another tab saved: take over its progress, or the next save here would erase it
window.addEventListener('storage', (e) => { if (e.key === KEY) { data = load(); emit('unlock', { symbol: null, source: 'tab' }); emit('quest', {}); } });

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
  reset() { data = fresh(); save(); emit('unlock', { symbol: null, source: 'reset' }); emit('quest', {}); },
  // Quests: progress object (see quests/quests.js) or null; pass doneId when one is finished.
  quest: () => data.quest,
  questDone: (id) => data.questsDone.has(id),
  setQuest(progress, doneId) { data.quest = progress; if (doneId) data.questsDone.add(doneId); save(); emit('quest', {}); },
  /** Labs report what the player just did, e.g. signal('refined', { symbol: 'Cu' }). Not saved. */
  signal: (name, d = {}) => emit('signal', { name, data: d }),
  unlockAll(symbols) { symbols.forEach((s) => data.unlocked.add(s)); save(); emit('unlock', { symbol: null, source: 'debug' }); },
};
