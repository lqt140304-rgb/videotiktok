import { THREE } from './common.js';
import { makeCat, ORANGE, CALICO } from './cat.js';
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color(0xCFE3D4);
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
const k = new THREE.DirectionalLight(0xFFE4C2, 2.8); k.position.set(-4, 9, 6); k.castShadow = true; s.add(k); s.add(new THREE.HemisphereLight(0xFFF3E0, 0xC9A57A, 1.2));
const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0xE6CFA7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
const poses = [
  { h: .5 }, { w: 1, ph: 0.3, h: .5 }, { sit: 1, h: .5, look: [.3, 0, 0] }, { sit: 1, paw: 1, wave: 1, mouth: true, h: .5 }, { lie: 1, eye: .3, h: .5 }, { crouch: 1, puff: 1, ear: .4, h: .5 }, { sit: 1, h: .5 }, { lie: 1, h: .5 }
];
poses.forEach((p, i) => { const c = makeCat(i >= 6 ? 'mama' : 'kitten', i >= 6 ? CALICO : ORANGE); s.add(c.root); c.animate(1.3, { ...p, x: (i % 2) * 4.2 - 2.1, z: Math.floor(i / 2) * -4 }); });
cam.position.set(0, 12, 17); cam.lookAt(0, 0, -5); cam.fov = 38; cam.updateProjectionMatrix();
window.renderAt = () => { r.render(s, cam); }; window.TOTAL = 1; window.ready = true; window.renderAt();
