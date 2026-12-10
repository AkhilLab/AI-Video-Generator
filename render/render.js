// Usage: node render/render.js <timeline.json> <out.mp4> [--fps 30] [--stills dir]
// Renders the 3D timeline frame-by-frame in headless Chromium (software WebGL) and pipes JPEG frames into FFmpeg.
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
const tlPath = args[0], outPath = args[1];
const opt = (k, d) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : d; };
const fps = Number(opt('--fps', 30));
const stillsDir = opt('--stills', null);
const OUT_W = 1080, OUT_H = 1920;
if (!tlPath || !outPath) { console.error('usage: render.js timeline.json out.mp4 [--fps N] [--stills dir]'); process.exit(1); }

const timeline = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto(`http://localhost:${port}/render/web/index.html`);
await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
await page.evaluate((tl) => window.setup(tl), timeline);

const total = timeline.shots.at(-1).start + timeline.shots.at(-1).dur;
const frames = Math.round(total * fps);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-vf', `scale=${OUT_W}:${OUT_H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(fps), outPath],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((r) => ff.on('close', r));
if (stillsDir) fs.mkdirSync(stillsDir, { recursive: true });
const stillAt = new Set(timeline.shots.map((s) => Math.round((s.start + s.dur * 0.6) * fps)));
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  await page.evaluate((t) => window.renderFrame(t), f / fps);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (stillsDir && stillAt.has(f)) fs.writeFileSync(path.join(stillsDir, `f${String(f).padStart(5, '0')}.jpg`), buf);
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 60 === 0) console.error(`frame ${f}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end(); await done;
await browser.close(); server.close();
console.error(`rendered ${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${outPath}`);
