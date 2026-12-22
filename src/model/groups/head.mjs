// Cylinder head and the parts that belong to it. Sculpted in engine coordinates; X rearward, Y up, Z exhaust side.
import { sculpt } from './cover.mjs';
const { abs, max, min, sqrt, sin, cos } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // Math.hypot is slow
const CAS_X = 338;                                // rear face of the cam angle sensor housing (its upper half is cas_housing_cap)

export default function ({ D, V, L, add, CAP_X, HEAD_BOLTS, VALVES, valvePt, valveUp, MAIN_X }) {
  const { S, cut, fin } = L, U = (...a) => L.U(a.flat(9)), d = (id, k) => D.d(id, k), raw = (id, k) => D.raw(id, k);
  const M = (...a) => fin(U(...a), 'machAl'), cast = (...a) => fin(U(...a), 'castAl');
  const C = D.cylX, HY = D.headY, FY = D.flangeY, CY = D.camY, CZ = D.camZ, VX = D.valveX, ct = cos(D.tilt), st = sin(D.tilt), SEAT = 272;
  const RI = D.valveIn / 2, RE = D.valveEx / 2, SF = V.bottom - 1;               // SF = roof plane, flush with the seat rings
  const PIY = HY + d('cylinder_head', 'intake_port_height_above_deck') + .4, PEY = HY + d('cylinder_head', 'exhaust_port_height_above_deck');
  const EXS = [[-28.75, 260.2], [85.25, 266.6], [171.25, 266.6], [285.25, 260.2], [128.25, 229], [-28.75, 214], [44.25, 214], [212.25, 214], [285.25, 214]], EXE = [[0, 266.6], [256.5, 266.6]];
  const INT = [[-34.4, 282.8], [42.5, 282.8], [128.25, 282.8], [214, 282.8], [290.9, 282.8]], INB = [[8.9, 214.5], [89.9, 214.5], [166.6, 214.5], [247.6, 214.5]];
  const BI = raw('cam_cover', 'intake_side_bolts_x'), BE = raw('cam_cover', 'exhaust_side_bolts_x'), BV = raw('cam_cover', 'valley_bolts_x'), BZ = d('cam_cover', 'side_bolt_z');
  const ss = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, sM = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
  const rnd = (a, b, r) => { a += r; b += r; const A = max(a, 0), B = max(b, 0); return sqrt(A * A + B * B) + min(max(a, b), 0) - r; };
  const near = (f, x0, y0, z0, x1, y1, z1, m = 10) => (x, y, z) => { const a = max(x0 - x, x - x1, 0), b = max(y0 - y, y - y1, 0), c = max(z0 - z, z - z1, 0); if (a > m || b > m || c > m) return max(a, b, c); return f(x, y, z); };
  const cyl = (a, b, r, e = 2.4) => near(S.cyl(a, b, r, e), min(a[0], b[0]) - r, min(a[1], b[1]) - r, min(a[2], b[2]) - r, max(a[0], b[0]) + r, max(a[1], b[1]) + r, max(a[2], b[2]) + r);
  const box = (x0, y0, z0, x1, y1, z1, r = 2) => near(S.box(x0, y0, z0, x1, y1, z1, r), x0, y0, z0, x1, y1, z1);
  const cap = (a, b, r0, r1 = r0) => { const r = max(r0, r1); return near(S.cap(a, b, r0, r1), min(a[0], b[0]) - r, min(a[1], b[1]) - r, min(a[2], b[2]) - r, max(a[0], b[0]) + r, max(a[1], b[1]) + r, max(a[2], b[2]) + r); };
  const c2 = (ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy || 1; return (x, y) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / q)); return hypot(x - ax - dx * t, y - ay - dy * t) - r; }; };
  const u2 = (k, fs) => (x, y) => { let v = 1e3; for (const f of fs) v = sm(v, f(x, y), k); return v; };
  const nearest = x => C[max(0, min(3, Math.round(x / D.pitch)))];

  // ---- outer casting: narrow lower block, port shelves, flared cam box with a flat rim ----
  const rimW = x => 112 + 6.5 * ss((-2 - x) / 58);
  const wEx = y => 75.5 + 10.5 * ss((y - 220) / 12) + 20 * ss((y - 286) / 20), wIn = y => 76 + 12 * ss((y - 220) / 12) + 18 * ss((y - 290) / 20);
  const x0f = y => -62 - 14 * ss((y - 208) / 24);
  const shellO = (x, y, z) => { const az = abs(z), w = z > 0 ? wEx(y) : wIn(y); const a = (az - w) * .85, b = max(x0f(y) - x, x - 313); let f = rnd(a, b, 7);
    if (y > 318) { const g = rnd(rnd(az - rimW(x), abs(x - 118.5) - 201, 7), 333.5 - y, 2.4); f = sm(f, g, 5); } return max(f, y - 345); };
  const at2 = p => c2(p[0], p[1], p[0], p[1], 9.8);
  const flE = u2(5, [...C.map(c => c2(c - 11, 237, c + 11, 237, 18.5)), c2(-24, 229, 281, 229, 7), ...EXS.map(at2), ...EXE.map(([x, y]) => c2(x, y, x, y - 14, 9.8)), c2(85.25, 266.6, 85.25, 250, 9.8), c2(171.25, 266.6, 171.25, 250, 9.8), c2(-28.75, 260.2, -14, 246, 7), c2(285.25, 260.2, 270, 246, 7), c2(-28.75, 214, -16, 228, 7.5), c2(285.25, 214, 272, 228, 7.5)]);
  const flI = u2(6, [...C.map(c => c2(c - 10, 249, c + 10, 249, 19.5)), ...C.map(c => c2(c - 9, 268, c - 17, 296, 9)), ...C.map(c => c2(c + 9, 268, c + 17, 296, 9)), ...INT.map(([x, y]) => c2(x, y, x, y, 10.5)), ...INB.map(([x, y]) => c2(x, y, x, 240, 9.5)), c2(171, 236, 256.5, 236, 13), c2(0, 249, 85.5, 249, 10), ...C.map(c => c2(c, 262, c, 296, 17))]);
  const flanges = (x, y, z) => { if (y > 310 || abs(z) < 68) return 12; return z > 0 ? rnd(flE(x, y), abs(z - 88) - 12, 2.4) : rnd(rnd(flI(x, y), abs(z + 90) - 12, 2.4), y - 294.5, 2.4); };
  const bossY = (x, z, r, y0, y1) => cyl([x, y0, z], [x, y1, z], r);
  const ears = [...[...BI.map(x => [x, -1]), ...BE.map(x => [x, 1])].flatMap(([x, s]) => [cyl([x, s < 0 ? 321.5 : 315, s * BZ], [x, 347, s * BZ], x === 283 ? 8.1 : 8.7), s > 0 ? cap([x, 326, s * 108], [x, 306, s * 99], 7, 4) : cap([x, 336, -107], [x, 324, -101], 6, 3)])];
  const side = [...[42, 128.5, 215].map(x => box(x - 2.8, 288, 80, x + 2.8, 338, 108.5, 1.5)), ...C.flatMap(c => [102, -102].map(z => cap([c, 322, z], [c, 316, z * 1.034], 6, 3))),
    box(41, 310, 90, 63, 334, 114, 2), cap([52, 312, 104], [52, 296, 92], 5, 4), box(-74, 312, -114, -54, 334, -90, 2), cyl([-62, 298, -80], [-62, 298, -108], 10), cyl([-55, 296, 70], [-55, 296, 101], 13), cyl([313, 297, -76], [313, 297, -101], 12.5), cyl([303, 276, 80], [303, 276, 95], 10)];
  const PLB = [[291, 52], [291, -52], [240, 62], [240, -62]];                     // timing seal plate bolts, [y, z]
  const frontF = [...[-1, 1].map(s => cyl([-81.6, CY, s * CZ], [-50, CY, s * CZ], 29.5)), near((x, y, z) => rnd((hypot(z / 1.75, y - 258) - 26) * .9, -82.6 - x, 2.4), -83, 228, -50, -60, 288, 50), ...PLB.map(([y, z], i) => cyl([-81.6, y, z], [-60, y, z], i < 2 ? 12 : 8.5)), box(-81.6, 332, -112, -70, 346, 112, 1.2)];
  const OZ = 38, OY = 250;
  const rearF = [near((x, y, z) => { const e = sm(hypot(y - OY, z - OZ) - 28.5, min(hypot(y - OY, z - OZ - 30), hypot(y - OY, z - OZ + 30)) - 9, 6); return rnd(e, x - 318.6, 2.4); }, 290, 212, -6, 318, 288, 82), box(300, 317, -12, 322, 338, 7, 2), cyl([299, 300, 64], [318.6, 300, 64], 11), cyl([298, CY, -CZ], [CAS_X + .6, CY, -CZ], 31), ...[-33, 33].map(q => cyl([329, 318, -CZ + q], [329, 347, -CZ + q], 9)), box(300, 317, -CZ - 40, CAS_X - .5, 334, -CZ + 40, 3), cyl([300, 326, -30], [CAS_X + .6, 326, -30], 8.8), cyl([300, 300, 92], [317.6, 300, 92], 9.5), cyl([300, 298, -86], [317.6, 298, -86], 9.5)];
  const outerRaw = S.U(6, shellO, side, frontF, rearF, ears), outer = (x, y, z) => { const a = outerRaw(x, y, z); return y > 310 ? a : sm(a, flanges(x, y, z), 5); };

  // ---- open tray on top, with everything that stands in it ----
  const floorY = (x, az) => 265 + 27 * ss((az - 52) / 32) + 16 * ss((x - 292) / 14);
  const tray = (x, y, z) => { const az = abs(z); return rnd(rnd(az - min(101.8, (z > 0 ? wEx(y) : wIn(y)) - 5.5), abs(x - 119) - 190.5, 6), (floorY(x, az) - y) * .8, 6); };
  const inside = (x, y, z) => { const c = nearest(x), u = abs(x - c), az = abs(z), a = CY - y, b = CZ - az, s = a * ct + b * st, q = -a * st + b * ct, r = hypot(q, u - VX), rj = sm(r, hypot(q, u + VX), 4);
    let f = rnd(rj - 19.4, abs(s - 33.5) - 14.5, 3);                                                                                   // lifter bosses
    f = sm(f, rnd(r - 16, max(s - 100, V.seat - .8 - s), 2), 5);                                                                       // spring seat pads
    f = sm(f, max(rnd(u - 8.6, abs(az - 76) - 27, 3), y - 345), 7);                                                                     // cam saddles
    f = sm(f, max(hypot(u, z) - 17, y - 345), 7);                                                                                        // plug tubes
    const t = max(0, min(1, (az - 10) / 48)); return sm(f, hypot(u, az - 10 - 48 * t, (y - 327 + 17 * t) * .95) - 10.5, 9); };           // arms from tube to saddle
  const beds = [box(0, 262, -2.4, 256.5, 337, 2.4, 1.2), bossY(128, 0, 8.4, 262, 345), box(100, 326, -3.2, 156, 345, 3.2, 1.5), box(-80, 262, -7.2, -10, 345, 7.2, 1.5), box(266, 262, -7.2, 316, 345, 7.2, 1.5), ...HEAD_BOLTS.map(([x, z]) => bossY(x, z, 13, 250, SEAT + 1)),
    ...[-1, 1].map(s => box(-81.6, 300, s * CZ - 27.4, -53.8, 345, s * CZ + 27.4, 2)), cyl([-81, 258, 0], [-50, 258, 0], 23), cyl([286, OY, OZ], [316, OY, OZ], 27.5), cyl([299, CY, -CZ], [316, CY, -CZ], 28.5), cyl([295, 300, 64], [316, 300, 64], 10), ...PLB.slice(0, 2).map(([y, z]) => cyl([-77, y, z], [-55, y, z], 8))];
  const trayIn = S.U(5, inside, beds);

  // ---- ports: one passage from the face splits to two throats ----
  const vs = s => [CY - s * ct, CZ - s * st], pp = (pts, rs) => pts.slice(1).map((p, i) => S.cap(pts[i], p, rs[i], rs[i + 1]));
  const pIn = pp([[10, PIY, 104], [10.6, PIY + .4, 82], [14.5, PIY + 1.6, 58], [17.8, vs(109)[0] - 1.5, vs(109)[1] + 3.5], [VX, ...vs(122)], [VX, ...vs(143)]], [12, 12, 12.6, 13, 13, 13]);
  const pEx = pp([[11, PEY, 104], [11.4, PEY + .5, 80], [14.8, PEY + 4, 54], [17.6, vs(110)[0] - 2, vs(110)[1] + 3.5], [VX, ...vs(122)], [VX, ...vs(143)]], [11, 11, 11.2, 11.6, 11, 10.9]);
  const notch = S.cap([0, 264, 108], [0, 254, 74], 7, 6);
  const ports = (x, y, z) => { const c = nearest(x), u = abs(x - c), az = abs(z); if (y > 292 || az > 112) return 9; const P = z < 0 ? pIn : pEx; let a = 1e3, b = 1e3; for (const p of P) a = sm(a, p(u, y, az), 5); if (u < 24) { for (const p of P) b = sm(b, p(-u, y, az), 5); a = sm(a, b, 8); } if (az > 70) { const o = z < 0 ? [10, PIY, 12] : [11, PEY, 11]; a = sm(a, max(hypot(max(u - o[0], 0), y - o[1]) - o[2], 86 - az), 8); } return z < 0 ? sm(a, notch(u, y, az), 5) : a; };
  const roof = (y, az) => (y - vs(SF)[0]) * ct + (az - vs(SF)[1]) * st;           // distance above the pentroof plane
  // ---- water jacket: a slab of space minus walls round everything that must stay dry ----
  const jacket = (x, y, z) => { const az = abs(z); if (y > 290 || y < 200) return 9; const c = nearest(x), u = abs(x - c); let a = rnd(rnd(abs(x - 126) - 178, az - 66, 6), abs(y - 236) - 20.5, 5);
    const th = max(hypot(y - 258, z) - 15.6, x + 40, -80 - x), ou = max(hypot(y - OY, z - OZ) - 21.8, 296 - x, x - 330); a = min(sm(a, th, 5), ou); if (a > 9) return a;
    const s = (CY - y) * ct + (CZ - az) * st, q = -(CY - y) * st + (CZ - az) * ct; let k = min(ports(x, y, z) - 4.8, max(roof(y, az) - 9.8, hypot(u, z) - 45)); k = sm(k, hypot(u, z) - 15.5, 3); k = sm(k, max(hypot(q, u - VX) - 10, s - 125), 3); let bx = 99; for (const m of MAIN_X) bx = min(bx, abs(x - m)); k = sm(k, hypot(bx, az - 42.5) - 9.5, 3);
    if (x < 296 && x > -44) k = min(k, -outerRaw(x, y, z) - 6); return sM(a, -k, 3); };
  // outside, tray, ports and water jacket are meshed one by one, as separate sand cores would be: thin walls between them stay clean
  const trayC = (x, y, z) => { const t = tray(x, y, z); return t < 12 ? sM(t, -trayIn(x, y, z), 5) : t; };
  let head = cut(sculpt(L, outer, [-84.13, 204.31, -124.07, CAS_X + 2.3, 347.21, 123.83], 3.3, 'castAl', .2, 40, 3.4), sculpt(L, trayC, [-73.7, 255.3, -104.1, 312.3, 349.7, 103.9], 3.1, 'castAl', .2, 40, 3.4),
    sculpt(L, jacket, [-54.3, 212.9, -68.3, 332.1, 260.1, 68.1], 3.3, 'castAl', .24, 40, 3.4), sculpt(L, ports, [-31.3, 206.1, -112.3, 288.1, 292.9, 111.7], 3, 'castAl', .2, 40, 3.4));

  // ---- machining ----
  const at = (v, inl, s) => L.frameY(valvePt(v.c, v.side, inl, s), valveUp(inl)), va = (m, inl) => VALVES.map(v => m.transform(at(v, inl, V.bottom))), both = m => [va(m, true), va(m, false)], yL = s => V.bottom - s;
  const keep = U(CAP_X.slice(1).flatMap(x => [-1, 1].map(s => L.box(x - 9.3, 300, s * CZ - 28 + (s < 0 ? 2.2 : 0), x + 9.3, 420, s * CZ + 28 - (s > 0 ? 2.2 : 0)))), [-1, 1].map(s => L.box(-83, 300, s * CZ - 26.9, -53, 420, s * CZ + 26.9)), L.box(298, 300, -CZ - 26.9, 319.9, 420, -CZ + 26.9), L.box(319.9, 300, -130, 345, 420, -20));
  head = cut(head, M(L.box(-120, 180, -160, 360, HY, 160)), M(L.box(-120, CY, -160, 360, 420, 160)), M(L.box(-120, FY, -160, 360, 420, 160).subtract(keep)), M(L.box(-120, 190, 98, 360, 285, 160)), M(L.box(-120, 190, -160, 360, 300.4, -100)), M(L.box(-120, 180, -160, -81, 420, 160)), M(L.box(317, 180, -160, 360, 311, 160).subtract(L.box(310, 283, -160, 330, 312, -79))), M(L.box(317, 311, 14, 360, 420, 160)), M(L.box(317, 338.6, -26, 330, 420, 15)), M(L.box(CAS_X, 180, -160, 370, 420, 30)),
    M(L.exX(L.poly([[100, 281], [131, 281], [131, 334], [121, 327], [100, 312]]), -76, -15)), M(L.exX(L.poly([[-100, 290], [-100, 319.5], [-113, 330.5], [-113, 341], [-131, 341], [-131, 290]]), 288, 333)));
  // sloping end walls and flat squish sides trim the pentroof to the volume that gives 9.4:1
  const gable = L.exZ(L.poly([[-40, HY - 9], [40, HY - 9], [40, HY - .5], [0, HY + 39.5], [-40, HY - .5]]), -31, 31);
  const ra = vs(SF), chamber = cast(L.cylY(HY - 5, 232, 39.7, 0, 0, 96).intersect(L.exX(L.poly([[-60, 200], [60, 200], [60, ra[0] - (60 - ra[1]) * st / ct], [0, ra[0] + ra[1] * st / ct], [-60, ra[0] - (60 - ra[1]) * st / ct]]), -50, 50)).intersect(U(gable, [true, false].flatMap(i => [-1, 1].map(q => L.cylY(-14, 4, (i ? RI + 1.4 : RE + 1.95), 0, 0, 56).transform(at({ c: 0, side: q }, i, V.bottom)))))));
  const well = L.latheY([[215, 7.02], [241, 7.02], [241, 11], [258, 11], [263, 13.5], [FY - .6, 13.5], [FY + 1, 15]], 40);
  const lobes = C.flatMap(c => [-1, 1].flatMap(s => [-1, 1].map(t => L.cylX(c + t * VX - (t > 0 ? 9.1 : 7.9), c + t * VX + (t < 0 ? 9.1 : 7.9), 25.2, CY, s * CZ)))), gaps = [[-54.2, C[0] - 8.5], ...[0, 1, 2].map(i => [C[i] + 8.5, C[i + 1] - 8.5]), [C[3] + 8.5, 301]];
  head = cut(head, C.map(c => chamber.translate([c, 0, 0])), cast(lobes, gaps.flatMap(([a, b]) => [-1, 1].map(s => L.cylX(a, b, 17.5, CY, s * CZ, 32)))));
  head = cut(head, M(C.map(c => well.translate([c, 0, 0])), both(L.cylY(yL(49.5), yL(-16), 15.06, 0, 0, 56)), both(L.cylY(yL(V.seat), yL(46), 14, 0, 0, 40)), both(L.cylY(yL(103), yL(70), 5.5, 0, 0, 24)), va(L.cylY(-2, 7.5, RI + 1, 0, 0, 56), true), va(L.cylY(-2, 7.5, RE + 1.6, 0, 0, 56), false)),
    M([-1, 1].map(s => [L.cylX(-90, 266, 13.02, CY, s * CZ, 56), L.cylX(-90, -73, 24, CY, s * CZ, 72), L.cylX(-80, -72.2, 17.4, CY, s * CZ, 56)]), L.cylX(299.8, CAS_X + 5, 23.5, CY, -CZ, 96)),
    M(HEAD_BOLTS.map(([x, z]) => L.latheY([[200, 6], [SEAT, 6], [SEAT, 11.3], [350, 11.3]], 32).translate([x, 0, z]))));
  const mx = (y, z, x0, x1, r) => L.cylX(x0, x1, r, y, z, 20), mz = (x, y, z0, z1, r) => L.cylZ(z0, z1, r, x, y, 20), my = (x, z, y0, y1, r) => L.cylY(y0, y1, r, x, z, 20);
  const capB = CAP_X.flatMap((x, i) => [-1, 1].flatMap(s => [-1, 1].map(t => [i ? x : -64, s * CZ + t * 18.75])));
  head = cut(head, M(capB.map(([x, z]) => my(x, z, 323, CY + 5, 4.05)), [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ]), ...BV.map(x => [x, 0])].map(([x, z]) => my(x, z, 316, FY + 5, 3.05)), [[-60, 0], [306, 0]].map(([x, z]) => my(x, z, 329, FY + 5, 4.5)), [-33, 33].map(q => my(329, -CZ + q, 316, CY + 5, 4.05))),
    M([...EXS, ...EXE].map(([x, y]) => mz(x, y, y < 220 ? 80 : 76, 100, 5.05)), [...INT, ...INB].map(([x, y]) => mz(x, y, -102, y < 220 ? -82 : -80, 4.05)), mx(258, 28, -90, -66, 4.05), mx(258, -28, -90, -66, 4.05), L.cylX(-90, -70, 17, 258, 0), PLB.map(([y, z]) => mx(y, z, -90, -58, 3.05)), PLB.slice(0, 2).map(([y, z]) => L.cylX(-90, -75.2, 10.2, y, z, 40)), [-30, 30].map(q => mx(OY, OZ + q, 297, 320, 4.05)), mx(300, 64, 299, 320, 4.05), L.cylX(311, 320, 22, OY, OZ), mx(327.5, -2.5, 305, 330, 4.2), mx(326, -30, 316, CAS_X + 3, 4.2), mx(300, 92, 304, 320, 6), mx(298, -86, 304, 320, 6),
      mz(52, 322, 96, 116, 5.05), mz(-55, 296, 80, 116, 5.05), mz(313, 297, -116, -80, 5.05), mz(-64, 323, -116, -96, 5.05), mz(-62, 298, -110, -90, 6), mz(303, 276, 80, 100, 5)),
    cast(L.exZ(L.slot(201, 233, 227, 233, 4.2), -101, -72), L.cylZ(-101, -72, 6.2, 42.5, 249)));
  // deck water holes: the same outlines the block and the gasket use
  const tear = L.u2(C.flatMap(c => [1, -1].flatMap(s => [1, -1].map(t => L.h2(L.circ(4.8, c + 24.5 * t, 53.5 * s, 20), L.circ(2.7, c + 12 * t, 56 * s, 14)))))), small = L.u2(MAIN_X.slice(1, 4).flatMap(m => [1, -1].map(s => L.h2(L.circ(1.7, m - 3.2, 27 * s, 10), L.circ(1.7, m + 3.2, 27 * s, 10), L.circ(1.7, m, 18.5 * s, 10)))));
  const corner = L.u2([1, -1].flatMap(s => [L.h2(L.circ(5, -47, 56 * s, 20), L.circ(4, -35, 62 * s, 16)), L.h2(L.circ(5, 303, 56 * s, 20), L.circ(4, 291, 62 * s, 16))]), L.circ(3.2, 45, -62, 14), L.circ(3.2, 128, -62, 14), L.circ(2.6, 60, 62, 14), L.circ(2.6, 146, 62, 14));
  head = cut(head, cast(L.exY(L.u2(tear, small, corner), 200, 219)));
  // The two outer top places of the intake flange are studs that stay in the head (which places are studs, and the length, are INFERRED). Plain middle, thread at both ends.
  const inStud = fin(U(L.cylY(12, 25, 3.98, 0, 0, 16), L.stud(8, 12.5).rotate([180, 0, 0]).translate([0, 12.5, 0]), L.stud(8, 15).translate([0, 25, 0])), 'zinc');
  add('cylinder_head', [head, ...[INT[0], INT[4]].map(([x, y]) => ({ geo: inStud, at: L.frameY([x, y, -83], [0, 0, -1]) }))]);

  // ---- valve seats, guides, clips, seals ----
  // 45 degree contact band 1.1 wide along the face; the relief cones either side of it are ours
  const seatRing = (R, Ri, Ro) => fin(L.ringY([[1, Ro + .03], [7.5, Ro + .03], [7.5, Ri], [2.48 + (R - 1.46 - Ri) * 1.8, Ri], [2.48, R - 1.52], [1.7, R - .74], [1, R + .5]], 56), 'steel'), sI = seatRing(RI, 13, RI + 1), sE = seatRing(RE, 10.9, RE + 1.6);
  const all = (g, s) => [true, false].flatMap(i => VALVES.map(v => ({ geo: Array.isArray(g) ? g[i ? 0 : 1] : g, at: at(v, i, s) })));
  add('valve_seats', all([sI, sE], V.bottom));
  const guide = inl => { const l = d('intake_valve_guides', 'length'), top = [[-16.8, 5.5], [-16.8, 5], [-15.6, 5], [-15.6, 5.5], [-.8, 5.5], [0, 4.8]], g = L.latheY([...(inl ? [[-l, 3.9], [-l + 7, 5.5]] : [[-l, 4.9], [-l + .8, 5.5]]), ...top], 32), b = inl ? 3.01 : 3.7; return fin(cut(g, L.latheY([[-l - 1, b], [-l + 5, b], [-l + 5.2, 3.01], [1, 3.01]], 28)), 'castIron'); };
  const gI = guide(true), gE = guide(false); add('intake_valve_guides', VALVES.map(v => ({ geo: gI, at: at(v, true, V.guideTop) }))); add('exhaust_valve_guides', VALVES.map(v => ({ geo: gE, at: at(v, false, V.guideTop) })));
  const clip = fin(L.toY(L.Manifold.revolve(L.circ(.55, 5.62, 0, 10), 36, 330)), 'steel'); add('valve_guide_clips', all(clip, V.guideTop + 16.2));
  const seal = U(fin(L.ringY([[-9, 5.52], [-9, 6.1], [.4, 6.1], [1, 5.6], [1, 4.6], [.35, 4.6], [.35, 5.52]], 32), 'steel'), fin(L.ringY([[.4, 3.01], [.4, 5.4], [1.05, 5.5], [2.2, 4.9], [4.2, 4.6], [5, 3.9], [5, 3.2], [3.6, 3.01]], 32), 'rubber'), fin(L.ringY([[2.7, 4.6], [3.1, 5.1], [3.5, 5.1], [3.9, 4.6]], 28), 'steel'));
  add('valve_stem_seals', all(seal, V.guideTop));

  // ---- cam bearing caps ----
  const hole = x => [-1, 1].map(t => [L.cylY(CY - 5, CY + 40, 4.2, x, t * 18.75, 20), L.cylY(CY + 15.6, CY + 40, 8.6, x, t * 18.75, 28)]), DOWN = L.box(-120, CY - 30, -60, 60, CY, 60);
  const capF = (x, y, z) => { const az = abs(z), yy = y - CY; const lug = max(hypot(max(abs(x) - .5, 0), az - 18.75) - 8, yy - 16), arch = rnd(hypot(yy, z) - 22.6, abs(x) - 7.8, 1.2), foot = rnd(rnd(az - 26.8, abs(x) - 8.4, 1.5), yy - 9, 2.5); return sm(sm(arch, lug, 4), foot, 4); };
  let cc = cut(sculpt(L, capF, [-10.1, CY - 3.2, -28.3, 10.2, CY + 25.1, 28.1], 1.4, 'castAl', .035), M(DOWN, L.cylX(-60, 60, 13.02, CY, 0, 56), hole(0), L.box(-20, CY + 22.2, -20, 20, CY + 40, 20)));
  // cast-in number bars and arrow (arrow points to the front)
  const arrow = L.poly([[-6, 4.2], [-2.4, 1.2], [-2.4, 3.2], [5, 3.2], [5, 5.2], [-2.4, 5.2], [-2.4, 7.2]]);
  const caps = C.map((_, i) => cc.add(cast(L.exY(L.u2(arrow, [...Array(i + 1)].map((_, k) => L.rect(-4, -3.8 - k * 1.6, 4, -3 - k * 1.6))), CY + 22, CY + 22.9))));
  const fcF = (x, y, z) => { const az = abs(z), yy = y - CY, r = hypot(yy, z); const ring = rnd(r - 26.9, max(-80 - x, x + 72.6), .8), arch = rnd(r - 22.6, max(-76 - x, x + 54.2), 1.5), lug = max(hypot(max(abs(x + 63.5) - 1, 0), az - 18.75) - 8.2, yy - 16), foot = rnd(rnd(az - 26.8, max(-72.6 - x, x + 54.2), 2), yy - 9, 2.5); return min(ring, sm(sm(arch, lug, 4), foot, 4)); };
  const fc = cut(sculpt(L, fcF, [-81.3, CY - 3.2, -28.3, -52.1, CY + 28.1, 28.1], 1.4, 'castAl', .035), M(DOWN, L.cylX(-90, -50, 13.02, CY, 0, 56), L.cylX(-90, -73, 24, CY, 0, 72), L.cylX(-80, -72.2, 17.4, CY, 0, 56), hole(-64)));
  add('cam_bearing_caps', [-1, 1].flatMap(s => [{ geo: fc, at: L.tr(0, 0, s * CZ) }, ...C.map((c, i) => ({ geo: caps[i], at: L.tr(c, 0, s * CZ) }))]));
  const cb = L.bolt({ d: 8, L: 33, af: 12, finish: 'phosphate' }); add('cam_cap_bolts', capB.map(([x, z]) => ({ geo: cb, at: L.tr(x, CY + 15.6, z) })));

  // ---- head bolts and washers ----
  const wt = 2.5, wg = L.washerY(d('head_bolt_washers', 'outer_diameter'), 11.6, wt, 'steel'); add('head_bolt_washers', HEAD_BOLTS.map(([x, z]) => ({ geo: wg, at: L.tr(x, SEAT, z) })));
  // M11x1.5x122 with a star head for a 12 mm tool, from the Elring set for this Mazda number; the factory head shape is not confirmed
  const hb = L.bolt({ d: 11, L: 122, af: 12, twelve: true, special: true, head: 9.5, flange: 18, finish: 'phosphate' }); add('head_bolts', HEAD_BOLTS.map(([x, z]) => ({ geo: hb, at: L.tr(x, SEAT + wt, z) })));

  // ---- cam seals ----
  const cs = U(fin(L.ringX([[0, 21.6], [0, 23.6], [.4, 24], [7.6, 24], [8, 23.6], [8, 22.2], [1.2, 22.2], [1.2, 21.6]], 64), 'steel'), fin(L.ringX([[.2, 20], [.2, 21.6], [1.2, 21.6], [1.2, 22.2], [8, 22.2], [8, 20.8], [3, 20.2], [3, 18.6], [6.8, 18.2], [6.8, 17.3], [5, 17], [.6, 17.4]], 64), 'rubber')); add('cam_seals', [-1, 1].map(s => ({ geo: cs, at: L.tr(-81, CY, s * CZ) })));

  // ---- head gasket ----
  { const [gx0, gx1] = raw('head_gasket', 'x_range'), [gz0, gz1] = raw('head_gasket', 'z_range'), Rb = d('head_gasket', 'bore') / 2; const holes = L.u2(C.map(c => L.circ(Rb + 1.6, c, 0, 96)), HEAD_BOLTS.map(([x, z]) => L.circ(d('head_gasket', 'bolt_hole_diameter') / 2, x, z)), tear, small, corner);
    const o = L.roundCs(L.rect(gx0, gz0, gx1, gz1), 6).add(L.u2(L.slot(96, 74, 104, 74, 5), L.slot(210, -75, 218, -75, 5))), y0 = D.deck, t = D.gasket;
    add('head_gasket', U(fin(L.exY(o.subtract(holes), y0, y0 + t), 'gasket'), fin(U(C.map(c => L.exY(L.ring2(Rb + 1.6, Rb, c, 0), y0, y0 + t, .2))), 'steel'))); }

  // ---- timing seal plate ----
  { // M6 threaded collars for the upper and middle belt cover bolts [y, z], each on a tab of the plate. INFERRED: the covers need a thread here, no source shows it
    const COL = [[312, 139.5], [312, -139.5], [246, 103], [246, -103], [211, -100], [211, 88]], TAB = L.u2(COL.map(([y, z]) => L.h2(L.circ(8, z, y, 32), L.circ(8, z - Math.sign(z) * 21, y + (y < 220 ? 12 : 5), 24))));
    const o = L.roundCs(L.poly([[-137, 341], [-137, 322], [-112, 296], [-92, 262], [-90, 214], [-41, 214], [-41, 262], [41, 262], [41, 214], [90, 214], [92, 262], [112, 296], [137, 322], [137, 341]]), 4).add(L.u2(L.slot(-108, 260, -86, 260, 6), TAB)).subtract(L.u2([-1, 1].map(s => L.circ(30, s * CZ, CY, 72)), L.circ(41, 0, 258, 64), L.rect(-41, 200, 41, 258), PLB.map(([y, z]) => L.circ(3.4, z, y)), L.rect(-140, 341, 140, 360)));
    const rib = (z0, y0, z1, y1, r = 3) => L.exX(L.slot(z0, y0, z1, y1, r), -83.1, -81.8, [.7, 0]), sheet = L.exX(o, -82.4, -81), lip = L.exX(L.ring2(42.4, 41, 0, 258).intersect(L.rect(-50, 258, 50, 320)).add(L.u2(L.rect(-42.4, 216, -41, 258), L.rect(41, 216, 42.4, 258))), -84.4, -81);
    const ribs = [[-9, 334, -15, 323], [9, 334, 15, 323], [0, 334, 0, 308], [-76, 250, -70, 262], [76, 250, 70, 262], [-78, 226, -52, 222, 2.5], [78, 226, 52, 222, 2.5], [-108, 312, -94, 296, 2.5], [108, 312, 94, 296, 2.5]].map(a => rib(...a));
    // fixed anchor for the tensioner spring. INFERRED: B-38 item 8 shows the spring but not where its fixed end hooks on
    const anchor = L.latheX([[-82, 2.5], [-72, 2.5], [-72, 3.4], [-71.7, 3.7], [-71.2, 3.7], [-71, 3.4]], 28).translate([0, 260, -109]);
    // timing marks, factory figures B-73 and B-75: on each pulley's 120 degree ray just outside the belt, E on the intake side, I on the exhaust side
    const raised = c => L.exX(c, -83, -82.38), mark = s => L.poly([[24.8, 311.8], [24.2, 312.8], [18.5, 309.5], [19.1, 308.5]].map(([z, y]) => [s * z, y])[s < 0 ? 'reverse' : 'slice']()), marks = [raised(mark(-1)), raised(mark(1)),
      raised(L.u2(L.rect(-14.6, 301.3, -13.4, 307.3), ...[301.3, 303.7, 306.1].map(y => L.rect(-14.6, y, -10.6, y + 1.2)))), raised(L.u2(L.rect(12, 301.3, 13.2, 307.3), L.rect(10.8, 301.3, 14.4, 302.3), L.rect(10.8, 306.3, 14.4, 307.3)))];
    // the two upper bolts sit in pressed cups so their heads clear the pulleys
    const cups = PLB.slice(0, 2).map(([y, z]) => L.cylX(-82.4, -75.3, 9.9, y, z, 40));
    const pb = L.bolt({ d: 6, L: 16, af: 10, flange: 14, finish: 'zincYellow' });
    add('timing_seal_plate', [U(fin(cut(U(sheet, lip, ribs, anchor, cups, COL.map(([y, z]) => L.cylX(-87, -82, 5.4, y, z, 28))), COL.map(([y, z]) => L.cylX(-90, -79, 3.05, y, z, 20)), PLB.slice(0, 2).map(([y, z]) => L.cylX(-90, -76.7, 8.6, y, z, 40)), PLB.map(([y, z]) => L.cylX(-90, -70, 3.4, y, z))), 'blackPaint'), fin(U(marks), 'zinc') /* picked out in bright metal so they can be read, as on the pulleys */), ...PLB.map(([y, z], i) => ({ geo: pb, at: L.frameY([i < 2 ? -76.7 : -82.4, y, z], [-1, 0, 0]) }))]); }

  // ---- spark plugs ----
  { const y = 241, hx = L.exY(L.hexCs(d('spark_plugs', 'hex')), y + 9, y + 20).intersect(L.latheY([[y + 9, 8.4], [y + 10, 9.4], [y + 19, 9.4], [y + 20, 8.4]], 36)), th = [[y - 18.6, 5.2], [y - 18.4, 6.2]]; for (let k = 0; k < 13; k++) th.push([y - 18 + k * 1.25, 6.95], [y - 17.4 + k * 1.25, 6.3]); th.push([y - 1.8, 6.2], [y, 6.2]);
    const shell = cut(U(L.latheY(th, 20), hx, L.latheY([[y + 2, 9.4], [y + 2.6, 9.9], [y + 5, 9.9], [y + 6, 8.6], [y + 9, 8.6]], 36), L.latheY([[y - 1, 6.2], [y + 3, 6.2]], 28), L.latheY([[y + 19.6, 7.9], [y + 22, 7.4], [y + 23, 6.4]], 36)), L.cylY(y - 30, y + 40, 4.4));
    const plug = U(fin(shell, 'steel'), fin(L.ringY([[y, 6.2], [y, 9.2], [y + 1, 9.7], [y + 2, 9.2], [y + 2, 6.2]], 36), 'copper'),
      fin(L.latheY([[y - 20, 2.1], [y - 15, 3], [y - 9, 4.4], [y + 22, 4.4], [y + 22.5, 5.4], [y + 30, 5.2], ...[0, 1, 2, 3].flatMap(k => [[y + 31 + k * 2.6, 4.7], [y + 32 + k * 2.6, 5.2]]), [y + 45, 4.4], [y + 46, 3.6]], 28), 'ceramic'), fin(L.latheY([[y + 45.8, 2.4], [y + 47, 3], [y + 50, 3.2], [y + 51, 2.2], [y + 52, 3.2], [y + 54, 2.8]], 20), 'steel'),
      fin(L.latheY([[y - 21, .9], [y - 20.8, 1.25], [y - 19, 1.25]], 16), 'steel'), fin(L.sweep(L.bend([[5.6, y - 18.3, 0], [5.6, y - 22.75, 0], [-1, y - 22.75, 0]], 2, 5), 1, { section: [[-.65, -1.3], [.65, -1.3], [.65, 1.3], [-.65, 1.3]], n: 4 }), 'steel')); add('spark_plugs', C.map(c => ({ geo: plug, at: L.tr(c, 0, 0) }))); }
}
