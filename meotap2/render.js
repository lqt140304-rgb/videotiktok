// node render.js stills 0.5 10 20   -> frames/still_*.png
// node render.js video [--scale 0.5] [--fps 30] -> frames/f_%05d.png then ffmpeg (finish.js)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), mode = args[0];
const scale = +(args[args.indexOf('--scale') + 1] || 0.5) || 0.5, fps = 30;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const part = args.includes('--part') ? args[args.indexOf('--part') + 1].split('/').map(Number) : [0, 1];
const pg = await br.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', e => console.error('PAGEERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
const PAGE = args.includes('--page') ? args[args.indexOf('--page') + 1] : 'index.html';
await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`); await pg.waitForFunction('window.ready===true', null, { timeout: 120000 });
fs.mkdirSync(path.join(here, 'frames'), { recursive: true });
if (mode === 'stills') {
  for (const t of args.slice(1).filter((x, i, A) => !x.startsWith('--') && !(A[i - 1] || '').startsWith('--') && !isNaN(+x))) { await pg.evaluate(t => window.renderAt(t), +t); await pg.screenshot({ path: path.join(here, 'frames', `still_${(+t).toFixed(1)}.png`) }); console.log('still', t); }
} else if (mode === 'video') {
  const total = await pg.evaluate('window.TOTAL'), n = Math.ceil(total * fps), [pi, pn] = part, a = Math.floor(n * pi / pn), b = Math.floor(n * (pi + 1) / pn);
  console.log('frames', a, b, 'of', n);
  for (let i = a; i < b; i++) { const f = path.join(here, 'frames', `f_${String(i).padStart(5, '0')}.png`); if (fs.existsSync(f)) continue; await pg.evaluate(t => window.renderAt(t), i / fps); await pg.screenshot({ path: f }); if (i % 60 === 0) console.log(i); }
}
await br.close(); srv.close();
