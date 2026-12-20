import { THREE, lerp, clamp, sstep, hash, soft, canvasTex } from './common.js';
import { VARIANTS, bonesFor } from './rig.js';

const MESH = { kitten: await (await fetch('build/cat_kitten.json')).json(), mama: await (await fetch('build/cat_mama.json')).json() };
const QS = new URLSearchParams(location.search), SHELLS = +(QS.get('shells') ?? 10), FUR_LEN = .07, DENSITY = 38;
const ss = sstep;

// bảng màu: main = màu nền, dark = màu vằn/mảng tối, white = màu trắng
export const ORANGE = { main: 0xF6A94F, dark: 0xD9812B, white: 0xFFF6EA };
export const CALICO = { main: 0xE9B27B, dark: 0x6A4A38, white: 0xFFF9F1 };
export const GREY = { main: 0xB4BCC6, dark: 0x7B8590, white: 0xF4F5F7 };
const PINK = new THREE.Color(0xF7A8B8);
const vn = (x, y, z) => { // value noise 3D mượt
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = a => a * a * (3 - 2 * a);
  const h = (a, b, c) => hash(a * 1.7 + b * 19.3 + c * 7.1);
  const l = (a, b, t) => a + (b - a) * t; const ux = u(fx), uy = u(fy), uz = u(fz);
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), ux), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), ux), uy), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), ux), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), ux), uy), uz);
};

// ---------- màu từng đỉnh (tính 1 lần ở tư thế gốc) ----------
const geoCache = new Map();
function geometryFor(name, P) {
  const key = name + P.main; if (geoCache.has(key)) return geoCache.get(key);
  const M = MESH[name], S = VARIANTS[name], NV = M.pos.length / 3;
  const A = new THREE.Color(P.main), B = new THREE.Color(P.dark), W = new THREE.Color(P.white), c = new THREE.Color(), col = new Float32Array(NV * 3), fl = new Float32Array(NV);
  const hc = S.head.c, hr = S.head.r;
  for (let i = 0; i < NV; i++) {
    const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], ny = M.nor[i * 3 + 1], nz = M.nor[i * 3 + 2], ax = Math.abs(x);
    const dh = Math.hypot(x / hr[0], (y - hc[1]) / hr[1], (z - hc[2]) / hr[2]), hm = ss(1.12, .92, dh);
    const spk = hash(Math.floor(x * 16) * 3.1 + Math.floor(y * 16) * 7.7 + Math.floor(z * 16) * 13.3) - .5;
    const earY = S.ear.b[1] - .05, ear = ss(earY, earY + .1, y) * ss(S.ear.b[0] - .25, S.ear.b[0] - .1, ax);
    const inner = ear * ss(.1, .55, nz) * ss(S.ear.t[1] - .05, S.ear.t[1] - .25, y);
    const fz = S.face.eyeZ, blushC = [S.face.eyeX + .2, S.face.eyeY - .1, fz - .14];
    const blush = ss(.26, .1, Math.hypot(ax - blushC[0], y - blushC[1], z - blushC[2]));
    if (name === 'kitten') {
      const muzzle = ss(.78, .9, z) * ss(1.0, .86, y) * ss(.5, .3, ax), belly = ss(-.2, -.55, ny) * (1 - hm);
      const bib = ss(.45, .6, z) * ss(.8, .6, y) * (1 - hm) * ss(.5, .3, ax), socks = ss(.34, .24, y), tip = ss(-.8, -.9, z);
      let stripe = ss(.82, .93, Math.cos(x * 12)) * hm * ss(1.38, 1.5, y) * ss(0, .4, z) + ss(.7, .9, Math.sin(z * 9)) * (1 - hm) * ss(.3, .7, ny) * ss(.7, .9, y);
      c.copy(A).lerp(B, clamp(stripe * .8 + spk * .12)).lerp(W, clamp(Math.max(muzzle, belly, bib, socks, tip)));
      c.lerp(B, ear * ss(1.8, 1.95, y) * .4);
    } else { // mama tam thể: nền trắng, mảng kem + nâu đậm
      const n1 = vn(x * 1.3 + .3, y * 1.3, z * 1.3), n2 = vn(x * 1.7 + 9, y * 1.7 + 3, z * 1.7 + 5);
      const cream = ss(.52, .6, n1) + ss(0, -.3, x) * hm * ss(.95, 1.25, y) * .9 + ss(.5, .35, ax) * ear * ss(-.1, -.3, x) * .8;
      const dark = ss(.62, .7, n2) * (1 - hm * .5) + ss(0, .3, x) * hm * ss(1.35, 1.55, y) * ss(.4, .8, z) * .0 + ss(.3, .45, x) * ear * .8;
      const tailZ = ss(-.95, -1.1, z);
      c.copy(W).lerp(A, clamp(cream)).lerp(B, clamp(dark)).lerp(A, tailZ * .9).lerp(B, tailZ * ss(.6, .85, Math.sin(z * 11)) * .8);
    }
    c.lerp(PINK, clamp(inner * 1.2)).lerp(PINK, blush * (name === 'kitten' ? .75 : .4));
    c.multiplyScalar(lerp(.78, 1, ss(-.8, .35, ny)) * (1 + spk * .04));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    const eyeD = Math.hypot(ax - S.face.eyeX, y - S.face.eyeY, z - S.face.eyeZ), nose = Math.hypot(ax, y - S.face.eyeY + .22, z - S.face.eyeZ);
    fl[i] = clamp(1 - .7 * inner - .45 * ss(S.face.eyeZ - .1, S.face.eyeZ + .08, z) * hm, .2, 1.2) * (1 - .9 * ss(.3, .14, eyeD) * hm) * (1 - .8 * ss(.2, .08, nose) * hm);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.nor, 3));
  g.setAttribute('restPos', new THREE.Float32BufferAttribute(M.pos, 3)); g.setAttribute('restN', new THREE.Float32BufferAttribute(M.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('furLen', new THREE.BufferAttribute(fl, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(M.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(M.sw, 4));
  g.setIndex(M.idx); geoCache.set(key, g); return g;
}

// ---------- lông tơ mềm: vài lớp mỏng quanh thân (viền xù như đồ chơi bông) ----------
function furMaterial(k) {
  const m = QS.get('std') ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .95, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xFFEBD0), sheenRoughness: .55, side: QS.get('ds') ? THREE.DoubleSide : THREE.FrontSide });
  m.customProgramCacheKey = () => 'fur-shell';
  if (SHELLS === 0) return m;
  m.onBeforeCompile = sh => {
    sh.uniforms.uShell = { value: k }; sh.uniforms.uLen = { value: FUR_LEN };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 restPos; attribute vec3 restN; attribute float furLen;\nvarying vec3 vRest; varying vec3 vRestN;\nuniform float uShell; uniform float uLen;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvRest = restPos; vRestN = restN;\ntransformed += normalize(objectNormal) * (uShell * uLen * furLen) + vec3(0.0, -1.0, 0.0) * (uShell * uShell * uLen * 0.25 * furLen);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRest; varying vec3 vRestN; uniform float uShell;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float shade = 0.93;
if (uShell > 0.0) {
  vec3 an = abs(vRestN); vec2 uv = (an.x > an.y && an.x > an.z) ? vRest.yz : (an.y > an.z ? vRest.xz : vRest.xy);
  uv *= ${DENSITY}.0; vec2 cell = floor(uv); vec2 f = fract(uv) - .5;
  float hh = h12(cell); vec2 jit = vec2(h12(cell + 7.1), h12(cell + 13.7)) - .5;
  float r = length(f - jit * .5); float lenf = mix(.5, 1.0, hh);
  float rad = mix(.5, .16, clamp(uShell / lenf, 0., 1.));
  ${QS.get('nodisc') ? '' : 'if (uShell > lenf || r > rad) discard;'}
  shade = mix(.9, 1.06, uShell / lenf);
}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= shade;');
  };
  return m;
}
const shellMats = Array.from({ length: SHELLS + 1 }, (_, i) => furMaterial(i / SHELLS));

// ---------- râu thật: ống thon nhỏ dần ----------
function taperTube(pts, r0, r1, seg = 12, rad = 5) {
  const curve = new THREE.CatmullRomCurve3(pts), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPoint(u), tg = curve.getTangent(u), up = Math.abs(tg.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const a = new THREE.Vector3().crossVectors(tg, up).normalize(), b = new THREE.Vector3().crossVectors(tg, a), r = lerp(r0, r1, u);
    for (let j = 0; j < rad; j++) { const th = j / rad * 6.2832, cs = Math.cos(th), sn = Math.sin(th); pos.push(p.x + (a.x * cs + b.x * sn) * r, p.y + (a.y * cs + b.y * sn) * r, p.z + (a.z * cs + b.z * sn) * r); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, b, a + rad, b, b + rad, a + rad); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: .4, emissive: 0x555555 });
const darkMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1411, roughness: .25, clearcoat: 1 });
const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const redMat = soft(0xE5484D, .55);

const BASE = { kitten: 1.5, mama: 1.9 };
export function makeCat(name, P) {
  const S = VARIANTS[name], BONES = bonesFor(name), root = new THREE.Group(), geo = geometryFor(name, P), b = {};
  BONES.forEach(d => { const o = new THREE.Bone(); o.name = d.n; b[d.n] = o; const pj = d.p ? BONES.find(x => x.n === d.p).j : [0, 0, 0]; o.position.set(d.j[0] - pj[0], d.j[1] - pj[1], d.j[2] - pj[2]); (d.p ? b[d.p] : root).add(o); });
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONES.map(d => b[d.n]));
  for (let i = 0; i <= SHELLS; i++) { const m = new THREE.SkinnedMesh(geo, shellMats[i]); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.bind(skeleton, new THREE.Matrix4()); root.add(m); }
  const head = b.head, HJ = S.head.c, L = (x, y, z) => [x - HJ[0], y - HJ[1], z - HJ[2]], F = S.face;
  // mặt: mắt, mũi, miệng, râu (gắn vào xương đầu)
  const eyes = [], eyeOpen = name === 'kitten' ? 1 : .42;
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(...L(s * F.eyeX, F.eyeY, F.eyeZ)); eye.rotation.y = s * .38;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), darkMat); ball.scale.set(name === 'kitten' ? .108 : .1, name === 'kitten' ? .14 : .1, .05); eye.add(ball); eye.userData.ball = ball;
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(name === 'kitten' ? .04 : .02, 12, 10), hlMat); h1.position.set(.025 * -s * -1 * .8, name === 'kitten' ? .05 : .015, .045); eye.add(h1); eye.userData.h1 = h1;
    const h3 = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), hlMat); h3.position.set(.045 * s, .0, .045); h3.visible = false; eye.add(h3); eye.userData.h3 = h3;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.08, .02, 8, 20, Math.PI), darkMat); arc.position.set(0, -.05, .035); arc.visible = false; eye.add(arc); eye.userData.arc = arc;
    if (name === 'kitten') { const h2 = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), hlMat); h2.position.set(-.032, -.045, .045); eye.add(h2); eye.userData.h2 = h2; }
    else for (let k = 0; k < 3; k++) { const ls = new THREE.Mesh(new THREE.CylinderGeometry(.006, .003, .13, 5), darkMat); ls.position.set(s * (.1 + k * .02), .03 + k * .02, 0); ls.rotation.z = s * (-1.0 - k * .35) + Math.PI * 0; eye.add(ls); }
    head.add(eye); eyes.push(eye);
    const nW = name === 'kitten' ? 2 : 3;
    for (let k = 0; k < nW; k++) {
      const p0 = new THREE.Vector3(...L(s * (F.eyeX + .17), F.noseY + .0 - k * .02, F.eyeZ - .1)), dy = (k - (nW - 1) / 2) * .1, Ln = (name === 'kitten' ? .55 : .8) - k * .04;
      const g = taperTube([p0.clone(), p0.clone().add(new THREE.Vector3(s * .22 * Ln, dy * .5 + .02, .05)), p0.clone().add(new THREE.Vector3(s * .5 * Ln, dy * .9 - .03, .08 + dy * .2)), p0.clone().add(new THREE.Vector3(s * .78 * Ln, dy * 1.3 - .12, .1 + dy * .4))], .009, .0015);
      head.add(new THREE.Mesh(g, whiskerMat));
    }
  }
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xFF7F9A, transparent: true, opacity: .2, depthWrite: false }), cheeks = [];
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(.085, 20), cheekMat); c.scale.set(1.3, .8, 1); c.position.set(...L(s * (F.eyeX + .1), F.eyeY - .17, F.eyeZ - .02)); c.rotation.y = s * .55; head.add(c); cheeks.push(c); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), soft(name === 'kitten' ? 0xF08AA0 : 0xD96A82, .3)); nose.scale.set(1.2, .8, .8); nose.position.set(...L(0, F.noseY, F.noseZ)); head.add(nose);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.05, .009, 8, 16, Math.PI), soft(0x6b3b2a, .6)); m.position.set(...L(s * .05, F.noseY - .07, F.noseZ - .015)); m.rotation.z = Math.PI; head.add(m); }
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), soft(0x7a2e3a, .5)); mouthO.scale.set(1, 1.1, .5); mouthO.position.set(...L(0, F.noseY - .14, F.noseZ - .03)); head.add(mouthO);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), soft(0xF27F96, .5)); tongue.scale.set(1, .6, .6); tongue.position.set(...L(0, F.noseY - .18, F.noseZ - .02)); head.add(tongue);
  if (name === 'mama') { // nơ đỏ ở cổ
    const bow = new THREE.Group(); bow.position.set(...L(0, S.head.c[1] - .58, S.head.c[2] + .3));
    for (const s of [-1, 1]) { const lp = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 20), redMat); lp.rotation.z = s * Math.PI / 2; lp.position.x = s * .15; bow.add(lp); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), redMat); bow.add(kn); head.add(bow);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x3b2a1a, transparent: true, opacity: .2 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; root.add(shadow);
  const bodyC = S.body.c, bodyRy = S.body.r[1], base = BASE[name];

  return {
    root, group: root, head, bones: b, base,
    animate(t, o = {}) {
      const sit = o.sit || 0, lie = o.lie || 0, w = o.w || 0, ph = o.ph || 0, crouch = o.crouch || 0, paw = o.paw || 0, puff = o.puff || 0;
      const sl = sit * (1 - lie), lk = o.look || [0, 0, 0], bob = o.bob || 0, sway = Math.sin(ph) * w, stride = Math.abs(Math.sin(ph)) * w;
      root.position.set(o.x || 0, (o.y || 0) + bob, o.z || 0); root.rotation.order = 'YXZ'; root.rotation.set(o.pitch || 0, o.h || 0, o.roll || 0); root.scale.setScalar(base * (o.scale ?? 1));
      // thân tròn: co dãn mềm như bánh mochi
      const sy = clamp(1 - .1 * sl - .3 * lie - .12 * crouch + .03 * Math.sin(t * 2.6) * (1 - w) - stride * .04 + (o.breathe || 0) * .07 * Math.sin(t * 8), .55, 1.2), sxz = 1 / Math.sqrt(sy) * (1 + puff * .08);
      b.body.position.set(bodyC[0], bodyC[1] - bodyRy * (1 - sy) + stride * .06, bodyC[2] - .1 * sl);
      b.body.scale.set(sxz, sy, sxz * (1 + .08 * lie)); b.body.rotation.set(crouch * .2 - .05 * sl, (o.wiggle || 0) * .22 * Math.sin(t * 15), sway * .08);
      head.scale.set(1 / sxz, 1 / sy, 1 / sxz);
      head.rotation.set(lk[1] * .85 + lie * .3 + crouch * .1 + Math.sin(ph * 2) * .05 * w, lk[0] * .95 + Math.sin(t * .6) * .05, lk[2] * .9 + (o.tilt || 0) + Math.sin(t * .9) * .03 - sway * .12);
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const tw = hash(Math.floor(t * 1.7) + (s + 1) * 9) > .86 ? Math.sin(t * 40) * .1 : 0, ea = o.ear || 0;
        const ea2 = ea + (k === 'L' ? (o.earA || 0) : -(o.earA || 0) * .3), swv = (o.earY || 0) * Math.sin(t * 2.2 + s);
        b['ear' + k].rotation.set(-ea2 * .8 + Math.sin(ph * 2) * .05 * w, s * swv * .6, -s * (ea2 * .6 + tw + Math.sin(ph * 2 + 1) * .05 * w));
        const ph1 = k === 'L' ? 0 : Math.PI, sf = Math.sin(ph + ph1) * w, sh = Math.sin(ph + Math.PI - ph1) * w;
        const raise = (k === 'R') ? paw : 0;
        b['f' + k].rotation.set(sf * .7 - .5 * lie - raise * 1.6 + Math.sin(t * 11) * .35 * (o.wave || 0) * raise, 0, -s * raise * (.9 + .2 * Math.sin(t * 8) * (o.lick || 0)));
        b['h' + k].rotation.set(sh * .7 - .75 * sl - .4 * lie + (o.wiggle || 0) * .25 * Math.sin(t * 15 + ph1), 0, 0);
      }
      const sp = o.wag ?? 2.2, amp = o.tailAmp ?? .5, up = o.tailUp ?? .5, kc = clamp(sit + lie);
      for (let i = 0; i < 2; i++) { const sw = Math.sin(t * sp - i * .8) * amp * .5; b['t' + i].rotation.set(up * .35 + kc * .1 + (o.tailCurl || 0) * (i ? .9 : .3), sw * (1 - kc * .5) + kc * .45, 0); b['t' + i].scale.setScalar(1 + puff * .35); }
      const blink = (t % 3.3) < .11 && !((o.shine || 0) > .4 || (o.pupil || 0) > .4) ? .1 : 1, open = clamp((o.eye ?? 1) * blink * eyeOpen, .06, 1.2);
      const pu = o.pupil || 0, sh = o.shine || 0, sq = o.squint || 0;
      eyes.forEach((e, i) => {
        const cls = Math.max(sq, i ? (o.winkL || 0) : (o.winkR || 0)), ud = e.userData, k = clamp(open * (i ? (o.eyeL ?? 1) : (o.eyeR ?? 1)), .06, 1.2);
        e.scale.set(1 + pu * .14, cls > .5 ? 1 : k * (1 + pu * .14), 1);
        ud.ball.visible = ud.h1.visible = cls <= .5; if (ud.h2) ud.h2.visible = cls <= .5; ud.arc.visible = cls > .5;
        ud.h1.scale.setScalar(1 + pu * .12 + sh * .12 + sh * .06 * Math.sin(t * 9 + i)); if (ud.h2) ud.h2.scale.setScalar(1 + sh * .3);
        ud.h3.visible = cls <= .5 && (sh > .2 || pu > .2); ud.h3.scale.setScalar(1 + sh);
      });
      cheekMat.opacity = .16 + .42 * (o.blush || 0);
      mouthO.visible = tongue.visible = !!(o.mouth || o.tongue); tongue.position.set(...L(0, F.noseY - .18 - (o.tongue || 0) * .1, F.noseZ - .02 + (o.tongue || 0) * .06)); tongue.scale.set(1, .6 + (o.tongue || 0) * .5, .6);
      shadow.scale.set(lerp(1.0, 1.15, lie), lerp(1.0, 1.1, lie), 1); shadow.scale.multiplyScalar(name === 'mama' ? 1.15 : 1);
    }
  };
}
