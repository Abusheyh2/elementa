// Sandbox-only CSS, injected while the screen is mounted. Builds on .panel / .btn / .tile from styles.css.
export const CSS = `
.sbx { position: absolute; inset: 0; overflow: hidden; user-select: none; }
.sbx-canvas { position: absolute; inset: 0; }
.sbx-canvas canvas { width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.sbx .panel .title { font-size: 12px; margin: 6px 0 2px; }
.sbx-tools { position: absolute; left: 12px; top: 12px; width: 172px; padding: 8px 10px 10px;
  display: flex; flex-direction: column; gap: 6px; }
.sbx-tools .title:first-child { margin-top: 0; }
.sbx-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.sbx-row { display: flex; gap: 4px; }
.sbx-row .btn, .sbx-grid2 .btn { flex: 1; min-width: 0; }
.sbx-speed .btn { padding-left: 2px; padding-right: 2px; }
.sbx-tools > .btn { width: 100%; }
.sbx-info { position: absolute; right: 12px; top: 12px; width: 236px; padding: 8px 12px; font-size: 14px; }
.sbx-hover { display: flex; align-items: center; gap: 8px; min-height: 18px; }
.sbx-hname { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sbx-sw { flex: none; width: 14px; height: 14px; border: 2px solid var(--c-line-dark); }
.sbx-htemp { color: var(--c-gold); font-size: 18px; margin: 2px 0 2px 22px; min-height: 20px; }
.sbx-stats { color: var(--c-muted); font-size: 11px; }
.sbx-legend { position: absolute; right: 12px; top: 118px; width: 236px; padding: 8px 12px; }
.sbx-ramp { height: 12px; border: 2px solid var(--c-line-dark); image-rendering: pixelated; }
.sbx-ramp-lbl { display: flex; justify-content: space-between; font-size: 11px; color: var(--c-muted); margin-top: 4px; }
.sbx-help { position: absolute; left: 196px; right: 260px; top: 12px; font-size: 12px; color: var(--c-muted);
  text-shadow: 2px 2px 0 var(--c-line-dark); pointer-events: none; text-align: center; }
.sbx-hotbar { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%);
  width: min(900px, calc(100% - 24px)); padding: 8px 10px; }
.sbx-tabs { display: flex; gap: 6px; align-items: center; margin-bottom: 8px; }
.sbx-sel { margin-left: auto; font-size: 13px; color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sbx-tiles { display: flex; flex-wrap: wrap; gap: 8px; max-height: 124px; overflow-y: auto; padding: 4px; }
.sbx-tile { width: 66px; }
.sbx-tile i { display: block; width: 20px; height: 14px; border: 2px solid var(--c-line-dark); margin-bottom: 5px; }
.sbx-tile span { font-size: 10px; max-width: 62px; white-space: nowrap; overflow: hidden; }
.sbx-el b { margin-top: 3px; }
.sbx-hint { font-size: 12px; color: var(--c-muted); margin-top: 6px; }
.sbx-tiles::-webkit-scrollbar { width: 8px; }
.sbx-tiles::-webkit-scrollbar-thumb { background: var(--c-line); }
@media (max-width: 900px) { .sbx-help { display: none; } }
/* phones: the world fills the screen, with one scrolling row of controls at each edge */
@media (max-width: 760px) {
  .sbx-tools { left: 6px; right: 6px; top: 6px; width: auto; flex-direction: row; gap: 4px; padding: 4px; overflow-x: auto; scrollbar-width: none; }
  .sbx-tools .title { display: none; }
  .sbx-grid2, .sbx-row { display: contents; }
  .sbx-tools .btn, .sbx-tools > .btn, .sbx-row .btn, .sbx-grid2 .btn { flex: none; width: auto; min-width: 40px; white-space: nowrap; padding-left: 8px; padding-right: 8px; order: 3; }
  .sbx-tools [data-tool], .sbx-tools [data-act="volcano"] { order: 1; }
  .sbx-tools [data-act="pause"], .sbx-tools [data-act="clear"] { order: 2; }
  .sbx-tools [data-act="reset"] { order: 4; }
  .sbx-tools [data-brush="1"]::before { content: 'Brush '; }
  .sbx-tools [data-view]::after { content: ' view'; }
  .sbx-info { right: 6px; top: 66px; width: auto; max-width: 70%; padding: 4px 8px; font-size: 13px; pointer-events: none; }
  .sbx-stats { display: none; }
  .sbx-htemp { font-size: 15px; margin: 0 0 0 22px; min-height: 0; }
  .sbx-legend { display: none; }
  .sbx-hotbar { bottom: 6px; width: calc(100% - 12px); padding: 4px; }
  .sbx-tabs { margin-bottom: 4px; gap: 4px; }
  .sbx-sel { min-width: 0; font-size: 12px; }
  .sbx-tiles { flex-wrap: nowrap; overflow-x: auto; max-height: none; gap: 6px; padding: 2px; scrollbar-width: none; }
  .sbx-tiles .tile { flex: none; }
  .sbx-tile { width: 58px; height: 46px; }
  .sbx-tile i { margin-bottom: 3px; }
  .sbx-hint { display: none; }
}
`;
