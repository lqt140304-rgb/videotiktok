import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeBin, makeBaTu, makeAnhHai } from './characters.js';
import { makeThanDep } from './dep.js';
import { makeBinC, makeBaTuC, makeAnhHaiC } from './chiikawa.js';
import { makeAlley, skyTexture } from './env.js';

const params = new URLSearchParams(location.search);
const sceneName = params.get('scene') || 'cast';
const night = sceneName === 'dep';
const chii = params.get('style') === 'chiikawa';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = night ? 1.0 : 0.84;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 120);

if (night) {
  scene.background = new THREE.Color(0x141a3a);
  scene.add(new THREE.HemisphereLight(0x8aa0ff, 0x3a2a60, 0.9));
  const key = new THREE.DirectionalLight(0xffb070, 2.4); key.position.set(4, 8, 7); key.castShadow = true; scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8a40, 2.2); rim.position.set(-5, 4, -6); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x2a2f6b, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
} else {
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xf6dcc0, 26, 60);
  scene.add(new THREE.HemisphereLight(0xc9dcff, 0xf0c9a0, 1.05));
  const sun = new THREE.DirectionalLight(0xffd9a8, 1.9);          // nắng vàng gắt, bóng dài
  sun.position.set(7, 6, 5); sun.target.position.set(0, 1, -4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -6, near: 1, far: 50 });
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x8ab8ff, 0.9); rim.position.set(-6, 4, -5); scene.add(rim);
  scene.add(makeAlley());
  if (chii) { const fill = new THREE.DirectionalLight(0xfff0e0, 1.1); fill.position.set(0.5, 2.5, 8); scene.add(fill); }
}

const animated = [];
const label = document.getElementById('label');
document.getElementById('nav').querySelectorAll('a').forEach((a) => { a.style.color = '#fff'; a.style.textShadow = '0 1px 4px #000'; });

if (night) {
  const dep = makeThanDep();
  scene.add(dep);
  camera.position.set(0, 3.8, 14); camera.lookAt(0, 3.2, 0);
  animated.push((t) => { dep.rotation.y = Math.sin(t * 0.5) * 0.35; dep.position.y = Math.sin(t * 1.5) * 0.06; });
  label.innerHTML = '<span>Thần Dép (4200 chiếc dép, 1 InstancedMesh)</span>';
} else {
  const cast = chii ? [
    { obj: makeBinC(), x: -0.05, z: 0.9, name: 'Bin' },
    { obj: makeBaTuC(), x: -1.2, z: -0.1, name: 'Bà Tư' },
    { obj: makeAnhHaiC(), x: 1.25, z: -0.1, name: 'Anh Hai' },
  ] : [
    { obj: makeBin(), x: 0.1, z: 1.0, name: 'Bin' },
    { obj: makeBaTu(), x: -1.2, z: -0.6, name: 'Bà Tư' },
    { obj: makeAnhHai(), x: 1.25, z: -0.4, name: 'Anh Hai' },
  ];
  cast.forEach((c, i) => {
    c.obj.position.set(c.x, 0, c.z);
    c.obj.rotation.y = c.x * -0.18;
    scene.add(c.obj);
    animated.push((t) => {
      const head = c.obj.getObjectByName('head');
      if (head) { head.rotation.z = Math.sin(t * 1.3 + i) * 0.04; head.rotation.y = Math.sin(t * 0.8 + i) * 0.1; }
      c.obj.position.y = Math.abs(Math.sin(t * 1.6 + i)) * 0.03;
      const armR = c.obj.getObjectByName('armR');
      if (armR && c.name === 'Bin') armR.rotation.z = (chii ? 2.3 : 2.5) + Math.sin(t * 4) * 0.12;   // Bin vẫy tay chào
      const armL = c.obj.getObjectByName('armL');
      if (armL && c.name === 'Bin') armL.rotation.z = armL.userData.rest + Math.sin(t * 1.6) * 0.04;
    });
  });
  if (params.get('cam') === 'face') {
    const w = cast[Number(params.get('who') || 0)].obj; w.updateMatrixWorld(true);
    const hp = new THREE.Vector3(); w.getObjectByName('head').getWorldPosition(hp);
    camera.position.set(hp.x, hp.y, hp.z + 2.2); camera.lookAt(hp);
  }
  else if (chii) { camera.position.set(0.1, 1.0, 7.6); camera.lookAt(0, 0.75, 0); }
  else { camera.position.set(0.3, 1.2, 6.6); camera.lookAt(0, 2.05, 0); }
  label.innerHTML = '';
}

const pr = renderer.getPixelRatio();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: 4 }));   // MSAA để nét mảnh không bị đứt thành chấm
composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), night ? 0.55 : 0.08, 0.5, 0.98);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function frame(t) { animated.forEach((fn) => fn(t)); composer.render(); }
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => frame(clock.getElapsedTime()));
window.__frame = (t) => frame(t);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});
window.__ready = true;
