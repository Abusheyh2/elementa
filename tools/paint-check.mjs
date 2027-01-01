// Do gpu.js and paint.js draw the same picture? Compares both in every view, in a browser with an imitated graphics card.
//   node tools/paint-check.mjs          (needs Playwright)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright'), root = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
await page.route('http://elementa.test/**', (r) => { const p = new URL(r.request().url()).pathname; return p === '/' ? r.fulfill({ contentType: 'text/html', body: '' }) : r.fulfill({ path: root + p }); });
await page.goto('http://elementa.test/');
const worst = await page.evaluate(async () => {
  const from = (f) => import(`/src/screens/sandbox/${f}.js`), { ELEMENTS } = await import('/data/elements.js');
  const [{ buildMaterials }, { createSim, loadEngine, W, H }, { createPainter }, { createGpu }, { buildScene }] = await Promise.all(['materials', 'sim', 'paint', 'gpu', 'scenes'].map(from));
  await loadEngine(); const M = buildMaterials(ELEMENTS), out = {};
  for (const scene of ['volcano', 'circuit', 'garden', 'every material']) {
    const sim = createSim(M, { seed: 5 }); buildScene(sim, M, scene);
    if (scene === 'every material') M.defs.filter(Boolean).forEach((d, i) => sim.brush('place', 12 + (i % 24) * 16, 14 + ((i / 24) | 0) * 24, 4, { mat: d.id, temp: i % 3 ? undefined : 1100 + i * 9 }));
    for (let i = 0; i < 60; i++) sim.step();
    const picture = sim.picture, canvas = new OffscreenCanvas(W, H), draw = createGpu(canvas, M, sim, { anyway: true }), paint = createPainter(M, sim), gl = canvas.getContext('webgl2'), a = new Uint8Array(W * H * 4), b = new Uint32Array(W * H);
    for (const view of ['normal', 'heat', 'air']) {
      picture(view, 1); sim.picture = () => {};      // both painters get the same frame
      draw(view, false, 1); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); paint(view, b, null, 1);
      const c = new Uint8Array(b.buffer); let most = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) most = Math.max(most, Math.abs(a[(H - 1 - y) * W * 4 + x] - c[y * W * 4 + x]));      // WebGL counts rows from below
      out[`${scene}, ${view}`] = most;
    }
  }
  return out;
});
await browser.close();
console.log(worst);
if (Object.values(worst).some((d) => d > 3)) { console.error('FAIL: colors differ by more than 3 of 255'); process.exitCode = 1; }
