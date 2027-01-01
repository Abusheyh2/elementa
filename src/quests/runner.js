// Quest UI: a strip under the top bar with the current task, and a dialog for predictions and results.
import { questById, begin, predict, observe, advance, validProgress } from './quests.js';

const CSS = `
#quest { flex:none; display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; padding:8px 16px; background:#241d0e; border-bottom:calc(var(--px) * 2) solid var(--c-gold); position:relative; z-index:4; }
#quest[hidden] { display:none; }
#quest .k { font-family:var(--font-hd); font-size:12px; color:var(--c-gold); }
/* buttons sit next to the text, not at the right edge, where achievements slide in */
#quest .t { flex:0 1 auto; font-size:15px; line-height:1.4; }
#quest .b { display:flex; flex-wrap:wrap; gap:8px; }
.qd-back { position:absolute; inset:0; background:rgba(5,7,14,.78); pointer-events:auto; display:flex; padding:16px; overflow:auto; }
.qd { margin:auto; width:min(560px, 100%); }
.qd .k { font-family:var(--font-hd); font-size:12px; color:var(--c-gold); }
.qd h2 { font-size:22px; font-weight:500; line-height:1.3; margin:6px 0 10px; }
.qd p { margin:0 0 12px; line-height:1.55; color:var(--c-soft); }
.qd .opts { display:grid; gap:10px; margin:0 0 12px; }
.qd .opts .btn { text-align:left; padding:10px 14px 12px; font-size:16px; }
.qd .cmp { display:grid; grid-template-columns:auto 1fr; gap:4px 14px; margin:0 0 12px; padding:10px 12px; background:var(--c-panel-2); }
.qd .cmp span { color:var(--c-muted); }
.qd .row { display:flex; flex-wrap:wrap; gap:10px; }
`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createQuests({ state, sfx, go }, strip) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const overlay = document.getElementById('overlay');
  let dialog = null, returnFocus = null;

  const get = () => { const p = state.quest(); return validProgress(p) ? p : null; };
  const set = (p, doneId) => { state.setQuest(p, doneId); render(); };
  const stepOf = (p) => questById(p.id).steps[p.step];

  // ---------------------------------------------------------------- dialog
  function closeDialog() {
    if (!dialog) return;
    dialog.remove(); dialog = null;
    if (returnFocus?.isConnected) returnFocus.focus(); else strip.querySelector('button')?.focus();
  }
  function openDialog(html, onClick) {
    if (dialog) dialog.remove(); else returnFocus = document.activeElement;
    dialog = document.createElement('div');
    dialog.className = 'qd-back';
    dialog.innerHTML = `<div class="panel qd" role="dialog" aria-modal="true" aria-labelledby="qd-title">${html}</div>`;
    dialog.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { sfx.click(); onClick(b.dataset); } });
    // labs listen for shortcuts on window, so keep keys inside the dialog
    dialog.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { closeDialog(); return; }
      if (e.key !== 'Tab') return;
      const bs = [...dialog.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); bs[bs.length - 1].focus(); }
      else if (!e.shiftKey && i === bs.length - 1) { e.preventDefault(); bs[0].focus(); }
    });
    overlay.appendChild(dialog);
    dialog.querySelector('button').focus();
  }

  function openPredict() {
    const p = get(), s = stepOf(p), q = questById(p.id);
    openDialog(`<div class="k">Step ${p.step + 1} of ${q.steps.length}: ${esc(s.title)}</div>
      <h2 id="qd-title">${esc(s.ask)}</h2>
      <div class="opts">${s.options.map((o) => `<button class="btn" data-opt="${esc(o.id)}">${esc(o.text)}</button>`).join('')}</div>
      <p class="muted">Just say what you expect. You will find out by trying it.</p>`, ({ opt }) => {
      set(predict(get(), opt));
      closeDialog();
      go(...s.go);
    });
  }

  function openReview() {
    const p = get(), s = stepOf(p), q = questById(p.id);
    const mine = s.options.find((o) => o.id === p.answers[p.step]), right = s.options.find((o) => o.id === s.answer);
    const match = mine?.id === s.answer, last = p.step === q.steps.length - 1;
    openDialog(`<div class="k">Step ${p.step + 1} of ${q.steps.length}: what happened</div>
      <h2 id="qd-title">${match ? 'Just as you predicted' : 'Not what you predicted'}</h2>
      <div class="cmp"><span>You said</span><b>${esc(mine?.text || 'nothing')}</b><span>It was</span><b>${esc(right.text)}</b></div>
      <p>${esc(s.result)}</p>
      <div class="row"><button class="btn primary">${last ? 'Finish the quest' : 'Next step'}</button></div>`, () => {
      const answers = p.answers, next = advance(p);
      if (next) { set(next); openPredict(); return; }
      set(null, p.id);
      sfx.unlock();
      openEnding(q, answers);
    });
  }

  function openEnding(q, answers) {
    const hits = q.steps.filter((s, i) => s.answer === answers[i]).length;
    openDialog(`<div class="k">Quest complete</div><h2 id="qd-title">${esc(q.title)}</h2>
      <p>${esc(q.ending)}</p>
      <p>${hits} of ${q.steps.length} predictions matched.${hits < q.steps.length ? ' The ones that did not are usually the ones you remember.' : ''}</p>
      <div class="row"><button class="btn primary" data-a="journal">Open the journal</button><button class="btn" data-a="stay">Keep experimenting</button></div>`,
    ({ a }) => { closeDialog(); if (a === 'journal') go('journal'); });
  }

  // ---------------------------------------------------------------- strip
  function render() {
    const p = get();
    strip.hidden = !p || p.paused;
    if (strip.hidden) { strip.innerHTML = ''; return; }
    const q = questById(p.id), s = stepOf(p);
    const [text, label, act] = p.phase === 'predict' ? [`Next: ${s.title.toLowerCase()}. Start with a prediction.`, 'Make a prediction', 'predict']
      : p.phase === 'review' ? ['Done! Compare it with your prediction.', 'See what happened', 'review']
      : [s.task, 'Go to this step', 'go'];
    strip.innerHTML = `<span class="k">${esc(q.title)} ${p.step + 1}/${q.steps.length}</span><span class="t" role="status">${esc(text)}</span>
      <span class="b"><button class="btn small${p.phase === 'do' ? '' : ' primary'}" data-a="${act}">${label}</button><button class="btn small" data-a="pause">Pause quest</button></span>`;
  }
  strip.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    sfx.click();
    if (a === 'predict') openPredict();
    else if (a === 'review') openReview();
    else if (a === 'go') go(...stepOf(get()).go);
    else if (a === 'pause') set({ ...get(), paused: true });
  });

  function resume() {
    const p = { ...get(), paused: false };
    set(p);
    if (p.phase === 'predict') openPredict(); else if (p.phase === 'review') openReview(); else go(...stepOf(p).go);
  }

  state.on('signal', ({ name, data }) => {
    const p = get(), next = observe(p, name, data);
    if (next !== p) { set(next); sfx.unlock(); }
  });
  render();

  return {
    /** Start the quest, or carry on where the player left off. */
    play(id) { if (get()?.id !== id) set(begin(id)); resume(); },
    progress: get,
  };
}
