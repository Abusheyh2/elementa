// The speed menu in the top bar: how many frames per second the game draws, and how sharp.
import { getQuality, setQuality } from './quality.js';
import { measureScreen } from './frames.js';

const MODES = [
  ['low', 'Efficiency', '24 Hz', 'Saves battery. Best for old computers.'],
  ['auto', 'Balanced', '60 Hz', 'Smooth, and right for most computers.'],
  ['high', 'Performance', 'Monitor max', 'As fast and sharp as your screen allows.'],
];

export function initSpeedMenu(button, click) {
  const menu = document.createElement('div'); menu.id = 'speed-menu'; menu.className = 'panel'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Speed'); menu.hidden = true; document.body.appendChild(menu);
  let hz = 0;
  const label = () => { button.innerHTML = `${MODES.find((m) => m[0] === getQuality())[1]} ▾`; };
  const draw = () => { menu.innerHTML = MODES.map(([id, name, rate, text]) => `<button class="btn${id === getQuality() ? ' active' : ''}" role="menuitemradio" aria-checked="${id === getQuality()}" data-mode="${id}"><b>${name}</b><span>${id === 'high' && hz ? `${hz} Hz` : rate}</span><small>${text}</small></button>`).join(''); };
  const items = () => [...menu.children];
  function open() {
    draw(); menu.hidden = false; button.setAttribute('aria-expanded', 'true');
    const b = button.getBoundingClientRect(); menu.style.top = `${Math.round(b.bottom + 6)}px`; menu.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, b.right - menu.offsetWidth)))}px`;
    items().find((x) => x.classList.contains('active')).focus({ preventScroll: true });
    if (!hz) measureScreen().then((v) => { hz = v; const s = menu.querySelector('[data-mode="high"] span'); if (s) s.textContent = `${hz} Hz`; });
  }
  function close(back) { if (menu.hidden) return; menu.hidden = true; button.setAttribute('aria-expanded', 'false'); if (back) button.focus({ preventScroll: true }); }
  button.setAttribute('aria-haspopup', 'menu'); button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => { click(); if (menu.hidden) open(); else close(true); });
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (!b) return; click(); setQuality(b.dataset.mode); label(); close(true); });
  menu.addEventListener('keydown', (e) => {
    const all = items(), i = all.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length].focus(); } else if (e.key === 'Escape') close(true); else if (e.key === 'Tab') close(false);
    e.stopPropagation();          // screens have their own keys
  });
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target) && !button.contains(e.target)) close(false); }, true);
  window.addEventListener('resize', () => close(false)); window.addEventListener('hashchange', () => close(false));
  label();
}
