// Intake side: manifold, throttle body, idle and warm-up air valves, fuel rail and injectors.
import { sculpt } from './cover.mjs'; // edge-collapse simplifier: fewer triangles, cleaner rims
export default function ({ D, V, L, add, parts }) {
  const { fin, U, cut, T, S, circ, rect, u2, h2, roundCs, slot, hexCs, exX, exY, exZ, latheX, latheY, ringX, cylX, cylY, cylZ, box, bolt, nut, stud, washerY, coil, sweep, bend, spline, tube, frameY, tr, mul, nrm, place, RAD } = L;
  // Heads come from the shared catalogue; sizes and Mazda numbers from research/fasteners.json. Lengths marked * have no source: INFERRED from the stack-up.
  const fb = (d, L) => bolt({ d, L, af: { 6: 10, 8: 12, 10: 14 }[d], flange: { 6: 14, 8: 17.5, 10: 21 }[d], finish: 'zinc' }), nut8 = nut({ d: 8, af: 12, flange: 17.5, finish: 'zinc' }); // nut 99940-0801
  const cast = (f, b, e, m, t) => sculpt(L, f, b, e, m, t);
  const { hypot, min, max, abs, sin, cos, PI, round } = Math;
  const CX = D.cylX, P = CX[1] - CX[0], PY = 249, FACE = -100.5, BACK = -113, KX = P / 85.5, kx = a => a.map(x => x * KX);   // head flange: machined face behind a 0.5 mm gasket, and outer side. Bolt places were read on a pitch of 85.5; the Ajusa gasket confirms them on 86 within half a millimetre
  const TOPB = kx([-34.4, 42.5, 128.25, 214, 290.9]).map(x => [x, 282.8]), BOTB = kx([8.9, 89.9, 166.6, 247.6]).map(x => [x, 214.5]), FB = [...TOPB, ...BOTB];
  const PLY = 330, PLZ = -200, TBY = 304, TBZ = -215, XF = -70;                      // plenum axis; throttle axis (lower and further out: engine bay photos eng1, eng2, eng3); throttle face
  const WALL = 5, st = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // injector line: s runs from the nozzle tip up to the rail
  const iD = nrm([0, .97, -.242]), iO = [0, 258, -111], iAt = (x, s, w = 0) => [x, iO[1] + iD[1] * s - iD[2] * w, iO[2] + iD[2] * s + iD[1] * w]; // w > 0 leans to the head
  const iF = (x, s = 0, w = 0) => frameY(iAt(x, s, w), iD);

  // ---------------- manifold casting ----------------
  // runner centreline in the (y, z) plane with its radius; near the head it widens into the 44 x 24 port
  const RP = spline([[322, -207, 0], [308, -221, 0], [290, -234, 0], [271, -239, 0], [255, -231, 0], [247, -212, 0], [247, -190, 0], [250, -163, 0], [251, -136, 0], [PY, -112, 0], [PY, -96, 0]], 4)
    .map(([y, z]) => { const low = y < 270 && z > -228; return [y, z, low ? 27 - 5 * st(-215, -160, z) - 5 * st(-165, -118, z) : 27, low ? 10 * st(-190, -118, z) : 0]; });
  const SEG = RP.slice(1).map((b, i) => { const a = RP[i]; return [a[0], a[1], b[0] - a[0], b[1] - a[1], (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, a[2], b[2] - a[2], a[3], b[3] - a[3]]; });
  const runner = t => (x, y, z) => { const ax = abs(x - P * max(0, min(3, round(x / P)))); if (y > 372 || z > -80) return 30; let d = 1e9;
    for (const s of SEG) { const py = y - s[0], pz = z - s[1], k = max(0, min(1, (py * s[2] + pz * s[3]) / s[4])); const ey = py - s[2] * k, ez = pz - s[3] * k, dx = max(0, ax - (s[7] + s[8] * k)); const e = hypot(dx, ey, ez) - (s[5] + s[6] * k) + t; const h = max(3 - abs(d - e), 0) / 3; d = min(d, e) - h * h * .75; } return d; };
  const rr2 = (u, v, hu, hv, r) => { const a = abs(u) - hu + r, b = abs(v) - hv + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
  // the log: broad, flat topped, running nearly the full head; at the front it drops, swings out and slims to a round neck
  const plenum = t => (x, y, z) => { const k = st(45, -68, x), d = rr2(y - PLY - (TBY - PLY) * k, z - PLZ - (TBZ - PLZ) * k, 38 - 3.5 * k - t, 43 - 8.5 * k - t, 30 + 4.5 * k - t); const e = x - (CX[3] + 30.5 - t), h = max(20 - abs(d - e), 0) / 20; return max(max(d, e) + h * h * 5, -76 - x); };
  const tFlange = (x, y, z) => { const a = rr2(y - TBY + 3, z - TBZ, 43, 43, 9), b = max(-73 - x, x + 58); const A = a + 1.5, B = b + 1.5; return hypot(max(A, 0), max(B, 0)) + min(max(A, B), 0) - 1.5; };
  const TB = [[30, -31], [30, 31], [-33, -35.5], [-33, 35.5]], TBS = o => u2(slot(TBZ - 5.5, o - 36.4, TBZ + 5.5, o - 36.4, 3.5), slot(TBZ + 20.5, o - 39, TBZ + 20.5, o - 28.5, 2), h2(circ(4, TBZ - 21, o - 38), circ(4, TBZ - 21, o - 31), circ(3, TBZ - 26, o - 29))); // four bolts and the air slots under the bore, from the throttle axis [y, z]: factory figure 05U0FX-110 scaled on the 55 bore
  // pad for the air valve: a runs outwards from the plenum axis towards the cam cover and up
  const Q = Math.SQRT1_2, AO = 1.5, avA = (y, z) => (y - PLY) * Q + (z - PLZ) * Q - AO, avB = (y, z) => (y - PLY) * Q - (z - PLZ) * Q;
  const avBox = (x0, x1, a0, a1, b0, b1, r) => { const f = S.box(x0, a0, b0, x1, a1, b1, r); return (x, y, z) => f(x, avA(y, z), avB(y, z)); };
  const avPt = (x, a, b) => [x, PLY + (a + AO + b) * Q, PLZ + (a + AO - b) * Q], avUp = [0, Q, Q];
  // support stay: its bolt goes down through a lug under runner 1 along uS, clear of the runner; the foot sits on the block just above the sump rail (B-80, figures 247 and 248; catalogue 1300)
  const uS = [0, cos(25 * RAD), -sin(25 * RAD)], sAt = (x, h, o = 147) => [x, o * -sin(25 * RAD) + h * uS[1], o * -cos(25 * RAD) + h * uS[2]], LUGX = 13, LUG0 = 290, LUG1 = 317, FOOT = [78, 3, -116.5];
  const LOW = [[68.4, 28], [138.8, 22]], STR = kx([85, 119]);                                  // air valve: lower screws, straps
  const railX = kx([21.5, 235]), RW = -12.6, POST = 67; // rail posts: offset towards the plenum, top along the injector line
  //                                                            // rail posts
  const flange2 = S.U(8, S.box(-32, 239, BACK, 290.5, 260, -97, 2), S.box(CX[2] + 17, 225, BACK, CX[2] + 68, 258, -97, 2), ...CX.map(x => S.box(x - 32, 230, BACK, x + 32, 270, -97, 2)),
    ...FB.map(([x, y]) => S.cyl([x, y, BACK - 1], [x, y, -96], 9.7, 1.5)), ...TOPB.map(([x], i) => S.cap([x, 282, -105], [x + [11, 0, 0, 0, -11][i], 258, -105], 7.5)), ...BOTB.map(([x]) => S.box(x - 9, 215, BACK, x + 9, 244, -97, 2)));
  const ribX = kx([21, 42.75, 64.5, 106.5, 128.25, 150, 192, 213.75, 235.5]);
  const web = S.U(5, S.box(-6, 242, -190, CX[3] + 6, 247.5, -108, 2.2), ...ribX.map(x => S.box(x - 2, 233, -178, x + 2, 254, -108, 1.6)));
  // two straight tie ribs from the flange up to the plenum
  const tie = x => { const pl = S.plane(0, .69, .724, .69 * 268 + .724 * -106), lo = S.box(x - 3, 246, -200, x + 3, 316, -104, 2); return (X, y, z) => max(lo(X, y, z), y * .69 + z * .724 - (.69 * 268 + .724 * -112)); };
  // hose nipples as [seat, direction, radius, length, boss radius, boss length]: PCV hose behind the air valve, regulator vacuum, brake servo at the rear end, throttle vacuum on the neck
  const NIP = [[[173, 376, -176], nrm([0, .92, .39]), 5.5, 24, 9.5, 24], [[215.2, 372, -176], nrm([0, .92, .39]), 3.4, 16, 7.5, 20], [[295.5, 340, -204], [1, 0, 0], 7.5, 24, 10.5, 24], [[-44, 346, -217], nrm([.25, .93, -.27]), 3.2, 16, 6, 18],
    [[-37, 246, -116], nrm([-.45, -.42, -.79]), 4.3, 22, 8, 16, 14]]; // last: coolant outlet at the front end of the flange (catalogue 1370, point X; manual F-97)
  const outer = S.U(10, S.U(7, plenum(0), runner(0)), tFlange,
    S.U(7, flange2, web, ...CX.map(x => S.cyl(iAt(x, -6), iAt(x, 18), 13, 1.5)), ...railX.map(x => S.cyl(iAt(x, -4, RW), iAt(x, POST + 1, RW), 8.5, 1.2)), tie(railX[0]), tie(railX[1])),
    S.U(12, avBox(60, 147, 20, 46, -13, 37, 4), S.cap(avPt(14, 24, 6), avPt(76, 33, 8), 8, 16)),
    ...[LUGX, 76].map(x => S.U(5, S.cyl(sAt(x, LUG0 - 4), sAt(x, LUG1 + 3), 13, 1.5), S.cap(sAt(x, LUG0 + 12, 138), sAt(x, LUG0 + 14, 122), 10, 14))),  // two like lugs, under runners 1 and 2; the stay uses the front one
    S.box(31, 304, -265, 55, 346, -225, 3),                                            // cable bracket pad, standing out between runners 1 and 2 (eng1, eng2)
    ...NIP.map(([p, d, , , q, l]) => S.cyl(p.map((v, i) => v - d[i] * l), p, q, 2)));
  const inner = S.U(6, plenum(WALL), runner(WALL));
  let man = cast(outer, [-76, 200, -286, 306, 392, -95], 3.1, 'castAl', .1).subtract(cast(inner, [-80, 220, -282, 300, 380, -99], 4, 'castAl', .2));
  const portCs = roundCs(u2(slot(-9.5, PY, 9.5, PY, 13), rect(-9.5, PY, 9.5, PY + 22)), 3);                  // 45 wide; oval 26 high, notch 19 wide standing 9 above it
  const faceCut = [box(-60, 195, FACE, 320, 300, -80), exX(rect(-262, 250, -146, 382), -90, XF)];
  const holes = [...FB.map(([x, y]) => cylZ(-125, -90, 4.4, x, y)), ...FB.map(([x, y]) => cylZ(-126, BACK + .6, 9.2, x, y)),
    cylZ(-150, BACK - 2, 11.2, ...TOPB[1]), ...CX.map(x => T(exZ(portCs, -114, -95), x)), exZ(slot(CX[2] + 24, 233, CX[2] + 61, 233, 4.6), -108, -95), cylZ(-108, -95, 6.6, CX[1] / 2, PY),
    ...CX.flatMap(x => [place(cylY(-20, 20, 5.6), iAt(x, 0), iD), place(cylY(12, 24, 7.65), iAt(x, 0), iD), place(cylY(18, 40, 13.5), iAt(x, 0), iD)]),
    ...railX.map(x => place(U(cylY(POST - 18.5, POST + 9, 4.05), cylY(POST, POST + 40, 10.4)), iAt(x, 0, RW), iD)),
    ...TB.map(([a, b]) => cylX(-80, -52, 4.1, TBY + a, TBZ + b)), exX(TBS(TBY), -80, -64),
    ...[LUGX, 76].flatMap(x => [place(cylY(-30, 0, 22), sAt(x, LUG0), uS), place(cylY(0, 40, 12.8), sAt(x, LUG1), uS), place(cylY(-20, 60, 5.4), sAt(x, LUG0), uS)]),
    ...STR.map(x => place(cylY(28, 60, 3.1), avPt(x, 0, 26), avUp)), ...LOW.map(([x, b]) => place(cylY(28, 60, 3.1), avPt(x, 0, b), avUp)), place(box(-43.5, 45.95, -40, 46.5, 70, 40), avPt(102, 0, 10), avUp).intersect(box(57, 330, -220, 158, 400, -100)),
    place(cylY(34, 60, 6), avPt(102, 0, 0), avUp),
    ...NIP.map(([p, d, q, , , , w = 34]) => place(cylY(-w, 10, q * .62), p, d)),
    ...[315, 335].map(y => cylZ(-280, -248, 3.1, 43, y)), box(20, 290, -280, 57.5, 352, -263.5)];
  man = cut(man, fin(U(faceCut), 'machAl'), fin(U(holes), 'machAl'));
  // hose nipples pressed into the plenum
  const nip = (p, d, r = 5, h = 24) => place(cut(latheY([[-5, min(r, 3.4)], [0, min(r, 3.4)], [0, r], [h - 9, r], [h - 8, r + .9], [h - 3, r], [h, r - .6]], 28), cylY(-6, h + 1, r < 4.6 ? r - 1.3 : r - 1.6)), p, d);
  man = U(man, fin(U(NIP.map(([p, d, q, l]) => nip(p, d, q, l))), 'zinc'));
  // cast mark on the second runner, read from outside
  { const h = 15, w = 7, st3 = 1.35, seg = (a, b) => slot(...a, ...b, st3), arc = (cx, cy, rx, ry, a0, a1) => { const p = []; for (let i = 0; i <= 8; i++) { const a = (a0 + (a1 - a0) * i / 8) * RAD; p.push([cx + rx * cos(a), cy + ry * sin(a)]); } return p.slice(1).map((q, i) => seg(p[i], q)); };
    const G = { B: [seg([0, 0], [0, h]), ...arc(2, h * .75, 4, h * .25, -90, 90), ...arc(2, h * .25, 5, h * .25, -90, 90), seg([0, 0], [2, 0]), seg([0, h / 2], [2, h / 2]), seg([0, h], [2, h])], P: [seg([0, 0], [0, h]), ...arc(2, h * .73, 5, h * .27, -90, 90), seg([0, h * .46], [2, h * .46]), seg([0, h], [2, h])], 1: [seg([3, 0], [3, h]), seg([3, h], [.6, h - 3])], 6: [...arc(3.4, h * .3, 3.4, h * .3, 0, 360), ...arc(6, h * .3, 6, h * .7, 180, 100)] };
    const cs = u2(['B', '6', '1', 'P'].flatMap((c, i) => G[c].map(q => q.translate(i * 11 - 19.5, -h / 2)))).scale([-1, 1]); const pr = T(exZ(cs, -300, -250), CX[1], 274);
    const skin = cast(S.off(runner(0), 1.2), [CX[1] - 26, 260, -290, CX[1] + 26, 289, -250], 1.9, 'castAl', .06); man = U(man, skin.intersect(fin(pr, 'castAl'))); }
  
  // Head joint: bolts M8x30 (99794-0830) and studs with flange nuts (99940-0801). The catalogue gives no count per kind: studs at the two outer top places are INFERRED, stud length too.
  // Throttle joint: bolts M8x60 (99794-0860) and studs with the same nut; two and two is INFERRED. The studs stay in the plenum flange.
  const ENDS = [TOPB[0], TOPB[4]], sd8 = L0 => fin(U(cylY(0, 1, 3.4, 0, 0, 16), cylY(1, L0 - 14, 3.98, 0, 0, 16), T(stud(8, 15), 0, L0 - 15, 0)), 'zinc'), s70 = sd8(70), atF = ([x, y]) => frameY([x, y, BACK + .6], [0, 0, -1]);
  add('intake_manifold', [man, ...FB.filter(b => !ENDS.includes(b)).map(b => ({ geo: fb(8, 30), at: atF(b) })), ...ENDS.map(b => ({ geo: nut8, at: atF(b) })),
    ...TB.slice(2).map(([a, b]) => ({ geo: s70, at: frameY([-55, TBY + a, TBZ + b], [-1, 0, 0]) }))]);

  // ---------------- head gasket ----------------
  { const wide = roundCs(u2(slot(-10, PY - 1, 10, PY - 1, 12.4), circ(10.4, 0, PY + 20), h2(circ(9, -9, PY + 6), circ(9, 9, PY + 6), circ(8, 0, PY + 16))), 3); // opening 44.8 wide and about 43 high, larger than the port behind it
    const cs = roundCs(u2(...CX.map(x => wide.offset(7.6, 'Round', 2, 24).translate(x, 0)), rect(-10, PY - 9, CX[3] + 10, PY + 5), h2(circ(14.5, CX[1] / 2, PY), circ(9, CX[1] / 2 - 16, PY - 1), circ(9, CX[1] / 2 + 16, PY - 1)), ...FB.map(([x, y]) => circ(9.3, x, y)), ...TOPB.map(([x], i) => h2(circ(6.6, x, 282), circ(6.6, x + [12, 0, 0, 0, -12][i], 254))), ...BOTB.map(([x]) => h2(circ(7.5, x, 215), circ(7.5, x, 240))), L.poly([[BOTB[1][0] - 4, 206.5], [BOTB[2][0] + 4, 206.5], [CX[2] - 4, 240], [CX[1] + 4, 240]]), slot(CX[2] + 24, 233, CX[2] + 61, 233, 11), rect(CX[2] + 14, 233, CX[3] - 14, 246)), 2.4).simplify(.04);
    const g = exZ(cs, FACE, -100); add('intake_manifold_gasket', [fin(cut(g, ...CX.map(x => T(exZ(wide, -103, -98), x)), ...FB.map(([x, y]) => cylZ(-103, -98, 4.8, x, y)), exZ(slot(CX[2] + 25, 233, CX[2] + 60, 233, 5.5), -103, -98), cylZ(-103, -98, 7.5, CX[1] / 2, PY)), 'gasket')]); }

  // ---------------- support to the block ----------------
  // One bolt at each end: M10x50 (99794-1050) down through the lug, M10x35 (99794-1035B) into the block.
  // Aluminium casting: a broad head under the lug, then a narrower channel with a web between two pockets, and a foot with one bolt.
  { const T0 = sAt(LUGX, LUG0), dn = uS.map(v => -v), H = 11, FZ = FOOT[2], ln = bend([T0, T0.map((v, i) => v + dn[i] * 30), [0, 50, FZ - H - 14], [0, 24, FZ - H], [0, -11, FZ - H]].map(([, y, z]) => [y, z, 0]), 24, 8).map(p => [p[0], p[1]]); // centre line in (y, z)
    const seg = ln.slice(1).map((b, i) => { const a = ln[i], d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d); return [a[0], a[1], d[0] / l, d[1] / l, l]; }), F = seg.length - 1;
    const off = (y, z) => { let bd = 1e9, o = 0; for (let i = 0; i <= F; i++) { const s = seg[i], py = y - s[0], pz = z - s[1], t = py * s[2] + pz * s[3], k = i === 0 ? min(s[4], t) : i === F ? max(0, t) : max(0, min(s[4], t)), ey = py - s[2] * k, ez = pz - s[3] * k, d = hypot(ey, ez); if (d < bd) { bd = d; o = s[3] * py - s[2] * pz < 0 ? d : -d; } } return o; }; // > 0 towards the block
    const X0 = y => -5 + 40 * st(182, 146, y) + 19 * st(130, 8, y), X1 = y => 60 + 15 * st(180, 60, y) + 26 * st(34, 12, y); // front and rear edges
    const outl = t => (x, y) => max(X0(y) + t - x, x - X1(y) + t) * .94, both = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
    const body = (x, y, z) => both(both(outl(0)(x, y), abs(off(y, z)) - H, 4), -11 - y, 4);
    const pocket = sg => (x, y, z) => both(both(outl(5)(x, y), 2.2 - sg * off(y, z), 3), both(y - (sg > 0 ? 158 : 170), (sg > 0 ? 34 : 20) - y, 3), 3);
    let sty = cast(S.D(1.5, body, pocket(1), pocket(-1)), [-10, -16, -275, 108, 212, -108], 2.2, 'castAl', .08);
    sty = cut(sty, fin(U(place(cylY(0, 40, 70), T0, uS), box(-20, -40, FZ, 120, 60, -60), place(cylY(-27, 1, 5.1), T0, uS), cylZ(FZ - 40, FZ + 5, 5.4, FOOT[0], FOOT[1]), cylZ(FZ - 40, FZ - 11, 12.5, FOOT[0], FOOT[1])), 'machAl'));
    add('intake_manifold_support', [sty, { geo: fb(10, 50), at: frameY(sAt(LUGX, LUG1), uS) }, { geo: fb(10, 35), at: frameY([FOOT[0], FOOT[1], FZ - 11], [0, 0, -1]), mot: { t: 'spin', y: 0, z: 0, k: 0, end: 'rear' } /* does not turn: the label lets the teardown draw the foot bolt outwards and the top bolt upwards */ }]); }

  // ---------------- throttle body ----------------
  const XG = XF - 1, SX = -106, COL = -114, TS = [[0, 41], [0, -41]];                                                        // shaft station
  const ADD = add; { // drawn round the axis (322, -204), then moved onto the neck
    const MV = tr(0, TBY - 322, TBZ + 204); { const TBY = 322, TBZ = -204, add = (id, l) => ADD(id, l.map(e => e.geo ? { ...e, at: e.at ? mul(MV, e.at) : MV } : { geo: e, at: MV }));
    const sq = roundCs(rect(TBZ - 43, TBY - 46, TBZ + 43, TBY + 40), 8.9).simplify(.04);
    const scr = TB.map(([a, b]) => [TBY + a, TBZ + b]), slots = exX(TBS(TBY).translate(7, 0), -88, -60);
    add('throttle_body_gasket', [fin(cut(exX(sq, XG, XF), cylX(-75, -65, 28.5, TBY, TBZ), ...scr.map(([y, z]) => cylX(-75, -65, 4.4, y, z)), slots), 'gasket')]);
    const barrel = T(latheX([[-145, 31.4], [-144.2, 32.4], [-143.4, 33.6], [-139.6, 33.6], [-138.6, 32.6], [-137.6, 31.8], [-125, 31.8], [-122, 32.6], [-119, 33.6], [-117, 34], [-87.5, 34.4], [-85, 36], [-83, 37.4], [-81.6, 39], [-80, 39]], 96), 0, TBY, TBZ), PADZ = TBZ + 44.4;
    let tb = U(barrel, exX(sq, XG - 11, XG, [1.2, .5]), exZ(roundCs(u2(circ(15, SX, TBY)), 1), TBZ + 8, PADZ, [0, .7]), exZ(slot(SX, TBY + 40, SX, TBY - 40, 7), TBZ + 27, PADZ, [0, .7]), T(latheY([[0, 15], [16, 14], [19, 11.6], [21, 11]], 40).transform(L.rotX(-90 * RAD)), SX, TBY, TBZ - 24),
      ...scr.map(([y, z]) => exX(circ(9.4, z, y), COL, XG - 5, [.5, 0])), ...scr.map(([y, z]) => exX(h2(circ(3, TBZ + (z - TBZ) * .62, TBY + (y - TBY) * .62), circ(3, z, y)), COL + 3, XG - 5, .8)), // long bolt columns, webbed to the barrel
      exY(roundCs(rect(-122, TBZ - 19.5, -73, TBZ + 19.5), 5), 279, 306, [.6, 0]), exY(roundCs(rect(-118, TBZ - 15, -80, TBZ + 15), 6), 340, 360, [0, 1.6]), cylY(355, 364, 6, -104, TBZ + 8), exY(roundCs(rect(-142, -249, -120, -222), 3), 316, 328, .8));
    tb = cut(fin(tb, 'castAl'), box(XG, 260, -260, -50, 380, -140));
    const bore = latheX([[-150, 30.4], [-145.2, 30.2], [-142, 28.4], [-134, 27.5], [-60, 27.5]], 72);
    tb = cut(tb, fin(U(T(bore, 0, TBY, TBZ), ...scr.map(([y, z]) => cylX(-125, -60, 4.35, y, z)),
      cylZ(-270, -150, 4.08, SX, TBY), ...TS.map(([a, b]) => cylZ(TBZ + 34, -150, 2.05, SX + a, TBY + b)), cylY(318, 330, 2.55, -131, -243), slots, exY(slot(-108, TBZ - 11, -90, TBZ - 11, 4), 270, 288), exY(slot(-108, TBZ + 11, -90, TBZ + 11, 4), 270, 288), cylY(356, 370, 3, -104, TBZ + 8)), 'machAl'));
    // linkage: spindle, butterfly, half-moon cable wheel, all one moving piece
    const sp = cylZ(-264, PADZ + 5, 4, SX, TBY), disc = T(place(latheY([[-.8, 27.1], [-.2, 27.36], [.2, 27.36], [.8, 27.1]], 72), [0, 0, 0], [cos(4 * RAD), sin(4 * RAD), 0]), SX, TBY, TBZ);
    const pie = []; for (let a = -178; a <= 38; a += 6) pie.push([31 * cos(a * RAD), 31 * sin(a * RAD)]); const wh = roundCs(u2(L.poly(pie).subtract(u2(slot(4, -17, 14, -14, 5), slot(-14, -14, -8, -18, 4))), circ(12), h2(circ(5, 0, -1), circ(4, -32, 0))), 1);
    const groove = L.toY(L.latheRing([[1.5, 29.6], [1.5, 34], [4.5, 34], [4.5, 29.6]], 72)); // cable groove
    let wheel = cut(T(L.prism(wh, 6, .5), 0, 0, -262), T(groove.transform(L.rotX(-90 * RAD)), 0, 0, -262 + 6)); wheel = T(wheel, SX, TBY);
    const nutz = T(L.prism(hexCs(12), 5, .5), SX, TBY, -267);
    const link = U(cut(fin(U(sp), 'steel'), box(-140, 200, -400, 0, 202, -399)), fin(disc, 'brass'), fin(wheel, 'zincYellow'), fin(nutz, 'zincYellow'), fin(U(...[-13, 13].map(z => T(cylX(SX - 4, SX - 3, 3, 0, 0, 16), 0, TBY, TBZ + z))), 'brass'));
    const spr = T(coil(7.1, 21, 1.9, 2.4, { n: 6 }).transform(L.rotX(-90 * RAD)), SX, TBY, -248.95);
    add('throttle_body', [tb, link, fin(spr, 'steel'), ...scr.map(([y, z]) => ({ geo: y > TBY ? fb(8, 60) : nut8, at: frameY([COL, y, z], [-1, 0, 0]) }))]);
    // dashpot: gold vacuum can on a sheet bracket, plunger resting on the wheel's arm
    const dx = -133, dz = -261, by = 328;
    const can = latheY([[2, 7], [2, 14], [4, 18.5], [9, 19.2], [9, 21], [11.4, 21], [11.4, 19.2], [15, 18], [19, 13], [20.5, 6], [27, 5.2], [28, 2.5], [33, 2.5]], 48);
    const brk = cut(exY(roundCs(h2(rect(-141, -248, -125, -238), circ(11, dx, dz)), 3), by, by + 2, .3), cylY(320, 335, 3.3, dx, dz)), plg = latheY([[-1.9, 2.5], [-1.2, 3], [3, 3], [3, 4], [2.5, 4]].slice(0, 3), 20);
    add('throttle_dashpot', [U(fin(T(can, dx, by, dz), 'zincYellow'), fin(brk, 'zincYellow'), fin(T(plg, dx, by, dz), 'steel'), fin(T(bolt({ d: 5, L: 6, af: 8, head: 3.5 }), -131, by + 2, -243), 'steel'))]);
    // throttle position switch on the engine side
    // a flat, nearly square black box with rounded corners on a pressed plate; a slotted ear above and below, three-pin plug towards the front (Meat & Doria 83089, Facet 10.5066; height 70 and depth 26 from figure 05U0FX-110)
    const zt = PADZ, sqb = roundCs(rect(-32, -33.5, 29, 33.5), 7); let t = U(exZ(sqb, 1.6, 23.2, 3), exZ(sqb.offset(1.1, 'Round', 2, 24), 1.6, 8, .8), exZ(roundCs(rect(-47, -11, -28, 11), 1.6), 5, 18, .8), exZ(roundCs(rect(-39, -13, -30, 13), 1.6), 3.6, 20, .8));
    t = cut(t, exZ(rect(-57, -9, -37, 9), 7, 16), cylZ(-1, 7, 4.1)); const pinsT = [-5.4, 0, 5.4].map(q => box(-46, q - 1.2, 11, -36.5, q + 1.2, 11.8));
    const earP = cut(exZ(roundCs(u2(roundCs(rect(-30, -32, 27, 32), 5), rect(-8, -47, 8, 47)), 2), 0, 1.7, .2), cylZ(-1, 3, 4.1), ...[-1, 1].map(q => exZ(slot(-2.6, q * 41, 2.6, q * 41, 2.3), -1, 3)));
    const ts = bolt({ d: 4, L: 10, af: 7, head: 3, washer: 9, finish: 'zincYellow' }); // yellow in eng1 and eng3
    add('throttle_position_sensor', [T(U(fin(t, 'plastic'), fin(earP, 'zinc'), fin(U(...pinsT), 'brass')), SX, TBY, zt), ...TS.map(([a, b]) => ({ geo: ts, at: frameY([SX + a, TBY + b, zt + 1.7], [0, 0, 1]) }))]);
    // idle valve under the body
    // block about 50 high (figure 05U0FX-110): round air inlet on the front beside a fluted cap, solenoid on the engine side, a straight coolant stub above it and a bent one at the outer lower corner
    const ic = S.U(5, S.box(-122, 252, TBZ - 28, -83, 283, TBZ + 26, 5), S.box(-118, 231, TBZ - 24, -84, 262, TBZ + 24, 7), S.cyl([-128, 258, TBZ - 6], [-110, 258, TBZ - 6], 14, 1.5), S.cyl([-122, 252, TBZ + 20], [-104, 252, TBZ + 20], 10.5, 1), S.cyl([-101, 246, TBZ + 10], [-101, 246, TBZ + 30], 15, 1.5), S.cyl([-100, 243, TBZ - 16], [-100, 243, TBZ - 33], 7.4, 1), S.cyl([-90, 269, -198], [-90, 269, -176.5], 6.6, 1));
    let iv = cast(ic, [-132, 229, -242, -72, 286, -170], 2, 'castAl', .06); iv = cut(iv, fin(U(box(-150, 279, -260, -60, 300, -150), exY(slot(-108, TBZ - 11, -90, TBZ - 11, 4), 266, 281), exY(slot(-108, TBZ + 11, -90, TBZ + 11, 4), 266, 281), box(-140, 240, -260, -127.4, 276, -150), cylX(-140, -112, 8.5, 258, TBZ - 6), cylZ(TBZ + 29.4, TBZ + 40, 30, -101, 245).intersect(box(-140, 200, -200, -60, 262.6, -100))), 'machAl'));
    const pn = (p, d, l) => fin(place(cut(latheY([[-3, 4.3], [l - 5.5, 4.3], [l - 4, 5], [l - 1.5, 4.3], [l, 3.8]], 28), cylY(-1, l + 1, 3)), p, d), 'zinc');
    const bent = fin(U(tube(bend([[-100, 243, TBZ - 30], [-100, 243, TBZ - 44], [-100, 219, TBZ - 44]], 7), 4.3, 3, { n: 24 }), L.ringY([[222, 4.2], [223.4, 5], [225.4, 5], [226.6, 4.2]], 24).translate([-100, 0, TBZ - 44])), 'zinc');
    const flut = fin(T(L.exX(u2(circ(8.4), ...Array.from({ length: 12 }, (_, i) => circ(1.5, 8 * cos(i * 30 * RAD), 8 * sin(i * 30 * RAD), 10))), -131, -121, .5), 0, 252, TBZ + 20), 'plastic');
    const sol = fin(T(U(latheY([[0, 15], [.6, 17.5], [20, 17.5], [21, 16.6], [26, 15], [27, 13]], 48).transform(L.rotX(90 * RAD)), exY(roundCs(rect(-8, 8, 8, 20), 2), -30, -12, .8)), -101, 245, TBZ + 29.4), 'plastic');
    add('idle_air_control_valve', [U(iv, bent, pn([-90, 269, -176.5], [0, 0, 1], 18), sol, flut)]); } }

  // ---------------- warm-up air valve on the plenum ----------------
  // A barrel along the log, clamped under two cast ridges; coolant neck at the front end with one straight stub and one on a side arm (eng1, eng2, eng3).
  { const plate = exY(roundCs(u2(rect(60, -36, 147, 10)), 6), 46, 53, .8), stub = [[54, 66, 0, 4.3, 3, 21], [58, 68, 18, 4.3, 3, 20], [66, 54.5, 7.5, 4.4, 3, 18]]; // two coolant stubs and the small air pipe: [root x, y, z, radius, bore, length]
    const ridge = x => exX(roundCs(u2(h2(circ(7, -26, 65), circ(7, -9, 81)), h2(circ(7, -9, 81), circ(7, 9, 80)), h2(circ(7, 9, 80), circ(5, 19, 66)), circ(19, 0, 66), h2(circ(7, -26, 65), rect(-33, 48, -19, 54)), h2(circ(5, 19, 66), rect(6, 48, 16, 54))), 1.5), x - 7, x + 7, 2.2);
    let v = U(plate, T(latheX([[70, 12.8], [71, 14], [71, 17.6], [72.4, 19], [131, 19], [133, 18], [134.6, 15.6], [138, 15], [139, 14]], 72), 0, 66), exX(h2(circ(18, 0, 66), rect(-17, 47, 17, 52)), 76, 131, 1), ...STR.map(ridge), ...STR.map(x => cylY(46, 74, 9, x, -26)), ...LOW.map(([x, b]) => cylY(46, 54, 7.8, x, -b)),
      T(latheX([[50, 8.6], [51.2, 9.7], [58, 9.7], [60, 12.6], [72, 12.6]], 48), 0, 66), cylY(66, 83, 6.2, 63, 0), exZ(h2(circ(8.8, 63, 66), circ(8.8, 63, 68)), 0, 20, 1), T(latheX([[56, 8.4], [57, 9.4], [71, 9.4], [72, 8.4]], 36), 0, 68, 18), cylX(65, 84, 6, 54.5, 7.5));
    v = cut(fin(v, 'castAl'), fin(U(...STR.map(x => cylY(40, 100, 3.6, x, -26)), ...STR.map(x => cylY(71, 100, 9.4, x, -26)), ...LOW.map(([x, b]) => cylY(40, 60, 3.6, x, -b)), ...LOW.map(([x, b]) => cylY(54, 95, 9.4, x, -b)), cylY(40, 58, 6, 102, 0), cylY(76, 90, 2.5, 63, 0)), 'machAl'));
    const hx = ([x1, y, z, q, i, l]) => T(cut(latheX([[x1 - l, q - .7], [x1 - l + 1.5, q], [x1 - l + 4, q + .9], [x1 - l + 5.5, q], [x1 + 4, q]], 32), cylX(x1 - l - 1, x1 + 3, i)), 0, y, z);
    v = place(U(v, fin(U(...stub.map(hx)), 'zinc')), avPt(0, 0, 0), avUp);
    const s1 = bolt({ d: 6, L: 40, af: 10, flange: 14, finish: 'zincYellow' }); // yellowish heads in eng3
    add('air_valve', [v, ...STR.map(x => ({ geo: s1, at: frameY(avPt(x, 71, 26), avUp) })), ...LOW.map(([x, b]) => ({ geo: fb(6, 24), at: frameY(avPt(x, 54, b), avUp) }))]); }

  // ---------------- injectors and rail (all along the injector line) ----------------
  { const off = -13, body = fin(latheY([[0, 2.6], [.4, 3.2], [4, 3.4], [4.4, 4], [5, 4.42], [18, 4.42], [18, 7.4], [18.6, 7.9], [21, 7.9], [21, 9.4], [21.6, 9.9], [22.4, 9.9], [22.4, 9], [23.2, 9], [23.2, 10.6], [24, 11], [38, 11], [39, 10.4], [39, 8.4]], 40), 'steel');
    const up = fin(U(latheY([[39, 8.4], [39.6, 9], [52, 9], [53.5, 7.5], [54, 6]], 36), (() => { const d = nrm([.8, .35, .3]); return cut(U(place(exY(roundCs(rect(-6, -4.5, 6, 4.5), 1.5), 5, 22.6, .6), [0, 45, 0], d), place(exY(roundCs(rect(-7.4, -6, 7.4, 6), 2), 13, 21.8, .6), [0, 45, 0], d)), place(exY(roundCs(rect(-5.6, -4.2, 5.6, 4.2), 1), 15.5, 24), [0, 45, 0], d)); })()), 'plastic');
    const neck = fin(cut(latheY([[53, 6], [55, 6], [55, 4.6], [68, 4.6], [68, 5.4], [69.1, 5.4], [69.1, 3.9], [71.1, 3.9], [71.1, 5.4], [73.2, 5.4], [74, 4.8]], 36), cylY(56, 80, 2)), 'steel');
    const inj = U(body, up, neck); add('fuel_injectors', CX.map(x => ({ geo: inj, at: iF(x) })));
    // lower seal: thick ring with twelve lobes, 15 outside and 9 inside (Ajusa 00897300, Febest). Upper seal: O-ring 11.6 x 7.8 x 1.9 in the rail cup and a separate thick grommet with a groove under it (figure 05U0FX-173)
    const lobes = u2(circ(6.7), ...Array.from({ length: 12 }, (_, i) => circ(1.5, 6 * cos(i * 30 * RAD), 6 * sin(i * 30 * RAD), 14))), lo = fin(cut(exY(lobes, 12.1, 18, .5), cylY(11, 19, 4.5)), 'rubber'); add('injector_seals_lower', CX.map(x => ({ geo: lo, at: iF(x) })));
    const o = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; o.push([4.83 * cos(a), 70.1, 4.83 * sin(a)]); } const hi = fin(U(sweep(o, .93, { n: 10, closed: true }), cut(latheY([[55.1, 7.6], [55.6, 8.4], [57.4, 8.4], [57.6, 7], [59.4, 7], [59.6, 8.4], [61.8, 8.4], [62.3, 7.6]], 40), cylY(50, 75, 4.7))), 'rubber'); add('injector_seals_upper', CX.map(x => ({ geo: hi, at: iF(x) })));
    // Finish: no photo of a B61P rail at hand, so plain zinc (neutral). Rail: chamfered square bar with a drilled gallery, four cups, two bolted lugs
    const R0 = -23, R1 = 281, sR = 83, SEAT = 91.6, LOC = iF(0), EAR = [[off, 27], [off, -27]]; // bolt seat on the rail lugs; regulator ears as (outwards, along the injector line)
    const regCs = u2(h2(circ(8), circ(9.5, off)), ...EAR.map(e => h2(circ(9.5, off), circ(7.6, ...e)))); const bar = exX(h2(rect(-8, sR - 5, 8, sR + 5), rect(-5, sR - 8, 5, sR + 8)), R0, R1, 1);
    const cups = CX.map(x => T(latheY([[62.5, 8.6], [63, 9.2], [66, 9.2], [67, 8.6], [80, 8.6]], 36), x));
    const lug = railX.map(x => U(exY(roundCs(h2(circ(9, x, RW), rect(x - 7, -7, x + 7, -3)), 1), POST + 5, SEAT, [.5, 0])));
    let rail = fin(U(bar, cups, lug, T(exX(regCs, 269.6, R1, .6), 0, sR)), 'zinc'); rail = cut(rail, fin(U(T(cylX(-40, 300, 4.5), 0, sR), ...CX.map(x => cylY(60, 75, 5.75, x)), ...CX.map(x => T(latheY([[62, 6.4], [63.2, 5.7]], 32), x)), ...CX.map(x => cylY(70, 84, 3, x)), ...railX.map(x => cylY(60, 100, 4.3, x, RW)), ...EAR.map(([w, h]) => cylX(271.6, 290, 3.05, sR + h, w))), 'machAl'));
    // front end closed with a hex plug
    const plug = fin(T(U(exX(hexCs(14), -28, -23, .6)), 0, sR), 'zinc'), fp = bend([[-14, sR + 4, 1.6], [-14, sR + 12.4, 1.6], [44, sR + 12.4, 1.6], [44, sR + 12.4, -17], [44, sR - 24, -17]], 8), inl = fin(U(sweep(fp, 4.2, { n: 16 }), T(latheY([[sR - 26, 3.6], [sR - 25, 4.2], [sR - 22, 5], [sR - 21, 4.2], [sR - 21, 4.1]], 24), 44, -17), T(latheY([[sR + 6, 6], [sR + 8.4, 6], [sR + 8.8, 5.2]], 28), -14, 0, 1.2), box(30, sR + 6, .2, 36, sR + 11, 3)), 'zinc'); // steel feed pipe looped over the front of the bar and held by a small post (figure 05U0FX-173); where its open end points is INFERRED
    rail = cut(U(rail, plug, inl), fin(T(cylY(sR - 30, sR - 10, 2.8), 44, -17), 'machAl')); add('fuel_rail', [{ geo: rail, at: LOC }]);
    const ins = fin(cut(latheY([[POST, 8], [POST + .6, 8.4], [POST + 4.4, 8.4], [POST + 5, 8]], 32), cylY(60, 80, 4.3)), 'plastic'); add('fuel_rail_insulators', railX.map(x => ({ geo: ins, at: mul(LOC, tr(x, 0, RW)) })));
    add('fuel_rail_bolts', railX.map(x => ({ geo: fb(8, 40), at: mul(LOC, tr(x, SEAT, RW)) }))); // F8B3-13-164, M8 by its torque, 40 long*
    // pressure regulator on the rear end, two M6x12 (99794-0612)
    const fl = exX(regCs, 281, 284.5, .4), can = T(latheX([[284, 13], [288, 13], [290, 17], [296, 17.4], [296, 19], [299.4, 19], [299.4, 17.4], [306, 16], [309, 12], [309.5, 5]], 48), 0, 0, off);
    let reg = fin(U(cut(fl, ...EAR.map(([w, h]) => cylX(270, 290, 3.3, h, w))), can), 'zinc'); const nz = fin(T(cut(latheX([[308, 2.6], [320, 2.6], [321, 3.3], [324, 2.6]], 20), cylX(309, 330, 1.4)), 0, 0, off), 'steel');
    const ret = fin(tube(bend([[293.4, 0, off - 12], [293.4, 0, off - 28], [293.4, -34, off - 29]], 9), 4.4, 3.2, { n: 16 }), 'zinc');
    add('fuel_pressure_regulator', [{ geo: U(reg, nz, ret), at: mul(LOC, tr(0, sR, 0)) }, ...EAR.map(([w, h]) => ({ geo: fb(6, 12), at: mul(LOC, frameY([284.5, sR + h, w], [1, 0, 0])) }))]); }

  // ---------------- hoses and the cable bracket ----------------
  // Each part is built only once parts.json has its record. Routes: manual E-2, F-6, F-97, catalogue 1010-3 and 1370, photos eng1 to eng3.
  { const has = id => parts.parts.some(p => p.id === id), sub = (p, d, s) => p.map((v, i) => v + d[i] * s);
    // one hose: bore cut to the nipples it grips, so rubber and metal meet without passing through each other
    const hose = (path, ro, ri, ends) => ends.reduce((h, [p, d, r]) => cut(h, fin(place(cylY(-60, 0, r), p, d), 'rubber')), fin(tube(path, ro, ri, { n: 20 }), 'rubber'));
    // spring band clip, the same shape as on the breather hose; r = outside of the hose. Built on +Y, tabs towards +X
    const clips = {}, clip = r => clips[r] ||= (() => { const c = L.latheRing([[-4, r], [-4, r + .8], [4, r + .8], [4, r]], 32).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
      return fin(U(c, box(r, -4, -3, r + 7, 4, -1.8), box(r, -4, 1.8, r + 7, 4, 3), box(r - .4, -4, -3, r + .8, 4, 3).subtract(latheY([[-5, r], [5, r]], 32))), 'zinc'); })();
    const at = (p, d, s, r, hint = [0, 1, 0]) => ({ geo: clip(r), at: frameY(sub(p, d, s), d, hint) });
    const st = ([x1, y, z, , , l]) => avPt(x1 - l, y, -z), F = [-1, 0, 0], W = 7.5, WR = 4.25, WB = 5.05; // water hoses: pipes of 8.6 in two factory figures, hose about 15 outside; all with the one clip JF02-15-538
    const A0 = st([54, 66, 0, 0, 0, 21]), A1 = st([58, 68, 18, 0, 0, 20]);
    const mv = ([x, y, z]) => [x, y + TBY - 322, z + TBZ + 204], I0 = mv([-100, 219, -248]), I1 = mv([-90, 269, -158.5]), IO = [0, -1, 0], II = [0, 0, 1];
    const n2 = NIP[4], X = sub(n2[0], n2[1], n2[3]), XD = n2[1], TC = [-160, 207.9, -31.6], TD = nrm([0, -.622, -.783]); // manifold outlet; nipple under the thermostat case, down and outwards (manual E-8)
    const run = (p, d, q, e, mid, g = 14) => spline([sub(p, d, -14), sub(p, d, -5), sub(p, d, 5), ...mid, sub(q, e, 5), sub(q, e, -5), sub(q, e, -g)], 6);
    if (has('pcv_hose')) { const p = [142, 392, -133.57], d = [0, .5, -.866], n = NIP[0], q = sub(n[0], n[1], n[3]), e = n[1], R = 8;
      add('pcv_hose', [hose(spline([sub(p, d, -13), sub(p, d, -5), sub(p, d, 3), [146, 402, -150], [157, 411, -160], [168, 408, -164], sub(q, e, 1), sub(q, e, -8), sub(q, e, -19)], 6), R, 4.2, [[sub(p, d, 1), d, 5.25], [sub(q, e, 1), e, 6.45]]), at(p, d, -8, R, [1, 0, 0]), at(q, e, -13, R, [1, 0, 0])]); }
    if (has('air_valve_inlet_hose')) add('air_valve_inlet_hose', [hose(run(I1, II, A1, F, [[-87, 251.5, -159], [-76, 255, -153], [-61, 266, -152.5], [-51, 284, -156], [-49.5, 304, -157.5], [-45, 331, -157.5], [-26, 352, -156], [4, 366, -145], [20, 368, -138.5]]), W, WR, [[I1, II, WB], [A1, F, WB]]), at(I1, II, -9, W, [-1, 0, 0]), at(A1, F, -9, W, [0, 0, 1])]);
    if (has('air_valve_outlet_hose')) add('air_valve_outlet_hose', [hose(run(A0, F, TC, TD, [[14, 383, -158], [-6, 387, -150], [-26, 378, -138], [-46, 356, -134], [-51, 325, -133], [-53, 294, -133], [-68, 269, -136], [-100, 260, -138], [-127, 242, -136], [-147, 220, -120], [-156, 201, -96], [-159, 192.5, -72], [-160, 195, -51]], 17.5), W, WR, [[A0, F, WB], [TC, TD, WB]]), at(A0, F, -9, W), at(TC, TD, -12.3, W)]);
    if (has('throttle_water_hose')) add('throttle_water_hose', [hose(run(X, XD, I0, IO, [[-56, 220, -160], [-64, 202, -186], [-76, 187, -215], [-90, 178, -240], [-99, 182, -253]]), W, WR, [[X, XD, WB], [I0, IO, WB]]), at(X, XD, -9, W), at(I0, IO, -9, W)]);
    if (has('regulator_vacuum_hose')) { const n = NIP[1], p = sub(n[0], n[1], n[3]), d = n[1], q = iAt(324, 83, -13), e = [1, 0, 0];
      add('regulator_vacuum_hose', hose(spline([sub(p, d, -12), sub(p, d, -4), sub(p, d, 5), [222, 400, -160], [262, 396, -152], [306, 378, -146], [338, 354, -144], sub(q, e, 12), sub(q, e, 2), sub(q, e, -4), sub(q, e, -11)], 6), 4.8, 2.5, [[sub(p, d, 1), d, 4.35], [sub(q, e, 1), e, 3.35]])); }
    // accelerator cable bracket: plate on the cast pad, eye turned outwards for the cable end
    if (has('accelerator_cable_bracket')) { const z = -263.5, pl = exZ(roundCs(rect(31.5, 304.5, 58, 345.5), 3), z - 2.3, z, .2), eye = exX(roundCs(u2(h2(circ(11, z - 20, 306), rect(z - 12, 304.5, z - 1, 326)), rect(z - 8, 304.5, z, 326)), 1).subtract(u2(circ(5, z - 20, 306), rect(z - 22.5, 290, z - 17.5, 306))), 55.7, 58, .2);
      add('accelerator_cable_bracket', [cut(fin(U(pl, eye), 'blackPaint'), fin(U(...[315, 335].map(y => cylZ(z - 5, z + 3, 3.4, 43, y))), 'steel')), ...[315, 335].map(y => ({ geo: fb(6, 12), at: frameY([43, y, z - 2.3], [0, 0, -1]) }))]); }
  }
}
