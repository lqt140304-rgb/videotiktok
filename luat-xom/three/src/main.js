import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeBin, makeBaTu, makeAnhHai, makeThanDep } from './characters.js';
import { contactShadow } from './parts.js';

const params = new URLSearchParams(location.search);
const sceneName = params.get('scene') || 'cast';
const night = sceneName === 'dep';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = night ? 1.0 : 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;      // bóng mềm
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Nền chuyển màu mềm
function gradientBg(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = night ? gradientBg('#0e1330', '#2a2f6b') : gradientBg('#f7c9a8', '#a9b9ff');

// Ánh sáng môi trường dịu + đèn chính ấm + đèn viền lạnh
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = night ? 0.35 : 0.7;

scene.add(new THREE.HemisphereLight(0xfff3e0, 0x9a8ad0, night ? 0.3 : 0.7));
const sun = new THREE.DirectionalLight(night ? 0xffb070 : 0xfff0dc, night ? 1.6 : 2.2);
sun.position.set(4, 8, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 8; sun.shadow.blurSamples = 20;
sun.shadow.bias = -0.0004;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -3, near: 1, far: 30 });
scene.add(sun);
const rim = new THREE.DirectionalLight(night ? 0xff8a40 : 0x9cc8ff, night ? 2.0 : 1.2);
rim.position.set(-5, 4, -6);
scene.add(rim);

const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 96),
  new THREE.MeshStandardMaterial({ color: night ? 0x2a2f6b : 0xf2d9c8, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100);
const animated = [];
const label = document.getElementById('label');
document.getElementById('nav').querySelectorAll('a').forEach((a) => { a.style.color = night ? '#ffd166' : '#5a3a8a'; });
label.style.color = night ? '#fff' : '#3a2a4a';
label.style.textShadow = night ? '0 2px 6px #000' : '0 1px 0 rgba(255,255,255,.7)';

if (night) {
  const dep = makeThanDep();
  scene.add(dep);
  camera.position.set(0, 3.8, 14);
  camera.lookAt(0, 3.2, 0);
  animated.push((t) => { dep.rotation.y = Math.sin(t * 0.5) * 0.35; dep.position.y = Math.sin(t * 1.5) * 0.06; });
  label.innerHTML = '<span>Thần Dép (4200 chiếc dép, 1 InstancedMesh)</span>';
} else {
  const cast = [
    { obj: makeBin(), x: -3.3, name: 'Bin' },
    { obj: makeBaTu(), x: 0.0, name: 'Bà Tư' },
    { obj: makeAnhHai(), x: 3.3, name: 'Anh Hai' },
  ];
  cast.forEach((c, i) => {
    c.obj.position.x = c.x;
    c.obj.rotation.y = c.x * -0.07;
    const sh = contactShadow(2.2, 1.3); sh.position.x = c.x; scene.add(sh);
    scene.add(c.obj);
    animated.push((t) => {
      const head = c.obj.getObjectByName('head');
      if (head) { head.rotation.z = Math.sin(t * 1.4 + i) * 0.05; head.rotation.y = Math.sin(t * 0.9 + i) * 0.1; }
      c.obj.position.y = Math.abs(Math.sin(t * 2 + i)) * 0.05;
      const armR = c.obj.getObjectByName('armR');
      if (armR && c.name === 'Bin') armR.rotation.z = 2.5 + Math.sin(t * 6) * 0.3;          // Bin vẫy tay
      else if (armR) armR.rotation.z = armR.userData.rest + Math.sin(t * 2 + i) * 0.04;
    });
  });
  camera.position.set(0, 2.8, 12.5);
  camera.lookAt(0, 1.95, 0);
  label.innerHTML = cast.map((c) => `<span>${c.name}</span>`).join('');
}

function frame(t) {
  animated.forEach((fn) => fn(t));
  renderer.render(scene, camera);
}
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => frame(clock.getElapsedTime()));
window.__frame = (t) => frame(t);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
window.__ready = true;
