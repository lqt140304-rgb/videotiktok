import * as THREE from 'three';

const TL = await (await fetch('build/timeline.json')).json();
const W = innerWidth, H = innerHeight;
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xCFE3D4);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);

// ---------- helpers ----------
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t), sstep = (a, b, x) => ease(clamp((x - a) / (b - a)));
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });

function noiseTex(size, seed, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), d = g.createImageData(size, size); let s = seed;
  for (let i = 0; i < size * size; i++) { s = (s * 1664525 + 1013904223) >>> 0; const v = (s / 4294967296) * 255; d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
const furBump = noiseTex(256, 7, 10), furAlpha = noiseTex(256, 99, 12);
const SHELLS = 7;
const shellMats = [];
for (let i = 1; i <= SHELLS; i++) {
  const k = i / SHELLS;
  shellMats.push(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, alphaMap: furAlpha, alphaTest: .12 + k * .7, transparent: false,
    color: new THREE.Color().setScalar(lerp(.7, 1.0, k)), side: THREE.FrontSide
  }));
}
const furMat = new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: .95, sheen: 1, sheenColor: new THREE.Color(0xFFE2B8), sheenRoughness: .55,
  bumpMap: furBump, bumpScale: 1.2
});
function fuzz(mesh, n = SHELLS) {
  for (let i = 1; i <= n; i++) {
    const s = new THREE.Mesh(mesh.geometry, shellMats[Math.round(i * SHELLS / n) - 1]);
    s.scale.setScalar(1 + i * .0075); mesh.add(s);
  }
  return mesh;
}
function ellG(colorFn) {
  const g = new THREE.SphereGeometry(1, 48, 36), pos = g.attributes.position, col = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { colorFn(c, pos.getX(i), pos.getY(i), pos.getZ(i)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const nz = (x, y, z) => hash(Math.floor(x * 5) * 3.1 + Math.floor(y * 5) * 7.7 + Math.floor(z * 5) * 13.3);
function fur(P, fn, shells = SHELLS) {
  const cA = new THREE.Color(P.main), cB = new THREE.Color(P.dark), cW = new THREE.Color(P.white);
  const m = new THREE.Mesh(ellG((c, x, y, z) => fn(c, x, y, z, cA, cB, cW)), furMat);
  m.castShadow = true; m.receiveShadow = true; return fuzz(m, shells);
}
const ell = (rx, ry, rz, mesh) => { mesh.scale.set(rx, ry, rz); return mesh; };
const soft = (c, r = .6) => std(c, { roughness: r });

// ---------- the cat ----------
const ORANGE = { main: 0xF2A04A, dark: 0xD9812B, white: 0xFFF3E3 };
const CREAM = { main: 0xF7C27B, dark: 0xE8A253, white: 0xFFF6EA };
const GREY = { main: 0x9AA3AD, dark: 0x7F8993, white: 0xEEF0F2 };

function makeCat(P) {
  const g = new THREE.Group();
  const bodyC = (c, x, y, z, A, B, W) => {
    const wv = sstep(-.25, -.55, y) + sstep(.15, .5, z) * sstep(.25, -.15, y);
    const patch = sstep(.52, .62, nz(x * .6, y * .6, z * .6) * .5 + .5 * (Math.sin(x * 2.2 + z) * .5 + .5));
    c.copy(A).lerp(B, patch * .6).lerp(W, clamp(wv));
  };
  const body = fur(P, bodyC); g.add(body);
  const head = new THREE.Group(); g.add(head);
  const headM = fur(P, (c, x, y, z, A, B, W) => {
    const muzzle = sstep(.42, .5, z) * sstep(-.02, -.1, y) + sstep(-.55, -.7, y) * .0;
    const blaze = sstep(.14, .02, Math.abs(x)) * sstep(.35, .6, y) * sstep(.0, .5, z);
    const side = sstep(.45, .8, x) * sstep(.2, -.2, z) * .7;
    c.copy(A).lerp(B, side).lerp(W, clamp(muzzle + blaze * .8));
  });
  ell(.88, .74, .78, headM); head.add(headM);
  const eyes = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.34, .66, 28), soft(P.main, .8)); ear.scale.z = .38; ear.castShadow = true;
    ear.position.set(s * .5, .74, .02); ear.rotation.z = -s * .38; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.22, .46, 24), soft(0xF6A9B4, .8)); inner.scale.z = .3;
    inner.position.set(s * .5 - s * .01, .68, .1); inner.rotation.z = -s * .38; head.add(inner);
    const eye = new THREE.Group(); eye.position.set(s * .37, .1, .76);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0x1a1210, roughness: .15, clearcoat: 1 }));
    ball.scale.set(.17, .2, .12); eye.add(ball);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(s * -.02 + .04, .08, .1); eye.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl2.position.set(-.05, -.07, .11); eye.add(hl2);
    head.add(eye); eyes.push(eye);
    for (let k = 0; k < 3; k++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(.006, .004, .55, 5), soft(0xFFFFFF, .5));
      w.position.set(s * .62, -.16 - k * .05, .55); w.rotation.z = s * (Math.PI / 2 - .12 + k * .13); w.rotation.y = -s * .35; head.add(w);
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.065, 14, 10), soft(0xF49AA8, .4)); nose.scale.set(1.1, .8, .8); nose.position.set(0, -.14, .76); head.add(nose);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(.075, .011, 8, 18, Math.PI), soft(0x6b3b2a, .6));
    m.position.set(s * .075, -.22, .73); m.rotation.z = Math.PI; head.add(m);
  }
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), soft(0x7a2e3a, .5)); mouthO.scale.set(1, 1.2, .5); mouthO.position.set(0, -.28, .68); mouthO.visible = false; head.add(mouthO);
  const paw = (fnW) => ell(.25, .2, .32, fur(P, (c, x, y, z, A, B, W) => c.copy(W), 4));
  const fL = paw(), fR = paw(), hL = ell(.3, .22, .4, fur(P, (c, x, y, z, A, B, W) => c.copy(W).lerp(A, sstep(.3, .9, y)), 4)), hR = ell(.3, .22, .4, fur(P, (c, x, y, z, A, B, W) => c.copy(W).lerp(A, sstep(.3, .9, y)), 4));
  const thL = ell(.5, .5, .55, fur(P, bodyC, 5)), thR = ell(.5, .5, .55, fur(P, bodyC, 5));
  g.add(fL, fR, hL, hR, thL, thR);
  const tail = [];
  for (let i = 0; i < 9; i++) {
    const s = fur(P, (c, x, y, z, A, B, W) => c.copy(i > 6 ? W : (i % 3 == 2 ? B : A)), 3); s.scale.setScalar(lerp(.2, .13, i / 8)); g.add(s); tail.push(s);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: 0x3b2a1a, transparent: true, opacity: .16 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01; g.add(shadow);

  return {
    group: g, head, mouthO,
    animate(t, o = {}) {
      const lie = o.lie || 0, bob = o.bob || 0, br = Math.sin(t * 2.6) * .02;
      g.position.y = (o.y ?? .3) + bob;
      body.scale.set(.95, lerp(.85, .5, lie) * (1 + br), lerp(1.0, 1.3, lie)); body.position.set(0, lerp(.85, .52, lie), lerp(-.1, 0, lie));
      head.position.set(0, lerp(1.95, .95, lie) + br, lerp(.35, 1.3, lie));
      head.rotation.set((o.pitch || 0) + lie * .25 + Math.sin(t * .8) * .02, (o.yaw || 0) + Math.sin(t * .6) * .06, (o.tilt || 0) + Math.sin(t * .9) * .03);
      head.scale.setScalar(1 + br);
      const blink = (t % 3.3) < .11 ? .08 : 1, open = clamp((o.eye ?? 1) * blink, .06, 1.15);
      for (const e of eyes) e.scale.set(1, open, 1);
      mouthO.visible = !!o.mouth;
      fL.position.set(-.36, .2, lerp(.78, 1.35, lie)); fR.position.set(.36, .2, lerp(.78, 1.35, lie));
      hL.position.set(-.72, .2, lerp(.15, .35, lie)); hR.position.set(.72, .2, lerp(.15, .35, lie));
      thL.position.set(-.68, lerp(.58, .45, lie), -.18); thR.position.set(.68, lerp(.58, .45, lie), -.18);
      const sp = o.wag ?? 2.2, amp = o.tailAmp ?? .55;
      tail.forEach((s, i) => {
        const u = i / 8;
        s.position.set(Math.sin(t * sp - u * 2.4) * amp * u + lerp(.1, .5, lie) * u, lerp(.32, .22, lie) + u * lerp(1.25, .25, lie), -.85 - u * .8);
      });
      g.rotation.y = o.rot || 0;
    }
  };
}

// ---------- world ----------
const key = new THREE.DirectionalLight(0xFFE4C2, 2.8); key.position.set(4, 9, 6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -9; key.shadow.camera.right = 9; key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
key.shadow.bias = -.0006; key.shadow.radius = 7; scene.add(key);
scene.add(new THREE.HemisphereLight(0xFFF3E0, 0xC9A57A, 1.15));
const fill = new THREE.DirectionalLight(0xBFD8FF, .7); fill.position.set(-6, 4, 3); scene.add(fill);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), std(0xE6CFA7, { roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const planks = new THREE.Group(); for (let i = -20; i < 20; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(60, .004, .02), std(0xCFB285)); l.position.set(0, .003, i * 1.1); planks.add(l); } scene.add(planks);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), std(0xBFDCCB, { roughness: 1 })); wall.position.set(0, 10, -6); wall.receiveShadow = true; scene.add(wall);
const base = new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, .1), std(0xF3E6CF)); base.position.set(0, .6, -5.95); scene.add(base);
const cab = new THREE.Group(); {
  const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 1.6), soft(0xD99A55, .7)); b.position.y = 1.3; b.castShadow = b.receiveShadow = true; cab.add(b);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(3.0, .7, .05), soft(0xE7B16F, .7)); d.position.set(0, .55 + i * .8, .82); cab.add(d); const k = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), soft(0x7a4b25, .4)); k.position.set(0, .55 + i * .8, .88); cab.add(k); }
  cab.position.set(-5.2, 0, -4.9); scene.add(cab);
}
const plantPot = new THREE.Group(); {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.35, .27, .5, 20), soft(0xC9714A)); p.position.y = 2.85; plantPot.add(p);
  for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), soft(0x6FAE72)); l.scale.set(.5, 1.4, .2); l.position.set(Math.sin(i) * .2, 3.4 + (i % 2) * .15, Math.cos(i) * .1); l.rotation.z = Math.sin(i * 2) * .5; plantPot.add(l); }
  plantPot.position.set(-5.2, 0, -4.9); scene.add(plantPot);
}
const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, .02, 60), soft(0xF3D6B8, 1)); rug.position.y = .012; rug.receiveShadow = true; scene.add(rug);
const nest = new THREE.Group(); {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, .38, 20, 56), soft(0xF8E5C8, 1)); ring.rotation.x = Math.PI / 2; ring.position.y = .38; ring.castShadow = ring.receiveShadow = true;
  const cush = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, .3, 48), soft(0xFFD9C4, 1)); cush.position.y = .16; cush.receiveShadow = true;
  nest.add(ring, cush); scene.add(nest);
}
const box = new THREE.Group(); {
  const m = soft(0xC99A62, 1);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(4.4, .15, 4), m); bot.position.y = .08;
  const bk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.6, .15), m); bk.position.set(0, .8, -2);
  const lf = new THREE.Mesh(new THREE.BoxGeometry(.15, 1.6, 4), m); lf.position.set(-2.2, .8, 0);
  const rt = lf.clone(); rt.position.x = 2.2; const fr = new THREE.Mesh(new THREE.BoxGeometry(4.4, .9, .15), m); fr.position.set(0, .45, 2);
  [bot, bk, lf, rt, fr].forEach(x => { x.castShadow = x.receiveShadow = true; box.add(x); }); scene.add(box);
}
const kitten = makeCat(ORANGE); scene.add(kitten.group);
const mama = makeCat(CREAM); mama.group.scale.setScalar(1.1); scene.add(mama.group);
const stranger = makeCat(GREY); scene.add(stranger.group);

// shield
const shieldMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.FrontSide,
  uniforms: { uS: { value: 1 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0xFFC94D) } },
  vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform float uS,uT; uniform vec3 uCol; varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float rim=pow(f,2.2); float hex=.5+.5*sin(vP.y*9.+uT*1.5)*sin(vP.x*9.)*sin(vP.z*9.); float a=(rim*.85+.07+hex*.06*rim)*uS; gl_FragColor=vec4(uCol*(1.+rim*.6),clamp(a,0.,.9)); }'
});
const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), shieldMat); shield.scale.set(2.7, 2.7, 2.7); scene.add(shield);

// viruses
const VCOL = [0xB06AD8, 0x6BC96B, 0xEF6A9C];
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
const viruses = Array.from({ length: 7 }, (_, i) => { const v = makeVirus(VCOL[i % 3]); scene.add(v); return v; });

// syringe + hand
const syringe = new THREE.Group(); {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xE8F6FF, transparent: true, opacity: .45, roughness: .1 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1.3, 24), glass); barrel.rotation.x = Math.PI / 2;
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .95, 20), new THREE.MeshStandardMaterial({ color: 0xFFA23A, emissive: 0xFF8A00, emissiveIntensity: .55 })); liq.rotation.x = Math.PI / 2; liq.position.z = .1;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .8, 10), soft(0xDDE6EE, .4)); rod.rotation.x = Math.PI / 2; rod.position.z = -.85;
  const th = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .06, 20), soft(0x4C9AD9, .4)); th.rotation.x = Math.PI / 2; th.position.z = -1.28;
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .06, 20), glass); fl.rotation.x = Math.PI / 2; fl.position.z = -.62;
  const nd = new THREE.Mesh(new THREE.CylinderGeometry(.012, .03, .55, 8), new THREE.MeshStandardMaterial({ color: 0xDDDDDD, metalness: .8, roughness: .25 })); nd.rotation.x = -Math.PI / 2; nd.position.z = .92;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .15, 10), soft(0xF0F0F0, .4)); hub.rotation.x = -Math.PI / 2; hub.position.z = .68;
  syringe.add(barrel, liq, rod, th, fl, nd, hub); syringe.traverse(o => o.castShadow = true); scene.add(syringe);
  syringe.userData = { liq, cap: null };
}
const hand = new THREE.Group(); {
  const skin = soft(0xF2BE98, .7), sleeve = soft(0x7CCBC0, .8);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), skin); palm.scale.set(.42, .3, .5); hand.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .32, 6, 10), skin); f.rotation.x = Math.PI / 2; f.position.set(-.27 + i * .18, -.1, .5); hand.add(f); }
  const tb = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .3, 6, 10), skin); tb.rotation.set(0, 0, -1); tb.position.set(.42, .12, .1); hand.add(tb);
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .9, 20), sleeve); wr.rotation.x = Math.PI / 2; wr.position.z = -.75; hand.add(wr);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, 3, 20), sleeve); arm.rotation.x = Math.PI / 2; arm.position.z = -2.6; hand.add(arm);
  hand.traverse(o => o.castShadow = true); scene.add(hand);
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function sprite(draw, w = 256, h = 256, sc = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(w, h, draw), transparent: true, depthTest: false })); s.scale.set(sc * w / h, sc, 1); s.renderOrder = 10; return s; }
const FONT = '800 {S}px "Be Vietnam Pro","Nunito","DejaVu Sans",sans-serif';
// calendar
const cal = new THREE.Group(); const stamps = [], slots = [];
{
  const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.7, .2), soft(0xC98F58, .8)); b.castShadow = b.receiveShadow = true; cal.add(b);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.3, .06), soft(0xFFF3DD, .9)); inner.position.z = .12; cal.add(inner);
  const labels = [['8', 'tuần'], ['12', 'tuần'], ['16', 'tuần']];
  labels.forEach((l, i) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, .08, 36), soft(0xFFFFFF, .6)); s.rotation.x = Math.PI / 2; s.position.set(-2.1 + i * 2.1, 0, .2); cal.add(s); slots.push(s);
    const sp = sprite((g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#6b4a2b'; g.font = FONT.replace('{S}', 110); g.fillText(l[0], w / 2, 130); g.font = FONT.replace('{S}', 52); g.fillText(l[1], w / 2, 190); }, 256, 256, 1.6);
    sp.position.set(-2.1 + i * 2.1, 0, .35); cal.add(sp);
    const st = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .1, 36), soft(0x58C06B, .5)); disc.rotation.x = Math.PI / 2; st.add(disc);
    const ck = sprite((g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 34; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(60, 135); g.lineTo(110, 185); g.lineTo(200, 75); g.stroke(); }, 256, 256, 1.4); ck.position.z = .1; st.add(ck);
    st.position.set(-2.1 + i * 2.1, 0, .3); cal.add(st); stamps.push(st);
  });
  cal.position.set(0, 3.8, -5.5); scene.add(cal);
}
// window + no sign
const win = new THREE.Group(); {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.MeshBasicMaterial({ color: 0xA6DDF2 })); sky.position.z = -.02;
  const hill = new THREE.Mesh(new THREE.CircleGeometry(3, 40), new THREE.MeshBasicMaterial({ color: 0x8FCB8B })); hill.position.set(1.2, -2.6, -.01); hill.scale.y = .6;
  const fm = soft(0xF6EEE0, .7); const fr = [[5.4, .25, 0, 2.1], [5.4, .25, 0, -2.1], [.25, 4.4, 2.6, 0], [.25, 4.4, -2.6, 0], [.18, 4, 0, 0]];
  win.add(sky, hill); fr.forEach(([w, h, x, y]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .25), fm); f.position.set(x, y, .05); win.add(f); });
  win.position.set(2.8, 3.8, -5.7); scene.add(win);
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

const optional = [mama.group, stranger.group, shield, ...viruses, syringe, hand, cal, win, nope, shoe, ...qs, ...zs, ...hearts, ...sparks, ...milk, hypo, hypoV, nest, box, rug, kitten.group, cab, plantPot];

// ---------- shots ----------
const C = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));
function sparkle(t, c, r, n = 20, sz = 1) { for (let i = 0; i < n; i++) { const s = sparks[i]; s.visible = true; const a = hash(i) * 6.28 + t * (.4 + hash(i + 9) * .6), h = (t * .3 + hash(i + 3)) % 1; s.position.set(c[0] + Math.cos(a) * r * (.6 + hash(i + 5) * .5), c[1] + (h - .3) * r * 1.4, c[2] + Math.sin(a) * r * (.6 + hash(i + 5) * .5)); s.scale.setScalar((1 - Math.abs(h - .5) * 2) * sz + .2); } }
function showHearts(t, c, n = 6) { for (let i = 0; i < n; i++) { const h = hearts[i], u = (t * .35 + hash(i) * 1) % 1; h.visible = true; h.position.set(c[0] + Math.sin(i * 2 + t) * .8 + (hash(i + 4) - .5) * 1.6, c[1] + u * 2.2, c[2]); h.material.opacity = 1 - u; h.scale.setScalar(.6 + .4 * Math.sin(u * 3.1) ); } }
function virusAt(i, x, y, z, t, s = 1) { const v = viruses[i]; v.visible = true; v.position.set(x, y + Math.sin(t * 2.4 + i * 1.7) * .12, z); v.scale.setScalar(s); v.rotation.y = Math.sin(t * .8 + i) * .5; v.rotation.x = Math.sin(t * 1.1 + i) * .15; }
function placeSyringe(x, y, z, ry, rx = 0, s = 1) { syringe.visible = true; syringe.position.set(x, y, z); syringe.rotation.set(rx, ry, 0); syringe.scale.setScalar(s); }
function placeHand(x, y, z, ry) { hand.visible = true; hand.scale.setScalar(.9); hand.position.set(x, y, z); hand.rotation.set(0, ry, 0); }
const SIT = (t, o = {}) => kitten.animate(t, o);
const SH = {}; // id -> {cam:[from,to], fn}
const shotMeta = {};
function shot(id, camA, camB, fn) { shotMeta[id] = { camA, camB, fn }; }
const setShield = (v, t) => { shield.visible = v > .01; shieldMat.uniforms.uS.value = v; shieldMat.uniforms.uT.value = t; shield.position.set(0, 1.35, .2); const k = lerp(2.5, 2.8, clamp(v)); shield.scale.setScalar(k); };
const metered = v => { $('meter').style.opacity = 1; $('meter').querySelector('.fill').style.width = Math.round(clamp(v) * 100) + '%'; };

shot('hook', [1.5, 2.4, 8.5, 0, 1.7, 0], [0, 2.0, 5.8, 0, 1.7, 0], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true;
  SIT(t, { bob: Math.abs(Math.sin(lt * 3.2)) * .22 * (1 - sstep(2.5, 3.5, lt)), wag: 5, tailAmp: .9, mouth: lt % 2 < .8 }); showHearts(t, [1.6, 2.6, .8], 3);
});
shot('mom', [-1.5, 2.8, 14.5], [-.5, 2.6, 13], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = mama.group.visible = cab.visible = plantPot.visible = true;
  kitten.group.position.set(1.9, 0, .8); kitten.group.scale.setScalar(.55); SIT(t, { eye: .8, rot: -.9, pitch: .1 });
  mama.group.position.set(-1.1, 0, -.2); mama.group.rotation.y = 1.35; mama.animate(t, { lie: 1, eye: .5, wag: 1, tailAmp: .2, yaw: .4, pitch: .3 });
  for (let i = 0; i < 14; i++) { const u = (t * .22 + i / 14) % 1, m = milk[i]; m.visible = true; const a = V(.2, 1.0, .2), b = V(1.7, 1.1, .8); m.position.lerpVectors(a, b, u); m.position.y += Math.sin(u * Math.PI) * 1.0; m.scale.setScalar(.7 + Math.sin(u * Math.PI)); m.material.opacity = Math.sin(u * Math.PI); }
  showHearts(t, [-1.6, 3.3, .2], 3);
});
shot('shield', [0, 2.7, 11.5], [2.2, 2.5, 10.2], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { yaw: .15, tailAmp: .4 });
  setShield(sstep(0, .25, p) * 1, t); sparkle(t, [0, 1.4, .2], 2.6, 26, 1.1);
});
shot('fade', [0, 2.7, 11], [0, 2.6, 10], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { eye: .9 });
  const s = lerp(1, .32, ease(p)); setShield(s, t); metered(s); sparkle(t, [0, 1.4, .2], 2.6, Math.round(24 * s), s);
});
shot('two', [3, 2.8, 10], [1, 2.4, 8.2], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { eye: 1.1, yaw: -.12, tailAmp: .3, wag: 1.2 });
  setShield(.3, t); metered(.3);
  virusAt(0, lerp(-6, -3.2, sstep(.3, 1, p)), 1.9, 1.2, t, .6); virusAt(1, lerp(6, 3.6, sstep(.4, 1, p)), 1.4, 2, t, .6);
});
shot('virus', [0, 1.9, 10], [0, 1.9, 9.7], (lt, p, t) => {
  rug.visible = cab.visible = plantPot.visible = true;
  virusAt(0, -1.5, 1.9, 0, t, .7); virusAt(1, 0, 1.9, 0, t + 1, .7); virusAt(2, 1.5, 1.9, 0, t + 2, .7);
  [0, 1, 2].forEach(i => { $('stage').querySelectorAll('.vlabel')[i].style.opacity = sstep(.18 + i * .25, .26 + i * .25, p); });
});
shot('spread', [1.5, 2.8, 12], [-1, 2.5, 10.5], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = shoe.visible = true; SIT(t, { yaw: .25, eye: 1.1, tailAmp: .3, wag: 1.4 });
  shoe.position.set(-4.2, 0, 2.4); shoe.rotation.y = .6; setShield(.28, t);
  for (let i = 0; i < 5; i++) { const u = clamp((lt * .38 - i * .13) % 1.2); const a = V(-4.2, 1.2, 2.4), b = V(-.8, 1.0, 1.2); const v = viruses[i]; virusAt(i, lerp(a.x, b.x, u) + (i - 2) * .12, lerp(a.y, b.y, u) + Math.sin(Math.min(u, 1) * Math.PI) * 1.6, lerp(a.z, b.z, u) + (i - 2) * .35, t, .5); }
});
shot('weak', [0, 2.1, 8.6], [-.2, 1.9, 7.2], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true;
  SIT(t, { eye: .55, pitch: .28, tilt: .12 + Math.sin(t * 30) * .01, tailAmp: .1, wag: .6 }); kitten.group.position.x = Math.sin(t * 38) * .015;
  setShield(.18, t); virusAt(0, -2.6, 2.2, 1.2, t, .6); virusAt(1, 2.7, 1.6, 1.8, t, .6); virusAt(2, .9, 3.3, 1.4, t, .5); virusAt(3, -1.8, .8, 2.2, t, .5);
  kitten.group.position.y = 0;
});
shot('stray', [-3.5, 3.2, 11.5], [-1.5, 2.6, 9.5], (lt, p, t) => {
  box.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { yaw: .3, pitch: .15, eye: 1.05, tilt: .1 });
  kitten.group.position.set(0, 0, 0); qs.forEach((q, i) => { q.visible = true; q.position.set(-1.8 + i * 1.8, 4.1 + Math.sin(t * 2 + i) * .2, .5); q.scale.setScalar(1.1 + .1 * Math.sin(t * 3 + i)); });
});
shot('vaccine', [0, 2.3, 8.6], [0, 2.1, 7.4], (lt, p, t) => {
  rug.visible = cab.visible = plantPot.visible = true;
  placeSyringe(0, 1.5 + Math.sin(t * 1.6) * .08, 0, 1.2, 0, 1.15); syringe.rotation.x = -.15;
  hypo.visible = hypoV.visible = true; hypo.position.set(0, 3.5, 0); hypo.scale.setScalar(.85); hypoV.position.copy(hypo.position); hypoV.scale.setScalar(.42); hypoV.rotation.y = Math.sin(t) * .6;
  sparkle(t, [-.2, 1.7, 0], 1.3, 12, .6);
});
shot('dose1', [1.2, 2.8, 11.5], [.6, 2.6, 10.6], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = cal.visible = true; SIT(t, { yaw: .2, eye: .95, tailAmp: .25 });
  const ap = sstep(.15, .55, p); const cx = lerp(4.6, 1.3, ap) + Math.sin(lt * 5) * .03 * (1 - ap);
  kitten.group.position.x = -1; shield.position.x = -1;
  placeHand(cx + .9, 2.1, .8, -1.5); placeSyringe(cx, 2.1, .8, -1.5, 0, 1);
  cal.position.set(-.6, 4.8, -5.5); cal.scale.setScalar(.6);
  const st = ease(clamp((p - .72) / .12)); stamps[0].visible = st > 0; stamps[0].scale.setScalar(lerp(1.8, 1, st)); stamps[1].visible = stamps[2].visible = false;
  setShield(lerp(.3, .55, sstep(.72, 1, p)), t); shield.position.x = -1; if (p > .72) sparkle(t, [-1, 1.4, .2], 2.6, 16, .8);
});
shot('why', [0, 2.8, 11], [0, 2.6, 9.6], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { eye: 1, yaw: .2 }); setShield(.55, t);
  for (let i = 0; i < 12; i++) { const u = (lt * .45 + i / 12) % 1, s = sparks[i]; s.visible = true; const a = i * .7; s.position.set(Math.cos(a) * 1.0 + 5 * (1 - u) * (i % 2 ? 1 : -1), 3 + Math.sin(a) * .8, 1.2 + (u) * 0); if (u > .86) s.position.x = (i % 2 ? 1 : -1) * (2.9 + (u - .86) * 14); s.scale.setScalar(1.4); s.material.color.set(0xFF9A2E); }
  placeSyringe(-4.4, 3.3, 1.2, Math.PI / 2, 0, 1.3);
});
shot('dose2', [0, 3.2, 12], [0, 3.4, 10.4], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = cal.visible = true; SIT(t, { eye: 1, wag: 2.6 });
  cal.position.set(0, 4.75, -5.5); cal.scale.setScalar(.72); stamps[0].visible = true; stamps[1].visible = p > .55; stamps[2].visible = false;
  stamps[1].scale.setScalar(lerp(1.8, 1, ease(clamp((p - .55) / .12)))); setShield(lerp(.55, .8, sstep(.55, .9, p)), t);
});
shot('final', [0, 3.1, 12], [0, 3.0, 10.6], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = cal.visible = true; SIT(t, { bob: Math.abs(Math.sin(lt * 3)) * .2 * sstep(.45, .6, p), wag: 4.5, tailAmp: .8, mouth: p > .5 });
  cal.position.set(0, 4.75, -5.5); cal.scale.setScalar(.72); stamps[0].visible = stamps[1].visible = true; const s3 = ease(clamp((p - .45) / .12)); stamps[2].visible = s3 > 0; stamps[2].scale.setScalar(lerp(1.8, 1, s3));
  setShield(lerp(.8, 1, sstep(.45, .8, p)), t); if (p > .45) sparkle(t, [0, 1.4, .2], 2.7, 30, 1.2); if (p > .5) showHearts(t, [0, 3.4, .8], 5);
});
shot('rabies', [-3, 2.8, 11.5], [-1, 2.6, 10.2], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = cal.visible = true; SIT(t, { yaw: -.12, eye: 1 }); setShield(.9, t);
  cal.position.set(0, 4.75, -5.5); cal.scale.setScalar(.72); stamps.forEach((s, i) => s.visible = i == 0); slots.forEach((s, i) => s.material.color.set(i > 0 ? 0xFFD3D3 : 0xFFFFFF));
  placeSyringe(1.7, 2.0 + Math.sin(t * 1.5) * .08, 1.6, -.6, 0, .6); syringe.userData.liq.material.color.set(0xFF5A6A); syringe.userData.liq.material.emissive.set(0xE03050);
});
shot('home', [-1, 3, 12], [1, 3.1, 10.8], (lt, p, t) => {
  rug.visible = cab.visible = plantPot.visible = win.visible = kitten.group.visible = stranger.group.visible = nope.visible = true;
  win.position.set(1.2, 4.6, -5.7); win.scale.setScalar(.6); kitten.group.position.set(-.5, 0, 1.5); kitten.group.scale.setScalar(.9); SIT(t, { yaw: .3, eye: 1.05, tailAmp: .3, wag: 1.8 });
  stranger.group.position.set(1.2, 3.5, -5.3); stranger.group.scale.setScalar(.34); stranger.animate(t, { wag: 1.5 }); nope.position.set(1.2, 4.6, -5.4); nope.scale.setScalar(.6 * (1 + .05 * Math.sin(t * 3))); setShield(.95, t); shield.position.set(-.5, 1.35, 1.5); shield.scale.multiplyScalar(.9);
});
shot('after', [-1.5, 2.6, 9.2], [-.5, 2.3, 8.2], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = hand.visible = true;
  kitten.group.position.set(0, .2, .2); SIT(t, { lie: 1, eye: .3 + .1 * Math.sin(t), wag: .8, tailAmp: .15 });
  placeHand(2.0, 1.7 + Math.sin(t * 1.4) * .15, 2.4, -1.2); hand.rotation.set(.6, -1.6, 0); zs.forEach((z, i) => { const u = (t * .3 + i / 3) % 1; z.visible = true; z.position.set(1.0 + i * .4, 2.6 + u * 1.8, 1.4); z.scale.setScalar(.6 + u * .6); z.material.opacity = 1 - u; }); showHearts(t, [0, 2.2, 1.6], 3); setShield(.9, t);
});
shot('vet', [0, 2.9, 11], [0, 2.8, 9.8], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = hand.visible = true; SIT(t, { yaw: .15, pitch: -.1, eye: 1.05 });
  placeHand(2.2, 2.6, 2.2, -1.3); hand.rotation.set(-.4, -1.4, 0); showHearts(t, [-1.2, 3.4, .8], 2);
  cal.visible = true; cal.position.set(-1.4, 4.8, -5.5); cal.scale.setScalar(.5);
});
shot('recap', [0, 3.2, 12], [0, 3.4, 10.8], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = cal.visible = true; SIT(t, { bob: Math.abs(Math.sin(lt * 2.6)) * .12, wag: 3.6, tailAmp: .7, mouth: true });
  cal.position.set(0, 4.75, -5.5); cal.scale.setScalar(.72); [0, 1, 2].forEach(i => { const q = ease(clamp((p - (.12 + i * .28)) / .08)); stamps[i].visible = q > 0; stamps[i].scale.setScalar(lerp(1.8, 1, q)); slots[i].material.color.set(0xFFFFFF); });
  setShield(sstep(.1, .9, p) * .6 + .4, t); sparkle(t, [0, 1.4, .2], 2.7, Math.round(30 * p), 1);
});
shot('outro', [0, 2.4, 9], [0, 2.2, 6.8], (lt, p, t) => {
  nest.visible = rug.visible = kitten.group.visible = cab.visible = plantPot.visible = true; SIT(t, { wag: 3, mouth: lt % 3 < 1.6, tilt: .12, bob: Math.max(0, Math.sin(lt * 4)) * .08 }); setShield(.9, t); showHearts(t, [0, 3.3, .8], 6);
  $('end').style.opacity = sstep(.15, .3, p);
});

// ---------- timeline ----------
const beats = TL.beats, TOTAL = TL.total + 3;
beats.forEach((b, i) => { b.next = i + 1 < beats.length ? beats[i + 1].start : TOTAL; b.s0 = i === 0 ? 0 : b.start - .35; });
function chunks(words) { const out = []; let i = 0; while (i < words.length) { let n = 3; if (words.length - i === 4) n = 2; if (words.length - i - n === 1) n++; out.push(words.slice(i, i + n)); i += n; } return out; }
beats.forEach(b => { b.chunks = chunks(b.words); });

window.TOTAL = TOTAL;
window.renderAt = (t) => {
  let bi = beats.findIndex((b, i) => t >= (i === 0 ? 0 : b.s0) && t < b.next - (i + 1 < beats.length ? .35 : 0)); if (bi < 0) bi = beats.length - 1;
  const b = beats[bi], s0 = bi === 0 ? 0 : b.s0, e0 = bi + 1 < beats.length ? b.next - .35 : TOTAL;
  optional.forEach(o => o.visible = false);
  kitten.group.position.set(0, 0, 0); kitten.group.scale.setScalar(1); kitten.group.rotation.set(0, 0, 0);
  mama.group.rotation.set(0, 0, 0); stranger.group.scale.setScalar(1); cal.scale.setScalar(1); cal.position.set(0, 3.8, -5.5);
  win.position.set(2.8, 3.8, -5.7); win.scale.setScalar(1); shoe.position.set(0, 0, 0); syringe.userData.liq.material.color.set(0xFFA23A); syringe.userData.liq.material.emissive.set(0xFF8A00);
  sparks.forEach(s => s.material.color.set(0xFFE27A)); stamps.forEach(x => x.scale.setScalar(1)); hypo.scale.setScalar(1); hypoV.scale.setScalar(1); nope.scale.setScalar(1); shield.position.set(0, 1.35, .2); slots.forEach(s => s.material.color.set(0xFFFFFF)); hand.rotation.set(0, 0, 0);
  $('meter').style.opacity = 0; $('end').style.opacity = 0; document.querySelectorAll('.vlabel').forEach(e => e.style.opacity = 0);
  const m = shotMeta[b.shot], lt = t - s0, dur = e0 - s0, p = clamp(lt / dur);
  const cam = C(m.camA, m.camB, ease(p)); const sw = Math.sin(t * .7) * .06;
  camera.position.set(cam[0] + sw, cam[1] + Math.sin(t * .9) * .04, cam[2]); camera.lookAt(m.camA.length > 3 ? V(...C(m.camA.slice(3), m.camB.slice(3), ease(p))) : V(0, 1.6, 0));
  if (m.camA.length <= 3) camera.lookAt(0, 1.7, 0);
  m.fn(lt, p, t);
  // captions
  const cap = $('cap'), chip = $('chip'); let cur = null, ci = -1;
  b.chunks.forEach((c, i) => c.forEach(w => { if (t >= w.s && t < w.e + .08) { cur = w; ci = i; } }));
  if (cur) {
    chip.textContent = b.chunks[ci].map(w => w.w).join(' '); chip.style.opacity = 1;
    cap.textContent = cur.w.replace(/[,.:!?]$/g, ''); const k = sstep(0, .12, t - cur.s); cap.style.opacity = 1; cap.style.transform = `scale(${.82 + .18 * k})`;
  } else { cap.style.opacity = 0; chip.style.opacity = 0; }
  renderer.render(scene, camera);
  return bi;
};
window.ready = true;
