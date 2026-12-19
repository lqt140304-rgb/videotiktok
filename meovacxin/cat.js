import { THREE, lerp, clamp, sstep, hash, V, soft, noiseTex, canvasTex } from './common.js';

// ---------- fur: layered shells over a coloured base, with tabby markings ----------
const SHELLS = 14;
const furBump = noiseTex(256, 7, 12), furAlpha = noiseTex(512, 99, 18);
const shellMats = [];
for (let i = 1; i <= SHELLS; i++) {
  const k = i / SHELLS;
  shellMats.push(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, alphaMap: furAlpha, alphaTest: .1 + k * .74,
    color: new THREE.Color().setScalar(lerp(.62, 1.04, k))
  }));
}
const furMat = new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: .95, sheen: 1, sheenColor: new THREE.Color(0xFFE6C4), sheenRoughness: .5,
  bumpMap: furBump, bumpScale: 1.4
});
function fuzz(mesh, n, total) {
  for (let i = 1; i <= n; i++) {
    const s = new THREE.Mesh(mesh.geometry, shellMats[Math.max(0, Math.round(i * SHELLS / n) - 1)]);
    s.scale.setScalar(1 + i * total / n); mesh.add(s);
  }
  return mesh;
}
function ellG(colorFn) {
  const g = new THREE.SphereGeometry(1, 56, 40), pos = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { colorFn(c, pos.getX(i), pos.getY(i), pos.getZ(i)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function fur(P, fn, n = SHELLS, total = .075) {
  const A = new THREE.Color(P.main), B = new THREE.Color(P.dark), W = new THREE.Color(P.white);
  const m = new THREE.Mesh(ellG((c, x, y, z) => fn(c, x, y, z, A, B, W)), furMat);
  m.castShadow = true; m.receiveShadow = true; return fuzz(m, n, total);
}
const ss = sstep;
const speckle = (x, y, z) => hash(Math.floor(x * 9) * 3.1 + Math.floor(y * 9) * 7.7 + Math.floor(z * 9) * 13.3) - .5;

export const ORANGE = { main: 0xF4A24C, dark: 0xC8701F, white: 0xFFF7EC };
export const CREAM = { main: 0xF8CB86, dark: 0xE0A055, white: 0xFFF8EE };
export const GREY = { main: 0xA3ABB5, dark: 0x6F7984, white: 0xF0F2F4 };

const bodyC = (c, x, y, z, A, B, W) => {
  const ao = lerp(.74, 1, ss(-.95, .45, y));
  const belly = ss(-.35, -.7, y), chest = ss(.55, .9, z) * ss(.15, -.25, y);
  const stripe = ss(.5, .85, Math.sin(z * 10 + Math.sin(x * 4 + y * 3) * .9)) * ss(-.15, .5, y);
  c.copy(A).lerp(B, clamp(stripe * .85 + speckle(x, y, z) * .25)).lerp(W, clamp(belly + chest)).multiplyScalar(ao);
};
const headC = (c, x, y, z, A, B, W) => {
  const muzzle = ss(.4, .5, z) * ss(-.02, -.12, y) + ss(.5, .62, z) * ss(.08, -.02, y) * ss(.3, .1, Math.abs(x));
  const stripes = ss(.8, .92, Math.cos(x * 13)) * ss(.45, .72, y) * ss(-.05, .45, z);
  const cheek = ss(.8, .92, Math.sin(y * 17)) * ss(.5, .82, Math.abs(x)) * ss(.0, .4, z) * ss(.2, -.2, y);
  const ao = lerp(.8, 1, ss(-.9, .3, y));
  c.copy(A).lerp(B, clamp(stripes * .8 + cheek * .6 + speckle(x, y, z) * .25)).lerp(W, clamp(muzzle)).multiplyScalar(ao);
};
const upperC = (c, x, y, z, A, B, W) => { const st = ss(.6, .85, Math.sin(y * 12 + x * 2)); c.copy(A).lerp(B, st * .6).lerp(W, ss(.55, 1, -y) * .85); };
const lowerC = (c, x, y, z, A, B, W) => { c.copy(W).lerp(A, ss(.35, .9, y) * .8); };
const pawC = (c, x, y, z, A, B, W) => { c.copy(W); };
const tuftC = (c, x, y, z, A, B, W) => { c.copy(W).lerp(A, ss(.3, .95, y) * .5); };

const irisTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  r.addColorStop(0, '#FFE680'); r.addColorStop(.45, '#E8A82E'); r.addColorStop(.85, '#8A5A12'); r.addColorStop(1, '#2a1a08');
  g.fillStyle = r; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
  for (let i = 0; i < 28; i++) { g.strokeStyle = `rgba(120,70,10,${.18})`; g.lineWidth = 1.5; const a = i / 28 * 6.283; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 16, h / 2 + Math.sin(a) * 16); g.lineTo(w / 2 + Math.cos(a) * 58, h / 2 + Math.sin(a) * 58); g.stroke(); }
});

export function makeCat(P) {
  const root = new THREE.Group();
  const torso = new THREE.Group(); root.add(torso);
  const body = fur(P, bodyC); body.scale.set(.62, .56, .95); body.position.set(0, 0, .45); torso.add(body);
  const chest = fur(P, bodyC, 8, .08); chest.scale.set(.52, .52, .46); chest.position.set(0, .1, 1.12); torso.add(chest);

  // legs: hip -> upper -> knee -> lower -> ankle -> paw
  const legs = [];
  const mkLeg = (front, side, raise) => {
    const grp = new THREE.Group(); grp.position.set(side * (front ? .3 : .4), front ? -.05 : -.02, front ? 1.0 : .1); torso.add(grp);
    const up = fur(P, upperC, 7, .1); grp.add(up);
    const knee = new THREE.Group(); grp.add(knee);
    const low = fur(P, lowerC, 6, .1); knee.add(low);
    const ankle = new THREE.Group(); knee.add(ankle);
    const paw = fur(P, pawC, 7, .1); paw.scale.set(.19, .1, .27); paw.position.set(0, -.09, .08); ankle.add(paw);
    for (const k of [-1, 0, 1]) { const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), soft(0xE7C9B0, .9)); toe.scale.set(.012, .012, .08); toe.position.set(k * .05, -.09, .31); ankle.add(toe); }
    const o = { front, grp, knee, ankle, up, low, off: 0, raise, side };
    o.set = (a1, a2, sc, flat) => {
      const Lu = .46 * sc, Ll = .36 * sc;
      grp.rotation.x = a1; knee.rotation.x = a2; knee.position.y = -Lu;
      up.position.y = -Lu / 2; up.scale.set(front ? .2 : .3, Lu * .62, front ? .2 : .3);
      low.position.y = -Ll / 2; low.scale.set(front ? .15 : .16, Ll * .66, front ? .15 : .16);
      ankle.position.y = -Ll; ankle.rotation.x = clamp(-(a1 + a2 + torso.rotation.x) * flat, -1.6, 1.6);
    };
    legs.push(o); return o;
  };
  mkLeg(true, -1, false).off = 0; mkLeg(true, 1, true).off = Math.PI; mkLeg(false, -1, false).off = Math.PI; mkLeg(false, 1, false).off = 0;

  // head
  const head = new THREE.Group(); root.add(head);
  const headM = fur(P, headC); headM.scale.set(.9, .76, .8); head.add(headM);
  const neck = fur(P, bodyC, 6, .08); neck.scale.set(.46, .5, .46); root.add(neck);
  const eyes = [], pupils = [], ears = [];
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * .52, .72, .02); head.add(ear);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.34, .68, 28), soft(P.main, .85)); cone.scale.z = .38; cone.castShadow = true; ear.add(cone);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.22, .48, 24), soft(0xF3A3AE, .8)); inner.scale.z = .3; inner.position.set(0, -.04, .08); ear.add(inner);
    for (let k = 0; k < 3; k++) { const tf = new THREE.Mesh(new THREE.ConeGeometry(.025, .2, 6), soft(P.white, 1)); tf.position.set((k - 1) * .06, -.1, .11); tf.rotation.z = (k - 1) * .22; ear.add(tf); }
    ear.userData = { s }; ears.push(ear);

    const eye = new THREE.Group(); eye.position.set(s * .37, .1, .76);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0x1a1210, roughness: .2, clearcoat: 1 })); ball.scale.set(.18, .21, .12); eye.add(ball);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: irisTex })); iris.scale.set(.145, .175, 1); iris.position.z = .119; eye.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x0a0605 })); pupil.scale.set(.06, .12, 1); pupil.position.z = .121; eye.add(pupil); pupils.push(pupil);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), hlMat); hl.position.set(s * -.03 + .045, .08, .13); eye.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), hlMat); hl2.position.set(-.05, -.07, .13); eye.add(hl2);
    head.add(eye); eyes.push(eye);
    for (let k = 0; k < 3; k++) {
      const wk = new THREE.Mesh(new THREE.CylinderGeometry(.007, .003, .72, 5), soft(0xFFFFFF, .5));
      wk.position.set(s * .76, -.18 - k * .06, .5); wk.rotation.z = s * (Math.PI / 2 - .05 + k * .14); wk.rotation.y = -s * .4; head.add(wk);
    }
    for (let k = 0; k < 2; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(.006, .003, .3, 5), soft(0xFFFFFF, .5)); br.position.set(s * .42, .36 + k * .04, .62); br.rotation.z = s * (.5 + k * .3); head.add(br); }
    const cheek = fur(P, tuftC, 8, .22); cheek.scale.set(.27, .2, .24); cheek.position.set(s * .66, -.2, .26); cheek.rotation.z = s * .5; head.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), soft(0xF28FA0, .35)); nose.scale.set(1.15, .82, .8); nose.position.set(0, -.13, .79); head.add(nose);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(.078, .011, 8, 18, Math.PI), soft(0x6b3b2a, .6)); m.position.set(s * .078, -.22, .76); m.rotation.z = Math.PI; head.add(m);
  }
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), soft(0x7a2e3a, .5)); mouthO.scale.set(1, 1.15, .5); mouthO.position.set(0, -.32, .72); head.add(mouthO);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), soft(0xF27F96, .5)); tongue.scale.set(1, .6, .6); tongue.position.set(0, -.37, .74); head.add(tongue);

  // tail
  const tail = [];
  for (let i = 0; i < 12; i++) {
    const s = fur(P, (c, x, y, z, A, B, W) => c.copy(i > 9 ? W : (i % 3 == 2 ? B : A)), 4, .1); s.scale.setScalar(lerp(.2, .12, i / 11)); root.add(s); tail.push(s);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x3b2a1a, transparent: true, opacity: .2 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; root.add(shadow);

  const tmp = new THREE.Vector3();
  return {
    root, group: root, head,
    animate(t, o = {}) {
      const sit = o.sit || 0, lie = o.lie || 0, w = o.w || 0, ph = o.ph || 0, crouch = o.crouch || 0, paw = o.paw || 0, puff = o.puff || 0;
      const lk = o.look || [0, 0, 0], br = Math.sin(t * 2.6) * .015, stride = Math.abs(Math.sin(ph)) * w;
      root.position.set(o.x || 0, (o.y || 0) + (o.bob || 0), o.z || 0); root.rotation.set(0, o.h || 0, o.roll || 0); root.scale.setScalar(o.scale ?? 1);
      torso.position.set(0, lerp(lerp(1.04, .4, sit), .38, lie) - crouch * .2 + stride * .04, lerp(0, -.4, sit) * (1 - lie));
      torso.rotation.x = -.95 * sit * (1 - lie) - .05 * lie + crouch * .22 + Math.sin(ph * 2) * .025 * w;
      torso.rotation.z = Math.sin(ph) * .03 * w; torso.updateMatrix();
      body.scale.set(.62, lerp(.56, .4, lie) * (1 + br), .95);
      neck.position.set(0, 0, 0);
      legs.forEach(l => {
        const f = l.front, s = Math.sin(ph + l.off), c = Math.cos(ph + l.off);
        let a1 = .55 * s * w + (f ? 0 : .08 * (1 - w)), a2 = .9 * Math.max(0, -c) * w + (f ? 0 : .12 * (1 - w)), sc = 1, flat = .65;
        a1 += crouch * (f ? .55 : -.2); a2 += crouch * (f ? .5 : .45);
        a1 = lerp(a1, f ? .95 : .17, sit); a2 = lerp(a2, f ? 0 : -.79, sit); sc = lerp(sc, f ? 1.18 : 1, sit); flat = lerp(flat, 1, sit);
        a1 = lerp(a1, f ? -1.3 : -1.0, lie); a2 = lerp(a2, 0, lie); sc = lerp(sc, .55, lie); flat = lerp(flat, 1, lie);
        if (l.raise && paw) { a1 = lerp(a1, -1.25, paw); a2 = lerp(a2, -.6 + Math.sin(t * 11) * .4 * (o.wave || 0) - Math.sin(t * 8) * .18 * (o.lick || 0), paw); sc = lerp(sc, 1, paw); flat = lerp(flat, .1, paw); }
        l.set(a1, a2, sc, flat);
        l.grp.visible = !(!f && lie > .6);
      });
      const hy = lerp(lerp(1.44, 1.78, sit), .8, lie) - crouch * .34 + br + stride * .03, hz = lerp(lerp(1.5, .12, sit), 1.6, lie) + crouch * .12;
      head.position.set(0, hy, hz);
      head.rotation.set(lk[1] + sit * .1 + lie * .2 + Math.sin(ph * 2) * .04 * w, lk[0] + Math.sin(t * .6) * .05, lk[2] + Math.sin(t * .9) * .03);
      neck.position.set(0, hy - .38 * (1 - lie * .5), hz - .32);
      const blink = (t % 3.3) < .11 ? .08 : 1, open = clamp((o.eye ?? 1) * blink, .06, 1.15);
      eyes.forEach(e => e.scale.set(1, open, 1));
      pupils.forEach(p => p.scale.set(.06 * (o.pupil ?? 1), .12, 1));
      ears.forEach((e, i) => { const s = e.userData.s; e.rotation.z = -s * (.38 + (o.ear || 0)) + (hash(Math.floor(t * 1.7) + i * 9) > .86 ? Math.sin(t * 40) * .1 : 0); e.rotation.x = (o.ear || 0) * .4; });
      mouthO.visible = tongue.visible = !!o.mouth;
      const sp = o.wag ?? 2.2, amp = o.tailAmp ?? .5, up = o.tailUp ?? .5;
      tail.forEach((s, i) => {
        const u = i / 11;
        tmp.set(Math.sin(t * sp - u * 2.6) * amp * u, .22 + up * u * 1.3 - (1 - up) * u * u * .2, -.4 - u * 1.0 * (1 - .25 * up)).applyMatrix4(torso.matrix);
        const a = u * 2.3, cx = .6 - .6 * Math.cos(a) + Math.sin(t * sp * .5 - u) * .06, cz = -.62 + .6 * Math.sin(a), k = clamp(sit + lie);
        s.position.set(lerp(tmp.x, cx, k), lerp(tmp.y, .13 + (lie ? 0 : 0), k), lerp(tmp.z, cz, k));
        s.scale.setScalar(lerp(.2, .12, u) * (1 + puff * .6));
      });
      shadow.scale.set(1.0, lerp(1.9, 1.25, sit), 1); shadow.position.z = lerp(.45, .1, sit);
      shadow.rotation.z = 0;
    }
  };
}
