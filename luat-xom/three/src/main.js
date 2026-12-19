import * as THREE from 'three';
import { makeBin, makeBaTu, makeAnhHai, makeThanDep } from './characters.js';

const params = new URLSearchParams(location.search);
const sceneName = params.get('scene') || 'cast';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(sceneName === 'dep' ? 0x141a3a : 0x3a2a55);
scene.fog = new THREE.Fog(scene.background, 14, 30);

scene.add(new THREE.HemisphereLight(0xfff0d0, 0x4a3a7a, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(4, 8, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -3, near: 1, far: 30 });
scene.add(sun);
const rim = new THREE.DirectionalLight(sceneName === 'dep' ? 0xff9a40 : 0x6ad1ff, 1.4);
rim.position.set(-5, 4, -6);
scene.add(rim);

const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 64),
  new THREE.MeshToonMaterial({ color: sceneName === 'dep' ? 0x1b2150 : 0x5a477d }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
const animated = [];
const label = document.getElementById('label');

if (sceneName === 'dep') {
  const dep = makeThanDep();
  scene.add(dep);
  camera.position.set(0, 3.6, 12.5);
  camera.lookAt(0, 3.2, 0);
  animated.push((t) => { dep.rotation.y = Math.sin(t * 0.5) * 0.35; dep.position.y = Math.sin(t * 1.5) * 0.06; });
  label.innerHTML = '<span>Thần Dép (4200 chiếc dép, 1 InstancedMesh)</span>';
} else {
  const cast = [
    { obj: makeBin(), x: -3.0, name: 'Bin' },
    { obj: makeBaTu(), x: 0.0, name: 'Bà Tư' },
    { obj: makeAnhHai(), x: 3.0, name: 'Anh Hai' },
  ];
  cast.forEach((c, i) => {
    c.obj.position.x = c.x;
    c.obj.rotation.y = c.x * -0.08;
    scene.add(c.obj);
    animated.push((t) => {
      const head = c.obj.getObjectByName('head');
      if (head) head.rotation.z = Math.sin(t * 1.4 + i) * 0.05;
      c.obj.position.y = Math.abs(Math.sin(t * 2 + i)) * 0.04;
      const arm = c.obj.getObjectByName('armR');
      if (arm && c.name === 'Bin') arm.rotation.z = 2.2 + Math.sin(t * 5) * 0.25;   // Bin vẫy tay
    });
  });
  camera.position.set(0, 2.3, 9.8);
  camera.lookAt(0, 1.75, 0);
  label.innerHTML = cast.map((c) => `<span>${c.name}</span>`).join('');
}

function frame(t) {
  animated.forEach((fn) => fn(t));
  renderer.render(scene, camera);
}
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => frame(clock.getElapsedTime()));
window.__frame = (t) => frame(t);       // để render tĩnh theo thời gian khi chụp
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
window.__ready = true;
