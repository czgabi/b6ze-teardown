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

  // ---------------- alternator (built round its own axis with the upper ear at +Y, then turned and placed) ----------------
  // HC-Cargo F032111342: total length 156, groove 43 ahead of the rear face of the front ear, ear 13, gap 66, axis to pivot 90, axis to adjuster ear 85 on the other side.
  // The lean of 17.5 degrees is the one that makes the belt come out inside its catalogue length (outside 911 to 921) with these pulleys.
  const PIV = [10, -144], LEAN = 17.5 * RAD, dirA = [cos(LEAN), -sin(LEAN)], AY = PIV[0] + 90 * dirA[0], AZ = PIV[1] + 90 * dirA[1], EAR = [PIV[0] + 175 * dirA[0], PIV[1] + 175 * dirA[1]];
  const V = -122, RC = 75.5, RA = 37, RW = 71.9, GW = 6.9, GD = 10.5; // V groove plane; rim radii of crank, alternator and water pump pulley; groove half width at the rim and depth (front.mjs cuts the same groove)
  const aAt = mul(tr(0, AY, AZ), L.rotX(-LEAN)), aMot = { t: 'spin', y: AY, z: AZ, k: RC / RA };
  { const N = 88, polar = (list, f) => list.map(a => f(a)), X1 = -92, X2 = -79, X3 = -13, X4 = -2; // front ear, rear ear
    const tie = [-42, 52, 143, -131].map(a => [65 * cos(a * RAD), 65 * sin(a * RAD)]), offTie = a => [-42, 52, 143, -131].every(t => abs(((a - t + 540) % 360) - 180) > 9), ring = (n, a0) => Array.from({ length: n }, (_, k) => a0 + k * 360 / n);
    const fins = (x0, x1, r0, r1, skip) => ring(36, 5).filter(a => offTie(a) && !(skip && skip(a))).map(a => exX(roundCs(rect(-2.5, r0, 2.5, r1), 2.2), x0, x1).rotate([a, 0, 0])); // long slots between the cooling fins
    // drive end cover: a diamond, the thick ears grow out of the round shell
    let fr = fin(U(ringX([[-107, 9], [-107, 20], [-105.6, 21.6], [-102.4, 23], [-101.4, 27], [-100, 45], [-97, 53], [-91, 61], [-84, 65], [-80, 66], [-70, 66], [-70, 57.6], [-84, 57.6], [-90, 53], [-94.6, 45], [-96, 26], [-95, 21], [-95, 9]], N)), 'castAl');
    fr = cut(fr, fin(U(fins(-112, -75, 47, 70), ring(10, 18).map(a => exX(roundCs(poly([[-4, 28.5], [4, 28.5], [7.6, 42], [-7.6, 42]]), 2.4), -106, -90).rotate([a, 0, 0]))), 'machAl'));
    const ears = roundCs(u2(h2(circ(12.4, 0, -90, 48), circ(50, 0, 0, N)), h2(circ(11.4, 0, 85, 48), circ(48, 0, 0, N))), 4).subtract(circ(57.4, 0, 0, N)), webs = [[-90, 12.4], [85, 11.4]].map(([y, r]) => L.Manifold.hull([exX(circ(r * .45, 0, y * .93, 24), X1, X1 + 3), exX(circ(3.6, 0, y * .56, 20), -101, X1 + 2)]));
    fr = U(fr, fin(cut(U(exX(ears, X1, X2, 1.2), webs), cylX(-120, -70, 9, 0, -90, 32).intersect(L.box(-120, -110, -20, X1, -70, 20)), cylX(-104, -60, 48)), 'castAl'), fin(U(tie.map(([y, z]) => cylX(-88, -70, 7, y, z, 28))), 'castAl'));
    fr = cut(fr, fin(U(cylX(-110, -60, 5.25, -90, 0, 24), cylX(-110, -60, 4.03, 85, 0, 20), ringX([[-107.5, 14.6], [-107.5, 16.6], [-105, 16.6], [-105, 14.6]], 48), tie.map(([y, z]) => cylX(-90, -60, 2.65, y, z, 14))), 'machAl'));
    // laminated stator between the two covers, almost flush
    let mid = fin(cut(exX(u2(circ(65, 0, 0, N), tie.map(([y, z]) => circ(6.4, z, y, 24))).subtract(circ(51, 0, 0, N)), -70, -50, .3), U(Array.from({ length: 6 }, (_, i) => ringX([[-67.6 + i * 3, 64.2], [-67.6 + i * 3, 74], [-66.8 + i * 3, 74], [-66.8 + i * 3, 64.2]], 64)))), 'phosphate');
    // rear cover: finned shoulder, flat back with the regulator housing, and the second lower ear on a slanting arm
    let rr = fin(U(ringX([[-50, 57.6], [-50, 66], [-34, 66], [-26, 64.6], [-20, 60], [-16.5, 53], [-15.6, 44], [-15.6, 0], [-21, 0], [-21, 44], [-23, 52], [-28, 57.6]], N)), 'castAl');
    rr = cut(rr, fin(U(fins(-46, -8, 46, 70, a => abs(a - 180) < 14), ring(12, 0).map(a => exX(roundCs(poly([[-3.4, 30], [3.4, 30], [5.4, 41], [-5.4, 41]]), 2), -26, -10).rotate([a, 0, 0]))), 'machAl'));
    const rearEar = U(exX(h2(circ(12.4, 0, -90, 48), circ(13.4, 0, -74, 48)), X3, X4, 1), L.Manifold.hull([exX(h2(circ(11, 0, -78, 40), circ(13, 0, -68, 40)), X3, X4 - 1.5), exX(rect(-17, -63.5, 17, -58), -40, -22)]), L.Manifold.hull([exX(rect(-12, -76, 12, -66), X3 + 1, X4 - 2), exX(rect(-15, -50, 15, -40), -20, -14)]));
    const back = fin(U(latheX([[-17, 20], [-2, 19], [0, 17.6], [0, 0], [-17, 0]], 56), exX(roundCs(u2(rect(-46, -31, -6, 25), circ(25, -22, 6), rect(12, -36, 44, -8)), 7), -17, 7, [0, 1.6]), exX(roundCs(rect(-40, -22, -12, 16), 4), 6.4, 10.4, .8)), 'castAl');
    rr = cut(U(rr, fin(cut(rearEar, ringX([[-60, 0], [-60, 57.6], [-28, 57.6], [-21, 44], [-21, 0]], N)), 'castAl'), back, fin(U(tie.map(([y, z]) => cylX(-50, -24, 7, y, z, 28))), 'castAl')), fin(U(cylX(-50, 10, 5.25, -90, 0, 24), exX(roundCs(rect(-35, -17, -17, 11), 2.4), -6, 12)), 'machAl'));
    const crown = u2(circ(56.4, 0, 0, 72)).subtract(u2(circ(49.4, 0, 0, 64), ring(24, 0).map(a => circ(1.9, 56.8 * sin(a * RAD), 56.8 * cos(a * RAD), 12))));
    const body = U(cut(U(fr, mid, rr), fin(U(tie.map(([y, z]) => U(cylX(-86, -30, 2.65, y, z, 14), cylX(-96, -88, 5, y, z, 24))), cylX(-100, X1, 11.6, -90, 0, 36), cylX(X2, X3 + .1, 15, -90, 0, 40) /* the fixed eye of block and oil pump sits here */), 'machAl')), fin(U(exX(crown, -82, -70, 1.2), exX(crown, -50, -30, 1.2)), 'copper'));
    const PZ = 30, PYL = -21; // B+ post at about 8 o'clock seen from behind
    const post = fin(U(latheX([[7, 8], [10.6, 8], [11.4, 7]], 28)), 'plastic'), stud = fin(latheX([[11, 2.98], [21, 2.98], [22, 2.3]], 18), 'zinc'), pn = nut({ d: 6, af: 10, finish: 'zinc' }).transform(L.rotZ(-PI / 2));
    const plug = fin(cut(exX(roundCs(rect(-7.6, -13, 7.6, 13), 2), -6, 8.6, .5), exX(u2(rect(-6, -11.4, 6, -.6), rect(-6, .6, 6, 11.4)), -2, 12)), 'plastic'), pins = fin(U([-6, 6].map(y => L.box(-3, y - 3.2, -.4, 5, y + 3.2, .4))), 'brass');
    const tb = bolt({ d: 5, L: 44, af: 8, head: 3.6, finish: 'zinc', thread: false }), piv = bolt({ d: 10, L: 105, af: 14, flange: 21, finish: 'zinc' }), pvn = nut({ d: 10, af: 14, flange: 21, finish: 'zinc' }) /* 99800-10105 and nut 99940-1001 */;
    add('alternator', [{ geo: body, at: aAt }, { geo: U(T(U(post, stud), 0, PYL, PZ), T(pn, 11.4, PYL, PZ)), at: aAt }, { geo: T(U(plug, pins), 0, -3, -26), at: aAt }, ...tie.map(([y, z]) => ({ geo: tb, at: mul(aAt, at([-88, y, z], [-1, 0, 0], [0, 1, 0])) })), { geo: piv, at: at([X1, ...PIV], [-1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: PIV[0], z: PIV[1], k: 0, c: 'pivot' } }, { geo: pvn, at: at([X4, ...PIV], [1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: PIV[0], z: PIV[1], k: 0, c: 'pivotnut' } }]);
    // rotor: V pulley with its nut sunk in the dished face, shaft, fans, claw poles
    const pul = ringX([[-111.6, 8.4], [-111.6, 19], [-112.6, 22], [-112.6, 35.6], [-113.6, RA], [V + GW, RA], [V + GW - GD * .325, RA - GD], [V - GW + GD * .325, RA - GD], [V - GW, RA], [V - GW - 1.4, RA], [V - GW - 2.1, RA - 1.2], [V - GW - 2.1, 27], [V - GW - 1, 25], [V - 5, 22.6], [V - 5, 8.4]], 72);
    const claw = (x0, x1, a0) => ring(6, a0).map(a => exX(poly([[-14, 26], [-12, 48], [12, 48], [14, 26]]).intersect(circ(48, 0, 0, N)), x0, x0 + 9, .6).add(L.Manifold.hull([exX(poly([[-11, 40], [-10, 48], [10, 48], [11, 40]]).intersect(circ(47.5, 0, 0, N)), x0 + 4, x0 + 5), exX(poly([[-4, 43], [-4, 48], [4, 48], [4, 43]]).intersect(circ(47.5, 0, 0, N)), x1 - .5, x1 + .5)])).rotate([a, 0, 0]));
    const c0 = -78, c1 = -42, claws = U(claw(c0, c1, 0), exX(circ(30), c0, c1)), claws2 = U(claw(c0, c1, 0)).rotate([0, 180, 0]).translate([c0 + c1, 0, 0]).rotate([30, 0, 0]);
    const fan = (x, s) => fin(U(exX(circ(43, 0, 0, 64).subtract(circ(9)), x, x + 1.4), ring(13, 0).map(a => exX(h2(circ(.8, -2, 26, 12), circ(.8, 6, 34, 12)).add(h2(circ(.8, 6, 34, 12), circ(.8, 9, 42, 12))), s > 0 ? x + .5 : x - 9, s > 0 ? x + 9 : x + 1).rotate([a, 0, 0]))), 'steel');
    const rot = U(fin(pul, 'zincYellow'), fin(U(latheX([[-134, 7], [-133, 8.3], [c0, 8.3]], 32), latheX([[c1, 8.3], [-21.6, 8.3]], 32)), 'ground'), fin(U(exX(L.hexCs(22), -133, V - 6.6, .8), cylX(V - 6.6, V - 5, 12.6)), 'zinc'), fin(U(claws, claws2), 'machIron'), fan(-81, -1), fan(-40, 1));
    add('alternator', { geo: rot, at: aAt, mot: aMot }); }

  // G-12 fig. 05U0GX-026 and B-37 item 6: a plate behind the front ear with an arc slot round the pivot and a folded hook at the outer end;
  // a small block behind the plate takes the lock bolt crosswise and the long jack bolt lengthwise. The later part in photo adj1 is different and is not used.
  { const R = 175, a0 = -LEAN, on = (r, a) => [PIV[1] + r * sin(a), PIV[0] + r * cos(a)]; // -> (z, y)
    const arc = (r, a, b, w, n = 10) => { const p = Array.from({ length: n + 1 }, (_, i) => circ(w, ...on(r, a + (b - a) * i / n), 20)); return u2(p.slice(1).map((c, i) => h2(p[i], c))); };
    const A = a0 - 9 * RAD, B = a0 + 8 * RAD, x0 = -78.9, x1 = -74.9, MB = [-26.5, 38.5];
    const plate = roundCs(u2(arc(R, A, B, 13), h2(circ(13, ...on(R, B)), rect(-128, 164, -124.5, 201))), 3), rib = plate.subtract(plate.offset(-2.6, 'Round', 2, 24)).intersect(circ(R - 7, PIV[1], PIV[0], 180)).intersect(rect(-260, 100, -128.5, 260));
    const foot = U(exZ(roundCs(u2(h2(circ(15, MB[0], 183), circ(15, MB[1], 183)), h2(rect(x0, 164, x0 + 14, 201), circ(15, MB[0], 183))), 3), -128, -124, .6), MB.map(x => cylZ(-125, -86, 10.5, x, 183, 32))) /* two spacer tubes, long bolts into the block side */, slotC = arc(R, a0 - 7 * RAD, a0 + 7 * RAD, 4.4);
    const RJ = R + 15, tA = on(RJ, a0 - 13.5 * RAD), tan = nrm([0, cos(a0 - 90 * RAD), sin(a0 - 90 * RAD)]), JX = x1 + 6.7; // tan: away from the engine
    const tabC = u2(h2(circ(9, ...on(RJ, a0 - 11 * RAD)), circ(9, ...on(R, a0 - 9 * RAD)))), J = [JX, tA[1], tA[0]], jf = frameY(J, tan, [1, 0, 0]);
    const tab = L.toY(prism(roundCs(rect(-9.5, -9.5, 9.5, 9.5), 3), 3.5, .4)).translate([0, 0, 0]).transform(jf), leg = L.Manifold.hull([exX(circ(6, ...on(RJ, a0 - 11 * RAD)), x0, x1), L.box(-JX + x0, 0, -8, -JX + x1, 3.4, 8).transform(jf)]);
    let g = U(exX(plate, x0, x1, .6), exX(tabC, x0, x1, .6), leg, exX(rib, x1 - .5, x1 + 7, .4), foot, tab, exX(roundCs(h2(circ(6, -118, 199), circ(5, -118, 213)), 1), x0, x0 + 2.4, .3) /* harness tab */);
    g = cut(g, exX(slotC, x0 - 9, x1 + 9), U(MB.map(x => cylZ(-140, -80, 6.2, x, 183, 24))), cylX(x0 - 9, x1 + 9, 5, 184, -146), cylX(x0 - 9, x1 + 9, 2.6, 211, -118), L.Manifold.hull([cylY(-6, 8, 4.3), cylY(-6, 8, 4.3).translate([12, 0, 0])]).transform(jf)); // open U notch for the jack bolt
    // slider block: square foot, rounded narrower top
    const u = [cos(a0), sin(a0)], blk = prism(roundCs(u2(rect(-9, -9, 9, 8), h2(rect(-7.4, 6, 7.4, 8), circ(7.1, 0, 15, 36))), 1.2), 13.4, .6).transform([0, -u[1], u[0], 0, 0, u[0], u[1], 0, 1, 0, 0, 0, x1, EAR[0], EAR[1], 1]);
    const lk = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 90794-0825 */, jk = bolt({ d: 8, L: 95, af: 12, flange: 17.5, finish: 'zinc' }) /* FE38-15-966 */;
    const Js = J.map((v, i) => v + tan[i] * 3.5), sb = cut(blk, cylX(x1 - 9, x1 + 20, 4.2, ...EAR, 20), cylY(-90, 10, 4.05).transform(frameY(Js, tan, [1, 0, 0])));
    add('alternator_adjuster', [fin(g, 'blackPaint'), fin(sb, 'zinc'), { geo: lk, at: at([x1 + 13.4, ...EAR], [1, 0, 0], [0, 1, 0]) }, { geo: jk, at: frameY(Js, tan, [1, 0, 0]) }, ...MB.map(x => ({ geo: bolt({ d: 12, L: 60, af: 17, flange: 25, finish: 'zinc' }) /* 99794-1260, qty 2 */, at: at([x, 183, -128], [0, 0, -1]) }))]); }

  // V belt: crank -> alternator -> water pump, all wrapped on the inside
  { const P = beltPath([{ z: 0, y: 0, r: RC - 3, dir: 1 }, { z: AZ, y: AY, r: RA - 3, dir: 1 }, { z: -2, y: 155.5, r: RW - 3, dir: 1 }]), pts = []; // the path lies 3 mm inside the rims, the belt's back half a millimetre inside
    if (process.env.BELT) console.log('outside length', (P.length + 5 * PI).toFixed(1));
    for (const s of P.seg) if (s.kind === 'arc') { const n = Math.ceil(s.turn / RAD / 4.5); for (let i = 0; i <= n; i++) { const q = P.at(s.s0 + s.len * i / n * .99999); pts.push([V, q.y, q.z]); } } else for (let i = 1; i < 6; i++) { const q = P.at(s.s0 + s.len * i / 6); pts.push([V, q.y, q.z]); }
    const sec = [[-2.5, -5.9], [-1.9, -6.3], [6, -3.8], [6, 3.8], [-1.9, 6.3], [-2.5, 5.9]]; add('alternator_belt', fin(sweep(pts, 1, { closed: true, section: sec.reverse(), up: [1, 0, 0] }), 'rubber')); }

  // ---------------- starter ----------------
  { // motor 201 long: 148 ahead of the mounting face at x = 317, 53 behind it inside the bellhousing
    // Place, INFERRED +/-8 mm: the axis lies on the circle that meshes with the ring gear. Ears: the printed distances 85.3, 111.6 and 67.9 laid over the seller's view of the nose.
    // Fig. 05U0BX-103 shows all three holes in the end plate: two above the starter opening and a small one below it, some 30 over the gearbox bolt hole of the block's arm.
    // Height and turn are the one narrow range in which the lower ear clears that solid arm and the body clears the oil pressure sender.
    const Y = 66.1, Z = -137.4, TILT = 15 * RAD, turn = (y, z) => [Y + y * cos(TILT) - z * sin(TILT), Z + y * sin(TILT) + z * cos(TILT)], [sy, sz] = turn(62, -3.3), N = 64, ears = [[34.2, -36.4], [-51, -30.3], [42.4, 31]].map(p => turn(...p)), put = m => m.translate([0, Y, Z]), RING = 145.5;
    const nx = [[317, 36.9], [324, 36.9], [327, 34], [345, 25], [355, 15.4], [357.4, 13], [359, 12.5], [369.4, 12.5], [370.4, 11.6]], cone = [[324, 36.4, 332, 32], [332, 32, 366, 14]];
    const f = S.U(8, S.cyl([274, Y, Z], [288, Y, Z], 39, 2), S.cap([286, Y, Z], [306, Y, Z], 36, 32), S.cyl([306, Y, Z], [323, Y, Z], 38, 1), S.cyl([274, sy, sz], [286, sy, sz], 24.5, 2), S.cap([282, sy, sz], [303, sy - 32, sz + 1], 19, 12), S.box(276, sy - 38, sz - 15, 304, sy + 11, sz + 15, 4), S.cyl([276, sy - 3, sz], [300, sy - 3, sz], 19, 3), ...ears.map(([y, z], i) => S.cyl([i === 1 ? 306.5 : 297, y, z], [323, y, z], i === 1 ? 11.5 : 9.6, 1.5)), ...[ears[0], ears[2]].map(([y, z]) => S.cap([302, Y + (y - Y) * .92, Z + (z - Z) * .92], [286, Y + (y - Y) * .62, Z + (z - Z) * .62], 4))); void cone;
    const web2 = u2(h2(ears.map(([y, z]) => circ(11.5, z, y, 40))), circ(41, Z, Y, 72)), dish = roundCs(web2.offset(-3.2, 'Round', 2, 24).subtract(u2(circ(42.5, Z, Y, 72), circ(16, ...turn(25, 30.7).reverse()), ears.map(([y, z]) => circ(9.6, z, y, 32)))), 1.5), plate = exX(web2, 308.4, 317, .7); // three-eared flange with shallow pockets on the gearbox side
    let nose = trim(cast(f, [268, -6, -194, 326, 154, -92], 2.8, 'castAl', .09), [317, 0, 0], [1, 0, 0]); nose = U(nose, fin(plate, 'castAl'));
    // G-26 item 3 and G-25: a hollow cone with an oblong window facing the ring gear, ending in a slim boss that holds
    // the nose bush and its pressed-in cap. Window size and bush size are inferred.
    const toCrank = nrm([0, -Y, -Z]), window = exY(roundCs(rect(324.6, -30, 353.6, 30), 9), -5, 70).transform(frameY([0, Y, Z], toCrank, [1, 0, 0]));
    const snout = put(fin(latheX(nx, N), 'castAl')); nose = U(nose, snout);
    nose = cut(nose, fin(U(put(latheX([[316, 31], [326, 31], [329, 29.6], [343, 21.6], [351, 13.6], [354.6, 8]], 56)), window, put(cylX(270, 317, 24.5)), put(cylX(268, 276.2, 37.3)), cylX(262, 284, 18, sy, sz, 40), cylX(255, 274, 27, sy, sz, 48), put(cylX(350, 372, 5.9)), cylX(317.02, 330, 11, ...ears[0], 32), ears.map(([y, z], i) => i === 1 ? U(cylX(300, 330, 5.3, y, z, 20), exX(h2(circ(12.9, z, y), circ(12.9, z - 36, y), circ(12.9, z - 10, y - 30)), 270, 306.6)) : cylX(290, 330, 5.05, y, z, 20))), 'machAl'), fin(cylX(326, 375, RING, 0, 0, 128), 'machAl'), fin(exX(dish, 311.5, 320), 'castAl'));
    nose = U(nose, put(fin(ringX([[355.6, 4.35], [355.6, 5.9], [366.6, 5.9], [366.6, 4.35]], 32), 'brass')), put(fin(latheX([[367.4, 5.9], [369.6, 5.9], [370, 5.3]], 32), 'zinc')));
    const cap = put(fin(cut(U([40, 220].map(q => cylX(169, 184, 7.4, 28 * cos(q * RAD), 28 * sin(q * RAD), 28)).concat(ringX([[206, 33], [206, 37.6], [181, 37.6], [175.5, 35.4], [172.6, 30], [171.6, 14], [169, 12], [169, 0], [206, 0]], N))), U([0, 90, 180, 270].map(q => exX(rect(-9, 20, 9, 25).rotate(q + 20), 168, 173))), U([40, 220].map(q => cylX(160, 190, 3.05, 28 * cos(q * RAD), 28 * sin(q * RAD), 14)))), 'castAl'));
    const body = U(cap, put(fin(U(latheX([[206, 36.6], [206.6, 37.2], [275.6, 37.2], [276.2, 36.6]], N)), 'blackPaint')), [-125, 125].map(q => fin(cut(L.latheX([[0, 5.6], [1.2, 5.6], [1.6, 5]], 28), L.box(.7, -7, -.8, 3, 7, .8)), 'blackPaint').rotate([0, 0, 90]).translate([0, 36.4, 0]).rotate([q + 90, 0, 0]).translate([236, Y, Z]))); // two slotted round pole screws: seller drawing
    const sol = fin(latheX([[214, 20.4], [215, 21.8], [217, 21.8], [217, 22.6], [272, 22.6], [273.9, 21.8]], 56), 'zinc').translate([0, sy, sz]), solCap = fin(latheX([[204, 17.6], [205, 19], [214, 20.6]], 48), 'plastic').translate([0, sy, sz]);
    const term = (y, z) => U(fin(cylX(191, 205, 3.9, y, z, 16), 'copper'), fin(exX(L.hexCs(12), 198, 204, .5).translate([0, y, z]), 'copper')), spade = fin(box(196, sy - 13, sz - 3, 205, sy - 12, sz + 3), 'brass');
    const strap = fin(sweep(bend([[196, sy - 9, sz + 6], [196, Y + 44, Z + 6], [204, Y + 39.6, Z + 4]], 6), 2.6, { n: 10 }), 'copper');
    // eight-tooth pinion, module 2.54, parked just ahead of the ring gear
    const pin = circ(12.7, 0, 0, 48).subtract(u2(Array.from({ length: 8 }, (_, k) => poly([[-4.3, 13.4], [-3.6, 11], [-1.9, 7.3], [1.9, 7.3], [3.6, 11], [4.3, 13.4]]).rotate(k * 45 + 11))));
    const drive = put(U(fin(exX(pin, 315, 331.4, .8), 'forged'), fin(latheX([[288, 21], [289, 23.4], [304, 23.4], [306, 18], [313, 16], [315, 11]], 48), 'steel'), fin(latheX([[276.2, 7], [313, 7], [315, 5.8], [353.4, 5.8], [354.2, 4.3], [366, 4.3], [366.5, 3.8]], 32), 'ground')));
    const tb = U(L.stud(6, 34, 'zinc').translate([0, -20, 0]), nut({ d: 6, af: 10, finish: 'zinc' })) /* through bolts end as studs with nuts on the cap: seller photo and fig. 05U0GX-058 */, lever = fin(latheX([[273.9, 6], [283.6, 6]], 24), 'steel').translate([0, sy, sz]);
    add('starter_motor', [nose, body, U(sol, solCap, term(sy + 9, sz - 6), term(sy - 9, sz + 6), strap, spade), lever, drive, ...[40, 220].map(q => ({ geo: tb, at: at([166, Y + 28 * cos(q * RAD), Z + 28 * sin(q * RAD)], [-1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'through' } })),
      // 99796-1055 in the lower ear with nut 99940-1000; the gearbox flange that belongs between plate and nut is not modelled
      { geo: bolt({ d: 10, L: 55, af: 14, flange: 21, finish: 'zinc' }), at: at([306.6, ...ears[1]], [-1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'through' } }, { geo: nut({ d: 10, af: 14, flange: 21, finish: 'zinc' }), at: at([318.5, ...ears[1]], [1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'nut' } },
      // G-24 bolt (2) of the upper ear comes from the gearbox side; its length without the gearbox flange is inferred
      { geo: bolt({ d: 10, L: 25, af: 14, flange: 17.4, finish: 'zinc' }) /* the third, tapped hole near the block stays empty here: the figure draws no bolt for it */, at: at([318.5, ...ears[0]], [1, 0, 0], [0, 1, 0]), mot: { t: 'spin', y: Y, z: Z, k: 0, c: 'nut' } }]);
    // two stays after catalogue 1800 (18-401C twice): a plate with a round cut-out under the starter's through bolts, joined by
    // an M8 bolt to a strap whose folded foot sits on the block boss. Outlines are inferred.
    const tb2 = [40, 220].map(q => [Y + 28 * cos(q * RAD), Z + 28 * sin(q * RAD)]), PJ = [50, -93.5], Ap = roundCs(u2(h2(circ(9, tb2[1][1], tb2[1][0]), circ(8, Z + 11.7, Y - 15)), h2(circ(8, Z + 11.7, Y - 15), circ(11, PJ[1], PJ[0])), h2(circ(11, PJ[1], PJ[0]), circ(9, tb2[0][1], tb2[0][0]))), 3).subtract(u2(tb2.map(([y, z]) => circ(3.3, z, y)), circ(4.3, PJ[1], PJ[0])));
    const pa = U(exX(Ap, 166, 169, .5), exX(Ap.subtract(Ap.offset(-2.4, 'Round', 2, 24)).intersect(rect(Z - 10, Y - 31, Z + 28, Y - 9)), 163, 167, .4));
    const Bp = roundCs(u2(circ(11, PJ[1], PJ[0]), rect(-103, 46.5, -92, 58)), 2).subtract(circ(4.3, PJ[1], PJ[0])), way = [[163, 52, 6], [148, 56.5, 5], [134, 52, 5], [123.5, 38, 5], [121, 18, 10.5]]; // the strap threads between the oil filter and the right mount, so either can come off without the other
    const pbk = cut(U(exX(Bp, 163, 166, .5), exZ(roundCs(u2(way.slice(1).map((q, i) => h2(circ(way[i][2], way[i][0], way[i][1]), circ(q[2], q[0], q[1])))), 1.5).intersect(rect(100, 0, 166, 80)), -103, -100, .5), exX(L.hexCs(13).translate(PJ[1], PJ[0]), 156.5, 163.2, .4)), cylZ(-110, -90, 5.3, 121, 18, 20), cylX(150, 180, 4.05, ...PJ, 20));
    add('starter_brackets', [fin(pa, 'blackPaint'), fin(pbk, 'blackPaint'), { geo: bolt({ d: 8, L: 16, af: 12, flange: 17.5, finish: 'zinc' }) /* 90796-0816 */, at: at([169, ...PJ], [1, 0, 0], [0, 1, 0]) }, { geo: bolt({ d: 10, L: 20, af: 14, flange: 21, finish: 'zinc' }) /* 99794-1020 */, at: at([121, 18, -103], [0, 0, -1]), mot: { t: 'spin', y: 18, z: -103, k: 0, c: 'block' } }]); }

  // ---------------- water pipes ----------------
  { // after B-83 fig. 254 and B-34: from the pump flange the elbow runs rearward along the block, hose end facing out. Sizes +/-15 mm, INFERRED
    // flange frame of the pump's inlet (front.mjs): centre, outward normal tilted down, long axis; bolts 67.5 apart
    const Fc = [-55.4, 109, 78], fn = [0, -.3987, .9171], ft = [0, .9171, .3987], FM = [1, 0, 0, 0, 0, ft[1], ft[2], 0, 0, fn[1], fn[2], 0, ...Fc, 1], onF = m => m.transform(FM), IB = [[-4.7, 33.42], [4.7, -33.42]], F = (x, v, w) => [Fc[0] + x, Fc[1] + ft[1] * v + fn[1] * w, Fc[2] + ft[2] * v + fn[2] * w];
    const n1 = [55, 90, 142], e = nrm([0, -.12, 1]), SO = [-12, 125, 109], TR = 15.5, path = [F(0, 0, 4), F(3, 0, 20), [-26, 98, 110], [14, 93, 111], [54, 92, 112], n1];
    const io = roundCs(u2(IB.map(([x, y]) => circ(9.1, x, y, 40)), h2(circ(9.1, ...IB[0], 40), poly([[-27, 12], [-27, -12], [27, -12], [27, 12]])), h2(circ(9.1, ...IB[1], 40), poly([[-27, 12], [-27, -12], [27, -12], [27, 12]]))), 3), mouth = poly([[-20.5, -12.5], [-11, -22], [11, -22], [20.5, -12.5], [20.5, 12.5], [11, 22], [-11, 22], [-20.5, 12.5]]); // gasket 85 x 54 with a 44 x 41 opening, corners cut at 45 degrees
    const f = S.U(6, S.path([F(0, 0, 9), F(2, 0, 20), ...path.slice(2, 5), [55, 91, 126]], [21, 17.5, TR, TR, TR, TR], 6), S.cap(F(6, 4, 21), [SO[0] - 14, SO[1], SO[2]], 13, 12), S.cyl([-30, SO[1], SO[2]], [SO[0] - 1, SO[1], SO[2]], 12.6, 1), S.cap(F(-8, 8, 19), F(-26, 8, 24), 11, 7.4));
    let g = trim(cast(f, [-108, 60, 70, 82, 158, 152], 2.8, 'castAl', .09), n1.map((v, i) => v - e[i] * 13), e);
    g = U(cut(g, fin(onF(exZ(rect(-120, -90, 140, 90), -40, 6.4)), 'castAl')), fin(onF(exZ(io, .8, 9, [0, .8])), 'castAl'), hoseEnd(n1, e, TR, 14), fin(cylX(SO[0] - 9, SO[0], 13.4, SO[1], SO[2], 44), 'castAl'));
    const L0 = F(-22, 8, 22.6), Lp = bend([L0, [-97, 107, 109], [-118, 106, 118], [-118, 130, 118]], [9, 8], 6); // upright pipe for the bypass hose from the thermostat case, pressed into the front of the elbow
    g = cut(g, fin(U(sweep(bend([F(0, 0, 14), ...path.slice(1, 5), n1.map((v, i) => v + e[i] * 4)], 24), 12.2, { n: 28 }), onF(L.Manifold.hull([exZ(mouth, .5, 1), cylZ(15, 16, 12.2, 0, 0, 28)])), cylX(-37, SO[0] + 5, 9.8, SO[1], SO[2], 40), sweep([[-31, SO[1], SO[2]], [-29, 112, 109], [-24, 98, 110]], 8, { n: 20 }), sweep([F(0, 0, 18), L0, Lp[1]], 4.2, { n: 18 }), IB.map(([x, y]) => onF(U(cylZ(-1, 30, 4.3, x, y, 16), cylZ(9, 62, 10, x, y, 28))))), 'machAl'), sweep(Lp, 5.6, { n: 18 }));
    const gk = fin(onF(exZ(io.subtract(u2(mouth, IB.map(([x, y]) => circ(4.4, x, y)))), 0, .8)), 'gasket');
    const fb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825 */; add('water_inlet_pipe', [U(g, fin(tube(Lp, 5.6, 4.2, { n: 18 }), 'steel')), gk, ...IB.map(([x, y]) => ({ geo: fb, at: at(F(x, y, 9), fn), mot: { t: 'spin', y: 109, z: 78, k: 0, c: 'flange' } }))]);
    // bypass pipe: O-ring into the elbow, up beside the block, gentle fall to the rear, one stay just below the head (fig. 254)
    const run = bend([[SO[0] - 24, SO[1], SO[2]], [2, SO[1], SO[2]], [34, 126, 106], [66, 185, 97], [226, 171, 96], [250, 166, 94], [275, 148, 91]], [60, 22, 30, 50, 24], 8), OX = SO[0] - 8; const ring = m => m.translate([0, SO[1], SO[2]]), pipe = U(fin(tube(run, 8.75, 7.45, { n: 24 }), 'zinc'), ...[OX - 3.4, OX + 1.6].map(x => ring(fin(ringX([[x, 8.35], [x, 9.47], [x + 1.6, 9.47], [x + 1.6, 8.35]], 40), 'zinc')))); // outside 17.5: 11/16 in measured by an owner
    const BY = [230, 193], py = 171, tab = fin(cut(U(exX(ring2(11, 5.4, 96, py), 224, 236, .3), exZ(u2(circ(10.5, ...BY), roundCs(rect(224, 174, 236, 193), 1)), 93, 95.8, .4), exZ(rect(224, 176, 236, 183), 93.2, 100)), sweep(run, 8.75, { n: 24 }), cylZ(80, 104, 5.3, ...BY, 20), fin(box(200, 181.8, 95.8, 260, 215, 110), 'zinc')), 'zinc');
    add('water_bypass_pipe', [pipe, tab, ring(fin(L.toX(L.Manifold.revolve(circ(.95, 8.87, 0, 12), 40)).translate([OX, 0, 0]).subtract(cylX(OX - 3, OX + 3, 8.75, 0, 0, 40)), 'rubber')), { geo: bolt({ d: 10, L: 18, af: 14, flange: 21, finish: 'zinc' }), at: at([...BY, 95.8], [0, 0, 1]) }]); }
  { // rear outlet after B-79 fig. 241 and photo rh/2: round pot near the centreline, neck sideways to the exhaust side, sensor upright on top.
    // Same bolt pattern and gasket (B621-15-173) as the thermostat cover, here turned onto the diagonal
    const F0 = 345, X = F0 + 1, Y = 247, BP = [[274.8, 18.3], [219.2, -18.3]] /* stud, bolt: which is which is inferred */, SX = X + 17, SZ = -7, n1 = [X + 21, 242, 60], e = nrm([3, -5, 40]);
    const f = S.U(6, S.cyl([X - 7, Y, 0], [X + 6, Y, 0], 25.6, 1.2), ...BP.map(([y, z]) => S.cyl([X - 7, y, z], [X + 6, y, z], 7.2, 1.2)), S.cap([X + 2, Y, 0], [X + 17, Y, 0], 22, 16.5), S.path([[X + 16, Y, 0], [X + 19, Y - 1.5, 20], n1.map((v, i) => v - e[i] * 6)], [16, 14.2, 13], 5), S.cyl([SX, 252, SZ], [SX, 281, SZ], 11, 1));
    const ro = roundCs(u2(circ(29.3, 0, Y, 72), BP.map(([y, z]) => h2(circ(15, z * .6, Y + (y - Y) * .6), circ(9.4, z, y)))), 3);
    let g = trim(trim(trim(cast(f, [337, 200, -40, 388, 290, 72], 2.8, 'castAl', .09), [X, Y, 0], [-1, 0, 0]), n1.map((v, i) => v - e[i] * 19), e), [SX, 277, SZ], [0, 1, 0]);
    g = U(cut(g, fin(exX(rect(-60, 150, 100, 330).subtract(ro).subtract(circ(11.4, SZ, 262)), X - 1, X + 6.8), 'castAl')), fin(exX(ro, X, X + 6.8, [0, .6]), 'castAl'), hoseEnd(n1, e, 13, 20), fin(cylX(X + 5, X + 11.6, 9.4, ...BP[1], 36), 'castAl'));
    g = cut(g, fin(U(latheX([[X - 2, 22.6], [X + 2, 21.4], [X + 16, 13], [X + 22, 9]], 48).translate([0, Y, 0]), sweep([[X + 15, Y, 0], [X + 19, Y - 1.5, 20], n1, n1.map((v, i) => v + e[i] * 4)], 10.6, { n: 24 }), cylY(248, 284, 6.05, SX, SZ, 32), BP.map(([y, z], i) => U(cylX(F0 - 10, X + 14, 4.2, y, z, 18), cylX(X + (i ? 11.6 : 6.8), X + 60, 10, y, z, 28)))), 'machAl'));
    const gk = fin(exX(ro.subtract(u2(circ(24.8, 0, Y, 56), BP.map(([y, z]) => circ(4.4, z, y)))), F0, X), 'gasket');
    const b = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825 */; // stud 99851-0822A (22 taken as the length standing out of the head) and nut 99940-0801
    add('rear_water_outlet_cover', [g, gk, { geo: b, at: at([X + 11.6, ...BP[1]], [1, 0, 0], [0, 1, 0]) }, { geo: L.stud(8, 32), at: at([F0 - 10, ...BP[0]], [1, 0, 0], [0, 1, 0]) }, { geo: nut({ d: 8, af: 12, flange: 17.5, finish: 'zinc' }), at: at([X + 6.8, ...BP[0]], [1, 0, 0], [0, 1, 0]) }]);
    // M12 x 1.5, 19 hex, plain probe rod, green two-pin plug (Facet 7.3211 photo)
    const sen = U(fin(U(latheY([[-26, 2.4], [-25.4, 3], [-9, 3]], 24), exY(L.hexCs(19), 1.2, 11, .6), latheY([[0, 9.2], [1.2, 9.2]], 32), latheY([[11, 8.6], [12, 8.6]], 28)), 'brass'), L.stud(12, 10, 'brass').transform(L.rotX(PI)), fin(cut(U(latheY([[12, 8.4], [15, 8.4]], 28), exY(roundCs(rect(-9.6, -6.6, 9.6, 6.6), 2.2), 14, 31, .6), box(-3, 19, 6, 3, 24, 8.6), box(-3, 19, -8.6, 3, 24, -6)), exY(roundCs(rect(-8, -5, 8, 5), 1.4), 20, 34)), 'greenPrint'), fin(U(box(-4, 18, -.4, -2.2, 29, .4), box(2.2, 18, -.4, 4, 29, .4)), 'brass'));
    add('coolant_temp_sensor', { geo: sen, at: tr(SX, 277, SZ) }); }

  // ---------------- lifting eyes ----------------
  { // flat straps on the square bosses under the cam cover flange (photo rh/3); eye height and outline are inferred
    const hang = (z0, z1, xb, r0, xt, y1) => exZ(roundCs(u2(h2(circ(r0, xb, 326, 40), circ(r0, xb, 340, 40)), h2(circ(r0, xb, 342, 40), circ(16.5, xt, y1, 48)), h2(circ(16.5, xt, y1, 48), circ(16.5, xt, 398, 48))), 3).subtract(u2(circ(5.3, xb, 326), L.slot(xt, y1 + 4, xt, 397, 8.2))), z0, z1, .5);
    const b = bolt({ d: 10, L: 25, af: 14, flange: 21, finish: 'zinc' }) /* 99794-1025 */;
    add('engine_hanger_front', [fin(hang(124, 129, -40, 13, -38, 362), 'zinc'), { geo: b, at: at([-40, 326, 129], [0, 0, 1]) }]);
    add('engine_hanger_rear', [fin(hang(-127, -122, 317, 10.4, 320, 363), 'zinc'), fin(exZ(h2(circ(10.4, 317, 326), circ(6.2, 317, 304)).subtract(u2(circ(5.3, 317, 326), circ(3.2, 317, 304))), -128.5, -127, .3), 'zinc') /* second small bracket, seen on a used head; shape inferred */, { geo: b, at: at([317, 326, -128.5], [0, 0, -1]) }]); }

  // ---------------- engine mounts ----------------
  { // After the parts catalogue (3900-1) and B-34/B-37: a flat three-bolt plate with a notched top edge, a hollow arm growing
    // out of it to a slanted seat, and a rubber mount with a stud each end.
    // Built for the exhaust side with z = distance from the block pad; the intake side is mirrored.
    // Figs 05U0BX-244 and -252: two bolts in a column at the front, one low at the rear, block beside the sump, stud out and down
    const T0 = 5, W = 4.5, HX = 35, HZ = 26, tilt = 42 * RAD, n = [0, -sin(tilt), cos(tilt)];
    const mount = (z0, s) => { const holes = [[146, 36], [146, 3], [236, 3]], c = [186, -31, 31]; // seat centre
      const out = roundCs(poly([[133, -9.5], [249, -9.5], [249, 13], [240, 16], [172, 21.5], [160, 42], [155, 49], [133, 49]]), 6);
      const seat = frameY(c, n, [1, 0, 0]), slab = (r, w, h) => exZ(roundCs(rect(...r), 6), w, w + h), pad = (hx, hz, y0, y1, r = 6) => exY(roundCs(rect(-hx, -hz, hx, hz), r), y0, y1).transform(seat);
      const base = [163, -7, 219, 20], grow = k => [base[0] - k, base[1] - k * .6, base[2] + k * .6, base[3] + k * .6];
      const arm = L.Manifold.hull([slab(base, T0 - 1, .5), pad(HX, HZ, -5, 0)]), toe = L.Manifold.hull([slab(grow(2.2), T0 - .5, .5), slab(base, T0 + 3.5, .5)]);
      const inner = L.Manifold.hull([slab([base[0] + W, base[1] + W, base[2] - W, base[3] - W], -2, .5), pad(HX - W, HZ - W, -6, -5, 3)]);
      // stiffening web across the hollow, as in the B-37 view
      const web = U([172, 207.5].map(x => L.Manifold.hull([box(x, -30, 1, x + 3.5, 18, 2), box(x, -44, 12, x + 3.5, -14, 40)]))).intersect(arm);
      let g = U(exZ(out, 0, T0, [.3, .9]), arm, toe); g = U(cut(g, inner), web); g = cut(g, exZ(rect(130, -12, 252, -2.5).subtract(u2(holes.map(([x, y]) => circ(12.2, x, y, 40)))), -1, 1.3) /* clear of the pan rail between the pads */, U(holes.map(([x, y]) => U(cylZ(-1, 20, 5.4, x, y, 24), cylZ(T0, T0 + 60, 12.4, x, y, 32)))), cylY(-12, 2, 5.4, 0, 0, 24).transform(seat));
      // NA01-39-040 in three photos (mr1 to mr3): a flat steel plate with a stud, a waisted block, and a shallow rubber cup whose thick ends rise like horns
      // beside the block towards the plate; a second stud stands in line with the first. Sizes scaled on an M10 stud. Which end sits on the bracket is inferred.
      const H = 49, prof = (y0, y1, a, m, b) => { const P = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n, w = a + (b - a) * t - (((a + b) / 2) - m) * 4 * t * (1 - t); P.push([w, y0 + (y1 - y0) * t]); } return poly([...P, ...P.map(([x, y]) => [-x, y]).reverse()]); };
      const horn = roundCs(poly([[-54, 11], [-37, 11], [-37, 36], [-34, 41.4], [34, 41.4], [37, 36], [37, 11], [54, 11], [54, 40], [46, H - .8], [-46, H - .8], [-54, 40]]), 3.2), wall = u2([-1, 1].map(q => L.slot(q * 50.5, 11, q * 50.5, 36, 3))); void wall;
      const block = U(exZ(prof(2.6, 42, 37, 29.5, 34), -21, 21, 1.4), exZ(horn, -24, 24, 2.6), [-1, 1].map(q => exZ(roundCs(poly([[-40, 38.4], [40, 38.4], [40, 44], [-40, 44]]), 1.5), q > 0 ? 20.4 : -24, q > 0 ? 24 : -20.4, .8)), [-1, 1].map(q => exZ(L.slot(-6, 32, 6, 32, 2.6), q > 0 ? 20 : -22.2, q > 0 ? 22.2 : -20, .7)), [-1, 1].map(q => exY(roundCs(rect(q * 38.6 - 2.8, -3.6, q * 38.6 + 2.8, 3.6), 1), -5.4, 3.4, .6)));
      const plateR = cut(exY(roundCs(rect(-44, -24, 44, 24), .8), 0, 3, .3), exY(u2([-1, 1].map(q => rect(q * 38.6 - 2.8, -3.6, q * 38.6 + 2.8, 3.6))), -1, 4)), foot = exY(roundCs(rect(-45, -20, 45, 20), 3), H - 1.4, H, [0, .3]);
      const rubber = fin(block, 'rubber'), st = (y0, y1) => L.stud(10, y1 - y0, 'blackPaint').translate([0, y0, 0]), rb = U(cut(rubber, foot), fin(U(plateR, foot), 'steel')), studs = [st(3, 27.6).transform(L.rotX(PI)).translate([0, 3, 0]), st(H, H + 18)];
      const nt = nut({ d: 10, af: 14, finish: 'zinc' }) /* 8871-34-222, thread size not found */, ws = L.washerY(18.4, 10.4, 2.4, 'zinc') /* 99951-1030 */;
      let G = fin(g, 'blackPaint'), R = [U(rb, studs).transform(seat), U(T(ws, 0, H, 0), T(nt, 0, H + 2.4, 0)).transform(seat), U(ws, T(nt, 0, 2.4, 0)).transform(L.rotX(PI)).translate([0, -5, 0]).transform(seat)];
      if (s < 0) { G = G.mirror([0, 0, 1]); R = R.map(m => m.mirror([0, 0, 1])); }
      const sh = tr(0, 0, z0); return { g: { geo: G, at: sh }, r: R.map(geo => ({ geo, at: sh })), b: holes.map(([x, y]) => at([x, y, z0 + s * T0], [0, 0, s])) }; };
    const b15 = bolt({ d: 10, L: 15, af: 14, flange: 21, finish: 'zinc' }) /* 99784-1015 */, b25 = bolt({ d: 10, L: 25, af: 14, flange: 21, finish: 'zinc' }) /* 99784-1025, right side only; in the deepest hole, 21.5 mm */;
    const l = mount(115, 1), r = mount(-111, -1); // pads just outside the pan rail, as in bottom.mjs
    add('engine_mount_bracket_left', [l.g, ...l.b.map(m => ({ geo: b15, at: m }))]); add('engine_mount_bracket_right', [r.g, ...r.b.map((m, i) => ({ geo: i === 0 ? b25 : b15, at: m }))]); add('engine_mount_rubbers', [...l.r, ...r.r]); }

  // ---------------- dipstick ----------------
  { // B-79 fig. 239: the tube pushes into a boss on the oil pan with an O-ring. Hole, tube end and blade share one straight line
    const B = [250, -51, 114], d = nrm([6, 60, 32]), q = t => B.map((v, i) => v + d[i] * t), run = bend([q(-12.5), q(24), [266, 50, 122], [292.5, 166, 103], [302.5, 210, 107], [304.6, 280, 126], [303, 378, 136.6]], [30, 60, 60, 60, 90], 7), up = nrm([-1.6, 98, 10.6]), fe = frameY([303, 378, 136.6], up), t = fin(tube(run, 4.5, 3.4, { n: 14 }), 'blackPaint'), fr = frameY(B, d);
    const foot = fin(L.Manifold.revolve(circ(.95, 5.3, 0, 12), 32).rotate([-90, 0, 0]).translate([0, -8, 0]).subtract(cylY(-12, -4, 4.5, 0, 0, 32)).transform(fr), 'rubber'), bead = fin(U(ringY([[-6.4, 4], [-6.4, 5.7], [-5.6, 5.7], [-5.6, 4]], 28), ringY([[.05, 4], [.05, 7], [1.4, 7], [2.2, 4]], 28)).transform(fr), 'blackPaint'), bell = fin(ringY([[-6, 4.4], [-6, 5.6], [1, 6], [1, 4.4]], 28).transform(fe), 'blackPaint');
    // stay at the rear edge of the block; the stud under nut 99940-0600 is inferred
    const TB = [306, 170], tab = fin(cut(U(exZ(u2(circ(7.4, ...TB), rect(289, 164, 306, 176)), 88, 90, .3), exX(roundCs(rect(-107, 163, -88, 177), 1), 289, 291.2).mirror([0, 0, 1])), cylZ(80, 100, 3.3, ...TB, 14), sweep(run, 4.5, { n: 14 })), 'blackPaint'); add('dipstick_tube', [U(t, bell, bead), foot, tab, { geo: L.stud(6, 22), at: at([...TB, 76], [0, 0, 1]), mot: { t: 'spin', y: TB[1], z: 88, k: 0, c: 'stay' } }, { geo: nut({ d: 6, af: 10, flange: 14, finish: 'zinc' }) /* 99940-0600 */, at: at([...TB, 90], [0, 0, 1]), mot: { t: 'spin', y: TB[1], z: 88, k: 0, c: 'stay' } }]);
    const bl = fin(sweep([q(-78), ...run.slice(1), [303, 378, 136.6].map((v, i) => v + up[i] * 14)], 1, { section: [[-2.4, -.45], [2.4, -.45], [2.4, .45], [-2.4, .45]], up: [0, 0, 1] }), 'steel');
    const loop = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; loop.push([11 * sin(a), 47 + 17 * cos(a) - 3 * abs(sin(a)), 0]); } const hd = fin(U(sweep(loop, 3.3, { closed: true, n: 12 }), latheY([[1, 6.6], [1.6, 7.4], [6, 7.4], [8, 5.4], [27, 4.4], [33, 5.4]], 28)).transform(fe), 'yellow'); add('dipstick', U(bl, hd)); }
}
