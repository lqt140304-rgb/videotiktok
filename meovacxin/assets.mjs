// node assets.mjs  -> out/avatar.png (1080x1080), out/anh_nen.png (1080x1920, phòng không mèo), out/anh_bia.png (1080x1920, mèo + tiêu đề)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
async function shot(name, w, h, fn) {
  const pg = await br.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => console.error('ERR', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready===true', null, { timeout: 120000 });
  await pg.evaluate(`(async()=>{${fn}})()`); await pg.screenshot({ path: path.join(here, 'out', name) }); await pg.close(); console.log(name);
}
const common = `
  for (const [n, u] of [['Baloo2X', 'fonts/Baloo2-ExtraBold.ttf']]) { const f = new FontFace(n, "url(" + u + ")"); await f.load(); document.fonts.add(f); }
  window.renderAt(1.2); const X = window.__x; const {camera, renderer, kitten, world} = X;
  document.getElementById('cap').style.opacity = 0; document.getElementById('chip').style.opacity = 0;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false);
  X.setShield(0, 0); kitten.root.visible = true;`;
// avatar: cận mặt mèo, nền phòng mờ
await shot('avatar.png', 1080, 1080, `${common}
  kitten.animate(1.2, { sit: 1, x: 0, z: 1.6, look: [0, 0, .08], eye: 1.1, mouth: false, wag: 2 });
  camera.fov = 14; camera.updateProjectionMatrix(); camera.position.set(0, 2.3, 15.5); camera.lookAt(0, 1.95, 1.6);
  renderer.render(X.scene, camera);`);
// ảnh nền: phòng khách trống, không mèo, không chữ
await shot('anh_nen.png', 1080, 1920, `${common}
  kitten.root.visible = false; camera.fov = 38; camera.updateProjectionMatrix(); camera.position.set(0.6, 3.4, 14); camera.lookAt(0.2, 2.6, 0);
  renderer.render(X.scene, camera);`);
// ảnh bìa: mèo ngồi giữa phòng + khiên + tiêu đề
await shot('anh_bia.png', 1080, 1920, `${common}
  kitten.animate(1.2, { sit: 1, x: 0, z: .6, y: .3, look: [0, -.05, .1], eye: 1.1, wag: 2 }); world.nest.visible = true;
  X.setShield(.7, 1.2);
  camera.fov = 38; camera.updateProjectionMatrix(); camera.position.set(0, 3.2, 12); camera.lookAt(0, 2.2, 0.3); renderer.render(X.scene, camera);
  const e = document.getElementById('end'); e.innerHTML = 'Vì sao mèo con<br><span style="color:#FFD23F">phải tiêm vắc xin</span><br>từ 2 tháng tuổi?'; e.style.opacity = 1; e.style.top = '7vh'; e.style.fontSize = '10.5vw'; e.style.fontFamily = 'Baloo2X'; e.style.lineHeight = '1.0'; e.style.webkitTextStroke = '1.1vw #2F4F68'; e.style.color = '#fff'; e.style.textShadow = '0 1.2vw 0 #2F4F68';`);
await br.close(); srv.close();
