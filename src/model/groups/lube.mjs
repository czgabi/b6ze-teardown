// Oil pump, pickup, sump, baffle, filter, pressure sender.
import { sd, sculpt, BELL, PUMP_BOLTS, PAN_X, PAN_Z, LONG, FILTER, DIPSTICK } from './bottom.mjs';
const TB = +(process.env.TB || .25), { PI, sin, cos, hypot, max, min, abs } = Math;
const ECC = 2.7, PX = [-71.3, -61.3]; // rotor offset towards +Z; rotor pack station

export default function ({ D, L, add }) {
  const { fin, U, cut, circ, rect, h2, u2, exX, exY, exZ, cylX, cylY, cylZ, box, tr, frameY, place, latheX, latheY, ringX, ringY, CrossSection: CS } = L, Q = sd(L), SC = sculpt(L);
  const mach = m => fin(m, 'machAl'), PINLET = [-60, 8], PB = [[-66.5, 24.9], [-53.5, -8.9]], FY = -61.4;
  // Lower side read from manual D-8 fig 05U0DX-019 (engine seen from below; the rail bolts give the scale, +/-6 mm): pickup inlet near the centre with a diagonal flange, relief valve beside it on the exhaust side,
  // two pan bolts in the pump flange, rounded front corners
  const FRONT = [[-71, 63], [-71, -63]], planCs = h2(circ(44.6, -35.5, 58.5, 64), circ(44.6, -35.5, -58.5, 64), rect(200, -103.1, 330, 103.1));

  // ================= rotors: trochoid inner, outer cut by the inner's own motion =================
  const RO = D.d('oil_pump_rotor_outer', 'outer_diameter') / 2, A = 31, rho = A + ECC - D.d('oil_pump_rotor_inner', 'outer_diameter') / 2, tro = [], n = 720; for (let i = 0; i < n; i++) { const p = i * 2 * PI / n; tro.push([A * cos(p) - ECC * cos(10 * p), A * sin(p) - ECC * sin(10 * p)]); }
  const inner2 = new CS([tro]).offset(-rho, 'Round', 2, 40).simplify(.03);                // (z, y)
  const swept = []; const fat = inner2.offset(.05, 'Round', 2, 24); // the inner seen from the outer over a full mesh cycle. A turn about +X by a takes (z, y) clockwise by a.
  for (let i = 0; i < 400; i++) { const t = i * 360 / 40; swept.push(fat.rotate(-t).translate(-ECC, 0).rotate(.9 * t)); }
  const env = u2(swept).simplify(.03), flat = u => rect(-20, -15.05, 20, 15.05).intersect(circ(16.55));
  add('oil_pump_rotor_inner', { geo: fin(exX(inner2.subtract(flat()), PX[0], PX[1], .25), 'sintered'), mot: { t: 'crank' } });
  add('oil_pump_rotor_outer', { geo: fin(exX(circ(RO, 0, 0, 96).subtract(env), PX[0], PX[1], .25).translate([0, 0, ECC]), 'sintered'), mot: { t: 'spin', y: 0, z: ECC, k: .9 } });

  // ================= pump body =================
  const bolts = PUMP_BOLTS, RV = [-65, 42];
  // exact plates, bosses and turned shapes; outlines are rounded in 2D so every edge stays clean
  const fl = h2(circ(11.2, ...PINLET), circ(7.3, ...PB[0]), circ(7.3, ...PB[1]));
  const al = m => fin(m, 'castAl'), R2 = L.roundCs, cz = (r, z, y) => circ(r, z, y, 32), tri = (...p) => h2(p.map(([r, z, y]) => cz(r, z, y)));
  const half = rect(-200, -14.9, 200, 200), wins = R2(u2(L.poly([[-52, 63], [-64, 81], [-78, 62], [-62, 60]].reverse()), L.poly([[-60, 46], [-79, 46], [-83, 20], [-58, 20]].reverse()), L.poly([[-103, 21], [-128, 17], [-103, 40]].reverse())), 1.8);
  const arms = R2(u2(tri([10, -63, 93], [10, -90, 59], [10, -39, 55]), tri([10, -90, 59], [10, -95, 10], [10, -39, 55], [10, -40, 5]), tri([9, -90, 59], [11, -144, 10], [9, -95, 8]), tri([10, 33, 56], [10, 94, 14], [8, 92, -6], [10, 25, 0]), circ(51.5), rect(-91.5, -30, -40, 12), rect(40, -30, 91.5, 12)), 4).intersect(half).subtract(wins).simplify(.04);
  const strip = (a, b, r = 3.2) => L.slot(...a, ...b, r), ribs = R2(u2(strip([-90, 59], [-144, 10], 4), strip([-90, 59], [-63, 93]), strip([-63, 93], [-39, 55]), strip([-39, 55], [-28, 38]), strip([-90, 59], [-39, 55]), strip([-90, 59], [-95, 10]), strip([-144, 10], [-95, 10], 4), strip([-95, 14], [-44, 14]), strip([33, 56], [94, 14], 4), strip([33, 56], [22, 40]), strip([94, 14], [46, 10])), 1.5).simplify(.04);
  const boss = ([z, y, s]) => latheX([[s, 9.4], [s + .8, 10.2], [-64, 10.6], [-62, 11.6], [-58.6, 11.6]], 40).translate([0, y, z]);
  // timing marks, raised from the front of the round body just outside the pulley's rear flange (r 33):
  // the pointer at 12 o'clock (manual B-75) and the tension set mark 60 degrees before it, at z < 0 (B-76). Shape and height INFERRED
  const pointer = exX(L.poly([[0, 34.5], [4.6, 43.5], [-4.6, 43.5]]), -84.2, -78, [.5, 0]), setMark = exX(u2(L.poly([[0, 34.5], [3, 39.5], [-3, 39.5]]), rect(-1.2, 39, 1.2, 45)).rotate(60), -84.2, -78, [.4, 0]);
  // two of the lower timing cover's M6 bolts go into the pump casting
  const COVER_BOLTS = [[38, 66], [57, -66]];
  let body = al(U(latheX([[-82.6, 27.5], [-81.8, 29], [-79.4, 30.5], [-79.2, 41], [-78.4, 44], [-76.6, 46.2], [-73.6, 46.95], [-73.5, 50.6], [-72.6, 51.5], [-58.6, 51.5]], 96), exX(arms, -66, -58.6, [1, 0]), exX(ribs, -75.5, -60, [1.4, 0]), bolts.map(boss), latheX([[-84, 12], [-83.2, 12.8], [-58, 12.8]], 40).translate([0, 10, -144]),
    exY(planCs.intersect(rect(-90, -91.5, -58.6, 91.5)), -14.9, -4, [0, 1.2]), FRONT.map(([x, z]) => cylY(-6, 0, 8, x, z, 32)),
    latheY([[-62, 8.4], [-61.2, 9.2], [-14.9, 9.2]], 40).translate([RV[0], 0, RV[1]]), exY(R2(rect(-73.4, -3.5, -55.6, 19.5), 5), FY + .5, -40), exY(fl, FY, -47.7, [.6, 0]), cylY(FY + .5, -40, 7.3, ...PB[0], 32), pointer, setMark, ...COVER_BOLTS.map(([y, z]) => latheX([[-82.3, 7], [-81.7, 7.6], [-58.6, 7.6]], 32).translate([0, y, z]))));
  const scr = [0, 1, 2, 3, 4, 5].map(i => { const a = i * PI / 3; return [ECC + (RO + 4.8) * cos(a), (RO + 4.8) * sin(a)]; }), cover2 = L.roundCs(u2(circ(RO + 3.6, ECC, 0, 96), scr.map(p => circ(6.4, ...p, 32))), 1.5).simplify(.04);
  const kid = (a0, a1, r0, r1, x0, x1) => { const p = []; for (let i = 0; i <= 16; i++) p.push([r1 * cos(a0 + (a1 - a0) * i / 16) + ECC / 2, r1 * sin(a0 + (a1 - a0) * i / 16)]); for (let i = 16; i >= 0; i--) p.push([r0 * cos(a0 + (a1 - a0) * i / 16) + ECC / 2, r0 * sin(a0 + (a1 - a0) * i / 16)]); return exX(L.poly(p), x0, x1); };
  body = cut(body, mach(U(
    box(-58.6, -15.6, -170, -40, 120, 170), box(-90, -90, -20, -40, FY, 32.2),
    exX(circ(RO + .06, ECC, 0, 96), PX[0] - .02, -50), exX(cover2.offset(.08, 'Round'), -61.25, -50), kid(.5, 2.7, 22, 30.5, -76, PX[0]), kid(3.6, 5.8, 22, 30.5, -76, PX[0]), ...scr.map(([z, y]) => cylX(-73, -61, 3.05, y, z, 14)),
    latheX([[-90, 22.8], [-82.6, 22.8], [-81.9, 22], [-76, 22], [-76, 17], [-60, 17]], 64), ...bolts.map(([z, y, s]) => cylX(-95, s, 11.2, y, z, 32)), ...bolts.map(([z, y]) => cylX(-90, -50, 4.1, y, z, 18)),
    cylX(-90, -50, 5.1, 10, -144, 24), cylX(-90, -83.6, 15, 10, -144), ringX([[-90, 47], [-90, 60], [-73.6, 60], [-73.6, 47]], 96).intersect(box(-95, -80, -80, -70, -14.9, 80)),
    // relief bore, open downwards, with its cross hole for the cotter pin and a way up to the pressure port
    cylY(-70, -25, 7.02, RV[0], RV[1], 32), cylX(-80, -50, 1.25, -58.8, RV[1], 12), L.sweep([[-74.6, 12, 25], [-74.6, -23, 35]], 2.1, { n: 10 }), L.sweep([[-74.6, -23, 35], [-66, -27, 42]], 2, { n: 10 }),
    // suction: up from the pickup flange, forward under the rotors, into the suction port
    cylY(-70, -48, 7.3, ...PINLET, 28), L.Manifold.hull([box(-67, -50, 1, -54, -48.2, 15), box(-77, -44.4, 2, -72.4, -42.4, 14)]), box(-77, -44, 2, -72.4, -26, 14),
    ...PB.map(p => cylY(-70, -46.9, 3.05, ...p, 16)), ...FRONT.map(p => cylY(-20, -3, 3.05, ...p, 16)), ...COVER_BOLTS.map(([y, z]) => cylX(-90, -70, 3.05, y, z, 16)))));
  // 99794-0820 (M8x20), 99794-0830 (M8x30), and a third printed 99794-08?0: 50 or 60 long, 50 is INFERRED. Which hole takes which is INFERRED from the drawing
  const pb = l => L.bolt({ d: 8, L: l, af: 12, flange: true, finish: 'zincYellow' });
  add('oil_pump_assembly', [body, ...bolts.map(([z, y, s, l]) => ({ geo: pb(l), at: frameY([s, y, z], [-1, 0, 0]) }))]);
  const cres = (a0, a1) => { const p = []; for (let i = 0; i <= 18; i++) { const a = a0 + (a1 - a0) * i / 18; p.push([31 * cos(a), 31 * sin(a)]); } for (let i = 18; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 18; p.push([24 * cos(a), 24 * sin(a)]); } return exX(L.roundCs(L.poly(p), 1.5), -58.9, -58.12, [0, .3]); };
  add('oil_pump_cover', fin(cut(U(exX(cover2.subtract(circ(17.2)), -61.2, -58.65, .3), cres(.35, 2.4), cres(3.5, 5.55)), ...scr.map(([z, y]) => U(cylX(-62, -58, 3.1, y, z, 16), latheX([[-61, 3.1], [-58.6, 5.5], [-58, 5.5]], 24).translate([0, y, z])))), 'machIron'));
  // FE1H-14-124, six: the number carries no size. M6 is INFERRED from the torque only; countersunk cross head as drawn, length INFERRED
  const cs = cut(fin(latheX([[-72, 2.3], [-71.2, 2.98], [-61, 2.98], [-58.9, 5.1], [-58.68, 5.1]], 24), 'zinc'), fin(U(box(-60.4, -2.8, -.6, -58, 2.8, .6), box(-60.4, -.6, -2.8, -58, .6, 2.8)), 'steel'));
  add('oil_pump_cover_screws', scr.map(([z, y]) => ({ geo: cs, at: tr(0, y, z) })));
  const gk = arms.offset(-.4, 'Round').intersect(rect(-115, -20, 200, 200)).simplify(.04); // stops short of the alternator pivot eye
  add('oil_pump_gasket', fin(exX(gk.subtract(u2(cover2.offset(.7, 'Round'), ...bolts.map(([z, y]) => circ(4.1, z, y, 18)))), -58.55, -58.05), 'gasket'));
  // relief valve: plunger, spring, seat, cotter pin, dropped in from below
  const px = RV[0], pz = RV[1];
  const plunger = cut(fin(latheY([[-38, 6.4], [-37.4, 6.88], [-26.6, 6.88], [-25.6, 5.6]], 32), 'ground'), fin(U(cylY(-39, -28, 5.2, 0, 0, 24), ringY([[-33, 6.5], [-33, 8], [-31.5, 8], [-31.5, 6.5]], 32)), 'steel'));
  add('oil_pump_relief_valve', U(plunger, fin(L.coil(26, 9.6, 1.7, 6, { n: 5 }), 'steel').translate([0, -54.2, 0]), fin(latheY([[-57.6, 5.6], [-57.2, 6.6], [-55, 6.6], [-54.5, 6], [-54.5, 3.6], [-51.2, 3.4]], 28), 'zinc'), fin(U(L.sweep([[-6.9, -58.8, 0], [6.9, -58.8, 0]], 1.1, { n: 8 }), L.sweep([[-1, -61.2, -1.6], [0, -59.8, -1.6], [0, -59.8, 1.6], [-1, -61.2, 1.6]], .7, { n: 6 })), 'steel')).translate([px, 0, pz]));

  // ================= pickup =================
  const [ix, iz] = PINLET, flh = u2(PB.map(p => circ(3.2, ...p, 16)));
  add('oil_strainer_gasket', fin(exY(fl.subtract(u2(flh, circ(7.5, ix, iz))), FY - .8, FY), 'gasket'));
  const SX = 228, SZ = 0, path = L.bend([[ix, FY - 1.6, iz], [ix, FY - 8, iz], [-44, -76.5, 14], [-42, -76.5, 62], [-18, -76.5, 69.5], [165, -77, 69.5], [205, -100, 32], [SX, -108, SZ], [SX, -119.2, SZ]], [9, 10, 12, 14, 22, 14, 9], 5), sy = Q.path;
  const pick = U(fin(L.tube(path, 8.8, 7.3, { n: 16 }), 'zincYellow'), fin(exY(fl.subtract(u2(flh, circ(8, ix, iz))), FY - 5.8, FY - .8, .6), 'zincYellow'),
    fin(ringY([[-119.5, 7.3], [-118, 8.9], [-116.6, 9.6], [-117.2, 12.6], [-119, 17], [-120.4, 24], [-122.4, 26.6], [-131, 27.5], [-132.4, 27.5], [-132.4, 24.4], [-131.4, 24.4], [-131.2, 26.2], [-123, 25.6], [-121.6, 23.4], [-120.4, 16.4]], 56).translate([SX, 0, SZ]), 'zincYellow'),
    // mesh: two layers of crossed wires with a cross stamped over them
    fin(U(...[-20, -15, -10, -5, 5, 10, 15, 20].flatMap(u => { const w = Math.sqrt(26 ** 2 - u * u); return [box(SX + u - .5, -131.2, SZ - w, SX + u + .5, -130.4, SZ + w), box(SX - w, -131.3, SZ + u - .5, SX + w, -130.5, SZ + u + .5)]; }), box(SX - 26, -132.4, SZ - 2.5, SX + 26, -131.2, SZ + 2.5), box(SX - 2.5, -132.4, SZ - 26, SX + 2.5, -131.2, SZ + 26)), 'steel'));
  // stay: a strap from the tube to a stud under the baffle
  const stay = fin(exY(h2(circ(8, 160, 0, 24), circ(6, 203, 34, 20)).subtract(circ(3.2, 160, 0, 16)), -93.5, -91.5, .3), 'zincYellow');
  // 99794-0620 (M6x20) at the flange; 99940-0600 (M6 flange nut) on the stay's stud: the catalogue prints that nut beside the pan; fig 05U0DX-019 shows a nut here, that the two are the same is INFERRED
  add('oil_pickup_strainer', [U(pick, stay), ...PB.map(([x, z]) => ({ geo: L.bolt({ d: 6, L: 20, af: 10, flange: true, finish: 'zinc' }), at: frameY([x, FY - 5.8, z], [0, -1, 0]) })), { geo: L.nut({ d: 6, af: 10, flange: true, finish: 'zinc' }), at: frameY([160, -93.5, 0], [0, -1, 0]) }]);

  // ================= sump =================
  const F = -16.4, B0 = -89.4, sgn = [1, -1];
  const prof = [[-75, -4], [-75, -90], [142, -90], [168, -136], [312, -136], [312, -4]];
  const ribX = [4, 54.5, 104.5, 154.5, 203, 249, 288], DP = DIPSTICK.p, DD = DIPSTICK.d, dpt = t => DP.map((v, i) => v + DD[i] * t), bot = x => x < 146 ? -92 : -138;
  const skin = (x, y, z) => max(hypot(y, z) - 93.4, abs(x - 121.5) - 195.5, y + 14);
  const out = Q.U(8, Q.polyZ(prof, -86, 86, 5, 9), skin, sgn.map(s => [Q.box(-77, -24.5, s > 0 ? 72 : -100, 317, -14, s > 0 ? 100 : -72, 2.5), PAN_X.map(x => Q.cyl([x, -29, 95.2 * s], [x, -13, 95.2 * s], 8, 1.5)),
    ribX.filter(x => s < 0 || x !== 249).map(x => Q.cap([x, -20, 93 * s], [x, x < 146 ? -86 : -131, 88.5 * s], 3.8, 3.2)),
    Q.cyl([LONG[0], -86, LONG[1] * s], [LONG[0], -14, LONG[1] * s], 9.5, 2), Q.cap([262, -22, 88 * s], [309, -24, 158 * s], 5, 4), Q.cap([268, -80, 84 * s], [309, -86, 132 * s], 5, 4), Q.cap([285, -128, 60 * s], [309, -136, 70 * s], 5, 4)]),
    [-66, -44, -22, 0, 22, 44, 66].map(z => Q.cap([178, -141.5, z], [300, -141.5, z], 3.2)),
    Q.polyX([[-170, -26], [170, -26], [146, -78], [68, -141], [-68, -141], [-146, -78]], 303, 319.5, 12.5, 2.5), Q.box(312, -27, -97, 326, -14, 97, 2), Q.cyl([312, 0, 0], [326, 0, 0], 66, 2),
    FRONT.map(([x, z]) => Q.cyl([x, -29, z], [x, -13, z], 8.5, 1.5))), DR = [259, -119], scoop = Q.cyl([DR[0], -170, -100], [DR[0], -97, -100], 28, 6);
  const inn = Q.polyZ([[-70, -4], [-70, -86], [148.5, -86], [174.5, -132], [304.5, -132], [304.5, -4]], -82, 82, 5, 8), tunnel = (x, y, z) => max(hypot(y, z) - 89.05, abs(x - 142) - 167.4);
  const windows = sgn.map(s => exX(h2(...[[131, -34], [147, -34], [131, -62]].map(([z, y]) => circ(4, z * s, y, 24))), 296, 330)), SCREWS = [[276, -34], [276, 58]], inrib = Q.U(3, Q.cyl([DR[0], -145, -100], [DR[0], -92, -100], 33, 6), [40, 100, 206, 256].flatMap(x => sgn.map(s => Q.cap([x, -58, 84 * s], [x, x < 146 ? -86 : -130, 84 * s], 4.5))), Q.cap([152, -106, -80], [152, -106, 80], 3), ...sgn.map(s => Q.cap([270, -138, 68 * s], [308, -138, 68 * s], 13.6)));
  let pan = SC((x, y, z) => { let d = max(out(x, y, z), y + 13.9); if (d > 5) return d; const qx = -35.5 - x, qz = abs(z) - 58.5; if (qx > 0 && qz > 0) { const e = hypot(qx, qz) - 45, h = max(4 - abs(d - e), 0) / 4; d = max(d, e) + h * h; } if (z < -55 && x > 220 && x < 300) { const e = -scoop(x, y, z), h = max(5 - abs(d - e), 0) / 5; d = max(d, e) + h * h * 1.25; } let v = inn(x, y, z); if (qx > 0 && qz > 0) v = max(v, hypot(qx, qz) - 39.5); { const w = min(v, tunnel(x, y, z)), e = -inrib(x, y, z), h = max(3 - abs(w - e), 0) / 3; d = max(d, -(max(w, e) + h * h * .75)); } return d; }, [-84, -158, -186, 330, -12, 186], 3.1, 'castAl', TB * 2);
  pan = U(pan, fin(latheY([[0, 14.4], [18, 14.4], [18.8, 13.6]], 40).transform(frameY([DR[0], DR[1], -63.5], [0, 0, -1])), 'castAl'));
  pan = U(pan, fin(latheY([[-84, 9.6], [-.8, 9.6], [0, 8.8]], 40).transform(frameY(DP, DD.map(v => -v))).intersect(box(200, -200, 82.5, 300, 0, 200)), 'castAl'));
  pan = U(pan, fin(U(SCREWS.map(([x, z]) => cylY(-139, -100, 7, x, z, 32)), ...FRONT.map(([x, z]) => cylY(-93.5, -17, 12, x, z, 40).intersect(exY(planCs, -120, 0)).intersect(box(-76.5, -120, -100, 0, 0, 100)))), 'castAl'));
  pan = cut(pan, fin(U(...windows, cylX(-60, 309.4, 89.05, 0, 0, 96).intersect(box(-60.5, -60, -100, 310, 0, 100))), 'castAl'));
  const holesDown = PAN_X.flatMap(x => sgn.map(s => U(cylY(-45, 0, 3.15, x, PAN_Z * s, 16), cylY(-170, -27, 9.3, x, PAN_Z * s, 32))));
  pan = cut(pan, mach(U(box(-100, F, -200, 330, 10, 200), box(317, -170, -200, 330, F, 200).subtract(U(cylX(316, 326, 66.5), box(316, -30, -98, 326, 0, 98))), cylX(325.8, 340, 70), cylX(309.4, 340, 60), cylX(-90, -64, 50), cylX(-74.4, -64, 52.5), box(-74.3, -76, -19, -52, 0, 51.4), ...holesDown,
    ...sgn.map(s => U(cylY(-100, 0, 5.1, LONG[0], LONG[1] * s, 20), cylY(-170, -84.9, 12.9, LONG[0], LONG[1] * s, 28))), place(cylY(0, 10, 12, 0, 0, 24), DP, DD.map(v => -v)), place(cylY(-14, 1, 6.2, 0, 0, 24), DP, DD.map(v => -v)), place(cylY(-88, 1, 4.8, 0, 0, 20), DP, DD.map(v => -v)), ...BELL.pan.map(([z, y]) => cylX(290, 330, 5.5, y, z, 20)), ...BELL.pan.map(([z, y]) => cylX(280, 303.6, 11, y, z, 28)), cylZ(-100, -55, 9.08, ...DR, 28), cylZ(-110, -82, 16, ...DR), ...FRONT.map(p => U(cylY(-45, 0, 3.15, ...p, 16), cylY(-170, -27, 9.3, ...p, 32))), ...SCREWS.map(([x, z]) => U(cylY(-115, -90, 3.05, x, z, 16), cylY(-101, -95, 8, x, z, 24))))));
  // plate inside the pan that keeps the oil round the pickup: catalogue leaf n916 draws it, screwed down with 99794-0612 (M6x12). Its outline and the screw places are INFERRED
  const plate2 = L.roundCs(rect(259, -46, 293, 70), 8).subtract(u2(circ(8, 276, 12, 32), SCREWS.map(p => circ(3.2, ...p, 16))));
  add('oil_pan', [pan, fin(exY(plate2, -101, -99.5, .3), 'baffle'), ...SCREWS.map(([x, z]) => ({ geo: L.bolt({ d: 6, L: 12, af: 10, flange: true, finish: 'zincYellow' }), at: L.tr(x, -99.5, z) }))]);
  // 99796-0620 (M6x20): eight a side and two in the pump flange (fig 05U0DX-019 and -021), 18 as the parts list has it; two long rear bolts, catalogue 10-426: no size printed, M10 x 84 INFERRED
  const b6 = L.bolt({ d: 6, L: 20, af: 10, flange: true, finish: 'zincYellow' }), b10 = L.bolt({ d: 10, L: 84, af: 14, flange: true, finish: 'zincYellow' });
  add('oil_pan_bolts', [...PAN_X.flatMap(x => sgn.map(s => ({ geo: b6, at: frameY([x, -27, PAN_Z * s], [0, -1, 0]) }))), ...FRONT.map(([x, z]) => ({ geo: b6, at: frameY([x, -27, z], [0, -1, 0]) })), ...sgn.map(s => ({ geo: b10, at: frameY([LONG[0], -84.9, LONG[1] * s], [0, -1, 0]) }))]);
  // washer 99564-1800: 18.25 inside, 24 outside, 1.43 thick. Plug B6S7-10-404A: M18, 19 mm spanner; pitch (1.5), length and flange INFERRED
  add('oil_drain_washer', { geo: L.washerY(24, 18.25, 1.43, 'copper'), at: frameY([...DR, -82], [0, 0, -1]) });
  add('oil_drain_plug', { geo: L.bolt({ d: 18, L: 16, af: 19, head: 9, flange: 24, finish: 'zinc' }), at: frameY([...DR, -83.43], [0, 0, -1]) });
  // arch strips with a foot along each rail
  const arch = (r0, r1, z1, x0, x1) => fin(exX(u2(L.ring2(r1, r0).intersect(rect(-200, -200, 200, F)), sgn.map(s => rect(min(s * (r0 - 1.2), s * z1), F, max(s * (r0 - 1.2), s * z1), -14.95).subtract(circ(r0)))), x0, x1, .4), 'rubber');
  add('oil_pan_gasket_a', arch(47.1, 49.95, 52, -79.4, -74.4)); add('oil_pan_gasket_b', arch(57.1, 59.95, 97, 317.6, 325.4));

  // ================= baffle: half tube with three inward beads, windows and slots, flat rails =================
  const beads = [42.75, 128.25, 213.75], line = o => { const p = [[-22, 88.95 - o]]; for (const b of beads) p.push([b - 9, 88.95 - o], [b - 5, 84.2 - o], [b + 5, 84.2 - o], [b + 9, 88.95 - o]); p.push([306, 88.95 - o]); return p; };
  let baf = U(ringX([...line(0), ...line(1).reverse()], 72).intersect(box(-30, -100, -100, 310, -14.95, 100)), ...sgn.map(s => U(box(-22, F, s > 0 ? 84.4 : -99.5, 306, -14.95, s > 0 ? 99.5 : -84.4), box(-80, F, s > 0 ? 86.5 : -99.5, 317, -14.95, s > 0 ? 99.5 : -86.5), ...PAN_X.map(x => cylY(F, -14.95, 7, x, 95.8 * s, 28)), box(-82, F, s > 0 ? 52.6 : -99.5, -61, -14.95, s > 0 ? 99.5 : -52.6))).map(b => b.subtract(cylX(-23, 307, 87.95, 0, 0, 72)).intersect(exY(planCs, -120, 0))));
  const at = (g, a) => g.rotate([a, 0, 0]), slotY = (x0, x1, w) => exY(h2(circ(w, x0, 0, 14), circ(w, x1, 0, 14)), -100, -78), sq = (x, a) => exY(L.roundCs(rect(x - 11, -9, x + 11, 9), 2.5), -100, -78);
  baf = cut(baf, ...D.cylX.flatMap((c, i) => [at(sq(c - 14, 0), 50), at(sq(c + 14, 0), 50), at(sq(c - 14, 0), -50), at(sq(c + 14, 0), -50), ...[-16, 16].map(a => at(slotY(c - 20, c + 20, 3), a))]), ...PAN_X.flatMap(x => sgn.map(s => cylY(-20, -10, 3.2, x, PAN_Z * s, 16))), ...FRONT.map(p => cylY(-20, -10, 3.2, ...p, 16)));
  const studB = fin(U(latheY([[-101.5, 2.4], [-100.9, 2.9], [-86, 2.9]], 16), latheY([[-91.4, 7], [-90.8, 7.6], [-85, 7.6]], 24)).subtract(cylX(-20, 20, 88.7)).translate([160, 0, 0]), 'zinc');
  add('oil_pan_baffle', U(fin(baf, 'baffle'), studB));

  // ================= filter, joint, sender: built along +Y, axis then turned to -Z =================
  const toZ = (x, y, z) => frameY([x, y, z], [0, 0, -1]);
  const flutes = [...Array(14)].map((_, i) => { const a = i * 2 * PI / 14; return cylY(50, 80, 3.8, 36.8 * cos(a), 36.8 * sin(a), 14).intersect(cylY(50, 80, 33.2)); });
  const can = cut(fin(ringY([[2.4, 25], [2.4, 31.6], [3.2, 32.8], [5, 32.8], [6.2, 34], [59, 34], [64.4, 31.8], [67.2, 27.4], [68, 21], [68, 0], [66.9, 0], [66.9, 20.6], [66, 26.4], [63.5, 30.8], [58.6, 32.9], [7, 32.9], [6.4, 25]], 72), 'filterPaint'), fin(U(flutes), 'filterPaint'));
  const pl = []; for (let i = 0; i < 88; i++) { const a = i * PI / 44, r = i % 2 ? 29.5 : 19; pl.push([r * cos(a), r * sin(a)]); }
  const plate = cut(fin(ringY([[2.4, 10.1], [2.4, 25.2], [6.4, 25.2], [6.4, 13], [12, 13], [12, 10.1]], 56), 'zinc'), fin(U([...Array(8)].map((_, i) => cylY(0, 9, 2.8, 18.5 * cos(i * PI / 4), 18.5 * sin(i * PI / 4), 16))), 'steel'));
  const el = U(fin(exY(L.poly(pl).subtract(circ(16)), 14, 58), 'gasket'), fin(ringY([[12.4, 13.6], [12.4, 30.5], [14, 30.5], [14, 13.6]], 48), 'zinc'), fin(latheY([[58, 30.5], [59.4, 30.5]], 48), 'zinc'), fin(ringY([[14, 14.6], [14, 16], [58, 16], [58, 14.6]], 32), 'steel'));
  add('oil_filter', { geo: U(can, plate, el, fin(ringY([[.02, 26.6], [.02, 30.4], [.6, 31.2], [2.4, 31.2], [2.4, 25.8]], 64), 'rubber')), at: toZ(...FILTER, -96) });
  add('oil_filter_joint', { geo: cut(U(L.bolt({ d: 19.9, L: 13, af: 24, head: 5, finish: 'steel' }), L.stud(19.9, 16.5, 'steel').translate([0, 4, 0])), fin(cylY(-20, 30, 6.4, 0, 0, 28), 'steel')), at: toZ(...FILTER, -88) });
  const sen = U(fin(L.bolt({ d: 9.9, L: 11, af: 17, head: 9, finish: 'brass' }), 'brass'), fin(latheY([[8.9, 9], [10, 13], [15, 13], [17, 20.4], [18, 21], [40, 21], [41.4, 20.4], [42, 18.6]], 56), 'zincYellow'), fin(latheY([[42, 17.6], [45, 17], [46, 10], [51, 9.4], [52, 8.4]], 40), 'blackPaint'), fin(latheY([[51.8, 3], [54, 3], [54, 2], [60, 2], [60.6, 1.4]], 16), 'brass'), fin(ringY([[29, 20.9], [28.6, 21.5], [30, 21.7], [31.4, 21.5], [31, 20.9]], 56), 'zincYellow'));
  add('oil_pressure_sender', { geo: sen, at: toZ(168, 120, -88) });
}
