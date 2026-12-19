// Các bối cảnh phụ: phòng khám thú y, ngoài đường, hành lang gạch hoa, nền "kính hiển vi"
import { THREE, lerp, clamp, hash, V, soft, canvasTex, noiseTex } from './common.js';

const rnd = (() => { let s = 12345; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ---------- textures (procedural, có bump để nhìn như thật) ----------
function grain(g, w, h, n, a = .06, col = '0,0,0') { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }

// gạch bông hoa (như video mẫu)
function encaustic(base = '#F4EBCB', c1 = '#E9C75A', c2 = '#8CC6BF') {
  const S = 256;
  const color = canvasTex(S * 2, S * 2, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = i * S + S / 2, cy = j * S + S / 2, alt = (i + j) % 2;
      g.save(); g.translate(cx, cy);
      g.fillStyle = alt ? c1 : c2;
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, 50, 22, 44, 0, 0, 7); g.fill(); }
      g.fillStyle = alt ? c2 : c1; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
      g.strokeStyle = alt ? c2 : c1; g.lineWidth = 4; g.strokeRect(-S / 2 + 18, -S / 2 + 18, S - 36, S - 36);
      g.restore();
    }
    g.strokeStyle = 'rgba(120,100,70,.5)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * S, 0); g.lineTo(i * S, h); g.stroke(); g.beginPath(); g.moveTo(0, i * S); g.lineTo(w, i * S); g.stroke(); }
    grain(g, w, h, 2500, .12, '90,70,40');
  });
  const bump = canvasTex(S * 2, S * 2, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 6; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * S, 0); g.lineTo(i * S, h); g.stroke(); g.beginPath(); g.moveTo(0, i * S); g.lineTo(w, i * S); g.stroke(); } grain(g, w, h, 3000, .25, '255,255,255'); }, false);
  return [color, bump];
}
function vetTile() { // gạch men trắng-xanh nhạt có vết bóng
  const c = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#EAF3F2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#DDEBEA' : '#F4FAF9'; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    g.strokeStyle = 'rgba(110,140,140,.55)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    grain(g, w, h, 1500, .08, '60,90,90');
  });
  return c;
}
function plaster(a, b, n = 5000) { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${b},${.03 + rnd() * .05})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 30 + rnd() * 90, 0, 7); g.fill(); } grain(g, w, h, n, .09, b); }); }
function asphalt() { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5D6068'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 70 + rnd() * 90; g.fillStyle = `rgba(${v},${v},${v + 6},${.25 + rnd() * .4})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } }); }
function pavers() { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9A8F84'; g.fillRect(0, 0, w, h); const bw = 128, bh = 64; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = i * bw + (j % 2) * bw / 2, v = 150 + rnd() * 40; g.fillStyle = `rgb(${v + 20},${v + 8},${v - 12})`; g.fillRect(x + 3, j * bh + 3, bw - 6, bh - 6); } grain(g, w, h, 4000, .18, '60,50,40'); }); }
function bricks(c1 = '#C2674B') { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#E8DFC8'; g.fillRect(0, 0, w, h); const bw = 128, bh = 48; for (let j = 0; j < 11; j++) for (let i = -1; i < 5; i++) { const x = i * bw + (j % 2) * bw / 2, k = rnd() * 30 - 15; g.fillStyle = `rgb(${194 + k},${103 + k},${75 + k})`; g.fillRect(x + 4, j * bh + 4, bw - 8, bh - 8); } grain(g, w, h, 5000, .2, '60,30,20'); }); }
const bumpOf = (size, rpt) => { const t = noiseTex(size, 7, rpt); return t; };

export function buildLocations(scene) {
  const locs = {};
  const mk = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
  const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const glow = (col, s, x, y, z, parent, op = .8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; };
  const label = (text, w, h, bg = '#fff', fg = '#35556e', font = 60) => canvasTex(512, Math.round(512 * h / w), (g, cw, ch) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.fillStyle = fg; g.font = `800 ${font}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2); });

  // ==================================================================
  // 1) PHÒNG KHÁM THÚ Y
  // ==================================================================
  const vet = new THREE.Group(); const upd = [];
  {
    const tile = vetTile(); const floor = mk(new THREE.PlaneGeometry(50, 36), new THREE.MeshStandardMaterial({ map: rep(tile, 10, 8), roughness: .28, metalness: .05, bumpMap: tile, bumpScale: .4 }), 0, 0, 4, vet); floor.rotation.x = -Math.PI / 2;
    const wallM = new THREE.MeshStandardMaterial({ map: rep(plaster('#DDF0EC', '90,130,125'), 6, 3), roughness: .95 });
    mk(new THREE.PlaneGeometry(50, 22), wallM, 0, 11, -5.8, vet);
    // ốp gạch men dưới tường
    const wain = mk(new THREE.BoxGeometry(50, 2.4, .1), new THREE.MeshStandardMaterial({ map: rep(vetTile(), 26, 2), roughness: .25 }), 0, 1.2, -5.72, vet);
    mk(new THREE.BoxGeometry(50, .12, .2), soft(0x5BBFA7, .4), 0, 2.42, -5.66, vet);
    mk(new THREE.BoxGeometry(50, .25, .16), soft(0x4FA892, .5), 0, .12, -5.66, vet);
    // cửa sổ lớn có rèm lá sách + ánh sáng ngày
    const winG = new THREE.Group(); winG.position.set(-3.6, 3.6, -5.7); vet.add(winG);
    mk(new THREE.PlaneGeometry(4.4, 3.4), new THREE.MeshBasicMaterial({ color: 0xDCEFFF }), 0, 0, -.02, winG);
    const sky = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9CD2F2'); gr.addColorStop(1, '#E9F6FF'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, r] of [[60, 70, 30], [100, 65, 38], [150, 80, 28], [190, 150, 30], [140, 160, 40]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#8FC48A'; g.beginPath(); g.moveTo(0, 220); g.quadraticCurveTo(80, 170, 160, 215); g.quadraticCurveTo(220, 190, 256, 210); g.lineTo(256, 256); g.lineTo(0, 256); g.fill(); });
    mk(new THREE.PlaneGeometry(4.2, 3.2), new THREE.MeshBasicMaterial({ map: sky }), 0, 0, -.01, winG);
    for (const [w, h, x, y] of [[4.6, .22, 0, 1.7], [4.6, .22, 0, -1.7], [.22, 3.6, 2.3, 0], [.22, 3.6, -2.3, 0], [.12, 3.2, 0, 0]]) mk(new THREE.BoxGeometry(w, h, .25), soft(0xFFFFFF, .5), x, y, 0, winG);
    for (let i = 0; i < 12; i++) mk(new THREE.BoxGeometry(4.2, .14, .06), soft(0xF5F5F0, .6), 0, 1.5 - i * .27, .22, winG).rotation.x = .5;
    // áp phích giải phẫu mèo, bảng thị lực, biểu đồ
    const poster = (x, y, w, h, draw) => { const g = new THREE.Group(); mk(new THREE.BoxGeometry(w + .14, h + .14, .06), soft(0xFFFFFF, .5), 0, 0, 0, g); mk(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(256, Math.round(256 * h / w), draw) }), 0, 0, .04, g); g.position.set(x, y, -5.66); vet.add(g); return g; };
    poster(1.0, 4.1, 1.4, 1.9, (g, w, h) => { g.fillStyle = '#FFF8E8'; g.fillRect(0, 0, w, h); g.fillStyle = '#F4A24C'; g.beginPath(); g.ellipse(w / 2, h * .6, 60, 40, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2 + 50, h * .45, 28, 0, 7); g.fill(); g.fillStyle = '#E5484D'; g.beginPath(); g.arc(w / 2 + 14, h * .6, 8, 0, 7); g.fill(); g.fillStyle = '#35556e'; g.font = '800 22px sans-serif'; g.textAlign = 'center'; g.fillText('CƠ THỂ MÈO', w / 2, 34); g.strokeStyle = '#35556e'; g.lineWidth = 2; for (const [x, y] of [[w / 2 + 14, h * .6], [w / 2 + 52, h * .43]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x > w / 2 + 20 ? 40 : -60), y - 30); g.stroke(); } });
    poster(2.8, 4.0, 1.5, 1.0, (g, w, h) => { g.fillStyle = '#FFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#5BBFA7'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = '800 22px sans-serif'; g.textAlign = 'center'; g.fillText('LỊCH TIÊM', w / 2, 25); g.fillStyle = '#35556e'; g.font = '700 22px sans-serif'; g.textAlign = 'left'; ['8 tuần  · mũi 1', '12 tuần · mũi 2', '16 tuần · mũi 3'].forEach((s, i) => g.fillText(s, 16, 70 + i * 36)); });
    poster(4.6, 3.9, 1.0, 1.0, (g, w, h) => { g.fillStyle = '#FDE9E2'; g.fillRect(0, 0, w, h); g.fillStyle = '#E58F7B'; for (const [x, y, r] of [[w / 2, h * .62, 34], [w * .26, h * .36, 14], [w * .44, h * .22, 14], [w * .6, h * .22, 14], [w * .76, h * .36, 14]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
    // quầy tiếp tân bên phải
    const desk = new THREE.Group(); { mk(new THREE.BoxGeometry(3.4, 1.7, 1.2), soft(0xF2F6F5, .35), 0, .85, 0, desk); mk(new THREE.BoxGeometry(3.7, .16, 1.4), soft(0x5BBFA7, .3), 0, 1.76, 0, desk);
      const mon = new THREE.Group(); mk(new THREE.BoxGeometry(.9, .6, .06), soft(0x2b2f36, .3), 0, .65, 0, mon); mk(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ map: label('♥ 72', 256, 160, '#BFEFE0', '#2b6a58', 70) }), 0, .65, .04, mon); mk(new THREE.CylinderGeometry(.05, .05, .35, 8), soft(0x555, .5), 0, .2, 0, mon); mon.position.set(.8, 1.84, 0); desk.add(mon);
      mk(new THREE.CylinderGeometry(.22, .2, .4, 14), soft(0xF2A33A, .6), -1.0, 2.0, .1, desk); const bell = mk(new THREE.SphereGeometry(.09, 10, 8), soft(0xFFD27A, .3), -.5, 1.9, .3, desk);
      const jar = mk(new THREE.CylinderGeometry(.2, .2, .45, 14), new THREE.MeshPhysicalMaterial({ color: 0xE8F6FF, transparent: true, opacity: .5, roughness: .1 }), .1, 2.05, .3, desk); for (let i = 0; i < 6; i++) mk(new THREE.SphereGeometry(.07, 8, 6), soft([0xE5484D, 0xFFD27A, 0x5BBFA7][i % 3], .4), (rnd() - .5) * .2, 1.92 + i * .05, .3 + (rnd() - .5) * .2, desk);
      desk.position.set(5.2, 0, -3.6); vet.add(desk); }
    // bàn khám inox (cao 1.25) ở giữa
    const table = new THREE.Group(); { const steel = new THREE.MeshStandardMaterial({ color: 0xE6EBEE, roughness: .45, metalness: .25 });
      mk(new THREE.BoxGeometry(3.2, .14, 2.1), steel, 0, 1.18, 0, table); mk(new THREE.BoxGeometry(3.3, .08, 2.2), soft(0x5BBFA7, .3), 0, 1.08, 0, table);
      for (const [x, z] of [[-1.3, -.8], [1.3, -.8], [-1.3, .8], [1.3, .8]]) mk(new THREE.CylinderGeometry(.07, .07, 1.1, 10), steel, x, .55, z, table);
      mk(new THREE.BoxGeometry(2.8, .1, .1), steel, 0, .3, .8, table); mk(new THREE.BoxGeometry(2.8, .1, .1), steel, 0, .3, -.8, table);
      const pad = mk(new THREE.BoxGeometry(2.2, .06, 1.5), soft(0xFFF3C9, 1), 0, 1.28, 0, table); pad.material = new THREE.MeshStandardMaterial({ color: 0xFFF3C9, roughness: 1, bumpMap: bumpOf(64, 6), bumpScale: 1.5 });
      table.position.set(0, 0, -.2); vet.add(table); vet.userData.table = table; }
    // tủ thuốc kính + xe đẩy dụng cụ
    const cab = new THREE.Group(); { mk(new THREE.BoxGeometry(2.4, 3.6, .8), soft(0xF2F6F5, .4), 0, 1.8, 0, cab); mk(new THREE.BoxGeometry(2.2, 2.2, .06), new THREE.MeshPhysicalMaterial({ color: 0xCFEFF0, transparent: true, opacity: .35, roughness: .05 }), 0, 2.2, .42, cab);
      for (let r = 0; r < 3; r++) { mk(new THREE.BoxGeometry(2.1, .05, .7), soft(0xBFD3D1, .4), 0, 1.4 + r * .75, 0, cab); for (let i = 0; i < 5; i++) { const col = [0xE5484D, 0x4C9AD9, 0xFFA23A, 0x5BBFA7, 0xB06AD8][(i + r) % 5]; mk(new THREE.CylinderGeometry(.13, .13, .38 + rnd() * .12, 12), new THREE.MeshPhysicalMaterial({ color: col, roughness: .25, clearcoat: .6 }), -.8 + i * .4, 1.65 + r * .75, 0, cab); } }
      mk(new THREE.BoxGeometry(.5, .5, .06), new THREE.MeshBasicMaterial({ map: label('+', 128, 128, '#E5484D', '#fff', 110) }), 0, 3.8, .41, cab); cab.position.set(-6.2, 0, -5.1); vet.add(cab); }
    const cart = new THREE.Group(); { const steel = new THREE.MeshStandardMaterial({ color: 0xE3E7EA, roughness: .25, metalness: .8 });
      for (const [x, z] of [[-.5, -.3], [.5, -.3], [-.5, .3], [.5, .3]]) { mk(new THREE.CylinderGeometry(.04, .04, 1.2, 8), steel, x, .6, z, cart); mk(new THREE.SphereGeometry(.07, 8, 6), soft(0x333, .5), x, .05, z, cart); }
      for (const y of [.5, 1.2]) mk(new THREE.BoxGeometry(1.2, .06, .8), steel, 0, y, 0, cart);
      for (let i = 0; i < 3; i++) mk(new THREE.CylinderGeometry(.05, .05, .24, 10), new THREE.MeshPhysicalMaterial({ color: 0xE8F6FF, transparent: true, opacity: .6 }), -.3 + i * .2, 1.35, .1, cart);
      const kit = mk(new THREE.BoxGeometry(.5, .28, .36), soft(0xFFFFFF, .4), .4, .67, 0, cart); mk(new THREE.BoxGeometry(.16, .05, .02), soft(0xE5484D), .4, .7, .19, cart); mk(new THREE.BoxGeometry(.05, .16, .02), soft(0xE5484D), .4, .7, .19, cart);
      mk(new THREE.BoxGeometry(.6, .05, .35), soft(0x5BBFA7, .5), -.2, 1.26, -.2, cart);
      cart.position.set(2.6, 0, -2.6); cart.rotation.y = -.3; vet.add(cart); }
    // cân sàn + cây xanh + chậu
    const scale = new THREE.Group(); { mk(new THREE.BoxGeometry(1.4, .18, 1.0), soft(0xDADFE3, .3), 0, .09, 0, scale); mk(new THREE.BoxGeometry(.7, .02, .3), new THREE.MeshBasicMaterial({ map: label('3.2 kg', 256, 96, '#222', '#6CFFB0', 52) }), 0, .19, .35, scale); scale.position.set(-4.2, 0, 1.6); scale.rotation.y = .4; vet.add(scale); }
    const pl = new THREE.Group(); { mk(new THREE.CylinderGeometry(.5, .38, .9, 18), soft(0xE9D4B8, .8), 0, .45, 0, pl); for (let i = 0; i < 9; i++) { const lf = mk(new THREE.SphereGeometry(.4, 10, 8), soft(i % 2 ? 0x4F9E61 : 0x6BBB74, .6), Math.cos(i * 2.2) * .35, 1.2 + i * .13, Math.sin(i * 2.2) * .35, pl); lf.scale.set(.5, 1.3, .22); lf.rotation.z = Math.cos(i * 2.2) * .5; lf.rotation.x = Math.sin(i * 2.2) * .5; } pl.position.set(-8.3, 0, -3.6); vet.add(pl); }
    // đèn mổ / đèn trần panel
    for (const x of [-3, 3]) { mk(new THREE.BoxGeometry(2.4, .08, 1.2), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), x, 7.3, -2, vet); glow(0xFFFFFF, 4, x, 7.0, -2, vet, .35); }
    // vết sáng cửa sổ trên sàn
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), new THREE.MeshBasicMaterial({ color: 0xFFF6D8, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.set(-2.2, .03, -1.0); patch.rotation.z = .35; vet.add(patch);
    // tia sáng quét qua cửa sổ
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7), new THREE.MeshBasicMaterial({ color: 0xFFF3CC, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(-3, 3.4, -2.5); beam.rotation.set(.25, .0, -.45); vet.add(beam);
    const L = new THREE.PointLight(0xE8FFF8, 14, 22, 1.5); L.position.set(0, 7, 1); vet.add(L);
    upd.push(t => { glowBlink.forEach((g, i) => g.material.opacity = .5 + .3 * Math.sin(t * 2 + i)); });
    var glowBlink = [glow(0x6CFFB0, .5, 5.5, 2.25, -3.0, vet)];
  }
  locs.vet = { group: vet, bg: 0xD8EDE8, fog: [0xD8EDE8, 30, 70], keyCol: 0xF2FFFB, keyI: 2.6, hemi: [0xF2FFFB, 0xBFD8D2, 1.15], update(t) { upd.forEach(f => f(t)); } };

  // ==================================================================
  // 2) NGOÀI ĐƯỜNG (phố nhỏ, vỉa hè lát gạch, nhà ống, cây, xe máy, đèn đường)
  // ==================================================================
  const st = new THREE.Group(); const supd = [];
  {
    const pav = pavers(); const walk = mk(new THREE.PlaneGeometry(50, 14), new THREE.MeshStandardMaterial({ map: rep(pav, 12, 4), roughness: .9, bumpMap: pav, bumpScale: .8 }), 0, 0, -1, st); walk.rotation.x = -Math.PI / 2; walk.position.z = -1.5;
    const road = mk(new THREE.PlaneGeometry(60, 22), new THREE.MeshStandardMaterial({ map: rep(asphalt(), 10, 4), roughness: .95, bumpMap: bumpOf(128, 8), bumpScale: 1.5 }), 0, -.02, 15, st); road.rotation.x = -Math.PI / 2;
    mk(new THREE.BoxGeometry(60, .28, .35), soft(0xC9C2B6, .9), 0, .14, 6.3, st); // lề đường
    for (let i = -10; i < 10; i++) mk(new THREE.PlaneGeometry(2.2, .3), new THREE.MeshBasicMaterial({ color: 0xF2EBD2 }), i * 3.6, .005, 11, st).rotation.x = -Math.PI / 2;
    // dãy nhà ống phía sau, màu khác nhau, ban công + cửa sổ
    const cols = ['#F2C98A', '#E8A89A', '#B7D7C7', '#F4E3A6', '#C7B8E0', '#9FC7E0'];
    for (let i = 0; i < 8; i++) {
      const w = 3.3, h = 7.5 + (i % 3) * 1.6, x = -12 + i * w + w / 2; const g = new THREE.Group();
      const wallT = canvasTex(256, 256, (c, W, H) => { c.fillStyle = cols[i % cols.length]; c.fillRect(0, 0, W, H); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(80,50,30,${rnd() * .07})`; c.beginPath(); c.arc(rnd() * W, rnd() * H, 10 + rnd() * 40, 0, 7); c.fill(); } grain(c, W, H, 3000, .1, '70,50,30'); });
      mk(new THREE.BoxGeometry(w - .05, h, 1.4), new THREE.MeshStandardMaterial({ map: wallT, roughness: .95, bumpMap: bumpOf(64, 3), bumpScale: 1.2 }), 0, h / 2, 0, g);
      mk(new THREE.BoxGeometry(w + .1, .18, 1.7), soft(0xF8F2E2, .8), 0, h, .15, g);
      // cửa chính / cửa cuốn
      if (i % 2) { mk(new THREE.BoxGeometry(2.0, 2.8, .1), new THREE.MeshStandardMaterial({ color: 0x8A9096, roughness: .5, metalness: .5, bumpMap: bumpOf(64, 1), bumpScale: 0 }), 0, 1.4, .72, g); for (let k = 0; k < 10; k++) mk(new THREE.BoxGeometry(2.0, .03, .04), soft(0x6C7278, .4), 0, .3 + k * .28, .78, g); }
      else { mk(new THREE.BoxGeometry(1.3, 2.7, .12), soft(0x7A4B25, .6), 0, 1.35, .72, g); mk(new THREE.SphereGeometry(.06, 8, 6), soft(0xF2C46D, .3), .45, 1.3, .82, g); }
      for (let r = 0; r < Math.floor((h - 3) / 2.2); r++) { const y = 3.8 + r * 2.2; mk(new THREE.BoxGeometry(1.2, 1.3, .1), new THREE.MeshPhysicalMaterial({ color: 0x9FD3F0, roughness: .1, metalness: .2, clearcoat: 1 }), 0, y, .72, g); mk(new THREE.BoxGeometry(1.4, .1, .35), soft(0xFFFFFF, .6), 0, y - .7, .85, g);
        mk(new THREE.BoxGeometry(1.4, .1, .06), soft(0xFFFFFF, .6), 0, y + .66, .78, g); const v = (i + r) % 3; if (v == 0) { for (let k = 0; k < 5; k++) mk(new THREE.BoxGeometry(.03, .5, .03), soft(0x333, .5), -.5 + k * .25, y - .35 + .02, 1.05, g); }
        else if (v == 1) { mk(new THREE.CylinderGeometry(.14, .1, .18, 10), soft(0xE58F7B, .7), .2, y - .55, .86, g); for (let k = 0; k < 4; k++) mk(new THREE.SphereGeometry(.12, 8, 6), soft(0x5FA86B, .7), .2 + (k - 1.5) * .08, y - .38 + (k % 2) * .06, .86, g); } }
      g.position.set(x, 0, -7); st.add(g);
    }
    // đường dây điện, đèn đường, cây, xe máy, thùng rác, hàng rào
    const poleM = new THREE.MeshStandardMaterial({ color: 0x4B525A, roughness: .5, metalness: .6 });
    const lamp = new THREE.Group(); mk(new THREE.CylinderGeometry(.08, .12, 6, 10), poleM, 0, 3, 0, lamp); mk(new THREE.BoxGeometry(1.2, .08, .08), poleM, .55, 6, 0, lamp); mk(new THREE.SphereGeometry(.25, 14, 10), new THREE.MeshBasicMaterial({ color: 0xFFF1C2 }), 1.1, 5.9, 0, lamp); glow(0xFFE3A0, 2.2, 1.1, 5.9, 0, lamp, .55); lamp.position.set(-5.5, 0, -2.3); st.add(lamp);
    const cable = (a, b, sag) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u))); } mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .02, 4), soft(0x222, .8), 0, 0, 0, st); };
    for (let k = 0; k < 4; k++) cable([-14, 8.5 + k * .1, -3 + k * .15], [14, 8.8 + k * .1, -3 + k * .15], .9 + k * .1);
    const tree = (x, z, s = 1) => { const g = new THREE.Group(); mk(new THREE.CylinderGeometry(.18, .26, 2.6, 10), soft(0x6B4A2B, 1), 0, 1.3, 0, g); for (let i = 0; i < 9; i++) mk(new THREE.IcosahedronGeometry(.9 + hash(i) * .5, 1), soft([0x6BB874, 0x5FA86B, 0x7DC987][i % 3], .8), Math.cos(i * 2.4) * .9, 3.1 + (i % 3) * .5, Math.sin(i * 2.4) * .7, g); mk(new THREE.CylinderGeometry(.5, .5, .08, 14), soft(0x6C7278, .5), 0, .04, 0, g); g.position.set(x, 0, z); g.scale.setScalar(s); st.add(g); return g; };
    st.userData.trees = [tree(3.6, -2.4, 1.2), tree(-9.2, -2.4, 1.1), tree(9, -2.5, 1)];
    // xe máy đỗ
    const bike = new THREE.Group(); { const body = soft(0xD64545, .35); mk(new THREE.BoxGeometry(1.6, .5, .45), body, 0, .85, 0, bike); mk(new THREE.BoxGeometry(.8, .12, .4), soft(0x222, .8), -.2, 1.15, 0, bike); mk(new THREE.BoxGeometry(.3, .6, .3), body, .75, .9, 0, bike).rotation.z = -.3; const hb = mk(new THREE.CylinderGeometry(.03, .03, 1.1, 8), soft(0x333, .3), .85, 1.4, 0, bike); hb.rotation.x = Math.PI / 2;
      for (const x of [-.8, .85]) { const w = mk(new THREE.TorusGeometry(.35, .12, 10, 20), soft(0x1a1a1a, .9), x, .38, 0, bike); mk(new THREE.CylinderGeometry(.18, .18, .1, 12), soft(0xBBB, .3), x, .38, 0, bike).rotation.x = Math.PI / 2; }
      mk(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF4C0 }), 1.0, 1.0, 0, bike); bike.position.set(5.3, 0, -2.8); bike.rotation.y = .5; st.add(bike); }
    // tủ điện + thùng rác xanh + chậu cây cạnh cửa + thảm chùi chân + hộp thư
    const bin = new THREE.Group(); mk(new THREE.CylinderGeometry(.5, .42, 1.1, 14), soft(0x4FA892, .6), 0, .55, 0, bin); mk(new THREE.CylinderGeometry(.54, .54, .1, 14), soft(0x3E8F7B, .6), 0, 1.15, 0, bin); bin.position.set(-1.0, 0, -4.2); st.add(bin);
    for (const x of [-2.6, 1.4]) { const pot = new THREE.Group(); mk(new THREE.CylinderGeometry(.35, .27, .6, 12), soft(0xC4623F, .8), 0, .3, 0, pot); for (let i = 0; i < 6; i++) mk(new THREE.SphereGeometry(.2, 8, 6), soft(0x5FA86B, .7), Math.cos(i * 1.2) * .2, .75 + i % 3 * .12, Math.sin(i * 1.2) * .2, pot); mk(new THREE.SphereGeometry(.08, 8, 6), soft([0xFF8FB0, 0xFFD27A][x > 0 ? 1 : 0], .5), .1, 1.05, .1, pot); pot.position.set(x, 0, -4.9); st.add(pot); }
    // tường gạch thấp để mèo lạ ngồi (đỉnh y=2.45)
    const wallG = new THREE.Group(); mk(new THREE.BoxGeometry(4.6, 2.4, .9), new THREE.MeshStandardMaterial({ map: rep(bricks(), 2.2, 1.2), roughness: .95, bumpMap: bumpOf(64, 4), bumpScale: 1.6 }), 0, 1.2, 0, wallG); mk(new THREE.BoxGeometry(4.8, .14, 1.1), soft(0xC9C2B6, .9), 0, 2.47, 0, wallG); wallG.position.set(-3.1, 0, -5.2); st.add(wallG);
    // vạch dành cho người đi bộ, biển báo, nắp cống
    mk(new THREE.CircleGeometry(.5, 20), new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: .5, metalness: .6 }), 3.5, .01, 3, st).rotation.x = -Math.PI / 2;
    // bầu trời + mây trôi
    const skyT = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7EC2F0'); gr.addColorStop(.7, '#D8EEFA'); gr.addColorStop(1, '#FFF4DA'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const sky = mk(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: skyT, fog: false }), 0, 22, -30, st); sky.castShadow = false;
    const clouds = []; for (let i = 0; i < 5; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) mk(new THREE.SphereGeometry(1.2 + k % 2 * .5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), (k - 2) * 1.2, k % 2 * .3, 0, c).castShadow = false; c.position.set(-20 + i * 10, 14 + (i % 2) * 3, -26); c.scale.setScalar(1.3); st.add(c); clouds.push(c); }
    // ánh nắng xiên + bụi/lá bay + bóng cây
    const leaves = []; for (let i = 0; i < 16; i++) { const l = mk(new THREE.SphereGeometry(.08, 6, 5), soft(0x7DC987, .7), 0, 0, 0, st); l.scale.set(1.6, .3, 1); l.castShadow = false; leaves.push(l); }
    supd.push(t => { clouds.forEach((c, i) => c.position.x = ((-24 + i * 11 + t * .4 + 40) % 50) - 20); leaves.forEach((l, i) => { const u = (t * .08 + hash(i)) % 1; l.position.set(lerp(6, -8, u), lerp(5, .3, u) + Math.sin(t * 2 + i) * .3, lerp(-2, 3, hash(i + 4)) + Math.sin(t + i) * .5); l.rotation.set(t + i, t * 1.3, i); }); st.userData.trees.forEach((tr, i) => tr.rotation.z = Math.sin(t * .8 + i) * .01); });
  }
  locs.street = { group: st, bg: 0xBFE3F7, fog: [0xE9F1E6, 24, 70], keyCol: 0xFFE6B8, keyI: 3.4, hemi: [0xDDEFFF, 0xB9A58A, 1.0], update(t) { supd.forEach(f => f(t)); } };

  // ==================================================================
  // 3) HÀNH LANG NHÀ: gạch bông, cầu thang, máy giặt, chậu cây  (giống video mẫu)
  // ==================================================================
  const hall = new THREE.Group(); const hupd = [];
  {
    const [ct, bt] = encaustic(); const floor = mk(new THREE.PlaneGeometry(50, 36), new THREE.MeshStandardMaterial({ map: rep(ct, 7, 6), bumpMap: rep(bt, 7, 6), bumpScale: 1.2, roughness: .35, metalness: .02 }), 0, 0, 4, hall); floor.rotation.x = -Math.PI / 2;
    const wallM = new THREE.MeshStandardMaterial({ map: rep(plaster('#F1DE95', '150,110,40'), 6, 3), roughness: .95, bumpMap: bumpOf(128, 8), bumpScale: .6 });
    mk(new THREE.PlaneGeometry(50, 22), wallM, 0, 11, -5.8, hall);
    mk(new THREE.BoxGeometry(50, .9, .1), soft(0x2E8E88, .5), 0, .45, -5.72, hall);   // len chân tường xanh ngọc
    mk(new THREE.BoxGeometry(50, .08, .16), soft(0x23706B, .5), 0, .92, -5.68, hall);
    // cầu thang bên trái phía sau, lan can sắt
    const stairs = new THREE.Group(); for (let i = 0; i < 9; i++) { mk(new THREE.BoxGeometry(5.5, .22, .7), soft(0xE6D9B8, .8), 0, 1 + i * .55 - .11, -i * .7, stairs); mk(new THREE.BoxGeometry(5.5, .55, .06), soft(0xCDBE96, .9), 0, .7 + i * .55 - .11, -i * .7 + .35, stairs); }
    for (let i = 0; i < 18; i++) mk(new THREE.BoxGeometry(.06, 1.7, .06), soft(0x2d3a38, .5), -2.7, 1.4 + i * .27, -i * .35 + .3, stairs); const rail = mk(new THREE.BoxGeometry(.12, .1, 7), soft(0x2d3a38, .4), -2.7, 3.7, -2.7, stairs); rail.rotation.x = .67;
    stairs.position.set(-4.0, 0, -1.2); stairs.scale.set(.9, .95, .55); stairs.rotation.y = 0; hall.add(stairs);
    // máy giặt, chậu đất nung với cây lá lớn, bát cơm mèo, thảm cửa, thùng giấy
    const wm = new THREE.Group(); mk(new THREE.BoxGeometry(1.8, 2.5, 1.5), soft(0xF4F6F8, .3), 0, 1.25, 0, wm); mk(new THREE.BoxGeometry(1.4, .05, 1.0), new THREE.MeshPhysicalMaterial({ color: 0x9CCBE8, roughness: .1, clearcoat: 1 }), 0, 2.52, 0, wm); mk(new THREE.BoxGeometry(1.8, .35, .08), soft(0xDDE2E6, .4), 0, 2.45, .72, wm);
    for (let i = 0; i < 3; i++) glow([0x6CFFB0, 0xFFB26C, 0xFF6C6C][i], .22, -.5 + i * .3, 2.45, .78, wm, .9); wm.position.set(4.6, 0, -4.2); hall.add(wm);
    const pot = new THREE.Group(); mk(new THREE.CylinderGeometry(.85, .6, 1.3, 20), new THREE.MeshStandardMaterial({ color: 0xC4623F, roughness: .85, bumpMap: bumpOf(64, 2), bumpScale: 1.5 }), 0, .65, 0, pot);
    for (let i = 0; i < 12; i++) { const lf = mk(new THREE.SphereGeometry(.5, 10, 8), soft(i % 2 ? 0x3F8F57 : 0x5FB270, .55), Math.cos(i * 2.1) * .45, 1.9 + (i % 4) * .38, Math.sin(i * 2.1) * .45, pot); lf.scale.set(.55, 1.2, .16); lf.rotation.z = Math.cos(i * 2.1) * .7; lf.rotation.x = Math.sin(i * 2.1) * .6; } pot.position.set(1.8, 0, -4.7); hall.add(pot);
    const bowl = new THREE.Group(); mk(new THREE.CylinderGeometry(.42, .28, .22, 18), soft(0xFFFFFF, .3), 0, .11, 0, bowl); mk(new THREE.TorusGeometry(.4, .03, 6, 20), soft(0x3F6FB5, .4), 0, .22, 0, bowl).rotation.x = Math.PI / 2; for (let i = 0; i < 14; i++) mk(new THREE.SphereGeometry(.07, 6, 5), soft(0x7A3F22, .8), (rnd() - .5) * .45, .24 + rnd() * .05, (rnd() - .5) * .45, bowl); bowl.position.set(-1.0, 0, -3.6); hall.add(bowl);
    const mat = mk(new THREE.BoxGeometry(2.2, .05, 1.3), new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#C0505E'; g.fillRect(0, 0, w, h); g.fillStyle = '#F6E9C8'; g.font = '800 30px sans-serif'; g.textAlign = 'center'; g.fillText('HOME', w / 2, 42); grain(g, w, h, 1500, .3); }), roughness: 1, bumpMap: bumpOf(64, 8), bumpScale: 3 }), 2.0, .03, 2.8, hall); mat.rotation.y = .1;
    // bóng đèn dây tóc + nắng xiên
    const lampG = new THREE.Group(); mk(new THREE.CylinderGeometry(.015, .015, 2, 4), soft(0x222), 0, 1, 0, lampG); mk(new THREE.SphereGeometry(.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0xFFE9A8 }), 0, -.1, 0, lampG); glow(0xFFD98A, 3, 0, -.1, 0, lampG, .5); lampG.position.set(1, 7.2, -1.5); hall.add(lampG);
    // ô cửa nắng hắt trên tường
    const sun = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), new THREE.MeshBasicMaterial({ color: 0xFFF1B0, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })); sun.position.set(3.6, 3.6, -5.7); sun.rotation.z = -.2; hall.add(sun);
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5), new THREE.MeshBasicMaterial({ color: 0xFFF1B0, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.set(2.6, .03, -2); patch.rotation.z = -.4; hall.add(patch);
    const L = new THREE.PointLight(0xFFD9A0, 8, 14, 1.6); L.position.set(1, 6.6, -.5); hall.add(L);
    hupd.push(t => { lampG.rotation.z = Math.sin(t * .8) * .03; });
  }
  locs.hall = { group: hall, bg: 0xE9D9A0, fog: [0xEBDDB0, 26, 60], keyCol: 0xFFE2B0, keyI: 2.8, hemi: [0xFFEFC8, 0xC9A57A, 1.0], update(t) { hupd.forEach(f => f(t)); } };

  // ==================================================================
  // 4) NỀN "KÍNH HIỂN VI": gradient xanh đậm, bokeh, đĩa petri trôi, lưới
  // ==================================================================
  const lab = new THREE.Group(); const lupd = [];
  {
    const bgT = canvasTex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .45, 20, w / 2, h / 2, w * .75); gr.addColorStop(0, '#5B4BA8'); gr.addColorStop(.55, '#2E2B63'); gr.addColorStop(1, '#14143A'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
    const bg = mk(new THREE.PlaneGeometry(40, 30), new THREE.MeshBasicMaterial({ map: bgT, fog: false }), 0, 3, -8, lab); bg.castShadow = bg.receiveShadow = false;
    const floor = mk(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: 0x3B3680, roughness: .25, metalness: .3 }), 0, 0, 1, lab); floor.rotation.x = -Math.PI / 2;
    const ring = mk(new THREE.RingGeometry(3.2, 3.35, 64), new THREE.MeshBasicMaterial({ color: 0xA9A3FF, transparent: true, opacity: .6 }), 0, .01, 1, lab); ring.rotation.x = -Math.PI / 2;
    const bokeh = []; for (let i = 0; i < 40; i++) { const col = [0xB06AD8, 0x6BC96B, 0xEF6A9C, 0xF2A33A, 0x8AB4FF][i % 5]; const s = glow(col, .6 + rnd() * 1.6, (rnd() - .5) * 16, rnd() * 8, -6 + rnd() * 5, lab, .25 + rnd() * .3); bokeh.push(s); }
    const cells = []; for (let i = 0; i < 12; i++) { const c = mk(new THREE.SphereGeometry(.2 + rnd() * .3, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xFFC2D1, transparent: true, opacity: .55, roughness: .2, transmission: 0 }), 0, 0, 0, lab); c.castShadow = false; cells.push(c); }
    lupd.push(t => { bokeh.forEach((b, i) => { b.position.y += Math.sin(t * .6 + i) * .0015; b.material.opacity = .22 + .18 * Math.sin(t * 1.2 + i * 2); }); cells.forEach((c, i) => { const u = (t * .05 + hash(i)) % 1; c.position.set(lerp(-8, 8, u), 1 + hash(i + 3) * 5 + Math.sin(t + i) * .3, -3 - hash(i + 5) * 3); }); });
  }
  locs.lab = { group: lab, bg: 0x211F52, fog: [0x211F52, 26, 60], keyCol: 0xEDE5FF, keyI: 2.4, hemi: [0xCFC6FF, 0x5A5099, 1.25], update(t) { lupd.forEach(f => f(t)); } };

  for (const k in locs) { locs[k].group.visible = false; scene.add(locs[k].group); }
  return locs;
}
