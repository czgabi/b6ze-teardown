// Cylinder block, main bearings and caps, rear seal, flywheel, end plate, piston oil jets.
const { hypot, sqrt, max, min, abs, PI, sin, cos } = Math;
// ---- distance fields that know their own bounds, so big unions stay fast (also used by lube.mjs) ----
const B = (f, ...b) => { f.b = b; return f; };
const sd2 = pts => (u, v) => { let d = 1e18, s = 1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay, t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), qx = wx - ex * t, qy = wy - ey * t; d = min(d, qx * qx + qy * qy); const a = v >= ay, b = v < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * sqrt(d); };
const slab = (A, H) => sqrt(max(A, 0) ** 2 + max(H, 0) ** 2) + min(max(A, H), 0);
export const sd = L => ({
  box: (x0, y0, z0, x1, y1, z1, r = 3) => B(L.S.box(x0, y0, z0, x1, y1, z1, r), x0, y0, z0, x1, y1, z1),
  cap: (a, b, r0, r1 = r0) => { const R = max(r0, r1); return B(L.S.cap(a, b, r0, r1), ...a.map((v, i) => min(v, b[i]) - R), ...a.map((v, i) => max(v, b[i]) + R)); },
  cyl: (a, b, r, e = 1.5) => B(L.S.cyl(a, b, r, e), ...a.map((v, i) => min(v, b[i]) - (v === b[i] ? r : 0)), ...a.map((v, i) => max(v, b[i]) + (v === b[i] ? r : 0))),
  path: (pts, r) => { const R = i => Array.isArray(r) ? r[i] : r, c = pts.slice(1).map((p, i) => sd(L).cap(pts[i], p, R(i), R(i + 1))); return B((x, y, z) => { let d = 1e9; for (const f of c) d = min(d, f(x, y, z)); return d; }, ...[0, 1, 2].map(k => min(...c.map(f => f.b[k]))), ...[3, 4, 5].map(k => max(...c.map(f => f.b[k])))); },
  // outline in (z, y) or (x, y), grown by R with round corners, between two planes, edge radius e
  polyX: (pts, x0, x1, R = 4, e = 2) => { const f = sd2(pts), m = (x0 + x1) / 2, h = (x1 - x0) / 2, us = pts.map(p => p[0]), vs = pts.map(p => p[1]); return B((x, y, z) => slab(f(z, y) - R + e, abs(x - m) - h + e) - e, x0, min(...vs) - R, min(...us) - R, x1, max(...vs) + R, max(...us) + R); },
  polyZ: (pts, z0, z1, R = 4, e = 2) => { const f = sd2(pts), m = (z0 + z1) / 2, h = (z1 - z0) / 2, us = pts.map(p => p[0]), vs = pts.map(p => p[1]); return B((x, y, z) => slab(f(x, y) - R + e, abs(z - m) - h + e) - e, min(...us) - R, min(...vs) - R, z0, max(...us) + R, max(...vs) + R, z1); },
  // smooth union that skips far-away members
  U: (k, ...fs) => { fs = fs.flat(3).filter(Boolean); return (x, y, z) => { let d = 1e9; for (const f of fs) { const b = f.b; if (b) { const q = max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5]); if (q >= d + k) continue; } const e = f(x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; }; },
});
// like L.cast, but the surface is searched for along every grid edge: thin fins and small rims come out crisp
export const sculpt = L => (f, b, edge, finish, tol) => { const m = L.Manifold.levelSet(p => -f(p[0], p[1], p[2]), { min: b.slice(0, 3), max: b.slice(3) }, edge, 0, .04); if (m.status() !== 'NoError' || m.isEmpty()) throw new Error('sculpt failed'); const o = L.fin(m.simplify(tol), finish); L.sdfOf.set(o.originalID(), f); return o; };
// shared by block, end plate, sump and seal housing: [z, y]
export const BELL = { up: [[85, 196], [-85, 196]], low: [[173, 6], [-170, 4]], pan: [[146, -78], [-146, -78], [68, -141], [-68, -141]] };
export const REAR_BOLTS = [[37, 55], [-40, 55], [68, 2], [-68, 2]], PUMP_BOLTS = [[-63, 93, -68, 20], [-90, 59, -68, 20], [-39, 55, -74, 30], [33, 56, -74, 30], [-95, 10, -68, 20], [94, 14, -84, 50]];
// Pan bolts: six in line each side and one set inward at the rear corner, measured on a photo of the bare rail (check_shapes.json: x +/-2.5, z +/-2, corner +/-3).
// The rail is wider on the exhaust side: outer edges z +114 and -110, inner edges about +93 and -87.
export const PAN_X = [-16.5, 43, 101.5, 155, 213, 268], PAN_Z = 103.5, CORNER = [303, 81.5], RAIL = [-110, 114], LONG = [298, 115];
// Water pump on the block's front face, [y, z]: four M8 and the chamber, from manual figure 05U0BX-203 and a maker photo (bolts +/-3, chamber +/-4)
export const WP_BOLTS = [[192, -35], [164.5, 47.5], [119, -41.5], [87, 27.7]], WP = [155.5, -2];
// Alternator pivot, axis along X: [y, z]. The oil pump's eye ends at the block face x -58; behind it the block has an ear of its own, back to x -13 (photo of the bare block from below).
export const PIVOT = { p: [10, -144], front: -79, rear: -13, r: 12.8, hole: 5.25 };
// Head gasket hole map, [x, z, r] or two circles joined, unchanged from research/shapes_b.json (z + is exhaust, +/-1)
const HOLES = [...[-23.2, 63, 156.1, 235.2, 281.5].map(x => [x, -48, 1.75]), ...[43, 129.1, 215.2].map(x => [x, -27, 2.9]), [-16.3, 49.9, 4.85], ...[63, 149.1, 235.4].map(x => [x, 47.5, 4.85]), ...[43, 129.1, 215.3].map(x => [x, 27, 3.3]), [303.6, 24.3, 3.5], [-47.6, -18.6, 2.75], [-46.7, 24.4, 2.75]];
const SLOTS = [[210.6, -62.3, 220.2, -62.3, 7.2], [290.3, -63, 302.6, -63, 5.4], [-44.9, 60.4, -32.7, 60.4, 5.6], [290.9, 60.4, 303.3, 60.4, 5.6]], OILSLOT = [[129, -42.5, 6.8], [136.3, -56.6, 6.3]];
const PLATE_BOLTS = [[66, 130]], STARTER_EARS = [[-176.1, 89.2], [-108.7, 97.4]]; // starter holes: printed distances 85.3 / 111.6 / 67.9, the third is the lower gearbox hole [-170, 4]; figure 05U0BX-103 agrees within 6 mm
const STARTER = [-139.7, 61], GAL = [66, -72], JET = [21, -56] /* photo from below: 21 behind the cylinder, 56 to the intake side, +/-3 */, FEET = 66;
// side bosses [x, y], all INFERRED from line drawings (+/-10 mm): engine mounts both sides, figs 05U0BX-244 and -252; four empty A/C bracket bosses, -252; intake manifold bracket foot, -248.
// The figures put the low ones at y -5; they sit at 3 so the tapped holes pass over the sump bolt holes.
export const MOUNTS = [[146, 36], [146, 3], [236, 3]], MOUNT_Z = [115, -111] /* exhaust, intake: just outside the pan rail, whose edge runs straight past the mounts on the photo from below */, AC = [[56, 33], [56, 3], [93, 33], [93, 3]], STAY = [78, 3], STAY_Z = -116.5, FILTER = [115, 90];
// dipstick tube boss on the sump: mouth centre and the way the hole runs down (B-79 fig 239: the tube goes into the oil pan)
export const DIPSTICK = { p: [250, -51, 114], d: [-6, -60, -32] };

const TB = +(process.env.TB || .25);
export default function ({ D, L, add, timing, MAIN_X, HEAD_BOLTS }) {
  const { fin, U, cut, circ, rect, h2, u2, exX, exY, exZ, cylX, cylY, cylZ, box, tr, frameY, place, latheX, latheY, ringX, ringY } = L, Q = sd(L), SC = sculpt(L), C = D.cylX, M = MAIN_X, br = D.bore / 2, CZ = D.d('main_bearing_caps', 'bolt_spacing_z') / 2, CW = D.d('main_bearing_caps', 'width_z') / 2;
  const TIPS = [timing.pulleys[1], timing.pulleys[4]].map(p => [p.y, p.z]);
  const iron = m => fin(m, 'machIron');

  // ================= block casting =================
  const side = (z, r0, list) => list.map(([x, y, r = r0]) => Q.cyl([x, y, 50 * Math.sign(z)], [x, y, z], r, 1.5));
  const ALT = [[-26.5, 183], [38.5, 183]] /* alternator bracket, 99794-1260 (M12x60) twice */, PLUG_I = [[32, 137], [111, 149], [193, 150], [264, 150]], PLUG_E = [[57.5, 137], [128, 148], [200, 148], [268, 148]] /* catalogue 1030 lists 30 and 35 mm plugs only; photos show four alike a side */;
  const bossI = [[30, 18], [121, 18]], bossE = [[-42, 171, 11], [-42, 150, 11], [-22, 18], [115, 20], [188, 24]], BY = [230, 193] /* bypass pipe stay, B-83 fig 254 */, TUBE = [306, 170] /* dipstick tube bracket */;
  // round bosses: soft in the casting, their last millimetres are exact turned shapes so the rims stay clean: [x, y, r, face z]
  const PADS = [...[1, -1].flatMap(s => MOUNTS.map(([x, y]) => [x, y, 12, MOUNT_Z[s > 0 ? 0 : 1]])), ...AC.map(([x, y]) => [x, y, 9.5, MOUNT_Z[0]]), [87, 33, 9.5, MOUNT_Z[1]], [...STAY, 11.5, STAY_Z], [...BY, 11, 93], [...TUBE, 8, 88], ...bossE.map(([x, y], i) => [x, y, i < 2 ? 11 : 9.5, i < 2 ? 83 : 100]), ...bossI.map(([x, y]) => [x, y, 9.5, -100]), ...ALT.map(([x, y]) => [x, y, 12, -86]), [168, 120, 12.5, -88]];
  const padSoft = PADS.map(([x, y, r, z]) => Q.cyl([x, y, 50 * Math.sign(z)], [x, y, z - 2 * Math.sign(z)], r, 1.5));
  const upper = Q.U(14, Q.box(-68, 60, -65, 326, 216, 65, 6), C.map(c => Q.cyl([c, 60, 0], [c, 200, 0], 69, 4)));
  const ez = z => z > 0 ? z * .945 : z; // the exhaust side bulges: rail edge 93 there, 87 on the intake side
  const skirt = (x, y, z) => max(hypot(y, ez(z)) - 93, abs(x - 129.5) - 195, -19 - y);
  const body = Q.U(26, upper, skirt);
  // bellhousing arms: hollow gussets that thin out towards the bolt eye, open to the rear
  const armE = [[80, 66], [173, 6], [80, -6]], armI = [[-80, 3], [-170, 4], [-80, -6]];
  const arm = (pts, s, w, R) => { const g = sd2(pts), W = z => 319.5 - max(15, 15 + (w - 15) * (165 - s * z) / 80); return B((x, y, z) => slab(g(z, y) - R + 3, max(W(z) - x, x - 319.5) * .9 + 3) - 3, 250, -20, s > 0 ? 66 : -184, 319.5, 90, s > 0 ? 187 : -66); };
  const hollow = (pts, s, w) => { const g = sd2(pts), W = z => 319.5 - max(9, 8 + (w - 15) * (165 - s * z) / 80); return (x, y, z) => slab(g(z, y) + 1, (W(z) - x) * .9 + 3) - 3; }, holE = hollow([[98, 50], [98, 4], [146, 8]], 1, 62), holI = hollow([[-129, 1], [-129, -2], [-140, -1], [-140, 1]], -1, 48);
  const ext = Q.U(7, body,
    Q.box(-64, 192, -66, 323, 212, 66, 4), [[-44, 61, 14], [-33, 61, 14], [291, 61, 14], [303, 61, 14], [290.5, -63.5, 14], [303, -63.5, 14], [210, -62.4, 13.6], [221, -62.4, 13.6], [135, -56, 14]].map(([x, z, R]) => Q.cyl([x, 178, z], [x, 212, z], R, 3)), // tabs of the gasket outline: none at the front on the intake side
    Q.cap([136.3, 200, -59], [136.3, 72, -71], 8), // oil way up to the head
    // pan rails with a boss over every sump bolt
    [1, -1].map(s => [Q.box(-63, -19, s > 0 ? 70 : RAIL[0], 322, -6, s > 0 ? RAIL[1] : -70, 2.5), PAN_X.map(x => Q.cyl([x, -19, (PAN_Z - 1.2) * s], [x, 2, (PAN_Z - 1.2) * s], 7.5, 3))]),
    // front face: flange that carries pump and covers
    Q.polyX([[-92, -12], [92, -12], [88, 22], [46, 64], [-44, 90], [-62, 92], [-88, 62]], -62, -46, 9, 3), TIPS.map(([y, z]) => Q.cyl([-62, y, z], [-44, y, z], 9.5, 3)) /* metal round the clearance pockets below */, PUMP_BOLTS.map(([z, y, s, l]) => Q.cyl([-62, y, z], [max(-34, s + l + 8), y, z], 10.5, 3)), [1, -1].map(s => Q.path([[-56, 206, 66 * s], [-56, 100, 66 * s], [-56, 70, 70 * s]], 9)),
    // forward ear on the intake side: rear half of the alternator pivot, a blind hole from below in a flat pad, and a lug past the eye (photo from below; lug height from figure 05U0BX-203)
    Q.cyl([-60.5, ...PIVOT.p], [PIVOT.rear, ...PIVOT.p], PIVOT.r, 1), Q.polyX([[-90, -9], [-132, -9], [-158, 5], [-158, 15], [-130, 15], [-90, 10]], -60.5, -30, 5, 2.5), Q.polyX([[-90, -6], [-140, 4], [-140, 14], [-90, 10]], -60.5, -16, 5, 3), Q.cyl([-40, -18, -121], [-40, 4, -121], 14, 2), Q.cap([-26, 0, -92], [20, -2, -92], 9, 4),
    // rear face, upper ears and bellhousing arms
    [1, -1].map(s => [Q.path([[314, 200, 78 * s], [314, 140, 67 * s], [314, 84, 72 * s]], [11, 9, 10]), Q.cap([278, 197, 60 * s], [311, 196, 85 * s], 10, 12), Q.cyl([299, 196, 85 * s], [320, 196, 85 * s], 13, 2), Q.cyl([LONG[0], -17.5, LONG[1] * s], [LONG[0], 9, LONG[1] * s], 11, 3)]),
    arm(armE, 1, 62, 12), arm(armI, -1, 48, 11.5),
    // intake side
    [1, -1].map(s => [Q.cap([146, 36, 92 * s], [146, 3, 96 * s], 6), Q.cap([146, 3, 95 * s], [236, 3, 95 * s], 5)]), padSoft, Q.cap([87, 33, -92], [80, 3, -96], 4.5), Q.cyl([...FILTER, -55], [...FILTER, -99], 35.5, 3), Q.cap([...FILTER, -70], [150, 66, -70], 16, 8),
    Q.cap([-56, ...GAL], [300, ...GAL], 11), Q.cap([168, 120, -72], [168, 66, -72], 9), side(-73.5, 21.5, PLUG_I),
    Q.path([[45, 190, -70], [47, 172, -68], [56, 150, -66]], [8, 6, 4]), Q.path([[130, 190, -70], [138, 172, -68]], [8, 6]), Q.cap([236, 190, -68], [240, 100, -70], 5, 3),
    // exhaust side
    [[0, 1], [2, 3], [0, 2], [1, 3]].map(([a, b]) => Q.cap([...AC[a], AC[a][1] > 9 ? 90 : 96], [...AC[b], AC[b][1] > 9 ? 90 : 96], 4)), Q.cap([93, 33, 90], [146, 36, 90], 3.5), side(73.5, 21.5, PLUG_E),
    M.slice(1, 4).map((m, i) => Q.path([[m - 6 + i * 2, 194, 68], [m, 110, 69], [m + 1, 62, 75], [m + 1, 28, 90], [m + 1, -8, 95]], [5, 4, 4, 4.5, 6])), Q.path([[100, 132, 69], [99, 152, 71], [106, 168, 72], [118, 177, 72], [132, 180, 72], [146, 176, 72], [157, 165, 71], [160, 148, 69]], 6.5),
    Q.path([[-20, 194, 68], [-14, 120, 69], [-10, 60, 75], [-8, 36, 86]], [4, 3.5, 3.5, 3]));
  // crankcase bays: wide in the rod plane, drawn in towards the bulkheads
  const bay = C.map((c, i) => (x, y, z) => { const a = abs(x - c), r = hypot(y, ez(z)), R = 88.2 - (sqrt((a - 15) ** 2 + 9) + a - 15) * .46; return slab((r - R) * .69 + 4, a - 31.6 + 4) - 4; });
  const col = HEAD_BOLTS.map(([x, z]) => { const s = Math.sign(z); return (X, Z) => { const t = max(0, min(1, (Z - z) / (20 * s))); return hypot(X - x, Z - z - 20 * s * t) - 9; }; });
  // front corner on the exhaust side: the front wall ends at z 47 below y 138 (figure 05U0BX-203), the water pump's inlet stands in the recess. How deep it goes back is INFERRED
  const corner0 = Q.box(-90, 62, 47, -28, 138, 120, 4);
  const jacket = (x, y, z) => { const v = max(abs(y - 145.5) - 50.5); if (v > 12) return v; const ax = abs(x - 129) - 163.5, az = abs(z) - 46.5; let d = hypot(max(ax, 0), max(az, 0)) + min(max(ax, az), 0) - 14; for (const c of C) d = max(d, 43.5 - hypot(x - c, z)); for (const k of col) d = max(d, -k(x, z)); if (x > 120 && x < 152 && z < -40) d = max(d, 7.5 - hypot(x - 136.3, z + 58)); if (x < 0 && z > 20) d = max(d, 5 - corner0(x, y, z)); return slab(d + 3, v + 3) - 3; };
  // photo of a bare 1.6 block: only the two rails are machined underneath, the bulkheads between them stay as cast, set back from the rail
  const setback = Q.U(0.01, [1, -1].map(s => Q.box(-90, -60, s > 0 ? 62 : -78, 288, 3.5, s > 0 ? 78 : -62, 5)));
  const starter = Q.cyl([157, STARTER[1], STARTER[0]], [340, STARTER[1], STARTER[0]], 52, 2);
  const f = (x, y, z) => { let d = ext(x, y, z); if (d > 6) return d; const sm = (a, k) => { const h = max(k - abs(d - a), 0) / k; d = max(d, a) + h * h * k * .25; }; for (const b of bay) sm(-b(x, y, z), 2); d = max(d, -jacket(x, y, z)); if (x < -10 && z > 30) sm(-corner0(x, y, z), 4); if (y < 12) sm(-setback(x, y, z), 4); if (x > 150) { sm(-starter(x, y, z), 3); if (x > 240) { sm(-holE(x, y, z), 3); if (z < -90) sm(-holI(x, y, z), 3); } } return d; };
  let blk = SC(f, [-72, -23, -186, 329, 219, 190], 3.5, 'castIron', TB * 1.5);
  // bore skirts reaching down into the bays, as exact turned shapes so their feet stay clean
  blk = U(blk, fin(U(C.map(c => ringY([[68, br - .5], [68, 42.9], [68.6, 43.5], [93, 43.5], [93, br - .5]], 96).translate([c, 0, 0]).intersect(box(c - 40, 60, -60, c + 40, 100, 60)))), 'castIron'));

  blk = cut(blk, fin(U(PADS.map(([x, y, r, z]) => { const g = Math.sign(z), a = z - 1.4 * g, b = z + 6 * g; return cylZ(Math.min(a, b), Math.max(a, b), y < 8 ? r + .5 : r + 5, x, y, 32); })), 'castIron')); // nothing cast stands past a machined face
  blk = U(blk, fin(U(PADS.map(([x, y, r, z]) => { const e = .35, a = Math.min(11, Math.abs(z) - 70), m = latheY([[-a, r + e], [-.4, r + e], [.4, r + e - .8]], 32); return m.transform(frameY([x, y, z], [0, 0, Math.sign(z)])); })), 'castIron'));

  // ================= machining =================
  const cs = [];
  cs.push(box(205, 202.5, 81.2, 255, 230, 110) /* the exhaust gasket hangs down here */, box(-80, D.deck, -200, 340, 230, 200), box(-80, -40, -200, 340, D.rail, 200), box(-80, -40, -200, -58, 230, 200), box(317, -40, -200, 340, 230, 200));                      // deck, rail, front, rear
  cs.push(...MOUNTS.flatMap(([x, y]) => [cylZ(-124, MOUNT_Z[1], 13, x, y), cylZ(MOUNT_Z[0], 128, 13, x, y)]), ...AC.map(([x, y]) => cylZ(MOUNT_Z[0], 128, 11, x, y)), cylZ(-124, MOUNT_Z[1], 11, 87, 33), cylZ(-130, STAY_Z, 13, ...STAY), cylZ(93, 110, 13, ...BY), cylZ(88, 110, 10, ...TUBE), cylZ(-110, -88, 15, 168, 120), cylZ(-110, -96, 37, ...FILTER), ...ALT.map(p => cylZ(-110, -86, 14, ...p)), ...ALT.map(p => cylZ(-88, -66.5, 6.05, ...p, 24)));
  cs.push(...bossI.map(([x, y]) => cylZ(-110, -100, 11, x, y)), ...bossE.map(([x, y], i) => cylZ(i < 2 ? 83 : 100, 110, i < 2 ? 13 : 11, x, y)));
  const drill = (geo, r) => geo; // plain names keep the lists readable
  // tensioner and idler bolts (99796-1045, M10x45): their posts are the two end lobes of the water pump casting (catalogue leaf n935, manual B-43), the block face is flat there.
  // The tips pass 2 mm behind that face, so the block has two shallow clearance pockets. INFERRED
  // the water pump's body reaches a little higher than the recess: room for it beside the boss at y 150
  cs.push(box(-60, 130, 47, -48.4, 146.4, 90), box(-60, 130, 76.5, -50.8, 151.4, 90), box(-52, 130, 80.6, -43.2, 143.9, 90));
  cs.push(ringX([[-26, 13], [-26, 26], [-12, 26], [-12, 13]], 48).translate([0, ...PIVOT.p]).intersect(box(-30, -10, -180, -10, 60, -121)));
  cs.push(...TIPS.map(p => cylX(-60, -55.6, 5.4, ...p, 24)), cylX(PIVOT.rear, PIVOT.rear + 9, 15, ...PIVOT.p), cylX(-60, PIVOT.rear + 1, PIVOT.hole, ...PIVOT.p, 24));
  cs.push(...MOUNTS.flatMap(([x, y], i) => { const e = [82.5, 86, 88][i]; return [cylZ(MOUNT_Z[1] - 2, MOUNT_Z[1] + 104 - e, 5.05, x, y, 20), cylZ(MOUNT_Z[0] - 104 + e, MOUNT_Z[0] + 2, 5.05, x, y, 20)]; }), ...AC.map(([x, y]) => cylZ(101.5, 117, 5.05, x, y, 16)), cylZ(-113, -95, 5.05, 87, 33, 16), cylZ(-118, -90.5, 5.05, ...STAY, 20) /* 99794-1035B (M10x35) */, cylZ(77, 95, 5.05, ...BY, 20), cylZ(75, 90, 3.05, ...TUBE, 16), ...bossI.map(([x, y], i) => i === 1 ? cylZ(-102, -81.5, 5.05, x, y, 20) /* starter stay, 99794-1020 (M10x20) */ : cylZ(-102, -90, 4.05, x, y, 16)), ...bossE.map(([x, y], i) => cylZ((i < 2 ? 83 : 100) - (i < 2 ? 16 : 7.4), 102, i < 2 ? 5.05 : 4.05, x, y, 16)));
  cs.push(...HEAD_BOLTS.map(([x, z]) => latheY([[148, 4.6], [150, 5.55], [D.deck - 1, 5.55], [D.deck, 6.55], [D.deck + 1, 6.55]], 24).translate([x, 0, z])));
  cs.push(...PAN_X.flatMap(x => [PAN_Z, -PAN_Z].map(z => cylY(-16, -6.6, 3.05, x, z, 16))), ...[1, -1].flatMap(s => [cylY(-16, 3, 5.05, LONG[0], LONG[1] * s, 20), cylY(-16, -5.6, 3.05, CORNER[0], CORNER[1] * s, 16)]));
  cs.push(...WP_BOLTS.map(([y, z], i) => [y, z, i < 2 ? 9.6 : 22]) /* water pump, 99794-0825 (M8x25), qty 4; the two high ones stop short of the head bolt holes */.map(([y, z, d]) => cylX(-59, -58 + d, 4.05, y, z, 16)), ...PUMP_BOLTS.map(([z, y, seat, len]) => cylX(-59, seat + len + 2, 4.05, y, z, 16)), ...REAR_BOLTS.map(([z, y]) => cylX(301, 318, 3.05, y, z, 16)), ...PLATE_BOLTS.map(([z, y]) => cylX(305.5, 318, 3.05, y, z, 16)));
  cs.push(...BELL.low.map(([z, y]) => cylX(295, 330, 5.5, y, z, 20)), ...BELL.up.map(([z, y]) => cylX(290, 330, 5.2, y, z, 20)));
  // the water pump chamber floor follows the back of the impeller, so it stays clear of the front head bolt hole
  cs.push(latheX([[-59, 39.5], [-48.8, 39.5], [-48.8, 37.5], [-48, 30], [-46.2, 14], [-44.6, 12]], 80).translate([0, ...WP]), cylX(305, 318, 20, 155, 0), latheX([[-59, 28.6], [-57.6, 27.4], [-57.2, 26.97], [311, 26.97]], 72), cylX(M[4] + 9.4, 318, 46), ringX([[-60, 0], [-60, 40.7], [-58, 40.7], [-57, 39.5], [-57, 0]], 72).translate([0, ...WP]));
  cs.push(...M.map((m, i) => box(i ? m - 12.5 : -60, -20, -CW - .05, i < 4 ? m + 12.5 : 320, 0, CW + .05)), ...M.flatMap(m => [cylX(m + 8.9, m + 12.6, 37), cylX(m - 12.6, m - 8.9, 37)]), ...M.flatMap(m => [CZ, -CZ].map(z => latheY([[-1, 6], [0, 6], [1, 5.05], [23, 5.05], [26, .1]], 20).translate([m, 0, z]))));
  // oil ways: main gallery, feeds to the mains, filter pad passages, sender, jets
  cs.push(cylX(-59, 302, 6, ...GAL, 20), ...M.map(m => place(cylY(0, 73, 3.2, 0, 0, 14), [m, ...GAL], [0, -GAL[0], -GAL[1]])));

  cs.push(cylZ(-89, -79, 26, ...FILTER, 48).subtract(cylZ(-90, -78, 14, ...FILTER, 32)), cylZ(-99, -88, 26, ...FILTER), cylZ(-99, -70, 9.98, ...FILTER), cylY(GAL[0], FILTER[1], 5, FILTER[0], GAL[1], 16), cylZ(-99, -82, 4.5, FILTER[0] + 19, FILTER[1], 16), cylZ(-90, -76, 5, 168, 120, 20), cylZ(-90, -72, 3, 168, 120, 12), cylY(66, 120, 3, 168, -72, 12));
  cs.push(...C.flatMap(c => [cylY(40, FEET, 10, c + JET[0], JET[1], 28), cylY(60, 84, 4.05, c + JET[0], JET[1], 16), box(c + JET[0] - 8, 40, JET[1], c + JET[0] + 8, 66, JET[1] + 21)]), cylY(-20, 13, 8.7, -40, -121, 32));
  for (const [list, a, b] of [[PLUG_I, -80, -59], [PLUG_E, 59, 80]]) cs.push(...list.map(([x, y]) => cylZ(a, b, 17, x, y, 40)));
  // deck: the cast teardrops beside each bolt and the small triangles between the bores as on photos of a bare block; everything else follows the gasket's hole map
  const deckHole = u2(C.flatMap(c => [1, -1].flatMap(s => [1, -1].map(t => h2(circ(4.8, c + 24.5 * t, 53.5 * s, 20), circ(2.7, c + 12 * t, 56 * s, 14))))), M.slice(1, 4).flatMap(m => [1, -1].map(s => h2(circ(1.7, m - 3.2, 23 * s, 10), circ(1.7, m + 3.2, 23 * s, 10), circ(1.7, m, 17 * s, 10)))), SLOTS.map(([a, b, c, d, r]) => h2(circ(r, a, b, 24), circ(r, c, d, 24))));
  cs.push(exY(u2(HOLES.map(([x, z, r]) => circ(r, x, z, 20))), 189, 210), exY(h2(OILSLOT.map(([x, z, r]) => circ(r, x, z, 28))), D.deck - 3, 210), place(cylY(-2, 139, 3.2, 0, 0, 14), [136.3, GAL[0], GAL[1]], [0, D.deck - 1 - GAL[0], -56.6 - GAL[1]]));
  const black = [exY(deckHole, 189, 210), ...C.map(c => cylX(c - 31.3, c + 31.3, 69.3))];
  blk = cut(blk, iron(U(cs)), fin(U(black), 'castIron'), fin(U(C.map(c => latheY([[40, br], [D.deck - .6, br], [D.deck, br + .6], [D.deck + 1, br + .6]], 96).translate([c, 0, 0]))), 'ground'));
  // pressed core plugs: thin dished cups
  const cup = (r, t = 6) => L.latheRing([[0, 0], [0, r - 2], [t, r - 1.4], [t, r], [-1, r], [-1.6, r - 1], [-1.6, 0]], r > 15 ? 40 : 32), steel = m => fin(m, 'steel');
  const cups = [...PLUG_I.map(([x, y]) => cup(17).rotate([180, 0, 0]).translate([x, y, -66])), ...PLUG_E.map(([x, y]) => cup(17).translate([x, y, 66])), L.toX(cup(20)).translate([310, 155, 0]),
    latheX([[-58, 5], [-57.4, 6], [-50, 6]], 20).subtract(L.toX(L.prism(L.hexCs(6), 4)).translate([-58.5, 0, 0])).translate([0, ...GAL])];
  add('cylinder_block', U(blk, steel(U(cups))));

  // ================= main bearings =================
  // photo from below: square pads under the bolts, a web about 11 thick between them, and a rim that follows the bearing on both faces. Heights INFERRED
  const PX = min(D.d('main_bearing_caps', 'thickness_x') / 2, 9.7), WX = D.d('main_bearing_caps', 'web_thickness') / 2;
  const CS = Q.U(4, Q.polyX([[-40, 6], [40, 6], [40, -34], [20, -40.4], [-20, -40.4], [-40, -34]], -WX, WX, 5, 1.2), Q.cyl([-8.7, 0, 0], [8.7, 0, 0], 34, 1.4), [1, -1].map(s => Q.box(-PX, -43, s > 0 ? 28 : -CW, PX, 6, s > 0 ? CW : -28, 1.6)));
  let cap = SC(CS, [-12, -48, -51, 12, 4, 51], 2.6, 'castIron', .2);
  cap = cut(cap, iron(U(box(-20, 0, -60, 20, 20, 60), latheX([[-9, 28], [-8.1, 26.97], [8.1, 26.97], [9, 28]], 64), ...[CZ, -CZ].flatMap(z => [cylY(-50, 5, 5.1, 0, z, 20), box(-20, -50, z > 0 ? 27.6 : -60, 20, -39.8, z > 0 ? 60 : -27.6)]))));
  const st = [[0, 0, 4, 1], [0, 0, 1, 4], [0, 3.5, 1, 7.5], [3, 0, 4, 4], [3, 3.5, 4, 7.5], [0, 3.3, 4, 4.3], [0, 6.5, 4, 7.5]], DIG = [[3, 4], [0, 1, 4, 5, 6], [0, 3, 4, 5, 6], [2, 3, 4, 5], [0, 2, 3, 5, 6]];
  const arrow = u2(rect(-1.5, 6, 4.4, 8), L.poly([[-1.5, 3.4], [-1.5, 10.6], [-4.9, 7]])), flat = L.roundCs(rect(-4.4, 13.5, 4.4, 20), 1.5);
  add('main_bearing_caps', M.map((m, i) => ({ geo: U(cap, fin(exY(u2(arrow, flat, DIG[i].map(k => rect(st[k][1] - 3.7, -(st[k][2]) - 5, st[k][3] - 3.7, -st[k][0] - 5))), -46, -44.5), 'castIron')), at: tr(m, 0, 0) })));
  const mb = L.bolt({ d: 10, L: 61, af: D.d('main_bearing_cap_bolts', 'head_across_flats'), head: 8.5, flange: D.d('main_bearing_cap_bolts', 'flange_diameter'), special: true, finish: 'phosphate' }); // flange 18.3 on the photo, smaller than the catalogue's 21
  add('main_bearing_cap_bolts', M.flatMap(m => [CZ, -CZ].map(z => ({ geo: mb, at: frameY([m, -39.8, z], [0, -1, 0]) }))));
  const ri = D.main / 2 + .02, hw = D.d('main_bearings_upper', 'width') / 2, sh = ringX([[-hw + .1, ri + .3], [-hw + .4, ri], [hw - .4, ri], [hw - .1, ri + .3], [hw, 26.4], [hw, 26.97], [-hw, 26.97], [-hw, 26.4]], 64);
  const up = box(-20, 0.02, -40, 20, 40, 40), dn = box(-20, -40, -40, 20, -.02, 40), tang = s => box(-7.5, s > 0 ? .02 : -6, 24.99, -1.5, s > 0 ? 6 : -.02, 26.9);
  const lined = m => fin(m, 'grey');
  add('main_bearings_upper', (g => M.map(m => ({ geo: g, at: tr(m, 0, 0) })))(cut(lined(sh.intersect(up)), fin(U(ringX([[-1.8, 20], [-1.8, ri + 1], [1.8, ri + 1], [1.8, 20]], 64), place(cylY(20, 30, 3.2, 0, 0, 16), [0, 0, 0], [0, GAL[0], GAL[1]]), place(cylY(20, 30, 1.4, 0, 0, 12), [0, 0, 0], [0, 1, .9])), 'bronze'))));
  add('main_bearings_lower', (g => M.map(m => ({ geo: g, at: tr(m, 0, 0) })))(lined(sh.intersect(dn))));
  const tw = cut(fin(ringX([[8.95, 27.6], [8.95, 31], [11.45, 31], [11.45, 27.6]], 64).intersect(up), 'steel'), fin(U(...[64, 116] /* two grooves, 64 degrees from the ends: photo of the washers */.map(a => box(10.9, 24, -2.8, 13, 33, 2.8).rotate([a - 90, 0, 0]))), 'bronze'));
  add('thrust_bearings', U(tw, tw.rotate([0, 180, 0])).translate([M[3], 0, 0]));

  // ================= rear seal and its carrier =================
  add('rear_main_seal', U(fin(ringX([[318, 46], [318, 50], [327, 50], [327, 46.5], [326.4, 46], [325.2, 46], [325.2, 48], [319.6, 48], [319.6, 46]], 96), 'steel'), fin(ringX([[319.5, 46.3], [319.5, 47.95], [325.1, 47.95], [325.1, 44.6], [326.3, 42.3], [326.8, 41.55], [326.2, 41.5], [324.6, 43.4], [323.4, 43.8], [321.4, 41.55], [320.8, 41.55], [319.8, 43.4]], 96), 'rubber')));
  const hs = Q.U(4, Q.cyl([315, 0, 0], [327, 0, 0], 57, 1.5), REAR_BOLTS.map(([z, y]) => Q.cyl([315, y, z], [324.5, y, z], 9, 1.2)), Q.polyX([[-94, -13.5], [94, -13.5], [92, -8], [60, -4], [-60, -4], [-92, -8]], 315, 322.5, 3.5, 1.2), Q.path([[319, 50, 34], [319, 20, 55], [319, 0, 64]], 4), Q.path([[319, 50, -36], [319, 20, -55], [319, 0, -64]], 4), [[-30, 47], [30, 47], [0, 55]].map(([z, y]) => Q.cap([319, y, z], [325, y * .97, z * .97], 3)));
  let hous = SC(hs, [312, -60, -101, 330, 68, 101], 1.7, 'castAl', .12);
  const below = u2(rect(57.02, -40, 120, -14.9), rect(-120, -40, -57.02, -14.9), rect(-120, -40, 120, -14.9).subtract(circ(57.02)));
  hous = cut(hous, fin(U(box(300, -80, -120, 317, 80, 120), cylX(316, 318, 48), cylX(318, 330, 50, 0, 0, 96), exX(below, 310, 330), box(314, -60, -2, 330, -55.4, 2), ...REAR_BOLTS.map(([z, y]) => cylX(323.6, 330, 7.5, y, z, 24))), 'machAl'));
  // two high ears 99794-0616 (M6x16), two low ears 99796-0620 (M6x20)
  const sb = [16, 20].map(l => L.bolt({ d: 6, L: l, af: 10, flange: true, finish: 'zincYellow' }));
  add('rear_main_seal_housing', [cut(hous, fin(U(REAR_BOLTS.map(([z, y]) => cylX(315, 330, 3.1, y, z, 20))), 'machAl')), ...REAR_BOLTS.map(([z, y]) => ({ geo: sb[y > 30 ? 0 : 1], at: frameY([323.6, y, z], [1, 0, 0]) }))]);

  // ================= flywheel =================
  const crank = { t: 'crank' }, six = [0, 1, 2, 3, 4, 5].map(i => i * PI / 3), at35 = six.map(a => [35 * cos(a), 35 * sin(a)]);
  let fw = fin(ringX([[331, 17.5], [331, 60], [331.8, 61], [340, 64], [340, 88], [331.8, 93], [331, 95], [331, 129], [331.8, 129.8], [343, 129.8], [343, 128], [354, 128], [354.8, 127.2], [354.8, 101], [356, 100.4], [356, 64], [355.2, 63], [345, 60], [343, 58], [343, 17.5]], 128), 'castIron');
  fw = cut(fw, fin(ringX([[330.9, 17], [330.9, 45], [331.02, 45], [331.02, 17]], 96), 'machIron'), fin(ringX([[355.9, 64.6], [355.9, 100], [357, 100], [357, 64.6]], 128), 'ground'), iron(U(cylX(330, 345, 17.5, 0, 0, 48), ...at35.map(([y, z]) => cylX(330, 345, 5.1, y, z, 20)), ringX([[342.9, 17], [342.9, 49], [344, 49], [344, 17]], 96), ringX([[354.7, 101.5], [354.7, 126.9], [356, 126.9], [356, 101.5]], 128),
    ...six.map(a => cylX(340, 357, 4.05, 117.5 * cos(a + .26), 117.5 * sin(a + .26), 16)), ...[0, 2, 4].map(i => cylX(347, 357, 4, 117.5 * cos(six[i] + .52), 117.5 * sin(six[i] + .52), 16)), ...[0, 1, 2, 3, 4, 5].map(i => cylX(330, 336, 4.5, 112 * cos(i * .16 + 2), 112 * sin(i * .16 + 2), 16)))));
  add('flywheel', { geo: U(fw, ...[0, 2, 4].map(i => fin(latheX([[347, 4], [358.6, 4], [359.4, 3.2]], 20).translate([0, 117.5 * cos(six[i] + .52), 117.5 * sin(six[i] + .52)]), 'steel'))), mot: crank });
  const N = 112, tp = []; for (let i = 0; i < N; i++) for (const [r, u] of [[138.2, -.38], [144.35, -.13], [144.35, .13], [138.2, .38]]) { const a = (i + u) * 2 * PI / N; tp.push([r * sin(a), r * cos(a)]); } tp.reverse();
  add('flywheel_ring_gear', { geo: fin(exX(L.CrossSection.nonZero([tp]).subtract(circ(129.8, 0, 0, 128)), 333, 343, [.7, .5]), 'steel'), mot: crank });
  const fb = L.bolt({ d: 9.6, L: 23, af: 17, head: 7, flange: 20, finish: 'phosphate' }) /* F201-11-511: M10 INFERRED, no size found; shank drawn 9.6 to sit in the crank's r 4.6 holes */;
  add('flywheel_bolts', at35.map(([y, z]) => ({ geo: fb, at: frameY([342.9, y, z], [1, 0, 0]), mot: crank })));
  add('pilot_bearing', { geo: U(fin(ringX([[331.2, 15], [331.2, 17.1], [331.6, 17.5], [341.8, 17.5], [342.2, 17.1], [342.2, 15]], 48), 'ground'), fin(ringX([[331.2, 7.9], [331.6, 7.5], [341.8, 7.5], [342.2, 7.9], [342.2, 10], [331.2, 10]], 40), 'ground'), fin(ringX([[331.7, 10], [331.7, 15], [341.7, 15], [341.7, 10]], 40), 'rubber')), mot: crank });

  // ================= end plate =================
  const ear = (l, r = 13) => l.map(([z, y]) => circ(r, z, y, 32)), sC = [...STARTER];
  const outer = u2(h2(...ear(BELL.up), circ(20, 60, 128), circ(20, -60, 128)), h2(...ear([BELL.up[0], [140, 80]]), circ(30, 70, 110)), h2(...ear([[140, 80], BELL.low[0]]), circ(20, 110, 20)), h2(circ(50, ...sC), circ(20, -78, 130), circ(20, -80, 60)), h2(circ(14, -85, 196), circ(12, -90, 120), circ(12, -70, 120)), h2(circ(50, ...sC), ...ear([BELL.low[1]])), h2(circ(12, 76, 84), circ(12, 88, 46), circ(12, 112, 32)), h2(circ(20, -90, 45), circ(20, -98, 22), circ(20, -125, 12)) /* the walls beside the opening are unbroken in the figure */, h2(...ear([...BELL.low, ...BELL.pan], 12.5)));
  const lugs = u2(STARTER_EARS.map(e => h2(circ(12, ...e, 28), circ(38, ...sC))));
  // opening and window after manual B-43 (05U0BX-103) and catalogue 1040: tapering top, a step under the starter, a notch on the exhaust side, long three-cornered window. Sizes INFERRED
  const arc = [...Array(25)].map((_, i) => { const a = (-11.8 - i * (156.4 / 24)) * Math.PI / 180; return [125.7 * Math.cos(a), 125.7 * Math.sin(a)]; });
  const open = L.roundCs(L.poly([...[[-34, 160], [46, 148], [52, 128], [60, 114], [66, 90], [74, 50], [112, 20], [122, -4], [136, -4], [136, -20]], ...arc, [-122, 6], [-88, 10], [-85, 38], [-70, 48], [-50, 84]].reverse()), 4);
  const window = L.roundCs(L.poly([[92, 114], [105, 112], [130, 42], [129, 28], [104, 42], [88, 62]].reverse()), 5);
  const holes = u2(circ(38, ...sC, 48), ear([...BELL.low, ...BELL.pan], 5.5), ear(BELL.up, 5.3), ear(PLATE_BOLTS, 3.2), ear(STARTER_EARS, 5.4), window, circ(3.3, -175.5, 31, 14) /* small hole below the starter opening, read on the same figure, +/-8 */);
  // 99794-0612 (M6x12) into the block; one, as catalogue 1040 and manual B-43 draw it
  add('engine_end_plate', [fin(exX(L.roundCs(outer.add(lugs).subtract(open), 3).subtract(holes), 317, 318.5, .3), 'zinc'), ...PLATE_BOLTS.map(([z, y]) => ({ geo: L.bolt({ d: 6, L: 12, af: 10, flange: true, finish: 'zincYellow' }), at: frameY([318.5, y, z], [1, 0, 0]) }))]);

  // ================= piston oil jets: banjo, hollow bolt with check ball, two copper washers =================
  // photo from below: flat eye that narrows towards the bore, a square brass block brazed on it, a thin tube straight out of the block and then sharply forward and up
  const [jx, jz] = JET, y0 = FEET, tube = L.sweep(L.bend([[jx, y0 - 4, jz + 12], [jx, y0 - 4, jz + 20], [jx, y0 - 1.6, -28.5], [jx - .6, y0 + 3.4, -22.5], [jx - 8, y0 + 7.4, -19]], [5, 5, 2.6], 5), 1.4, { n: 10 });
  const eye = fin(exY(h2(circ(9.5, jx, jz, 40), L.rect(jx - 5, jz + 8, jx + 5, jz + 15)).subtract(circ(4.3, jx, jz, 24)), y0 - 6, y0 - 1, .4), 'steel'), blockG = fin(L.rbox(jx - 3.6, y0 - 9.4, jz + 9.2, jx + 3.6, y0 - 2, jz + 14.6, .5), 'brass');
  const jet = U(eye, blockG, fin(tube, 'steel'));
  const jb = L.bolt({ d: 8, L: 18, af: 12, flange: true, finish: 'zincYellow' }), jv = cut(jb, fin(U(cylY(-19, -5, 1.8, 0, 0, 12), cylX(-6, 6, 1.4, -5, 0, 10)), 'steel')), ball = fin(L.Manifold.sphere(1.79, 12).translate([0, -9, 0]), 'ground');
  const cw = L.washerY(18, 8.1, 1, 'copper');
  add('oil_jets', C.map(c => ({ geo: jet, at: tr(c, 0, 0) })));
  const jvb = U(jv, ball); add('oil_jet_valves', C.map(c => ({ geo: jvb, at: frameY([c + jx, y0 - 7, jz], [0, -1, 0]) })));
  add('oil_jet_gaskets', C.flatMap(c => [y0 - 1, y0 - 7].map(y => ({ geo: cw, at: tr(c + jx, y, jz) }))));
}
