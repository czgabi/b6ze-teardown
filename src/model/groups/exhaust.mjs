// Exhaust side and ignition: tubular manifold, heat shield, oxygen sensor, coils, leads and the cam angle sensor.
import { sculpt } from './cover.mjs'; // edge-collapse simplifier: fewer triangles, cleaner rims
export default function ({ D, L, add, parts }) {
  const { fin, U, cut, T, S, circ, rect, u2, h2, roundCs, slot, hexCs, exX, exY, exZ, latheX, latheY, cylX, cylY, cylZ, box, bolt, nut, stud, sweep, spline, frameY, nrm, crs, place, RAD, Manifold, Mesh } = L;
  const { hypot, min, max, abs, sin, cos, PI, sign, pow, round } = Math; const CX = D.cylX, PY = 235.6;
  const st = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, add3 = (p, ...v) => p.map((q, i) => q + v.reduce((s, [d, k]) => s + d[i] * k, 0));
  const FB = [[-28.75, 260.2], [85.25, 266.6], [171.25, 266.6], [285.25, 260.2], [128.25, 229], [-28.75, 214], [44.25, 214], [212.25, 214], [285.25, 214]]; // studs

  // Skin over a path whose section changes from port shape to round: sec(t) = [half width, half height, squareness]
  function rings(path, sec, n, nx) { const M = path.length, out = []; for (let i = 0; i < M; i++) { const t = nrm(path[min(M - 1, i + 1)].map((v, j) => v - path[max(0, i - 1)][j])); const d = nx[0] * t[0] + nx[1] * t[1] + nx[2] * t[2]; nx = nrm(nx.map((v, j) => v - t[j] * d)); const ny = crs(t, nx), [a, b, e] = sec(i / (M - 1));
      const r = []; for (let k = 0; k < n; k++) { const q = 2 * PI * k / n, c = cos(q), s = sin(q); const u = a * sign(c) * pow(abs(c), 2 / e), v = b * sign(s) * pow(abs(s), 2 / e); r.push(path[i].map((p, j) => p + nx[j] * u + ny[j] * v)); } out.push(r); } return out; }
  function loft(path, sec, n = 32, nx = [1, 0, 0]) { const R = rings(path, sec, n, nx), V = R.flat(2), F = [], M = R.length; for (let i = 0; i < M - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; F.push(a, b, b + n, a, b + n, a + n); } for (let k = 1; k < n - 1; k++) { F.push(0, k + 1, k); const e = (M - 1) * n; F.push(e, e + k, e + k + 1); }
    const m = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); if (m.volume() < 0) throw new Error('loft inside out'); return m; }
  // weld bead along a closed ring, slightly rippled
  const bead = (ring, r = 2.4, m = 3) => { const P = [], n = ring.length; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) P.push(ring[i].map((v, j) => v + (ring[(i + 1) % n][j] - v) * k / m)); return sweep(P, t => r + .38 * sin(t * PI * 2 * round(P.length / 4)), { n: 7, closed: true }); };
  const loop = (n, f) => Array.from({ length: n }, (_, k) => f(cos(2 * PI * k / n), sin(2 * PI * k / n)));

  const M8x20 = bolt({ d: 8, L: 20, af: 12, flange: 17.5, finish: 'zinc' });
  // ---------------- manifold ----------------
  // Depths follow photo eng3 (a complete 1.6 seen from above): the shield hugs the runners, so the bundle stays within z 197 and the collector leans outward on its way down to clear the end plate.
  const O = [269, 28, 186], A = nrm([-.71, .704, -.30]), Uv = nrm([.704, .71, 0]), Wv = nrm(crs(A, Uv)).map((v, i, w) => w[2] > 0 ? v : -v); // collector frame: A up the pipe, Uv rearward, Wv outward
  const cP = (s, u = 0, w = 0) => add3(O, [A, s], [Uv, u], [Wv, w]); const RO = 20.5, RI = 18.3, CT = 96, K = 18.6;
  const ends = [[-K, K], [-K, -K], [K, -K], [K, K]], OV = [[.05, .2], [.52, .86], [.52, .86], [.05, .2]] /* where each tube turns from the port's oval to round: the two inner ones stay oval while they pass behind the outer ones */, run = [
    [[1.5, 235, 124], [10, 234, 135], [27, 234.4, 139.6], [44, 234.8, 144.2], [59, 229.3, 148.6], [75, 219, 156], [91, 205.5, 162.5], [110, 189, 169], [132, 160, 173], [152, 130, 172.5]],
    [[85.7, 233.5, 117], [87, 226, 122], [91, 213, 124], [99, 196, 128], [111, 177, 134], [130, 150, 135], [153, 120, 134]],
    [[171.3, 233.5, 117], [171, 226, 122], [171, 213, 125], [173, 196, 131], [178, 172, 136], [188, 145, 137]],
    [[255, 235, 124], [246.5, 236, 135], [229, 237, 140.8], [213, 235.3, 144], [199.5, 222, 152], [192, 202, 161.5], [190, 175, 170], [192.5, 150, 172]]];
  const paths = run.map((r, i) => spline([[CX[i], PY, 101], [CX[i], PY, 114], ...r, cP(CT + 22, ...ends[i]), cP(CT + 2, ...ends[i]), cP(CT - 8, ...ends[i])], 4).filter((p, k, a) => !k || hypot(...p.map((v, j) => v - a[k - 1][j])) > .5));
  const sec = (r0, t0, ov) => t => { const k = st(...ov, t), r = r0 - 1.7 * st(.62, .86, t), flat = 1.4 * (st(.1, .2, t) - st(...ov, t)) * (ov[0] > .3); return [(22 + t0) * (1 - k) + r * k, (11 + t0 - flat) * (1 - k) + r * k, 3.4 * (1 - k) + 2 * k]; };
  const outs = paths.map((p, i) => loft(p, sec(RO, 2.4, OV[i]), 30)), ins = paths.map((p, i) => loft([[p[0][0], p[0][1], 96], ...p, add3(p[p.length - 1], [A, -6])], sec(RI, 0, OV[i]), 22));
  const colPath = [0, 8, 18, 34, 50, 66, 82, CT].map(s => cP(s)), colIn = [-6, 8, 18, 34, 50, 66, 82, CT - 4].map(s => cP(s));
  const cs = g => t => { const k = st(.1, .8, t); return [(32 + 6.5 * k) - g, (32 + 6.5 * k) - g, 2 + 2.2 * k]; };
  const col = loft(colPath, cs(0), 44, Uv), colI = loft(colIn, cs(2.4), 40, Uv);
  // B-83 figure 256: one straight bottom edge with square corners, lobes along the top edge only. The two end lobes carry a spare hole beside the stud.
  const mir = p => p.map(([x, y]) => [256.5 - x, y]), hullP = p => L.CrossSection.hull(p), spare = [[0, 266.6], [256.5, 266.6]];
  const end = [[-40, 236], [-40, 263], [-32, 277.5], [10, 277.5], [29, 246], [29, 236]], mid = [[52, 242], [77, 277.5], [93.5, 277.5], [123, 242]], port = CX.map(x => h2(circ(10, x - 22, 246), circ(10, x + 22, 246), circ(10, x - 22, 226), circ(10, x + 22, 226)));
  const plate = roundCs(u2(rect(-40, 203.5, 296.5, 244), hullP(end), hullP(mir(end)), hullP(mid), hullP(mir(mid)), ...port), 2.5).simplify(.04);
  const gasketCs = roundCs(u2(rect(-26, 223, 283, 249), ...FB.map(([x, y]) => circ(10.2, x, y)), ...spare.map(([x, y]) => h2(circ(9.5, x, y), circ(10, x, 240))), ...FB.filter(b => b[1] > 262).map(([x, y]) => h2(circ(10.4, x, y), circ(10, x - 16, 246), circ(10, x + 16, 246))), ...port), 4).offset(-1, 'Round', 2, 24).simplify(.05); // the gaskets keep an ear round each stud
  const fl = exZ(plate, 100, 110, .8);
  // outlet flange: three studs, one high at the rear and two low at the front (local x points rearward and up, local z up the pipe)
  const V2 = crs(A, Uv), oF = [...Uv, 0, ...V2, 0, ...A, 0, ...O, 1], OS = [[53, 0], [-41, 36], [-41, -36]];
  const ofl = L.prism(roundCs(h2(circ(41), ...OS.map(([x, y]) => circ(14.5, x, y))), 2).simplify(.03), 12, 1).translate([0, 0, -4]).transform(oF);
  const beads = U(...CX.map(x => bead(loop(30, (c, s) => [x + 24.2 * sign(c) * pow(abs(c), 2 / 3.4), PY + 13.2 * sign(s) * pow(abs(s), 2 / 3.4), 110.4]), 2.3, 2)),
    ...ends.map(([u, w]) => bead(loop(28, (c, s) => cP(CT + .5, u + 19.6 * c, w + 19.6 * s)), 2.2, 2)),
    bead(rings(colPath, cs(0), 36, Uv)[7].map(p => add3(p, [A, -.6])), 1.7, 2), bead(loop(32, (c, s) => cP(8.6, 32.4 * c, 32.4 * s)), 2.4, 2));
  // oxygen sensor boss on the rear of the collector
  const sD = nrm(add3([0, 0, 0], [Uv, 1], [A, -.25], [Wv, .1])), sP = cP(43, 36.8, 2);
  const boss = place(latheY([[-6, 13], [6, 13], [7, 12]], 32), sP, sD);

  // ---------------- heat shield: a pressed sheet drawn over the tubes ----------------
  // Outline from B-83 figure 257: a band across all four ports, then a tongue leaning rearward down to just above the outlet flange.
  // Depth from photo eng3: it starts at the head just under the cam cover lip and slopes out like a roof; both ends of the band curl back to the head.
  const prof = [[318, 111], [312, 115], [293, 130], [270, 145], [243, 165], [215, 184], [185, 200], [150, 206], [118, 207], [92, 210], [64, 217], [40, 224], [0, 232]];
  const side = [[-52, 264], [-54, 242], [-49, 227], [-30, 219], [2, 214], [44, 211], [72, 197], [90, 166], [111, 140], [146, 78], [169, 44], [194, 24], [209, 16]], rear = [[274, 73], [260, 94], [242, 126], [233, 164], [240, 198], [257, 216], [278, 222], [290, 232], [293, 250], [293, 266]];
  const cl = (a, n) => spline(a.map(p => [...p, 0]), n).map(p => [p[0], p[1]]); const eF = cl(side, 6), eR = cl(rear, 6); const outl = [...eF, [222, 20], [236, 34.5], [250, 48.5], [262, 61], ...eR, [292, 288], [289, 299], [283, 307], [274, 311], [212, 312], [204, 310], [198, 306], [170, 306], [164, 310], [156, 312], [86, 312], [78, 310], [72, 306], [34, 306], [28, 310], [20, 312], [-8, 312], [-15, 310], [-22, 304], [-38, 302], [-46, 297], [-50, 289], [-52, 277]] /* the top edge dips under the cover bolt bosses and the lifting eye */;
  const segD = (E, x, y) => { let d = 1e9; for (let i = 0; i < E.length - 1; i++) { const [ax, ay] = E[i], [bx, by] = E[i + 1], ux = bx - ax, uy = by - ay, k = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); d = min(d, hypot(x - ax - ux * k, y - ay - uy * k)); } return d; };
  const slope = prof.map((_, k) => { const a = prof[max(0, k - 1)], b = prof[min(prof.length - 1, k + 1)]; return k === prof.length - 1 ? 0 : (b[1] - a[1]) / (b[0] - a[0]); });
  const hBase = y => { let i = 0; while (i < prof.length - 2 && y < prof[i + 1][0]) i++; const [y0, z0] = prof[i], [y1, z1] = prof[i + 1], w = y1 - y0, t = max(0, min(1, (y - y0) / w)); return z0 * (1 + 2 * t) * (1 - t) ** 2 + slope[i] * w * t * (1 - t) ** 2 + z1 * t * t * (3 - 2 * t) + slope[i + 1] * w * t * t * (t - 1); };
  const sheetRaw = (x, y) => { const f = 1 - st(0, 20, segD(eF, x, y)), r = 1 - st(0, 18, segD(eR, x, y)), low = 1 - st(236, 276, y), end = st(-54, 8, x) * (1 - st(262, 303, x) * st(170, 205, y)), z = hBase(y); return 116 + (z - 116) * end - (11 * f * f + 9 * r * r) * low * end; };
  const SB = [[8, 246, 164, 49], [143, 148, 206, 34], [240, 237, 167, 46], [222, 64, 217, 30]]; // x, y, seat height, length of the clip's legs
  const sheet = (x, y) => { let z = sheetRaw(x, y); for (const b of SB) z += (b[2] - z) * (1 - st(15.5, 40, hypot(x - b[0], y - b[1]))); return z; };
  // even grid over a rectangle, two skins at o0 and o1 above the drawn surface, trimmed by an outline
  const drape = (cs, o0, o1, step) => { const b = cs.bounds(), x0 = b.min[0] - 1, y0 = b.min[1] - 1, nx = Math.ceil((b.max[0] + 1 - x0) / step), ny = Math.ceil((b.max[1] + 1 - y0) / step), V = [], F = [], N = (nx + 1) * (ny + 1);
    for (const o of [o0, o1]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * step, y = y0 + j * step; V.push(x, y, sheet(x, y) + o); }
    const q = (a, b, c, d) => F.push(a, b, c, a, c, d); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; q(N + a, N + a + 1, N + c + 1, N + c); q(a, c, c + 1, a + 1); }
    for (let i = 0; i < nx; i++) { const t = ny * (nx + 1); q(i, i + 1, N + i + 1, N + i); q(t + i + 1, t + i, N + t + i, N + t + i + 1); } for (let j = 0; j < ny; j++) { const a = j * (nx + 1), c = a + nx + 1; q(c, a, N + a, N + c); q(a + nx, c + nx, N + c + nx, N + a + nx); }
    const m = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); if (m.volume() < 0) throw new Error('drape inside out'); return m.intersect(exZ(cs, 60, 320)).simplify(.07); };
  { let cs2 = new L.CrossSection([outl]); if (cs2.area() < 1) cs2 = new L.CrossSection([outl.slice().reverse()]); cs2 = cs2.subtract(u2(SB.map(([x, y]) => circ(3.6, x, y, 20))));
    const shell = drape(cs2, 0, 1.2, 2.8), edge = []; for (let i = 0; i < outl.length; i++) { const a = outl[i], b = outl[(i + 1) % outl.length], n = max(1, round(hypot(a[0] - b[0], a[1] - b[1]) / 9)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; edge.push([x, y, sheet(x, y) + .6]); } }
    const rim = sweep(edge, 2.3, { n: 8, closed: true });
    // warning mark: a hand in a slanted frame
    const bar = (x0, y0, x1, y1, w = 1.1) => h2(circ(w, x0, y0, 12), circ(w, x1, y1, 12)), hand = u2(h2(circ(4, -5, -11), circ(4, 6, -11), circ(3, -8, 0), circ(3, 8, 0)), slot(-8.6, 0, -10.5, 12, 2.1), slot(-3.2, 0, -3.8, 16.5, 2.2), slot(2.4, 0, 2.8, 16.5, 2.2), slot(7.8, 0, 9.4, 13, 2.1), slot(8, -8, 15.5, 1, 2.3)).translate(-1, 9).scale([1, .86]);
    const strike = [[-16, -7, 16, 21], [-16, 21, 16, -7]], hot = u2(bar(-15, -23, -15, -14), bar(-8, -23, -8, -14), bar(-15, -18.5, -8, -18.5), circ(5.6, 0, -18.5).subtract(circ(3.4, 0, -18.5)), bar(8, -14, 16, -14), bar(12, -23, 12, -14));
    const mark = u2(roundCs(rect(-27, -31, 27, 31), 5).subtract(roundCs(rect(-24, -28, 24, 28), 3)), hand.subtract(u2(...strike.map(q => bar(...q, 2.6)))), ...strike.map(q => bar(...q, 1.2)), hot).transform([1, 0, 0, -.25, 1, 0, 138, 219, 1]).simplify(.03);
    const em = drape(mark, .9, 3.4, 3.6), sb = bolt({ d: 6, L: 8, af: 10, flange: 14, finish: 'zinc' }); // M6x8, 90796-0608
    add('exhaust_manifold_heat_shield', [fin(U(shell, rim, em), 'aluminised'), ...SB.map(([x, y, z]) => ({ geo: sb, at: frameY([x, y, z + 1.2], [0, 0, 1]) }))]); }

  { // spring clips welded to the tubes carry the shield
    const clips = SB.map(([x, y, z, h]) => [x, y, z - .55, h]).map(([x, y, z, h]) => U(cut(U(box(x - 13, y - 9, z - 2, x + 13, y + 9, z), ...[-1, 1].map(s => box(x + s * 12 - 1, y - 9, z - h, x + s * 12 + 1, y + 9, z))), cylZ(z - 10, z + 5, 3.4, x, y)), T(nut({ d: 6, af: 10, finish: 'exhaust' }).transform(L.rotX(90 * RAD)), x, y, z - 7)));
    let m = fin(U(...outs, col, ofl, fl, beads, boss, ...clips), 'exhaust');
    const bores = fin(U(...ins, colI, place(cylY(-20, 2, 9.05), sP, sD)), 'exhaust');
    const mach = fin(U(...FB.map(([x, y]) => cylZ(90, 111, 5.6, x, y)), ...spare.map(([x, y]) => cylZ(90, 111, 4.6, x, y)), box(-60, 190, 90, 320, 290, 100), ...CX.map(x => T(exZ(slot(-11, PY, 11, PY, 11), 98, 112.5), x)), place(cylY(-20, 30, 9.05), sP, sD), ...OS.map(([x, y]) => cylZ(-20, 8.5, 5.02, x, y).transform(oF)), box(-80, -80, -30, 80, 80, -4).transform(oF)), 'machIron');
    m = cut(m, bores, mach); { const c = m.decompose().filter(p => p.volume() > 5); m = c.length > 1 ? U(...c) : c[0]; } const os = stud(10, 44, 'steel'), at = ([x, y]) => frameY([0, 1, 2].map(i => oF[i] * x + oF[4 + i] * y + oF[8 + i] * 8 + oF[12 + i]), A.map(v => -v));
    add('exhaust_manifold', [m, ...OS.map(p => ({ geo: os, at: at(p) }))]);
    // two gaskets, one on the other: 13-460A lies against the head and 13-462 against the manifold (catalogue 1310). No figure shows a difference in outline, so both share one.
    const gk = fin(cut(exZ(gasketCs, 0, 1), ...CX.map(x => T(exZ(slot(-11, PY, 11, PY, 11.6), -2, 3), x)), ...FB.map(([x, y]) => cylZ(-2, 3, 5.4, x, y)), ...spare.map(([x, y]) => cylZ(-2, 3, 4.4, x, y))), 'mls'), second = parts.parts.some(p => p.id === 'exhaust_manifold_gasket_second');
    add('exhaust_manifold_gasket', (second ? [98] : [98, 99]).map(z => ({ geo: gk, at: L.tr(0, 0, z) }))); if (second) add('exhaust_manifold_gasket_second', [{ geo: gk, at: L.tr(0, 0, 99) }]);
    const sd = stud(10, 40, 'steel'), nt = nut({ d: 10, af: 14, finish: 'phosphate' }); // studs B660-10-104A, length INFERRED: the nuts at x 44 and 212 sit behind tubes 1 and 4 and have to clear their studs before they can drop out; nuts B6S7-13-465, M10x1.25 with a 14 mm hexagon
    add('exhaust_manifold_studs', FB.map(([x, y]) => ({ geo: sd, at: frameY([x, y, 80], [0, 0, 1]) }))); add('exhaust_manifold_nuts', FB.map(([x, y]) => ({ geo: nt, at: frameY([x, y, 110], [0, 0, 1], [0, 1, 0]), ...(x === 44.25 || x === 212.25 ? { mot: { t: 'spin', y: 0, z: 0, k: 0, end: 'rear' } } : {}) }))); }

  // ---------------- oxygen sensor ----------------
  { const b = fin(latheY([[-14, 5], [-13, 6.2], [0, 6.2], [0, 9], [7, 9], [7, 11], [8.5, 11], [8.5, 10]], 32), 'steel'), hx = fin(T(L.toY(L.prism(hexCs(22), 9, .8)), 0, 8.5, 0), 'steel');
    const s = fin(latheY([[17, 8.5], [30, 8.5], [32, 7.2], [50, 7.2], [51, 6.4], [56, 6.4], [57, 7], [60, 6.6], [60.5, 3.4]], 32), 'steel'), tip = add3(sP, [sD, 58]), E = [331, 262, 172];
    const lead = fin(sweep(spline([tip, add3(sP, [sD, 84]), [350, 164, 194], [353, 212, 188], [341, 244, 180], E], 7), 2.6, { n: 10 }), 'rubber');
    const plug = place(U(exY(roundCs(rect(-7, -6, 7, 6), 2), -4, 18, .8), exY(roundCs(rect(-9, -8, 9, 8), 2.5), 10, 24, .6), exY(rect(-3, 6, 3, 9.5), 2, 16, .4)), E, nrm([-10, 22, -6]));
    add('oxygen_sensor', [U(place(U(b, hx, s), sP, sD), lead, fin(plug, 'plastic'))]); }

  // ---------------- coils: two mouldings on a pressed bracket behind the head ----------------
  const TW = [0, 34, 72, 106], TX = 364, ORDER = [1, 4, 3, 2];                          // towers from the engine centre outwards; pairs 1+4 and 2+3
  { const coilBody = (() => { let b = U(exY(roundCs(rect(337, -31, 388, 31), 5), 340, 368, 1.6), exY(roundCs(rect(343, -29.4, 384, 29.4), 5), 366, 373, 1), ...[-20, -7, 7, 20].map(z => exY(rect(335.6, z - 1.2, 389.4, z + 1.2), 344, 364, .5)), ...[-17, 17].map(z => T(latheY([[368, 13], [375, 12], [376.5, 10.6], [380, 10.4], [381, 9.4], [392, 9.4], [393, 8.6]], 32), TX, 0, z)), exX(roundCs(rect(-10, 346, 10, 361), 2), 386, 398, .8));
      b = cut(b, ...[-17, 17].map(z => cylY(381, 400, 6, TX, z)), exX(rect(-8, 348, 8, 359), 390, 400));
      const core = [...Array(6).keys()].map(i => exX(roundCs(rect(-26, 331, 26, 341), 1), 343 + i * 6.4, 348.6 + i * 6.4, .4)); core.push(box(344, 332, -25, 380, 340.5, 25));
      return U(fin(b, 'plastic'), fin(U(core), 'phosphate'), fin(U(...[-17, 17].map(z => cylY(380, 389, 2.6, TX, z))), 'brass')); })();
    // short harness joining both coils to one grey plug, which sits in a sheet clip on the outer end of the bracket
    const PL = [398, 384, 118.7], w = [17, 89].flatMap(z => [-2.6, 2.6].map(o => { const e = [PL[0] + (z > 50 ? -3 : 3) - o * .55, PL[1] + 1, PL[2]], q = o * .8; // the pair turns together: the wire on the inside of the bend stays inside
      const far = z > 50 ? [[408 - q, 356, 96 + o * .5], [409.5 - q, 364, 105]] : [[409 - q, 354.5, 26 + o * .5], [412 - q, 357, 42], [412 - q, 361, 66], [410.5 - q, 367, 92]]; return fin(sweep(spline([[396, 353.5, z + o], [401, 353.5, z + o * .9], ...far, [e[0] + 3, 376, 115], [e[0], 382, 118.4], e], 8), 1.4, { n: 12 }), 'rubber'); }));
    const lp = [17, 89].map(z => fin(U(exX(roundCs(rect(z - 7.4, 348.6, z + 7.4, 358.4), 1.2), 391.5, 400.2, .6), box(394, 358, z - 2.5, 399.4, 360, z + 2.5)), 'plastic')); // lead plug in each coil socket
    const gp = fin(place(cut(U(exY(roundCs(rect(-11, -7, 11, 7), 2), -2, 20, .8), exY(roundCs(rect(-13, -9, 13, 9), 2), 9, 14, .5)), exY(rect(-9, -5, 9, 5), 12, 24)), PL, [0, 1, 0], [1, 0, 0]), 'grey');
    add('coil_pack', [U(...[17, 89].map(z => T(coilBody, 0, 0, z)), w, lp, gp)]);
    const back = roundCs(u2(rect(-20, 322, 103, 366), h2(circ(12, 64, 300), rect(49, 322, 79, 330))), 5);
    let br = U(exX(back, 327, 329.5, .5), exY(roundCs(u2(rect(327, -20, 386, 103), rect(333, 80, 386, 126)), 4), 328.5, 331, .5), ...[-20, 123.5].map(z => exZ(roundCs(u2(rect(333, 329, 384, 336), h2(rect(333, 329, 352, 331), rect(333, 364, 338, 366))), 1.2), z, z + 2.5, .4)), exZ(h2(circ(11, 342, 384), rect(334, 345, 351, 350)), 123.5, 126, .4), cylX(317, 328, 9, 300, 64), nut({ d: 8, af: 12, finish: 'blackPaint' }).transform(frameY([342, 384, 123.6], [0, 0, -1])));
    br = cut(br, cylX(300, 339, 9.8, 328, -28) /* room for the head's inner ear */, cylX(300, 340, 4.4, 300, 64), cylZ(123, 130, 4.4, 342, 384), ...[17, 89].map(z => exX(roundCs(rect(z - 20, 344, z + 20, 358), 5), 320, 332)), ...[17, 89].map(z => exY(roundCs(rect(352, z - 14, 374, z + 14), 6), 320, 334)));
    const clip = fin(cut(U(exZ(roundCs(u2(rect(332, 375, 388, 392.6), rect(385.8, 380, 409, 392.6)), 2), 126, 127.6, .3), box(385.8, 380, 114, 386.9, 392, 127)), cylZ(120, 130, 4.4, 342, 384)), 'zinc');
    add('coil_bracket', [fin(br, 'blackPaint'), clip, { geo: M8x20, /* clip bolt 99794-0820B */ at: frameY([342, 384, 127.6], [0, 0, 1]) }, { geo: M8x20, /* coil bolt B61P-18-1A5A: M8 by its torque, length INFERRED */ at: frameY([329.5, 300, 64], [1, 0, 0]) }]); }

  // ---------------- plug leads ----------------
  { const LANE = { 1: -14.9, 2: 14.9, 3: 4.97, 4: -4.97 }, COMB = [216, 141], YC = 376; // the leads run through the slots of the two combs (B-38), which stand across the valley behind plugs 3 and 2: four slots 9.93 apart
    const boot = z => cut(U(T(latheY([[382, 11.6], [382.6, 12.4], [386, 12.4], [387, 11.6], [397, 11.4], [401, 9]], 28), TX, 0, z), sweep(spline([[TX, 390, z], [TX, 403, z], [TX - 5, 413, z], [TX - 16, 418, z]], 5), t => 9 - 4.4 * t, { n: 16 })), cylY(380, 394, 9.45, TX, z));
    const well = fin(cut(latheY([[266.5, 8.4], [267.5, 9.2], [277, 9.2], [278, 8.4], [322, 8.6], [330, 10.6], [352, 11.4], [360, 11.6], [360, 16.4], [362.5, 16.8], [365, 16.4], [369, 14], [373, 10], [376, 7]], 32), cylY(250, 300, 5.6)), 'rubber');
    add('plug_wires', ORDER.map((c, i) => { const xc = CX[c - 1], zt = TW[i], ln = LANE[c], pts = [[TX - 14, 417.6, zt], [335, 418, zt * .8 + ln * .2], [312, 409, zt * .35 + ln * .65], [290, 395, ln]];
      if (c < 4) { pts.push(...(c === 3 ? [[262, 390, ln], [238, 381, ln]] : [[262, 380, ln], [238, 377, ln]])); for (const x of COMB) if (x > xc) { pts.push([x + 8, YC, ln], [x - 8, YC, ln]); if (x - 43 > xc + 40) pts.push([x - 43, YC + 2, ln]); } if (c === 1) pts.push([86, YC + 2, ln], [58, YC + 2, ln]); pts.push([xc + 30, YC + 1, ln * .7], [xc + 13, 375, ln * .2], [xc + 2, 368, 0]); } else pts.push([272, 382, ln * .6], [262, 373, 0], [256.5, 364, 0]);
      const sp = spline(pts, 6); return U(fin(boot(zt), 'rubber'), fin(U(sweep(sp, 3.5, { n: 12 }), sweep(sp.slice(-9), t => 4.4 + 2.6 * t, { n: 14 })), 'rubber'), T(well, xc)); })); }

  // ---------------- cam angle sensor on the intake cam ----------------
  { const X0 = 338, y = D.camY, z = -D.camZ, RL = 50, dir = 196.3 * RAD, PT = L.rotX(-35 * RAD), ex = [cos(dir) * RL, sin(dir) * RL]; // lock ear, level and outboard, as (z, y): its bolt goes into the ear of the head at y 328, z -124
    const earCs = r => { const p = []; for (let a = -8; a <= 8; a += 2) p.push(circ(r, RL * cos(dir + a * RAD), RL * sin(dir + a * RAD), 24)); return u2(p.slice(1).map((c, i) => h2(p[i], c))); }, earSolid = (c => u2(c.slice(1).map((q, i) => h2(c[i], q))))([-12, -8, -4, 0, 4, 8, 12].map(a => h2(circ(10, RL * cos(dir + a * RAD), RL * sin(dir + a * RAD), 32), circ(13, 18 * cos(dir + a * RAD), 18 * sin(dir + a * RAD), 32))));
    const f = S.U(4, S.cyl([323, 0, 0], [331, 0, 0], 33, 1.2), S.cyl([328, 0, 0], [371, 0, 0], 29.5, 2.5), ...[20, 170, 220, 270, 320].map(a => S.cap([332, 28 * sin(a * RAD), 28 * cos(a * RAD)], [364.5, 28 * sin(a * RAD), 28 * cos(a * RAD)], 3.4)), (() => { const f = S.box(338, 22, -14, 366, 37, 14, 2.5); return (x, y, z) => f(x, y * cos(35 * RAD) - z * sin(35 * RAD), y * sin(35 * RAD) + z * cos(35 * RAD)); })());
    let b = sculpt(L, f, [320, -36, -42, 374, 42, 36], 1.9, 'castAl', .06); b = cut(b, fin(U(box(318, -50, -50, 323.4, 50, 50), box(371, -50, -50, 380, 50, 50)), 'machAl'));
    b = U(b, fin(cut(U(exX(earSolid, 322, 329.5, .8), latheX([[288, 21.6], [289.2, 23.4], [310.6, 23.4], [310.6, 21.2], [314.4, 21.2], [314.4, 23.4], [322, 23.4], [322, 33], [324, 33]], 64)), exX(earCs(4.3), 318, 332), cylX(280, 292, 14)), 'machAl'));
    const lid = fin(U(latheX([[371, 28.6], [380, 28.6], [383, 27], [385.4, 22], [386, 8]], 48), ...[60, 180, 300].map(a => { const p = q => [q * cos(a * RAD), q * sin(a * RAD)]; return exX(h2(circ(4.6, ...p(26.6), 32), circ(10, ...p(16), 32)), 371, 378, [0, .7]); })), 'plastic');
    const plug = fin(cut(exY(roundCs(rect(341, -11, 363, 11), 2.5), 36.5, 56, .8), exY(roundCs(rect(343.4, -8.6, 360.6, 8.6), 1.5), 41, 60)), 'plastic'), pins = fin(U(...[-4, 4].flatMap(a => [-4, 4].map(c => box(351.4 + a, 40, c - .6, 352.6 + a, 51, c + .6)))), 'brass');
    const at = L.tr(0, y, z), atS = L.tr(16, y, z), key = exX(rect(-2.5, -12, 2.5, 12), 294.4, 305, .4);
    add('cam_angle_sensor', [{ geo: U(b, lid, plug.transform(PT), pins.transform(PT)), at: atS }, { geo: fin(U(cylX(304.6, 307.9, 13.4), key), 'steel'), mot: { t: 'cam', in: true } }, { geo: bolt({ d: 8, L: 16, af: 12, flange: 17.5, finish: 'zinc' }), /* B366-18-1A5: M8 by its torque, length INFERRED */ at: frameY([X0 + 7.5, y + ex[1], z + ex[0]], [1, 0, 0]) }]);
    add('cam_angle_sensor_oring', [{ geo: fin(sweep(loop(48, (c, s) => [312.5, 22.3 * c, 22.3 * s]), 1.15, { n: 10, closed: true }), 'rubber'), at: atS }]);
    // cap over the top half of the sensor bore
    const cz = [-33, 33], half = c => c.intersect(rect(-60, 0, 60, 60));
    let cap = U(exX(half(circ(27)), 300, 322, [.8, 0]), exX(half(circ(31)), 320.4, X0, .8), ...cz.map(q => cylY(0, 13, 9, 329, q)), ...cz.map(q => exX(h2(rect(q * .7 - 3, 0, q * .7 + 3, 17), rect(q - 5, 0, q + 5, 12.5)), 323, 335, 1)));
    cap = cut(fin(cap, 'castAl'), fin(U(cylX(290, 345, 23.5, 0, 0, 96), box(290, -5, 39.7, 350, 60, 60), ...cz.map(q => cylY(-10, 40, 4.05, 329, q)), ...cz.map(q => cylY(13, 60, 9.6, 329, q))), 'machAl'));
    const cb = bolt({ d: 8, L: 34, af: 12, finish: 'zinc' }); add('cas_housing_cap', [{ geo: cap, at }, ...cz.map(q => ({ geo: cb, at: frameY([329, y + 13, z + q], [0, 1, 0]) }))]); }
}
