// node thumb.mjs [scale] -> out/thumbnail.png (ảnh bìa 1080x1920)
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), sc = +(process.argv[2] || 1);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await br.newPage({ viewport: { width: Math.round(1080 * sc), height: Math.round(1920 * sc) } });
pg.on('pageerror', e => { console.error('PAGEERR', e.message); process.exit(3); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready===true', null, { timeout: 300000 });
await pg.evaluate(() => window.renderThumb()); await new Promise(r => setTimeout(r, 300));
await pg.screenshot({ path: path.join(here, 'out', sc === 1 ? 'thumbnail.png' : 'thumb_test.png') }); await br.close(); srv.close(); console.log('ok');
