// All lessons, for the main page. The lessons themselves live in lessons.js next to each lab.
// A lesson: { id, title, lead, levels: [{ name, rounds }] }. A round: { make, ask, options, right, button, until, tell, eq, learn }
//   make() the situation, still at rest; until(world) the moment to stop at; tell(world) explains it with the numbers of this very run.
export const LESSONS = [
  { id: 'speed', title: 'Speed and momentum', lead: 'What makes things fast, and what happens when they collide', go: 'physics/motion', key: 'elementa.motion.v1', levels: 3 },
  { id: 'forces', title: 'Forces at work', lead: 'What holds, pulls and pushes things, measured in newtons', go: 'physics/motion', key: 'elementa.motion.v1', levels: 3 },
  { id: 'fall', title: 'Why planets do not fall', lead: 'They do. They just keep missing', go: 'space/orbits', key: 'elementa.orbits.v1', levels: 3 },
  { id: 'volcano', title: 'Why volcanoes stand where they do', lead: 'Plates, hot spots and the birth of mountains', go: 'space/plates', key: 'elementa.plates.v1', levels: 3 },
];
const read = (key, other) => { try { return JSON.parse(localStorage.getItem(key)) || other; } catch (_) { return other; } };
/** How many levels of a lesson are done. */
export const levelsDone = (l) => Math.min(l.levels, read(l.key, {}).lessons?.[l.id] || 0);

// ---------------------------------------------------------------- the notebook: every question, the guess, and what the answer was
const KEY = 'elementa.notebook.v1';
export const notebook = () => ({ entries: [], text: '', ...read(KEY, {}) });
const save = (n) => { try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (_) { /* storage unavailable */ } };
/** One entry per question: a second try replaces the first one. */
export function note(entry) { const n = notebook(); n.entries = [...n.entries.filter((e) => e.ask !== entry.ask), entry].slice(-200); save(n); }
export function writeNotes(text) { save({ ...notebook(), text: String(text).slice(0, 20000) }); }
