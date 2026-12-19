// Hai kiểu mèo Chiikawa: tròn như bánh mochi, chân chỉ là cục nhỏ nhú ra. Dùng chung cho dựng lưới (buildcat.js) và bộ xương (cat.js).
export const VARIANTS = {
  kitten: { // nhỏ, đầu to tròn, tai nhỏ, đuôi cụt
    body: { c: [0, .62, 0], r: [.66, .56, .62] }, head: { c: [0, 1.0, .42], r: [.86, .68, .7] }, k: .26,
    ear: { b: [.52, 1.5, .38], t: [.68, 1.9, .34], ra: .24, rb: .08 },
    fore: { a: [.3, .36, .56], b: [.34, .16, .7], ra: .17, rb: .15 }, hind: { a: [.4, .36, -.2], b: [.42, .16, -.05], ra: .22, rb: .18 },
    tail: [[0, .5, -.55], [0, .64, -.78], [0, .82, -.92]], tailR: [.12, .1, .08], face: { eyeX: .33, eyeY: .95, eyeZ: 1.05, noseY: .88, noseZ: 1.1 }
  },
  mama: { // to hơn, thân dài, đầu nhỏ hơn, tai nhọn lớn, đuôi dài xù
    body: { c: [0, .72, -.15], r: [.72, .64, .98] }, head: { c: [0, 1.15, .72], r: [.74, .62, .62] }, k: .22,
    ear: { b: [.46, 1.62, .66], t: [.66, 2.15, .6], ra: .23, rb: .07 },
    fore: { a: [.34, .4, .6], b: [.36, .16, .74], ra: .16, rb: .14 }, hind: { a: [.42, .4, -.55], b: [.44, .16, -.4], ra: .24, rb: .19 },
    tail: [[0, .66, -1.0], [0, .85, -1.45], [0, 1.15, -1.78]], tailR: [.17, .15, .1], face: { eyeX: .3, eyeY: 1.1, eyeZ: 1.3, noseY: 1.03, noseZ: 1.33 }
  }
};
export function bonesFor(name) {
  const S = VARIANTS[name], B = [], add = (n, p, j, e, r) => B.push({ n, p, j, e, r });
  const e1 = (c, dz = .01) => [c[0], c[1], c[2] + dz];
  add('body', null, S.body.c, e1(S.body.c), Math.max(...S.body.r));
  add('head', 'body', S.head.c, e1(S.head.c), Math.max(...S.head.r));
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    add('ear' + k, 'head', [s * S.ear.b[0], S.ear.b[1], S.ear.b[2]], [s * S.ear.t[0], S.ear.t[1], S.ear.t[2]], S.ear.ra);
    add('f' + k, 'body', [s * S.fore.a[0], S.fore.a[1], S.fore.a[2]], [s * S.fore.b[0], S.fore.b[1], S.fore.b[2]], S.fore.ra);
    add('h' + k, 'body', [s * S.hind.a[0], S.hind.a[1], S.hind.a[2]], [s * S.hind.b[0], S.hind.b[1], S.hind.b[2]], S.hind.ra);
  }
  for (let i = 0; i < 2; i++) add('t' + i, i ? 't0' : 'body', S.tail[i], S.tail[i + 1], S.tailR[i]);
  return B;
}
