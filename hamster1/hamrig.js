// Hamster "Bánh Bao": một cục bánh bao tròn, đầu liền thân. Dùng chung cho dựng lưới (buildham.js) và bộ xương (ham.js).
// Đơn vị mô hình: thân dài ~1.7, cao ~1.45 (sẽ thu nhỏ ~0.085 khi đặt vào phòng).
export const H = {
  body: { c: [0, .62, -.08], r: [.74, .62, .80] },
  head: { c: [0, .80, .42], r: [.60, .54, .52] }, k: .34,
  cheek: { c: [.36, .60, .58], r: [.24, .20, .22], bone: [.30, .60, .52] },
  muzzle: { c: [0, .70, .86], r: [.22, .17, .14] },
  ear: { c: [.40, 1.27, .30], r: [.15, .15, .06] },
  fore: { a: [.20, .42, .70], b: [.22, .22, .80], ra: .085, rb: .075 },
  hind: { a: [.38, .28, -.38], b: [.42, .05, -.16], ra: .14, rb: .1 },
  tail: { a: [0, .42, -.82], b: [0, .38, -.92], r: .07 },
  face: { eyeX: .25, eyeY: .92, eyeZ: .88, noseY: .78, noseZ: 1.0 }
};
export function hamBones() {
  const B = [], add = (n, p, j, e, r) => B.push({ n, p, j, e, r });
  add('body', null, H.body.c, [H.body.c[0], H.body.c[1], H.body.c[2] + .01], .7);
  add('head', 'body', H.head.c, [H.head.c[0], H.head.c[1], H.head.c[2] + .01], .5);
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    add('cheek' + k, 'head', [s * H.cheek.bone[0], H.cheek.bone[1], H.cheek.bone[2]], [s * H.cheek.c[0], H.cheek.c[1], H.cheek.c[2]], .2);
    add('ear' + k, 'head', [s * H.ear.c[0] * .9, H.ear.c[1] - .1, H.ear.c[2]], [s * H.ear.c[0], H.ear.c[1] + .1, H.ear.c[2]], .12);
    add('f' + k, 'body', [s * H.fore.a[0], H.fore.a[1] + .06, H.fore.a[2] - .06], [s * H.fore.b[0], H.fore.b[1], H.fore.b[2]], .08);
    add('h' + k, 'body', [s * H.hind.a[0], H.hind.a[1] + .05, H.hind.a[2]], [s * H.hind.b[0], H.hind.b[1], H.hind.b[2]], .1);
  }
  add('tail', 'body', H.tail.a, H.tail.b, .06);
  return B;
}
