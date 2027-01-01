const root = () => document.getElementById('overlay');
const queue = [];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 12x12 pixel icons for achievements, one per science ("#" = accent color, "o" = light, "." = empty)
const ICONS = {
  chem: ['....oooo....', '.....oo.....', '.....oo.....', '.....oo.....', '....o..o....', '...o....o...', '...o....o...', '..o######o..', '..o######o..', '.o########o.', '.o########o.', '..oooooooo..'],
  physics: ['......###...', '.....###....', '....###.....', '...###......', '..########..', '.....###....', '....###.....', '...###......', '..###.......', '..##........', '.##.........', '.#..........'],
  space: ['............', '....####....', '...######...', '..########.o', '..########oo', '..#######oo.', '..####ooo#..', '.ooooo####..', 'oo######....', '....####....', '............', '............'],
  bio: ['.........##.', '......#####.', '....#####o#.', '...#####o##.', '..#####o###.', '..####o####.', '..###o####..', '..##o####...', '..#o###.....', '..o.........', '.o..........', 'o...........'],
};
function iconSvg(name, color) {
  const px = (ICONS[name] || ICONS.chem).flatMap((row, y) => [...row].map((c, x) => (c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${c === '#' ? esc(color) : '#e8ecff'}"/>`)));
  return `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${px.join('')}</svg>`;
}

const MAX_SHOWN = 3, SHOW_MS = 4500;
let shown = 0, stack = null;

/** Small achievement in the top-right corner. It never takes clicks; the full text is in the Journal. */
export function showDiscovery(card) {
  queue.push(card);
  pump();
}

function pump() {
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'achievements';
    stack.setAttribute('role', 'status');
    root().appendChild(stack);
  }
  while (shown < MAX_SHOWN && queue.length) {
    const card = queue.shift(), color = card.color || '#7ee0a8';
    shown++;
    const el = document.createElement('div');
    el.className = 'achievement';
    el.innerHTML = `<span class="ic">${card.symbol ? `<b style="background:${esc(color)}">${esc(card.symbol)}</b>` : iconSvg(card.section, color)}</span>
      <span class="tx"><span class="tag">${esc(card.tag || 'New discovery')}</span><span class="nm">${esc(card.title)}</span></span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => { el.remove(); shown--; pump(); }, 320);
    }, SHOW_MS);
  }
}

/** Full card, only for when the player asks to read one (Journal). Stays until closed. */
export function showCard(card) {
  root().querySelector('.discovery')?.remove();
  const before = document.activeElement;
  const el = document.createElement('div');
  el.className = 'panel discovery';
  el.innerHTML = `
    <div class="bar" style="background:${esc(card.color || '#7ee0a8')}"></div>
    <div class="tag">${esc(card.tag || 'New discovery')}</div>
    <div class="big">${esc(card.title)}</div>
    ${card.subtitle ? `<div class="sub">${esc(card.subtitle)}</div>` : ''}
    ${card.text ? `<div class="txt">${esc(card.text)}</div>` : ''}
    ${card.equation ? `<div class="eq">${esc(card.equation)}</div>` : ''}
    <button class="btn small" style="margin-top:12px">Close</button>`;
  const close = () => { el.remove(); if (before?.isConnected) before.focus(); };
  el.querySelector('button').addEventListener('click', close);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  root().appendChild(el);
  el.querySelector('button').focus();
  return close;
}

export function toast(text, ms = 1800) {
  const el = document.createElement('div');
  el.className = 'panel toast';
  el.textContent = text;
  root().appendChild(el);
  setTimeout(() => el.remove(), ms);
}
