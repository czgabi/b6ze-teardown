// Bolt-on parts: alternator and belt, starter, water pipes, hangers, mounts, dipstick.
import { beltPath } from '../../kin.mjs';
export default function ({ L, add }) {
  const { S, U, fin, cast, exX, exY, exZ, circ, rect, poly, u2, h2, roundCs, ring2, latheX, latheY, ringX, ringY, cylX, cylY, cylZ, T, bolt, nut, frameY, tr, mul, sweep, tube, bend, prism, box, nrm } = L;
  const { sin, cos, PI, hypot, abs, min, max } = Math, RAD = PI / 180;
  // a cutter without a finish of its own leaves a machined face
  const cut = (a, ...b) => L.cut(a, ...b.flat().map(c => c.getMesh().runOriginalID.every(i => L.finishOf.has(i)) ? c : fin(c, 'machAl')));
  const at = (p, d, hint) => frameY(p, d, hint);
  const trim = (g, p, d, k = 'machAl') => cut(g, fin(box(-300, 0, -300, 300, 300, 300).transform(frameY(p, d, abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), k));
  // sheet metal strip seen from the side: polyline (z, y) given a thickness
  const strip = (pts, t, r = 6) => { const p = bend(pts.map(q => [q[0], q[1], 0]), r, 6), a = [], b = []; p.forEach((q, i) => { const o = p[max(0, i - 1)], n = p[min(p.length - 1, i + 1)], l = hypot(n[0] - o[0], n[1] - o[1]), nx = -(n[1] - o[1]) / l * t / 2, ny = (n[0] - o[0]) / l * t / 2; a.push([q[0] + nx, q[1] + ny]); b.push([q[0] - nx, q[1] - ny]); }); const P = [...a, ...b.reverse()]; const c = poly(P); return c.area() > 1 ? c : poly(P.reverse()); };

  // ---------------- alternator (sculpted round its own axis, then placed) ----------------
  const AY = 78, AZ = -176, aAt = tr(0, AY, AZ), aMot = { t: 'spin', y: AY, z: AZ, k: 68 / 31 }, PIV = [10, -144], EAR = [147, -208];
  { const N = 80, polar = (n, a0, f) => Array.from({ length: n }, (_, k) => f((a0 + k * 360 / n) * RAD, k));
    const lug = (yz, r) => { const y = yz[0] - AY, z = yz[1] - AZ, l = hypot(y, z); return h2(circ(r, z, y), circ(r * 1.7, z / l * 46, y / l * 46)); };
    const bore = circ(57.5, 0, 0, N), tie = polar(4, 28, a => [65 * cos(a), 65 * sin(a)]);
    const face = inner => [[0, 0]]; void face;
    const slotted = (g, x0, x1, xf0, xf1, n2) => { // axial cooling slots round the rim that wrap onto the end face
      const rim = polar(n2, 180 / n2, a => exX(roundCs(rect(-2.7, 48, 2.7, 70), 1.2), x0, x1, 0).rotate([a / RAD, 0, 0])), win = polar(12, 15, a => exX(roundCs(poly([[-3.4, 27], [3.4, 27], [6.6, 45], [-6.6, 45]]), 2), xf0, xf1, 0).rotate([a / RAD, 0, 0])); return cut(g, fin(U(rim, win), 'machAl')); };
    // drive end housing
    let fr = fin(U(ringX([[-108, 9], [-108, 18], [-106.5, 20.5], [-101, 22], [-99.6, 26], [-98, 48], [-95, 55], [-89, 60], [-84, 62], [-54, 62], [-52, 61.4], [-52, 56.5], [-84, 56.5], [-90, 53], [-93.5, 46], [-94.5, 24], [-90, 21], [-90, 9]], N), exX(lug(PIV, 10.5).subtract(bore), -96, -84.2, 1), tie.map(([y, z]) => cylX(-84, -52, 6.4, y, z))), 'castAl');
    fr = slotted(fr, -87, -62, -102, -90, 30);
    fr = cut(fr, fin(U(cylX(-100, -80, 5.1, PIV[0] - AY, PIV[1] - AZ, 20), ringX([[-108.5, 15], [-108.5, 17], [-106, 17], [-106, 15]], 48), tie.map(([y, z]) => cylX(-90, -50, 2.6, y, z, 12))), 'machAl'));
    // upper lug and rear housing
    let rr = fin(U(ringX([[-28, 56.5], [-28, 61.4], [-26, 62], [10, 62], [17, 60], [22, 55], [24.5, 47], [26, 22], [28, 19], [28, 0], [20, 0], [20, 20], [19, 45], [15, 52], [8, 56.5]], N), exX(lug(PIV, 10.5).subtract(bore), -57.8, -45, 1).intersect(cylX(-60, -40, 200)), tie.map(([y, z]) => cylX(-28, 4, 6.4, y, z)), exX(roundCs(rect(-26, 28, 26, 58), 5).rotate(-55), 6, 27, 1.5)), 'castAl');
    const rear = slotted(rr, -14, 8, 14, 30, 30);
    const mid = fin(U(exX(u2(circ(61, 0, 0, N), tie.map(([y, z]) => circ(6.4, z, y))).subtract(circ(50.5, 0, 0, N)), -52, -28, .3)), 'steel'), lam = fin(U(Array.from({ length: 7 }, (_, i) => ringX([[-49.6 + i * 3, 60.5], [-49.6 + i * 3, 65], [-48.6 + i * 3, 65], [-48.6 + i * 3, 60.5]], 64))), 'steel');
    // the lugs on the rear half hang from the stator band region through a cast saddle
    const saddle = fin(cut(U(exX(u2(lug(EAR, 11)).subtract(circ(61, 0, 0, N)), -60, -45.6, 1)), cylX(-70, -40, 3.4 + .75, EAR[0] - AY, EAR[1] - AZ, 20)), 'castAl');
    let body = U(fr, cut(rear, cylX(-70, -40, 5.1, PIV[0] - AY, PIV[1] - AZ, 20)), cut(mid, U(lam)), saddle);
    body = cut(body, fin(U(tie.map(([y, z]) => cylX(-90, -7, 2.62, y, z, 12))), 'machAl'));
    // stator windings: a scalloped copper crown on both ends of the iron
    const crown = u2(circ(55, 0, 0, 72)).subtract(u2(circ(48.8, 0, 0, 64), polar(36, 0, a => circ(1.5, 55.2 * sin(a), 55.2 * cos(a), 8)))); body = U(body, fin(U(exX(crown, -63, -52, 1.2), exX(crown, -28, -17, 1.2)), 'copper'));
    // rear details: output post, plug, end cap
    const post = fin(U(latheX([[24, 7], [30, 7], [31, 6]], 24), latheX([[31, 3], [44, 3], [45, 2.4]], 16)), 'plastic'), pn = nut({ d: 6, af: 10, finish: 'zinc' }).transform(L.rotZ(-PI / 2)), px = -20, pz = -42; const plug = fin(cut(exX(roundCs(rect(-9, -6, 9, 6), 2), 26, 40, .6), exX(roundCs(rect(-7.4, -4.4, 7.4, 4.4), 1.2), 30, 45)), 'plastic');
    const tb = bolt({ d: 5, L: 76, af: 8, head: 3.6, finish: 'zinc', thread: false }), piv = bolt({ d: 10, L: 62, af: 14, head: 7, flange: 20, finish: 'zinc' });
    add('alternator', [{ geo: body, at: aAt }, { geo: U(T(post, 0, px, pz), T(pn, 32, px, pz)), at: aAt }, { geo: T(plug, 0, 34, 28), at: aAt }, ...tie.map(([y, z]) => ({ geo: tb, at: mul(aAt, at([-84, y, z], [-1, 0, 0], [0, 1, 0])) })), { geo: piv, at: at([-96, ...PIV], [-1, 0, 0], [0, 1, 0]) }]);
    // rotor: V pulley, nut, shaft, fan, claw poles
    const V = -122; const pul = ringX([[-113, 8.4], [-113, 19], [-114.6, 21], [-114.6, 32.8], [-115.4, 34], [V + 5.1, 34], [V + 2.5, 25], [V - 2.5, 25], [V - 5.1, 34], [V - 6.6, 34], [V - 7.4, 32.8], [V - 7.4, 23], [V - 6, 21], [V - 4, 17], [V - 4, 8.4]], 64);
    const claw = (x0, x1, a0) => polar(6, a0, a => exX(poly([[-14, 26], [-12, 48], [12, 48], [14, 26]]).intersect(circ(48, 0, 0, N)), x0, x0 + 9, .6).add(L.Manifold.hull([exX(poly([[-11, 40], [-10, 48], [10, 48], [11, 40]]).intersect(circ(48, 0, 0, N)), min(x0 + 4, x0 + 5), max(x0 + 4, x0 + 5)), exX(poly([[-4, 43], [-4, 48], [4, 48], [4, 43]]).intersect(circ(48, 0, 0, N)), x1 - .5, x1 + .5)])).rotate([a / RAD, 0, 0]));
    const claws = U(claw(-68, -20, 0), exX(circ(30), -68, -12)), claws2 = U(claw(-68, -20, 0)).rotate([0, 180, 0]).translate([-80, 0, 0]).rotate([30, 0, 0]);
    const fan = (x, s) => fin(U(exX(circ(46, 0, 0, 64).subtract(circ(9)), x, x + 1.6), polar(13, 0, a => exX(h2(circ(.8, -2, 26, 8), circ(.8, 6, 34, 8)).add(h2(circ(.8, 6, 34, 8), circ(.8, 9, 45, 8))), s > 0 ? x : x - 9, s > 0 ? x + 9 : x + 1.6).rotate([a / RAD, 0, 0]))), 'steel');
    const rot = U(fin(pul, 'blackPaint'), fin(U(latheX([[-137, 7], [-136, 8.3], [-68, 8.3]], 32), latheX([[-14, 8.3], [18, 8.3]], 32)), 'ground'), fin(exX(L.hexCs(22), -132, -126, .8), 'zinc'), fin(U(claws, claws2), 'machIron'), fan(-72, -1), fan(-9.6, 1));
    add('alternator', { geo: rot, at: aAt, mot: aMot }); }

  // slotted strap with lock bolt and jack bolt; the slot is an arc round the lower pivot
  { const dy = EAR[0] - PIV[0], dz = EAR[1] - PIV[1], R = hypot(dy, dz), a0 = Math.atan2(dz, dy), on = (r, a) => [PIV[1] + r * sin(a), PIV[0] + r * cos(a)]; // -> (z, y)
    const arc = (r, a, b, w, n = 10) => { const p = Array.from({ length: n + 1 }, (_, i) => circ(w, ...on(r, a + (b - a) * i / n), 20)); return u2(p.slice(1).map((c, i) => h2(p[i], c))); };
    const A = a0 - 9 * RAD, B = a0 + 9 * RAD, inner = on(R, B); void inner; const x0 = -45.5, x1 = -41.5;
    const plate = roundCs(u2(arc(R, A, B, 13), h2(circ(13, ...on(R, B)), circ(15, -101, 182)), h2(circ(15, -101, 182), rect(-83, 168, -80, 198))), 3);
    const rib = plate.subtract(plate.offset(-2.6, 'Round', 2, 24)).intersect(poly([[-79, 160], [-79, 176], [-150, 176], [-190, 150], [-214, 130], [-190, 120]].reverse()));
    const foot = exZ(roundCs(rect(-45.5, 168, 2, 198), 6), -80.2, -76.2, .6), slotC = arc(R, a0 - 7 * RAD, a0 + 7 * RAD, 4.4);
    const tA = on(R + 16, a0 - 13.5 * RAD), tan = nrm([0, cos(a0 - 90 * RAD), sin(a0 - 90 * RAD)]); // away from the engine
    const tabC = u2(h2(circ(9, ...on(R + 16, a0 - 11 * RAD)), circ(9, ...on(R, a0 - 9 * RAD)))); const tabM = T(L.toY(prism(roundCs(rect(-9, -9.5, 9, 9.5), 3), 3.5, .4)), 0, 0, 0);
    const J = [-33, tA[1], tA[0]], jx = [-33 + 0, 0, 0]; void jx;
    const tab = tabM.transform(frameY(J, tan, [1, 0, 0]));
    let g = U(exX(plate, x0, x1, .6), exX(tabC, x0, x1, .6), exX(rib, x1 - .5, x1 + 7, .4), foot, tab, box(x0, 168.5, -83, x1, 197.5, -78));
    g = cut(g, exX(slotC, -60, -30), U([-26, -7].map(x => cylZ(-90, -70, 4.3, x, 183, 20))), cylX(-60, -30, 7, 176.6, -118)); // lightening hole
    g = cut(g, L.cylY(-6, 8, 4.2).transform(frameY(J, tan, [1, 0, 0])));
    // slider block, threaded on the jack bolt and clamped by the lock bolt
    const bl = [EAR[0], EAR[1]], u = [cos(a0), sin(a0)], blk = prism(roundCs(rect(-8, -9, 8, 24.5), 2), 13.5, .6).transform([0, sin(a0) * -1, cos(a0), 0, 0, cos(a0), sin(a0), 0, 1, 0, 0, 0, x1, bl[0], bl[1], 1]); void u;
    const lk = bolt({ d: 8, L: 30, af: 12, head: 6, flange: 17, finish: 'zinc' }), jk = bolt({ d: 8, L: 62, af: 12, head: 6, flange: 16, finish: 'zinc' });
    const Js = J.map((v, i) => v + tan[i] * 3.5); let sb = cut(blk, cylX(-50, -20, 4.1, ...EAR, 20), U(cylY(-70, 10, 4.05)).transform(frameY(Js, tan, [1, 0, 0])));
    add('alternator_adjuster', [fin(g, 'blackPaint'), fin(sb, 'zinc'), { geo: lk, at: at([x1 + 13.5, ...EAR], [1, 0, 0], [0, 1, 0]) }, { geo: jk, at: frameY(Js, tan, [1, 0, 0]) }, ...[-26, -7].map(x => ({ geo: bolt({ d: 8, L: 4, af: 12, head: 6, flange: 17, finish: 'zinc', thread: false }), at: at([x, 183, -80.2], [0, 0, -1]) }))]); }

  // V belt: crank -> alternator -> water pump, all wrapped on the inside
  { const P = beltPath([{ z: 0, y: 0, r: 68, dir: 1 }, { z: AZ, y: AY, r: 31, dir: 1 }, { z: -4, y: 155, r: 64.5, dir: 1 }]), pts = [];
    for (const s of P.seg) if (s.kind === 'arc') { const n = Math.ceil(s.turn / RAD / 4.5); for (let i = 0; i <= n; i++) { const q = P.at(s.s0 + s.len * i / n * .99999); pts.push([-122, q.y, q.z]); } } else for (let i = 1; i < 6; i++) { const q = P.at(s.s0 + s.len * i / 6); pts.push([-122, q.y, q.z]); }
    const sec = [[-2.5, -4.3], [-2.1, -4.75], [5, -2.7], [5, 2.7], [-2.1, 4.75], [-2.5, 4.3]]; add('alternator_belt', fin(sweep(pts, 1, { closed: true, section: sec.reverse(), up: [1, 0, 0] }), 'rubber')); }

  // ---------------- starter ----------------
  { const Y = 55, Z = -126, sy = 117.5, sz = -134, N = 64, a = (y, z) => [y, z];
    const ears = [[106, -148], [5, -112]];
    const f = S.U(8, S.cyl([276, Y, Z], [288, Y, Z], 40.5, 2), S.cap([286, Y, Z], [306, Y, Z], 38, 33), S.cyl([305, Y, Z], [325, Y, Z], 36, 1), S.cyl([264, sy, sz], [280, sy, sz], 25, 2), S.cap([272, sy, sz], [300, 88, -130], 20, 12), ...ears.map(([y, z]) => S.cyl([306.5, y, z], [325, y, z], 11.5, 1.5)), ...ears.map(([y, z]) => S.cap([311, y, z], [311, Y + (y - Y) * .4, Z + (z - Z) * .4], 9)));
    let nose = cast((x, y, z) => max(f(x, y, z), x - 317, 276.2 - x - (y > 92.5 ? 12 : 0)), [262, -10, -172, 319, 146, -84], 2.8, 'castAl', .06);
    const snout = fin(cut(cylX(316, 329.5, 33.8, Y, Z, N), T(exX(circ(60), 319, 340), 0, Y - 55 / 137.5 * 57, Z + 126 / 137.5 * 57)), 'castAl');
    nose = cut(U(nose, snout), fin(U(cylX(270, 319.2, 26, Y, Z, 48), cylX(318, 340, 20, Y, Z, 48), cylX(262, 284, 18, sy, sz, 40), ears.map(([y, z]) => U(cylX(300, 330, 5.2, y, z, 20), cylX(290, 306.6, 11, y, z, 28)))), 'machAl'));
    const body = U(fin(U(latheX([[178, 38], [179, 39], [275, 39], [276.2, 38]], N), ), 'blackPaint'), fin(cut(U(ringX([[178, 34], [178, 38.6], [170, 38.6], [165, 36], [163, 31], [162, 14], [159, 12], [159, 0], [178, 0]], N)), U([40, 220].map(q => cylX(150, 164.6, 5.5, 28 * cos(q * RAD), 28 * sin(q * RAD), 20))), U([0, 90, 180, 270].map(q => exX(rect(-9, 20, 9, 26).rotate(q), 158, 163.4)))), 'castAl')).translate([0, Y, Z]);
    const seam = fin(U(ringX([[182, 38.5], [182, 41], [183, 41], [183, 38.5]], N), ringX([[270, 38.5], [270, 41], [271, 41], [271, 38.5]], N)), 'blackPaint').translate([0, Y, Z]);
    const sol = fin(latheX([[204, 21], [205, 22.4], [207, 22.4], [207, 22.9], [262, 22.9], [264.1, 22]], 56), 'zinc').translate([0, sy, sz]), cap = fin(latheX([[194, 18], [195, 19.4], [204, 21.2]], 48), 'plastic').translate([0, sy, sz]);
    const term = (y, z) => U(fin(cylX(181, 195, 3.9, y, z, 16), 'copper'), fin(exX(L.hexCs(12), 188, 194, .5).translate([0, y, z]), 'copper')); const spade = fin(box(186, sy - 13, sz - 3, 195, sy - 12, sz + 3), 'brass');
    const strap = fin(sweep(bend([[186, sy - 9, sz + 6], [186, 100, -130], [192, 93.5, -128]], 6), 2.6, { n: 10 }), 'copper');
    const pin = L.toothOutline ? circ(17, 0, 0, 72).subtract(u2(Array.from({ length: 9 }, (_, k) => poly([[-3.4, 18], [-1.4, 12.6], [1.4, 12.6], [3.4, 18]].reverse()).rotate(k * 40 + 11)))) : null;
    const drive = U(fin(exX(pin, 318.6, 329.2, .8), 'forged'), fin(latheX([[284, 21], [285, 24], [304, 24], [306, 18], [317, 16], [318.8, 15]], 48), 'steel'), fin(latheX([[276.2, 7], [330, 7], [330.6, 6.2]], 32), 'ground')).translate([0, Y, Z]);
    const tb = bolt({ d: 6, L: 10, af: 10, head: 4, flange: 0, finish: 'zinc', thread: false }), lever = fin(latheX([[264.1, 6], [282, 6]], 24), 'steel').translate([0, sy, sz]);
    add('starter_motor', [nose, U(body, seam), U(sol, cap, term(sy + 9, sz - 6), term(sy - 9, sz + 6), strap, spade), lever, drive, ...[40, 220].map(q => ({ geo: tb, at: at([164.6, Y + 28 * cos(q * RAD), Z + 28 * sin(q * RAD)], [-1, 0, 0], [0, 1, 0]) }))]);
    // front stay: pressed strap from the end cap to the block side, and a harness clip on the upper ear
    const stay = roundCs(u2(h2(circ(11, Z + 28 * sin(220 * RAD), Y + 28 * cos(220 * RAD)), circ(11, Z + 28 * sin(40 * RAD), Y + 28 * cos(40 * RAD))), h2(circ(11, Z + 28 * sin(220 * RAD), Y + 28 * cos(220 * RAD)), rect(-91, 6, -86, 26))), 4);
    void stay; const c0 = [55, -126], b1 = [Y + 28 * cos(220 * RAD), Z + 28 * sin(220 * RAD)], b2 = [Y + 28 * cos(40 * RAD), Z + 28 * sin(40 * RAD)];
    const st2 = roundCs(u2(ring2(34, 17, c0[1], c0[0]), h2(circ(12, b2[1], b2[0]), circ(14, -100, 40)), h2(circ(13, -100, 38), rect(-91, 18, -86.5, 44))), 3);
    let g = U(exX(st2, 156, 159, .5), exZ(roundCs(rect(136, 18, 159, 44), 5), -89.5, -86.5, .5)); g = cut(g, U([b1, b2].map(([y, z]) => cylX(150, 165, 3.3, y, z, 16))), cylZ(-95, -80, 4.3, 146, 31, 18), cylX(150, 165, 13, 55, -126, 32));
    const hc = u2(circ(11.5, -148, 106), h2(circ(8, -148, 106), circ(8, -166, 128))); let clip = U(exX(roundCs(hc, 2), 303.6, 306.4, .5), box(303.6, 128, -172, 306.4, 140, -160)); clip = U(cut(clip, cylX(300, 310, 5.2, 106, -148, 18)), exY(ring2(8.5, 6.6).subtract(rect(-10, -3, 0, 3)), 128, 138, .3).translate([294.6, 0, -166]));
    void stay; add('starter_brackets', [fin(cut(g, U([b1, b2].map(([y, z]) => cylX(159, 170, 9, y, z)))), 'blackPaint'), fin(clip, 'zinc')]); }

  // ---------------- water pipes ----------------
  { const px = -66, z0 = 82, by = [92, 144]; const pth = [[px, 118, z0 + 6], [px, 117, z0 + 24], [px - 4, 110, z0 + 48], [px - 22, 98, z0 + 82]];
    const e = nrm(pth[3].map((v, i) => v - pth[2][i])), en = (x, y, z) => (x - pth[3][0]) * e[0] + (y - pth[3][1]) * e[1] + (z - pth[3][2]) * e[2];
    const f = S.U(6, S.cyl([px, 118, z0 - 5], [px, 118, z0 + 9], 15.6, 1.2), ...by.map(y => S.cyl([px, y, z0 - 5], [px, y, z0 + 9], 8.4, 1)), S.box(px - 9, 92, z0 - 5, px + 9, 144, z0 + 8.6, 2), S.path([...pth.slice(0, 3), pth[3].map((v, i) => v + e[i] * 5)], [15.6, 17, 17.6, 17.6], 5), S.cyl([px + 4, 117, 108], [-34, 117, 108], 12.5, 1.2), S.cap([px, 130, 112], [px - 4, 148, 116], 6.5));
    const bd = (x, y, z) => max(S.cap(pth[3].map((v, i) => v - e[i] * 8), pth[3], 20)(x, y, z), abs(en(x, y, z) + 5) - 2.5);
    let g = trim(trim(trim(cast(S.U(2, f, bd), [-124, 60, 72, -30, 158, 198], 2.8, 'castAl', .06), [0, 0, z0 + .8], [0, 0, -1]), pth[3], e), [0, 148, 0], [0, 1, 0]);
    const ex = pth[3].map((v, i) => v + e[i] * 4);
    g = cut(g, fin(U(sweep(bend([[px, 118, z0 - 1], ...pth.slice(1, 3), ex], 24), 14.5, { n: 28 }), cylX(px + 6, -30, 9.05, 117, 108, 40), by.map(y => U(cylZ(z0 - 1, z0 + 30, 3.4, px, y, 16), cylZ(z0 + 8.6, z0 + 12, 8, px, y, 24)))), 'machAl'));
    const spig = fin(tube([[px - 1.5, 137, 113.6], [px - 4, 148, 116], [px - 8, 166, 120]], 5.6, 4.2, { n: 16 }), 'steel'); g = cut(g, sweep([[px - 1.5, 136.9, 113.6], [px - 4, 148, 116], [px - 8, 166, 120]], 5.6, { n: 16 }));
    const gk = fin(exZ(roundCs(u2(rect(px - 13, 104, px + 13, 132), by.map(y => circ(8.6, px, y)), rect(px - 8, 92, px + 8, 144)), 3).subtract(u2(roundCs(rect(px - 9, 107, px + 9, 129), 5), by.map(y => circ(3.5, px, y)))), z0, z0 + .8), 'gasket');
    const fb = bolt({ d: 6, L: 24, af: 10, head: 5, flange: 13, finish: 'zinc' }); add('water_inlet_pipe', [U(g, spig), gk, ...by.map(y => ({ geo: fb, at: at([px, y, z0 + 8.6], [0, 0, 1]) }))]);
    // bypass pipe: O-ring into the elbow, up over the mount, back under the exhaust ports
    const run = bend([[-55, 117, 108], [-14, 117, 106], [4, 185, 96], [250, 185, 96], [288, 176, 92]], [18, 26, 40], 8); const pipe = U(fin(tube(run, 8, 6.7, { n: 22 }), 'zinc'), fin(ringX([[-46, 7.6], [-46, 8.8], [-44.6, 8.8], [-44.6, 7.6]], 40).translate([0, 117, 107.6]), 'zinc'));
    const oring = fin(L.toX(L.Manifold.revolve(circ(1, 8.05, 0, 10), 40)).translate([-49.5, 117, 107.7]).subtract(sweep(run, 8, { n: 22 })), 'rubber'); void oring;
    const sx = 26, tab = fin(cut(U(exX(ring2(10.2, 8, 96, 185), sx - 6, sx + 6, .3), exZ(roundCs(u2(h2(circ(11, -42, 172), circ(8, 14, 178)), h2(circ(8, 14, 178), circ(6, sx, 180))), 2), 83, 85.8, .4), exZ(rect(sx - 5, 176, sx + 5, 182), 83.2, 91)), sweep(run, 8, { n: 22 }), cylZ(70, 90, 5.3, -42, 172, 20)), 'zinc');
    add('water_bypass_pipe', [pipe, tab, { geo: bolt({ d: 10, L: 18, af: 14, head: 7, flange: 20, finish: 'zinc' }), at: at([-42, 172, 85.8], [0, 0, 1]) }]); }
  { // rear outlet: round pot on the head's rear face, hose neck to the exhaust side, sensor on top
    const Y = 250, Z = 38, X = 317.8, bz = [8, 68], n1 = [354, 236, 104], e = nrm([10, -9, 44]), en = (x, y, z) => (x - n1[0]) * e[0] + (y - n1[1]) * e[1] + (z - n1[2]) * e[2];
    const f = S.U(7, S.cyl([X - 7, Y, Z], [X + 7, Y, Z], 28, 1.2), ...bz.map(z => S.cyl([X - 7, Y, z], [X + 7, Y, z], 9.5, 1.2)), S.cap([X + 4, Y, Z], [341, Y, Z], 25.5, 21), S.cap([340, 248, 44], n1.map((v, i) => v + e[i] * 5), 15, 13.2), S.cyl([340, 258, Z], [340, 283, Z], 11.5, 1)); const bd = (x, y, z) => max(S.cap(n1.map((v, i) => v - e[i] * 8), n1, 14.6)(x, y, z), abs(en(x, y, z) + 5) - 2.2);
    let g = trim(trim(trim(cast(S.U(2, f, bd), [308, 212, -8, 376, 290, 128], 2.8, 'castAl', .06), [X, Y, Z], [-1, 0, 0]), n1, e), [340, 279, Z], [0, 1, 0]);
    g = cut(g, fin(U(latheX([[X - 2, 22], [334, 21], [345, 13]], 48).translate([0, Y, Z]), sweep([[340, 248, 44], n1, n1.map((v, i) => v + e[i] * 4)], 10.6, { n: 24 }), cylY(262, 284, 6.1, 340, Z, 24), bz.map(z => U(cylX(310, 330, 4.2, Y, z, 18), cylX(X + 6.8, X + 16, 9.4, Y, z, 28)))), 'machAl'));
    const gk = fin(exX(roundCs(u2(circ(27.6, Z, Y), bz.map(z => h2(circ(9.2, z, Y), circ(14, Z, Y)))), 3).subtract(u2(circ(22.2, Z, Y), bz.map(z => circ(4.3, z, Y)))), 317, X), 'gasket');
    const b = bolt({ d: 8, L: 26, af: 12, head: 6, flange: 17, finish: 'zinc' }); add('rear_water_outlet_cover', [g, gk, ...bz.map(z => ({ geo: b, at: at([X + 6.8, Y, z], [1, 0, 0], [0, 1, 0]) }))]);
    const sen = U(fin(U(latheY([[-26, 3.2], [-25, 4], [-14, 4], [-13, 6], [0, 6]], 28), exY(L.hexCs(19), 1.2, 8, .6), latheY([[0, 9.8], [1.2, 9.8]], 32), latheY([[8, 7.4], [11, 7.4]], 28)), 'brass'), fin(cut(U(latheY([[11, 8.6], [15, 8.6], [16, 7.6]], 28), exY(roundCs(rect(-8, -5, 8, 5), 2), 16, 29, .5), box(-2.6, 19, 4.5, 2.6, 24, 7)), exY(roundCs(rect(-6.6, -3.6, 6.6, 3.6), 1.2), 19, 32)), 'plastic'), fin(U(box(-3.4, 17, -.4, -1.8, 27, .4), box(1.8, 17, -.4, 3.4, 27, .4)), 'copper'));
    add('coolant_temp_sensor', { geo: sen, at: tr(340, 279, Z) }); }

  // ---------------- lifting eyes ----------------
  { const hang = (xb, xt, s, y0, yt, slotLo) => { const t = 5, prof = strip([[s * 102.6, y0 - 16], [s * 102.6, y0 + 20], [s * 122.5, y0 + 38], [s * 122.5, yt + 20]], t, 9); const out = roundCs(u2(h2(circ(14.5, xb, y0), circ(16.5, xt, slotLo)), h2(circ(16.5, xt, slotLo), circ(16.5, xt, yt))), 3).subtract(u2(circ(5.3, xb, y0), L.slot(xt, slotLo + 4, xt, yt - 1, 8.2)));
      const zs = s > 0 ? [96, 128] : [-128, -96]; return exX(prof, xb - 40, xb + 40).intersect(exZ(out, ...zs)).intersect(L.box(-400, 0, -130, 400, 500, 130)); };
    const b = bolt({ d: 10, L: 5, af: 14, head: 7.4, flange: 21, finish: 'zinc', thread: false });
    add('engine_hanger_front', [fin(hang(-55, -49, 1, 296, 398, 350), 'zinc'), { geo: b, at: at([-55, 296, 105.1], [0, 0, 1]) }]);
    const clip = exZ(roundCs(u2(rect(306, 291, 332, 303), rect(322, 291, 332, 322)), 3).subtract(u2(circ(2.8, 327, 316))), -108, -105.2, .4); void clip;
    const small = fin(cut(U(exZ(roundCs(u2(circ(13, 300, 298), rect(300, 290, 332, 303), rect(320, 290, 332, 322)), 3), -107.7, -105.1, .4)), cylZ(-120, -90, 5.3, 300, 298, 20), cylZ(-120, -90, 3.2, 326, 315, 16)), 'zinc');
    add('engine_hanger_rear', [fin(hang(300, 307, -1, 298, 398, 352), 'zinc'), small, { geo: b, at: at([300, 298, -107.7], [0, 0, -1]) }]); }

  // ---------------- engine mounts ----------------
  { // pressed bracket: one skin wrapped over a pad and a raised centre, 4.5 mm thick, open towards the block
    const mount = (z0, s, pads, c0, c1, r0, r1, dir) => { const d = nrm(dir), t = 4.5, end = (x, y, z) => (x - c1[0]) * d[0] + (y - c1[1]) * d[1] + (z - c1[2]) * d[2];
      const cx = (pads[0][0] + pads[1][0] + pads[2][0]) / 3, cy = (pads[0][1] + pads[1][1] + pads[2][1]) / 3; const pad2 = (x, y) => { let v = -1e9; const P = pads.map(p => p); for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = hypot(nx, ny); nx /= l; ny /= l; if ((cx - a[0]) * nx + (cy - a[1]) * ny > 0) { nx = -nx; ny = -ny; } v = max(v, (x - a[0]) * nx + (y - a[1]) * ny); } return v - 13; };
      const corner = S.U(1, ...pads.map(([x, y]) => S.cap([x, y, z0], [x, y, z0 + .01 * s], 200))); void corner;
      const plate = (x, y, z) => max(pad2(x, y), abs((z - z0) * s - t / 2) - t / 2), hump = S.cap(c0, c1, r0, r1);
      const rib = pads.map(([x, y]) => S.cap([x + (c0[0] - x) * .35, y + (c0[1] - y) * .35, z0 + s * 3], [c0[0] * .4 + c1[0] * .6, c0[1] * .4 + c1[1] * .6 + 0, c0[2] * .4 + c1[2] * .6], 7, 9)); void rib;
      const skin = S.U(9, plate, (x, y, z) => max(hump(x, y, z), end(x, y, z))), lo = [min(...pads.map(p => p[0]), c1[0]) - 42, min(...pads.map(p => p[1]), c1[1]) - 40], hi = [max(...pads.map(p => p[0]), c1[0]) + 42, max(...pads.map(p => p[1]), c1[1]) + 40], zz = s > 0 ? [z0 - 3, c1[2] + 34] : [c1[2] - 34, z0 + 3];
      const o = cast((x, y, z) => max(skin(x, y, z), -(z - z0) * s, end(x, y, z)), [lo[0], lo[1], zz[0], hi[0], hi[1], zz[1]], 3.4, 'blackPaint', .08);
      const inn = cast((x, y, z) => max(hump(x, y, z) + t, end(x, y, z) + t), [lo[0], lo[1], zz[0] - 30, hi[0], hi[1], zz[1] + 30], 3.6, 'blackPaint', .08);
      const g = cut(o, inn, fin(U(pads.map(([x, y]) => U(cylZ(z0 - 40, z0 + 40, 5.3, x, y, 20))), cylY(-20, 20, 6.4, 0, 0, 24).transform(frameY(c1, d)), cylZ(z0 - 20 * s - 40, z0 - 20 * s + 40 + 22, 0.01, -999, 0)), 'blackPaint'), fin(U(pads.map(([x, y]) => s > 0 ? cylZ(z0 + t - .2, z0 + 40, 10.8, x, y, 28) : cylZ(z0 - 40, z0 - t + .2, 10.8, x, y, 28))), 'blackPaint'));
      const rb = U(fin(cut(ringY([[2.5, 0], [2.5, r1 + 1], [4, r1 + 3], [10, r1], [20, r1 - 1], [27, r1 + 1], [33, r1 + 4], [34.5, r1 + 2], [34.5, 0]], 56), cylY(-1, 3, 6)), 'rubber'), fin(U(latheY([[0, r1 - 1.6], [.4, r1 - 1.2], [2.5, r1 - 1.2]], 48).subtract(cylY(-1, 3, 5.9)), latheY([[34.5, r1 + 4], [35, r1 + 4.4], [38, r1 + 4.4], [38.4, r1 + 4]], 48)), 'steel'), fin(U(latheY([[38, 5.9], [39, 5.9], [60, 5.9], [61, 5]], 20), latheY([[-22, 5], [-21, 5.9], [3, 5.9]], 20)), 'zinc'));
      const nt = nut({ d: 12, af: 17, finish: 'zinc' }); return { g, rb: { geo: rb, at: frameY(c1, d) }, nut: { geo: nt, at: frameY(c1.map((v, i) => v - d[i] * t), d.map(v => -v)) }, bolts: pads.map(([x, y]) => at([x, y, z0 + s * (t - .2)], [0, 0, s])) }; };
    const b = bolt({ d: 10, L: 27, af: 14, head: 7.4, flange: 21, finish: 'zinc' });
    const l = mount(90, 1, [[30, 155], [85, 155], [57, 105]], [57, 137, 92], [57, 122, 126], 33, 23, [0, -.5, .87]), r = mount(-92, -1, [[5, 155], [60, 155], [32, 105]], [35, 138, -94], [62, 131, -134], 29, 21, [.12, -.3, -.94]);
    add('engine_mount_bracket_left', [l.g, ...l.bolts.map(m => ({ geo: b, at: m }))]); add('engine_mount_bracket_right', [r.g, ...r.bolts.map(m => ({ geo: b, at: m }))]); add('engine_mount_rubbers', [l.rb, l.nut, r.rb, r.nut]); }

  // ---------------- dipstick ----------------
  { // the hole in the block, the tube and the blade share one straight line
    const B = [292, 60, 84], d = nrm([8, 312, 44]), q = t => B.map((v, i) => v + d[i] * t), end = [300, 372, 128], run = [q(-20), q(0), q(150), end], t = fin(tube(run, 4.5, 3.4, { n: 14 }), 'blackPaint'), fr = frameY(B, d);
    const foot = fin(ringY([[0, 4.5], [0, 6.6], [1.6, 7.4], [3.4, 7.4], [4.6, 6.4], [4.6, 4.5]], 28).transform(fr), 'rubber'), bell = fin(ringY([[307, 4.4], [307, 5.6], [315, 6], [315, 4.4]], 28).transform(fr), 'blackPaint');
    const p = q(118), tab = fin(cut(U(cylY(110, 126, 6.4).transform(fr), exX(roundCs(rect(p[2] - 4, p[1] - 7, p[2] + 17, p[1] + 7), 3), p[0] + 3.4, p[0] + 6, .4)), cylY(100, 140, 4.5).transform(fr), cylX(280, 320, 3.3, p[1], p[2] + 11, 14)), 'blackPaint'); add('dipstick_tube', [U(t, bell), foot, tab]);
    const bl = fin(sweep([q(-86), q(0), q(200), q(330)], 1, { section: [[-2.4, -.45], [2.4, -.45], [2.4, .45], [-2.4, .45]], up: [0, 0, 1] }), 'steel');
    const loop = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; loop.push([11 * sin(a), 362 + 17 * cos(a) - 3 * abs(sin(a)), 0]); } const hd = fin(U(sweep(loop, 3.3, { closed: true, n: 12 }), latheY([[315.4, 6.6], [316, 7.4], [321, 7.4], [323, 5.4], [342, 4.4], [348, 5.4]], 28)).transform(fr), 'yellow'); add('dipstick', U(bl, hd)); }
}
