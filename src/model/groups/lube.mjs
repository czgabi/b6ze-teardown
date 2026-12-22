// Oil pump, pickup, sump, baffle, filter, pressure sender.
import { sd, sculpt, BELL, PUMP_BOLTS, PAN_X, PAN_Z, CORNER, RAIL, PIVOT, LONG, FILTER, DIPSTICK } from './bottom.mjs';
const TB = +(process.env.TB || .25), { PI, sin, cos, hypot, max, min, abs } = Math;
const PX = [-71.3, -61.3], OFF = [-1.25, -1.85], N1 = 10, N2 = 11; // rotor pack station; outer rotor's centre [z, y], read on the photo of the open pump; lobes
// Pump cover screws [z, y]: six uneven ears for the US engine (check_shapes.json, +/-2; the one at the intake side is an estimate where a Japanese pump has two)
const EARS = [[37.4, 29], [-17.4, 40], [-44, 0], [-13.7, -42.8], [28.5, -43.8], [50.5, -3.4]];

export default function ({ D, L, add }) {
  const { fin, U, cut, circ, rect, h2, u2, exX, exY, exZ, cylX, cylY, cylZ, box, tr, frameY, place, latheX, latheY, ringX, ringY, CrossSection: CS } = L, Q = sd(L), SC = sculpt(L);
  const mach = m => fin(m, 'machAl'), PINLET = [-60, 8], PB = [[-66.5, 24.9], [-53.5, -8.9]], FY = -61.4;
  // Lower side read from manual D-8 fig 05U0DX-019 (engine seen from below; the rail bolts give the scale, +/-6 mm): pickup inlet near the centre with a diagonal flange, relief valve beside it on the exhaust side,
  // two pan bolts each side in the pump flange (D-8 and catalogue leaf n915), rounded front corners
  const FRONT = [[-68.5, 99.5], [-68.5, -99.5], [-71, 63], [-71, -63]], planCs = h2(circ(24, -56, RAIL[1] - 24, 64), circ(24, -56, RAIL[0] + 24, 64), rect(200, RAIL[0], 330, RAIL[1]));
  // plan of the baffle tube: straight along the block, drawn in at the rear so that it clears the two rear corner bolts (fig 05U0BX-209)
  const bafPlan = sgnPoly([[-50, 120], [244, 120], [244, 90], [262, 84], [284, 66], [297, 48]]), BAF = [-30, 233], STUD = 152;
  function sgnPoly(p) { return L.poly([...p.map(([x, z]) => [x, -z]), ...[...p].reverse()]); }

  // ================= rotors: trochoid inner, outer cut by the inner's own motion =================
  const RO = D.d('oil_pump_rotor_outer', 'outer_diameter') / 2, ECC = hypot(...OFF), A = 31, rho = A + ECC - D.d('oil_pump_rotor_inner', 'outer_diameter') / 2, tro = [], n = 720; for (let i = 0; i < n; i++) { const p = i * 2 * PI / n; tro.push([A * cos(p) - ECC * cos(N2 * p), A * sin(p) - ECC * sin(N2 * p)]); }
  const inner2 = new CS([tro]).offset(-rho, 'Round', 2, 40).simplify(.03).rotate(18);     // (z, y); a lobe stands square to the flats' normal, as on the photo
  const swept = []; const fat = inner2.offset(.05, 'Round', 2, 24); // the inner seen from the outer over a full mesh cycle. A turn about +X by a takes (z, y) clockwise by a.
  for (let i = 0; i < 44 * N1; i++) { const t = i * 360 * N2 / (44 * N1); swept.push(fat.rotate(-t).translate(-OFF[0], -OFF[1]).rotate(N1 / N2 * t)); }
  const Rd = D.d('crankshaft', 'pump_drive_diameter') / 2 + .05, fd = D.d('crankshaft', 'pump_drive_flats') / 2 + .05, env = u2(swept).simplify(.03), flat = () => rect(-30, -fd, 30, fd).intersect(circ(Rd, 0, 0, 64));
  add('oil_pump_rotor_inner', { geo: fin(exX(inner2.subtract(flat()), PX[0], PX[1], .25), 'sintered'), mot: { t: 'crank' } });
  add('oil_pump_rotor_outer', { geo: fin(exX(circ(RO, 0, 0, 96).subtract(env), PX[0], PX[1], .25).translate([0, OFF[1], OFF[0]]), 'sintered'), mot: { t: 'spin', y: OFF[1], z: OFF[0], k: N1 / N2 } });

  // ================= pump body =================
  const bolts = PUMP_BOLTS, RV = [-65, 43.8];
  // exact plates, bosses and turned shapes; outlines are rounded in 2D so every edge stays clean
  const fl = h2(circ(11.2, ...PINLET), circ(7.3, ...PB[0]), circ(7.3, ...PB[1]));
  const al = m => fin(m, 'castAl'), R2 = L.roundCs, cz = (r, z, y) => circ(r, z, y, 32), tri = (...p) => h2(p.map(([r, z, y]) => cz(r, z, y)));
  const half = rect(-200, -14.9, 200, 200);
  // outline of the casting traced for its shape from figure 05U0BX-203: finger on the intake side, lug with the cover bolt, exhaust arm, long arm to the alternator pivot
  const arms = R2(u2(L.poly([[-74.5, 117], [-89, 87], [-97, 62], [-146, 22], [-150, 4], [-104, -14.9], [RAIL[1] - 5, -14.9], [RAIL[1] - 5, 11], [100, 24], [84, 29], [67, 47], [70, 57], [60, 66], [47, 71.8], [36, 73], [33, 66.5], [-20.5, 65], [-49, 107], [-55, 117]]), cz(12.8, PIVOT.p[1], PIVOT.p[0])), 3.5).intersect(half).simplify(.04);
  const strip = (a, b, r = 3.2) => L.slot(...a, ...b, r), ribs = R2(u2(strip([-90, 59], [-140, 14], 4), strip([-90, 59], [-63, 93]), strip([-63, 93], [-39, 55]), strip([-39, 55], [-28, 38]), strip([-90, 59], [-39, 55]), strip([-90, 59], [-95, 10]), strip([-140, 9], [-95, 10], 4), strip([-95, 14], [-44, 14]), strip([33, 56], [94, 14], 4), strip([33, 56], [22, 40]), strip([94, 14], [46, 10])), 1.5).simplify(.04);
  // cover outline: a seven-sided plate with an ear at each screw. The body carries a rim of the same outline round the rotors.
  const cover2 = R2(u2(h2(EARS.map(p => circ(3.6, ...p, 24))), circ(RO + 4.5, ...OFF, 96), EARS.map(p => circ(7.4, ...p, 32))), 2.5).simplify(.04), rim2 = cover2.offset(1.6, 'Round', 2, 24);
  // open pockets behind: what is left stands as a band round the outline, eyes at the bolts and a few walls (photo of the open pump)
  const pockets = R2(arms.subtract(u2(arms.subtract(arms.offset(-7.5, 'Round', 2, 24)), rim2, bolts.map(([z, y]) => circ(10.4, z, y, 32)), strip([-39, 55], [-90, 59], 4), strip([-90, 59], [-95, 10], 4), strip([-95, 10], [-140, 9], 4), strip([33, 56], [30, 38], 4), strip([-63, 93], [-78, 88], 4), strip([-39, 55], [-26, 38], 4), rect(-40, -20, 40, 20))), 1.6).simplify(.04);
  const boss = ([z, y, s]) => latheX([[s, 9.4], [s + .8, 10.2], [-64, 10.6], [-62, 11.6], [-58.6, 11.6]], 40).translate([0, y, z]);
  // timing marks, raised from the front of the round body just outside the pulley's rear flange (r 33):
  // the pointer at 12 o'clock (manual B-75) and the tension set mark 60 degrees before it, at z < 0 (B-76). Shape and height INFERRED
  const pointer = exX(L.poly([[0, 34.5], [4.6, 43.5], [-4.6, 43.5]]), -84.2, -78, [.5, 0]), setMark = exX(u2(L.poly([[0, 34.5], [3, 39.5], [-3, 39.5]]), rect(-1.2, 39, 1.2, 45)).rotate(60), -84.2, -78, [.4, 0]);
  // two of the lower timing cover's M6 bolts go into the pump casting
  const COVER_BOLTS = [[38, 66], [57, -66]];
  let body = al(U(latheX([[-82.6, 27.5], [-81.8, 29], [-79.4, 30.5], [-79.2, 41], [-78.4, 44], [-76.6, 46.2], [-73.6, 46.95], [-73.5, 50.6], [-72.6, 51.5], [-58.6, 51.5]], 96), exX(ribs, -75.5, -60, [1.4, 0]), bolts.map(boss), latheX([[PIVOT.front, PIVOT.r - .8], [PIVOT.front + .8, PIVOT.r], [-58.6, PIVOT.r]], 40).translate([0, ...PIVOT.p]), exX(rim2, -73.4, -58.65), exX(arms, -70, -58.6, [1, 0]),
    exY(planCs.intersect(rect(-90, -112, -58.6, 112)), -14.9, -5, [0, 1.2]), FRONT.map(([x, z]) => cylY(-6, 0, 8, x, z, 32)),
    latheY([[-62, 7.9], [-61.2, 8.6], [-14.9, 8.6]], 40).translate([RV[0], 0, RV[1]]), exY(R2(rect(-73.4, -3.5, -55.6, 19.5), 5), FY + .5, -40), exY(fl, FY, -47.7, [.6, 0]), cylY(FY + .5, -40, 7.3, ...PB[0], 32), pointer, setMark, ...COVER_BOLTS.map(([y, z]) => latheX([[-82.3, 7], [-81.7, 7.6], [-58.6, 7.6]], 32).translate([0, y, z]))));
  const scr = EARS;
  const kid = (a0, a1, r0, r1, x0, x1) => { const p = []; for (let i = 0; i <= 16; i++) p.push([r1 * cos(a0 + (a1 - a0) * i / 16) + OFF[0] / 2, r1 * sin(a0 + (a1 - a0) * i / 16) + OFF[1] / 2]); for (let i = 16; i >= 0; i--) p.push([r0 * cos(a0 + (a1 - a0) * i / 16) + OFF[0] / 2, r0 * sin(a0 + (a1 - a0) * i / 16) + OFF[1] / 2]); return exX(L.poly(p), x0, x1); };
  // The crank runs clockwise from the front and the rotors mesh towards the upper exhaust side, so they open (suction) down that side and close (pressure) over the top.
  // From the pressure port a curved channel runs over the top, outside the rotors, and down the exhaust side to the relief valve: photo of the open pump
  const SUC = [-1.8, .6], PRE = [1.36, 3.7], chan = L.poly((q => [...q.map(([a, , o]) => [o * cos(a * PI / 180), o * sin(a * PI / 180)]), ...q.reverse().map(([a, i]) => [i * cos(a * PI / 180), i * sin(a * PI / 180)])])([[-13, 39.8, 44], [0, 39.6, 44.2], [15, 39.4, 44], [35, 38.8, 43.4], [60, 37.8, 42.6], [80, 33, 41.4], [100, 31, 39.6], [125, 31, 38.6], [150, 31, 36.5]]));
  body = cut(body, al(exX(pockets, -66.4, -58)), mach(U(
    box(-58.6, -15.6, -170, -40, 120, 170), box(-90, -90, -20, -40, FY, 32.2),
    exX(circ(RO + .06, ...OFF, 96), PX[0] - .02, -50), exX(rim2.offset(.4), -61.25, -30), kid(...SUC, 23, 31, -76, PX[0]), kid(...PRE, 23, 31, -76, PX[0]), exX(chan, -70, -60), ...scr.map(([z, y]) => cylX(-73, -61, 3.05, y, z, 14)),
    latheX([[-90, 22.8], [-82.6, 22.8], [-81.9, 22], [-76, 22], [-76, 20.2], [-60, 20.2]], 64), ...bolts.map(([z, y, s]) => cylX(-95, s, 11.2, y, z, 32)), ...bolts.map(([z, y]) => cylX(-90, -50, 4.1, y, z, 18)),
    cylX(-90, -50, PIVOT.hole, ...PIVOT.p, 24), cylX(-95, PIVOT.front, 15, ...PIVOT.p), box(-95, -60, -2, -72, -46.2, 2), ringX([[-90, 47], [-90, 60], [-73.6, 60], [-73.6, 47]], 96).intersect(box(-95, -80, -80, -70, -14.9, 80)),
    // relief bore, open downwards, with its cross hole for the cotter pin and a way up to the pressure port
    cylY(-70, -25, 7.02, RV[0], RV[1], 32), cylX(-80, -50, 1.25, -58.8, RV[1], 12), cylY(-28, -8, 2.5, RV[0], RV[1], 14),
    // suction: up from the pickup flange, forward under the rotors, into the suction port
    cylY(-70, -48, 7.3, ...PINLET, 28), L.Manifold.hull([box(-67, -50, 1, -54, -48.2, 15), box(-77, -44.4, 2, -72.4, -42.4, 14)]), box(-77, -44, 2, -72.4, -26, 14),
    ...PB.map(p => cylY(-70, -47.1, 3.05, ...p, 16)), ...FRONT.map(p => cylY(-20, -3, 3.05, ...p, 16)), ...COVER_BOLTS.map(([y, z]) => cylX(-90, -70, 3.05, y, z, 16)))));
  // 99794-0820 (M8x20), 99794-0830 (M8x30), and a third printed 99794-08?0: 50 or 60 long, 50 is INFERRED. Which hole takes which is INFERRED from the drawing
  const pb = l => L.bolt({ d: 8, L: l, af: 12, flange: true, finish: 'zincYellow' });
  add('oil_pump_assembly', [body, ...bolts.map(([z, y, s, l]) => ({ geo: pb(l), at: frameY([s, y, z], [-1, 0, 0]) }))]);
  add('oil_pump_cover', fin(cut(exX(cover2.subtract(circ(21.8, 0, 0, 72)), -61.2, -58.65, .3), fin(cylY(-60, -24, 7.4, RV[0], RV[1], 32), 'castIron'), fin(U(kid(...PRE, 24, 33, -62, -60.2), kid(...SUC, 25.5, 29.5, -62, -60.2)), 'castIron') /* two port recesses in the inner face, a broad and a thin one */, ...scr.map(([z, y]) => U(cylX(-62, -58, 3.1, y, z, 16), latheX([[-61, 3.1], [-58.6, 5.5], [-58, 5.5]], 24).translate([0, y, z])))), 'machIron'));
  // FE1H-14-124, six: the number carries no size. M6 is INFERRED from the torque only; countersunk cross head as drawn, length INFERRED
  const cs = cut(fin(latheX([[-72, 2.3], [-71.2, 2.98], [-61, 2.98], [-58.9, 5.1], [-58.68, 5.1]], 24), 'zinc'), fin(U(box(-60.4, -2.8, -.6, -58, 2.8, .6), box(-60.4, -.6, -2.8, -58, .6, 2.8)), 'steel'));
  add('oil_pump_cover_screws', scr.map(([z, y]) => ({ geo: cs, at: tr(0, y, z) })));
  // catalogue leaf n933 draws a thin strip along the outer bolt line with an eye at each bolt, and an open loop on the long arm; the rotors are sealed by their own cover
  const [e1, e2, e3, e4, e5, e6] = [5, 3, 2, 0, 1, 4].map(i => bolts[i].slice(0, 2)), PV = [PIVOT.p[1], PIVOT.p[0]], sg = (a, b) => L.slot(...a, ...b, 2.6), gHoles = u2(bolts.map(([z, y]) => circ(4.1, z, y, 18)), circ(PIVOT.hole, ...PV, 24));
  const gk = R2(u2(sg([RAIL[1] - 9, -11.5], [101, 2]), sg([101, 2], e1), sg(e1, e2), sg(e2, e3), sg(e3, e4), sg(e4, e5), sg(e5, PV), sg(PV, e6), sg(e6, e5), sg(e6, [-100, -11.5]), [e1, e2, e3, e4, e5, e6].map(p => circ(7.4, ...p, 32)), circ(9, ...PV, 32)), 2).intersect(half).simplify(.04);
  add('oil_pump_gasket', fin(exX(gk.subtract(gHoles), -58.55, -58.05), 'gasket'));
  // relief valve: plunger, spring, seat, cotter pin, dropped in from below
  const px = RV[0], pz = RV[1];
  // photo of the loose parts: hollow plunger with a short smaller nose, spring 11.6 outside with its end inside the plunger, a plain washer as seat, cotter pin
  const plunger = cut(fin(latheY([[-43, 6.6], [-42.6, 6.95], [-28, 6.95], [-27.4, 6.2], [-27.4, 5.4], [-25.4, 5.2], [-25, 4.8]], 32), 'ground'), fin(cylY(-44, -28.8, 5.95, 0, 0, 24), 'steel')), Hs = 27.4;
  add('oil_pump_relief_valve', U(plunger, fin(L.coil(Hs, D.d('oil_pump_relief_valve', 'spring_outer_diameter'), 1.6, 12, { n: 5, closerEnd: false }), 'steel').translate([0, -56.2, 0]), fin(ringY([[-57.7, 2.4], [-57.7, 6.6], [-56.3, 6.6], [-56.3, 2.4]], 28), 'zinc'), fin(U(L.sweep([[-6.9, -58.8, 0], [6.9, -58.8, 0]], 1.1, { n: 8 }), L.sweep([[-1, -61.2, -1.6], [0, -59.8, -1.6], [0, -59.8, 1.6], [-1, -61.2, 1.6]], .7, { n: 6 })), 'steel')).translate([px, 0, pz]));

  // ================= pickup =================
  const [ix, iz] = PINLET, flh = u2(PB.map(p => circ(3.2, ...p, 16)));
  add('oil_strainer_gasket', fin(exY(fl.subtract(u2(flh, circ(7.5, ix, iz))), FY - .8, FY), 'gasket'));
  const SX = 226, SZ = -2, path = L.bend([[ix, FY - 1.6, iz], [ix, FY - 8, iz], [-44, -75.5, 14], [-42, -75.5, 62], [-18, -75.5, 69.5], [165, -76, 69.5], [204, -100, 32], [SX, -106, SZ], [SX, -116, SZ]], [9, 10, 12, 14, 22, 14, 9], 5);
  // strainer: stamped cup with a rolled rim and a woven mesh that bulges down, held by a rivet in the middle (photo of the mesh; rim size from fig 05U0BX-209)
  const RM = 28.6, sag = 8, RS = (RM * RM + sag * sag) / (2 * sag), dome = q => -119.4 - (Math.sqrt(max(RS * RS - q * q, 0)) - (RS - sag)), WP2 = 2.7, wires = [];
  for (let i = -10; i <= 10; i++) { const u = i * WP2, w = Math.sqrt(RM * RM - u * u); if (w < 5) continue; const k = 24; for (const t of [0, 1]) { const pts = []; for (let j = 0; j <= k; j++) { const v = -w + 2 * w * j / k, y = dome(hypot(u, v)) + .38 * cos(PI * v / WP2) * (i % 2 ? 1 : -1) * (t ? 1 : -1); pts.push(t ? [SX + v, y, SZ + u] : [SX + u, y, SZ + v]); } wires.push(L.sweep(pts, .42, { n: 5 })); } }
  const pick = U(fin(L.tube(path, 8.8, 7.3, { n: 16 }), 'zincYellow'), fin(exY(fl.subtract(u2(flh, circ(8, ix, iz))), FY - 5.8, FY - .8, .6), 'zincYellow'),
    fin(ringY([[-116.4, 7.3], [-115, 8.9], [-113.2, 9.6], [-113.6, 13], [-114.8, 21], [-116.4, 28], [-117.2, 31], [-118.6, 31.9], [-120.2, 31.4], [-120.8, 30], [-120.2, 28.2], [-118.6, 28.4], [-117.6, 27.2], [-116.4, 20.6], [-115.4, 12.6]], 56).translate([SX, 0, SZ]), 'zincYellow'),
    fin(U(wires), 'steel'), fin(latheY([[-129.2, 1.4], [-128.6, 2.6], [-126.4, 2.6]], 16).translate([SX, 0, SZ]), 'steel'));
  // stay: a flat strap, wide at the tube, to a stud under the baffle (fig 05U0BX-209)
  const stay = fin(exY(h2(circ(8, STUD, 0, 24), circ(10, 191, 42, 24)).subtract(circ(3.2, STUD, 0, 16)), -93.5, -91.5, .3), 'zincYellow').subtract(fin(L.sweep(path, 7.25, { n: 16 }), 'zincYellow'));
  // 99794-0620 (M6x20) at the flange; 99940-0600 (M6 flange nut) on the stay's stud: the catalogue prints that nut beside the pan; fig 05U0DX-019 shows a nut here, that the two are the same is INFERRED
  add('oil_pickup_strainer', [U(pick, stay), ...PB.map(([x, z]) => ({ geo: L.bolt({ d: 6, L: 20, af: 10, flange: true, finish: 'zinc' }), at: frameY([x, FY - 5.8, z], [0, -1, 0]) })), { geo: L.nut({ d: 6, af: 10, flange: true, finish: 'zinc' }), at: frameY([STUD, -93.5, 0], [0, -1, 0]) }]);

  // ================= sump =================
  const F = -16.4, B0 = -89.4, sgn = [1, -1];
  const prof = [[-75, -4], [-75, -90], [110, -90], [138, -136], [312, -136], [312, -4]];
  const TOP = -15.3, ribX = [13, 72, 128, 184, 240, 286], DP = DIPSTICK.p, DD = DIPSTICK.d, dpt = t => DP.map((v, i) => v + DD[i] * t), bot = x => x < 118 ? -92 : -138;
  const skin = (x, y, z) => max(hypot(y, z) - 93.4, abs(x - 121.5) - 195.5, y + 14);
  // the body is rounded at the front, the flange has its own wider outline (planCs, cut further down)
  const front = f => (x, y, z) => { let d = f(x, y, z); const qx = -35.5 - x, qz = abs(z) - 58.5; if (qx > 0 && qz > 0) { const e = hypot(qx, qz) - 45, h = max(4 - abs(d - e), 0) / 4; d = max(d, e) + h * h; } return d; };
  const out = Q.U(6, front(Q.U(8, Q.polyZ(prof, -86, 86, 5, 9), skin)), sgn.map(s => [Q.box(-82, -24.5, s > 0 ? 74 : RAIL[0], 317, -14, s > 0 ? RAIL[1] : -74, 2.5), PAN_X.map(x => Q.cyl([x, -29, PAN_Z * s], [x, -13, PAN_Z * s], 8, 1.5)),
    ribX.filter(x => s < 0 || x !== 240).map(x => Q.cap([x, -20, 98 * s], [x, x < 118 ? -86 : x < 138 ? -110 : -131, 88.5 * s], 3.8, 3.2)),
    Q.cyl([LONG[0], -86, LONG[1] * s], [LONG[0], -14, LONG[1] * s], 9.5, 2), Q.cap([262, -22, 96 * s], [309, -24, 158 * s], 5, 4), Q.cap([268, -80, 84 * s], [309, -86, 132 * s], 5, 4), Q.cap([285, -128, 60 * s], [309, -136, 70 * s], 5, 4)]),
    [-66, -44, -22, 0, 22, 44, 66].map(z => Q.cap([150, -141.5, z], [300, -141.5, z], 3.2)),
    Q.polyX([[-170, -26], [170, -26], [146, -78], [68, -141], [-68, -141], [-146, -78]], 303, 319.5, 12.5, 2.5), Q.box(312, -27, -97, 326, -14, 97, 2), Q.cyl([312, 0, 0], [326, 0, 0], 66, 2),
    FRONT.map(([x, z]) => Q.cyl([x, -29, z], [x, -13, z], 8.5, 1.5))), DR = [259, -119], scoop = Q.cyl([DR[0], -170, -100], [DR[0], -97, -100], 28, 6);
  const inn = Q.polyZ([[-70, -4], [-70, -86], [116.5, -86], [144.5, -132], [304.5, -132], [304.5, -4]], -82, 82, 5, 8), tunnel = (x, y, z) => max(hypot(y, z) - 89.05, abs(x - 124.5) - 174);
  const windows = sgn.map(s => exX(h2(...[[131, -34], [147, -34], [131, -62]].map(([z, y]) => circ(4, z * s, y, 24))), 296, 330)), SCREWS = [[276, -34], [276, 34]], inrib = Q.U(3, Q.cyl([DR[0], -145, -100], [DR[0], -92, -100], 33, 6), [40, 100, 206, 256].flatMap(x => sgn.map(s => Q.cap([x, -58, 84 * s], [x, x < 118 ? -86 : -130, 84 * s], 4.5))), ...sgn.flatMap(s => [Q.cap([270, -138, 68 * s], [308, -138, 68 * s], 13.6), Q.cyl([CORNER[0], -150, CORNER[1] * s], [CORNER[0], -8, CORNER[1] * s], 13.5, 2)]));
  let pan = SC((x, y, z) => { let d = max(out(x, y, z), y + 13.9); if (d > 5) return d; const qx = -35.5 - x, qz = abs(z) - 58.5; if (z < -55 && x > 220 && x < 300) { const e = -scoop(x, y, z), h = max(5 - abs(d - e), 0) / 5; d = max(d, e) + h * h * 1.25; } let v = inn(x, y, z); if (qx > 0 && qz > 0) v = max(v, hypot(qx, qz) - 39.5); { const w = min(v, tunnel(x, y, z)), e = -inrib(x, y, z), h = max(3 - abs(w - e), 0) / 3; d = max(d, -(max(w, e) + h * h * .75)); } return d; }, [-84, -158, -186, 330, -12, 186], 3.1, 'castAl', TB * 2);
  pan = U(pan, fin(latheY([[0, 14.4], [18, 14.4], [18.8, 13.6]], 40).transform(frameY([DR[0], DR[1], -63.5], [0, 0, -1])), 'castAl'));
  pan = U(pan, fin(latheY([[-84, 9.6], [-.8, 9.6], [0, 8.8]], 40).transform(frameY(DP, DD.map(v => -v))).intersect(box(200, -200, 82.5, 300, 0, 200)), 'castAl'));
  pan = U(pan, fin(U(SCREWS.map(([x, z]) => cylY(-139, -100, 7, x, z, 32)), ...FRONT.slice(2).map(([x, z]) => cylY(-93.5, -17, 11, x, z, 40).intersect(exY(planCs, -120, 0)).intersect(box(-76.5, -120, -100, 0, 0, 100)))), 'castAl'));
  pan = cut(pan, fin(U(...windows, cylX(-60, 298.5, 89.05, 0, 0, 96).intersect(exY(bafPlan.offset(.8), -60, 0)), box(290, -66, -51, 311.4, 0, 51), box(-100, -40, -200, 150, 0, 200).subtract(exY(planCs, -41, 1))), 'castAl'));
  const holesDown = PAN_X.flatMap(x => sgn.map(s => U(cylY(-45, 0, 3.15, x, PAN_Z * s, 16), cylY(-170, -27, 8, x, PAN_Z * s, 32))));
  pan = cut(pan, mach(U(box(-100, TOP, -200, 315, 10, 200), box(314, F, -200, 330, 10, 200), exY(rect(BAF[0] - .5, -200, BAF[1] + .5, 200), F, 10) /* seat of the baffle rails; that the pan is stepped for them is INVENTED */, ...sgn.map(s => U(cylY(-45, 0, 3.15, CORNER[0], CORNER[1] * s, 16), cylY(-170, -27, 9, CORNER[0], CORNER[1] * s, 32))), box(317, -170, -200, 330, F, 200).subtract(U(cylX(316, 326, 66.5), box(316, -30, -98, 326, 0, 98))), cylX(325.8, 340, 70), cylX(311, 340, 60), cylX(-90, -64, 50), cylX(-74.4, -64, 52.5), box(-74.3, -76, -19, -52, 0, 52.8), ...holesDown,
    ...sgn.map(s => U(cylY(-100, 0, 5.1, LONG[0], LONG[1] * s, 20), cylY(-170, -84.9, 12.9, LONG[0], LONG[1] * s, 28))), place(cylY(0, 10, 12, 0, 0, 24), DP, DD.map(v => -v)), place(cylY(-14, 1, 6.2, 0, 0, 24), DP, DD.map(v => -v)), place(cylY(-88, 1, 4.8, 0, 0, 20), DP, DD.map(v => -v)), ...BELL.pan.map(([z, y]) => cylX(290, 330, 5.5, y, z, 20)), ...BELL.pan.map(([z, y]) => cylX(280, 303.6, 11, y, z, 28)), cylZ(-100, -55, 7.05, ...DR, 28), cylZ(-110, -82, 16, ...DR), ...FRONT.map(p => U(cylY(-45, 0, 3.15, ...p, 16), cylY(-170, -27, abs(p[1]) > 90 ? 8 : 8.4, ...p, 32))), ...SCREWS.map(([x, z]) => U(cylY(-115, -90, 3.05, x, z, 16), cylY(-101, -95, 8, x, z, 24))))));
  // plate inside the pan that keeps the oil round the pickup: catalogue leaf n915 draws a hairpin loop, screwed down with 99794-0612 (M6x12). Sizes and screw places are INFERRED
  const loop = h2(circ(47, SX, SZ, 64), rect(182, SZ - 47, SX, SZ + 47)), hole2 = h2(circ(36, SX, SZ, 64), rect(170, SZ - 36, SX, SZ + 36)), gap = rect(150, SZ, SX - 4, 100), /* open where the tube comes in */ plate2 = u2(loop.subtract(gap), SCREWS.map(([x, z]) => L.slot(x - 14, z * .75, x, z, 8))).subtract(u2(hole2, SCREWS.map(p => circ(3.2, ...p, 16))));
  add('oil_pan', [pan, fin(U(exY(plate2, -101, -99.5, .3), exY(hole2.offset(1.4).subtract(hole2).intersect(rect(182, -90, 330, 90)).subtract(gap), -110, -99.6)), 'baffle'), ...SCREWS.map(([x, z]) => ({ geo: L.bolt({ d: 6, L: 12, af: 10, flange: true, finish: 'zincYellow' }), at: L.tr(x, -99.5, z) }))]);
  // 99796-0620 (M6x20): six a side in line, one in each rear corner, two each side in the pump flange (fig 05U0BX-209 and catalogue leaf n915) = 18; two long rear bolts, catalogue 10-426: no size printed, M10 x 84 INFERRED
  const b6 = L.bolt({ d: 6, L: 20, af: 10, flange: true, finish: 'zincYellow' }), b10 = L.bolt({ d: 10, L: 84, af: 14, flange: true, finish: 'zincYellow' });
  add('oil_pan_bolts', [...PAN_X.flatMap(x => sgn.map(s => ({ geo: b6, at: frameY([x, -27, PAN_Z * s], [0, -1, 0]) }))), ...sgn.map(s => ({ geo: b6, at: frameY([CORNER[0], -27, CORNER[1] * s], [0, -1, 0]) })), ...FRONT.map(([x, z]) => ({ geo: b6, at: frameY([x, -27, z], [0, -1, 0]) })), ...sgn.map(s => ({ geo: b10, at: frameY([LONG[0], -84.9, LONG[1] * s], [0, -1, 0]) }))]);
  // washer 99564-1800: 18.25 inside, 24 outside, 1.43 thick. Plug B6S7-10-404A: M14x1.5, 19 mm spanner, thread 17, 28 overall (two makers); the washer sits on an 18 mm step
  add('oil_drain_washer', { geo: L.washerY(24, 18.25, 1.43, 'copper'), at: frameY([...DR, -82], [0, 0, -1]) });
  add('oil_drain_plug', { geo: U(L.bolt({ d: 14, L: 18.4, af: 19, head: 9.6, flange: 24, finish: 'zinc' }), fin(cylY(-1.4, .5, 9, 0, 0, 40), 'zinc')), at: frameY([...DR, -83.43], [0, 0, -1]) });
  // curved strips with a forked end at each side and a small projection that sits in a notch of the pump and of the rear cover (fig 05U0BX-209, catalogue leaf n915)
  const arch = (r0, r1, x0, x1, tab) => fin(U(exX(L.ring2(r1, r0).intersect(rect(-200, -200, 200, -15)), x0, x1, .4), box((x0 + x1) / 2 - 1.8, -r0 - .8, -1.7, (x0 + x1) / 2 + 1.8, -r0 + tab, 1.7)).subtract(U(sgn.map(s => box((x0 + x1) / 2 - .9, -23, s > 0 ? r0 - 5 : -r1 - 5, (x0 + x1) / 2 + .9, -10, s > 0 ? r1 + 5 : -r0 + 5)))), 'rubber');
  add('oil_pan_gasket_a', arch(47.1, 49.95, -79.4, -74.4, .7)); add('oil_pan_gasket_b', arch(57.1, 59.95, 317.6, 325.4, 1.5));

  // ================= baffle: half tube with three broad bands raised towards the crank under the middle main bearings, a flat pad with two holes in the floor of each bay,
  // long embossed ribs up the sides, narrow drain slots at the rail, flat rails held by five bolts a side (fig 05U0BX-209 from below, catalogue leaf n915 from above)
  const beads = [1, 2, 3].map(i => D.pitch * (i - .5)), E2 = 297, line = o => { const p = [[-30, 88.95 - o]]; for (const b of beads) p.push([b - 11, 88.95 - o], [b - 7, 84.8 - o], [b + 7, 84.8 - o], [b + 11, 88.95 - o]); p.push([E2, 88.95 - o]); return p; };
  const ang = (g, a) => g.rotate([a, 0, 0]), slotY = (x0, x1, w, y0 = -100, y1 = -78) => exY(h2(circ(w, x0, 0, 14), circ(w, x1, 0, 14)), y0, y1);
  const bay = [[-26, 20], [57, 115], [143, 201], [229, 290]], holesB = [[-14, 16], [68, 104], [188], [246, 280]];
  let baf = U(ringX([...line(0), ...line(1).reverse()], 72).intersect(exY(bafPlan, -100, -14.95)), ...sgn.map(s => exY(rect(BAF[0], s > 0 ? 85.6 : RAIL[0] + 1, BAF[1], s > 0 ? RAIL[1] - 1 : -85.6), F, -14.95)), ...beads.flatMap(b => sgn.map(s => box(b - 11.5, F, s > 0 ? 82.8 : -86.5, b + 11.5, -14.95, s > 0 ? 86.5 : -82.8))),
    ...bay.slice(0, 3).flatMap(([a, b]) => sgn.map(s => ang(slotY(a + 8, b - 8, 4, -90.1, -88.2), 57 * s)))).subtract(cylX(-60, 330, 84.7).intersect(box(-60, -30, -100, 330, 0, 100)));
  // pads: the floor pressed flat, 18 wide
  baf = U(baf.subtract(U(bay.map(([a, b]) => box(a + 3, -92, -9, b - 3, -80, 9)))), ...bay.map(([a, b]) => box(a + 2.5, -88.6, -9.5, b - 2.5, -87.5, 9.5)));
  baf = cut(baf, ...holesB.flatMap(h => h.map(x => cylY(-95, -80, 3.6, x, 0, 20))), ...bay.slice(0, 3).flatMap(([a, b]) => sgn.map(s => box((a + b) / 2 - 13, -22, s > 0 ? 80 : -92, (a + b) / 2 + 13, -18, s > 0 ? 92 : -80))), ...PAN_X.flatMap(x => sgn.map(s => cylY(-20, -10, 3.2, x, PAN_Z * s, 16))));
  const studB = fin(U(latheY([[-101.5, 2.4], [-100.9, 2.9], [-86.5, 2.9]], 16), latheY([[-91.4, 7], [-90.8, 7.6], [-88.2, 7.6]], 24)).translate([STUD, 0, 0]), 'zinc');
  add('oil_pan_baffle', U(fin(baf, 'baffle'), studB));

  // ================= filter, joint, sender: built along +Y, axis then turned to -Z =================
  const toZ = (x, y, z) => frameY([x, y, z], [0, 0, -1]);
  const flutes = [...Array(14)].map((_, i) => { const a = i * 2 * PI / 14; return cylY(50, 80, 3.8, 36.8 * cos(a), 36.8 * sin(a), 14).intersect(cylY(50, 80, 33.2)); });
  const can = cut(fin(ringY([[2.4, 25], [2.4, 31.6], [3.2, 32.8], [5, 32.8], [6.2, 34], [59, 34], [64.4, 31.8], [67.2, 27.4], [68, 21], [68, 0], [66.9, 0], [66.9, 20.6], [66, 26.4], [63.5, 30.8], [58.6, 32.9], [7, 32.9], [6.4, 25]], 72), 'filterPaint'), fin(U(flutes), 'filterPaint'));
  const pl = []; for (let i = 0; i < 88; i++) { const a = i * PI / 44, r = i % 2 ? 29.5 : 19; pl.push([r * cos(a), r * sin(a)]); }
  const plate = cut(fin(ringY([[2.4, 10.1], [2.4, 25.2], [6.4, 25.2], [6.4, 13], [12, 13], [12, 10.1]], 56), 'zinc'), fin(U([...Array(8)].map((_, i) => cylY(0, 9, 2.8, 18.5 * cos(i * PI / 4), 18.5 * sin(i * PI / 4), 16))), 'steel'));
  const el = U(fin(exY(L.poly(pl).subtract(circ(16)), 14, 58), 'gasket'), fin(ringY([[12.4, 13.6], [12.4, 30.5], [14, 30.5], [14, 13.6]], 48), 'zinc'), fin(latheY([[58, 30.5], [59.4, 30.5]], 48), 'zinc'), fin(ringY([[14, 14.6], [14, 16], [58, 16], [58, 14.6]], 32), 'steel'));
  add('oil_filter', { geo: U(can, plate, el, fin(ringY([[.02, 27.4], [.02, 30.4], [.6, 31], [2.4, 31], [2.4, 27]], 64), 'rubber')), at: toZ(...FILTER, -96) });
  add('oil_filter_joint', { geo: cut(U(L.bolt({ d: 19.9, L: 13, af: 24, head: 5, finish: 'steel' }), L.stud(19.9, 16.5, 'steel').translate([0, 4, 0])), fin(cylY(-20, 30, 6.4, 0, 0, 28), 'steel')), at: toZ(...FILTER, -88) });
  const sen = U(fin(L.bolt({ d: 9.7, L: 11, af: 17, head: 9, finish: 'brass' }), 'brass'), fin(latheY([[8.9, 9], [10, 13], [15, 13], [17, 20.4], [18, 21], [40, 21], [41.4, 20.4], [42, 18.6]], 56), 'zincYellow'), fin(latheY([[42, 17.6], [45, 17], [46, 10], [51, 9.4], [52, 8.4]], 40), 'blackPaint'), fin(latheY([[51.8, 3], [54, 3], [54, 2], [60, 2], [60.6, 1.4]], 16), 'brass'), fin(ringY([[29, 20.9], [28.6, 21.5], [30, 21.7], [31.4, 21.5], [31, 20.9]], 56), 'zincYellow'));
  add('oil_pressure_sender', { geo: sen, at: toZ(168, 120, -88) });
}
