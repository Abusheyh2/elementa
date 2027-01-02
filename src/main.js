import { ELEMENTS, bySymbol, byZ } from '../data/elements.js';
import { state } from './state.js';
import { sfx } from './audio/sfx.js';
import { showDiscovery, showCard, toast } from './ui/overlay.js';
import { loadFonts } from './ui/fonts.js';
import { initSpeedMenu } from './ui/speedMenu.js';
import { createQuests } from './quests/runner.js';

// ---------------------------------------------------------------- sections + routes
// Route ids are "section/screen" (e.g. "chem/sandbox") or "hub".
export const SECTIONS = [
  {
    id: 'chem', name: 'Chemistry', color: '#ffd166',
    blurb: 'Every element of the periodic table, real reactions, extraction and nuclear synthesis.',
    screens: [
      { id: 'sandbox', name: 'Sandbox', load: () => import('./screens/sandbox/index.js') },
      { id: 'refinery', name: 'Refinery', load: () => import('./screens/refinery/index.js') },
      { id: 'elements', name: 'Elements', load: () => import('./screens/elements.js') },
      { id: 'accelerator', name: 'Accelerator', load: () => import('./screens/accelerator/index.js') },
    ],
  },
  {
    id: 'physics', name: 'Physics', color: '#7fd0ff',
    blurb: 'Test bridges in a storm, build circuits, bend light, make waves, and roll balls through loops.',
    screens: [
      { id: 'lab', name: 'Engineering lab', load: () => import('./screens/physics/index.js') },
      { id: 'structures', name: 'Structure lab', load: () => import('./screens/physics/structures/index.js') },
      { id: 'motion', name: 'Motion lab', load: () => import('./screens/physics/motion/index.js') },
      { id: 'waves', name: 'Wave tank', load: () => import('./screens/physics/waves/index.js') },
      { id: 'classes', name: 'Classes', load: () => import('./screens/physics/classes/index.js') },
    ],
  },
  {
    id: 'bio', name: 'Biology', color: '#7ee0a8',
    blurb: 'Explore living things in 3D, play god on an island, and breed dragons.',
    screens: [
      { id: 'explorer', name: 'Life explorer', load: () => import('./screens/biology/index.js') },
      { id: 'ecology', name: 'Ecosystem', load: () => import('./screens/biology/ecology/index.js') },
      { id: 'genetics', name: 'Genetics lab', load: () => import('./screens/biology/genetics/index.js') },
    ],
  },
  {
    id: 'space', name: 'Earth and space', color: '#b58cff',
    blurb: 'Launch planets with real gravity, and move the plates of Earth to open oceans and raise mountains.',
    screens: [
      { id: 'orbits', name: 'Orbit lab', load: () => import('./screens/space/orbits/index.js') },
      { id: 'plates', name: 'Plate lab', load: () => import('./screens/space/plates/index.js') },
    ],
  },
];

const HUB = { id: 'hub', load: () => import('./screens/hub.js') };
const JOURNAL = { id: 'journal', load: () => import('./screens/journal/index.js') };

// old single-word ids still work: ctx.go('elements', ...)
const ALIASES = {
  sandbox: 'chem/sandbox', refinery: 'chem/refinery', elements: 'chem/elements', accelerator: 'chem/accelerator',
  chem: 'chem/sandbox', physics: 'physics/lab', lab: 'physics/lab', bio: 'bio/explorer', biology: 'bio/explorer', explorer: 'bio/explorer',
};

function resolve(route) {
  route = ALIASES[route] || route || 'hub';
  if (route === 'hub') return { route, section: null, screen: HUB };
  if (route === 'journal') return { route, section: null, screen: JOURNAL };
  const [secId, scrId] = route.split('/');
  const section = SECTIONS.find((s) => s.id === secId);
  const screen = section?.screens.find((s) => s.id === scrId) || section?.screens[0];
  if (!section || !screen) return { route: 'hub', section: null, screen: HUB };
  return { route: `${section.id}/${screen.id}`, section, screen };
}

// ---------------------------------------------------------------- navigation
const screenEl = document.getElementById('screen');
let current = null;   // { route, mod, root }
let switching = Promise.resolve();

const ctx = {
  ELEMENTS, bySymbol, byZ, state, sfx, showCard, toast, SECTIONS,
  showDiscovery: (card) => showDiscovery({ section: current?.route.split('/')[0], ...card }),
  go: (route, params) => go(route, params),
};
ctx.quests = createQuests(ctx, document.getElementById('quest'));

// history: 'push' adds a Back/Forward entry (normal navigation); 'replace' is for the first load
// and for hash changes the browser already recorded (Back/Forward, typed URLs, alias normalization).
function go(route, params = {}, { history: mode = 'push' } = {}) {
  switching = switching.then(() => doGo(route, params, mode)).catch((e) => console.error(e));
  return switching;
}

async function doGo(route, params, mode) {
  const r = resolve(route);
  if (current) {
    try { current.mod?.unmount?.(); } catch (e) { console.error(e); }
    current.root.remove();
    current = null;
  }
  renderNav(r);
  const root = document.createElement('div');
  root.dataset.screen = r.route;
  screenEl.appendChild(root);
  let mod = null;
  try {
    mod = (await r.screen.load()).default;
  } catch (e) {
    console.error(`Screen "${r.route}" failed to load`, e);
    root.innerHTML = `<div class="placeholder">Could not load this screen. Check your connection and try again.</div>`;
  }
  current = { route: r.route, mod, root };
  if (mod) {
    try { mod.mount(root, ctx, params); } catch (e) { console.error(e); root.innerHTML = `<div class="placeholder">This screen crashed. Check the console.</div>`; }
  }
  const url = '#' + r.route;
  try {
    if (mode === 'push' && location.hash !== url) history.pushState(null, '', url);
    else if (location.hash !== url) history.replaceState(null, '', url);
  } catch (_) { /* ignore */ }
}

// Nav buttons are built once and only toggled afterwards, so keyboard focus survives navigation.
let navSection;   // section id the sub-nav was last built for
function renderNav(r) {
  const secNav = document.getElementById('sections');
  if (!secNav.childElementCount) {
    SECTIONS.forEach((s) => {
      const b = document.createElement('button');
      b.className = 'btn sec-btn';
      b.dataset.sec = s.id;
      b.textContent = s.name;
      b.style.setProperty('--sec', s.color);
      b.addEventListener('click', () => { sfx.click(); go(`${s.id}/${s.screens[0].id}`); });
      secNav.appendChild(b);
    });
  }
  secNav.querySelectorAll('.sec-btn').forEach((b) => {
    const on = b.dataset.sec === r.section?.id;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });

  const nav = document.getElementById('nav');
  const subs = r.section?.screens || [];
  if (navSection !== (r.section?.id ?? null)) {
    navSection = r.section?.id ?? null;
    nav.replaceChildren(...(subs.length >= 2 ? subs.map((s) => {
      const b = document.createElement('button');
      b.className = 'btn nav-btn small';
      b.dataset.screen = s.id;
      b.textContent = s.name;
      b.addEventListener('click', () => { sfx.click(); go(`${r.section.id}/${s.id}`); });
      return b;
    }) : []));
  }
  nav.querySelectorAll('.nav-btn').forEach((b) => {
    const on = b.dataset.screen === r.screen.id;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.getElementById('nav-sep').hidden = subs.length < 2;
  const onJournal = r.route === 'journal';
  journalBtn.classList.toggle('active', onJournal);
  if (onJournal) journalBtn.setAttribute('aria-current', 'page'); else journalBtn.removeAttribute('aria-current');
  document.getElementById('counter').hidden = r.section?.id !== 'chem';
}

function updateCounter() {
  document.getElementById('counter').textContent = `${state.unlocked().length}/118`;
}

const journalBtn = document.getElementById('journal-btn');
journalBtn.addEventListener('click', () => { sfx.click(); go('journal'); });
function updateJournal() {
  const n = state.discoveries().length;
  journalBtn.textContent = n ? `Journal ${n}` : 'Journal';
}
state.on('discover', updateJournal);
state.on('unlock', updateJournal);   // a reset is announced as an unlock
updateJournal();

initSpeedMenu(document.getElementById('quality'), () => sfx.click());

const muteBtn = document.getElementById('mute');
const showMute = () => { muteBtn.textContent = sfx.muted ? 'Sound off' : 'Sound on'; };
muteBtn.addEventListener('click', () => { sfx.setMuted(!sfx.muted); showMute(); });
showMute();

state.on('unlock', updateCounter);
updateCounter();

// Back/Forward and typed URLs: the browser already recorded the entry, so don't push another.
window.addEventListener('hashchange', () => {
  const r = resolve(location.hash.slice(1));
  if (current?.route !== r.route) go(r.route, {}, { history: 'replace' });
});

document.querySelector('#topbar .logo').addEventListener('click', () => sfx.click());

// debug helpers for testing
window.elementa = { state, ctx, go };

switching = loadFonts();   // the first screen waits for the fonts, so canvas labels never use a fallback
go(location.hash.slice(1) || 'hub', {}, { history: 'replace' });
