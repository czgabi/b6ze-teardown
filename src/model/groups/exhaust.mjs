// Exhaust side and ignition: tubular manifold, heat shield, oxygen sensor, coils, leads and the cam angle sensor.
export default function ({ D, L, add }) {
  const { fin, U, cut, T, S, cast, circ, rect, u2, h2, roundCs, slot, hexCs, exX, exY, exZ, latheX, latheY, cylX, cylY, cylZ, box, bolt, nut, stud, sweep, spline, frameY, nrm, crs, place, RAD, Manifold, Mesh } = L;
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

  // ---------------- manifold ----------------
  const O = [262, 45, 175], A = nrm([-.42, .907, -.03]), Uv = nrm([.907, .42, 0]), Wv = nrm(crs(A, Uv)).map((v, i, w) => w[2] > 0 ? v : -v); // collector frame: A up the pipe, Uv rearward, Wv outward
  const cP = (s, u = 0, w = 0) => add3(O, [A, s], [Uv, u], [Wv, w]); const RO = 20.5, RI = 18.3, CT = 112, K = 18.6;
  const ends = [[-K, K], [-K, -K], [K, -K], [K, K]], run = [
    [[0, 237, 134], [6, 240, 162], [28, 243, 186], [66, 241, 195], [108, 231, 196], [142, 212, 196]],
    [[86.5, 236, 130], [94, 233, 144], [116, 222, 154], [146, 204, 156]],
    [[171.5, 236, 128], [177, 233, 141], [190, 222, 151], [201, 205, 155]],
    [[256.5, 237, 134], [254, 241, 160], [242, 242, 181], [226, 232, 193], [213, 213, 196]]];
  const paths = run.map((r, i) => spline([[CX[i], PY, 101], [CX[i], PY, 114], ...r, cP(CT + 22, ...ends[i]), cP(CT + 2, ...ends[i]), cP(CT - 8, ...ends[i])], 4).filter((p, k, a) => !k || hypot(...p.map((v, j) => v - a[k - 1][j])) > .5));
  const sec = (r0, t0) => t => { const k = st(.03, .17, t), r = r0 - 1.2 * st(.86, .97, t); return [(22 + t0) * (1 - k) + r * k, (11 + t0) * (1 - k) + r * k, 3.4 * (1 - k) + 2 * k]; };
  const outs = paths.map(p => loft(p, sec(RO, 2.4), 30)), ins = paths.map(p => loft([[p[0][0], p[0][1], 96], ...p, add3(p[p.length - 1], [A, -6])], sec(RI, 0), 22));
  const colPath = [0, 8, 20, 40, 60, 80, 96, CT].map(s => cP(s)), colIn = [-6, 8, 20, 40, 60, 80, 96, CT - 4].map(s => cP(s));
  const cs = g => t => { const k = st(.1, .8, t); return [(32 + 7.5 * k) - g, (32 + 7.5 * k) - g, 2 + 2.2 * k]; };
  const col = loft(colPath, cs(0), 44, Uv), colI = loft(colIn, cs(2.4), 40, Uv);
  // flange plate with a scalloped outline
  const plate = roundCs(u2(rect(-26, 223, 283, 249), ...FB.map(([x, y]) => circ(12, x, y)), ...FB.filter(b => b[1] > 262).map(([x, y]) => h2(circ(12, x, y), circ(10, x - 16, 246), circ(10, x + 16, 246))), ...CX.map(x => h2(circ(10, x - 22, 246), circ(10, x + 22, 246), circ(10, x - 22, 226), circ(10, x + 22, 226)))), 4).simplify(.04);
  const fl = exZ(plate, 100, 110, .8);
  // outlet flange: two-bolt oval, long axis slanted across the pipe (local z runs up the pipe)
  const V2 = crs(A, Uv), oF = L.mul([...Uv, 0, ...V2, 0, ...A, 0, ...O, 1], L.rotZ(-52 * RAD));
  const ofl = L.prism(roundCs(h2(circ(39), circ(14, 54, 0), circ(14, -54, 0)), 2).simplify(.03), 12, 1).translate([0, 0, -4]).transform(oF);
  const beads = U(...CX.map(x => bead(loop(30, (c, s) => [x + 24.2 * sign(c) * pow(abs(c), 2 / 3.4), PY + 13.2 * sign(s) * pow(abs(s), 2 / 3.4), 110.4]), 2.3, 2)),
    ...ends.map(([u, w]) => bead(loop(28, (c, s) => cP(CT + .5, u + 19.6 * c, w + 19.6 * s)), 2.2, 2)),
    bead(rings(colPath, cs(0), 36, Uv)[7].map(p => add3(p, [A, -.6])), 1.7, 2), bead(loop(32, (c, s) => cP(8.6, 32.4 * c, 32.4 * s)), 2.4, 2));
  // oxygen sensor boss on the rear of the collector
  const sD = nrm(add3([0, 0, 0], [Uv, 1], [A, .22], [Wv, .12])), sP = cP(62, 37, 2);
  const boss = place(latheY([[-6, 13], [6, 13], [7, 12]], 32), sP, sD);

  // ---------------- heat shield: a pressed sheet drawn over the tubes ----------------
  const prof = [[336, 124], [322, 131], [292, 172], [264, 210], [243, 225], [205, 230], [50, 230]];
  const side = [[-14, 318], [-15, 290], [2, 256], [44, 214], [96, 178], [140, 134], [170, 92], [190, 66]], rear = [[250, 58], [270, 100], [280, 170], [286, 250], [288, 322]];
  const cl = (a, n) => spline(a.map(p => [...p, 0]), n).map(p => [p[0], p[1]]); const eF = cl(side, 6), eR = cl(rear, 6); const outl = [...eF, [208, 58], [230, 55], ...eR, [240, 325], [120, 325], [30, 323]];
  const segD = (E, x, y) => { let d = 1e9; for (let i = 0; i < E.length - 1; i++) { const [ax, ay] = E[i], [bx, by] = E[i + 1], ux = bx - ax, uy = by - ay, k = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); d = min(d, hypot(x - ax - ux * k, y - ay - uy * k)); } return d; };
  const slope = prof.map((_, k) => { const a = prof[max(0, k - 1)], b = prof[min(prof.length - 1, k + 1)]; return k === prof.length - 1 ? 0 : (b[1] - a[1]) / (b[0] - a[0]); });
  const hBase = y => { let i = 0; while (i < prof.length - 2 && y < prof[i + 1][0]) i++; const [y0, z0] = prof[i], [y1, z1] = prof[i + 1], w = y1 - y0, t = max(0, min(1, (y - y0) / w)); return z0 * (1 + 2 * t) * (1 - t) ** 2 + slope[i] * w * t * (1 - t) ** 2 + z1 * t * t * (3 - 2 * t) + slope[i + 1] * w * t * t * (t - 1); };
  const sheetRaw = (x, y) => { const f = 1 - st(0, 34, segD(eF, x, y)), r = 1 - st(0, 30, segD(eR, x, y)), low = 1 - st(250, 330, y); return hBase(y) - ((9 + 13 * st(165, 215, y)) * f * f + 18 * r * r) * low - 6 * (1 - st(58, 120, y)); };
  const SB = [[70, 226], [158, 196], [226, 214]].map(([x, y]) => [x, y, sheetRaw(x, y) - 1]);
  const sheet = (x, y) => { let z = sheetRaw(x, y); for (const b of SB) z += (b[2] - z) * (1 - st(11, 19, hypot(x - b[0], y - b[1]))); return z; };
  // even grid over a rectangle, two skins at o0 and o1 above the drawn surface, trimmed by an outline
  const drape = (cs, o0, o1, step) => { const b = cs.bounds(), x0 = b.min[0] - 1, y0 = b.min[1] - 1, nx = Math.ceil((b.max[0] + 1 - x0) / step), ny = Math.ceil((b.max[1] + 1 - y0) / step), V = [], F = [], N = (nx + 1) * (ny + 1);
    for (const o of [o0, o1]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * step, y = y0 + j * step; V.push(x, y, sheet(x, y) + o); }
    const q = (a, b, c, d) => F.push(a, b, c, a, c, d); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; q(N + a, N + a + 1, N + c + 1, N + c); q(a, c, c + 1, a + 1); }
    for (let i = 0; i < nx; i++) { const t = ny * (nx + 1); q(i, i + 1, N + i + 1, N + i); q(t + i + 1, t + i, N + t + i, N + t + i + 1); } for (let j = 0; j < ny; j++) { const a = j * (nx + 1), c = a + nx + 1; q(c, a, N + a, N + c); q(a + nx, c + nx, N + c + nx, N + a + nx); }
    const m = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); if (m.volume() < 0) throw new Error('drape inside out'); return m.intersect(exZ(cs, 60, 300)).simplify(.03); };
  { let cs2 = new L.CrossSection([outl]); if (cs2.area() < 1) cs2 = new L.CrossSection([outl.slice().reverse()]); cs2 = cs2.subtract(u2(SB.map(([x, y]) => circ(3.6, x, y, 20))));
    const shell = drape(cs2, 0, 1.2, 6), edge = []; for (let i = 0; i < outl.length; i++) { const a = outl[i], b = outl[(i + 1) % outl.length], n = max(1, round(hypot(a[0] - b[0], a[1] - b[1]) / 9)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; edge.push([x, y, sheet(x, y) + .6]); } }
    const rim = sweep(edge, 2, { n: 8, closed: true });
    // warning mark: a hand in a slanted frame
    const sq = (h, r) => roundCs(rect(-h, -h, h, h), r), hand = u2(h2(circ(4, -5, -11), circ(4, 6, -11), circ(3, -8, 0), circ(3, 8, 0)), slot(-8.6, 0, -10.5, 12, 2.1), slot(-3.2, 0, -3.8, 16.5, 2.2), slot(2.4, 0, 2.8, 16.5, 2.2), slot(7.8, 0, 9.4, 13, 2.1), slot(8, -8, 15.5, 1, 2.3)).subtract(slot(-15, 13, 14, -14, .9));
    const mark = u2(sq(28, 6).subtract(sq(24.4, 3.5)), hand.translate(0, 1.5).scale([1.1, 1.1])).rotate(-11).translate(190, 142).simplify(.03);
    const em = drape(mark, .9, 3, 6), sb = bolt({ d: 6, L: 12, af: 10, flange: 15, head: 4.5, finish: 'zinc' });
    add('exhaust_manifold_heat_shield', [fin(U(shell, rim, em), 'aluminised'), ...SB.map(([x, y, z]) => ({ geo: sb, at: frameY([x, y, z + 1.2], [0, 0, 1]) }))]); }

  { // spring clips welded to the tubes carry the shield
    const clips = SB.map(([x, y, z]) => U(cut(U(box(x - 13, y - 9, z - 2, x + 13, y + 9, z), ...[-1, 1].map(s => box(x + s * 12 - 1, y - 9, z - 36, x + s * 12 + 1, y + 9, z))), cylZ(z - 10, z + 5, 3.4, x, y)), T(nut({ d: 6, af: 10, h: 5, finish: 'exhaust' }).transform(L.rotX(90 * RAD)), x, y, z - 7)));
    let m = fin(U(...outs, col, ofl, fl, beads, boss, ...clips), 'exhaust');
    const bores = fin(U(...ins, colI, place(cylY(-20, 2, 9.05), sP, sD)), 'exhaust');
    const mach = fin(U(...FB.map(([x, y]) => cylZ(90, 111, 5.6, x, y)), box(-60, 190, 90, 320, 290, 100), ...CX.map(x => T(exZ(slot(-11, PY, 11, PY, 11), 98, 106), x)), place(cylY(-20, 30, 9.05), sP, sD), ...[-54, 54].map(s => cylZ(-20, 30, 5.02, s, 0).transform(oF)), box(-80, -80, -30, 80, 80, -4).transform(oF)), 'machIron');
    m = cut(m, bores, mach); const os = stud(10, 44, 'steel'), at = s => frameY([0, 1, 2].map(i => oF[i] * s + oF[8 + i] * 10 + oF[12 + i]), A.map(v => -v));
    add('exhaust_manifold', [m, ...[-54, 54].map(s => ({ geo: os, at: at(s) }))]);
    const gk = fin(cut(exZ(plate.offset(-1.2, 'Round', 2, 24).simplify(.05), 0, 1), ...CX.map(x => T(exZ(slot(-11, PY, 11, PY, 11.6), -2, 3), x)), ...FB.map(([x, y]) => cylZ(-2, 3, 5.4, x, y))), 'mls'); add('exhaust_manifold_gasket', [98, 99].map(z => ({ geo: gk, at: L.tr(0, 0, z) })));
    const sd = stud(10, 46, 'steel'), nt = nut({ d: 10, af: 14, h: 9, flange: 19, finish: 'phosphate' });
    add('exhaust_manifold_studs', FB.map(([x, y]) => ({ geo: sd, at: frameY([x, y, 80], [0, 0, 1]) }))); add('exhaust_manifold_nuts', FB.map(([x, y]) => ({ geo: nt, at: frameY([x, y, 110], [0, 0, 1]) }))); }

  // ---------------- oxygen sensor ----------------
  { const b = fin(latheY([[-14, 5], [-13, 6.2], [0, 6.2], [0, 9], [7, 9], [7, 11], [8.5, 11], [8.5, 10]], 32), 'steel'), hx = fin(T(L.toY(L.prism(hexCs(22), 9, .8)), 0, 8.5, 0), 'steel');
    const s = fin(latheY([[17, 8.5], [30, 8.5], [32, 7.2], [50, 7.2], [51, 6.4], [56, 6.4], [57, 7], [60, 6.6], [60.5, 3.4]], 32), 'steel'), tip = add3(sP, [sD, 58]), E = [318, 268, 190];
    const lead = fin(sweep(spline([tip, add3(sP, [sD, 84]), [348, 172, 190], [346, 214, 197], [328, 246, 196], E], 7), 2.6, { n: 10 }), 'rubber');
    const plug = place(U(exY(roundCs(rect(-7, -6, 7, 6), 2), -4, 18, .8), exY(roundCs(rect(-9, -8, 9, 8), 2.5), 10, 24, .6), exY(rect(-3, 6, 3, 9.5), 2, 16, .4)), E, nrm([-10, 22, -6]));
    add('oxygen_sensor', [U(place(U(b, hx, s), sP, sD), lead, fin(plug, 'plastic'))]); }

  // ---------------- coils: two mouldings on a pressed bracket behind the head ----------------
  const TW = [0, 34, 72, 106], TX = 364, ORDER = [1, 4, 3, 2];                          // towers from the engine centre outwards; pairs 1+4 and 2+3
  { const coilBody = (() => { let b = U(exY(roundCs(rect(337, -31, 388, 31), 5), 340, 368, 1.6), exY(roundCs(rect(343, -27, 384, 27), 4), 366, 373, 1), ...[-20, -7, 7, 20].map(z => exY(rect(335.6, z - 1.2, 389.4, z + 1.2), 344, 364, .5)), ...[-17, 17].map(z => T(latheY([[368, 13], [375, 12], [376.5, 10.6], [380, 10.4], [381, 9.4], [392, 9.4], [393, 8.6]], 32), TX, 0, z)), exX(roundCs(rect(-10, 346, 10, 361), 2), 386, 398, .8));
      b = cut(b, ...[-17, 17].map(z => cylY(381, 400, 6, TX, z)), exX(rect(-8, 348, 8, 359), 390, 400));
      const core = [...Array(6).keys()].map(i => exX(roundCs(rect(-26, 331, 26, 341), 1), 343 + i * 6.4, 348.6 + i * 6.4, .4)); core.push(box(344, 332, -25, 380, 340.5, 25));
      return U(fin(b, 'plastic'), fin(U(core), 'phosphate'), fin(U(...[-17, 17].map(z => cylY(380, 389, 2.6, TX, z))), 'brass')); })();
    // short harness joining both coils to one grey plug
    const w = [17, 89].flatMap(z => { const s = z > 50 ? 2 : -2; return [-3, 3].map(o => fin(sweep(spline([[391, 353.5, z + o], [406, 354, z + o], [410, 366, z + o * .8 + (53 - z) * .5], [404, 386, 53 + o + s], [396, 398, 53 + o * .8 + s * .8]], 5), 1.4, { n: 8 }), 'rubber')); });
    const gp = fin(place(cut(U(exY(roundCs(rect(-11, -7, 11, 7), 2), -2, 20, .8), exY(roundCs(rect(-13, -9, 13, 9), 2), 9, 14, .5)), exY(rect(-9, -5, 9, 5), 12, 24)), [396, 397, 53], [-.35, 1, 0], [0, 0, 1]), 'grey');
    add('coil_pack', [U(...[17, 89].map(z => T(coilBody, 0, 0, z)), w, gp)]);
    const back = roundCs(u2(rect(-20, 322, 103, 366), h2(circ(12, 64, 300), rect(49, 322, 79, 330))), 5);
    let br = U(exX(back, 327, 329.5, .5), exY(roundCs(u2(rect(327, -20, 386, 103), rect(333, 80, 386, 126)), 4), 328.5, 331, .5), ...[-20, 123.5].map(z => exZ(roundCs(u2(rect(333, 329, 384, 336), h2(rect(333, 329, 352, 331), rect(333, 364, 338, 366))), 1.2), z, z + 2.5, .4)), cylX(317, 328, 9, 300, 64));
    br = cut(br, cylX(300, 340, 5.2, 300, 64), ...[17, 89].map(z => exX(roundCs(rect(z - 20, 344, z + 20, 358), 5), 320, 332)), ...[17, 89].map(z => exY(roundCs(rect(352, z - 14, 374, z + 14), 6), 320, 334)));
    const mb = bolt({ d: 10, L: 12.4, af: 14, flange: 19, head: 7, finish: 'zincYellow' }); add('coil_bracket', [fin(br, 'blackPaint'), { geo: mb, at: frameY([329.5, 300, 64], [1, 0, 0]) }]); }

  // ---------------- plug leads ----------------
  { const LANE = { 1: -13.5, 2: 13.5, 3: 5.5, 4: -4.5 };
    const boot = z => cut(U(T(latheY([[382, 11.6], [382.6, 12.4], [386, 12.4], [387, 11.6], [397, 11.4], [401, 9]], 28), TX, 0, z), sweep(spline([[TX, 390, z], [TX, 403, z], [TX - 5, 413, z], [TX - 16, 418, z]], 5), t => 9 - 4.4 * t, { n: 16 })), cylY(380, 394, 9.45, TX, z));
    const well = fin(cut(latheY([[263, 8.4], [264, 9.2], [276, 9.2], [277, 8.4], [322, 8.6], [330, 10.6], [352, 11.4], [360, 11.6], [360, 16.4], [362.5, 16.8], [365, 16.4], [369, 14], [373, 10], [376, 7]], 32), cylY(250, 300, 5.6)), 'rubber');
    add('plug_wires', ORDER.map((c, i) => { const xc = CX[c - 1], zt = TW[i], ln = LANE[c], pts = [[TX - 14, 417.6, zt], [335, 418, zt * .8 + ln * .2], [312, 409, zt * .35 + ln * .65], [290, 395, ln]], yL = c === 3 ? 390 : 379;
      if (c < 4) { for (let x = 262; x > xc + 50; x -= 42) pts.push([x, yL, ln + 1.2 * sin(x * .05)]); pts.push([xc + 30, 381, ln * .7], [xc + 13, 376, ln * .2], [xc + 2, 368, 0]); } else pts.push([272, 382, ln * .6], [262, 373, 0], [256.5, 364, 0]);
      const sp = spline(pts, 6); return U(fin(boot(zt), 'rubber'), fin(U(sweep(sp, 3.5, { n: 12 }), sweep(sp.slice(-9), t => 4.4 + 2.6 * t, { n: 14 })), 'rubber'), T(well, xc)); })); }

  // ---------------- cam angle sensor on the intake cam ----------------
  { const y = D.camY, z = -D.camZ, dir = 60 * RAD, ex = [cos(dir) * 41, sin(dir) * 41]; // lock ear, up and outboard, as (z, y)
    const earCs = r => { const p = []; for (let a = -13; a <= 13; a += 3.25) p.push(circ(r, 41 * cos(dir + a * RAD), 41 * sin(dir + a * RAD), 24)); return u2(p.slice(1).map((c, i) => h2(p[i], c))); };
    const f = S.U(4, S.cyl([323, 0, 0], [331, 0, 0], 33, 1.2), S.cyl([328, 0, 0], [371, 0, 0], 29.5, 2.5), ...[40, 100, 220, 280, 340].map(a => S.cap([332, 28 * sin(a * RAD), 28 * cos(a * RAD)], [368, 28 * sin(a * RAD), 28 * cos(a * RAD)], 3.4)), S.box(338, 22, -14, 366, 37, 14, 2.5));
    let b = cast(f, [320, -36, -36, 374, 40, 36], 2.6, 'castAl', .09); b = cut(b, fin(U(box(318, -50, -50, 323.4, 50, 50), box(371, -50, -50, 380, 50, 50)), 'machAl'));
    b = U(b, fin(cut(U(exX(u2(earCs(10), h2(circ(12, 28 * cos(dir), 28 * sin(dir)), circ(9.8, ...ex))), 322, 329, .8), latheX([[302, 21.6], [303.2, 23.4], [310.6, 23.4], [310.6, 21.2], [314.4, 21.2], [314.4, 23.4], [322, 23.4], [322, 33], [324, 33]], 64)), exX(earCs(4.3), 318, 332), cylX(298, 306, 14)), 'machAl'));
    const lid = fin(U(latheX([[371, 28.6], [380, 28.6], [383, 27], [385.4, 22], [386, 8]], 48), ...[60, 180, 300].map(a => cylX(371, 379, 4.5, 26.5 * sin(a * RAD), 26.5 * cos(a * RAD), 16))), 'plastic');
    const plug = fin(cut(exY(roundCs(rect(341, -11, 363, 11), 2.5), 36.5, 56, .8), exY(roundCs(rect(343.4, -8.6, 360.6, 8.6), 1.5), 41, 60)), 'plastic'), pins = fin(U(...[-4, 4].flatMap(a => [-4, 4].map(c => box(351.4 + a, 40, c - .6, 352.6 + a, 51, c + .6)))), 'brass');
    const at = L.tr(0, y, z), lb = bolt({ d: 8, L: 20, af: 12, flange: 17, finish: 'zincYellow' }), key = exX(rect(-2.5, -12, 2.5, 12), 294.4, 303, .4);
    add('cam_angle_sensor', [{ geo: U(b, lid, plug, pins), at }, { geo: fin(U(cylX(302.6, 305.9, 13.4), key), 'steel'), mot: { t: 'cam', in: true } }, { geo: lb, at: frameY([329, y + ex[1], z + ex[0]], [1, 0, 0]) }]);
    add('cam_angle_sensor_oring', [{ geo: fin(sweep(loop(48, (c, s) => [312.5, 22.3 * c, 22.3 * s]), 1.15, { n: 10, closed: true }), 'rubber'), at }]);
    // cap over the top half of the sensor bore
    const cz = [-32, 32], cc = S.I(0, S.plane(0, -1, 0, 0), S.U(6, S.cyl([301, 0, 0], [321.5, 0, 0], 31, 2), ...cz.map(q => S.cyl([311, -4, q], [311, 14, q], 9, 1.5)), S.cyl([304, ex[1], ex[0]], [321.5, ex[1], ex[0]], 9.5, 1.5)));
    let cap = cast(cc, [298, -2, -46, 325, 48, 46], 2.4, 'castAl', .08); cap = cut(cap, fin(U(cylX(290, 330, 23.5, 0, 0, 96), box(290, -10, -60, 330, 0, 60), ...cz.map(q => cylY(-10, 40, 4.4, 311, q)), ...cz.map(q => cylY(13, 40, 8.6, 311, q)), cylX(306, 330, 4.02, ex[1], ex[0]), box(322, -10, -60, 330, 60, 60)), 'machAl'));
    const cb = bolt({ d: 8, L: 34, af: 12, flange: 16, finish: 'zincYellow' }); add('cas_housing_cap', [{ geo: cap, at }, ...cz.map(q => ({ geo: cb, at: frameY([311, y + 13, z + q], [0, 1, 0]) }))]); }
}
