// Scoped styles for the Life explorer (injected on mount, removed on unmount). Pixel UI: hard edges, 2px units.
export const CSS = `
.bio { position: absolute; inset: 0; display: grid; grid-template-columns: 260px minmax(0, 1fr) 340px; grid-template-rows: minmax(0, 1fr);
  gap: 14px; padding: 12px; overflow: hidden; }
.bio > .panel { min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.bio h3 { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.bio h3 .muted { font-family: var(--font-body); font-size: 12px; }

/* browser */
.bio-search { width: 100%; font-family: var(--font-body); font-size: 14px; background: var(--c-line-dark); color: var(--c-text);
  border: var(--px) solid var(--c-line); border-radius: 0; padding: 6px 8px; outline: none; }
.bio-search:focus { border-color: var(--c-gold); }
.bio-search::placeholder { color: var(--c-muted); }
.bio-groups { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin: 8px 0 10px; }
.bio-gtab { font-size: 12px; padding: 3px 6px 5px; display: flex; justify-content: space-between; gap: 4px; text-align: left; min-width: 0; }
.bio-gtab:active { padding: 5px 6px 3px; }
.bio-gtab span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bio-gtab i { font-style: normal; color: var(--c-muted); }
.bio-gtab.active i { color: var(--c-gold); }
.bio-gtab.empty { color: var(--c-muted); }
.bio-list { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 6px; padding: 2px 4px 2px 2px; }
.bio-tile { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; background: var(--c-panel-2); border: var(--px) solid var(--c-line);
  box-shadow: inset 0 calc(var(--px) * -2) 0 var(--c-line-dark); color: var(--c-text); padding: 6px 8px 8px; cursor: pointer; font-family: var(--font-body); border-radius: 0; flex: none; }
.bio-tile:hover { background: var(--c-panel-3); }
.bio-tile.on { border-color: var(--c-gold); background: var(--c-panel-3); }
.bio-tile .txt { min-width: 0; }
.bio-tile b { font-weight: 400; font-size: 15px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bio-tile.on b { color: var(--c-gold); }
.bio-tile .txt span { font-size: 12px; color: var(--c-muted); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bio-ico { width: 28px; height: 28px; flex: none; border: var(--px) solid var(--c-line-dark); display: flex; align-items: center; justify-content: center;
  box-shadow: inset calc(var(--px) * -2) calc(var(--px) * -2) 0 rgba(0,0,0,.3), inset calc(var(--px) * 2) calc(var(--px) * 2) 0 rgba(255,255,255,.25);
  font-family: var(--font-hd); font-size: 13px; color: #0b0f1c;
  background-image: linear-gradient(rgba(255,255,255,.3), rgba(255,255,255,.3)) !important; }
.bio-empty { color: var(--c-muted); font-size: 14px; padding: 10px 4px; line-height: 1.5; }
.bio-empty b { font-family: var(--font-hd); font-weight: 400; font-size: 12px; color: var(--c-soft); display: block; margin-bottom: 4px; }
.bio-note { font-size: 12px; color: var(--c-orange); line-height: 1.4; padding: 6px 8px; border: var(--px) dashed var(--c-orange); margin-bottom: 4px; flex: none; }

/* stage */
.bio-stage { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; background: #0f1529;
  border: calc(var(--px) * 2) solid var(--c-line); outline: calc(var(--px) * 2) solid var(--c-line-dark); }
.bio-toolbar { flex: none; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 6px; background: var(--c-panel); border-bottom: var(--px) solid var(--c-line); }
.bio-toolbar:empty { display: none; }
.bio-toolbar .btn { font-size: 12px; padding: 3px 6px 5px; }
.bio-toolbar .btn:active { padding: 5px 6px 3px; }
.bio-layer:not(.on) { color: var(--c-muted); background: var(--c-line-dark); }
.bio-layer .sw { display: inline-block; width: 8px; height: 8px; margin-right: 5px; vertical-align: 1px; }
.bio-xray { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--c-soft); margin-left: auto; padding: 0 4px; }
.bio-xray input { width: 96px; }
.bio-view { position: relative; flex: 1; min-height: 0; overflow: hidden; }
.bio-view canvas.bio-gl { display: block; image-rendering: pixelated; }
.bio-tip { position: absolute; left: 0; top: 0; pointer-events: none; padding: 4px 8px 6px; font-size: 13px; z-index: 3; white-space: nowrap; display: none; }
.bio-tip small { color: var(--c-muted); font-size: 11px; margin-left: 6px; }
.bio-hint { position: absolute; left: 8px; bottom: 6px; font-size: 11px; color: var(--c-muted); pointer-events: none; }
.bio-reset { position: absolute; right: 8px; bottom: 8px; }
.bio-msg { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 20px; color: var(--c-muted); font-size: 15px; pointer-events: none; }
.bio-msg:empty { display: none; }

/* topic panel */
.bio-crumbs { font-size: 12px; line-height: 1.7; color: var(--c-muted); margin: -2px 0 8px; flex: none; padding-bottom: 6px; border-bottom: var(--px) solid var(--c-line); }
.bio-crumbs button { background: none; border: none; padding: 0; color: var(--c-blue); cursor: pointer; font: inherit; }
.bio-crumbs button:hover { color: var(--c-gold); text-decoration: underline; }
.bio-crumbs .cur { color: var(--c-gold); }
.bio-crumbs .sep { margin: 0 4px; color: var(--c-muted); }
.bio-tbody { flex: 1; min-height: 0; overflow: auto; padding-right: 4px; }
.bio-ttitle { font-family: var(--font-hd); font-size: 18px; color: var(--c-gold); margin: 2px 0 2px; line-height: 1.25; }
.bio-latin { font-size: 13px; color: var(--c-muted); margin-bottom: 8px; }
.bio-text { font-size: 15px; line-height: 1.5; color: var(--c-soft); margin: 6px 0; }
.bio-facts { list-style: none; padding: 0; margin: 10px 0; }
.bio-facts li { position: relative; padding-left: 16px; font-size: 14px; line-height: 1.45; margin: 5px 0; }
.bio-facts li::before { content: ''; position: absolute; left: 2px; top: 7px; width: 6px; height: 6px; background: var(--c-green); }
.bio-sub { font-family: var(--font-hd); font-size: 12px; color: var(--c-soft); margin: 14px 0 6px; }
.bio-kids { display: flex; flex-direction: column; gap: 6px; }
.bio-kids .btn { text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 14px; }
.bio-kids .btn em { font-style: normal; font-size: 11px; color: var(--c-blue); }
.bio-kids .btn .cnt { color: var(--c-muted); font-size: 12px; }
.bio-actions { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 8px; }
.bio-closer { width: 100%; margin: 8px 0 4px; font-family: var(--font-hd); font-size: 14px; }
.bio-partnote { font-size: 13px; color: var(--c-soft); background: var(--c-panel-2); border: var(--px) solid var(--c-line); padding: 6px 8px; margin: 0 0 8px; }
.bio-partnote b { font-weight: 400; color: var(--c-gold); }
.bio-help { font-size: 12px; color: var(--c-muted); margin-top: 14px; line-height: 1.45; }

/* microscope */
.bio-micro { position: absolute; inset: 0; z-index: 6; background: rgba(5, 7, 14, .9); display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; padding: 12px; }
.bio-scope { position: relative; flex: none; }
.bio-scope-gl { position: absolute; inset: 0; clip-path: circle(calc(50% - 10px) at 50% 50%); background: #0b1a22; }
.bio-scope-gl canvas { display: block; image-rendering: pixelated; }
.bio-scope-bezel { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; pointer-events: none; }
.bio-scope-lines, .bio-scope-labels { position: absolute; left: 0; top: 0; pointer-events: none; }
.bio-scope-labels { inset: 0; overflow: hidden; }
.bio-mlabel { position: absolute; left: 0; top: 0; background: var(--c-panel); border: var(--px) solid var(--c-gold); color: var(--c-text);
  font-size: 12px; padding: 2px 6px 3px; white-space: nowrap; box-shadow: var(--px) var(--px) 0 var(--c-line-dark); }
.bio-scope-msg { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; flex-direction: column; text-align: center;
  color: var(--c-soft); font-size: 14px; gap: 10px; line-height: 2; padding: 20%; }
.bio-scope-msg.show { display: flex; }
.bio-scope-msg .btn { font-family: var(--font-body); }
.bio-scope-scale { position: absolute; right: 8%; bottom: 9%; background: var(--c-line-dark); color: var(--c-gold); border: var(--px) solid var(--c-line);
  font-size: 12px; padding: 3px 6px 4px; }
.bio-scope-scale::before { content: ''; display: block; height: 4px; width: 100%; min-width: 36px; background: var(--c-gold); margin-bottom: 3px;
  box-shadow: 0 0 0 var(--px) var(--c-line-dark); }
.bio-scope-scale:empty { display: none; }
.bio-scope-info { width: min(600px, 100%); padding: 8px 12px; flex: none; }
.bio-scope-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.bio-scope-title { color: var(--c-gold); font-size: 14px; }
.bio-scope-cap { font-size: 13px; line-height: 1.45; margin-top: 4px; }

/* narrow screens */
@media (max-width: 1100px) {
  .bio { grid-template-columns: 220px minmax(0, 1fr) 300px; gap: 12px; padding: 10px; }
}
@media (max-width: 900px) {
  .bio { grid-template-columns: 220px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) minmax(0, 42%); }
  .bio-topic { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .bio { display: flex; flex-direction: column; overflow: auto; gap: 12px; }
  .bio > .panel { flex: none; overflow: visible; }
  .bio-browser { max-height: 260px; overflow: hidden !important; }
  .bio-stage { flex: none; height: 62vh; min-height: 300px; }
  .bio-tbody { overflow: visible; }
  .bio-groups { grid-template-columns: 1fr 1fr 1fr; }
  .bio-stage { order: -1; height: 66vh; }
  .bio-toolbar { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
  .bio-toolbar > * { flex: none; white-space: nowrap; }
}
`;
