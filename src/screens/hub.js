import { QUESTS } from '../quests/quests.js';

// Home hub: every science as a card. Live sections open their tools;
// future sections are listed so the roadmap is visible ("to be expanded").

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
  { title: 'Erupt a volcano', hint: 'Sandbox: press "Volcano demo", then "Heat" view', go: 'chem/sandbox' },
  { title: 'Look inside an iron atom', hint: 'Elements: switch to "Electron cloud"', go: 'chem/elements', params: { symbol: 'Fe' } },
  { title: 'Create element 118', hint: 'Accelerator: fire calcium at californium', go: 'chem/accelerator', params: { symbol: 'Og' } },
  { title: 'Split light into a rainbow', hint: 'Physics lab: turn the prism and watch the colors', go: 'physics/lab' },
  { title: 'Zoom into a human cell', hint: 'Biology: Digestion, then down to microvilli', go: 'bio/explorer', params: { organism: 'human', topic: 'villi' } },
];

const CSS = `
.hub { position:absolute; inset:0; overflow:auto; padding:24px 16px 40px; }
.hub-in { max-width: 1120px; margin: 0 auto; }
.hub h1 { font-family: var(--font-hd); font-weight:400; font-size: 26px; color: var(--c-gold); margin: 0 0 4px; }
.hub .lead { color: var(--c-soft); font-size: 16px; margin: 0 0 22px; }
.hub h2 { font-family: var(--font-hd); font-weight:400; font-size: 14px; color: var(--c-muted); margin: 28px 0 12px; }
.hub-grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px; }
.hub-card { position:relative; display:flex; flex-direction:column; gap:10px; }
.hub-card .bar { height: 6px; margin: -12px -14px 4px; }
.hub-card .nm { font-family: var(--font-hd); font-size: 18px; }
.hub-card p { margin:0; color: var(--c-soft); font-size: 14px; line-height: 1.5; }
.hub-card .tools { display:flex; flex-wrap:wrap; gap:8px; margin-top: auto; padding-top: 6px; }
.hub-card.soon { opacity: .72; }
.hub-card.soon .nm { padding-right: 112px; }
.hub-card.soon ul { margin: 0; padding-left: 18px; color: var(--c-muted); font-size: 13px; line-height: 1.6; }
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
.hub-tag { position:absolute; top: 10px; right: 12px; font-family: var(--font-hd); font-size: 11px; color: var(--c-muted);
  border: var(--px) solid var(--c-line); padding: 2px 6px; }
`;

let styleEl = null, unsub = null;

export default {
  id: 'hub',
  mount(root, ctx) {
    styleEl = document.createElement('style'); styleEl.textContent = CSS; document.head.appendChild(styleEl);
    const live = ctx.SECTIONS.map((s) => `
      <div class="panel hub-card">
        <div class="bar" style="background:${s.color}"></div>
        <div class="nm" style="color:${s.color}">${s.name}</div>
        <p>${s.blurb}</p>
        <div class="tools">${s.screens.map((sc, i) => `<button class="btn${i === 0 ? ' primary' : ''}" data-go="${s.id}/${sc.id}">${sc.name}</button>`).join('')}</div>
      </div>`).join('');
    const soon = COMING.map((c) => `
      <div class="panel hub-card soon">
        <div class="bar" style="background:${c.color}"></div>
        <span class="hub-tag">Coming soon</span>
        <div class="nm" style="color:${c.color}">${c.name}</div>
        <ul>${c.topics.map((t) => `<li>${t}</li>`).join('')}</ul>
      </div>`).join('');
    root.innerHTML = `
      <div class="hub"><div class="hub-in">
        <h1>Elementa</h1>
        <p class="lead">A visual lab for every science. Pick a field and start experimenting.</p>
        <div class="quests"></div>
        <div class="panel hub-start">
          <h3>Or jump straight in</h3>
          <div class="steps">${START.map((s, i) => `
            <button class="btn step" data-go="${s.go}" data-params='${JSON.stringify(s.params || {})}'>
              <span class="n">${i + 1}</span><span class="t">${s.title}<small>${s.hint}</small></span>
            </button>`).join('')}</div>
        </div>
        <div class="hub-grid">${live}</div>
        <h2>To be expanded</h2>
        <div class="hub-grid">${soon}</div>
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
  unmount() { styleEl?.remove(); styleEl = null; unsub?.(); unsub = null; },
};
