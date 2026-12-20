// Đồ vật chi tiết: bàn gỗ, laptop từng phím, cốc sứ có quai, ghế văn phòng, sofa, cửa, túi da, điện thoại, đèn bàn, cây, bút, sổ, ổ cắm, dây sạc.
// Đơn vị: 1 = 25 cm.
import { THREE, hash, V, canvasTex, lerp, clamp } from './common.js';
import { RoundedBoxGeometry } from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './tex.js';

export const RB = (w, h, d, r = .04, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const PHY = o => new THREE.MeshPhysicalMaterial(o);
export const mesh = (geo, mat, parent, p = [0, 0, 0], r = [0, 0, 0], cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = cast; m.receiveShadow = true; if (parent) parent.add(m); return m; };
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const tube = (pts, r, seg = 64, rad = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rad, closed);

// ---------- vật liệu dùng chung ----------
export const M = {};
export function initMaterials() {
  const oak = T.deskWood([1, 1]);
  M.desk = T.mat(oak, { bump: 1.2, extra: { clearcoat: .35, clearcoatRoughness: .45 } });
  M.deskSide = T.mat(T.deskWood([1, 1], [180, 134, 92]), { bump: 1 });
  M.alu = T.mat(T.brushed(0xBFC4CB), { bump: .3, extra: { metalness: .85 } });
  M.aluDark = T.mat(T.brushed(0x55595F), { bump: .3, extra: { metalness: .8 } });
  M.key = PHY({ color: 0x26282c, roughness: .55, clearcoat: .2, clearcoatRoughness: .6 });
  M.chrome = PHY({ color: 0xE6E9EE, metalness: 1, roughness: .16 });
  M.steelBlack = PHY({ color: 0x2b2d31, metalness: .6, roughness: .38 });
  M.plasticBlack = PHY({ color: 0x1d1f22, roughness: .45, clearcoat: .3, clearcoatRoughness: .5 });
  M.plasticWhite = PHY({ color: 0xF3F1EC, roughness: .42, clearcoat: .4, clearcoatRoughness: .35 });
  M.rubber = PHY({ color: 0x151517, roughness: .85 });
  M.glaze = PHY({ color: 0xFBF8F2, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
  M.chairFab = T.mat(T.weave(0x3F5466, [3, 3], 64, 0x34485A), { bump: 2.2 });
  M.sofaFab = T.mat(T.weave(0xC98E4E, [3, 3], 56, 0xB97F42), { bump: 2.5 });
  M.pillowFab = T.mat(T.weave(0x5E8C86, [2, 2], 40, 0xEDE2CC), { bump: 2.5 });
  M.leather = T.mat(T.leather(0x8A4B2E, [2, 2]), { bump: 1.6, extra: { clearcoat: .25, clearcoatRoughness: .5, sheen: .3 } });
  M.doorPaint = T.mat(T.paintWood(0xF2ECE0), { bump: .12 });
  M.brass = PHY({ color: 0xD8B26A, metalness: 1, roughness: .28 });
  M.terracotta = T.mat(T.terracotta(), { bump: 1.2 });
  M.soil = T.mat(T.soil(), { bump: 2 });
  M.leaf = T.mat(T.leafTex(), { bump: .8, extra: { side: THREE.DoubleSide, clearcoat: .3, clearcoatRoughness: .4, sheen: .2 } });
  M.leaf2 = T.mat(T.leafTex([96, 160, 80]), { bump: .8, extra: { side: THREE.DoubleSide, clearcoat: .3, clearcoatRoughness: .4 } });
  M.paper = T.mat(T.paperLines(), { bump: .2 });
  M.water = PHY({ color: 0xDCEFF5, roughness: .02, transmission: .9, thickness: .2, ior: 1.33, transparent: true, opacity: .85, clearcoat: 1 });
  M.walnut = T.mat(T.deskWood([1, 1], [120, 78, 50]), { bump: 1, extra: { clearcoat: .3, clearcoatRoughness: .4 } });
}

// ================= BÀN LÀM VIỆC =================
export function makeDesk() {
  const g = new THREE.Group(), W = 5.2, D = 2.4, Ht = 3.0, th = .14;
  mesh(RB(W, th, D, .035), M.desk, g, [0, Ht - th / 2, 0]);
  mesh(RB(W - .3, .35, .08, .02), M.deskSide, g, [0, Ht - th - .17, D / 2 - .2]);   // diềm trước
  mesh(RB(W - .3, .35, .08, .02), M.deskSide, g, [0, Ht - th - .17, -D / 2 + .2]);
  for (const x of [-W / 2 + .2]) for (const z of [-D / 2 + .2, D / 2 - .2]) {   // 2 chân thon phía trái
    const leg = mesh(lathe([[0, 0], [.07, 0], [.075, .02], [.09, Ht - th - .05], [0, Ht - th - .05]], 20), M.deskSide, g, [x, 0, z]);
    mesh(new THREE.CylinderGeometry(.075, .075, .02, 16), M.rubber, leg, [0, .01, 0]);
  }
  // tủ ngăn kéo bên phải: 3 ngăn, tay nắm kim loại
  const cab = new THREE.Group(); cab.position.set(W / 2 - .85, 0, 0); g.add(cab);
  mesh(RB(1.55, Ht - th - .05, D - .2, .03), M.deskSide, cab, [0, (Ht - th) / 2, -.02]);
  for (let i = 0; i < 3; i++) {
    const y = .3 + i * .92 + .4, dr = mesh(RB(1.42, .82, .08, .03), M.desk, cab, [0, y, D / 2 - .1]);
    const pull = new THREE.Group(); pull.position.set(0, .12, .06); dr.add(pull);
    mesh(tube([[-.25, 0, 0], [-.24, 0, .05], [0, 0, .07], [.24, 0, .05], [.25, 0, 0]], .018, 24, 8), M.chrome, pull);
  }
  g.userData.top = Ht; return g;
}

// ================= LAPTOP: từng phím, touchpad, màn hình động, logo =================
export function makeLaptop() {
  const g = new THREE.Group(), BW = 1.36, BD = .92, BH = .05;
  mesh(RB(BW, BH, BD, .02, 3), M.alu, g, [0, BH / 2, 0]);
  // lõm bàn phím
  mesh(RB(1.18, .006, .5, .003, 1), M.aluDark, g, [0, BH + .001, -.1]);
  const kGeo = RB(.07, .02, .068, .012, 2), rows = [[14, 0], [14, 0], [13, .02], [12, .05], [11, .08]], keys = [];
  rows.forEach(([n, off], r) => { const pitch = 1.14 / 14; for (let i = 0; i < n; i++) keys.push([-.57 + off + pitch / 2 + i * pitch * (14 / Math.max(n, 12)) * (n < 12 ? .92 : 1), -.31 + r * .082]); });
  keys.push(...[-.45, -.37, .3, .38, .46].map(x => [x, .1]));
  const inst = new THREE.InstancedMesh(kGeo, M.key, keys.length + 1), m4 = new THREE.Matrix4();
  keys.forEach(([x, z], i) => { m4.makeTranslation(x, BH + .012, z); inst.setMatrixAt(i, m4); });
  m4.compose(V(-.04, BH + .012, .1), new THREE.Quaternion(), V(5.2, 1, 1)); inst.setMatrixAt(keys.length, m4);   // phím cách
  inst.castShadow = true; inst.receiveShadow = true; g.add(inst); g.userData.keys = inst; g.userData.keyPos = keys;
  // chữ trên phím
  const leg = canvasTex(1024, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(235,238,242,.92)'; c.font = '600 22px "Be Vietnam Pro"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const L = ['ESC1234567890⌫', 'QWERTYUIOP[]\\', 'ASDFGHJKL;\'↵', 'ZXCVBNM,./⇧', '⇪'];
    keys.forEach(([x, z], i) => { let ch = '', r = 0, k = i, cnt = 0; for (r = 0; r < rows.length; r++) { if (k < rows[r][0]) break; k -= rows[r][0]; } if (r < 5 && L[r]) ch = L[r === 0 ? 0 : r][k] || ''; if (r === 0 && k === 0) ch = 'esc';
      c.fillText(ch, (x / 1.36 + .5) * w, (z / .92 + .5) * h); });
  });
  const lp = mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshBasicMaterial({ map: leg, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), g, [0, BH + .0225, 0], [-Math.PI / 2, 0, 0], false);
  lp.renderOrder = 2;
  // touchpad + loa hai bên
  mesh(RB(.5, .004, .3, .02, 2), PHY({ color: 0xB4B9C0, roughness: .25, metalness: .7 }), g, [0, BH + .001, .26]);
  const grill = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#9aa0a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2d31'; for (let y = 6; y < h; y += 10) for (let x = 6; x < w; x += 10) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(.06, .42), new THREE.MeshStandardMaterial({ map: grill, roughness: .5, metalness: .6 }), g, [s * .63, BH + .002, -.1], [-Math.PI / 2, 0, 0], false);
  mesh(new THREE.CylinderGeometry(.008, .008, .02, 8), new THREE.MeshBasicMaterial({ color: 0x8cf0a8 }), g, [.6, BH, .44]);
  // bản lề + nắp
  mesh(new THREE.CylinderGeometry(.03, .03, 1.1, 16), M.aluDark, g, [0, BH + .01, -BD / 2 + .02], [0, 0, Math.PI / 2]);
  const lid = new THREE.Group(); lid.position.set(0, BH + .01, -BD / 2 + .02); g.add(lid);
  mesh(RB(BW, .88, .03, .02, 3), M.alu, lid, [0, .44, -.015]);
  mesh(RB(BW - .02, .86, .004, .015, 2), M.plasticBlack, lid, [0, .44, .002]);
  // màn hình: canvas vẽ lại theo trạng thái
  const sc = document.createElement('canvas'); sc.width = 640; sc.height = 400; const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
  const scrM = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: .18, clearcoat: 1, clearcoatRoughness: .03, emissive: 0xffffff, emissiveMap: stex, emissiveIntensity: 1 });
  const scr = mesh(new THREE.PlaneGeometry(1.26, .79), scrM, lid, [0, .455, .005], [0, 0, 0], false);
  mesh(new THREE.CylinderGeometry(.008, .008, .004, 12), PHY({ color: 0x0a0a0c, roughness: .1, clearcoat: 1 }), lid, [0, .865, .006], [Math.PI / 2, 0, 0], false);   // webcam
  // logo mặt sau: con cá vàng cách điệu, khắc mờ
  const logo = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(240,243,247,.95)'; c.beginPath(); c.ellipse(118, 128, 62, 40, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(170, 128); c.lineTo(215, 92); c.lineTo(215, 164); c.closePath(); c.fill(); c.fillStyle = 'rgba(60,64,70,.9)'; c.beginPath(); c.arc(90, 118, 8, 0, 7); c.fill(); });
  mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshPhysicalMaterial({ map: logo, transparent: true, roughness: .1, metalness: .9, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2 }), lid, [0, .44, -.032], [0, Math.PI, 0], false);
  lid.rotation.x = -.32;
  const doc = ['Báo cáo quý IV', 'Hạn chót: thứ Sáu', '• Tổng hợp số liệu bán hàng', '• Gửi bản nháp cho trưởng phòng', '• Họp nhóm 9:00'];
  g.userData.lid = lid; g.userData.screen = scrM;
  g.userData.draw = (mode, nk = 0, t = 0) => {   // mode: 'on' | 'off'
    const c = sc.getContext('2d'), w = sc.width, h = sc.height;
    if (mode === 'off') { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); stex.needsUpdate = true; scrM.emissiveIntensity = 0; return; }
    scrM.emissiveIntensity = 1;
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2E6FD8'); gr.addColorStop(1, '#5FC1E8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(80 + i * 110, 380 - i * 20, 90 + i * 10, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(20,24,30,.55)'; c.fillRect(0, 0, w, 22); c.fillStyle = '#fff'; c.font = '600 13px "Be Vietnam Pro"'; c.fillText('Tệp   Sửa   Xem', 12, 16); c.fillText('14:05', w - 52, 16);
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 18; c.fillRect(70, 48, 500, 300); c.shadowBlur = 0;
    c.fillStyle = '#E8ECF2'; c.fillRect(70, 48, 500, 28); for (const [i, col] of ['#FF5F57', '#FEBC2E', '#28C840'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(88 + i * 18, 62, 6, 0, 7); c.fill(); }
    c.fillStyle = '#1f2937'; c.font = '700 22px "Be Vietnam Pro"'; c.fillText(doc[0], 96, 110); c.font = '600 15px "Be Vietnam Pro"'; c.fillStyle = '#4b5563';
    doc.slice(1).forEach((d, i) => c.fillText(d, 96, 142 + i * 26));
    c.fillStyle = '#111'; c.font = '700 22px "Be Vietnam Pro"'; const ks = 'k'.repeat(Math.min(nk, 60));
    for (let i = 0; i * 34 < ks.length; i++) c.fillText(ks.slice(i * 34, i * 34 + 34), 96, 262 + i * 28);
    if (Math.floor(t * 2) % 2 === 0) { const tw = c.measureText(ks.slice(Math.floor((ks.length - 1) / 34) * 34 || 0)).width; c.fillRect(97 + (ks.length ? tw : 0), 244 + Math.max(0, Math.floor((ks.length - 1) / 34)) * 28, 2, 24); }
    stex.needsUpdate = true;
  };
  g.userData.draw('on', 0, 0);
  return g;
}

// ================= CỐC SỨ: thành dày, vành bo, quai, men bóng, họa tiết in, nước bên trong =================
const mugPrint = () => canvasTex(1024, 256, (c, w, h) => {
  c.fillStyle = '#FBF8F2'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#F29A4A'; c.fillRect(0, 26, w, 10); c.fillRect(0, h - 40, w, 6);
  c.fillStyle = '#E07B2E'; c.font = '800 96px "Baloo 2"'; c.textAlign = 'center'; c.fillText('SEN', w * .5 - 30, 165);
  c.fillStyle = '#F26B8F'; c.font = '800 70px "Baloo 2"'; c.fillText('♥', w * .5 + 95, 150);
  const paw = (x, y, s) => { c.beginPath(); c.ellipse(x, y, 14 * s, 12 * s, 0, 0, 7); c.fill(); for (const [dx, dy] of [[-15, -16], [-5, -24], [6, -24], [16, -16]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, 5 * s, 6 * s, 0, 0, 7); c.fill(); } };
  c.fillStyle = '#C9763A'; for (let i = 0; i < 6; i++) paw((w * .78 + i * 75) % w, 150 - (i % 2) * 40, 1.1);
});
export function makeMug(fill = .7) {
  const g = new THREE.Group(), R = .165, Hh = .38, th = .014, pr = mugPrint();
  const outer = []; for (let i = 0; i <= 16; i++) { const v = i / 16; outer.push([R * (1 - .06 * (1 - v)) - .0 * v, .02 + v * (Hh - .03)]); }
  const ow = mesh(lathe(outer, 64), PHY({ map: pr, roughness: .12, clearcoat: 1, clearcoatRoughness: .04 }), g); ow.geometry.computeVertexNormals();
  mesh(lathe([[0, .012], [R - th - .01, .012], [R - th, .03], [R - th, Hh - .012]], 48), PHY({ color: 0xFBF8F2, roughness: .1, clearcoat: 1, side: THREE.DoubleSide }), g);
  mesh(new THREE.TorusGeometry(R - th / 2, th / 2 + .001, 10, 64), M.glaze, g, [0, Hh - .012, 0], [Math.PI / 2, 0, 0]);   // vành bo tròn
  mesh(lathe([[0, 0], [R * .86, 0], [R * .92, .006], [R * .925, .019], [R * .9, .021]], 48), PHY({ color: 0xD8CBB4, roughness: .8 }), g);   // đế mộc không men
  // quai: ống cong, tiết diện dẹt
  const hd = mesh(tube([[R - .01, .3, 0], [R + .07, .31, 0], [R + .13, .24, 0], [R + .13, .14, 0], [R + .07, .08, 0], [R - .01, .085, 0]], .022, 48, 12), M.glaze, g);
  hd.scale.z = .75;
  const water = mesh(new THREE.CircleGeometry(R - th - .002, 48), M.water, g, [0, .02 + fill * (Hh - .05), 0], [-Math.PI / 2, 0, 0], false);
  g.userData.water = water;
  // mảnh vỡ dựng sẵn (ẩn), dùng lúc cốc vỡ
  const shards = [], shardM = PHY({ map: pr, roughness: .12, clearcoat: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const a0 = i / 7 * Math.PI * 2 + hash(i) * .3, al = Math.PI * 2 / 7 * (.8 + hash(i + 3) * .3), y0 = hash(i + 5) * .12, y1 = Math.min(Hh, y0 + .16 + hash(i + 7) * .2);
    const sp = []; for (let k = 0; k <= 6; k++) { const v = k / 6; sp.push([R - th * .5, lerp(y0, y1, v) + Math.sin(k * 2.3 + i) * .015]); }
    const geo = new THREE.LatheGeometry(sp.map(([x, y]) => new THREE.Vector2(x, y)), 10, a0, al);
    const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (a0 + uv.getX(k) * al) / (Math.PI * 2), (geo.attributes.position.getY(k) - .02) / (Hh - .03)); geo.computeVertexNormals();
    const s = mesh(geo, shardM, null); s.visible = false; s.userData.mid = (y0 + y1) / 2; s.userData.a = a0 + al / 2; shards.push(s);
  }
  const hShard = mesh(hd.geometry, M.glaze, null); hShard.scale.z = .75; hShard.visible = false; shards.push(hShard);
  g.userData.shards = shards;
  return g;
}

// ================= GHẾ VĂN PHÒNG: nệm vải dệt, lưng tựa, tay ghế, ty hơi, chân sao 5 cánh, bánh xe =================
export function makeChair() {
  const g = new THREE.Group(), top = new THREE.Group(); g.add(top);
  // chân sao + bánh xe
  mesh(new THREE.CylinderGeometry(.2, .24, .22, 24), M.plasticBlack, g, [0, .52, 0]);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, arm = new THREE.Group(); arm.rotation.y = a; arm.position.y = .5; g.add(arm);
    mesh(RB(.18, .14, 1.25, .06), M.plasticBlack, arm, [0, -.02, .65], [.1, 0, 0]);
    mesh(new THREE.CylinderGeometry(.05, .05, .12, 12), M.chrome, arm, [0, -.18, 1.23]);
    const fork = mesh(RB(.2, .2, .26, .07), M.plasticBlack, arm, [0, -.3, 1.25]);
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(.13, .13, .06, 24), M.rubber, arm, [s * .07, -.33, 1.3], [0, 0, Math.PI / 2]); mesh(new THREE.CylinderGeometry(.05, .05, .065, 12), M.steelBlack, arm, [s * .07, -.33, 1.3], [0, 0, Math.PI / 2]); }
  }
  // ty hơi: ống crôm + vỏ xếp nếp
  mesh(new THREE.CylinderGeometry(.075, .075, 1.0, 20), M.chrome, top, [0, 1.15, 0]);
  for (let i = 0; i < 9; i++) mesh(new THREE.TorusGeometry(.12, .025, 8, 24), M.plasticBlack, g, [0, .65 + i * .05, 0], [Math.PI / 2, 0, 0]);
  mesh(RB(1.1, .14, 1.0, .05), M.steelBlack, top, [0, 1.65, 0]);   // mâm ghế
  mesh(RB(.12, .08, .6, .03), M.plasticBlack, top, [.55, 1.62, .25]);   // cần gạt
  // nệm ngồi: bo tròn dày, mép may viền
  const seat = mesh(RB(1.95, .34, 1.85, .15, 4), M.chairFab, top, [0, 1.88, .05]);
  mesh(new THREE.TorusGeometry(1, .016, 6, 64), M.chairFab, seat, [0, .16, 0], [Math.PI / 2, 0, 0]).scale.set(.93, .88, 1);
  // lưng tựa: thanh đỡ + đệm cong
  mesh(RB(.3, 1.2, .14, .05), M.plasticBlack, top, [0, 2.4, -.92], [-.12, 0, 0]);
  const back = new THREE.Group(); back.position.set(0, 3.45, -1.0); back.rotation.x = -.14; top.add(back);
  const bg = RB(1.85, 1.9, .32, .14, 4), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, bp.getZ(i) - x * x * .12); } bg.computeVertexNormals();
  mesh(bg, M.chairFab, back);
  mesh(RB(1.7, .5, .08, .04), M.chairFab, back, [0, -.35, .2], [.2, 0, 0]);   // gối đỡ thắt lưng
  // tay ghế
  for (const s of [-1, 1]) {
    mesh(RB(.12, .9, .22, .05), M.plasticBlack, top, [s * .98, 2.2, -.1]);
    mesh(RB(.3, .1, 1.05, .05), M.plasticBlack, top, [s * .98, 2.68, 0]);
    mesh(RB(.24, .06, .95, .03), PHY({ color: 0x2a2c30, roughness: .8 }), top, [s * .98, 2.75, 0]);
  }
  g.userData.top = top; g.userData.seatY = 2.05;
  return g;
}

// ================= SOFA: khung, nệm ngồi, nệm tựa, tay, chân gỗ, gối, chăn =================
export function makeSofa() {
  const g = new THREE.Group(), W = 7.2, D = 3.4;
  mesh(RB(W, .9, D, .14, 4), M.sofaFab, g, [0, .85, 0]);
  for (const x of [-W / 2 + .35, W / 2 - .35]) for (const z of [-D / 2 + .35, D / 2 - .35]) mesh(new THREE.CylinderGeometry(.09, .06, .42, 16), M.walnut, g, [x, .21, z]);
  for (const s of [-1, 1]) {
    mesh(RB(2.95, .6, 2.55, .24, 5), M.sofaFab, g, [s * 1.5, 1.58, .35]);   // nệm ngồi
    const bk = mesh(RB(2.95, 1.75, .78, .32, 5), M.sofaFab, g, [s * 1.5, 2.55, -1.22], [-.14, 0, 0]);   // nệm tựa
  }
  mesh(RB(W, 2.4, .6, .14, 3), M.sofaFab, g, [0, 1.6, -1.45]);
  for (const s of [-1, 1]) { mesh(RB(.62, 2.05, D, .26, 5), M.sofaFab, g, [s * (W / 2 - .31), 1.42, 0]); mesh(new THREE.TorusGeometry(.3, .022, 6, 32, Math.PI), M.sofaFab, g, [s * (W / 2 - .31), 2.2, D / 2 - .02], [0, 0, 0]); }
  // gối tựa có hoa văn
  const pil = RB(1.35, 1.35, .42, .2, 5), pp = pil.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / .68, y = pp.getY(i) / .68; pp.setZ(i, pp.getZ(i) * (1 - .55 * Math.max(x * x, y * y) ** 2)); } pil.computeVertexNormals();
  mesh(pil, M.pillowFab, g, [-2.75, 2.5, -.8], [-.2, .35, .12]);
  mesh(pil, M.pillowFab, g, [2.7, 2.5, -.8], [-.2, -.4, -.1]);
  g.userData.seatY = 1.88; return g;
}

// ================= CỬA RA VÀO: khung nẹp, cánh panô, tay nắm gạt, bản lề =================
export function makeDoor() {
  const outer = new THREE.Group(), DW = 3.6, DH = 8.3, T = .17;
  const pivot = new THREE.Group(); pivot.position.set(-DW / 2, 0, 0); outer.add(pivot);
  const slab = new THREE.Group(); slab.position.set(DW / 2, 0, 0); pivot.add(slab);
  mesh(RB(DW - .04, DH - .04, T, .02), M.doorPaint, slab, [0, DH / 2, 0]);
  for (const s of [-1, 1]) for (const [y, h] of [[2.0, 2.6], [5.6, 3.6]]) for (const x of [-.82, .82]) {
    mesh(RB(1.25, h, .06, .03), M.doorPaint, slab, [x, y, s * (T / 2 + .01)]);
    mesh(RB(1.05, h - .2, .04, .05, 4), M.doorPaint, slab, [x, y, s * (T / 2 + .045)]);
  }
  for (const s of [-1, 1]) {
    const hd = new THREE.Group(); hd.position.set(DW / 2 - .38, 3.9, s * (T / 2)); hd.rotation.y = s > 0 ? 0 : Math.PI; slab.add(hd);
    mesh(new THREE.CylinderGeometry(.16, .17, .04, 32), M.chrome, hd, [0, 0, .02], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(.05, .06, .16, 16), M.chrome, hd, [0, 0, .1], [Math.PI / 2, 0, 0]);
    mesh(tube([[0, 0, .17], [-.2, 0, .2], [-.5, -.01, .2], [-.58, -.04, .17]], .035, 24, 10), M.chrome, hd);
    mesh(new THREE.CylinderGeometry(.1, .1, .03, 24), M.chrome, hd, [0, -.6, .015], [Math.PI / 2, 0, 0]);
    mesh(RB(.03, .1, .02, .008), M.steelBlack, hd, [0, -.6, .035]);
  }
  for (const y of [1.2, 4.2, 7.2]) mesh(new THREE.CylinderGeometry(.05, .05, .5, 12), M.brass, pivot, [0, y, T / 2]);
  // khung nẹp
  const cas = M.doorPaint;
  for (const s of [-1, 1]) mesh(RB(.32, DH + .3, .12, .03), cas, outer, [s * (DW / 2 + .14), (DH + .3) / 2, .1]);
  mesh(RB(DW + .62, .32, .12, .03), cas, outer, [0, DH + .14, .1]);
  for (const s of [-1, 1]) mesh(RB(.1, DH, .7, .01), cas, outer, [s * (DW / 2 + .05), DH / 2, -.25]);
  mesh(RB(DW, .1, .7, .01), cas, outer, [0, DH + .05, -.25]);
  outer.userData.pivot = pivot; return outer;
}

// ================= TÚI XÁCH DA =================
export function makeBag() {
  const g = new THREE.Group(), geo = RB(1.7, 1.25, .55, .12, 5), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + .625) / 1.25; p.setX(i, p.getX(i) * (1 - .14 * y)); p.setZ(i, p.getZ(i) * (1 - .3 * y) * (1 + .08 * Math.sin(p.getX(i) * 2))); }
  geo.computeVertexNormals();
  mesh(geo, M.leather, g, [0, .65, 0]);
  const stitch = canvasTex(512, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(245,226,190,.95)'; c.lineWidth = 5; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(0, 16); c.lineTo(w, 16); c.stroke(); });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(1.5, .04), new THREE.MeshBasicMaterial({ map: stitch, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }), g, [0, 1.16, s * .205], [-.27 * s, s < 0 ? Math.PI : 0, 0], false);
  for (const s of [-1, 1]) {
    mesh(tube([[-.42, 1.22, s * .1], [-.38, 1.75, s * .08], [0, 1.95, s * .06], [.38, 1.75, s * .08], [.42, 1.22, s * .1]], .04, 40, 10), M.leather, g);
    for (const x of [-.42, .42]) mesh(new THREE.TorusGeometry(.06, .015, 8, 20), M.brass, g, [x, 1.24, s * .14]);
  }
  mesh(RB(.28, .1, .04, .02), M.brass, g, [0, 1.06, .28], [-.2, 0, 0]);
  return g;
}

// ================= ĐIỆN THOẠI: viền, màn hình sáng, cụm camera =================
export function makePhone() {
  const g = new THREE.Group();
  mesh(RB(.32, .66, .035, .05, 4), PHY({ color: 0x2f3440, metalness: .6, roughness: .3, clearcoat: 1 }), g);
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 520; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  const scrM = new THREE.MeshPhysicalMaterial({ color: 0x020203, roughness: .1, clearcoat: 1, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 1.2 });
  mesh(RB(.3, .64, .004, .045, 3), scrM, g, [0, 0, .019], [0, 0, 0], false);
  for (const [x, y] of [[-.07, .24], [-.07, .16]]) mesh(new THREE.CylinderGeometry(.03, .03, .012, 20), PHY({ color: 0x0c0c10, roughness: .05, clearcoat: 1 }), g, [x, y, -.022], [Math.PI / 2, 0, 0]);
  mesh(RB(.13, .2, .01, .03), PHY({ color: 0x3a404c, metalness: .5, roughness: .25 }), g, [-.07, .2, -.02]);
  g.userData.screen = scrM;
  g.userData.draw = (t, dot = 1) => {
    const c = sc.getContext('2d'), w = sc.width, h = sc.height;
    c.fillStyle = '#F4F6FA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2937'; c.font = '700 15px "Be Vietnam Pro"'; c.fillText('22:47', 18, 28); c.fillText('●●● 18%', w - 90, 28);
    c.fillStyle = '#2563EB'; c.fillRect(0, 44, w, 56); c.fillStyle = '#fff'; c.font = '800 22px "Be Vietnam Pro"'; c.fillText('Hộp thư (37)', 18, 80);
    const mails = ['Gấp: sửa lại báo cáo', 'Re: Re: Re: tiến độ', 'Họp lúc 7:30 sáng mai', 'Nhắc: hạn chót thứ Sáu', 'Fwd: bảng số liệu'];
    mails.forEach((m, i) => { const y = 112 + i * 76; c.fillStyle = '#fff'; c.fillRect(8, y, w - 16, 66); c.fillStyle = i < 3 ? '#DC2626' : '#94a3b8'; c.beginPath(); c.arc(28, y + 33, 7, 0, 7); c.fill(); c.fillStyle = '#111827'; c.font = '700 15px "Be Vietnam Pro"'; c.fillText(m, 46, y + 28); c.fillStyle = '#6b7280'; c.font = '600 12px "Be Vietnam Pro"'; c.fillText('Trưởng phòng · vừa xong', 46, y + 50); });
    if (dot > 0) {   // chấm đỏ nhảy nhót trên màn hình (liên tưởng)
      const x = w / 2 + Math.sin(t * 3.1) * 80 + Math.sin(t * 7.3) * 20, y = h * .55 + Math.cos(t * 2.3) * 140;
      const gr = c.createRadialGradient(x, y, 0, x, y, 26); gr.addColorStop(0, `rgba(255,40,40,${dot})`); gr.addColorStop(.35, `rgba(255,30,30,${.8 * dot})`); gr.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill();
    }
    st.needsUpdate = true;
  };
  g.userData.draw(0, 0); return g;
}

// ================= ĐÈN BÀN có khớp =================
export function makeLamp() {
  const g = new THREE.Group(), body = PHY({ color: 0xE9B44C, roughness: .35, clearcoat: .8, clearcoatRoughness: .2 });
  mesh(lathe([[0, 0], [.4, 0], [.42, .02], [.4, .08], [.12, .11], [0, .11]], 40), body, g);
  mesh(new THREE.CylinderGeometry(.06, .06, .03, 16), M.chrome, g, [.25, .12, 0]);
  const j1 = new THREE.Group(); j1.position.y = .12; j1.rotation.z = .25; g.add(j1);
  mesh(new THREE.SphereGeometry(.07, 16, 12), M.chrome, j1);
  mesh(new THREE.CylinderGeometry(.03, .03, 1.5, 12), body, j1, [0, .75, 0]);
  const j2 = new THREE.Group(); j2.position.y = 1.5; j2.rotation.z = -1.55; j1.add(j2);
  mesh(new THREE.SphereGeometry(.065, 16, 12), M.chrome, j2);
  mesh(new THREE.CylinderGeometry(.028, .028, 1.25, 12), body, j2, [0, .62, 0]);
  const head = new THREE.Group(); head.position.y = 1.25; head.rotation.z = -.9; j2.add(head);
  mesh(new THREE.SphereGeometry(.06, 16, 12), M.chrome, head);
  const shade = mesh(lathe([[.06, .1], [.12, .05], [.22, -.2], [.3, -.42], [.29, -.43], [.21, -.21], [.11, .04], [.05, .09]], 40), PHY({ color: 0xE9B44C, roughness: .35, clearcoat: .8, side: THREE.DoubleSide }), head, [0, -.08, 0]);
  const bulb = mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFF2D0 }), head, [0, -.32, 0], [0, 0, 0], false);
  g.userData.bulb = bulb; g.userData.head = head; return g;
}

// ================= CÂY: chậu đất nung, đất, lá có gân =================
function leafGeo(L = 1, Wd = .45, bend = .25) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(Wd, L * .2, Wd * .9, L * .7, 0, L); sh.bezierCurveTo(-Wd * .9, L * .7, -Wd, L * .2, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 16), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x / (Wd * 2.2) + .5, y / L); p.setZ(i, -bend * (y / L) ** 2 * L + Math.abs(x) * .25); }
  geo.computeVertexNormals(); return geo;
}
export function makePlant(size = 1, kind = 0) {
  const g = new THREE.Group(), s = size;
  const pot = mesh(lathe([[0, 0], [.42, 0], [.46, .05], [.55, .8], [.62, .82], [.63, .95], [.56, .97], [.54, .92], [0, .92]].map(([x, y]) => [x * s, y * s]), 48), M.terracotta, g);
  mesh(new THREE.CircleGeometry(.53 * s, 40), M.soil, g, [0, .88 * s, 0], [-Math.PI / 2, 0, 0]);
  mesh(lathe([[.43 * s, -.02], [.62 * s, -.02], [.66 * s, .04 * s], [.44 * s, .05 * s]], 48), PHY({ color: 0xB86040, roughness: .7 }), g);   // đĩa lót
  const n = kind ? 9 : 14, lm = kind ? M.leaf2 : M.leaf;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = kind ? .9 : .6 + hash(i) * .5, stem = new THREE.Group(); stem.position.set(0, .9 * s, 0); stem.rotation.y = a; g.add(stem);
    const L = (kind ? 1.6 : 1.1 + hash(i + 3) * .5) * s, tilt = .25 + hash(i + 7) * .7;
    const tip = [0, L * Math.cos(tilt) * r + .2 * s, L * Math.sin(tilt) * .9];
    mesh(tube([[0, 0, 0], [0, tip[1] * .55, tip[2] * .3], tip], .02 * s, 12, 5), PHY({ color: 0x5f8f4a, roughness: .6 }), stem);
    const lf = mesh(leafGeo((kind ? .9 : .65) * s * (.8 + hash(i + 2) * .4), (kind ? .5 : .32) * s, .2 * s), lm, stem, tip, [-.4 - tilt * .6, 0, (hash(i + 9) - .5) * .5]);
  }
  return g;
}

// ================= ĐỒ NHỎ TRÊN BÀN =================
export function makePen(col = 0x2A5BD7) {
  const g = new THREE.Group(), body = PHY({ color: col, roughness: .3, clearcoat: .8 });
  mesh(new THREE.CylinderGeometry(.028, .028, .5, 16), body, g, [0, .25, 0]);
  mesh(new THREE.CylinderGeometry(.028, .012, .08, 16), M.chrome, g, [0, -.04, 0]);
  mesh(new THREE.ConeGeometry(.012, .03, 10), M.steelBlack, g, [0, -.095, 0], [Math.PI, 0, 0]);
  mesh(new THREE.CylinderGeometry(.031, .031, .14, 16), body, g, [0, .45, 0]);
  mesh(RB(.012, .14, .02, .005), M.chrome, g, [0, .44, .035]);
  return g;
}
export function makePencil() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.024, .024, .55, 6), PHY({ color: 0xF2C230, roughness: .5 }), g, [0, .275, 0]);
  mesh(new THREE.ConeGeometry(.024, .07, 6), PHY({ color: 0xE8CFA0, roughness: .8 }), g, [0, -.035, 0], [Math.PI, 0, 0]);
  mesh(new THREE.ConeGeometry(.008, .02, 6), PHY({ color: 0x333333, roughness: .5 }), g, [0, -.065, 0], [Math.PI, 0, 0]);
  mesh(new THREE.CylinderGeometry(.026, .026, .05, 12), M.chrome, g, [0, .57, 0]);
  mesh(new THREE.CylinderGeometry(.025, .025, .05, 12), PHY({ color: 0xF29BB0, roughness: .8 }), g, [0, .61, 0]);
  return g;
}
export function makePenCup() {
  const g = new THREE.Group();
  mesh(lathe([[0, 0], [.16, 0], [.17, .02], [.17, .5], [.155, .5], [.155, .02], [0, .02]], 40), PHY({ color: 0x7FB8A4, roughness: .25, clearcoat: .8 }), g);
  const p1 = makePen(0x2A5BD7); p1.position.set(.04, .15, .03); p1.rotation.set(.12, 0, -.1); g.add(p1);
  const p2 = makePencil(); p2.position.set(-.05, .12, -.02); p2.rotation.set(-.1, 0, .14); g.add(p2);
  const p3 = makePen(0xE5484D); p3.position.set(-.02, .14, .06); p3.rotation.set(.2, 0, .05); g.add(p3);
  return g;
}
export function makeNotebook() {
  const g = new THREE.Group(), cover = T.mat(T.leather(0x2F5D50, [1, 1]), { bump: .8 });
  mesh(RB(.75, .02, 1.0, .01), cover, g, [0, .01, 0]);
  const edges = canvasTex(256, 32, (c, w, h) => { c.fillStyle = '#F7F1E3'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,130,100,.35)'; for (let y = 1; y < h; y += 2) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  mesh(RB(.72, .07, .97, .008), new THREE.MeshStandardMaterial({ map: edges, roughness: .9 }), g, [.01, .055, 0]);
  mesh(RB(.75, .02, 1.0, .01), cover, g, [0, .1, 0]);
  mesh(RB(.02, .125, 1.0, .006), PHY({ color: 0x1b1b1d, roughness: .7 }), g, [.28, .06, 0]);   // dây thun
  mesh(new THREE.PlaneGeometry(.04, .3), PHY({ color: 0xC0392B, roughness: .8, side: THREE.DoubleSide }), g, [-.1, .03, .6], [Math.PI / 2 - .3, 0, 0]);   // dây đánh dấu
  return g;
}
export function makeOutlet() {
  const g = new THREE.Group();
  mesh(RB(.5, .8, .05, .03), M.plasticWhite, g, [0, 0, .025]);
  for (const y of [.18, -.18]) {
    mesh(new THREE.CylinderGeometry(.13, .13, .02, 32), PHY({ color: 0xE6E3DC, roughness: .5 }), g, [0, y, .055], [Math.PI / 2, 0, 0]);
    for (const x of [-.045, .045]) mesh(new THREE.CylinderGeometry(.016, .016, .03, 10), PHY({ color: 0x0e0e10, roughness: .8 }), g, [x, y, .06], [Math.PI / 2, 0, 0]);
  }
  mesh(new THREE.CylinderGeometry(.02, .02, .01, 12), M.chrome, g, [0, 0, .056], [Math.PI / 2, 0, 0]);
  return g;
}
export function makeCable(pts, r = .018, col = 0xF0F0F0) { return mesh(tube(pts, r, 120, 8), PHY({ color: col, roughness: .45, clearcoat: .3 }), null); }
export function makeCharger() {
  const g = new THREE.Group();
  mesh(RB(.3, .3, .14, .05), M.plasticWhite, g, [0, 0, .12]);
  for (const x of [-.045, .045]) mesh(new THREE.CylinderGeometry(.014, .014, .06, 8), M.chrome, g, [x, 0, .03], [Math.PI / 2, 0, 0]);
  return g;
}
export function makeMouse() {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(.16, 32, 20); geo.scale(.85, .45, 1.25);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .25);
  geo.computeVertexNormals(); mesh(geo, PHY({ color: 0xE8E8EA, roughness: .35, clearcoat: .6 }), g, [0, .02, 0]);
  mesh(RB(.004, .03, .14, .002), PHY({ color: 0x9a9da3 }), g, [0, .085, -.1]);
  mesh(new THREE.CylinderGeometry(.018, .018, .03, 12), M.rubber, g, [0, .08, -.1], [0, 0, Math.PI / 2]);
  return g;
}
// cây lau nhà: cán nhôm, đầu lau sợi microfiber
export function makeMop() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.05, .05, 5.6, 16), M.alu, g, [0, 2.95, 0]);
  mesh(new THREE.CylinderGeometry(.065, .065, .8, 16), PHY({ color: 0x3E7CB1, roughness: .6 }), g, [0, 5.5, 0]);
  mesh(RB(.3, .16, .3, .06), PHY({ color: 0x3E7CB1, roughness: .4, clearcoat: .5 }), g, [0, .2, 0]);
  const fib = T.mat(T.weave(0x9FB7C9, [1, 3], 160, 0x8AA6BA), { bump: 4 });
  const pad = RB(1.6, .14, .45, .07, 4), pp = pad.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, pp.getY(i) + Math.sin(pp.getX(i) * 9) * .015);
  pad.computeVertexNormals(); mesh(pad, fib, g, [0, .07, 0]);
  for (let i = 0; i < 40; i++) { const s = mesh(new THREE.CapsuleGeometry(.018, .12, 3, 6), fib, g, [-.78 + i * .04, .05, (i % 2 ? .23 : -.23) + (hash(i) - .5) * .03], [Math.PI / 2 + (hash(i + 4) - .5) * .5, 0, (hash(i + 1) - .5) * .4]); }
  return g;
}
// sách trên kệ
export function makeBook(w, h, d, col, title) {
  const tex = canvasTex(128, 512, (c, W, H) => {
    c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, W, 6); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, H - 6, W, 6);
    c.fillStyle = 'rgba(255,236,190,.9)'; c.fillRect(0, 50, W, 6); c.fillRect(0, H - 70, W, 6);
    c.save(); c.translate(W / 2 + 10, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = '#FFF4DC'; c.font = '800 40px "Baloo 2"'; c.textAlign = 'center'; c.fillText(title, 0, 0); c.restore();
  });
  const pg = canvasTex(64, 64, (c, W, H) => { c.fillStyle = '#F4EBD8'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(140,120,90,.3)'; for (let x = 0; x < W; x += 2) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } });
  const pm = new THREE.MeshStandardMaterial({ map: pg, roughness: .9 }), cm = PHY({ color: col, roughness: .6, clearcoat: .2 }), sm = PHY({ map: tex, roughness: .55, clearcoat: .2 });
  const b = mesh(RB(w, h, d, .012, 2), [cm, cm, cm, cm, cm, cm], null);
  const spine = mesh(new THREE.PlaneGeometry(w * .98, h * .98), sm, b, [0, 0, d / 2 + .002], [0, 0, 0], false);
  spine.rotation.z = 0; mesh(RB(w * .9, h * .96, d * .97, .006, 1), pm, b, [0, 0, -.01]);
  return b;
}
