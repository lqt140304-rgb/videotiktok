import { THREE } from './common.js'; import { makeSen } from './senv2.js'; import { makeHamster } from './ham.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const W = innerWidth, Hh = innerHeight, r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(W, Hh, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xd9c8b4);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .35;
const cam = new THREE.PerspectiveCamera(30, W / Hh, .01, 50);
sc.add(new THREE.HemisphereLight(0xfff1dd, 0x8a6a50, 1.2));
const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(1.5, 3, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .1, far: 8 }); key.shadow.bias = -.0005; key.shadow.normalBias = .01; sc.add(key);
const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0xEDE3D2, roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
const sen = makeSen(); sc.add(sen.root); const ham = makeHamster(); sc.add(ham.root);
const POSES = [
  [{ props: { bag: 1 } }, [0, .75, 2.9], [0, .6, 0]],
  [{ walk: 1, ph: 1, expr: 'open', props: { phone: 1 }, armR: [-1.1, 0, .1, -1.2, 0] }, [2.2, 1.0, 2.2], [0, .6, 0]],
  [{ sit: 1, expr: 'worried', props: { phone: 1 }, armR: [-.9, .3, .1, -1.0, 0], armL: [-.5, -.2, 0, -.9, 0], look: [0, .3, 0] }, [1.2, .8, 2.0], [0, .4, 0]],
  [{ bend: .8, expr: 'shock', armL: [-1.4, 0, 0, -.2, 0] }, [-1.9, 1, 1.8], [0, .6, 0]],
  [{ expr: 'happy', props: { mug: 1 }, armL: [-.4, 0, -.2, -1.6, 0] }, [.5, .9, 1.0], [.15, .75, 0]],
  [{ crouch: 1, expr: 'pain', props: { bandaid: 1 }, armL: [-1.2, 0, .3, -.8, 0] }, [1.0, .6, 2.0], [0, .4, 0]],
  [{}, [.45, .25, .7], [0, .04, .05]], [{ outfit: 'office' }, [.45, .25, .7], [0, .04, .05]], [{}, [-.6, .2, .3], [0, .04, .05]], [{ sit: 1 }, [.2, .3, 1.3], [0, .05, .5]],
  [{ props: { phone: 1 } }, [.55, 1.35, .9], [.02, 1.1, .2]], [{ props: { phone: 1 }, phonePose: 'film' }, [-.5, 1.5, 1.0], [.05, 1.35, .25]], [{ sit: 1, props: { phone: 1 } }, [.6, .9, 1.2], [0, .55, .3]], [{ props: { phone: 1 }, outfit: 'office', walk: 1, ph: 2 }, [1.2, 1.3, 1.6], [0, 1, 0]],
];
window.renderAt = t => { const [o, cp, la] = POSES[Math.round(t) % POSES.length]; sen.animate(1.0, o); ham.animate(1, { x: .35, z: .3 }); cam.position.set(...cp); cam.lookAt(...la); cam.aspect = W / Hh; cam.updateProjectionMatrix(); r.render(sc, cam); };
window.ready = true;
