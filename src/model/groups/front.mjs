// Front of the engine: timing covers, crank nose parts, water pump, thermostat group.
export default function ({ D, L, add, timing, parts }) {
  const { S, U, cut, fin, cast, exX, circ, rect, poly, u2, h2, roundCs, ring2, latheX, latheY, ringX, ringY, cylX, cylY, cylZ, T, bolt, frameY, tr, mul, CrossSection } = L;
  const { sin, cos, PI, hypot, abs, min, max, sqrt } = Math, RAD = PI / 180;
  const crank = { t: 'crank' }, F = [-1, 0, 0]; // bolt heads face forward
  const PY = 155, PZ = -4, pumpMot = { t: 'spin', y: PY, z: PZ, k: 1.05 };
  const boltAt = (x, y, z) => frameY([x, y, z], F, [0, 1, 0]);

  // half space beyond p along d: trims a casting to a crisp machined face
  const beyond = (p, d) => L.box(-300, 0, -300, 300, 300, 300).transform(frameY(p, d, abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), trim = (g, p, d, k = 'machAl') => cut(g, fin(beyond(p, d), k));
  // exact turned hose end: shoulder, plain neck, rolled bead; origin at the open end, casting behind
  const hoseEnd = (p, d, R, len) => fin(latheY([[-len, R + 1.5], [1.4 - len, R + 1.5], [2.6 - len, R], [-8.6, R], [-7.4, R + 1.5], [-6.6, R + 1.9], [-5.4, R + 1.9], [-4.6, R + 1.5], [-3.4, R], [-1, R - .2], [0, R - 1]], 56).transform(frameY(p, d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), 'castAl');
  // plate whose chamfer is reduced until the mesh is sound
  const plateX = (cs, x0, x1, bs) => { cs = cs.simplify(.05); for (const b of bs) { try { const m = exX(cs, x0, x1, b), g = m.getMesh(), v = g.vertProperties, n = g.numProp, t = g.triVerts; let A = 0; for (let i = 0; i < t.length; i += 3) { const p = [0, 1, 2].map(k => t[i + k] * n); if (p.every(j => abs(v[j] - x0) < 1e-3)) A += abs((v[p[1] + 1] - v[p[0] + 1]) * (v[p[2] + 2] - v[p[0] + 2]) - (v[p[2] + 1] - v[p[0] + 1]) * (v[p[1] + 2] - v[p[0] + 2])) / 2; } if (A < cs.area() * 1.0005) return m; } catch { } } return exX(cs, x0, x1); };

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
  { const mid = exX(hub2(33.5).subtract(spare), -110.5, -109, .15), rim = ringX([[-110.5, 33], [-109, 33], [-109, 35], [-107.9, 37.2], [-107.9, 41], [-109.2, 41], [-109.2, 37.6], [-110.5, 35.4]], 60);
    const rub = ringX([[-110.6, 38.6], [-109.2, 38.2], [-109.2, 41], [-107.9, 41], [-107.9, 38.4], [-107.5, 38.6], [-107.3, 42], [-107.9, 43.2], [-109, 43.5], [-110.3, 43], [-110.8, 41.6]], 60);
    add('timing_belt_guide_plate', { geo: U(fin(U(mid, rim), 'zinc'), fin(rub, 'rubber')), mot: crank }); }
  add('timing_belt_outer_plate', { geo: fin(exX(hub2(32).subtract(spare), -112, -110.5, .2), 'zinc'), mot: crank });
  { const p = fin(exX(hub2(29).subtract(spare), -116.5, -115, .25), 'phosphate'); const rings = fin(U(A4.map(a => { const [y, z] = onR(21.85, a); return T(ringX([[-117, 5.2], [-117, 6], [-116.3, 6], [-116.3, 5.2]], 20), 0, y, z); })), 'zincYellow'); void rings; add('crank_pulley_plate', { geo: p, mot: crank }); }
  { const b = bolt({ d: 6, L: 22, af: 10, flange: 14, finish: 'zincYellow' }); add('crank_pulley_small_bolts', A4.map(a => { const [y, z] = onR(21.85, a); return { geo: b, at: boltAt(-116.5, y, z), mot: crank }; })); }
  // short-nose damper pulley: deep cup, slotted front rim with the ribbed track, rubber ring, V ring at the back
  { const N = 80, ribs = [], x0 = -157.2, p = 3.56; ribs.push([-160, 62.6], [-159.4, 65], [x0 - .8, 65]); for (let i = 0; i < 4; i++) { const x = x0 + i * p; ribs.push([x, 64.8], [x + 1.45, 61.9], [x + 2.1, 61.9], [x + p, 64.8]); } const xe = x0 + 4 * p; ribs.push([xe + .8, 65], [xe + 2.2, 65], [xe + 2.8, 64.4]);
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
  { const top = D.flangeY + .9, bot = 211.7, xr = -85.4, th = 2.5;
    const wall = E2([[-142.5, 400], [-142.5, 318], [-138.2, 301], [-128.4, 284], [-105.2, 238], [-105.2, 180], [105.2, 180], [105.2, 238], [128.4, 284], [138.2, 301], [142.5, 318], [142.5, 400]]), rnd = 7;
    const w2 = (z, y) => { const a = wall(z, y); return a; };
    const arch = (z, y) => { const dy = max(0, y - 252); return hypot(z, dy) - 40; };
    const A = S.D(5, (x, y, z) => w2(z, y), (x, y, z) => arch(z, y)), B = A; void rnd;
    // front surface: leans forward towards the cam cover; two terraced D bulges carry the cover's D shapes downwards
    const dd = (y, z, y0, r) => min(...[-76, 76].map(c => hypot(z - c, max(0, y0 - y) * .8) - r));
    const xf = (y, z) => { const c = ss(58, 30, abs(z)); return -114 - 23.5 * ((1 - c) * ss(250, 345, y) + c * ss(316, 347, y)) - 8 * ss(8, -8, dd(y, z, 304, 42)) - 7 * ss(6, -6, dd(y, z, 330, 33)); };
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
    const M = roundCs(poly([[-117, 168], [-111, 140], [-88, 101.5], [-36, 101.5], [-20, 140], [30, 186.5], [104.6, 186.5], [104.6, 211.1], [-104.6, 211.1], [-104.6, 205], [-117, 190]]), 2.5);
    const Lo = roundCs(poly([[-60, -28], [-46, -28], [-20, 20], [20, 20], [46, -28], [60, -28], [63, 30], [70, 50], [73, 94], [84, 132], [104.6, 166], [104.6, 185.7], [30, 185.7], [-20, 139], [-36, 100.7], [-88.5, 100.7], [-79, 78], [-76, 52], [-63, 30]]), 2.5);
    const pumpArch = circ(33.6, PZ, PY, 72), crankArch = u2(circ(45.2, 0, 0, 72), rect(-45.2, -40, 45.2, 0));
    const union = u2(M, Lo).offset(1, 'Miter').offset(-1, 'Miter').subtract(u2(pumpArch)); void union;
    const wallOf = cs => { const R = u2(M, Lo, rect(-104.6, 203, 104.6, 250)).offset(1.2, 'Miter').offset(-1.2, 'Miter'); return R.subtract(R.offset(-2.4, 'Round', 2, 24)).intersect(cs); };
    const mid2 = M.subtract(pumpArch), low2 = Lo.subtract(u2(pumpArch, crankArch));
    const rimAt = (c, a, b, w) => ring2(c + w, c, a, b);
    const mk = (cs, walls, rib, bosses, bolts, emb) => { const parts = [plateX(cs, ...px, [[1.6, .2], [1.1, .2], .6, [.4, .2]]), exX(walls, px[1] - .5, xr), plateX(rib.subtract(noRub), px[0] - 2.6, px[1], [.7, .4])]; for (const [y, z, r, seat] of bosses) parts.push(cylX(seat, -84.1, r, y, z), cylX(px[0], seat + 2.2, 11.4, y, z, 40)); let g = U(parts); g = cut(g, U(bolts.map(([y, z, , seat]) => U(cylX(-130, -70, 3.3, y, z, 16), cylX(-130, seat, 9.6, y, z, 36)))), ...(emb || [])); return fin(g, 'plastic'); };
    const mB = [[114, -70, 7.6, -96.8, 25]], lB = [[38, 66, 7.6, -97, 25], [57, -66, 7.6, -107, 35]] /* [y, z, post r, seat x, length]: middle 99796-0625B; lower 99796-0625B and 99794-0635, which one goes where is inferred */, noRub = ring2(69.5, 48, PZ, PY);
    const inM = mid2.offset(-.01), ribM = u2(rimAt(33.6, PZ, PY, 2.6), rect(-102, 206.4, 102, 208.6)).intersect(inM).subtract(u2(mB.map(([y, z]) => circ(11.4, z, y)))), ribL = u2(rimAt(33.6, PZ, PY, 2.6), rimAt(45.2, 0, 0, 2.4), rect(44, 183, 104, 185.2)).intersect(low2.offset(-.01));
    const ear = (list, cs) => roundCs(u2(cs, list.map(([y, z]) => h2(circ(11.6, z, y), circ(8, z * .82, y)))).subtract(pumpArch), 2).subtract(u2(pumpArch, crankArch));
    // raised ring round the pump arch and the two shallow dimples in front of the tensioner and idler bolts (B-38, covers 5 and 6);
    // ears for the shared corner bolts, tucked behind the upper cover's posts (inferred)
    const DX = [px[0] - 2.1, px[0] + .1, [1.4, 0]], ears2 = U([-1, 1].map(q => exX(u2(h2(circ(5.9, q * 95.3, 219), rect(...(q > 0 ? [88.6, 200, 100.4, 206] : [-100.4, 200, -88.6, 206]))), rect(...(q > 0 ? [95, 200, 103.4, 206] : [-103.4, 200, -95, 206]))).subtract(circ(3.3, q * 95.5, 219)), -89.3, -87.05, .3)));
    // stiffening swages pressed into the flat faces
    const sw = (a, b, c, d) => exX(L.slot(b, a, d, c, 2.2), px[0] - 1.2, px[0] + .1, .5);
    let mid = mk(ear(mB, mid2).subtract(Lo.offset(.4)), wallOf(mid2), ribM, mB, mB); mid = U(mid, fin(U(sw(190, -100, 160, -97), sw(199, 66, 199, 82), exX(ring2(54, 34, PZ, PY).intersect(mid2.offset(-3)), ...DX), ears2), 'plastic')); mid = cut(mid, fin(cylX(-120, px[0] + 1, 9, 168, -77.01, 36), 'plastic'));
    let low = mk(ear(lB, low2).subtract(M.offset(.4)), wallOf(low2), ribL, lB, lB); low = U(low, fin(U(sw(170, 92, 140, 80), sw(165, 80, 124, 69), sw(80, -22, 80, 22), exX(ring2(54, 34, PZ, PY).intersect(low2.offset(-3)), ...DX)), 'plastic')); low = cut(low, fin(cylX(-120, px[0] + 1, 9, 175, 74, 36), 'plastic'));
    // idler inspection dimple
    add('timing_cover_middle', mid); add('timing_cover_lower', low);
    for (const [y, z, , seat, l] of [...mB, ...lB]) boltsM6.push([seat, y, z, l]);
    const PANY = -14; const st = cs => { const R = u2(M, Lo, rect(-104.6, 203, 104.6, 250)).offset(1.2, 'Miter').offset(-1.25, 'Miter').subtract(u2(lB.map(([y, z]) => circ(8.2, z, y)))); return exX(R.subtract(R.offset(-2.3, 'Round', 2, 24)).intersect(cs.offset(.37, 'Miter')).subtract(rect(-80, -40, 80, PANY)), xr, -82.45); }; foam.push(st(mid2), st(low2)); }
  add('timing_cover_gaskets', foam.map(g => fin(g, 'rubber')));
  { const by = new Map(); add('timing_cover_bolts', boltsM6.map(([x, y, z, l]) => { if (!by.has(l)) by.set(l, bolt({ d: 6, L: l, af: 10, flange: 14, finish: 'zinc' })); return { geo: by.get(l), at: boltAt(x, y, z) }; })); }

  // ---------------- water pump ----------------
  const pumpBolts = [[200, -42], [200, 36], [120, -46], [112, 38]] /* 99794-0825, qty 4 */, PORT = { x: -70.6, y: 118, z: 82 };
  { const gx = -58.8, c = [PY, PZ];
    const at = (x, y, z) => [x, y, z];
    const POST = [[168, -77.01, -80], [175, 74, -83]]; // end lobes that carry the tensioner and idler bolts (catalogue 1500 and B-43 show the two lobes; sizes inferred)
    const body = S.U(7, ...POST.flatMap(([y, z, x]) => [S.cyl([x - 1.5, y, z], [gx + 4, y, z], 11.6, 1.2), S.cap([-68, y, z], [-68, PY + (y - PY) * .5, PZ + (z - PZ) * .5], 7)]), S.cyl(at(-82.5, ...c), at(gx + 4, ...c), 45, 4), S.cyl(at(-112, ...c), at(-70, ...c), 25, 2), S.cap(at(-86, ...c), at(-79, ...c), 28, 33), ...pumpBolts.map(([y, z]) => S.cyl([y > 190 ? -77 : -74, y, z], [gx + 4, y, z], 9.4, 1.5)), S.cyl([-81, 114, -70], [-60, 114, -70], 6.2, 1), S.cap([-70, 114, -70], [-68, 122, -44], 5.5), ...pumpBolts.map(([y, z]) => S.cap([-66, y, z], [-66, PY + (y - PY) * .6, PZ + (z - PZ) * .6], 6)),
      // inlet arm to the exhaust-side port, plus the rib and flange there
      S.path([[-69, 132, 24], [-70, 121, 52], [-70.6, 118, 76]], [15, 15.5, 16], 8), S.box(-82.3, 99, 74, -52, 137, 87, 3), S.cyl([-70.6, 90, 67], [-70.6, 90, 87], 8.4, 1), S.cyl([-70.6, 146, 67], [-70.6, 146, 87], 8.4, 1));
    const vol = S.cap([-68, 185, -20], [-68, 130, -38], 13), ribs = fin(U([0, 60, 120, 180, 240, 300].map(a => L.Manifold.hull([[-109.5, 22.3], [-79, 39.6]].map(([x, q]) => cylX(x, x + 2, 2.6, PY + q * cos(a * RAD), PZ + q * sin(a * RAD), 16))))), 'castAl'); /* too thin for the cast grid, so exact hulls */
    const f0 = S.U(4, body, vol), lim = (x, y, z) => max(f0(x, y, z), x - gx * 1 - (z > 76.2 ? 9 : 0), z - PORT.z);
    let g = trim(cast(f0, [-116, 78, -94, -40, 218, 92], 3, 'castAl', .16), [0, 118, PORT.z], [0, 0, 1]); // full-width rail along the top edge from lobe to lobe, a web plate below it and ribs across the web (read from the two drawings, thicknesses inferred)
    const oc = L.roundCs(u2(h2(circ(13.4, -77.01, 168, 40), circ(9.4, -42, 200, 32)), h2(circ(9.4, -42, 200, 32), circ(9.4, 36, 200, 32)), h2(circ(9.4, 36, 200, 32), circ(13.4, 74, 175, 40)), h2(circ(13.4, -77.01, 168, 40), circ(9.4, -42, 200, 32), circ(9.4, 36, 200, 32), circ(13.4, 74, 175, 40), circ(20, PZ, 140))), 2), chamber = circ(38, PZ, PY, 64);
    const rail = oc.subtract(oc.offset(-4.2, 'Round', 2, 24)).intersect(rect(-100, 158, 100, 210)), rb = u2([[-77, 168, -30, 150], [-60, 180, -34, 170], [-62, 158, -36, 146], [74, 175, 26, 152], [56, 185, 26, 172], [60, 163, 30, 146], [-22, 206, -16, 185], [16, 206, 10, 185]].map(a => L.slot(...a, 1.9))).intersect(oc).subtract(chamber);
    const armWeb = fin(U(exX(oc.subtract(chamber), -67, -62.6, .5), exX(rail, -79.4, gx, .7), exX(rb, -76.5, gx, .6)), 'castAl');
    const pe = fin(U([90, 146].map(y => cylZ(64, PORT.z, 9.6, -70.6, y, 36))), 'castAl');
    g = cut(U(g, armWeb, pe, fin(U(POST.map(([y, z, x]) => cylX(x - 1, -58.05, 13.4, y, z, 40)), cylX(-83.8, -70, 7.3, 114, -70, 28)), 'castAl'), ribs, fin(ringX([[-112.2, 14], [-112.2, 25], [-111.4, 25.7], [-98, 25.9], [-98, 14]], 72).translate([0, PY, PZ]), 'castAl')), fin(L.box(-120, 207.2, -100, 0, 300, 100), 'machAl'), fin(cylX(-90, -70, 3.05, 114, -70, 16), 'machAl'), fin(L.box(gx, 0, -200, 100, 300, 200), 'machAl'), fin(L.box(-120, 80, 34, -82.2, 150, 200).subtract(cylX(-130, -80, 47, PY, PZ, 64)), 'castAl')); void lim;
    const mach = [cylX(-73, -40, 39.5, PY, PZ, 80), cylX(-120, -60, 15.05, PY, PZ, 48), T(L.exZ(roundCs(rect(-79, 107, -55, 129), 5), 40, 100), 0, 0, 0)];
    // the port passage runs from the flange into the impeller chamber
    mach[2] = U(L.exZ(roundCs(rect(-78.6, 107, -62.6, 129), 5), 73, 100), L.Manifold.hull([L.exZ(roundCs(rect(-78.6, 107, -62.6, 129), 5), 73, 74), L.exZ(roundCs(rect(-77, 113, -63, 130), 5), 50, 51)]), L.Manifold.hull([L.exZ(roundCs(rect(-77, 113, -63, 130), 5), 50, 51), L.exZ(roundCs(rect(-75, 126, -63.5, 142), 5), 24, 25)]));
    g = cut(g, fin(U(mach), 'machAl'), fin(U(pumpBolts.map(([y, z]) => U(cylX(-80, -50, 4.15, y, z, 20), cylX(-100, y > 190 ? -75 : -72, 11.1, y, z, 28)))), 'machAl'), fin(U(POST.map(([y, z, x]) => U(cylX(-100, x, 15.5, y, z, 40), cylX(-100, -50, 5.05, y, z, 20)))), 'machAl'), fin(U(cylZ(60, 100, 4.05, -70.6, 90, 16), cylZ(60, 100, 4.05, -70.6, 146, 16)), 'machAl'), fin(cylX(-113.2, -105.4, 21.6, PY, PZ, 48).subtract(cylX(-115, -100, 15, PY, PZ, 48)), 'machAl'));
    // shaft with bearing and seal, three-lug hub, six-blade impeller
    const lug = u2(circ(13.5), [90, 210, 330].map(a => h2(circ(11), circ(6.6, 18 * cos(a * RAD), 18 * sin(a * RAD)))));
    const rot = [fin(latheX([[-119.5, 5.2], [-119, 5.9], [-116, 5.9], [-116, 7.9], [-57, 7.9], [-48, 6.4], [-47.4, 5.8]], 40), 'ground'), fin(cut(exX(roundCs(lug, 2), -116, -113.4, .5), U([90, 210, 330].map(a => cylX(-120, -100, 3.1, 18 * sin(a * RAD), 18 * cos(a * RAD), 14)), cylX(-120, -100, 7.9, 0, 0, 40))), 'machIron'), fin(ringX([[-112.6, 8.2], [-112.6, 14.8], [-92, 14.8], [-92, 8.2]], 48), 'steel')];
    const blade = k => { const pts = []; for (let j = 0; j <= 8; j++) { const r = 11 + 23.8 * j / 8, a = (k * 60 + 38 * (j / 8) ** 1.2) * RAD; pts.push([r * sin(a), r * cos(a)]); } return exX(u2(pts.slice(1).map((p, j) => h2(circ(1.25, ...pts[j], 10), circ(1.25, ...p, 10)))), -68, -50.8, .4); };
    rot.push(fin(U(ringX([[-50.8, 7.9], [-51.4, 35], [-50.8, 37.5], [-49.2, 37.5], [-48.4, 30], [-46.6, 14], [-46.6, 7.9]], 64), ringX([[-66, 7.9], [-66, 12.4], [-49, 12.4], [-49, 7.9]], 40), Array.from({ length: 6 }, (_, k) => blade(k))), 'castIron'));
    const pb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }); // pin for the fixed end of the tensioner spring. B-39 and B-75 show the spring ending just under the thermostat housing, not what it hooks on: pin INFERRED
    const pin = fin(latheX([[-93, 0], [-93, 3.2], [-92.4, 3.6], [-91.4, 3.6], [-91.2, 2.3], [-74, 2.3], [-74, 0]], 24).translate([0, 206, 26]), 'castAl'); const rg = U(rot); add('water_pump', [U(g, pin), ...pumpBolts.map(([y, z]) => ({ geo: pb, at: boltAt(y > 190 ? -75 : -72, y, z) })), { geo: rg, at: tr(0, PY, PZ), mot: pumpMot }]);
    const gk = roundCs(u2(circ(45, PZ, PY, 80), pumpBolts.map(([y, z]) => h2(circ(8.6, z, y), circ(8, PZ + (z - PZ) * .7, PY + (y - PY) * .7)))), 3).subtract(u2(circ(39.8, PZ, PY, 80), pumpBolts.map(([y, z]) => circ(4.3, z, y)))); add('water_pump_gasket', fin(exX(gk.subtract(rect(-100, 207.2, 100, 300)), gx, -58), 'gasket'));
    // pressed pulley: flat centre on the hub, cone, one rolled V groove
    const t = 2.2, V = -122, A = 18; const pul = ringX([[-116, 5.95], [-116, 27], [-117.4, 32], [-120.2, 40], [-120.2, 52], [V + 3.4, 57], [V + 2.9, 58.2], [V + 5.6, 66.4], [V + 7.2, 67.5], [V + 7.2, 65.6], [V + 6.9, 64.6], [V + 4.6, 57.4], [V + 3.6, 55.2], [-117.9, 52], [-117.9, 40.4], [-115.6, 32], [-113.8, 27]].map(p => p), 80); void pul; void t; void A;
    const sheet = ringX([[-118.2, 5.95], [-118.2, 27.4], [-120.4, 31.4], [-124.4, 36], [-126.4, 41], [-126.4, 52.4], [-125.2, 56.6], [V - 2.6, 58], [V - 5.2, 66.6], [V - 6, 67.5], [V - 7.6, 67.1], [V - 7.9, 66], [V - 5.1, 56.8], [V - 3.6, 55.2], [V + 3.2, 55.2], [V + 5, 56.8], [V + 7.8, 66], [V + 7.4, 67.1], [V + 5.9, 67.5], [V + 5.1, 66.6], [V + 2.6, 58.2], [V - 2.6, 58.2], [V - 2.7, 57.4], [-123.6, 55.2], [-124.2, 52], [-124.2, 41.6], [-122.6, 37.2], [-118.8, 32.8], [-116, 28.4], [-116, 5.95]], 68);
    // the closed groove is one lathe profile; the web joins it at the front wall
    const groove = ringX([[V - 7.9, 66], [V - 7.5, 67.2], [V - 6, 67.5], [V - 5, 66.6], [V - 2.5, 58.4], [V + 2.5, 58.4], [V + 5, 66.6], [V + 6, 67.5], [V + 7.5, 67.2], [V + 7.9, 66], [V + 5.2, 57], [V + 3.8, 55.8], [V - 3.8, 55.8], [V - 5.2, 57]], 68), web = ringX([[-118.2, 5.95], [-118.2, 27.4], [-120.4, 31.4], [-124.4, 36], [-126.6, 41], [-126.6, 51.6], [-125.8, 56.4], [-123.4, 56.4], [-124.2, 51.2], [-124.2, 41.6], [-122.6, 37.2], [-118.8, 32.8], [-116, 28.4], [-116, 5.95]], 68); void sheet;
    let pg = fin(U(groove, web), 'blackPaint'); pg = cut(pg, fin(U([90, 210, 330].map(a => cylX(-130, -110, 3.3, 18 * sin(a * RAD), 18 * cos(a * RAD), 16))), 'phosphate'));
    add('water_pump_pulley', { geo: pg, at: tr(0, PY, PZ), mot: pumpMot });
    const hb = bolt({ d: 6, L: 12, af: 10, flange: 14, /* 99794-0612 */ finish: 'zinc' }); add('water_pump_pulley_bolts', [90, 210, 330].map(a => ({ geo: hb, at: mul(tr(0, PY, PZ), boltAt(-118.2, 18 * sin(a * RAD), 18 * cos(a * RAD))), mot: pumpMot }))); }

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
    const caseF = S.U(6, flange(-6, 4), S.cap(P(-5), P(-17), 26.6, 16.5), S.cap(P(-14), [-124, 259, 0], 17, 16.5), S.cap([-126, 259, 0], [-102, HY, 0], 16.5, 16), S.cap([-102, HY, 0], [FX - 4, HY, 0], 16, 16) /* 16.4 at the most where it passes the seal plate's strip */, S.cyl([FS + 1, HY, 0], [FX + 5, HY, 0], 21.4, 1.2), ...cb.map(z => S.cyl([FS + 1, HY, z], [FX + 5, HY, z], 7.4, 1.2)), S.cap([-162, 238, 0], [-160, 230, 0], 14, 12), ...[[nA, 9.6], [nB, 8.2]].map(([n, q]) => S.cap(n.q(-n.l), n.q(-20.5 - q), q + 1, q)));
    let cs = cast(caseF, [-224, 204, -48, FX + 9, 294, 50], 2.8, 'castAl', .17);
    cs = U(plate(trim(cut(cs, fin(put(L.exY(rect(-90, -90, 35, 90), 0, 60), 0), 'machAl')), [FX - .05, HY, 0], [1, 0, 0]), -6, 0, [.6, 0]), fin(U(lb2.map(([v, w]) => put(cylY(-14, -3, 8.4, v, w, 32), 0))), 'castAl'));
    cs = U(cut(cs, fin(exX(rect(-60, 200, 60, 300).subtract(mo), FS, FX + 12), 'castAl')), fin(exX(mo, FS, FX - .05, [.6, 0]), 'castAl'));
    const stubOf = (R, b, t) => latheY([[-t, R], [-7.6, R], [-7, R + .9], [-5.8, R + .9], [-3, R], [-1, R], [0, R - .6]], 32).subtract(cylY(-t - 1, 5, b, 0, 0, 24));
    const stub = fin(stubOf(7.05, 5.4, 26).transform(nA.at), 'castAl'), spig = fin(stubOf(5.6, 4.2, 26).transform(nB.at), 'steel');
    const wellR = put(L.latheY([[-25, 9], [-23, 11.5], [-19, 13.4], [-6, 22], [-4, 22.6], [5, 22.6]], 56), 0), rec = put(cylY(-2.6, 5, 26.2), 0);
    cs = cut(cs, fin(U(wellR, rec, L.sweep([[-168, 245, 0], [-150, 250.7, 0], [-128, 256.8, 0], [-102, HY, 0], [FX + 2, HY, 0]], 13, { n: 28 }), L.latheX([[FX - 5, 13], [FX + .5, 16.4], [FX + 2, 16.6]], 40).translate([0, HY, 0]), lb2.map(([v, w]) => put(cylY(-16, 5, 4.05, v, w, 16), 0)), cb.map(z => U(cylX(-100, FX + 11, 4.3, HY, z, 20), cylX(-86, FS, 11.1, HY, z, 28))), ringX([[FX - 2.2, 17.8], [FX - 2.2, 21.4], [FX + 1, 21.4], [FX + 1, 17.8]], 56).translate([0, HY, 0])), 'machAl'));
    const mb = bolt({ d: 8, L: 25, af: 12, flange: 17.5, finish: 'zinc' }) /* 99794-0825, case and lid */; cs = cut(cs, fin(cylY(-nA.l - 14, 5, 5.4, 0, 0, 24).transform(nA.at), 'machAl'), fin(U(cylY(-nB.l - 14, 5, 4.2, 0, 0, 24), cylY(-25.9, 5, 5.6, 0, 0, 24)).transform(nB.at), 'machAl'));
    // bypass hose B61P-15-261A (15-104) with two clamps JF02-15-538. B-83 fig. 254 joins the case to the L-shaped pipe on the front of
    // the water inlet: across the front of the engine, then straight down on the exhaust side. Exact curve and diameters inferred
    { const u = nB.D, E = [-118, 130, 118], w = [0, -1, 0], R = 8.9, a = nB.q, b = q => E.map((v, i) => v + w[i] * q);
      const hose = fin(L.tube(L.bend([a(-15), a(16), [-138, 194, 92], [-118, 197, 118], b(14)], 24, 8), R, 5.68, { n: 20 }).subtract(cylY(-15.2, 1, 6.6, 0, 0, 24).transform(nB.at)), 'rubber');
      const clip = fin(U(ringY([[-4, R + .02], [-4, R + .9], [4, R + .9], [4, R + .02]], 32), L.box(R + .3, -4, -3, R + 7, 4, -1.8), L.box(R + .3, -4, 1.8, R + 7, 4, 3)), 'zinc');
      if (parts.parts.some(p => p.id === 'water_bypass_hose')) add('water_bypass_hose', [hose, { geo: clip, at: frameY(a(-10.5), u, [1, 0, 0]) }, { geo: clip, at: frameY(b(9), w, [0, 0, 1]) }]); }
    add('thermostat_case', [U(cs, spig, stub), ...cb.map(z => ({ geo: mb, at: boltAt(FS, HY, z) }))]);
    add('thermostat_housing_oring', fin(L.toX(L.Manifold.revolve(circ(1.08, 19.6, 0, 12), 64)).translate([FX - 1.1, HY, 0]), 'rubber'));
    // lid with the hose neck towards the car's right, and the switch boss on top
    const N0 = P(17, -9, -4), N1 = [N0[0] - 3, N0[1], -20], N2 = [N0[0] - 5, N0[1], -39.5], sw = P(20, 0, 0);
    const swTop = [sw[0], sw[1] + 12, sw[2]]; const lidF = S.U(6, flange(-4, 6.2) /* stops under the exact plate's top face, so the two never lie in one plane; the dome tapers in small steps because one cone ends in a crease */, S.path([P(3), P(5.5), P(8), P(11), P(16)], [26.8, 24.2, 22.4, 21, 20], 5), S.path([N0, N1, N2.map((v, i) => v + (v - N1[i]) * .15)], [17.5, 16.6, 16.4], .6), S.cyl([sw[0], sw[1] - 12, sw[2]], [swTop[0], swTop[1] + 3, swTop[2]], 11.5, 1.2));
    const nd = L.nrm(N2.map((v, i) => v - N1[i])), Ncut = N2.map((v, i) => v - nd[i] * 14);
    let lid = trim(trim(trim(cast(lidF, [-236, 224, -66, -132, 306, 48], 2.3, 'castAl', .12), P(1), d.map(v => -v)), Ncut, nd), swTop, [0, 1, 0]);
    lid = U(plate(lid, 1, 8, [0, .6], fin(L.sweep([[N0[0], N0[1], -12], N1, N2], 17.8, { n: 32 }), 'castAl')), hoseEnd(N2, nd, 16.4, 15), fin(U(lb2.map(([v, w]) => put(cylY(3, 12, 9.6, v, w, 32), 0))), 'castAl'));
    const bore = U(L.sweep(L.bend([P(6, 0, 0), N0, N1, [N2[0] + nd[0] * 4, N2[1] + nd[1] * 4, N2[2] + nd[2] * 4]], 7), 14, { n: 28 }), put(L.latheY([[-3, 23], [6, 23], [15, 16]], 48), 0));
    lid = cut(lid, fin(bore, 'machAl'), fin(U(lb2.map(([v, w]) => U(put(cylY(-5, 40, 4.3, v, w, 16), 0), put(cylY(12, 60, 11.1, v, w, 24), 0))), cylY(sw[1] - 16, swTop[1] + 4, 6.6, sw[0], sw[2], 24)), 'machAl'));
    const lb = mb; add('thermostat_housing', [lid, ...lb2.map(([v, w]) => ({ geo: lb, at: frameY(P(12, v, w), d, e) }))]);
    const g2 = roundCs(u2(circ(29.3), lb2.map(([v, w]) => h2(circ(15, v * .6, w * .6), circ(9.4, v, w)))), 3).subtract(u2(circ(23.5), lb2.map(([v, w]) => circ(4.4, v, w))));
    add('thermostat_gasket', U(put(fin(L.exY(g2, 0, .2), 'greenPrint'), 0), put(fin(L.exY(g2, .2, 1), 'gasket'), 0)));
    // two-stage wax thermostat, built along +Y with the flange underside at y = 0
    { const N = 56, fl = fin(cut(latheY([[0, 25.6], [.3, 26], [1.4, 26], [1.7, 25.6]], N), cylY(-1, 3, 15.6, 0, 0, N), cylY(-2, 3, 1.7, 0, 20.2, 16)), 'brass'), dome = fin(ringY([[1.6, 15.4], [1.6, 17.8], [4.6, 15.6], [4.6, 13.8], [2.2, 15.3]], N), 'brass');
      const arm = (y0, y1, r0, r1, w) => U([0, 180].map(a => L.Manifold.hull([L.box(r0 - 1, y0, -w, r0 + .4, y0 + 1, w), L.box(r1 - 1, y1 - 1, -w, r1 + .4, y1, w)]).rotate([0, a, 0])));
      const top = U(arm(1.2, 13, 18.4, 7, 3.4), latheY([[11.6, 7.4], [12.2, 7.8], [13.6, 7.8], [14, 7.2]], 32)), bot = U(arm(-14.6, .4, 9, 19.4, 3.6), latheY([[-15.6, 9.8], [-14.4, 9.8]], 32));
      const valve = fin(latheY([[-1.2, 14], [-.6, 14.7], [.6, 14.8], [1.4, 14.4], [2.6, 7], [3, 5]], N), 'brass'), wax = fin(latheY([[-20, 5], [-19.4, 5.8], [-1.3, 5.8], [-1.3, 7], [-1, 7]], 32), 'copper'), pin = fin(cylY(2.8, 12.4, 2.1, 0, 0, 16), 'ground');
      const spr = fin(L.coil(12.4, 15.6, 1.3, 4).translate([0, -14.1, 0]), 'steel');
      const jig = fin(U(latheY([[-2, 1.6], [2.4, 1.6]], 14), latheY([[1.8, 2.3], [3.2, 2.3], [3.8, 1.4]], 14), latheY([[-3, 2.4], [-2, 2.4]], 14)).translate([0, 0, 20.2]), 'brass');
      const g = U(fl, dome, fin(U(top, bot), 'zinc'), valve, wax, pin); add('thermostat', [U(g, spr), jig].map(m => ({ geo: m, at: fr(-1.8) }))); }
    // fan switch standing in the lid
    { const h = fin(U(L.toY(L.prism(L.hexCs(19), 6, .6)).translate([0, 1.4, 0]), latheY([[-14, 5.4], [-13, 6.5], [0, 6.5]], 24), latheY([[0, 10.6], [1.4, 10.6]], 32)), 'brass'), plug = fin(U(latheY([[7.4, 8.2], [10, 8.2], [10.6, 7.6]], 32), L.exY(roundCs(rect(-6.5, -4.6, 6.5, 4.6), 1.6), 10, 19, .5), L.box(-2.5, 12, 4, 2.5, 16, 6.2)), 'plastic'); const pocket = fin(L.exY(roundCs(rect(-5.3, -3.4, 5.3, 3.4), 1), 13, 21), 'plastic');
      const pins = fin(U(L.box(-3, 11, -.4, -1.6, 18, .4), L.box(1.6, 11, -.4, 3, 18, .4)), 'copper'); add('water_thermoswitch', { geo: U(h, cut(plug, pocket), pins), at: tr(...swTop) }); } }
}
