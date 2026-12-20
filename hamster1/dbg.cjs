const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const here = __dirname, mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const pg = await br.newPage({ viewport: { width: 300, height: 500 } });
  pg.on('console', m => console.log('C', m.type(), m.text())); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('requestfailed', q => console.log('FAIL', q.url()));
  pg.on('response', q => { if (q.status() >= 400) console.log('HTTP', q.status(), q.url()); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${process.argv[2]}`);
  await new Promise(r => setTimeout(r, +process.argv[3] || 15000)); console.log('ready', await pg.evaluate('window.ready')); await br.close(); srv.close();
});
