// node yt.mjs -> out/youtube_avatar.png (1000x1000), out/youtube_banner.png (2560x1440). Dựng riêng, không lấy từ video.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
const SETUP = `
  window.renderAt(1.2); const X = window.__x; const { camera, renderer, scene, kitten, mama, world, locs, key, hemi } = X;
  const { THREE } = await import('./common.js');
  for (const [n, u] of [['Baloo2X', 'fonts/Baloo2-ExtraBold.ttf'], ['BVP', 'fonts/BeVietnamPro-Bold.ttf']]) { const f = new FontFace(n, "url(" + u + ")"); await f.load(); document.fonts.add(f); }
  for (const k in locs) locs[k].group.visible = false; world.decor.visible = world.rug.visible = world.nest.visible = world.box.visible = false;
  for (const m of [kitten, mama]) m.root.visible = false;
  document.getElementById('cap').style.opacity = 0; document.getElementById('chip').style.opacity = 0; X.setShield(0, 0);
  camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight, false);
  scene.fog.far = 500; key.color.set(0xFFF1D8); key.intensity = 3.2; hemi.intensity = 1.25; hemi.color.set(0xFFFFFF); hemi.groundColor.set(0xFFD9C4);
  const mk = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  const std = (c, r = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const shadow = (x, z, s) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(60,40,30,.45)'); gr.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const m = mk(new THREE.PlaneGeometry(s, s * .55), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), x, .02, z); m.rotation.x = -Math.PI / 2; };
  const cross = (x, y, z, s, col) => { const g = new THREE.Group(); const m = std(col, .35); const a = mk(new THREE.BoxGeometry(.5 * s, .16 * s, .12 * s), m, 0, 0, 0), b = mk(new THREE.BoxGeometry(.16 * s, .5 * s, .12 * s), m, 0, 0, 0); scene.remove(a, b); g.add(a, b); g.position.set(x, y, z); g.rotation.z = .2; scene.add(g); return g; };
  const heart = (x, y, z, s, col) => { const sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.bezierCurveTo(-.9, .1, -.5, .8, 0, .35); sh.bezierCurveTo(.5, .8, .9, .1, 0, -.5); const m = mk(new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4 }), std(col, .35), x, y, z); m.scale.setScalar(s); m.rotation.z = .15; return m; };
  const bgTex = (draw) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * innerHeight / innerWidth); const g = c.getContext('2d'); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
`;
async function shot(name, w, h, body) {
  const pg = await br.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => console.error('ERR', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready===true', null, { timeout: 120000 });
  await pg.evaluate(`(async()=>{${SETUP}${body}})()`); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(here, 'out', name) }); await pg.close(); console.log(name);
}
// ---------- AVATAR: mèo vẫy tay trên nền xanh mint tròn, huy hiệu chữ thập y tế + tim ----------
await shot('youtube_avatar.png', 1000, 1000, `
  scene.background = bgTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .45, 20, w / 2, h / 2, w * .75); gr.addColorStop(0, '#CFF3E8'); gr.addColorStop(1, '#7ED3BD'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; for (const [x, y, r] of [[.15, .2, .12], [.88, .3, .09], [.8, .85, .14], [.1, .8, .08]]) { g.beginPath(); g.arc(x * w, y * h, r * w, 0, 7); g.fill(); } });
  kitten.root.visible = true; kitten.animate(1.2, { sit: 1, x: 0, z: 0, paw: 1, wave: .9, look: [0, .05, .1], eye: 1.15, mouth: true, wag: 3, tailAmp: .6, tailUp: .7 });
  shadow(0, 0, 3.6);
  const badge = mk(new THREE.CylinderGeometry(.5, .5, .12, 32), std(0xE5675A, .4), 1.25, 2.85, .5); badge.rotation.x = Math.PI / 2; cross(1.25, 2.85, .62, .9, 0xFFFFFF);
  heart(-1.35, 2.75, .6, .55, 0xFF7A99); heart(-1.0, 2.1, 1.0, .3, 0xFFB3C6);
  camera.fov = 23; camera.updateProjectionMatrix(); camera.position.set(0, 1.9, 12); camera.lookAt(0, 1.6, 0); renderer.render(scene, camera);`);
// ---------- BANNER 2560x1440: mèo mẹ + mèo con + chữ trong vùng an toàn ----------
await shot('youtube_banner.png', 2560, 1440, `
  scene.background = bgTex((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#CFF3E8'); gr.addColorStop(.55, '#FFF1DC'); gr.addColorStop(1, '#FFD3C0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, y, r] of [[.08, .2, .13], [.3, .85, .1], [.62, .15, .08], [.92, .75, .16], [.97, .12, .07]]) { g.beginPath(); g.arc(x * w, y * h, r * h, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(229,103,90,.18)'; for (const [x, y] of [[.12, .75], [.45, .12], [.7, .88], [.88, .3], [.05, .4], [.55, .8]]) { const X0 = x * w, Y0 = y * h; g.beginPath(); g.arc(X0, Y0, 34, 0, 7); g.fill(); for (const [dx, dy] of [[-48, -44], [-16, -66], [16, -66], [48, -44]]) { g.beginPath(); g.arc(X0 + dx, Y0 + dy, 15, 0, 7); g.fill(); } }
    const sx = w * (1370 / 2560), tx = (t, y, size, col, fam) => { g.fillStyle = col; g.font = (fam == 'B' ? '400 ' : '700 ') + size + 'px ' + (fam == 'B' ? 'Baloo2X' : 'BVP'); g.textAlign = 'left'; g.fillText(t, sx, y); };
    tx('Bé Cam', h * .475, h * .13, '#2F4F68', 'B'); tx('Mèo con khỏe mạnh', h * .545, h * .044, '#E5675A'); tx('Tiêm phòng · Chăm sóc · Yêu thương', h * .605, h * .026, '#6b8a99');
  });
  mama.root.visible = true; mama.animate(1.2, { sit: 1, x: -1.8, z: -.3, h: -.15, look: [.1, 0, -.05], eye: .6, wag: 1.2, tailAmp: .3 });
  kitten.root.visible = true; kitten.animate(1.2, { sit: 1, x: -4.2, z: .6, h: .35, look: [-.1, .1, .1], eye: 1.15, mouth: true, wag: 3, paw: 1, wave: .8, tailUp: .7 });
  shadow(-1.8, -.3, 4.4); shadow(-4.2, .6, 3.2);
  cross(-3.1, 4.6, .3, 1.2, 0xE5675A); heart(-5.3, 3.9, .6, .55, 0xFF7A99); heart(-.2, 2.5, .5, .4, 0xFFB3C6);
  camera.fov = 20; camera.updateProjectionMatrix(); camera.position.set(0, 1.25, 30); camera.lookAt(0, 1.25, 0); renderer.render(scene, camera);`);

// ---------- THUMBNAIL YouTube 1280x720 ----------
await shot('youtube_thumbnail.png', 1280, 720, `
  scene.background = bgTex((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#BFEFE0'); gr.addColorStop(1, '#FFE2CC'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, y, r] of [[.08, .2, .22], [.55, .95, .2], [.95, .1, .18]]) { g.beginPath(); g.arc(x * w, y * h, r * h, 0, 7); g.fill(); }
    const pill = (t, x, y, size, bg, fg, fam = 'BVP') => { g.font = '700 ' + size + 'px ' + fam; const tw = g.measureText(t).width, ph = size * .5, pw = size * .8; g.fillStyle = bg; g.beginPath(); g.roundRect(x, y - size * .95, tw + pw, size * 1.55, size); g.fill(); g.fillStyle = fg; g.textAlign = 'left'; g.fillText(t, x + pw / 2, y + size * .05); return tw + pw; };
    const big = (t, x, y, size, fill) => { g.font = '400 ' + size + 'px Baloo2X'; g.textAlign = 'left'; g.lineJoin = 'round'; g.fillStyle = '#2F4F68'; for (let d = 1; d <= size * .06; d++) g.fillText(t, x + d, y + d); g.lineWidth = size * .09; g.strokeStyle = '#2F4F68'; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
    const X0 = w * .55;
    pill('CHỦ NUÔI CẦN BIẾT', X0, h * .16, h * .047, '#E5675A', '#FFFFFF');
    big('Mèo 2 tháng', X0, h * .45, h * .125, '#FFFFFF');
    big('phải tiêm!', X0, h * .7, h * .16, '#FFD23F');
    pill('Vắc xin 4 bệnh', X0, h * .88, h * .045, '#2F4F68', '#FFFFFF');
  });
  kitten.root.visible = true; kitten.animate(1.2, { sit: 1, x: -2.35, z: .5, h: .25, paw: 1, wave: .9, look: [.05, .05, .1], eye: 1.15, mouth: true, wag: 3, tailUp: .7 });
  X.setShield(.65, 1.2); X.scene.children.forEach(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.material.isShaderMaterial) o.position.set(-2.35, 1.4, .55); });
  shadow(-2.35, .5, 3.6);
  const bd = mk(new THREE.CylinderGeometry(.5, .5, .12, 32), std(0xE5675A, .4), -4.1, 3.0, .5); bd.rotation.x = Math.PI / 2; cross(-4.1, 3.0, .62, .9, 0xFFFFFF); heart(-4.2, 1.3, .6, .5, 0xFF7A99);
  camera.fov = 26; camera.updateProjectionMatrix(); camera.position.set(0, 1.9, 13); camera.lookAt(-.6, 1.6, 0); renderer.render(scene, camera);`);
await br.close(); srv.close();
