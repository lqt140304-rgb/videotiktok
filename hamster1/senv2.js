// Sen bản người thật (mô hình của phiên Bé Cam tập 2, sen2/sen.js) bọc lại theo giao diện animate(t, o) cũ của sen.js
// để scene.js không phải đổi: o = { x z h walk ph sit bend crouch look armL armR ikL ikR props expr outfit }.
// Mô hình gốc cao ~7.1 đơn vị, quay mặt +z; thu về ~1.6 m.
import { THREE, lerp, clamp } from './common.js';
import { makeSen as makeSenRig } from './sen2/sen.js';
import { roundBox } from './sen.js';

const K = .225, V = (x, y, z) => new THREE.Vector3(x, y, z);
const STAND = 3.55;

export function makeSen() {
  const root = new THREE.Group();
  const rigs = { home: makeSenRig(root, { outfit: 'home' }), office: makeSenRig(root, { outfit: 'office' }) };
  const head = new THREE.Group();   // điểm đầu (theo đầu của bộ đang hiện) cho camera nhắm
  root.add(head);
  // ---- đồ cầm tay: kích thước mét, gắn vào nhóm bám theo bàn tay ----
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, ...o });
  const G = () => new THREE.Group();
  const holdR = G(), holdL = G(), bagG = G(); root.add(holdR, holdL, bagG);
  const props = {};
  // túi đeo vai: gắn vào thân (torso) của bộ đồ công sở, quai vắt qua vai trái, túi nằm sát hông (đơn vị mô hình)
  props.bag = G(); { const bagM = new THREE.MeshPhysicalMaterial({ color: 0xC98B5E, roughness: .55, clearcoat: .3 }), x = -.78;
    const bg = new THREE.Mesh(roundBox(1.1, .9, .34, .12), bagM); bg.position.set(x, .05, .02); bg.rotation.y = Math.PI / 2; props.bag.add(bg);
    const flap = new THREE.Mesh(roundBox(1.12, .36, .06, .03), new THREE.MeshPhysicalMaterial({ color: 0xB37748, roughness: .5, clearcoat: .3 })); flap.position.set(x - .19, .34, .02); flap.rotation.y = Math.PI / 2; props.bag.add(flap);
    const pts = [[x + .02, .48, .42], [-.66, 1.3, .38], [-.5, 2.0, .3], [-.42, 2.33, .02], [-.5, 2.0, -.32], [-.66, 1.3, -.38], [x + .02, .48, -.38]].map(q => V(...q));
    props.bag.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .045, 8), bagM));
    rigs.office.parts.torso.add(props.bag); }
  props.phone = G(); { const ph = new THREE.Mesh(roundBox(.07, .145, .009, .008), new THREE.MeshPhysicalMaterial({ color: 0x8FB7E8, roughness: .3, clearcoat: 1 })); props.phone.add(ph); const scr = new THREE.Mesh(new THREE.PlaneGeometry(.06, .13), new THREE.MeshBasicMaterial({ color: 0xEAF6FF })); scr.position.z = .005; props.phone.add(scr); holdR.add(props.phone); }
  props.mug = G(); { const mg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .036, .09, 24), new THREE.MeshPhysicalMaterial({ color: 0xFFF2D8, roughness: .3, clearcoat: .8 })); props.mug.add(mg); const cof = new THREE.Mesh(new THREE.CircleGeometry(.036, 20), std(0x5a3420, { roughness: .2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = .04; props.mug.add(cof); holdL.add(props.mug); }
  props.bandaid = new THREE.Mesh(roundBox(.06, .02, .004, .002), std(0xE8B48A, { roughness: .7 })); holdL.add(props.bandaid);
  props.seed = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), std(0x2b2420)); props.seed.scale.set(1, .6, 1.8); holdR.add(props.seed);
  props.note = new THREE.Mesh(new THREE.PlaneGeometry(.075, .075), std(0xFFE96B, { roughness: .8, side: THREE.DoubleSide })); holdR.add(props.note);
  props.tissue = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), std(0xffffff, { roughness: 1 })); props.tissue.scale.set(1, .8, 1.2); holdR.add(props.tissue);
  props.carrier = G(); { const cm = new THREE.MeshPhysicalMaterial({ color: 0xF4A9B8, roughness: .5, clearcoat: .4 }); const c = new THREE.Mesh(roundBox(.3, .34, .22, .06), cm); c.castShadow = true; c.position.y = -.2; props.carrier.add(c); const hd = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 20, Math.PI), cm); hd.position.y = -.03; props.carrier.add(hd); holdL.add(props.carrier); }
  for (const k in props) props[k].visible = false;
  // dép đi trong nhà: đế phẳng hình bàn chân + quai vải trùm nửa trước, hở gót thấy bàn chân
  for (const R of Object.values(rigs)) for (const L of R.legs) {
    const skin = L.ankle.material, up = new THREE.SphereGeometry(1, 32, 14, 0, Math.PI, 0, Math.PI / 2); up.scale(.25, .2, .5); up.translate(0, -.1, -.02);
    L.foot.geometry.dispose(); L.foot.geometry = up; L.foot.material = L.foot.material.clone(); L.foot.material.side = THREE.DoubleSide;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 8, 24, Math.PI), L.foot.material); rim.scale.set(.25, .2, 1); rim.rotation.set(0, 0, 0); rim.position.set(0, -.1, -.02); L.foot.add(rim);
    const ft = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), skin); ft.scale.set(.17, .1, .44); ft.position.set(0, -.04, -.04); L.foot.add(ft);
    const so = new THREE.CylinderGeometry(1, 1, 1, 40); so.scale(.24, .07, .56); L.sole.geometry.dispose(); L.sole.geometry = so;
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // FK kiểu sen.js cũ: [vai x, y, z, khuỷu x, cổ tay] -> vị trí cổ tay (đơn vị mô hình, so với vai)
  const fk = (p, side) => { const e = new THREE.Euler(p[0] || 0, p[1] || 0, p[2] || 0), q = new THREE.Quaternion().setFromEuler(e);
    const up = V(0, -1, 0).applyQuaternion(q), lo = V(0, -1, 0).applyAxisAngle(V(1, 0, 0), p[3] || 0).applyQuaternion(q);
    return up.multiplyScalar(1.25).add(lo.multiplyScalar(1.1)); };
  let cur = rigs.home;
  const tmp = V(0, 0, 0);
  const S = {
    root, props,
    get torso() { return cur.parts.torso; },
    animate(t, o = {}) {
      const outfit = o.outfit || 'home'; cur = rigs[outfit] || rigs.home;
      for (const k in rigs) rigs[k].group.visible = rigs[k] === cur;
      root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.set(0, o.h || 0, 0); root.scale.setScalar(K * (o.scale ?? 1));
      root.updateMatrixWorld(true);
      const w = o.walk || 0, ph = o.ph ?? t * 7, sit = o.sit || 0, bend = o.bend || 0, crouch = clamp((o.crouch || 0) * (1 - sit));
      const bob = Math.abs(Math.sin(ph)) * .08 * w;
      // hông: đứng / ngồi xổm / ngồi bệt
      const py = lerp(lerp(STAND - .08 * w + bob, 1.75, crouch), .55, sit), pz = lerp(-.25 * crouch, -.4, sit);
      const lean = lerp(bend * .85 + crouch * .35 + .08 * w + Math.sin(t * 1.4) * .012, .2 + bend * .5, sit);
      const pel = [0, py, pz];
      // chân
      const feet = [1, -1].map(side => {
        const sw = Math.sin(ph + (side > 0 ? 0 : Math.PI)) * w;
        if (sit > .5) return { p: [side * .55, 0, 2.6], pole: [side * .4, 3, 1] };
        return { p: [side * lerp(.38, .55, crouch), Math.max(0, -Math.cos(ph + (side > 0 ? 0 : Math.PI))) * .35 * w, sw * .75 + crouch * .35], pole: [side * .2, crouch * 1.5, 3] };
      });
      // tay: vị trí cổ tay trong hệ mô hình
      const chestY = py + 2.2 * Math.cos(lean) - .47, chestZ = pz + 2.2 * Math.sin(lean);
      const PP = o.props || {};
      const hands = [1, -1].map(side => {
        const k = side > 0 ? 'R' : 'L', shp = V(side * .5, chestY, chestZ);
        let p;
        const tg = o['ik' + k];
        if (tg) { p = root.worldToLocal(tmp.copy(tg)).clone(); }
        else if (o['arm' + k]) p = shp.clone().add(fk(o['arm' + k], side));
        else { const sw = Math.sin(ph + (side > 0 ? Math.PI : 0)) * w; p = V(side * (.72 + sit * .2), lerp(py - 1.55, .3, sit), pz + sw * .6 + sit * 1.2 + .12); }
        const hold = side < 0 ? (PP.mug || PP.carrier || PP.bandaid) : (PP.phone || PP.seed || PP.note || PP.tissue);
        const out = p.clone().sub(shp); out.y = 0;
        let f = (o['ik' + k] || o['arm' + k]) ? p.clone().sub(shp).normalize().add(V(0, -.2, 0)).normalize() : V(0, -1, .05).normalize(), n = [-side * .6, 0, .8], curl = hold ? .75 : (o['grip' + k] ?? .3);
        // cầm điện thoại: tay đưa ra trước ngực (đọc) hoặc giơ ngang mặt (quay phim), lòng bàn tay đỡ máy, ngón không xuyên máy
        if (k === 'R' && PP.phone && !tg) { const film = o.phonePose === 'film';
          p = V(.3, film ? chestY + .3 : chestY - .6, chestZ + (film ? 1.45 : 1.05));
          f = film ? V(-.1, 1, .2).normalize() : V(-.25, .4, 1).normalize(); n = film ? [0, .15, -1] : [0, 1, -.4]; curl = .2; }
        return { p: p.toArray(), f: f.toArray(), n, curl, th: hold ? .45 : .3 };
      });
      const lk = o.look || [0, 0, 0];
      cur.pose({ pelvis: pel, h: 0, lean, head: [lk[1] * .9 - bend * .2, lk[0]], hands, feet });
      root.updateMatrixWorld(true);
      // điểm đầu + đồ cầm
      cur.parts.head.getWorldPosition(head.position); root.worldToLocal(head.position);
      for (const k in props) props[k].visible = !!PP[k];
      const hs = 1 / K;
      for (const [grp, A] of [[holdL, cur.arms[1]], [holdR, cur.arms[0]]]) {
        A.hand.updateMatrixWorld(true);
        const m = A.hand.matrixWorld, pos = V(0, .17, .065).applyMatrix4(m), q = new THREE.Quaternion(); A.hand.getWorldQuaternion(q);
        grp.position.copy(root.worldToLocal(pos)); grp.quaternion.copy(root.quaternion.clone().invert().multiply(q)); grp.scale.setScalar(hs / (o.scale ?? 1));
      }
      root.updateMatrixWorld(true);
    },
    handPos(k, out = new THREE.Vector3()) { return (k === 'L' ? holdL : holdR).getWorldPosition(out); }
  };
  Object.defineProperty(S, 'head', { value: { getWorldPosition: (out = new THREE.Vector3()) => head.getWorldPosition(out) } });
  return S;
}
