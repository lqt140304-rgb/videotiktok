// Căn phòng của Sen: góc làm việc (bàn, laptop, cốc, ghế, đèn, cây) cạnh cửa sổ; góc sofa với thảm; cửa ra hành lang ở tường phải.
import { THREE, hash, V, canvasTex, lerp } from './common.js';
import * as T from './tex.js';
import * as P from './props.js';
const { mesh, RB, M } = P;

export const ROOM = { x0: -8, x1: 8, z0: -6, z1: 9, h: 10.5 };
export function buildHome(scene) {
  const scene_ = scene;
  P.initMaterials();
  const g = new THREE.Group(); scene.add(g);
  const H = ROOM.h, PHY = o => new THREE.MeshPhysicalMaterial(o);
  // ---------- sàn gỗ ----------
  const fl = T.floorWood([4, 4]); const floorM = T.mat(fl, { bump: 1.4, extra: { clearcoat: .25, clearcoatRoughness: .35 } });
  mesh(new THREE.PlaneGeometry(16, 15), floorM, g, [0, 0, 1.5], [-Math.PI / 2, 0, 0], false);
  // ---------- tường: vữa trên, ốp gỗ sơn dưới, len chân tường ----------
  const pl = T.plaster(0xEDE3D0, [3, 2]), wallM = T.mat(pl, { bump: .9 });
  const wainM = M.doorPaint;
  const wallPiece = (w, h, x, y, z, ry) => mesh(new THREE.BoxGeometry(w, h, .3), wallM, g, [x, y, z], [0, ry, 0], true);
  // tường sau (z = -6) có ô cửa sổ: x từ -6.2 đến -1.8, y từ 4.2 đến 8.6
  const WX0 = -6.2, WX1 = -1.8, WY0 = 4.4, WY1 = 8.6, ZB = -6.15;
  wallPiece(WX0 - ROOM.x0, H, (ROOM.x0 + WX0) / 2, H / 2, ZB, 0);
  wallPiece(ROOM.x1 - WX1, H, (WX1 + ROOM.x1) / 2, H / 2, ZB, 0);
  wallPiece(WX1 - WX0, WY0, (WX0 + WX1) / 2, WY0 / 2, ZB, 0);
  wallPiece(WX1 - WX0, H - WY1, (WX0 + WX1) / 2, (WY1 + H) / 2, ZB, 0);
  // tường trái (x = -8) liền, tường phải (x = 8) có ô cửa z từ 1.2 đến 4.8, cao 8.3
  wallPiece(15, H, ROOM.x0 - .15, H / 2, 1.5, Math.PI / 2);
  const DZ0 = 1.2, DZ1 = 4.8, DH = 8.3;
  wallPiece(DZ0 - ROOM.z0, H, ROOM.x1 + .15, H / 2, (ROOM.z0 + DZ0) / 2, Math.PI / 2);
  wallPiece(ROOM.z1 - DZ1, H, ROOM.x1 + .15, H / 2, (DZ1 + ROOM.z1) / 2, Math.PI / 2);
  wallPiece(DZ1 - DZ0, H - DH, ROOM.x1 + .15, (DH + H) / 2, (DZ0 + DZ1) / 2, Math.PI / 2);
  // ốp chân tường kiểu panô + nẹp + len
  const wainscot = (x0, x1, along, fixed, rot) => {
    const L = x1 - x0, n = Math.max(1, Math.round(L / 2.2));
    const base = mesh(RB(L, .5, .1, .02), wainM, g, [0, 0, 0]); const rail = mesh(RB(L, .16, .14, .05), wainM, g); const pan = mesh(new THREE.BoxGeometry(L, 2.4, .04), wainM, g);
    const place = (m, a, y, d) => { if (along === "x") m.position.set((x0 + x1) / 2, y, fixed + d); else { m.position.set(fixed + d, y, (x0 + x1) / 2); m.rotation.y = rot; } };
    place(base, 0, .25, .05); place(rail, 0, 2.55, .07); place(pan, 0, 1.3, .02);
    for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * L / n, p = mesh(RB(L / n - .35, 1.6, .05, .05, 3), wainM, g); if (along === 'x') p.position.set(c, 1.4, fixed + .06); else { p.position.set(fixed + .06, 1.4, c); p.rotation.y = rot; } }
  };
  wainscot(ROOM.x0, WX0, 'x', -6, 0); wainscot(WX0, WX1, 'x', -6, 0); wainscot(WX1, ROOM.x1, 'x', -6, 0);
  wainscot(ROOM.z0, ROOM.z1, 'z', ROOM.x0 + .0 + .0, -Math.PI / 2); g.children.slice(-0);
  // trần
  mesh(new THREE.PlaneGeometry(16, 15), PHY({ color: 0xF6F1E7, roughness: .95 }), g, [0, H, 1.5], [Math.PI / 2, 0, 0], false);

  // ---------- cửa sổ: khung, song chia ô, kính, bậu, cảnh ngoài trời ----------
  const win = new THREE.Group(); g.add(win); const fr = M.doorPaint;
  const ww = WX1 - WX0, wh = WY1 - WY0, wcx = (WX0 + WX1) / 2, wcy = (WY0 + WY1) / 2;
  for (const [w, h, x, y] of [[ww + .5, .25, 0, wh / 2 + .12], [ww + .5, .25, 0, -wh / 2 - .12], [.25, wh + .5, -ww / 2 - .12, 0], [.25, wh + .5, ww / 2 + .12, 0]]) mesh(RB(w, h, .16, .04), fr, win, [x, y, .15]);
  for (const [w, h, x, y] of [[ww, .14, 0, wh / 2 - .07], [ww, .14, 0, -wh / 2 + .07], [.14, wh, -ww / 2 + .07, 0], [.14, wh, ww / 2 - .07, 0], [.1, wh, 0, 0], [ww, .08, 0, .6]]) mesh(RB(w, h, .2, .02), fr, win, [x, y, -.12]);
  for (const [w, h, x, y] of [[ww, .12, 0, 0]]) mesh(RB(w, h, .32, .03), fr, win, [x, y - wh / 2 - .1, .28]);   // bậu cửa
  const glass = mesh(new THREE.PlaneGeometry(ww, wh), PHY({ color: 0xDDEEFF, roughness: .02, metalness: 0, transparent: true, opacity: .12, clearcoat: 1 }), win, [0, 0, -.13], [0, 0, 0], false);
  glass.receiveShadow = false;
  win.position.set(wcx, wcy, -6.1);
  const outside = canvasTex(1024, 1024, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7EC3EC'); gr.addColorStop(.6, '#CFEAF6'); gr.addColorStop(1, '#F2EAD8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, s] of [[200, 160, 1.4], [700, 120, 1.1], [520, 260, .9]]) for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + k * 30 * s, y + Math.sin(k * 2) * 10, 40 * s, 0, 7); c.fill(); }
    for (let i = 0; i < 7; i++) { const x = i * 150 - 20, bh = 250 + hash(i) * 260; c.fillStyle = ['#E8D6C0', '#D7C2A8', '#F1E4CF', '#CDB79C'][i % 4]; c.fillRect(x, h - bh, 130, bh); c.fillStyle = 'rgba(90,120,150,.55)'; for (let r = 0; r < 12; r++) for (let k = 0; k < 4; k++) c.fillRect(x + 12 + k * 30, h - bh + 20 + r * 36, 18, 22); }
    for (let i = 0; i < 9; i++) { const x = hash(i + 3) * w, y = h - 120 - hash(i) * 80; c.fillStyle = i % 2 ? '#5E9E5A' : '#4E8A4C'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(x + Math.cos(k) * 50, y + Math.sin(k * 1.3) * 40, 60, 0, 7); c.fill(); } }
  });
  const sky = mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshBasicMaterial({ map: outside }), g, [wcx, 6, -14], [0, 0, 0], false); sky.castShadow = false;
  // rèm vải lanh có nếp gấp, thanh treo, đầu trang trí
  const lin = T.linen(0xE7C6A2, [3, 3]), curM = T.mat(lin, { bump: 1.2, extra: { side: THREE.DoubleSide, sheen: .5, sheenColor: new THREE.Color(0xFFF0DD) } });
  const curtains = [];
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1.8, 7.4, 48, 24), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), v = (3.7 - y) / 7.4; p.setZ(i, Math.sin(x * 9 + s) * .14 * (1 - v * .3) + Math.sin(x * 23) * .02); p.setX(i, x * (1 - v * .12 * (s < 0 ? 1 : 1)) + s * v * v * .15); }
    geo.computeVertexNormals();
    const c = mesh(geo, curM, g, [wcx + s * (ww / 2 + .8), 5.6, -5.55]); curtains.push(c);
    for (let k = 0; k < 7; k++) mesh(new THREE.TorusGeometry(.07, .015, 6, 16), M.brass, g, [wcx + s * (ww / 2 + .8) - .8 + k * .27, 9.32, -5.5]);
  }
  mesh(new THREE.CylinderGeometry(.045, .045, ww + 4, 16), M.brass, g, [wcx, 9.35, -5.5], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.1, 16, 12), M.brass, g, [wcx + s * (ww / 2 + 2), 9.35, -5.5]);

  // ---------- góc làm việc ----------
  const desk = P.makeDesk(); desk.position.set(-4, 0, -4.7); g.add(desk);
  const TOP = 3.0;
  const laptop = P.makeLaptop(); laptop.position.set(-4.3, TOP, -4.65); laptop.rotation.y = .05; g.add(laptop);
  const mug = P.makeMug(); mug.position.set(-2.35, TOP, -3.72); g.add(mug);
  const lamp = P.makeLamp(); lamp.position.set(-6.1, TOP, -5.3); lamp.rotation.y = .7; g.add(lamp);
  const cup = P.makePenCup(); cup.position.set(-5.9, TOP, -4.3); g.add(cup);
  const nb = P.makeNotebook(); nb.position.set(-3.05, TOP, -5.05); nb.rotation.y = -.25; g.add(nb);
  const pen = P.makePen(0x222222); pen.position.set(-3.0, TOP + .15, -5.0); pen.rotation.set(Math.PI / 2, 0, 1.2); g.add(pen);
  const mouse = P.makeMouse(); mouse.position.set(-3.2, TOP, -4.0); mouse.rotation.y = -.2; g.add(mouse);
  const deskPlant = P.makePlant(.42, 1); deskPlant.position.set(-2.1, TOP, -5.35); g.add(deskPlant);
  const outlet = P.makeOutlet(); outlet.position.set(-1.3, 1.1, -5.98); g.add(outlet);
  const charger = P.makeCharger(); charger.position.set(-1.3, .92, -5.98); g.add(charger);
  const cable = P.makeCable([[-1.3, .92, -5.72], [-1.3, .4, -5.6], [-1.5, .04, -5.3], [-2.3, .04, -5.2], [-2.6, .5, -5.55], [-2.7, 2.2, -5.75], [-2.8, 2.98, -5.6], [-3.3, 3.03, -5.0], [-3.62, 3.03, -4.75]], .02); g.add(cable);
  const chair = P.makeChair(); chair.position.set(-4.2, 0, -1.9); chair.rotation.y = Math.PI + .15; g.add(chair);
  // kệ treo tường trên bàn: sách, khung ảnh, chậu sen đá
  const shelf = new THREE.Group(); shelf.position.set(-.4, 6.2, -5.75); g.add(shelf);
  mesh(RB(3.4, .14, .9, .03), M.desk, shelf, [0, 0, .45]);
  for (const x of [-1.3, 1.3]) mesh(RB(.08, .6, .7, .02), M.steelBlack, shelf, [x, -.3, .35]);
  const bcol = ['#B4533C', '#2F5D50', '#E2A93B', '#41598A', '#8A5A8C', '#C56B6B', '#3D7A6E'], btit = ['MÈO', 'NẤU ĂN', 'THƠ', 'EXCEL', 'DU LỊCH', 'TRUYỆN', 'CÂY'];
  let bx = -1.5; for (let i = 0; i < 7; i++) { const w = .16 + hash(i) * .1, h = .9 + hash(i + 3) * .35, b = P.makeBook(w, h, .62, bcol[i], btit[i]); b.position.set(bx + w / 2, .07 + h / 2, .4); if (i === 6) { b.rotation.z = -.35; b.position.x += .2; b.position.y -= .06; } shelf.add(b); bx += w + .015; }
  const photo = new THREE.Group(); photo.position.set(.7, .07, .4); shelf.add(photo);
  const pic = canvasTex(256, 320, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9AD0EC'); gr.addColorStop(1, '#F4D7A8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#F29A4A'; c.beginPath(); c.ellipse(128, 220, 70, 55, 0, 0, 7); c.fill(); c.beginPath(); c.arc(128, 150, 52, 0, 7); c.fill(); c.beginPath(); c.moveTo(86, 120); c.lineTo(92, 70); c.lineTo(118, 106); c.fill(); c.beginPath(); c.moveTo(170, 120); c.lineTo(164, 70); c.lineTo(138, 106); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(110, 150, 6, 0, 7); c.arc(146, 150, 6, 0, 7); c.fill(); });
  mesh(RB(.7, .86, .08, .02), M.walnut, photo, [0, .43, 0], [-.12, 0, 0]);
  mesh(new THREE.PlaneGeometry(.56, .7), new THREE.MeshStandardMaterial({ map: pic, roughness: .3 }), photo, [0, .44, .045], [-.12, 0, 0], false);
  const succ = P.makePlant(.32, 0); succ.position.set(1.35, .07, .45); shelf.add(succ);

  // ---------- góc sofa ----------
  const sofa = P.makeSofa(); sofa.position.set(3.6, 0, -4.15); g.add(sofa);
  const rugT = T.rugTex(), rug = mesh(RB(8.4, .06, 5.6, .03, 2), T.mat(rugT, { bump: 3 }), g, [2.2, .03, .4]);
  for (const s of [-1, 1]) for (let i = 0; i < 56; i++) mesh(new THREE.CylinderGeometry(.018, .012, .3, 5), PHY({ color: 0xEADBC2, roughness: 1 }), g, [-1.9 + i * .15 + (hash(i) - .5) * .03, .015, .4 + s * 2.95 + (hash(i + s) - .5) * .05], [Math.PI / 2 + (hash(i + 2) - .5) * .3, 0, (hash(i + 5) - .5) * .4]);
  // bàn trà nhỏ gỗ óc chó
  const ct = new THREE.Group(); ct.position.set(6.5, 0, 2.1); g.add(ct);
  mesh(new THREE.CylinderGeometry(1.0, 1.0, .1, 48), M.walnut, ct, [0, 1.55, 0]);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; mesh(new THREE.CylinderGeometry(.05, .035, 1.55, 12), M.walnut, ct, [Math.cos(a) * .6, .76, Math.sin(a) * .6], [Math.sin(a) * .12, 0, -Math.cos(a) * .12]); }
  const bigPlant = P.makePlant(1.25, 1); bigPlant.position.set(7.0, 0, -4.9); g.add(bigPlant);
  // tranh tường trên sofa
  const art = canvasTex(512, 384, (c, w, h) => { c.fillStyle = '#F4EBDD'; c.fillRect(0, 0, w, h); c.fillStyle = '#E08E5B'; c.beginPath(); c.arc(330, 150, 70, 0, 7); c.fill(); c.fillStyle = '#5E8C86'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(160, 170, 300, 290); c.quadraticCurveTo(400, 230, 512, 280); c.lineTo(512, 384); c.lineTo(0, 384); c.fill(); c.fillStyle = '#2F5D50'; c.beginPath(); c.moveTo(0, 340); c.quadraticCurveTo(220, 250, 512, 350); c.lineTo(512, 384); c.lineTo(0, 384); c.fill(); });
  const fart = new THREE.Group(); fart.position.set(3.6, 6.0, -5.95); g.add(fart);
  mesh(RB(3.0, 2.3, .1, .02), M.walnut, fart, [0, 0, .05]); mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshStandardMaterial({ map: art, roughness: .7 }), fart, [0, 0, .105], [0, 0, 0], false);
  // đèn cây cạnh sofa (bật buổi tối)
  const fLamp = new THREE.Group(); fLamp.position.set(.15, 0, -5.1); g.add(fLamp);
  mesh(new THREE.CylinderGeometry(.45, .5, .08, 32), M.steelBlack, fLamp, [0, .04, 0]); mesh(new THREE.CylinderGeometry(.04, .04, 6.2, 12), M.brass, fLamp, [0, 3.1, 0]);
  const shadeT = T.linen(0xF4E6CC, [2, 1]), fShade = mesh(new THREE.CylinderGeometry(.7, .9, 1.1, 40, 1, true), T.mat(shadeT, { bump: .8, extra: { side: THREE.DoubleSide, emissive: new THREE.Color(0xFFB868), emissiveIntensity: 0 } }), fLamp, [0, 6.5, 0]);
  const fLight = new THREE.PointLight(0xFFC27A, 0, 16, 1.4); fLight.position.set(0, 6.2, .1); fLamp.add(fLight);

  // ---------- cửa + hành lang ----------
  const door = P.makeDoor(); door.position.set(ROOM.x1 + .02, 0, (DZ0 + DZ1) / 2); door.rotation.y = -Math.PI / 2; g.add(door);
  const hall = new THREE.Group(); g.add(hall);
  mesh(new THREE.PlaneGeometry(8.5, 10), T.mat(T.plaster(0xE9E2D6, [2, 2]), { bump: .6 }), hall, [ROOM.x1 + 4.25, 0.001, 3], [-Math.PI / 2, 0, 0], false).material.color.set(0xBFB3A3);
  mesh(new THREE.PlaneGeometry(10, 10.5), wallM, hall, [ROOM.x1 + 6.5, 5.25, 3], [0, -Math.PI / 2, 0], false);
  mesh(new THREE.PlaneGeometry(8, 10), PHY({ color: 0xEDE8DF, roughness: .9 }), hall, [ROOM.x1 + 4, 9.6, 3], [Math.PI / 2, 0, 0], false);
  const hallLamp = mesh(new THREE.CylinderGeometry(.6, .6, .08, 32), new THREE.MeshBasicMaterial({ color: 0xFFF1D6 }), hall, [ROOM.x1 + 3, 9.55, 3], [0, 0, 0], false);
  const hallSpot = new THREE.SpotLight(0xFFD8A0, 0, 30, .7, .55, 1.2); hallSpot.position.set(ROOM.x1 + 4.5, 8.4, 3); hallSpot.target.position.set(ROOM.x1 - 5, 0, 3.4);
  const hallFill = new THREE.PointLight(0xFFD49A, 0, 14, 1.3); hallFill.position.set(ROOM.x1 + 3.5, 7.5, 3); g.add(hallFill);
  hallSpot.castShadow = true; hallSpot.shadow.mapSize.set(1024, 1024); hallSpot.shadow.bias = -.0006; hallSpot.shadow.radius = 4; g.add(hallSpot, hallSpot.target);

  // ---------- đèn ----------
  const sun = new THREE.DirectionalLight(0xFFE2B5, 4.2); sun.position.set(wcx - 3, 15, -18); sun.target.position.set(wcx + 1.2, 0, 1.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 5; g.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xFFF2E0, 0xB08A66, .9); g.add(hemi);
  const fill = new THREE.DirectionalLight(0xCFE0FF, .55); fill.position.set(6, 7, 12); g.add(fill);
  const bounce = new THREE.PointLight(0xFFD6A8, 6, 14, 1.6); bounce.position.set(-3, 1.2, 1.5); g.add(bounce);   // nắng dội từ sàn
  const lampLight = new THREE.PointLight(0xFFD29A, 0, 6, 1.5); g.add(lampLight);
  const moon = new THREE.DirectionalLight(0x8FA8E0, 0); moon.position.set(wcx - 2, 12, -16); moon.target.position.set(wcx + 1, 0, 1); g.add(moon, moon.target);
  // ---------- vệt nắng + bụi bay ----------
  const beamT = canvasTex(64, 256, (c, w, h) => { const r = c.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,236,196,.75)'); r.addColorStop(1, 'rgba(255,236,196,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); const s = c.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.25, 'rgba(0,0,0,0)'); s.addColorStop(.75, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = s; c.fillRect(0, 0, w, h); });
  const beamM = new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = new THREE.Group(); g.add(beams);
  const sdir = sun.target.position.clone().sub(sun.position).normalize();
  for (let i = 0; i < 3; i++) { const a = V(wcx - 1.4 + i * 1.4, wcy + .3, -6.0), len = 9; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, len), beamM); m.position.copy(a).addScaledVector(sdir, len / 2); m.quaternion.setFromUnitVectors(V(0, -1, 0), sdir); m.rotateY(.6 + i * .3); beams.add(m); }
  const NDUST = 160, dpos = new Float32Array(NDUST * 3), dseed = [];
  for (let i = 0; i < NDUST; i++) { const u = hash(i * 3.1), a = V(wcx + (hash(i * 5.3) - .5) * ww, wcy + (hash(i * 7.7) - .5) * wh, -6).addScaledVector(sdir, 1 + u * 8); dseed.push(a); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xFFF1D6, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(dust);

  const env = { day: 1 };
  return {
    group: g, scene, desk, laptop, mug, lamp, chair, sofa, door, rug, shelf, cable, curtains, beams, dust, outlet, bigPlant, ct,
    lights: { hallFill, sun, hemi, fill, bounce, hallSpot, hallLamp, lampLight, fLight, fShade }, TOP, DZ0, DZ1,
    // mood: 'day' | 'dim' (chấm đỏ) | 'night'
    setMood(mood, k = 1) {
      const day = mood === 'day', dim = mood === 'dim', night = mood === 'night';
      sun.intensity = day ? 3.3 : dim ? 1.1 : 0; hemi.intensity = day ? .9 : dim ? .32 : .08; fill.intensity = day ? .55 : dim ? .18 : .05;
      hemi.color.set(night ? 0x4A5A8A : 0xFFF2E0); hemi.groundColor.set(night ? 0x1a1820 : 0xB08A66);
      bounce.intensity = day ? 6 : dim ? 1.2 : 0; beams.visible = day; dust.visible = day || dim; beamM.opacity = .1;
      sky.material.color.setScalar(day ? 1 : dim ? .55 : .12); sky.material.color.b *= night ? 1.8 : 1;
      hallSpot.intensity = night ? 70 * k : 0; hallFill.intensity = night ? 30 * k : 0; hallLamp.material.color.set(night ? 0xFFF1D6 : 0xAAA59C);
      fLight.intensity = 0; fShade.material.emissiveIntensity = 0; moon.intensity = night ? .5 : 0;
      scene.environmentIntensity = day ? .35 : dim ? .12 : .025; scene.background.set(night ? 0x07090f : dim ? 0x6a6258 : 0xE9E1D2);
    },
    lampOn(k) { fLight.intensity = 22 * k; fShade.material.emissiveIntensity = .9 * k; },
    update(t) {
      for (let i = 0; i < NDUST; i++) { const a = dseed[i]; dpos[i * 3] = a.x + Math.sin(t * .23 + i) * .35; dpos[i * 3 + 1] = a.y + Math.sin(t * .17 + i * 2.1) * .3 + ((t * .05 + hash(i)) % 1 - .5) * .3; dpos[i * 3 + 2] = a.z + Math.cos(t * .19 + i * 1.3) * .3; }
      dgeo.attributes.position.needsUpdate = true;
      curtains.forEach((c, i) => c.rotation.x = Math.sin(t * .7 + i) * .012);
    }
  };
}
