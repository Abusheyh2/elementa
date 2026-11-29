// Scoped styles for the circuit editor (injected on open, removed on destroy).
export const CSS = `
.ce-root { position: absolute; inset: 0; z-index: 30; background: rgba(5, 7, 14, .72); }
.ce-win { position: absolute; inset: 10px; display: flex; flex-direction: column; padding: 8px 10px; gap: 8px; min-width: 0; min-height: 0; }
.ce-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ce-title { color: var(--c-gold); font-size: 15px; margin-right: 4px; }
.ce-name { background: var(--c-panel-2); color: var(--c-text); border: var(--px) solid var(--c-line); font-family: var(--font-body); font-size: 14px; padding: 4px 6px; width: 170px; border-radius: 0; }
.ce-sep { width: var(--px); align-self: stretch; background: var(--c-line); margin: 2px 2px; }
.ce-spacer { flex: 1; }
.ce-body { flex: 1; display: flex; gap: 8px; min-height: 0; }
.ce-pal { width: 206px; flex: none; overflow-y: auto; background: var(--c-panel-2); border: var(--px) solid var(--c-line); padding: 6px; }
.ce-pal h4 { font-family: var(--font-hd); font-weight: 400; font-size: 11px; color: var(--c-soft); margin: 8px 2px 4px; }
.ce-pal h4:first-child { margin-top: 0; }
.ce-tiles { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px; }
.ce-tiles .tile { width: 56px; height: 52px; padding: 2px 0 0; gap: 1px; }
.ce-tiles .tile canvas { image-rendering: pixelated; width: 48px; height: 30px; }
.ce-tiles .tile span { font-size: 10px; line-height: 1; white-space: nowrap; overflow: hidden; max-width: 52px; text-overflow: clip; }
.ce-stage { position: relative; flex: 1; min-width: 0; background: var(--c-bg); border: var(--px) solid var(--c-line-dark); overflow: hidden; }
.ce-stage canvas.ce-cv { position: absolute; left: 0; top: 0; image-rendering: pixelated; touch-action: none; }
.ce-stage.play canvas.ce-cv { cursor: pointer; }
.ce-tip { position: absolute; pointer-events: none; padding: 5px 8px 6px; font-size: 13px; line-height: 1.35; background: var(--c-panel); border: var(--px) solid var(--c-line); outline: var(--px) solid var(--c-line-dark); color: var(--c-text); white-space: nowrap; z-index: 2; }
.ce-tip b { font-weight: 400; color: var(--c-gold); }
.ce-tip[hidden] { display: none; }
.ce-status { position: absolute; left: 0; right: 0; bottom: 0; display: flex; gap: 10px; align-items: center; padding: 4px 8px; font-size: 13px; background: rgba(11, 15, 28, .88); border-top: var(--px) solid var(--c-line-dark); }
.ce-status .ce-hint { color: var(--c-muted); flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ce-status .ce-err { color: var(--c-red); }
.ce-status .ce-time { color: var(--c-soft); white-space: nowrap; }
.ce-zoom { position: absolute; right: 6px; top: 6px; display: flex; gap: 4px; }
.ce-mode { position: absolute; left: 6px; top: 6px; display: flex; gap: 0; }
.ce-mode .btn { min-width: 64px; }
.ce-side { width: 300px; flex: none; overflow-y: auto; background: var(--c-panel-2); border: var(--px) solid var(--c-line); padding: 10px; font-size: 14px; }
.ce-side h3 { font-family: var(--font-hd); font-weight: 400; font-size: 14px; color: var(--c-gold); margin: 0 0 6px; }
.ce-side h5 { font-family: var(--font-hd); font-weight: 400; font-size: 11px; color: var(--c-soft); margin: 12px 0 6px; }
.ce-explain { background: var(--c-panel); border: var(--px) solid var(--c-line); border-left-width: 6px; border-left-color: var(--c-blue); padding: 6px 8px; line-height: 1.45; color: var(--c-soft); font-size: 13px; }
.ce-param { margin: 8px 0; }
.ce-param .lbl { display: flex; justify-content: space-between; gap: 6px; font-size: 13px; color: var(--c-soft); margin-bottom: 2px; }
.ce-param .row { display: flex; gap: 6px; align-items: center; }
.ce-param input[type=range] { flex: 1; min-width: 0; }
.ce-param input[type=text] { width: 86px; background: var(--c-panel); color: var(--c-text); border: var(--px) solid var(--c-line); font-family: var(--font-body); font-size: 13px; padding: 3px 5px; border-radius: 0; }
.ce-param input[type=text].bad { border-color: var(--c-red); }
.ce-param .opts { display: flex; flex-wrap: wrap; gap: 4px; }
.ce-swatch { display: inline-block; width: 12px; height: 12px; border: var(--px) solid var(--c-line-dark); vertical-align: -2px; }
.ce-read { display: grid; grid-template-columns: 1fr auto; gap: 2px 10px; font-size: 13px; background: var(--c-panel); border: var(--px) solid var(--c-line); padding: 6px 8px; }
.ce-read span:nth-child(odd) { color: var(--c-muted); }
.ce-read span:nth-child(even) { color: var(--c-green); text-align: right; font-variant-numeric: tabular-nums; }
.ce-read .warn { color: var(--c-red) !important; }
.ce-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.ce-code { width: 100%; min-height: 180px; resize: vertical; background: #0a0d18; color: #d9f7e6; border: var(--px) solid var(--c-line); font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; font-size: 13px; line-height: 1.45; padding: 6px; border-radius: 0; tab-size: 2; white-space: pre; }
.ce-code:focus { outline: var(--px) solid var(--c-gold); }
.ce-errs { margin-top: 4px; font-size: 13px; }
.ce-errs div { color: var(--c-red); cursor: pointer; padding: 1px 0; }
.ce-errs .okmsg { color: var(--c-green); cursor: default; }
.ce-help { color: var(--c-soft); font-size: 13px; line-height: 1.5; margin: 0; padding-left: 16px; }
.ce-help b { font-weight: 400; color: var(--c-gold); }
.ce-legend { height: 10px; border: var(--px) solid var(--c-line-dark); background: linear-gradient(90deg, rgb(70,120,255), rgb(170,100,230), rgb(255,80,70)); image-rendering: pixelated; }
.ce-legend-l { display: flex; justify-content: space-between; font-size: 12px; color: var(--c-muted); margin-top: 2px; }
.ce-scope { flex: none; height: 168px; display: flex; flex-direction: column; background: var(--c-panel-2); border: var(--px) solid var(--c-line); }
.ce-scope[hidden] { display: none; }
.ce-scope-hd { display: flex; align-items: center; gap: 6px; padding: 4px 6px; font-size: 13px; flex-wrap: wrap; }
.ce-scope-hd .hd { font-size: 11px; color: var(--c-soft); margin-right: 6px; }
.ce-scope-hd .ce-vals { margin-left: auto; display: flex; gap: 10px; }
.ce-scope-wrap { position: relative; flex: 1; min-height: 0; }
.ce-scope-wrap canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; }
.ce-menu { position: absolute; z-index: 5; width: min(440px, calc(100% - 20px)); max-height: calc(100% - 60px); overflow-y: auto; padding: 8px; }
.ce-menu[hidden] { display: none; }
.ce-menu button { display: block; width: 100%; text-align: left; margin: 0 0 6px; }
.ce-menu button small { display: block; color: var(--c-muted); font-size: 12px; line-height: 1.35; margin-top: 2px; white-space: normal; }
@media (max-width: 1100px) { .ce-pal { width: 136px; } .ce-side { width: 240px; } }
`;
