// Front of the engine: timing covers, crank nose parts, water pump, thermostat group.
export default function ({ D, L, add, timing, parts }) {
  const { S, U, cut, fin, cast, exX, circ, rect, poly, u2, h2, roundCs, ring2, latheX, latheY, ringX, ringY, cylX, cylY, cylZ, T, bolt, frameY, tr, mul, CrossSection } = L;
  const { sin, cos, PI, hypot, abs, min, max, sqrt } = Math, RAD = PI / 180;
  const crank = { t: 'crank' }, F = [-1, 0, 0]; // bolt heads face forward
  const PY = 155.5, PZ = -2, GW = 6.9, GD = 10.5, PULC = 75.5, PULW = 71.9 /* V groove half width at the rim and depth, rim radii of crank and pump pulley: accessories.mjs runs the belt over the same numbers */, pumpMot = { t: 'spin', y: PY, z: PZ, k: 1.05 };
  const boltAt = (x, y, z) => frameY([x, y, z], F, [0, 1, 0]);

  // half space beyond p along d: trims a casting to a crisp machined face
  const beyond = (p, d) => L.box(-300, 0, -300, 300, 300, 300).transform(frameY(p, d, abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), trim = (g, p, d, k = 'machAl') => cut(g, fin(beyond(p, d), k));
  // exact turned hose end: shoulder, plain neck, rolled bead; origin at the open end, casting behind
  const hoseEnd = (p, d, R, len) => fin(latheY([[-len, R + 1.5], [1.4 - len, R + 1.5], [2.6 - len, R], [-8.6, R], [-7.4, R + 1.5], [-6.6, R + 1.9], [-5.4, R + 1.9], [-4.6, R + 1.5], [-3.4, R], [-1, R - .2], [0, R - 1]], 56).transform(frameY(p, d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), 'castAl');
  // plate whose chamfer is reduced until the mesh is sound
  const plateX = (cs, x0, x1, bs) => { cs = cs.simplify(.05); for (const b of bs) { try { const m = exX(cs, x0, x1, b), g = m.getMesh(), v = g.vertProperties, n = g.numProp, t = g.triVerts; let A = 0; for (let i = 0; i < t.length; i += 3) { const p = [0, 1, 2].map(k => t[i + k] * n); if (p.every(j => abs(v[j] - x0) < 1e-3)) A += abs((v[p[1] + 1] - v[p[0] + 1]) * (v[p[2] + 2] - v[p[0] + 2]) - (v[p[2] + 1] - v[p[0] + 1]) * (v[p[1] + 2] - v[p[0] + 2])) / 2; } if (A < cs.area() * 1.0005) return m; } catch { } } return exX(cs, x0, x1); };

  // ---------------- crank nose ----------------
  // lip seal: steel shell with a bonded lip and garter spring, flush with the pump body
  // 30 x 44 x 7 (Elring 022.160, Reinz, Ajusa)
  { const N = 72; const shell = fin(ringX([[-84, 17], [-84, 21.2], [-83.2, 22], [-77.6, 22], [-77, 21.4], [-77, 20.4], [-82.4, 20.4], [-82.4, 17]], N), 'steel');
    const lip = fin(ringX([[-82.4, 20.4], [-77.6, 20.4], [-77.6, 19.6], [-80.8, 19.2], [-81, 17.6], [-77.3, 17.3], [-77.3, 15.8], [-79, 14.95], [-80.8, 16], [-82.6, 16.3], [-83.6, 15.02], [-84, 15.2], [-83.6, 17], [-82.4, 17]], N), 'rubber');
    add('front_main_seal', [U(shell, lip), fin(L.toX(L.Manifold.revolve(circ(.55, 17.95, 0, 8), N)).translate([-78.8, 0, 0]), 'steel')]); }
  // four M6 holes on a 45.5 circle at uneven angles, so the stack fits one way only; the key notch points up. Angles from the key, positive to the exhaust side.
  // Two more plain holes sit left and right of the key on the same circle (seen in the plates and in the timing pulley).
  const A4 = [52, 132, -56, -133].map(a => a * RAD), HC = 22.75, onR = (r, a) => [r * cos(a), r * sin(a)]; // [y, z]
  const holes = (r, R, list) => u2(list.map(a => { const [y, z] = onR(R, a); return circ(r, z, y, 20); }));
  const key = rect(-4.9, 0, 4.9, 18.3) /* the timing pulley's boss carries a wide lug at the key */, hub2 = r => circ(r, 0, 0, 80).subtract(u2(circ(15.75, 0, 0, 64), key, holes(3.2, HC, A4)));
  const spare = holes(2.8, HC, [99 * RAD, -109 * RAD]);
  // inner guide plate: bright pressed plate with a swage, a wide rubber ring bonded to its edge
  { const mid = exX(hub2(31).subtract(spare), -110.5, -109, .15), rim = ringX([[-110.5, 30.8], [-109, 30.8], [-109, 32], [-108.4, 33.4], [-108.4, 36.4], [-109, 37.6], [-109, 41.6], [-110.4, 41.6], [-110.4, 37.2], [-109.8, 36], [-109.8, 34], [-110.5, 32.6]], 72);
    const rub = ringX([[-111, 39.4], [-110.4, 39], [-110.4, 41.4], [-109, 41.4], [-109, 39], [-108.2, 39.4], [-107.7, 41], [-107.7, 47.6], [-108.2, 49], [-109.2, 49.5], [-110.2, 49], [-111, 47.4]], 80);
    add('timing_belt_guide_plate', { geo: U(fin(U(mid, rim), 'zinc'), fin(rub, 'rubber')), mot: crank }); }
  add('timing_belt_outer_plate', { geo: fin(exX(hub2(32.5).subtract(spare), -112, -110.5, .2), 'zinc'), mot: crank });
  add('crank_pulley_plate', { geo: fin(exX(hub2(31.5).subtract(spare), -116.5, -115, .25), 'phosphate'), mot: crank });
  { const b = bolt({ d: 6, L: 22, af: 10, flange: 14, finish: 'zincYellow' }); add('crank_pulley_small_bolts', A4.map(a => { const [y, z] = onR(HC, a); return { geo: b, at: boltAt(-116.5, y, z), mot: crank }; })); }
  // short-nose damper pulley: deep cup, slotted front rim with the ribbed track, rubber ring, V ring at the back
  { const N = 80, ribs = [], x0 = -157.2, p = 3.56; ribs.push([-160, 66.6], [-159.4, 69], [x0 - .8, 69]); for (let i = 0; i < 4; i++) { const x = x0 + i * p; ribs.push([x, 68.8], [x + 1.45, 65.9], [x + 2.1, 65.9], [x + p, 68.8]); } const xe = x0 + 4 * p; ribs.push([xe + .8, 69], [xe + 2.2, 69], [xe + 2.8, 68.4]);
    const hubP = [...ribs, [-139.6, 62.4], [-138, 59.6], [-138, 55.2], [-116.6, 55.2], [-116, 54.6], [-116, 51.4], [-116.6, 50.8], [-134.5, 50.8], [-137, 48.4], [-137, 44], [-134, 40.2], [-117.6, 38.4], [-113.6, 36.4], [-112, 33.4], [-112, 20], [-115, 20], [-115, 31.4], [-116.6, 33.4], [-120, 34.6], [-138, 36.2], [-141, 38.6], [-143, 41.6], [-157, 43.2], [-159.2, 44], [-160, 45.6]];
    let hub = fin(U(ringX(hubP, N), exX(hub2(22), -115, -112, .3)), 'blackPaint');
    // the front rim is a hollow drum: the ribbed track is a thin wall behind the slotted face
    hub = cut(hub, fin(ringX([[-156.6, 47.4], [-156.6, 61.6], [-155.6, 62.8], [-141.4, 62.8], [-141.4, 47.4], [-143, 45.6], [-155, 46.4]], N), 'phosphate'));
    const sl = []; for (let k = 0; k < 4; k++) { const c = k * 90 + 40, seg = []; for (let j = 0; j <= 10; j++) { const a = (c - 23 + 46 * j / 10) * RAD; seg.push(circ(4, 55.6 * sin(a), 55.6 * cos(a), 16)); } sl.push(...seg.slice(1).map((s, j) => h2(seg[j], s))); }
    hub = cut(hub, fin(exX(u2(sl), -161, -156.5), 'phosphate'), fin(U(A4.map(a => { const [y, z] = onR(HC, a); return cylX(-120, -110, 3.2, y, z, 16); }), cylX(-120, -110, 15.75, 0, 0, 64)), 'machIron'));
    const rub = fin(ringX([[-134.4, 55.2], [-133.6, 58.9], [-115.6, 58.9], [-115, 55.2]], N), 'rubber');
    const vx = -122; const ring = fin(ringX([[-134, 58.9], [-134, 70.4], [-133.2, 71.4], [-130.8, 71.6], [-129.9, PULC], [vx - GW, PULC], [vx - GW + GD * .325, PULC - GD], [vx + GW - GD * .325, PULC - GD], [vx + GW, PULC], [-114.6, PULC], [-114.2, PULC - .5], [-114.2, 58.9]], N), 'castIron');
    // timing notch across the rear rim, picked out in white and yellow
    const n = fin(U(cylZ(-3, 3, .01)), 'machIron'); void n; const notch = a => T(exX(poly([[-1.3, PULC + 1], [0, PULC - 2], [1.3, PULC + 1]]), -117.4, -114), 0, 0, 0).rotate([a, 0, 0]);
    add('crank_accessory_pulley', { geo: U(hub, rub, cut(ring, fin(notch(-10), 'yellow'), fin(notch(0), 'grey'))), mot: crank }); }

  // ---------------- timing covers ----------------
  const E2 = pts => { const n = pts.length; return (px, py) => { let d = 1e18, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = px - pts[i][0], wy = py - pts[i][1]; const t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))); const bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const c1 = py >= pts[i][1], c2 = py < pts[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); }; }; // signed distance to a polygon
  const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const boltsM6 = [], foam = [];
  { const top = D.flangeY + .9, bot = 211.7, xr = -85.4, th = 2.5;
    const wall = E2([[-142.5, 400], [-142.5, 318], [-138.2, 301], [-128.4, 284], [-105.2, 238], [-105.2, 180], [105.2, 180], [105.2, 238], [128.4, 284], [138.2, 301], [142.5, 318], [142.5, 400]]), rnd = 7;
    const w2 = (z, y) => { const a = wall(z, y); return a; };
    const arch = (z, y) => { const dy = max(0, y - 252); return hypot(z, dy) - 40; };
    const A = S.D(5, (x, y, z) => w2(z, y), (x, y, z) => arch(z, y)), B = A; void rnd;
    // front surface: leans forward towards the cam cover; two terraced D bulges carry the cover's D shapes downwards
    const dd = (y, z, y0, r) => min(...[-76, 76].map(c => hypot(z - c, max(0, y0 - y) * .8) - r));
    const xf = (y, z) => { const c = ss(58, 30, abs(z)); return -114 + 3.4 * ss(238, 224, y) /* room behind the pump pulley */ - 23.5 * ((1 - c) * ss(250, 345, y) + c * ss(316, 347, y)) - 8 * ss(8, -8, dd(y, z, 304, 42)) - 7 * ss(6, -6, dd(y, z, 330, 33)); };
    const front = (x, y, z) => { const e = .5, f = xf(y, z), gy = (xf(y + e, z) - f) / e, gz = (xf(y, z + e) - f) / e; return (f - x) / sqrt(1 + gy * gy + gz * gz); };
    const outer = S.I(9, A, front), ears = [[299, 138.5, -110.5], [299, -138.5, -110.5], [219, 95.5, -110.5], [219, -95.5, -110.5]] /* the four threads of the seal plate; the middle cover's top ears share the lower two (inferred) */, back = y => y < 250 ? -89.5 : -83.2;
    const posts = ears.map(([y, z, x]) => S.cyl([x, y, z], [-70, y, z], 7.3, 1)), body = S.U(5, outer, ...posts);
    // stepped flange along the bottom edge and round the arch, and a lip where it meets the cam cover
    const bb = [-160, bot - 6, -160, -76, top + 6, 160], solid = cast(body, bb, 3.6, 'grey', .18), lipC = cast(S.off(outer, 1.9), [-162, bot - 6, -160, -76, top + 6, 160], 4, 'grey', .18), hollow = cast((x, y, z) => max(outer(x, y, z) + th, -min(...posts.map(p => p(x, y, z)))), [-156, bot - 9, -146, -70, top + 9, 146], 3.6, 'grey', .18);
    const band = (y0, y1) => fin(L.box(-300, y0, -300, 300, y1, 300), 'grey');
    const lips = cut(lipC, band(bot - 50, bot), band(bot + 5, top - 4), band(top, top + 60)), skin = U(cut(solid, band(bot - 50, bot), band(top, top + 60)), lips);
    let c = cut(skin, hollow.subtract(fin(U(ears.map(([y, z]) => cylX(-170, -107.8, 11.8, y, z, 40))), 'grey')) /* closed cups round the bolt seats */, fin(L.box(xr, bot - 9, -165, -60, top + 9, 165).subtract(U(ears.map(([y, z]) => cylX(-92, back(y), 7.5, y, z)))), 'grey'), fin(U(...ears.map(([y, z, x]) => cylX(-170, x, 9.4, y, z)), ...ears.slice(2).map(([y, z]) => cylX(-89.5, -80, 7.7, y, z))), 'grey'));
    c = cut(c, fin(U(ears.map(([y, z]) => U(cylX(-130, -80, 3.3, y, z, 16), cylX(-87, -80, 5.8, y, z, 20)))), 'grey')); // the pocket takes the threaded collar of the seal plate
    add('timing_cover_upper', c); for (const [y, z, x] of ears) boltsM6.push([x, y, z, 30]) /* number blank in the catalogue: M6x30 is inferred */;
    // foam strips behind the edges
    const O = [[-142, 400], [-142, 318], [-136.7, 300], [-127.6, 284.6], [-104.6, 239.4], [-104.6, 205], [104.6, 205], [104.6, 239.4], [127.6, 284.6], [136.7, 300], [142, 318], [142, 400]]; let o2 = poly(O); if (o2.area() < 1) o2 = poly(O.reverse()); const hi = ears.filter(e => e[0] > 250), strip = u2(o2.subtract(o2.offset(-2.4, 'Miter')).subtract(u2(hi.map(([y, z]) => circ(8.5, z, y)))), u2(hi.map(([y, z]) => ring2(8.8, 7.55, z, y))).intersect(o2)); const side = s => strip.intersect(s > 0 ? rect(60, bot - .2, 170, top - 4) : rect(-170, bot - .2, -60, top - 4)); // the strip runs round the bolt posts without a break
    foam.push(exX(side(1), -85.4, -82.45), exX(side(-1), -85.4, -82.45)); const ar = u2(circ(42.4, 0, 252, 64), rect(-42.4, 200, 42.4, 252)).subtract(u2(circ(40.1, 0, 252, 64), rect(-40.1, 190, 40.1, 252))).intersect(rect(-60, bot - 1, 60, 320)); foam.push(exX(ar, -85.4, -82.45).subtract(U([[62, 246, 43, 226], [-62, 246, -43, 226], [0, 331, 0, 297], [-26, 284.5, 26, 284.5]].map(q => exX(L.slot(...q, 3.8), -83.4, -80))))); /* the foam squashes over the plate's ribs */ }
  { // middle and lower shields share one outline; their rims line up
    const px = [-113.5, -111], xr = -85.4, G = .6;
    const M = roundCs(poly([[-117, 175], [-115.5, 161], [-109.5, 149.5], [-99, 141], [-84, 132.5], [-80, 116], [-60, 112], [-52, 101.5], [-36, 101.5], [-20, 140], [30, 186.5], [106.8, 186.5], [106.8, 202], [104.6, 205], [104.6, 211.1], [-104.6, 211.1], [-104.6, 205], [-117, 190]]), 2.5);
    const Lo = roundCs(poly([[-60, -28], [-51.2, -28], [-20, 20], [20, 20], [51.2, -28], [60, -28], [63, 30], [58, 56], [57.4, 98], [63, 120], [72, 131], [88, 138], [106.8, 156], [106.8, 185.7], [30, 185.7], [-20, 139], [-36, 100.7], [-66, 100.7], [-73, 78], [-75, 52], [-63, 30]]), 2.5);
    const pumpArch = circ(33.6, PZ, PY, 72), crankArch = u2(circ(50.6, 0, 0, 72), rect(-50.6, -40, 50.6, 0)) /* the rubber-edged guide plate, 99 across, comes out through it */;
    const union = u2(M, Lo).offset(1, 'Miter').offset(-1, 'Miter').subtract(u2(pumpArch)); void union;
    const wallOf = cs => { const R = u2(M, Lo, rect(-104.6, 203, 104.6, 250)).offset(1.2, 'Miter').offset(-1.2, 'Miter'); return R.subtract(R.offset(-2.4, 'Round', 2, 24)).intersect(cs); };
    const mid2 = M.subtract(pumpArch), low2 = Lo.subtract(u2(pumpArch, crankArch));
    const rimAt = (c, a, b, w) => ring2(c + w, c, a, b);
    const mk = (cs, walls, rib, bosses, bolts, emb) => { const parts = [plateX(cs, ...px, [[1.6, .2], [1.1, .2], .6, [.4, .2]]), exX(walls, px[1] - .5, xr), plateX(rib.subtract(noRub), px[0] - 2.6, px[1], [.7, .4])]; for (const [y, z, r, seat] of bosses) parts.push(cylX(seat, -84.1, r, y, z), cylX(px[0], seat + 2.2, 11.4, y, z, 40)); let g = U(parts); g = cut(g, U(bolts.map(([y, z, , seat]) => U(cylX(-130, -70, 3.3, y, z, 16), cylX(-130, seat, 9.6, y, z, 36)))), ...(emb || [])); return fin(g, 'plastic'); };
    const mB = [[125.7, -69.5, 7.6, -96.8, 25]], lB = [[113, 75.5, 7.6, -103, 25], [57, -66, 7.6, -107, 35]] /* [y, z, post r, seat x, length]: middle 99796-0625B into the lug of the pump; lower 99796-0625B into the round post of the pump and 99794-0635 at the long leg, which one goes where is inferred */, noRub = ring2(PULW + 2.4, 46, PZ, PY);
    const inM = mid2.offset(-.01), ribM = u2(rimAt(33.6, PZ, PY, 2.6), rect(-102, 206.4, 102, 208.6)).intersect(inM).subtract(u2(mB.map(([y, z]) => circ(11.4, z, y)))), ribL = u2(rimAt(33.6, PZ, PY, 2.6), rimAt(50.6, 0, 0, 2.4), rect(44, 183, 104, 185.2)).intersect(low2.offset(-.01));
    const ear = (list, cs) => roundCs(u2(cs, list.map(([y, z]) => h2(circ(11.6, z, y), circ(8, z * .82, y)))).subtract(pumpArch), 2).subtract(u2(pumpArch, crankArch));
    // raised ring round the pump arch and the two shallow dimples in front of the tensioner and idler bolts (B-38, covers 5 and 6);
    // ears for the shared corner bolts, tucked behind the upper cover's posts (inferred)
    const DX = [px[0] - 2.1, px[0] + .1, [1.4, 0]], ears2 = U([-1, 1].map(q => exX(u2(h2(circ(5.9, q * 95.3, 219), rect(...(q > 0 ? [88.6, 203.8, 100.4, 206] : [-100.4, 203.8, -88.6, 206]))), rect(...(q > 0 ? [95, 200, 103.4, 206] : [-103.4, 200, -95, 206]))).subtract(circ(3.3, q * 95.5, 219)), -89.3, -87.05, .3)));
    // stiffening swages pressed into the flat faces
    const sw = (a, b, c, d) => exX(L.slot(b, a, d, c, 2.2), px[0] - 1.2, px[0] + .1, .5);
    let mid = mk(ear(mB, mid2).subtract(Lo.offset(.4)), wallOf(mid2), ribM, mB, mB); mid = U(mid, fin(U(sw(190, -100, 160, -97), sw(199, 66, 199, 82), ears2), 'plastic')); mid = cut(mid, fin(cylX(-120, px[0] + 1, 9, timing.pulleys[1].y, timing.pulleys[1].z, 36), 'plastic'));
    let low = mk(ear(lB, low2).subtract(M.offset(.4)), wallOf(low2), ribL, lB, lB); low = U(low, fin(U(sw(173, 90, 160, 81), sw(80, -22, 80, 22)), 'plastic')); low = cut(low, fin(cylX(-120, px[0] + 1, 9, timing.pulleys[4].y, timing.pulleys[4].z, 36), 'plastic'));
    // half cup round the pump nose: a shallow cone with a fan of ribs (catalogue leaf n915, both covers)
    { const cone = (r0, x0, r1, x1) => ringX([[x0, r0], [x1, r1], [x1, 20], [-122, 20], [-122, r0]], 72).translate([0, PY, PZ]), sh = ringX([[px[0] - .1, 46.4], [px[1], 46.4], [px[1], 45.6], [-105.4, 34.6], [-105.4, 33.6], [-107.8, 33.6], [-107.8, 35], [px[0] - .1, 45]], 72).translate([0, PY, PZ]);
      const fan = U(Array.from({ length: 30 }, (_, k) => L.Manifold.hull([exX(rect(-.8, 34.2, .8, 35.2), -108.6, -106.8), exX(rect(-.8, 44, .8, 46), px[0], px[0] + .8), exX(rect(-.8, 35, .8, 36), px[0] + 2, px[0] + 3)]).rotate([k * 12, 0, 0]).translate([0, PY, PZ])));
      const cup = (g, cs) => U(cut(g, fin(cone(45.2, px[0], 34.4, -107.6), 'plastic')), fin(U(sh, fan).intersect(exX(cs, -120, -100)), 'plastic'));
      mid = cup(mid, mid2.offset(-.01)); low = cup(low, low2.offset(-.01)); }
    add('timing_cover_middle', mid); add('timing_cover_lower', low);
    for (const [y, z, , seat, l] of [...mB, ...lB]) boltsM6.push([seat, y, z, l]);
    const PANY = -14; const st = cs => { const R = u2(M, Lo, rect(-104.6, 203, 104.6, 250)).offset(1.2, 'Miter').offset(-1.25, 'Miter').subtract(u2([...lB, ...mB].map(([y, z]) => circ(8.2, z, y)))); return exX(R.subtract(R.offset(-2.3, 'Round', 2, 24)).intersect(cs.offset(.37, 'Miter')).subtract(rect(-80, -40, 80, PANY)), xr, -82.45); }; foam.push(st(mid2), st(low2)); }
  add('timing_cover_gaskets', foam.map(g => fin(g, 'rubber')));
  { const by = new Map(); add('timing_cover_bolts', boltsM6.map(([x, y, z, l]) => { if (!by.has(l)) by.set(l, bolt({ d: 6, L: l, af: 10, flange: 14, finish: 'zinc' })); return { geo: by.get(l), at: boltAt(x, y, z) }; })); }

  // ---------------- water pump ----------------
  // Outline, pads, posts and ribs follow the SKF photo of VKPC 94434 laid over the engine on its four checked bolt holes (left over 0.6 mm); depths are read from side photos of Aisin WPZ-003.
  const pumpBolts = [[192, -35], [164.5, 47.5], [119, -41.5], [87, 27.7]] /* 99794-0825, qty 4 */, seatX = y => y > 190 ? -75 : y > 160 ? -73.6 : -72;
  { const gx = -58.8, XW = -62.8, XR = -82.4, TEN = timing.pulleys[1], IDL = timing.pulleys[4], tz = TEN.z, ty = TEN.y, iz = IDL.z, iy = IDL.y;
    const POST = [[ty, tz, -80], [iy, iz, -83]]; // the two pads that carry the tensioner and idler bolts follow the belt drive
    const OUT = roundCs(poly([[-107, 206.6], [-107.5, 197], [-112.5, 187], [-114, 175], [-112, 162], [-107, 152], [-98, 144], [-85, 137.5], [-80, 133], [-79, 121], [-84, 120.4], [-84, 117.4], [-64, 118], [-53, 119], [-48, 112], [-42, 109], [-10, 98.5], [0, 92], [4, 83], [10, 78], [16, 78.4], [22, 80], [52, 71.6], [61, 70], [73, 97.5], [83.6, 121.8], [92, 141], [89, 150], [100, 162], [107, 175], [109, 186], [107, 196], [101, 206.6]]), 1.4);
    const edge = OUT.subtract(OUT.offset(-3.3, 'Round', 2, 24)), tall = u2(rect(-130, 131, -40, 220), rect(-60, 195, 130, 220), rect(86, 153, 130, 220));
    const chain = (p, w) => u2(p.slice(1).map((q, i) => h2(circ(w, ...p[i], 16), circ(w, ...q, 16)))), belt = L.spline([[54.5, 72, 0], [55, 98, 0], [60.5, 120, 0], [75, 145, 0], [99, 163.5, 0]], 6).map(p => [p[0], p[1]]);
    const pad1 = h2(circ(25, tz - 3, ty - .6, 72), circ(23.4, tz + 4, ty + 1.6, 72)), pad2 = circ(16, iz, iy, 64), rz = a => PZ + 44 * sin(a * RAD), ry = a => PY + 44 * cos(a * RAD);
    const ribC = u2([[[38, 205], [38, 190]], [[38, 186], [iz - 14, iy + 3]], [[iz - 9, iy - 12], [52, 149]], [[iz + 11, iy - 12], [85, 151]], [[iz + 2, iy + 14], [70, 205]], [[-35, 192], [-44, 204]], [[-60, 140], [-66, 150]], [[-47, 137], [-54, 156]], [[25, 176], [33, 186]], [[33, 104], [27.7, 90]], [[28, 87], [41, 81]], [[-101, 192], [-93, 203]], [[-80, 196], [-80, 204]], [[-62, 194], [-62, 204]]].map(p => chain(p, 1.7))).intersect(OUT), knock = [[95, 199, 4.4], [70, 160, 4], [-60, 145, 4], [-10, 104, 4], [42, 81, 4.2]]; // ejector pads
    const ringRib = u2(ring2(46.4, 42.8, PZ, PY), ring2(32.6, 29.6, PZ, PY), [-3, -43, -95, -132, 26, 62, 84].map(a => L.slot(PZ + 30 * sin(a * RAD), PY + 30 * cos(a * RAD), rz(a), ry(a), 1.8))).intersect(OUT);
    // inlet arm: runs over the front face to the exhaust side, then turns to a flange that stands beside the block. Flange plane tilted 23.5 degrees, as in the front photo
    const Fc = [-55.4, 109, 78], fn = [0, -.3987, .9171], ft = [0, .9171, .3987], FM = [1, 0, 0, 0, 0, ft[1], ft[2], 0, 0, fn[1], fn[2], 0, ...Fc, 1], onF = m => m.transform(FM), IB = [[-4.7, 33.42], [4.7, -33.42]]; // bolts 67.5 apart, 8 degrees off the long axis
    const Fo = roundCs(u2(IB.map(([x, y]) => circ(9.1, x, y, 40)), h2(circ(9.1, ...IB[0], 40), poly([[-27, 12], [-27, -12], [27, -12], [27, 12]])), h2(circ(9.1, ...IB[1], 40), poly([[-27, 12], [-27, -12], [27, -12], [27, 12]]))), 3), mouth = (k = 0) => poly([[-20.5 + k, -12.5], [-11 + k, -22 + k], [11 - k, -22 + k], [20.5 - k, -12.5], [20.5 - k, 12.5], [11 - k, 22 - k], [-11 + k, 22 - k], [-20.5 + k, 12.5]]);
    const ball = (p, r) => T(L.Manifold.sphere(r, 24), ...p), blob = (pts, r) => L.Manifold.hull(pts.map(p => ball(p, r))), rr = 5, arm1 = blob([[-76, 114, 14], [-60, 114, 14], [-76, 148, 26], [-60, 148, 26], [-77, 103, 52], [-60, 103, 52], [-77, 136, 65], [-60, 136, 65]], rr);
    const bends = L.Manifold.hull([...[[-77, 103, 52], [-60, 103, 50], [-77, 136, 65], [-60, 136, 62]].map(p => ball(p, rr)), onF(L.exZ(roundCs(rect(-26, -25, 26, 25), 6), -9, -4))]);
    let g = U(exX(OUT, XW, gx, [.5, 0]), exX(edge.intersect(tall), XR, gx, [.5, 0]), exX(edge, -74, gx, [.5, 0]), exX(pad1, -80, gx, [.8, 0]), exX(pad2, -83, gx, [.8, 0]), exX(ribC, -76.5, gx, [.5, 0]), exX(ringRib, -77.5, gx, [.6, 0]), exX(circ(44, PZ, PY, 80), -72.6, gx), exX(chain(belt, 1.6), XR, gx, [.5, 0]),
      knock.map(([z, y, r]) => cylX(-73, gx, r, y, z, 24)), pumpBolts.map(([y, z]) => cylX(seatX(y), gx, 9.6, y, z, 40)), exX(circ(7.8, 25, 176, 36), -86, gx, [.6, 0]), exX(circ(8, 75.5, 113, 36), -84.1, gx - 12, [.5, 0]), L.Manifold.hull([cylX(-72, gx - 5, 8, 113, 75.5, 36), cylX(-72, gx - 5, 8, 112, 66, 36)]), exX(circ(5.6, -54, 132, 28), -76, gx, [.5, 0]), exX(circ(5.6, 38, 196, 28), -76, gx, [.5, 0]), exX(roundCs(rect(-79.6, 119, -62.5, 133), 2), -82.4, gx, [.5, 0]), cylX(-83.8, -80, 7, 125.7, -69.5, 32),
      latheX([[gx, 34], [-71, 34], [-76, 31], [-81, 25], [-86, 21], [-104, 18.4], [-111.6, 17.3], [-112.2, 16.8], [-112.2, 0], [gx, 0]], 80).translate([0, PY, PZ]), blob([[-66, 126, 4], [-65.5, 104, 8], [-64, 87, 10]], 8.6), arm1, bends, onF(L.exZ(Fo, -9, 0, [.8, 0])), [0, 1].map(i => onF(cylZ(-14, -4, 9.1, ...IB[i], 40))),
      ball([0, 0, 0], .01).translate([-70, PY, PZ]));
    g = fin(g, 'castAl'); // everything in front of the gasket face, except the inlet elbow that reaches back beside the block
    const slab = cut(L.box(gx, 0, -200, 100, 300, 200), L.box(gx - 1, 60, 49, 0, 152, 160));
    g = cut(g, fin(slab, 'machAl'), fin(U(cylX(-69, -40, 39.5, PY, PZ, 80), cylX(-120, -60, 15.05, PY, PZ, 48)), 'machAl'));
    // passage: mouth, elbow, slot into the chamber; and the hollow of the round-backed channel, open at the gasket face
    g = cut(g, fin(U(L.Manifold.hull([onF(L.exZ(mouth(), -2, 1)), onF(L.exZ(mouth(2.5), -12, -10))]), L.Manifold.hull([onF(L.exZ(mouth(2.5), -12, -10)), blob([[-75, 108, 50], [-64, 108, 50], [-75, 131, 60], [-64, 131, 60]], 3.4)]), blob([[-75, 108, 50], [-64, 108, 50], [-75, 131, 60], [-64, 131, 60], [-72, 122, 22], [-66, 122, 22], [-72, 140, 27], [-66, 140, 27]], 3.4)), 'castAl'), fin(L.Manifold.hull([cylX(-66, gx + 1, 4.6, 118, 5), cylX(-65, gx + 1, 4.6, 88, 10)]), 'castAl'));
    // hollow back of the tensioner lobe: four pockets between crossed ribs
    const pk = circ(20.5, tz - 1, ty, 56).subtract(u2(circ(9.5, tz, ty), L.slot(tz - 30, ty - 12, tz + 30, ty + 12, 1.8), L.slot(tz - 12, ty + 30, tz + 12, ty - 30, 1.8)));
    g = cut(g, fin(U(exX(pk, -75, gx + 1)), 'castAl'), fin(U(pumpBolts.map(([y, z]) => U(cylX(-80, -50, 4.2, y, z, 20), cylX(-100, seatX(y), 10.6, y, z, 32)))), 'machAl'), fin(U(POST.map(([y, z, x]) => U(cylX(-100, -50, 5.05, y, z, 20), cylX(-100, x, 15.8, y, z, 48))), cylX(-90, -66, 3.4, 176, 25, 16), cylX(-90, -78, 3.05, 113, 75.5, 16), cylX(-90, gx + 1, 3.05, 125.7, -69.5, 16), IB.map(([x, y]) => onF(cylZ(-20, 2, 4.05, x, y, 16)))), 'machAl'), fin(onF(L.box(-60, -60, 0, 60, 60, 60)), 'machAl'), fin(U([[iy, iz, D.idlerD / 2 + 1.5, 16.3], [ty, tz, 41, 28.6]].map(([y, z, a, b]) => exX(ring2(a, b, z, y), -100, -79.8))), 'castAl')); // room for the two rollers, whose places in kin.mjs differ from the photo by up to 9 mm
    // spring pins cast on the front: the lower one from the photo; the upper stays where the tensioner spring of core.mjs hooks on (the photo has it at y 196, z 38)
    const pinAt = (y, z) => fin(latheX([[-93, 0], [-93, 3.2], [-92.4, 3.6], [-91.4, 3.6], [-91.2, 2.3], [-74, 2.3], [-74, 0]], 24).translate([0, y, z]), 'castAl'), pins = [pinAt(206, 26), fin(latheX([[-83, 0], [-83, 2], [-82.4, 2.4], [-75, 2.4], [-75, 0]], 20).translate([0, 132, -54]), 'castAl')];
    // rubber strip along the top edge (15-224A)
    const strip = fin(U(exX(rect(-97, 206.6, 97, 207.5), -72, -62), exX(rect(-30, 206.6, 66, 207.9), -76, -66)), 'rubber'); void strip;
    // shaft with bearing and seal, three-lobed hub (holes 36 apart, 60 over the lobes), six-blade impeller closed on the block side
    const HA = [0, 120, 240], HR = 36 / sqrt(3), lug = u2(circ(15.5, 0, 0, 48), HA.map(a => h2(circ(13), circ(30 - HR, HR * sin(a * RAD), HR * cos(a * RAD), 32))));
    const rot = [fin(latheX([[-119.5, 5.2], [-119, 5.9], [-116, 5.9], [-116, 7.9], [-57, 7.9], [-48, 6.4], [-47.4, 5.8]], 40), 'ground'), fin(cut(exX(roundCs(lug, 6), -116, -113, .5), U(HA.map(a => cylX(-120, -100, 3.05, HR * cos(a * RAD), HR * sin(a * RAD), 14)), cylX(-120, -100, 7.9, 0, 0, 40))), 'blackPaint'), fin(ringX([[-112, 8.2], [-112, 14.8], [-92, 14.8], [-92, 8.2]], 48), 'steel')];
    const blade = k => { const pts = []; for (let j = 0; j <= 8; j++) { const r = 11 + 24.6 * j / 8, a = (k * 60 + 38 * (j / 8) ** 1.2) * RAD; pts.push([r * sin(a), r * cos(a)]); } return exX(u2(pts.slice(1).map((p, j) => h2(circ(1.25, ...pts[j], 10), circ(1.25, ...p, 10)))), -68, -50.8, .4); };
    rot.push(fin(cut(U(ringX([[-51.4, 7.9], [-51.4, 37], [-50.9, 37.5], [-49.4, 37.5], [-48.9, 37], [-48.9, 15], [-46.8, 13], [-46.8, 7.9]], 72), ringX([[-66, 7.9], [-66, 12.4], [-49, 12.4], [-49, 7.9]], 40), Array.from({ length: 6 }, (_, k) => blade(k))), U(Array.from({ length: 9 }, (_, k) => cylX(-50, -48, 1, 33.6 * cos(k * 40 * RAD), 33.6 * sin(k * 40 * RAD), 10)))), 'phosphate'));
    const pb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }), rg = U(rot); add('water_pump', [U(g, pins), ...pumpBolts.map(([y, z]) => ({ geo: pb, at: boltAt(seatX(y), y, z) })), { geo: rg, at: tr(0, PY, PZ), mot: pumpMot }]);
    // gasket from the Optimal AQ-1400 kit photo: thin ring with three small ears, a long three-cornered arm to the fourth bolt and a narrow finger beside the lower intake ear
    const gk = roundCs(u2(circ(45.4, PZ, PY, 88), pumpBolts.slice(0, 3).map(([y, z]) => circ(8.4, z, y, 36)), h2(circ(8.2, 27.7, 87, 36), circ(20, 12, 126, 40)), L.slot(-40, 139.4, -54, 133.6, 4)), 2).subtract(u2(circ(40, PZ, PY, 88), pumpBolts.map(([y, z]) => circ(4.3, z, y)))); add('water_pump_gasket', fin(exX(gk, gx, -58), 'gasket'));
    // pressed pulley: flat centre sunk behind the rim, dished web, one V groove in the plane of the crank and alternator grooves. Rim from the factory ratio 1 : 1.05 to the crank pulley
    const V = -122, R = PULW, b = V - GW + GD * .325, e = V + GW - GD * .325, t = 1.6;
    const groove = ringX([[V - GW - 2, R - 1], [V - GW - 1.2, R], [V - GW, R], [b, R - GD], [e, R - GD], [V + GW, R], [V + GW + .7, R - .1], [V + GW + 1, R - 1], [e + t, R - GD - .6], [e, R - GD - 2.2], [b - .2, R - GD - 2.2], [b - t, R - GD - .6]], 88), web = ringX([[-118.2, 5.95], [-118.2, 30.8], [-119.6, 33], [-123.4, 35.4], [-125.6, 38.4], [-126, 43], [-126, R - GD - 3], [-125.4, R - GD - .4], [-122.4, R - GD - .4], [-123.8, R - GD - 4], [-123.8, 43.4], [-123.2, 39.6], [-121.6, 37.2], [-117.4, 34.6], [-116, 32], [-116, 5.95]], 80);
    let pg = fin(U(groove, web), 'blackPaint'); pg = cut(pg, fin(U(HA.map(a => cylX(-130, -110, 3.3, HR * cos(a * RAD), HR * sin(a * RAD), 16))), 'phosphate'));
    add('water_pump_pulley', { geo: pg, at: tr(0, PY, PZ), mot: pumpMot });
    const hb = bolt({ d: 6, L: 12, af: 10, flange: 14, /* 99794-0612 */ finish: 'zinc' }); add('water_pump_pulley_bolts', HA.map(a => ({ geo: hb, at: mul(tr(0, PY, PZ), boltAt(-118.2, HR * cos(a * RAD), HR * sin(a * RAD))), mot: pumpMot }))); }

  // ---------------- thermostat group ----------------
  { const HY = 250, FX = -62, FT = 6.2, FS = FX - FT /* head face, flange thickness, bolt seats */, d = L.nrm([-.42, .907, 0]), e = [d[1], -d[0], 0], C = [-176, 257, 0]; // joint centre, lid axis d, in-plane e
    const P = (u, v = 0, w = 0) => [C[0] + d[0] * u + e[0] * v, C[1] + d[1] * u + e[1] * v, w], fr = u => frameY(P(u), d, e), put = (m, u) => m.transform(fr(u)), bz = 33;
    const pl = (x, y) => (x - C[0]) * d[0] + (y - C[1]) * d[1]; // height above the joint
    const flange = (u0, u1) => S.U(9, S.cyl(P(u0), P(u1), 27.6, 1.2), ...lb2.map(([v, w]) => S.cyl(P(u0, v, w), P(u1, v, w), 7.4, 1.2)));
    const cb = [-28, 28], lb2 = [[22, -25], [-22, 25]];
    const jo = roundCs(u2(circ(29.3), lb2.map(([v, w]) => h2(circ(15, v * .6, w * .6), circ(9.6, v, w)))), 3), mo = roundCs(u2(circ(23.2, 0, HY, 64), cb.map(z => h2(circ(9.4, z, HY), circ(15, z * .5, HY)))), 3);
    // swap the cast flange for an exact plate: shave the slab outside its outline, then add the plate
    const plate = (g, u0, u1, ch, keep) => { let k = put(L.exY(rect(-90, -90, 35, 90), u0, u1), 0).subtract(put(L.exY(jo, u0 - 1, u1 + 1), 0)); if (keep) k = k.subtract(keep); return U(cut(g, fin(k, 'castAl')), fin(put(L.exY(jo, u0, u1, ch), 0), 'castAl')); };
    // E-8: two nipples side by side under the case. One points down and to the intake side (air valve hose B61P-13-691A), the
    // other down and to the exhaust side (bypass hose B61P-15-261A). Sizes and angles inferred
    const nip = (o, dir, l) => { const D = L.nrm(dir), q = t => o.map((v, i) => v + D[i] * (l + t)); return { D, l, q, at: frameY(q(0), D, [1, 0, 0]) }; }; // q(0) = open end, q(-l) = root
    const nA = nip([-160, 229, -5], [0, -.622, -.783], 34), nB = nip([-159, 229, 5], [.12, -.5, .86], 32);
    const caseF = S.U(6, flange(-6, 4), S.cap(P(-5), P(-15.8), 26.8, 20.6), S.cap(P(-14), [-124, 259, 0], 17, 16.5), S.cap([-126, 259, 0], [-102, HY, 0], 16.5, 16), S.cap([-102, HY, 0], [FX - 4, HY, 0], 16, 16) /* 16.4 at the most where it passes the seal plate's strip */, S.cyl([FS + 1, HY, 0], [FX + 5, HY, 0], 21.4, 1.2), ...cb.map(z => S.cyl([FS + 1, HY, z], [FX + 5, HY, z], 7.4, 1.2)), S.cap([-162, 238, 0], [-160, 230, 0], 14, 12), ...[[nA, 7], [nB, 8.2]].map(([n, q]) => S.cap(n.q(-n.l), n.q(-20.5 - q), q + 1, q)));
    let cs = cast(caseF, [-224, 204, -48, FX + 9, 294, 50], 2.8, 'castAl', .17);
    cs = U(plate(trim(cut(cs, fin(put(L.exY(rect(-90, -90, 35, 90), 0, 60), 0), 'machAl')), [FX - .05, HY, 0], [1, 0, 0]), -6, 0, [.6, 0]), fin(U(lb2.map(([v, w]) => put(cylY(-18, -3, 8.4, v, w, 32), 0))), 'castAl'));
    cs = U(cut(cs, fin(exX(rect(-60, 200, 60, 300).subtract(mo), FS, FX + 12), 'castAl')), fin(exX(mo, FS, FX - .05, [.6, 0]), 'castAl'));
    cs = cut(cs, fin(U(L.box(-150.2, 200, -40, -128, 230.5, 40), L.box(-200, 200, -8, -150, 227.2, 8)), 'castAl')); // flat towards the pump pulley and the belt, so the pulley can be drawn off past the case
    const stubOf = (R, b, t, h = .9) => latheY([[-t, R], [-7.6, R], [-7, R + h], [-5.8, R + h], [-3, R], [-1, R], [0, R - .6]], 32).subtract(cylY(-t - 1, 5, b, 0, 0, 24));
    const stub = fin(stubOf(4.3, 2.9, 26, .6) /* 8.6 outside, as the other small water pipes */.transform(nA.at), 'castAl'), spig = fin(stubOf(5.6, 4.2, 26).transform(nB.at), 'steel');
    const wellR = put(L.latheY([[-33, 8], [-31.4, 12], [-28, 15.4], [-17, 19.6], [-6, 22.2], [-4, 22.6], [5, 22.6]], 56), 0), rec = put(cylY(-2.6, 5, 26.2), 0);
    cs = cut(cs, fin(U(wellR, rec, L.sweep([[-168, 245, 0], [-150, 250.7, 0], [-128, 256.8, 0], [-102, HY, 0], [FX + 2, HY, 0]], 13, { n: 28 }), L.latheX([[FX - 5, 13], [FX + .5, 16.4], [FX + 2, 16.6]], 40).translate([0, HY, 0]), lb2.map(([v, w]) => put(cylY(-20, 5, 4.05, v, w, 16), 0)), cb.map(z => U(cylX(-100, FX + 11, 4.3, HY, z, 20), cylX(-86, FS, 11.1, HY, z, 28))), ringX([[FX - 2.2, 17.8], [FX - 2.2, 21.4], [FX + 1, 21.4], [FX + 1, 17.8]], 56).translate([0, HY, 0])), 'machAl'));
    const mb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825, case and lid */; cs = cut(cs, fin(cylY(-nA.l - 14, 5, 2.9, 0, 0, 24).transform(nA.at), 'machAl'), fin(U(cylY(-nB.l - 14, 5, 4.2, 0, 0, 24), cylY(-25.9, 5, 5.6, 0, 0, 24)).transform(nB.at), 'machAl'));
    // bypass hose B61P-15-261A (15-104) with two clamps JF02-15-538. B-83 fig. 254 joins the case to the L-shaped pipe on the front of
    // the water inlet: across the front of the engine, then straight down on the exhaust side. Exact curve and diameters inferred
    { const u = nB.D, E = [-118, 130, 118], w = [0, -1, 0], R = 8.9, a = nB.q, b = q => E.map((v, i) => v + w[i] * q);
      const hose = fin(L.tube(L.bend([a(-15), a(16), [-138, 194, 92], [-118, 197, 118], b(14)], 24, 8), R, 5.68, { n: 20 }).subtract(cylY(-15.2, 1, 6.6, 0, 0, 24).transform(nB.at)), 'rubber');
      const clip = fin(U(ringY([[-4, R + .02], [-4, R + .9], [4, R + .9], [4, R + .02]], 32), L.box(R + .3, -4, -3, R + 7, 4, -1.8), L.box(R + .3, -4, 1.8, R + 7, 4, 3)), 'zinc');
      if (parts.parts.some(p => p.id === 'water_bypass_hose')) add('water_bypass_hose', [hose, { geo: clip, at: frameY(a(-10.5), u, [1, 0, 0]) }, { geo: clip, at: frameY(b(9), w, [0, 0, 1]) }]); }
    add('thermostat_case', [U(cs, spig, stub), ...cb.map(z => ({ geo: mb, at: boltAt(FS, HY, z) }))]);
    add('thermostat_housing_oring', fin(L.toX(L.Manifold.revolve(circ(1.08, 19.6, 0, 12), 64)).translate([FX - 1.1, HY, 0]), 'rubber'));
    // lid with the hose neck towards the car's right, and the switch boss on top
    const N0 = P(17, -9, -4), N1 = [N0[0] - 3, N0[1], -20], N2 = [N0[0] - 5, N0[1], -39.5], sw = P(19, -7, -14);
    const swTop = [sw[0], sw[1] + 12, sw[2]]; const lidF = S.U(6, flange(-4, 6.2) /* stops under the exact plate's top face, so the two never lie in one plane; the dome tapers in small steps because one cone ends in a crease */, S.path([P(3), P(5.5), P(8), P(11), P(16)], [26.8, 24.2, 22.4, 21, 20], 5), S.path([N0, N1, N2.map((v, i) => v + (v - N1[i]) * .15)], [17.5, 16.6, 16.4], .6), S.cyl([sw[0], sw[1] - 12, sw[2]], [swTop[0], swTop[1] + 3, swTop[2]], 12.4, 1.2));
    const nd = L.nrm(N2.map((v, i) => v - N1[i])), Ncut = N2.map((v, i) => v - nd[i] * 14);
    let lid = trim(trim(trim(cast(lidF, [-236, 224, -66, -132, 306, 48], 2.3, 'castAl', .12), P(1), d.map(v => -v)), Ncut, nd), swTop, [0, 1, 0]);
    lid = U(plate(lid, 1, 8, [0, .6], fin(L.sweep([[N0[0], N0[1], -12], N1, N2], 17.8, { n: 32 }), 'castAl')), hoseEnd(N2, nd, 16.4, 15), fin(U(lb2.map(([v, w]) => put(cylY(3, v > 0 ? 12 : 8.6, v > 0 ? 10.4 : 9.6, v, w, 32), 0))), 'castAl'));
    const bore = U(L.sweep(L.bend([P(6, 0, 0), N0, N1, [N2[0] + nd[0] * 4, N2[1] + nd[1] * 4, N2[2] + nd[2] * 4]], 7), 14, { n: 28 }), put(L.latheY([[-3, 23], [6, 23], [15, 16]], 48), 0));
    lid = cut(lid, fin(bore, 'machAl'), fin(U(lb2.map(([v, w]) => U(put(cylY(-5, 40, 4.3, v, w, 16), 0), put(cylY(v > 0 ? 12 : 8.6, 60, 11.1, v, w, 24), 0))), cylY(sw[1] - 22, swTop[1] + 4, 8.05, sw[0], sw[2], 32)), 'machAl'));
    const lb = mb; add('thermostat_housing', [lid, ...lb2.map(([v, w]) => ({ geo: lb, at: frameY(P(v > 0 ? 12 : 8.6, v, w), d, e) }))]);
    const g2 = roundCs(u2(circ(30), lb2.map(([v, w]) => h2(circ(22, v * .28, w * .28), circ(8.6, v, w)))), 2).subtract(u2(circ(24.8), lb2.map(([v, w]) => circ(4.4, v, w))));
    add('thermostat_gasket', U(put(fin(L.exY(g2, 0, .2), 'greenPrint'), 0), put(fin(L.exY(g2, .2, 1), 'gasket'), 0), put(fin(ringY([[-.05, 24.8], [-.05, 25.8], [.3, 25.8], [.3, 24.8]], 64), 'copper'), 0)));
    // two-stage wax thermostat, built along +Y with the flange underside at y = 0. Proportions from the Wahler 3498 drawing (flange 52, height 45) and the Gates TH30688 photo:
    // the main valve stands 5.7 off the flange centre, the small valve 16.4 off it on the other side with its own cap above and capsule below, held by a leaf spring
    { const N = 56, M = -5.7, Q = 16.4, at0 = m => m.translate([0, 0, M]), at1 = m => m.translate([0, 0, Q]);
      const fl = fin(cut(latheY([[0, 25.6], [.3, 26], [1.1, 26], [1.4, 25.6]], N), cylY(-1, 3, 13.2, 0, M, N), cylY(-2, 3, 3.6, 0, Q, 24)), 'brass'), cone = fin(at0(ringY([[0, 13.2], [0, 14.6], [1.3, 15.4], [3.2, 15], [4.4, 12.6], [5, 12.6], [5, 11.6], [3.8, 11.8], [2.4, 13.4]], N)), 'brass');
      const pt = [[4.4, 13.2], [6.4, 10.6], [9, 7.4], [12, 4.6], [14.6, 3.6]], arch = U([0, 180].map(a => U(pt.slice(1).map((p, i) => L.Manifold.hull([[pt[i], i], [p, i + 1]].map(([q, k]) => L.box(q[1] - .5, q[0] - .5, -(6.4 - k * .9), q[1] + .5, q[0] + .5, 6.4 - k * .9))))).rotate([0, a, 0])), latheY([[13.4, 3.6], [14.6, 4.2], [15.6, 3.8], [16.3, 2]], 28)); // two-legged bridge with a round top
      const leg = U([90, 270].map(a => U(L.box(12.2, -20.2, -2.6, 13.2, .6, 2.6), L.box(9, -21.2, -2.6, 13.2, -20.2, 2.6)).rotate([0, a - 90, 0])), latheY([[-21.4, 9.2], [-20.4, 9.7]], 36));
      const valve = fin(at0(latheY([[-1.4, 11.6], [-.4, 12.9], [.6, 13], [1.8, 12.4], [3.4, 6], [3.8, 4]], N)), 'brass'), wax = fin(at0(latheY([[-26.6, 6.4], [-26, 7], [-13, 7], [-12.4, 6.2], [-2.6, 6.2], [-1.3, 7], [-1, 7]], 36)), 'copper'), pin = fin(at0(cylY(3, 14, 1.9, 0, 0, 16)), 'ground');
      const spr = fin(L.coil(17.2, 20, 1.5, 3.6).translate([0, -20.2, M]), 'steel');
      const sm = U(fin(at1(U(latheY([[1.4, 5.4], [2.4, 5.4], [2.8, 4]], 28), latheY([[-3, 5.2], [-1.2, 5.6], [0, 5.6]], 28))), 'rubber'), fin(at1(U(latheY([[2.6, 3], [6.4, 3], [6.9, 2.4]], 20), latheY([[6.9, 1.1], [9.6, 1.1]], 12), latheY([[-12.3, 2.7], [-11.8, 3.2], [-7.4, 3.2], [-7, 4.3], [-3, 4.3]], 24))), 'brass'));
      const leaf = fin(L.sweep(L.bend([[0, -7.6, Q + 4.4], [0, -8.8, Q - 5], [0, -12.6, Q - 8.4], [0, -5, Q - 10.6], [0, -.4, Q - 7.4]], 2.2, 6), 1, { section: [[-2.2, -.3], [2.2, -.3], [2.2, .3], [-2.2, .3]], up: [0, 0, 1] }).subtract(cylY(-14, 0, 3.4, 0, Q, 24)).subtract(L.box(-9, -.05, -30, 9, 9, 30)), 'steel');
      const g = U(fl, cone, fin(at0(U(arch, leg)), 'zinc'), valve, wax, pin); add('thermostat', [U(g, spr), sm, leaf].map(m => ({ geo: m, at: mul(fr(-1.4), L.rotY(-PI / 2)) }))); }
    // fan switch standing in the post of the lid: M16 x 1.5, 17 hex, one pin (Facet 7.5189 photo)
    { const h = U(fin(U(latheY([[-31, 2.6], [-30, 3.3], [-22, 3.3], [-21.6, 5.4], [-21, 5.9], [-12, 5.9]], 28), L.toY(L.prism(L.hexCs(17), 9, .6)).translate([0, 1.8, 0]), latheY([[1.2, 9.4], [1.8, 9.4]], 32)), 'brass'), L.stud(16, 13.4, 'brass').transform(L.rotX(PI)), fin(ringY([[0, 7.4], [0, 9.4], [1.2, 9.4], [1.2, 7.4]], 36), 'rubber'));
      const plug = fin(cut(U(latheY([[10.6, 5.6], [16, 5.6]], 28), L.exY(roundCs(rect(-7.2, -6.2, 7.2, 6.2), 2.2), 15, 33, .6), L.box(-2.6, 19, 6, 2.6, 23, 7.4)), L.exY(roundCs(rect(-5.9, -4.9, 5.9, 4.9), 1.6), 20, 35)), 'grey'), pin = fin(L.box(-.4, 18, -3, .4, 30, 3), 'brass');
      add('water_thermoswitch', { geo: U(h, plug, pin), at: tr(...swTop) }); } }
}
