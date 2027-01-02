// Classes: short animated films, drawn live. The list, and the player with voice, captions, a bar to jump, and questions that wait for a guess.
import { PARTS, CLASSES } from './list.js';
import { stage, clock, length, W, H, C } from './stage.js';
import { nextFrame, cancelFrame } from '../../../ui/frames.js';
import { note } from '../../../lessons.js';

const KEY = 'elementa.classes.v1', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }, write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch (_) { /* storage unavailable */ } };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, total = (c) => c.beats.reduce((a, b) => a + length(b), 0);

const CSS = `
.cls { position:absolute; inset:0; overflow:auto; padding:22px 16px 40px; } .cls-in { max-width:1120px; margin:0 auto; }
.cls h1 { font-family:var(--font-hd); font-weight:400; font-size:26px; color:var(--c-gold); margin:0 0 4px; } .cls h2 { font-family:var(--font-hd); font-weight:400; font-size:18px; color:var(--c-blue); margin:26px 0 2px; } .cls p { margin:0; color:var(--c-soft); }
.cls-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(255px, 1fr)); gap:16px; margin-top:12px; }
.cls-card { padding:0; display:flex; flex-direction:column; text-align:left; } .cls-card canvas { display:block; width:100%; aspect-ratio:16/9; background:${C.bg}; }
.cls-card .t { padding:10px 12px 14px; font-size:16px; } .cls-card small { display:block; margin-top:3px; font-size:13.5px; color:var(--c-soft); } .cls-card .m { color:var(--c-muted); } .cls-card .m.seen { color:var(--c-green); }
.clp { position:absolute; inset:0; display:flex; flex-direction:column; background:${C.bg}; } .clp-board { flex:1; min-height:0; position:relative; } .clp-board canvas { position:absolute; left:50%; top:50%; transform:translate(-50%, -50%); cursor:pointer; }
.clp-ask { min-height:58px; padding:0 12px; display:flex; gap:10px; flex-wrap:wrap; justify-content:center; align-items:center; } .clp-ask .btn { text-decoration:none; } .clp-ask .good { border-color:var(--c-green); color:var(--c-green); } .clp-ask .bad { border-color:var(--c-red); color:var(--c-red); }
.clp-say { height:56px; display:flex; align-items:center; justify-content:center; text-align:center; padding:0 24px; font-size:19px; line-height:1.4; color:var(--c-text); } .clp-say span { max-width:1000px; }
.clp-bar { display:flex; align-items:center; gap:8px; padding:8px 12px; background:var(--c-panel); border-top:calc(var(--px) * 2) solid var(--c-line); } .clp-bar .play { width:84px; } .clp-bar .time { color:var(--c-muted); font-size:14px; width:88px; text-align:right; font-variant-numeric:tabular-nums; }
.clp-track { flex:1; height:30px; position:relative; cursor:pointer; touch-action:none; } .clp-track i { position:absolute; top:11px; height:8px; left:0; background:var(--c-gold); } .clp-track b { position:absolute; top:11px; height:8px; background:var(--c-panel-3); box-sizing:border-box; border-right:var(--px) solid var(--c-panel); } .clp-track b.q { box-shadow:inset 0 2px 0 var(--c-green); }
@media (max-width:760px) { .clp-bar { flex-wrap:wrap; } .clp-track { flex-basis:100%; order:-1; } .clp-say { height:104px; font-size:16px; } }`;

// ---------------------------------------------------------------- the voice of the computer: the most natural English one it has
const talk = globalThis.speechSynthesis;
function voice() { const rank = (v) => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 4 : /google us|google uk|samantha|daniel/i.test(v.name) ? 3 : 1) + (/en.US/i.test(v.lang) ? 0.5 : 0); return (talk?.getVoices() || []).filter((v) => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))[0]; }

let raf = 0, stop = null, style = null;
const fonts = () => Promise.all([document.fonts.load('40px ClassMain', 'a1'), document.fonts.load('40px ClassMath', 'aμ')]).catch(() => 0);

function list(root, ctx) {
  const seen = read().seen || [];
  root.innerHTML = `<div class="cls"><div class="cls-in"><h1>Classes</h1><p>Short animated films that show one idea at a time. Stop them, jump around, and answer before they do.</p>
    ${PARTS.map((p) => `<h2>${p.name}</h2><p>${p.lead}</p><div class="cls-grid">${p.list.map((c) => `<button class="btn cls-card" data-class="${c.id}"><canvas width="520" height="292" aria-hidden="true"></canvas><span class="t">${esc(c.title)}<small>${esc(c.lead)}</small><small class="m${seen.includes(c.id) ? ' seen' : ''}">${mmss(total(c))} min${seen.includes(c.id) ? ' · watched' : ''}</small></span></button>`).join('')}</div>`).join('')}</div></div>`;
  fonts().then(() => root.querySelectorAll('[data-class]').forEach((b) => {      // the cover is a picture out of the class itself
    const c = CLASSES.find((x) => x.id === b.dataset.class), g = b.querySelector('canvas').getContext('2d'), durs = c.beats.map(length), S = stage(g), at = c.cover ?? 3; g.scale(520 / W, 520 / W); S.clear(); c.draw(S, clock(durs, durs.slice(0, at + 1).reduce((a, d) => a + d, 0) - 0.3));
  }));
  root.onclick = (e) => { const b = e.target.closest('[data-class]'); if (b) { ctx.sfx.click(); play(root, ctx, b.dataset.class); } };
  stop = null;
}

function play(root, ctx, id) {
  const c = CLASSES.find((x) => x.id === id), next = CLASSES[CLASSES.indexOf(c) + 1], durs = c.beats.map(length), starts = durs.map((_, i) => durs.slice(0, i).reduce((a, d) => a + d, 0)), end = total(c);
  root.onclick = null; root.innerHTML = `<div class="clp"><div class="clp-board"><canvas role="img" aria-label="${esc(c.title)}"></canvas></div><div class="clp-say"><span aria-live="polite"></span></div><div class="clp-ask"></div>
    <div class="clp-bar"><button class="btn" data-do="list">All classes</button><button class="btn primary play" data-do="play">Pause</button><button class="btn" data-do="prev" aria-label="Previous step">◀</button><button class="btn" data-do="next" aria-label="Next step">▶</button>
      <div class="clp-track" role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="${Math.round(end)}">${durs.map((d, i) => `<b class="${c.beats[i].ask ? 'q' : ''}" style="left:${starts[i] / end * 100}%;width:${d / end * 100}%"></b>`).join('')}<i></i></div><span class="time"></span><button class="btn" data-do="voice" aria-pressed="true">Voice</button></div></div>`;
  const $ = (s) => root.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), S = stage(g), ask = $('.clp-ask'), track = $('.clp-track');
  let t = 0, last = 0, on = true, beat = -1, said = true, late = 0, loud = read().voice !== false && !!talk, answered = new Set(), over = false, utter = null;
  const at = () => clock(durs, t).b, hush = () => { if (utter) { utter.onend = utter.onerror = null; utter = null; } talk?.cancel(); said = true; };
  const speak = () => { hush(); late = 0; const v = loud && !ctx.sfx.muted && voice(); if (!v) return; said = false; utter = new SpeechSynthesisUtterance(c.beats[beat].say); utter.voice = v; utter.lang = v.lang; utter.rate = 0.98; utter.onend = utter.onerror = () => { said = true; }; talk.speak(utter); };
  const paint = () => { const box = $('.clp-board').getBoundingClientRect(), w = Math.max(1, Math.floor(Math.min(box.width, box.height * W / H))), q = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * q)) { cv.width = Math.round(w * q); cv.height = Math.round(w * q * H / W); cv.style.width = `${w}px`; cv.style.height = `${w * H / W}px`; } g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); S.clear(); S.text(c.title, 50, 54, { size: 32, color: C.dim, align: 'left' }); c.draw(S, clock(durs, t)); $('.clp-track i').style.width = `${t / end * 100}%`; track.setAttribute('aria-valuenow', Math.round(t)); track.setAttribute('aria-valuetext', `${mmss(t)} of ${mmss(end)}`); $('.time').textContent = `${mmss(t)} / ${mmss(end)}`; };
  const buttons = (html) => { ask.innerHTML = html; };
  /** A new step begins: its words, its voice, its question. */
  const enter = (i, aloud) => { beat = i; $('.clp-say span').textContent = c.beats[i].say; const q = c.beats[i].ask; buttons(q && !answered.has(i) ? q.options.map((o, n) => `<button class="btn" data-answer="${n}">${esc(o)}</button>`).join('') : ''); if (aloud) speak(); };
  const label = () => { const b = $('[data-do=play]'); b.textContent = over ? 'Again' : on ? 'Pause' : 'Play'; const v = $('[data-do=voice]'); v.classList.toggle('on', loud); v.setAttribute('aria-pressed', loud); };
  const go = () => { cancelFrame(raf); last = 0; if (on) raf = nextFrame(tick); };
  const finish = () => { over = true; on = false; hush(); const seen = read().seen || []; if (!seen.includes(id)) write({ seen: [...seen, id] }); label(); buttons(`<button class="btn primary" data-try>${esc(c.next.label)}</button>${c.source ? `<a class="btn" href="${c.source.url}" target="_blank" rel="noopener">${esc(c.source.label)} (free to read)</a>` : ''}${next ? `<button class="btn" data-class="${next.id}">Next class: ${esc(next.title)}</button>` : ''}`); };
  function tick(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; const stopAt = starts[beat] + durs[beat], q = c.beats[beat].ask; t = Math.min(stopAt - 1e-4, t + dt);
    if (t >= stopAt - 1e-3) {      // the picture waits for the voice (but not for ever), and for the answer
      late += dt; if ((said || late > 9) && !(q && !answered.has(beat))) { if (beat === durs.length - 1) { paint(); finish(); return; } t = starts[beat + 1]; enter(beat + 1, true); }
    }
    paint(); raf = nextFrame(tick);
  }
  /** Jump. With the voice on, always to the start of a sentence. */
  const seek = (to, run = on || over) => { over = false; on = run; t = Math.max(0, Math.min(end - 1e-3, to)); const i = at(); if (on && loud && talk) t = starts[i]; hush(); enter(i, on); paint(); label(); go(); };
  const toggle = () => { if (over) seek(0, true); else if (on) { on = false; hush(); cancelFrame(raf); label(); } else seek(t, true); };
  const step = (d) => { const i = at(); seek(starts[Math.max(0, Math.min(durs.length - 1, d < 0 && t - starts[i] > 1.5 ? i : i + d))]); };
  const leave = () => { hush(); cancelFrame(raf); sizes.disconnect(); window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away); };
  const key = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); toggle(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } }, away = () => { if (document.hidden && on) toggle(); };
  root.onclick = (e) => {
    const b = e.target.closest('button, canvas'); if (!b) return; if (b === cv) { toggle(); return; } ctx.sfx.click();
    if (b.dataset.do === 'list') { leave(); list(root, ctx); } else if (b.dataset.do === 'play') toggle(); else if (b.dataset.do === 'prev') step(-1); else if (b.dataset.do === 'next') step(1); else if (b.dataset.do === 'voice') { loud = !loud; write({ voice: loud }); if (loud && !voice()) ctx.toast('This browser has no English voice, so please read along below.'); label(); if (on) { if (loud) seek(t); else hush(); } }
    else if (b.dataset.class) { leave(); play(root, ctx, b.dataset.class); } else if (b.dataset.try !== undefined) ctx.go(c.next.go, c.next.params);
    else if (b.dataset.answer !== undefined && !answered.has(beat)) { const q = c.beats[beat].ask, n = +b.dataset.answer, i = beat; answered.add(i); ask.querySelectorAll('button').forEach((x, m) => { x.disabled = true; if (m === q.right) x.classList.add('good'); else if (m === n) x.classList.add('bad'); }); if (n === q.right) ctx.sfx.unlock(); note({ at: Date.now(), lesson: `Class: ${c.title}`, level: '', ask: c.beats[i].say, guess: q.options[n], answer: q.options[q.right], right: n === q.right, learn: c.beats[i + 1].say }); hush(); if (!on) { on = true; over = false; label(); go(); } t = Math.max(t, starts[i] + durs[i] - 1.3); }
  };
  const drag = (e) => { const r = track.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * end, false); }; let ran = false; track.onpointerdown = (e) => { track.setPointerCapture(e.pointerId); ran = on || over; drag(e); }; track.onpointermove = (e) => { if (e.buttons & 1) drag(e); }; track.onpointerup = track.onpointercancel = () => seek(t, ran);
  window.addEventListener('keydown', key); document.addEventListener('visibilitychange', away); const sizes = new ResizeObserver(() => paint()); stop = leave; label();
  fonts().then(() => { if (!root.isConnected || stop !== leave) return; sizes.observe($('.clp-board')); seek(0, true); });
}

export default {
  id: 'classes',
  mount(root, ctx, params) { style = document.createElement('style'); style.textContent = CSS; document.head.append(style); talk?.getVoices(); if (CLASSES.some((c) => c.id === params?.class)) play(root, ctx, params.class); else list(root, ctx); },
  unmount() { stop?.(); stop = null; cancelFrame(raf); style?.remove(); style = null; },
};
