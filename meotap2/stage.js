// Khởi tạo chung: renderer, hậu kỳ (bloom), môi trường phản chiếu, nhà, mèo, Sen.
import { THREE } from './common.js';
import { RoomEnvironment } from './node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from './node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './node_modules/three/examples/jsm/postprocessing/OutputPass.js';
import { buildHome } from './home.js';
import { makeCat, ORANGE } from './cat.js';
import { makeSen } from './sen.js';
export async function makeStage(canvas) {
  await Promise.all([document.fonts.load('800 80px "Baloo 2"'), document.fonts.load('700 40px "Be Vietnam Pro"'), document.fonts.load('600 20px "Be Vietnam Pro"')]);
  const W = innerWidth, H = innerHeight;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xE9E1D2);
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.02, 120);
  const pmrem = new THREE.PMREMGenerator(renderer); const ENV = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = ENV; scene.environmentIntensity = .35;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .22, .4, 1.15); composer.addPass(bloom); composer.addPass(new OutputPass());
  const home = buildHome(scene);
  const K = makeCat('kitten', ORANGE); scene.add(K.root);
  const sen = makeSen(scene);
  return { renderer, scene, camera, composer, bloom, home, K, sen, W, H, ENV };
}
