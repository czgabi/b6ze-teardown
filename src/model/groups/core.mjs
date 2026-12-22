// The moving core: crank train, valvetrain, timing drive.
export default function ({ D, K, V, L, add, timing, MAIN_X, CAP_X, VALVES, valvePt, valveUp }) {
  const { fin, U, cut, cylX, cylY, cylZ, box, T, lathe, latheX, latheY, ringX, ringY, circ, rect, poly, u2, h2, roundCs, ring2, slot, exX, exY, exZ, prism, bolt, nut, washerY, coil, sweep, frameY, tr, mul, RAD, toothOutline, S, cast, hexCs } = L;
  const { sin, cos, PI, sqrt } = Math; const cyl = [0, 1, 2, 3], r = D.throw;

  // ---------------- crankshaft ----------------
  { const Rm = D.main / 2, Rp = D.pin / 2, x0 = MAIN_X[0], x4 = MAIN_X[4], Rd = D.d('crankshaft', 'pump_drive_diameter') / 2, fd = D.d('crankshaft', 'pump_drive_flats') / 2, cw = D.d('crankshaft', 'counterweight_radius'); const forged = [], ground = [];
    // Forged web, sculpted: tapered pear plus counterweight sector, soft edges, and the outer shoulder sloping towards the pin as on the reference crank.
    const smin = (p, q, k) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * .25; }, smax = (p, q, k) => -smin(-p, -q, k), hc = Math.cos(28 * RAD), hs = Math.sin(28 * RAD);
    const web = (x, s, out) => { const f = (X, Y, Z) => { const y = Y * s, z = Math.abs(Z), xo = (X - x) * out; const k = Math.max(0, Math.min(1, y / r)); const pear = Math.hypot(z, y - r * k) - (33 - 3.5 * k); const sector = smax(Math.hypot(z, y) - cw, (y + 6) * hc + (z - 24) * hs, 9);
        const side = smin(pear, sector, 14), tip = Math.max(0, -y - 40) * .1; // counterweights thin slightly towards the rim
        return smax(smax(side, Math.abs(X - x) - 9.6 + tip, 5), (xo + .46 * (y - 43) - 9.6) * .908, 5); };
      return cast(f, [x - 10.5, Math.min(-cw * s, 73 * s) - 1, -cw - 1, x + 10.5, Math.max(-cw * s, 73 * s) + 1, cw + 1], 2.1, 'forged', .04); };
    cyl.forEach(c => { const s = [0, 3].includes(c) ? 1 : -1; for (const o of [-1, 1]) forged.push(web(D.cylX[c] + o * 21.6, s, o)); });
    const m = U(forged);
    // ground surfaces with the factory 1.5 mm fillets
    const jour = (x0, x1, R, y) => { const f = 1.5, p = [[x0, R + 4], [x0, R + f]]; for (let k = 1; k <= 5; k++) { const a = k / 5 * PI / 2; p.push([x0 + f - f * cos(a), R + f - f * sin(a)]); } for (let k = 0; k <= 5; k++) { const a = k / 5 * PI / 2; p.push([x1 - f + f * sin(a), R + f - f * cos(a)]); } p.push([x1, R + 4]); return T(latheX(p, 64), 0, y, 0); };
    MAIN_X.slice(1, 4).forEach(x => ground.push(jour(x - 11.5, x + 11.5, Rm, 0)));
    ground.push(T(latheX([[-54.4, Rm - .8], [-53.6, Rm], [x0 + 10, Rm], [x0 + 11.5, Rm + 1.5], [x0 + 11.55, Rm + 4]], 64)));
    ground.push(latheX([[x4 - 11.55, Rm + 4], [x4 - 11.5, Rm + 1.5], [x4 - 10, Rm], [x4 + 9.9, Rm], [x4 + 11.5, Rm + 1.6], [x4 + 11.5, 40.6], [x4 + 12.4, 41.5], [330.4, 41.5], [331, 40.9]], 72));
    cyl.forEach(c => ground.push(jour(D.cylX[c] - 12, D.cylX[c] + 12, Rp, [0, 3].includes(c) ? r : -r)));
    ground.push(fin(latheX([[-107, 9.9], [-106.2, 10.75], [-85, 10.75], [-85, 14.1], [-84, 15], [-71.5, 15], [-71.5, Rd - .6], [-70.9, Rd], [-54.3, Rd]], 64).subtract(U(box(-71.6, fd, -30, -57, 30, 30), box(-71.6, -30, -30, -57, -fd, 30))), 'ground'));
    let cr = U(m, ...ground.map(g => fin(g, 'ground')));
    // drillings, flange holes, pilot bore, keyway, web plugs, centre thread
    const drill = []; cyl.forEach(c => { const y = [0, 3].includes(c) ? r : -r, x = D.cylX[c], sm = x + (c < 2 ? -.5 : .5) * D.pitch; drill.push(sweep([[sm, -Math.sign(y) * (Rm - 3), 0], [x, y + Math.sign(y) * (Rp + .5), 0]], 2.6, { n: 10 })); });
    MAIN_X.forEach(x => drill.push(cylZ(-Rm - 1, Rm + 1, 3, x, 0, 12)));
    for (let k = 0; k < 6; k++) { const a = k * 60 * RAD; drill.push(cylX(313, 332, 4.6, 35 * cos(a), 35 * sin(a), 16)); } drill.push(cylX(317, 332, 14.5), cylX(321, 332, 3, 35 * cos(.5), 35 * sin(.5), 12));
    drill.push(cylX(-108, -68, 6.05, 0, 0, 24), latheX([[-108, 8], [-105.6, 6]], 24)); drill.push(box(-108, 7.8, -2.55, -89, 14, 2.55));
    cr = cut(cr, fin(U(drill), 'ground'));
    // round plugs that close the oil drillings, seen on one flank of each web
    cyl.forEach(c => { const s = [0, 3].includes(c) ? 1 : -1; for (const o of [-1, 1]) { const px = D.cylX[c] + o * 20.5; const pz = (a, b, R) => cylZ(Math.min(a * s, b * s), Math.max(a * s, b * s), R, px, 30 * s, 24); cr = U(cut(cr, fin(pz(26, 40, 5.2), 'forged')), fin(pz(25.6, 28.8, 5.2), 'bronze')); } });
    add('crankshaft', { geo: cr, mot: { t: 'crank' } });
    add('crank_woodruff_key', { geo: fin(rbKey(), 'steel'), mot: { t: 'crank' } });
    function rbKey() { return exZ(poly([[-106.9, 7.85], [-89.1, 7.85], [-89.1, 12.6], [-90, 13.3], [-104.5, 13.3], [-106.9, 11.6]]), -2.5, 2.5, .3); } }

  // ---------------- rods: local frame, big end at origin, small end at +Y ----------------
  { const Lr = D.rod, W = D.d('connecting_rods', 'big_end_width') / 2, Rb = 24.004, zb = 29.5, rs = 11.75; // rs: bush outer radius
    // forged H-beam rod from exact outlines (z, y), so every edge stays clean: the outline in side view, bosses at both ends, a drafted pocket in each face
    const fillet = (c, r) => c.offset(r, 'Round', 2, 48).offset(-r, 'Round', 2, 48), land = .4; const beamO = L.poly([[-13, 12], [13, 12], [9.2, Lr - 6], [-9.2, Lr - 6]]);
    const bigO = L.roundCs(u2(circ(31, 0, 0, 96), L.roundCs(L.rect(-36.5, -26, 36.5, 13), 4)), 1.5), smallO = circ(16.2, 0, Lr, 72), all = fillet(u2(bigO, beamO, smallO), 10);
    const boss = (o, lim, w) => exX(fillet(u2(o, beamO), 10).intersect(lim), -w - land, w + land, 2);
    const web = [-1, 1].map(s => { const at = (x, d) => exX(h2(circ(8.4 + d, 0, 49.5, 32), circ(5.2 + d, 0, Lr - 28.5, 32)), Math.min(x, x + s * .05), Math.max(x, x + s * .05)); return L.Manifold.hull([at(s * 3.1, -1.2), at(s * 4.2, 0), at(s * 12, 1.6)]); });
    // four forged pockets per face, above and below the joint, leave a machined land at the joint line and round the bore
    const pk = (y, up) => [-1, 1].flatMap(sx => [-1, 1].map(sz => L.Manifold.hull([[y, 35.5], [y + up * 3, 40]].map(([a, b]) => L.Manifold.sphere(5.2, 28).translate([sx * (W + 1.5), a, sz * b])))));
    const body = fin(U(exX(all, -8.2, 8.2, 1.6), boss(bigO, L.rect(-40, -40, 40, 36), W), boss(smallO, L.rect(-40, Lr - 19, 40, Lr + 30), W - .6)).subtract(U(web, pk(9.5, 1))), 'forged');
    const sides = [fin(box(-30, -60, -60, -W, Lr + 40, 60), 'machIron'), fin(box(W, -60, -60, 30, Lr + 40, 60), 'machIron')];
    const mach = U(fin(U(cylX(-20, 20, Rb, 0, 0, 72), latheX([[-W - 1, Rb + 2.2], [-W + 1.2, Rb], [-W + 1.3, 0]], 72), latheX([[W - 1.3, 0], [W - 1.2, Rb], [W + 1, Rb + 2.2]], 72)), 'ground'), fin(cylX(-20, 20, rs, Lr, 0, 64), 'ground'), fin(box(-20, -60, -60, 20, 0, 60), 'machAl'), ...sides, ...[-zb, zb].map(z => fin(cylY(-1, 30, 4.55, 0, z, 16), 'ground')), ...[-zb, zb].map(z => fin(cylY(12, 26, 7.6, 0, z, 24), 'machIron')), fin(cylY(Lr + 8, Lr + 20, 2, 0, 0, 10), 'ground'));
    const rodG = cut(body, mach); add('connecting_rods', cyl.map(c => ({ geo: rodG, mot: { t: 'rod', c } })));
    const capO = fillet(u2(circ(30, 0, 0, 96), L.roundCs(L.rect(-36.5, -22, 36.5, 13), 4)), 5), rib = exX(L.roundCs(L.rect(-13, -33.5, 13, 0), 3), -6, 6, 1.6);
    const capB = fin(U(exX(capO, -W - land, W + land, 2), rib).subtract(U(pk(-9.5, -1))), 'forged');
    const cap = cut(capB, fin(U(cylX(-20, 20, Rb, 0, 0, 72), latheX([[-W - 1, Rb + 2.2], [-W + 1.2, Rb], [-W + 1.3, 0]], 72), latheX([[W - 1.3, 0], [W - 1.2, Rb], [W + 1, Rb + 2.2]], 72)), 'ground'), fin(box(-20, 0, -60, 20, 60, 60), 'machIron'), ...sides, ...[-zb, zb].map(z => fin(cylY(-40, 1, 4.55, 0, z, 16), 'ground')), ...[-zb, zb].map(z => fin(cylY(-40, -19, 7.9, 0, z, 24), 'machIron')));
    add('rod_caps', cyl.map(c => ({ geo: cap, mot: { t: 'rod', c } })));
    // M9 (a shop page for B6 and BP); round pressed-in heads as on the photo of the old rods from above
    const bt = fin(U(T(L.stud(9, 39, 'phosphate'), 0, -27, 0), latheY([[12, 7], [17.6, 7.2], [19, 6.2]], 32)), 'phosphate'); const nt = nut({ d: 9, af: D.d('rod_nuts', 'across_flats'), h: 7.4 });
    add('rod_bolts', cyl.flatMap(c => [-zb, zb].map(z => ({ geo: bt, at: tr(0, 0, z), mot: { t: 'rod', c } }))));
    add('rod_nuts', cyl.flatMap(c => [-zb, zb].map(z => ({ geo: nt, at: tr(0, -26.4, z), mot: { t: 'rod', c } }))));
    const shell = s => fin(ringX([[-8.5, 22.5], [8.5, 22.5], [8.5, 24], [-8.5, 24]], 72).intersect(box(-20, s > 0 ? .02 : -40, -40, 20, s > 0 ? 40 : -.02, 40)), 'machIron'); const su = shell(1), sd = shell(-1);
    add('rod_bearings', cyl.flatMap(c => [su, sd].map(g => ({ geo: g, mot: { t: 'rod', c } }))));
    const bush = fin(cut(ringX([[-10, 10.01], [10, 10.01], [10.4, 10.4], [10.4, rs], [-10.4, rs], [-10.4, 10.4]], 48), cylY(8, 14, 2, 0, 0, 10)), 'bronze'); add('piston_pin_bushes', cyl.map(c => ({ geo: bush, at: tr(0, Lr, 0), mot: { t: 'rod', c } }))); }

  // ---------------- pistons: local frame, pin centre at origin ----------------
  { const R = D.pistonD / 2, top = D.ch, bot = top - 55, g1 = top - 6, g2 = g1 - 1.53 - 3.6, g3 = g2 - 1.53 - 2.8; // skirt length set by the 67 mm counterweights
    const prof = [[bot, R - .25], [bot + 1, R], [g3 - 4.03, R], [g3 - 4.03, R - 3.6], [g3, R - 3.6], [g3, R - .15], [g2 - 1.53, R - .15], [g2 - 1.53, R - 3.7], [g2, R - 3.7], [g2, R - .2], [g1 - 1.53, R - .2], [g1 - 1.53, R - 3.7], [g1, R - 3.7], [g1, R - .25], [top - .6, R - .3], [top, R - .9]];
    let p = fin(latheY(prof, 96), 'machAl');
    const inner = cast(S.D(5, S.I(4, S.cyl([0, bot - 20, 0], [0, top - 12.5, 0], R - 5.2, 9), S.box(-31, bot - 30, -45, 31, 60, 45, 6)), S.cyl([-40, 0, 0], [-12.5, 0, 0], 15, 1), S.cyl([12.5, 0, 0], [40, 0, 0], 15, 1), S.box(-40, 0, -9, -12.5, 30, 9, 1), S.box(12.5, 0, -9, 40, 30, 9, 1)), [-40, bot - 5, -40, 40, top - 6, 40], 2.2, 'castAl');
    // full round skirt: a shallow flat panel round each pin bore, and the lower edge arched up under it (genuine B6 pistons in photos)
    const arch = roundCs(u2(h2(circ(6, -17, -15), circ(6, 17, -15), circ(6, -23, bot - 14), circ(6, 23, bot - 14))), 1), panel = roundCs(rect(-15.5, -13.6, 15.5, g3 - 5), 2);
    const side = s => U(fin(exX(arch, s > 0 ? 12 : -60, s > 0 ? 60 : -12), 'castAl'), fin(exX(panel, s > 0 ? 35.6 : -60, s > 0 ? 60 : -35.6), 'machAl'));
    // crown: shallow dish and four valve reliefs parallel to the valve heads
    const dish = fin(latheY([[top - 1.6, 27], [top - 1.4, 28.2], [top + 1, 30.6]], 72), 'machAl');
    const relief = []; for (const [inl, hd, ln] of [[true, D.valveIn, 0], [false, D.valveEx, 0]]) for (const s of [-1, 1]) { const u = valveUp(inl), b = valvePt(0, s, inl, V.bottom); const q = [b[0], b[1] - K.pinY(0, 0), b[2]]; const drop = D.d('pistons', 'valve_relief_travel'); const p0 = q.map((v, i) => v - u[i] * drop); relief.push(fin(cylY(0, 40, hd / 2 + 1.6, 0, 0, 48).transform(frameY(p0, u)), 'machAl')); }
    const pin = fin(cylX(-50, 50, D.pinD / 2 + .004), 'ground'); const clipG = [-1, 1].map(s => fin(ringX([[s * 30.4 - .8, 9], [s * 30.4 + .8, 9], [s * 30.4 + .8, 10.9], [s * 30.4 - .8, 10.9]], 48), 'ground'));
    const oil = []; for (let k = 0; k < 8; k++) { const a = (k + .5) * 45 * RAD; oil.push(sweep([[32 * cos(a), g3 - 2, 32 * sin(a)], [36 * cos(a), g3 - 2, 36 * sin(a)]], 1.4, { n: 8 })); }
    p = cut(p, inner, side(1), side(-1), dish, ...relief, pin, ...clipG, fin(U(oil), 'machAl'));
    // front mark: a dimple by the crown edge, and a raised F beside the pin bore
    p = cut(p, fin(latheY([[top - .9, .1], [top - .2, 1.1], [top + 1, 1.3]], 16).translate([-34, 0, 0]), 'castAl'));
    p = U(p, fin(U(box(-36.1, -9, 11, -35.4, -4.5, 11.7), box(-36.1, -5.2, 11, -35.4, -4.5, 13.6), box(-36.1, -7.2, 11, -35.4, -6.5, 13)), 'castAl'));
    add('pistons', cyl.map(c => ({ geo: p, mot: { t: 'piston', c } })));
    const gp = fin(cut(latheX([[-29.5, 8.9], [-28.6, D.pinD / 2], [28.6, D.pinD / 2], [29.5, 8.9]], 56), latheX([[-31, 6.6], [-24, 5.8], [24, 5.8], [31, 6.6]], 32)), 'ground'); add('piston_pins', cyl.map(c => ({ geo: gp, mot: { t: 'piston', c } })));
    const arc = []; for (let a = 25; a <= 335; a += 10) arc.push([0, 10.15 * cos(a * RAD), 10.15 * sin(a * RAD)]); const clip = fin(sweep(arc, .7, { n: 8 }), 'steel'); add('piston_pin_clips', cyl.flatMap(c => [-30.4, 30.4].map(x => ({ geo: clip, at: tr(x, 0, 0), mot: { t: 'piston', c, end: x > 0 ? 'rear' : 'front' } }))));
    const ring = (yTop, t, w, gap, ang, fn) => { const ro = D.bore / 2; const g = ringY([[yTop - t, ro - w], [yTop - t, ro - .08], [yTop - t + .1, ro], [yTop - .1, ro], [yTop, ro - .08], [yTop, ro - w]], 96); return fin(cut(g, T(box(0, yTop - t - 1, -gap / 2, 60, yTop + 1, gap / 2)).rotate([0, ang, 0])), fn); };
    const t2 = D.d('piston_ring_top', 'thickness'), r1 = ring(g1 - .02, t2, 3, .5, 120, 'ground'), r2 = ring(g2 - .02, t2, 3, .5, 60, 'machIron');
    add('piston_ring_top', cyl.map(c => ({ geo: r1, mot: { t: 'piston', c } }))); add('piston_ring_second', cyl.map(c => ({ geo: r2, mot: { t: 'piston', c } })));
    const railA = ring(g3 - .03, .55, 2.6, .6, 240, 'steel'), railB = ring(g3 - 3.4, .55, 2.6, .6, 300, 'steel'); const wav = []; for (let k = 0; k < 288; k++) { const a = k / 288 * 2 * PI; wav.push([(D.bore / 2 - 1.7) * cos(a), g3 - 1.99 + 1.02 * sin(a * 36), (D.bore / 2 - 1.7) * sin(a)]); } const spacer = fin(sweep(wav, .36, { n: 6, closed: true }), 'steel');
    add('piston_ring_oil', cyl.flatMap(c => [railA, spacer, railB].map(g => ({ geo: g, mot: { t: 'piston', c } })))); }

  // ---------------- camshafts: local frame, axis = X ----------------
  for (const inl of [true, false]) { const id = inl ? 'intake_camshaft' : 'exhaust_camshaft', J = D.camJ / 2, end = inl ? 300 : 285; const lobePts = K.lobe(inl, 144); const parts = [];
    // lobe outline comes straight from the lift curve; nose angle is measured from +Y towards +Z
    for (const c of cyl) { const a = K.lobeAngle(c, inl); const cs = new L.CrossSection([lobePts.map(([p, q]) => { const y = p * cos(a) - q * sin(a), z = p * sin(a) + q * cos(a); return [z, y]; })]); const o = cs.area() > 0 ? cs : new L.CrossSection([lobePts.map(([p, q]) => { const y = p * cos(a) - q * sin(a), z = p * sin(a) + q * cos(a); return [z, y]; }).reverse()]); for (const s of [-1, 1]) parts.push(fin(exX(o, D.cylX[c] + s * D.valveX - 7, D.cylX[c] + s * D.valveX + 7, .5), 'ground')); }
    const core = [[-84.5, 0], [-84.5, 11.4], [-83.9, 12], [-83, 12]]; parts.push(fin(latheX([[-84.5, 11.4], [-83.9, 12], [-82.9, 12], [-82.9, 16.4], [-82.3, 17], [-73, 17], [-72.4, 16.4], [-72.4, J - .4], [-72, J], [-54, J], [-53.6, J - .4]], 64), 'ground'));
    parts.push(fin(latheX([[-53.6, 11], [end - 1, 11], [end, 10]], 40), 'castIron')); for (const x of D.cylX) parts.push(fin(latheX([[x - 9.4, J - .5], [x - 8.9, J], [x + 8.9, J], [x + 9.4, J - .5]], 64), 'ground'));
    // cast hexagon to hold the cam while the pulley bolt is undone
    parts.push(fin(exX(hexCs(24), D.cylX[0] + 34, D.cylX[0] + 50, 1), 'castIron'));
    if (inl) parts.push(fin(latheX([[284, J - .6], [284.6, J], [299.4, J], [300, J - .6]], 56), 'ground'));
    let cam = U(parts); const ho = [cylX(-85, -48, 5.05, 0, 0, 20)]; if (inl) ho.push(box(294, -20, -2.6, 301, 20, 2.6)); ho.push(cylX(-85, end - 12, 2.4, 0, 0, 12)); cam = cut(cam, fin(U(ho), 'machIron'));
    cam = U(cam, fin(cylX(-88.5, -84, 2.5, 8.7, 0, 12), 'steel')); add(id, { geo: cam, mot: { t: 'cam', in: inl } }); }

  // ---------------- valves, springs, lifters ----------------
  // local frame: Y up the stem, origin at the underside of the head
  const valveG = (hd, stem, len) => { const R = hd / 2, q = stem / 2, p = [[0, R - .3], [.15, R], [1, R], [1 + 2.6, R - 2.6]]; const y0 = 3.6, r0 = R - 2.6, rf = 11; for (let k = 1; k <= 10; k++) { const t = k / 10; p.push([y0 + 17 * Math.pow(t, 1.35), q + (r0 - q) * Math.pow(1 - t, 2.4)]); } p.push([len - 6.4, q], [len - 6, q - .75], [len - 4.6, q - .75], [len - 4.2, q], [len - .5, q], [len, q - .5]); return latheY(p, 56); };
  const at = (v, inl, s) => frameY(valvePt(v.c, v.side, inl, s), valveUp(inl));
  for (const inl of [true, false]) { const n = inl ? 'intake' : 'exhaust', len = inl ? D.lenIn : D.lenEx, g = fin(valveG(inl ? D.valveIn : D.valveEx, inl ? D.stemIn : D.stemEx, len), inl ? 'steel' : 'grey'); add(n + '_valves', VALVES.map(v => ({ geo: g, at: at(v, inl, V.bottom), mot: { t: 'valve', c: v.c, in: inl } })));
    const sp = fin(coil(D.springH, D.d('intake_valve_springs', 'outer_diameter'), D.d('intake_valve_springs', 'wire'), D.d(n + '_valve_springs', 'coils'), { n: 12 }), 'phosphate'); add(n + '_valve_springs', VALVES.map(v => ({ geo: sp, at: at(v, inl, V.seat - 1.2), mot: { t: 'spring', c: v.c, in: inl, H: D.springH } }))); }
  const both = f => [true, false].flatMap(inl => VALVES.flatMap(v => f(v, inl)));
  const tip = inl => inl ? V.tipIn : V.tipEx, Rs = D.d('intake_valve_springs', 'outer_diameter') / 2;
  // keepers grip the groove 4.6-6 mm below the tip; retainer sits on the spring
  const kp = fin(cut(latheY([[-8.4, 3.55], [-3.4, 4.75], [-3.4, 4.2]], 32), latheY([[-9, 3.02], [-6.45, 3.02], [-6.05, 2.28], [-4.55, 2.28], [-4.15, 3.02], [-3, 3.02]], 32), box(-10, -10, -10, 10, 0, .15)), 'phosphate'), kp2 = kp.transform(L.rotY(PI));
  add('valve_keepers', both((v, inl) => [kp, kp2].map(g => ({ geo: g, at: at(v, inl, tip(inl)), mot: { t: 'valve', c: v.c, in: inl } }))));
  const yS = tip(true) - V.springTop; // spring top relative to the stem tip (negative = below)
  const ret = fin(cut(latheY([[-9.2, 6.6], [yS - .2, 7.6], [yS, 7.8], [yS, Rs - .1], [yS + .4, Rs + .15], [yS + 1.8, Rs + .15], [yS + 2.2, Rs - .3], [yS + 2.2, 6.4]], 48), latheY([[-10, 3.2], [-8.4, 3.57], [-3.4, 4.77], [1, 5.8]], 32)), 'phosphate');
  add('spring_retainers_upper', both((v, inl) => ({ geo: ret, at: at(v, inl, tip(inl)), mot: { t: 'valve', c: v.c, in: inl } })));
  const seatW = fin(latheY([[0, Rs + .15], [1.2, Rs + .15]], 48).subtract(cylY(-1, 3, 7.1, 0, 0, 24)), 'phosphate'); /* the hole lets the 13.6 mm stem seal through */ add('spring_seats_lower', both((v, inl) => ({ geo: seatW, at: at(v, inl, V.seat) })));
  // lifter: bucket with an oil groove and an inner plunger touching the stem tip
  { const R = D.lifterD / 2, H = D.lifterH, dT = V.tipIn - V.lifterTop, dTx = V.tipEx - V.lifterTop; const mk = depth => fin(cut(latheY([[-H, R - .5], [-H + .5, R], [-11, R], [-10.6, R - .5], [-8.6, R - .5], [-8.2, R], [-.6, R], [0, R - .6]], 64), ringY([[-H - 1, 0], [-H - 1, R - 1.6], [-5, R - 1.6], [-3.4, R - 3.2], [-3.4, 9], [-depth, 8.4], [-depth, 0]], 48), cylZ(-20, -R + 2, 1.1, 0, -9.6, 10)), 'ground'); const a = mk(dT), b = mk(dTx);
    add('hydraulic_lifters', both((v, inl) => ({ geo: inl ? a : b, at: at(v, inl, V.lifterTop), mot: { t: 'valve', c: v.c, in: inl } }))); }

  // ---------------- timing drive ----------------
  { const P = timing.path, bw = D.beltW / 2, X0 = -96, back = L.BELT_BACK || 2.6, N = 580, body = [];
    const pts = []; for (let i = 0; i < N; i++) { const q = P.at(i * P.length / N); pts.push(q); }
    const loop = o => pts.map(q => [q.z - sin(q.phi) * o, q.y + cos(q.phi) * o]); const outer = L.CrossSection.nonZero([loop(back).reverse()]), inner = L.CrossSection.nonZero([loop(-.75).reverse()]);
    const band = exX(outer.subtract(inner), X0 - bw, X0 + bw, 0); add('timing_belt', { geo: fin(band, 'rubber') });
    const th = []; for (let k = 0; k <= 10; k++) { const a = PI * k / 10; th.push([2.35 * cos(a), -1.15 - 2.05 * sin(a)]); } const tooth = fin(prism(new L.CrossSection([[[2.35, -.7], [-2.35, -.7], ...th.slice().reverse()]]).area() > 0 ? new L.CrossSection([[[2.35, -.7], [-2.35, -.7], ...th.slice().reverse()]]) : new L.CrossSection([[[2.35, -.7], [-2.35, -.7], ...th.slice().reverse()].reverse()]), D.beltW - 1, 0).transform([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]).translate([-bw + .5, 0, 0]), 'rubber');
    add('timing_belt', Array.from({ length: D.beltTeeth }, (_, i) => ({ geo: tooth, at: tr(X0, 0, 0), mot: { t: 'belt', i } })));
    // pulley tooth phase follows the belt: a gap must meet belt tooth i at theta = 0
    const phaseOf = (pi, teeth) => { const arc = P.arcs.find(a => a.i === pi), p = timing.pulleys[pi]; const i = Math.ceil(arc.s0 / D.beltPitch + 2), q = P.at(i * D.beltPitch); const a = Math.atan2(q.z - p.z, q.y - p.y); return a / (2 * PI / teeth); };
    const camPul = (pi, mark) => { const teeth = D.camTeeth, ro = D.d('intake_cam_pulley', 'outer_diameter') / 2, w = 12.4; const rim = toothOutline(teeth, D.beltPitch, ro, phaseOf(pi, teeth)).subtract(circ(48.5, 0, 0, 96)); const disc = [fin(exX(rim, -w, w, .5), 'sintered')];
      // six flat spokes with rounded windows, a tapered pad pressed into each
      const web = circ(49.5, 0, 0, 96).subtract(u2(Array.from({ length: 6 }, (_, k) => { const wdw = roundCs(poly([[25, -5.5], [45.6, -15.5], [48.2, 0], [45.6, 15.5], [25, 5.5]]).intersect(circ(46.4, 0, 0, 96)), 3.4); return wdw.rotate(k * 60 + 30 + 90); }))); disc.push(fin(exX(web, -4.5, 5.5, .8), 'sintered')); disc.push(fin(latheX([[-7, 21.4], [-6.2, 22.4], [10.5, 22.4], [11.5, 21.4]], 64), 'sintered'));
      let g = U(disc); const pads = Array.from({ length: 6 }, (_, k) => exX(roundCs(poly([[26.5, -2.1], [40, -3.4], [40, 3.4], [26.5, 2.1]]), 1.5).rotate(k * 60 + 90), -5, -3.6)); g = cut(g, fin(U(pads), 'sintered'), fin(U(cylX(-20, 20, 12.05, 0, 0, 40), cylX(-20, -5.8, 23.2 - .7)), 'machIron'), fin(cylX(-20, 20, 2.6, 8.7, 0, 12), 'machIron'));
      // I and E marks, factory figures B-73 and B-75: with the dowel up, the pulley's own letter is at the top and the other one 120 degrees round, towards the engine's middle.
      // A groove in the rim face and a raised letter on the spoke below it, both on the same radius. Letters read from the front with their tops outwards.
      const bar = (y0, z0, y1, z1) => box(-5.3, y0, z0, -4.4, y1, z1), I = U(bar(42.4, -.5, 47.4, .5), bar(42.4, -1.5, 43.3, 1.5), bar(46.5, -1.5, 47.4, 1.5)), E = U(bar(42.4, -1.6, 47.4, -.6), bar(42.4, -1.6, 43.4, 1.7), bar(44.4, -1.6, 45.4, 1.2), bar(46.4, -1.6, 47.4, 1.7));
      const at = a => m => m.rotate([a, 0, 0]), slot1 = () => box(-w - 1, 50, -.7, -w + .8, 56.5, .7), inl = mark > 0;
      return cut(U(g, fin(U(inl ? I : E, at(mark)(inl ? E : I)), 'zinc')), fin(U(slot1(), at(mark)(slot1())), 'zinc')); };
    const pi = camPul(2, 120), pe = camPul(3, -120); const cp = (g, inl) => ({ geo: g, at: tr(-96, 0, 0), mot: { t: 'cam', in: inl } }); add('intake_cam_pulley', cp(pi, true)); add('exhaust_cam_pulley', cp(pe, false));
    // washer sits in the hub recess at x = -101.8, bolt threads into the cam
    const cb = U(bolt({ d: 10, L: D.d('cam_pulley_bolts', 'length'), af: D.d('cam_pulley_bolts', 'across_flats'), finish: 'zincYellow', flange: 21 }), washerY(D.d('intake_cam_pulley', 'washer_diameter') - .6, 10.2, 3.4, 'zincYellow').translate([0, -3.4, 0])); const cbA = mul(tr(-105.2, 0, 0), L.rotZ(PI / 2)); add('cam_pulley_bolts', [true, false].map(inl => ({ geo: cb, at: cbA, mot: { t: 'cam', in: inl } })));
    // crank timing pulley
    const BC = D.d('crank_timing_pulley', 'bolt_circle') / 2, BOSS = { r: 15.4, lug: 18, w: 4.6, x: -112 };
    const ct = D.crankTeeth, cro = D.d('crank_timing_pulley', 'outer_diameter') / 2; let g = U(fin(exX(toothOutline(ct, D.beltPitch, cro, phaseOf(0, ct)), -109, -84.9, .5), 'sintered'), fin(latheX([[-84.95, 32], [-84.8, 33], [-84.4, 33], [-84.1, 32.4]], 72), 'sintered'));
    // centre boss with a wide lug at the key: photo of the pulley from the front. It carries the plates; how far it stands out is INFERRED. The 21 mm bolt seats on it
    g = U(g, fin(exX(u2(circ(BOSS.r, 0, 0, 72), rect(-BOSS.w, 0, BOSS.w, BOSS.lug)).intersect(circ(BOSS.lug, 0, 0, 72)), BOSS.x, -108, [.5, 0]), 'machIron'));
    g = cut(g, fin(U(cylX(-120, -80, 10.8, 0, 0, 48), cylX(-85.05, -82, 15.1), box(-120, 0, -2.6, -80, 13.4, 2.6)), 'machIron'), fin(U([52, 132, -56, -133].map(a => cylX(-120, -88, 3.05, BC * cos(a * RAD), BC * sin(a * RAD), 16)), [99, -109].map(a => cylX(-120, -80, 2.2, BC * cos(a * RAD), BC * sin(a * RAD), 16))), 'machIron'), fin(cylX(-86, -83, 1.7, 33.2, 0, 16), 'machIron')) /* timing notch in the rear flange, at the top with cylinder 1 at TDC: B-75 */; add('crank_timing_pulley', { geo: g, mot: { t: 'crank' } });
    const cbolt = bolt({ d: 12, L: D.d('crank_pulley_bolt', 'length_under_head'), af: D.d('crank_pulley_bolt', 'across_flats'), head: 9, flange: 30.6, special: true, finish: 'phosphate' }); add('crank_pulley_bolt', { geo: cbolt, at: mul(tr(BOSS.x, 0, 0), L.rotZ(PI / 2)), mot: { t: 'crank' } });
    const EYE = [19, 30], SPRING_PIN = [-79, 206, 26]; // lever eye from the tensioner's centre (y, z); fixed pin on the water pump
    // tensioner and idler: smooth steel rollers on sealed bearings
    const roll = (R, hub) => fin(cut(U(ringX([[-13, R - 3.4], [-12.4, R - .6], [-11.8, R], [11.8, R], [12.4, R - .6], [13, R - 3.4], [13, R - 5], [-13, R - 5]], 72), ringX([[-6, hub], [-6, R - 4], [-4, R - 4], [-4, hub]], 48), ringX([[4, hub], [4, R - 4], [6, R - 4], [6, hub]], 48))), 'steel');
    const tp = timing.pulleys[1], ip = timing.pulleys[4], Rt = D.tensD / 2, Ri = D.idlerD / 2; const spin = (p, R) => ({ t: 'spin', y: p.y, z: p.z, k: -timing.pulleys[0].r / R });
    add('tensioner_pulley', [{ geo: roll(Rt, 14.1), at: tr(-96, tp.y, tp.z), mot: spin(tp, tp.r) }, { geo: tensHub() }]); add('idler_pulley', [{ geo: roll(Ri, 14.1), at: tr(-96, ip.y, ip.z), mot: spin(ip, ip.r) }, { geo: fin(cut(latheX([[-101, 13], [-100, 14], [-86.6, 14], [-86.6, 15.5], [-83, 15.5]], 48).translate([0, ip.y, ip.z]), cylX(-120, -60, 5.1, ip.y, ip.z)), 'zinc') }]);
    function tensHub() { /* pear-shaped plate that runs out into the arm with the spring eye, a small forked tab on the other side: catalogue leaf n920 */ const fork = [[-19, 13], [-15, 18]].map(([z, y]) => L.slot(tp.z - 8, tp.y + 8, tp.z + z * 1.12, tp.y + y * 1.12, 2)), plate = roundCs(u2(h2(circ(19, tp.z, tp.y), circ(5.6, tp.z + EYE[1], tp.y + EYE[0])), h2(circ(17, tp.z, tp.y), circ(9, tp.z - 26, tp.y + 14)), fork), 1); return fin(cut(U(exX(plate, -82.9, -80, .4), cylX(-101, -82, 14, tp.y, tp.z)), exX(u2(Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * 1.35 * RAD, y = -14, z = 26; return circ(5.1, tp.z - 26 + z * cos(a) + y * sin(a), tp.y + 14 + y * cos(a) - z * sin(a), 40); })), -120, -60) /* slot is an arc about the plate's pivot lobe */, cylX(-90, -78, 2.2, tp.y + EYE[0], tp.z + EYE[1], 14)), 'zinc'); }
    const lb = bolt({ d: 10, L: 45, af: 14, flange: 21, finish: 'zinc' }); /* 99796-1045: M10x45 by the coding rule, inferred */ const face = mul(tr(-101, 0, 0), L.rotZ(PI / 2)); add('tensioner_lock_bolt', { geo: lb, at: mul(tr(0, tp.y, tp.z), face) }); add('idler_bolt', { geo: lb, at: mul(tr(0, ip.y, ip.z), face) });
    // extension spring in its sleeve, between the belt runs and nearly level: from the lever's eye to a pin on the water pump's top rail.
    // Place read from figures B-14, B-39 and B-75 by scaling on the distance between the two pulleys (about +-8 mm); free length 58.8 mm is factory (B-59).
    { const X0 = -90, a = [X0, tp.y + EYE[0], tp.z + EYE[1]], b = [X0, SPRING_PIN[1], SPRING_PIN[2]], d = L.nrm(b.map((v, i) => v - a[i])), H = Math.hypot(...b.map((v, i) => v - a[i])), w = .75, S = 13, E = H - 13, n = 22.25, pts = [];
      const arc = (cx, cy, r, f0, f1, m) => { for (let i = 0; i <= m; i++) { const f = f0 + (f1 - f0) * i / m; pts.push([cx + r * cos(f), cy + r * sin(f), 0]); } }; // local x = world x + 90, local y = along the spring
      pts.push([11, 5.5, 0]); arc(10, 2.4, 1, 0, -.5 * PI, 5); arc(6.3, 2.4, 1, -.5 * PI, -PI, 5); pts.push([5.2, 4.6, 0], [4.9, 8, -.4], [4.5, 11.4, -.8]);
      for (let i = 0; i <= n * 12; i++) { const u = i / (n * 12), f = u * n * 2 * PI; pts.push([4 * cos(f), S + u * (E - S), 4 * sin(f)]); }
      const R = 2.5 + w + .04; pts.push([-.9, E + 1.6, 3.9], [-.3, E + 3.6, 3.5]); for (let i = 0; i <= 14; i++) { const f = i / 14 * PI * 1.2; pts.push([0, H + R * sin(f), R * cos(f)]); }
      const sleeve = fin(L.latheY([[S + 6, 5.1], [S + 6, 6], [E - 6, 6], [E - 6, 5.1]], 32), 'rubber'); add('tensioner_spring', { geo: U(fin(sweep(pts, w, { n: 8 }), 'phosphate'), sleeve), at: frameY(a, d) }); } }
}
