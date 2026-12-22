// Bolt-on parts: alternator and belt, starter, water pipes, hangers, mounts, dipstick.
import { beltPath } from '../../kin.mjs';
export default function ({ L, add }) {
  const { S, U, fin, cast, exX, exY, exZ, circ, rect, poly, u2, h2, roundCs, ring2, latheX, latheY, ringX, ringY, cylX, cylY, cylZ, T, bolt, nut, frameY, tr, mul, sweep, tube, bend, prism, box, nrm } = L;
  const { sin, cos, PI, hypot, abs, min, max } = Math, RAD = PI / 180;
  // a cutter without a finish of its own leaves a machined face
  const cut = (a, ...b) => L.cut(a, ...b.flat().map(c => c.getMesh().runOriginalID.every(i => L.finishOf.has(i)) ? c : fin(c, 'machAl')));
  const at = (p, d, hint) => frameY(p, d, hint);
  const trim = (g, p, d, k = 'machAl') => cut(g, fin(box(-300, 0, -300, 300, 300, 300).transform(frameY(p, d, abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), k));
  // exact turned hose end: shoulder, plain neck, rolled bead; origin at the open end, casting behind
  const hoseEnd = (p, d, R, len) => fin(latheY([[-len, R + 1.5], [1.4 - len, R + 1.5], [2.6 - len, R], [-8.6, R], [-7.4, R + 1.5], [-6.6, R + 1.9], [-5.4, R + 1.9], [-4.6, R + 1.5], [-3.4, R], [-1, R - .2], [0, R - 1]], 56).transform(frameY(p, d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), 'castAl');
  // sheet metal strip seen from the side: polyline (z, y) given a thickness
  const strip = (pts, t, r = 6) => { const p = bend(pts.map(q => [q[0], q[1], 0]), r, 6), a = [], b = []; p.forEach((q, i) => { const o = p[max(0, i - 1)], n = p[min(p.length - 1, i + 1)], l = hypot(n[0] - o[0], n[1] - o[1]), nx = -(n[1] - o[1]) / l * t / 2, ny = (n[0] - o[0]) / l * t / 2; a.push([q[0] + nx, q[1] + ny]); b.push([q[0] - nx, q[1] - ny]); }); const P = [...a, ...b.reverse()]; const c = poly(P); return c.area() > 1 ? c : poly(P.reverse()); };

  // ---------------- alternator (sculpted round its own axis, then placed) ----------------
  const AY = 78, AZ = -176, aAt = tr(0, AY, AZ), aMot = { t: 'spin', y: AY, z: AZ, k: 68 / 31 }, PIV = [10, -144], EAR = [147, -208];
  { const N = 80, polar = (n, a0, f) => Array.from({ length: n }, (_, k) => f((a0 + k * 360 / n) * RAD, k));
    const lug = (yz, r) => { const y = yz[0] - AY, z = yz[1] - AZ, l = hypot(y, z); return h2(circ(r, z, y), circ(r * 1.7, z / l * 46, y / l * 46)); };
    const bore = circ(57.5, 0, 0, N), tie = [42, 88, 200, 290].map(a => [65 * cos(a * RAD), 65 * sin(a * RAD)]);
    const face = inner => [[0, 0]]; void face;
    const slotted = (g, x0, x1, xf0, xf1, n2) => { // axial cooling slots round the rim that wrap onto the end face
      const rim = polar(n2, 180 / n2, a => exX(roundCs(rect(-2.7, 48, 2.7, 70), 1.2), x0, x1, 0).rotate([a / RAD, 0, 0])), win = polar(12, 15, a => exX(roundCs(poly([[-3.4, 27], [3.4, 27], [6.6, 45], [-6.6, 45]]), 2), xf0, xf1, 0).rotate([a / RAD, 0, 0])); return cut(g, fin(U(rim, win), 'machAl')); };
    // drive end housing
    let fr = fin(U(ringX([[-108, 9], [-108, 18], [-106.5, 20.5], [-101, 22], [-99.6, 26], [-98, 48], [-95, 55], [-89, 60], [-84, 62], [-54, 62], [-52, 61.4], [-52, 56.5], [-84, 56.5], [-90, 53], [-93.5, 46], [-94.5, 24], [-90, 21], [-90, 9]], N), exX(lug(PIV, 10.5).subtract(bore), -96, -84.2, 1), tie.map(([y, z]) => cylX(-84, -52, 6.4, y, z))), 'castAl');
    fr = slotted(fr, -87, -62, -102, -90, 30);
    fr = cut(fr, fin(exX(h2(circ(12.6, -90 - AZ, 59 - AY), circ(13.6, PIV[1] - AZ, PIV[0] - AY)), -68.6, -51), 'machAl')); // flat relief that clears the pump's pivot arm by 1.5 mm and more
    fr = cut(fr, fin(U(cylX(-100, -80, 5.1, PIV[0] - AY, PIV[1] - AZ, 20), ringX([[-108.5, 15], [-108.5, 17], [-106, 17], [-106, 15]], 48), tie.map(([y, z]) => U(cylX(-90, -50, 2.6, y, z, 12), cylX(-90, -84, 5.4, y, z, 20)))), 'machAl'));
    // upper lug and rear housing
    let rr = fin(U(ringX([[-28, 56.5], [-28, 61.4], [-26, 62], [10, 62], [17, 60], [22, 55], [24.5, 47], [26, 22], [28, 19], [28, 0], [20, 0], [20, 20], [19, 45], [15, 52], [8, 56.5]], N), exX(lug(PIV, 10.5).subtract(bore), -16, -3, 1), cylX(-57.8, -15, 8.6, PIV[0] - AY, PIV[1] - AZ, 32), tie.map(([y, z]) => cylX(-28, 4, 6.4, y, z)), exX(roundCs(rect(-44, 0, -12, 40).translate(0, -44), 5), 10, 27, 1), cylX(12, 27, 7.6, -20, -42)), 'castAl');
    const rear = slotted(rr, -14, 8, 14, 30, 30);
    const mid = fin(U(exX(u2(circ(61, 0, 0, N), tie.map(([y, z]) => circ(6.2, z, y))).subtract(circ(50.5, 0, 0, N)), -52, -28, .3)), 'steel'), lam = fin(U(Array.from({ length: 7 }, (_, i) => ringX([[-49.6 + i * 3, 60.5], [-49.6 + i * 3, 65], [-48.6 + i * 3, 65], [-48.6 + i * 3, 60.5]], 64))), 'steel');
    // the lugs on the rear half hang from the stator band region through a cast saddle
    const saddle = fin(cut(U(exX(u2(lug(EAR, 11)).subtract(circ(61, 0, 0, N)), -60, -45.6, 1)), cylX(-70, -40, 3.4 + .75, EAR[0] - AY, EAR[1] - AZ, 20)), 'castAl');
    let body = U(fr, cut(rear, cylX(-70, 0, 5.1, PIV[0] - AY, PIV[1] - AZ, 20)), cut(mid, U(lam)), saddle);
    body = cut(body, fin(U(tie.map(([y, z]) => cylX(-90, -7, 2.62, y, z, 12))), 'machAl'));
    // stator windings: a scalloped copper crown on both ends of the iron
    const crown = u2(circ(55, 0, 0, 72)).subtract(u2(circ(48.8, 0, 0, 64), polar(24, 0, a => circ(1.9, 55.4 * sin(a), 55.4 * cos(a), 12)))); body = U(body, fin(U(exX(crown, -63, -52, 1.2), exX(crown, -28, -17, 1.2)), 'copper'));
    // rear details: output post, plug, end cap
    const post = fin(U(latheX([[26.4, 7], [30, 7], [31, 6]], 24), latheX([[31, 3], [44, 3], [45, 2.4]], 16)), 'plastic'), pn = nut({ d: 6, af: 10, finish: 'zinc' }).transform(L.rotZ(-PI / 2)), px = -20, pz = -42; const plug = fin(cut(exX(roundCs(rect(-9, -6, 9, 6), 2), 27, 40, .6), exX(roundCs(rect(-7.4, -4.4, 7.4, 4.4), 1.2), 30, 45)), 'plastic');
    const tb = bolt({ d: 5, L: 76, af: 8, head: 3.6, finish: 'zinc', thread: false }), piv = bolt({ d: 10, L: 105, af: 14, flange: 21, finish: 'zinc' }), pvn = nut({ d: 10, af: 14, flange: 21, finish: 'zinc' }) /* 99800-10105 and nut 99940-1001; the spacer tube on the rear lug is inferred */;
    add('alternator', [{ geo: body, at: aAt }, { geo: U(T(post, .6, px, pz), T(pn, 31.6, px, pz)), at: aAt }, { geo: T(plug, 0, -34, -28), at: aAt }, ...tie.map(([y, z]) => ({ geo: tb, at: mul(aAt, at([-84, y, z], [-1, 0, 0], [0, 1, 0])) })), { geo: piv, at: at([-96, ...PIV], [-1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: PIV[0], z: PIV[1], k: 0, c: 'pivot' } }, { geo: pvn, at: at([-3, ...PIV], [1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: PIV[0], z: PIV[1], k: 0, c: 'pivotnut' } }]);
    // rotor: V pulley, nut, shaft, fan, claw poles
    const V = -122; const pul = ringX([[-113, 8.4], [-113, 19], [-114.6, 21], [-114.6, 32.8], [-115.4, 34], [V + 5.1, 34], [V + 2.5, 25], [V - 2.5, 25], [V - 5.1, 34], [V - 6.6, 34], [V - 7.4, 32.8], [V - 7.4, 23], [V - 6, 21], [V - 4, 17], [V - 4, 8.4]], 64);
    const claw = (x0, x1, a0) => polar(6, a0, a => exX(poly([[-14, 26], [-12, 48], [12, 48], [14, 26]]).intersect(circ(48, 0, 0, N)), x0, x0 + 9, .6).add(L.Manifold.hull([exX(poly([[-11, 40], [-10, 48], [10, 48], [11, 40]]).intersect(circ(47.5, 0, 0, N)), min(x0 + 4, x0 + 5), max(x0 + 4, x0 + 5)), exX(poly([[-4, 43], [-4, 48], [4, 48], [4, 43]]).intersect(circ(47.5, 0, 0, N)), x1 - .5, x1 + .5)])).rotate([a / RAD, 0, 0]));
    const claws = U(claw(-68, -20, 0), exX(circ(30), -68, -12)), claws2 = U(claw(-68, -20, 0)).rotate([0, 180, 0]).translate([-80, 0, 0]).rotate([30, 0, 0]);
    const fan = (x, s) => fin(U(exX(circ(46, 0, 0, 64).subtract(circ(9)), x, x + 1.6), polar(13, 0, a => exX(h2(circ(.8, -2, 26, 12), circ(.8, 6, 34, 12)).add(h2(circ(.8, 6, 34, 12), circ(.8, 9, 45, 12))), s > 0 ? x + .5 : x - 9, s > 0 ? x + 9 : x + 1.1).rotate([a / RAD, 0, 0]))), 'steel');
    const rot = U(fin(pul, 'blackPaint'), fin(U(latheX([[-137, 7], [-136, 8.3], [-68, 8.3]], 32), latheX([[-14, 8.3], [18, 8.3]], 32)), 'ground'), fin(exX(L.hexCs(22), -132, -126, .8), 'zinc'), fin(U(claws, claws2), 'machIron'), fan(-72, -1), fan(-9.6, 1));
    add('alternator', { geo: rot, at: aAt, mot: aMot }); }

  // slotted strap with lock bolt and jack bolt; the slot is an arc round the lower pivot
  { const dy = EAR[0] - PIV[0], dz = EAR[1] - PIV[1], R = hypot(dy, dz), a0 = Math.atan2(dz, dy), on = (r, a) => [PIV[1] + r * sin(a), PIV[0] + r * cos(a)]; // -> (z, y)
    const arc = (r, a, b, w, n = 10) => { const p = Array.from({ length: n + 1 }, (_, i) => circ(w, ...on(r, a + (b - a) * i / n), 20)); return u2(p.slice(1).map((c, i) => h2(p[i], c))); };
    const A = a0 - 9 * RAD, B = a0 + 9 * RAD, inner = on(R, B); void inner; const x0 = -45.5, x1 = -41.5;
    const plate = roundCs(u2(arc(R, A, B, 13), h2(circ(13, ...on(R, B)), rect(-128, 168, -124.5, 198))), 3);
    const rib = plate.subtract(plate.offset(-2.6, 'Round', 2, 24)).intersect(poly([[-129, 150], [-129, 164], [-150, 162], [-190, 148], [-214, 130], [-190, 120]].reverse()));
    const MB = [-26.5, 38.5], foot = U(exZ(roundCs(u2(h2(circ(15, MB[0], 183), circ(15, MB[1], 183)), rect(x0, 168, MB[0], 198)), 3), -128, -124, .6), MB.map(x => cylZ(-125, -86, 10.5, x, 183, 32))) /* B-37 item 6 and catalogue 1800: face plate on two spacer tubes, long bolts into the block side */, slotC = arc(R, a0 - 7 * RAD, a0 + 7 * RAD, 4.4);
    const tA = on(R + 16, a0 - 13.5 * RAD), tan = nrm([0, cos(a0 - 90 * RAD), sin(a0 - 90 * RAD)]); // away from the engine
    const tabC = u2(h2(circ(9, ...on(R + 16, a0 - 11 * RAD)), circ(9, ...on(R, a0 - 9 * RAD)))); const tabM = T(L.toY(prism(roundCs(rect(-9, -9.5, 9, 9.5), 3), 3.5, .4)), 0, 0, 0);
    const J = [-33, tA[1], tA[0]], jx = [-33 + 0, 0, 0]; void jx;
    const tab = tabM.transform(frameY(J, tan, [1, 0, 0]));
    let g = U(exX(plate, x0, x1, .6), exX(tabC, x0, x1, .6), exX(rib, x1 - .5, x1 + 7, .4), foot, tab);
    g = cut(g, exX(slotC, -60, -30), U(MB.map(x => cylZ(-140, -80, 6.2, x, 183, 24))), cylX(-60, -30, 7, 169, -154)); // lightening hole
    g = cut(g, L.cylY(-6, 8, 4.2).transform(frameY(J, tan, [1, 0, 0])));
    // slider block, threaded on the jack bolt and clamped by the lock bolt
    const bl = [EAR[0], EAR[1]], u = [cos(a0), sin(a0)], blk = prism(roundCs(rect(-8, -9, 8, 24.5), 2), 13.5, .6).transform([0, sin(a0) * -1, cos(a0), 0, 0, cos(a0), sin(a0), 0, 1, 0, 0, 0, x1, bl[0], bl[1], 1]); void u;
    const lk = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 90794-0825 */, jk = bolt({ d: 8, L: 62, af: 12, flange: 17.5, finish: 'zinc' }) /* FE38-15-966, size inferred */;
    const Js = J.map((v, i) => v + tan[i] * 3.5); let sb = cut(blk, cylX(-50, -20, 4.1, ...EAR, 20), U(cylY(-70, 10, 4.05)).transform(frameY(Js, tan, [1, 0, 0])));
    add('alternator_adjuster', [fin(g, 'blackPaint'), fin(sb, 'zinc'), { geo: lk, at: at([x1 + 13.5, ...EAR], [1, 0, 0], [0, 1, 0]) }, { geo: jk, at: frameY(Js, tan, [1, 0, 0]) }, ...MB.map(x => ({ geo: bolt({ d: 12, L: 60, af: 17, flange: 25, finish: 'zinc' }) /* 99794-1260, qty 2 */, at: at([x, 183, -128], [0, 0, -1]) }))]); }

  // V belt: crank -> alternator -> water pump, all wrapped on the inside
  { const P = beltPath([{ z: 0, y: 0, r: 68, dir: 1 }, { z: AZ, y: AY, r: 31, dir: 1 }, { z: -4, y: 155, r: 64.5, dir: 1 }]), pts = [];
    for (const s of P.seg) if (s.kind === 'arc') { const n = Math.ceil(s.turn / RAD / 4.5); for (let i = 0; i <= n; i++) { const q = P.at(s.s0 + s.len * i / n * .99999); pts.push([-122, q.y, q.z]); } } else for (let i = 1; i < 6; i++) { const q = P.at(s.s0 + s.len * i / 6); pts.push([-122, q.y, q.z]); }
    const sec = [[-2.5, -4.3], [-2.1, -4.75], [5, -2.7], [5, 2.7], [-2.1, 4.75], [-2.5, 4.3]]; add('alternator_belt', fin(sweep(pts, 1, { closed: true, section: sec.reverse(), up: [1, 0, 0] }), 'rubber')); }

  // ---------------- starter ----------------
  { // motor 202 long: 148 ahead of the mounting face at x = 317, 53 behind it inside the bellhousing
    const Y = 61, Z = -139.7, sy = 121.5, sz = -147, N = 64, ears = [[110, -152], [54, -188]], put = m => m.translate([0, Y, Z]), RING = 145.5;
    const nx = [[317, 36.9], [324, 36.9], [327, 34], [345, 25], [355, 15.4], [357.4, 13], [359, 12.5], [369.4, 12.5], [370.4, 11.6]], cone = [[324, 36.4, 332, 32], [332, 32, 366, 14]];
    const f = S.U(8, S.cyl([274, Y, Z], [288, Y, Z], 39, 2), S.cap([286, Y, Z], [306, Y, Z], 36, 32), S.cyl([306, Y, Z], [323, Y, Z], 38, 1), S.cyl([274, sy, sz], [286, sy, sz], 24.5, 2), S.cap([282, sy, sz], [303, 90, -142], 19, 12), ...ears.map(([y, z]) => S.cyl([306.5, y, z], [323, y, z], 11.5, 1.5)), ...ears.map(([y, z]) => S.cap([311, y, z], [311, Y + (y - Y) * .4, Z + (z - Z) * .4], 9)), S.cap([290, 48, -164], [312, 42, -162], 5)); void cone;
    let nose = trim(cast(f, [268, 6, -192, 326, 150, -94], 2.8, 'castAl', .09), [317, 0, 0], [1, 0, 0]);
    // G-26 item 3 and G-25: a hollow cone with an oblong window facing the ring gear, ending in a slim boss that holds
    // the nose bush and its pressed-in cap. Window size and bush size are inferred.
    const toCrank = nrm([0, -Y, -Z]), window = exY(roundCs(rect(324.6, -30, 353.6, 30), 9), -5, 70).transform(frameY([0, Y, Z], toCrank, [1, 0, 0]));
    const snout = put(fin(latheX(nx, N), 'castAl')); nose = U(nose, snout);
    nose = cut(nose, fin(U(put(latheX([[316, 31], [326, 31], [329, 29.6], [343, 21.6], [351, 13.6], [354.6, 8]], 56)), window, put(cylX(270, 317, 24.5)), put(cylX(268, 276.2, 36.7)), cylX(262, 284, 18, sy, sz, 40), cylX(255, 274, 27, sy, sz, 48), put(cylX(350, 372, 5.9)), ears.map(([y, z]) => U(cylX(300, 330, 5.3, y, z, 20), exX(h2(circ(12.9, z, y), circ(12.9, z - 36, y)), y < 80 ? 262 : 290, 306.6)))), 'machAl'), fin(cylX(326, 375, RING, 0, 0, 128), 'machAl'));
    nose = U(nose, put(fin(ringX([[355.6, 4.35], [355.6, 5.9], [366.6, 5.9], [366.6, 4.35]], 32), 'brass')), put(fin(latheX([[367.4, 5.9], [369.6, 5.9], [370, 5.3]], 32), 'zinc')));
    const cap = put(fin(cut(U([40, 220].map(q => cylX(169, 184, 7.4, 28 * cos(q * RAD), 28 * sin(q * RAD), 28)).concat(ringX([[188, 33], [188, 37.4], [180, 37.4], [175, 35], [172.6, 30], [171.6, 14], [169, 12], [169, 0], [188, 0]], N))), U([0, 90, 180, 270].map(q => exX(rect(-9, 20, 9, 25).rotate(q + 20), 168, 173))), U([40, 220].map(q => cylX(160, 190, 3.05, 28 * cos(q * RAD), 28 * sin(q * RAD), 14)))), 'castAl'));
    const body = U(cap, put(fin(U(latheX([[188, 35.8], [189, 36.5], [275, 36.5], [276.2, 35.8]], N), ringX([[192, 36.2], [192, 37.4], [193.2, 37.4], [193.2, 36.2]], N), ringX([[270, 36.2], [270, 37.4], [271.2, 37.4], [271.2, 36.2]], N)), 'blackPaint')));
    const sol = fin(latheX([[214, 20.4], [215, 21.8], [217, 21.8], [217, 22.6], [272, 22.6], [273.9, 21.8]], 56), 'zinc').translate([0, sy, sz]), solCap = fin(latheX([[204, 17.6], [205, 19], [214, 20.6]], 48), 'plastic').translate([0, sy, sz]);
    const term = (y, z) => U(fin(cylX(191, 205, 3.9, y, z, 16), 'copper'), fin(exX(L.hexCs(12), 198, 204, .5).translate([0, y, z]), 'copper')), spade = fin(box(196, sy - 13, sz - 3, 205, sy - 12, sz + 3), 'brass');
    const strap = fin(sweep(bend([[196, sy - 9, sz + 6], [196, 104, -141], [202, 100.4, -140]], 6), 2.6, { n: 10 }), 'copper');
    // eight-tooth pinion, module 2.54, parked just ahead of the ring gear
    const pin = circ(12.7, 0, 0, 48).subtract(u2(Array.from({ length: 8 }, (_, k) => poly([[-4.3, 13.4], [-3.6, 11], [-1.9, 7.3], [1.9, 7.3], [3.6, 11], [4.3, 13.4]]).rotate(k * 45 + 11))));
    const drive = put(U(fin(exX(pin, 315, 331.4, .8), 'forged'), fin(latheX([[288, 21], [289, 23.4], [304, 23.4], [306, 18], [313, 16], [315, 11]], 48), 'steel'), fin(latheX([[276.2, 7], [313, 7], [315, 5.8], [353.4, 5.8], [354.2, 4.3], [366, 4.3], [366.5, 3.8]], 32), 'ground')));
    const tb = bolt({ d: 6, L: 20, af: 10, finish: 'zinc' }), lever = fin(latheX([[273.9, 6], [283.6, 6]], 24), 'steel').translate([0, sy, sz]);
    add('starter_motor', [nose, body, U(sol, solCap, term(sy + 9, sz - 6), term(sy - 9, sz + 6), strap, spade), lever, drive, ...[40, 220].map(q => ({ geo: tb, at: at([166, Y + 28 * cos(q * RAD), Z + 28 * sin(q * RAD)], [-1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'through' } })),
      // 99796-1055 in the lower ear with nut 99940-1000; the gearbox flange that belongs between plate and nut is not modelled
      { geo: bolt({ d: 10, L: 55, af: 14, flange: 21, finish: 'zinc' }), at: at([306.6, ...ears[1]], [-1, 0, 0], [0, 1, 0]) }, { geo: nut({ d: 10, af: 14, flange: 21, finish: 'zinc' }), at: at([318.5, ...ears[1]], [1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'nut' } }]);
    // two stays after catalogue 1800 (18-401C twice): a plate with a round cut-out under the starter's through bolts, joined by
    // an M8 bolt to a strap whose folded foot sits on the block boss. Outlines are inferred.
    const tb2 = [40, 220].map(q => [Y + 28 * cos(q * RAD), Z + 28 * sin(q * RAD)]), PJ = [28, -103], Ap = roundCs(u2(h2(circ(9, tb2[1][1], tb2[1][0]), circ(10, -132, 28)), h2(circ(10, -132, 28), circ(11, PJ[1], PJ[0])), h2(circ(11, PJ[1], PJ[0]), circ(9, tb2[0][1], tb2[0][0]))), 3).subtract(u2(tb2.map(([y, z]) => circ(3.3, z, y)), circ(4.3, PJ[1], PJ[0])));
    const pa = U(exX(Ap, 166, 169, .5), exX(Ap.subtract(Ap.offset(-2.4, 'Round', 2, 24)).intersect(rect(-146, 14, -128, 36)), 163, 167, .4));
    const Bp = roundCs(u2(h2(circ(11, PJ[1], PJ[0]), circ(9, -110, 19)), rect(-114, 9, -100, 20)), 2).subtract(circ(4.3, PJ[1], PJ[0]));
    const pbk = cut(U(exX(Bp, 163, 166, .5), exZ(roundCs(poly([[128, 8], [166, 8], [166, 19.5], [156, 19.5], [150, 28.5], [128, 28.5]]), 2.5), -103, -100, .5), exX(L.hexCs(13).translate(PJ[1], PJ[0]), 156.5, 163.2, .4)), cylZ(-110, -90, 5.3, 140, 18, 20), cylX(150, 180, 4.05, ...PJ, 20));
    add('starter_brackets', [fin(pa, 'blackPaint'), fin(pbk, 'blackPaint'), { geo: bolt({ d: 8, L: 16, af: 12, flange: 17.5, finish: 'zinc' }) /* 90796-0816 */, at: at([169, ...PJ], [1, 0, 0], [0, 1, 0]) }, { geo: bolt({ d: 10, L: 20, af: 14, flange: 21, finish: 'zinc' }) /* 99794-1020 */, at: at([140, 18, -103], [0, 0, -1]), mot: { t: 'spin', y: 18, z: -103, k: 0, c: 'block' } }]); }

  // ---------------- water pipes ----------------
  { const px = -70.6, z0 = 82, by = [90, 146]; const pth = [[px, 118, z0 + 6], [px, 118, z0 + 24], [px - 6, 118, z0 + 46], [px - 34, 118, z0 + 78]];
    const e = nrm(pth[3].map((v, i) => v - pth[2][i])), en = (x, y, z) => (x - pth[3][0]) * e[0] + (y - pth[3][1]) * e[1] + (z - pth[3][2]) * e[2];
    const f = S.U(6, S.box(px - 9.8, 104.5, z0 - 5, px + 9.8, 131.5, z0 + 7.6, 3), ...by.map(y => S.cyl([px, y, z0 - 5], [px, y, z0 + 7], 6.4, 1)), S.box(px - 6.4, 92, z0 - 5, px + 6.4, 144, z0 + 7, 2), S.path([[px, 118, z0 + 17], ...pth.slice(1, 3), pth[3].map((v, i) => v + e[i] * 5)], [15.4, 16.4, 16.8, 16.8], 5), S.cyl([px + 4, 117, 108], [-34, 117, 108], 12.5, 1.2), S.cap([px - 21, 128, 143], [px - 23, 144, 145], 7));
    const io = roundCs(u2(rect(px - 11.3, 103, px + 11.3, 133), by.map(y => circ(9.6, px, y)), rect(px - 8.8, 90, px + 8.8, 146)), 3); void en;
    let g = trim(trim(trim(cast(f, [-140, 70, 72, -30, 158, 200], 2.8, 'castAl', .09), [0, 0, z0 + .8], [0, 0, -1]), pth[3].map((v, i) => v - e[i] * 13), e), [0, 143, 0], [0, 1, 0]);
    g = U(cut(g, fin(exZ(rect(-150, 50, -20, 200).subtract(io), z0 + .7, z0 + 8.6), 'castAl')), fin(exZ(io, z0 + .8, z0 + 8.6, [0, .6]), 'castAl'), hoseEnd(pth[3], e, 16.8, 14));
    const ex = pth[3].map((v, i) => v + e[i] * 4);
    g = cut(g, fin(U(sweep(bend([[px, 118, z0 + 13], ...pth.slice(1, 3), ex], 24), 13, { n: 28 }), L.Manifold.hull([exZ(roundCs(rect(px - 8, 107, px + 8, 129), 5), z0 - 1, z0 + 1), cylZ(z0 + 14, z0 + 15, 12.8, px, 118, 28)]), cylX(px + 6, -30, 9.05, 117, 108, 40), by.map(y => U(cylZ(z0 - 1, z0 + 30, 4.3, px, y, 16), cylZ(z0 + 8.6, z0 + 62, 11.1, px, y, 28)))), 'machAl'));
    const spig = fin(tube([[px - 22, 134, 143.6], [px - 23, 146, 145], [px - 24, 162, 147]], 5.6, 4.2, { n: 16 }), 'steel'); g = cut(g, sweep([[px - 22, 133.9, 143.6], [px - 23, 146, 145], [px - 24, 162, 147]], 5.6, { n: 16 }), sweep([[px - 21.4, 120, 142.6], [px - 22, 134.2, 143.6]], 4.2, { n: 16 }));
    const gk = fin(exZ(roundCs(u2(rect(px - 11.3, 103, px + 11.3, 133), by.map(y => circ(9.6, px, y)), rect(px - 8.8, 90, px + 8.8, 146)), 3).subtract(u2(roundCs(rect(px - 8.2, 107, px + 8.2, 129), 5), by.map(y => circ(4.4, px, y)))), z0, z0 + .8), 'gasket');
    const fb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825 */; add('water_inlet_pipe', [U(g, spig), gk, ...by.map(y => ({ geo: fb, at: at([px, y, z0 + 8.6], [0, 0, 1]) }))]);
    // bypass pipe: O-ring into the elbow, up over the mount, back under the exhaust ports
    const run = bend([[-55, 117, 108], [-14, 117, 106], [4, 185, 96], [250, 185, 96], [284, 177, 92]], [18, 26, 40], 8); const pipe = U(fin(tube(run, 8, 6.7, { n: 22 }), 'zinc'), fin(ringX([[-46, 7.6], [-46, 8.8], [-44.6, 8.8], [-44.6, 7.6]], 40).translate([0, 117, 107.6]), 'zinc'));
    const oring = fin(L.toX(L.Manifold.revolve(circ(1, 8.05, 0, 10), 40)).translate([-49.5, 117, 107.7]).subtract(sweep(run, 8, { n: 22 })), 'rubber'); void oring;
    const sx = 26, tab = fin(cut(U(exX(ring2(10.2, 8, 96, 185), sx - 6, sx + 6, .3), exZ(roundCs(u2(h2(circ(11, -42, 172), circ(8, 14, 178)), h2(circ(8, 14, 178), circ(6, sx, 180))), 2), 83, 85.8, .4), exZ(rect(sx - 5, 176, sx + 5, 182), 83.2, 91)), sweep(run, 8, { n: 22 }), cylZ(70, 90, 5.3, -42, 172, 20)), 'zinc');
    add('water_bypass_pipe', [pipe, tab, { geo: bolt({ d: 10, L: 18, af: 14, flange: 21, finish: 'zinc' }), at: at([-42, 172, 85.8], [0, 0, 1]) }]); }
  { // rear outlet: round pot on the head's rear face, hose neck to the exhaust side, sensor on top
    const Y = 250, Z = 38, X = 317.8, bz = [8, 68], n1 = [352, 204, 58], e = nrm([10, -42, 16]), en = (x, y, z) => (x - n1[0]) * e[0] + (y - n1[1]) * e[1] + (z - n1[2]) * e[2];
    const f = S.U(7, S.cyl([X - 7, Y, Z], [X + 6, Y, Z], 26, 1.2), ...bz.map(z => S.cyl([X - 7, Y, z], [X + 6, Y, z], 7.4, 1.2)), S.cap([X + 2, Y, Z], [338, Y, Z], 22, 17.6), S.cap([341, 246, 41], n1.map((v, i) => v + e[i] * 5), 14.4, 13), S.cyl([340, 258, Z], [340, 283, Z], 11.5, 1)); const ro = roundCs(u2(circ(27.6, Z, Y, 72), bz.map(z => h2(circ(9.6, z, Y), circ(14, Z, Y)))), 3); void en;
    let g = trim(trim(trim(cast(f, [308, 184, -8, 380, 290, 90], 2.8, 'castAl', .09), [X, Y, Z], [-1, 0, 0]), n1.map((v, i) => v - e[i] * 19), e), [340, 279, Z], [0, 1, 0]);
    g = U(cut(g, fin(exX(rect(-60, 150, 140, 300).subtract(ro), X - 1, X + 6.8), 'castAl')), fin(exX(ro, X, X + 6.8, [0, .6]), 'castAl'), hoseEnd(n1, e, 13, 20), fin(cylX(X + 5, X + 11.6, 9.6, Y, bz[0], 36), 'castAl'));
    g = cut(g, fin(U(latheX([[X - 2, 21.8], [X + 3, 20], [336, 14], [344, 10]], 48).translate([0, Y, Z]), sweep([[340, 250, 40], n1, n1.map((v, i) => v + e[i] * 4)], 10.6, { n: 24 }), cylY(250, 284, 6.15, 340, Z, 32), bz.map(z => U(cylX(310, 330, 4.2, Y, z, 18), cylX(X + (z === bz[0] ? 11.6 : 6.8), X + 60, 11.1, Y, z, 28)))), 'machAl'));
    const gk = fin(exX(roundCs(u2(circ(27.6, Z, Y), bz.map(z => h2(circ(9.6, z, Y), circ(14, Z, Y)))), 3).subtract(u2(circ(22.2, Z, Y), bz.map(z => circ(4.3, z, Y)))), 317, X), 'gasket');
    const b = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825 */; // stud 99851-0822A (22 taken as the length standing out of the head) and nut 99940-0801; which side has the stud is inferred
    add('rear_water_outlet_cover', [g, gk, { geo: b, at: at([X + 11.6, Y, bz[0]], [1, 0, 0], [0, 1, 0]) }, { geo: L.stud(8, 32), at: at([307, Y, bz[1]], [1, 0, 0], [0, 1, 0]) }, { geo: nut({ d: 8, af: 12, flange: 17.5, finish: 'zinc' }), at: at([X + 6.8, Y, bz[1]], [1, 0, 0], [0, 1, 0]) }]);
    const sen = U(fin(U(latheY([[-26, 3.2], [-25, 4], [-14, 4], [-13, 6], [0, 6]], 28), exY(L.hexCs(19), 1.2, 8, .6), latheY([[0, 9.8], [1.2, 9.8]], 32), latheY([[8, 7.4], [11, 7.4]], 28)), 'brass'), fin(cut(U(latheY([[11, 8.6], [15, 8.6], [16, 7.6]], 28), exY(roundCs(rect(-8, -5, 8, 5), 2), 16, 29, .5), box(-2.6, 19, 4.5, 2.6, 24, 7)), exY(roundCs(rect(-6.6, -3.6, 6.6, 3.6), 1.2), 19, 32)), 'plastic'), fin(U(box(-3.4, 17, -.4, -1.8, 27, .4), box(1.8, 17, -.4, 3.4, 27, .4)), 'copper'));
    add('coolant_temp_sensor', { geo: sen, at: tr(340, 279, Z) }); }

  // ---------------- lifting eyes ----------------
  { const hang = (xb, xt, s, y0, yt, slotLo, zt, j0, j1, rf = 14.5) => { const t = 5, prof = strip([[s * 102.6, y0 - 16], [s * 102.6, y0 + j0], [s * zt, y0 + j1], [s * zt, yt + 20]], t, 6); const out = roundCs(u2(h2(circ(rf, xb, y0), circ(16.5, xt, slotLo)), h2(circ(16.5, xt, slotLo), circ(16.5, xt, yt))), 3).subtract(u2(circ(5.3, xb, y0), L.slot(xt, slotLo + 4, xt, yt - 1, 8.2)));
      const zs = s > 0 ? [96, 128] : [-128, -96]; return exX(prof, xb - 40, xb + 40).intersect(exZ(out, ...zs)).intersect(L.box(-400, 0, -130, 400, 500, 130)); };
    const b = bolt({ d: 10, L: 25, af: 14, flange: 21, finish: 'zinc' }) /* 99794-1025 */;
    add('engine_hanger_front', [fin(hang(-55, -34, 1, 296, 398, 350, 122.5, 13, 27), 'zinc'), { geo: b, at: at([-55, 296, 105.1], [0, 0, 1]) }]);
    const clip = exZ(roundCs(u2(rect(306, 291, 332, 303), rect(322, 291, 332, 322)), 3).subtract(u2(circ(2.8, 327, 316))), -108, -105.2, .4); void clip;
    const small = fin(cut(U(exZ(roundCs(u2(circ(10.4, 313, 297), rect(313, 290, 338, 303), rect(327, 290, 338, 311)), 3), -107.7, -105.1, .4)), cylZ(-120, -90, 5.3, 313, 297, 20), cylZ(-120, -90, 3.2, 332.5, 305, 16)), 'zinc');
    add('engine_hanger_rear', [fin(hang(313, 320, -1, 297, 398, 352, 121.2, 11.5, 22.5, 10.5), 'zinc'), small, { geo: b, at: at([313, 297, -107.7], [0, 0, -1]) }]); }

  // ---------------- engine mounts ----------------
  { // After the parts catalogue (3900-1) and B-34/B-37: a flat three-bolt plate with a notched top edge, a hollow arm growing
    // out of it to a slanted seat, a square rubber block with a stud each end, and a folded steel cup over the block.
    // Built for the exhaust side with z = distance from the block pad; the intake side is mirrored.
    const T0 = 5, W = 4.5, tilt = 37 * RAD, n = [0, -sin(tilt), cos(tilt)];
    const mount = (x0, z0, s, sx) => { const holes = [[x0, 155], [x0 + 55, 155], [x0, 118]], c = [sx, 110, 36]; // seat centre
      const out = roundCs(poly([[x0 - 13, 104], [x0 + 6, 88], [x0 + 56, 88], [x0 + 64, 100], [x0 + 68, 146], [x0 + 68, 168], [x0 + 43, 168], [x0 + 28, 157], [x0 + 13, 168], [x0 - 13, 168]]), 6);
      const seat = frameY(c, n, [1, 0, 0]), slab = (r, w, h) => exZ(roundCs(rect(...r), 6), w, w + h), pad = (hx, hz, y0, y1, r = 6) => exY(roundCs(rect(-hx, -hz, hx, hz), r), y0, y1).transform(seat);
      const base = [x0 + 15, 91, x0 + 62, 140], grow = k => [base[0] - k, base[1] - k * .6, base[2] + k * .6, base[3] + k * .6];
      const arm = L.Manifold.hull([slab(base, T0 - 1, .5), pad(23, 19, -5, 0)]), toe = L.Manifold.hull([slab(grow(2.2), T0 - .5, .5), slab(base, T0 + 3.5, .5)]);
      const inner = L.Manifold.hull([slab([base[0] + W, base[1] + W, base[2] - W, base[3] - W], -2, .5), pad(23 - W, 19 - W, -6, -5, 3)]);
      // stiffening web across the hollow, as in the B-37 view
      const web = L.Manifold.hull([box(base[0] + 2, 118, 1, base[2] - 2, 121.5, 2), box(base[0] + 2, 116, 14, base[2] - 2, 118.5, 15)]).intersect(arm);
      let g = U(exZ(out, 0, T0, [.3, .9]), arm, toe); g = U(cut(g, inner), web); g = cut(g, U(holes.map(([x, y]) => U(cylZ(-1, 20, 5.4, x, y, 24), cylZ(T0, T0 + 60, 13.2, x, y, 32)))), cylY(-12, 2, 5.4, 0, 0, 24).transform(seat));
      const rubber = fin(L.Manifold.hull([exY(roundCs(rect(-22, -18, 22, 18), 5), 2.5, 4), exY(roundCs(rect(-19.5, -15.5, 19.5, 15.5), 5), 13, 17), exY(roundCs(rect(-22, -18, 22, 18), 5), 26, 27.5)]), 'rubber');
      const rb = U(rubber, fin(U(exY(roundCs(rect(-21, -17, 21, 17), 3), 0, 2.6, .3), exY(roundCs(rect(-21, -17, 21, 17), 3), 27.4, 30, .3)), 'steel'), fin(U(latheY([[-21, 4], [-20, 4.9], [1, 4.9]], 24), latheY([[29, 4.9], [51, 4.9], [52, 4]], 24)), 'zinc'));
      const cup = fin(cut(exY(roundCs(rect(-27, -23, 27, 23), 7), 12, 32.8, [.2, 1]), exY(roundCs(rect(-24.5, -20.5, 24.5, 20.5), 5), 5, 30), exY(rect(-15, -30, 15, 30), 5, 20), cylY(20, 40, 5.4, 0, 0, 24)), 'steel');
      const nt = nut({ d: 10, af: 14, finish: 'zinc' }) /* 8871-34-222, thread size not found */, ws = L.washerY(18.4, 10.4, 2.4, 'zinc') /* 99951-1030 */;
      let G = fin(g, 'blackPaint'), R = [U(rb.transform(seat)), cup.transform(seat), U(T(ws, 0, 32.8, 0), T(nt, 0, 35.2, 0)).transform(seat), U(ws, T(nt, 0, 2.4, 0)).transform(L.rotX(PI)).translate([0, -5, 0]).transform(seat)];
      if (s < 0) { G = G.mirror([0, 0, 1]); R = R.map(m => m.mirror([0, 0, 1])); }
      const sh = tr(0, 0, z0); return { g: { geo: G, at: sh }, r: R.map(geo => ({ geo, at: sh })), b: holes.map(([x, y]) => at([x, y, z0 + s * T0], [0, 0, s])) }; };
    const b15 = bolt({ d: 10, L: 15, af: 14, flange: 21, finish: 'zinc' }) /* 99784-1015 */, b25 = bolt({ d: 10, L: 25, af: 14, flange: 21, finish: 'zinc' }) /* 99784-1025, right side only; its place at the upper rear hole is inferred */;
    const l = mount(30, 90, 1, 70), r = mount(5, -92, -1, 55);
    add('engine_mount_bracket_left', [l.g, ...l.b.map(m => ({ geo: b15, at: m }))]); add('engine_mount_bracket_right', [r.g, ...r.b.map((m, i) => ({ geo: i === 1 ? b25 : b15, at: m }))]); add('engine_mount_rubbers', [...l.r, ...r.r]); }

  // ---------------- dipstick ----------------
  { // the hole in the block, the tube and the blade share one straight line
    const B = [292, 60, 84], d = nrm([8, 312, 44]), q = t => B.map((v, i) => v + d[i] * t), run = bend([q(-20), q(58), [304.6, 196, 106], [304.6, 276, 126], [303, 378, 136.6]], [40, 60, 90], 7), up = nrm([-1.6, 102, 10.6]), fe = frameY([303, 378, 136.6], up), t = fin(tube(run, 4.5, 3.4, { n: 14 }), 'blackPaint'), fr = frameY(B, d);
    const foot = fin(ringY([[0, 4.5], [0, 6.6], [1.6, 7.4], [3.4, 7.4], [4.6, 6.4], [4.6, 4.5]], 28).transform(fr), 'rubber'), bell = fin(ringY([[-6, 4.4], [-6, 5.6], [1, 6], [1, 4.4]], 28).transform(fe), 'blackPaint');
    const tab = fin(cut(U(T(exY(ring2(7, 4.4), -6, 8, .3), 304.6, 236, 116), exX(roundCs(rect(112, 230, 132, 244), 3), 308, 310.6, .4)), sweep(run, 4.5, { n: 14 }), cylX(280, 320, 3.3, 237, 127, 14)), 'blackPaint'); add('dipstick_tube', [U(t, bell), foot, tab, { geo: nut({ d: 6, af: 10, flange: 14, finish: 'zinc' }) /* 99940-0600 */, at: at([310.6, 237, 127], [1, 0, 0], [0, 1, 0]) }]);
    const bl = fin(sweep([q(-86), ...run.slice(1), [303, 378, 136.6].map((v, i) => v + up[i] * 14)], 1, { section: [[-2.4, -.45], [2.4, -.45], [2.4, .45], [-2.4, .45]], up: [0, 0, 1] }), 'steel');
    const loop = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; loop.push([11 * sin(a), 47 + 17 * cos(a) - 3 * abs(sin(a)), 0]); } const hd = fin(U(sweep(loop, 3.3, { closed: true, n: 12 }), latheY([[1, 6.6], [1.6, 7.4], [6, 7.4], [8, 5.4], [27, 4.4], [33, 5.4]], 28)).transform(fe), 'yellow'); add('dipstick', U(bl, hd)); }
}
