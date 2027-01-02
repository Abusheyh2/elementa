// The frame that the newer labs share: a bar on top, a canvas, controls below, a panel at the side, challenges, discoveries and saving.
//
//   const lab = createLab(root, ctx, { key, label, CHALLENGES, DISCOVERIES, open(challenge), act: { name() {} }, slide: { name(value) {} } });
//   lab.bar(html) lab.foot(html) lab.side(html)   fill the parts; data-act="name" calls act.name(value of data-v)
//   lab.slider(name, label, min, max, step, value, format)   html of a slider that calls slide.name
//   lab.loop((dt, now) => {})   every frame; dt in seconds. lab.g is the canvas context in page pixels, lab.W x lab.H big
//   lab.discover(key)  lab.won(text)  lab.say(text, 'good' | 'bad')  lab.listen(target, event, fn)  lab.end()
//
// LESSONS: see src/lessons.js. A lab with lessons gives teach: { load(round), play(), hold(), world() }: show a situation at rest, let it run, freeze it.
//
// CHALLENGES: [{ id, title, goal, hint, why }]. DISCOVERIES: { key: { id, title, subtitle, text, equation, color, how } }, how = the hint in the journal.
import { nextFrame, cancelFrame } from './frames.js';
import { getQuality, onQuality } from './quality.js';
import { esc } from './overlay.js';
import { note } from '../lessons.js';

const CSS = `
.lab { position:absolute; inset:0; display:grid; grid-template-columns:minmax(0,1fr) 310px; gap:12px; padding:10px; }
.lab .panel { min-height:0; }
.lab h3 { margin:0; }
.lab-main { position:relative; min-width:0; min-height:0; display:flex; flex-direction:column; border:calc(var(--px) * 2) solid var(--c-line); outline:calc(var(--px) * 2) solid var(--c-line-dark); background:#0a0f1e; }
.lab-bar, .lab-foot { display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:8px; background:var(--c-panel); }
.lab-bar { border-bottom:var(--px) solid var(--c-line); } .lab-foot { border-top:var(--px) solid var(--c-line); gap:6px 14px; } .lab-foot:empty { display:none; }
.lab-bar .grow { flex:1; } .lab-bar .sep { width:var(--px); align-self:stretch; background:var(--c-line); margin:2px 4px; }
.lab .lb { color:var(--c-muted); font-size:13px; }
.lab-view { position:relative; flex:1; min-height:0; }
.lab-view canvas { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; }
.lab-msg { position:absolute; left:8px; top:8px; right:8px; pointer-events:none; font-size:14px; }
.lab-msg span { display:inline-block; background:rgba(11,15,28,.88); padding:4px 10px; color:var(--c-soft); } .lab-msg .good { color:var(--c-green); } .lab-msg .bad { color:#ff8a8a; }
.lab-foot label { display:flex; align-items:center; gap:8px; font-size:14px; flex:1 1 190px; max-width:420px; } .lab-foot input[type=range] { flex:1; min-width:60px; } .lab-foot output { min-width:74px; color:var(--c-gold); white-space:nowrap; }
.lab-menu { position:absolute; left:8px; top:8px; width:min(400px, calc(100% - 16px)); max-height:calc(100% - 16px); overflow-y:auto; z-index:3; display:flex; flex-direction:column; gap:6px; } .lab-menu[hidden] { display:none; }
.lab-menu .btn { text-align:left; } .lab-menu small { display:block; color:var(--c-muted); font-size:13px; margin-top:2px; }
.lab-side { overflow-y:auto; display:flex; flex-direction:column; gap:12px; padding:12px; }
.lab-side > div { display:contents; }
.lab-side section { display:flex; flex-direction:column; gap:8px; padding-bottom:12px; border-bottom:var(--px) solid var(--c-line); } .lab-side section:last-child { border:0; }
.lab-side p { margin:0; font-size:14px; line-height:1.5; color:var(--c-soft); } .lab-side .ti { font-size:17px; font-weight:500; color:var(--c-gold); } .lab-side .good { color:var(--c-green); } .lab-side .bad { color:#ff8a8a; } .lab-side .eq { color:var(--c-gold); font-size:15px; }
.lab-side dl { margin:0; display:grid; grid-template-columns:auto 1fr; gap:4px 12px; font-size:14px; } .lab-side dt { color:var(--c-muted); } .lab-side dd { margin:0; }
.lab-side .row, .lab-foot .row { display:flex; flex-wrap:wrap; gap:6px; align-items:center; } .lab-side canvas { width:100%; display:block; background:#0a0f1e; border:var(--px) solid var(--c-line); }
.lab-ask { display:flex; flex-direction:column; gap:6px; } .lab-ask .btn { text-align:left; white-space:normal; line-height:1.35; } .lab-ask .right { border-color:var(--c-green); color:var(--c-green); opacity:1; } .lab-ask .wrong { border-color:#ff8a8a; color:#ff8a8a; opacity:1; } .lab-side p.ask { font-size:16px; color:var(--c-text); } .lab-side p.learn { border-left:4px solid var(--c-gold); padding-left:10px; color:var(--c-text); }
.lab i.c { display:inline-block; width:12px; height:12px; margin-right:7px; vertical-align:-1px; border:var(--px) solid var(--c-line-dark); }
@media (max-width:1320px) { .lab-bar { gap:4px; } .lab-bar .btn { padding-left:7px; padding-right:7px; } .lab-bar .sep { margin:2px 1px; } .lab-bar i.c { display:none; } }
@media (max-width:1100px) { .lab { grid-template-columns:minmax(0,1fr) 262px; } }
@media (max-width:820px) { .lab { grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) minmax(0,34%); gap:10px; padding:8px; } .lab-bar { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; } .lab-bar > * { flex:none; } }
`;

export function createLab(root, ctx, o) {
  const offs = [], formats = {}, { CHALLENGES = [], DISCOVERIES = {}, LESSONS = [] } = o;
  const style = document.createElement('style'); style.textContent = CSS + (o.css || ''); document.head.appendChild(style);
  root.innerHTML = `<div class="lab"><div class="lab-main"><div class="lab-bar"></div><div class="lab-view"><canvas tabindex="0" aria-label="${esc(o.label)}"></canvas><div class="lab-msg" role="status"></div><div class="panel lab-menu" hidden></div></div><div class="lab-foot"></div></div>
    <div class="panel lab-side"><div class="ch"></div><div class="in"></div></div></div>`;
  const $ = (s) => root.querySelector(s), bar = $('.lab-bar'), view = $('.lab-view'), canvas = $('canvas'), msg = $('.lab-msg'), menu = $('.lab-menu'), foot = $('.lab-foot'), chBox = $('.ch'), inner = $('.in');
  const store = { done: [], lessons: {}, ...(() => { try { return JSON.parse(localStorage.getItem(o.key)) || {}; } catch (_) { return {}; } })() };
  let raf = 0, last = 0, barHtml = '', result = null, hint = false, menuOf = 'challenges', les = null;      // les: the lesson that is open: { l, level, n, phase, guess, world }

  const fill = (el, html) => {      // only touch the page when something changed, and keep the keyboard place
    if (el._html === html) return; const a = el.contains(document.activeElement) ? document.activeElement.dataset : null; el._html = html; el.innerHTML = html;
    if (a) for (const k of ['act', 'slide']) if (a[k]) el.querySelector(`[data-${k}="${a[k]}"]${a.v ? `[data-v="${CSS_escape(a.v)}"]` : ''}`)?.focus({ preventScroll: true });
  };
  const lab = {
    canvas, g: canvas.getContext('2d'), W: 1, H: 1, store, challenge: null,
    persist() { try { const other = JSON.parse(localStorage.getItem(o.key)) || {}; store.done = [...new Set([...store.done, ...(other.done || [])])]; for (const id in other.lessons || {}) store.lessons[id] = Math.max(store.lessons[id] || 0, other.lessons[id]); localStorage.setItem(o.key, JSON.stringify(store)); } catch (_) { /* storage unavailable */ } },      // other tabs may have solved something meanwhile
    listen(target, event, fn, opt) { target.addEventListener(event, fn, opt); offs.push(() => target.removeEventListener(event, fn, opt)); },
    say(text, cls = '') { const html = text ? `<span class="${cls}">${esc(text)}</span>` : ''; if (msg._html !== html) { msg._html = html; msg.innerHTML = html; } },
    bar(html) { barHtml = html; drawBar(); }, foot(html) { fill(foot, html); }, side(html) { fill(inner, html); },
    button: (act, v, text, on, title) => `<button class="btn small${on ? ' active' : ''}" data-act="${act}" data-v="${esc(v)}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}${title ? ` title="${esc(title)}"` : ''}>${text}</button>`,
    slider(name, label, min, max, step, value, format = String) { formats[name] = format; return `<label>${label}<input type="range" data-slide="${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${esc(format(value))}</output></label>`; },
    discover(key) { const d = DISCOVERIES[key]; if (d && ctx.state.discover(d.id)) { ctx.showDiscovery(d); ctx.sfx.unlock(); } },
    /** The challenge is solved (or, with a reason, failed for now). */
    won() { const c = lab.challenge; if (!c || result?.won) return; result = { won: true }; if (!store.done.includes(c.id)) store.done.push(c.id); lab.persist(); ctx.sfx.unlock(); ctx.state.signal('lab-challenge', { lab: o.key, id: c.id }); drawChallenge(); drawBar(); },
    lost(why) { if (!lab.challenge || result) return; result = { won: false, why }; ctx.sfx.miss(); drawChallenge(); },
    get over() { return !!result; },
    openLesson(id, level) { const l = LESSONS.find((x) => x.id === id); if (!l) return; if (lab.challenge) { lab.challenge = null; result = null; } const n = Math.min(l.levels.length - 1, level ?? (store.lessons[id] || 0)); les = { l, level: n, n: 0 }; menu.hidden = true; round(); drawBar(); },
    openChallenge(id) { les = null; const c = CHALLENGES.find((x) => x.id === id) || null; lab.challenge = c; result = null; hint = false; menu.hidden = true; drawChallenge(); drawBar(); o.open?.(c); },
    pos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; },
    /** Words on the canvas, with a dark back so that they can be read on anything. */
    text(s, x, y, { color = '#e8ecff', size = 13, align = 'center', back = true } = {}) { const g = lab.g; g.font = `500 ${size}px "IBM Plex Sans", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; if (back) { const w = g.measureText(s).width; g.fillStyle = 'rgba(8,12,24,.82)'; g.fillRect(Math.round(align === 'center' ? x - w / 2 - 5 : align === 'right' ? x - w - 5 : x - 5), Math.round(y - size / 2 - 4), Math.round(w + 10), size + 8); } g.fillStyle = color; g.fillText(s, x, y); },
    loop(fn) { const frame = (now) => { raf = nextFrame(frame); const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; if (lab.W > 1) { fn(dt, now); if (les?.phase === 'run') watch(); } }; raf = nextFrame(frame); },
    end() { cancelFrame(raf); ro.disconnect(); offs.forEach((f) => f()); style.remove(); },
  };
  function drawBar() { fill(bar, `${CHALLENGES.length ? `${LESSONS.length ? `<button class="btn small primary" data-act="lessons" aria-expanded="${!menu.hidden && menuOf === 'lessons'}">Lessons ▾</button>` : ''}<button class="btn small primary" data-act="challenges" aria-expanded="${!menu.hidden && menuOf === 'challenges'}">Challenges ▾</button><span class="sep"></span>` : ''}${barHtml}`); }
  // ---- lessons: ask, let them guess, run it, stop at the right moment, explain
  function round() { les.phase = 'ask'; les.guess = null; les.world = null; o.teach.load(les.l.levels[les.level].rounds[les.n]); lab.say(''); drawLesson(); }
  function watch() { const r = les.l.levels[les.level].rounds[les.n], w = o.teach.world(); if (w !== les.world) { les.phase = 'ready'; drawLesson(); return; } if (!r.until(w)) return; o.teach.hold(); les.phase = 'told'; les.text = r.tell(w); note({ at: Date.now(), lesson: les.l.title, level: les.l.levels[les.level].name, ask: r.ask, guess: r.options[les.guess], answer: r.options[r.right], right: les.guess === r.right, learn: r.learn, eq: r.eq || '' }); if (les.guess === r.right) ctx.sfx.unlock(); else ctx.sfx.place(); drawLesson(); }
  function drawLesson() {
    const { l, level, n, phase, guess } = les, L = l.levels[level], r = L.rounds[n];
    if (phase === 'done') { const next = l.levels[level + 1]; fill(chBox, `<section><h3>${esc(l.title)}</h3><p class="good">Level "${L.name}" done.</p><p>Your questions and answers are in the notebook of your journal.</p><div class="row">${next ? `<button class="btn small primary" data-act="level" data-v="${level + 1}">Next level: ${next.name}</button>` : ''}<button class="btn small" data-act="leaveLesson">Play in this lab</button></div></section>`); return; }
    fill(chBox, `<section><h3>Lesson: ${L.name}, ${n + 1} of ${L.rounds.length}</h3><div class="ti">${esc(l.title)}</div><p class="ask">${esc(r.ask)}</p><div class="lab-ask">${r.options.map((q, i) => `<button class="btn small${phase === 'told' ? (i === r.right ? ' right' : i === guess ? ' wrong' : '') : i === guess ? ' active' : ''}" data-act="guess" data-v="${i}"${phase === 'run' || phase === 'told' ? ' disabled' : ''}>${esc(q)}</button>`).join('')}</div>
      ${phase === 'ask' ? '<p>What do you think? Take a guess first.</p>' : phase === 'run' ? '<p>Watch closely.</p>' : phase === 'ready' ? `<div class="row"><button class="btn small primary" data-act="play">${esc(r.button)}</button></div>` : `<p class="${guess === r.right ? 'good' : 'bad'}">${guess === r.right ? 'You were right.' : `Not quite: ${esc(r.options[r.right])}.`}</p><p>${esc(les.text)}</p>${r.eq ? `<div class="eq">${esc(r.eq)}</div>` : ''}<p class="learn">${esc(r.learn)}</p>
      <div class="row"><button class="btn small primary" data-act="next">${n + 1 < L.rounds.length ? 'Next question' : 'Finish'}</button><button class="btn small" data-act="replay">Watch again</button></div>`}${phase === 'told' ? '' : '<div class="row"><button class="btn small" data-act="leaveLesson">Leave</button></div>'}</section>`);
  }
  function drawMenu() { if (menuOf === 'lessons') { menu.innerHTML = `<h3>Lessons</h3>${LESSONS.map((l) => l.levels.map((v, i) => `<button class="btn" data-act="lesson" data-v="${l.id}:${i}">${esc(l.title)}: ${v.name}${(store.lessons[l.id] || 0) > i ? ' ✓' : ''}<small>${v.rounds.length} ${v.rounds.length === 1 ? 'question' : 'questions'}</small></button>`).join('')).join('')}`; return; } menu.innerHTML = `<h3>Challenges</h3>${CHALLENGES.map((c, i) => `<button class="btn" data-act="challenge" data-v="${c.id}">${i + 1}. ${esc(c.title)}${store.done.includes(c.id) ? ' ✓' : ''}<small>${esc(c.goal)}</small></button>`).join('')}`; }
  function drawChallenge() {
    const c = lab.challenge; if (!c) { fill(chBox, ''); return; }
    const next = CHALLENGES.find((x) => !store.done.includes(x.id) && x.id !== c.id), n = CHALLENGES.indexOf(c) + 1;
    fill(chBox, `<section><h3>Challenge ${n} of ${CHALLENGES.length}</h3><div class="ti">${esc(c.title)}</div><p>${esc(c.goal)}</p>
      ${result?.won ? `<p class="good">Solved.</p><p>${esc(c.why)}</p>` : result ? `<p class="bad">${esc(result.why)}</p>` : ''}${hint && !result?.won ? `<p>${esc(c.hint)}</p>` : ''}
      <div class="row">${result?.won ? (next ? `<button class="btn small primary" data-act="challenge" data-v="${next.id}">Next: ${esc(next.title)}</button>` : '') : `<button class="btn small" data-act="challenge" data-v="${c.id}">Start again</button>${hint ? '' : '<button class="btn small" data-act="hint">Hint</button>'}`}<button class="btn small" data-act="leave">${result?.won ? 'Keep playing' : 'Leave'}</button></div></section>`);
  }
  const openMenu = (kind) => { menu.hidden = !menu.hidden && menuOf === kind; menuOf = kind; if (!menu.hidden) { drawMenu(); menu.querySelector('button').focus({ preventScroll: true }); } drawBar(); };
  const OWN = {
    lessons: () => openMenu('lessons'), lesson: (v) => { const [id, n] = v.split(':'); lab.openLesson(id, +n); }, level: (v) => lab.openLesson(les.l.id, +v), leaveLesson: () => { les = null; fill(chBox, ''); o.leave?.(); lab.say('Now try your own ideas.'); },
    guess: (v) => { les.guess = +v; les.phase = 'ready'; drawLesson(); }, play: () => { o.teach.load(les.l.levels[les.level].rounds[les.n]); o.teach.play(); les.world = o.teach.world(); les.phase = 'run'; drawLesson(); }, replay: () => OWN.play(),
    next: () => { const L = les.l.levels[les.level]; if (++les.n < L.rounds.length) { round(); return; } les.phase = 'done'; store.lessons[les.l.id] = Math.max(store.lessons[les.l.id] || 0, les.level + 1); lab.persist(); ctx.sfx.unlock(); drawLesson(); },
    challenges: () => openMenu('challenges'),
    challenge: (v) => lab.openChallenge(v), hint: () => { hint = true; drawChallenge(); }, leave: () => { lab.challenge = null; result = null; drawChallenge(); o.leave?.(); },
  };
  lab.listen(root, 'click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) { if (!menu.hidden && !e.target.closest('.lab-menu')) { menu.hidden = true; drawBar(); } return; }
    ctx.sfx.click(); const { act, v } = b.dataset; if (!menu.hidden && act !== 'challenges' && act !== 'lessons') menu.hidden = true; (OWN[act] || o.act?.[act])?.(v, b);
  });
  lab.listen(root, 'input', (e) => { const k = e.target.dataset?.slide; if (!k) return; const v = +e.target.value; o.slide?.[k]?.(v); const out = e.target.parentNode.querySelector('output'); if (out) out.textContent = formats[k](v); });
  lab.listen(window, 'keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; drawBar(); } });

  const resize = () => {
    const w = view.clientWidth, h = view.clientHeight, r = getQuality() === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5); if (!w || !h) return;
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); lab.g.setTransform(r, 0, 0, r, 0, 0); lab.g.imageSmoothingEnabled = false; lab.W = w; lab.H = h; o.resized?.();
  };
  const ro = new ResizeObserver(resize); ro.observe(view); offs.push(onQuality(resize));
  drawBar(); return lab;
}
const CSS_escape = (s) => globalThis.CSS?.escape ? globalThis.CSS.escape(s) : s;

/** A ball made of square pixels, lit from direction (lx, ly). */
export function ball(g, x, y, r, rgb, lx = -0.6, ly = -0.6, px = 2) {
  const n = Math.max(1, Math.floor(r / px - 0.3)); x = Math.round(x - px / 2); y = Math.round(y - px / 2);      // never bigger than r, and the same on all sides
  for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) {
    if (a * a + b * b > n * n + n * 0.6) continue;
    const f = lx || ly ? 0.72 + 0.42 * (a * lx + b * ly) / n : 1, q = Math.round(f * 5) / 5; g.fillStyle = `rgb(${rgb.map((v) => Math.min(255, v * q) | 0)})`; g.fillRect(x + a * px, y + b * px, px, px);
  }
}
