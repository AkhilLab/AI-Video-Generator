// Usage: node render/lecture_render.js <timeline.json> <out.mp4> [--fps 24] [--from S] [--to S] [--stills-at t1,t2,..] [--stills-dir dir]
// Renders a 1280x720 lecture timeline in headless Chromium and pipes JPEG frames to FFmpeg.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : d; };
const tlPath = args[0], outPath = args[1];
const fps = Number(opt('--fps', 24));
const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
const from = Number(opt('--from', 0)), to = Number(opt('--to', tl.total));
const stillsAt = (opt('--stills-at', '') || '').split(',').filter(Boolean).map(Number);
const stillsDir = opt('--stills-dir', null);

const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto(`http://localhost:${port}/render/lecture/index.html`);
await page.waitForFunction('window.setup !== undefined', null, { timeout: 60000 });
await page.evaluate((t) => window.setup(t), tl);
if (stillsDir) fs.mkdirSync(stillsDir, { recursive: true });
const shot = async (t) => { await page.evaluate((x) => window.renderFrame(x), t); return page.screenshot({ type: 'jpeg', quality: 88 }); };

if (stillsAt.length) {
  for (const t of stillsAt) fs.writeFileSync(path.join(stillsDir, `t${String(Math.round(t * 10)).padStart(6, '0')}.jpg`), await shot(t));
} else {
  const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', String(fps), outPath], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((r) => ff.on('close', r));
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const buf = await shot(f / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 240 === 0) console.error(`frame ${f - f0}/${f1 - f0}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await done;
  console.error(`chunk ${from}-${to}s done in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${outPath}`);
}
await browser.close(); server.close();
