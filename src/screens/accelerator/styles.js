// Scoped styles for the accelerator screen (injected on mount, removed on unmount).
export const CSS = `
.acc { position: absolute; inset: 0; display: grid; grid-template-columns: 290px minmax(260px, 1fr) minmax(340px, 1.15fr);
  gap: 16px; padding: 14px; overflow: hidden; }
.acc > .panel { min-height: 0; overflow: auto; display: flex; flex-direction: column; }
.acc h3 { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.acc-reaction { font-family: var(--font-body); font-size: 14px; }
.acc-lbl { font-family: var(--font-hd); font-size: 12px; color: var(--c-soft); margin: 10px 0 6px;
  display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.acc-lbl .muted { font-size: 11px; }
.acc-tiles { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px; }
.acc-tiles .tile { padding: 0; font-family: var(--font-body); }
.acc-tiles .tile:disabled { cursor: not-allowed; opacity: .6; }
.acc-note { font-size: 12px; margin-top: 8px; }
.acc-math { margin-top: 12px; padding: 8px 10px; min-height: 40px; background: var(--c-panel-2);
  border: var(--px) solid var(--c-line); font-size: 16px; line-height: 1.4; }
.acc-math b { color: var(--c-gold); font-weight: 400; }
.acc-math .bad { color: var(--c-orange); }
.acc-iso { font-size: 13px; margin-top: 4px; }
.acc-energy { color: var(--c-gold); font-family: var(--font-body); font-size: 16px; }
.acc-slider { position: relative; height: 28px; }
.acc-slider input { position: relative; z-index: 1; width: 100%; margin: 6px 0; background: transparent; }
.acc-band { position: absolute; top: 2px; bottom: 2px; display: none; background: rgba(126, 224, 168, .18);
  border-left: var(--px) solid var(--c-green); border-right: var(--px) solid var(--c-green); }
.acc-steps { display: flex; gap: 6px; }
.acc-steps .btn { flex: 1; }
.acc-hint { font-size: 13px; color: var(--c-green); margin-top: 8px; line-height: 1.4; }
.acc-hint:empty { display: none; }
.acc-fire { margin-top: 14px; font-family: var(--font-hd); font-size: 20px; padding: 12px 12px 14px; }
.acc-fire:active { padding: 14px 12px 12px; }
.acc-small { font-size: 11px; margin-top: auto; padding-top: 12px; line-height: 1.4; }
.acc-stage { position: relative; flex: 1; min-height: 220px; overflow: hidden; background: var(--c-bg);
  border: var(--px) solid var(--c-line-dark); }
.acc-stage canvas { position: absolute; image-rendering: pixelated; }
.acc-charge { height: 12px; margin-top: 10px; border: var(--px) solid var(--c-line); background: var(--c-line-dark); }
.acc-charge > div { height: 100%; width: 0; background: var(--c-gold); }
.acc-ticks { min-height: 22px; margin-top: 8px; font-size: 14px; color: var(--c-muted); display: flex; gap: 8px; flex-wrap: wrap; }
.acc-ticks span { animation: acc-in .16s steps(2) both; }
.acc-ticks .lbl { font-family: var(--font-hd); font-size: 12px; color: var(--c-soft); }
.acc-ticks .final { color: var(--c-orange); }
.acc-ticks .final.ok { color: var(--c-green); }
.acc-result { margin-top: 8px; min-height: 96px; }
.acc-res { padding: 8px 10px; background: var(--c-panel-2); border: var(--px) solid var(--c-line);
  border-left-width: 8px; animation: acc-in .24s steps(3) both; }
.acc-res .t { font-family: var(--font-hd); font-size: 14px; }
.acc-res p { margin: 6px 0 0; font-size: 14px; line-height: 1.45; color: var(--c-soft); }
.acc-res p.muted { color: var(--c-muted); font-size: 13px; }
.acc-chain { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
.acc-chip { display: inline-flex; flex-direction: column; align-items: center; padding: 2px 6px 4px;
  background: var(--c-panel-3); border: var(--px) solid var(--c-line); animation: acc-in .2s steps(2) both; }
.acc-chip b { font-weight: 400; font-size: 15px; }
.acc-chip small { font-size: 11px; color: var(--c-muted); }
.acc-arrow, .acc-end { font-size: 13px; animation: acc-in .2s steps(2) both; }
.acc-arrow { color: var(--c-gold); }
.acc-end { color: var(--c-orange); }
.acc-tablehost { min-width: 0; }
.acc-fly { position: fixed; left: 0; top: 0; z-index: 45; pointer-events: none; border-color: var(--c-gold);
  box-shadow: 0 0 0 var(--px) var(--c-gold); }
.acc-fly b { color: var(--c-gold); }
@keyframes acc-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@media (max-width: 1100px) {
  .acc { grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; align-content: start; overflow: auto; }
  .acc > .panel { overflow: visible; min-height: auto; }
  .acc-stage { flex: none; height: 320px; }
}
`;
