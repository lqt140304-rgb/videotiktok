// node render.js stills PAGE t1 t2 ... [--scale 0.5] [--q key=val] -> out/still_<t>.png
// node render.js video [--scale 1] [--fps 30] [--part i/n] -> frames/f_%05d.png
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'); import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), mode = args[0], opt = k => args.includes(k) ? args[args.indexOf(k) + 1] : null;
const scale = +(opt('--scale') || .5), fps = +(opt('--fps') || 30);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const W = Math.round(1080 * scale), Hh = Math.round(1920 * scale);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const pg = await br.newPage({ viewport: { width: W, height: Hh } });
pg.on('pageerror', e => { console.error('PAGEERR', e.message); process.exit(3); }); pg.on('console', m => { if (m.type() === 'error' || m.text().startsWith('LOG')) console.error('CONSOLE', m.text()); });
const PAGE = opt('--page') || 'index.html', Q = opt('--q') || '';
await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}?${Q}`); await pg.waitForFunction('window.ready===true', null, { timeout: 300000 });
const outDir = path.join(here, mode === 'video' ? (opt('--dir') || 'frames') : 'out'); fs.mkdirSync(outDir, { recursive: true });
if (mode === 'stills') {
  const tag = opt('--tag') || 'still';
  for (const t of args.slice(1).filter((x, i, a) => !x.startsWith('--') && !(a[i - 1] || '').startsWith('--') && !isNaN(+x))) { const t0 = Date.now(); await pg.evaluate(t => window.renderAt(t), +t); await pg.screenshot({ path: path.join(outDir, `${tag}_${(+t).toFixed(2)}.png`) }); console.log('still', t, Date.now() - t0, 'ms'); }
} else if (mode === 'video') {
  const total = await pg.evaluate('window.TOTAL'), n = Math.ceil(total * fps), [pi, pn] = (opt('--part') || '0/1').split('/').map(Number);
  const from = +(opt('--from') || 0), to = opt('--to') ? +opt('--to') : n;
  console.log('frames', n);
  for (let i = from + pi; i < to; i += pn) { const f = path.join(outDir, `f_${String(i).padStart(5, '0')}.png`); if (fs.existsSync(f)) continue; await pg.evaluate(t => window.renderAt(t), i / fps); await pg.screenshot({ path: f + '.tmp.png' }); fs.renameSync(f + '.tmp.png', f); if (i % 50 < pn) console.log(i, new Date().toISOString().slice(11, 19)); }
}
await br.close(); srv.close();
