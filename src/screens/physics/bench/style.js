// Injected CSS for the lab (removed on unmount). Pixel UI at 2x: hard edges, 2px multiples.
export const LAB_CSS = `
.lab { position:absolute; inset:0; display:grid; grid-template-columns: 208px minmax(0,1fr) 288px; gap: 12px; padding: 10px; }
.lab .panel { min-height: 0; }
.lab-pal { overflow-y:auto; display:flex; flex-direction:column; gap: 10px; padding: 10px 10px 12px; }
.lab-pal .grp-hd { font-family: var(--font-hd); font-size: 12px; color: var(--c-muted); margin: 2px 0 0; }
.lab-pal .grp { display:grid; grid-template-columns: 1fr; gap: 4px; }
.lab-item { display:flex; align-items:center; gap: 8px; text-align:left; width:100%; padding: 3px 6px 5px; font-size: 14px; touch-action: none; user-select: none; }
.lab-item canvas { width: 32px; height: 20px; flex: none; image-rendering: pixelated; background: #0d1324; border: var(--px) solid var(--c-line-dark); }
.lab-item.loading { opacity: .6; cursor: default; }
.lab-pal .foot { margin-top: auto; border-top: var(--px) solid var(--c-line); padding-top: 8px; font-size: 12px; color: var(--c-muted); line-height: 1.45; }
.lab-pal .foot b { font-family: var(--font-hd); font-weight: 400; color: var(--c-soft); font-size: 11px; display:block; margin-bottom: 2px; }
.lab-main { position:relative; min-width:0; min-height:0; border: calc(var(--px) * 2) solid var(--c-line); outline: calc(var(--px) * 2) solid var(--c-line-dark); background:#0d1324; }
.lab-cv { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; cursor: default; }
.lab-bar { position:absolute; left: 8px; top: 8px; right: 8px; display:flex; flex-wrap:wrap; gap: 6px; align-items:flex-start; pointer-events:none; }
.lab-bar > * { pointer-events:auto; }
.lab-bar .grow { flex:1; }
.lab-menu { position:absolute; left: 8px; top: 46px; width: min(360px, calc(100% - 16px)); max-height: calc(100% - 60px); overflow-y:auto; z-index: 3; padding: 8px; display:flex; flex-direction:column; gap: 4px; }
.lab-menu[hidden] { display:none; }
.lab-menu button { text-align:left; display:block; width:100%; }
.lab-menu button small { display:block; color: var(--c-muted); font-size: 12px; margin-top: 2px; }
.lab-hint { position:absolute; left: 8px; bottom: 8px; font-size: 12px; color: var(--c-muted); pointer-events:none; background: rgba(11,15,28,.75); padding: 2px 6px; }
.lab-side { overflow-y:auto; display:flex; flex-direction:column; gap: 10px; }
.lab-side .nm { font-family: var(--font-hd); font-size: 15px; color: var(--c-gold); }
.lab-side p { margin: 0; font-size: 14px; line-height: 1.5; color: var(--c-soft); }
.lab-side .formula { font-size: 14px; color: var(--c-gold); background: var(--c-panel-2); border: var(--px) solid var(--c-line); padding: 6px 8px; line-height: 1.5; }
.lab-side .facts { font-size: 13px; color: var(--c-green); line-height: 1.55; }
.lab-side .live { font-size: 14px; color: var(--c-blue); display:flex; align-items:center; gap: 8px; }
.lab-side .sw { width: 14px; height: 14px; border: var(--px) solid var(--c-line-dark); display:inline-block; flex:none; }
.lab-side .fld { display:flex; flex-direction:column; gap: 2px; }
.lab-side .fld label { display:flex; justify-content:space-between; font-size: 13px; color: var(--c-muted); }
.lab-side .fld label span { color: var(--c-text); }
.lab-side input[type=range] { width:100%; margin: 2px 0; }
.lab-side input[type=range].spec { -webkit-appearance:none; appearance:none; height: 12px; background: linear-gradient(90deg,#7a00a0,#3a00ff 14%,#0070ff 26%,#00e0ff 34%,#00ff40 43%,#b0ff00 52%,#ffe000 57%,#ff8000 66%,#ff1000 78%,#a00000); border: var(--px) solid var(--c-line-dark); }
.lab-side input[type=range].spec::-webkit-slider-thumb { -webkit-appearance:none; width: 8px; height: 16px; background: var(--c-text); border: var(--px) solid var(--c-line-dark); }
.lab-side input[type=range].spec::-moz-range-thumb { width: 6px; height: 14px; background: var(--c-text); border: var(--px) solid var(--c-line-dark); border-radius:0; }
.lab-side select { font-family: inherit; font-size: 14px; background: var(--c-panel-2); color: var(--c-text); border: var(--px) solid var(--c-line); padding: 4px 6px; border-radius: 0; }
.lab-side .row { display:flex; flex-wrap:wrap; gap: 6px; }
.lab-side .ports { font-size: 13px; color: var(--c-soft); line-height: 1.6; }
.lab-side .help { font-size: 13px; color: var(--c-muted); line-height: 1.6; margin: 0; padding-left: 16px; }
.lab-side .err { color: var(--c-red); font-size: 13px; }
.lab-editor { position:absolute; inset:0; z-index: 20; background: var(--c-bg); }
.lab-editor[hidden] { display:none; }
.lab-editor .host { position:absolute; inset:0; }
.lab-editor .back { position:absolute; left: 12px; bottom: 12px; z-index: 30; }
.lab-editor .host:not(:empty) ~ .back { display:none; } /* the editor has its own Close button */
@media (max-width: 1100px) { .lab { grid-template-columns: 176px minmax(0,1fr) 248px; gap: 10px; } }
@media (max-width: 820px) {
  .lab { grid-template-columns: 150px minmax(0,1fr); grid-template-rows: minmax(0,1fr) minmax(0, 38%); }
  .lab-pal { grid-row: 1 / span 2; }
  .lab-side { grid-column: 2; }
  .lab-item canvas { display:none; }
}
/* phones: bench on top, parts as one scrolling strip, details below */
@media (max-width: 560px) {
  .lab { grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr) auto minmax(0, 28%); gap: 10px; padding: 8px; }
  .lab-main { grid-row: 1; }
  .lab-pal { grid-row: 2; flex-direction: row; align-items: center; overflow: auto hidden; gap: 8px; padding: 4px; scrollbar-width: none; }
  .lab-pal > * { flex: none; }
  .lab-pal .grp { display: flex; gap: 4px; }
  .lab-pal .grp-hd { max-width: 76px; font-size: 10px; }
  .lab-pal .foot { display: none; }
  .lab-item { width: auto; white-space: nowrap; touch-action: pan-x; }
  .lab-side { grid-column: 1; grid-row: 3; }
  .lab-hint { display: none; }
}
`;
