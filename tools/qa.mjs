import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';

const [ROOT, PORT, LABEL, OUTDIR] = process.argv.slice(2);
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.gz': 'application/gzip',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.svg': 'image/svg+xml'
};
const missing = [];
const server = http.createServer((q, s) => {
  const urlPath = decodeURIComponent(q.url.split('?')[0]);
  let p = path.join(ROOT, urlPath);
  if (urlPath.endsWith('/')) p = path.join(p, 'index.html');
  fs.readFile(p, (e, d) => {
    if (e) { missing.push(urlPath); s.writeHead(404); s.end('missing'); return; }
    s.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    s.end(d);
  });
}).listen(+PORT);

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
});
const out = { label: LABEL, root: ROOT };
try {
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2.63,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; A001T) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  const page = await ctx.newPage();
  const errs = [];
  const bad = [];
  page.on('pageerror', e => errs.push(String(e && (e.stack || e.message) || e).slice(0, 400)));
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => bad.push('FAIL ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:' + PORT + '/game.html?glen=1&nosw=1', { waitUntil: 'commit', timeout: 600000 });
  await page.waitForFunction(() => typeof screen !== 'undefined' && screen === 'title', null, { timeout: 600000, polling: 500 });
  out.titleMs = Date.now() - t0;
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(OUTDIR, LABEL + '-title.png'), timeout: 120000 });
  const tc = Date.now();
  await page.evaluate(() => {
    try { document.getElementById('worldName').value = 'Gate'; } catch (_) {}
    try { newMode = 'survival'; } catch (_) {}
    try { if (window.__v1308) __v1308.want = 1; } catch (_) {}
    createWorld();
  });
  await page.waitForFunction(() => started && screen !== 'loading', null, { timeout: 600000, polling: 250 });
  out.worldMs = Date.now() - tc;
  out.spawnMs = Date.now() - t0;
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(OUTDIR, LABEL + '-world.png'), timeout: 120000 });

  async function sample(secs, walk) {
    return page.evaluate(async ({ secs, walk }) => {
      const fr = [];
      let last = performance.now();
      const t0 = last;
      await new Promise(res => {
        const step = () => {
          const t = performance.now();
          const dt = t - last;
          last = t;
          fr.push(dt);
          if (walk) {
            try {
              paused = false;
              P.yaw += 0.0008 * Math.min(dt, 200);
              P.x += -Math.sin(P.yaw) * 4.3 * Math.min(dt, 200) / 1000;
              P.z += -Math.cos(P.yaw) * 4.3 * Math.min(dt, 200) / 1000;
            } catch (_) {}
          }
          if (t - t0 > secs * 1000) res();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      const s = fr.slice(1).sort((a, b) => a - b);
      const pct = p => s[Math.min(s.length - 1, Math.floor(s.length * p))];
      return {
        frames: s.length,
        fps: +(s.length / secs).toFixed(1),
        p50: +pct(0.5).toFixed(1),
        p95: +pct(0.95).toFixed(1),
        ftMax: Math.round(s[s.length - 1] || 0),
        h100: s.filter(x => x > 100).length,
        h200: s.filter(x => x > 200).length
      };
    }, { secs, walk });
  }
  out.standing = await sample(8, false);
  out.running = await sample(12, true);
  await page.screenshot({ path: path.join(OUTDIR, LABEL + '-run.png'), timeout: 120000 });
  out.state = await page.evaluate(() => ({
    ver: typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : null,
    started: typeof started !== 'undefined' ? started : null,
    screen: typeof screen !== 'undefined' ? screen : null,
    governor: !!window.__perfGovernor394 || !!document.getElementById('glx-perf-governor-394'),
    compass: !!document.getElementById('glx-compass-ui-336') || !!window.__compassUi336,
    gl2: window.__glencraft2 || null,
    canvas: (() => { const c = document.querySelector('canvas'); return c ? { w: c.width, h: c.height } : null; })()
  }));
  out.errs = errs;
  out.bad = [...new Set(bad)];
  out.missing = [...new Set(missing)];
} catch (e) {
  out.fail = String(e && (e.stack || e.message) || e).slice(0, 800);
  out.errs = out.errs || [];
  out.bad = [...new Set(out.bad || [])];
  out.missing = [...new Set(missing)];
}
fs.writeFileSync(path.join(OUTDIR, LABEL + '.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
server.close();
process.exit(0);
