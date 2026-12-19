import * as THREE from 'three';
import * as M from './materials.js';

// Sân nhà bà Tư (z từ -9 đến 0) nối với hẻm (z từ 0 đến 42). Mọi thứ có khối thật + chất liệu có độ lồi lõm.
export const YARD = { z0: -9, z1: 0, hw: 5 };
export const ALLEY = { hw: 3.2, len: 42 };

const cache = new Map();
function mat(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });

export function buildWorld() {
  const root = new THREE.Group();
  const out = { root, windowLit: [], bulbMats: [], flames: [], candleLights: [], warmLights: [], lampMats: [] };

  const add = (geo, m, x = 0, y = 0, z = 0, { rot, shadow = true, parent = root } = {}) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); if (rot) mesh.rotation.set(...rot);
    mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const box = (w, h, d, m, x, y, z, o) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, o);
  const cyl = (rt, rb, h, m, x, y, z, o) => add(new THREE.CylinderGeometry(rt, rb, h, 16), m, x, y, z, o);
  const sph = (r, m, x, y, z, o) => add(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, o);

  const plasterMat = (rgb, w, h, seed) => mat(`pl${rgb}${w.toFixed(0)}${h.toFixed(0)}${seed}`, () => M.pbr(M.plaster(rgb, seed), { rx: Math.max(1, w / 3), ry: Math.max(1, h / 3), bump: 2.2 }));
  const PAL = [[232, 206, 158], [196, 214, 190], [222, 176, 150], [186, 200, 226], [236, 224, 196], [214, 170, 180], [170, 200, 200]];

  // ---------- mặt đất ----------
  const tileMat = M.pbr(M.cementTiles(), { rx: 10 / 1.6, ry: 9 / 1.6, bump: 2.4 });
  add(new THREE.PlaneGeometry(10, 9), tileMat, 0, 0, -4.5, { rot: [-Math.PI / 2, 0, 0], shadow: false });
  const roadMat = M.pbr(M.asphalt(), { rx: 2.2, ry: 14, bump: 3, rough: 1 });
  add(new THREE.PlaneGeometry(ALLEY.hw * 2, ALLEY.len + 4), roadMat, 0, 0, ALLEY.len / 2 + 0.5, { rot: [-Math.PI / 2, 0, 0], shadow: false });
  const concMat = (w, h) => mat(`cc${w}${h}`, () => M.pbr(M.concrete(), { rx: w / 2, ry: h / 2, bump: 2 }));
  for (const s of [-1, 1]) box(0.7, 0.14, ALLEY.len, concMat(1, 20), s * (ALLEY.hw - 0.35), 0.07, ALLEY.len / 2 + 0.5);   // vỉa hè

  // ---------- nhà bà Tư (mặt tiền) ----------
  const house = plasterMat([228, 196, 150], 10, 7, 4);
  const doorW = 2.2, doorH = 2.8;
  box((10 - doorW) / 2, 7, 0.45, house, -(10 + doorW) / 4, 3.5, YARD.z0);
  box((10 - doorW) / 2, 7, 0.45, house, (10 + doorW) / 4, 3.5, YARD.z0);
  box(doorW, 7 - doorH, 0.45, house, 0, doorH + (7 - doorH) / 2, YARD.z0);
  const woodM = M.pbr(M.wood([120, 78, 46], 7), { rx: 1, ry: 1, bump: 2.5 });
  for (const s of [-1, 1]) { box(0.16, doorH, 0.3, woodM, s * (doorW / 2 + 0.08), doorH / 2, YARD.z0 + 0.05); }
  box(doorW + 0.4, 0.16, 0.3, woodM, 0, doorH + 0.08, YARD.z0 + 0.05);
  const step = box(10, 0.16, 2.0, concMat(10, 2), 0, 0.08, YARD.z0 + 1.2);                              // thềm
  // nội thất nhìn qua cửa: gian thờ ấm ánh nến
  box(doorW + 2, 0.05, 4, M.pbr(M.cementTiles(), { rx: 2, ry: 2.5, bump: 2 }), 0, 0.03, YARD.z0 - 2.2, { shadow: false });
  box(doorW + 3, 6, 0.2, plasterMat([200, 170, 130], 5, 6, 8), 0, 3, YARD.z0 - 4.2);
  box(0.2, 6, 4.2, plasterMat([200, 170, 130], 4, 6, 9), -(doorW / 2 + 1.4), 3, YARD.z0 - 2.1);
  box(0.2, 6, 4.2, plasterMat([200, 170, 130], 4, 6, 9), (doorW / 2 + 1.4), 3, YARD.z0 - 2.1);
  box(doorW + 3, 0.2, 4.2, plasterMat([180, 150, 110], 5, 4, 10), 0, doorH + 0.9, YARD.z0 - 2.1);
  // bàn thờ
  box(1.8, 0.9, 0.7, woodM, 0, 0.45, YARD.z0 - 3.5);
  box(1.9, 0.05, 0.8, std(0x6a1f1f, { roughness: 0.5 }), 0, 0.92, YARD.z0 - 3.5);                  // khăn đỏ
  box(0.5, 0.65, 0.05, std(0x1a1a1a, { roughness: 0.3 }), 0, 1.35, YARD.z0 - 3.6);                 // khung ảnh
  box(0.42, 0.55, 0.02, std(0xcfc6b4, { roughness: 0.6 }), 0, 1.35, YARD.z0 - 3.57);
  cyl(0.14, 0.12, 0.12, std(0x9a7a3a, { metalness: 0.8, roughness: 0.35 }), 0, 0.99, YARD.z0 - 3.3);  // bát hương
  for (let i = 0; i < 7; i++) { cyl(0.004, 0.004, 0.32, std(0x8a5a2a), -0.05 + i * 0.017, 1.17, YARD.z0 - 3.3, { shadow: false }); sph(0.008, new THREE.MeshBasicMaterial({ color: 0xff7a3a }), -0.05 + i * 0.017, 1.33, YARD.z0 - 3.3, { shadow: false }); }
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffc060 }); out.bulbMats.push(flameM);
  for (const s of [-1, 1]) {
    cyl(0.05, 0.05, 0.3, std(0xcc2222, { roughness: 0.5 }), s * 0.6, 1.1, YARD.z0 - 3.4);
    const f = sph(0.04, flameM, s * 0.6, 1.3, YARD.z0 - 3.4, { shadow: false }); f.scale.y = 1.6; out.flames.push(f);
    const L = new THREE.PointLight(0xffa850, 5, 7, 1.6); L.position.set(s * 0.6, 1.4, YARD.z0 - 3.2); root.add(L); out.candleLights.push(L);
  }
  for (const s of [-1, 1]) { const fr = [0xe8c84a, 0xe86a3a, 0x6ac85a]; for (let i = 0; i < 6; i++) sph(0.07, std(fr[i % 3], { roughness: 0.6 }), s * 0.95 + (i % 3) * 0.09 - 0.09, 1.0 + (i > 2 ? 0.1 : 0.01), YARD.z0 - 3.5 + (i > 2 ? 0.05 : 0)); }

  // ---------- tường bên sân ----------
  for (const s of [-1, 1]) {
    box(0.4, 6.5, 9.3, plasterMat(PAL[s > 0 ? 3 : 1], 9, 6, 20 + s), s * YARD.hw, 3.25, -4.5);
    box(0.5, 0.2, 9.4, concMat(1, 9), s * YARD.hw, 6.55, -4.5);
  }

  // ---------- rạp bạt, cột, đèn dây ----------
  const tarpM = M.pbr(M.tarp(), { rx: 3, ry: 3, bump: 1.2, rough: 1 }); tarpM.side = THREE.DoubleSide;
  const tg = new THREE.PlaneGeometry(10, 9, 24, 20); const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) / 5, y = tp.getY(i) / 4.5; tp.setZ(i, -0.55 * (1 - x * x) * (1 - y * y)); }
  tg.computeVertexNormals();
  out.tarp = add(tg, tarpM, 0, 4.2, -4.5, { rot: [-Math.PI / 2, 0, 0] });
  const poleM = std(0x8a8f96, { metalness: 0.7, roughness: 0.4 });
  for (const x of [-4.7, 4.7]) for (const z of [-0.4, -8.6]) cyl(0.05, 0.05, 4.2, poleM, x, 2.1, z);
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xfff0b8 }); out.bulbMats.push(bulbM);
  const wireM = std(0x15131a, { roughness: 0.6 });
  const tube = (pts, r = 0.012) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 6, r, 5), wireM, 0, 0, 0, { shadow: false });
  for (let row = 0; row < 4; row++) {
    const z = -1.2 - row * 2.2, pts = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(-4.7 + 9.4 * t, 3.9 - Math.sin(Math.PI * t) * 0.45, z)); }
    tube(pts);
    for (let k = 1; k < 10; k++) { const p = pts[k]; sph(0.06, bulbM, p.x, p.y - 0.12, p.z, { shadow: false }); }
  }
  for (const [x, z] of [[-2.5, -2], [2.5, -2], [0, -5.5], [-2.5, -7], [2.5, -7]]) { const L = new THREE.PointLight(0xffb868, 7, 10, 1.7); L.position.set(x, 3.4, z); root.add(L); out.warmLights.push(L); }
  // đèn lồng đỏ
  const lanM = new THREE.MeshBasicMaterial({ color: 0xff3a2a }); out.bulbMats.push(lanM);
  for (const [x, z] of [[-3.5, -1.5], [3.5, -1.5], [-3.5, -6.5], [3.5, -6.5]]) { const l = sph(0.26, lanM, x, 3.5, z, { shadow: false }); l.scale.y = 1.3; cyl(0.01, 0.01, 0.5, wireM, x, 4.0, z, { shadow: false }); }

  // ---------- bàn tiệc, ghế nhựa ----------
  const clothM = M.pbr(M.cloth([244, 240, 232]), { rx: 3, ry: 1, bump: 1.2 });
  const cloth2 = M.pbr(M.cloth([205, 60, 52]), { rx: 3, ry: 1, bump: 1.2 });
  const stoolCols = [0xe5484d, 0x3b82d6, 0xf2c14e, 0x3fae6b];
  const stool = (x, z, c, parent = root) => { const m = std(c, { roughness: 0.4 }); cyl(0.2, 0.17, 0.3, m, x, 0.3, z, { parent }); cyl(0.22, 0.22, 0.04, m, x, 0.47, z, { parent }); };
  const table = (x, z, len, cl) => {
    box(len, 0.06, 1.0, cl, x, 0.78, z); box(len + 0.04, 0.4, 1.04, cl, x, 0.55, z);                  // mặt bàn + khăn rủ
    for (const dx of [-len / 2 + 0.1, len / 2 - 0.1]) box(0.06, 0.75, 0.9, std(0x777777, { metalness: 0.6 }), x + dx, 0.38, z);
    const dishes = [0xf4f0e8, 0xdcb06a, 0xc8553a, 0x6ab85a];
    for (let i = 0; i < Math.floor(len / 0.7); i++) {
      const px = x - len / 2 + 0.45 + i * 0.7;
      cyl(0.22, 0.2, 0.04, std(0xf6f2ea, { roughness: 0.3 }), px, 0.83, z - 0.15); sph(0.16, std(dishes[i % 4], { roughness: 0.7 }), px, 0.9, z - 0.15).scale.y = 0.55;
      cyl(0.09, 0.08, 0.1, std(0xf6f2ea, { roughness: 0.3 }), px + 0.2, 0.86, z + 0.22);
    }
    for (let i = 0; i < 3; i++) cyl(0.045, 0.045, 0.28, std(i % 2 ? 0x2a7a3a : 0x8a5a1a, { roughness: 0.25, transparent: true, opacity: 0.85 }), x - len / 2 + 0.6 + i * 0.9, 0.94, z + 0.3);
  };
  const _n0 = root.children.length;
  table(-2.4, -3.0, 3.6, clothM); table(2.6, -3.4, 3.2, cloth2); table(-2.2, -6.4, 3.0, cloth2);
  for (let i = 0; i < 5; i++) { stool(-3.6 + i * 0.75, -2.1, stoolCols[i % 4]); stool(-3.6 + i * 0.75, -3.9, stoolCols[(i + 1) % 4]); }
  for (let i = 0; i < 4; i++) { stool(1.4 + i * 0.75, -2.5, stoolCols[(i + 2) % 4]); stool(1.4 + i * 0.75, -4.3, stoolCols[(i + 3) % 4]); }
  out.banquet = new THREE.Group(); root.add(out.banquet); root.children.slice(_n0, -1).forEach((o) => out.banquet.add(o));

  // ---------- phố hẻm hai bên ----------
  const signTex = (text, bg, fg = '#fff') => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.fillStyle = fg; g.font = '900 64px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const signs = [['CÀ PHÊ', '#c2352f'], ['SỬA XE', '#1f5fa8'], ['TẠP HÓA', '#d4591f'], ['BÁNH MÌ', '#a82a2a'], ['PHỞ BÒ', '#7a2a8a'], ['GIẶT ỦI', '#1f7a4f']];
  const winDark = std(0x16233a, { roughness: 0.12, metalness: 0.3 });
  const winLit = new THREE.MeshStandardMaterial({ color: 0x2a2010, emissive: 0xffc070, emissiveIntensity: 1.2, roughness: 0.3 }); out.windowLit.push(winLit);
  const frameM = std(0x2a2630, { roughness: 0.5, metalness: 0.4 });
  const railM = std(0x23202a, { roughness: 0.4, metalness: 0.7 });
  const acM = std(0xd8dde2, { roughness: 0.55 }), pipeM = std(0x8a8f96, { roughness: 0.4, metalness: 0.6 });
  const shutterM = (w) => mat('sh' + w, () => M.pbr(M.shutter(), { rx: w / 3, ry: 1, bump: 2.6, rough: 1, metal: 0.4 }));
  const lc = { s: 11 }; const rnd = () => ((lc.s = (lc.s * 16807) % 2147483647) / 2147483647);
  for (const side of [-1, 1]) {
    let z = 0.2, bi = 0;
    while (z < ALLEY.len) {
      const w = 4.0 + rnd() * 1.6, h = 9 + Math.floor(rnd() * 5) * 1.2, cz = z + w / 2, xf = side * ALLEY.hw;     // xf: mặt tiền
      const wallM = plasterMat(PAL[(bi * 3 + (side > 0 ? 2 : 0)) % PAL.length], w, h, bi * 7 + (side > 0 ? 3 : 1));
      box(5, h, w, wallM, side * (ALLEY.hw + 2.5), h / 2, cz);
      // mặt tiền thật: ốp phẳng mỏng để vữa lộ rõ lồi lõm
      const face = box(0.12, h, w - 0.04, wallM, xf - side * 0.06, h / 2, cz);
      // tầng trệt: cửa cuốn + bảng hiệu
      const sw = w * 0.72; box(0.14, 2.7, sw, shutterM(sw), xf - side * 0.18, 1.35, cz); box(0.2, 0.14, sw + 0.3, frameM, xf - side * 0.2, 2.78, cz);
      const [txt, bg] = signs[(bi + (side > 0 ? 2 : 0)) % signs.length]; const sg = box(0.1, 0.62, 1.9, new THREE.MeshStandardMaterial({ map: signTex(txt, bg), emissiveMap: signTex(txt, bg), emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }), xf - side * 0.3, 3.35, cz);
      out.lampMats.push(sg.material);
      // tầng trên: cửa sổ, ban công, lan can, điều hòa
      const floors = Math.floor((h - 3.6) / 2.4);
      for (let f = 0; f < floors; f++) {
        const y = 4.5 + f * 2.4;
        box(0.9, 0.14, w * 0.92, concMat(1, 5), xf - side * 0.5, y - 0.9, cz);                                           // sàn ban công
        box(0.05, 0.05, w * 0.92, railM, xf - side * 0.95, y - 0.0, cz); box(0.05, 0.05, w * 0.92, railM, xf - side * 0.95, y - 0.85, cz);
        for (let b = 0; b < Math.floor(w / 0.16); b++) box(0.025, 0.85, 0.025, railM, xf - side * 0.95, y - 0.42, z + 0.25 + b * 0.16);
        const lit = rnd() > 0.45;
        for (const wz of [-w * 0.22, w * 0.22]) {
          box(0.12, 1.3, 0.9, frameM, xf - side * 0.1, y + 0.55, cz + wz); box(0.05, 1.18, 0.78, rnd() > 0.5 ? winLit : winDark, xf - side * 0.17, y + 0.55, cz + wz);
          box(0.2, 0.06, 1.05, concMat(1, 1), xf - side * 0.2, y - 0.1, cz + wz);                                         // bệ cửa
        }
        if (rnd() > 0.6) box(0.45, 0.4, 0.7, acM, xf - side * 0.35, y + 0.25, cz + w * 0.3);                              // máy lạnh
        if (rnd() > 0.55) { const lm = M.pbr(M.cloth([230 * rnd() + 25, 120 * rnd() + 80, 140 * rnd() + 80]), { rx: 1, ry: 1, bump: 1 }); for (let q = 0; q < 3; q++) box(0.03, 0.55, 0.38, lm, xf - side * 0.95, y - 0.42 + 0.35, z + 0.8 + q * 0.5); }  // quần áo phơi
        if (rnd() > 0.6) { sph(0.16, std(0x2f7a3a, { roughness: 0.9 }), xf - side * 0.8, y + 0.2, cz - w * 0.3); cyl(0.12, 0.09, 0.2, std(0xb85a2a, { roughness: 0.9 }), xf - side * 0.8, y - 0.8, cz - w * 0.3); }
      }
      cyl(0.04, 0.04, h, pipeM, xf - side * 0.1, h / 2, z + 0.1);                                                             // ống nước
      box(0.2, 0.9, 0.5, std(0x777777, { metalness: 0.6 }), xf - side * 0.12, 1.6, z + w - 0.4);                              // hộp điện
      box(0.3, 0.25, 0.5, concMat(1, 1), xf - side * 0.15, h + 0.1, cz);                                                      // mái đua
      z += w + 0.05; bi++;
    }
  }

  // ---------- dây điện chằng chịt, cột điện, đèn đường ----------
  for (let i = 0; i < 26; i++) {
    const z = 1 + i * 1.5 + rnd() * 0.5, y0 = 5.5 + rnd() * 4.5, pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(-ALLEY.hw + 0.3 + (2 * ALLEY.hw - 0.6) * t, y0 - Math.sin(Math.PI * t) * (0.4 + rnd() * 0.5), z + (rnd() - 0.5) * 0.1)); }
    tube(pts, 0.012 + rnd() * 0.012);
  }
  const lampBulb = new THREE.MeshBasicMaterial({ color: 0xffe2a0 }); out.bulbMats.push(lampBulb);
  for (const [s, z] of [[-1, 6], [1, 16], [-1, 26], [1, 36]]) {
    cyl(0.07, 0.09, 6.5, std(0x6a6a70, { metalness: 0.8, roughness: 0.5 }), s * (ALLEY.hw - 0.2), 3.25, z);
    box(1.1, 0.06, 0.1, std(0x6a6a70, { metalness: 0.8 }), s * (ALLEY.hw - 0.75), 6.4, z); sph(0.16, lampBulb, s * (ALLEY.hw - 1.2), 6.3, z, { shadow: false });
    const L = new THREE.PointLight(0xffd090, 10, 12, 1.6); L.position.set(s * (ALLEY.hw - 1.2), 6.0, z); root.add(L); out.warmLights.push(L);
  }
  // xe máy, thùng rác, chậu cây, ghế nhựa dọc hẻm
  const bikeM = [0xc0392b, 0x2c3e50, 0xd4a017, 0x27ae60];
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, z = 4 + i * 4.2, x = s * (ALLEY.hw - 0.9), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2 + (i % 3) * 0.05; root.add(g);
    for (const wz of [-0.55, 0.55]) { const w = cyl(0.26, 0.26, 0.1, std(0x151515, { roughness: 0.9 }), 0, 0.26, wz, { rot: [0, 0, Math.PI / 2], parent: g }); }
    box(0.28, 0.3, 1.1, std(bikeM[i % 4], { roughness: 0.35, metalness: 0.2 }), 0, 0.52, 0, { parent: g }); box(0.3, 0.1, 0.5, std(0x151515), 0, 0.72, -0.1, { parent: g }); box(0.5, 0.06, 0.06, std(0x555555), 0, 0.95, 0.5, { parent: g });
  }
  for (let i = 0; i < 7; i++) { const s = i % 2 ? -1 : 1, z = 7 + i * 5; cyl(0.28, 0.24, 0.7, std(0x2e6a3a, { roughness: 0.6 }), s * (ALLEY.hw - 0.5), 0.35, z); for (let k = 0; k < 4; k++) stool(s * (ALLEY.hw - 0.6) - s * (0.55 + k * 0.4), z + 1.4, stoolCols[(i + k) % 4]); }

  // ---------- trăng, sao ----------
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xeaf0ff })); moon.position.set(-12, 28, ALLEY.len + 20); root.add(moon); out.moon = moon;
  return out;
}
