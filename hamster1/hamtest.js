import { THREE } from './common.js'; import { makeHamster } from './ham.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const W = innerWidth, Hh = innerHeight, r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(W, Hh, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xd9c8b4);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .35;
const cam = new THREE.PerspectiveCamera(30, W / Hh, .005, 50);
sc.add(new THREE.HemisphereLight(0xfff1dd, 0x8a6a50, 1.2));
const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(.6, 1.2, .9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -.3, right: .3, top: .3, bottom: -.3, near: .1, far: 4 }); key.shadow.bias = -.0005; key.shadow.normalBias = .002; sc.add(key);
const fl = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0xEDE3D2, roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
const ham = makeHamster(); sc.add(ham.root);
const POSES = [
  [{}, [0.05, .1, .42]], [{ cheekL: 1, cheekR: 1, stand: 1 }, [0, .12, .45]], [{ cheekR: 1, look: [.3, 0, 0], happy: 1, eye: 0 }, [.25, .08, .38]],
  [{ sleep: 1, curl: 1 }, [-.15, .2, .35]], [{ puff: 1, eye: 1.3, mouth: 1 }, [0.0, .08, .4]], [{ cross: 1, stand: .8, look: [0, -.1, 0] }, [.1, .1, .45]],
  [{ xray: 1, cheekL: .8, cheekR: .8 }, [.3, .15, .35]], [{}, [-.4, .1, -.1]],
  [{ cheekL: 1, cheekR: 1, stand: 1 }, [.5, .1, .1]], [{ paw: 1, cheekL: .5, cheekR: .5 }, [.45, .1, .25]], [{ stand: .7, cheekL: 1, cheekR: 1 }, [.2, .12, .45]],
  [{}, [.5, .07, .02]], [{ walk: 1, ph: 1.2 }, [.48, .08, .12]], [{ curl: 1, sleep: 1 }, [.45, .12, .2]],
  [{}, [.13, .02, .11], [.02, .008, .05]], [{}, [.14, .02, -.01], [.035, .008, -.015]],
];
window.renderAt = t => { const [o, cp, lk] = POSES[Math.round(t) % POSES.length]; ham.animate(1.0, o); cam.position.set(...cp); cam.lookAt(...(lk || [0, .06, 0])); cam.aspect = W / Hh; cam.updateProjectionMatrix(); r.render(sc, cam); };
window.ready = true;
