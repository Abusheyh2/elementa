// Genetics lab: breed dragons, read their genes, and edit one gene letter by letter. Route: bio/genetics. params: { challenge }.
import { createLab } from '../../../ui/lab.js';
import * as M from './model.js';
import { CHALLENGES, DISCOVERIES, earned } from './content.js';
import { drawDragon, drawEgg } from './sprite.js';

const EGGS = 6, ROOM = 10, TINT = { A: '#7ee0a8', C: '#7fd0ff', G: '#ffd166', T: '#ff8ab3', U: '#ff8ab3' };
const starter = () => ({ stable: [M.dragon('f', 'Gg Ww Hh Pp Ff'), M.dragon('m', 'Gg Ww Hh Pp F'), M.dragon('f', 'gg ww HH PP FF'), M.dragon('m', 'GG WW hh pp f')] });
let lab = null, kept = null, leave = null;      // kept: what the player left behind, until they come back

function mount(root, ctx, params = {}) {
  let mode = 'breed', s = null, picked = null, pair = { f: null, m: null }, show = true, trait = 'color', hatch = 0, spots = [], hover = null, t = 0, base = 7, old = null, tally = [0, 0];

  lab = createLab(root, ctx, { key: 'elementa.genetics.v1', label: 'Genetics lab', CHALLENGES, DISCOVERIES,
    css: '.lab-side table { border-collapse:collapse; font-size:14px; } .lab-side td, .lab-side th { border:var(--px) solid var(--c-line); padding:5px 8px; text-align:center; font-weight:400; } .lab-side th { color:var(--c-gold); } .lab-side td small { display:block; color:var(--c-muted); font-size:12px; }',
    open: (c) => { if (c) start(c.make(), c); }, leave: () => { renderBar(); side(); },
    act: {
      mode: (m) => { mode = m; renderBar(); renderFoot(); side(); lab.say(tip()); }, breed, keep: () => keep(picked), free: () => { s.stable = s.stable.filter((d) => d !== picked); if (pair[picked.sex] === picked) pair[picked.sex] = s.stable.find((d) => d.sex === picked.sex) || null; picked = null; side(); renderBar(); },
      show: () => { show = !show; renderFoot(); side(); }, trait: (k) => { trait = k; renderFoot(); side(); }, claim: () => { s.claim = picked; check(); s.claim = null; }, again: () => (lab.challenge ? lab.openChallenge(lab.challenge.id) : start(starter())),
      set: (b) => change(M.edit.set(s.gene, base, b)), cut: () => { if (s.gene.length > 12) { change(M.edit.cut(s.gene, base)); base = Math.min(base, s.gene.length - 1); side(); } }, add: () => { if (s.gene.length < 42) change(M.edit.add(s.gene, base, 'A')); }, reset: () => change(lab.challenge ? lab.challenge.make().gene : M.GREEN), undo: () => { if (old) { const g = old; old = s.gene; s.gene = g; renderBar(); side(); } },
    },
  });
  const secret = () => !!lab.challenge?.secret, tip = () => (mode === 'breed' ? 'Click a dragon to make it a parent. Then breed.' : 'Click a letter and change it. The cell reads the gene in words of three letters.');
  function start(v, c = null) { s = { stable: [], litter: [], born: [], gene: M.GREEN, touched: false, claim: null, ...v }; mode = c?.mode || mode; pair = { f: s.stable.find((d) => d.sex === 'f') || null, m: s.stable.find((d) => d.sex === 'm') || null }; picked = pair.f; hatch = 0; old = null; tally = [0, 0]; base = 7; renderBar(); renderFoot(); side(); lab.say(tip()); }
  function breed() {
    if (!pair.f || !pair.m) { lab.say('You need a mother and a father.', 'bad'); return; } if (hatch > 0) return;
    s.litter = Array.from({ length: EGGS }, () => M.child(pair.f, pair.m)); s.parents = { mother: pair.f, father: pair.m }; hatch = 1; picked = null; lab.say('Six eggs. Wait for it…'); side(); renderBar();
  }
  function hatched() {
    const { mother, father } = s.parents, two = (d) => M.copies(d, 'color') === 1; s.born.push(...s.litter); if (two(mother) && two(father)) { tally[0] += s.litter.length; tally[1] += s.litter.filter((d) => M.looks(d).color === 'golden').length; }
    for (const k of earned({ mother, father, babies: s.litter, tally: tally[0] })) lab.discover(k); ctx.sfx.unlock(); lab.say('Click a baby to look at it. Keep the ones you need.'); side(); renderBar(); check();
  }
  function keep(d) { if (!d || s.stable.includes(d)) return; if (s.stable.length >= ROOM) { lab.say('The stable is full. Let somebody go first.', 'bad'); return; } s.litter = s.litter.filter((x) => x !== d); s.stable.push(d); pair[d.sex] = d; picked = d; ctx.sfx.place(); renderBar(); side(); }
  function change(g) { if (g === s.gene) return; old = s.gene; s.gene = g; s.touched = true; for (const k of earned({ gene: g, touched: true })) lab.discover(k); ctx.sfx.blip(M.effect(g).works ? 620 : 330); renderBar(); side(); check(); }
  function check() { if (!lab.challenge || lab.over) return; const r = lab.challenge.check(s); if (r === 'won') lab.won(); else if (r) { lab.say(r, 'bad'); ctx.sfx.miss(); } }

  function renderBar() {
    const baby = picked && s.litter.includes(picked), home = picked && s.stable.includes(picked), tab = lab.challenge ? '' : `${lab.button('mode', 'breed', 'Breeding', mode === 'breed')}${lab.button('mode', 'gene', 'Gene editor', mode === 'gene')}<span class="sep"></span>`, off = (x) => (x ? ' disabled' : '');
    lab.bar(mode === 'breed' ? `${tab}<button class="btn small primary" data-act="breed"${off(hatch > 0 || !pair.f || !pair.m)}>Breed 6 eggs</button><button class="btn small" data-act="keep"${off(!baby || hatch > 0)}>Keep</button><button class="btn small" data-act="free"${off(!home || s.stable.length < 3)}>Let go</button>${lab.challenge?.claim ? `<button class="btn small" data-act="claim"${off(!home || picked.sex !== 'f')}>${lab.challenge.claim}</button>` : ''}<span class="grow"></span>${lab.button('again', '', 'Start again')}`
      : `${tab}<span class="lb">Change to</span>${[...'ACGT'].map((b) => `<button class="btn small" data-act="set" data-v="${b}" style="color:${TINT[b]}"${off(s.gene[base] === b)}>${b}</button>`).join('')}${lab.button('cut', '', 'Delete letter')}${lab.button('add', '', 'Insert letter')}<button class="btn small" data-act="undo"${off(!old)}>Undo</button><span class="grow"></span>${lab.button('reset', '', 'Original gene')}`);
  }
  function renderFoot() { lab.foot(mode === 'breed' ? `<div class="row">${secret() ? '' : lab.button('show', '', 'Show genes', show)}<span class="lb">Square for</span>${M.KEYS.map((k) => lab.button('trait', k, M.GENES[k].name, trait === k)).join('')}</div>` : ''); }
  function side() {
    if (!s) return; if (mode === 'gene') {
      const e = M.effect(s.gene); lab.side(`<section><h3>What the gene does</h3><div class="ti">${e.color[0].toUpperCase()}${e.color.slice(1)} skin</div><p>${e.kind[0].toUpperCase()}${e.kind.slice(1)}.</p><dl><dt>Letters</dt><dd>${s.gene.length}</dd><dt>Changed</dt><dd>${M.letters(s.gene, lab.challenge ? lab.challenge.make().gene : M.GREEN)}</dd><dt>Building blocks</dt><dd>${e.acids.length}</dd></dl></section>
        <section><h3>From gene to skin</h3><p>The cell copies the gene into RNA, where T becomes U. Then it reads three letters at a time, from AUG to a stop word, and adds one building block for each word. The finished protein makes the green dye. Without it, the skin stays golden.</p></section>`); return;
    }
    const d = picked, open = show && !secret(), sq = pair.f && pair.m && M.square(pair.f, pair.m, trait), G = M.GENES[trait];
    lab.side(`${d ? `<section><h3>${d.sex === 'f' ? 'Female' : 'Male'}${d.gen ? `, generation ${d.gen}` : ''}</h3><dl>${M.KEYS.map((k) => `<dt>${M.GENES[k].name}</dt><dd>${M.looks(d)[k]}${open ? ` <span class="eq">${M.genes(d, k)}</span>` : ''}</dd>`).join('')}</dl></section>` : ''}
      ${sq && open ? `<section><h3>${G.name}: chances</h3><table><tr><th></th>${sq.top.map((a) => `<th>${a}</th>`).join('')}</tr>${sq.cells.map((r, i) => `<tr><th>${sq.left[i]}</th>${r.map(([a, l]) => `<td>${a}<small>${l}</small></td>`).join('')}</tr>`).join('')}</table><p>Father on top, mother at the left. Each parent gives one of its two copies, so every square is equally likely.</p></section>` : ''}
      ${tally[0] && open ? `<section><h3>Counted so far</h3><p>${tally[0] - tally[1]} green and ${tally[1]} golden babies from two carriers${tally[1] ? `: ${((tally[0] - tally[1]) / tally[1]).toFixed(1)} to 1` : ''}.</p></section>` : ''}
      ${!d && !sq ? '<section><p>Choose two parents in the stable.</p></section>' : ''}`);
  }

  // ---------------------------------------------------------------- drawing
  function room(g, W, H) { g.fillStyle = '#1a1526'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 26) for (let x = (y / 26) % 2 ? -26 : 0; x < W; x += 52) { g.fillStyle = (x * 7 + y * 3) % 11 > 7 ? '#241d33' : '#1f192d'; g.fillRect(x + 1, y + 1, 50, 24); } }
  const shelf = (g, x, y, w) => { g.fillStyle = '#6b4a2f'; g.fillRect(x, y, w, 8); g.fillStyle = '#8b6540'; g.fillRect(x, y, w, 2); g.fillStyle = '#4a3220'; g.fillRect(x, y + 8, w, 3); };
  function one(d, x, y, z, o = {}) {
    const w = 24 * z, h = 25 * z, on = d === picked; if (on || hover === d) { lab.g.fillStyle = on ? 'rgba(255,209,102,.16)' : 'rgba(255,255,255,.06)'; lab.g.fillRect(x - w / 2 - 4, y - h, w + 8, h + 4); } if (on) { lab.g.strokeStyle = '#ffd166'; lab.g.lineWidth = 2; lab.g.strokeRect(x - w / 2 - 4, y - h, w + 8, h + 4); }
    drawDragon(lab.g, x, y, z, M.looks(d), { t, sex: d.sex, seed: d.id % 17, ...o }); spots.push([x - w / 2, y - h, w, h, d]);
  }
  function breeding(g, W, H) {
    const top = H * 0.58, zp = Math.max(2, Math.min(5.5, top / 42, W / 190)), zb = Math.max(1.6, Math.min(3.4, top / 62, W / 290)), zs = Math.max(1.4, Math.min(3, (H - top) / 48, W / 290)), left = W * 0.42;
    const yp = top - 26; shelf(g, 14, yp, left - 28); for (const [sex, fx, flip, name] of [['f', 0.27, false, 'Mother'], ['m', 0.73, true, 'Father']]) { const x = left * fx, d = pair[sex]; if (d) { const was = spots.length; one(d, x, yp, zp, { flip }); spots.length = was; } lab.text(name, x, yp + 19, { size: 12, color: '#cdb9a0', back: false }); }
    { const k = 1 + (hatch > 0 ? 0.25 * Math.abs(Math.sin(t * 7)) : 0), x = left / 2, y = yp - zp * 15; g.fillStyle = '#ff6a8f'; for (const [a, b, w] of [[-4, -2, 3], [1, -2, 3], [-4, -1, 8], [-4, 0, 8], [-3, 1, 6], [-2, 2, 4], [-1, 3, 2]]) g.fillRect(x + a * 3 * k, y + b * 3 * k, w * 3 * k, 3 * k + 0.5); }
    lab.text('Babies', left + (W - left) / 2, 20, { size: 13, color: '#cdb9a0', back: false }); const cols = 3, cw = (W - left - 20) / cols;
    for (let i = 0; i < EGGS; i++) { const x = left + cw * (i % cols + 0.5), y = (i < cols ? 0.52 : 1) * (top - 40) + 18; if (i % cols === 0) shelf(g, left + 6, y, W - left - 26); const d = s.litter[i], open = hatch <= 0 || 1 - hatch > 0.55 + i * 0.07; if (!d) continue; if (open) one(d, x, y, zb, { flip: i % 2 === 1 }); else drawEgg(g, x, y, zb, 1 - hatch); }
    const y = H - 30, n = Math.max(ROOM, s.stable.length), sw = (W - 24) / n; shelf(g, 8, y, W - 16); lab.text(`Stable (${s.stable.length} of ${ROOM})`, 16, top + 14, { size: 13, align: 'left', color: '#cdb9a0', back: false });
    s.stable.forEach((d, i) => { const x = 12 + sw * (i + 0.5); one(d, x, y, Math.min(zs, sw / 27)); lab.text(pair[d.sex] === d ? (d.sex === 'f' ? 'Mother' : 'Father') : d.sex === 'f' ? 'female' : 'male', x, y + 19, { size: 12, color: pair[d.sex] === d ? '#ffd166' : '#8d7f76', back: false }); });
  }
  function editor(g, W, H) {
    const e = M.effect(s.gene), n = s.gene.length, cw = Math.min(40, (W - 40) / n), x0 = (W - cw * n) / 2, y1 = H * 0.17, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, tw = Math.max(13, Math.min(20, cw * 0.62));
    lab.text('Gene (DNA)', 20, y1 - 46, { align: 'left', color: '#aab3dc', back: false }); const other = { A: 'T', T: 'A', C: 'G', G: 'C' };
    for (let i = 0; i < n; i++) { const x = x0 + i * cw, b = s.gene[i], wave = Math.sin(t * 1.5 + i * 0.35) * 2.5; box('#2b3557', x, y1 - 26 + wave, cw, 5); box('#2b3557', x, y1 + 51 + wave, cw, 5); if (i === base) box('#ffffff', x, y1 - 23 + wave, cw, 76); box(TINT[b], x + 2, y1 - 21 + wave, cw - 4, 36); box(TINT[other[b]], x + 2, y1 + 17 + wave, cw - 4, 34); g.globalAlpha = 0.45; box('#0a0f1e', x + 2, y1 + 17 + wave, cw - 4, 34); g.globalAlpha = 1; lab.text(b, x + cw / 2, y1 - 3 + wave, { size: tw, color: '#0a0f1e', back: false }); lab.text(other[b], x + cw / 2, y1 + 34 + wave, { size: tw * 0.8, color: '#0a0f1e', back: false }); spots.push([x, y1 - 26, cw, 82, i]); }
    const y2 = H * 0.42, r = M.rna(s.gene); lab.text('Copy (RNA), read in words of three', 20, y2 - 26, { align: 'left', color: '#aab3dc', back: false });
    for (let i = 0; i < n; i++) { const inside = e.start >= 0 && i >= e.start && i < e.start + (e.acids.length + (e.stopped ? 1 : 0)) * 3, word = Math.floor((i - e.start) / 3); g.globalAlpha = inside ? 1 : 0.25; box(inside ? (word % 2 ? '#2a3150' : '#37406a') : '#20263f', x0 + i * cw, y2 - 10, cw, 30); g.globalAlpha = inside ? 1 : 0.4; lab.text(r[i], x0 + (i + 0.5) * cw, y2 + 6, { size: tw * 0.9, color: TINT[r[i]], back: false }); g.globalAlpha = 1; }
    const y3 = H * 0.6, ok = M.translate(M.GREEN).acids, at = Math.floor((t * 2.4) % (e.acids.length + 4)); lab.text('Protein', 20, y3 - 32, { align: 'left', color: '#aab3dc', back: false });
    [...e.acids].forEach((a, i) => { const x = x0 + (e.start + i * 3 + 1.5) * cw, good = a === ok[i], up = Math.sin(t * 2 + i * 0.9) * 3, half = Math.min(26, cw * 1.35); if (i) box('#55618a', x - 3 * cw + half, y3 + up - 2, 3 * cw - 2 * half, 4); box('#05070e', x - half - 2, y3 - 17 + up, 2 * half + 4, 34); box(good ? '#7ee0a8' : '#ff8a5c', x - half, y3 - 15 + up, 2 * half, 30); lab.text(M.NAMES[a], x, y3 + up, { size: Math.min(15, half * 0.72), color: '#0a0f1e', back: false }); if (i === at) { g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.strokeRect(x - 1.5 * cw, y2 - 13, 3 * cw, 36); } });
    if (e.stopped) { const x = x0 + (e.start + e.acids.length * 3 + 1.5) * cw; lab.text('Stop', x, y3, { size: 13, color: '#ff8a8a' }); } if (e.start < 0) lab.text('No AUG, so nothing is built', W / 2, y3, { color: '#ff8a8a', size: 15 });
    const z = Math.max(2.5, Math.min(6, H * 0.3 / 26)); drawDragon(g, W / 2, H - 22, z, { color: e.color, wings: 'wings', horns: 'short horns', spots: 'plain', fire: 'no fire' }, { t, color: e.color }); lab.text(`${e.color} skin`, W / 2 + z * 20, H - 40, { align: 'left', size: 15, color: e.works === 1 ? '#7ee0a8' : e.works ? '#cfe6a0' : '#ffd166' });
  }
  const under = (e) => { const [x, y] = lab.pos(e); return spots.find(([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h)?.[4]; };
  lab.listen(lab.canvas, 'pointermove', (e) => { hover = under(e) ?? null; lab.canvas.style.cursor = hover !== null ? 'pointer' : ''; }); lab.listen(lab.canvas, 'pointerleave', () => { hover = null; });
  lab.listen(lab.canvas, 'pointerdown', (e) => { const d = under(e); if (d === undefined) return; ctx.sfx.click(); if (mode === 'gene') { base = d; renderBar(); side(); return; } if (hatch > 0) return; picked = d; if (s.stable.includes(d)) pair[d.sex] = d; renderBar(); side(); });
  lab.listen(lab.canvas, 'dblclick', (e) => { const d = under(e); if (mode === 'breed' && s.litter.includes(d)) keep(d); });
  lab.listen(window, 'keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; if (mode === 'gene') { const b = e.key.toUpperCase(); if ('ACGT'.includes(b)) change(M.edit.set(s.gene, base, b)); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { base = Math.max(0, Math.min(s.gene.length - 1, base + (e.key === 'ArrowRight' ? 1 : -1))); renderBar(); } } });
  lab.loop((dt) => { t += dt; if (hatch > 0) { hatch -= dt / 1.9; if (hatch <= 0) { hatch = 0; hatched(); } } spots = []; room(lab.g, lab.W, lab.H); (mode === 'breed' ? breeding : editor)(lab.g, lab.W, lab.H); });
  leave = () => { kept = lab.challenge ? kept : { stable: s.stable, litter: hatch > 0 ? [] : s.litter, gene: s.gene, touched: s.touched }; };
  if (params.challenge) lab.openChallenge(params.challenge); else { if (params.mode) mode = params.mode; start(kept || starter()); }
}
export default { id: 'genetics', mount, unmount() { leave?.(); lab?.end(); lab = null; } };
