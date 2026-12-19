import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildWorld } from './world.js';
import { makeBinC, makeBaTuC, makeAnhHaiC, makeVillager, setSole } from './chiikawa.js';
import { createSandals } from './sandals.js';

const Q = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 160);

// ----- ánh sáng và buổi trong ngày -----
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const hemi = new THREE.HemisphereLight(0x4a5a9a, 0x1a1a2a, 0.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 22, bottom: -12, near: 1, far: 90 });
sun.target.position.set(0, 0, 14); scene.add(sun, sun.target);
const world = buildWorld(); scene.add(world.root);

const C = (h) => new THREE.Color(h);
const TOD = {
  night: { top: '#060a1c', bot: '#1c2756', fog: '#0b1030', fogD: 0.014, sunC: '#9db4ff', sunI: 1.5, sunP: [-9, 16, 8], hemiS: '#4a5a9a', hemiG: '#1c1a2c', hemiI: 0.6, win: 1.6, bulb: 1, exp: 1.0, env: 0.3, moon: 1 },
  dusk:  { top: '#35295a', bot: '#e5905a', fog: '#5a3a50', fogD: 0.008, sunC: '#ffb070', sunI: 1.5, sunP: [10, 5, 6], hemiS: '#9a80b0', hemiG: '#6a4a3a', hemiI: 0.5, win: 1.0, bulb: 0.8, exp: 0.85, env: 0.3, moon: 0 },
  dawn:  { top: '#5a72b8', bot: '#ffc79a', fog: '#c9a0a0', fogD: 0.01, sunC: '#ffd2a0', sunI: 3.0, sunP: [9, 6, -8], hemiS: '#a0b4e0', hemiG: '#8a6a5a', hemiI: 1.0, win: 0.4, bulb: 0.4, exp: 1.05, env: 0.7, moon: 0 },
  day:   { top: '#4a90e0', bot: '#cfe6ff', fog: '#cfe0f0', fogD: 0.006, sunC: '#fff0d8', sunI: 3.4, sunP: [8, 10, 4], hemiS: '#b8d4ff', hemiG: '#c8a888', hemiI: 1.2, win: 0.1, bulb: 0.25, exp: 1.0, env: 0.9, moon: 0 },
};
const bgCanvas = document.createElement('canvas'); bgCanvas.width = 4; bgCanvas.height = 256;
const bgTex = new THREE.CanvasTexture(bgCanvas); bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex; scene.fog = new THREE.FogExp2(0x0b1030, 0.012);
function setTOD(a, b = a, k = 0) {
  const A = TOD[a], B = TOD[b], L = (x, y) => x + (y - x) * k, LC = (x, y) => C(x).lerp(C(y), k);
  const g = bgCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#' + LC(A.top, B.top).getHexString()); gr.addColorStop(1, '#' + LC(A.bot, B.bot).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); bgTex.needsUpdate = true;
  scene.fog.color.copy(LC(A.fog, B.fog)); scene.fog.density = L(A.fogD, B.fogD);
  sun.color.copy(LC(A.sunC, B.sunC)); sun.intensity = L(A.sunI, B.sunI);
  sun.position.set(L(A.sunP[0], B.sunP[0]), L(A.sunP[1], B.sunP[1]), L(A.sunP[2], B.sunP[2]) + 14);
  hemi.color.copy(LC(A.hemiS, B.hemiS)); hemi.groundColor.copy(LC(A.hemiG, B.hemiG)); hemi.intensity = L(A.hemiI, B.hemiI);
  world.windowLit.forEach((m) => { m.emissiveIntensity = L(A.win, B.win); });
  world.lampMats.forEach((m) => { m.emissiveIntensity = 0.25 + 0.5 * L(A.win, B.win) / 1.6; });
  const bl = L(A.bulb, B.bulb); world.bulbMats.forEach((m) => m.color.setScalar(0.35 + 0.65 * bl).multiply(C(m.userData.base ?? (m.userData.base = m.color.getHex()))));
  world.warmLights.forEach((l) => { l.userData.i0 ??= l.intensity; l.intensity = l.userData.i0 * bl; });
  world.candleLights.forEach((l) => { l.userData.i0 ??= l.intensity; l.intensity = l.userData.i0 * (0.4 + 0.6 * bl); });
  world.moon.visible = L(A.moon, B.moon) > 0.5;
  renderer.toneMappingExposure = L(A.exp, B.exp); scene.environmentIntensity = L(A.env, B.env);
}
setTOD('night');

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.7, 0.9));
composer.addPass(new OutputPass());


// ================== DIỄN VIÊN ==================
const actors = { bin: makeBinC(), batu: makeBaTuC(), hai: makeAnhHaiC() };
for (let i = 0; i < 8; i++) actors['v' + i] = makeVillager(i);
const sandals = createSandals(scene);
Object.values(actors).forEach((a) => {
  scene.add(a); a.userData.s0 = a.scale.x;
  ['footL', 'footR'].forEach((n) => { a.getObjectByName(n).getObjectByName('shoe').visible = false; });
  a.userData.f = { L: a.getObjectByName('footL'), R: a.getObjectByName('footR'), aL: a.getObjectByName('armL'), aR: a.getObjectByName('armR'), head: a.getObjectByName('head') };
});
setSole(actors.hai, -1, 0xe44a4a);

// tư thế theo chế độ và pha
function pose(a, m, ph, t) {
  const F = a.userData.f, s0 = a.userData.s0; let S = 0, K = 0, lean = 0, bob = 0, az = 0.7;
  F.L.position.set(F.L.position.x, 0, 0); F.R.position.set(F.R.position.x, 0, 0); F.aL.rotation.set(0, 0, -0.7); F.aR.rotation.set(0, 0, 0.7);
  const rest = a.userData.restZ ?? [F.aL.userData.rest, F.aR.userData.rest];
  a.userData.restZ = rest; F.aL.rotation.z = rest[0]; F.aR.rotation.z = rest[1];
  if (m === 'walk') { S = 0.13; K = 0.55; bob = 0.02; }
  else if (m === 'run') { S = 0.27; K = 1.0; lean = 0.2; bob = 0.07; }
  else if (m === 'slide') { S = 0; lean = 0.18; F.aL.rotation.z = -1.5; F.aR.rotation.z = 1.5; F.aL.rotation.x = -0.4; F.aR.rotation.x = -0.4; }
  else if (m === 'scared') { F.aL.rotation.z = -2.4 + Math.sin(t * 30) * 0.06; F.aR.rotation.z = 2.4 - Math.sin(t * 31) * 0.06; bob = Math.abs(Math.sin(t * 18)) * 0.02; }
  else if (m === 'point') { F.aR.rotation.set(-1.45, 0, 0.12); }
  else if (m === 'wave') { F.aR.rotation.z = 2.4 + Math.sin(t * 7) * 0.2; }
  else if (m === 'cheer') { F.aL.rotation.z = -2.5; F.aR.rotation.z = 2.5; bob = Math.abs(Math.sin(t * 6)) * 0.08; }
  else if (m === 'kick') { const k = Math.sin(ph) ; F.R.position.z = 0.22 * k; F.R.position.y = Math.max(0, k) * 0.12; }
  else if (m === 'look') { F.head.rotation.x = -0.25; }
  else if (m === 'down') { F.head.rotation.x = 0.35; }
  const sw = Math.sin(ph) * S;
  if (S) { F.L.position.z = sw; F.R.position.z = -sw; F.L.position.y = Math.max(0, Math.cos(ph)) * S * 0.7; F.R.position.y = Math.max(0, -Math.cos(ph)) * S * 0.7; F.aL.rotation.x = sw * K * 3; F.aR.rotation.x = -sw * K * 3; }
  if (m === 'idle' || m === 'look' || m === 'down') { a.scale.y = s0 * (1 + Math.sin(t * 2.4 + a.id) * 0.012); } else a.scale.y = s0;
  if (m !== 'look' && m !== 'down') F.head.rotation.x = 0;
  a.rotation.x = lean; a.userData.bob = bob;
}
// đường đi: [t, x, z, yaw, mode]
const FACE_DOOR = Math.PI, FACE_ALLEY = 0;
const TR = {
  bin: { vis: [4, 83], k: [
    [4, -0.2, -0.3, FACE_DOOR, 'walk'], [5.8, -0.45, -7.0, FACE_DOOR, 'walk'], [6.1, -0.45, -7.4, FACE_DOOR, 'kick'], [7.0, -0.45, -7.5, FACE_DOOR, 'idle'],
    [8.3, -0.7, -7.3, 3.3, 'idle'], [14, -0.9, -6.0, 3.0, 'look'], [19.5, -0.9, -6.0, 3.0, 'scared'], [22.5, -0.9, -5.2, 0, 'scared'], [24, -0.6, -3.5, 0, 'run'], [26, -0.2, 0.5, 0, 'run'], [29, -0.3, 5, 0, 'run'], [32, -0.3, 8, 0, 'run'],
    [36, -0.2, 13, 0, 'slide'], [50, -0.3, 25.5, 0, 'slide'], [52, -0.3, 27, 0.4, 'run'], [53, -0.2, 27.8, Math.PI, 'idle'], [60, -0.1, 27.5, Math.PI, 'point'], [62.5, -0.2, 27, Math.PI, 'cheer'],
    [66, -0.1, 24, Math.PI, 'walk'], [72, -0.2, 18, Math.PI, 'walk'], [76, -0.2, 17, Math.PI, 'idle'], [83, -0.2, 17, Math.PI, 'look']] },
  batu: { vis: [4, 83], k: [
    [4, 1.2, -4.8, FACE_DOOR, 'idle'], [7.2, 1.2, -4.8, FACE_DOOR, 'idle'], [8.4, 0.5, -6.7, 3.0, 'walk'], [9.4, 0.0, -7.0, 3.0, 'point'], [14, 0.4, -6.7, 3.0, 'idle'], [20.2, 1.0, -5.5, 0.3, 'point'], [22.5, 1.0, -5.0, 0, 'scared'], [24.5, 1.1, -3.5, 0, 'run'], [27, 1.0, 0.8, 0, 'run'],
    [32, 1.0, 7, 0, 'run'], [52, 1.0, 24.5, 0, 'run'], [53, 1.0, 25.8, Math.PI, 'idle'], [62, 0.9, 25.8, Math.PI, 'idle'], [65.5, 0.9, 25.5, Math.PI, 'point'], [69, 0.9, 24, Math.PI, 'walk'], [74, 0.9, 20, Math.PI, 'walk'], [76, 0.9, 19.5, Math.PI, 'idle'], [83, 0.9, 19.5, Math.PI, 'idle']] },
  hai: { vis: [4, 90], k: [
    [4, 3.0, -3.8, -Math.PI / 2, 'idle'], [14, 3.0, -3.8, -Math.PI / 2, 'idle'], [17.5, 3.0, -3.8, -2.2, 'look'], [19.5, 2.6, -4.0, -2.4, 'scared'], [22.5, 2.5, -3.8, 0, 'scared'], [24.5, 1.8, -2.4, 0, 'run'], [27, 1.4, 1.0, 0, 'run'],
    [32, 1.5, 6.5, 0, 'run'], [52, 1.4, 23.5, 0, 'run'], [53, 1.4, 24.5, Math.PI, 'idle'], [62, 1.5, 24.5, Math.PI, 'idle'], [66, 1.5, 22.5, Math.PI, 'walk'], [76, 1.4, 20.5, Math.PI, 'idle'], [83, 1.4, 20.5, Math.PI, 'idle'],
    [83.01, 0.3, -5.6, FACE_ALLEY, 'idle'], [84.5, 0.3, -6.2, FACE_DOOR, 'walk'], [85.5, 0.3, -6.6, FACE_ALLEY, 'down'], [90, 0.3, -6.6, FACE_ALLEY, 'down']] },
};
for (let i = 0; i < 8; i++) {
  const sx = -3.9 + (i % 4) * 2.5, sz = -2.2 - Math.floor(i / 4) * 2.6, lane = ((i % 4) - 1.5) * 0.75, sx2 = (i % 2 ? 1 : -1) * (3.6 + (i % 3) * 0.3), sz2 = -1.5 - (i >> 1) * 1.7;
  TR['v' + i] = { vis: [0, 83], k: [
    [0, -5 + (i % 3) * 0.5 + i * 0.1, -3.4 - (i % 3) * 0.55, Math.PI / 2, 'walk'], [4, 5.5 + i * 0.1, -3.4 - (i % 3) * 0.55, Math.PI / 2, 'walk'],
    [4.01, sx2, sz2, i % 2 ? -1 : 1.2, 'idle'], [21, sx2, sz2, i % 2 ? -1 : 1.2, 'idle'], [22.5, sx2, sz2, 0.3 * (i % 3), 'scared'],
    [24.5 + (i % 3) * 0.5, sx * 0.3, -2.0, 0, 'run'], [27, lane * 0.9, 1.0, 0, 'run'], [32 + i * 0.3, lane, 8, 0, 'run'], [52 + (i % 3) * 0.6, lane * 1.5, 18 + (i % 4) * 2.6, 0, 'run'], [53.5, lane * 1.5, 19.2 + (i % 4) * 2.6, Math.PI, 'idle'],
    [62, lane * 1.6, 19.2 + (i % 4) * 2.6, Math.PI, 'idle'], [66, lane * 1.6, 17.5 + (i % 4) * 1.5, Math.PI, 'walk'], [76, lane * 1.5, 15.5 + (i % 4) * 1.5, Math.PI, 'idle'], [83, lane * 1.5, 15.5 + (i % 4) * 1.5, Math.PI, 'idle']] };
}
const lerpA = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; };
function actorAt(name, t) {
  const tr = TR[name], a = actors[name], ks = tr.k;
  if (t < tr.vis[0] || t > tr.vis[1]) { a.visible = false; return null; }
  a.visible = true;
  let i = 0; while (i < ks.length - 1 && ks[i + 1][0] <= t) i++;
  const k0 = ks[i], k1 = ks[Math.min(i + 1, ks.length - 1)], u = k1[0] > k0[0] ? Math.max(0, Math.min(1, (t - k0[0]) / (k1[0] - k0[0]))) : 0;
  const x = k0[1] + (k1[1] - k0[1]) * u, z = k0[2] + (k1[2] - k0[2]) * u, yaw = lerpA(k0[3], k1[3], Math.min(1, u * 3));
  const m = k0[4], mv = Math.hypot(k1[1] - k0[1], k1[2] - k0[2]) / Math.max(0.01, k1[0] - k0[0]);
  const ph = t * (m === 'run' ? 11 : m === 'walk' ? 7.5 : m === 'kick' ? 16 : 5) + a.id;
  pose(a, (m === 'walk' || m === 'run') && mv < 0.05 ? 'idle' : m, ph, t);
  a.position.set(x, a.userData.bob || 0, z); a.rotation.y = yaw;
  return { x, z, m };
}

// ----- Bin lướt trên một chiếc dép khổng lồ (36–50s) -----
const rideGeo = sandals.geo;
const ride = new THREE.Mesh(rideGeo, new THREE.MeshToonMaterial({ color: 0x2f7cf0, vertexColors: true })); ride.scale.setScalar(2.6); ride.castShadow = true; scene.add(ride);

// ----- Thần Dép: mắt, ánh đỏ, dép lẻ trên tay -----
const eyeM = new THREE.MeshBasicMaterial({ color: 0xff4a3a });
const eyes = [-1, 1].map(() => { const m = new THREE.Mesh(rideGeo, eyeM); m.scale.set(1.6, 1.6, 1.6); scene.add(m); return m; });
const eyeLight = new THREE.PointLight(0xff3a2a, 0, 16, 1.4); scene.add(eyeLight);
const loneSandal = new THREE.Mesh(rideGeo, new THREE.MeshToonMaterial({ color: 0xf08a1a, vertexColors: true })); loneSandal.scale.setScalar(1.8); scene.add(loneSandal);

// ================== MÁY QUAY ==================
// vị trí: [x,y,z] | {a:'bin',o:[dx,dy,dz]} (theo diễn viên) | {c:'col',o:[...]} (theo Thần Dép)
const SH = [
  { t0: 0, t1: 4, sh: 0.004, k: [{ t: 0, p: [0, 0.4, -0.4], l: [0, 0.5, -3.6], f: 56 }, { t: 4, p: [0.3, 0.5, -3.2], l: [0, 0.25, -8.3], f: 50 }] },
  { t0: 4, t1: 7.4, sh: 0, k: [{ t: 4, p: [0.5, 1.0, -9.4], l: [0, 0.7, -3.5], f: 60 }, { t: 7.4, p: [0.3, 0.9, -9.4], l: [-0.1, 0.7, -5.5], f: 56 }] },
  { t0: 7.4, t1: 9.5, sh: 0, k: [{ t: 7.4, p: [-0.6, 1.0, -9.4], l: [0.1, 0.8, -6.0], f: 60 }, { t: 9.5, p: [-0.4, 1.0, -9.4], l: [0.1, 0.8, -6.0], f: 58 }] },
  { t0: 9.5, t1: 12.5, sh: 0, k: [{ t: 9.5, p: [0.9, 1.0, -9.4], l: { a: 'batu', o: [0, 0.9, 0] }, f: 46 }, { t: 12.5, p: [0.8, 1.0, -9.4], l: { a: 'batu', o: [0, 0.9, 0] }, f: 44 }] },
  { t0: 12.5, t1: 14, sh: 0, k: [{ t: 12.5, p: [-0.3, 0.9, -9.4], l: { a: 'bin', o: [0, 0.8, 0] }, f: 40 }, { t: 14, p: [-0.3, 0.9, -9.4], l: { a: 'bin', o: [0, 0.8, 0] }, f: 36 }] },
  { t0: 14, t1: 17.2, sh: 0.002, k: [{ t: 14, p: [0, 0.5, -9.4], l: [0, 0.4, -5], f: 56 }, { t: 17.2, p: [0, 0.6, -9.4], l: [0, 0.9, -5], f: 56 }] },
  { t0: 17.2, t1: 20.2, sh: 0.004, k: [{ t: 17.2, p: [0, 1.3, -1.0], l: [0, 2.4, -7.2], f: 62 }, { t: 20.2, p: [0, 1.4, -2.0], l: [0, 2.8, -7.2], f: 62 }] },
  { t0: 20.2, t1: 22.4, sh: 0.004, k: [{ t: 20.2, p: [2.0, 1.2, -1.6], l: { a: 'hai', o: [0, 0.9, 0] }, f: 44 }, { t: 22.4, p: [1.9, 1.2, -2.2], l: { a: 'batu', o: [0, 0.8, 0] }, f: 44 }] },
  { t0: 22.4, t1: 27.5, sh: 0.006, k: [{ t: 22.4, p: [0.3, 1.5, 14], l: [0, 2.0, -4], f: 60 }, { t: 27.5, p: [0.3, 1.4, 11], l: [0, 2.6, -4.5], f: 60 }] },
  { t0: 27.5, t1: 32, sh: 0.008, k: [{ t: 27.5, p: [0.5, 1.3, 11.0], l: { c: 1, o: [0, 3.2, 0] }, f: 62 }, { t: 32, p: [0.4, 1.3, 9.0], l: { c: 1, o: [0, 3.4, 0] }, f: 62 }] },
  { t0: 32, t1: 36, sh: 0.01, k: [{ t: 32, p: { a: 'bin', o: [0.6, 1.1, 5.8] }, l: { c: 1, o: [0, 2.6, 0] }, f: 60 }, { t: 36, p: { a: 'bin', o: [0.4, 1.0, 5.4] }, l: { c: 1, o: [0, 2.6, 0] }, f: 60 }] },
  { t0: 36, t1: 39.6, sh: 0.014, k: [{ t: 36, p: { a: 'bin', o: [2.3, 1.0, 3.8] }, l: { a: 'bin', o: [0, 0.8, -1.5] }, f: 58 }, { t: 39.6, p: { a: 'bin', o: [2.3, 1.1, 2.6] }, l: { a: 'bin', o: [0, 0.8, -1.5] }, f: 58 }] },
  { t0: 39.6, t1: 44, sh: 0.012, k: [{ t: 39.6, p: { a: 'bin', o: [0.3, 0.35, 3.6] }, l: { c: 1, o: [0, 3.8, 0] }, f: 64 }, { t: 44, p: { a: 'bin', o: [0.3, 0.4, 3.4] }, l: { c: 1, o: [0, 3.6, 0] }, f: 64 }] },
  { t0: 44, t1: 48, sh: 0.014, k: [{ t: 44, p: { a: 'bin', o: [-2.2, 1.2, 3.8] }, l: { a: 'bin', o: [0, 0.8, -1.5] }, f: 58 }, { t: 48, p: { a: 'bin', o: [-2.2, 1.3, 2.6] }, l: { a: 'bin', o: [0, 0.8, -1.5] }, f: 58 }] },
  { t0: 48, t1: 52, sh: 0.01, k: [{ t: 48, p: { a: 'bin', o: [0.6, 1.8, 7.5] }, l: { c: 1, o: [0, 2.4, 0] }, f: 58 }, { t: 52, p: { a: 'bin', o: [0.4, 1.6, 6.5] }, l: { c: 1, o: [0, 2.6, 0] }, f: 56 }] },
  { t0: 52, t1: 56.6, sh: 0.002, k: [{ t: 52, p: { a: 'bin', o: [1.8, 0.9, 2.4] }, l: { a: 'bin', o: [0, 0.6, 0] }, f: 44 }, { t: 56.6, p: { a: 'bin', o: [1.4, 0.9, 1.9] }, l: { a: 'bin', o: [0, 0.65, 0] }, f: 40 }] },
  { t0: 56.6, t1: 60.4, sh: 0.002, k: [{ t: 56.6, p: { c: 1, o: [-2.4, 2.4, 8] }, l: { h: 1, o: [0, 0, 0] }, f: 50 }, { t: 60.4, p: { c: 1, o: [-1.8, 2.0, 6] }, l: { h: 1, o: [0, 0, 0] }, f: 46 }] },
  { t0: 60.4, t1: 62, sh: 0.002, k: [{ t: 60.4, p: { c: 1, o: [0.5, 1.7, 5.2] }, l: { e: 1, o: [0, 0, 0] }, f: 38 }, { t: 62, p: { c: 1, o: [0.3, 1.7, 4.6] }, l: { e: 1, o: [0, 0, 0] }, f: 36 }] },
  { t0: 62, t1: 69, sh: 0.002, k: [{ t: 62, p: [0, 5.0, 4], l: [0, 1.2, 20], f: 62 }, { t: 69, p: [1.6, 4.4, 6], l: [0, 0.8, 22], f: 62 }] },
  { t0: 69, t1: 76, sh: 0.002, k: [{ t: 69, p: [0.8, 3.0, 34], l: [0, 0.8, 10], f: 62 }, { t: 76, p: [0.6, 2.4, 31], l: [0, 0.8, 10], f: 62 }] },
  { t0: 76, t1: 83, sh: 0.002, k: [{ t: 76, p: [0.2, 2.0, 5], l: { c: 1, o: [0, 3.0, 0] }, f: 60 }, { t: 83, p: [0.4, 3.0, 6.5], l: { c: 1, o: [0, 3.6, 0] }, f: 62 }] },
  { t0: 83, t1: 86.5, sh: 0, k: [{ t: 83, p: [-0.8, 1.2, -2.6], l: [0.1, 0.9, -7.4], f: 52 }, { t: 86.5, p: [0.0, 1.0, -3.4], l: { a: 'hai', o: [0, 0.9, 0] }, f: 46 }] },
  { t0: 86.5, t1: 90, sh: 0, k: [{ t: 86.5, p: [0.5, 0.45, -5.0], l: { a: 'hai', o: [0, 0.1, 0] }, f: 40 }, { t: 90, p: [0.4, 0.42, -5.2], l: { a: 'hai', o: [0, 0.1, 0] }, f: 38 }] },
];
const shake = (t, a) => new THREE.Vector3(Math.sin(t * 41.3), Math.sin(t * 37.1 + 2), Math.sin(t * 29.7 + 5)).multiplyScalar(a);

// ================== LỜI THOẠI / PHỤ ĐỀ ==================
const CAP = [
  [0.4, 3.9, 'Cả xóm <span class="r">mất dép</span>.<br>Cùng một đêm.'], [4.3, 6.8, 'Dép chéo nhau là <span class="y">phạm luật</span>.'], [7.0, 8.3, 'Ai để dép chéo?'], [8.4, 9.5, 'Dạ? Con thôi mà.'],
  [9.6, 12.4, 'Đi đám mà dép chéo nhau,<br>thần dép bắt cả xóm đó con.'], [12.5, 13.9, 'Làm gì có.'], [18.0, 20.3, 'Ủa, dép tui đi đâu vậy?'], [20.6, 22.3, '<span class="r">Chạy!</span>'],
  [27.8, 31.5, 'Thần Dép.'], [34.0, 36.5, 'Nó đuổi theo tui hả?'], [37.0, 39.5, 'Nó đuổi cả xóm đó anh!'], [41.0, 44.0, 'Đừng để nó đếm đủ đôi!'], [45.0, 50.5, 'Nó đang <span class="y">đếm dép</span>.'],
  [54.0, 58.4, 'Nó không đuổi mình...<br>nó đang tìm dép!'], [58.6, 61.9, 'Nó chỉ muốn <span class="y">đủ cặp</span>.'], [62.5, 65.2, 'Mọi người ghép dép đi!'], [65.6, 68.4, 'Đủ hết thì mới yên!'], [69.2, 75.8, 'Dép có đôi, người mới yên.'],
  [77.0, 82.5, 'Cảm ơn.'], [84.0, 87.0, '...Nó trả thiếu một đôi.'], [87.1, 88.4, 'Nó ghép theo ý nó.'],
];
const capEl = document.getElementById('cap'), endEl = document.getElementById('end'), wmEl = document.getElementById('wm');

// ================== THỜI GIAN TRONG NGÀY ==================
function tod(t) {
  if (t < 4) return ['night']; if (t < 4.6) return ['night', 'dusk', (t - 4) / 0.6]; if (t < 13.4) return ['dusk']; if (t < 14.4) return ['dusk', 'night', t - 13.4];
  if (t < 76) return ['night']; if (t < 83) return ['night', 'dawn', (t - 76) / 7]; if (t < 83.4) return ['dawn']; return ['dawn', 'day', Math.min(1, (t - 83.4) / 5)];
}

const V3 = (a) => new THREE.Vector3(...a);
function resolve(spec, st) {
  if (Array.isArray(spec)) return V3(spec);
  if (spec.a) { const a = actors[spec.a]; return a.position.clone().add(V3(spec.o)); }
  if (spec.c) { const c = st.col; return new THREE.Vector3(c.x, 0, c.z).add(V3(spec.o)); }
  if (spec.h) { const h = sandals.handPos(st.col); return h.add(V3(spec.o)); }
  if (spec.e) { return sandals.headPos(st.col); }
}
const ssm = (x) => x * x * (3 - 2 * x);

window.__seek = (t) => {
  const st = {};
  // diễn viên
  Object.keys(TR).forEach((n) => actorAt(n, t));
  // Thần Dép và dép
  const col = sandals.update(t); st.col = col;
  const showCol = col.vis && t < 77;
  eyes.forEach((e, i) => { e.visible = showCol; if (showCol) { const hp = sandals.headPos(col); e.position.set(hp.x + (i ? 0.45 : -0.45), hp.y + 0.05, hp.z + 0.0); e.rotation.set(Math.PI / 2, 0, 0.3 * (i ? -1 : 1)); } });
  eyeLight.intensity = showCol ? 14 : 0; if (showCol) eyeLight.position.copy(sandals.headPos(col)).add(new THREE.Vector3(0, 0, 1.6));
  loneSandal.visible = t > 54 && t < 62.5; if (loneSandal.visible) { loneSandal.position.copy(sandals.handPos(col)); loneSandal.rotation.set(0.3, 0.6, 0.2); }
  // mái bạt bị thổi bay khi Thần Dép trỗi dậy
  world.banquet.visible = t >= 83;
  world.tarp.visible = !(t > 25 && t < 83);
  // Bin lướt trên dép
  const bin = actors.bin; const rideOn = t >= 36 && t < 51;
  ride.visible = rideOn; if (rideOn) { ride.position.set(bin.position.x, 0.07, bin.position.z); ride.rotation.y = bin.rotation.y; bin.position.y = 0.15; }
  // dép đã mang lại: Anh Hai đi dép lệch (xanh + đỏ) khi sáng
  const shoeOn = t >= 84; actors.hai.getObjectByName('footL').getObjectByName('shoe').visible = shoeOn; actors.hai.getObjectByName('footR').getObjectByName('shoe').visible = shoeOn;
  setSole(actors.hai, -1, 0x2f7cf0);
  // buổi trong ngày + nhấp nháy đèn
  const [a, b, k] = tod(t); setTOD(a, b ?? a, k ?? 0);
  const flick = t > 14 && t < 22 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 23)) * (Math.sin(t * 7) > -0.2 ? 1 : 0.3) : 1;
  world.warmLights.forEach((l) => { l.intensity = (l.userData.i0 ?? l.intensity) * flick; });
  world.flames.forEach((f, i) => { f.scale.y = 1.5 + Math.sin(t * 17 + i) * 0.25; });
  // máy quay
  const s = SH.find((x) => t >= x.t0 && t < x.t1) || SH[SH.length - 1];
  const ks = s.k, u = ssm(Math.max(0, Math.min(1, (t - ks[0].t) / (ks[1].t - ks[0].t))));
  const p0 = resolve(ks[0].p, st), p1 = resolve(ks[1].p, st), l0 = resolve(ks[0].l, st), l1 = resolve(ks[1].l, st);
  camera.position.lerpVectors(p0, p1, u).add(shake(t, s.sh * 3)); const look = new THREE.Vector3().lerpVectors(l0, l1, u).add(shake(t + 9, s.sh * 2)); camera.lookAt(look);
  camera.fov = ks[0].f + (ks[1].f - ks[0].f) * u; camera.updateProjectionMatrix();
  const hd = (Q.get('hide') || '').split(','); if (hd.includes('eyes')) eyes.forEach((e) => (e.visible = false)); if (hd.includes('ride')) ride.visible = false; if (hd.includes('san')) sandals.mesh.visible = false;
  if (Q.get('cam')) { const v = Q.get('cam').split(',').map(Number); camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.fov = v[6] || 50; camera.updateProjectionMatrix(); }
  // phụ đề, thẻ kết
  const c = CAP.find((x) => t >= x[0] && t < x[1]); capEl.innerHTML = c ? c[2] : '';
  endEl.style.display = t >= 88.4 ? 'flex' : 'none'; wmEl.style.display = t >= 88.4 ? 'none' : 'block'; capEl.style.display = t >= 88.4 ? 'none' : 'block';
  composer.render();
};
const dbg = Q.get('t'); if (dbg !== null) {} 
window.__ready = true;
