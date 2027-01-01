// Frame-rate / draw-call measurement in software GL with a throttled CPU (a stand-in for a potato PC).
//   node tools/perf.mjs [scenario ...] [--throttle=4] [--quality=auto|low|high] [--seconds=6] [--shots=dir] [--root=dir]
// Serves the project itself on port 8201. Run one at a time: the numbers are very sensitive to load.
// Columns: fps = animation frames/s the page gets, renders = frames that actually drew something,
// draws = draw calls per rendered frame, busy = main-thread time used. Idle screens should show renders 0.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const ROOT = resolve(opt('root', fileURLToPath(new URL('..', import.meta.url))));
const THROTTLE = +opt('throttle', 4);
const QUALITY = opt('quality', '');
const SECONDS = +opt('seconds', 6);
const SHOTS = opt('shots', '');
const PORT = +opt('port', 8201);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});

const click = (text) => (p) => p.getByRole('button', { name: text, exact: true }).click();
// keeps the camera moving for the whole measurement, so render-on-demand cannot hide the real cost
const orbit = (button) => async (p, done) => {
  const box = await p.locator('#screen canvas').first().boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await p.mouse.move(cx, cy);
  await p.mouse.down({ button });
  for (let i = 0; !done(); i++) { await p.mouse.move(cx + Math.sin(i / 8) * 120, cy + Math.cos(i / 11) * 30); await p.waitForTimeout(30); }
  await p.mouse.up({ button });
};

export const SCENARIOS = {
  elements: { route: 'chem/elements' },
  'bio-human': { route: 'bio/explorer', params: { organism: 'human' } },
  'bio-orbit': { route: 'bio/explorer', params: { organism: 'human' }, during: orbit('left') },
  'bio-skeleton': { route: 'bio/explorer', params: { organism: 'human', topic: 'skeleton' } },
  'refinery-idle': { route: 'chem/refinery', params: { symbol: 'Fe' } },
  'refinery-run': { route: 'chem/refinery', params: { symbol: 'Fe' }, setup: click('Auto-refine'), wait: 3000 },
  'sandbox-idle': { route: 'chem/sandbox', wait: 9000 },
  'sandbox-orbit': { route: 'chem/sandbox', wait: 9000, during: orbit('right') },
  volcano: { route: 'chem/sandbox', setup: click('Volcano demo'), wait: 5000, extra: (p) => p.locator('.sbx-stats').textContent() },
  accelerator: { route: 'chem/accelerator' },
  structures: { route: 'physics/structures', setup: async (p) => { await click('Examples ▾')(p); await click('Lattice tower')(p); await click('Run test')(p); }, wait: 2000 },
};

const names = args.filter((a) => !a.startsWith('--'));
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const name of names.length ? names : Object.keys(SCENARIOS)) {
    const sc = SCENARIOS[name];
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript((q) => {
      if (q) localStorage.setItem('elementa.quality', q);
      window.__draws = 0;
      for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
        for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
          const o = P[k];
          if (o) P[k] = function (...a) { window.__draws++; return o.apply(this, a); };
        }
      }
    }, QUALITY);
    await page.goto(`http://localhost:${PORT}/#hub`);
    await page.waitForTimeout(700);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    try {
      await page.evaluate(([r, q]) => window.elementa.go(r, q), [sc.route, sc.params || {}]);
      await page.waitForTimeout(1500);
      if (sc.setup) await sc.setup(page);
      await page.waitForTimeout(sc.wait ?? 3500);
      let finished = false;
      const during = sc.during?.(page, () => finished);
      const taskTime = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
      const busy0 = await taskTime();
      const f = await page.evaluate((ms) => new Promise((res) => {
        let frames = 0, renders = 0, draws = 0;
        const times = [];
        const start = performance.now();
        let last = start;
        window.__draws = 0;
        requestAnimationFrame(function tick() {
          const now = performance.now();
          frames++; times.push(now - last); last = now;
          if (window.__draws) { renders++; draws += window.__draws; window.__draws = 0; }
          if (now - start < ms) requestAnimationFrame(tick);
          else {
            times.sort((a, b) => a - b);
            const s = (now - start) / 1000;
            res({ fps: frames / s, rps: renders / s, draws: renders ? draws / renders : 0, p95: times[Math.floor(times.length * 0.95)], canvas: [...document.querySelectorAll('#screen canvas')].map((c) => `${c.width}x${c.height}`).join(' ') });
          }
        });
      }), SECONDS * 1000);
      const busy = ((await taskTime()) - busy0) / SECONDS;
      finished = true;
      await during;
      const extra = sc.extra ? await sc.extra(page) : '';
      console.log(`${name.padEnd(14)} x${THROTTLE} ${(QUALITY || 'auto').padEnd(4)} fps ${f.fps.toFixed(1).padStart(5)}  renders ${f.rps.toFixed(1).padStart(5)}  p95 ${f.p95.toFixed(0).padStart(4)}ms  draws ${f.draws.toFixed(0).padStart(4)}  busy ${(busy * 100).toFixed(0).padStart(3)}%  ${f.canvas}  ${extra}`);
      if (SHOTS) { await mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
    } catch (e) { console.log(name, 'FAILED', e.message.split('\n')[0]); }
    if (errors.length) console.log(`  errors in ${name}:`, [...new Set(errors)].slice(0, 5));
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
