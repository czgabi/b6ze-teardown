// Pure mechanism maths. Angles in degrees at the interface, millimetres everywhere.
// theta = crank angle, 0 at cylinder 1 top dead centre on its firing stroke. One cycle is 720 degrees.
// Axes: +X rearward, +Y up, +Z exhaust side. Positive rotation about +X is clockwise seen from the front.
const { sin, cos, sqrt, PI, atan2, hypot, abs } = Math;
export const RAD = PI / 180;
export const mod = (a, n) => ((a % n) + n) % n;

export const FIRING_ORDER = [1, 3, 4, 2];
// Crank angle at which each cylinder (index 0-3) fires.
export const FIRE_AT = [0, 540, 180, 360];
// Crankpin position relative to pin 1: pistons 1+4 and 2+3 move together.
export const PIN_AT = [0, 180, 180, 0];

export function makeKin(D) {
  const r = D.throw, L = D.rod;
  // --- slider-crank ---
  const crankpin = (th, c) => { const a = (th + PIN_AT[c]) * RAD; return { y: r * cos(a), z: r * sin(a) }; };
  const pinY = (th, c) => { const p = crankpin(th, c); return p.y + sqrt(L * L - p.z * p.z); };
  const crownY = (th, c) => pinY(th, c) + D.ch;
  const rodAngle = (th, c) => -Math.asin(crankpin(th, c).z / L); // tilt about X, big end to small end
  // --- cam profile ---
  // Factory events (crank degrees) and lobe height fix duration and lift. The curve between them is ours:
  // an acceleration curve with rounded steps, integrated twice. A flat follower gives the lobe contour directly.
  const ev = { io: D.spec('intake_valve_opens'), ic: D.spec('intake_valve_closes'), eo: D.spec('exhaust_valve_opens'), ec: D.spec('exhaust_valve_closes') };
  const durIn = 180 + ev.io + ev.ic, durEx = 180 + ev.eo + ev.ec;
  const clIn = durIn / 2 - ev.io;   // after gas-exchange TDC
  const clEx = durEx / 2 - ev.ec;   // before gas-exchange TDC
  const baseR = D.baseD / 2, lift = D.lobeH - D.baseD;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // The curve shape (ramp r, flank end c, blend w, nose half-width f, all in cam degrees) is fitted to the lift table Mazda declared for the
  // 1986 B6 with the same base circle, lobe height and events (spec cam_lift_curve). tests/mechanism.test.mjs holds it within the table's tolerance.
  function profile(durCrank, Lmax, { r, c, w, f }) {
    const half = durCrank / 4, end = half + r, N = 1200, h = end * RAD / N; // cam degrees
    const w1 = x => 1 - ss(f - w, f + w, x), w2 = x => ss(f - w, f + w, x) * (1 - ss(end - c, end, x));
    let i1 = 0, i2 = 0; for (let k = 0; k < N; k++) { const x = (k + .5) * end / N; i1 += w1(x) * h; i2 += w2(x) * h; }
    const q = i1 / i2; let v = 0, s = 0; const S = [0], V = [0], W = [-1];
    for (let k = 0; k < N; k++) { const a = -w1((k + .5) * end / N) + q * w2((k + .5) * end / N); s += v * h + a * h * h / 2; v += a * h; S.push(s); V.push(v); W.push(-w1((k + 1) * end / N) + q * w2((k + 1) * end / N)); }
    const A = Lmax / -s, best = { A, S: S.map(x => Lmax + x * A), V: V.map(x => x * A), W: W.map(x => x * A) };
    const at = (T, x) => { const u = abs(x) / end * N; if (u >= N) return 0; const i = u | 0, t = u - i; return T[i] * (1 - t) + T[i + 1] * t; };
    return { end, half, noseAccel: best.A, liftAt: x => Math.max(0, at(best.S, x)), velAt: x => at(best.V, x) * Math.sign(x), accAt: x => at(best.W, x), liftAtEvent: at(best.S, half) };
  }
  const profIn = profile(durIn, lift, { r: 7, c: 6, w: 3, f: 42 }), profEx = profile(durEx, D.spec('cam_lobe_height_exhaust') - D.baseD, { r: 8, c: 12, w: 3, f: 46 });
  // Cam angle from lobe centre for cylinder c. Cams turn at half crank speed.
  const camPhase = (th, c, intake) => { const centre = FIRE_AT[c] + 360 + (intake ? clIn : -clEx); return mod((th - centre) / 2 + 180, 360) - 180; };
  const valveLift = (th, c, intake) => (intake ? profIn : profEx).liftAt(camPhase(th, c, intake));
  const camAngle = th => th / 2;
  // Contact offset across the lifter equals d(lift)/d(cam angle) for a flat follower.
  const contactOffset = (th, c, intake) => (intake ? profIn : profEx).velAt(camPhase(th, c, intake));
  // Lobe outline, nose at angle 0, [x, y] with x along the nose.
  const lobe = (intake, n = 180) => { const p = intake ? profIn : profEx, out = []; for (let k = 0; k < n; k++) { const f = (k * 360 / n) - 180, a = f * RAD, R = baseR + p.liftAt(f), v = p.velAt(f); out.push([R * cos(a) - v * sin(a), R * sin(a) + v * cos(a)]); } return out; };
  // Direction from cam centre to lifter, as an angle from +Y towards +Z.
  const lifterDir = intake => intake ? 180 * RAD - D.tilt : 180 * RAD + D.tilt;
  // Static nose angle of the lobe for cylinder c on the cam at theta = 0 (angle from +Y towards +Z).
  const lobeAngle = (c, intake) => lifterDir(intake) + camPhase(0, c, intake) * RAD;
  const stroke4 = (th, c) => { const a = mod(th - FIRE_AT[c], 720); return a < 180 ? 'power' : a < 360 ? 'exhaust' : a < 540 ? 'intake' : 'compression'; };
  return { r, L, crankpin, pinY, crownY, rodAngle, valveLift, camPhase, camAngle, contactOffset, lobe, lobeAngle, lifterDir, stroke4, profIn, profEx, clIn, clEx, durIn, durEx, baseR, lift, events: ev };
}

// --- belt path: straight tangents and arcs round pulleys ---
// pulleys: [{z, y, r, dir}] in travel order, r at the belt's pitch line, dir +1 clockwise from the front, -1 the other way.
// Front view: z to the right, y up.
export function beltPath(P) {
  const n = P.length, seg = [], T = [];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], dz = b.z - a.z, dy = b.y - a.y, d = hypot(dz, dy), base = atan2(dy, dz);
    // travel unit u; the belt runs on the left of a clockwise pulley's centre when seen along travel
    const phi = base + Math.asin((b.dir * b.r - a.dir * a.r) / d), u = [cos(phi), sin(phi)], nL = [-u[1], u[0]];
    T.push({ p0: [a.z + nL[0] * a.dir * a.r, a.y + nL[1] * a.dir * a.r], p1: [b.z + nL[0] * b.dir * b.r, b.y + nL[1] * b.dir * b.r], phi, u });
  }
  let s = 0; const arcs = [];
  for (let i = 0; i < n; i++) {
    const prev = T[(i + n - 1) % n], t = T[i], p = P[i];
    // clockwise pulley: heading decreases by the wrap angle
    let turn = p.dir > 0 ? mod(prev.phi - t.phi, 2 * PI) : -mod(t.phi - prev.phi, 2 * PI);
    if (abs(turn) > 2 * PI - 1e-9) turn = 0;
    const len = abs(turn) * p.r; seg.push({ kind: 'arc', i, s0: s, len, p, phi0: prev.phi, turn, start: prev.p1 }); arcs.push({ i, wrap: abs(turn) / RAD, s0: s, len }); s += len;
    const l = hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1]); seg.push({ kind: 'line', s0: s, len: l, p0: t.p0, u: t.u, phi: t.phi }); s += l;
  }
  const length = s;
  // point on the pitch line and heading at distance q
  const at = q => { q = mod(q, length); let g = seg[seg.length - 1]; for (const x of seg) if (q < x.s0 + x.len) { g = x; break; } const k = q - g.s0;
    if (g.kind === 'line') return { z: g.p0[0] + g.u[0] * k, y: g.p0[1] + g.u[1] * k, phi: g.phi };
    const f = g.phi0 - Math.sign(g.turn) * k / g.p.r, nL = [-sin(f), cos(f)]; return { z: g.p.z + nL[0] * g.p.dir * g.p.r, y: g.p.y + nL[1] * g.p.dir * g.p.r, phi: f }; };
  return { length, at, arcs, seg };
}

export const BELT_BACK = 2.6; // pitch line to smooth back (INVENTED, typical of an 8 mm pitch belt)
export function timingDrive(D) {
  const rc = D.crankTeeth * D.beltPitch / (2 * PI), rk = D.camTeeth * D.beltPitch / (2 * PI);
  const tY = 173.35, iZ = 75.75, iY = 180.5; // INFERRED. Measured on the water pump: tensioner [y,z] [175,-74], idler [182.5,70], +/-4. There the belt path is 5.3 mm too long; this is the nearest set that closes on 145 teeth.
  // It also agrees with the B-76 front view ([173,-78] and [181,77], +/-6)
  const build = tz => [
    { id: 'crank', z: 0, y: 0, r: rc, dir: 1 }, { id: 'tensioner', z: tz, y: tY, r: D.tensD / 2 + BELT_BACK, dir: -1 },
    { id: 'intake', z: -D.camZ, y: D.camY, r: rk, dir: 1 }, { id: 'exhaust', z: D.camZ, y: D.camY, r: rk, dir: 1 },
    { id: 'idler', z: iZ, y: iY, r: D.idlerD / 2 + BELT_BACK, dir: -1 }];
  const want = D.beltTeeth * D.beltPitch; let lo = -110, hi = -45; // the tensioner slides until the belt closes
  const f = z => beltPath(build(z)).length - want;
  if (f(lo) * f(hi) > 0) return { pulleys: build(-73), path: beltPath(build(-73)), want, closed: false, range: [f(lo), f(hi)] };
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) * f(lo) <= 0) hi = m; else lo = m; }
  const pulleys = build((lo + hi) / 2); return { pulleys, path: beltPath(pulleys), want, closed: true };
}
