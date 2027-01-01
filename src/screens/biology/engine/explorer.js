// Life explorer UI: organism browser (left), 3D body viewer (center), topic panel (right), microscope overlay.
import {
  GROUPS, groupName, LAYERS, layersPresent, validateOrganism, findTopicPath, findTopicForPart,
  buildBreadcrumb, partsForPath, searchOrganisms,
} from './spec.js';
import { CSS } from './styles.js';
import { createViewer } from './viewer.js';
import { openMicroscope } from './micro.js';
import sampleRaw from './sample-organism.js';
import { loadOrganisms } from '../data/index.js';

const LAYER_COLORS = {
  skin: '#e0b48a', muscular: '#d0605a', skeleton: '#efe6c8', organs: '#b58cff', circulatory: '#ff5c5c', respiratory: '#7fd0ff',
  digestive: '#f2c88a', nervous: '#ffe066', urinary: '#ffd166', reproductive: '#ff8ac6', other: '#8d97c4',
};
const layerName = (id) => LAYERS.find((l) => l.id === id)?.name || id;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const groupOrder = (g) => { const i = GROUPS.findIndex((x) => x.id === g); return i < 0 ? 99 : i; };

export function createExplorer(root, ctx, params = {}) {
  const sfx = ctx.sfx || {};
  const click = () => sfx.click?.();
  const blip = (f) => sfx.blip?.(f);
  let destroyed = false;

  const style = document.createElement('style');
  style.dataset.owner = 'bio-explorer';
  style.textContent = CSS;
  document.head.appendChild(style);

  root.innerHTML = `
    <div class="bio">
      <aside class="panel bio-browser">
        <h3>Living things <span class="muted bio-total"></span></h3>
        <input class="bio-search" type="search" placeholder="Search living things" aria-label="Search living things">
        <div class="bio-groups"></div>
        <div class="bio-list"></div>
      </aside>
      <section class="bio-stage">
        <div class="bio-toolbar"></div>
        <div class="bio-view">
          <div class="panel bio-tip"></div>
          <div class="bio-hint">Drag to turn · wheel to zoom · right-drag to pan · click a part</div>
          <button class="btn small bio-reset" data-act="reset" title="Frame the whole organism">Reset view</button>
          <div class="bio-msg">Loading living things…</div>
        </div>
      </section>
      <aside class="panel bio-topic">
        <nav class="bio-crumbs" aria-label="Breadcrumb"></nav>
        <div class="bio-tbody"></div>
      </aside>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const el = {
    wrap: $('.bio'), search: $('.bio-search'), groups: $('.bio-groups'), list: $('.bio-list'), total: $('.bio-total'),
    stage: $('.bio-stage'), toolbar: $('.bio-toolbar'), view: $('.bio-view'), tip: $('.bio-tip'), msg: $('.bio-msg'),
    crumbs: $('.bio-crumbs'), body: $('.bio-tbody'),
  };

  const S = {
    organisms: [], usingSample: false, sample: null,
    group: 'mammals', query: '',
    mode: 'organism',          // 'life' | 'group' | 'organism'
    org: null, path: [], partNote: null,
    layers: new Set(), skin: 1, micro: null,
  };

  // ------------------------------------------------------------ viewer
  let viewer = null;
  try {
    viewer = createViewer(el.view, { onHover, onPick });
  } catch (e) {
    console.error('[bio] WebGL viewer failed', e);
    el.msg.textContent = '3D view is not available on this device.';
  }

  function onHover(info, x, y) {
    if (!info) { el.tip.style.display = 'none'; return; }
    const r = el.view.getBoundingClientRect();
    el.tip.innerHTML = `${esc(info.name)}<small>${esc(layerName(info.layer))}</small>`;
    el.tip.style.display = 'block';
    const w = el.tip.offsetWidth;
    let lx = x - r.left + 14; const ly = y - r.top + 14;
    if (lx + w > r.width - 4) lx = x - r.left - w - 10;
    el.tip.style.transform = `translate(${Math.round(Math.max(4, lx))}px, ${Math.round(Math.min(r.height - 34, ly))}px)`;
  }

  function onPick(info) {
    if (!info || !S.org) return;
    const path = findTopicForPart(S.org, info.meshId, S.mode === 'organism' ? S.path : []);
    if (path) {
      blip(760);
      openPath(path);
    } else {
      blip(520);
      S.mode = 'organism';
      S.partNote = info;
      meet(S.org);
      renderTopic();
      applyHighlight();
    }
  }

  // ------------------------------------------------------------ data
  async function init() {
    let res = { organisms: [] };
    try { res = await loadOrganisms(); } catch (e) { console.error('[bio] registry failed', e); }
    if (destroyed) return;
    S.organisms = res.organisms.slice().sort((a, b) =>
      groupOrder(a.group) - groupOrder(b.group) || (b.id === 'human') - (a.id === 'human') || a.name.localeCompare(b.name));
    if (!S.organisms.length) {
      const v = validateOrganism(sampleRaw, 'engine/sample-organism.js');
      S.sample = v.organism;
      S.usingSample = true;
    }
    el.msg.textContent = '';
    const all = S.usingSample ? [S.sample] : S.organisms;
    let org = null; let topic = params.topic || null;
    if (params.organism) {
      org = all.find((o) => o.id === params.organism) || null;
      if (!org) ctx.toast?.(`"${params.organism}" is not in the explorer yet`);
    }
    if (!org && topic) org = all.find((o) => o.topics[topic]) || null;
    if (!org) org = all.find((o) => o.id === 'human') || all[0];
    if (org && topic && !org.topics[topic]) topic = null;
    S.group = org ? org.group : 'mammals';
    selectOrganism(org, topic, { quiet: true });
    if (params.organism && org?.id === params.organism) meet(org);
  }

  function allOrganisms() { return S.usingSample ? [S.sample] : S.organisms; }

  function closeMicro() {
    if (S.micro) S.micro.close();   // onClose resets S.micro and resumes the viewer
  }

  function selectOrganism(org, topicId = null, { quiet = false } = {}) {
    closeMicro();
    S.org = org || null;
    S.mode = 'organism';
    S.partNote = null;
    S.path = org && topicId ? (findTopicPath(org, topicId) || []) : [];
    if (org && !S.query) S.group = org.group;
    S.layers = org ? new Set(layersPresent(org)) : new Set();
    S.skin = 1;
    if (viewer) {
      viewer.setOrganism(org);
      viewer.setSkinOpacity(1);
    }
    renderBrowser();
    renderToolbar();
    renderTopic();
    applyHighlight();
    if (!org) el.msg.textContent = 'No living things to show yet.';
    if (!quiet) blip(660);
    if (!quiet) meet(org);
  }

  /** Record an organism the player chose or started exploring (not one shown by default). */
  function meet(org) {
    if (org && !org.sample && ctx.state?.discover?.(`bio-organism-${org.id}`)) {
      ctx.showDiscovery?.({ tag: 'New living thing', title: org.name, subtitle: org.latin, text: org.blurb, color: org.icon });
    }
  }

  function openPath(path) {
    closeMicro();
    meet(S.org);
    S.mode = 'organism';
    S.path = path.slice();
    S.partNote = null;
    renderTopic();
    applyHighlight();
    el.body.scrollTop = 0;
  }

  function applyHighlight() {
    if (!viewer || !S.org) return;
    let set = null;
    if (S.partNote) set = new Set([S.partNote.meshId]);
    else if (S.mode === 'organism' && S.path.length) set = partsForPath(S.org, S.path);
    viewer.setHighlight(set, { focusCamera: true });
  }

  // ------------------------------------------------------------ browser
  function renderBrowser() {
    const orgs = allOrganisms();
    const groups = GROUPS.slice();
    if (S.organisms.some((o) => o.group === 'other')) groups.push({ id: 'other', name: 'Other' });
    el.total.textContent = S.usingSample ? 'demo' : `${S.organisms.length}`;
    el.groups.innerHTML = groups.map((g) => {
      const n = S.organisms.filter((o) => o.group === g.id).length;
      const on = !S.query && S.group === g.id;
      return `<button class="btn bio-gtab${on ? ' active' : ''}${n ? '' : ' empty'}" data-act="group" data-id="${g.id}" title="${esc(g.name)}"><span>${esc(g.name)}</span><i>${n}</i></button>`;
    }).join('');

    let html = '';
    if (S.usingSample) {
      html += `<div class="bio-note">No organism data has loaded yet, so a built-in sample fish is shown.</div>`;
      html += tile(S.sample);
    } else {
      const shown = S.query ? searchOrganisms(orgs, S.query) : orgs.filter((o) => o.group === S.group);
      if (shown.length) html += shown.map((o) => tile(o, !!S.query)).join('');
      else if (S.query) html += `<div class="bio-empty"><b>No matches</b>Nothing found for “${esc(S.query)}”.</div>`;
      else html += `<div class="bio-empty"><b>To be expanded</b>No ${esc(groupName(S.group).toLowerCase())} in the explorer yet.</div>`;
    }
    el.list.innerHTML = html;
  }

  function tile(o, showGroup = false) {
    const on = S.org && S.org.id === o.id;
    const sub = [o.latin, showGroup ? groupName(o.group) : ''].filter(Boolean).join(' · ');
    return `<button class="bio-tile${on ? ' on' : ''}" data-act="org" data-id="${esc(o.id)}" title="${esc(o.blurb || o.name)}">
      <span class="bio-ico" style="background:${esc(o.icon)}">${esc(o.name.charAt(0))}</span>
      <span class="txt"><b>${esc(o.name)}</b><span>${esc(sub) || '&nbsp;'}</span></span></button>`;
  }

  // ------------------------------------------------------------ toolbar
  function renderToolbar() {
    if (!S.org || !viewer) { el.toolbar.innerHTML = ''; return; }
    const present = layersPresent(S.org);
    let html = present.map((l) => `<button class="btn bio-layer${S.layers.has(l) ? ' on' : ''}" data-act="layer" data-id="${l}" title="Show or hide ${esc(layerName(l).toLowerCase())}">
      <span class="sw" style="background:${LAYER_COLORS[l]}"></span>${esc(layerName(l))}</button>`).join('');
    if (present.includes('skin')) {
      html += `<label class="bio-xray" title="See through the skin">X-ray <input type="range" min="0" max="100" value="${Math.round((1 - S.skin) * 100)}" data-act="xray"></label>`;
    }
    el.toolbar.innerHTML = html;
  }

  // ------------------------------------------------------------ topic panel
  function renderCrumbs() {
    let items;
    if (S.mode === 'life') items = buildBreadcrumb(null);
    else if (S.mode === 'group') items = [{ kind: 'life', label: 'Life' }, { kind: 'group', label: groupName(S.group), id: S.group }];
    else items = buildBreadcrumb(S.org, S.path);
    el.crumbs.innerHTML = items.map((it, i) => {
      const last = i === items.length - 1;
      const label = esc(it.label);
      const node = last ? `<span class="cur">${label}</span>`
        : `<button data-act="crumb" data-kind="${it.kind}" data-id="${esc(it.id ?? '')}" data-depth="${it.depth ?? ''}">${label}</button>`;
      return node + (last ? '' : '<span class="sep">›</span>');
    }).join('');
  }

  function kidButton(tid) {
    const t = S.org.topics[tid];
    if (!t) return '';
    const extra = t.micro ? '<em>closer</em>' : t.children.length ? `<span class="cnt">${t.children.length} ›</span>` : '<span class="cnt">›</span>';
    return `<button class="btn" data-act="topic" data-id="${esc(tid)}"><span>${esc(t.title)}</span>${extra}</button>`;
  }

  function renderTopic() {
    renderCrumbs();
    let html = '';
    if (S.mode === 'life') {
      const orgs = S.organisms;
      html += `<div class="bio-ttitle">Life explorer</div>
        <p class="bio-text">Every living thing is built from cells. Pick a group, open an organism, and dig from whole-body systems down to the tiny structures inside cells.</p>
        <div class="bio-sub">Groups of life</div><div class="bio-kids">${GROUPS.map((g) => {
          const n = orgs.filter((o) => o.group === g.id).length;
          return `<button class="btn" data-act="groupinfo" data-id="${g.id}"><span>${esc(g.name)}</span><span class="cnt">${n || 'soon'}</span></button>`;
        }).join('')}</div>`;
    } else if (S.mode === 'group') {
      const list = S.organisms.filter((o) => o.group === S.group);
      html += `<div class="bio-ttitle">${esc(groupName(S.group))}</div>`;
      if (list.length) {
        html += `<div class="bio-kids">${list.map((o) => `<button class="btn" data-act="org" data-id="${esc(o.id)}"><span>${esc(o.name)}</span><span class="cnt">${esc(o.latin)}</span></button>`).join('')}</div>`;
      } else {
        html += `<p class="bio-text">To be expanded: no ${esc(groupName(S.group).toLowerCase())} in the explorer yet.</p>`;
      }
    } else if (!S.org) {
      html += `<p class="bio-text">No living things have been added yet.</p>`;
    } else {
      const org = S.org;
      if (S.partNote) {
        html += `<div class="bio-partnote">Selected: <b>${esc(S.partNote.name)}</b> <span class="muted">(${esc(layerName(S.partNote.layer))})</span></div>`;
      }
      const tid = S.path[S.path.length - 1];
      const t = tid ? org.topics[tid] : null;
      if (!t) {
        html += `<div class="bio-ttitle">${esc(org.name)}</div>
          ${org.latin ? `<div class="bio-latin">${esc(org.latin)}</div>` : ''}
          ${org.blurb ? `<p class="bio-text">${esc(org.blurb)}</p>` : ''}`;
        if (org.rootTopics.length) html += `<div class="bio-sub">Explore</div><div class="bio-kids">${org.rootTopics.map(kidButton).join('')}</div>`;
        else html += `<p class="bio-text muted">Topics for this organism are coming soon.</p>`;
        html += `<p class="bio-help">Click any part of the model to read about it. Toggle layers above the view, or slide x-ray to see inside.</p>`;
      } else {
        html += `<div class="bio-actions"><button class="btn small" data-act="back" title="Back (Esc)">‹ Back</button></div>
          <div class="bio-ttitle">${esc(t.title)}</div>
          ${t.text ? `<p class="bio-text">${esc(t.text)}</p>` : ''}
          ${t.facts.length ? `<ul class="bio-facts">${t.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
          ${t.micro ? `<button class="btn primary bio-closer" data-act="closer">Look closer</button>` : ''}
          ${t.children.length ? `<div class="bio-sub">Look inside</div><div class="bio-kids">${t.children.map(kidButton).join('')}</div>` : ''}`;
      }
    }
    el.body.innerHTML = html;
  }

  // ------------------------------------------------------------ microscope
  function openCloser() {
    const tid = S.path[S.path.length - 1];
    const t = tid && S.org?.topics[tid];
    if (!t?.micro || S.micro) return;
    blip(980);
    viewer?.pause(true);
    el.tip.style.display = 'none';
    S.micro = openMicroscope(el.stage, t.micro, {
      title: t.title,
      sfx,
      onLoaded: (def, id) => {
        if (destroyed) return;
        if (ctx.state?.discover?.(`bio-micro-${id}`)) {
          ctx.showDiscovery?.({ tag: 'New close-up', title: def.title || t.title, subtitle: def.scale || '', text: def.caption || '', color: '#7fd0ff' });
        }
      },
      onClose: () => {
        S.micro = null;
        if (destroyed) return;
        viewer?.pause(false);
      },
    });
  }

  // ------------------------------------------------------------ events
  function goBack() {
    if (S.partNote) { S.partNote = null; renderTopic(); applyHighlight(); return; }
    if (S.mode !== 'organism') { S.mode = 'organism'; renderTopic(); applyHighlight(); return; }
    if (!S.path.length) return;
    blip(500);
    openPath(S.path.slice(0, -1));
  }

  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act; const id = b.dataset.id;
    if (act === 'xray') return;
    click();
    switch (act) {
      case 'group':
        S.query = ''; el.search.value = '';
        S.group = id;
        renderBrowser();
        break;
      case 'groupinfo':
        S.query = ''; el.search.value = '';
        S.group = id; S.mode = 'group';
        renderBrowser(); renderTopic(); applyHighlight();
        break;
      case 'org': {
        const org = allOrganisms().find((o) => o.id === id);
        if (!org) break;
        if (S.org && org.id === S.org.id) { openPath([]); renderBrowser(); }
        else selectOrganism(org);
        break;
      }
      case 'topic': {
        if (!S.org?.topics[id]) break;
        blip(820);
        const cur = S.mode === 'organism' ? S.path : [];
        const last = cur[cur.length - 1];
        // drill down from the open topic, or start a new path from a root topic
        const path = last && S.org.topics[last]?.children.includes(id) ? [...cur, id] : (findTopicPath(S.org, id) || [id]);
        openPath(path);
        break;
      }
      case 'back': goBack(); break;
      case 'closer': openCloser(); break;
      case 'reset': viewer?.resetView(); break;
      case 'layer':
        if (S.layers.has(id)) S.layers.delete(id); else S.layers.add(id);
        viewer?.setLayers(S.layers);
        b.classList.toggle('on', S.layers.has(id));
        break;
      case 'crumb': {
        const kind = b.dataset.kind;
        if (kind === 'life') { S.mode = 'life'; S.partNote = null; renderTopic(); applyHighlight(); }
        else if (kind === 'group') { S.mode = 'group'; S.group = id; S.partNote = null; S.query = ''; el.search.value = ''; renderBrowser(); renderTopic(); applyHighlight(); }
        else if (kind === 'organism') openPath([]);
        else if (kind === 'topic') openPath(S.path.slice(0, Number(b.dataset.depth) + 1));
        break;
      }
      default: break;
    }
  }

  function onInput(e) {
    if (e.target === el.search) {
      S.query = el.search.value;
      renderBrowser();
    } else if (e.target.dataset?.act === 'xray') {
      S.skin = 1 - Number(e.target.value) / 100;
      viewer?.setSkinOpacity(S.skin);
    }
  }

  function onKey(e) {
    if (e.key !== 'Escape') return;
    if (e.target === el.search) { if (el.search.value) { el.search.value = ''; S.query = ''; renderBrowser(); } return; }
    if (S.micro) { S.micro.close(); return; }
    if (S.org) goBack();
  }

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  window.addEventListener('keydown', onKey);

  init();

  return {
    destroy() {
      destroyed = true;
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      window.removeEventListener('keydown', onKey);
      try { S.micro?.close(); } catch (e) { console.warn(e); }
      S.micro = null;
      try { viewer?.dispose(); } catch (e) { console.warn(e); }
      viewer = null;
      style.remove();
      root.innerHTML = '';
    },
  };
}
