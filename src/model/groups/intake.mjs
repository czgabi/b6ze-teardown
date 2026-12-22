// Intake side: manifold, throttle body, idle and warm-up air valves, fuel rail and injectors.
export default function ({ D, V, L, add }) {
  const { fin, U, cut, T, S, cast, circ, rect, u2, h2, roundCs, slot, hexCs, exX, exY, exZ, latheX, latheY, ringX, cylX, cylY, cylZ, box, bolt, washerY, coil, sweep, bend, spline, tube, frameY, tr, mul, nrm, place, RAD } = L;
  const { hypot, min, max, abs, sin, cos, PI, round } = Math;
  const CX = D.cylX, P = CX[1] - CX[0], PY = 249, FACE = -101, BACK = -113;         // head flange: machined face and outer side
  const TOPB = [-34.4, 42.5, 128.25, 214, 290.9].map(x => [x, 282.8]), BOTB = [8.9, 89.9, 166.6, 247.6].map(x => [x, 214.5]), FB = [...TOPB, ...BOTB];
  const PLY = 330, PLZ = -195, TBY = 322, TBZ = -204, XF = -70;                      // plenum axis; throttle axis; throttle face
  const WALL = 5, st = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // injector line: s runs from the nozzle tip up to the rail
  const iD = nrm([0, .97, -.242]), iO = [0, 258, -111], iAt = (x, s, w = 0) => [x, iO[1] + iD[1] * s - iD[2] * w, iO[2] + iD[2] * s + iD[1] * w]; // w > 0 leans to the head
  const iF = (x, s = 0, w = 0) => frameY(iAt(x, s, w), iD);

  // ---------------- manifold casting ----------------
  // runner centreline in the (y, z) plane with its radius; near the head it widens into the 44 x 24 port
  const RP = spline([[314, -200, 0], [310, -222, 0], [298, -243, 0], [278, -252, 0], [258, -244, 0], [245, -224, 0], [241.5, -196, 0], [243, -160, 0], [246.5, -132, 0], [PY, -112, 0], [PY, -96, 0]], 4)
    .map(([y, z]) => { const low = y < 290 && z > -225; return [y, z, low ? 28.5 - 5.5 * st(-215, -150, z) - 6 * st(-165, -114, z) : 28.5, low ? 10 * st(-190, -118, z) : 0]; });
  const SEG = RP.slice(1).map((b, i) => { const a = RP[i]; return [a[0], a[1], b[0] - a[0], b[1] - a[1], (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, a[2], b[2] - a[2], a[3], b[3] - a[3]]; });
  const runner = t => (x, y, z) => { const ax = abs(x - P * max(0, min(3, round(x / P)))); if (y > 372 || z > -80) return 30; let d = 1e9;
    for (const s of SEG) { const py = y - s[0], pz = z - s[1], k = max(0, min(1, (py * s[2] + pz * s[3]) / s[4])); const ey = py - s[2] * k, ez = pz - s[3] * k, dx = max(0, ax - (s[7] + s[8] * k)); const e = hypot(dx, ey, ez) - (s[5] + s[6] * k) + t; const h = max(3 - abs(d - e), 0) / 3; d = min(d, e) - h * h * .75; } return d; };
  const plenum = t => (x, y, z) => { const k = st(18, -66, x), r = 40 - 5.5 * k - t; const d = hypot(y - (PLY + (TBY - PLY) * k), z - (PLZ + (TBZ - PLZ) * k)) - r; const e = x - (286 - t), h = max(26 - abs(d - e), 0) / 26; return max(max(d, e) + h * h * 6.5, -76 - x); };
  const rr2 = (u, v, hu, hv, r) => { const a = abs(u) - hu + r, b = abs(v) - hv + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
  const tFlange = (x, y, z) => { const a = rr2(y - TBY, z - TBZ, 42, 42, 9), b = max(-73 - x, x + 58); const A = a + 1.5, B = b + 1.5; return hypot(max(A, 0), max(B, 0)) + min(max(A, B), 0) - 1.5; };
  // pad for the air valve: a runs outwards from the plenum axis towards the cam cover and up
  const Q = Math.SQRT1_2, avA = (y, z) => (y - PLY) * Q + (z - PLZ) * Q, avB = (y, z) => (y - PLY) * Q - (z - PLZ) * Q;
  const avBox = (x0, x1, a0, a1, b0, b1, r) => { const f = S.box(x0, a0, b0, x1, a1, b1, r); return (x, y, z) => f(x, avA(y, z), avB(y, z)); };
  const avPt = (x, a, b) => [x, PLY + (a + b) * Q, PLZ + (a - b) * Q], avUp = [0, Q, Q];
  const railX = [21.4, 235];                                                             // rail posts
  const flange2 = S.U(8, S.box(-32, 239, BACK, 289, 260, -97, 2), S.box(194, 225, BACK, 234, 258, -97, 2), ...CX.map(x => S.box(x - 32, 230, BACK, x + 32, 270, -97, 2)),
    ...FB.map(([x, y]) => S.cyl([x, y, BACK - 1], [x, y, -96], 10.5, 1.5)), ...TOPB.map(([x], i) => S.cap([x, 282, -105], [x + [11, 0, 0, 0, -11][i], 258, -105], 7.5)), ...BOTB.map(([x]) => S.box(x - 9, 215, BACK, x + 9, 244, -97, 2)));
  const ribX = [21, 42.75, 64.5, 106.5, 128.25, 150, 192, 213.75, 235.5];
  const web = S.U(5, S.box(-6, 242, -190, 262, 247.5, -108, 2.2), ...ribX.map(x => S.box(x - 2, 233, -178, x + 2, 254, -108, 1.6)));
  // two straight tie ribs from the flange up to the plenum
  const tie = x => { const pl = S.plane(0, .69, .724, .69 * 268 + .724 * -106), lo = S.box(x - 3, 246, -200, x + 3, 316, -104, 2); return (X, y, z) => max(lo(X, y, z), y * .69 + z * .724 - (.69 * 277 + .724 * -112)); };
  const outer = S.U(12, S.U(11, plenum(0), runner(0)), tFlange,
    S.U(7, flange2, web, ...CX.map(x => S.cyl(iAt(x, -6), iAt(x, 18), 13, 1.5)), ...railX.map(x => S.cyl(iAt(x, -4, -14), iAt(x, 47, -14), 8.5, 1.2)), tie(railX[0]), tie(railX[1])),
    S.U(8, avBox(61, 135, 20, 46, -13, 34, 4)),
    S.box(113, 206, -153, 143, 246, -130, 4),                                          // support pad underneath
    S.box(30, 334, -240, 66, 362, -212, 5),                                            // cable bracket pad, upper outer side
    S.cyl([200, 350, -180], [200, 376, -160.5], 9, 2), S.cyl([262, 356, -176], [262, 372, -163], 8, 2), S.cyl([24, 356, -180], [24, 373, -168], 7, 2));
  const inner = S.U(14, plenum(WALL), runner(WALL));
  let man = cast(outer, [-76, 200, -286, 306, 392, -95], 3.6, 'castAl', .21).subtract(cast(inner, [-80, 220, -282, 300, 380, -99], 4.6, 'castAl', .3));
  const portCs = u2(slot(-10, PY, 10, PY, 12), circ(8, 0, PY + 11));
  const faceCut = [box(-60, 205, FACE, 320, 285, -90), exX(rect(-262, 262, -146, 382), -90, XF)];
  const holes = [...FB.map(([x, y]) => cylZ(-125, -90, 4.4, x, y)), ...FB.map(([x, y]) => cylZ(-126, BACK + .6, 9.2, x, y)),
    ...CX.map(x => T(exZ(portCs, -112, -95), x)), exZ(slot(200.5, 232.4, 227, 232.4, 4), -108, -95), cylZ(-108, -95, 6.5, 42.5, 250),
    ...CX.flatMap(x => [place(cylY(-20, 20, 7.6), iAt(x, 0), iD), place(cylY(12, 24, 10.1), iAt(x, 0), iD)]),
    ...railX.map(x => place(cylY(24, 60, 3.1), iAt(x, 0, -14), iD)), ...railX.map(x => place(cylY(46, 60, 10), iAt(x, 0, -14), iD)),
    ...[-33, 33].flatMap(a => [-33, 33].map(b => cylX(-80, -54, 4.1, TBY + a, TBZ + b))), exX(slot(TBZ - 12, TBY - 38, TBZ + 12, TBY - 38, 1.8), -80, -64),
    box(100, 200, -170, 156, 226, -150), ...[120.5, 135.5].map(x => cylZ(-160, -134, 4.1, x, 214)),
    ...[86, 114].flatMap(x => [place(cylY(28, 60, 3.1), avPt(x, 0, 26), avUp)]), ...[69, 129].map(x => place(cylY(28, 60, 3.1), avPt(x, 0, -6), avUp)), place(cylY(46, 70, 40, 0, 0), avPt(98, 0, 10), avUp).intersect(box(57, 330, -220, 139, 400, -100)),
    place(cylY(38, 60, 6), avPt(98, 0, 0), avUp),
    ...[[200, 350, -180, 26, -19.5], [262, 356, -176, 16, -13], [24, 356, -180, 17, -12]].map(([x, y, z, dy, dz]) => place(cylY(-6, 60, 3.4), [x, y, z], [0, dy, -dz])),
    ...[38, 58].map(x => place(cylY(-14, 14, 2.6), [x, 354, -236], [0, .6, -.8])), place(box(-20, 0, -30, 20, 12, 30), [48, 354.5, -235], [0, .6, -.8])];
  man = cut(man, fin(U(faceCut), 'machAl'), fin(U(holes), 'machAl'));
  // hose nipples pressed into the plenum
  const nip = (p, d, r = 5, h = 24) => place(cut(latheY([[-5, 3.4], [0, 3.4], [0, r], [h - 9, r], [h - 8, r + .9], [h - 3, r], [h, r - .6]], 28), cylY(-6, h + 1, r - 1.6)), p, d);
  const n1 = nrm([0, 26, 19.5]), n2 = nrm([0, 16, 13]), n3 = nrm([0, 17, 12]);
  man = U(man, fin(U(nip([200, 376, -160.5], n1, 5.5, 24), nip([262, 372, -163], n2, 5, 20), nip([24, 373, -168], n3, 4, 18)), 'zincYellow'));
  // cast mark on the second runner, read from outside
  { const h = 15, w = 7, st3 = 1.35, seg = (a, b) => slot(...a, ...b, st3), arc = (cx, cy, rx, ry, a0, a1) => { const p = []; for (let i = 0; i <= 8; i++) { const a = (a0 + (a1 - a0) * i / 8) * RAD; p.push([cx + rx * cos(a), cy + ry * sin(a)]); } return p.slice(1).map((q, i) => seg(p[i], q)); };
    const G = { B: [seg([0, 0], [0, h]), ...arc(2, h * .75, 4, h * .25, -90, 90), ...arc(2, h * .25, 5, h * .25, -90, 90), seg([0, 0], [2, 0]), seg([0, h / 2], [2, h / 2]), seg([0, h], [2, h])], P: [seg([0, 0], [0, h]), ...arc(2, h * .73, 5, h * .27, -90, 90), seg([0, h * .46], [2, h * .46]), seg([0, h], [2, h])], 1: [seg([3, 0], [3, h]), seg([3, h], [.6, h - 3])], 6: [...arc(3.4, h * .3, 3.4, h * .3, 0, 360), ...arc(6, h * .3, 6, h * .7, 180, 100)] };
    const cs = u2(['B', '6', '1', 'P'].flatMap((c, i) => G[c].map(q => q.translate(i * 11 - 19.5, -h / 2)))).scale([-1, 1]); const pr = T(exZ(cs, -300, -262), CX[1], 285);
    const skin = cast(S.off(runner(0), 1.2), [CX[1] - 26, 270, -290, CX[1] + 26, 300, -258], 1.9, 'castAl', .05); man = U(man, skin.intersect(fin(pr, 'castAl'))); }
  const mb = bolt({ d: 8, L: 28, af: 12, flange: 16.5, finish: 'zincYellow' });
  add('intake_manifold', [man, ...FB.map(([x, y]) => ({ geo: mb, at: frameY([x, y, BACK + .6], [0, 0, -1]) }))]);

  // ---------------- head gasket ----------------
  { const cs = roundCs(u2(rect(-32, 240, 289, 259), rect(196, 225, 232, 250), ...FB.map(([x, y]) => circ(9.5, x, y)), ...TOPB.map(([x], i) => h2(circ(7, x, 282), circ(7, x + [11, 0, 0, 0, -11][i], 256))), ...BOTB.map(([x]) => rect(x - 8, 215, x + 8, 242)), ...CX.map(x => h2(circ(9, x - 20, 239), circ(9, x + 20, 239), circ(9, x - 12, 263), circ(9, x + 12, 263)))), 3).simplify(.04);
    const g = exZ(cs, FACE, FACE + 1); add('intake_manifold_gasket', [fin(cut(g, ...CX.map(x => T(exZ(portCs.offset(.8, 'Round', 2, 24), -103, -98), x)), ...FB.map(([x, y]) => cylZ(-103, -98, 4.8, x, y)), exZ(slot(200.5, 232.4, 227, 232.4, 4.4), -103, -98), cylZ(-103, -98, 7, 42.5, 250)), 'gasket')]); }

  // ---------------- support to the block ----------------
  { const bx = 128, pth = spline([[204, -156], [194, -152], [180, -132], [166, -106], [152, -84], [138, -80]].map(([y, z]) => [bx, y, z]), 5), w = t => 13.5 + 4.5 * st(.1, .5, t) - 3 * sin(PI * st(.35, 1, t));
    const solidOf = (grow, dep, shift) => { const n = pth.length, sec = pth.map((p, i) => { const a = pth[max(0, i - 1)], b = pth[min(n - 1, i + 1)], d = nrm(b.map((v, j) => v - a[j])), ww = w(i / (n - 1)) - grow; return [[-ww, shift], [ww, shift], [ww, shift + dep], [-ww, shift + dep]].map(([u, v]) => [p[0] + u, p[1] - d[2] * v, p[2] + d[1] * v]); }); return U(...sec.slice(1).map((q, i) => L.Manifold.hull([...sec[i], ...q]))); };
    let s = cut(solidOf(0, 10, 0), solidOf(3, 20, 3)); const top = exZ(roundCs(rect(bx - 13.8, 196, bx + 13.8, 224), 5), -158, -150, .8), foot = exZ(roundCs(rect(bx - 17, 134, bx + 17, 166), 7), -84, -74, .8);
    s = U(s, solidOf(11.6, 8, 1), top, foot).subtract(box(90, 190, -150, 170, 240, -100)).subtract(box(90, 90, -74, 170, 240, -40));
    s = cut(fin(s, 'castAl'), fin(U(...[120.5, 135.5].flatMap(x => [cylZ(-170, -140, 4.4, x, 214), cylZ(-175, -157.4, 7.4, x, 214)]), cylZ(-100, -60, 5.4, bx, 150), cylZ(-110, -83.4, 10, bx, 150)), 'machAl'));
    const b = bolt({ d: 8, L: 20, af: 10, flange: 14, finish: 'zincYellow' }), b2 = bolt({ d: 10, L: 26, af: 14, flange: 18, finish: 'zincYellow' });
    add('intake_manifold_support', [s, ...[120.5, 135.5].map(x => ({ geo: b, at: frameY([x, 214, -157.4], [0, 0, -1]) })), { geo: b2, at: frameY([bx, 150, -83.4], [0, 0, -1]) }]); }

  // ---------------- throttle body ----------------
  const XG = XF - 1, SX = -103;                                                        // shaft station
  { const sq = roundCs(rect(TBZ - 42, TBY - 42, TBZ + 42, TBY + 42), 8.9).simplify(.04);
    const scr = [-33, 33].flatMap(a => [-33, 33].map(b => [TBY + a, TBZ + b]));
    add('throttle_body_gasket', [fin(cut(exX(sq, XG, XF), cylX(-75, -65, 28.5, TBY, TBZ), ...scr.map(([y, z]) => cylX(-75, -65, 4.4, y, z)), exX(slot(TBZ - 12, TBY - 38, TBZ + 12, TBY - 38, 2.2), -75, -65)), 'gasket')]);
    const f = S.U(6, (x, y, z) => { const a = rr2(y - TBY, z - TBZ, 42, 42, 9) + 1.2, b = max(-82 - x, x - XG - 3) + 1.2; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - 1.2; },
      S.cyl([-124, TBY, TBZ], [-70, TBY, TBZ], 35.5, 4), S.cyl([-145, TBY, TBZ], [-110, TBY, TBZ], 31.8, 1), S.cyl([-143, TBY, TBZ], [-139, TBY, TBZ], 33.6, 1.6),
      S.cyl([SX, TBY, TBZ - 45], [SX, TBY, TBZ + 40], 11, 1.5), S.box(-122, 279 - 4, TBZ - 30, -74, 300, TBZ + 28, 4), S.box(-119, 330, TBZ - 24, -82, 357, TBZ + 18, 5),
      S.box(-142, 318, -249, -120, 328, -232, 2.5), S.cyl([-104, 345, TBZ + 8], [-104, 364, TBZ + 8], 7, 1.5), S.box(-116, 304, TBZ + 26, -90, 340, TBZ + 36, 3), S.box(-133, 315, TBZ + 26, -73.5, 329, TBZ + 36.5, 3));
    let tb = cast(f, [-149, 270, -256, -66, 368, -158], 3, 'castAl', .09);
    const bore = latheX([[-150, 30.4], [-145.2, 30.2], [-142, 28.4], [-134, 27.5], [-60, 27.5]], 72);
    tb = cut(tb, fin(U(T(bore, 0, TBY, TBZ), box(XG, 260, -260, -50, 380, -140), box(-160, 250, -260, -60, 279, -140), ...scr.map(([y, z]) => cylX(-95, -60, 4.35, y, z)), ...scr.map(([y, z]) => cylX(-120, -81.5, 7.9, y, z)),
      cylZ(-270, -150, 4.08, SX, TBY), box(-150, 295, TBZ + 36, -69, 350, -140), cylZ(TBZ + 24, -150, 2.05, SX - 24, TBY), cylZ(TBZ + 24, -150, 2.05, SX + 24, TBY), box(-150, 328, -260, -118, 340, -237), exX(slot(TBZ - 12, TBY - 38, TBZ + 12, TBY - 38, 1.8), -88, -60), exY(slot(-108, TBZ - 14, -90, TBZ - 14, 5), 270, 288), exY(slot(-108, TBZ + 12, -90, TBZ + 12, 5), 270, 288), cylY(356, 370, 3, -104, TBZ + 8)), 'machAl'));
    // linkage: spindle, butterfly, half-moon cable wheel, all one moving piece
    const sp = cylZ(-264, -160, 4, SX, TBY), disc = T(place(latheY([[-.8, 27.1], [-.2, 27.36], [.2, 27.36], [.8, 27.1]], 72), [0, 0, 0], [cos(4 * RAD), sin(4 * RAD), 0]), SX, TBY, TBZ);
    const pie = []; for (let a = -178; a <= 38; a += 6) pie.push([31 * cos(a * RAD), 31 * sin(a * RAD)]); const wh = roundCs(u2(L.poly(pie).subtract(u2(slot(4, -17, 14, -14, 5), slot(-14, -14, -8, -18, 4))), circ(12), h2(circ(5, 0, -1), circ(4, -32, 0))), 1);
    const groove = L.toY(L.latheRing([[1.5, 29.6], [1.5, 34], [4.5, 34], [4.5, 29.6]], 72)); // cable groove
    let wheel = cut(T(L.prism(wh, 6, .5), 0, 0, -262), T(groove.transform(L.rotX(-90 * RAD)), 0, 0, -262 + 6)); wheel = T(wheel, SX, TBY);
    const nutz = T(L.prism(hexCs(12), 5, .5), SX, TBY, -267);
    const link = U(cut(fin(U(sp), 'steel'), box(-140, 200, -400, 0, 202, -399)), fin(disc, 'brass'), fin(wheel, 'zincYellow'), fin(nutz, 'zincYellow'), fin(U(...[-13, 13].map(z => T(cylX(-107, SX - 3, 3, 0, 0, 16), 0, TBY, TBZ + z))), 'brass'));
    const spr = T(coil(6.6, 27, 1.9, 2.4, { n: 6 }).transform(L.rotX(-90 * RAD)), SX, TBY, -249.2);
    const tbolt = bolt({ d: 8, L: 26, af: 12, flange: 15.4, finish: 'zincYellow' });
    add('throttle_body', [tb, link, fin(spr, 'steel'), ...scr.map(([y, z]) => ({ geo: tbolt, at: frameY([-81.5, y, z], [-1, 0, 0]) }))]);
    // dashpot: gold vacuum can on a sheet bracket, plunger resting on the wheel's arm
    const dx = -131, dz = -260, by = 328;
    const can = latheY([[2, 7], [2, 14], [4, 17.5], [9, 18], [9, 19.6], [11.4, 19.6], [11.4, 18], [15, 17], [19, 13], [20.5, 6], [27, 5.2], [28, 2.5], [33, 2.5]], 48);
    const brk = cut(exY(roundCs(h2(rect(-141, -248, -121, -238), circ(13, dx, dz)), 3), by, by + 2, .3), cylY(320, 335, 3.3, dx, dz)), plg = latheY([[-1.9, 2.5], [-1.2, 3], [3, 3], [3, 4], [2.5, 4]].slice(0, 3), 20);
    add('throttle_dashpot', [U(fin(T(can, dx, by, dz), 'zincYellow'), fin(brk, 'zincYellow'), fin(T(plg, dx, by, dz), 'steel'), fin(T(bolt({ d: 5, L: 6, af: 8, head: 3.5 }), -131, by + 2, -243), 'steel'))]);
    // throttle position switch on the engine side
    const zt = TBZ + 36; let t = U(exZ(roundCs(u2(circ(19), rect(-15, -17, 15, 19), slot(-24, 0, 24, 0, 6)), 2.5), 0, 13, 1), exZ(circ(13), 13, 15.5, .6), exZ(roundCs(rect(-11, 14, 11, 32), 2), 1.5, 12, .8)); t = cut(t, exZ(rect(-8.5, 26, 8.5, 34), 3.5, 10), cylZ(-1, 6, 4.1), cylZ(-1, 20, 2.3, -24, 0), cylZ(-1, 20, 2.3, 24, 0));
    const ts = bolt({ d: 4, L: 10, af: 7, head: 3, washer: 9, finish: 'steel' });
    add('throttle_position_sensor', [T(fin(t, 'plastic'), SX, TBY, zt), ...[-24, 24].map(x => ({ geo: ts, at: frameY([SX + x, TBY, zt + 13], [0, 0, 1]) }))]);
    // idle valve under the body
    const ic = S.U(6, S.box(-120, 251, TBZ - 28, -77, 283, TBZ + 26, 5), S.cyl([-124, 262, -190], [-84, 262, -190], 18.5, 2), S.cyl([-100, 262, -216], [-100, 262, -244], 6, 1), S.cyl([-88, 258, -188], [-88, 258, -168], 6, 1));
    let iv = cast(ic, [-128, 240, -248, -72, 286, -164], 3, 'castAl', .09); iv = cut(iv, fin(U(box(-150, 279, -260, -60, 300, -150), exY(slot(-108, TBZ - 14, -90, TBZ - 14, 5), 266, 281), exY(slot(-108, TBZ + 12, -90, TBZ + 12, 5), 266, 281)), 'machAl'));
    const pn = (p, d, l) => fin(place(cut(latheY([[-3, 4], [l - 7, 4], [l - 6, 4.9], [l - 2, 4], [l, 3.6]], 24), cylY(-1, l + 1, 2.8)), p, d), 'zincYellow');
    const sol = fin(U(latheX([[-152, 13], [-150.5, 15], [-146, 15], [-146, 17.5], [-124, 17.5], [-124, 16]], 48), T(exY(roundCs(rect(-146, -8, -132, 8), 2), -30, -12, .8))), 'plastic');
    add('idle_air_control_valve', [U(iv, pn([-100, 262, -244], [0, 0, -1], 20), pn([-88, 258, -168], [0, 0, 1], 18), T(sol, 0, 262, -190))]); }

  // ---------------- warm-up air valve on the plenum ----------------
  { const c = [0, avPt(0, 66, 0)[1], avPt(0, 66, 0)[2]], A = [77, c[1], c[2]], B = [121, c[1], c[2]];
    const w = (x, a, b) => avPt(x, a, b); const f = S.U(7, S.cyl(A, B, 19, 3), avBox(63, 133, 45, 53, -12, 34, 2.5), ...[86, 114].map(x => S.cyl(w(x, 45, 26), w(x, 72, 26), 8, 5)), ...[86, 114].map(x => avBox(x - 6, x + 6, 50, 73, 4, 28, 4)), ...[69, 129].map(x => S.cyl(w(x, 45, -6), w(x, 54, -6), 7, 1.5)),
      S.cyl([60, c[1] + 4, c[2] + 5], [84, c[1] + 4, c[2] + 5], 9, 1.5), S.cyl([66, c[1] - 9, c[2] + 9], [84, c[1] - 9, c[2] + 9], 6.5, 1), S.cyl([66, c[1] + 10, c[2] - 9], [84, c[1] + 10, c[2] - 9], 6.5, 1));
    let v = cast(f, [54, 330, -190, 140, 402, -122], 3, 'castAl', .09);
    v = cut(v, fin(U(place(cylY(20, 46, 60), avPt(98, 0, 10), avUp), ...[86, 114].map(x => place(cylY(40, 62, 3.6), avPt(x, 0, 26), avUp)), ...[86, 114].map(x => place(cylY(62, 90, 6.2), avPt(x, 0, 26), avUp)), ...[69, 129].map(x => place(cylY(40, 60, 3.6), avPt(x, 0, -6), avUp)), place(cylY(40, 58, 6), avPt(98, 0, 0), avUp)), 'machAl'));
    const cap = latheX([[121, 17], [122, 17], [124.5, 15.5], [126, 12]], 40);
    const hx = (x1, dy, dz, r, l) => T(cut(latheX([[x1 - l, r - .5], [x1 - l + 2, r], [x1 - l + 6, r + 1], [x1 - l + 7, r], [x1 + 3, r]], 28), cylX(x1 - l - 1, x1 + 2, r - 1.5)), 0, c[1] + dy, c[2] + dz);
    v = U(v, fin(T(cap, 0, c[1], c[2]), 'zinc'), fin(U(hx(60, 4, 5, 6.5, 22), hx(66, -9, 9, 4.2, 20), hx(66, 10, -9, 4.2, 20)), 'zincYellow'));
    const s1 = bolt({ d: 6, L: 26, af: 10, head: 5, finish: 'zincYellow' }), s2 = bolt({ d: 6, L: 18, af: 10, head: 4, finish: 'zincYellow' });
    add('air_valve', [v, ...[86, 114].map(x => ({ geo: s1, at: frameY(avPt(x, 62, 26), avUp) })), ...[69, 129].map(x => ({ geo: s2, at: frameY(avPt(x, 54, -6), avUp) }))]); }

  // ---------------- injectors and rail (all along the injector line) ----------------
  { const body = fin(latheY([[0, 2.6], [.4, 3.2], [4, 3.4], [4.4, 6], [5, 6.35], [18, 6.35], [18, 9.4], [18.6, 9.9], [22, 9.9], [22, 9], [23.2, 9], [23.2, 10.6], [24, 11], [38, 11], [39, 10.4], [39, 8.4]], 40), 'steel');
    const up = fin(U(latheY([[39, 8.4], [39.6, 9], [52, 9], [53.5, 7.5], [54, 6]], 36), (() => { const d = nrm([.8, .45, .6]); return cut(U(place(exY(roundCs(rect(-6, -4.5, 6, 4.5), 1.5), 5, 26, .6), [0, 45, 0], d), place(exY(roundCs(rect(-7.4, -6, 7.4, 6), 2), 14, 25, .6), [0, 45, 0], d)), place(exY(roundCs(rect(-5.6, -4.2, 5.6, 4.2), 1), 17, 27), [0, 45, 0], d)); })()), 'plastic');
    const neck = fin(cut(latheY([[53, 6], [55, 6], [55, 5.4], [65, 5.4], [65, 6.6], [66, 6.6], [66, 4.6], [70.4, 4.6], [70.4, 6.6], [73.2, 6.6], [74, 6]], 36), cylY(56, 80, 2.6)), 'steel');
    const inj = U(body, up, neck); add('fuel_injectors', CX.map(x => ({ geo: inj, at: iF(x) })));
    const lo = fin(cut(latheY([[12, 9.4], [12.6, 10.05], [14, 10.05], [14.6, 9.7], [15.4, 9.7], [16, 10.05], [17.4, 10.05], [18, 9.4]], 40), cylY(11, 19, 6.37)), 'rubber'); add('injector_seals_lower', CX.map(x => ({ geo: lo, at: iF(x) })));
    const o = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; o.push([6.05 * cos(a), 68.2, 6.05 * sin(a)]); } const hi = fin(cut(latheY([[66.6, 6.9], [67.4, 7.45], [69, 7.45], [69.8, 6.9]], 40), cylY(60, 75, 4.62)), 'rubber'); add('injector_seals_upper', CX.map(x => ({ geo: hi, at: iF(x) })));
    // rail: chamfered square bar with a drilled gallery, four cups, two bolted lugs
    const R0 = -26, R1 = 280, sR = 83, LOC = iF(0); const bar = exX(h2(rect(-8, sR - 5, 8, sR + 5), rect(-5, sR - 8, 5, sR + 8)), R0, R1, 1);
    const cups = CX.map(x => T(latheY([[62.5, 9.2], [63, 9.8], [66, 9.8], [67, 9.2], [80, 9.2]], 36), x));
    const lug = railX.map(x => U(exY(roundCs(h2(circ(8, x, -14), rect(x - 9.5, -7, x + 9.5, 2)), 1.5), 51, 56, .5), exY(roundCs(rect(x - 9.5, -6.5, x + 9.5, -1), 1.5), 53, 80, .5)));
    let rail = fin(U(bar, cups, lug), 'zincYellow'); rail = cut(rail, fin(U(T(cylX(-40, 300, 4.5), 0, sR), ...CX.map(x => cylY(60, 75, 7.5, x)), ...CX.map(x => cylY(70, 84, 3, x)), ...railX.map(x => cylY(40, 60, 3.3, x, -14))), 'machAl'));
    const front = fin(T(cut(latheX([[-50, 4.8], [-48, 5.4], [-44, 6.2], [-43, 5.4], [-34, 5.4], [-34, 8], [-27, 8], [-26, 6]], 32), cylX(-60, -20, 3.4)), 0, sR), 'zincYellow'); const hx = fin(T(exX(hexCs(17), -33, -26, .6), 0, sR), 'zincYellow');
    rail = U(rail, cut(U(front, hx), fin(T(cylX(-60, -20, 3.4), 0, sR), 'machAl'))); add('fuel_rail', [{ geo: rail, at: LOC }]);
    const ins = fin(cut(latheY([[47 - .0 - 1, 8], [46.6, 8.4], [50.4, 8.4], [51, 8]].map(([a, b]) => [a, b]), 32), cylY(40, 60, 3.4)), 'plastic'); add('fuel_rail_insulators', railX.map(x => ({ geo: ins, at: mul(LOC, tr(x, 0, -14)) })));
    const rb = bolt({ d: 6, L: 24, af: 10, head: 4.5, flange: 12, finish: 'zincYellow' }); add('fuel_rail_bolts', railX.map(x => ({ geo: rb, at: mul(LOC, tr(x, 56, -14)) })));
    // pressure regulator on the rear end
    const off = -11, fl = exX(roundCs(u2(h2(circ(10), circ(12, off)), h2(circ(6, 9, 12), circ(6, off - 9, -12))), 2), 280, 283.5, .4), can = T(latheX([[283, 12], [286, 12], [288, 16.5], [297, 17.4], [297, 19], [300, 19], [300, 17], [306, 15.6], [309, 11], [309.5, 5]], 48), 0, 0, off);
    let reg = fin(U(cut(fl, cylX(270, 290, 3.1, 12, 9), cylX(270, 290, 3.1, -12, off - 9)), can), 'zincYellow'); const nz = fin(T(cut(latheX([[308, 2.6], [320, 2.6], [321, 3.3], [324, 2.6]], 20), cylX(309, 330, 1.4)), 0, 0, off), 'steel');
    const ret = fin(tube(bend([[292, -13, off], [292, -30, off], [292, -34, off - 26]], 9), 4.4, 3.2, { n: 16 }), 'zincYellow');
    add('fuel_pressure_regulator', [{ geo: U(reg, nz, ret), at: mul(LOC, tr(0, sR, 0)) }]); }
}
