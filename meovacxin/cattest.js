import { THREE } from './common.js';
import { makeCat, ORANGE } from './cat.js';
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color(0xCFE3D4);
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
const k = new THREE.DirectionalLight(0xFFE4C2, 2.8); k.position.set(-4, 9, 6); k.castShadow = true; s.add(k); s.add(new THREE.HemisphereLight(0xFFF3E0, 0xC9A57A, 1.2));
const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0xE6CFA7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
const poses = [
  { }, { w: 1, ph: 0.3 }, { w: 1, ph: 1.9 }, { sit: 1 }, { sit: 1, paw: 1, look: [0, .4, .15], lick: 1 }, { lie: 1, eye: .3 }, { crouch: 1, puff: 1, ear: .3 }, { sit: 1, wave: 1, paw: 1, mouth: true }
];
const cats = poses.map((p, i) => { const c = makeCat(ORANGE);  s.add(c.root); c.animate(1.3, { ...p, x: (i % 2) * 5 - 2.5, z: Math.floor(i / 2) * -5, h: .9 }); return c; });
cam.position.set(0, 14, 19); cam.lookAt(0, 0, -6.5); cam.fov = 38; cam.updateProjectionMatrix();
window.renderAt = () => { r.render(s, cam); }; window.TOTAL = 1; window.ready = true; window.renderAt();
