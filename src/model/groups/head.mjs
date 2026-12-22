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
  // Front, side bosses and rear outlet are INFERRED: read off four photos of one bare head (rh/1 to rh/4, a retouched seller set of unstated year) and head1,
  // with a camera fitted to each on the plug tubes and cam caps (error 2.5 to 3.5 px, about 1 mm; heights near the deck about 4 mm). Form agrees with B-40 and B-79.
  const FF = -62, TY = 250, x0f = y => FF - .4 - 13.6 * ss((y - 276) / 22);      // flat lower front, flush with the deck; the cam box leans forward above it. Thermostat port at y TY
  const xtf = y => -71.5 + 14.5 * ss((300 - y) / 20);                            // front wall of the tray follows it
  const shellO = (x, y, z) => { const az = abs(z), w = z > 0 ? wEx(y) : wIn(y); const a = (az - w) * .85, b = max(x0f(y) - x, x - 313); let f = rnd(a, b, 7);
    if (y > 318) { const g = rnd(rnd(az - rimW(x), abs(x - 118.5) - 201, 7), 333.5 - y, 2.4); f = sm(f, g, 5); } return max(f, y - 345); };
  const at2 = p => c2(p[0], p[1], p[0], p[1], 9.8);
  const flE = u2(5, [...C.map(c => c2(c - 11, 237, c + 11, 237, 18.5)), c2(-24, 229, 281, 229, 7), ...EXS.map(at2), ...EXE.map(([x, y]) => c2(x, y, x, y - 14, 9.8)), c2(85.25, 266.6, 85.25, 250, 9.8), c2(171.25, 266.6, 171.25, 250, 9.8), c2(-28.75, 260.2, -14, 246, 7), c2(285.25, 260.2, 270, 246, 7), c2(-28.75, 214, -16, 228, 7.5), c2(285.25, 214, 272, 228, 7.5)]);
  const flI = u2(6, [...C.map(c => c2(c - 10, 249, c + 10, 249, 19.5)), ...C.map(c => c2(c - 9, 268, c - 17, 296, 9)), ...C.map(c => c2(c + 9, 268, c + 17, 296, 9)), ...INT.map(([x, y]) => c2(x, y, x, y, 10.5)), ...INB.map(([x, y]) => c2(x, y, x, 240, 9.5)), c2(171, 236, 256.5, 236, 13), c2(0, 249, 85.5, 249, 10), ...C.map(c => c2(c, 262, c, 296, 17))]);
  const flanges = (x, y, z) => { if (y > 310 || abs(z) < 68) return 12; return z > 0 ? rnd(flE(x, y), abs(z - 88) - 12, 2.4) : rnd(rnd(flI(x, y), abs(z + 90) - 12, 2.4), y - 294.5, 2.4); };
  const bossY = (x, z, r, y0, y1) => cyl([x, y0, z], [x, y1, z], r);
  const ears = [...[...BI.map(x => [x, -1]), ...BE.map(x => [x, 1])].flatMap(([x, s]) => [cyl([x, s < 0 ? 321.5 : 315, s * BZ], [x, 347, s * BZ], x === 283 ? 8.1 : 8.7), s > 0 ? cap([x, 326, s * 108], [x, 306, s * 99], 7, 4) : cap([x, 336, -107], [x, 324, -101], 6, 3)])];
  const HB = [-40, 51];                                                         // two square bosses under the cover flange; the front one carries the lifting eye
  const side = [...[42, 128.5, 215].map(x => box(x - 2.8, 288, 80, x + 2.8, 338, 108.5, 1.5)), ...C.flatMap(c => [102, -102].map(z => cap([c, 322, z], [c, 316, z * 1.034], 6, 3))),
    ...HB.flatMap(x => [box(x - 10.5, 314, 88, x + 10.5, 347, 124.6, 2.4), cap([x, 316, 110], [x, 294, 94], 6, 4)]), box(-60, 314, -114.6, -38, 347, -90, 2.4), cyl([-62, 298, -80], [-62, 298, -108], 10), box(305, 314, -122.6, 329, 339.5, -90, 2.4), cyl([316, 303, -76], [316, 303, -106], 11), cyl([303, 276, 80], [303, 276, 95], 10)];
  const PLB = [[263, 53], [263, -53], [334, 44.5], [334, -44.5], [334, 106], [334, -106]]; // timing seal plate bolts [y, z]: two on long horns beside the thermostat, four beside the cam bores (hidden by the pulleys; B-40 and rh/1)
  const frontF = [...[-1, 1].map(s => cyl([-81.6, CY, s * CZ], [-50, CY, s * CZ], 29.5)), ...PLB.map(([y, z], i) => cyl([-81.6, y, z], [i < 2 ? -55 : -62, y, z], i < 2 ? 8 : 8.3)), box(-81.6, 332, -112, -70, 346, 112, 1.2)];
  const OZ = 0, OY = 247, OX = 345, OB = [[OY + 27.8, 18.3], [OY - 27.8, -18.3]]; // rear water outlet: a pot with its face well behind the head; bolt radius 33.3 from the shared gasket B621-15-173
  const rearF = [cyl([296, OY, OZ], [OX + .5, OY, OZ], 28), cyl([335.5, OY, OZ], [OX + .5, OY, OZ], 33, 1.6), ...OB.map(([y, z]) => cyl([319, y, z], [OX + .5, y, z], 9, 1.6)), box(300, 317, -12, 322, 338, 7, 2), cyl([299, 300, 64], [318.6, 300, 64], 11), cyl([298, CY, -CZ], [CAS_X + .6, CY, -CZ], 31), ...[-33, 33].map(q => cyl([329, 318, -CZ + q], [329, 347, -CZ + q], 9)), box(300, 317, -CZ - 40, CAS_X - .5, 334, -CZ + 40, 3), cyl([300, 328, -28], [CAS_X + .6, 328, -28], 8.8), cyl([328.5, 328, -124], [CAS_X + .6, 328, -124], 10), cap([333, 329, -116], [320, 330, -98], 6, 6), cyl([300, 300, 92], [317.6, 300, 92], 9.5), cyl([300, 298, -86], [317.6, 298, -86], 9.5)];
  const outerRaw = S.U(6, shellO, side, frontF, rearF, ears), outer = (x, y, z) => { const a = outerRaw(x, y, z); return y > 310 ? a : sm(a, flanges(x, y, z), 5); };

  // ---- open tray on top, with everything that stands in it ----
  const floorY = (x, az) => 265 + 27 * ss((az - 52) / 32) + 16 * ss((x - 292) / 14);
  const tray = (x, y, z) => { const az = abs(z); return rnd(rnd(az - min(101.8, (z > 0 ? wEx(y) : wIn(y)) - 5.5), max(xtf(y) - x, x - 309.5), 6), (floorY(x, az) - y) * .8, 6); };
  const inside = (x, y, z) => { const c = nearest(x), u = abs(x - c), az = abs(z), a = CY - y, b = CZ - az, s = a * ct + b * st, q = -a * st + b * ct, r = hypot(q, u - VX), rj = sm(r, hypot(q, u + VX), 4);
    let f = rnd(rj - 19.4, abs(s - 33.5) - 14.5, 3);                                                                                   // lifter bosses
    f = sm(f, rnd(r - 16, max(s - 100, V.seat - .8 - s), 2), 5);                                                                       // spring seat pads
    f = sm(f, max(rnd(u - 8.6, abs(az - 76) - 27, 3), y - 345), 7);                                                                     // cam saddles
    f = sm(f, max(hypot(u, z) - 17, y - 345), 7);                                                                                        // plug tubes
    const t = max(0, min(1, (az - 10) / 48)); return sm(f, hypot(u, az - 10 - 48 * t, (y - 327 + 17 * t) * .95) - 10.5, 9); };           // arms from tube to saddle
  const beds = [box(0, 262, -2.4, 256.5, 337, 2.4, 1.2), bossY(128, 0, 8.4, 262, 345), box(100, 326, -3.2, 156, 345, 3.2, 1.5), box(-80, 262, -7.2, -10, 345, 7.2, 1.5), box(266, 262, -7.2, 316, 345, 7.2, 1.5), ...HEAD_BOLTS.map(([x, z]) => bossY(x, z, 13, 250, SEAT + 1)),
    ...[-1, 1].map(s => box(-81.6, 300, s * CZ - 27.4, -53.8, 345, s * CZ + 27.4, 2)), cyl([FF, TY, 0], [-34, TY, 0], 22.5), cyl([289, OY, OZ], [316, OY, OZ], 28), cyl([299, CY, -CZ], [316, CY, -CZ], 28.5), cyl([295, 300, 64], [316, 300, 64], 10), ...PLB.slice(2, 4).map(([y, z]) => cyl([-77, y, z], [-62, y, z], 7.5))];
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
    const th = max(hypot(y - TY, z) - 16.4, x + 38, -80 - x), ou = max(hypot(y - OY, z - OZ) - 22.6, 294 - x, x - 340); a = min(sm(a, th, 5), ou); if (a > 9) return a;
    const s = (CY - y) * ct + (CZ - az) * st, q = -(CY - y) * st + (CZ - az) * ct; let k = min(ports(x, y, z) - 4.8, max(roof(y, az) - 9.8, hypot(u, z) - 45)); k = sm(k, hypot(u, z) - 15.5, 3); k = sm(k, max(hypot(q, u - VX) - 10, s - 125), 3); let bx = 99; for (const m of MAIN_X) bx = min(bx, abs(x - m)); k = sm(k, hypot(bx, az - 42.5) - 9.5, 3);
    if (x < -30) k = min(k, max(hypot(y - TY, az - 28) - 8, x + 38));                  // the two thermostat bolt holes stay dry
    if (x < 296 && x > -44) k = min(k, -outerRaw(x, y, z) - 6); return sM(a, -k, 3); };
  // every shape needs its own closed end inside the mesh box: left open at the box, the triangle reduction folds wedges into the end face
  // outside, tray, ports and water jacket are meshed one by one, as separate sand cores would be: thin walls between them stay clean
  const trayC = (x, y, z) => { const t = tray(x, y, z); return t < 12 ? sM(t, -trayIn(x, y, z), 5) : t; };
  let head = cut(sculpt(L, (x, y, z) => max(outer(x, y, z), 204.6 - y), [-84.13, 202.71, -136.07, OX + 2.3, 347.21, 127.13], 3.3, 'castAl', .2, 40, 3.4), sculpt(L, trayC, [-73.7, 255.3, -104.1, 312.3, 349.7, 103.9], 3.1, 'castAl', .2, 40, 3.4),
    sculpt(L, jacket, [-54.3, 212.9, -68.3, 335.1, 275.3, 68.1], 3.3, 'castAl', .5, 40, 9), sculpt(L, (x, y, z) => max(ports(x, y, z), abs(z) - 109.5), [-31.3, 206.1, -112.3, 288.1, 292.9, 111.7], 3, 'castAl', .2, 40, 3.4));

  // ---- machining ----
  const at = (v, inl, s) => L.frameY(valvePt(v.c, v.side, inl, s), valveUp(inl)), va = (m, inl) => VALVES.map(v => m.transform(at(v, inl, V.bottom))), both = m => [va(m, true), va(m, false)], yL = s => V.bottom - s;
  const keep = U(CAP_X.slice(1).flatMap(x => [-1, 1].map(s => L.box(x - 9.3, 300, s * CZ - 28 + (s < 0 ? 2.2 : 0), x + 9.3, 420, s * CZ + 28 - (s > 0 ? 2.2 : 0)))), [-1, 1].map(s => L.box(-83, 300, s * CZ - 26.9, -53, 420, s * CZ + 26.9)), L.box(298, 300, -CZ - 26.9, 319.9, 420, -CZ + 26.9), L.box(319.9, 300, -130, 345, 420, -20));
  head = cut(head, M(L.box(-120, 180, -160, 360, HY, 160)), M(L.box(-120, CY, -160, 360, 420, 160)), M(L.box(-120, FY, -160, 360, 420, 160).subtract(keep)), M(L.box(-120, 190, 98, 360, 285, 160)), M(L.box(-46.5, 190, -160, 303, 298, -100)), M(L.box(-120, 180, -160, -81, 420, 160)), M(L.box(317, 180, -160, 360, 311, 160).subtract(U(L.box(310, 283, -160, 338, 312, -79), L.cylX(310, 360, 42, OY, OZ, 64)))), M(L.cylX(OX, 360, 50, OY, OZ)), M(L.box(317, 311, 14, 360, 420, 160)), M(L.box(317, 338.6, -26, 330, 420, 15)), M(L.box(CAS_X, 292, -160, 370, 420, 30)),
    M(L.box(-60, 300, 124, 75, 420, 160)), M(L.box(-62, 311, -160, -36, 420, -114)), M(L.box(303, 312, -160, 328.6, 341, -122)),
    M(L.exX(L.circ(43, 0, TY, 72).add(L.rect(-43, 180, 43, TY)).intersect(L.rect(-50, 180, 50, 275.2)), -90, FF)));
  // sloping end walls and flat squish sides trim the pentroof to the volume that gives 9.4:1
  const gable = L.exZ(L.poly([[-40, HY - 9], [40, HY - 9], [40, HY - .5], [0, HY + 39.5], [-40, HY - .5]]), -31, 31);
  const ra = vs(SF), chamber = cast(L.cylY(HY - 5, 232, 39.7, 0, 0, 96).intersect(L.exX(L.poly([[-60, 200], [60, 200], [60, ra[0] - (60 - ra[1]) * st / ct], [0, ra[0] + ra[1] * st / ct], [-60, ra[0] - (60 - ra[1]) * st / ct]]), -50, 50)).intersect(U(gable, [true, false].flatMap(i => [-1, 1].map(q => L.cylY(-14, 4, (i ? RI + 1.4 : RE + 1.95), 0, 0, 56).transform(at({ c: 0, side: q }, i, V.bottom)))))));
  const well = L.latheY([[215, 7.02], [241, 7.02], [241, 11], [258, 11], [263, 13.5], [FY - .6, 13.5], [FY + 1, 15]], 40);
  const lobes = C.flatMap(c => [-1, 1].flatMap(s => [-1, 1].map(t => L.cylX(c + t * VX - (t > 0 ? 9.1 : 7.9), c + t * VX + (t < 0 ? 9.1 : 7.9), 25.2, CY, s * CZ)))), gaps = [[-54.2, C[0] - 8.5], ...[0, 1, 2].map(i => [C[i] + 8.5, C[i + 1] - 8.5]), [C[3] + 8.5, 301]];
  head = cut(head, C.map(c => chamber.translate([c, 0, 0])), cast(lobes, gaps.flatMap(([a, b]) => [-1, 1].map(s => L.cylX(a, b, 17.5, CY, s * CZ, 32)))));
  head = cut(head, M(C.map(c => well.translate([c, 0, 0])), both(L.cylY(yL(49.5), yL(-16), 15.06, 0, 0, 56)), both(L.cylY(yL(V.seat), yL(46), 14, 0, 0, 40)), both(L.cylY(yL(103), yL(70), 5.5, 0, 0, 24)), va(L.cylY(-2, 7.5, RI + 1, 0, 0, 56), true), va(L.cylY(-2, 7.5, RE + 1.6, 0, 0, 56), false)),
    M([-1, 1].map(s => [L.cylX(-90, 266, 13.02, CY, s * CZ, 56), L.cylX(-90, -73, 24, CY, s * CZ, 72), L.cylX(-80, -72.2, 17.4, CY, s * CZ, 56)]), L.cylX(291, CAS_X + 5, 23.5, CY, -CZ, 96)),
    M(HEAD_BOLTS.map(([x, z]) => L.latheY([[200, 6], [SEAT, 6], [SEAT, 11.3], [350, 11.3]], 32).translate([x, 0, z]))));
  const mx = (y, z, x0, x1, r) => L.cylX(x0, x1, r, y, z, 20), mz = (x, y, z0, z1, r) => L.cylZ(z0, z1, r, x, y, 20), my = (x, z, y0, y1, r) => L.cylY(y0, y1, r, x, z, 20);
  const capB = CAP_X.flatMap((x, i) => [-1, 1].flatMap(s => [-1, 1].map(t => [i ? x : -64, s * CZ + t * 18.75])));
  head = cut(head, M(capB.map(([x, z]) => my(x, z, 323, CY + 5, 4.05)), [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ]), ...BV.map(x => [x, 0])].map(([x, z]) => my(x, z, 316, FY + 5, 3.05)), [[-60, 0], [306, 0]].map(([x, z]) => my(x, z, 329, FY + 5, 4.5)), [-33, 33].map(q => my(329, -CZ + q, 316, CY + 5, 4.05))),
    M([...EXS, ...EXE].map(([x, y]) => mz(x, y, y < 220 ? 80 : 76, 100, 5.05)), [...INT, ...INB].map(([x, y]) => mz(x, y, -102, y < 220 ? -82 : -80, 4.05)), mx(TY, 28, -90, -42, 4.05), mx(TY, -28, -90, -42, 4.05), L.cylX(-90, -49, 17, TY, 0, 64), PLB.map(([y, z], i) => mx(y, z, -90, i < 2 ? -62 : -65.4, 3.05)), OB.map(([y, z]) => mx(y, z, 323, 350, 4.05)), mx(300, 64, 299, 320, 4.05), L.cylX(326, 350, 23.5, OY, OZ, 64), mx(327.5, -2.5, 305, 330, 4.2), mx(328, -28, 316, CAS_X + 3, 4.2), mx(328, -124, 329, CAS_X + 3, 4.05) /* two level ears beside the sensor bore (rh/2, B-79); the outboard one takes the lock bolt (slotted ear in B-37) */, mx(300, 92, 304, 320, 6), mx(298, -86, 304, 320, 6),
      HB.map(x => mz(x, 326, 103, 130, 5.05)), mz(317, 326, -130, -101, 5.05), mz(316, 303, -116, -93, 5.05), mz(-49, 326, -116, -95, 5.05), mz(-62, 298, -110, -90, 6), mz(303, 276, 80, 100, 5)),
    cast(L.cylZ(-40, -15, 4.1, 330, 250, 24)), cast(L.exZ(L.slot(201, 233, 227, 233, 4.2), -101, -72), L.cylZ(-101, -72, 6.2, 42.5, 249)));
  // deck water holes: round, as in photo rh/6 (9 beside the bores, not one at every gasket opening, and small ones between the chambers), each inside its gasket opening. INFERRED
  const tear = L.u2([...C.flatMap(c => [[c - 24.5, 53.5], [c - 24.5, -53.5]]), [C[3] + 24.5, -53.5]].map(([x, z]) => L.circ(4.5, x, z, 28))), small = L.u2(MAIN_X.slice(1, 4).flatMap(m => [1, -1].map(s => L.circ(2.6, m, 25.4 * s, 20))));
  const corner = L.u2([1, -1].flatMap(s => [L.h2(L.circ(5, -47, 56 * s, 20), L.circ(4, -35, 62 * s, 16)), L.h2(L.circ(5, 303, 56 * s, 20), L.circ(4, 291, 62 * s, 16))]), L.circ(3.2, 45, -62, 14), L.circ(3.2, 128, -62, 14), L.circ(2.6, 60, 62, 14), L.circ(2.6, 146, 62, 14));
  head = cut(head, cast(L.exY(L.u2(tear, small, corner), 200, 219)));
  // The two outer top places of the intake flange are studs that stay in the head (which places are studs, and the length, are INFERRED). Plain middle, thread at both ends.
  const inStud = fin(U(L.cylY(12, 25, 3.98, 0, 0, 16), L.stud(8, 12.5).rotate([180, 0, 0]).translate([0, 12.5, 0]), L.stud(8, 15).translate([0, 25, 0])), 'zinc');
  // small water nipple in the side of the rear outlet (rh/2, rh/4, B-40). Its hose is not modelled
  const nipple = fin(L.latheY([[0, 3], [0, 4.2], [21, 4.2], [22, 4.9], [24, 4.9], [25, 4.2], [28, 4], [28, 3]], 24).subtract(L.cylY(-1, 30, 3, 0, 0, 20)).transform(L.frameY([330, 250, -26], [0, 0, -1])), 'steel');
  add('cylinder_head', [U(head, nipple), ...[INT[0], INT[4]].map(([x, y]) => ({ geo: inStud, at: L.frameY([x, y, -83], [0, 0, -1]) }))]);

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
  const hole = x => [-1, 1].map(t => [L.cylY(CY - 5, CY + 40, 4.2, x, t * 18.75, 16), L.box(x - (x ? 8.6 : 20), CY + 15.6, t > 0 ? 10 : -40, x + 20, CY + 40, t > 0 ? 40 : -10) /* straight step beside the pad, as in rh/5 */]), DOWN = L.box(-120, CY - 30, -60, 60, CY, 60);
  const capF = (x, y, z) => { const az = abs(z), yy = y - CY; const lug = max(hypot(max(abs(x) - .5, 0), az - 18.75) - 8, yy - 16), arch = rnd(hypot(yy, z) - 22.6, abs(x) - 7.8, 1.2), foot = rnd(rnd(az - 26.8, abs(x) - 8.4, 1.5), yy - 9, 2.5); return sm(sm(arch, lug, 4), foot, 4); };
  let cc = cut(sculpt(L, capF, [-10.1, CY - 3.2, -28.3, 10.2, CY + 25.1, 28.1], 1.4, 'castAl', .08), M(DOWN, L.cylX(-60, 60, 13.02, CY, 0, 56), hole(0), L.box(-20, CY + 22.2, -20, 20, CY + 40, 20)));
  // Cast marks on a flat pad: I or E, the bearing number counted from the front, and an arrow to the front. That the marks exist is in photos head2 and rh/5; their layout is INFERRED
  const GL = { I: [[.5, 0, .5, 1]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, .8, .5], [0, 0, 1, 0]], 1: [[.5, 0, .5, 1], [.5, 1, .15, .75]], 2: [[0, 1, 1, 1], [1, 1, 1, .55], [1, .55, 0, .45], [0, .45, 0, 0], [0, 0, 1, 0]], 3: [[0, 1, 1, 1], [1, 1, 1, 0], [.25, .5, 1, .5], [0, 0, 1, 0]], 4: [[.7, 0, .7, 1], [.7, 1, 0, .35], [0, .35, 1, .35]], 5: [[1, 1, 0, 1], [0, 1, 0, .55], [0, .55, 1, .5], [1, .5, 1, 0], [1, 0, 0, 0]] };
  const glyph = (g, z) => GL[g].map(([a, b, c, e]) => { const o = [3.6 - b * 7.2, z - a * 3.2], q = [3.6 - e * 7.2, z - c * 3.2]; return L.h2(L.circ(.55, ...o, 8), L.circ(.55, ...q, 8)); }), arrow = L.poly([[-5, -5.2], [.2, -8.6], [.2, -6.3], [5, -6.3], [5, -4.1], [.2, -4.1], [.2, -1.8]]);
  const mark = (s, n) => M(L.exY(L.u2(arrow, glyph(s < 0 ? 'I' : 'E', 8.2), glyph(n, 3.4)), -.05, .9)), padT = (x, h) => cast(L.exY(L.roundCs(L.rect(x - 7.3, -9.6, x + 7.3, 9.6), 1), CY + 15, CY + h, [0, .5]));
  cc = cc.add(padT(0, 22.6));
  const fcF = (x, y, z) => { const az = abs(z), yy = y - CY, r = hypot(yy, z); const ring = rnd(r - 26.9, max(-80 - x, x + 72.6), .8), arch = rnd(r - 22.6, max(-76 - x, x + 54.2), 1.5), lug = max(hypot(max(abs(x + 63.5) - 1, 0), az - 18.75) - 8.2, yy - 16), foot = rnd(rnd(az - 26.8, max(-72.6 - x, x + 54.2), 2), yy - 9, 2.5); return min(ring, sm(sm(arch, lug, 4), foot, 4)); };
  const fc = cut(sculpt(L, fcF, [-81.3, CY - 3.2, -28.3, -52.1, CY + 28.1, 28.1], 1.4, 'castAl', .08).add(padT(-64, 23.2)), M(DOWN, L.cylX(-90, -50, 13.02, CY, 0, 56), L.cylX(-90, -73, 24, CY, 0, 72), L.cylX(-80, -72.2, 17.4, CY, 0, 56), hole(-64)));
  add('cam_bearing_caps', [-1, 1].flatMap(s => [{ geo: fc.add(mark(s, 1).translate([-64, CY + 23.2, 0])), at: L.tr(0, 0, s * CZ) }, ...C.map((c, i) => ({ geo: cc.add(mark(s, i + 2).translate([0, CY + 22.6, 0])), at: L.tr(c, 0, s * CZ) }))]));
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
  // Outline, arch, bolts and corner holes from the same camera fits as the head front (head1 and rh/1 agree within 4 mm); rib pattern by eye. INFERRED
  { const AY = 246, AR = 24.5, BACK = -81, FACE = -82.4, COL = [[299, 138.5], [299, -138.5], [219, 95.5], [219, -95.5]]; // COL: M6 threads for the belt cover bolts [y, z]
    const uu = (R, q = 0) => L.circ(R, 0, AY, 72).add(L.rect(-R, 200 - q, R, AY)), cam = R => L.u2([-1, 1].map(s => L.circ(R, s * CZ, CY, 72)));
    const o = L.roundCs(L.poly([[-137, 350], [-137, 304], [-128, 285], [-105, 240], [-105, 211], [105, 211], [105, 240], [128, 285], [137, 304], [137, 350]]), 4).add(L.u2([-1, 1].map(s => L.h2(L.circ(8.6, s * 138.5, 299, 32), L.circ(10, s * 124, 303, 32)))))
      .subtract(cam(27.4)).add(L.u2(PLB.slice(2).map(([y, z]) => L.circ(8.2, z, y, 32)))).subtract(L.u2(cam(25.2), uu(AR), PLB.map(([y, z]) => L.circ(3.4, z, y)), L.rect(-150, 340.8, 150, 370)));
    const rib = (z0, y0, z1, y1, w = 2.4) => L.exX(L.slot(z0, y0, z1, y1, w), -83.1, -81.8, [.7, 0]), sheet = L.exX(o, FACE, BACK), only = L.rect(-60, 211, 60, 300);
    const lip = [L.exX(uu(31.5).subtract(uu(AR)).intersect(only), -83.2, -82, [.7, 0]), L.exX(uu(26).subtract(uu(AR)).intersect(only), -84.4, -82)];      // double lip round the arch
    const ribs = [[0, 331, 0, 297], [-26, 284.5, 26, 284.5, 1.8], ...[-1, 1].flatMap(s => [[s * 62, 246, s * 43, 226], [s * 78, 237, s * 66, 249], [s * 108, 312, s * 97, 298]])].map(a => rib(...a));
    const strip = fin(L.exX(uu(AR).subtract(uu(22)).intersect(only), -85, -79.5, .4), 'rubber');                                                              // B61P-10-544, seals the plate to the thermostat neck
    // timing marks, factory figures B-73 and B-75: on each pulley's 120 degree ray just outside the belt, E on the intake side, I on the exhaust side
    const raised = c => L.exX(c, -83, -82.38), mark = s => L.poly([[24.8, 311.8], [24.2, 312.8], [18.5, 309.5], [19.1, 308.5]].map(([z, y]) => [s * z, y])[s < 0 ? 'reverse' : 'slice']()), marks = [raised(mark(-1)), raised(mark(1)),
      raised(L.u2(L.rect(-14.6, 301.3, -13.4, 307.3), ...[301.3, 303.7, 306.1].map(y => L.rect(-14.6, y, -10.6, y + 1.2)))), raised(L.u2(L.rect(12, 301.3, 13.2, 307.3), L.rect(10.8, 301.3, 14.4, 302.3), L.rect(10.8, 306.3, 14.4, 307.3)))];
    const dish = PLB.slice(0, 2).map(([y, z]) => L.latheX([[-84, 0], [-84, 11.8], [FACE, 11.8], [-81.9, 10.6], [-81.9, 0]], 40).translate([0, y, z]));
    const pb = L.bolt({ d: 6, L: 16, af: 10, flange: 14, finish: 'zincYellow' });
    add('timing_seal_plate', [U(fin(cut(U(sheet, lip, ribs, COL.map(([y, z]) => L.cylX(-87, -82, 5.4, y, z, 28))), dish, PLB.map(([y, z]) => L.cylX(-90, -70, 3.4, y, z)), COL.map(([y, z]) => L.cylX(-90, -79, 3.05, y, z, 20))), 'blackPaint'), strip, fin(U(marks), 'zinc') /* picked out in bright metal so they can be read, as on the pulleys */), ...PLB.map(([y, z], i) => ({ geo: pb, at: L.frameY([i < 2 ? -81.9 : FACE, y, z], [-1, 0, 0]) }))]); }

  // ---- spark plugs ----
  { const y = 241, hx = L.exY(L.hexCs(d('spark_plugs', 'hex')), y + 9, y + 20).intersect(L.latheY([[y + 9, 8.4], [y + 10, 9.4], [y + 19, 9.4], [y + 20, 8.4]], 36)), th = [[y - 18.6, 5.2], [y - 18.4, 6.2]]; for (let k = 0; k < 13; k++) th.push([y - 18 + k * 1.25, 6.95], [y - 17.4 + k * 1.25, 6.3]); th.push([y - 1.8, 6.2], [y, 6.2]);
    const shell = cut(U(L.latheY(th, 20), hx, L.latheY([[y + 2, 9.4], [y + 2.6, 9.9], [y + 5, 9.9], [y + 6, 8.6], [y + 9, 8.6]], 36), L.latheY([[y - 1, 6.2], [y + 3, 6.2]], 28), L.latheY([[y + 19.6, 7.9], [y + 22, 7.4], [y + 23, 6.4]], 36)), L.cylY(y - 30, y + 40, 4.4));
    const plug = U(fin(shell, 'steel'), fin(L.ringY([[y, 6.2], [y, 9.2], [y + 1, 9.7], [y + 2, 9.2], [y + 2, 6.2]], 36), 'copper'),
      fin(L.latheY([[y - 20, 2.1], [y - 15, 3], [y - 9, 4.4], [y + 22, 4.4], [y + 22.5, 5.4], [y + 30, 5.2], ...[0, 1, 2, 3].flatMap(k => [[y + 31 + k * 2.6, 4.7], [y + 32 + k * 2.6, 5.2]]), [y + 45, 4.4], [y + 46, 3.6]], 28), 'ceramic'), fin(L.latheY([[y + 45.8, 2.4], [y + 47, 3], [y + 50, 3.2], [y + 51, 2.2], [y + 52, 3.2], [y + 54, 2.8]], 20), 'steel'),
      fin(L.latheY([[y - 21, .9], [y - 20.8, 1.25], [y - 19, 1.25]], 16), 'steel'), fin(L.sweep(L.bend([[5.6, y - 18.3, 0], [5.6, y - 22.75, 0], [-1, y - 22.75, 0]], 2, 5), 1, { section: [[-.65, -1.3], [.65, -1.3], [.65, 1.3], [-.65, 1.3]], n: 4 }), 'steel')); add('spark_plugs', C.map(c => ({ geo: plug, at: L.tr(c, 0, 0) }))); }
}
