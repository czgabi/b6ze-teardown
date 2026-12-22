// Front of the engine: timing covers, crank nose parts, water pump, thermostat group.
export default function ({ D, L, add, timing }) {
  const { S, U, cut, fin, cast, exX, circ, rect, poly, u2, h2, roundCs, ring2, latheX, latheY, ringX, ringY, cylX, cylY, cylZ, T, bolt, frameY, tr, mul, CrossSection } = L;
  const { sin, cos, PI, hypot, abs, min, max, sqrt } = Math, RAD = PI / 180;
  const crank = { t: 'crank' }, F = [-1, 0, 0]; // bolt heads face forward
  const PY = 155, PZ = -4, pumpMot = { t: 'spin', y: PY, z: PZ, k: 1.05 };
  const boltAt = (x, y, z) => frameY([x, y, z], F, [0, 1, 0]);

  // half space beyond p along d: trims a casting to a crisp machined face
  const beyond = (p, d) => L.box(-300, 0, -300, 300, 300, 300).transform(frameY(p, d, [0, 0, 1])), trim = (g, p, d, k = 'machAl') => cut(g, fin(beyond(p, d), k));
  // plate whose chamfer is reduced until the mesh is sound
  const plateX = (cs, x0, x1, bs) => { const A = cs.area() * (x1 - x0); for (const b of bs) { const m = exX(cs, x0, x1, b); if (abs(m.volume() / A - 1) < .06) return m; } return exX(cs, x0, x1); };

  // ---------------- crank nose ----------------
  // lip seal: steel shell with a bonded lip and garter spring, flush with the pump body
  { const N = 72; const shell = fin(ringX([[-84, 16.6], [-84, 21.2], [-83.2, 22], [-76.6, 22], [-76, 21.4], [-76, 20.4], [-82.4, 20.4], [-82.4, 16.6]], N), 'steel');
    const lip = fin(ringX([[-82.4, 20.4], [-76.8, 20.4], [-76.8, 19.6], [-80.6, 19.2], [-80.8, 17.4], [-76.4, 17], [-76.4, 15.3], [-78.4, 14.5], [-80.4, 15.6], [-82.6, 15.9], [-83.6, 14.55], [-84, 14.7], [-83.6, 16.6], [-82.4, 16.6]], N), 'rubber');
    add('front_main_seal', [U(shell, lip), fin(L.toX(L.Manifold.revolve(circ(.55, 17.7, 0, 8), N)).translate([-78, 0, 0]), 'steel')]); }
  // the four M6 holes sit at 45 degrees; the key notch points up
  const A4 = [45, 135, 225, 315].map(a => a * RAD), onR = (r, a) => [r * cos(a), r * sin(a)]; // [y, z]
  const holes = (r, R, list) => u2(list.map(a => { const [y, z] = onR(R, a); return circ(r, z, y, 16); }));
  const key = rect(-2.7, 0, 2.7, 17.9), hub2 = r => circ(r, 0, 0, 72).subtract(u2(circ(15.75, 0, 0, 64), key, holes(3.15, 21.85, A4)));
  const spare = holes(2.6, 21.85, [0, 90, 180, 270].map(a => (a + 22) * RAD));
  // inner guide plate: flat centre, dished edge carrying a rubber ring
  { const mid = exX(hub2(33.5).subtract(spare), -110.5, -109, .15), rim = ringX([[-110.5, 33], [-109, 33], [-109, 35], [-107.9, 37.2], [-107.9, 41], [-109.2, 41], [-109.2, 37.6], [-110.5, 35.4]], 80);
    const rub = ringX([[-110.6, 38.6], [-109.2, 38.2], [-109.2, 41], [-107.9, 41], [-107.9, 38.4], [-107.5, 38.6], [-107.3, 42], [-107.9, 43.2], [-109, 43.5], [-110.3, 43], [-110.8, 41.6]], 80);
    add('timing_belt_guide_plate', { geo: U(fin(U(mid, rim), 'zinc'), fin(rub, 'rubber')), mot: crank }); }
  add('timing_belt_outer_plate', { geo: fin(exX(hub2(32).subtract(spare), -112, -110.5, .2), 'zinc'), mot: crank });
  { const p = fin(exX(hub2(29).subtract(spare), -116.5, -115, .25), 'phosphate'); const rings = fin(U(A4.map(a => { const [y, z] = onR(21.85, a); return T(ringX([[-117, 5.2], [-117, 6], [-116.3, 6], [-116.3, 5.2]], 20), 0, y, z); })), 'zincYellow'); void rings; add('crank_pulley_plate', { geo: p, mot: crank }); }
  { const b = bolt({ d: 6, L: 22, af: 10, head: 4.6, flange: 13.4, finish: 'zincYellow' }); add('crank_pulley_small_bolts', A4.map(a => { const [y, z] = onR(21.85, a); return { geo: b, at: boltAt(-116.5, y, z), mot: crank }; })); }
  // short-nose damper pulley: deep cup, slotted front rim with the ribbed track, rubber ring, V ring at the back
  { const N = 96, ribs = [], x0 = -157.2, p = 3.56; ribs.push([-160, 62.6], [-159.4, 65], [x0 - .8, 65]); for (let i = 0; i < 4; i++) { const x = x0 + i * p; ribs.push([x, 64.8], [x + 1.45, 61.9], [x + 2.1, 61.9], [x + p, 64.8]); } const xe = x0 + 4 * p; ribs.push([xe + .8, 65], [xe + 2.2, 65], [xe + 2.8, 64.4]);
    const hubP = [...ribs, [-139.6, 60.4], [-138, 58.6], [-138, 55.2], [-116.6, 55.2], [-116, 54.6], [-116, 51.4], [-116.6, 50.8], [-134.5, 50.8], [-137, 48.4], [-137, 44], [-134, 40.2], [-117.6, 38.4], [-113.6, 36.4], [-112, 33.4], [-112, 20], [-115, 20], [-115, 31.4], [-116.6, 33.4], [-120, 34.6], [-138, 36.2], [-141, 38.6], [-143, 41.6], [-157, 43.2], [-159.2, 44], [-160, 45.6]];
    let hub = fin(U(ringX(hubP, N), exX(hub2(22), -115, -112, .3)), 'blackPaint');
    // the front rim is a hollow drum: the ribbed track is a thin wall behind the slotted face
    hub = cut(hub, fin(ringX([[-156.6, 47.4], [-156.6, 57.6], [-155.6, 58.8], [-141.4, 58.8], [-141.4, 47.4], [-143, 45.6], [-155, 46.4]], N), 'phosphate'));
    const sl = []; for (let k = 0; k < 4; k++) { const c = k * 90 + 40, seg = []; for (let j = 0; j <= 10; j++) { const a = (c - 23 + 46 * j / 10) * RAD; seg.push(circ(3.7, 53.4 * sin(a), 53.4 * cos(a), 14)); } sl.push(...seg.slice(1).map((s, j) => h2(seg[j], s))); }
    hub = cut(hub, fin(exX(u2(sl), -161, -156.5), 'phosphate'), fin(U(A4.map(a => { const [y, z] = onR(21.85, a); return cylX(-120, -110, 3.15, y, z, 16); }), cylX(-120, -110, 15.75, 0, 0, 64)), 'machIron'));
    const rub = fin(ringX([[-134.4, 55.2], [-133.6, 58.9], [-115.6, 58.9], [-115, 55.2]], N), 'rubber');
    const vx = -122; const ring = fin(ringX([[-134, 58.9], [-134, 67.4], [-133.2, 68.4], [-129.4, 68.4], [-128.4, 71], [vx - 5.1, 71], [vx - 2.5, 61.6], [vx + 2.5, 61.6], [vx + 5.1, 71], [-115.4, 71], [-114.5, 70.1], [-114.5, 58.9]], N), 'castIron');
    // timing notch across the rear rim, picked out in white and yellow
    const n = fin(U(cylZ(-3, 3, .01)), 'machIron'); void n; const notch = a => T(exX(poly([[-1.3, 72], [0, 69], [1.3, 72]]), -117.4, -114), 0, 0, 0).rotate([a, 0, 0]);
    add('crank_accessory_pulley', { geo: U(hub, rub, cut(ring, fin(notch(-10), 'yellow'), fin(notch(0), 'grey'))), mot: crank }); }

  // ---------------- timing covers ----------------
  const E2 = pts => { const n = pts.length; return (px, py) => { let d = 1e18, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = px - pts[i][0], wy = py - pts[i][1]; const t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))); const bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const c1 = py >= pts[i][1], c2 = py < pts[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); }; }; // signed distance to a polygon
  const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const boltsM6 = [], foam = [];
  { const top = D.flangeY + .9, bot = 224, xr = -85.4, th = 2.5;
    const wall = E2([[-142.5, 400], [-142.5, 305], [-91.2, 194.5], [91.2, 194.5], [142.5, 305], [142.5, 400]]), rnd = 7;
    const w2 = (z, y) => { const a = wall(z, y); return a; };
    const arch = (z, y) => { const dy = max(0, y - 250); return hypot(z, dy) - 42; };
    const A = S.D(5, (x, y, z) => w2(z, y), (x, y, z) => arch(z, y)), B = A; void rnd;
    // front surface: leans forward towards the cam cover; two terraced D bulges carry the cover's D shapes downwards
    const dd = (y, z, y0, r) => min(...[-76, 76].map(c => hypot(z - c, max(0, y0 - y) * .8) - r));
    const xf = (y, z) => { const c = ss(58, 30, abs(z)); return -115.5 - 22 * ((1 - c) * ss(250, 345, y) + c * ss(316, 347, y)) - 8 * ss(8, -8, dd(y, z, 304, 42)) - 7 * ss(6, -6, dd(y, z, 330, 33)); };
    const front = (x, y, z) => { const e = .5, f = xf(y, z), gy = (xf(y + e, z) - f) / e, gz = (xf(y, z + e) - f) / e; return (f - x) / sqrt(1 + gy * gy + gz * gz); };
    const outer = S.I(9, A, front), ears = [[300, 147.5, -112], [300, -147.5, -112], [246, 117.5, -112], [246, -117.5, -112]];
    const posts = ears.map(([y, z, x]) => S.cyl([x, y, z], [-70, y, z], 7.3, 1)), body = S.U(5, outer, ...posts);
    // stepped flange along the bottom edge and round the arch, and a lip where it meets the cam cover
    const bb = [-160, bot - 6, -160, -76, top + 6, 160], solid = cast(body, bb, 3.6, 'grey', .09), lipC = cast(S.off(outer, 1.9), [-162, bot - 6, -160, -76, top + 6, 160], 4, 'grey', .09), hollow = cast((x, y, z) => max(outer(x, y, z) + th, -min(...posts.map(p => p(x, y, z)))), [-156, bot - 9, -146, -70, top + 9, 146], 3.6, 'grey', .09);
    const band = (y0, y1) => fin(L.box(-300, y0, -300, 300, y1, 300), 'grey');
    const lips = cut(lipC, band(bot - 50, bot), band(bot + 5, top - 4), band(top, top + 60)), skin = U(cut(solid, band(bot - 50, bot), band(top, top + 60)), lips);
    let c = cut(skin, hollow, fin(L.box(xr, bot - 9, -165, -60, top + 9, 165).subtract(U(ears.map(([y, z]) => cylX(-90, -83.2, 7.5, y, z)))), 'grey'), fin(U(ears.map(([y, z, x]) => cylX(-150, x, 7.6, y, z))), 'grey'));
    c = cut(c, fin(U(ears.map(([y, z]) => cylX(-130, -80, 3.3, y, z, 16))), 'grey'));
    add('timing_cover_upper', c); for (const [y, z, x] of ears) boltsM6.push([x, y, z, 29]);
    // foam strips behind the edges
    const O = [[-142.5, 400], [-142.5, 305], [-100.5, 214.5], [100.5, 214.5], [142.5, 305], [142.5, 400]].map(p => p); let o2 = poly(O); if (o2.area() < 1) o2 = poly(O.reverse()); const strip = o2.subtract(o2.offset(-2.4, 'Miter')); const side = s => strip.intersect(s > 0 ? rect(60, bot + .5, 170, top - 4) : rect(-170, bot + .5, -60, top - 4)).subtract(u2(ears.map(([y, z]) => circ(7.6, z, y))));
    foam.push(exX(side(1), -85.4, -82.45), exX(side(-1), -85.4, -82.45)); const ar = u2(circ(44.4, 0, 250, 64), rect(-44.4, 200, 44.4, 250)).subtract(u2(circ(42.1, 0, 250, 64), rect(-42.1, 190, 42.1, 250))).intersect(rect(-60, bot + .5, 60, 320)); foam.push(exX(ar, -85.4, -82.45)); }
  { // middle and lower shields share one outline; their rims line up
    const px = [-113.5, -111], xr = -85.4, G = .6;
    const M = roundCs(poly([[-117, 168], [-111, 140], [-88, 101.5], [-36, 101.5], [-20, 140], [30, 186.5], [106, 186.5], [106, 222.4], [-117, 222.4]]), 2.5);
    const Lo = roundCs(poly([[-60, -28], [-46, -28], [-20, 20], [20, 20], [46, -28], [60, -28], [63, 30], [70, 50], [73, 94], [84, 132], [106, 166], [106, 185.7], [30, 185.7], [-20, 139], [-36, 100.7], [-88.5, 100.7], [-79, 78], [-76, 52], [-63, 30]]), 2.5);
    const pumpArch = circ(33.6, PZ, PY, 72), crankArch = u2(circ(45.2, 0, 0, 72), rect(-45.2, -40, 45.2, 0));
    const union = u2(M, Lo).offset(1, 'Miter').offset(-1, 'Miter').subtract(u2(pumpArch)); void union;
    const wallOf = cs => { const R = u2(M, Lo, rect(-117, 212, 106, 250)).offset(1.2, 'Miter').offset(-1.2, 'Miter'); return R.subtract(R.offset(-2.4, 'Round', 2, 24)).intersect(cs); };
    const mid2 = M.subtract(pumpArch), low2 = Lo.subtract(u2(pumpArch, crankArch));
    const rimAt = (c, a, b, w) => ring2(c + w, c, a, b);
    const mk = (cs, walls, rib, bosses, bolts, emb) => { const parts = [plateX(cs, ...px, [[1.6, .2], [1.1, .2], .6]), exX(walls, px[1] - .5, xr), exX(rib.subtract(noRub), px[0] - 2.6, px[1], .7)]; for (const [y, z, r] of bosses) parts.push(cylX(px[0] - .8, -84.1, r, y, z)); let g = U(parts); g = cut(g, U(bolts.map(([y, z]) => cylX(-130, -70, 3.3, y, z, 16))), ...(emb || [])); return fin(g, 'plastic'); };
    const mB = [[214, -108, 6.8], [214, 94, 6.8], [114, -70, 6.8]], lB = [[62, 84, 6.8], [62, -66, 6.8]], noRub = ring2(69.5, 48, PZ, PY);
    const inM = mid2.offset(-.01), ribM = u2(rimAt(33.6, PZ, PY, 2.6), rect(-108, 217.4, 103, 219.6)).intersect(inM).subtract(u2(mB.map(([y, z]) => circ(7.6, z, y)))), ribL = u2(rimAt(33.6, PZ, PY, 2.6), rimAt(45.2, 0, 0, 2.4), rect(44, 183, 104, 185.2)).intersect(low2.offset(-.01));
    const ear = (list, cs) => roundCs(u2(cs, list.map(([y, z]) => h2(circ(7.6, z, y), circ(6, z * .82, y)))).subtract(pumpArch), .8).subtract(u2(pumpArch, crankArch));
    // stiffening swages pressed into the flat faces
    const sw = (a, b, c, d) => exX(L.slot(b, a, d, c, 2.2), px[0] - 1.2, px[0] + .1, .5);
    let mid = mk(ear(mB, mid2).subtract(Lo.offset(.4)), wallOf(mid2), ribM, mB, mB); mid = U(mid, fin(U(sw(200, -98, 160, -96), sw(200, -86, 150, -84), sw(203, 54, 203, 80)), 'plastic'));
    let low = mk(ear(lB, low2).subtract(M.offset(.4)), wallOf(low2), ribL, lB, lB); low = U(low, fin(U(sw(170, 92, 140, 80), sw(165, 80, 124, 69), sw(80, -22, 80, 22)), 'plastic'));
    // idler inspection dimple
    add('timing_cover_middle', mid); add('timing_cover_lower', low);
    for (const [y, z] of [...mB, ...lB]) boltsM6.push([px[0] - .8, y, z, 28.6]);
    const st = cs => exX(wallOf(cs).subtract(u2([...mB, ...lB].map(([y, z]) => circ(7.4, z, y)))).offset(-.05), xr, -82.45); foam.push(st(mid2), st(low2)); }
  add('timing_cover_gaskets', foam.map(g => fin(g, 'rubber')));
  { const by = new Map(); add('timing_cover_bolts', boltsM6.map(([x, y, z, l]) => { if (!by.has(l)) by.set(l, bolt({ d: 6, L: l, af: 10, head: 5, flange: 14, finish: 'zinc' })); return { geo: by.get(l), at: boltAt(x, y, z) }; })); }

  // ---------------- water pump ----------------
  const pumpBolts = [[200, -42], [200, 36], [120, -46], [112, 38], [165, 46]], PORT = { x: -66, y: 118, z: 82 };
  { const gx = -58.8, c = [PY, PZ];
    const at = (x, y, z) => [x, y, z];
    const body = S.U(7, S.cyl(at(-82.5, ...c), at(gx + 4, ...c), 45, 4), S.cyl(at(-112, ...c), at(-70, ...c), 25, 2), S.cap(at(-86, ...c), at(-79, ...c), 28, 33), ...pumpBolts.map(([y, z]) => S.cyl([-72, y, z], [gx + 4, y, z], 8.6, 1.5)), ...pumpBolts.map(([y, z]) => S.cap([-66, y, z], [-66, PY + (y - PY) * .6, PZ + (z - PZ) * .6], 6)),
      // inlet arm to the exhaust-side port, plus the rib and flange there
      S.path([[-68, 132, 24], [-68, 121, 52], [-66, 118, 76]], [15, 15.5, 16], 8), S.box(-82.4, 99, 74, -50.5, 137, 87, 3), S.cyl([-66, 92, 74], [-66, 92, 87], 7.8, 1), S.cyl([-66, 144, 74], [-66, 144, 87], 7.8, 1));
    const vol = S.cap([-68, 185, -20], [-68, 130, -38], 13), ribs = [0, 60, 120, 180, 240, 300].map(a => S.cap([-106, PY + 24.5 * cos(a * RAD), PZ + 24.5 * sin(a * RAD)], [-80, PY + 40 * cos(a * RAD), PZ + 40 * sin(a * RAD)], 2.4));
    const f0 = S.U(4, body, vol, ...ribs), lim = (x, y, z) => max(f0(x, y, z), x - gx * 1 - (z > 76.2 ? 9 : 0), z - PORT.z);
    let g = trim(cast(f0, [-116, 78, -66, -40, 218, 92], 3, 'castAl', .06), [0, 118, PORT.z], [0, 0, 1]); g = cut(g, fin(L.box(gx, 0, -200, 100, 300, 74), 'machAl'), fin(L.box(-50.5, 0, 70, 100, 300, 100), 'castAl')); void lim;
    const mach = [cylX(-73, -40, 39.5, PY, PZ, 80), cylX(-120, -60, 15.05, PY, PZ, 48), T(L.exZ(roundCs(rect(-79, 107, -55, 129), 5), 40, 100), 0, 0, 0)];
    // the port passage runs from the flange into the impeller chamber
    mach[2] = U(L.exZ(roundCs(rect(-75, 107, -57, 129), 5), 73, 100), L.Manifold.hull([L.exZ(roundCs(rect(-75, 107, -57, 129), 5), 73, 74), L.exZ(roundCs(rect(-74, 113, -60, 130), 5), 50, 51)]), L.Manifold.hull([L.exZ(roundCs(rect(-74, 113, -60, 130), 5), 50, 51), L.exZ(roundCs(rect(-72.5, 126, -61, 142), 5), 24, 25)]));
    g = cut(g, fin(U(mach), 'machAl'), fin(U(pumpBolts.map(([y, z]) => U(cylX(-80, -50, 4.15, y, z, 20), cylX(-90, -72, 9.2, y, z, 28)))), 'machAl'), fin(U(cylZ(60, 100, 3.4, -66, 92, 16), cylZ(60, 100, 3.4, -66, 144, 16)), 'machAl'), fin(cylX(-113.2, -110, 21.5, PY, PZ, 48).subtract(cylX(-115, -100, 17.5, PY, PZ, 48)), 'machAl'));
    // shaft with bearing and seal, three-lug hub, six-blade impeller
    const lug = u2(circ(13.5), [90, 210, 330].map(a => h2(circ(11), circ(6.6, 18 * cos(a * RAD), 18 * sin(a * RAD)))));
    const rot = [fin(latheX([[-119.5, 5.2], [-119, 5.9], [-116, 5.9], [-116, 7.9], [-57, 7.9], [-48, 6.4], [-47.4, 5.8]], 40), 'ground'), fin(cut(exX(roundCs(lug, 2), -116, -113.4, .5), U([90, 210, 330].map(a => cylX(-120, -100, 3.1, 18 * sin(a * RAD), 18 * cos(a * RAD), 14)), cylX(-120, -100, 7.9, 0, 0, 40))), 'machIron'), fin(ringX([[-112.6, 8.2], [-112.6, 14.8], [-92, 14.8], [-92, 8.2]], 48), 'steel')];
    const blade = k => { const pts = []; for (let j = 0; j <= 8; j++) { const r = 11 + 25.8 * j / 8, a = (k * 60 + 38 * (j / 8) ** 1.2) * RAD; pts.push([r * sin(a), r * cos(a)]); } return exX(u2(pts.slice(1).map((p, j) => h2(circ(1.25, ...pts[j], 10), circ(1.25, ...p, 10)))), -68, -50.8, .4); };
    rot.push(fin(U(ringX([[-50.8, 7.9], [-51.4, 35], [-50.8, 37.5], [-49.2, 37.5], [-48.4, 30], [-46.6, 14], [-46.6, 7.9]], 64), ringX([[-66, 7.9], [-66, 12.4], [-49, 12.4], [-49, 7.9]], 40), Array.from({ length: 6 }, (_, k) => blade(k))), 'castIron'));
    const pb = bolt({ d: 8, L: 27, af: 12, head: 6, flange: 17, finish: 'zinc' }); const rg = U(rot); add('water_pump', [g, ...pumpBolts.map(([y, z]) => ({ geo: pb, at: boltAt(-72, y, z) })), { geo: rg, at: tr(0, PY, PZ), mot: pumpMot }]);
    const gk = roundCs(u2(circ(45, PZ, PY, 80), pumpBolts.map(([y, z]) => h2(circ(8.6, z, y), circ(8, PZ + (z - PZ) * .7, PY + (y - PY) * .7)))), 3).subtract(u2(circ(39.8, PZ, PY, 80), pumpBolts.map(([y, z]) => circ(4.3, z, y)))); add('water_pump_gasket', fin(exX(gk, gx, -58), 'gasket'));
    // pressed pulley: flat centre on the hub, cone, one rolled V groove
    const t = 2.2, V = -122, A = 18; const pul = ringX([[-116, 5.95], [-116, 27], [-117.4, 32], [-120.2, 40], [-120.2, 52], [V + 3.4, 57], [V + 2.9, 58.2], [V + 5.6, 66.4], [V + 7.2, 67.5], [V + 7.2, 65.6], [V + 6.9, 64.6], [V + 4.6, 57.4], [V + 3.6, 55.2], [-117.9, 52], [-117.9, 40.4], [-115.6, 32], [-113.8, 27]].map(p => p), 80); void pul; void t; void A;
    const sheet = ringX([[-118.2, 5.95], [-118.2, 27.4], [-120.4, 31.4], [-124.4, 36], [-126.4, 41], [-126.4, 52.4], [-125.2, 56.6], [V - 2.6, 58], [V - 5.2, 66.6], [V - 6, 67.5], [V - 7.6, 67.1], [V - 7.9, 66], [V - 5.1, 56.8], [V - 3.6, 55.2], [V + 3.2, 55.2], [V + 5, 56.8], [V + 7.8, 66], [V + 7.4, 67.1], [V + 5.9, 67.5], [V + 5.1, 66.6], [V + 2.6, 58.2], [V - 2.6, 58.2], [V - 2.7, 57.4], [-123.6, 55.2], [-124.2, 52], [-124.2, 41.6], [-122.6, 37.2], [-118.8, 32.8], [-116, 28.4], [-116, 5.95]], 88);
    // the closed groove is one lathe profile; the web joins it at the front wall
    const groove = ringX([[V - 7.9, 66], [V - 7.5, 67.2], [V - 6, 67.5], [V - 5, 66.6], [V - 2.5, 58.4], [V + 2.5, 58.4], [V + 5, 66.6], [V + 6, 67.5], [V + 7.5, 67.2], [V + 7.9, 66], [V + 5.2, 57], [V + 3.8, 55.8], [V - 3.8, 55.8], [V - 5.2, 57]], 88), web = ringX([[-118.2, 5.95], [-118.2, 27.4], [-120.4, 31.4], [-124.4, 36], [-126.6, 41], [-126.6, 51.6], [-125.8, 56.4], [-123.4, 56.4], [-124.2, 51.2], [-124.2, 41.6], [-122.6, 37.2], [-118.8, 32.8], [-116, 28.4], [-116, 5.95]], 88); void sheet;
    let pg = fin(U(groove, web), 'blackPaint'); pg = cut(pg, fin(U([90, 210, 330].map(a => cylX(-130, -110, 3.3, 18 * sin(a * RAD), 18 * cos(a * RAD), 16))), 'phosphate'), fin(U([30, 150, 270].map(a => cylX(-130, -110, 7, 46 * cos(a * RAD), 46 * sin(a * RAD), 24))), 'blackPaint'));
    add('water_pump_pulley', { geo: pg, at: tr(0, PY, PZ), mot: pumpMot });
    const hb = bolt({ d: 6, L: 5.6, af: 10, head: 4.8, flange: 13, finish: 'zinc' }); add('water_pump_pulley_bolts', [90, 210, 330].map(a => ({ geo: hb, at: mul(tr(0, PY, PZ), boltAt(-118.2, 18 * sin(a * RAD), 18 * cos(a * RAD))), mot: pumpMot }))); }

  // ---------------- thermostat group ----------------
  { const HY = 258, d = L.nrm([-.42, .907, 0]), e = [d[1], -d[0], 0], C = [-131, 268, 0]; // joint centre, lid axis d, in-plane e
    const P = (u, v = 0, w = 0) => [C[0] + d[0] * u + e[0] * v, C[1] + d[1] * u + e[1] * v, w], fr = u => frameY(P(u), d, e), put = (m, u) => m.transform(fr(u)), bz = 33;
    const pl = (x, y) => (x - C[0]) * d[0] + (y - C[1]) * d[1]; // height above the joint
    const flange = (u0, u1) => S.U(9, S.cyl(P(u0), P(u1), 29.5, 1.2), S.cyl(P(u0, 0, bz), P(u1, 0, bz), 8.4, 1.2), S.cyl(P(u0, 0, -bz), P(u1, 0, -bz), 8.4, 1.2));
    const cb = [-28, 28];
    const caseF = S.U(6, flange(-7, 4), S.cap(P(-6), P(-12), 27.5, 27), S.cyl([-124, HY - 4, 0], [-83, HY, 0], 20.5, 2), S.cyl([-90.5, HY, 0], [-76, HY, 0], 24, 1.2), ...cb.map(z => S.cyl([-90.5, HY, z], [-76, HY, z], 9.2, 1.2)), S.cap(P(-14, 0, 14), P(-22, 2, 36), 8, 6.5), S.cap([-98, HY - 14, 0], [-118, HY - 24, 0], 3));
    let cs = cast(caseF, [-172, 222, -46, -72, 300, 50], 2.8, 'castAl', .06);
    cs = trim(trim(cs, P(0), d), [-81.05, HY, 0], [1, 0, 0]);
    // bypass spigot pressed into the side
    const spA = P(-17, 1, 30), spB = [spA[0] - 6, spA[1] - 14, 60], spM = [spA[0] - 1, spA[1] - 3, 44]; const spig = fin(L.tube(L.bend([spA, spM, spB], 14), 6.2, 4.4, { n: 18 }), 'steel');
    const wellR = put(L.latheY([[-23.5, 17], [-19, 22], [-17, 22.6], [5, 22.6]], 56), 0), rec = put(cylY(-2.6, 5, 26.2), 0);
    cs = cut(cs, fin(U(wellR, rec, cylX(-122, -80, 15.5, HY, 0), put(cylY(-30, 5, 3.3, 0, bz, 16), 0), put(cylY(-30, 5, 3.3, 0, -bz, 16), 0), cb.map(z => U(cylX(-100, -70, 4.2, HY, z, 20), cylX(-110, -90, 9.4, HY, z, 28))), ringX([[-83.2, 17.8], [-83.2, 21.4], [-80, 21.4], [-80, 17.8]], 56).translate([0, HY, 0])), 'machAl'));
    const mb = bolt({ d: 8, L: 26, af: 12, head: 6, flange: 17, finish: 'zinc' }); cs = cut(cs, fin(L.sweep(L.bend([[spA[0], spA[1], spA[2] - 8], spA, spM, spB], 10), 6.2, { n: 18 }), 'machAl'));
    add('thermostat_case', [U(cs, spig), ...cb.map(z => ({ geo: mb, at: boltAt(-90, HY, z) }))]);
    add('thermostat_housing_oring', fin(L.toX(L.Manifold.revolve(circ(1.08, 19.6, 0, 12), 64)).translate([-82.1, HY, 0]), 'rubber'));
    // lid with the hose neck towards the car's right, and the switch boss on top
    const N0 = P(18, -3, -6), N1 = [N0[0] - 9, N0[1] + 1, -44], N2 = [N0[0] - 16, N0[1] + 1, -84], sw = P(24, 6, 6);
    const swTop = [sw[0], sw[1] + 11, sw[2]]; const lidF = S.U(7, flange(-4, 8), S.cap(P(4), P(15), 26.5, 20), S.path([N0, N1, N2.map((v, i) => v + (v - N1[i]) * .15)], [17.5, 16.6, 16.4], .6), S.cyl([sw[0], sw[1] - 12, sw[2]], [swTop[0], swTop[1] + 3, swTop[2]], 11.5, 1.2));
    const nd = L.nrm(N2.map((v, i) => v - N1[i])), bead = S.cap(N2.map((v, i) => v - nd[i] * 6), N2.map((v, i) => v - nd[i] * 4), 18); const nEnd = (x, y, z) => (x - N2[0]) * nd[0] + (y - N2[1]) * nd[1] + (z - N2[2]) * nd[2];
    let lid = trim(trim(trim(cast(S.U(2.5, lidF, S.I(1, bead, (x, y, z) => abs(nEnd(x, y, z) + 5) - 2.4)), [-194, 236, -104, -92, 332, 48], 2.8, 'castAl', .06), P(1), d.map(v => -v)), N2, nd), swTop, [0, 1, 0]);
    const bore = U(L.sweep(L.bend([P(6, 0, 0), N0, N1, [N2[0] + nd[0] * 4, N2[1] + nd[1] * 4, N2[2] + nd[2] * 4]], 14), 14, { n: 28 }), put(L.latheY([[-3, 23], [6, 23], [15, 16]], 48), 0));
    lid = cut(lid, fin(bore, 'machAl'), fin(U([bz, -bz].map(z => U(put(cylY(-5, 40, 3.3, 0, z, 16), 0), put(cylY(8, 40, 8, 0, z, 24), 0))), cylY(sw[1] - 16, swTop[1] + 4, 6.6, sw[0], sw[2], 24)), 'machAl'));
    const lb = bolt({ d: 6, L: 16, af: 10, head: 5, flange: 14, finish: 'zinc' }); add('thermostat_housing', [lid, ...[bz, -bz].map(z => ({ geo: lb, at: frameY(P(8, 0, z), d, e) }))]);
    const g2 = roundCs(u2(circ(29.3), circ(8.2, 0, bz), circ(8.2, 0, -bz), h2(circ(15, 0, 22), circ(8, 0, bz)), h2(circ(15, 0, -22), circ(8, 0, -bz))), 3).subtract(u2(circ(23.5), circ(3.4, 0, bz), circ(3.4, 0, -bz)));
    add('thermostat_gasket', U(put(fin(L.exY(g2, 0, .2), 'greenPrint'), 0), put(fin(L.exY(g2, .2, 1), 'gasket'), 0)));
    // two-stage wax thermostat, built along +Y with the flange underside at y = 0
    { const N = 56, fl = fin(cut(latheY([[0, 25.6], [.3, 26], [1.4, 26], [1.7, 25.6]], N), cylY(-1, 3, 15.4), cylY(-2, 3, 1.7, 0, 20.2, 16)), 'brass'), dome = fin(ringY([[1.6, 15.4], [1.6, 17.8], [4.6, 15.6], [4.6, 13.8], [2.4, 15.2]], N), 'brass');
      const arm = (y0, y1, r0, r1, w) => U([0, 180].map(a => L.Manifold.hull([L.box(r0 - 1, y0, -w, r0 + .4, y0 + 1, w), L.box(r1 - 1, y1 - 1, -w, r1 + .4, y1, w)]).rotate([0, a, 0])));
      const top = U(arm(1.2, 13, 18.4, 7, 3.4), latheY([[11.6, 7.4], [12.2, 7.8], [13.6, 7.8], [14, 7.2]], 32)), bot = U(arm(-14.6, .4, 9, 19.4, 3.6), latheY([[-15.6, 9.8], [-14.4, 9.8]], 32));
      const valve = fin(latheY([[-1.2, 14], [-.6, 15], [.6, 15.2], [1.4, 14.4], [2.6, 7], [3, 5]], N), 'brass'), wax = fin(latheY([[-20, 5], [-19.4, 5.8], [-3, 5.8], [-3, 7], [-1, 7]], 32), 'copper'), pin = fin(cylY(2.8, 12.4, 2.1, 0, 0, 16), 'ground');
      const spr = fin(L.coil(13, 17.6, 1.4, 4).translate([0, -14.4, 0]), 'steel');
      const jig = fin(U(latheY([[-2, 1.6], [2.4, 1.6]], 14), latheY([[1.8, 2.3], [3.2, 2.3], [3.8, 1.4]], 14), latheY([[-3, 2.4], [-2, 2.4]], 14)).translate([0, 0, 20.2]), 'brass');
      const g = U(fl, dome, fin(U(top, bot), 'zinc'), valve, wax, pin); add('thermostat', [g, spr, jig].map(m => ({ geo: m, at: fr(-1.8) }))); }
    // fan switch standing in the lid
    { const h = fin(U(L.toY(L.prism(L.hexCs(19), 8, .6)).translate([0, 1.4, 0]), latheY([[-14, 5.4], [-13, 6.5], [0, 6.5]], 24), latheY([[0, 10.6], [1.4, 10.6]], 32)), 'brass'), plug = fin(U(latheY([[9.4, 8.2], [13, 8.2], [13.6, 7.6]], 32), L.exY(roundCs(rect(-6.5, -4.6, 6.5, 4.6), 1.6), 13, 22, .5), L.box(-2.5, 15, 4, 2.5, 19, 6.2)), 'plastic'); const pocket = fin(L.exY(roundCs(rect(-5.3, -3.4, 5.3, 3.4), 1), 16, 24), 'plastic');
      const pins = fin(U(L.box(-3, 14, -.4, -1.6, 21, .4), L.box(1.6, 14, -.4, 3, 21, .4)), 'copper'); add('water_thermoswitch', { geo: U(h, cut(plug, pocket), pins), at: tr(...swTop) }); } }
}
