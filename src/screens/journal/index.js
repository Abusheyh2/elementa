// Journal: every discovery from every science in one place, with a hint for what is left.
// Route: journal. params: { tab: 'chem' | 'physics' | 'bio' | 'space' | 'notes' }
import { buildCatalog, FAMILIES, familyFinds, microSources } from './catalog.js';
import { esc } from '../../ui/overlay.js';
import { notebook, writeNotes, LESSONS } from '../../lessons.js';

const CSS = `
.jr { position:absolute; inset:0; overflow:auto; padding:24px 16px 40px; }
.jr-in { max-width:1120px; margin:0 auto; }
.jr h1 { font-family:var(--font-hd); font-weight:400; font-size:26px; color:var(--c-gold); margin:0 0 4px; }
.jr .lead { color:var(--c-soft); margin:0 0 18px; }
.jr-tabs { display:flex; flex-wrap:wrap; gap:10px; }
.jr-tabs .btn.active { border-color:var(--sec); color:var(--sec); }
.jr-tabs .n { color:var(--c-muted); margin-left:6px; }
.jr h2 { font-family:var(--font-hd); font-weight:400; font-size:14px; color:var(--c-soft); margin:26px 0 12px; display:flex; gap:12px; justify-content:space-between; }
.jr h2 .n { font-family:var(--font-body); color:var(--c-green); white-space:nowrap; }
.jr-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap:16px; }
.jr-card { display:flex; flex-direction:column; gap:6px; border-left:8px solid var(--card, var(--c-line)); }
.jr-card .t { font-size:18px; font-weight:500; line-height:1.25; }
.jr-card .s { font-size:13px; color:var(--c-muted); }
.jr-card p { margin:0; font-size:14px; line-height:1.5; color:var(--c-soft); }
.jr-card .eq { color:var(--c-gold); font-size:15px; }
.jr-card .btn { align-self:flex-start; }
.jr-card > .btn { margin-top:auto; }
.jr-card.todo { border-style:dashed; border-left-style:solid; background:transparent; }
.jr-card.todo .t { color:var(--c-muted); }
.jr-chips { display:flex; flex-wrap:wrap; gap:6px; margin:2px 0 6px; }
.jr-row { display:flex; flex-wrap:wrap; align-items:center; gap:12px; justify-content:space-between; }
.jr-row p { margin:0; color:var(--c-soft); }
.jr-orgs { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap:8px; }
.jr-org { text-align:left; display:flex; gap:10px; align-items:center; }
.jr-org i { width:20px; height:20px; flex:none; background:var(--c-panel-3); border:var(--px) solid var(--c-line-dark); }
.jr textarea { width:100%; min-height:150px; box-sizing:border-box; background:var(--c-panel); color:var(--c-text); border:var(--px) solid var(--c-line); padding:12px; font:inherit; font-size:15px; line-height:1.5; resize:vertical; }
.jr-org small { display:block; font-size:12px; color:var(--c-muted); }
.jr-org.todo { color:var(--c-muted); border-style:dashed; background:transparent; }
`;

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

let stop = null;

function mount(root, ctx, params = {}) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const { chemistry, optics, circuits, structures, labs } = buildCatalog(ctx);
  const TABS = [['chem', 'sbx-'], ['physics', 'phys-'], ['bio', 'bio-'], ['space', 'space-']];
  const colorOf = Object.fromEntries(ctx.SECTIONS.map((s) => [s.id, s.color]));
  let tab = params.tab === 'notes' || TABS.some(([t]) => t === params.tab) ? params.tab : 'chem';
  let bio = null;          // { organisms, micro: [{ id, title, scale, caption, source }] } once loaded
  let bioFailed = false;
  let dead = false, closeCard = null;
  const cards = new Map(); // id -> card, for family chips

  root.innerHTML = `<div class="jr"><div class="jr-in">
    <h1>Journal</h1>
    <p class="lead">Everything you have found so far, and hints for what is left.</p>
    <div class="jr-tabs"></div><div class="jr-body"></div>
  </div></div>`;
  const tabsEl = root.querySelector('.jr-tabs'), body = root.querySelector('.jr-body');

  const found = () => new Set(ctx.state.discoveries());
  const goAttrs = (route, p) => `data-go="${esc(route)}" data-params="${esc(JSON.stringify(p || {}))}"`;
  const heading = (title, n, total) => `<h2><span>${title}</span><span class="n">${n} of ${total}</span></h2>`;

  function card(c, has) {
    return has
      ? `<div class="panel jr-card" style="--card:${esc(c.color || '#7ee0a8')}">
          <div class="t">${esc(c.title)}</div>${c.subtitle ? `<div class="s">${esc(c.subtitle)}</div>` : ''}
          <p>${esc(c.text)}</p>${c.equation ? `<div class="eq">${esc(c.equation)}</div>` : ''}
        </div>`
      : `<div class="panel jr-card todo"><div class="t">Not found yet</div><p>${esc(c.how)}</p>
          <button class="btn small" ${goAttrs(c.go, c.params)}>Try it</button></div>`;
  }
  /** Found cards first, then the hints. */
  function grid(list, ids) {
    const done = list.filter((c) => ids.has(c.id)), todo = list.filter((c) => !ids.has(c.id));
    return `<div class="jr-grid">${done.map((c) => card(c, true)).join('')}${todo.map((c) => card(c, false)).join('')}</div>`;
  }

  function chemHtml(ids) {
    const un = ctx.state.unlocked().length;
    const fams = FAMILIES.map((f) => ({ f, finds: familyFinds(f, ids, ctx) }));
    const famHtml = ({ f, finds }) => {
      if (!finds.length) return card({ how: f.how, go: 'chem/sandbox' }, false);
      finds.forEach((x) => cards.set(x.id, x.card));
      return `<div class="panel jr-card" style="--card:${esc(finds[0].card.color)}"><div class="t">${esc(f.title)}</div>
        <div class="s">${finds.length} found. Pick one to read it again.</div>
        <div class="jr-chips">${finds.map((x) => `<button class="btn small" data-card="${esc(x.id)}" title="${esc(x.card.title)}">${esc(x.label)}</button>`).join('')}</div>
        <p>${esc(f.how)}</p></div>`;
    };
    const hit = fams.filter((x) => x.finds.length);
    return `${heading('Elements', un, ctx.ELEMENTS.length)}
      <div class="panel jr-row"><p>${un === ctx.ELEMENTS.length ? 'You have unlocked the whole periodic table.' : 'Unlock more in the Refinery and the Accelerator.'}</p>
        <button class="btn" ${goAttrs('chem/elements')}>Open the periodic table</button></div>
      ${heading('Reactions and changes', chemistry.filter((c) => ids.has(c.id)).length, chemistry.length)}${grid(chemistry, ids)}
      ${heading('Element experiments', hit.length, FAMILIES.length)}
      <div class="jr-grid">${[...hit, ...fams.filter((x) => !x.finds.length)].map(famHtml).join('')}</div>`;
  }

  const lists = (ids, all) => all.map(([t, list]) => heading(t, list.filter((c) => ids.has(c.id)).length, list.length) + grid(list, ids)).join('');
  const labsHtml = (ids, t) => lists(ids, labs.filter((l) => l.tab === t).map((l) => [l.title, l.list]));
  const physicsHtml = (ids) => lists(ids, [['Light', optics], ['Circuits', circuits], ['Structures', structures]]) + labsHtml(ids, 'physics');

  function bioHtml(ids) {
    if (bioFailed) return '<p class="muted">The living things could not be loaded. Reload the page to try again.</p>';
    if (!bio) return '<p class="muted">Loading living things…</p>';
    const met = (o) => ids.has(`bio-organism-${o.id}`);
    const org = (o) => `<button class="btn jr-org${met(o) ? '' : ' todo'}" ${goAttrs('bio/explorer', { organism: o.id })}>
      <i${met(o) ? ` style="background:${esc(o.icon)}"` : ''}></i><span>${esc(o.name)}<small>${met(o) ? esc(o.latin) : `${cap(esc(o.group))} · not visited`}</small></span></button>`;
    const micro = bio.micro.map((m) => ({ ...m, id: `bio-micro-${m.id}`, subtitle: m.scale, text: m.caption, color: '#7fd0ff',
      how: `Hidden in: ${m.source.organism.name}, ${m.source.title}. Press "Look closer".`,
      go: 'bio/explorer', params: { organism: m.source.organism.id, topic: m.source.topic } }));
    return `${heading('Under the microscope', micro.filter((m) => ids.has(m.id)).length, micro.length)}${grid(micro, ids)}
      ${heading('Living things', bio.organisms.filter(met).length, bio.organisms.length)}
      <div class="jr-orgs">${[...bio.organisms.filter(met), ...bio.organisms.filter((o) => !met(o))].map(org).join('')}</div>`;
  }

  /** The notebook: what the player guessed in the lessons, what was right, and room for own words. */
  function notesHtml() {
    const n = notebook(), by = [...new Set(n.entries.map((e) => e.lesson))], right = n.entries.filter((e) => e.right).length;
    return `<h2><span>My own notes</span></h2><textarea class="jr-notes" aria-label="My own notes" placeholder="Write down ideas, questions, or what surprised you. It stays in this browser.">${esc(n.text)}</textarea>
      <h2><span>From the lessons</span>${n.entries.length ? `<span class="n">${right} of ${n.entries.length} guessed right</span>` : ''}</h2>
      ${n.entries.length ? by.map((l) => `<h2><span>${esc(l)}</span></h2><div class="jr-grid">${n.entries.filter((e) => e.lesson === l).map((e) => `<div class="panel jr-card" style="--card:${e.right ? '#7ee0a8' : '#ffd166'}"><div class="s">${esc(e.level)}</div><div class="t">${esc(e.ask)}</div><p>${e.right ? `You guessed right: ${esc(e.answer)}.` : `You guessed: ${esc(e.guess)}. It is: ${esc(e.answer)}.`}</p><p>${esc(e.learn)}</p>${e.eq ? `<div class="eq">${esc(e.eq)}</div>` : ''}</div>`).join('')}</div>`).join('')
      : `<div class="panel jr-row"><p>Every question you answer in a lesson lands here, with your guess and what really happened.</p><button class="btn" ${goAttrs(LESSONS[0].go, { lesson: LESSONS[0].id })}>Start with "${esc(LESSONS[0].title)}"</button></div>`}`;
  }

  async function loadBio() {
    try {
      const { default: loadOrganisms } = await import('../biology/data/index.js');
      const { organisms } = await loadOrganisms();
      const sources = microSources(organisms);
      const micro = await Promise.all([...sources].map(async ([id, source]) => {
        const d = (await import(`../biology/micro/${id}.js`)).default;
        return { id, title: d.title, scale: d.scale, caption: d.caption, source };
      }));
      bio = { organisms, micro };
    } catch (e) { console.error('[journal] biology failed to load', e); bioFailed = true; }
    if (!dead && tab === 'bio') render();
  }

  function render() {
    const ids = found();
    const count = (pre) => [...ids].filter((id) => id.startsWith(pre)).length;
    tabsEl.innerHTML = TABS.map(([id, pre]) =>
      `<button class="btn${tab === id ? ' active' : ''}" data-tab="${id}" aria-pressed="${tab === id}" style="--sec:${colorOf[id]}">${esc(ctx.SECTIONS.find((s) => s.id === id).name)}<span class="n">${count(pre)}</span></button>`).join('') + `<button class="btn${tab === 'notes' ? ' active' : ''}" data-tab="notes" aria-pressed="${tab === 'notes'}" style="--sec:var(--c-gold)">Notebook<span class="n">${notebook().entries.length}</span></button>`;
    body.innerHTML = tab === 'notes' ? notesHtml() : tab === 'chem' ? chemHtml(ids) : tab === 'physics' ? physicsHtml(ids) : tab === 'bio' ? labsHtml(ids, 'bio') + bioHtml(ids) : labsHtml(ids, tab);
    if (tab === 'bio' && !bio && !bioFailed) loadBio();
  }

  root.addEventListener('input', (e) => { if (e.target.matches('.jr-notes')) writeNotes(e.target.value); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab],[data-go],[data-card]');
    if (!b) return;
    ctx.sfx.click();
    if (b.dataset.tab) { tab = b.dataset.tab; render(); tabsEl.querySelector(`[data-tab="${tab}"]`).focus(); }
    else if (b.dataset.go) ctx.go(b.dataset.go, JSON.parse(b.dataset.params));
    else closeCard = ctx.showCard({ tag: 'From your journal', ...cards.get(b.dataset.card) });
  });
  render();
  stop = () => { dead = true; closeCard?.(); style.remove(); };
}

export default {
  id: 'journal',
  mount,
  unmount() { stop?.(); stop = null; },
};
