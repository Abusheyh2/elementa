export const CSS = `
.sl { position:absolute; inset:0; display:grid; grid-template-columns:196px minmax(0,1fr) 300px; gap:12px; padding:10px; }
.sl .panel { min-height:0; }
.sl h3 { margin:0 0 6px; }
.sl-left, .sl-side { overflow-y:auto; display:flex; flex-direction:column; gap:12px; padding:10px; }
.sl-left .grp { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
.sl-left .mats { display:grid; gap:4px; }
.sl-left .mats .btn { display:flex; align-items:center; gap:8px; text-align:left; padding:4px 8px 6px; }
.sl-left .mats i { width:14px; height:14px; flex:none; border:var(--px) solid var(--c-line-dark); }
.sl .sizes { display:flex; flex-wrap:wrap; gap:4px; }
.sl .sizes .btn { min-width:36px; padding:4px 6px 6px; }
.sl-main { position:relative; min-width:0; min-height:0; display:flex; flex-direction:column; border:calc(var(--px) * 2) solid var(--c-line); outline:calc(var(--px) * 2) solid var(--c-line-dark); background:#0d1324; }
.sl-bar { display:flex; flex-wrap:wrap; gap:6px; padding:8px; background:var(--c-panel); border-bottom:var(--px) solid var(--c-line); }
.sl-bar .grow { flex:1; }
.sl-view { position:relative; flex:1; min-height:0; }
.sl-view canvas { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; cursor:crosshair; }
.sl-msg { position:absolute; left:8px; top:8px; right:8px; pointer-events:none; font-size:14px; }
.sl-msg span { display:inline-block; background:rgba(11,15,28,.88); padding:4px 10px; color:var(--c-soft); }
.sl-msg .good { color:var(--c-green); } .sl-msg .bad { color:#ff8a8a; }
.sl-test { display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; padding:8px; background:var(--c-panel); border-top:var(--px) solid var(--c-line); }
.sl-test .kinds { display:flex; flex-wrap:wrap; gap:6px; }
.sl-test label { display:flex; align-items:center; gap:8px; font-size:14px; flex:1 1 180px; }
.sl-test input { flex:1; min-width:70px; }
.sl-test output { min-width:64px; color:var(--c-gold); }
.sl-menu { position:absolute; left:8px; top:8px; width:min(380px, calc(100% - 16px)); max-height:calc(100% - 16px); overflow-y:auto; z-index:3; display:flex; flex-direction:column; gap:6px; }
.sl-menu[hidden] { display:none; }
.sl-menu .btn { text-align:left; }
.sl-menu small { display:block; color:var(--c-muted); font-size:13px; margin-top:2px; }
.sl-side p { margin:0; font-size:14px; line-height:1.5; color:var(--c-soft); }
.sl-side section { display:flex; flex-direction:column; gap:8px; padding-bottom:12px; border-bottom:var(--px) solid var(--c-line); }
.sl-side section:last-child { border:0; }
.sl-side .ti { font-size:17px; font-weight:500; color:var(--c-gold); }
.sl-side .eq { color:var(--c-gold); }
.sl-side ul { margin:0; padding-left:18px; font-size:14px; line-height:1.6; color:var(--c-soft); }
.sl-side li.ok { color:var(--c-green); }
.sl-side dl { margin:0; display:grid; grid-template-columns:auto 1fr; gap:4px 12px; font-size:14px; }
.sl-side dt { color:var(--c-muted); } .sl-side dd { margin:0; } .sl-side .over { color:#ff8a8a; }
.sl-side .opts { display:grid; gap:6px; } .sl-side .opts .btn { text-align:left; }
.sl-side .row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.sl-side input[type=number] { width:78px; font:inherit; font-size:14px; background:var(--c-panel-2); color:var(--c-text); border:var(--px) solid var(--c-line); padding:4px 6px; border-radius:0; }
.sl-meter { height:10px; background:var(--c-line-dark); border:var(--px) solid var(--c-line); } .sl-meter i { display:block; height:100%; }
@media (max-width:1100px) { .sl { grid-template-columns:172px minmax(0,1fr) 256px; } }
@media (max-width:820px) {
  .sl { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr) minmax(0,26%); gap:10px; padding:8px; }
  .sl-left { flex-direction:row; align-items:center; overflow:auto hidden; padding:6px; gap:8px; scrollbar-width:none; }
  .sl-left > * { flex:none; } .sl-left h3, .sl-left .mi { display:none; }
  .sl-left .grp, .sl-left .mats, .sl .sl-left .sizes { display:flex; flex-wrap:nowrap; gap:4px; }
  .sl-bar, .sl-test { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; } .sl-bar > *, .sl-test > * { flex:none; } .sl-test .kinds { flex-wrap:nowrap; } .sl-test label { width:230px; } .sl-test [data-act=run] { order:-1; }
}
@media (pointer:coarse) { .sl .btn { min-height:40px; } }
`;
