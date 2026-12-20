// Bé Cam tập 2: "Tớ là chủ cái nhà này". renderAt(t) là hàm thuần theo thời gian.
import { THREE, lerp, clamp, ease, sstep, hash, V, canvasTex } from './common.js';
import { makeStage } from './stage.js';
import { makeSen } from './sen.js';
import { makePhone, makeBag, makeMug } from './props.js';

const $ = id => document.getElementById(id);
const S = await makeStage($('c'));
const { scene, camera, composer, home, K, sen, W } = S;
const TL = await (await fetch('build/timeline.json')).json();
const a0 = K.animate; K.animate = (t, o = {}) => a0(t, { ...o, scale: (o.scale ?? 1) * .3 });
const TOP = home.TOP, RUG = .06;

// ---------- chữ hoạt hình 3D ----------
function word(text, fill = '#fff', stroke = '#3b2a1a', sc = 1, w = 640, h = 220, fs = 150) {
  const t = canvasTex(w, h, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${fs}px "Baloo 2"`; g.lineJoin = 'round'; const y = h / 2 + fs * .04;
    g.save(); g.shadowColor = 'rgba(30,15,5,.45)'; g.shadowBlur = fs * .12; g.shadowOffsetY = fs * .07; g.lineWidth = fs * .2; g.strokeStyle = stroke; g.strokeText(text, w / 2, y); g.restore();
    const gr = g.createLinearGradient(0, y - fs * .45, 0, y + fs * .45); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, fill); gr.addColorStop(1, fill); g.fillStyle = gr; g.fillText(text, w / 2, y);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(sc * w / h, sc, 1); s.renderOrder = 20; s.userData.sc = sc * w / h; s.userData.h = sc; scene.add(s); return s;
}
const setW = (s, x, y, z, k = 1, rot = 0) => { s.visible = k > .01; s.position.set(x, y, z); s.scale.set(s.userData.sc * k, s.userData.h * k, 1); s.material.rotation = rot; s.material.opacity = clamp(k * 1.5); };
const W_SEN = word('SEN', '#FFD23F', '#3b2a1a', 1, 520), ARROW = word('➘', '#FFD23F', '#3b2a1a', 1, 260, 260, 200);
const W_CHOANG = word('CHOANG!', '#FFFFFF', '#2b4a6a', 1, 900), W_LEN = word('LÊN!', '#FFD23F', '#3b2a1a', 1, 520), W_XUONG = word('XUỐNG!', '#FFD23F', '#3b2a1a', 1, 700), W_CHUI = word('CHUI!', '#FFD23F', '#3b2a1a', 1, 600);
const W_RU = word('rừ rừ~', '#FFE3C2', '#6b3a12', 1, 700), W_AM = word('ẤM ~', '#FFB070', '#6b3a12', 1, 520);
const hearts = Array.from({ length: 6 }, () => word('♥', '#FF6F91', '#B2304F', .7, 220, 220, 170));
const qs = [0, 1].map(() => word('?', '#fff', '#3b2a1a', 1, 220, 220, 180));
const ex = word('!', '#FF5A5A', '#3b1a1a', 1, 220, 220, 190), ex2 = word('!', '#FF5A5A', '#3b1a1a', 1, 220, 220, 190);
const sparks = [0, 1, 2].map(() => word('✦', '#FFF3A8', '#C99A2E', .6, 220, 220, 160));
const sweat = (() => { const t = canvasTex(160, 220, (g) => { g.beginPath(); g.moveTo(80, 18); g.bezierCurveTo(130, 95, 140, 125, 140, 150); g.arc(80, 150, 60, 0, Math.PI); g.bezierCurveTo(20, 125, 30, 95, 80, 18); g.closePath(); g.lineWidth = 14; g.strokeStyle = '#2f5d86'; g.stroke(); const gr = g.createLinearGradient(0, 20, 0, 210); gr.addColorStop(0, '#E8F7FF'); gr.addColorStop(1, '#79C6F2'); g.fillStyle = gr; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(62, 140, 12, 22, -.3, 0, 7); g.fill(); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sp.renderOrder = 20; sp.userData.sc = .16 / 220 * 160; sp.userData.h = .16 * 1; scene.add(sp); return sp; })();
const GLOW = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const glowSprite = (r, g, b, sz) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.material.color.setRGB(r, g, b); s.scale.setScalar(sz); scene.add(s); return s; };

// ---------- đạo cụ riêng của tập ----------
const phone = makePhone(); scene.add(phone);
const phoneLight = new THREE.PointLight(0xBFD6FF, 0, 5, 1.6); scene.add(phoneLight);
const bag = makeBag(); bag.scale.setScalar(.85); scene.add(bag);
const mug = home.mug, mug2 = makeMug(.6); scene.add(mug2); mug2.visible = false;
const shards = mug.userData.shards; shards.forEach(s => scene.add(s));
const drops = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xE6F4FA, roughness: 0, transmission: .9, thickness: .05, ior: 1.33, transparent: true })); scene.add(m); return m; });
const puddle = (() => { const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = .5 + .12 * Math.sin(a * 3) + .07 * Math.sin(a * 7 + 1); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r * .75) : sh.moveTo(r, 0); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 40), new THREE.MeshPhysicalMaterial({ color: 0xD9ECF2, roughness: .02, metalness: 0, clearcoat: 1, transparent: true, opacity: .35 })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; })();
// chấm đỏ laser: đĩa phát sáng + quầng + đèn đỏ nhỏ
const dot = new THREE.Group(); scene.add(dot); {
  const d = new THREE.Mesh(new THREE.CircleGeometry(.045, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .35, .3), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); dot.add(d);
  const h = new THREE.Mesh(new THREE.CircleGeometry(.22, 32), new THREE.MeshBasicMaterial({ map: GLOW, color: new THREE.Color(1.6, .1, .1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5 })); dot.add(h);
  const l = new THREE.PointLight(0xFF2020, 2.5, 2.2, 2); l.position.z = .15; dot.add(l);
}
const placeDot = (x, y, z, nrm = [0, 1, 0]) => { dot.visible = true; dot.position.set(x, y, z); dot.quaternion.setFromUnitVectors(V(0, 0, 1), V(...nrm)); dot.position.addScaledVector(V(...nrm), .006); };
// vệt ấm trên nệm ghế
const heat = new THREE.Mesh(new THREE.CircleGeometry(.75, 40), new THREE.MeshBasicMaterial({ map: GLOW, color: new THREE.Color(1.3, .55, .15), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); heat.rotation.x = -Math.PI / 2; scene.add(heat);
const screenLight = new THREE.PointLight(0x9CC8FF, 0, 4, 1.5); scene.add(screenLight);
const deskLampLight = new THREE.SpotLight(0xFFD08A, 0, 8, .8, .6, 1.4); scene.add(deskLampLight, deskLampLight.target);
const keys = home.laptop.userData.keys, keyPos = home.laptop.userData.keyPos, _m = new THREE.Matrix4();
const pressKeys = (set) => { keyPos.forEach(([x, z], i) => { _m.makeTranslation(x, .05 + .012 - (set.has(i) ? .012 : 0), z); keys.setMatrixAt(i, _m); }); keys.instanceMatrix.needsUpdate = true; };

const senO = makeSen(scene, { outfit: 'office' });   // Sen mặc đồ công sở (cảnh tối đi làm về); sen = pijama ở nhà
let SEN = sen;
const optional = [K.root, sen.group, senO.group, phone, bag, mug2, ...shards, ...drops, puddle, dot, heat, W_SEN, ARROW, W_CHOANG, W_LEN, W_XUONG, W_CHUI, W_RU, W_AM, ...hearts, ...qs, ex, ex2, ...sparks, sweat];

// ---------- Sen: các tư thế ----------
const v3 = a => V(...a);
function walkFeet(px, pz, h, ph, stride = .8, lift = .25, w = 1) {   // bàn chân khi đi: ph tăng 2π mỗi chu kỳ
  const F = V(Math.sin(h), 0, Math.cos(h)), Sd = V(Math.cos(h), 0, -Math.sin(h));
  return [0, 1].map(i => { const p = ph + i * Math.PI, s = Math.sin(p) * stride * w, up = Math.max(0, Math.cos(p)) * lift * w, side = i ? -.38 : .38;
    return { p: [px + F.x * s + Sd.x * side, up, pz + F.z * s + Sd.z * side], f: [F.x, 0, F.z], toe: up * .6 }; });
}
function senStand(x, z, h, o = {}) {   // đứng, có thể đi (o.ph), tay buông
  const F = V(Math.sin(h), 0, Math.cos(h)), Sd = V(Math.cos(h), 0, -Math.sin(h)), w = o.walk || 0, ph = o.ph || 0;
  const pel = [x, 3.6 + Math.abs(Math.cos(ph)) * .06 * w, z], sw = Math.sin(ph) * .35 * w;
  const hand = (s) => { const p = v3(pel).addScaledVector(Sd, s * .78).addScaledVector(F, -sw * s).add(V(0, -1.45, 0)); return { p: p.toArray(), f: [0, -1, 0], n: Sd.clone().multiplyScalar(-s).toArray(), curl: .3 }; };
  SEN.pose({ pelvis: pel, h, lean: o.lean ?? .04, head: o.head, hands: o.hands || [hand(1), hand(-1)], feet: walkFeet(x, z, h, ph, .55, .22, w) });
}
// nắm một thanh tròn: C = điểm trên trục thanh, D = hướng trục, toward = hướng lòng bàn tay nhìn về thanh (từ người ra)
// (hình học bàn tay: khoang nắm ở toạ độ cục bộ y .392, z .158 khi curl .8)
function grip(C, D, toward, side, o = {}) {   // side: 0 = tay trái Sen, 1 = tay phải
  const tv = a => a.isVector3 ? a.clone() : V(...a), d = tv(D).normalize(), tw = tv(toward); tw.addScaledVector(d, -tw.dot(d)).normalize();
  const ts = side === 0 ? -1 : 1, n = d.clone().cross(tw).multiplyScalar(ts * (o.flip ? -1 : 1)), f = n.clone().cross(d);
  const p = tv(C).addScaledVector(f, -.362).addScaledVector(n, -.158);
  return { p: p.toArray(), f: f.toArray(), n: n.toArray(), curl: .8, th: .75, pole: o.pole };
}
function senSit(x, y, z, h, o = {}) {   // ngồi: y = mặt nệm; o.hands có thể ghi đè
  const F = V(Math.sin(h), 0, Math.cos(h)), Sd = V(Math.cos(h), 0, -Math.sin(h)), pel = V(x, y + .3, z);
  const knee = pel.clone().addScaledVector(F, 1.75);
  const lap = s => ({ p: pel.clone().addScaledVector(F, 1.0).addScaledVector(Sd, s * .5).add(V(0, .42, 0)).toArray(), f: F.clone().add(V(0, -.2, 0)).toArray(), n: [0, -1, 0], curl: .35 });
  SEN.pose({ pelvis: pel.toArray(), h, lean: o.lean ?? .12, head: o.head ?? [.3, 0], hands: o.hands || [lap(1), lap(-1)],
    feet: [1, -1].map(s => ({ p: knee.clone().addScaledVector(Sd, s * .42).addScaledVector(F, o.feetF ?? .25).setY(0).toArray(), f: F.toArray() })) });
}

// ---------- helpers ----------
const kpos = () => K.root.position;
function showSparks(t, c, k) { sparks.forEach((sp, i) => { const a = i * 2.1 + t * 1.3, tw = .5 + .5 * Math.sin(t * 7 + i * 2); setW(sp, c[0] + Math.cos(a) * .32, c[1] + Math.sin(a * 1.3) * .12 + .05, c[2] + Math.sin(a) * .1, k * (.16 + .1 * tw), t * 2 + i); }); }
const hop = (lt, t0, h, d) => (lt < t0 || lt > t0 + d) ? 0 : h * Math.sin(Math.PI * (lt - t0) / d);
const pulse = (lt, a, b, e = .3) => sstep(a, a + e, lt) * (1 - sstep(b - e, b, lt));
function showHearts(t, c, n = 4, s = 1) { for (let i = 0; i < n; i++) { const hh = hearts[i], u = (t * .4 + hash(i)) % 1; setW(hh, c[0] + Math.sin(i * 2 + t) * .4 * s + (hash(i + 4) - .5) * s, c[1] + u * 1.3 * s, c[2], s * (.5 + .4 * Math.sin(u * 3.1)) * (1 - u) * 1.3); } }
let curBeat = null, curT = 0, CAM = null, MOOD = 'day';
const normW = x => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const wt = (re, n = 0) => { const ws = curBeat.words.filter(w => re.test(normW(w.w))); return ws.length > n ? ws[n].s : 1e9; };
const on = (re, n = 0, d = .3) => sstep(wt(re, n), wt(re, n) + d, curT);
const cl = (re, n = 0, fb = 0) => { const v = wt(re, n); return v > 1e8 ? fb : v - curBeat.s0; };
const cam = (p, l, fov = 38, shake = 0) => { CAM = { p, l, fov, shake }; };
const camLerp = (a, b, u, fov = 38, shake = 0) => cam(a[0].map((v, i) => lerp(v, b[0][i], u)), a[1].map((v, i) => lerp(v, b[1][i], u)), typeof fov === 'number' ? fov : lerp(fov[0], fov[1], u), shake);
const shots = {}; const shot = (id, fn) => { shots[id] = fn; };
const proj = (p) => { const v = p.clone().project(camera); return [(v.x * .5 + .5) * 100, (-v.y * .5 + .5) * 100]; };

// =============== CÁC CẢNH ===============
// 1. Nhà này có hai chủ... tên là Sen
shot('hook', (lt, p, t) => {
  K.root.visible = sen.group.visible = true; MOOD = 'day';
  const senT = cl(/^sen$/, 0, 4.4), hai = cl(/^hai$/, 1, 2.4);
  K.animate(t, { x: 0, y: RUG, z: .9, sit: 1, eye: lerp(.5, .42, sstep(1.3, 2, lt)), look: [Math.sin(lt * .8) * .08, -.1, .12], wag: 1.5, tailAmp: .3, mouth: lt > hai && lt < hai + .25, puff: .1, earA: .3, tilt: .08, tailUp: .9, tailCurl: .5 });
  // Sen lau nhà phía sau: cây lau đẩy qua lại
  const sw = Math.sin(lt * 2.4), mx = 1.7 + sw * .7, mz = -1.0 + Math.cos(lt * 2.4) * .12;
  home.mop.visible = true; const top = V(2.55, 4.5, -2.0), base = V(mx, .02, mz); const dir = top.clone().sub(base); home.mop.position.copy(base); home.mop.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); home.mop.scale.set(1, dir.length() / 5.9, 1);
  const hp = u => base.clone().lerp(top, u), dn = dir.clone().normalize().negate(), side = V(.6, 0, .8).normalize();
  const sh0 = V(3.0, 4.6, -2.6), tw = u => hp(u).sub(sh0).setY(0);
  senStand(3.0, -2.6, -.75, { lean: .22, hands: [grip(hp(.86), dir, tw(.86), 0), grip(hp(.64), dir, tw(.64), 1)], ph: 0 });
  const u = ease(sstep(.2, senT - .2, lt));
  camLerp([[0, 1.05, 4.3], [0, .95, .9]], [[.4, 1.5, 7.8], [1.0, 1.7, -.6]], u, [30, 40]);
  // chữ SEN + mũi tên chỉ vào tay
  const k = on(/^sen$/, 0, .25), hand = hp(.76);
  setW(W_SEN, hand.x - 1.1, hand.y + 1.15 + Math.sin(t * 3) * .04, hand.z + .6, k * .9 * (1 + .06 * Math.sin(lt * 14) * Math.exp(-(lt - senT) * 3)), -.08);
  setW(ARROW, hand.x - .55, hand.y + .55, hand.z + .6, k * .55, 0);
});
// 2. Luật nhà... cốc của trọng lực. Không phải tớ đâu.
const CUP0 = V(-2.4, TOP, -3.78);
shot('cup', (lt, p, t) => {
  K.root.visible = true; MOOD = 'day';
  const coc = cl(/^cốc$/, 0, 1.3), trong = cl(/^trọng$/, 0, 3.1), khong = cl(/^không$/, 0, 4.0);
  const push = sstep(coc + .2, trong - .1, lt), edge = -3.5 + .2;   // cốc trượt ra mép
  const tFall = trong - .05, slow = .32, ft = Math.max(0, (lt - tFall)) * slow, g = 39;
  const yF = TOP - .5 * g * ft * ft, hit = yF <= .02, tHit = tFall + Math.sqrt(2 * TOP / g) / slow;
  mug.visible = !hit;
  if (!hit) {
    if (lt < tFall) { mug.position.set(CUP0.x, TOP, lerp(CUP0.z, edge, push)); mug.rotation.set(push * .0, Math.PI - .7, 0); }
    else { mug.position.set(CUP0.x, yF, edge + ft * 1.2); mug.rotation.set(ft * 7, Math.PI - .7, ft * 2); mug.userData.water.visible = ft < .05; }
  } else {
    const st = lt - tHit; shards.forEach((s, i) => { s.visible = true; const a = s.userData.a, v = 1.1 + hash(i) * .8, k = 3; const r = v * (1 - Math.exp(-k * st)) / k;
      s.position.set(CUP0.x + Math.sin(a) * r, Math.max(.01, (1.2 + hash(i + 9)) * st - 19 * st * st) * 0 + Math.max(0, 1.6 * st - 10 * st * st) + .01, -3.15 + Math.cos(a) * r * .9); s.rotation.set(1.5 + hash(i) * .6, a + st * 4 * Math.exp(-st * 2), hash(i + 1)); });
    drops.forEach((d, i) => { const a = i / 14 * 6.283, sp = .8 + hash(i) * 1.2; d.visible = st < 1.2; d.position.set(CUP0.x + Math.cos(a) * sp * st, Math.max(.02, (2 + hash(i + 2) * 2) * st - 19 * st * st), -3.15 + Math.sin(a) * sp * st); });
    puddle.visible = true; puddle.position.set(CUP0.x, .012, -3.1); puddle.scale.setScalar(.2 + .8 * sstep(0, .6, st));
    setW(W_CHOANG, CUP0.x - .15, 1.1, -2.9, pulse(st, 0, 1.2, .08) * .55 * (1 + .1 * Math.exp(-st * 5) * Math.sin(st * 40)), -.12);
  }
  // mèo đứng trên bàn, chân đẩy cốc
  const pawK = lt > coc && lt < tFall + .2 ? 1 : 0, innocent = sstep(khong - .3, khong, lt);
  K.animate(t, { x: CUP0.x - .05, y: TOP, z: -4.25, h: lerp(.12, -.15, innocent), sit: 1 - pawK * .15, paw: pawK * (.55 + .25 * push), look: [lerp(.15, -.05, innocent), lerp(.32 * pawK, -.15, innocent), 0], eye: lerp(lerp(.6, .85, pawK), 1.25, innocent), wag: 2, tailAmp: .3, tailUp: .8, ear: innocent * -.2, shine: innocent, pupil: innocent * .7, blush: innocent * .5, tilt: innocent * .15 });
  if (innocent > .05) showSparks(t, [kpos().x, kpos().y + .62, kpos().z + .15], innocent);
  if (lt < tFall) camLerp([[-1.0, 3.3, -1.2], [-2.5, 3.55, -4.2]], [[-1.25, 3.25, -1.6], [-2.45, 3.45, -3.9]], ease(lt / tFall), 38);
  else if (lt < tHit + .1) { const u = clamp((lt - tFall) / (tHit + .1 - tFall)); cam([-1.0, .5, -.6], [mug.position.x, Math.max(.4, mug.position.y * .8), mug.position.z], 46); }
  else if (lt < khong - .25) cam([-1.3, .45, -1.0], [-2.4, .3, -3.25], 44, Math.exp(-(lt - tHit) * 6) * .04);
  else { camLerp([[-2.2, 3.75, -1.3], [-2.45, 3.65, -4.4]], [[-2.3, 3.72, -1.75], [-2.45, 3.65, -4.4]], ease(clamp((lt - khong) / 1.5)), 32); if (lt > khong + .4) setW(qs[0], CUP0.x + .45, 4.45 + Math.sin(t * 3) * .03, -4.4, sstep(khong + .4, khong + .7, lt) * .3); }
});
// 3. Sen hay nhìn cái hộp phát sáng hơn nhìn tớ. Nên tớ ngồi lên nó. Hết sáng.
shot('laptop', (lt, p, t) => {
  K.root.visible = sen.group.visible = true; MOOD = 'day';
  const nen = cl(/^nên$/, 0, 2.6), ngoi = cl(/^ngồi$/, 0, 3.1), het = cl(/^hết$/, 0, 4.1);
  const LP = home.laptop.position, chair = home.chair; chair.position.set(-4.25, 0, -2.6); chair.rotation.y = Math.PI;
  const off = lt > het + .05, walkIn = sstep(nen - .5, ngoi + .2, lt), lie = sstep(ngoi + .1, het - .05, lt);
  // mèo bước từ trái vào, đứng lên bàn phím rồi nằm ụp
  const cx = lerp(-5.9, -4.3, walkIn), cz = lerp(-4.2, -4.55, walkIn);
  K.animate(t, { x: cx, y: TOP + .07 * walkIn, z: cz, h: lerp(Math.PI / 2, Math.PI / 2 + .35, lie), w: walkIn > 0 && walkIn < 1 ? 1 : 0, ph: walkIn * 9, lie, eye: lerp(1, .5, lie), look: [lerp(0, -.6, lie), .1, 0], wag: 2, tailAmp: .4, tailUp: .6, tilt: (1 - lie) * .25 * walkIn, ear: -.2 * (1 - lie) });
  K.root.visible = lt > nen - .6;
  setW(qs[1], kpos().x + .2, kpos().y + .75 + Math.sin(t * 4) * .02, kpos().z - .5, pulse(lt, nen - .3, ngoi + .1, .12) * .3, -.15);
  // phím bị dẫm + chữ k chạy
  const typing = lt < nen - .2, nk = Math.floor(Math.max(0, lt - (nen - .1)) * 18 * (lt < het ? 1 : 0)) + (lt >= het ? Math.floor((het - nen + .1) * 18) : 0);
  const set = new Set(); if (typing) { for (let i = 0; i < 4; i++) set.add(Math.floor(hash(Math.floor(lt * 9) + i * 7) * 50)); } else if (walkIn > .5) for (let i = 0; i < 9; i++) set.add(20 + i * 3 + Math.floor(hash(i) * 3));
  pressKeys(set);
  home.laptop.userData.draw(off ? 'off' : 'on', typing ? 0 : nk, t);
  screenLight.intensity = off ? 0 : 3.5; screenLight.position.set(LP.x, TOP + .6, LP.z + .3);
  // tay Sen gõ phím, khựng lại giữa không trung khi mèo bước lên
  const freeze = sstep(nen - .3, nen + .3, lt), F = V(0, 0, -1);
  const tap = s => typing ? Math.max(0, Math.sin(t * 18 + s * 1.7)) * .05 : 0;
  const hand = (s, i) => ({ p: [LP.x + s * .33 + (i ? .05 : 0), TOP + .23 + tap(s) + freeze * (.55 + s * .05), LP.z + .52 + freeze * .35], f: [0, -.35 + freeze * .55, -1], n: [0, -1 + freeze * .4, freeze * .3], curl: lerp(.45, .2, freeze), th: .25 });
  senSit(-4.25, 2.22, -2.5, Math.PI, { lean: .32, head: [.4, 0], hands: [hand(-1, 0), hand(1, 1)], feetF: .1 });
  if (lt < nen - .4) camLerp([[-2.55, 4.3, -4.0], [-4.4, 3.2, -4.55]], [[-2.7, 4.15, -4.1], [-4.4, 3.2, -4.55]], lt / nen, 42);
  else cam([-1.9, 4.6, -3.5], [-4.4, 3.3, -4.6], 42);
  if (lt > het) setW(ex, -4.0, 4.55, -3.4, sstep(het + .1, het + .25, lt) * .35);
});
// 4. Ghế Sen vừa đứng dậy? Còn ấm. Của tớ.
shot('chair', (lt, p, t) => {
  K.root.visible = sen.group.visible = true; MOOD = 'day';
  const am = cl(/^còn$/, 0, 1.4), cua = cl(/^của$/, 0, 2.3);
  const chair = home.chair; chair.position.set(-4.3, 0, -2.1); chair.rotation.y = .25 + sstep(0, 1, lt) * .3;
  const up = sstep(.05, .75, lt), wk = clamp((lt - .6) / 1.6);
  if (lt < .7) {   // chống tay lên đùi để đứng dậy
    const hF = V(Math.sin(.25), 0, Math.cos(.25)), hS = V(Math.cos(.25), 0, -Math.sin(.25)), pel = V(-4.3, 2.22 + up * .6 + .3, -2.05 + up * .3);
    const hp = s => ({ p: pel.clone().addScaledVector(hF, .95 - up * .1).addScaledVector(hS, s * .42).add(V(0, .3 - up * .55, 0)).toArray(), f: hF.clone().add(V(0, -.5 - up * .6, 0)).toArray(), n: [0, -1, .2], curl: .35, th: .3 });
    senSit(-4.3, 2.22 + up * .6, -2.05 + up * .3, .25, { lean: .12 + up * .35, hands: [hp(1), hp(-1)] });
  }
  else senStand(lerp(-4.0, -1.0, wk), lerp(-1.6, -.4, wk), 1.4, { walk: 1, ph: (lt - .7) * 6.5 });
  const sy = 2.06, jump = sstep(am - .5, am + .1, lt), curl = sstep(cua - .3, cua + .3, lt);
  const jx = lerp(-3.2, -4.3, jump), jz = lerp(-.4, -2.0, jump), jy = lerp(0, sy, jump) + Math.sin(Math.PI * jump) * .9;
  K.animate(t, { x: jx, y: jy, z: jz, h: lerp(-2.6, -.2 + curl * .5, jump), sit: 1 - curl, lie: curl, eye: lerp(1, .45, curl), look: [0, .1, .15 * curl], wag: 1.5, tailAmp: .3, earA: .3 * curl, tilt: .1 * curl, blush: .3 * curl, tailCurl: .5, w: jump > .05 && jump < .95 ? 1 : 0, ph: lt * 10, scale: 1 });
  heat.visible = true; heat.position.set(-4.3 + Math.sin(.25) * .05, sy + .19, -2.05); heat.material.opacity = (1 - sstep(am + .2, cua + 1.2, lt)) * .9 * sstep(.5, .9, lt);
  setW(W_AM, -4.6, 3.25 + Math.sin(t * 2) * .05, -1.5, pulse(lt, am, cua + .2, .2) * .45, .06);
  camLerp([[-2.3, 2.5, 3.9], [-4.2, 2.6, -2.0]], [[-2.9, 2.6, 2.9], [-4.3, 2.5, -2.0]], ease(p), 40);
});
// 5. Nhưng nhà này có một kẻ thù. Cái chấm đỏ.
shot('dot', (lt, p, t) => {
  K.root.visible = true; MOOD = 'dim';
  const cai = cl(/^cái$/, 0, 2.1), dimK = sstep(0, 1.4, lt);
  home.dimK = dimK;
  const dx = 1.6 + Math.sin(t * 3.3) * .12 + Math.sin(t * 9) * .04, dz = 2.6 + Math.cos(t * 2.5) * .1;
  if (lt > cai - .3) placeDot(dx, RUG + .002, dz);
  const ready = sstep(cai, cai + .4, lt), wig = Math.sin(t * 16) * .12 * ready;
  K.animate(t, { x: 0, y: RUG, z: .8, h: lerp(0, .6, ready), sit: 1 - ready, crouch: ready * .9, ear: -ready * .4, eye: lerp(.9, 1.25, ready), look: [ready * .2, ready * .25, 0], wag: 7 + ready * 5, tailAmp: .5 + ready * .3, tailUp: .3, roll: wig * .4, puff: ready * .2, pupil: ready, earY: ready, wiggle: ready });
  setW(ex2, kpos().x + .15, kpos().y + .95 + Math.sin(t * 5) * .02, kpos().z, pulse(lt, cai + .55, cai + 1.4, .1) * .3 * (1 + .2 * Math.exp(-(lt - cai) * 6)), .1);
  if (lt < cai - .2) camLerp([[0, 1.0, 3.6], [0, .85, .8]], [[-.2, .9, 3.0], [0, .85, .8]], ease(lt / cai), 36);
  else if (lt < cai + .55) cam([dx + .5, .55, dz + 1.3], [dx, .05, dz], 34);
  else cam([1.0, .62, 3.2], [.05, .5, .8], 34);
});
// 6. Tớ đuổi nó khắp nhà. Lên tường. Xuống sàn. Chui gầm ghế. Không bao giờ bắt được!
shot('chase', (lt, p, t) => {
  K.root.visible = true; MOOD = 'dim';
  const len_ = cl(/^lên$/, 0, 1.3), xuong = cl(/^xuống$/, 0, 2.1), chui = cl(/^chui$/, 0, 2.9), khong = cl(/^không$/, 0, 4.1);
  const chair = home.chair; chair.position.set(-1.5, 0, -1.0); chair.rotation.y = 2.2;
  if (lt < len_ - .1) {   // vồ trên sàn
    const u = clamp(lt / (len_ - .1)), j = hop(lt, .15, 1.0, .55);
    placeDot(lerp(2.4, 3.6, u) + Math.sin(t * 11) * .05, RUG + .002, 1.8);
    K.animate(t, { x: lerp(.4, 2.6, sstep(.1, .7, lt)), y: RUG + j, z: 1.8, h: Math.PI / 2, w: 1, ph: lt * 12, crouch: j > .1 ? 0 : .4, ear: -.3, eye: 1.2, wag: 8, tailAmp: .7, puff: .2 , pupil: 1 });
    cam([kpos().x - .3, 1.0, 5.6], [kpos().x + .3, .5, 1.8], 40, .01);
    setW(W_LEN, 0, 0, 0, 0);
  } else if (lt < xuong - .1) {   // trèo tường (tường trái)
    const u = clamp((lt - len_) / (xuong - len_)), y = lerp(.4, 2.6, ease(u));
    placeDot(-7.99, y + 1.0 + Math.sin(t * 9) * .08, 3.0 + Math.sin(t * 5) * .1, [1, 0, 0]);
    K.animate(t, { x: -7.55, y, z: 3.0, h: -Math.PI / 2, pitch: -1.25, w: 1, ph: lt * 14, eye: 1.25, ear: -.3, wag: 8, tailAmp: .8, puff: .3, look: [0, -.3, 0] , pupil: 1 });
    cam([-3.9, 1.5, 5.4], [-7.6, kpos().y + .6, 3.0], 42, .008);
    setW(W_LEN, -6.6, 3.9, 3.0, pulse(lt - len_, 0, .9, .1) * .5, .1);
  } else if (lt < chui - .1) {   // trượt chân trên sàn gỗ
    const u = clamp((lt - xuong) / (chui - xuong));
    placeDot(lerp(-4.4, -2.6, u), .004, 4.6, [0, 1, 0]);
    K.animate(t, { x: lerp(-6.6, -3.6, Math.sqrt(u)), y: 0, z: 4.6, h: Math.PI / 2 + Math.sin(lt * 20) * .25, roll: Math.sin(lt * 17) * .2, w: 1.6, ph: lt * 30, eye: 1.25, ear: .5, wag: 10, tailAmp: .9, mouth: true , pupil: 1 });
    cam([kpos().x + .4, .7, 7.6], [kpos().x + .2, .45, 4.6], 38, .012);
    setW(W_XUONG, -4.6, 1.8, 4.8, pulse(lt - xuong, 0, .8, .1) * .45, -.1);
  } else if (lt < khong - .15) {   // chui gầm ghế
    const u = clamp((lt - chui) / (khong - chui));
    placeDot(-1.5 + Math.sin(t * 8) * .1, .004, -1.0, [0, 1, 0]);
    K.animate(t, { x: lerp(1.2, -1.2, ease(u)), y: 0, z: lerp(.6, -.85, ease(u)), h: -2.2, crouch: .8, w: 1, ph: lt * 14, eye: 1.2, ear: -.6, wag: 9, tailAmp: .8 , pupil: 1 });
    cam([kpos().x + 2.6, .7, kpos().z + 2.8], [kpos().x - .3, .4, kpos().z - .2], 40, .01);
    setW(W_CHUI, .0, 1.7, .4, pulse(lt - chui, 0, .8, .1) * .45, .08);
  } else {   // nằm thở hồng hộc
    const u = lt - khong, br = Math.sin(t * 14) * .5 + .5;
    dot.visible = false;
    K.animate(t, { x: 0, y: RUG, z: 1.0, h: .3, lie: 1, roll: .6, eye: .55, tongue: .8 + br * .3, bob: br * .02, ear: .8, wag: 1, tailAmp: .2, look: [0, .1, .4], breathe: 1, earA: .2 });
    setW(sweat, kpos().x + .38, kpos().y + .62 - ((u * .6) % .25), kpos().z + .2, sstep(.15, .4, u) * 1.6, .3);
    camLerp([[1.2, .9, 4.1], [0, .35, 1.0]], [[.9, .8, 3.5], [0, .35, 1.0]], clamp(u / 1.5), 36);
  }
});
// 7. Tối đó Sen về muộn. Mặt buồn xo. Hình như Sen cũng đang đuổi một cái chấm đỏ… tên là công việc.
shot('night', (lt, p, t) => {
  MOOD = 'night'; sen.group.visible = true;
  const mat = cl(/^mặt$/, 0, 2.1), hinh = cl(/^hình$/, 0, 3.8), cham = cl(/^chấm$/, 0, 6.1);
  const door = home.door.userData.pivot;
  if (lt < mat - .15) {   // cửa mở, đèn hành lang hắt vào, chân Sen bước chậm
    door.rotation.y = 1.3 * ease(sstep(.0, 1.0, lt)); home.hallK = sstep(0, .8, lt);
    const wk = clamp((lt - .5) / 2.2);
    senStand(lerp(9.6, 6.2, wk), 3.1, -Math.PI / 2, { walk: 1, ph: lt * 3.6, lean: .12 });
    cam([3.4, .45, 4.6], [7.6, 1.3, 3.0], 42);
  } else if (lt < hinh - .1) {   // túi xách rơi xuống sofa
    home.hallK = 1; door.rotation.y = 1.3;
    const u = lt - mat + .15, fall = sstep(0, .45, u);
    bag.visible = true; bag.position.set(4.6, lerp(3.6, 1.88, fall * fall), -2.7); bag.rotation.set(0, .5, lerp(.6, 1.45, fall) * (fall < 1 ? 1 : 1));
    senStand(6.4, -1.6, -2.4, { lean: .1, walk: 0 });
    cam([2.9, 2.7, .6], [4.4, 2.0, -2.7], 40, u > .45 && u < .6 ? .015 : 0);
  } else {   // ngồi gục, điện thoại sáng, chấm đỏ trên màn hình
    home.hallK = 1; door.rotation.y = 1.3;
    bag.visible = true; bag.position.set(4.6, 1.88, -2.7); bag.rotation.set(0, .5, 1.45);
    const ph = phoneOnLap(t, 1);
    phone.userData.draw(t, on(/^chấm$/, 0, .3));
    if (lt < cham - .2) camLerp([[4.6, 1.0, 1.6], [2.4, 2.05, -2.4]], [[4.0, 1.05, 1.0], [2.4, 2.1, -2.4]], ease(clamp((lt - hinh) / (cham - hinh))), 40);
    else { const P0 = phone.position; for (const k of ['torso', 'head', 'neck']) SEN.parts[k].visible = false;   // góc nhìn qua mắt Sen xuống điện thoại
      camLerp([[P0.x + .05, P0.y + 1.25, P0.z - .6], P0.toArray()], [[P0.x + .03, P0.y + 1.0, P0.z - .45], P0.toArray()], ease(clamp((lt - cham + .2) / 1.4)), 36); }
  }
});
const _ph = new THREE.Object3D();
function phoneOnLap(t, show = 1, k = 0, rest = false) {   // Sen ngồi gục trên sofa cầm điện thoại; k: tay rời điện thoại để vuốt mèo
  const pel = [2.1, 1.88, -3.15], ph = V(2.05, 2.95, -2.15);
  const n = V(0, .82, -.57).normalize(), f = V(.12, .56, .82).normalize();
  // điện thoại nằm trong lòng bàn tay phải: lưng máy áp lòng bàn tay, 4 ngón ôm qua cạnh trái, ngón cái đỡ cạnh phải
  _ph.position.copy(ph); _ph.lookAt(ph.clone().add(n)); _ph.rotateZ(-.12); _ph.updateMatrixWorld();
  const fx = V(-1, 0, 0).applyQuaternion(_ph.quaternion), nz = V(0, 0, 1).applyQuaternion(_ph.quaternion);
  const hold = { p: ph.clone().addScaledVector(fx, -.25).addScaledVector(nz, -.095).toArray(), f: fx.toArray(), n: nz.toArray(), curl: .55, th: .2 };
  const stroke = rest ? { p: [1.5, 2.78, -2.2], f: [0, -.25, 1], n: [0, -1, -.25], curl: .35, th: .3 } : { p: [2.15 + Math.sin(t * 2.2) * .12, 3.0 + Math.sin(t * 4.4) * .03, -2.05], f: [0, -.5, 1], n: [0, -1, -.5], curl: .3, th: .2 };
  const left = { p: [2.62, 2.47, -2.45], f: [-.12, -.08, 1], n: [0, -1, -.08], curl: .3, th: .3 };   // tay trái đặt hờ trên đùi
  const right = k > 0 ? { p: V(...hold.p).lerp(V(...stroke.p), k).toArray(), f: V(...hold.f).lerp(V(...stroke.f), k).toArray(), n: V(...hold.n).lerp(V(...stroke.n), k).toArray(), curl: lerp(.62, .25, k), th: .25 } : hold;
  senSit(pel[0], pel[1], pel[2], 0, { lean: .38, head: [.7, 0], hands: [left, right] });
  if (k < .5) { phone.visible = show > 0; phone.position.copy(ph); phone.lookAt(ph.clone().add(n)); phone.rotateZ(-.12); }
  else { phone.visible = true; phone.position.set(3.1, 1.92, -2.3); phone.rotation.set(-Math.PI / 2, 0, .4); }
  phoneLight.intensity = 1.7 * show; phoneLight.position.copy(phone.position).addScaledVector(V(0, 1, 0), .3);
  return ph;
}
// 8. Tớ không bắt được chấm đỏ... chỉ cần ngồi yên là có.
shot('deep', (lt, p, t) => {
  MOOD = 'night'; home.hallK = 1; home.door.userData.pivot.rotation.y = 1.3; sen.group.visible = K.root.visible = bag.visible = true;
  bag.position.set(4.6, 1.88, -2.7); bag.rotation.set(0, .5, 1.45);
  phoneOnLap(t, 1); phone.userData.draw(t, 0);
  const nhung = cl(/^nhưng$/, 0, 2.2), con = cl(/^còn$/, 0, 6.2);
  K.animate(t, { x: 2.6, y: RUG, z: .6, h: Math.PI + .25, sit: 1, look: [0, -.55 + Math.sin(t * .5) * .03, .1], tilt: .3 + .05 * Math.sin(t * .7), eye: .95, shine: .4, ear: .1, earY: .2, wag: .8, tailAmp: .15, tailUp: .2 });
  if (lt < nhung - .1) camLerp([[4.8, .95, 3.4], [2.5, 1.5, -1.2]], [[4.5, .95, 3.0], [2.5, 1.5, -1.2]], ease(lt / nhung), 42);
  else if (lt < con - .1) camLerp([[2.6, 1.05, 3.4], [2.4, 1.6, -1.8]], [[2.65, .95, 2.6], [2.45, 1.45, -1.8]], ease((lt - nhung) / (con - nhung)), 40);
  else camLerp([[1.0, 1.05, -1.1], [2.6, .8, .6]], [[1.25, 1.0, -.85], [2.6, .8, .6]], ease(clamp((lt - con) / 3)), 36);
});
// 9. Thế là tớ trèo lên đùi Sen. Ngồi yên. Rừ rừ.
shot('lap', (lt, p, t) => {
  MOOD = 'night'; home.hallK = 1; home.door.userData.pivot.rotation.y = 1.3; sen.group.visible = K.root.visible = bag.visible = true;
  bag.position.set(4.6, 1.88, -2.7); bag.rotation.set(0, .5, 1.45);
  const treo = cl(/^trèo$/, 0, .8), ngoi = cl(/^ngồi$/, 0, 2.5), ru = cl(/^rừ$/, 0, 3.8);
  const stroke = sstep(ngoi + .2, ru - .2, lt);
  phoneOnLap(t, 1 - stroke * .6, stroke); phone.userData.draw(t, 0);
  const j = sstep(treo - .2, treo + .7, lt), curl = sstep(treo + .7, ngoi + .3, lt);
  const lx = lerp(2.6, 2.1, j), lz = lerp(.6, -1.95, j), ly = lerp(RUG, 2.27, j) + Math.sin(Math.PI * j) * 1.1;
  K.animate(t, { x: lx, y: ly, z: lz, h: lerp(Math.PI, Math.PI * 2 + .5, curl), lie: curl, sit: 1 - curl, eye: lerp(1, .12, sstep(ru - .5, ru, lt)) * lerp(1, .6, curl), look: [0, lerp(-.4, .2, curl), .2 * curl], wag: .8, tailAmp: .2, w: j > .05 && j < .95 ? 1 : 0, ph: lt * 9, bob: lt > ru ? Math.sin(t * 9) * .006 : 0, squint: lt > ru - .3 ? 1 : 0, blush: .3 + .7 * sstep(ngoi, ru, lt), tailCurl: curl * .6 });
  if (lt > ru - .2) { showHearts(t, [2.2, 3.0, -1.8], 4, .5); setW(W_RU, 2.95, 3.45 + Math.sin(t * 3) * .04, -1.6, sstep(ru, ru + .3, lt) * .32, -.06); }
  if (lt < ngoi - .1) camLerp([[4.6, 2.3, 2.2], [2.4, 2.3, -1.8]], [[4.3, 2.8, 1.7], [2.3, 2.75, -1.9]], ease(lt / ngoi), 40);
  else camLerp([[4.3, 3.25, 1.4], [2.2, 2.8, -1.95]], [[4.0, 3.2, 1.0], [2.2, 2.8, -1.95]], ease(clamp((lt - ngoi) / 3)), 38);
});
// 10. Sen cười rồi kìa. Thấy chưa, tớ mới là chủ nhà này. Mai tớ đẩy cốc tiếp.
shot('end', (lt, p, t) => {
  MOOD = 'night'; home.hallK = 1; home.door.userData.pivot.rotation.y = 1.3; sen.group.visible = K.root.visible = bag.visible = mug2.visible = true;
  home.lampK = sstep(0, .4, lt);
  bag.position.set(4.6, 1.88, -2.7); bag.rotation.set(0, .5, 1.45);
  phoneOnLap(t, .1, 1, true); phone.userData.draw(t, 0); mug.visible = false;
  const thay = cl(/^thấy$/, 0, 1.4), mai = cl(/^mai$/, 0, 3.6);
  const wink = pulse(lt, thay + .3, thay + .95, .12);
  K.animate(t, { x: 2.1, y: 2.3, z: -1.95, h: .35, sit: 1, look: [-.1, -.05, .15], eye: lerp(1, .6, sstep(.0, .5, lt)) * (lt > thay ? 1.6 : 1), winkL: wink > .3 ? 1 : 0, earA: .3, blush: .5, tailCurl: .6, mouth: lt > thay - .2 && lt < mai + .9 && ((lt * 5) % 1) < .5, wag: 2.5, tailAmp: .4, tailUp: .6 });
  mug2.position.set(-2.4, TOP, -3.6); mug2.rotation.y = Math.PI - .7;
  if (lt < mai - .1) camLerp([[3.2, 3.2, 1.5], [2.1, 2.9, -1.95]], [[3.0, 3.15, 1.0], [2.1, 2.9, -1.95]], ease(clamp(lt / mai)), 32);
  else camLerp([[3.0, 3.15, 1.0], [2.1, 2.9, -1.95]], [[-.2, 3.6, -1.2], [-2.4, 3.25, -3.6]], ease(clamp((lt - mai + .1) / .8)), [30, 26]);
  $('tap3').style.opacity = sstep(.82, .92, p);
});
// 11. Mèo nhà cậu đang quản lý cậu kiểu gì? Kể tớ nghe với!
shot('outro', (lt, p, t) => {
  K.root.visible = true; MOOD = 'day';
  K.animate(t, { x: 0, y: RUG, z: .9, sit: 1, look: [Math.sin(t * 1.3) * .08, -.08, .2 * Math.sin(t * 1.1)], paw: pulse(lt, .2, 3.6, .3), wave: 1, mouth: lt < 3.3 && ((lt * 4.5) % 1) < .55, wag: 4, tailAmp: .6, tailUp: .7, eye: 1.05, blush: .4, shine: .3, tailCurl: .5 });
  cam([0, 1.25, 5.0], [0, 1.05, .9], 36);
  $('end').style.opacity = sstep(.08, .2, p);
});

// ---------- dòng thời gian ----------
const beats = TL.beats, TOTAL = TL.total + 2.6;
beats.forEach((b, i) => { b.s0 = i === 0 ? 0 : b.start - .22; });
function chunks(words) { const out = []; let i = 0; while (i < words.length) { let n = 3; if (words.length - i === 4) n = 2; if (words.length - i - n === 1) n++; out.push(words.slice(i, i + n)); i += n; } return out; }
beats.forEach(b => { b.chunks = chunks(b.words); });
home.mop = (await import('./props.js')).makeMop(); scene.add(home.mop);
optional.push(home.mop);
window.TOTAL = TOTAL;
if (new URLSearchParams(location.search).has('nocap')) { $('cap').style.display = $('chip').style.display = 'none'; }
window.renderAt = (t) => {
  let bi = beats.findIndex((b, i) => t >= b.s0 && t < (i + 1 < beats.length ? beats[i + 1].s0 : 1e9)); if (bi < 0) bi = beats.length - 1;
  const b = beats[bi], e0 = bi + 1 < beats.length ? beats[bi + 1].s0 : TOTAL;
  optional.forEach(o => o.visible = false);
  mug.visible = true; mug.position.copy(CUP0); mug.rotation.set(0, Math.PI - .7, 0); mug.userData.water.visible = true;
  home.chair.position.set(-4.2, 0, -1.9); home.chair.rotation.y = Math.PI + .15; home.door.userData.pivot.rotation.y = 0;
  home.laptop.userData.draw('on', 0, t); pressKeys(new Set()); screenLight.intensity = 0; phoneLight.intensity = 0; deskLampLight.intensity = 0;
  home.hallK = 0; home.lampK = 0; home.dimK = 1;
  $('end').style.opacity = 0; $('tap3').style.opacity = 0;
  CAM = null;
  const lt = t - b.s0, p = clamp(lt / (e0 - b.s0));
  curBeat = b; curT = t;
  SEN = ['night', 'deep', 'lap', 'end'].includes(b.shot) ? senO : sen;
  for (const k of ['torso', 'head', 'neck']) SEN.parts[k].visible = true;
  shots[b.shot](lt, p, t);
  { const vis = sen.group.visible; sen.group.visible = vis && SEN === sen; senO.group.visible = vis && SEN === senO; }
  home.setMood(MOOD, home.hallK);
  if (MOOD === 'dim') { const k = home.dimK; home.lights.sun.intensity = lerp(3.3, 1.0, k); home.lights.hemi.intensity = lerp(.9, .3, k); scene.environmentIntensity = lerp(.35, .1, k); }
  if (home.lampK > 0) { home.lampOn(home.lampK); deskLampLight.intensity = 14 * home.lampK; const h = home.lamp.userData.bulb.getWorldPosition(V()); deskLampLight.position.copy(h); deskLampLight.target.position.set(-3.0, TOP, -3.9); }
  const dbg = new URLSearchParams(location.search).get('cam'); if (dbg) { const v = dbg.split(',').map(Number); CAM = { p: v.slice(0, 3), l: v.slice(3, 6), fov: v[6] || 30, shake: 0 }; }
  const c = CAM || { p: [0, 3, 12], l: [0, 1.5, 0], fov: 38, shake: 0 }, sh = c.shake || 0, sw = .012;
  camera.fov = c.fov; camera.updateProjectionMatrix();
  camera.position.set(c.p[0] + Math.sin(t * .7) * sw + Math.sin(t * 37) * sh, c.p[1] + Math.sin(t * .9) * sw * .6 + Math.cos(t * 41) * sh, c.p[2]);
  camera.lookAt(c.l[0], c.l[1], c.l[2]);
  home.update(t);
  const cap = $('cap'), chip = $('chip'); let cur = null, ci = -1;
  b.chunks.forEach((ch, i) => ch.forEach(w => { if (t >= w.s && t < w.e + .08) { cur = w; ci = i; } }));
  if (cur) {
    chip.textContent = b.chunks[ci].map(w => w.w).join(' '); chip.style.opacity = 1;
    cap.textContent = cur.w.replace(/[,.:!?…]+$/g, ''); const k = sstep(0, .12, t - cur.s); cap.style.opacity = 1; cap.style.transform = `scale(${.82 + .18 * k})`;
  } else { cap.style.opacity = 0; chip.style.opacity = 0; }
  composer.render();
  return bi;
};
window.__x = { camera, scene, K, sen, home };
window.ready = true;
