import { QUESTS } from '../quests/quests.js';
import { LESSONS, levelsDone, notebook } from '../lessons.js';
import { landscape, PICTURES } from './hubArt.js';
import { nextFrame, cancelFrame } from '../ui/frames.js';

// Home hub: the quests, a few things to try at once, and every science as a card.

// Things to try: five at a time, a new choice with every visit. Each one opens the screen where it happens.
const IDEAS = [
  { title: 'Erupt a volcano', hint: 'Sandbox: watch the lava, then press "Heat"', go: 'chem/sandbox', params: { scene: 'volcano' } },
  { title: 'Run a power plant', hint: 'Sandbox: set fire to the coal under the boiler', go: 'chem/sandbox', params: { scene: 'power' } },
  { title: 'Look inside an iron atom', hint: 'Elements: switch to "Electron cloud"', go: 'chem/elements', params: { symbol: 'Fe' } },
  { title: 'Create element 118', hint: 'Accelerator: fire calcium at californium', go: 'chem/accelerator', params: { symbol: 'Og' } },
  { title: 'Split light into a rainbow', hint: 'Engineering lab: turn the prism and watch the colors', go: 'physics/lab' },
  { title: 'Cross a river', hint: 'Structure lab: ten bridge levels wait for you', go: 'physics/structures' },
  { title: 'Ride a looping', hint: 'Motion lab: how high must the ball start?', go: 'physics/motion', params: { challenge: 'loop' } },
  { title: 'Make waves disappear', hint: 'Wave tank: find the place where two waves cancel', go: 'physics/waves', params: { challenge: 'quiet' } },
  { title: 'Zoom into a human cell', hint: 'Life explorer: Digestion, then down to microvilli', go: 'bio/explorer', params: { organism: 'human', topic: 'villi' } },
  { title: 'Save an island', hint: 'Ecosystem: 20 rabbits and 45 hungry foxes', go: 'bio/ecology', params: { challenge: 'rescue' } },
  { title: 'Play god', hint: 'Ecosystem: lead a society from stone tools to radio', go: 'bio/ecology' },
  { title: 'Breed a golden dragon', hint: 'Genetics lab: both parents are green', go: 'bio/genetics', params: { challenge: 'gold' } },
  { title: 'Repair a broken gene', hint: 'Genetics lab: one wrong letter is enough', go: 'bio/genetics', params: { challenge: 'repair' } },
  { title: 'Launch a planet', hint: 'Orbit lab: miss the star forever', go: 'space/orbits', params: { challenge: 'circle' } },
  { title: 'Split a continent', hint: 'Plate lab: open a new ocean', go: 'space/plates', params: { challenge: 'open' } },
];
const SHOWN = 5;
let first = Math.floor(Math.random() * IDEAS.length);

const CSS = `
.hub { position:absolute; inset:0; overflow:auto; padding:24px 16px 40px; background:linear-gradient(#4f8bd2, #86b4e4 60%, #f2d9b6) fixed;
  --c-panel:#24365f; --c-line:#7fa3dc; --c-line-dark:#1a2848; --c-soft:#dbe6fb; --c-muted:#b3c5ea; --c-gold:#ffd873; }
.hub .panel { background:linear-gradient(#2c4273, #22345d); } .hub .btn:not(.primary) { background:#35508a; }
.hub-in { max-width: 1120px; margin: 0 auto; }
.hub h1 { font-family: var(--font-hd); font-weight:400; font-size: 30px; color: var(--c-gold); margin: 0 0 4px; }
.hub .lead { color: #dfe6ff; font-size: 16px; margin: 0; max-width: 22em; line-height:1.45; }
.hub-hero { position:relative; height:204px; padding:0; margin:0 0 22px; overflow:hidden; }
.hub-hero canvas, .hub-pic { display:block; width:100%; height:100%; image-rendering:pixelated; }
.hub-hero .txt { position:absolute; left:18px; top:12px; pointer-events:none; text-shadow:2px 2px 0 #05070e; }
.hub-hero .spot { position:absolute; bottom:10px; transform:translateX(-50%); padding:4px 10px; background:rgba(5,7,14,.88); border:var(--px) solid var(--c-gold); color:var(--c-gold); font-size:14px; white-space:nowrap; pointer-events:none; }
.hub-card .hub-pic { height:66px; width:calc(100% + 28px); margin:-4px -14px 2px; }
.hub-pic[data-pic=chem] { background:linear-gradient(#5a4a8a, #c9785a); } .hub-pic[data-pic=physics] { background:linear-gradient(#2f6fb0, #5aa8d8); } .hub-pic[data-pic=bio] { background:linear-gradient(#1f6a6a, #3f9a72); } .hub-pic[data-pic=space] { background:linear-gradient(#33286e, #6a4fa8); }
@media (prefers-reduced-motion: no-preference) {
  .hub-in > * { animation: hub-in .42s steps(7) backwards; } .hub-in > :nth-child(2) { animation-delay:.07s; } .hub-in > :nth-child(3) { animation-delay:.14s; } .hub-in > :nth-child(4) { animation-delay:.21s; } .hub-in > :nth-child(5) { animation-delay:.28s; } .hub-in > :nth-child(6) { animation-delay:.35s; }
  .hub-start .step, .hub-card { transition: transform .12s steps(3); } .hub-start .step:hover, .hub-card:hover { transform: translateY(-4px); }
}
@keyframes hub-in { from { opacity:0; transform:translateY(14px); } }
.hub-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 18px; }
.hub-card { position:relative; display:flex; flex-direction:column; gap:10px; }
.hub-card .bar { height: 6px; margin: -12px -14px 4px; }
.hub-card .nm { font-family: var(--font-hd); font-size: 18px; }
.hub-card p { margin:0; color: var(--c-soft); font-size: 14px; line-height: 1.5; }
.hub-card .tools { display:flex; flex-wrap:wrap; gap:8px; margin-top: auto; padding-top: 6px; }
.hub-start { margin: 0 0 22px; }
.hub-start .top { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 10px; } .hub-start h3 { margin:0; }
.hub-start .steps.learn { grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); } .hub-start .learn .wide { grid-column:1/-1; } .hub-start .learn .t { font-size:16px; } .hub-start .learn .t small { font-size:13px; } .hub-start .bars { display:flex; gap:4px; margin-top:8px; } .hub-start .bars i { width:26px; height:8px; background:#1a2848; } .hub-start .bars i.on { background:var(--c-green); }
.hub .quests { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap:18px; margin:0 0 22px; }
.hub-quest {  display:flex; flex-wrap:wrap; align-items:center; gap:10px 24px; border-color:var(--c-gold); }
.hub-quest div { flex:1 1 220px; } .hub-quest p { font-size:15px; }
.hub-quest h3 { margin:0 0 4px; }
.hub-quest .q { font-size:20px; font-weight:500; }
.hub-quest p { margin:4px 0 0; color:var(--c-soft); line-height:1.5; }
.hub-start .steps { display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.hub-start .step { text-align:left; display:flex; gap:10px; align-items:flex-start; padding: 10px 12px 12px; }
.hub-start .step .n { font-family: var(--font-hd); color: var(--c-gold); font-size: 18px; line-height: 1; }
.hub-start .step .t { font-size: 14px; line-height: 1.35; }
.hub-start .step .t small { display:block; color: var(--c-muted); font-size: 12px; margin-top: 3px; }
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
    root.innerHTML = `
      <div class="hub"><div class="hub-in">
        <div class="panel hub-hero"><canvas aria-hidden="true"></canvas><div class="txt"><h1>Elementa</h1><p class="lead">A visual lab for every science. Pick a field and start experimenting.</p></div><span class="spot" hidden></span></div>
        <div class="panel hub-start">
          <div class="top"><h3>Learn: guess, watch, understand</h3>${notebook().entries.length || notebook().text ? '<button class="btn small" data-go="journal" data-params=\'{"tab":"notes"}\'>My notebook</button>' : ''}</div>
          <div class="steps learn"><button class="btn primary step wide" data-go="physics/classes"><span class="t">Watch: animated classes<small>Physics in short films: motion, waves, electricity, heat, and one electron with two slits</small></span></button>${LESSONS.map((l) => { const n = levelsDone(l); return `<button class="btn step" data-go="${l.go}" data-params='${JSON.stringify({ lesson: l.id })}'><span class="t">${l.title}<small>${l.lead}</small><span class="bars" role="img" aria-label="${n} of ${l.levels} levels done">${Array.from({ length: l.levels }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span></span></button>`; }).join('')}</div>
        </div>
        <div class="quests"></div>
        <div class="panel hub-start">
          <div class="top"><h3>Play: jump straight in</h3><button class="btn small" data-other>Other ideas</button></div>
          <div class="steps"></div>
        </div>
        <div class="hub-grid">${live}</div>
      </div></div>`;
    const drawQuests = () => {
      const p = ctx.quests.progress();
      root.querySelector('.quests').innerHTML = QUESTS.map((q, i) => {
        const on = p?.id === q.id, done = ctx.state.questDone(q.id);
        return `<div class="panel hub-quest"><div><h3>${on ? `Quest: step ${p.step + 1} of ${q.steps.length}` : done ? 'Quest: completed' : 'Quest'}</h3>
          <span class="q">${q.title}</span><p>${q.blurb}</p></div>
          <button class="btn primary" data-quest="${q.id}">${on ? 'Continue' : done ? 'Play again' : 'Start the quest'}</button></div>`;
      }).join('');
    };
    drawQuests();
    const drawIdeas = () => { root.querySelector('.steps:not(.learn)').innerHTML = Array.from({ length: SHOWN }, (_, i) => { const s = IDEAS[(first + i * 3) % IDEAS.length]; return `
            <button class="btn step" data-go="${s.go}" data-params='${JSON.stringify(s.params || {})}'><span class="n">${i + 1}</span><span class="t">${s.title}<small>${s.hint}</small></span></button>`; }).join(''); };      // steps of 3 mix the sciences
    drawIdeas(); first = (first + 1) % IDEAS.length;
    unsub = ctx.state.on('quest', drawQuests);
    animate(root, ctx);
    root.addEventListener('click', (e) => {
      const quest = e.target.closest('[data-quest]');
      if (quest) { ctx.sfx.click(); ctx.quests.play(quest.dataset.quest); return; }
      if (e.target.closest('[data-other]')) { ctx.sfx.click(); drawIdeas(); first = (first + 1) % IDEAS.length; return; }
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
