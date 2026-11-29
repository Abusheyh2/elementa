const root = () => document.getElementById('overlay');
const queue = [];
let showing = false;

function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

export function showDiscovery(card) {
  queue.push(card);
  if (!showing) next();
}

function next() {
  const card = queue.shift();
  if (!card) { showing = false; return; }
  showing = true;
  const el = document.createElement('div');
  el.className = 'panel discovery';
  el.innerHTML = `
    <div class="bar" style="background:${esc(card.color || '#7ee0a8')}"></div>
    <div class="tag">${esc(card.tag || 'New discovery')}</div>
    <div class="big">${esc(card.title)}</div>
    ${card.subtitle ? `<div class="sub">${esc(card.subtitle)}</div>` : ''}
    ${card.text ? `<div class="txt">${esc(card.text)}</div>` : ''}
    ${card.equation ? `<div class="eq">${esc(card.equation)}</div>` : ''}
    <div class="sub" style="margin-top:10px;font-size:12px">Click to close</div>`;
  root().appendChild(el);
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    el.classList.add('out');
    setTimeout(() => { el.remove(); next(); }, 260);
  };
  el.addEventListener('click', close);
  setTimeout(close, card.duration || 6000);
}

export function toast(text, ms = 1800) {
  const el = document.createElement('div');
  el.className = 'panel toast';
  el.textContent = text;
  root().appendChild(el);
  setTimeout(() => el.remove(), ms);
}
