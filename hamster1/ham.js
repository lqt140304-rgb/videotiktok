// Bánh Bao: lưới liền khối + xương + lông shell ngắn mịn + mặt Chiikawa. animate(t, o) điều khiển mọi tư thế.
import { THREE, lerp, clamp, sstep as ss, hash, canvasTex } from './common.js';
import { H, hamBones } from './hamrig.js';

const M = await (await fetch('build/ham.json')).json();
const QS = new URLSearchParams(location.search), SHELLS = +(QS.get('shells') ?? 14), FUR_LEN = .055, DENSITY = 70;
const BACK = new THREE.Color(0xE2A55C), CREAM = new THREE.Color(0xF4CF94), WHITE = new THREE.Color(0xFFF8EE), PINK = new THREE.Color(0xF6A3AE), DARKP = new THREE.Color(0xC9865F);

function geometry() {
  const NV = M.pos.length / 3, col = new Float32Array(NV * 3), fl = new Float32Array(NV), c = new THREE.Color(), F = H.face;
  for (let i = 0; i < NV; i++) {
    const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], ny = M.nor[i * 3 + 1], nz = M.nor[i * 3 + 2], ax = Math.abs(x);
    const spk = hash(Math.floor(x * 30) * 3.1 + Math.floor(y * 30) * 7.7 + Math.floor(z * 30) * 13.3) - .5;
    const top = ss(.55, 1.15, y + (.2 - z) * .25) * ss(.5, .15, ax / (y + .1));
    const belly = ss(-.15, -.55, ny) + ss(.55, .3, y) * ss(.1, .6, nz);
    const muzzle = ss(.22, .1, Math.hypot(x * .8, y - .72, (z - .92) * .7)) + ss(.75, .95, z) * ss(.88, .62, y);
    const cheekW = ss(.25, .08, Math.hypot(ax - .38, y - .62, z - .62)) * .7;
    const ear = ss(.16, .1, Math.hypot(ax - H.ear.c[0], y - H.ear.c[1], (z - H.ear.c[2]) * .6));
    const earIn = ear * ss(0, .5, nz) * ss(.12, .05, Math.hypot(ax - H.ear.c[0], y - H.ear.c[1]));
    const paw = ss(.07, .02, y) * Math.max(ss(.16, .07, Math.hypot(ax - H.hind.b[0], (z - H.hind.b[2]) * .8)), ss(.14, .06, Math.hypot(ax - H.fore.b[0], (z - H.fore.b[2]) * .8)));
    const stripe = ss(.6, .95, Math.sin(x * 7 + y * 2) * .5 + .5) * top * .15;
    c.copy(CREAM).lerp(BACK, clamp(top * .85 + stripe + spk * .05)).lerp(WHITE, clamp(Math.max(belly, muzzle, cheekW)));
    c.lerp(DARKP, ear * (1 - earIn) * .35).lerp(PINK, clamp(earIn * 1.4)).lerp(PINK, clamp(paw * .85));
    const blush = ss(.17, .06, Math.hypot(ax - .44, y - .74, z - .74));
    c.lerp(new THREE.Color(0xF7A2A8), blush * .55);
    c.multiplyScalar(lerp(.86, 1, ss(-.7, .3, ny)) * (1 + spk * .05));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    const eyeD = Math.hypot(ax - F.eyeX, y - F.eyeY, z - F.eyeZ), noseD = Math.hypot(ax, y - F.noseY, z - F.noseZ);
    fl[i] = clamp(1 - .8 * earIn - .5 * muzzle - .7 * paw, .12, 1) * (1 - .92 * ss(.16, .07, eyeD)) * (1 - .9 * ss(.14, .05, noseD)) * (1 - .85 * ss(.13, .05, Math.hypot(ax, y - F.noseY + .1, z - F.noseZ))) * lerp(1, .65, belly > .5 ? 1 : 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.nor, 3));
  g.setAttribute('restPos', new THREE.Float32BufferAttribute(M.pos, 3)); g.setAttribute('restN', new THREE.Float32BufferAttribute(M.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('furLen', new THREE.BufferAttribute(fl, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(M.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(M.sw, 4));
  g.setIndex(M.idx); return g;
}
const uFur = { value: 1 }; // >1 = lông dựng (giật mình)
function furMaterial(k) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .92, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xFFE6C4), sheenRoughness: .5 });
  m.customProgramCacheKey = () => 'hamfur' + (k > 0 ? 1 : 0);
  m.onBeforeCompile = sh => {
    sh.uniforms.uShell = { value: k }; sh.uniforms.uLen = { value: FUR_LEN }; sh.uniforms.uFur = uFur;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 restPos; attribute vec3 restN; attribute float furLen;\nvarying vec3 vRest; varying vec3 vRestN; varying float vFl;\nuniform float uShell; uniform float uLen; uniform float uFur;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvRest = restPos; vRestN = restN; vFl = furLen;\ntransformed += normalize(objectNormal) * (uShell * uLen * furLen * uFur) + vec3(0.0, -1.0, 0.0) * (uShell * uShell * uLen * 0.22 * furLen * (2.0 - uFur));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRest; varying vec3 vRestN; varying float vFl; uniform float uShell;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float shade = 0.9;
if (uShell > 0.0) {
  vec3 an = abs(vRestN); vec2 uv = (an.x > an.y && an.x > an.z) ? vRest.yz : (an.y > an.z ? vRest.xz : vRest.xy);
  uv *= ${DENSITY}.0; vec2 cell = floor(uv); vec2 f = fract(uv) - .5;
  float hh = h12(cell); vec2 jit = vec2(h12(cell + 7.1), h12(cell + 13.7)) - .5;
  float r = length(f - jit * .45); float lenf = mix(.45, 1.0, hh) * step(.12, vFl);
  float rad = mix(.55, .12, clamp(uShell / max(lenf, .01), 0., 1.));
  if (uShell > lenf || r > rad) discard;
  shade = mix(.86, 1.08, uShell / lenf) * mix(.95, 1.04, h12(cell + 3.3));
}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= shade;');
  };
  return m;
}
let shellMats = null;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, ...o });
const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x120c0a, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const lineMat = std(0x3a2418, { roughness: .6 });
function furBump() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2500; i++) { const v = 90 + Math.random() * 120 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1; const x = Math.random() * 128, y = Math.random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 3, y + 4 + Math.random() * 5); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; }
const roundBoxT = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d, 3, 3, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setX(i, p.getX(i) * (1 - .35 * (-y / (h / 2)) ** 2)); } g.computeVertexNormals(); return g; };
const noseMat = new THREE.MeshPhysicalMaterial({ color: 0xF0899A, roughness: .35, clearcoat: .6 });
const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: .4, emissive: 0x444444, transparent: true, opacity: .85 });
function taperTube(pts, r0, r1, seg = 10, rad = 4) {
  const curve = new THREE.CatmullRomCurve3(pts), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPoint(u), tg = curve.getTangent(u), up = Math.abs(tg.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const a = new THREE.Vector3().crossVectors(tg, up).normalize(), b = new THREE.Vector3().crossVectors(tg, a), r = lerp(r0, r1, u);
    for (let j = 0; j < rad; j++) { const th = j / rad * 6.2832, cs = Math.cos(th), sn = Math.sin(th); pos.push(p.x + (a.x * cs + b.x * sn) * r, p.y + (a.y * cs + b.y * sn) * r, p.z + (a.z * cs + b.z * sn) * r); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, b, a + rad, b, b + rad, a + rad); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// túi má "X-quang": ống trong suốt từ miệng ra vai, có hạt bên trong
function xrayPouch(s) {
  const g = new THREE.Group();
  const pts = [[s * .16, .66, .86], [s * .36, .62, .62], [s * .5, .62, .3], [s * .55, .66, .02]].map(p => new THREE.Vector3(...p));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .13, 14), new THREE.MeshBasicMaterial({ color: 0x5EC8F2, transparent: true, opacity: .4, depthTest: false, depthWrite: false }));
  tube.renderOrder = 20; g.add(tube);
  const seedM = new THREE.MeshBasicMaterial({ color: 0xF2B84E, depthTest: false });
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 9; i++) { const p = curve.getPoint(.08 + i * .1), sd = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), seedM); sd.scale.set(1, .7, 1.6); sd.position.copy(p).add(new THREE.Vector3((hash(i) - .5) * .08, (hash(i + 4) - .5) * .08, 0)); sd.rotation.set(hash(i + 9) * 3, hash(i + 2) * 3, 0); sd.renderOrder = 21; g.add(sd); }
  g.visible = false; return g;
}

export function makeHamster() {
  if (!shellMats) shellMats = Array.from({ length: SHELLS + 1 }, (_, i) => furMaterial(i / SHELLS));
  const BONES = hamBones(), root = new THREE.Group(), geo = geometry(), b = {};
  const inner = new THREE.Group(); root.add(inner); // inner: xoay đứng hai chân quanh điểm đáy sau
  BONES.forEach(d => { const o = new THREE.Bone(); o.name = d.n; b[d.n] = o; const pj = d.p ? BONES.find(x => x.n === d.p).j : [0, 0, 0]; o.position.set(d.j[0] - pj[0], d.j[1] - pj[1], d.j[2] - pj[2]); (d.p ? b[d.p] : inner).add(o); });
  inner.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONES.map(d => b[d.n]));
  const meshes = [];
  for (let i = 0; i <= SHELLS; i++) { const m = new THREE.SkinnedMesh(geo, shellMats[i]); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.bind(skeleton, new THREE.Matrix4()); inner.add(m); meshes.push(m); }
  const head = b.head, HJ = H.head.c, L = (x, y, z) => [x - HJ[0], y - HJ[1], z - HJ[2]], F = H.face;
  // mắt: hạt đen bóng, 2 đốm sáng; khi nhắm thì hiện vòng cung
  const eyes = [], arcs = [], lines = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(...L(s * F.eyeX, F.eyeY, F.eyeZ)); eye.rotation.set(-.12, s * .32, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), eyeMat); ball.scale.set(.085, .105, .05); eye.add(ball);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 10), hlMat); h1.position.set(s * .02, .04, .042); eye.add(h1);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), hlMat); h2.position.set(-s * .025, -.035, .044); eye.add(h2);
    head.add(eye); eyes.push(eye);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.065, .014, 8, 18, Math.PI * .9), lineMat); arc.position.copy(eye.position).add(new THREE.Vector3(0, -.03, .02)); arc.rotation.set(-.12, s * .32, Math.PI * .05); arc.visible = false; head.add(arc); arcs.push(arc);
    const ln = new THREE.Mesh(new THREE.CapsuleGeometry(.012, .1, 4, 8), lineMat); ln.position.copy(eye.position).add(new THREE.Vector3(0, -.01, .03)); ln.rotation.set(-.12, s * .32, Math.PI / 2 + s * .12); ln.visible = false; head.add(ln); lines.push(ln);
    for (let k = 0; k < 3; k++) {
      const p0 = new THREE.Vector3(...L(s * .12, F.noseY - .04 - k * .025, F.noseZ - .06)), dy = (k - 1) * .07;
      head.add(new THREE.Mesh(taperTube([p0.clone(), p0.clone().add(new THREE.Vector3(s * .16, dy * .5 + .01, .02)), p0.clone().add(new THREE.Vector3(s * .36, dy - .02, .0)), p0.clone().add(new THREE.Vector3(s * .52, dy * 1.4 - .07, -.04))], .006, .001), whiskerMat));
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), noseMat); nose.scale.set(1.25, .8, .8); nose.position.set(...L(0, F.noseY, F.noseZ)); head.add(nose);
  // miệng chữ ω nằm trên mặt lông (không bị chìm), nhân trung nối mũi xuống miệng
  const mouthW = new THREE.Group(); mouthW.position.set(...L(0, F.noseY - .075, F.noseZ + .012)); mouthW.rotation.x = -.15; head.add(mouthW);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.03, .0085, 8, 16, Math.PI), lineMat); m.position.set(s * .03, 0, 0); m.rotation.z = Math.PI; mouthW.add(m); }
  const phil = new THREE.Mesh(new THREE.CapsuleGeometry(.0075, .025, 4, 8), lineMat); phil.position.set(0, .02, -.002); mouthW.add(phil);
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(.05, 18, 12), std(0x7a2e3a, { roughness: .5 })); mouthO.position.set(...L(0, F.noseY - .125, F.noseZ - .012)); head.add(mouthO);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(.026, 14, 10), std(0xF07C8C, { roughness: .45 })); tongue.scale.set(1.1, .55, .6); tongue.position.set(0, -.022, .022); mouthO.add(tongue);
  const teeth = new THREE.Group(); teeth.position.set(...L(0, F.noseY - .1, F.noseZ + .008)); head.add(teeth);
  for (const s of [-1, 1]) { const tt = new THREE.Mesh(roundBoxT(.019, .03, .008), std(0xFFFDF5, { roughness: .25 })); tt.position.set(s * .0105, -.015, 0); teeth.add(tt); }
  const pouches = [xrayPouch(-1), xrayPouch(1)]; pouches.forEach(p => { p.position.set(...L(0, 0, 0)); head.add(p); });
  // tay trước: khối rời gắn xương vai (cẳng tay lông trắng ngắn + bàn tay hồng 4 ngón), nằm trước ngực nên không xuyên thân
  const armFur = new THREE.MeshPhysicalMaterial({ color: 0xF8E6C8, roughness: .95, sheen: 1, sheenColor: new THREE.Color(0xFFFFFF), sheenRoughness: .5, bumpMap: furBump(), bumpScale: 4 });
  const padM = new THREE.MeshPhysicalMaterial({ color: 0xF6A9B4, roughness: .45, sheen: .6, sheenColor: new THREE.Color(0xFFD0D8) });
  const paws = {}, hinds = {};
  // MỘT mẫu chân dùng cho cả 4 chân: ống chân lông ngắn + bàn chân tròn, đệm hồng + 4 ngón hồng
  // tay trước dùng CHUNG lớp lông shell của thân (giống hệt chân sau): lông kem trắng, đế hồng trụi lông ở dưới
  function furGeo(g, pink) {
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, col = new Float32Array(N * 3), fl = new Float32Array(N), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const pk = pink(p.getX(i), p.getY(i), p.getZ(i)); const yy = p.getY(i); c.copy(WHITE).lerp(CREAM, clamp(ss(-LL * .9, .04, yy) * .8 + .3 + p.getX(i) * 2)).lerp(PINK, pk * .8); col.set([c.r, c.g, c.b], i * 3); fl[i] = clamp(.5 - .4 * pk, .12, 1); }
    g.setAttribute('restPos', p.clone()); g.setAttribute('restN', n.clone()); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('furLen', new THREE.BufferAttribute(fl, 1)); return g;
  }
  const shellGroup = (g, parent) => { const o = new THREE.Group(); for (let i = 0; i <= SHELLS; i++) { const m = new THREE.Mesh(g, shellMats[i]); m.castShadow = i === 0; m.receiveShadow = true; o.add(m); } parent.add(o); return o; };
  // tay trước = ĐÚNG khối chân sau (capsule thuôn .14 -> .10 như H.hind, lông shell + đế hồng), trục -y từ vai xuống bàn chân
  const LL = .07;
  function limbGeo() {
    const ra = .1, rb = .085, pts = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * rb + 1e-4, -LL + Math.sin(a) * rb)); }
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * ra + 1e-4, Math.sin(a) * ra)); }
    const g = new THREE.LatheGeometry(pts, 24); g.computeVertexNormals();
    g.scale(1, .8, 1); return furGeo(g, (x, y, z) => ss(-LL * .8 - rb * .2, -LL * .8 - rb * .75, y));
  }
  function mkLimb() {
    const fore = shellGroup(limbGeo(), b.body), hand = new THREE.Group(); b.body.add(hand);
    return { fore, hand };
  }
  function poseLimb(P, Sh, tg) {
    const dir = tg.clone().sub(Sh), d = dir.length(); dir.normalize();
    P.hand.position.copy(tg);
    P.fore.position.copy(Sh); P.fore.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); P.fore.scale.set(1, Math.max(.4, d / LL), 1);
  }

  const BC0 = H.body.c, bl = (x, y, z) => new THREE.Vector3(x - BC0[0], y - BC0[1], z - BC0[2]);
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const hand = new THREE.Group(), fore = new THREE.Group(); b.body.add(hand, fore); // giữ chỗ cho đồ cầm; chân trước nay là một phần lưới thân
    paws[k] = { fore, hand, S: bl(s * .21, .15, .58), SM: bl(s * .19, .2, .62), SC: bl(s * .17, .17, .6), R: bl(s * .23, .07, .66), M: bl(s * .17, .19, .73), C: bl(s * .1, .14, .71), Cu: bl(s * .19, .09, .63) };
  }
  // đồ cầm tay: gắn ở giữa hai bàn tay
  const hold = new THREE.Group(); inner.add(hold);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x3b2a1a, transparent: true, opacity: .25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01; shadow.scale.set(.75, .95, 1); root.add(shadow);
  const BC = H.body.c, base = .085;
  const v = new THREE.Vector3();
  return {
    root, head, bones: b, hold, base, pouches,
    // o: x y z h scale stand look[] cheekL cheekR eye wink sleep happy pawL pawR cross walk ph curl puff mouth teeth chew
    animate(t, o = {}) {
      const w = o.walk || 0, ph = o.ph ?? t * 14, stand = o.stand || 0, curl = o.curl || 0, cross = o.cross || 0, puff = o.puff || 0;
      root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.set(0, o.h || 0, 0); root.scale.setScalar(base * (o.scale ?? 1));
      const hop = Math.abs(Math.sin(ph)) * w * .08;
      // đứng hai chân: xoay inner quanh điểm đáy sau
      inner.position.set(0, hop, 0); inner.rotation.set(-stand * .8, 0, Math.sin(ph) * w * .06);
      inner.position.z = -.35 * stand; inner.position.y += stand * .05;
      const breathe = Math.sin(t * 3.2) * .02 * (1 - w);
      const sy = 1 - .12 * curl + breathe + puff * .06, sx = 1 / Math.sqrt(sy) * (1 + puff * .08 + curl * .06);
      b.body.scale.set(sx, sy, sx); b.body.position.set(BC[0], BC[1] - .62 * (1 - sy), BC[2]);
      head.scale.set(1 / sx, 1 / sy, 1 / sx);
      const lk = o.look || [0, 0, 0];
      head.rotation.set(lk[1] + stand * .7 + curl * .45 + Math.sin(ph * 2) * .04 * w, lk[0] + Math.sin(t * .7) * .04, lk[2] + Math.sin(t * .9) * .02);
      head.position.set(H.head.c[0] - BC[0], H.head.c[1] - BC[1] - curl * .12, H.head.c[2] - BC[2] - curl * .05);
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const ch = clamp(.5 + (o['cheek' + k] ?? 0) * .7, 0, 1.25), cb = b['cheek' + k]; // má luôn phúng phính, nhét hạt thì phồng thêm
        cb.scale.set(1 + ch * 1.15, 1 + ch * .85, 1 + ch * .95); cb.position.set(s * H.cheek.bone[0] - HJ[0] + s * ch * .05, H.cheek.bone[1] - HJ[1] - ch * .06, H.cheek.bone[2] - HJ[2] - ch * .05);
        const tw = hash(Math.floor(t * 1.3) + (s + 1) * 9) > .85 ? Math.sin(t * 30) * .12 : 0;
        b['ear' + k].rotation.set(-(o.ear || 0) * .5 + puff * .3, 0, s * (tw + curl * .3 - puff * .2));
        // tay: giơ lên miệng (paw), khoanh tay (cross), đi
        const sw = Math.sin(ph + (k === 'L' ? 0 : Math.PI)) * w, raise = Math.max(o['paw' + k] ?? o.paw ?? 0, stand * .35 * (1 - cross));
        const P = paws[k], tg = v.copy(P.R).add(new THREE.Vector3(0, Math.max(0, sw) * .07, sw * .1));
        tg.lerp(P.Cu, curl).lerp(P.C, cross).lerp(P.M, raise);
        const Sh = P.S.clone().lerp(P.SC, cross).lerp(P.SM, raise);
        b['f' + k].rotation.set(sw * .7 - raise * .45 + cross * .2 - curl * .3, 0, -s * cross * .15);
        b['h' + k].rotation.set(-sw * .9 + stand * .8 - curl * .3, 0, 0);
      }
      b.tail.rotation.set(Math.sin(t * 6) * .2 * w, 0, 0);
      // mắt
      const blinkP = (t + (o.blinkOff || 0)) % 3.7, blink = blinkP < .12 ? .08 : 1;
      let open = clamp((o.eye ?? 1) * blink, 0, 1.35);
      const sleep = !!o.sleep, happy = !!o.happy;
      eyes.forEach((e, i) => {
        const wink = (i === 1 && o.wink) ? o.wink : 0, op = open * (1 - wink);
        const closedArc = (happy || wink > .5) && op < .5, closedLine = !closedArc && op < .15;
        e.visible = !closedArc && !closedLine && !sleep; e.scale.set(1 + puff * .15, Math.max(op, .15) * (1 + puff * .2), 1);
        arcs[i].visible = closedArc && !sleep; lines[i].visible = sleep || closedLine;
      });
      mouthO.visible = !!o.mouth; mouthO.scale.set(1, 1.25 * (o.mouth || 0), .45); teeth.visible = !!(o.teeth || o.mouth); mouthW.visible = (o.mouth || 0) < .25;
      nose.position.y = F.noseY - HJ[1] + Math.sin(t * 22) * .006 * (o.chew ?? 1);
      uFur.value = 1 + puff * 1.4;
      pouches.forEach((p, i) => { p.visible = !!o.xray; if (o.xray) p.children[0].material.opacity = .45 * o.xray; });
      // đồ cầm: đặt ở trước ngực, nâng lên theo tay
      const pr = Math.max(o.pawL ?? o.paw ?? 0, o.pawR ?? o.paw ?? 0);
      hold.position.set(0, lerp(.16, .26, pr), lerp(.8, .84, pr)); hold.rotation.set(0, 0, 0);
      shadow.position.z = -stand * .2; shadow.scale.set(.8, lerp(.98, .6, stand), 1);
      root.updateMatrixWorld(true);
    },
    worldOf(boneName, out = new THREE.Vector3()) { return b[boneName].getWorldPosition(out); },
    setVisible(vv) { root.visible = vv; }
  };
}
