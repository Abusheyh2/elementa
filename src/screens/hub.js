import { QUESTS } from '../quests/quests.js';
import { landscape, PICTURES } from './hubArt.js';
import { nextFrame, cancelFrame } from '../ui/frames.js';

// Home hub: every science as a card. Live sections open their tools;
// future sections are one short roadmap line.

const COMING = [
  { name: 'Earth science', color: '#c99a5b', topics: ['Rock cycle', 'Plate tectonics', 'Volcanoes', 'Weather and climate'] },
  { name: 'Astronomy', color: '#b58cff', topics: ['Solar system', 'Life of stars', 'Gravity and orbits', 'Galaxies'] },
  { name: 'Genetics', color: '#ff8ab3', topics: ['DNA and RNA', 'Inheritance', 'Mutations', 'Gene editing'] },
  { name: 'Ecology', color: '#9bd36a', topics: ['Food webs', 'Ecosystems', 'Carbon cycle', 'Biodiversity'] },
  { name: 'Mechanics', color: '#ff8a5c', topics: ['Forces and motion', 'Springs and pendulums', 'Simple machines', 'Fluids'] },
  { name: 'Waves and sound', color: '#5cc8ff', topics: ['Wave interference', 'Sound and hearing', 'Doppler effect', 'Resonance'] },
];

// Guided first quest: each step opens the screen where that discovery happens.
const START = [
  { title: 'Erupt a volcano', hint: 'Sandbox: watch the lava, then press "Heat"', go: 'chem/sandbox', params: { scene: 'volcano' } },
  { title: 'Look inside an iron atom', hint: 'Elements: switch to "Electron cloud"', go: 'chem/elements', params: { symbol: 'Fe' } },
  { title: 'Create element 118', hint: 'Accelerator: fire calcium at californium', go: 'chem/accelerator', params: { symbol: 'Og' } },
  { title: 'Split light into a rainbow', hint: 'Physics lab: turn the prism and watch the colors', go: 'physics/lab' },
  { title: 'Zoom into a human cell', hint: 'Biology: Digestion, then down to microvilli', go: 'bio/explorer', params: { organism: 'human', topic: 'villi' } },
];

const CSS = `
.hub { position:absolute; inset:0; overflow:auto; padding:24px 16px 40px; }
.hub-in { max-width: 1120px; margin: 0 auto; }
.hub h1 { font-family: var(--font-hd); font-weight:400; font-size: 30px; color: var(--c-gold); margin: 0 0 4px; }
.hub .lead { color: #dfe6ff; font-size: 16px; margin: 0; max-width: 22em; line-height:1.45; }
.hub-hero { position:relative; height:204px; padding:0; margin:0 0 22px; overflow:hidden; }
.hub-hero canvas, .hub-pic { display:block; width:100%; height:100%; image-rendering:pixelated; }
.hub-hero .txt { position:absolute; left:18px; top:12px; pointer-events:none; text-shadow:2px 2px 0 #05070e; }
.hub-hero .spot { position:absolute; bottom:10px; transform:translateX(-50%); padding:4px 10px; background:rgba(5,7,14,.88); border:var(--px) solid var(--c-gold); color:var(--c-gold); font-size:14px; white-space:nowrap; pointer-events:none; }
.hub-card .hub-pic { height:66px; width:calc(100% + 28px); margin:-4px -14px 2px; background:#0a0f1e; }
@media (prefers-reduced-motion: no-preference) {
  .hub-in > * { animation: hub-in .42s steps(7) backwards; } .hub-in > :nth-child(2) { animation-delay:.07s; } .hub-in > :nth-child(3) { animation-delay:.14s; } .hub-in > :nth-child(4) { animation-delay:.21s; } .hub-in > :nth-child(5) { animation-delay:.28s; }
  .hub-start .step, .hub-card { transition: transform .12s steps(3); } .hub-start .step:hover, .hub-card:hover { transform: translateY(-4px); }
}
@keyframes hub-in { from { opacity:0; transform:translateY(14px); } }
.hub-grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px; }
.hub-card { position:relative; display:flex; flex-direction:column; gap:10px; }
.hub-card .bar { height: 6px; margin: -12px -14px 4px; }
.hub-card .nm { font-family: var(--font-hd); font-size: 18px; }
.hub-card p { margin:0; color: var(--c-soft); font-size: 14px; line-height: 1.5; }
.hub-card .tools { display:flex; flex-wrap:wrap; gap:8px; margin-top: auto; padding-top: 6px; }
.hub-start { margin: 0 0 22px; }
.hub-quest { margin:0 0 22px; display:flex; flex-wrap:wrap; align-items:center; gap:10px 24px; border-color:var(--c-gold); }
.hub-quest div { flex:1 1 300px; }
.hub-quest h3 { margin:0 0 4px; }
.hub-quest .q { font-size:20px; font-weight:500; }
.hub-quest p { margin:4px 0 0; color:var(--c-soft); line-height:1.5; }
.hub-start .steps { display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.hub-start .step { text-align:left; display:flex; gap:10px; align-items:flex-start; padding: 10px 12px 12px; }
.hub-start .step .n { font-family: var(--font-hd); color: var(--c-gold); font-size: 18px; line-height: 1; }
.hub-start .step .t { font-size: 14px; line-height: 1.35; }
.hub-start .step .t small { display:block; color: var(--c-muted); font-size: 12px; margin-top: 3px; }
.hub-road { margin-top: 24px; display:flex; flex-wrap:wrap; align-items:center; gap: 8px 20px; }
.hub-road h3 { margin: 0; }
.hub-road ul { display:flex; flex-wrap:wrap; gap: 6px 18px; margin:0; padding:0; list-style:none; font-size:14px; color:var(--c-soft); }
.hub-road li { display:flex; align-items:center; gap:8px; }
.hub-road i { width:8px; height:8px; }
@media (max-width: 760px) { .hub { padding: 14px 12px 28px; } .hub-grid { grid-template-columns: minmax(0, 1fr); } }
`;

let styleEl = null, unsub = null, raf = 0;

/** The landscape on top and the small pictures: one canvas pixel is 3 pixels of the page. */
function animate(root, ctx) {
  const hero = root.querySelector('.hub-hero'), cv = hero.querySelector('canvas'), label = hero.querySelector('.spot'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pics = [...root.querySelectorAll('.hub-pic')].map((el) => ({ el })); let mouse = null, spots = [], last = 0, t = 20;
  const size = (c) => { const W = Math.max(1, Math.round(c.clientWidth / 3)), H = Math.max(1, Math.round(c.clientHeight / 3)); const fresh = c.width !== W || c.height !== H; if (fresh) { c.width = W; c.height = H; } return fresh; };
  const under = () => mouse && spots.find(([, , , x0, x1, y0, y1]) => mouse[0] >= x0 && mouse[0] <= x1 && mouse[1] >= y0 && mouse[1] <= y1);
  function draw(dt) {
    size(cv); spots = landscape(cv.getContext('2d'), cv.width, cv.height, t, still ? null : mouse).filter(([, route]) => ctx.SECTIONS.some((s) => s.screens.some((q) => `${s.id}/${q.id}` === route)));
    const hit = under(); cv.style.cursor = hit ? 'pointer' : ''; label.hidden = !hit; if (hit) { label.textContent = hit[0]; label.style.left = `${Math.max(70, Math.min(hero.clientWidth - 70, (hit[3] + hit[4]) * 1.5))}px`; }
    for (const p of pics) { if (size(p.el) || !p.draw) { p.draw = PICTURES[p.el.dataset.pic](p.el.width, p.el.height); if (still) for (let k = 0; k < 300; k++) p.draw(p.el.getContext('2d'), 0, 0.1); } const g = p.el.getContext('2d'); g.clearRect(0, 0, p.el.width, p.el.height); p.draw(g, t, dt); }
  }
  const frame = (now) => { raf = nextFrame(frame); const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; t += dt; draw(dt); };
  cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse = [(e.clientX - r.left) / 3, (e.clientY - r.top) / 3]; if (still) draw(0); });
  cv.addEventListener('pointerleave', () => { mouse = null; if (still) draw(0); });
  cv.addEventListener('click', () => { const hit = under(); if (hit) { ctx.sfx.click(); ctx.go(hit[1], hit[2]); } });
  if (still) draw(0); else raf = nextFrame(frame);
}

export default {
  id: 'hub',
  mount(root, ctx) {
    styleEl = document.createElement('style'); styleEl.textContent = CSS; document.head.appendChild(styleEl);
    const live = ctx.SECTIONS.map((s) => `
      <div class="panel hub-card">
        <div class="bar" style="background:${s.color}"></div>
        ${PICTURES[s.id] ? `<canvas class="hub-pic" data-pic="${s.id}" aria-hidden="true"></canvas>` : ''}
        <div class="nm" style="color:${s.color}">${s.name}</div>
        <p>${s.blurb}</p>
        <div class="tools">${s.screens.map((sc, i) => `<button class="btn${i === 0 ? ' primary' : ''}" data-go="${s.id}/${sc.id}">${sc.name}</button>`).join('')}</div>
      </div>`).join('');
    const road = COMING.map((c) => `<li title="${c.topics.join(', ')}"><i style="background:${c.color}"></i>${c.name}</li>`).join('');
    root.innerHTML = `
      <div class="hub"><div class="hub-in">
        <div class="panel hub-hero"><canvas aria-hidden="true"></canvas><div class="txt"><h1>Elementa</h1><p class="lead">A visual lab for every science. Pick a field and start experimenting.</p></div><span class="spot" hidden></span></div>
        <div class="quests"></div>
        <div class="panel hub-start">
          <h3>Or jump straight in</h3>
          <div class="steps">${START.map((s, i) => `
            <button class="btn step" data-go="${s.go}" data-params='${JSON.stringify(s.params || {})}'>
              <span class="n">${i + 1}</span><span class="t">${s.title}<small>${s.hint}</small></span>
            </button>`).join('')}</div>
        </div>
        <div class="hub-grid">${live}</div>
        <div class="panel hub-road"><h3>On the roadmap</h3><ul>${road}</ul></div>
      </div></div>`;
    const drawQuests = () => {
      const p = ctx.quests.progress();
      root.querySelector('.quests').innerHTML = QUESTS.map((q) => {
        const on = p?.id === q.id, done = ctx.state.questDone(q.id);
        return `<div class="panel hub-quest"><div><h3>${on ? `Quest: step ${p.step + 1} of ${q.steps.length}` : done ? 'Quest: completed' : 'Start here: quest'}</h3>
          <span class="q">${q.title}</span><p>${q.blurb}</p></div>
          <button class="btn primary" data-quest="${q.id}">${on ? 'Continue' : done ? 'Play again' : 'Start the quest'}</button></div>`;
      }).join('');
    };
    drawQuests();
    unsub = ctx.state.on('quest', drawQuests);
    animate(root, ctx);
    root.addEventListener('click', (e) => {
      const quest = e.target.closest('[data-quest]');
      if (quest) { ctx.sfx.click(); ctx.quests.play(quest.dataset.quest); return; }
      const b = e.target.closest('[data-go]');
      if (b) {
        let params = {};
        try { params = JSON.parse(b.dataset.params || '{}'); } catch (_) { /* ignore */ }
        ctx.sfx.click(); ctx.go(b.dataset.go, params);
      }
    });
  },
  unmount() { cancelFrame(raf); styleEl?.remove(); styleEl = null; unsub?.(); unsub = null; },
};
