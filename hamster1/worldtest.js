import { THREE } from './common.js'; import { makeSen } from './sen.js'; import { makeHamster } from './ham.js';
import { buildWorld } from './world.js'; import { makeLights } from './lights.js';
const QS = new URLSearchParams(location.search);
const W = innerWidth, Hh = innerHeight, r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(W, Hh, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(); const world = buildWorld(sc); const L = makeLights(sc, r, world);
const cam = new THREE.PerspectiveCamera(40, W / Hh, .01, 60);
const sen = makeSen(); sc.add(sen.root); const ham = makeHamster(); sc.add(ham.root);
const C = world.cage, T = world.tableTop;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hamAt = (lx, lz) => V(T.x + lx, T.y + C.bed, T.z + lz);
const SHOTS = [
  // [preset, camPos, look, fov, setup]
  ['dusk', V(-.2, 2.6, 1.6), V(.2, .4, -1.6), 50, () => { }],
  ['dusk', V(.0, 1.25, .2), V(.45, .5, -1.75), 45, () => { sen.animate(1, { x: .3, z: -.95, h: Math.PI, sit: 1, expr: 'worried', props: { phone: 1 }, armR: [-.9, .3, .1, -1.0, 0] }); }],
  ['day', V(1.3, .62, -1.2), V(.4, .55, -1.8), 60, () => { }],
  ['night', V(.25, .52, -1.65), V(.6, .5, -1.85), 75, () => { }],
  ['dusk', V(3.2, 1.6, 2.8), V(-1, .6, -1.5), 55, () => { }],
  ['day', V(.95, 1.45, -4.0), V(.45, .6, -1.6), 40, () => { sen.animate(1, { x: .3, z: -1.1, h: Math.PI, sit: 1, expr: 'smile', armR: [-1.3, 0, 0, -.3, 0] }); }],
  ['night', V(5.2, 2.5, .3), V(6.5, .4, -2), 55, () => { }],
  ['evening', V(-2.4, 1.2, -.4), V(-3.2, .6, 1.2), 60, () => { }],
];
window.renderAt = t => {
  const [pre, cp, la, fov, setup] = SHOTS[Math.round(t) % SHOTS.length];
  sen.animate(1, { x: 2, z: 1.5, h: -2 }); setup();
  ham.animate(1, { ...hamAt(.0, .02), h: .5 }); const hp = hamAt(0, .02); ham.animate(1, { x: hp.x, y: hp.y, z: hp.z, h: .6 });
  world.clock.set(5, 40);
  L.set(pre, la, 3.5, cp);
  cam.position.copy(cp); cam.lookAt(la); cam.fov = fov; cam.aspect = W / Hh; cam.updateProjectionMatrix(); r.toneMappingExposure = L.presets[pre].exp; r.render(sc, cam);
};
window.ready = true;
