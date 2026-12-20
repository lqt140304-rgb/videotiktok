// Ảnh thử mô hình Sen: node render.js stills 0 1 2 3 --page model.html
import { THREE } from './common.js';
import { makeStage } from './stage.js';
import { makeSen } from './sen.js';
const S = await makeStage(document.getElementById('c'));
const { scene, camera, composer, home, K } = S;
const A = makeSen(scene, { outfit: 'office' }), B = S.sen;   // B: pijama
K.root.visible = false;
const stand = (m, x, z, h, o = {}) => { const F = [Math.sin(h), 0, Math.cos(h)], Sd = [Math.cos(h), 0, -Math.sin(h)];
  const hand = s => ({ p: [x + Sd[0] * s * .7 + F[0] * .1, 3.6 - 1.5, z + Sd[2] * s * .7 + F[2] * .1], f: [0, -1, 0], n: [-Sd[0] * s, 0, -Sd[2] * s], curl: .3, th: .3 });
  m.pose({ pelvis: [x, 3.6, z], h, lean: .03, head: o.head || [0, 0], hands: o.hands || [hand(1), hand(-1)], feet: [1, -1].map(s => ({ p: [x + Sd[0] * s * .3 - F[0] * .1, 0, z + Sd[2] * s * .3 - F[2] * .1], f: [F[0] + Sd[0] * s * .15, 0, F[2] + Sd[2] * s * .15] })) }); };
const sit = (m, x, y, z, h) => { const F = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), Sd = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)), pel = new THREE.Vector3(x, y + .3, z);
  const lap = s => ({ p: pel.clone().addScaledVector(F, 1.05).addScaledVector(Sd, s * .4).add(new THREE.Vector3(0, .32, 0)).toArray(), f: F.clone().add(new THREE.Vector3(0, -.15, 0)).toArray(), n: [0, -1, 0], curl: .3 });
  m.pose({ pelvis: pel.toArray(), h, lean: .1, head: [.1, 0], hands: [lap(1), lap(-1)], feet: [1, -1].map(s => ({ p: pel.clone().addScaledVector(F, 1.8).addScaledVector(Sd, s * .34).setY(0).toArray(), f: F.toArray() })) }); };
const P = [
  { cam: [0, 3.5, 13], look: [0, 3.3, 1], fov: 34, set() { stand(A, -1.3, 1, 0); stand(B, 1.3, 1, 0); } },
  { cam: [0, 3.5, 13], look: [0, 3.3, 1], fov: 34, set() { stand(A, -1.3, 1, .8); stand(B, 1.3, 1, -.8); } },
  { cam: [0, 3.5, 13], look: [0, 3.3, 1], fov: 34, set() { stand(A, -1.3, 1, Math.PI / 2); stand(B, 1.3, 1, Math.PI + .5); } },
  { cam: [0, 5.2, 7.2], look: [0, 5.0, 1], fov: 30, set() { stand(A, -1.0, 1, .25); stand(B, 1.0, 1, -.25); } },
  { cam: [6.5, 3.0, 4.5], look: [3.0, 2.6, -2.6], fov: 34, set() { sit(A, 2.3, 1.88, -3.3, 0); sit(B, 4.4, 1.88, -3.3, 0); } },
];
window.renderAt = (i) => { const p = P[Math.round(i)]; home.setMood('day'); p.set(); camera.fov = p.fov; camera.position.set(...p.cam); camera.lookAt(...p.look); camera.updateProjectionMatrix(); home.update(1); composer.render(); };
window.TOTAL = P.length; window.ready = true;
