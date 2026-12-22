// Oil pump, pickup, sump, baffle, filter, pressure sender.
import { sd, sculpt, BELL, PUMP_BOLTS, PAN_X, LONG } from './bottom.mjs';
const TB = +(process.env.TB || .25), { PI, sin, cos, hypot, max, min, abs } = Math;
const ECC = 2.7, PX = [-71.3, -61.3]; // rotor offset towards +Z; rotor pack station

export default function ({ D, L, add }) {
  const { fin, U, cut, circ, rect, h2, u2, exX, exY, exZ, cylX, cylY, cylZ, box, tr, frameY, place, latheX, latheY, ringX, ringY, CrossSection: CS } = L, Q = sd(L), SC = sculpt(L);
  const mach = m => fin(m, 'machAl'), PINLET = [-62.5, 61];

  // ================= rotors: trochoid inner, outer cut by the inner's own motion =================
  const RO = D.d('oil_pump_rotor_outer', 'outer_diameter') / 2, A = 31, rho = A + ECC - D.d('oil_pump_rotor_inner', 'outer_diameter') / 2, tro = [], n = 720; for (let i = 0; i < n; i++) { const p = i * 2 * PI / n; tro.push([A * cos(p) - ECC * cos(10 * p), A * sin(p) - ECC * sin(10 * p)]); }
  const inner2 = new CS([tro]).offset(-rho, 'Round', 2, 40).simplify(.03);                // (z, y)
  const swept = []; const fat = inner2.offset(.05, 'Round', 2, 24); // the inner seen from the outer over a full mesh cycle. A turn about +X by a takes (z, y) clockwise by a.
  for (let i = 0; i < 400; i++) { const t = i * 360 / 40; swept.push(fat.rotate(-t).translate(-ECC, 0).rotate(.9 * t)); }
  const env = u2(swept).simplify(.03), flat = u => rect(-20, -15.05, 20, 15.05).intersect(circ(16.55));
  add('oil_pump_rotor_inner', { geo: fin(exX(inner2.subtract(flat()), PX[0], PX[1], .25), 'sintered'), mot: { t: 'crank' } });
  add('oil_pump_rotor_outer', { geo: fin(exX(circ(RO, 0, 0, 96).subtract(env), PX[0], PX[1], .25).translate([0, 0, ECC]), 'sintered'), mot: { t: 'spin', y: 0, z: ECC, k: .9 } });

  // ================= pump body =================
  const bolts = PUMP_BOLTS, RV = [-70, -54];
  const lug = ([z, y]) => Q.cyl([-75, y, z], [-55, y, z], 10, 1.5);
  const web = (pts, x0 = -68, R = 6) => Q.polyX(pts, x0, -55, R, 2), rib = (a, b, r = 3.5) => Q.cap([-73, a[1], a[0]], [-73, b[1], b[0]], r);
  const pump = Q.U(5, Q.cyl([-81, 0, 0], [-55, 0, 0], 47, 4), Q.cyl([-82.6, 0, 0], [-70, 0, 0], 29, 2), bolts.map(lug), Q.cyl([-84, 10, -144], [-58, 10, -144], 13, 1.5),
    web([[-39, 55], [-63, 93], [-90, 59], [-95, 10], [-40, 0]]), web([[-90, 14], [-144, 10], [-95, 0]], -76, 7), web([[-90, 59], [-144, 10], [-95, 10]], -66, 4), web([[33, 56], [94, 14], [90, 0], [30, 0]]),
    rib([-90, 59], [-142, 14], 4.5), rib([-90, 59], [-63, 93]), rib([-63, 93], [-30, 40]), rib([-90, 59], [-40, 22]), rib([-95, 10], [-45, 12]), rib([33, 56], [94, 14], 4), rib([94, 14], [45, 8]),
    Q.box(-82, -16, -97, -55, -5, 97, 3), Q.cyl([RV[0], -16, RV[1]], [RV[0], 53, RV[1]], 10.5, 3), Q.box(-73.5, -32, 46, -52, -10, 75, 4), Q.cyl([-75, 48, 20], [-60, 44, 18], 9, 3), [0, 1, 2, 3, 4].map(i => { const a = .5 + i * 1.05; return Q.cap([-80, 27 * cos(a), 27 * sin(a)], [-78.5, 43 * cos(a), 43 * sin(a)], 2.6); }));
  const win = [[[-70, 78], [-82, 60], [-62, 44], [-55, 60]], [[-88, 42], [-88, 22], [-66, 20], [-66, 32]]].map(p => Q.polyX(p, -90, -50, 1, .5)), winA = Q.polyX([[-104, 34], [-128, 14], [-104, 17]], -90, -50, 2, .5);
  let body = SC((x, y, z) => { let d = pump(x, y, z); if (d < 4) for (const w of [...win, winA]) d = max(d, -w(x, y, z)); return d; }, [-86, -56, -161, -50, 108, 108], 2.8, 'castAl', TB * 1.5);
  const cover2 = circ(RO + 6.9, ECC, 0, 96), scr = [0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 + 12) * PI / 180; return [ECC + (RO + 3.15) * cos(a), (RO + 3.15) * sin(a)]; });
  const kid = (a0, a1, r0, r1, x0, x1) => { const p = []; for (let i = 0; i <= 16; i++) p.push([r1 * cos(a0 + (a1 - a0) * i / 16) + ECC / 2, r1 * sin(a0 + (a1 - a0) * i / 16)]); for (let i = 16; i >= 0; i--) p.push([r0 * cos(a0 + (a1 - a0) * i / 16) + ECC / 2, r0 * sin(a0 + (a1 - a0) * i / 16)]); return exX(L.poly(p), x0, x1); };
  body = cut(body, mach(U(
    box(-58.6, -14.9, -170, -40, 120, 120), box(-90, -22, -170, -58.5, -14.9, -47.5).subtract(cylX(-95, -50, 47.6)), box(-90, -22, 78, -58.5, -14.9, 120), box(-90, -22, 47.5, -73.7, -14.9, 79), box(-58.7, -14.9, -170, -40, 10, 120), box(-58.6, -60, -170, -40, -14.9, 45.9), box(-58.6, -60, 76, -40, -14.9, 120),
    exX(circ(RO + .06, ECC, 0, 96), PX[0] - .02, -50), exX(cover2.offset(.08, 'Round'), -61.25, -50), kid(.5, 2.7, 22, 30.5, -76, PX[0]), kid(3.6, 5.8, 22, 30.5, -76, PX[0]), ...scr.map(([z, y]) => cylX(-70.5, -61, 2.05, y, z, 14)),
    latheX([[-90, 22.8], [-82.6, 22.8], [-81.9, 22], [-76, 22], [-76, 17], [-60, 17]], 64), ...bolts.map(([z, y]) => cylX(-90, -74, 9.4, y, z, 28)), ...bolts.map(([z, y]) => cylX(-90, -50, 4.1, y, z, 18)),
    cylX(-90, -50, 5.1, 10, -144, 24), cylX(-90, -83.6, 15, 10, -144), cylY(-20, 47, 7.02, RV[0], RV[1], 28), place(cylY(0, 40, 4, 0, 0, 16), [RV[0], 38, RV[1]], [0, -.28, 1]),
    box(-80, -45, 36, -50, -31.6, 90), ringX([[-90, 47], [-90, 60], [-73.6, 60], [-73.6, 47]], 96).intersect(box(-95, -80, -80, -70, -14.9, 80)), cylY(-40, -12, 8.4, PINLET[0], PINLET[1], 28), cylZ(27, 62, 4, -74.5, -17, 18), cylZ(56, 66, 4, -71, -17, 18), ...[-15, 15].map(d => cylY(-33, -20, 3.05, PINLET[0], PINLET[1] + d, 16)))));
  const pb = L.bolt({ d: 8, L: 38, af: 12, head: 5, flange: 17, finish: 'zincYellow' });
  add('oil_pump_assembly', U(body, ...bolts.map(([z, y]) => pb.transform(frameY([-74, y, z], [-1, 0, 0])))));
  add('oil_pump_cover', fin(cut(exX(cover2.subtract(circ(17.2)), -61.2, -58.65, .3), ...scr.map(([z, y]) => U(cylX(-62, -58, 2.1, y, z, 16), latheX([[-60.6, 2.1], [-59, 3.4], [-58, 3.4]], 24).translate([0, y, z])))), 'machIron'));
  const cs = cut(fin(latheX([[-70, 1.5], [-69.4, 1.98], [-60.6, 1.98], [-59, 3.3], [-58.68, 3.3]], 24), 'zinc'), fin(U(box(-59.8, -2.1, -.45, -58, 2.1, .45), box(-59.8, -.45, -2.1, -58, .45, 2.1)), 'steel'));
  add('oil_pump_cover_screws', scr.map(([z, y]) => ({ geo: cs, at: tr(0, y, z) })));
  const gk = u2(h2(circ(9.6, -63, 93), circ(9.6, -39, 55)), h2(circ(9.6, -63, 93), circ(9.6, -90, 59)), h2(circ(9.6, -90, 59), circ(9.6, -95, 10)), h2(circ(9.6, -39, 55), circ(8, -30, 44)), h2(circ(9.6, 33, 56), circ(9.6, 94, 14)), rect(-97, -14.9, 97, -3), circ(9.6, -95, 10), circ(9.6, 94, 14), circ(47));
  add('oil_pump_gasket', fin(exX(L.roundCs(gk, 2).subtract(u2(circ(RO + 7.4, ECC, 0), rect(-120, -80, 120, -14.8), ...bolts.map(([z, y]) => circ(4.1, z, y, 18)))), -58.55, -58.05), 'gasket'));
  // relief valve: plunger, spring, seat, cotter pin, dropped in from below
  const px = RV[0], pz = RV[1];
  const plunger = cut(fin(latheY([[25, 6.4], [25.6, 6.88], [45, 6.88], [46, 5.6]], 32), 'ground'), fin(U(cylY(24, 42, 5.2, 0, 0, 24), ringY([[36, 6.5], [36, 8], [38, 8], [38, 6.5]], 32)), 'steel'));
  add('oil_pump_relief_valve', U(plunger, fin(L.coil(48, 9.6, 1.7, 9, { n: 6 }), 'steel').translate([0, -6, 0]), fin(latheY([[-9.4, 5.6], [-9, 6.6], [-6.8, 6.6], [-6.3, 6], [-6.3, 3.6], [-3, 3.4]], 28), 'zinc'), fin(U(L.sweep([[0, -10.6, -6.95], [0, -10.6, 6.95]], 1.1, { n: 8 }), L.sweep([[-1.6, -13, -1], [-1.6, -11.6, 0], [1.6, -11.6, 0], [1.6, -13, -1]], .7, { n: 6 })), 'steel')).translate([px, 0, pz]));

  // ================= pickup =================
  const [ix, iz] = PINLET, fl = h2(circ(11.6, ix, iz), circ(5.4, ix, iz - 15), circ(5.4, ix, iz + 15)), flh = u2(circ(3.2, ix, iz - 15, 16), circ(3.2, ix, iz + 15, 16));
  add('oil_strainer_gasket', fin(exY(fl.subtract(u2(flh, circ(8.6, ix, iz))), -32.4, -31.6), 'gasket'));
  const path = L.bend([[ix, -33, iz], [ix, -57, iz + 1], [ix + 26, -78, 69.5], [168, -78, 69.5], [190, -100, 42], [212, -106, 10], [212, -119, 5]], [18, 22, 34, 26, 14], 5), sy = Q.path, SX = 212, SZ = 5;
  const pick = U(fin(L.tube(path, 10, 8.4, { n: 16 }), 'zincYellow'), fin(exY(fl.subtract(u2(flh, circ(8.4, ix, iz))), -37.4, -32.4, .6), 'zincYellow'),
    fin(ringY([[-119.5, 8.4], [-118, 10.4], [-116.6, 10.4], [-117.2, 12.6], [-119, 17], [-120.4, 24], [-122.4, 26.6], [-131, 27.5], [-132.4, 27.5], [-132.4, 24.4], [-131.4, 24.4], [-131.2, 26.2], [-123, 25.6], [-121.6, 23.4], [-120.4, 16.4]], 56).translate([SX, 0, SZ]), 'zincYellow'),
    // mesh: two layers of crossed wires with a cross stamped over them
    fin(U(...[-20, -15, -10, -5, 5, 10, 15, 20].flatMap(u => { const w = Math.sqrt(26 ** 2 - u * u); return [box(SX + u - .5, -131.2, SZ - w, SX + u + .5, -130.4, SZ + w), box(SX - w, -131.3, SZ + u - .5, SX + w, -130.5, SZ + u + .5)]; }), box(SX - 26, -132.4, SZ - 2.5, SX + 26, -131.2, SZ + 2.5), box(SX - 2.5, -132.4, SZ - 26, SX + 2.5, -131.2, SZ + 26)), 'steel'),
    ...[-15, 15].map(d => L.bolt({ d: 6, L: 13, af: 8, head: 4, finish: 'zinc' }).transform(frameY([ix, -37.4, iz + d], [0, -1, 0]))));
  // stay: a strap from the tube to a stud under the baffle
  const stay = U(fin(cut(U(box(152, -88, 45, 168, -86, 70), cylY(-88, -86, 8, 160, 45, 24), box(154, -89, 62, 166, -86, 69)), cylY(-90, -80, 3.2, 160, 45, 16)), 'zincYellow'), L.nut({ d: 6, af: 10, h: 5, flange: 13, finish: 'zinc' }).transform(frameY([160, -88, 45], [0, -1, 0])));
  add('oil_pickup_strainer', U(pick, stay));

  // ================= sump =================
  const F = -16.4, B0 = -89.4, sgn = [1, -1];
  const prof = [[-75, -4], [-75, -90], [142, -90], [168, -136], [312, -136], [312, -4]];
  const ribX = [-62, -20, 30, 80, 130, 180, 230, 280], bot = x => x < 146 ? -92 : -138;
  const skin = (x, y, z) => max(hypot(y, z) - 94.4, abs(x - 121.5) - 195.5, y + 14);
  const out = Q.U(8, Q.polyZ(prof, -86.7, 86.7, 5, 9), skin, sgn.map(s => [Q.box(-77, -25, s > 0 ? 72 : -100, 317, -14, s > 0 ? 100 : -72, 2.5), PAN_X.map(x => Q.cyl([x, -41, 91.2 * s], [x, -14, 91.2 * s], 9, 1.5)),
    ribX.map((x, i) => Q.cap([x, -20, 93 * s], [x, x < 146 ? -86 : -131, 88.5 * s], 3.8, 3.2)), [192.5, 267.5].map(x => Q.cap([x, -30, 93 * s], [x, -131, 88.5 * s], 3.8, 3.2)),
    Q.cyl([LONG[0], -86, LONG[1] * s], [LONG[0], -14, LONG[1] * s], 9.5, 2), Q.cap([262, -22, 88 * s], [309, -24, 158 * s], 5, 4), Q.cap([268, -80, 84 * s], [309, -86, 132 * s], 5, 4), Q.cap([285, -128, 60 * s], [309, -136, 70 * s], 5, 4)]),
    [-66, -44, -22, 0, 22, 44, 66].map(z => Q.cap([178, -141.5, z], [300, -141.5, z], 3.2)),
    Q.polyX([[-170, -26], [170, -26], [146, -78], [68, -141], [-68, -141], [-146, -78]], 303, 319.5, 12.5, 2.5), Q.box(312, -27, -97, 326, -14, 97, 2), Q.cyl([312, 0, 0], [326, 0, 0], 66, 2),
    Q.cyl([229.5, -121, 70], [229.5, -121, 95], 15, 2));
  const inn = Q.polyZ([[-70, -4], [-70, -86], [148.5, -86], [174.5, -132], [304.5, -132], [304.5, -4]], -82, 82, 5, 8), tunnel = (x, y, z) => max(hypot(y, z) - 89.6, abs(x - 142) - 167.4);
  const windows = Q.polyX([[-124, -34], [-146, -34], [-124, -68]], 290, 330, 4, 1), windows2 = Q.polyX([[124, -34], [146, -34], [124, -68]], 290, 330, 4, 1), inrib = Q.U(3, PAN_X.flatMap(x => sgn.map(s => Q.cyl([x, -39, 92 * s], [x, x < 146 ? -95 : -145, 92 * s], 11.8, 1.5))), [40, 100, 206, 256].flatMap(x => sgn.map(s => Q.cap([x, -58, 85.4 * s], [x, x < 146 ? -86 : -130, 85.4 * s], 3.6))), Q.cap([152, -106, -80], [152, -106, 80], 3));
  let pan = SC((x, y, z) => { let d = max(out(x, y, z), y + 13.9); if (d > 5) return d; d = max(d, -max(min(inn(x, y, z), tunnel(x, y, z)), -inrib(x, y, z))); return max(d, -windows(x, y, z), -windows2(x, y, z)); }, [-84, -158, -186, 330, -12, 186], 3.1, 'castAl', TB * 1.2);
  const holesDown = PAN_X.flatMap(x => sgn.map(s => U(cylY(-45, 0, 3.15, x, 92 * s, 16), cylY(-170, -39, 8.5, x, 92 * s, 32))));
  pan = cut(pan, mach(U(box(-100, F, -200, 330, 10, 200), box(317, -170, -200, 330, F, 200).subtract(U(cylX(316, 326, 66.5), box(316, -30, -98, 326, 0, 98))), cylX(325.8, 340, 70), cylX(309.4, 340, 60), cylX(-90, -64, 50), box(-74.6, -37, 42, -60, 0, 81.9), ...holesDown,
    ...sgn.map(s => U(cylY(-100, 0, 5.1, LONG[0], LONG[1] * s, 20), cylY(-170, -84.9, 12.6, LONG[0], LONG[1] * s, 28))), ...BELL.pan.map(([z, y]) => cylX(290, 330, 5.5, y, z, 20)), ...BELL.pan.map(([z, y]) => cylX(280, 303.6, 11, y, z, 28)), cylZ(76, 100, 7.05, 229.5, -121, 24), cylZ(94, 110, 17, 229.5, -121))));
  add('oil_pan', pan);
  const b6 = L.bolt({ d: 6, L: 35, af: 10, head: 5, flange: 12, finish: 'zincYellow' }), b10 = L.bolt({ d: 10, L: 84, af: 14, head: 7, flange: 20, finish: 'zincYellow' });
  add('oil_pan_bolts', [...PAN_X.flatMap(x => sgn.map(s => ({ geo: b6, at: frameY([x, -39, 92 * s], [0, -1, 0]) }))), ...sgn.map(s => ({ geo: b10, at: frameY([LONG[0], -84.9, LONG[1] * s], [0, -1, 0]) }))]);
  add('oil_drain_washer', { geo: L.washerY(22, 14.2, 1.5, 'copper'), at: frameY([229.5, -121, 94], [0, 0, 1]) });
  add('oil_drain_plug', { geo: L.bolt({ d: 14, L: 17, af: 19, head: 9, flange: 22, finish: 'zinc' }), at: frameY([229.5, -121, 95.5], [0, 0, 1]) });
  // arch strips with a foot along each rail
  const strip = (r0, r1, z1, x0, x1) => fin(exX(u2(L.ring2(r1, r0).intersect(rect(-200, -200, 200, F)), sgn.map(s => rect(min(s * (r0 - 1.2), s * z1), F, max(s * (r0 - 1.2), s * z1), -14.95).subtract(circ(r0)))), x0, x1, .4), 'rubber');
  add('oil_pan_gasket_a', strip(47.1, 49.95, 84, -79.4, -74.4)); add('oil_pan_gasket_b', strip(57.1, 59.95, 97, 317.6, 325.4));

  // ================= baffle: half tube with three inward beads, windows and slots, flat rails =================
  const beads = [42.75, 128.25, 213.75], line = o => { const p = [[-22, 89.4 - o]]; for (const b of beads) p.push([b - 9, 89.4 - o], [b - 5, 84.6 - o], [b + 5, 84.6 - o], [b + 9, 89.4 - o]); p.push([306, 89.4 - o]); return p; };
  let baf = U(ringX([...line(0), ...line(1.3).reverse()], 72).intersect(box(-30, -100, -100, 310, -14.95, 100)), ...sgn.map(s => U(box(-22, F, s > 0 ? 84.4 : -99.5, 306, -14.95, s > 0 ? 99.5 : -84.4), box(-80, F, s > 0 ? 86.5 : -99.5, 317, -14.95, s > 0 ? 99.5 : -86.5))).map(b => b.subtract(cylX(-23, 307, 88.1, 0, 0, 72))));
  const at = (g, a) => g.rotate([a, 0, 0]), slotY = (x0, x1, w) => exY(h2(circ(w, x0, 0, 14), circ(w, x1, 0, 14)), -100, -78), sq = (x, a) => exY(L.roundCs(rect(x - 11, -9, x + 11, 9), 2.5), -100, -78);
  baf = cut(baf, ...D.cylX.flatMap((c, i) => [at(sq(c - 14, 0), 50), at(sq(c + 14, 0), 50), at(sq(c - 14, 0), -50), at(sq(c + 14, 0), -50), ...[-16, 16].map(a => at(slotY(c - 20, c + 20, 3), a))]), ...PAN_X.flatMap(x => sgn.map(s => cylY(-20, -10, 3.2, x, 92 * s, 16))), place(cylY(-160, 0, 7, 0, 0, 20), [292, 60, 84], [8, 312, 44]));
  const studB = fin(U(latheY([[-95, 2.4], [-94.4, 2.9], [-77, 2.9]], 16), latheY([[-86, 7], [-85, 7.6], [-77.6, 7.6]], 24).intersect(cylX(-20, 20, 91, 0, -45)).subtract(cylX(-20, 20, 88.7, 0, -45))).translate([160, 0, 45]), 'zinc');
  add('oil_pan_baffle', U(fin(baf, 'baffle'), studB));

  // ================= filter, joint, sender: built along +Y, axis then turned to -Z =================
  const toZ = (x, y, z) => frameY([x, y, z], [0, 0, -1]);
  const flutes = [...Array(14)].map((_, i) => { const a = i * 2 * PI / 14; return cylY(50, 80, 3.8, 36.8 * cos(a), 36.8 * sin(a), 14).intersect(cylY(50, 80, 33.2)); });
  const can = cut(fin(ringY([[2.4, 25], [2.4, 31.6], [3.2, 32.8], [5, 32.8], [6.2, 34], [59, 34], [64.4, 31.8], [67.2, 27.4], [68, 21], [68, 0], [66.9, 0], [66.9, 20.6], [66, 26.4], [63.5, 30.8], [58.6, 32.9], [7, 32.9], [6.4, 25]], 72), 'filterPaint'), fin(U(flutes), 'filterPaint'));
  const pl = []; for (let i = 0; i < 88; i++) { const a = i * PI / 44, r = i % 2 ? 29.5 : 19; pl.push([r * cos(a), r * sin(a)]); }
  const plate = cut(fin(ringY([[2.4, 10.1], [2.4, 25.2], [6.4, 25.2], [6.4, 13], [12, 13], [12, 10.1]], 56), 'zinc'), fin(U([...Array(8)].map((_, i) => cylY(0, 9, 2.8, 18.5 * cos(i * PI / 4), 18.5 * sin(i * PI / 4), 16))), 'steel'));
  const el = U(fin(exY(L.poly(pl).subtract(circ(16)), 14, 58), 'gasket'), fin(ringY([[12.4, 13.6], [12.4, 30.5], [14, 30.5], [14, 13.6]], 48), 'zinc'), fin(latheY([[58, 30.5], [59.4, 30.5]], 48), 'zinc'), fin(ringY([[14, 14.6], [14, 16], [58, 16], [58, 14.6]], 32), 'steel'));
  add('oil_filter', { geo: U(can, plate, el, fin(ringY([[.02, 26.6], [.02, 30.4], [.6, 31.2], [2.4, 31.2], [2.4, 25.8]], 64), 'rubber')), at: toZ(115, 62, -96) });
  add('oil_filter_joint', { geo: cut(U(L.bolt({ d: 19.9, L: 13, af: 24, head: 5, finish: 'steel' }), L.stud(19.9, 16.5, 'steel').translate([0, 4, 0])), fin(cylY(-20, 30, 6.4, 0, 0, 28), 'steel')), at: toZ(115, 62, -88) });
  const sen = U(fin(L.bolt({ d: 9.9, L: 11, af: 17, head: 9, finish: 'brass' }), 'brass'), fin(latheY([[8.9, 9], [10, 13], [15, 13], [17, 20.4], [18, 21], [40, 21], [41.4, 20.4], [42, 18.6]], 56), 'zincYellow'), fin(latheY([[42, 17.6], [45, 17], [46, 10], [51, 9.4], [52, 8.4]], 40), 'blackPaint'), fin(latheY([[51.8, 3], [54, 3], [54, 2], [60, 2], [60.6, 1.4]], 16), 'brass'), fin(ringY([[29, 20.9], [28.6, 21.5], [30, 21.7], [31.4, 21.5], [31, 20.9]], 56), 'zincYellow'));
  add('oil_pressure_sender', { geo: sen, at: toZ(165, 118, -88) });
}
