// Sandbox CSS, injected while the screen is mounted. Builds on .panel / .btn from styles.css.
export const CSS = `
.pw { position:absolute; inset:0; display:grid; grid-template-columns:minmax(0,1fr) 276px; grid-template-rows:auto minmax(0,1fr) auto; gap:10px; padding:8px 10px 10px; user-select:none; }
.pw .panel { padding:8px 10px; min-height:0; }
.pw-pick { grid-column:1 / -1; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px 12px; position:relative; }
.pw-menu { display:flex; gap:6px; align-items:flex-start; } .pw-tiles { grid-column:1 / -1; }
.pw-tabs { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
.pw-tabs input { width:150px; font:inherit; font-size:14px; background:var(--c-line-dark); color:var(--c-text); border:var(--px) solid var(--c-line); padding:5px 8px; border-radius:0; }
.pw-tiles { display:flex; flex-wrap:wrap; gap:5px; align-content:flex-start; max-height:76px; overflow-y:auto; padding:2px; scrollbar-width:thin; scrollbar-color:var(--c-line) transparent; }
.pw-tile { display:flex; align-items:center; gap:6px; padding:3px 7px 5px 5px; font-size:14px; }
.pw-tile i, .pw-slot i { width:16px; height:16px; flex:none; border:var(--px) solid var(--c-line-dark); }
.pw-tile.a { border-color:var(--c-gold); color:var(--c-gold); } .pw-tile.b { border-color:var(--c-blue); color:var(--c-blue); } .pw-tile.a.b { border-color:var(--c-gold) var(--c-blue) var(--c-blue) var(--c-gold); }
.pw-pt { position:absolute; z-index:6; left:10px; top:54px; width:min(640px, calc(100% - 20px)); max-height:calc(100% - 64px); overflow:auto; }
.pw-pt[hidden], .pw-pop[hidden] { display:none; }
.pw-world { position:relative; min-width:0; min-height:0; background:#05070e; border:calc(var(--px) * 2) solid var(--c-line); outline:calc(var(--px) * 2) solid var(--c-line-dark); overflow:hidden; }
.pw-world canvas { position:absolute; image-rendering:pixelated; }
.pw-world .dots { box-shadow:0 0 0 4px #5b6484, 0 -6px 0 4px #7f8ab0; }   /* the world is a closed box: walls, and a lid on top */
.pw-world .top { touch-action:none; cursor:none; outline:none; }
.pw-note { position:absolute; left:8px; top:8px; right:8px; display:flex; flex-direction:column; gap:6px; align-items:flex-start; pointer-events:none; font-size:14px; }
.pw-note > * { background:rgba(11,15,28,.9); padding:6px 10px; max-width:520px; line-height:1.45; }
.pw-goal { border-left:6px solid var(--c-gold); pointer-events:auto; } .pw-goal b { color:var(--c-gold); font-weight:500; } .pw-goal.won { border-color:var(--c-green); } .pw-goal.lost { border-color:var(--c-red); }
.pw-goal .row { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
.pw-side { overflow-y:auto; display:flex; flex-direction:column; gap:10px; scrollbar-width:thin; scrollbar-color:var(--c-line) transparent; }
.pw-slots { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:6px; align-items:stretch; }
.pw-slot { text-align:left; font-size:14px; padding:5px 5px 7px 6px; min-width:0; } .pw-slot small { display:flex; gap:5px; align-items:center; color:var(--c-muted); font-size:12px; margin-bottom:4px; white-space:nowrap; } .pw-slot small i { width:12px; height:12px; } .pw-slot span { display:block; line-height:1.15; overflow-wrap:break-word; } .pw-slot span.long { font-size:12px; letter-spacing:-.2px; }
.pw-slot.a { border-color:var(--c-gold); } .pw-slot.b { border-color:var(--c-blue); } .pw-slot.sel { background:var(--c-panel-3); }
.pw-mixes { color:var(--c-green); font-size:14px; line-height:1.45; }
.pw-side h3 { margin:0; } .pw-side p { margin:0; font-size:14px; line-height:1.5; color:var(--c-soft); }
.pw-side dl { margin:0; display:grid; grid-template-columns:auto 1fr; gap:3px 12px; font-size:14px; } .pw-side dt { color:var(--c-muted); } .pw-side dd { margin:0; }
.pw-side ul { list-style:none; margin:0; padding:0; display:grid; gap:4px; font-size:13px; line-height:1.35; } .pw-side li { display:grid; grid-template-columns:auto 1fr; gap:8px; align-items:center; color:var(--c-soft); } .pw-side li .btn { padding:2px 7px 4px; font-size:13px; }
.pw-stats { contain:layout paint; position:absolute; left:0; font-size:14px; pointer-events:none; } .pw-stats h3 { margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; font-family:var(--font-body); font-weight:500; color:var(--c-text); } .pw-stats i { font-style:normal; color:var(--c-muted); } .pw-stats b { font-weight:500; color:var(--c-gold); white-space:nowrap; } .pw-stats b.hi { color:#7ee0a8; } .pw-stats b.lo { color:#7fb4ff; } .pw-stats small { color:var(--c-muted); font-size:12px; line-height:1.4; }
.pw-stats.col { padding:12px 6px 0 12px; display:flex; flex-direction:column; gap:16px; max-width:190px; } .pw-stats.col > div { display:grid; gap:3px; } .pw-stats.col h3 { border-bottom:var(--px) solid var(--c-line); padding-bottom:5px; margin-bottom:3px; line-height:1.25; min-height:25px; } .pw-stats.col .r { display:flex; justify-content:space-between; gap:6px; }
.pw-stats.bar { display:flex; flex-wrap:wrap; justify-content:center; gap:0 26px; padding:4px 8px 0; line-height:20px; } .pw-stats.bar > div { display:flex; gap:10px; } .pw-stats.bar h3, .pw-stats.bar i, .pw-stats.bar small { font-size:13px; } .pw-stats.bar h3 { width:112px; line-height:20px; } .pw-stats.bar i, .pw-stats.bar small { display:none; } .pw-stats.bar b { min-width:58px; }
.pw-dirs { display:flex; gap:6px; align-items:center; font-size:14px; }
.pw-tools { grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; position:relative; }
.pw-tools .g { display:flex; gap:4px; align-items:center; } .pw-tools .grow { flex:1; } .pw-size { -webkit-appearance:none; appearance:none; width:120px; height:20px; margin:0 4px; background:linear-gradient(var(--c-line),var(--c-line)) center / 100% 4px no-repeat; cursor:pointer; }
.pw-size::-webkit-slider-thumb { -webkit-appearance:none; width:14px; height:14px; border-radius:0; background:var(--c-gold); border:var(--px) solid var(--c-line-dark); } .pw-size::-moz-range-thumb { width:10px; height:10px; border-radius:0; background:var(--c-gold); border:var(--px) solid var(--c-line-dark); }
 .pw-tools output { min-width:20px; font-size:14px; color:var(--c-gold); text-align:right; }
.pw-tools .lb { font-size:13px; color:var(--c-muted); }
.pw-pop { position:absolute; z-index:7; right:0; top:46px; width:min(380px, 100%); max-height:60vh; overflow-y:auto; display:flex; flex-direction:column; gap:6px; }
.pw-pop .btn { text-align:left; } .pw-pop small { display:block; color:var(--c-muted); font-size:13px; margin-top:2px; } .pw-pop .row { display:flex; gap:6px; align-items:center; } .pw-pop .row span { flex:1; font-size:14px; }
@media (max-width:1180px) { .pw { grid-template-columns:minmax(0,1fr) 230px; } .pw-tools { gap:6px 8px; } }
@media (min-width:761px) and (max-width:1180px) { .pw-slots { grid-template-columns:minmax(0,1fr) auto; } .pw-slots > [data-act] { grid-column:2; grid-row:1 / 3; } }
@media (max-width:760px) {
  .pw { grid-template-columns:minmax(0,1fr); grid-template-rows:auto auto auto minmax(0,1fr); gap:8px; padding:6px; }
  .pw-world { grid-row:1; height:calc((100vw - 32px) * .56 + 68px); } .pw-tools { grid-row:2; flex-wrap:nowrap; overflow:auto hidden; scrollbar-width:none; } .pw-tools > *, .pw-tabs > * { flex:none; } .pw-tools .grow { display:none; }
  .pw-pick { grid-row:3; } .pw-tabs { flex-wrap:nowrap; overflow:auto hidden; scrollbar-width:none; } .pw-tiles { max-height:96px; } .pw-side { grid-row:4; }
  .pw-pick { grid-template-columns:minmax(0,1fr); } .pw-menu { grid-row:1; }
  .pw-pop { position:fixed; left:8px; right:8px; top:auto; bottom:8px; width:auto; }
}
@media (pointer:coarse) { .pw-tile, .pw-side li .btn { min-height:36px; } }
`;
