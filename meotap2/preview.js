// Ảnh thử bối cảnh + đạo cụ: node render.js stills 0 1 2 ... --page preview.html
import { THREE } from './common.js';
import { makeStage } from './stage.js';
const S = await makeStage(document.getElementById('c'));
const { scene, camera, composer, home, K, sen } = S;
const a0 = K.animate; K.animate = (t, o = {}) => a0(t, { ...o, scale: (o.scale ?? 1) * .4 });
const standSen = (x, z, h = 0) => sen.pose({ pelvis: [x, 3.45, z], h, lean: .05, hands: [{ p: [x + .75, 1.95, z], f: [0, -1, 0], n: [-1, 0, 0], curl: .25 }, { p: [x - .75, 1.95, z], f: [0, -1, 0], n: [1, 0, 0], curl: .25 }], feet: [{ p: [x + .4, 0, z - .2] }, { p: [x - .4, 0, z - .2] }] });
const sofaSen = (phone = true) => { sen.pose({ pelvis: [2.1, 2.3, -3.25], h: 0, lean: .32, head: [.5, 0], hands: [{ p: [2.55, 2.62, -2.2], f: [0, -.25, 1], n: [0, -1, -.25], curl: .35, th: .3 }, { p: [1.85, 2.85, -2.05], f: [.15, .8, .58], n: [0, .6, -.8], curl: .62, th: .35 }], feet: [{ p: [2.5, 0, -1.4] }, { p: [1.7, 0, -1.45] }] });
  const w = new THREE.Vector3(1.85, 2.85, -2.05), f = new THREE.Vector3(.15, .8, .58).normalize(), n = new THREE.Vector3(0, .6, -.8); S.phone.position.copy(w).addScaledVector(f, .33).addScaledVector(n, .07); S.phone.lookAt(S.phone.position.clone().add(n)); S.phone.rotateZ(-.15); };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GY = +(new URLSearchParams(location.search).get('gy') ?? .392), GZ = +(new URLSearchParams(location.search).get('gz') ?? .158), GC = +(new URLSearchParams(location.search).get('gc') ?? .8);
function grip(C, d, toward) { d = d.clone().normalize(); const n = toward.clone().addScaledVector(d, -toward.dot(d)).normalize(), f = n.clone().cross(d); const p = C.clone().addScaledVector(f, -(GY - .03)).addScaledVector(n, -GZ); return { p: p.toArray(), f: f.toArray(), n: n.toArray(), curl: GC, th: .75 }; }
const rod = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .5, 16), new THREE.MeshStandardMaterial({ color: 0xcc3333 })); scene.add(rod); rod.visible = false;
const gripSet = () => { rod.visible = true; const C = V3(-.45, 3.3, 3.0), d = V3(0, 1, 0); rod.position.set(-.45, 3.3, 3.0);
  const hr = grip(C, d, V3(.0, 0, 1)), hl = grip(V3(.55, 3.0, 3.0), V3(.3, 1, 0), V3(-.2, 0, 1));
  sen.pose({ pelvis: [0, 3.42, 2], h: 0, lean: .04, hands: [hl, hr], feet: [{ p: [.4, 0, 2] }, { p: [-.4, 0, 2] }] }); };
const P = [
  { cam: [1.5, 5.2, 13.5], look: [-1, 3.8, -3], fov: 46, mood: 'day', set() { standSen(5.2, -.2, -.5); K.root.visible = true; K.animate(1, { x: 0, z: 1.2, sit: 1, eye: .5 }); } },
  { cam: [-2.4, 4.6, -1.3], look: [-3.9, 3.1, -4.7], fov: 40, mood: 'day' },
  { cam: [-1.75, 3.45, -2.9], look: [-2.35, 3.17, -3.72], fov: 30, mood: 'day' },
  { cam: [-4.2, 3.95, -3.35], look: [-4.3, 3.05, -4.75], fov: 38, mood: 'day' },
  { cam: [-1.2, 2.3, 1.8], look: [-4.1, 1.7, -1.9], fov: 40, mood: 'day' },
  { cam: [3.4, 1.5, 4.6], look: [2.8, 2.3, -2.5], fov: 40, mood: 'night', set() { S.phone.visible = true; S.phone.visible = true; sofaSen(); S.phone.userData.draw(1.3, 1); home.door.userData.pivot.rotation.y = 1.2; } },
  { cam: [0.5, 2.2, 1.0], look: [8, 2.4, 3.4], fov: 44, mood: 'night', set() { home.door.userData.pivot.rotation.y = 1.25; sen.group.visible = false; } },
  { cam: [1.6, 3.6, 2.2], look: [2.1, 3.0, -2.0], fov: 30, mood: 'night', set() { S.phone.visible = true; sofaSen(); S.phone.userData.draw(1.3, 1); } },
  { cam: [.6, .9, 4.2], look: [0, .6, 1.2], fov: 36, mood: 'day', set() { K.root.visible = true; K.animate(1, { x: 0, z: 1.2, sit: 1, eye: .5 }); standSen(2.2, -1.5, -.3); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: .5, earA: .35, tilt: .15, look: [.1, -.12, .1], tailUp: .8 } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: 1.2, shine: 1, pupil: .6, look: [0, -.15, 0], ear: -.2 } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: 1.25, pupil: 1, ear: -.4, earY: .8, look: [0, .1, 0], crouch: .5 } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ squint: 1, blush: 1, look: [0, -.05, .2], tilt: .1 } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: 1.05, winkL: 1, blush: .5, look: [-.05, -.05, .15], mouth: true } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: .8, ear: .7, look: [0, .2, .3], lie: .6 } }); } },
  { cam: [0, .75, 4.6], look: [0, .55, 1.2], fov: 22, mood: 'day', set() { sen.group.visible = false; K.root.visible = true; K.animate(1, { x: 0, y: .06, z: 1.2, sit: 1, ...{ eye: 1.1, tilt: .4, look: [.15, -.25, 0], shine: .5 } }); } },
  { cam: [-.3, 3.6, 9.0], look: [0, 3.2, 3.0], fov: 16, mood: 'day', set: gripSet },
  { cam: [-5.5, 3.8, 3.4], look: [-.2, 3.2, 3.0], fov: 16, mood: 'day', set: gripSet },
  { cam: [-.46, 5.5, 3.02], look: [-.45, 3.3, 3.0], fov: 22, mood: 'day', set: gripSet },
];
const phone = (await import('./props.js')).makePhone(); scene.add(phone); S.phone = phone;
window.renderAt = (i) => {
  const p = P[Math.round(i)]; rod.visible = false; K.root.visible = false; phone.visible = false; sen.group.visible = !!p.set; home.door.userData.pivot.rotation.y = 0;
  home.setMood(p.mood);
  if (p.set) { sen.group.visible = true; p.set(); }
  camera.fov = p.fov; camera.position.set(...p.cam); camera.lookAt(...p.look); camera.updateProjectionMatrix();
  home.update(1); composer.render();
};
window.TOTAL = P.length; window.P = P; window.ready = true;
