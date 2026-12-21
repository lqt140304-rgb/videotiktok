// Bối cảnh: phòng khách + phòng ngủ thông nhau, lồng chuột chi tiết, bầu trời ngoài cửa sổ đổi theo giờ.
import { THREE, lerp, clamp, rng } from './common.js';
import { wood, fabric, knit, paint, rug, paperBed, ceramic, brushed, noiseCanvas, label, mat, tex, cv, speckle } from './tex.js';
import { roundBox } from './sen.js';

const R = rng(2024);
const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; };
const rb = (w, h, d, r) => roundBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
export const ROOM = { x0: -3.6, x1: 3.6, z0: -3, z1: 3.2, h: 2.8, win: { x: .6, w: 1.8, y0: .85, y1: 2.35 }, bed: { x1: 8.2, z0: -3, z1: .8 }, door: { z0: -1.7, z1: -.75 }, entry: { z0: 1.7, z1: 2.6 } };

// ================= vật liệu dùng chung =================
const M = {};
function materials() {
  const [fc, fb] = wood('#B98556', '70,38,15', 11, 8, 1024); M.floor = mat(fc, fb, { rough: .55, bump: 1.5, physical: true, clearcoat: .25, clearcoatRoughness: .4 }, [2.4, 2.4]);
  const [wc, wb] = wood('#C08A5A', '60,30,10', 12); M.wood = mat(wc, wb, { rough: .6, bump: 1 }, [1.5, 1.5]);
  const [dc, db] = wood('#7A5236', '30,15,5', 13); M.darkWood = mat(dc, db, { rough: .55, bump: 1 }, [1.5, 1.5]);
  const [lc, lb] = wood('#E2C49A', '110,70,30', 14); M.lightWood = mat(lc, lb, { rough: .65, bump: 1.2 }, [4, 4]);
  const [pc, pb] = paint('#F3E6D0', 3); M.wall = mat(pc, pb, { rough: .95, bump: .6 }, [.5, .5]);
  const [p2, p2b] = paint('#E5DDF0', 4); M.wallBed = mat(p2, p2b, { rough: .95, bump: .6 }, [.5, .5]);
  const [p3, p3b] = paint('#D9C7A8', 5); M.wallOut = mat(p3, p3b, { rough: 1, bump: 1.2 }, [.6, .6]);
  const [ec, eb] = paint('#FFFDF7', 6); M.white = mat(ec, eb, { rough: .5, bump: .3 }, [1, 1]);
  const [sc, sb] = fabric('#8FAE9A', 21, 6); M.sofa = mat(sc, sb, { rough: .95, bump: 1.4, physical: true, sheen: .8, sheenColor: 0xDDF0E2, sheenRoughness: .6 }, [2.5, 2.5]);
  const [cc, cb] = fabric('#F0B8A8', 22, 5); M.cushion = mat(cc, cb, { rough: .95, bump: 1.2, physical: true, sheen: .8, sheenColor: 0xFFE2DA }, [3, 3]);
  const [c2, c2b] = fabric('#F4E3C3', 23, 5); M.cushion2 = mat(c2, c2b, { rough: .95, bump: 1.2, physical: true, sheen: .7, sheenColor: 0xFFF6E8 }, [3, 3]);
  const [kc, kb] = knit('#E9D3A8', 256, 20); M.throw = mat(kc, kb, { rough: 1, bump: 2, physical: true, sheen: 1, sheenColor: 0xFFF0D0 }, [3, 3]);
  const [rc, rbm] = rug(); M.rug = mat(rc, rbm, { rough: 1, bump: 2.5, physical: true, sheen: 1, sheenColor: 0xFFF2DD }, [1, 1]);
  const [bc, bb] = paperBed(); M.bed = mat(bc, bb, { rough: 1, bump: 2 }, [3, 3]);
  const [cc2, ccb] = ceramic('#F6EFE4', '#E88F8F'); M.bowl = mat(cc2, ccb, { rough: .18, bump: .2, physical: true, clearcoat: 1, clearcoatRoughness: .08 }, [1, 1]);
  const [hc, hb] = wood('#D9A86C', '120,70,25', 15, 0, 512); M.house = mat(hc, hb, { rough: .7, bump: 2.5 }, [3, 3]);
  const [hr, hrb] = wood('#B8794A', '70,35,10', 16, 6, 512); M.roof = mat(hr, hrb, { rough: .7, bump: 2.5 }, [3, 3]);
  M.metal = new THREE.MeshStandardMaterial({ color: 0xE8EBEF, metalness: .95, roughness: .22, map: tex(brushed(), [1, 8]) });
  M.plastic = new THREE.MeshPhysicalMaterial({ color: 0xA7DCCB, roughness: .35, clearcoat: .6, bumpMap: tex(noiseCanvas(256, .2), [6, 6], false), bumpScale: .3 });
  M.wheel = new THREE.MeshPhysicalMaterial({ color: 0xBFE3FF, roughness: .12, transparent: true, opacity: .42, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xE8F4FF, roughness: .04, transparent: true, opacity: .12, metalness: 0, clearcoat: 1, depthWrite: false });
  const [cu, cub] = fabric('#FFF7EC', 24, 4); M.curtain = mat(cu, cub, { rough: .9, bump: .8, physical: true, sheen: .7, sheenColor: 0xFFFFFF, transparent: true, opacity: .92, side: THREE.DoubleSide }, [2, 2]);
  const [bl, blb] = knit('#C9D8F0', 256, 24); M.blanket = mat(bl, blb, { rough: 1, bump: 2.5, physical: true, sheen: 1, sheenColor: 0xEEF4FF }, [4, 4]);
  const [pl, plb] = fabric('#FFFFFF', 25, 4); M.pillow = mat(pl, plb, { rough: .95, bump: 1, physical: true, sheen: .6, sheenColor: 0xFFFFFF }, [3, 3]);
  const [sh, shb] = fabric('#F2D9E6', 26, 3, 512, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(R() * w, R() * h, 6, 0, 7); g.fill(); } }); M.sheet = mat(sh, shb, { rough: .95, bump: .8, physical: true, sheen: .6 }, [3, 3]);
  M.leaf = new THREE.MeshStandardMaterial({ color: 0x3E7D4A, roughness: .55, side: THREE.DoubleSide, bumpMap: tex(noiseCanvas(128, .3), [2, 2], false), bumpScale: .5 });
  M.pot = mat(...ceramic('#D8B89A', '#B97A5C'), { rough: .6, bump: 1 }, [1, 1]);
  M.lampShade = new THREE.MeshStandardMaterial({ color: 0xFFF1D6, roughness: .9, side: THREE.DoubleSide, emissive: 0xFFC77A, emissiveIntensity: 0, map: tex(fabric('#FFF4DE', 27, 3, 256)[0], [3, 2]) });
  M.black = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: .5, metalness: .4 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xC9A15B, roughness: .3, metalness: .9 });
}
// ================= bầu trời / cảnh ngoài cửa sổ =================
function skyCanvas(kind) {
  return cv(1024, 640, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h), S = {
      day: ['#6FB6EA', '#A9D6F2', '#DCEFF8'], dusk: ['#6A5BA8', '#E98A7A', '#FFC98A'], sunset: ['#4E5FA8', '#F08C6A', '#FFD08A'], night: ['#0B1330', '#1C2A55', '#34406E'], morning: ['#A6CBEA', '#E7E3F0', '#FFE9D2'], evening: ['#2C3570', '#8A5A8E', '#E7957A']
    }[kind];
    grd.addColorStop(0, S[0]); grd.addColorStop(.55, S[1]); grd.addColorStop(1, S[2]); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const r = rng(kind.length * 7);
    if (kind === 'night') { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,240,${.3 + r() * .7})`; const s = r() < .1 ? 2.5 : 1.2; g.fillRect(r() * w, r() * h * .7, s, s); } const mg = g.createRadialGradient(720, 150, 10, 720, 150, 120); mg.addColorStop(0, 'rgba(255,250,220,.6)'); mg.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = mg; g.fillRect(500, 0, 450, 350); g.fillStyle = '#FFF8DC'; g.beginPath(); g.arc(720, 150, 42, 0, 7); g.fill(); g.fillStyle = 'rgba(200,190,160,.4)'; g.beginPath(); g.arc(708, 140, 9, 0, 7); g.arc(735, 165, 6, 0, 7); g.fill(); }
    else { for (let i = 0; i < 9; i++) { const cx = r() * w, cy = 60 + r() * 230, s = 30 + r() * 50; g.fillStyle = kind === 'day' ? 'rgba(255,255,255,.85)' : kind === 'morning' ? 'rgba(255,255,255,.7)' : 'rgba(255,190,170,.55)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (k - 2.5) * s * .6, cy + Math.sin(k * 1.7) * s * .25, s * (.5 + r() * .4), 0, 7); g.fill(); } } }
    if (kind === 'dusk' || kind === 'sunset' || kind === 'evening') { const sg = g.createRadialGradient(300, h * .72, 10, 300, h * .72, 220); sg.addColorStop(0, 'rgba(255,230,170,.95)'); sg.addColorStop(1, 'rgba(255,180,120,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h); }
    // tòa nhà và cây xa
    const bcol = { day: '#8FA7BC', dusk: '#5B4E78', sunset: '#5A5480', night: '#121A33', morning: '#A8B4C8', evening: '#3D3760' }[kind];
    for (let i = 0; i < 16; i++) { const bw = 40 + r() * 70, bh = 90 + r() * 200, x = i * 66 - 20; g.fillStyle = bcol; g.fillRect(x, h - bh, bw, bh); for (let yy = h - bh + 12; yy < h - 10; yy += 18) for (let xx = x + 6; xx < x + bw - 8; xx += 14) { const lit = kind === 'night' ? r() < .3 : kind === 'evening' || kind === 'dusk' ? r() < .25 : false; g.fillStyle = lit ? 'rgba(255,214,140,.9)' : 'rgba(255,255,255,.12)'; g.fillRect(xx, yy, 7, 9); } }
    const tcol = { day: '#5E8F5A', dusk: '#3F3A5A', sunset: '#40405F', night: '#0A1020', morning: '#7A9A78', evening: '#2C2A48' }[kind];
    for (let i = 0; i < 30; i++) { g.fillStyle = tcol; g.beginPath(); g.arc(r() * w, h - 10 - r() * 40, 30 + r() * 40, 0, 7); g.fill(); }
  });
}

// ================= các đồ vật =================
function book(parent, x, y, z, w, h, d, color, ry = 0) {
  const c = cv(64, 256, (g, W, H) => { g.fillStyle = color; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,240,200,.75)'; g.fillRect(0, H * .12, W, H * .05); g.fillRect(0, H * .8, W, H * .04); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(W * .35, H * .35, W * .3, H * .2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H); speckle(g, W, H, 400, .15, '0,0,0'); });
  const m = new THREE.MeshStandardMaterial({ map: tex(c), roughness: .7 });
  const pages = new THREE.MeshStandardMaterial({ color: 0xF6EEDC, roughness: .9 });
  const b = mesh(new THREE.BoxGeometry(w, h, d), [pages, pages, pages, pages, m, pages], x, y + h / 2, z, parent); b.rotation.y = ry; return b;
}
const BOOKC = ['#C0504D', '#4F81BD', '#E8B04A', '#6B9E6B', '#8E6BB5', '#E07A5F', '#3D5A80', '#F2CC8F', '#81B29A', '#D4A5A5', '#5E548E', '#F28482'];
function bookshelf(parent, w = 1.2, h = 1.9, d = .34, cols = 3, rows = 5) {
  const g = G(parent), t = .03;
  mesh(new THREE.BoxGeometry(w, h, .015), M.darkWood, 0, h / 2, -d / 2 + .008, g);
  for (const s of [-1, 1]) mesh(rb(t, h, d, .008), M.wood, s * (w / 2 - t / 2), h / 2, 0, g);
  for (let i = 0; i <= rows; i++) mesh(rb(w, t, d, .008), M.wood, 0, i * (h - t) / rows + t / 2, 0, g);
  for (let i = 1; i < cols; i++) mesh(new THREE.BoxGeometry(t * .8, h, d * .95), M.wood, -w / 2 + i * w / cols, h / 2, 0, g);
  const cw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const y0 = r * (h - t) / rows + t, x0 = -w / 2 + c * cw + .025, sh = (h - t) / rows - t, kind = (r * 3 + c * 5) % 7;
    if (kind === 3) { const pot = mesh(new THREE.CylinderGeometry(.06, .045, .1, 20), M.pot, x0 + cw / 2, y0 + .05, 0, g); for (let k = 0; k < 7; k++) { const lf = mesh(new THREE.SphereGeometry(.035, 10, 8), M.leaf, x0 + cw / 2 + Math.cos(k) * .04, y0 + .12 + (k % 3) * .02, Math.sin(k) * .04, g); lf.scale.set(1, .5, 1.6); lf.rotation.set(R(), k, R()); } continue; }
    if (kind === 5) { const fr = mesh(rb(.16, .2, .02, .005), M.darkWood, x0 + cw / 2, y0 + .1, -.05, g); fr.rotation.x = -.15; const art = cv(128, 160, (q, W, H) => { const gg = q.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#F7D9B5'); gg.addColorStop(1, '#9CC5B5'); q.fillStyle = gg; q.fillRect(0, 0, W, H); q.fillStyle = '#E9967A'; q.beginPath(); q.arc(W * .6, H * .35, 20, 0, 7); q.fill(); q.fillStyle = '#5F8F7F'; q.beginPath(); q.moveTo(0, H); q.lineTo(W * .4, H * .55); q.lineTo(W, H); q.fill(); }); const p = mesh(new THREE.PlaneGeometry(.13, .17), new THREE.MeshStandardMaterial({ map: tex(art), roughness: .6 }), x0 + cw / 2, y0 + .1, -.038, g); p.rotation.x = -.15; continue; }
    let x = x0; const n = 5 + Math.floor(R() * 6);
    for (let k = 0; k < n && x < x0 + cw - .06; k++) {
      const bw = .022 + R() * .025, bh = sh * (.6 + R() * .32), lean = (k === n - 1 && R() < .5) ? .25 : 0;
      book(g, x + bw / 2, y0, (R() - .5) * .03, bw, bh, d * (.65 + R() * .2), BOOKC[Math.floor(R() * BOOKC.length)]).rotation.z = -lean; x += bw + .002;
    }
    if (kind === 1) { for (let k = 0; k < 3; k++) book(g, x0 + cw - .1, y0 + k * .03, 0, .16, .028, d * .7, BOOKC[(k * 4 + r) % 12]).rotation.set(0, Math.PI / 2 * 0, 0); }
  }
  return g;
}
function sofa(parent) {
  const g = G(parent), L = 2.0, D = .9;
  mesh(rb(D, .22, L, .05), M.sofa, 0, .2, 0, g);
  for (let i = 0; i < 3; i++) { const c = mesh(rb(D * .78, .16, L / 3 - .04, .07), M.sofa, .06, .38, (i - 1) * L / 3, g); c.scale.y = 1; }
  mesh(rb(.22, .62, L, .08), M.sofa, -D / 2 + .11, .5, 0, g);
  for (let i = 0; i < 3; i++) { const c = mesh(rb(.2, .42, L / 3 - .05, .09), M.sofa, -D / 2 + .3, .62, (i - 1) * L / 3, g); c.rotation.z = -.12; }
  for (const s of [-1, 1]) mesh(rb(D, .5, .18, .08), M.sofa, 0, .42, s * (L / 2 + .07), g);
  for (const [s, m, z] of [[1, M.cushion, -.62], [-1, M.cushion2, .6], [1, M.cushion2, -.3]]) { const p = mesh(new THREE.SphereGeometry(.2, 24, 16), m, -D / 2 + .38, .6, z, g); p.scale.set(.45, 1, 1); p.rotation.set(.2 * s, 0, -.3); }
  const th = mesh(rb(.5, .03, .7, .012), M.throw, .1, .47, .55, g); th.rotation.z = .05;
  const drape = mesh(rb(.03, .3, .7, .012), M.throw, .36, .34, .55, g); drape.rotation.z = .1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(new THREE.CylinderGeometry(.025, .018, .1, 12), M.darkWood, sx * (D / 2 - .08), .05, sz * (L / 2 + .1), g);
  return g;
}
function plant(parent, s = 1) {
  const g = G(parent); g.scale.setScalar(s);
  const pot = mesh(new THREE.CylinderGeometry(.2, .15, .38, 32), M.pot, 0, .19, 0, g);
  mesh(new THREE.CylinderGeometry(.185, .185, .02, 24), new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 1, bumpMap: tex(noiseCanvas(128, .6), [3, 3], false), bumpScale: 2 }), 0, .36, 0, g);
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(.16, .05, .2, .25, 0, .4); leafShape.bezierCurveTo(-.2, .25, -.16, .05, 0, 0);
  const lg = new THREE.ShapeGeometry(leafShape, 12); const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -x * x * 1.5 + Math.sin(y * 8) * .01); } lg.computeVertexNormals();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, hgt = .5 + R() * .7, tilt = .5 + R() * .5, st = G(g, 0, .36, 0); st.rotation.set(0, a, 0);
    const stemC = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, hgt * .6, .05), new THREE.Vector3(0, hgt, Math.sin(tilt) * .25));
    mesh(new THREE.TubeGeometry(stemC, 8, .008, 5), M.leaf, 0, 0, 0, st);
    const lf = mesh(lg, M.leaf, 0, hgt, Math.sin(tilt) * .25, st); lf.rotation.set(-tilt - .6, 0, (R() - .5) * .5); lf.scale.setScalar(.8 + R() * .5);
  }
  return g;
}
function floorLamp(parent) {
  const g = G(parent);
  mesh(new THREE.CylinderGeometry(.16, .18, .03, 32), M.brass, 0, .015, 0, g);
  mesh(new THREE.CylinderGeometry(.012, .012, 1.45, 10), M.brass, 0, .74, 0, g);
  const shade = mesh(new THREE.CylinderGeometry(.16, .24, .3, 32, 1, true), M.lampShade, 0, 1.5, 0, g); shade.castShadow = false;
  const light = new THREE.PointLight(0xFFB868, 0, 6, 1.6); light.position.set(0, 1.42, 0); g.add(light);
  return { g, light, shade };
}
function wallClock(parent) {
  const g = G(parent);
  const face = cv(512, 512, (q, W, H) => { q.fillStyle = '#FFFBF2'; q.beginPath(); q.arc(W / 2, H / 2, W / 2, 0, 7); q.fill(); q.fillStyle = '#5B4636'; q.font = '800 56px "Baloo 2", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; q.fillText(i, W / 2 + Math.sin(a) * 190, H / 2 - Math.cos(a) * 190); } for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; q.fillRect(W / 2 + Math.sin(a) * 232 - 2, H / 2 - Math.cos(a) * 232 - 2, i % 5 ? 3 : 7, i % 5 ? 3 : 7); } speckle(q, W, H, 2000, .05, '0,0,0'); });
  const rim = mesh(new THREE.TorusGeometry(.2, .025, 16, 48), M.darkWood, 0, 0, .02, g);
  mesh(new THREE.CylinderGeometry(.2, .2, .03, 48), M.wood, 0, 0, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(.19, 48), new THREE.MeshStandardMaterial({ map: tex(face), roughness: .5 }), 0, 0, .017, g);
  const hourH = G(g, 0, 0, .025), minH = G(g, 0, 0, .03);
  mesh(new THREE.BoxGeometry(.016, .1, .005), M.black, 0, .045, 0, hourH); mesh(new THREE.BoxGeometry(.01, .15, .005), M.black, 0, .07, 0, minH);
  mesh(new THREE.CylinderGeometry(.012, .012, .02, 12), M.brass, 0, 0, .035, g).rotation.x = Math.PI / 2;
  const glass = mesh(new THREE.CircleGeometry(.2, 48), M.glass, 0, 0, .04, g); glass.castShadow = false;
  return { g, set(h, m) { minH.rotation.z = -m / 60 * Math.PI * 2; hourH.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; } };
}
function frameArt(parent, w, h, draw) {
  const g = G(parent); mesh(rb(w + .06, h + .06, .03, .008), M.darkWood, 0, 0, 0, g);
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(cv(256, Math.round(256 * h / w), draw)), roughness: .8 }), 0, 0, .017, g); return g;
}
// ================= tường có ô cửa =================
function wallWithHoles(w, h, holes, m, thick = .14) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const [x0, y0, x1, y1] of holes) { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.lineTo(x0, y0); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2);
  const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + p.getZ(i), p.getY(i));
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; return o;
}
// ================= LỒNG CHUỘT =================
function cage(parent) {
  const g = G(parent), W = .64, D = .42, Hb = .075, Hc = .3, bed = .045, sp = .014;
  // khay đáy nhựa bo tròn
  mesh(rb(W, .03, D, .012), M.plastic, 0, .015, 0, g);
  for (const s of [-1, 1]) { mesh(rb(W, Hb, .012, .005), M.plastic, 0, Hb / 2, s * (D / 2 - .006), g); mesh(rb(.012, Hb, D, .005), M.plastic, s * (W / 2 - .006), Hb / 2, 0, g); }
  const bedding = mesh(new THREE.BoxGeometry(W - .02, .01, D - .02), M.bed, 0, bed - .004, 0, g);
  // giấy vụn rời: instanced
  const stripGeo = (() => { const g = new THREE.PlaneGeometry(.022, .0035, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 220) * .0018 + x * x * 6); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; })();
  const shredM = new THREE.MeshStandardMaterial({ roughness: 1, color: 0xffffff, side: THREE.DoubleSide, bumpMap: tex(noiseCanvas(64, .4), [1, 1], false), bumpScale: .4 });
  const shred = new THREE.InstancedMesh(stripGeo, shredM, 2200);
  const dm = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < 2200; i++) { dm.position.set((R() - .5) * (W - .04), bed + .003 + R() * .01, (R() - .5) * (D - .04)); dm.rotation.set((R() - .5) * 1.0, R() * 6.3, (R() - .5) * 1.0); dm.scale.set(.6 + R() * 1.0, 1, .7 + R() * .6); dm.updateMatrix(); shred.setMatrixAt(i, dm.matrix); const k = R(); shred.setColorAt(i, col.set(k < .45 ? 0xFBF6EC : k < .75 ? 0xEADCC4 : k < .92 ? 0xD9C29C : 0xC8A97E)); }
  shred.castShadow = true; shred.receiveShadow = true; g.add(shred);
  // song lồng
  const bars = [], y0 = Hb - .005, bh = Hc;
  for (let x = -W / 2 + .01; x <= W / 2 - .01; x += sp) bars.push([x, -D / 2 + .005], [x, D / 2 - .005]);
  for (let z = -D / 2 + .01 + sp; z <= D / 2 - .01 - sp * .5; z += sp) bars.push([-W / 2 + .005, z], [W / 2 - .005, z]);
  const barMat = M.metal.clone(); barMat.transparent = true;
  barMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float dd = length(vViewPosition); gl_FragColor.a *= clamp((dd - .06) / .5, .12, 1.0);'); };
  M.barMat = barMat;
  const barI = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0012, .0012, bh, 6), barMat, bars.length);
  bars.forEach(([x, z], i) => { dm.position.set(x, y0 + bh / 2, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); barI.setMatrixAt(i, dm.matrix); });
  barI.castShadow = true; g.add(barI);
  // thanh ngang + mái lưới
  for (const yy of [y0 + .005, y0 + bh * .5, y0 + bh]) { for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(.0022, .0022, W, 6), M.metal, 0, yy, s * (D / 2 - .005), g).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(.0022, .0022, D, 6), M.metal, s * (W / 2 - .005), yy, 0, g).rotation.x = Math.PI / 2; } }
  const top = [], topY = y0 + bh;
  // NẮP lưới: bản lề ở cạnh sau, mở được để tay thò vào từ trên (không xuyên song)
  const lid = G(g, 0, topY, -D / 2);
  for (let x = -W / 2 + .01; x <= W / 2 - .01; x += sp) top.push(x);
  const topI = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0012, .0012, D - .01, 6), barMat, top.length);
  top.forEach((x, i) => { dm.position.set(x, 0, D / 2); dm.rotation.set(Math.PI / 2, 0, 0); dm.updateMatrix(); topI.setMatrixAt(i, dm.matrix); }); lid.add(topI);
  for (let z = -D / 2 + .05; z < D / 2; z += .08) mesh(new THREE.CylinderGeometry(.0016, .0016, W - .01, 6), M.metal, 0, .001, z + D / 2, lid).rotation.z = Math.PI / 2;
  // tay cầm + chốt cửa trên nóc
  const handle = mesh(new THREE.TorusGeometry(.04, .004, 8, 20, Math.PI), M.metal, 0, 0, D / 2, lid);
  // NHÀ GỖ (mái nhấc được), cửa hướng +x
  const house = G(g, -.19, bed, -.06), HW = .2, HD = .16, HH = .11;
  const wallsShape = new THREE.Shape(); wallsShape.moveTo(-HD / 2, 0); wallsShape.lineTo(HD / 2, 0); wallsShape.lineTo(HD / 2, HH); wallsShape.lineTo(0, HH + .06); wallsShape.lineTo(-HD / 2, HH); wallsShape.lineTo(-HD / 2, 0);
  const door = new THREE.Path(); door.moveTo(-.035, 0); door.lineTo(.035, 0); door.lineTo(.035, .05); door.absarc(0, .05, .035, 0, Math.PI, false); door.lineTo(-.035, 0);
  const frontShape = wallsShape.clone(); frontShape.holes = [door];
  const ext = (sh, d) => { const gg = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 2 }); const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); return gg; };
  const fw = mesh(ext(frontShape, .008), M.house, HW / 2, 0, 0, house); fw.rotation.y = Math.PI / 2;
  const bw = mesh(ext(wallsShape, .008), M.house, -HW / 2 - .008, 0, 0, house); bw.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(HW, HH, .008), M.house, 0, HH / 2, s * (HD / 2 - .004), house);
  const roof = G(house, 0, 0, 0);
  for (const s of [-1, 1]) { const pl = mesh(rb(HW + .04, .012, Math.hypot(HD / 2, .06) + .025, .004), M.roof, 0, HH + .03, s * HD / 4, roof); pl.rotation.x = s * Math.atan2(.06, HD / 2); }
  const chim = mesh(new THREE.CylinderGeometry(.008, .008, .02, 10), M.roof, .05, HH + .07, .02, roof);
  // kho đồ ăn trong nhà: hạt hướng dương, ngô, kê theo đống
  const hoard = G(house, 0, 0, 0), sunflower = new THREE.MeshStandardMaterial({ map: tex(cv(64, 64, (q, W, H) => { q.fillStyle = '#2F2A26'; q.fillRect(0, 0, W, H); q.fillStyle = '#E8E2D6'; for (let i = 0; i < 4; i++) q.fillRect(i * 16 + 4, 0, 4, H); })), roughness: .5 });
  const corn = new THREE.MeshStandardMaterial({ color: 0xF2B632, roughness: .4 }), millet = new THREE.MeshStandardMaterial({ color: 0xE9D27A, roughness: .6 });
  const pile = (cx, cz, n, m, sx, sy, sz, rr) => { const gg = G(hoard, cx, 0, cz); const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), m, n); for (let i = 0; i < n; i++) { const a = R() * 6.3, rad = Math.sqrt(R()) * rr, hgt = (1 - rad / rr) * rr * .7; dm.position.set(Math.cos(a) * rad, .004 + R() * hgt, Math.sin(a) * rad); dm.rotation.set(R() * 3, R() * 3, R() * 3); dm.scale.set(sx, sy, sz); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); } inst.castShadow = inst.receiveShadow = true; gg.add(inst); return gg; };
  const piles = [pile(-.05, -.035, 60, sunflower, .004, .0025, .008, .03), pile(-.05, .035, 45, corn, .0045, .0035, .004, .026), pile(.0, -.045, 120, millet, .0018, .0018, .0018, .022)];
  const apple = G(hoard, .01, .006, .035); { const ap = mesh(new THREE.CylinderGeometry(.025, .025, .006, 24, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xF3E3B5, roughness: .6 }), 0, 0, 0, apple); const skin = mesh(new THREE.TorusGeometry(.025, .003, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xC0392B, roughness: .5 }), 0, 0, 0, apple); skin.rotation.x = Math.PI / 2; apple.rotation.z = .1; }
  const appleRot = G(hoard, .01, .006, .035); { mesh(new THREE.CylinderGeometry(.025, .025, .006, 24, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9C8A4A, roughness: .9 }), 0, 0, 0, appleRot); const sk = mesh(new THREE.TorusGeometry(.025, .003, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6E2A22, roughness: .9 }), 0, 0, 0, appleRot); sk.rotation.x = Math.PI / 2; appleRot.visible = false; }
  // ổ giấy ngủ (ngoài nhà, góc trước trái)
  const nest = G(g, .2, bed, .1);
  const nestI = new THREE.InstancedMesh(stripGeo, shredM, 600);
  for (let i = 0; i < 600; i++) { const a = R() * 6.3, rr = .04 + R() * .05; dm.position.set(Math.cos(a) * rr, R() * .04 * (rr / .09), Math.sin(a) * rr * .8); dm.rotation.set((R() - .5) * 2, a + 1.57 + (R() - .5), (R() - .5) * 1.5); dm.scale.set(.6 + R(), 1, 1); dm.updateMatrix(); nestI.setMatrixAt(i, dm.matrix); nestI.setColorAt(i, col.set(R() < .5 ? 0xFFF9F0 : 0xF0E2C8)); }
  nestI.castShadow = nestI.receiveShadow = true; nest.add(nestI);
  // BÁNH XE nhựa trong
  const wheelG = G(g, .04, bed, -.11), WR = .105;
  mesh(new THREE.BoxGeometry(.08, .01, .06), M.plastic, 0, .005, -.04, wheelG);
  const post = mesh(new THREE.CylinderGeometry(.008, .01, WR + .02, 12), M.plastic, 0, (WR + .02) / 2, -.06, wheelG);
  const wheel = G(wheelG, 0, WR + .02, 0); wheel.rotation.y = 0;
  const wheelSpin = G(wheel);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, .07, 48, 1, true), M.wheel); rim.rotation.x = Math.PI / 2; rim.position.z = -.01; wheelSpin.add(rim);
  const back = new THREE.Mesh(new THREE.CircleGeometry(WR, 48), M.wheel); back.position.z = -.045; wheelSpin.add(back);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, rung = mesh(new THREE.BoxGeometry(.006, .0015, .07), new THREE.MeshPhysicalMaterial({ color: 0x9FCFF2, roughness: .2, transparent: true, opacity: .7 }), Math.cos(a) * (WR - .002), Math.sin(a) * (WR - .002), -.01, wheelSpin); rung.rotation.z = a; }
  for (let i = 0; i < 6; i++) { const sp2 = mesh(new THREE.BoxGeometry(WR * 2, .006, .003), new THREE.MeshPhysicalMaterial({ color: 0x8FC6EE, roughness: .2, transparent: true, opacity: .6 }), 0, 0, -.044, wheelSpin); sp2.rotation.z = i / 6 * Math.PI; }
  mesh(new THREE.CylinderGeometry(.012, .012, .02, 16), M.plastic, 0, 0, -.05, wheelSpin).rotation.x = Math.PI / 2;
  // BÁT GỐM + hạt
  const bowl = G(g, -.03, bed, .1);
  const bp = []; for (let i = 0; i <= 12; i++) { const u = i / 12; bp.push(new THREE.Vector2(.045 + .012 * Math.sin(u * 1.4) + (u > .9 ? .002 : 0), u * .03)); } bp.push(new THREE.Vector2(.04, .03), new THREE.Vector2(.036, .008), new THREE.Vector2(.001, .008));
  const bowlM = mesh(new THREE.LatheGeometry(bp, 40), M.bowl, 0, 0, 0, bowl);
  const bowlSeeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), sunflower, 70);
  for (let i = 0; i < 70; i++) { const a = R() * 6.3, rr = Math.sqrt(R()) * .036; dm.position.set(Math.cos(a) * rr, .012 + R() * .014 * (1 - rr / .04), Math.sin(a) * rr); dm.rotation.set(R() * 3, R() * 3, R() * 3); dm.scale.set(.004, .0025, .008); dm.updateMatrix(); bowlSeeds.setMatrixAt(i, dm.matrix); }
  bowlSeeds.castShadow = true; bowl.add(bowlSeeds);
  const bowlCorn = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), corn, 25);
  for (let i = 0; i < 25; i++) { const a = R() * 6.3, rr = Math.sqrt(R()) * .034; dm.position.set(Math.cos(a) * rr, .02 + R() * .01, Math.sin(a) * rr); dm.rotation.set(R() * 3, R() * 3, R() * 3); dm.scale.set(.0045, .0035, .004); dm.updateMatrix(); bowlCorn.setMatrixAt(i, dm.matrix); }
  bowl.add(bowlCorn);
  // bình nước gắn song sau
  const bottle = G(g, -.02, 0, -D / 2 - .025);
  mesh(new THREE.CylinderGeometry(.022, .022, .13, 24), new THREE.MeshPhysicalMaterial({ color: 0xDDF2FF, roughness: .05, transparent: true, opacity: .35, clearcoat: 1, depthWrite: false }), 0, .27, 0, bottle);
  mesh(new THREE.CylinderGeometry(.021, .021, .08, 24), new THREE.MeshPhysicalMaterial({ color: 0x9FD6F5, roughness: .05, transparent: true, opacity: .45 }), 0, .245, 0, bottle);
  mesh(new THREE.CylinderGeometry(.023, .023, .02, 24), M.plastic, 0, .34, 0, bottle);
  const spout = mesh(new THREE.CylinderGeometry(.003, .004, .07, 10), M.metal, 0, .19, .025, bottle); spout.rotation.x = .6;
  // cành gỗ gặm (mở màn tập sau)
  const stick = G(g, .22, bed + .006, -.14); { const st = mesh(new THREE.CylinderGeometry(.007, .008, .09, 10), M.house, 0, 0, 0, stick); st.rotation.z = Math.PI / 2; st.rotation.y = .5; const bite = mesh(new THREE.SphereGeometry(.007, 8, 6), new THREE.MeshStandardMaterial({ color: 0xF2DAB0 }), .04, .002, -.02, stick); }
  // lát dưa leo
  const cuc = G(g, .1, bed + .004, -.02); { const cc = cv(256, 256, (q, W, H) => { q.fillStyle = '#2E6B2E'; q.beginPath(); q.arc(128, 128, 128, 0, 7); q.fill(); q.fillStyle = '#9BCB6A'; q.beginPath(); q.arc(128, 128, 116, 0, 7); q.fill(); q.fillStyle = '#D9EFB0'; q.beginPath(); q.arc(128, 128, 98, 0, 7); q.fill(); q.fillStyle = '#C3E08F'; q.beginPath(); q.arc(128, 128, 52, 0, 7); q.fill(); q.fillStyle = '#F5FBE6'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; q.beginPath(); q.ellipse(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40, 6, 11, a, 0, 7); q.fill(); } speckle(q, W, H, 800, .1, '40,80,20'); });
    const top = new THREE.MeshPhysicalMaterial({ map: tex(cc), roughness: .25, clearcoat: .7 }), side = new THREE.MeshStandardMaterial({ color: 0x2E6B2E, roughness: .5 });
    mesh(new THREE.CylinderGeometry(.052, .052, .01, 40), [side, top, top], 0, .005, 0, cuc); }
  cuc.visible = false;
  // tờ giấy nhớ trên nóc
  const note = mesh(new THREE.PlaneGeometry(.065, .065), new THREE.MeshStandardMaterial({ map: tex(label('1 bên má\nphồng mãi\n→ đi thú y', 256, 256, { bg: '#FFE96B', fg: '#5a3a1a', font: '800 48px "Baloo 2", sans-serif', lh: .22 })), roughness: .8, side: THREE.DoubleSide }), .2, .004, -.12 + D / 2, lid);
  note.rotation.x = -Math.PI / 2; note.rotation.z = .12; note.visible = false;
  // bảng "Kiểm kê" vẽ tay dựng trong kho
  return shadowy(g) && { g, house, roof, hoard, piles, apple, appleRot, nest, wheel: wheelSpin, wheelG, bowl, cucumber: cuc, note, stick, W, D, bed, topY, bars: barI, lid };
}
// ================= dựng toàn bộ =================
export function buildWorld(scene) {
  materials();
  const W = {}, root = G(scene); W.root = root;
  const { x0, x1, z0, z1, h } = ROOM, win = ROOM.win;
  // sàn gỗ
  const floor = mesh(new THREE.PlaneGeometry(x1 - x0 + ROOM.bed.x1 - x1 + .4, z1 - z0 + .2), M.floor, (x0 + ROOM.bed.x1) / 2, 0, (z0 + z1) / 2, root); floor.rotation.x = -Math.PI / 2;
  // trần
  const ceil = mesh(new THREE.PlaneGeometry(ROOM.bed.x1 - x0 + .4, z1 - z0 + .2), M.white, (x0 + ROOM.bed.x1) / 2, h, (z0 + z1) / 2, root); ceil.rotation.x = Math.PI / 2; ceil.castShadow = false;
  // tường sau có cửa sổ (kéo dài sang phòng ngủ, có cửa sổ thứ 2)
  const backW = ROOM.bed.x1 - x0 + .14;
  const back = wallWithHoles(backW, h, [[win.x - win.w / 2 - x0, win.y0, win.x + win.w / 2 - x0, win.y1], [6.2 - x0 - .55, 1.0, 6.2 - x0 + .55, 2.2]], M.wall); back.position.set(x0 - .07, 0, z0 - .07); root.add(back);
  // mặt ngoài tường sau (sơn khác)
  const backOut = wallWithHoles(backW, h + .6, [[win.x - win.w / 2 - x0, win.y0, win.x + win.w / 2 - x0, win.y1], [6.2 - x0 - .55, 1.0, 6.2 - x0 + .55, 2.2]], M.wallOut, .02); backOut.position.set(x0 - .07, 0, z0 - .15); root.add(backOut);
  // tường trái, trước
  mesh(new THREE.BoxGeometry(.14, h, z1 - z0 + .14), M.wall, x0 - .07, h / 2, (z0 + z1) / 2, root);
  const front = mesh(new THREE.BoxGeometry(ROOM.bed.x1 - x0 + .14, h, .14), M.wall, (x0 + ROOM.bed.x1) / 2, h / 2, z1 + .07, root);
  // tường ngăn phải (x = x1) có cửa phòng ngủ và cửa ra vào
  const mid = wallWithHoles(z1 - z0, h, [[ROOM.door.z0 - z0, 0, ROOM.door.z1 - z0, 2.05], [ROOM.entry.z0 - z0, 0, ROOM.entry.z1 - z0, 2.05]], M.wall); mid.rotation.y = -Math.PI / 2; mid.position.set(x1, 0, z0); root.add(mid);
  // phòng ngủ: tường phải, tường dưới (z=.8) chia với hành lang
  mesh(new THREE.BoxGeometry(.14, h, z1 - z0 + .14), M.wallBed, ROOM.bed.x1 + .07, h / 2, (z0 + z1) / 2, root);
  const bedWall = mesh(new THREE.BoxGeometry(ROOM.bed.x1 - x1, h, .12), M.wallBed, (x1 + ROOM.bed.x1) / 2, h / 2, ROOM.bed.z1, root);
  // len chân tường
  const skirt = new THREE.MeshStandardMaterial({ color: 0xFFFBF2, roughness: .45 });
  mesh(new THREE.BoxGeometry(x1 - x0, .09, .02), skirt, (x0 + x1) / 2, .045, z0 + .01, root); mesh(new THREE.BoxGeometry(.02, .09, z1 - z0), skirt, x0 + .01, .045, (z0 + z1) / 2, root); mesh(new THREE.BoxGeometry(x1 - x0, .09, .02), skirt, (x0 + x1) / 2, .045, z1 - .01, root);
  // ốp tường gỗ nửa dưới bức tường trái
  const wains = mesh(new THREE.BoxGeometry(.03, .85, z1 - z0 - .1), M.lightWood, x0 + .015, .425, (z0 + z1) / 2, root);
  for (let z = z0 + .25; z < z1 - .1; z += .3) mesh(new THREE.BoxGeometry(.04, .85, .015), M.lightWood, x0 + .03, .425, z, root);
  mesh(new THREE.BoxGeometry(.06, .04, z1 - z0 - .1), M.lightWood, x0 + .03, .87, (z0 + z1) / 2, root);
  // ---- CỬA SỔ chính ----
  const wg = G(root, win.x, 0, z0); W.window = wg;
  const fm = new THREE.MeshPhysicalMaterial({ color: 0xFFFDF8, roughness: .35, clearcoat: .5 });
  const fw = win.w, fh = win.y1 - win.y0, fy = (win.y0 + win.y1) / 2;
  for (const s of [-1, 1]) mesh(rb(.06, fh + .06, .16, .01), fm, s * fw / 2, fy, 0, wg);
  for (const yy of [win.y0, win.y1]) mesh(rb(fw + .06, .06, .16, .01), fm, 0, yy, 0, wg);
  mesh(rb(.04, fh, .06, .008), fm, 0, fy, 0, wg); mesh(rb(fw, .035, .06, .008), fm, 0, win.y0 + fh * .62, 0, wg);
  mesh(new THREE.PlaneGeometry(fw, fh), M.glass, 0, fy, -.01, wg).castShadow = false;
  mesh(rb(fw + .25, .04, .26, .012), fm, 0, win.y0 - .03, .08, wg);
  // chậu hoa ngoài bệ cửa sổ
  const box = G(wg, 0, win.y0 - .1, -.3); mesh(rb(fw * .8, .16, .18, .02), M.darkWood, 0, 0, 0, box);
  const ctr = new THREE.MeshStandardMaterial({ color: 0xF6C343, roughness: .7 });
  for (let i = 0; i < 12; i++) { const fx = (i / 11 - .5) * fw * .72, fy = .14 + R() * .08, fz = (R() - .5) * .07, pm = new THREE.MeshStandardMaterial({ color: [0xF28FA8, 0xFFFFFF, 0xE76F51, 0xC9A0DC][i % 4], roughness: .6, side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(.003, .003, fy, 5), M.leaf, fx, fy / 2, fz, box); const fl = G(box, fx, fy, fz); fl.rotation.set(-.8 + R() * .3, R() * 6, 0);
    for (let k = 0; k < 6; k++) { const pt = mesh(new THREE.SphereGeometry(.018, 8, 6), pm, Math.cos(k / 6 * 6.28) * .02, 0, Math.sin(k / 6 * 6.28) * .02, fl); pt.scale.set(1, .25, .6); pt.rotation.y = -k / 6 * 6.28; }
    mesh(new THREE.SphereGeometry(.009, 8, 6), ctr, 0, .004, 0, fl);
    for (let k = 0; k < 2; k++) { const lf = mesh(new THREE.SphereGeometry(.03, 8, 6), M.leaf, fx + (k - .5) * .04, .08, fz, box); lf.scale.set(1.4, .3, .6); lf.rotation.set(0, R() * 3, (k - .5)); } }
  // rèm hai bên
  const curtainGeo = (() => { const g = new THREE.PlaneGeometry(.55, 2.3, 40, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 38) * .035); g.computeVertexNormals(); return g; })();
  for (const s of [-1, 1]) { mesh(curtainGeo, M.curtain, s * (fw / 2 + .3), 1.35, .14, wg); }
  mesh(new THREE.CylinderGeometry(.015, .015, fw + 1.4, 10), M.brass, 0, 2.52, .14, wg).rotation.z = Math.PI / 2;
  // bầu trời
  W.skyTex = {}; for (const k of ['day', 'dusk', 'sunset', 'night', 'morning', 'evening']) W.skyTex[k] = tex(skyCanvas(k), [1, 1]);
  W.sky = mesh(new THREE.PlaneGeometry(26, 12), new THREE.MeshBasicMaterial({ map: W.skyTex.day, fog: false }), 2, 3, -9, root); W.sky.castShadow = W.sky.receiveShadow = false;
  // cây ngoài trời (gần) để thấy chiều sâu
  for (const [tx, tz] of [[-1.6, -5.2], [3.4, -5.6], [7.6, -5.4]]) { const tr = G(root, tx, 0, tz); mesh(new THREE.CylinderGeometry(.08, .12, 2.6, 10), M.darkWood, 0, 1.3, 0, tr); for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(.7, 16, 12), new THREE.MeshStandardMaterial({ color: 0x5C8F55, roughness: .8, bumpMap: tex(noiseCanvas(128, .6), [3, 3], false), bumpScale: 3 }), (R() - .5) * 1.4, 1.9 + R() * 1.2, (R() - .5) * .8, tr); }
  mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: 0x8DAA7A, roughness: 1 }), 2, -.02, -8, root).rotation.x = -Math.PI / 2;
  // ---- ĐỒ ĐẠC phòng khách ----
  const rugM = mesh(new THREE.BoxGeometry(2.8, .012, 2.1), M.rug, -.9, .006, -.3, root);
  const sf = sofa(root); sf.position.set(x0 + .5, 0, -1.2); W.sofa = sf;
  const shelf = bookshelf(root, 1.3, 1.95, .34, 3, 5); shelf.position.set(x0 + .18, 0, 2.15); shelf.rotation.y = Math.PI / 2; W.shelf = shelf;
  const shelf2 = bookshelf(root, 1.0, 1.1, .32, 2, 3); shelf2.position.set(-2.2, 0, z0 + .17); W.shelf2 = shelf2;
  // tủ thấp cạnh kệ (chỗ đặt lồng mới, xa cửa sổ)
  const cab = G(root, x0 + .3, 0, .95); mesh(rb(.5, .5, 1.0, .02), M.wood, 0, .25, 0, cab); for (const s of [-1, 1]) { mesh(rb(.02, .4, .44, .005), M.lightWood, .26, .25, s * .24, cab); mesh(new THREE.SphereGeometry(.015, 10, 8), M.brass, .28, .3, s * .06, cab); }
  W.cabTop = new THREE.Vector3(x0 + .32, .5, .95);
  // bàn thấp có lồng (gần cửa sổ)
  const table = G(root, .45, 0, -1.75); mesh(rb(1.1, .04, .62, .015), M.wood, 0, .42, 0, table);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(new THREE.CylinderGeometry(.022, .016, .4, 12), M.wood, sx * .48, .2, sz * .25, table);
  mesh(rb(1.0, .02, .54, .006), M.wood, 0, .12, 0, table);
  W.tableTop = new THREE.Vector3(.45, .44, -1.75);
  // gói thức ăn + túi giấy lót trên kệ dưới bàn
  const foodBag = mesh(rb(.12, .17, .06, .02), new THREE.MeshStandardMaterial({ map: tex(label('HẠT\nHAMSTER', 128, 180, { bg: '#F4C95D', fg: '#7a3e12', lh: .3, font: '800 34px "Baloo 2", sans-serif' })), roughness: .6 }), .2, .22, .0, table);
  const bedBag = mesh(rb(.16, .14, .08, .02), new THREE.MeshStandardMaterial({ map: tex(label('GIẤY LÓT', 160, 140, { bg: '#BDE0D5', fg: '#2f5d50', font: '800 30px "Baloo 2", sans-serif' })), roughness: .7 }), -.25, .2, .02, table);
  // thùng rác đạp chân
  const bin = G(root, 1.45, 0, -1.5); mesh(new THREE.CylinderGeometry(.13, .11, .32, 28), new THREE.MeshStandardMaterial({ color: 0xE9EEF0, roughness: .25, metalness: .7 }), 0, .16, 0, bin); const lid = mesh(new THREE.CylinderGeometry(.135, .135, .02, 28), new THREE.MeshStandardMaterial({ color: 0xDDE3E6, roughness: .2, metalness: .8 }), 0, .33, 0, bin); W.bin = { g: bin, lid };
  // đèn cây góc, đèn treo
  const fl = floorLamp(root); fl.g.position.set(x0 + .35, 0, -2.6); W.floorLamp = fl;
  const pend = G(root, -.4, h, -.4); mesh(new THREE.CylinderGeometry(.004, .004, .7, 6), M.black, 0, -.35, 0, pend); const dome = mesh(new THREE.SphereGeometry(.22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xE8C9A0, roughness: .6, side: THREE.DoubleSide, map: tex(fabric('#E8C9A0', 28, 3, 256)[0], [4, 2]) }), 0, -.7, 0, pend); dome.castShadow = false;
  const bulb = mesh(new THREE.SphereGeometry(.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xFFD49A, emissiveIntensity: 0 }), 0, -.74, 0, pend); bulb.castShadow = false;
  const pendL = new THREE.PointLight(0xFFC27A, 0, 7, 1.5); pendL.position.set(0, -.8, 0); pend.add(pendL); W.pendant = { light: pendL, bulb };
  // cây monstera, cây nhỏ
  const pl1 = plant(root, 1.1); pl1.position.set(2.15, 0, z0 + .45); const pl2 = plant(root, .7); pl2.position.set(x1 - .45, 0, 2.95);
  // đồng hồ treo tường (tường sau, bên trái cửa sổ)
  W.clock = wallClock(root); W.clock.g.position.set(-.85, 1.95, z0 + .02);
  // tranh treo
  const art1 = frameArt(root, .6, .45, (q, w, hh) => { const gg = q.createLinearGradient(0, 0, w, hh); gg.addColorStop(0, '#F6D5B8'); gg.addColorStop(1, '#C8DCC8'); q.fillStyle = gg; q.fillRect(0, 0, w, hh); q.fillStyle = '#E98A6A'; q.beginPath(); q.arc(w * .3, hh * .4, 30, 0, 7); q.fill(); q.fillStyle = '#6E9E8A'; q.beginPath(); q.moveTo(0, hh); q.quadraticCurveTo(w * .5, hh * .4, w, hh); q.fill(); q.fillStyle = '#F4B860'; q.beginPath(); q.ellipse(w * .7, hh * .7, 40, 22, 0, 0, 7); q.fill(); });
  art1.position.set(x0 + .03, 1.55, -1.2); art1.rotation.y = Math.PI / 2;
  const art2 = frameArt(root, .3, .4, (q, w, hh) => { q.fillStyle = '#FFF4E6'; q.fillRect(0, 0, w, hh); q.fillStyle = '#E9B66E'; q.beginPath(); q.arc(w / 2, hh * .55, 60, 0, 7); q.fill(); q.fillStyle = '#FFF8EE'; q.beginPath(); q.arc(w / 2, hh * .65, 40, 0, 7); q.fill(); q.fillStyle = '#2a1a12'; q.beginPath(); q.arc(w / 2 - 22, hh * .5, 6, 0, 7); q.arc(w / 2 + 22, hh * .5, 6, 0, 7); q.fill(); });
  art2.position.set(x0 + .03, 1.6, -.55); art2.rotation.y = Math.PI / 2;
  // tủ giày + móc áo cạnh cửa ra vào, cửa gỗ
  const shoe = G(root, x1 - .2, 0, 1.2); mesh(rb(.35, .45, .8, .02), M.white, 0, .225, 0, shoe); mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshStandardMaterial({ color: 0xE9C46A }), 0, .5, -.2, shoe).scale.y = .4;
  for (const [zz, c] of [[1.9, 0xD08C60], [2.05, 0x7FA7C8]]) { const coat = mesh(new THREE.CapsuleGeometry(.1, .4, 6, 12), new THREE.MeshStandardMaterial({ color: c, roughness: .9 }), x1 - .1, 1.45, zz - 1.3, root); coat.scale.z = .5; }
  const entryDoor = mesh(rb(.06, 2.02, ROOM.entry.z1 - ROOM.entry.z0, .01), M.darkWood, x1 + .02, 1.01, (ROOM.entry.z0 + ROOM.entry.z1) / 2, root);
  mesh(new THREE.SphereGeometry(.03, 12, 10), M.brass, x1 - .03, 1.0, ROOM.entry.z0 + .12, root);
  // khung cửa phòng ngủ
  for (const zz of [ROOM.door.z0, ROOM.door.z1]) mesh(new THREE.BoxGeometry(.18, 2.08, .05), fm, x1, 1.04, zz, root);
  mesh(new THREE.BoxGeometry(.18, .05, ROOM.door.z1 - ROOM.door.z0 + .05), fm, x1, 2.07, (ROOM.door.z0 + ROOM.door.z1) / 2, root);
  const bdoor = G(root, x1 + .05, 0, ROOM.door.z1); mesh(rb(.04, 2.0, ROOM.door.z1 - ROOM.door.z0 - .02, .01), M.lightWood, 0, 1.0, -(ROOM.door.z1 - ROOM.door.z0) / 2, bdoor); bdoor.rotation.y = -1.9;
  // bàn nhỏ cạnh sofa có cốc + sách
  const side = G(root, x0 + .45, 0, .1); mesh(new THREE.CylinderGeometry(.22, .22, .03, 32), M.wood, 0, .55, 0, side); mesh(new THREE.CylinderGeometry(.02, .02, .54, 10), M.brass, 0, .27, 0, side); mesh(new THREE.CylinderGeometry(.15, .15, .02, 24), M.brass, 0, .01, 0, side);
  book(side, -.05, .565, .0, .14, .03, .2, '#4F81BD', .3); book(side, -.05, .595, .0, .12, .025, .17, '#F2CC8F', .1);
  mesh(new THREE.CylinderGeometry(.035, .03, .08, 20), new THREE.MeshPhysicalMaterial({ color: 0xF4A6A6, roughness: .3, clearcoat: 1 }), .08, .61, .05, side);
  // giỏ len
  const basket = G(root, .9, 0, .9); mesh(new THREE.CylinderGeometry(.2, .16, .22, 24, 1, true), M.throw, 0, .11, 0, basket).material.side = THREE.DoubleSide; for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(.08, 16, 12), mat(...knit(['#E07A5F', '#81B29A', '#F2CC8F'][i], 128, 10), { rough: 1, bump: 2 }, [2, 2]), (i - 1) * .09, .2, (i % 2) * .05, basket);
  // ổ cắm, công tắc
  mesh(rb(.08, .12, .015, .005), M.white, x1 - .01, 1.2, ROOM.entry.z0 - .15, root).rotation.y = Math.PI / 2;
  // ---- PHÒNG NGỦ ----
  const bx = (x1 + ROOM.bed.x1) / 2, bed = G(root, 6.6, 0, -2.0); W.bedroom = { center: new THREE.Vector3(bx, 0, -1.1) };
  mesh(rb(1.5, .32, 2.1, .04), M.wood, 0, .18, 0, bed); mesh(rb(1.5, .9, .08, .03), M.wood, 0, .6, -1.03, bed);
  mesh(rb(1.42, .16, 2.0, .06), M.sheet, 0, .42, .02, bed);
  const pillow1 = mesh(rb(.55, .12, .35, .06), M.pillow, -.35, .55, -.78, bed); pillow1.rotation.x = -.2;
  // cục chăn (Sen trùm chăn) + gối úp lên đầu
  const lumpGeo = (() => { const g = new THREE.PlaneGeometry(1.75, 1.9, 50, 50), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const body = Math.exp(-((x + .05) ** 2 / .08 + (y - .1) ** 2 / .3)) * .42 + Math.exp(-((x + .1) ** 2 / .05 + (y - .55) ** 2 / .04)) * .12; const edge = Math.max(0, Math.abs(x) - .62) * 1.6 + Math.max(0, -y - .8) * 1.0; p.setZ(i, body + .03 - edge * 1.2 + Math.sin(x * 9 + y * 5) * .01 + Math.sin(y * 14) * .006); } g.computeVertexNormals(); return g; })();
  const lump = mesh(lumpGeo, M.blanket, 0, .5, .15, bed); lump.rotation.x = -Math.PI / 2;
  const pillow2 = mesh(rb(.5, .12, .32, .06), M.pillow, -.05, .8, -.45, bed); pillow2.rotation.set(-.4, .2, .15);
  W.bed = { g: bed, lump, pillow2 };
  const ns = G(root, 5.55, 0, -2.6); mesh(rb(.45, .5, .4, .02), M.lightWood, 0, .25, 0, ns); const bl = mesh(new THREE.CylinderGeometry(.09, .12, .16, 24, 1, true), M.lampShade, 0, .68, 0, ns); mesh(new THREE.CylinderGeometry(.03, .05, .12, 12), M.pot, 0, .56, 0, ns);
  const bedLamp = new THREE.PointLight(0xFFB868, 0, 4, 1.6); bedLamp.position.set(5.55, .7, -2.6); root.add(bedLamp); W.bedLamp = bedLamp;
  const plush = G(root, 7.1, .5, -2.75); mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xE9B66E, roughness: 1 }), 0, .08, 0, plush); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0xE9B66E }), s * .06, .17, 0, plush);
  const wardrobe = G(root, 7.75, 0, .2); mesh(rb(.6, 2.0, 1.1, .02), M.white, 0, 1.0, 0, wardrobe); mesh(new THREE.BoxGeometry(.01, 1.9, .005), M.darkWood, -.3, 1.0, 0, wardrobe);
  const rug2 = mesh(new THREE.CylinderGeometry(.8, .8, .01, 40), M.rug, 5.4, .005, -.6, root);
  // cửa sổ phòng ngủ: khung + rèm
  const wg2 = G(root, 6.2, 0, z0); for (const s of [-1, 1]) mesh(rb(.05, 1.25, .15, .01), fm, s * .55, 1.6, 0, wg2); for (const yy of [1.0, 2.2]) mesh(rb(1.15, .05, .15, .01), fm, 0, yy, 0, wg2);
  mesh(new THREE.PlaneGeometry(1.1, 1.2), M.glass, 0, 1.6, -.01, wg2).castShadow = false; for (const s of [-1, 1]) mesh(curtainGeo, M.curtain, s * .75, 1.4, .14, wg2);
  // ---- LỒNG ----
  W.cage = cage(root); W.cage.g.position.copy(W.tableTop); W.cage.g.rotation.y = 0;
  // bóng đổ mềm của căn phòng cho vùng xa (AO giả): dải tối dọc chân tường
  const aoTex = tex(cv(64, 64, (q, w, hh) => { const gg = q.createLinearGradient(0, 0, 0, hh); gg.addColorStop(0, 'rgba(0,0,0,.35)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gg; q.fillRect(0, 0, w, hh); }), [1, 1]);
  const aoM = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
  const ao = (w2, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, .35), aoM); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, .004, z); root.add(m); };
  ao(x1 - x0, (x0 + x1) / 2, z0 + .17, 0); ao(z1 - z0, x0 + .17, (z0 + z1) / 2, -Math.PI / 2); ao(x1 - x0, (x0 + x1) / 2, z1 - .17, Math.PI);
  return W;
}
