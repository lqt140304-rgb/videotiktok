// Đạo diễn: 19 cảnh theo timeline giọng nói. window.renderAt(t) vẽ đúng khung hình ở giây t.
import { THREE, lerp, clamp, sstep as ss, hash, rng } from './common.js';
import { makeHamster } from './ham.js'; import { makeSen } from './senv2.js';
import { buildWorld, ROOM } from './world.js'; import { makeLights } from './lights.js';
import { cv, tex } from './tex.js';

const QS = new URLSearchParams(location.search);
const TL = await (await fetch('build/timeline.json')).json();
const SCN = Object.fromEntries(TL.scenes.map(s => [s.id, s]));
const $ = id => document.getElementById(id);
const canvas = $('c'), W = innerWidth, Hh = innerHeight;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, Hh, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
const world = buildWorld(scene), L = makeLights(scene, renderer, world);
const ham = makeHamster(); scene.add(ham.root);
const sen = makeSen(); scene.add(sen.root);
const cam = new THREE.PerspectiveCamera(50, W / Hh, .004, 80);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const C = world.cage, BED = C.bed;

// ---------- đạo cụ phụ ----------
const seedMat = new THREE.MeshStandardMaterial({ map: tex(cv(64, 64, (q, w, h) => { q.fillStyle = '#2F2A26'; q.fillRect(0, 0, w, h); q.fillStyle = '#EDE6DA'; for (let i = 0; i < 4; i++) q.fillRect(i * 16 + 5, 0, 4, h); })), roughness: .45 });
const handSeed = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), seedMat); handSeed.scale.set(.05, .032, .1); ham.hold.add(handSeed); // trong hệ toạ độ hamster (x0.085)
const senSeed = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), seedMat); senSeed.scale.set(.0042, .0027, .0085); scene.add(senSeed);
// hạt rơi khi xả kho
const fallN = 40, fall = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), seedMat, fallN); fall.castShadow = true; scene.add(fall);
const dm = new THREE.Object3D();
// vệt kéo dưa trên lớp lót
const trailM = new THREE.MeshBasicMaterial({ color: 0x9C8058, transparent: true, opacity: .35, depthWrite: false });
const trail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), trailM); trail.rotation.x = -Math.PI / 2; C.g.add(trail);
// 3 cốc cà phê
const mugs = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .03, .085, 20), new THREE.MeshPhysicalMaterial({ color: [0xFFF2D8, 0xBFE0F0, 0xF4B6C2][i], roughness: .3, clearcoat: 1 })); m.position.set((i - 1) * .09, .04, (i % 2) * .05); m.castShadow = true; mugs.add(m); const cof = new THREE.Mesh(new THREE.CircleGeometry(.03, 16), new THREE.MeshStandardMaterial({ color: 0x4a2a18 })); cof.rotation.x = -Math.PI / 2; cof.position.set((i - 1) * .09, .08, (i % 2) * .05); mugs.add(cof); }
mugs.position.set(ROOM.x0 + .45, .57, .1); scene.add(mugs);
// sprite hiệu ứng
function spriteTex(draw, w = 256, h = 256) { const t = tex(cv(w, h, draw)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
const SPR = {};
const mkSpr = (k, t, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(s, s, 1); sp.visible = false; scene.add(sp); SPR[k] = sp; return sp; };
mkSpr('zzz', spriteTex((q, w, h) => { q.fillStyle = 'rgba(255,255,255,.92)'; q.strokeStyle = '#6B8FB8'; q.lineWidth = 8; q.beginPath(); q.arc(w * .55, h * .45, w * .36, 0, 7); q.fill(); q.stroke(); q.beginPath(); q.arc(w * .18, h * .86, 16, 0, 7); q.fill(); q.stroke(); q.fillStyle = '#4A6FA5'; q.font = '800 90px "Baloo 2"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Zzz', w * .55, h * .47); }), .07);
mkSpr('bang', spriteTex((q, w, h) => { q.fillStyle = '#FFD23F'; q.strokeStyle = '#5a2a10'; q.lineWidth = 10; q.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 80 : 120; q.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } q.closePath(); q.fill(); q.stroke(); q.fillStyle = '#C2410C'; q.font = '800 150px "Baloo 2"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('!', w / 2, h / 2 + 8); }), .06);
mkSpr('puff', spriteTex((q, w, h) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.arc(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 60, 40, 0, 7); q.fill(); } q.fillStyle = '#7a4a2a'; q.font = '800 70px "Baloo 2"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('phụt!', w / 2, h / 2); }), .06);
const smellT = spriteTex((q, w, h) => { q.strokeStyle = 'rgba(120,200,60,.85)'; q.lineWidth = 16; q.lineCap = 'round'; for (let k = 0; k < 3; k++) { q.beginPath(); for (let y = h - 10; y > 10; y -= 6) q.lineTo(w * (.3 + k * .2) + Math.sin(y * .05 + k) * 18, y); q.stroke(); } });
for (let i = 0; i < 4; i++) mkSpr('smell' + i, smellT, .08);
const heartT = spriteTex((q, w, h) => { q.fillStyle = '#FF6F91'; q.strokeStyle = '#fff'; q.lineWidth = 10; q.beginPath(); q.moveTo(w / 2, h * .8); q.bezierCurveTo(w * .05, h * .5, w * .2, h * .1, w / 2, h * .32); q.bezierCurveTo(w * .8, h * .1, w * .95, h * .5, w / 2, h * .8); q.fill(); q.stroke(); });
for (let i = 0; i < 5; i++) mkSpr('heart' + i, heartT, .035);
const dustT = spriteTex((q, w, h) => { for (let i = 0; i < 30; i++) { q.fillStyle = `rgba(250,240,220,${.5 + Math.random() * .5})`; q.save(); q.translate(w / 2 + (Math.random() - .5) * 180, h / 2 + (Math.random() - .5) * 180); q.rotate(Math.random() * 6); q.fillRect(-14, -3, 28, 6); q.restore(); } });
mkSpr('dust', dustT, .1);
const lineT = spriteTex((q, w, h) => { q.strokeStyle = 'rgba(255,255,255,.8)'; q.lineWidth = 6; for (let i = 0; i < 9; i++) { q.beginPath(); const y = 30 + i * 24; q.moveTo(20 + (i % 3) * 30, y); q.lineTo(200 - (i % 2) * 40, y); q.stroke(); } });
mkSpr('speed', lineT, .12);

// ---------- tiện ích thời gian theo lời thoại ----------
const norm = s => s.toLowerCase().normalize('NFC').replace(/[.,!?…:"“”]/g, '');
function W_(id, li, word, nth = 0, end = false) {
  const sc = SCN[id], lines = li == null ? sc.lines : [sc.lines[li]]; let k = 0;
  for (const l of lines) for (const w of l.words) if (norm(w.w) === norm(word) || norm(w.w).startsWith(norm(word))) { if (k++ === nth) return end ? w.e : w.s; }
  console.error('LOG missing word', id, li, word); return sc.start;
}
const LN = (id, li) => SCN[id].lines[li];
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const win = (t, a, b, f = .25) => ss(a - f, a + f * .4, t) * (1 - ss(b - f * .4, b + f, t)); // bật trong [a,b] mượt
// ---------- đặt lồng / hamster / Sen ----------
const CAGE_AT = { table: { p: world.tableTop.clone(), r: 0 }, cab: { p: world.cabTop.clone(), r: Math.PI / 2 } };
let cageRot = 0;
function placeCage(p, r) { C.g.position.copy(p); C.g.rotation.set(0, r, 0); cageRot = r; C.g.updateMatrixWorld(true); }
const CW = (x, y, z) => C.g.localToWorld(V3(x, y, z));
function H(t, o) { const p = CW(o.lx || 0, BED + (o.ly || 0), o.lz || 0); ham.animate(t, { ...o, x: p.x, y: p.y, z: p.z, h: cageRot + (o.lh || 0) }); return p; }
const hamHead = () => ham.head.getWorldPosition(V3(0, 0, 0));
function S(t, o) { const p = o.world ? V3(o.x, 0, o.z) : CW(o.lx || 0, 0, o.lz || 0); sen.root.visible = true; sen.animate(t, { ...o, x: p.x, y: 0, z: p.z, h: o.world ? o.h : cageRot + (o.lh || 0) }); return p; }
const senHead = () => sen.head.getWorldPosition(V3(0, 0, 0));
// ---------- camera ----------
const P = (a, b, u) => a.clone().lerp(b, u);
function shake(t, amt) { return V3(Math.sin(t * .83) * amt + Math.sin(t * 2.1) * amt * .3, Math.sin(t * 1.13) * amt * .8, Math.sin(t * .67) * amt); }
function orbit(c, r, a, y) { return V3(c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r); }

// ---------- overlay ----------
const OV = {}; for (const id of ['chip', 'lesson', 'pop', 'count', 'xlabel', 'board', 'cta', 'next', 'sub', 'disc', 'split', 'tagTop', 'tagBot']) OV[id] = $(id);
function show(id, a, sc = 1, extra = '') { const e = OV[id]; e.style.opacity = a; const base = id === 'board' ? 'rotate(-3deg)' : (['chip', 'lesson', 'pop', 'xlabel', 'next'].includes(id) ? 'translateX(-50%)' : ''); e.style.transform = `${base} scale(${sc}) ${extra}`; }
const popS = (t, t0) => { const x = clamp((t - t0) / .35); return x >= 1 ? 1 : 1 + Math.sin(x * Math.PI) * .25 - (1 - x) * .6 * (1 - x); };
let ovState = {};
function ov(id, a, b, t, html, opt = {}) { if (t < a - .3 || t > b + .3) return; const k = win(t, a, b, .2); if (html != null && OV[id].innerHTML !== html) OV[id].innerHTML = html; ovState[id] = [k, opt.pop === false ? 1 : popS(t, a) * (opt.s || 1)]; }
// phụ đề: cụm ≤ 4 chữ hiện dần theo lời đọc, một chú hamster nhỏ chạy theo dưới chữ đang đọc
const CHUNKS = [];
for (const sc of TL.scenes) for (const l of sc.lines) { let cur = []; l.words.forEach((w, i) => { cur.push(w); const br = /[.,!?…:]$/.test(w.w) && cur.length >= 2 || cur.length >= 4; if (br || i === l.words.length - 1) { CHUNKS.push({ who: l.who, words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; } }); }
for (let i = 0; i < CHUNKS.length; i++) CHUNKS[i].hold = Math.min(CHUNKS[i].e + .35, i + 1 < CHUNKS.length ? CHUNKS[i + 1].s - .02 : 1e9);
// hamster chạy: 2 khung (chân trái/phải) vẽ bằng canvas
const runnerImgs = [0, 1].map(f => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d');
  const body = (x, y, rx, ry, col) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); };
  q.lineWidth = 5; q.strokeStyle = '#6B4226';
  for (const [x, dx] of [[44, f ? -8 : 6], [84, f ? 6 : -8]]) { q.fillStyle = '#F6A3AE'; q.beginPath(); q.ellipse(x + dx, 104, 9, 6, 0, 0, 7); q.fill(); q.stroke(); }
  body(64, 70, 46, 38, '#F2C27E'); q.beginPath(); q.ellipse(64, 70, 46, 38, 0, 0, 7); q.stroke();
  body(64, 84, 30, 20, '#FFF6E6');
  for (const x of [36, 92]) { body(x, 36, 12, 12, '#F2C27E'); q.beginPath(); q.ellipse(x, 36, 12, 12, 0, 0, 7); q.stroke(); body(x, 37, 6, 6, '#F6A3AE'); }
  body(80, 62, 6, 7, '#2a1a10'); body(82, 59, 2.2, 2.2, '#fff'); body(98, 74, 6, 4, '#F6A3AE'); body(106, 66, 4, 3, '#E88496');
  body(46, 62, 5.5, 6.5, '#2a1a10'); body(48, 59, 2, 2, '#fff'); body(34, 74, 6, 4, '#F6A3AE');
  return c.toDataURL(); });
let subKey = '';
function subtitles(t) {
  const c = CHUNKS.find(c => t >= c.s - .08 && t <= c.hold), e = OV.sub, rn = $('runner');
  if (!c) { e.style.opacity = 0; rn.style.opacity = 0; return; }
  const key = c.s + c.who;
  if (key !== subKey) { subKey = key; e.className = 'ov ' + (c.who === 'BB' ? 'bb' : 'sen'); e.innerHTML = `<div class="txt">${c.words.map(w => `<span class="w">${w.w}</span>`).join('')}</div>`; }
  const sp = e.querySelectorAll('.w');
  c.words.forEach((w, i) => { const k = clamp((t - w.s + .06) / .14), on = t >= w.s && t < w.e + .05; sp[i].style.opacity = k; sp[i].style.transform = `translateY(${(1 - k) * 1.5}vw) scale(${(.7 + .3 * k) * (on ? 1.08 : 1)})`; });
  const a = clamp((t - c.s + .08) / .1) * (1 - clamp((t - c.hold + .1) / .1));
  e.style.opacity = a; e.style.transform = '';
  // hamster chạy dưới chữ: nội suy giữa tâm các chữ theo thời gian
  const txt = e.querySelector('.txt'), tb = txt.getBoundingClientRect(), centers = [...sp].map(x => { const r = x.getBoundingClientRect(); return r.left + r.width / 2; });
  let x = centers[0]; for (let i = 0; i < c.words.length; i++) { const w = c.words[i], nx = i + 1 < c.words.length ? centers[i + 1] : centers[i]; if (t >= w.s) x = lerp(centers[i], nx, clamp((t - w.s) / Math.max(.05, (c.words[i + 1]?.s ?? w.e) - w.s))); }
  const hop = Math.abs(Math.sin(t * 16)) * innerWidth * .012, sz = innerWidth * .09;
  rn.src = runnerImgs[Math.floor(t * 8) % 2]; rn.style.opacity = a; rn.style.left = (x - sz / 2) + 'px'; rn.style.top = (tb.bottom + innerWidth * .005 - hop) + 'px';
  rn.style.transform = c.who === 'BB' ? '' : 'scaleX(1)';
}

// ---------- trạng thái mặc định mỗi khung ----------
function resetWorld(t) {
  placeCage(CAGE_AT.table.p, 0);
  C.roof.position.set(0, 0, 0); C.roof.rotation.set(0, 0, 0); C.lid.rotation.set(0, 0, 0);
  C.apple.visible = t < SCN.s10.start; C.appleRot.visible = t >= SCN.s10.start && t < SCN.s11.start + 1.0;
  C.appleRot.position.set(.01, .006, .035); C.appleRot.rotation.set(0, 0, .1);
  C.note.visible = t >= W_('s06', 1, 'ghi') + .2;
  C.cucumber.visible = false; C.cucumber.position.set(.1, BED + .004, -.02); C.cucumber.rotation.set(0, 0, 0);
  C.wheel.rotation.z = 0; trail.visible = false;
  mugs.visible = t >= SCN.s16.lines[1].s - .4;
  world.bin.lid.rotation.set(0, 0, 0); world.bin.lid.position.set(0, .33, 0);
  world.bed.lump.scale.set(1, 1, 1); world.bed.lump.position.y = .5; world.bed.pillow2.position.set(-.05, .8, -.45);
  sen.root.visible = false; ham.root.visible = true; handSeed.visible = false; senSeed.visible = false; fall.visible = false;
  for (const k in SPR) SPR[k].visible = false;
  world.clock.set(5, 40);
  ovState = {};
}
const nestP = [.2, .1];
// ================== 19 CẢNH ==================
// mỗi cảnh trả về { preset, cam:{p,l,f}, focus, rad } ; size/move dùng để kiểm tra luật máy quay
const SHOTS = {
  s01: { size: 'TC', move: 'cẩu xuống (từ trần)', run(t, lt, u) {
    H(t, { lx: 0, lz: .02, stand: 1, cheekL: 1, cheekR: 1, look: [0, lerp(-.5, -.25, u), 0], eye: 1.05 });
    const k = eio(clamp(lt / 3.6));
    const p = P(V3(1.5, 2.62, 1.1), V3(.52, .68, -1.08), k), l = P(V3(.3, .25, -1.5), V3(.45, .56, -1.73), eio(clamp(lt / 3.3)));
    const tc = W_('s01', 0, 'chở'); ov('pop', tc, SCN.s01.end + .2, t, 'ĐANG CHỞ HÀNG 📦');
    world.clock.set(5, 35);
    return { preset: 'dusk', cam: { p, l, f: lerp(62, 40, k) }, focus: V3(.4, .4, -1.4), rad: 3.2 };
  } },
  s02: { size: 'TC', move: 'trượt ngang qua vai Sen', run(t, lt, u) {
    const walkT = clamp(lt / 2.4), a = V3(1.55, 0, .25), b = V3(.62, 0, -1.0), p = P(a, b, eio(walkT));
    const hdg = Math.atan2(b.x - a.x, b.z - a.z), bend = ss(2.2, 2.9, lt) * .55;
    const ex = t > W_('s02', 0, 'con', 1) ? 'shock' : 'open';
    S(t, { world: 1, x: p.x, z: p.z, h: hdg, walk: (1 - ss(.85, 1, walkT)) * 1, ph: lt * 8, bend, expr: ex, props: { bag: 1 }, outfit: 'office', look: [0, bend * .3, 0] });
    H(t, { lx: 0, lz: .02, stand: .9, cheekL: 1, cheekR: 1, look: [.3, -.2, 0] });
    const fwd = V3(Math.sin(hdg), 0, Math.cos(hdg)), right = V3(Math.cos(hdg), 0, -Math.sin(hdg));
    const cp = P(V3(3.1, 1.6, 1.0), V3(2.35, 1.42, .15), eio(u));
    return { preset: 'dusk', cam: { p: cp.add(shake(t, .006)), l: P(p.clone().setY(.8), V3(.5, .6, -1.45), .35 + .4 * eio(u)), f: 46 }, focus: V3(.8, .5, -1.2), rad: 2.5 };
  } },
  s03: { size: 'TrC', move: 'đẩy vào (góc thấp trong lồng)', run(t, lt, u) {
    S(t, { lx: .02, lz: .62, lh: Math.PI, crouch: .9, bend: .45, expr: 'worried', look: [0, -.3, 0] });
    H(t, { lx: 0, lz: .03, lh: 0, stand: .5 * ss(0, .6, lt), cheekL: 1, cheekR: 1, look: [0, -.45, 0], ear: t > W_('s03', 0, 'lại') ? .4 : 0 });
    const k = eio(u), p = CW(lerp(.26, .24, k), BED + lerp(.06, .08, k), lerp(-.19, -.15, k)), l = P(hamHead(), senHead(), .5);
    return { preset: 'dusk', cam: { p, l, f: lerp(88, 80, k) }, focus: CW(0, .3, .2), rad: 1.2, dof: 1 };
  } },
  s04: { size: 'TC', move: 'lia theo Sen chạy', run(t, lt, u) {
    const path = [V3(.75, 0, -.95), V3(-.4, 0, -.2), V3(-2.3, 0, .45), V3(-1.2, 0, 1.2), V3(.4, 0, .9), V3(1.3, 0, .1)];
    const curve = new THREE.CatmullRomCurve3(path), uu = clamp(lt / (SCN.s04.end - SCN.s04.start - .1)), p = curve.getPoint(uu), tg = curve.getTangent(uu);
    const stop = win(uu, .36, .46, .05); // dừng lấy balo
    S(t, { world: 1, x: p.x, z: p.z, h: Math.atan2(tg.x, tg.z), walk: 1.25 * (1 - stop), ph: lt * 11, expr: 'shock', props: { phone: 1 }, outfit: 'office', tired: 0 });
    const hp = H(t, { lx: 0, lz: .02, stand: .9, cheekL: 1, cheekR: 1, look: [clamp(Math.atan2(p.x - .45, p.z + 1.75) * .6, -.9, .9), -.1, 0] });
    const cp = V3(lerp(2.7, 2.3, u), 1.55, lerp(2.5, 2.7, u)), look = P(V3(.45, .62, -1.5), p.clone().setY(.75), .75);
    return { preset: 'dusk', cam: { p: cp, l: look, f: 52 }, focus: V3(1.4, .5, 0), rad: 3.8 };
  } },
  s05: { size: 'TrC', move: 'bay vòng nửa vòng quanh Bánh Bao', run(t, lt, u) {
    const tx = W_('s05', 0, 'túi'), tv = W_('s05', 0, 'vai'), tf = W_('s05', 0, 'đồ');
    const xr = ss(tx - .2, tx + .3, t) * (1 - ss(SCN.s05.end - .5, SCN.s05.end, t));
    const pw = win(t, tf, tf + 1.3, .2);
    H(t, { lx: 0, lz: .02, lh: .3, stand: .85, cheekL: 1, cheekR: 1, xray: xr, pawL: pw * .9, look: [0, -.1, 0] });
    S(t, { lx: .7, lz: .62, lh: Math.PI + .5, sit: 1, expr: 'worried', props: { phone: 1 }, armR: [-.9, .3, .1, -1.1, 0], armL: [-.4, -.2, 0, -.9, 0], look: [0, .25, 0] });
    ov('xlabel', tx + .2, SCN.s05.end - .2, t, null);
    const c = CW(0, BED + .07, .02), a = lerp(1.35, -.55, eio(u)), r = lerp(.5, .42, u);
    const p = V3(c.x + Math.sin(a) * r, c.y + .12 + Math.sin(u * 3) * .02, c.z + Math.cos(a) * r);
    return { preset: 'dusk', cam: { p, l: c.clone().add(V3(0, .01, 0)), f: 34 }, focus: c, rad: 1.4 };
  } },
  s06: { size: 'TC→TrC', move: 'đẩy vào Sen ngồi bệt', run(t, lt, u) {
    const th = W_('s06', 0, 'hú'), tn = LN('s06', 1).s, tg = W_('s06', 1, 'ghi');
    const ex = t < th ? 'worried' : t < tn ? 'happy' : 'worried';
    const reach = 0, notePos = CW(.2, C.topY + .03, -.12);
    S(t, { lx: .62, lz: .5, lh: 1.25, sit: 1, expr: ex, props: { phone: reach < .05, note: reach > .05 && t < tg + .1 }, armL: [-.9, .3, .1, -1.1, 0], ikR: reach > .01 ? P(CW(.5, .42, .42), notePos, reach) : null, armR: [-.25, 0, .15, -.4, 0], look: [-.3 * reach, .2 - .3 * reach, 0] });
    H(t, { lx: .05, lz: .02, lh: .8, cheekL: .3, cheekR: .3, look: [0, -.1, 0] });
    ov('lesson', tn + .6, SCN.s06.end + .3, t, '⚠️ Một bên má phồng mãi,<br>mấy ngày không xẹp <b>→ đi thú y</b>');
    const sp = senHead(), k = eio(u), fd = V3(Math.sin(1.25), 0, Math.cos(1.25)), cp = P(sp.clone().addScaledVector(fd, 2.5).add(V3(0, .45, .7)), sp.clone().addScaledVector(fd, 1.4).add(V3(0, .15, .45)), k);
    return { preset: 'dusk', cam: { p: cp, l: P(sp.clone().add(V3(-.3, -.12, -.2)), sp.clone().add(V3(-.18, -.06, -.12)), k), f: 44 }, focus: sp, rad: 2 };
  } },
  s07: { size: 'TC→CC', move: 'trượt ngang ngang tầm chuột → đẩy vào cận (cận 1)', run(t, lt, u) {
    const nh = [W_('s07', 0, 'chọn'), W_('s07', 0, 'xoay'), W_('s07', 0, 'nhét', 0), W_('s07', 0, 'nhét', 1), W_('s07', 0, 'nhét', 1, true), W_('s07', 0, 'nhét', 2), W_('s07', 0, 'nhét', 2, true) + .2];
    let n = 0; nh.forEach(x => { if (t > x) n++; });
    const phase = nh.reduce((m, x) => m + Math.exp(-((t - x) ** 2) / .03), 0);
    const ch = n / 7;
    H(t, { lx: -.03, lz: .08, lh: Math.PI / 2, cheekL: ch * 1.05, cheekR: ch * 1.05, paw: clamp(phase * 1.2), look: [0, .25 - phase * .25, 0], eye: n >= 6 ? .55 : 1, chew: 2 });
    handSeed.visible = phase > .25;
    ov('count', nh[0] - .1, SCN.s07.end + .1, t, `🌻 × ${Math.max(1, n)}`, { pop: false }); if (n > 0) { const last = nh[n - 1]; ovState.count[1] = popS(t, last); }
    const cc = ss(SCN.s07.end - 2.0, SCN.s07.end - .6, t);
    const k = eio(clamp(lt / (SCN.s07.end - SCN.s07.start - 1.8)));
    let p = CW(lerp(.2, .06, k), BED + .04, .19), l = CW(lerp(-.02, -.05, k), BED + .04, .06);
    const hh = hamHead();
    p = P(p, hh.clone().add(V3(Math.sin(cageRot + 1.1) * .25, .02, Math.cos(cageRot + 1.1) * .25)), cc);
    l = P(l, hh.clone().add(V3(0, -.01, 0)), cc);
    return { preset: 'dusk', cam: { p, l, f: lerp(84, 50, cc) }, focus: CW(0, .1, 0), rad: 1.2 };
  } },
  s08: { size: 'TC', move: 'kéo ra từ trên nóc nhìn xuống', run(t, lt, u) {
    const tb = LN('s08', 1).s, tk = W_('s08', 1, 'kéo');
    const drag = clamp((t - tk) / (SCN.s08.end - tk - .3));
    const sx = lerp(.14, .02, eio(drag)), sz = lerp(.06, .16, eio(drag));
    C.cucumber.visible = true;
    if (t < tb) { // cố nhét lát dưa vào miệng
      C.cucumber.position.set(.14, BED + .03, .06); C.cucumber.rotation.set(0, 0, Math.PI / 2 - .2);
      H(t, { lx: .06, lz: .06, lh: Math.PI / 2, stand: .7, paw: .8 + Math.sin(t * 9) * .1, mouth: .6, cheekL: .5, cheekR: .5, look: [0, -.2, 0] });
    } else {
      const hx = sx - .085 * (1 - ss(tb, tk, t) * 0);
      C.cucumber.position.set(sx, BED + .006, sz); C.cucumber.rotation.set(-.15, 0, 0);
      H(t, { lx: sx - .085 - .0, lz: sz + .01, lh: -Math.PI / 2 + .2, walk: drag > 0 && drag < 1 ? .6 : 0, ph: t * 12, mouth: .5, cheekL: .3, cheekR: .3, eye: t < tk ? .5 : 1, look: [0, .1, 0] });
      trail.visible = drag > 0; trail.scale.set(Math.max(.001, .14 - sx), .05, 1); trail.position.set((.14 + sx) / 2, BED + .006, lerp(.06, sz, .5));
    }
    S(t, { lx: .55, lz: .45, lh: Math.PI + .7, expr: t > LN('s08', 0).s && t < LN('s08', 0).e + .4 ? 'happy' : 'smile', props: { phone: 1 }, phonePose: 'film', armR: [-1.6, .3, .2, -.9, -.3], armL: [-.2, 0, -.1, -.3, 0], look: [0, .5, 0] });
    const k = eio(u), c = CW(.04, BED, .08);
    return { preset: 'dusk', cam: { p: c.clone().add(V3(.02, lerp(.75, 1.9, k), lerp(.06, .5, k))), l: c, f: lerp(42, 48, k) }, focus: c, rad: 2 };
  } },
  s09: { size: 'TrC', move: 'cẩu lên (từ trong nhà gỗ nhìn ra)', run(t, lt, u) {
    const tx = W_('s09', 0, 'xả'), tv = W_('s09', 0, 'vuốt'), td = W_('s09', 0, 'đếm');
    // má to quá nên kẹt ở cửa: đi tới (0..t1), lắc lắc đẩy vào (t1..t2), "bụp" lọt vào (t2..t2+.25)
    const t0 = SCN.s09.start, t1 = t0 + .55, t2 = Math.max(t1 + .9, tv - .45);
    const stuck = t >= t1 && t < t2, wig = stuck ? Math.sin((t - t1) * 22) : 0, pop = eio(clamp((t - t2) / .25));
    const hxp = t < t1 ? lerp(.16, -.025, eio(clamp((t - t0) / .55))) : stuck ? -.025 - Math.abs(wig) * .006 : lerp(-.03, -.075, pop);
    const dump = clamp((t - tx) / 1.2), strok = win(t, tv, tx + .9, .2);
    H(t, { lx: hxp, lz: -.06, lh: -Math.PI / 2, walk: t < t1 ? 1 : stuck ? .5 : 0, ph: t * (stuck ? 20 : 12), cheekL: 1 - dump, cheekR: 1 - dump, paw: strok * .75, look: [wig * .15, .1, 0], eye: stuck ? .35 : t > td ? .5 : 1, happy: t > td + .3 || stuck });
    { const sq = t >= t1 && t < t2 + .25 ? (stuck ? .78 + Math.abs(wig) * .06 : lerp(.7, 1, pop)) : 1; ham.root.scale.x *= sq; ham.root.scale.y *= 1 + (1 - sq) * .4; ham.root.scale.z *= 1 + (1 - sq) * .5; ham.root.updateMatrixWorld(true); }
    if (t > t2 - .05 && t < t2 + .45) { const pf = SPR.puff; pf.visible = true; pf.position.copy(hamHead()).add(V3(0, .05, 0)); pf.scale.setScalar(.045 * popS(t, t2)); }
    // hạt đổ ra
    fall.visible = dump > 0;
    if (dump > 0) { const r = rng(7); const hp = CW(-.07 - .05, BED, -.06); for (let i = 0; i < fallN; i++) { const d0 = r() * .7, k2 = clamp((dump - d0 * .5) / .5), side = r() < .5 ? -1 : 1; const sx = hp.x + (r() - .5) * .05, sz = hp.z + side * .015 + (r() - .5) * .03; dm.position.set(sx + (r() - .5) * .02 * k2, lerp(hp.y + .045, hp.y + .004 + r() * .01, k2 * k2), sz); dm.rotation.set(r() * 3, r() * 3, r() * 3); dm.scale.set(.004, .0025, .008).multiplyScalar(k2 > 0 ? 1 : 0); dm.updateMatrix(); fall.setMatrixAt(i, dm.matrix); } fall.instanceMatrix.needsUpdate = true; }
    if (t > td - .2) { ov('board', td - .1, SCN.s09.end + .2, t, null); $('bPlus').textContent = ''; $('bApple').style.display = ''; }
    const k = eio(u), hp = CW(-.19, BED, -.06);
    const p = CW(-.272, BED + lerp(.06, .085, k), lerp(-.11, -.08, k)), l = CW(-.02, BED + lerp(.03, .02, k), -.05);
    return { preset: 'dusk', cam: { p, l, f: 92 }, focus: hp, rad: .8 };
  } },
  s10: { size: 'TC', move: 'đẩy vào qua vai Sen', run(t, lt, u) {
    const sniff = Math.sin(t * 14) * .03 * win(lt, .2, 1.6);
    S(t, { lx: -.1, lz: .5, lh: Math.PI, crouch: .9, bend: .55, expr: t < LN('s10', 1).s ? 'worried' : 'sleepy', look: [0, -.2 + sniff, 0] });
    const peek = ss(LN('s10', 1).s - .5, LN('s10', 1).s, t);
    H(t, { lx: lerp(-.17, -.07, peek), lz: -.06, lh: Math.PI / 2, look: [.4, .2, 0], eye: .6, cheekL: .1, cheekR: .1 });
    const roof = CW(-.19, BED + .17, -.06);
    for (let i = 0; i < 4; i++) { const sp = SPR['smell' + i], ph = ((lt * .45 + i / 4) % 1); sp.visible = true; sp.position.copy(roof).add(V3(Math.sin(i * 2.1) * .03, ph * .16, Math.cos(i * 1.3) * .02)); sp.material.opacity = Math.sin(ph * Math.PI) * .9; sp.scale.setScalar(.06 + ph * .05); }
    const sh = senHead(), k = eio(u);
    const back = CW(1.15, 0, 1.95).setY(sh.y + .6), near = CW(.9, 0, 1.5).setY(sh.y + .45);
    return { preset: 'dusk', cam: { p: P(back, near, k), l: CW(-.25, BED + .12, .0), f: 50 }, focus: CW(0, .3, 0), rad: 1.6 };
  } },
  s11: { size: 'TrC', move: 'bay vòng chậm quanh lồng', run(t, lt, u) {
    const l0 = LN('s11', 0), l1 = LN('s11', 1), l2 = LN('s11', 2);
    const roofHome = CW(-.19, BED + .14, -.06), roofUp = CW(-.05, BED + .48, .3);
    const lift = ss(l0.s, l0.s + 1.0, t) * (1 - ss(l2.s, l2.s + .8, t));
    C.lid.rotation.x = -1.75 * ss(SCN.s11.start, l0.s - .1, t) * (1 - ss(l2.s + 1.4, SCN.s11.end, t));
    const grab = ss(l0.s + 1.0, l0.s + 2.0, t), raise = ss(l0.e - .3, l1.s + .3, t), throwK = clamp((t - (l2.s + .5)) / .8);
    const appleHome = CW(.01 - .19, BED + .006, .035 - .06), appleUp = CW(.12, BED + .4, .35);
    const roofW = P(roofHome, roofUp, eio(lift));
    C.roof.position.copy(C.house.worldToLocal(roofW.clone()).sub(C.house.worldToLocal(roofHome.clone()))); C.roof.rotation.z = lift * .3;
    let ap = grab < 1 ? P(appleHome, appleHome.clone().add(V3(0, .05, 0)), grab) : P(appleHome.clone().add(V3(0, .05, 0)), appleUp, raise);
    const bin = V3(1.45, .4, -1.5);
    if (throwK > 0) { ap = P(appleUp, bin, throwK); ap.y += Math.sin(throwK * Math.PI) * .35; }
    C.appleRot.visible = throwK < .98 && t < SCN.s11.end; C.appleRot.position.copy(C.hoard.worldToLocal(ap.clone())); C.appleRot.rotation.set(throwK * 8, 0, .1);
    world.bin.lid.rotation.z = win(t, l2.s + .6, l2.s + 1.6, .2) * .9; world.bin.lid.position.x = -world.bin.lid.rotation.z * .1;
    const handR = lift > .02 ? roofW.clone().add(V3(0, .03, 0)) : null, handL = (grab > 0 && throwK < .5) ? ap.clone().add(V3(0, .02, 0)) : null;
    S(t, { lx: .05, lz: .48, lh: Math.PI, crouch: .45, bend: .2, expr: t < l1.s ? 'smile' : 'smile', props: { tissue: !!handL }, ikR: handR, ikL: handL, look: [0, -.25, 0] });
    sen.props.tissue.visible = false;
    const mood = t < l1.s ? 0 : t < l2.s ? 1 : t < W_('s11', 2, 'ừ') ? 2 : 3;
    H(t, { lx: .02, lz: .05, lh: -.4, stand: mood ? .7 : .3, cross: mood === 3 ? 1 : 0, puff: mood === 1 ? .6 : 0, mouth: mood === 1 ? .7 : 0, eye: mood === 2 ? 1.3 : mood === 3 ? .45 : 1, look: [-.4, -.2, 0], cheekL: .1, cheekR: .1 });
    ov('lesson', W_('s11', 2, 'ừ') - .2, SCN.s11.end + .3, t, '🧹 Dọn đồ tươi dễ hỏng,<br><b>giữ lại hạt khô</b>');
    const c = CW(.05, .25, .2), a = lerp(2.55, 3.6, eio(u));
    return { preset: 'dusk', cam: { p: orbit(c, 1.15, a, 1.3), l: c.clone().add(V3(0, .05, 0)), f: 60 }, focus: c, rad: 2.2 };
  } },
  s12: { size: 'TC', move: 'trượt ngang (ngoài cửa sổ nhìn vào)', run(t, lt, u) {
    const knocks = [W_('s12', 0, 'dậy'), W_('s12', 0, 'chơi'), W_('s12', 0, 'nào')];
    const kn = knocks.reduce((m, x) => m + Math.exp(-((t - x) ** 2) / .006), 0);
    const tap = CW(.05, .25 + kn * 0, .23).add(V3(0, 0, .02 + (1 - kn) * .04));
    S(t, { lx: .05, lz: .48, lh: Math.PI, crouch: .85, bend: .2, expr: 'happy', ikR: tap, look: [0, -.1, 0] });
    const wake = win(t, LN('s12', 1).s, LN('s12', 1).e, .3);
    H(t, { lx: nestP[0], lz: nestP[1], lh: .6, curl: 1, sleep: wake < .5, eye: .3, look: [.2, .1, 0] });
    const z = SPR.zzz; z.visible = wake < .5; z.position.copy(hamHead()).add(V3(.04, .07 + Math.sin(t * 2) * .01, 0)); z.scale.setScalar(.06 + Math.sin(t * 2.5) * .006);
    world.clock.set(2, 0); ov('chip', SCN.s12.start + .2, SCN.s12.end, t, '🕑 2:00 chiều');
    const k = eio(u), p = V3(lerp(1.35, .95, k), 1.7, -4.05), l = V3(lerp(.55, .62, k), .4, -1.6);
    return { preset: 'day', cam: { p, l, f: 34 }, focus: V3(.45, .6, -1.9), rad: 2.6 };
  } },
  s13: { size: 'TrC→CC', move: 'đẩy vào nhanh góc thấp → cận cú cắn (cận 2) → kéo ra', run(t, lt, u) {
    const tb = LN('s13', 1).s, ta = LN('s13', 2).s;
    const reach = ss(SCN.s13.start, tb - .1, t), yank = ss(ta, ta + .25, t);
    const hamP = CW(nestP[0], BED, nestP[1]); C.lid.rotation.x = -1.75;
    const target = P(CW(nestP[0] - .02, BED + .35, nestP[1] + .1), CW(nestP[0] - .03, BED + .07, nestP[1] + .03), eio(reach)).add(V3(0, yank * .25, 0));
    S(t, { lx: nestP[0] - .16, lz: .5, lh: Math.PI + .15, crouch: .45, bend: .2, expr: t > ta ? 'pain' : 'smile', ikL: target, wristL: .6, look: [0, -.4, 0] });
    const st = ss(tb - .05, tb + .1, t);
    H(t, { lx: nestP[0], lz: nestP[1], lh: -.9 * st + .5 * (1 - st), curl: 1 - st, sleep: st < .5, puff: st * (1 - ss(ta + .6, ta + 1.4, t)), eye: 1.3, mouth: st * (1 - yank * .5), stand: st * .35, look: [.3, -.4 * st, 0] });
    if (st > .3 && t < ta + .8) { const b = SPR.bang; b.visible = true; b.position.copy(hamHead()).add(V3(.05, .06, .02)); b.scale.setScalar(.05 * popS(t, tb)); }
    const hh = CW(nestP[0], BED + .05, nestP[1]), push = eio(ss(SCN.s13.start, tb, t)), back = ss(ta + .3, SCN.s13.end, t);
    const far = CW(.8, BED + .18, .34), close = CW(.46, BED + .1, .22);
    const p = P(P(far, close, push), far, back * .7);
    return { preset: 'day', cam: { p, l: hh.clone().add(V3(0, .02 + .03 * (1 - push), 0)), f: lerp(60, 48, push) }, focus: hh, rad: 1.2 };
  } },
  s14: { size: 'TC', move: 'cẩu lên từ trên nhìn xuống', run(t, lt, u) {
    const sp = CW(.25, 0, 1.0);
    S(t, { world: 1, x: sp.x, z: sp.z, h: Math.PI + .3, sit: 1, expr: t < LN('s14', 1).s ? 'worried' : 'sleepy', props: { bandaid: 1 }, armL: [-.9, .4, .3, -1.2, 0], ikR: null, armR: [-.8, -.4, -.2, -1.3, 0], look: [0, -.2, 0] });
    sen.animate(t, { world: 1, x: sp.x, z: sp.z, h: Math.PI + .3, sit: 1, expr: t < LN('s14', 1).s ? 'worried' : 'sleepy', props: { bandaid: 1 }, armL: [-.9, .4, .3, -1.2, 0], ikR: sen.handPos('L').add(V3(.02, .02, .0)), look: [0, -.2, 0] });
    H(t, { lx: nestP[0] + .05, lz: nestP[1] - .02, lh: .7, ear: .6, eye: .7, look: [0, .35, 0], cheekL: .1, cheekR: .1 });
    ov('lesson', W_('s14', 1, 'hamster') - .1, SCN.s14.end + .3, t, '😴 Đừng đánh thức<br>hamster <b>ban ngày</b>');
    const k = eio(u), c = V3(sp.x - .1, .45, sp.z - .3);
    return { preset: 'day', cam: { p: sp.clone().add(V3(.3, lerp(1.3, 1.65, k), lerp(-1.05, -1.15, k))), l: c.clone().setY(.55), f: 52 }, focus: c, rad: 2.6 };
  } },
  s15: { size: 'TrC', move: 'đi theo sau Bánh Bao → bay vòng quanh bánh xe', run(t, lt, u) {
    const td = W_('s15', 0, 'đào'), tk = W_('s15', 0, 'kiểm'), tw = W_('s15', 0, 'chạy');
    const pts = [[nestP[0], nestP[1]], [.06, .16], [.06, .16], [.06, .0], [.05, -.04], [.04, -.11]];
    let pos, lh = 0, walk = 1, dig = 0, inWheel = 0;
    const seg = (a, b, x) => clamp((x - a) / (b - a));
    if (t < td) { const k = seg(SCN.s15.start + .2, td, t); pos = [lerp(pts[0][0], pts[1][0], k), lerp(pts[0][1], pts[1][1], k)]; lh = Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]); }
    else if (t < tk) { pos = pts[1]; dig = win(t, td + .1, tk - .15, .15); walk = .4; lh = 2.5; }
    else if (t < tw) { const k = seg(tk, tk + .6, t); pos = [lerp(.06, .06, k), lerp(.16, .0, k)]; lh = Math.PI; walk = 1 - ss(.7, 1, k); }
    else { const k = seg(tw, tw + .7, t); inWheel = ss(.9, 1, k); pos = [lerp(.06, .04, k), lerp(.0, -.11, k)]; lh = Math.PI / 2; }
    const wc = CW(.04, BED + .125, -.11);
    if (inWheel > 0) { C.wheel.rotation.z = -(t - tw - .7) * 9 * inWheel; }
    H(t, { lx: pos[0], lz: pos[1], ly: dig * -.035 + (inWheel ? .002 : 0), lh, walk: inWheel ? 1.3 : walk, ph: t * (inWheel ? 22 : 14), look: [0, dig * .5, 0], cheekL: .15, cheekR: .15, eye: 1.1, happy: inWheel && t > W_('s15', 0, 'chẳng') });
    if (dig > .1) { const d = SPR.dust; d.visible = true; d.position.copy(CW(pos[0] + .02, BED + .03 + Math.abs(Math.sin(t * 9)) * .02, pos[1] + .03)); d.material.rotation = t * 3; d.scale.setScalar(.06 + Math.sin(t * 13) * .01); }
    if (inWheel) { const s2 = SPR.speed; s2.visible = true; s2.position.copy(hamHead()).add(CW(-.05, 0, 0).sub(CW(0, 0, 0))); s2.material.opacity = .7; }
    world.clock.set(2, 0); ov('chip', SCN.s15.start + .1, SCN.s15.end, t, '🕑 2:00 sáng');
    const hp = H.last = CW(pos[0], BED + .04, pos[1]);
    const follow = 1 - ss(tw + .4, tw + 1.4, t);
    const pf = CW(pos[0] - Math.sin(lh) * .3 + .05, BED + .13, pos[1] - Math.cos(lh) * .3), lf = hp;
    const a = lerp(.9, -.5, clamp((t - tw) / (SCN.s15.end - tw))), po = V3(wc.x + Math.sin(cageRot + a) * .4, wc.y + .05, wc.z + Math.cos(cageRot + a) * .4);
    return { preset: 'night', cam: { p: P(po, pf, follow), l: P(wc, lf, follow), f: lerp(58, 70, follow) }, focus: wc, rad: 1.4 };
  } },
  s16: { size: 'TC', move: 'cao nhìn xuống phòng ngủ (đẩy xuống) → cắt: trượt ngang theo Sen bê lồng', run(t, lt, u) {
    const tm = LN('s16', 1).s - .25;
    if (t < tm) {
      const k = eio(clamp(lt / (tm - SCN.s16.start)));
      const wig = Math.sin(t * 7) * .02 + Math.sin(t * 3.3) * .015; world.bed.lump.scale.set(1 + wig, 1 + wig * 2, 1); world.bed.pillow2.position.set(-.05 + wig, .8 + Math.abs(wig) * 2, -.45);
      world.clock.set(3, 0); ov('chip', SCN.s16.start + .1, tm, t, '🕒 3:00 sáng');
      ham.root.visible = false;
      return { preset: 'night', cam: { p: V3(lerp(5.0, 5.35, k), lerp(2.55, 2.25, k), lerp(.55, .2, k)), l: V3(6.55, .45, -2.0), f: 48 }, focus: V3(6.5, .5, -2), rad: 3 };
    }
    // sáng hôm sau: lồng đã ở góc mới yên tĩnh; Sen mắt thâm cầm cốc cà phê đứng ngắm (không bê lồng để khỏi xuyên)
    const k = clamp((t - tm) / (SCN.s16.end - tm));
    placeCage(CAGE_AT.cab.p, CAGE_AT.cab.r);
    const p = S(t, { lx: .45, lz: .75, lh: Math.PI + .45, tired: 1, expr: 'sleepy', props: { mug: 1 }, armL: [-.45, .1, .15, -1.75, 0], look: [0, .25, 0] });
    H(t, { lx: nestP[0], lz: nestP[1], lh: .6, curl: 1, sleep: true });
    ov('lesson', W_('s16', 1, 'yên') - .1, SCN.s16.end + .3, t, '🏠 Đặt lồng chỗ <b>yên tĩnh</b>,<br>tránh <b>nắng chiếu thẳng</b>');
    world.clock.set(7, 30);
    const cg = CAGE_AT.cab.p.clone(), ek = eio(k), l = P(p.clone().setY(1.0), cg.clone().add(V3(0, .15, 0)), .5);
    return { preset: 'morning', cam: { p: l.clone().add(V3(lerp(2.9, 2.3, ek), lerp(.55, .45, ek), lerp(.9, 1.7, ek))), l: l.clone().add(V3(0, .1, 0)), f: 46 }, focus: l, rad: 3 };
  } },
  s17: { size: 'TC/TrC (chia đôi)', move: 'trượt ngang cả hai nửa', split: true, run(t, lt, u) { return null; } },
  s18: { size: 'TrC→CC', move: 'đẩy vào rất chậm → cận tay đưa hạt (cận 3)', run(t, lt, u) {
    placeCage(CAGE_AT.cab.p, CAGE_AT.cab.r);
    C.lid.rotation.x = -1.75 * ss(SCN.s18.start, SCN.s18.start + 1.5, t);
    const lb = LN('s18', 1), wake = ss(LN('s18', 0).e - .2, lb.s - .4, t), offer = ss(lb.s - .8, lb.s + .2, t), take = ss(W_('s18', 1, 'đây') - .2, W_('s18', 1, 'đây') + .3, t);
    const seedAt = CW(.02, BED + .055, .2);
    S(t, { lx: .02, lz: .68, lh: Math.PI, crouch: .3, bend: .35, expr: 'smile', ikR: offer > .01 ? P(CW(.08, C.topY + .07, .12), seedAt.clone().add(V3(0, .025, 0)), eio(offer)) : P(CW(.12, .012, .27), CW(.09, C.topY + .07, .14), eio(ss(lb.s - 2.1, lb.s - .8, t))), look: [0, -.2, 0] });
    senSeed.visible = take < .5 && offer > .05; if (senSeed.visible) senSeed.position.copy(sen.handPos('R')).add(V3(0, .0, 0));
    const stretch = win(t, LN('s18', 0).e - .1, lb.s - .2, .2);
    const hp = [lerp(nestP[0], .0, ss(lb.s - .6, lb.s + .3, t)), lerp(nestP[1], .15, ss(lb.s - .6, lb.s + .3, t))];
    H(t, { lx: hp[0], lz: hp[1], lh: lerp(.6, 0, wake), curl: 1 - wake, sleep: wake < .3, eye: wake < .6 ? .4 : 1.1, paw: stretch * .9 + take * .6, stand: stretch * .8 + take * .7, look: [0, -.35 * take, 0], happy: t > W_('s18', 1, 'được') && t < W_('s18', 1, 'đây') - .2 });
    handSeed.visible = take > .5;
    if (t > W_('s18', 1, 'đây')) for (let i = 0; i < 5; i++) { const h = SPR['heart' + i], ph = ((t - W_('s18', 1, 'đây')) * .5 + i / 5) % 1; h.visible = true; h.position.copy(hamHead()).add(V3(Math.sin(i * 2.3) * .05, .05 + ph * .14, Math.cos(i * 1.7) * .03)); h.material.opacity = Math.sin(ph * Math.PI); }
    world.clock.set(6, 30); ov('chip', SCN.s18.start + .1, SCN.s18.end, t, '🕡 6:30 tối');
    ov('lesson', lb.s + .3, SCN.s18.end + .2, t, '🌇 Chơi với bé khi bé <b>tự thức dậy</b>', { s: .9 });
    const cc = ss(SCN.s18.end - 2.2, SCN.s18.end - .5, t), k = Math.pow(clamp(lt / (SCN.s18.end - SCN.s18.start)), 1.3);
    const target = CW(.03, BED + .08, .18);
    const pfar = CW(-2.0, .8, .75), pnear = CW(-1.35, .62, .5), pctl = CW(-.5, .42, .02), pcc = CW(.15, BED + .15, -.06);
    const pw = P(pfar, pnear, k), p = pw.clone().multiplyScalar((1 - cc) ** 2).addScaledVector(pctl, 2 * cc * (1 - cc)).addScaledVector(pcc, cc * cc), l = P(P(V3(-2.9, .6, .9), target, k), target, cc);
    return { preset: 'sunset', cam: { p, l, f: lerp(40, 38, cc) }, focus: CW(0, .2, 0), rad: 2.8 };
  } },
  s19: { size: 'CC→TC', move: 'cận nháy mắt (cận 4) → kéo ra + cẩu lên góc cao', run(t, lt, u) {
    placeCage(CAGE_AT.cab.p, CAGE_AT.cab.r);
    const tn = W_('s19', 0, 'nhét'), td = W_('s19', 0, 'dành'), l1 = LN('s19', 1), l2 = LN('s19', 2), l3 = LN('s19', 3);
    const stuff = ss(tn - .2, tn + .5, t);
    H(t, { lx: .0, lz: .15, lh: 0, stand: .7 * (1 - ss(l1.e, l2.s, t)), paw: win(t, SCN.s19.start, tn + .6, .3) * .9, cheekR: .4 + stuff * .6, cheekL: .4, wink: ss(td - .1, td + .1, t) * (1 - ss(td + .9, td + 1.2, t)), look: [0, -.15, 0], happy: t > l1.s });
    handSeed.visible = stuff < .5;
    if (t > tn + .3 && t < tn + .9) { const pf = SPR.puff; pf.visible = true; pf.position.copy(hamHead()).add(CW(.06, .02, 0).sub(CW(0, 0, 0))); pf.scale.setScalar(.05 * popS(t, tn + .3)); }
    S(t, { lx: .38, lz: .8, lh: Math.PI + .35, sit: 1, expr: t > l1.s - .1 && t < l1.e + .6 ? 'happy' : 'smile', armR: [-.6, 0, .1, -1.2, 0], armL: [-.6, 0, -.1, -1.2, 0], look: [0, .1, 0] });
    if (t > tn + .3 && t < l2.s) { ov('board', tn + .3, l2.s - .3, t, null, { s: .85 }); $('bApple').style.display = 'none'; $('bPlus').textContent = '🌻 +1 (để dành)'; }
    ov('cta', l2.s - .1, l3.s + .6, t, null, { s: 1 });
    ov('next', l3.s - .1, TL.total + 1, t, null);
    ov('disc', l3.e - .3, TL.total + 1, t, null, { pop: false });
    world.clock.set(7, 5);
    const hh = hamHead(), pull = eio(ss(l1.s - .3, l2.s + 2.2, t));
    const pc = hh.clone().add(CW(.06, .03, .22).sub(CW(0, 0, 0))), pw = V3(1.6, 2.55, 2.85), lw = V3(-1.6, .35, .2);
    return { preset: 'evening', cam: { p: P(pc, pw, pull).add(V3(0, Math.sin(pull * Math.PI) * .45, 0)), l: P(hh, lw, pull), f: lerp(46, 58, pull) }, focus: P(hh, V3(-1, .5, 0), pull), rad: lerp(1.2, 4, pull) };
  } },
};
function cageDir(d) { return V3(Math.sin(cageRot) * d, 0, Math.cos(cageRot) * d); }
// ------- chia đôi màn hình (cảnh 17): 2 nửa + ô nhỏ -------
function split(t, lt, u) {
  placeCage(CAGE_AT.cab.p, CAGE_AT.cab.r);
  const halves = [];
  // nửa trên: ngày. Sen xách túi đi làm, Bánh Bao ngủ trong lồng
  halves.push(() => {
    const k = clamp(lt / 6.5), p = V3(lerp(-2.3, .1, k), 0, lerp(.9, 1.6, k));
    S(t, { world: 1, x: p.x, z: p.z, h: Math.PI / 2 + .25, walk: 1, ph: t * 7, expr: 'smile', props: { bag: 1 }, outfit: 'office' });
    H(t, { lx: nestP[0], lz: nestP[1], lh: .6, curl: 1, sleep: true }); world.clock.set(9, 0);
    const z = SPR.zzz; z.visible = true; z.position.copy(hamHead()).add(V3(.04, .07, 0)); z.scale.setScalar(.06);
    return { preset: 'day', cam: { p: V3(lerp(1.7, 1.4, u), 1.5, 3.05), l: V3(lerp(-2.0, -1.0, u), .6, lerp(.8, 1.1, u)), f: 52 }, focus: V3(-1.5, .5, 1), rad: 3.5 };
  });
  // nửa dưới: đêm. Bánh Bao chạy bánh xe, Sen ngủ (ô nhỏ)
  halves.push(() => {
    sen.root.visible = false; world.bed.lump.visible = true; SPR.zzz.visible = false;
    H(t, { lx: .04, lz: -.11, ly: .002, lh: Math.PI / 2, walk: 1.3, ph: t * 22, happy: 1 }); C.wheel.rotation.z = -t * 9; world.clock.set(2, 0);
    const wc = CW(.04, BED + .125, -.11);
    return { preset: 'night', cam: { p: CW(lerp(-.12, .1, u), BED + .2, .62), l: wc.clone().add(V3(0, -.03, 0)), f: 38 }, focus: wc, rad: 1.4 };
  });
  return halves;
}
// ---------- vẽ ----------
const SCENE_ORDER = TL.scenes.map(s => s.id);
function sceneAt(t) { for (let i = SCENE_ORDER.length - 1; i >= 0; i--) if (t >= SCN[SCENE_ORDER[i]].start) return SCENE_ORDER[i]; return SCENE_ORDER[0]; }
function applyCam(c, aspect) { cam.position.copy(c.p); cam.lookAt(c.l); cam.fov = c.f; cam.aspect = aspect; cam.updateProjectionMatrix(); }
function renderShot(r, x, y, w, h) {
  L.set(r.preset, r.focus, r.rad, r.cam.p);
  applyCam(r.cam, w / h);
  renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.setScissorTest(true);
  renderer.render(scene, cam);
}
const insetBox = [];
window.renderAt = t => {
  resetWorld(t);
  const id = sceneAt(t), S0 = SCN[id], lt = t - S0.start, u = clamp(lt / (S0.end - S0.start)), shot = SHOTS[id];
  world.bed.lump.visible = true;
  if (shot.split) {
    const hv = split(t, lt, u), hh = Math.round(Hh / 2);
    const r1 = hv[0](); renderShot(r1, 0, hh, W, Hh - hh);
    const r2 = hv[1](); renderShot(r2, 0, 0, W, hh);
    // ô nhỏ: Sen ngủ say (nửa dưới)
    const iw = Math.round(W * .3), ih = Math.round(hh * .34);
    renderShot({ preset: 'night', cam: { p: V3(5.4, 2.0, -.3), l: V3(6.55, .5, -1.95), f: 46 }, focus: V3(6.5, .5, -2), rad: 3 }, W - iw - Math.round(W * .04), Math.round(hh * .06), iw, ih);
    insetBox[0] = [W - iw - Math.round(W * .04), Hh - Math.round(hh * .06) - ih, iw, ih];
    OV.split.style.opacity = 1; OV.tagTop.style.opacity = 1; OV.tagBot.style.opacity = 1;
    let ib = $('inset'); if (!ib) { ib = document.createElement('div'); ib.id = 'inset'; ib.style.cssText = 'position:absolute;border:.8vw solid #fff;border-radius:2vw;box-shadow:0 0 3vw rgba(0,0,0,.5);pointer-events:none'; $('stage').appendChild(ib); const lb = document.createElement('div'); lb.id = 'insetL'; lb.style.cssText = 'position:absolute;background:#fff;color:#3a3060;font-size:3.2vw;padding:.3vh 2vw;border-radius:99px;font-family:"Be Vietnam Pro";white-space:nowrap'; $('stage').appendChild(lb); }
    const [ix, iy, iw2, ih2] = insetBox[0]; Object.assign(ib.style, { left: ix + 'px', top: iy + 'px', width: iw2 + 'px', height: ih2 + 'px', display: '' }); Object.assign($('insetL').style, { left: (ix + 8) + 'px', top: (iy + ih2 - 4) + 'px', display: '' }); $('insetL').textContent = '💤 Sen ngủ say';
  } else {
    OV.split.style.opacity = 0; OV.tagTop.style.opacity = 0; OV.tagBot.style.opacity = 0; if ($('inset')) { $('inset').style.display = 'none'; $('insetL').style.display = 'none'; }
    const r = shot.run(t, lt, u);
    renderShot(r, 0, 0, W, Hh); window.DBG = { cam: r.cam.p.toArray().map(v => +v.toFixed(3)), look: r.cam.l.toArray().map(v => +v.toFixed(3)), ham: hamHead().toArray().map(v => +v.toFixed(3)), sen: senHead().toArray().map(v => +v.toFixed(3)), cage: C.g.position.toArray() };
  }
  for (const id in OV) if (!['sub', 'split', 'tagTop', 'tagBot'].includes(id)) { const s = ovState[id]; show(id, s ? s[0] : 0, s ? s[1] : 1); }
  subtitles(t);
  $('fade').style.opacity = 1 - ss(0, .25, t);
};
window.TOTAL = TL.total;
window.SHOTLIST = SCENE_ORDER.map(id => ({ id, start: SCN[id].start, end: SCN[id].end, size: SHOTS[id].size, move: SHOTS[id].move }));
// SFX đặt theo lời
window.SFX = [
  ['pop', W_('s01', 0, 'chở')], ['whoosh', SCN.s04.start + .1], ['xray', W_('s05', 0, 'túi')],
  ['paper', W_('s06', 1, 'ghi')], ['pop', W_('s06', 1, 'ghi') + .7],
  ...[W_('s07', 0, 'nhét', 0), W_('s07', 0, 'nhét', 1), W_('s07', 0, 'nhét', 1, true), W_('s07', 0, 'nhét', 2), W_('s07', 0, 'nhét', 2, true) + .2].map(x => ['stuff', x]),
  ['tenten', W_('s08', 1, 'kéo', 0, true) + .25], ['plop', Math.max(SCN.s09.start + 1.45, W_('s09', 0, 'vuốt') - .45)], ['seeds', W_('s09', 0, 'xả')], ['pop', W_('s09', 0, 'đếm')],
  ['sniff', SCN.s10.start + .2], ['lid', LN('s11', 2).s + .6], ['plop', LN('s11', 2).s + 1.25],
  ['knock', W_('s12', 0, 'dậy')], ['knock', W_('s12', 0, 'chơi')], ['knock', W_('s12', 0, 'nào')],
  ['bite', LN('s13', 1).s], ['pop', W_('s14', 1, 'hamster')],
  ['wheel', W_('s15', 0, 'chạy') + .7, SCN.s15.end - (W_('s15', 0, 'chạy') + .7)], ['dig', W_('s15', 0, 'đào')],
  ['wheel', SCN.s16.start, LN('s16', 1).s - .3 - SCN.s16.start, .35], ['pop', W_('s16', 1, 'yên')],
  ['wheel', SCN.s17.start + .2, SCN.s17.end - SCN.s17.start - .4, .25],
  ['sparkle', W_('s18', 1, 'đây')], ['puff', W_('s19', 0, 'nhét') + .3], ['ding', LN('s19', 2).s],
].map(([n, t, d, v]) => ({ n, t: +t.toFixed(3), d: d || 0, v: v || 1 }));
window.MUSIC = { part3: SCN.s17.start, end: TL.total };
window.ready = true;
// ---------- ảnh bìa ----------
window.renderThumb = () => {
  resetWorld(SCN.s01.end - .3);
  H(SCN.s01.end - .3, { lx: 0, lz: -.04, stand: 1, cheekL: 1, cheekR: 1, look: [0, -.12, 0], eye: 1.1, paw: .9, happy: 0 });
  handSeed.visible = false;
  const hh = hamHead(), c = hh.clone().add(V3(0, -.03, 0));
  renderShot({ preset: 'dusk', cam: { p: CW(.03, BED + .09, .15), l: c.clone().add(V3(0, .06, 0)), f: 70 }, focus: c, rad: 1.2 }, 0, 0, W, Hh);
  for (const id in OV) OV[id].style.opacity = 0;
  $('fade').style.opacity = 0;
  const d = document.createElement('div'); d.id = 'thumbT';
  d.innerHTML = '<div class="a">Tớ không béo,</div><div class="b">tớ đang<br>chở hàng 📦</div><div class="tag">🐹 BÁNH BAO · TẬP 1</div>';
  d.style.cssText = 'position:absolute;left:0;right:0;top:6vh;text-align:center;font-family:"Baloo 2";font-weight:800;line-height:1.02';
  const st = document.createElement('style'); st.textContent = '#thumbT .a{font-size:13vw;color:#fff;-webkit-text-stroke:2.4vw #6B4226;paint-order:stroke fill;text-shadow:0 1.2vw 0 #4a2c18} #thumbT .b{font-size:15.5vw;color:#FFD66B;-webkit-text-stroke:2.6vw #6B4226;paint-order:stroke fill;text-shadow:0 1.4vw 0 #4a2c18;margin-top:1vh} #thumbT .tag{display:inline-block;margin-top:2vh;font-family:"Be Vietnam Pro";font-size:4.6vw;background:#FF8FAB;color:#fff;padding:1vh 4vw;border-radius:99px;border:.6vw solid #fff}';
  document.head.appendChild(st); $('stage').appendChild(d);
};
