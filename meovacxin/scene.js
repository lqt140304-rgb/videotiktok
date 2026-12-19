import { THREE, lerp, clamp, ease, sstep, hash, V, std, soft, canvasTex, sprite, FONT } from './common.js';
import { makeCat, ORANGE, CALICO, GREY } from './cat.js';
import { buildWorld } from './world.js';
import { buildLocations } from './locations.js';

const TL = await (await fetch('build/timeline.json')).json();
const W = innerWidth, H = innerHeight;
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xDDE8D6); scene.fog = new THREE.Fog(0xE6E4CF, 26, 60);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);

const key = new THREE.DirectionalLight(0xFFE1B8, 3.0); key.position.set(-5, 10, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -10; key.shadow.camera.right = 10; key.shadow.camera.top = 10; key.shadow.camera.bottom = -10;
key.shadow.bias = -.0004; key.shadow.normalBias = .05; key.shadow.radius = 6; scene.add(key);
const hemi = new THREE.HemisphereLight(0xFFF3E0, 0xC9A57A, 1.1); scene.add(hemi);
const fill = new THREE.DirectionalLight(0xBFD8FF, .7); fill.position.set(6, 4, 4); scene.add(fill);

const world = buildWorld(scene);
const locs = buildLocations(scene);
const LOC = { hook: 'room', mom: 'room', shield: 'room', fade: 'room', two: 'room', virus: 'lab', spread: 'street', weak: 'hall', stray: 'street', vaccine: 'vet', dose1: 'vet', why: 'room', dose2: 'vet', final: 'room', rabies: 'vet', home: 'street', after: 'room', vet: 'vet', recap: 'room', outro: 'hall' };
const TBL = 1.28; // mặt bàn khám
const { nest, box, win, toys } = world;
const kitten = makeCat('kitten', ORANGE); scene.add(kitten.root);
const mama = makeCat('mama', CALICO); scene.add(mama.root);
const stranger = makeCat('kitten', GREY); scene.add(stranger.root);

// shield
const shieldMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.FrontSide,
  uniforms: { uS: { value: 1 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xFFC94D) } },
  vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform float uS,uT; uniform vec3 uCol; varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float rim=pow(f,2.2); float hex=.5+.5*sin(vP.y*9.+uT*1.5)*sin(vP.x*9.)*sin(vP.z*9.); float a=(rim*.85+.07+hex*.06*rim)*uS; gl_FragColor=vec4(uCol*(1.+rim*.6),clamp(a,0.,.9)); }'
});
const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), shieldMat); shield.scale.set(2.7, 2.7, 2.7); scene.add(shield);

// viruses
const VCOL = [0xB06AD8, 0x6BC96B, 0xEF6A9C, 0xF2A33A];
function makeVirus(c) {
  const g = new THREE.Group(); const m = soft(c, .5);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 18), m); b.castShadow = true; g.add(b);
  for (let i = 0; i < 16; i++) {
    const y = 1 - (i / 15) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963, d = V(Math.cos(th) * r, y, Math.sin(th) * r);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, .22, 8), m); sp.position.copy(d).multiplyScalar(.58); sp.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(.085, 10, 8), m); bl.position.copy(d).multiplyScalar(.72); g.add(sp, bl);
  }
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); w.position.set(s * .17, .08, .42);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x222222 })); p.position.set(s * .17, .07, .52); g.add(w, p);
  }
  const mo = new THREE.Mesh(new THREE.TorusGeometry(.09, .018, 8, 14, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3a1f4a })); mo.position.set(0, -.12, .48); mo.rotation.z = Math.PI; g.add(mo);
  return g;
}
const viruses = Array.from({ length: 7 }, (_, i) => { const v = makeVirus(VCOL[i % 4]); scene.add(v); return v; });

// syringe + hand
const syringe = new THREE.Group(); {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xEAF7FF, transparent: true, opacity: .32, roughness: .06, clearcoat: 1, side: THREE.DoubleSide });
  const R = (g, m, z, r = 0) => { const o = new THREE.Mesh(g, m); o.rotation.x = Math.PI / 2; o.position.z = z; syringe.add(o); return o; };
  // thân ống có vạch chia
  const tickT = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(40,70,100,.85)'; g.lineWidth = 3; for (let i = 0; i <= 20; i++) { const y = 20 + i * (h - 40) / 20, L = i % 5 == 0 ? 70 : 38; g.beginPath(); g.moveTo(w / 2 - L / 2 - 30, y); g.lineTo(w / 2 + L / 2 - 30, y); g.stroke(); } g.fillStyle = 'rgba(40,70,100,.9)'; g.font = '700 22px sans-serif'; g.save(); g.translate(150, 130); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('VẮC XIN 4 BỆNH', 0, 0); g.restore(); });
  const barrel = R(new THREE.CylinderGeometry(.2, .2, 1.3, 32, 1, true), glass, 0);
  const tick = R(new THREE.CylinderGeometry(.205, .205, 1.3, 32, 1, true), new THREE.MeshBasicMaterial({ map: tickT, transparent: true, depthWrite: false }), 0); tick.rotation.y = 1.9;
  const liq = R(new THREE.CylinderGeometry(.165, .165, .9, 28), new THREE.MeshStandardMaterial({ color: 0xFFA23A, emissive: 0xFF8A00, emissiveIntensity: .5, roughness: .25 }), .12);
  R(new THREE.SphereGeometry(.165, 20, 12, 0, 6.283, 0, 1.2), new THREE.MeshStandardMaterial({ color: 0xFFB45A, emissive: 0xFF8A00, emissiveIntensity: .45 }), .57).rotation.x = -Math.PI / 2;
  // nắp đầu ống + đầu côn
  R(new THREE.CylinderGeometry(.21, .21, .06, 28), soft(0xF4F6F8, .35), .65); R(new THREE.ConeGeometry(.2, .22, 28), glass, .76).rotation.x = -Math.PI / 2;
  R(new THREE.CylinderGeometry(.07, .1, .16, 16), soft(0x4C9AD9, .35), .92).rotation.x = -Math.PI / 2;
  const nd = R(new THREE.CylinderGeometry(.012, .028, .6, 12), new THREE.MeshStandardMaterial({ color: 0xE6E9EC, metalness: .9, roughness: .18 }), 1.3); nd.rotation.x = -Math.PI / 2;
  // pít-tông: nút cao su đen, thanh chữ thập, đĩa ngón cái, cánh tay cầm
  R(new THREE.CylinderGeometry(.17, .17, .12, 24), soft(0x2c2c34, .8), -.55);
  for (const rz of [0, Math.PI / 2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.28, .03, .9), soft(0xF2F4F6, .45)); f.rotation.z = rz; f.position.z = -.95; syringe.add(f); }
  R(new THREE.CylinderGeometry(.26, .26, .07, 28), soft(0x4C9AD9, .35), -1.42);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(.8, .1, .08), soft(0xF4F6F8, .4)); fl.position.z = -.62; syringe.add(fl);
  syringe.traverse(o => o.castShadow = o.material !== glass); scene.add(syringe);
  syringe.userData = { liq, cap: null };
}
const hand = new THREE.Group(); {
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x8FD3EE, roughness: .35, clearcoat: .5 }), coat = soft(0xFFFFFF, .85), cuff = soft(0x5BBFA7, .6);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin); palm.scale.set(.46, .28, .52); hand.add(palm);
  for (let i = 0; i < 4; i++) { const L = [.9, 1.05, 1, .8][i]; const x = -.3 + i * .2;
    const f1 = new THREE.Mesh(new THREE.CapsuleGeometry(.078, .26 * L, 6, 12), skin); f1.rotation.x = Math.PI / 2 - .12; f1.position.set(x, -.06, .55 + .1 * L); hand.add(f1);
    const f2 = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .2 * L, 6, 12), skin); f2.rotation.x = Math.PI / 2 + .55; f2.position.set(x, -.2, .88 + .12 * L); hand.add(f2); }
  const tb = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 6, 12), skin); tb.rotation.set(.2, 0, -1.05); tb.position.set(.5, .06, .22); hand.add(tb);
  const tb2 = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .18, 6, 12), skin); tb2.rotation.set(.9, 0, -.5); tb2.position.set(.66, .02, .47); hand.add(tb2);
  const cf = new THREE.Mesh(new THREE.CylinderGeometry(.33, .37, .3, 24), cuff); cf.rotation.x = Math.PI / 2; cf.position.z = -.55; hand.add(cf);
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .9, 24), coat); wr.rotation.x = Math.PI / 2; wr.position.z = -1.15; hand.add(wr);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.55, .62, 3, 24), coat); arm.rotation.x = Math.PI / 2; arm.position.z = -3; hand.add(arm);
  hand.traverse(o => o.castShadow = true); scene.add(hand);
}
// calendar: bảng lịch treo tường có thẻ từng mũi
const cal = new THREE.Group(); const stamps = [], slots = [];
{
  const b = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, .2), soft(0xC98F58, .7)); b.castShadow = b.receiveShadow = true; cal.add(b);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.8, .06), soft(0xFFF3DD, .9)); inner.position.z = .12; cal.add(inner);
  const head = new THREE.Mesh(new THREE.BoxGeometry(6.4, .62, .08), soft(0xE5675A, .5)); head.position.set(0, 1.12, .16); cal.add(head);
  const ht = sprite((g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = FONT.replace('{S}', 105); g.fillText('LỊCH TIÊM CHỦNG', w / 2, 165); }, 1024, 256, .8); ht.position.set(0, 1.12, .3); ht.renderOrder = 0; ht.material.depthTest = true; cal.add(ht);
  for (const x of [-2.2, 2.2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.11, .035, 8, 16), new THREE.MeshStandardMaterial({ color: 0xB9C0C7, metalness: .8, roughness: .3 })); ring.position.set(x, 1.5, .1); cal.add(ring); }
  const labels = [['MŨI 1', '8', 'tuần'], ['MŨI 2', '12', 'tuần'], ['MŨI 3', '16', 'tuần']];
  labels.forEach((l, i) => {
    const tex = canvasTex(256, 300, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#F6E6D0'; g.fillRect(0, 0, w, 58); g.textAlign = 'center'; g.fillStyle = '#8a5a30'; g.font = '800 38px sans-serif'; g.fillText(l[0], w / 2, 42); g.fillStyle = '#6b4a2b'; g.font = '800 120px sans-serif'; g.fillText(l[1], w / 2, 190); g.font = '700 52px sans-serif'; g.fillText(l[2], w / 2, 250); g.strokeStyle = '#E7D6BC'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, .08), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 })); s.position.set(-2.1 + i * 2.1, -.28, .2); s.castShadow = true; cal.add(s); slots.push(s);
    const st = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .1, 32), soft(0x58C06B, .45)); disc.rotation.x = Math.PI / 2; st.add(disc);
    const ck = sprite((g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 34; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(60, 135); g.lineTo(110, 185); g.lineTo(200, 75); g.stroke(); }, 256, 256, .62); ck.position.z = .1; st.add(ck);
    st.position.set(-2.1 + i * 2.1 + .58, -1.08, .34); cal.add(st); stamps.push(st);
  });
  cal.position.set(0, 4.95, -5.5); scene.add(cal);
}
const nope = new THREE.Group(); {
  const r = new THREE.Mesh(new THREE.TorusGeometry(.9, .13, 12, 40), new THREE.MeshBasicMaterial({ color: 0xE5483E })); const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, .24, .1), new THREE.MeshBasicMaterial({ color: 0xE5483E })); b.rotation.z = -Math.PI / 4;
  nope.add(r, b); scene.add(nope);
}
const shoe = new THREE.Group(); {
  const sole = new THREE.Mesh(new THREE.BoxGeometry(2.6, .25, 1), soft(0x3a3a4a, .9)); sole.position.y = .12;
  const up = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), soft(0x5b7fd4, .9)); up.scale.set(1.15, .6, .5); up.position.set(-.1, .5, 0);
  shoe.add(sole, up); shoe.traverse(o => o.castShadow = true); scene.add(shoe);
}
const qs = [0, 1, 2].map(() => { const s = sprite((g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#3b2a1a'; g.lineWidth = 16; g.font = FONT.replace('{S}', 200); g.strokeText('?', w / 2, 200); g.fillText('?', w / 2, 200); }, 256, 256, 1.3); scene.add(s); return s; });
const zs = [0, 1, 2].map(() => { const s = sprite((g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#4b5d9a'; g.lineWidth = 14; g.font = FONT.replace('{S}', 170); g.strokeText('Z', w / 2, 190); g.fillText('Z', w / 2, 190); }, 256, 256, 1); scene.add(s); return s; });
const hearts = Array.from({ length: 8 }, () => { const s = sprite((g, w, h) => { g.fillStyle = '#FF6F91'; g.font = '190px sans-serif'; g.textAlign = 'center'; g.fillText('♥', w / 2, 190); }, 256, 256, .8); scene.add(s); return s; });
const sparks = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFE27A })); scene.add(m); return m; });
const milk = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF0B8, transparent: true, opacity: .9 })); scene.add(m); return m; });
const hypo = new THREE.Group(); { // cute mini virus "mugshot" bubble
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 })); hypo.add(b); scene.add(hypo);
}
const hypoV = makeVirus(0xB06AD8); scene.add(hypoV);


const optional = [kitten.root, mama.root, stranger.root, shield, ...viruses, syringe, hand, cal, nope, shoe, ...qs, ...zs, ...hearts, ...sparks, ...milk, hypo, hypoV, nest, box];

// ---------- choreography helpers ----------
const C = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));
const K = kitten;
function trot(lt, a, b, t0, t1, hf) {
  const u = clamp((lt - t0) / (t1 - t0)), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), dir = Math.atan2(dx, dz);
  const w = lt > t0 && lt < t1 ? clamp(Math.min(lt - t0, t1 - lt) / .2) : 0;
  return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), h: hf === undefined ? dir : lerp(dir, hf, sstep(t1, t1 + .5, lt)), w, ph: u * d * 3.1 };
}
const hop = (lt, t0, h, d) => (lt < t0 || lt > t0 + d) ? 0 : h * Math.sin(Math.PI * (lt - t0) / d);
const pulse = (lt, a, b, e = .3) => sstep(a, a + e, lt) * (1 - sstep(b - e, b, lt));
const kpos = () => K.root.position;
function sparkle(t, c, r, n = 20, sz = 1) { for (let i = 0; i < n; i++) { const s = sparks[i]; s.visible = true; const a = hash(i) * 6.28 + t * (.4 + hash(i + 9) * .6), h = (t * .3 + hash(i + 3)) % 1; s.position.set(c[0] + Math.cos(a) * r * (.6 + hash(i + 5) * .5), c[1] + (h - .3) * r * 1.4, c[2] + Math.sin(a) * r * (.6 + hash(i + 5) * .5)); s.scale.setScalar((1 - Math.abs(h - .5) * 2) * sz + .2); } }
function showHearts(t, c, n = 6) { for (let i = 0; i < n; i++) { const h = hearts[i], u = (t * .35 + hash(i)) % 1; h.visible = true; h.position.set(c[0] + Math.sin(i * 2 + t) * .8 + (hash(i + 4) - .5) * 1.6, c[1] + u * 2.2, c[2]); h.material.opacity = 1 - u; h.scale.setScalar(.6 + .4 * Math.sin(u * 3.1)); } }
function virusAt(i, x, y, z, t, s = 1) { const v = viruses[i]; v.visible = true; v.position.set(x, y + Math.sin(t * 2.4 + i * 1.7) * .12, z); v.scale.setScalar(s); v.rotation.y = Math.sin(t * .8 + i) * .5; v.rotation.x = Math.sin(t * 1.1 + i) * .15; }
function placeSyringe(x, y, z, ry, rx = 0, s = 1) { syringe.visible = true; syringe.position.set(x, y, z); syringe.rotation.set(rx, ry, 0); syringe.scale.setScalar(s); }
function placeHand(x, y, z, ry) { hand.visible = true; hand.scale.setScalar(.9); hand.position.set(x, y, z); hand.rotation.set(0, ry, 0); }
const setShield = (v, t, who = K) => {
  shield.visible = v > .01; shieldMat.uniforms.uS.value = v; shieldMat.uniforms.uT.value = t;
  const rp = who.root.position, sc = who.root.scale.x; shield.position.set(rp.x, rp.y + .95 * sc, rp.z + .05); shield.scale.setScalar(lerp(1.15, 1.3, clamp(v)) * sc);
};
const metered = v => { $('meter').style.opacity = 1; $('meter').querySelector('.fill').style.width = Math.round(clamp(v) * 100) + '%'; };
const showNest = () => { nest.visible = true; };
const NY = .3; // height of the bed cushion
const shotMeta = {};
let curBeat = null, curK = 1, curT = 0;
const normW = x => x.toLowerCase().replace(/[^\p{L}]/gu, '');
const wt = (re, n = 0) => { const ws = curBeat.words.filter(w => re.test(normW(w.w))); return ws.length > n ? ws[n].s : 1e9; };   // thời điểm (giây) từ được nhắc
const on = (re, n = 0, d = .3) => sstep(wt(re, n), wt(re, n) + d, curT);                                                   // 0→1 khi từ vừa được nói
const cl = (re, n = 0, fb = 0) => { const v = wt(re, n); return v > 1e8 ? fb : (v - curBeat.s0) * curK; };               // thời điểm theo đồng hồ của choreography
const REF = { hook: 4.95, mom: 4.45, shield: 4.15, fade: 3.45, two: 5.05, virus: 7.65, spread: 4.95, weak: 4.85, stray: 5.55, vaccine: 4.55, dose1: 4.95, why: 5.15, dose2: 3.45, final: 5.05, rabies: 3.85, home: 4.75, after: 5.35, vet: 3.95, recap: 6.45, outro: 5.05 };
function shot(id, camA, camB, fn, follow = 0, lookY = 1.7) { shotMeta[id] = { camA, camB, fn, follow, lookY }; }

shot('hook', [1.5, 3.3, 13.8], [.5, 2.9, 11.2], (lt, p, t) => {
  K.root.visible = true;
  const m = trot(lt, [-3.2, -.6], [.1, 1.3], 0, 2.4, 0), sit = sstep(2.4, 3.1, lt), wv = pulse(lt, cl(/^khỏe$/, 0, 3.5) - .2, cl(/^khỏe$/, 0, 3.5) + 1.4, .3);
  K.animate(t, { ...m, sit, paw: wv, wave: 1, mouth: lt > 3.7 && lt < 4.5 && ((lt * 5) % 1) < .6, look: [Math.sin(lt * 1.3) * .2 * sit, -.05, 0], wag: 5, tailAmp: .7, tailUp: .75 * (1 - sit) + .5 * sit, bob: m.w ? Math.abs(Math.sin(m.ph)) * .05 : 0 });
  showHearts(t, [kpos().x + 1.4, 3, kpos().z], lt > 3.5 ? 3 : 0);
}, .55);
shot('mom', [-.5, 3.4, 15], [.3, 3.1, 13.6], (lt, p, t) => {
  showNest(); K.root.visible = mama.root.visible = true;
  mama.animate(t, { lie: 1, eye: .45, wag: 1, tailAmp: .2, look: [-.1, .0, -.05], y: NY, x: -1.3, z: -.3, h: .65 });
  const m = trot(lt, [3.9, 1.6], [1.5, .9], 0, 2.3, -1.2), d = Math.hypot(m.x, m.z), nuz = sstep(2.4, 3, lt);
  K.animate(t, { ...m, scale: .6, y: NY * sstep(2.9, 2.3, d), w: m.w, look: [0, nuz * (.22 + .12 * Math.sin(lt * 6)), 0], eye: lerp(1, .7, nuz), crouch: nuz * .15 });
  const mf = on(/^(sữa|kháng)$/, 0, .4); for (let i = 0; i < 12; i++) { const u = (t * .22 + i / 12) % 1, mk = milk[i]; mk.visible = mf > .02; if (mf <= .02) continue; mk.position.lerpVectors(V(-.1, 1.0, .6), V(1.5, 1.0, 1.1), u); mk.position.y += Math.sin(u * Math.PI) * .9; mk.scale.setScalar(.7 + Math.sin(u * Math.PI)); mk.material.opacity = Math.sin(u * Math.PI); }
  showHearts(t, [-.4, 2.2, .4], 3);
}, .15);
shot('shield', [0, 3.0, 12], [1.6, 2.9, 10.6], (lt, p, t) => {
  showNest(); K.root.visible = true;
  K.animate(t, { sit: 1, y: NY, z: .2, paw: pulse(lt, 1.0, 4.6, .4), wave: .75, look: [Math.sin(lt * 1.1) * .35, -.28, Math.sin(lt * 1.4) * .08], wag: 3, tailAmp: .3, mouth: false });
  const sh = on(/^áo$/, 0, .5); setShield(sh, t); sparkle(t, [kpos().x, 1.5, kpos().z], 2.6, Math.round(26 * sh), 1.1);
});
shot('fade', [0, 3.0, 11.8], [0, 2.8, 10.4], (lt, p, t) => {
  showNest(); K.root.visible = true;
  const s = lerp(1, .32, ease(p));
  K.animate(t, { sit: 1, y: NY, z: .2, look: [Math.sin(lt * 1.3) * .55, -.1 + .1 * Math.sin(lt * .8), 0], eye: 1.05, ear: .3 * p, tailAmp: .2, wag: 1.2 });
  setShield(s, t); metered(s); sparkle(t, [kpos().x, 1.5, kpos().z], 2.6, Math.round(24 * s), s);
});
shot('two', [3.2, 3.3, 12.8], [1.5, 3.0, 11.2], (lt, p, t) => {
  showNest(); K.root.visible = true;
  const a = sstep(1, 3, lt);
  K.animate(t, { x: 0, y: NY, z: -.3, h: lerp(0, -.9, a), crouch: a * .55, puff: sstep(2, 4, lt), ear: .3 * a, look: [lerp(0, -.4, a), 0, 0], eye: 1.1, pupil: 1 + a * .6, tailUp: .3, wag: 7, tailAmp: .25 });
  setShield(.3, t); metered(.3);
  virusAt(0, lerp(-6, -2.6, sstep(.3, 1, p)), 1.9, 1.2, t, .6); virusAt(1, lerp(6, 3.2, sstep(.4, 1, p)), 1.4, 2, t, .6);
}, .3);
shot('virus', [0, 1.9, 10], [0, 1.9, 9.7], (lt, p, t) => {
  [/^giảm$/, /^viêm$/, /^calicivirus$/, /^chlamydia$/].forEach((re, i) => { const a = on(re, 0, .35); if (a > .01) virusAt(i, [-1.5, -.5, .5, 1.5][i], 1.9 + (1 - a) * 1.2, 0, t + i, .5 * (.4 + .6 * a)); });
  [/^giảm$/, /^viêm$/, /^calicivirus$/, /^chlamydia$/].forEach((re, i) => { $('stage').querySelectorAll('.vlabel')[i].style.opacity = on(re, i == 1 ? 0 : 0, .2); });
});
shot('spread', [2, 3.4, 14.2], [-.5, 3.1, 12.8], (lt, p, t) => {
  K.root.visible = true; shoe.visible = on(/^giày$/, 0, .2) > .01 || lt > 2.5; shoe.position.set(-4.2, 0, 2.4); shoe.rotation.y = .6;
  const m = trot(lt, [2.4, 1.0], [-.9, 1.5], 0, 3.2, -1.2), sn = sstep(3.2, 3.8, lt);
  K.animate(t, { ...m, crouch: sn * .4, look: [0, sn * (.5 + .1 * Math.sin(lt * 8)), 0], ear: .15 * sn, wag: 1.6, tailAmp: .3 });
  setShield(.28, t);
  for (let i = 0; i < 5; i++) { const u = clamp((lt * .38 - i * .13) % 1.2); const a = V(-4.2, 1.2, 2.4), b = V(-.6, 1.0, 1.4); virusAt(i, lerp(a.x, b.x, u) + (i - 2) * .12, lerp(a.y, b.y, u) + Math.sin(Math.min(u, 1) * Math.PI) * 1.6, lerp(a.z, b.z, u) + (i - 2) * .35, t, .5); }
}, .6);
shot('weak', [0, 3.3, 10.6], [-.2, 3.0, 9.6], (lt, p, t) => {
  K.root.visible = true;
  K.animate(t, { lie: 1, y: 0, z: .3, x: Math.sin(t * 38) * .015, eye: .5, ear: .4, look: [0, 0, .14], tailAmp: .1, wag: .6 });
  setShield(.18, t); virusAt(0, -2.6, 2.2, 1.2, t, .6); virusAt(1, 2.7, 1.6, 1.8, t, .6); virusAt(2, .9, 3.4, 1.4, t, .5); virusAt(3, -1.8, .8, 2.2, t, .5);
});
shot('stray', [-3.5, 3.4, 11.5], [-1.5, 2.8, 9.5], (lt, p, t) => {
  box.visible = K.root.visible = true;
  K.animate(t, { sit: 1, y: .15, z: .1, look: [Math.sin(lt * 1.0) * .75, -.15 + .12 * Math.sin(lt * 1.7), Math.sin(lt * .7) * .1], mouth: lt > 3.0 && lt < 3.9 && ((lt * 6) % 1) < .6, tailAmp: .15 });
  qs.forEach((q, i) => { q.visible = on(/^không$/, 0, .2) > .01; q.scale.setScalar(on(/^không$/, 0, .3)); q.position.set(-1.8 + i * 1.8, 4.3 + Math.sin(t * 2 + i) * .2, .5); q.scale.multiplyScalar(1.1 + .1 * Math.sin(t * 3 + i)); });
});
shot('vaccine', [0, 3.3, 8.6], [0, 3.1, 7.4], (lt, p, t) => {
  K.root.visible = true; K.animate(t, { x: .95, y: TBL, z: -.3, scale: .5, sit: 1, h: -.5, look: [-.5, -.1, .25 * Math.sin(lt * 1.4)], tailAmp: .4, wag: 2 });
  placeSyringe(-.2, 2.7 + Math.sin(t * 1.6) * .08, .6, .95, 0, .9); syringe.rotation.x = -.15;
  hypo.visible = hypoV.visible = true; hypo.position.set(0, 4.5, .6); hypo.scale.setScalar(.85); hypoV.position.copy(hypo.position); hypoV.scale.setScalar(.42); hypoV.rotation.y = Math.sin(t) * .6;
  sparkle(t, [-.2, 2.7, .6], 1.3, 12, .6);
}, 0, 2.6);
shot('dose1', [1.2, 3.9, 11.8], [.6, 3.7, 10.6], (lt, p, t) => {
  K.root.visible = cal.visible = true;
  const PK = cl(/^tiêm$/, 0, 3.4) + .5, ap = sstep(.15, .55, p), cx = lerp(4.6, 1.3, ap) + Math.sin(lt * 5) * .03 * (1 - ap), poke = lt > PK;
  const fl = hop(lt, PK, .35, .55), after = sstep(PK + .5, PK + 1, lt);
  K.animate(t, { x: -.9, z: -.2, y: TBL, sit: 1 - fl * .9, bob: fl, crouch: pulse(lt, PK, PK + .5, .15) * .4, look: [lerp(.2, .6, after), lerp(0, .25, after), 0], ear: .3 * after, wag: 2.5 + after * 3, puff: after * .5, mouth: lt > 3.4 && lt < 3.9, eye: poke ? .75 : 1 });
  placeHand(cx + .9, 3.0, .6, -1.5); placeSyringe(cx, 3.0, .6, -1.5, 0, 1); if (ap > .99) { hand.visible = syringe.visible = lt < PK + .8; }
  cal.position.set(-.6, 4.95, -5.5); cal.scale.setScalar(.6);
  const st = ease(clamp((p - .72) / .12)); stamps[0].visible = st > 0; stamps[0].scale.setScalar(lerp(1.8, 1, st)); stamps[1].visible = stamps[2].visible = false;
  setShield(lerp(.3, .55, sstep(.72, 1, p)), t); shield.position.x = -.9; shield.position.y += TBL; if (p > .72) sparkle(t, [-.9, 2.8, .4], 2.6, 16, .8);
}, .2, 2.5);
shot('why', [0, 3.0, 11.5], [0, 2.8, 10.2], (lt, p, t) => {
  showNest(); K.root.visible = true;
  K.animate(t, { sit: 1, y: NY, z: .2, look: [Math.sin(lt * 1.6) * .6, -.12, .22 * Math.sin(lt * .9)], eye: 1.05, wag: 2 }); setShield(.55, t);
  for (let i = 0; i < 12; i++) { const u = (lt * .45 + i / 12) % 1, s = sparks[i]; s.visible = true; const a = i * .7; s.position.set(Math.cos(a) * 1.0 + 5 * (1 - u) * (i % 2 ? 1 : -1), 3 + Math.sin(a) * .8, 1.2); if (u > .86) s.position.x = (i % 2 ? 1 : -1) * (2.9 + (u - .86) * 14); s.scale.setScalar(1.4); s.material.color.set(0xFF9A2E); }
  placeSyringe(-4.4, 3.3, 1.2, Math.PI / 2, 0, 1.3);
});
shot('dose2', [0, 3.4, 13.6], [0, 3.5, 12.6], (lt, p, t) => {
  K.root.visible = cal.visible = true;
  const m = trot(lt, [-2.6, 1.6], [1.3, 1.0], 0, 2.1, -.25);
  K.animate(t, { ...m, sit: sstep(2.1, 2.7, lt), wag: 2.6, look: [sstep(2.7, 3.1, lt) * .3, 0, 0], tailUp: .7, bob: m.w ? Math.abs(Math.sin(m.ph)) * .05 : 0 });
  cal.position.set(0, 4.95, -5.5); cal.scale.setScalar(.72); stamps[0].visible = true; stamps[1].visible = p > .55; stamps[2].visible = false;
  stamps[1].scale.setScalar(lerp(1.8, 1, ease(clamp((p - .55) / .12)))); setShield(lerp(.55, .8, sstep(.55, .9, p)), t);
}, .5);
shot('final', [0, 3.2, 12.4], [0, 3.1, 11], (lt, p, t) => {
  showNest(); K.root.visible = cal.visible = true;
  const jt = lt - 2.8, jump = jt > 0 ? Math.abs(Math.sin(Math.PI * jt * 1.25)) * .7 : 0;
  K.animate(t, { x: 0, z: .5, y: NY, bob: jump, w: jump > .04 ? 1 : 0, ph: lt * 7, h: jt > 0 ? jt * .5 : 0, sit: jt > 0 ? 0 : sstep(.4, 1, lt) , mouth: jt > 0, wag: 5, tailAmp: .7, tailUp: .8, look: [0, -.1, 0] });
  cal.position.set(0, 4.95, -5.5); cal.scale.setScalar(.72); stamps[0].visible = stamps[1].visible = true; const s3 = ease(clamp((p - .45) / .12)); stamps[2].visible = s3 > 0; stamps[2].scale.setScalar(lerp(1.8, 1, s3));
  setShield(lerp(.8, 1, sstep(.45, .8, p)), t); shield.position.y += jump; if (p > .45) sparkle(t, [0, 1.6, .5], 2.7, 30, 1.2); if (p > .5) showHearts(t, [0, 3.4, .8], 5);
});
shot('rabies', [-2, 3.9, 11.4], [-.6, 3.7, 10.2], (lt, p, t) => {
  K.root.visible = cal.visible = true;
  const g = sstep(.4, 1.0, lt);
  K.animate(t, { sit: 1, y: TBL, z: -.2, paw: g, lick: 1, look: [.1 * g, .5 * g, .18 * g], mouth: g > .5 && ((lt * 4) % 1) < .35, eye: lerp(1, .7, g), wag: 1.5 });
  setShield(.9, t); shield.position.y += TBL; cal.position.set(0, 4.95, -5.5); cal.scale.setScalar(.72); stamps.forEach((s, i) => s.visible = i == 0); slots.forEach((s, i) => s.material.color.set(i > 0 ? 0xFFD3D3 : 0xFFFFFF));
  placeSyringe(1.7, 3.1 + Math.sin(t * 1.5) * .08, 1.0, -.6, 0, .6); syringe.userData.liq.material.color.set(0xFF5A6A); syringe.userData.liq.material.emissive.set(0xE03050);
}, 0, 2.5);
shot('home', [0, 3.5, 14.2], [-1.5, 3.4, 12.8], (lt, p, t) => {
  K.root.visible = stranger.root.visible = nope.visible = true;
  const m = trot(lt, [1.6, 1.4], [-2.2, .6], 0, 2.7, -1.9);
  K.animate(t, { ...m, sit: sstep(2.7, 3.3, lt), look: [.45, -.35 * sstep(3.2, 4, lt), 0], wag: 2, tailAmp: .4, bob: m.w ? Math.abs(Math.sin(m.ph)) * .05 : 0, eye: 1.05 });
  stranger.animate(t, { x: -3.1 + Math.sin(lt * .5) * .5, y: 2.55, z: -5.2, scale: .3, sit: 1, h: .1, wag: 1.5 });
  nope.position.set(-3.1, 3.6, -5.3); nope.scale.setScalar(.5 * (1 + .05 * Math.sin(t * 3))); setShield(.95, t);
}, .6);
shot('after', [-1.2, 2.9, 10.5], [-.4, 2.6, 9.4], (lt, p, t) => {
  showNest(); K.root.visible = hand.visible = true;
  K.animate(t, { lie: 1, y: NY, z: .3, eye: .12, ear: .1, look: [0, .12, 0], wag: .8, tailAmp: .15 });
  placeHand(.7 + Math.sin(t * 1.6) * .35, 1.9 + Math.sin(t * 3.2) * .05, 2.0, -Math.PI / 2);
  zs.forEach((z, i) => { const u = (t * .3 + i / 3) % 1; z.visible = true; z.position.set(1.0 + i * .4, 2.6 + u * 1.8, 1.4); z.scale.setScalar(.6 + u * .6); z.material.opacity = 1 - u; }); showHearts(t, [0, 2.4, 1.6], 3); setShield(.9, t);
});
shot('vet', [0, 3.9, 11.2], [0, 3.8, 10], (lt, p, t) => {
  K.root.visible = hand.visible = cal.visible = true;
  K.animate(t, { sit: 1, y: TBL, z: -.1, look: [.5 + .1 * Math.sin(t * 2), -.2, -.18], eye: 1, wag: 2.4, bob: .02 * Math.sin(t * 5) });
  placeHand(2.1, 3.4 + Math.sin(t * 1.4) * .08, .5, -Math.PI / 2); showHearts(t, [-1.2, 4.5, .8], 2);
  cal.position.set(-.3, 4.95, -5.5); cal.scale.setScalar(.55);
}, 0, 2.5);
shot('recap', [0, 3.3, 12.2], [0, 3.5, 11], (lt, p, t) => {
  showNest(); K.root.visible = cal.visible = true;
  const hs = [.8, 2.7, 4.6].map(a => hop(lt, a, .55, .65)), j = Math.max(...hs);
  K.animate(t, { x: 0, z: .5, y: NY, bob: j, sit: 1 - clamp(j * 5), w: j > .02 ? 1 : 0, ph: lt * 6, mouth: j > .05, wag: 4, tailAmp: .6, tailUp: .8 });
  cal.position.set(0, 4.95, -5.5); cal.scale.setScalar(.72); [0, 1, 2].forEach(i => { const q = ease(clamp((p - (.12 + i * .28)) / .08)); stamps[i].visible = q > 0; stamps[i].scale.setScalar(lerp(1.8, 1, q)); slots[i].material.color.set(0xFFFFFF); });
  setShield(sstep(.1, .9, p) * .6 + .4, t); shield.position.y += j; sparkle(t, [0, 1.6, .5], 2.7, Math.round(30 * p), 1);
});
shot('outro', [0, 2.9, 12], [0, 2.6, 9.9], (lt, p, t) => {
  K.root.visible = true;
  const m = trot(lt, [0, -2.6], [0, 2.3], 0, 3.0, 0), sit = sstep(3.0, 3.6, lt);
  K.animate(t, { ...m, sit, look: [0, -.05, .22 * sit], mouth: lt > 4 && lt < 5.4 && ((lt * 4) % 1) < .6, wag: 3, tailUp: .6, bob: m.w ? Math.abs(Math.sin(m.ph)) * .06 : 0 });
  setShield(.9, t); showHearts(t, [kpos().x, 3.6, kpos().z + .5], lt > 3.4 ? 6 : 0);
  $('end').style.opacity = sstep(.15, .3, p);
}, .15);

// ---------- timeline ----------
const beats = TL.beats, TOTAL = TL.total + 3;
beats.forEach((b, i) => { b.next = i + 1 < beats.length ? beats[i + 1].start : TOTAL; b.s0 = i === 0 ? 0 : b.start - .35; });
function chunks(words) { const out = []; let i = 0; while (i < words.length) { let n = 3; if (words.length - i === 4) n = 2; if (words.length - i - n === 1) n++; out.push(words.slice(i, i + n)); i += n; } return out; }
beats.forEach(b => { b.chunks = chunks(b.words); });
const LOOK = V(0, 1.7, 0);

window.TOTAL = TOTAL;
window.renderAt = (t) => {
  let bi = beats.findIndex((b, i) => t >= (i === 0 ? 0 : b.s0) && t < b.next - (i + 1 < beats.length ? .35 : 0)); if (bi < 0) bi = beats.length - 1;
  const b = beats[bi], s0 = bi === 0 ? 0 : b.s0, e0 = bi + 1 < beats.length ? b.next - .35 : TOTAL;
  optional.forEach(o => o.visible = false);
  const loc = LOC[b.shot]; world.decor.visible = world.rug.visible = loc === 'room';
  for (const k in locs) locs[k].group.visible = k === loc;
  const LC = loc === 'room' ? { bg: 0xDDE8D6, fog: [0xE6E4CF, 26, 60], keyCol: 0xFFE1B8, keyI: 3.0, hemi: [0xFFF3E0, 0xC9A57A, 1.1] } : locs[loc];
  scene.background.set(LC.bg); scene.fog.color.set(LC.fog[0]); scene.fog.near = LC.fog[1]; scene.fog.far = LC.fog[2];
  key.color.set(LC.keyCol); key.intensity = LC.keyI; hemi.color.set(LC.hemi[0]); hemi.groundColor.set(LC.hemi[1]); hemi.intensity = LC.hemi[2];
  cal.scale.setScalar(1); syringe.userData.liq.material.color.set(0xFFA23A); syringe.userData.liq.material.emissive.set(0xFF8A00);
  sparks.forEach(s => s.material.color.set(0xFFE27A)); stamps.forEach(x => x.scale.setScalar(1)); slots.forEach(s => s.material.color.set(0xFFFFFF)); hand.rotation.set(0, 0, 0);
  hypo.scale.setScalar(1); hypoV.scale.setScalar(1); nope.scale.setScalar(1);
  $('meter').style.opacity = 0; $('end').style.opacity = 0; document.querySelectorAll('.vlabel').forEach(e => e.style.opacity = 0);
  const m = shotMeta[b.shot], lt = t - s0, dur = e0 - s0, p = clamp(lt / dur);
  curBeat = b; curT = t; curK = (REF[b.shot] || dur) / dur;
  m.fn(lt * curK, p, t);
  const kp = kitten.root.visible ? kitten.root.position : V(0, 0, 0), f = m.follow || 0;
  const cam = C(m.camA, m.camB, ease(p)), sw = Math.sin(t * .7) * .06;
  camera.position.set(cam[0] + sw + kp.x * f * .7, cam[1] + Math.sin(t * .9) * .04, cam[2]);
  camera.lookAt(lerp(LOOK.x, kp.x, f), m.lookY, lerp(LOOK.z, kp.z, f * .5));
  world.update(t); if (locs[loc]) locs[loc].update(t);
  const cap = $('cap'), chip = $('chip'); let cur = null, ci = -1;
  b.chunks.forEach((c, i) => c.forEach(w => { if (t >= w.s && t < w.e + .08) { cur = w; ci = i; } }));
  if (cur) {
    chip.textContent = b.chunks[ci].map(w => w.w).join(' '); chip.style.opacity = 1;
    cap.textContent = cur.w.replace(/[,.:!?]$/g, ''); const k = sstep(0, .12, t - cur.s); cap.style.opacity = 1; cap.style.transform = `scale(${.82 + .18 * k})`;
  } else { cap.style.opacity = 0; chip.style.opacity = 0; }
  renderer.render(scene, camera);
  return bi;
};
window.__x = { camera, renderer, scene, kitten, mama, world, locs, key, hemi, setShield, $ };
window.ready = true;
