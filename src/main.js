import { ELEMENTS, bySymbol, byZ } from '../data/elements.js';
import { state } from './state.js';
import { sfx } from './audio/sfx.js';
import { showDiscovery, toast } from './ui/overlay.js';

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
    blurb: 'An engineering lab: circuits, capacitors, logic chips, lasers, lenses, prisms and light.',
    screens: [
      { id: 'lab', name: 'Engineering lab', load: () => import('./screens/physics/index.js') },
    ],
  },
  {
    id: 'bio', name: 'Biology', color: '#7ee0a8',
    blurb: 'Explore living things in 3D, from whole bodies down to cells and molecules.',
    screens: [
      { id: 'explorer', name: 'Life explorer', load: () => import('./screens/biology/index.js') },
    ],
  },
];

const HUB = { id: 'hub', load: () => import('./screens/hub.js') };

// old single-word ids still work: ctx.go('elements', ...)
const ALIASES = {
  sandbox: 'chem/sandbox', refinery: 'chem/refinery', elements: 'chem/elements', accelerator: 'chem/accelerator',
  chem: 'chem/sandbox', physics: 'physics/lab', lab: 'physics/lab', bio: 'bio/explorer', biology: 'bio/explorer', explorer: 'bio/explorer',
};

function resolve(route) {
  route = ALIASES[route] || route || 'hub';
  if (route === 'hub') return { route, section: null, screen: HUB };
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
  ELEMENTS, bySymbol, byZ, state, sfx, showDiscovery, toast, SECTIONS,
  go: (route, params) => go(route, params),
};

function go(route, params = {}) {
  switching = switching.then(() => doGo(route, params)).catch((e) => console.error(e));
  return switching;
}

async function doGo(route, params) {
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
    root.innerHTML = `<div class="placeholder">This screen is still being built.</div>`;
  }
  current = { route: r.route, mod, root };
  if (mod) {
    try { mod.mount(root, ctx, params); } catch (e) { console.error(e); root.innerHTML = `<div class="placeholder">This screen crashed. Check the console.</div>`; }
  }
  try { history.replaceState(null, '', '#' + r.route); } catch (_) { /* ignore */ }
}

function renderNav(r) {
  const secNav = document.getElementById('sections');
  secNav.innerHTML = '';
  SECTIONS.forEach((s) => {
    const b = document.createElement('button');
    b.className = 'btn sec-btn' + (r.section?.id === s.id ? ' active' : '');
    b.textContent = s.name;
    b.style.setProperty('--sec', s.color);
    b.addEventListener('click', () => { sfx.click(); go(`${s.id}/${s.screens[0].id}`); });
    secNav.appendChild(b);
  });
  const nav = document.getElementById('nav');
  nav.innerHTML = '';
  const subs = r.section?.screens || [];
  document.getElementById('nav-sep').hidden = subs.length < 2;
  if (subs.length >= 2) {
    subs.forEach((s) => {
      const b = document.createElement('button');
      b.className = 'btn nav-btn small' + (r.screen.id === s.id ? ' active' : '');
      b.textContent = s.name;
      b.addEventListener('click', () => { sfx.click(); go(`${r.section.id}/${s.id}`); });
      nav.appendChild(b);
    });
  }
  document.getElementById('counter').hidden = r.section?.id !== 'chem';
}

function updateCounter() {
  document.getElementById('counter').textContent = `${state.unlocked().length}/118`;
}

const muteBtn = document.getElementById('mute');
muteBtn.addEventListener('click', () => { sfx.setMuted(!sfx.muted); muteBtn.textContent = sfx.muted ? 'Sound off' : 'Sound on'; });

state.on('unlock', updateCounter);
updateCounter();

window.addEventListener('hashchange', () => {
  const r = resolve(location.hash.slice(1));
  if (current?.route !== r.route) go(r.route);
});

// debug helpers for testing
window.elementa = { state, ctx, go };

go(location.hash.slice(1) || 'hub');
