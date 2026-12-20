// Bé Cam kể chuyện đời mình (góc nhìn ngây ngô). renderAt(t) là hàm thuần theo thời gian.
import { THREE, lerp, clamp, ease, sstep, hash, V, soft, canvasTex } from './common.js';
import { makeCat, ORANGE, CALICO } from './cat.js';
import { buildWorld } from './world.js';
import { buildLocations } from './locations.js';
import { Reflector } from './node_modules/three/examples/jsm/objects/Reflector.js';

await Promise.all([document.fonts.load('800 80px "Baloo 2"'), document.fonts.load('700 40px "Be Vietnam Pro"')]);
const TL = await (await fetch('build/timeline.json')).json();
const W = innerWidth, H = innerHeight;
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xDDE8D6); scene.fog = new THREE.Fog(0xE6E4CF, 26, 60);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 100);

const key = new THREE.DirectionalLight(0xFFE1B8, 3.0); key.position.set(-5, 10, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
key.shadow.bias = -.0004; key.shadow.normalBias = .05; key.shadow.radius = 6; scene.add(key);
const hemi = new THREE.HemisphereLight(0xFFF3E0, 0xC9A57A, 1.1); scene.add(hemi);
const fill = new THREE.DirectionalLight(0xBFD8FF, .7); fill.position.set(6, 4, 4); scene.add(fill);

const world = buildWorld(scene);
const locs = buildLocations(scene);
world.carrier.visible = false;
const LOC = { hook: 'room', mama: 'room', milk: 'room', tail: 'room', yarn: 'room', box: 'room', street: 'street', vet: 'vet', poke: 'vet', pate: 'room', mirror: 'room', grown: 'room', outro: 'room' };
const TBL = 1.31, NY = .3;
const { nest } = world, yarn = world.toys.userData.yarn;
const K = makeCat('kitten', ORANGE); scene.add(K.root);
const mama = makeCat('mama', CALICO); scene.add(mama.root);
// quy ước cảnh này: scale 1 ≈ mèo cao khoảng 1 đơn vị
for (const c of [K, mama]) { const a = c.animate; c.animate = (t, o = {}) => a(t, { ...o, scale: (o.scale ?? 1) * .4 }); }

// ---------- chữ hoạt hình (Baloo 2) ----------
function word(text, fill = '#fff', stroke = '#3b2a1a', sc = 1, w = 640, h = 220, fs = 150) {
  const t = canvasTex(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${fs}px "Baloo 2"`; g.lineJoin = 'round'; g.lineWidth = fs * .16; g.strokeStyle = stroke; g.strokeText(text, w / 2, h / 2 + fs * .06); g.fillStyle = fill; g.fillText(text, w / 2, h / 2 + fs * .06); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(sc * w / h, sc, 1); s.renderOrder = 20; s.userData.sc = sc * w / h; s.userData.h = sc; scene.add(s); return s;
}
const setW = (s, x, y, z, k = 1, rot = 0) => { s.visible = k > .01; s.position.set(x, y, z); s.scale.set(s.userData.sc * k, s.userData.h * k, 1); s.material.rotation = rot; s.material.opacity = clamp(k * 1.5); };
const zs = [0, 1, 2].map(() => word('Z', '#fff', '#4b5d9a', .8, 220, 220, 170));
const qs = [0, 1, 2].map(() => word('?', '#fff', '#3b2a1a', 1, 220, 220, 180));
const hearts = Array.from({ length: 8 }, () => word('♥', '#FF6F91', '#B2304F', .7, 220, 220, 170));
const stars = Array.from({ length: 5 }, () => word('★', '#FFE066', '#B8860B', .5, 220, 220, 170));
const W_CACH = word('CẠCH!', '#FFE066', '#3b2a1a', 1.1), W_TACH = word('TÁCH!', '#fff', '#E5484D', 1.0);
const W_BIN = word('BIN BIN!', '#FFE066', '#3b2a1a', .9, 800), W_VU = word('VÙ VÙ~', '#E6F6FF', '#3b6a9a', .9, 800);
const W_8 = word('8 tuần', '#fff', '#2b6a58', .3, 600), W_MUI = word('mũi đầu', '#fff', '#2b6a58', .3, 600), W_NHAC = word('nhắc lại', '#fff', '#2b6a58', .3, 600);
const W_PATE = word('PATE!', '#FFB347', '#6b3a12', .8);

// ---------- đạo cụ ----------
function makeHand(skinCol, sleeveCol = 0xFFFFFF, cuffCol = 0x5BBFA7) {
  const hand = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: skinCol, roughness: .35, clearcoat: .5 }), coat = soft(sleeveCol, .85), cuff = soft(cuffCol, .6);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin); palm.scale.set(.46, .28, .52); hand.add(palm);
  for (let i = 0; i < 4; i++) { const L = [.9, 1.05, 1, .8][i]; const x = -.3 + i * .2;
    const f1 = new THREE.Mesh(new THREE.CapsuleGeometry(.078, .26 * L, 6, 12), skin); f1.rotation.x = Math.PI / 2 - .12; f1.position.set(x, -.06, .55 + .1 * L); hand.add(f1);
    const f2 = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .2 * L, 6, 12), skin); f2.rotation.x = Math.PI / 2 + .55; f2.position.set(x, -.2, .88 + .12 * L); hand.add(f2); }
  const tb = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 6, 12), skin); tb.rotation.set(.2, 0, -1.05); tb.position.set(.5, .06, .22); hand.add(tb);
  const cf = new THREE.Mesh(new THREE.CylinderGeometry(.33, .37, .3, 24), cuff); cf.rotation.x = Math.PI / 2; cf.position.z = -.55; hand.add(cf);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.5, .6, 4, 24), coat); arm.rotation.x = Math.PI / 2; arm.position.z = -2.6; hand.add(arm);
  hand.traverse(o => o.castShadow = true); scene.add(hand); return hand;
}
const glove = makeHand(0x8FD3EE), sen = makeHand(0xF2C6A2, 0xF6B7C8, 0xF6B7C8);

const syringe = new THREE.Group(); {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xEAF7FF, transparent: true, opacity: .32, roughness: .06, clearcoat: 1, side: THREE.DoubleSide });
  const R = (g, m, z) => { const o = new THREE.Mesh(g, m); o.rotation.x = Math.PI / 2; o.position.z = z; syringe.add(o); return o; };
  R(new THREE.CylinderGeometry(.2, .2, 1.3, 32, 1, true), glass, 0);
  R(new THREE.CylinderGeometry(.165, .165, .9, 28), new THREE.MeshStandardMaterial({ color: 0xFFA23A, emissive: 0xFF8A00, emissiveIntensity: .5, roughness: .25 }), .12);
  R(new THREE.CylinderGeometry(.21, .21, .06, 28), soft(0xF4F6F8, .35), .65); R(new THREE.ConeGeometry(.2, .22, 28), glass, .76).rotation.x = -Math.PI / 2;
  R(new THREE.CylinderGeometry(.07, .1, .16, 16), soft(0x4C9AD9, .35), .92).rotation.x = -Math.PI / 2;
  R(new THREE.CylinderGeometry(.012, .028, .6, 12), new THREE.MeshStandardMaterial({ color: 0xE6E9EC, metalness: .9, roughness: .18 }), 1.3).rotation.x = -Math.PI / 2;
  R(new THREE.CylinderGeometry(.17, .17, .12, 24), soft(0x2c2c34, .8), -.55);
  for (const rz of [0, Math.PI / 2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.28, .03, .9), soft(0xF2F4F6, .45)); f.rotation.z = rz; f.position.z = -.95; syringe.add(f); }
  R(new THREE.CylinderGeometry(.26, .26, .07, 28), soft(0x4C9AD9, .35), -1.42);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(.8, .1, .08), soft(0xF4F6F8, .4)); fl.position.z = -.62; syringe.add(fl);
  const glint = word('✦', '#fff', '#9fd8ff', .5, 220, 220, 170); glint.renderOrder = 15; syringe.userData.glint = glint;
  scene.add(syringe);
}

// lồng vận chuyển: cửa lưới có bản lề bên trái
const carrier = new THREE.Group(); const door = new THREE.Group(); {
  const mk = (geo, mat, x, y, z, p = carrier) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const shell = soft(0x9CCBE8, .5), inside = new THREE.MeshStandardMaterial({ color: 0x7FB3D6, roughness: .6, side: THREE.BackSide });
  mk(new THREE.BoxGeometry(2.0, .1, 1.3), shell, 0, .05, 0); mk(new THREE.BoxGeometry(2.0, .1, 1.3), shell, 0, 1.25, 0);
  mk(new THREE.BoxGeometry(.1, 1.2, 1.3), shell, -.95, .65, 0); mk(new THREE.BoxGeometry(.1, 1.2, 1.3), shell, .95, .65, 0); mk(new THREE.BoxGeometry(2.0, 1.2, .1), shell, 0, .65, -.6);
  for (let i = 0; i < 3; i++) mk(new THREE.BoxGeometry(.05, .5, .35), soft(0x35556e, .5), .99, .65, -.35 + i * .35);  // khe thoáng
  mk(new THREE.BoxGeometry(2.05, .1, 1.35), soft(0x6FA6CC, .5), 0, 1.33, 0);
  mk(new THREE.TorusGeometry(.35, .05, 8, 20, Math.PI), soft(0x35556e, .5), 0, 1.38, 0);
  mk(new THREE.BoxGeometry(1.8, .05, 1.1), soft(0xF6D9A8, 1), 0, .12, 0);   // khăn lót
  door.position.set(-.85, .65, .67); carrier.add(door);
  const dm = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: .6 });
  for (const [w, h, x, y] of [[1.7, .06, .85, .48], [1.7, .06, .85, -.48], [.06, 1.0, 0, 0], [.06, 1.0, 1.7, 0]]) mk(new THREE.BoxGeometry(w, h, .05), dm, x, y, 0, door);
  for (let i = 1; i < 11; i++) mk(new THREE.CylinderGeometry(.018, .018, .95, 6), soft(0xDDE6EE, .4), i * .155, 0, 0, door);
  mk(new THREE.BoxGeometry(.08, .3, .08), soft(0xE5484D, .4), 1.65, 0, .05, door);
  scene.add(carrier);
}
// xe hơi đồ chơi tròn trịa cho cảnh phố
const car = new THREE.Group(); {
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(.9, 2.2, 8, 16), soft(0xF26B5B, .35)); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, .9); b.position.y = 1.05; car.add(b);
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), soft(0xF26B5B, .35)); top.scale.set(1.2, .9, .85); top.position.y = 1.5; car.add(top);
  const win = new THREE.Mesh(new THREE.SphereGeometry(1.12, 24, 16, 0, Math.PI * 2, .35, .6), new THREE.MeshStandardMaterial({ color: 0xBFE7FF, roughness: .1, metalness: .2 })); win.scale.copy(top.scale); win.position.y = 1.5; car.add(win);
  for (const [x, z] of [[-1.2, .75], [1.2, .75], [-1.2, -.75], [1.2, -.75]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 20), soft(0x2b2f36, .8)); w.rotation.x = Math.PI / 2; w.position.set(x, .42, z); car.add(w); }
  for (const z of [-.45, .45]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0xFFF4C0 })); l.position.set(1.95, 1.0, z); car.add(l); }
  car.traverse(o => o.castShadow = true); scene.add(car);
}
// bát pate
const bowl = new THREE.Group(); {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.75, .5, .38, 32), soft(0xFFFFFF, .3)); b.position.y = .19; bowl.add(b);
  const r = new THREE.Mesh(new THREE.TorusGeometry(.72, .05, 8, 32), soft(0xF26B8F, .4)); r.rotation.x = Math.PI / 2; r.position.y = .38; bowl.add(r);
  const p = new THREE.Mesh(new THREE.SphereGeometry(.66, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), soft(0xC9865A, .9)); p.scale.y = .45; p.position.y = .34; bowl.add(p); bowl.userData.pate = p;
  const lbl = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#F26B8F'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 46px "Baloo 2"'; g.textAlign = 'center'; g.fillText('BÉ CAM', w / 2, 50); });
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(.66, .58, .16, 32, 1, true, -.6, 1.2), new THREE.MeshBasicMaterial({ map: lbl })); tag.position.y = .2; tag.rotation.y = Math.PI / 2; bowl.add(tag);
  bowl.traverse(o => o.castShadow = true); scene.add(bowl);
}
// gương đứng
const mirror = new THREE.Group(); {
  const refl = new Reflector(new THREE.PlaneGeometry(2.2, 3.0), { textureWidth: 512, textureHeight: 700, color: 0xDDE6EE }); refl.position.y = 1.75; mirror.add(refl);
  const fr = soft(0xE9B97A, .6);
  for (const [w, h, x, y] of [[2.5, .18, 0, 3.3], [2.5, .18, 0, .2], [.18, 3.2, -1.17, 1.75], [.18, 3.2, 1.17, 1.75]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), fr); m.position.set(x, y, 0); m.castShadow = true; mirror.add(m); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, .05), fr); back.position.set(0, 1.75, -.08); mirror.add(back);
  scene.add(mirror);
}
// khiên vàng "áo giáp vô hình"
const shieldMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uS: { value: 1 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xFFC94D) } },
  vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform float uS,uT; uniform vec3 uCol; varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float rim=pow(f,2.2); float hex=.5+.5*sin(vP.y*9.+uT*1.5)*sin(vP.x*9.)*sin(vP.z*9.); float a=(rim*.85+.07+hex*.06*rim)*uS; gl_FragColor=vec4(uCol*(1.+rim*.6),clamp(a,0.,.9)); }'
});
const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), shieldMat); scene.add(shield);
const sparks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFE27A })); scene.add(m); return m; });
const milk = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF6DA, transparent: true })); scene.add(m); return m; });

const optional = [world.box, K.root, mama.root, glove, sen, syringe, syringe.userData.glint, carrier, car, bowl, mirror, shield, nest, ...zs, ...qs, ...hearts, ...stars, ...sparks, ...milk,
  W_CACH, W_TACH, W_BIN, W_VU, W_8, W_MUI, W_NHAC, W_PATE];

// ---------- helpers ----------
const kpos = () => K.root.position;
const hop = (lt, t0, h, d) => (lt < t0 || lt > t0 + d) ? 0 : h * Math.sin(Math.PI * (lt - t0) / d);
const pulse = (lt, a, b, e = .3) => sstep(a, a + e, lt) * (1 - sstep(b - e, b, lt));
function trot(lt, a, b, t0, t1, hf) {
  const u = ease(clamp((lt - t0) / (t1 - t0))), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), dir = Math.atan2(dx, dz);
  const w = lt > t0 && lt < t1 ? clamp(Math.min(lt - t0, t1 - lt) / .2) : 0;
  return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), h: hf === undefined ? dir : lerp(dir, hf, sstep(t1, t1 + .4, lt)), w, ph: u * d * 3.4 };
}
function showZ(t, c, n = 3, s = 1) { zs.forEach((z, i) => { if (i >= n) return; const u = (t * .35 + i / 3) % 1; setW(z, c[0] + i * .25 * s + Math.sin(u * 6) * .1, c[1] + u * 1.2 * s, c[2], (.45 + u * .5) * s * Math.sin(Math.PI * u) * 1.6); }); }
function showHearts(t, c, n = 5, s = 1) { for (let i = 0; i < n; i++) { const h = hearts[i], u = (t * .4 + hash(i)) % 1; setW(h, c[0] + Math.sin(i * 2 + t) * .5 * s + (hash(i + 4) - .5) * s, c[1] + u * 1.6 * s, c[2], s * (.5 + .4 * Math.sin(u * 3.1)) * (1 - u) * 1.4); } }
function sparkle(t, c, r, n = 20, sz = 1) { for (let i = 0; i < n; i++) { const s = sparks[i]; s.visible = true; const a = hash(i) * 6.28 + t * (.4 + hash(i + 9) * .6), h = (t * .3 + hash(i + 3)) % 1; s.position.set(c[0] + Math.cos(a) * r * (.6 + hash(i + 5) * .5), c[1] + (h - .3) * r * 1.4, c[2] + Math.sin(a) * r * (.6 + hash(i + 5) * .5)); s.scale.setScalar((1 - Math.abs(h - .5) * 2) * sz + .2); } }
function dizzy(t, c, r = .5, k = 1) { stars.forEach((s, i) => { const a = t * 4 + i * 1.257; setW(s, c[0] + Math.cos(a) * r, c[1] + Math.sin(a * 2) * .06, c[2] + Math.sin(a) * r, k * .8); }); }
const setShield = (v, t, sc = 1, dy = 0) => { shield.visible = v > .01; shieldMat.uniforms.uS.value = v; shieldMat.uniforms.uT.value = t; const rp = K.root.position; shield.position.set(rp.x, rp.y + .95 * sc + dy, rp.z + .05); shield.scale.setScalar(1.25 * sc); };
function placeHand(h, x, y, z, ry, rx = 0, s = .9) { h.visible = true; h.scale.setScalar(s); h.position.set(x, y, z); h.rotation.set(rx, ry, 0); }
function placeSyringe(x, y, z, ry, rx = 0, s = 1) { syringe.visible = true; syringe.position.set(x, y, z); syringe.rotation.set(rx, ry, 0); syringe.scale.setScalar(s); }

let curBeat = null, curT = 0, CAM = null, LID = 0, BLUR = 0, FLASH = 0;
const normW = x => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const wt = (re, n = 0) => { const ws = curBeat.words.filter(w => re.test(normW(w.w))); return ws.length > n ? ws[n].s : 1e9; };
const on = (re, n = 0, d = .3) => sstep(wt(re, n), wt(re, n) + d, curT);
const cl = (re, n = 0, fb = 0) => { const v = wt(re, n); return v > 1e8 ? fb : v - curBeat.s0; };   // giây kể từ đầu cảnh
const cam = (p, l, fov = 38, shake = 0) => { CAM = { p, l, fov, shake }; };
const camLerp = (a, b, u, fov = 38, shake = 0) => cam(a[0].map((v, i) => lerp(v, b[0][i], u)), a[1].map((v, i) => lerp(v, b[1][i], u)), fov, shake);
const shots = {};
const shot = (id, fn) => { shots[id] = fn; };

// =============== CÁC CẢNH ===============
// 1. Chào! / sinh ra lúc đang ngủ
shot('hook', (lt, p, t) => {
  const cut = cl(/^sinh$/, 0, 2.2) - .15;
  if (lt < cut) {
    K.root.visible = true; const u = lt / cut;
    K.animate(t, { x: 0, z: 1.2, sit: 1, paw: pulse(lt, .1, cut, .2), wave: 1, mouth: ((lt * 5) % 1) < .55, look: [0, -.08, .18 * Math.sin(lt * 3)], wag: 5, tailAmp: .7, tailUp: .8, bob: hop(lt, 0, .25, .45) });
    camLerp([[0, 1.3, 8.5], [0, .75, 1.2]], [[0, .95, 5.0], [0, .72, 1.2]], ease(u), 36);
    showHearts(t, [1.0, 2.0, 1.5], 3, .8);
  } else {
    nest.visible = true; K.root.visible = true; const u = (lt - cut) / (5.6 - cut);
    K.animate(t, { x: 0, y: NY, z: 0, scale: .45, lie: 1, eye: .06, ear: .2, look: [0, .2, .2], wag: .6, tailAmp: .15, bob: Math.sin(t * 2) * .01 });
    camLerp([[1.6, 2.6, 4.2], [0, .45, 0]], [[1.0, 1.7, 2.9], [0, .45, 0]], ease(clamp(u)), 34);
    showZ(t, [.3, .9, 0], 3, .6 + on(/^ngủ$/, 0, .3) * .4);
  }
});
// 2. Mở mắt: mèo to đùng ba màu liếm tớ
shot('mama', (lt, p, t) => {
  nest.visible = true; K.root.visible = mama.root.visible = true;
  const cut = cl(/^liếm$/, 0, 3) - .1, lick = lt > cut;
  const lean = sstep(.6, 2.2, lt);
  mama.animate(t, { x: -.2, y: NY, z: -1.2, h: .25, sit: 1, look: [-.1, .25 + .35 * lean, .1 * Math.sin(lt * 1.2)], mouth: lick && ((lt * 4) % 1) < .5, eye: lick ? .5 : 1, wag: 1.2, tailAmp: .3 });
  if (!lick) {
    K.root.visible = false;
    LID = 1 - sstep(.05, 1.3, lt) + .35 * pulse(lt, 1.45, 1.75, .12); BLUR = 7 * (1 - sstep(.3, 1.8, lt));
    cam([.3, .42, 1.3], [-.2, 1.25 - lean * .15, -.8], 50, 0);
  } else {
    const lu = lt - cut, push = Math.sin(lu * 8) * .5 + .5;
    K.animate(t, { x: .3 + push * .08, y: NY, z: .55, scale: .45, lie: 1, roll: -push * .35, eye: .25, ear: .4 * push, look: [.4, 0, 0] });
    const q = on(/^mẹ$/, 0, .3); qs.forEach((s, i) => { if (i) return s.visible = false; setW(s, .4, 1.25 + Math.sin(t * 3) * .05, .6, q * .55); });
    if (q > .5) showHearts(t, [-.4, 1.6, .2], 3, .6);
    camLerp([[3.2, 1.5, 5.2], [-.1, .75, -.4]], [[2.7, 1.35, 4.5], [-.1, .75, -.4]], ease(clamp(lu / 3)), 36);
  }
});
// 3. Sữa ngon, uống xong lại ngủ
shot('milk', (lt, p, t) => {
  nest.visible = true; K.root.visible = mama.root.visible = true;
  mama.animate(t, { lie: 1, eye: .45, wag: 1, tailAmp: .2, look: [-.15, .05, -.05], y: NY, x: -1.1, z: -.4, h: .9 });
  const sl = on(/^ngủ$/, 0, .6), nurse = 1 - sl;
  K.animate(t, { x: .05, y: NY, z: .35, h: -1.9, scale: .45, lie: 1, eye: lerp(.6, .06, sl), look: [0, .15 * nurse * Math.sin(lt * 7), 0], bob: nurse * Math.abs(Math.sin(lt * 7)) * .015, tailAmp: .25, wag: 2 });
  for (let i = 0; i < 8; i++) { const u = (t * .3 + i / 8) % 1, mk = milk[i]; if (nurse < .2) continue; mk.visible = true; mk.position.set(-.1 + Math.sin(i * 3 + u * 6) * .25, .75 + u * 1.0, .45); mk.scale.setScalar(Math.sin(u * Math.PI) * 1.2); mk.material.opacity = Math.sin(u * Math.PI); }
  showHearts(t, [-.3, 1.4, .4], nurse > .5 ? 3 : 0, .55);
  if (sl > .1) showZ(t, [.4, 1.0, .4], 3, .55);
  const pull = on(/^đời$/, 0, 2.5);
  camLerp([[1.8, 1.4, 4.6], [-.4, .62, 0]], [[2.2, 2.6, 6.8], [-.5, .6, 0]], pull, 36);
});
// 4. Phát hiện cái đuôi, đuổi mãi không bắt được
shot('tail', (lt, p, t) => {
  K.root.visible = true;
  const s0 = cl(/^đuổi$/, 0, 2.4) - .6, fall = cl(/^được$/, 0, 4.2);
  const spin = sstep(s0 - .4, s0, lt) * (1 - sstep(fall - .1, fall + .2, lt)), ang = Math.max(0, lt - s0 + .4) * 6.5 * (lt < fall ? 1 : 0) + (lt >= fall ? (fall - s0 + .4) * 6.5 : 0);
  const fl = sstep(fall, fall + .35, lt), see = on(/^đuôi$/, 0, .2);
  K.animate(t, { x: 0, z: .6, scale: .65, h: ang + see * .4 * (1 - spin), sit: (1 - spin) * (1 - fl) * .8, lie: fl, roll: fl * 1.2, w: spin, ph: lt * 14, look: [lerp(see * 1.0, .9, spin), see * .3, 0], eye: lerp(1.1, .9, fl), pupil: 1.4, wag: 6 + spin * 4, tailAmp: .9, tailUp: .6, ear: fl * .4 });
  if (lt < s0 - .4) { camLerp([[1.2, .45, 3.6], [0, .4, .6]], [[1.0, .45, 3.1], [0, .4, .6]], lt / 3, 40); if (see > .1) { const q = qs[0]; setW(q, .35, 1.3, .6, see * .45, 0); } const ex = qs[1]; ex.visible = false; }
  else { cam([Math.sin(t * .4) * .4, .6, 3.8], [0, .4, .6], 40); }
  if (fl > .2) dizzy(t, [kpos().x + .1, .9, kpos().z], .45, fl);
});
// 5. Cuộn len nguy hiểm, vồ để bảo vệ cả nhà
shot('yarn', (lt, p, t) => {
  K.root.visible = true; world.toys.visible = true;
  const ya = cl(/^cuộn$/, 0, .3), pounce = cl(/^vồ$/, 0, 2.8), u = sstep(ya, ya + 1.4, lt);
  const yz = lerp(-2.6, .7, u) - sstep(pounce + .3, pounce + 1.3, lt) * 2.6;
  yarn.position.set(0, .45, yz); yarn.rotation.x = yz * 2.2; yarn.scale.setScalar(.75);
  const jump = hop(lt, pounce, .7, .6), land = sstep(pounce + .5, pounce + .7, lt);
  K.animate(t, { x: 0, z: lerp(2.0, 1.0, sstep(pounce, pounce + .55, lt)), h: Math.PI + land * Math.sin(lt * 2) * .3, scale: .75, crouch: lt < pounce ? .55 * sstep(ya, ya + .5, lt) : 0, bob: jump, w: jump > .05 ? 1 : 0, ph: lt * 8, lie: land * (1 - sstep(pounce + 1.6, pounce + 2.1, lt)), look: [lt < pounce ? Math.sin(t * 9) * .05 : .7 * land, .1, 0], puff: lt < pounce ? .5 : 0, wag: lt < pounce ? 9 : 3, tailAmp: .6, eye: 1.1 });
  if (lt < pounce - .1) camLerp([[1.6, .5, 5.6], [-.1, .4, .4]], [[1.3, .48, 5.0], [-.1, .4, .4]], u, 42);
  else cam([3.4, 1.2, 4.2], [0, .45, .7], 36, pulse(lt, pounce + .45, pounce + .8, .05) * .05);
  if (land > .5 && lt < pounce + 2) { const q = qs[0]; setW(q, .3, 1.25, kpos().z, .45); }
});
// 6. Hộp! chui vào... CẠCH!
shot('box', (lt, p, t) => {
  K.root.visible = carrier.visible = true;
  const hp = cl(/^hộp$/, 0, 1.6), love = cl(/^mê$/, 0, 3), into = cl(/^chui$/, 0, 3.6), clack = cl(/^cạch$/, 0, 4.4);
  const cs = .8; carrier.scale.setScalar(cs); carrier.rotation.set(0, -.3, 0);
  const drop = 1 - sstep(hp - .6, hp + .2, lt); carrier.position.set(.8, drop * 2.5, -.6);
  if (lt < hp + .4) placeHand(sen, .8, 1.6 + drop * 2.5, -.6 + .7, Math.PI, .2, .6);
  if (lt < clack - .05) {
    door.rotation.y = -2.9;
    const m = trot(lt, [-.1, 1.6], [.8, -.6], into, into + 1.1, Math.PI + .3); if (lt < into - .2) m.h = lerp(.5, -.2, sstep(hp - .3, hp + .3, lt));
    const inside = sstep(into + 1.0, into + 1.4, lt);
    K.animate(t, { ...m, scale: .5, y: inside * .1, sit: lt < into ? 1 : 0, look: [lt < hp ? 0 : .5, -.1, 0], eye: lt > love && lt < into ? 1.2 : 1, wag: lt > love ? 7 : 3, tailUp: .8, bob: m.w ? Math.abs(Math.sin(m.ph)) * .05 : 0 });
    if (lt > love - .1 && lt < into + .6) showHearts(t, [kpos().x, 1.2, kpos().z], 4, .6);
    if (lt < into) camLerp([[0, 1.1, 6.0], [.2, .5, .3]], [[-.2, 1.0, 5.2], [.2, .5, .3]], lt / into, 40);
    else cam([-.6, 1.0, 4.6], [.6, .45, -.4], 38);
  } else {
    // POV trong lồng nhìn ra cửa
    const cu = lt - clack; door.rotation.y = -2.9 * (1 - sstep(0, .18, cu)) + Math.sin(cu * 30) * .05 * Math.exp(-cu * 6);
    K.root.visible = false; carrier.position.set(.8, 0, -.6); carrier.rotation.set(0, 0, 0);
    cam([.8, .7 * cs, -.6 - .15 * cs], [.8, .65 * cs, 3], 62, Math.exp(-cu * 5) * .05);
    setW(W_CACH, .8, 1.25 * cs, -.6 + 1.6 * cs, ease(clamp(cu / .12)) * (1 + .1 * Math.sin(cu * 20) * Math.exp(-cu * 4)) * .32, -.1);
    sen.visible = true; placeHand(sen, .8 + .45, .9, 1.9 - sstep(0, .3, cu) * .3, Math.PI, .1, .6);
  }
});
// 7. Ra đường: xe kêu bin bin, gió vù vù, run như chiếc lá
shot('street', (lt, p, t) => {
  const xe = cl(/^xe$/, 0, 1.4), gio = cl(/^gió$/, 0, 2.6), run = cl(/^run$/, 0, 4);
  carrier.visible = true; door.rotation.y = 0; const cs = .75;
  carrier.scale.setScalar(cs);
  if (lt < gio - .1) {
    // POV nhìn ra qua lưới, phố trôi
    const walk = lt * 1.6;
    carrier.position.set(3 - walk, 2.0 + Math.abs(Math.sin(lt * 5)) * .08, 3.0); carrier.rotation.set(0, Math.PI, Math.sin(lt * 5) * .03);
    const cp = carrier.position; cam([cp.x, cp.y + .7 * cs, cp.z + .25 * cs], [cp.x - .5, cp.y - .3, cp.z - 6], 64, .01);
    car.visible = true; const cu = sstep(xe - .8, xe + 1.4, lt); car.position.set(lerp(-12, 10, cu), 0, -3.6); car.rotation.y = 0;
    setW(W_BIN, car.position.x + .4, 3.4, -3.6, on(/^bin$/, 0, .15) * (1 + .08 * Math.sin(t * 25)) * 1.0);
  } else {
    K.root.visible = true; const tr = sstep(run, run + .3, lt);
    carrier.position.set(.2, 2.2 + Math.abs(Math.sin(lt * 4)) * .08, 1.2); carrier.rotation.set(0, .25, Math.sin(lt * 3) * .05);
    placeHand(sen, .2 - .1, 2.2 + 1.3 * cs + .2, 1.2, Math.PI / 2, 1.2, .55);
    const cp = carrier.position;
    K.animate(t, { x: cp.x + .05, y: cp.y + .12 * cs, z: cp.z + .1, h: .25, scale: .36, sit: 1, crouch: .3 + tr * .3, ear: .5 + tr * .5, eye: 1.15, pupil: 1.6, puff: tr * .6, look: [Math.sin(t * 2) * .2, 0, 0], tailAmp: .1 });
    K.root.position.x += Math.sin(t * 60) * .012 * (.3 + tr);
    cam([.9, 2.7, 4.2], [.2, 2.55, 1.2], 34, .004);
    setW(W_VU, -1.3, 3.7 + Math.sin(t * 3) * .1, 1.6, on(/^vù$/, 0, .2) * .65, Math.sin(t * 2) * .1);
    stars.forEach(s => s.visible = false);
  }
});
// 8. Cô áo trắng tay xanh lè, nói "tám tuần", "mũi đầu", "nhắc lại"... chẳng hiểu gì
shot('vet', (lt, p, t) => {
  K.root.visible = true;
  const tay = cl(/^tay$/, 0, 1.6), lost = cl(/^chẳng$/, 0, 5.5);
  K.animate(t, { x: 0, y: TBL, z: -.3, scale: .8, sit: 1, h: .15, look: [lerp(.45, 0, sstep(lost - .5, lost, lt)) + Math.sin(t * 1.6) * .15, -.15, .25 * sstep(lost, lost + .4, lt)], eye: 1.1, ear: .3, wag: 1.5, tailAmp: .3 });
  const wave = on(/^tay$/, 0, .4); placeHand(glove, 2.2 - wave * .4, 2.6 + Math.sin(t * 7) * .12 * wave, .3, -Math.PI / 2 + .3, -.4, .8);
  const ws = [[W_8, /^tám$/, [-.55, 2.45]], [W_MUI, /^mũi$/, [.55, 2.7]], [W_NHAC, /^nhắc$/, [-.1, 2.95]]];
  const gone = sstep(lost - .1, lost + .3, lt);
  ws.forEach(([w, re, [x, y]], i) => { const k = on(re, 0, .25); const a = t * 1.3 + i * 2.1, r = .3 * gone; setW(w, x * (1 - gone) + Math.cos(a) * r, y + Math.sin(t * 2 + i) * .06 - gone * .4, .3, k * (1 - gone) * .9, Math.sin(t * 2 + i) * .08); });
  qs.forEach((q, i) => setW(q, -.45 + i * .45, 2.55 + Math.sin(t * 3 + i) * .08 + i % 2 * .2, .1, gone * .45));
  if (lt < tay - .15) camLerp([[0, 2.0, 5.0], [0, 1.95, -.3]], [[0, 1.85, 4.0], [0, 1.95, -.3]], lt / tay, 38);
  else cam([-2.2, 1.6, 4.4], [.4, 2.1, -.2], 40);
});
// 9. Que nhọn nhọn... TÁCH! Ủa? Xong rồi á?
shot('poke', (lt, p, t) => {
  K.root.visible = true;
  const que = cl(/^que$/, 0, 1.2), nham = cl(/^nhắm$/, 0, 2.6), tach = cl(/^tách$/, 0, 3.6), ua = cl(/^ủa$/, 0, 4.4), khoc = cl(/^khóc$/, 0, 6.5);
  const shut = sstep(nham - .1, nham + .1, lt) * (1 - sstep(ua - .15, ua, lt)), jump = hop(lt, tach, .45, .4);
  K.animate(t, { x: 0, y: TBL, z: -.3, scale: .8, sit: 1, h: .15, eye: shut ? .06 : lerp(1, 1.25, sstep(ua, ua + .2, lt)), crouch: shut * .5, puff: shut * .8, ear: shut * .7, bob: jump, look: [0, -.1 + shut * .2, lt > ua ? .25 * Math.sin(Math.min(lt - ua, 1.2) * 2.5) : 0], pupil: lt > ua ? 1.5 : 1, mouth: lt > khoc - .3 && lt < khoc + .6, wag: 1, tailAmp: .2 });
  const up = sstep(que - .3, que + .5, lt), gone = sstep(tach + .5, tach + 1.0, lt);
  if (lt < nham - .1) {
    // POV thấp nhìn lên kim
    placeSyringe(.3, 3.3 + (1 - up) * 1.5, .2, -Math.PI / 2 + .3, -1.1, .75); placeHand(glove, .5, 3.3 + (1 - up) * 1.5 + .2, .2 - 1.0, 0, -1.1, .65);
    const g = syringe.userData.glint; setW(g, .3, 3.3 + (1 - up) * 1.5 + .85, .6, pulse(lt, que + .4, que + 1.0, .15) * (1 + .3 * Math.sin(t * 20)) * .9);
    cam([.05, 1.55, 1.6], [.3, 3.1, .3], 55);
  } else {
    placeSyringe(-1.1 + gone * 1.5, 2.15 + gone * 2, -.5, Math.PI / 2 - .2, 0, .8); placeHand(glove, -2.1 + gone * 1.5, 2.15 + gone * 2, -.6, Math.PI / 2 - .2, 0, .8);
    const ce = sstep(ua - .2, ua + .3, lt);
    camLerp([[.45, 2.05, 2.6], [0, 1.85, -.3]], [[.9, 2.1, 3.8], [-.1, 1.95, -.3]], ce, 34, pulse(lt, tach, tach + .25, .05) * .04);
    setW(W_TACH, -.1, 2.6, -.1, pulse(lt, tach, tach + 1.0, .08) * .4, -.15);
    if (lt > ua) setW(qs[0], .55, 2.35 + Math.sin(t * 3) * .05, -.2, sstep(ua, ua + .2, lt) * .42);
  }
});
// 10. Về nhà được thưởng pate
shot('pate', (lt, p, t) => {
  K.root.visible = bowl.visible = true;
  const pa = cl(/^pate$/, 0, 1.5), tuan = cl(/^tuần$/, 0, 3.3), mien = cl(/^miễn$/, 0, 5.5);
  const pop = ease(clamp((lt - pa + .2) / .25)); bowl.position.set(-.1, 0, .95); bowl.scale.setScalar(.42 * (pop + .12 * Math.sin(clamp((lt - pa) * 8) * Math.PI)));
  const eat = sstep(pa + .3, pa + .7, lt) * (1 - pulse(lt, tuan - .3, mien, .25)), cheer = sstep(mien - .1, mien + .2, lt);
  K.animate(t, { x: 0, z: .3, scale: .7, sit: 1 - eat * .7, crouch: eat * .5, look: [0, eat * (.55 + .08 * Math.sin(lt * 14)) - cheer * .15, 0], mouth: cheer > .5 && ((lt * 5) % 1) < .6, paw: cheer, wave: 1, eye: eat ? .8 : 1.1, wag: 5, tailAmp: .8, tailUp: .9, bob: hop(lt, mien + .2, .3, .4) });
  setW(W_PATE, .1, 1.7 + Math.sin(t * 3) * .05, 1.7, pulse(lt, pa, pa + 1.3, .12) * .55, -.08);
  if (lt > pa) showHearts(t, [0, 1.3, .8], 3, .6);
  if (lt < tuan - .2) camLerp([[1.2, 1.3, 4.4], [0, .45, .6]], [[.9, 1.15, 3.8], [0, .45, .6]], lt / tuan, 38);
  else cam([-1.8, 1.1, 4.6], [0, .5, .6], 36);
});
// 11. Áo giáp vô hình? soi gương mãi chẳng thấy
shot('mirror', (lt, p, t) => {
  K.root.visible = mirror.visible = true;
  mirror.position.set(0, 0, -1.6); mirror.rotation.set(0, 0, 0);
  const ag = cl(/^áo$/, 0, 1.6), soi = cl(/^soi$/, 0, 2.8), none = cl(/^chẳng$/, 0, 4.0);
  const turn = lt > soi ? Math.sin((lt - soi) * 3.2) * .55 : 0;
  K.animate(t, { x: .15, z: -.5, h: Math.PI + turn * .6, scale: .7, sit: 1, look: [turn * .5, -.15, turn * .25], eye: 1.1, pupil: 1.3, wag: 3, tailAmp: .5 });
  setShield(.55 * on(/^áo$/, 0, .6), t, .7, -.15);
  if (lt > none) setW(qs[0], .5, 1.3 + Math.sin(t * 3) * .05, -.4, sstep(none, none + .2, lt) * .4);
  sparkle(t, [0, .8, .3], 1.2, Math.round(14 * on(/^áo$/, 0, .6)), .5);
  camLerp([[1.4, 1.4, 4.6], [0, .9, -1.4]], [[1.0, 1.25, 3.6], [-.1, .85, -1.4]], ease(p), 40);
});
// 12. Giờ tớ lớn rồi, vẫn chưa bắt được đuôi, nhưng khỏe re
shot('grown', (lt, p, t) => {
  K.root.visible = mama.root.visible = nest.visible = true;
  const duoi = cl(/^đuôi$/, 0, 2.2), khoe = cl(/^khỏe$/, 0, 3.6);
  mama.animate(t, { lie: 1, eye: .5, y: NY, x: -1.2, z: -.6, h: .7, wag: 1, tailAmp: .2, look: [.3, .05, 0] });
  const lb = pulse(lt, duoi - .2, khoe - .1, .25), fx = sstep(khoe - .1, khoe + .2, lt);
  K.animate(t, { x: .8, y: NY, z: .4, h: -.35, scale: 1.25, sit: 1, look: [lb * 1.1, lb * .3, -lb * .2], paw: fx, wave: .4, puff: fx * .3, mouth: fx > .5 && lt < khoe + 1, wag: 5 + lb * 4, tailAmp: .8, tailUp: .7, eye: 1.05 });
  if (fx > .1) sparkle(t, [.7, 1.4, .4], 1.6, 18, .8);
  camLerp([[0, 2.2, 9.5], [-.25, .75, 0]], [[.4, 1.8, 8.0], [-.2, .8, 0]], ease(p), 36);
  showHearts(t, [-.6, 2.0, .2], fx > .5 ? 3 : 0, .7);
});
// 13. Kết: chạy lại gần, hỏi người xem
shot('outro', (lt, p, t) => {
  K.root.visible = true;
  const m = trot(lt, [0, -2.2], [0, 1.6], 0, 2.0, 0), sit = sstep(2.0, 2.5, lt);
  K.animate(t, { ...m, scale: .9, sit, look: [0, -.08, .25 * sit], mouth: lt > 2.5 && lt < 4.2 && ((lt * 4) % 1) < .55, wag: 4, tailUp: .7, bob: m.w ? Math.abs(Math.sin(m.ph)) * .06 : 0, paw: pulse(lt, 3.5, 5.5, .3), wave: 1 });
  cam([0, 1.1, 6.4], [0, 1.0, 1.2], 36);
  showHearts(t, [kpos().x, 2.4, kpos().z], lt > 3 ? 5 : 0, .8);
  $('end').style.opacity = sstep(.35, .5, p); $('note').style.opacity = sstep(.5, .62, p);
});

// ---------- dòng thời gian ----------
const beats = TL.beats, TOTAL = TL.total + 3;
beats.forEach((b, i) => { b.next = i + 1 < beats.length ? beats[i + 1].start : TOTAL; b.s0 = i === 0 ? 0 : b.start - .25; });
function chunks(words) { const out = []; let i = 0; while (i < words.length) { let n = 3; if (words.length - i === 4) n = 2; if (words.length - i - n === 1) n++; out.push(words.slice(i, i + n)); i += n; } return out; }
beats.forEach(b => { b.chunks = chunks(b.words); });

window.TOTAL = TOTAL;
if (new URLSearchParams(location.search).has('nocap')) { $('cap').style.display = $('chip').style.display = 'none'; }
window.renderAt = (t) => {
  let bi = beats.findIndex((b, i) => t >= (i === 0 ? 0 : b.s0) && t < (i + 1 < beats.length ? beats[i + 1].s0 : 1e9)); if (bi < 0) bi = beats.length - 1;
  const b = beats[bi], s0 = b.s0, e0 = bi + 1 < beats.length ? beats[bi + 1].s0 : TOTAL;
  optional.forEach(o => o.visible = false);
  const loc = LOC[b.shot]; world.decor.visible = world.rug.visible = loc === 'room'; world.carrier.visible = false;
  for (const k in locs) locs[k].group.visible = k === loc;
  const LC = loc === 'room' ? { bg: 0xDDE8D6, fog: [0xE6E4CF, 26, 60], keyCol: 0xFFE1B8, keyI: 3.0, hemi: [0xFFF3E0, 0xC9A57A, 1.1] } : locs[loc];
  scene.background.set(LC.bg); scene.fog.color.set(LC.fog[0]); scene.fog.near = LC.fog[1]; scene.fog.far = LC.fog[2];
  key.color.set(LC.keyCol); key.intensity = LC.keyI; hemi.color.set(LC.hemi[0]); hemi.groundColor.set(LC.hemi[1]); hemi.intensity = LC.hemi[2];
  yarn.position.copy(yarn.userData.base); yarn.rotation.set(0, 0, 0); yarn.scale.setScalar(1); carrier.scale.setScalar(1); carrier.rotation.set(0, 0, 0); door.rotation.set(0, 0, 0);
  $('end').style.opacity = 0; $('note').style.opacity = 0;
  CAM = null; LID = 0; BLUR = 0;
  const lt = t - s0, p = clamp(lt / (e0 - s0));
  curBeat = b; curT = t;
  shots[b.shot](lt, p, t);
  const c = CAM || { p: [0, 3, 12], l: [0, 1.5, 0], fov: 38, shake: 0 }, sh = c.shake || 0, sw = .025;
  camera.fov = c.fov; camera.updateProjectionMatrix();
  camera.position.set(c.p[0] + Math.sin(t * .7) * sw + Math.sin(t * 37) * sh, c.p[1] + Math.sin(t * .9) * sw * .6 + Math.cos(t * 41) * sh, c.p[2]);
  camera.lookAt(c.l[0], c.l[1], c.l[2]);
  world.update(t); if (locs[loc]) locs[loc].update(t);
  // mí mắt POV + mờ
  $('lidT').style.height = $('lidB').style.height = (clamp(LID) * 50.5) + 'vh'; $('c').style.filter = BLUR > .05 ? `blur(${BLUR * W / 1080}px)` : 'none';
  const cap = $('cap'), chip = $('chip'); let cur = null, ci = -1;
  b.chunks.forEach((ch, i) => ch.forEach(w => { if (t >= w.s && t < w.e + .08) { cur = w; ci = i; } }));
  if (cur) {
    chip.textContent = b.chunks[ci].map(w => w.w).join(' '); chip.style.opacity = 1;
    cap.textContent = cur.w.replace(/[,.:!?…]+$/g, ''); const k = sstep(0, .12, t - cur.s); cap.style.opacity = 1; cap.style.transform = `scale(${.82 + .18 * k})`;
  } else { cap.style.opacity = 0; chip.style.opacity = 0; }
  renderer.render(scene, camera);
  return bi;
};
window.__x = { camera, renderer, scene, K, mama, world, locs };
window.ready = true;
