// Solid modelling helpers on top of manifold-3d. Engine axes: X rearward, Y up, Z exhaust side. Millimetres.
import Module from 'manifold-3d'; import { standard, once, note } from './fasteners.mjs';
export const wasm = await Module(); wasm.setup();
export const { Manifold, CrossSection, Mesh } = wasm;
const { PI, sin, cos, sqrt, hypot, abs, min, max } = Math; export const RAD = PI / 180;

// ---- finishes: every surface remembers whether it was cast, machined, plated... ----
export const FINISHES = ['castAl', 'machAl', 'castIron', 'machIron', 'forged', 'ground', 'steel', 'phosphate', 'zincYellow', 'zinc', 'rubber', 'plastic', 'sintered', 'blackPaint', 'copper', 'bronze', 'exhaust', 'aluminised', 'ceramic', 'gasket', 'yellow', 'filterPaint', 'mls', 'baffle', 'friction', 'greenPrint', 'brass', 'grey'];
export const finishOf = new Map(), sdfOf = new Map();
export const fin = (m, name) => { const k = FINISHES.indexOf(name); if (k < 0) throw new Error('finish ' + name); const o = m.asOriginal(); finishOf.set(o.originalID(), k); return o; };

export const U = (...a) => Manifold.union(a.flat().filter(Boolean));
export const cut = (a, ...b) => a.subtract(U(...b));
export const T = (m, x = 0, y = 0, z = 0) => m.translate([x, y, z]);
const seg = r => max(12, min(96, Math.round(8 + 6.5 * sqrt(r)) & ~3));
export const segs = seg;

// ---- 2D ----
export const poly = pts => new CrossSection([pts]);
export const circ = (r, x = 0, y = 0, n) => CrossSection.circle(r, n || seg(r)).translate(x, y);
export const rect = (x0, y0, x1, y1) => CrossSection.square([x1 - x0, y1 - y0]).translate(x0, y0);
export const u2 = (...a) => CrossSection.union(a.flat().filter(Boolean));
export const h2 = (...a) => CrossSection.hull(a.flat());
export const roundCs = (c, r) => c.offset(-r, 'Round', 2, 24).offset(2 * r, 'Round', 2, 24).offset(-r, 'Round', 2, 24);
export const slot = (x0, y0, x1, y1, r) => h2(circ(r, x0, y0), circ(r, x1, y1));
export const hexCs = af => CrossSection.circle(af / sqrt(3), 6);
export const ring2 = (ro, ri, x = 0, y = 0) => circ(ro, x, y).subtract(circ(ri, x, y));

// ---- extrusions with real chamfers ----
// Extrude a cross-section along +Z from 0 to h with a chamfer b on both ends (or [bottom, top]).
export function prism(cs, h, b = 0) {
  const [b0, b1] = Array.isArray(b) ? b : [b, b];
  if (!b0 && !b1) return Manifold.extrude(cs, h);
  const P = cs.simplify(0.01).toPolygons().filter(p => p.length > 2);
  const inset = p => { const n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n];
    let e1 = [q[0] - a[0], q[1] - a[1]], e2 = [c[0] - q[0], c[1] - q[1]]; const l1 = hypot(...e1), l2 = hypot(...e2);
    const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2]; const k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; const s = 1 / max(k, .35);
    return [(n1[0] + n2[0]) * s, (n1[1] + n2[1]) * s]; }); };
  const V = [], F = []; const N = P.reduce((a, p) => a + p.length, 0);
  const lev = [], raw = P.map(inset), B = max(b0, b1), sgn = q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], c = q[(i + 1) % q.length]; s += a[0] * c[1] - c[0] * a[1]; } return s / 2; };
  // the chamfer is made shallower where an edge is too short for it: a folded outline would close slots with a flat face
  const K = P.map(p => p.map(() => 1)), at = k => P.map((p, i) => p.map((q, j) => [q[0] + raw[i][j][0] * k * K[i][j], q[1] + raw[i][j][1] * k * K[i][j]]));
  for (let pass = 0; pass < 24; pass++) { let bad = 0; const Q = at(B); P.forEach((p, i) => p.forEach((q, j) => { const l = (j + 1) % p.length; if ((p[l][0] - q[0]) * (Q[i][l][0] - Q[i][j][0]) + (p[l][1] - q[1]) * (Q[i][l][1] - Q[i][j][1]) <= 0) { K[i][j] *= .7; K[i][l] *= .7; bad++; } })); if (!bad) break; }
  const simple = () => { const Q = at(B); return Math.abs(Q.reduce((s, q) => s + sgn(q), 0) - new CrossSection(Q, 'Positive').area()) < .02 + 1e-5 * Math.abs(cs.area()); };
  let tries = 0; while (tries < 8 && !simple()) { K.forEach(k => k.forEach((v, j) => { k[j] = v * .6; })); tries++; } if (process.env.PRISM) { const lo = Math.min(...K.flat()); if (lo < 1) console.log('PRISM', tries, lo.toFixed(2), new Error().stack.split('\n').filter(x => x.includes('groups')).slice(0, 1).join('').replace(/.*groups./, '')); }
  const off = raw.map((r, i) => r.map((q, j) => [q[0] * K[i][j], q[1] * K[i][j]]));
  if (b0) lev.push([0, b0]); lev.push([b0, 0]); lev.push([h - b1, 0]); if (b1) lev.push([h, b1]);
  for (const [z, k] of lev) P.forEach((p, i) => p.forEach((q, j) => V.push(q[0] + off[i][j][0] * k, q[1] + off[i][j][1] * k, z)));
  for (let l = 0; l < lev.length - 1; l++) { let s = 0; for (const p of P) { const n = p.length; for (let j = 0; j < n; j++) { const a = l * N + s + j, b = l * N + s + (j + 1) % n, c = a + N, d = b + N; F.push(a, b, d, a, d, c); } s += n; } }
  const capPts = k => P.map((p, i) => p.map((q, j) => [q[0] + off[i][j][0] * k, q[1] + off[i][j][1] * k]));
  for (const t of wasm.triangulate(capPts(b0))) F.push(t[0], t[2], t[1]);
  const top = (lev.length - 1) * N; for (const t of wasm.triangulate(capPts(b1))) F.push(top + t[0], top + t[1], top + t[2]);
  try { const m = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); if (m.status() === 'NoError' && m.volume() > 0) return m; } catch { }
  return Manifold.extrude(cs, h); // a chamfer that will not close falls back to a plain edge
}
// cross-section drawn as (z, y), extruded along X from x0 to x1
const MX = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]; // a->z, b->y, c->x
export const exX = (cs, x0, x1, b = 0) => prism(cs, x1 - x0, b).transform(MX).translate([x0, 0, 0]);
// cross-section drawn as (x, z), extruded along Y
const MY = [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1];
export const exY = (cs, y0, y1, b = 0) => prism(cs, y1 - y0, b).transform(MY).translate([0, y0, 0]);
// cross-section drawn as (x, y), extruded along Z
export const exZ = (cs, z0, z1, b = 0) => prism(cs, z1 - z0, b).translate([0, 0, z0]);

// ---- turned parts: profile [[position along axis, radius], ...], closed to the axis ----
export function lathe(prof, n) { const R = max(...prof.map(p => p[1])); const pts = prof.map(([h, r]) => [r, h]); pts.push([0, prof[prof.length - 1][0]], [0, prof[0][0]]);
  const clean = pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  let cs = new CrossSection([clean]); if (cs.area() < 1e-9) cs = new CrossSection([clean.reverse()]); return Manifold.revolve(cs, n || seg(R)); } // axis Z
export function latheRing(pts, n) { let cs = CrossSection.nonZero([pts.map(([h, r]) => [r, h])]); if (cs.isEmpty() || cs.area() < 1e-9) cs = CrossSection.nonZero([pts.map(([h, r]) => [r, h]).reverse()]); return Manifold.revolve(cs, n || seg(max(...pts.map(p => p[1])))); }
const ZX = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]; // Z axis -> X axis (proper rotation)
const ZY = [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]; // Z axis -> Y axis (proper rotation)
export const toX = m => m.transform(ZX), toY = m => m.transform(ZY);
export const latheX = (p, n) => toX(lathe(p, n)), latheY = (p, n) => toY(lathe(p, n));
export const ringX = (p, n) => toX(latheRing(p, n)), ringY = (p, n) => toY(latheRing(p, n));
export const cylX = (x0, x1, r, y = 0, z = 0, n) => T(toX(Manifold.cylinder(x1 - x0, r, r, n || seg(r))), x0, y, z);
export const cylY = (y0, y1, r, x = 0, z = 0, n) => T(toY(Manifold.cylinder(y1 - y0, r, r, n || seg(r))), x, y0, z);
export const cylZ = (z0, z1, r, x = 0, y = 0, n) => T(Manifold.cylinder(z1 - z0, r, r, n || seg(r)), x, y, z0);
export const box = (x0, y0, z0, x1, y1, z1) => T(Manifold.cube([x1 - x0, y1 - y0, z1 - z0]), x0, y0, z0);
export const rbox = (x0, y0, z0, x1, y1, z1, r) => { const c = []; for (const x of [x0 + r, x1 - r]) for (const y of [y0 + r, y1 - r]) for (const z of [z0 + r, z1 - r]) c.push(T(Manifold.sphere(r, 12), x, y, z)); return Manifold.hull(c); };

// ---- matrices (column major) ----
export const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
export const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const rotX = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const rotY = a => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const rotZ = a => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const nrm = v => { const l = hypot(...v); return v.map(x => x / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export { nrm, crs };
// frame whose local +Y points along d, placed at p. hint fixes the spin.
export const frameY = (p, d, hint = [1, 0, 0]) => { const y = nrm(d); let x = hint; if (abs(y[0] * x[0] + y[1] * x[1] + y[2] * x[2]) > .95) x = [0, 0, 1]; const z = nrm(crs(x, y)); x = crs(y, z); return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; };
// turn a part built along local +Y into place
export const place = (m, p, d, hint) => m.transform(frameY(p, d, hint));

// ---- sweeps ----
export function spline(pts, n = 12) { const out = [], P = i => pts[max(0, min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
  out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } out.push(pts[pts.length - 1]); return out; }
// polyline with rounded corners of radius r
export function bend(pts, r, n = 7) { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; const u = nrm(a.map((v, j) => v - b[j])), w = nrm(c.map((v, j) => v - b[j])); const la = hypot(...a.map((v, j) => v - b[j])), lc = hypot(...c.map((v, j) => v - b[j]));
  const co = u[0] * w[0] + u[1] * w[1] + u[2] * w[2], th = Math.acos(max(-1, min(1, co))); if (PI - th < .02) { out.push(b); continue; } const rr = Array.isArray(r) ? r[i - 1] : r; const d = min(rr / Math.tan(th / 2), la * .49, lc * .49);
  const p0 = b.map((v, j) => v + u[j] * d), p1 = b.map((v, j) => v + w[j] * d); const R = d * Math.tan(th / 2), m = nrm(u.map((v, j) => v + w[j])), o = b.map((v, j) => v + m[j] * hypot(R, d)); const e0 = p0.map((v, j) => v - o[j]), e1 = p1.map((v, j) => v - o[j]), A = Math.acos(max(-1, min(1, (e0[0] * e1[0] + e0[1] * e1[1] + e0[2] * e1[2]) / (R * R))));
  for (let k = 0; k <= n; k++) { const t = k / n; const s0 = sin((1 - t) * A) / sin(A), s1 = sin(t * A) / sin(A); out.push(o.map((v, j) => v + e0[j] * s0 + e1[j] * s1)); } } out.push(pts[pts.length - 1]); return out; }
// circular (or custom) section along a path; r may be a function of 0..1; closed joins the ends
export function sweep(path, r, { n = 16, closed = false, section = null, up = null } = {}) {
  const M = path.length, V = [], F = []; const rr = typeof r === 'function' ? r : () => r; let nx = null; const K = section ? section.length : n;
  const tan = i => { const a = closed ? path[(i + M - 1) % M] : path[max(0, i - 1)], b = closed ? path[(i + 1) % M] : path[min(M - 1, i + 1)]; return nrm(b.map((v, j) => v - a[j])); };
  for (let i = 0; i < M; i++) { const t = tan(i); if (up) { nx = nrm(crs(up, t)); } else { if (!nx) nx = abs(t[1]) < .9 ? nrm(crs([0, 1, 0], t)) : nrm(crs([1, 0, 0], t)); const d = nx[0] * t[0] + nx[1] * t[1] + nx[2] * t[2]; nx = nrm(nx.map((v, j) => v - t[j] * d)); } const ny = crs(t, nx), R = rr(i / (M - 1));
    for (let k = 0; k < K; k++) { const a = 2 * PI * k / n, [u, v] = section ? section[k] : [cos(a) * R, sin(a) * R]; V.push(...path[i].map((q, j) => q + nx[j] * u + ny[j] * v)); } }
  const L = closed ? M : M - 1; for (let i = 0; i < L; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K, c = ((i + 1) % M) * K + k, d = ((i + 1) % M) * K + (k + 1) % K; F.push(a, b, d, a, d, c); }
  if (!closed) { if (section) { for (const t of wasm.triangulate([section])) { F.push(t[0], t[2], t[1]); const e = (M - 1) * K; F.push(e + t[0], e + t[1], e + t[2]); } } else for (let k = 1; k < K - 1; k++) { F.push(0, k + 1, k); const e = (M - 1) * K; F.push(e, e + k, e + k + 1); } }
  const m = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); if (m.status() !== 'NoError') throw new Error('sweep ' + m.status()); return m.volume() < 0 ? new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F.map((_, i) => F[i - i % 3 + [0, 2, 1][i % 3]])) })) : m; }
export const tube = (path, ro, ri, o) => { const a = sweep(path, ro, o); const ext = (p, q) => { const d = nrm(p.map((v, j) => v - q[j])); return p.map((v, j) => v + d[j] * .5); }; const q = [ext(path[0], path[1]), ...path.slice(1, -1), ext(path[path.length - 1], path[path.length - 2])]; return a.subtract(sweep(q, ri, o)); };
// coil spring along +Y from 0 to H, closed flat ends
export function coil(H, od, wire, turns, { closerEnd = true, n = 8 } = {}) { const R = od / 2 - wire / 2, P = [], N = Math.round(turns * 28); for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * 2 * PI; const e = 1 / turns; let y; const flat = wire * .5; // dead coils at both ends
  const f = t < e ? 0 : t > 1 - e ? 1 : (t - e) / (1 - 2 * e); const g = closerEnd ? f * (0.72 + 0.28 * f) : f; y = flat + wire * 1.02 * min(1, t / e) + (H - 2 * flat - 2 * wire * 1.02) * g + wire * 1.02 * max(0, (t - 1 + e) / e); P.push([R * cos(a), y, R * sin(a)]); } return sweep(P, wire / 2, { n }); }

// ---- sculpted castings from distance fields ----
// f(x, y, z) is negative inside. Normals later come from f itself, so castings stay smooth.
export function cast(f, b, edge, finish, tol = .03) { tol = max(tol, .055); const [x0, y0, z0, x1, y1, z1] = b; const m = Manifold.levelSet(p => -f(p[0], p[1], p[2]), { min: [x0, y0, z0], max: [x1, y1, z1] }, edge, 0, -1); if (m.status() !== 'NoError' || m.isEmpty()) throw new Error('cast failed ' + m.status()); const o = fin(m.simplify(tol), finish); sdfOf.set(o.originalID(), f); return o; }
export const S = {
  box: (x0, y0, z0, x1, y1, z1, r = 3) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r, hz = (z1 - z0) / 2 - r; return (x, y, z) => { const a = abs(x - cx) - hx, b = abs(y - cy) - hy, c = abs(z - cz) - hz; const A = max(a, 0), B = max(b, 0), C = max(c, 0); return sqrt(A * A + B * B + C * C) + min(max(a, b, c), 0) - r; }; },
  cap: (a, b, r0, r1 = r0) => { const d = b.map((v, i) => v - a[i]), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; const t = max(0, min(1, (px * d[0] + py * d[1] + pz * d[2]) / dd)); const ex = px - d[0] * t, ey = py - d[1] * t, ez = pz - d[2] * t; return sqrt(ex * ex + ey * ey + ez * ez) - (r0 + (r1 - r0) * t); }; },
  // cylinder between two points with rounded rims
  cyl: (a, b, r, e = 1.5) => { const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L]; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; const h = px * u[0] + py * u[1] + pz * u[2]; const q = sqrt(max(0, px * px + py * py + pz * pz - h * h)); const A = q - r + e, B = abs(h - L / 2) - L / 2 + e; const C = max(A, 0), D = max(B, 0); return sqrt(C * C + D * D) + min(max(A, B), 0) - e; }; },
  plane: (nx, ny, nz, d) => (x, y, z) => x * nx + y * ny + z * nz - d,
  // smooth union with fillet radius k
  U: (k, ...fs) => { fs = fs.flat().filter(Boolean); return (x, y, z) => { let d = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y, z); const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; }; },
  I: (k, ...fs) => { fs = fs.flat().filter(Boolean); return (x, y, z) => { let d = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y, z); if (!k) { d = max(d, e); continue; } const h = max(k - abs(d - e), 0) / k; d = max(d, e) + h * h * k * .25; } return d; }; },
  D: (k, a, ...fs) => { const b = S.U(max(k, .01), ...fs); return (x, y, z) => { const d = a(x, y, z), e = -b(x, y, z); if (!k) return max(d, e); const h = max(k - abs(d - e), 0) / k; return max(d, e) + h * h * k * .25; }; },
  off: (f, t) => (x, y, z) => f(x, y, z) - t,
  // smooth chain of round-ended segments with a radius per point
  path: (pts, r, k = 6) => S.U(k, pts.slice(1).map((p, i) => S.cap(pts[i], p, Array.isArray(r) ? r[i] : r, Array.isArray(r) ? r[i + 1] : r))),
};

// ---- fasteners. Built along +Y: seat at y = 0, head above, shank below. ----
export const pitchOf = d => d <= 4.5 ? .7 : d <= 5.5 ? .8 : d <= 7 ? 1 : d < 11 ? 1.25 : 1.5; // M6x1.0, M8x1.25, M10x1.25, M11 and M12x1.5: factory table TD-12, Elring for the M11 head bolts
const threadProfile = (y0, y1, d) => { const P = pitchOf(d), n = Math.max(1, Math.round((y1 - y0) / P)), h = (y1 - y0) / n, o = []; for (let i = 0; i < n; i++) o.push([y0 + i * h, d / 2 - .02], [y0 + (i + .5) * h, d / 2 - P * .54]); return o; };
// Standard heads come from the shared catalogue; pass special: true for a head the engine really has different.
export function bolt(a) { const s = a.special ? null : standard('bolt', a), b = s ? { ...a, af: s.s, k: s.k, ...(a.flange ? { flange: s.dc, c: s.c } : {}) } : a; note('bolt', b, !!s); return once('bolt', b, () => makeBolt(b)); }
export function nut(a) { const s = a.special ? null : standard('nut', a), b = s ? { ...a, af: s.s, h: s.m, ...(a.flange ? { flange: s.dc, c: s.c } : {}) } : a; note('nut', b, !!s); return once('nut', b, () => makeNut(b)); }
function makeBolt({ d, L, af, k = 0, c: fc = 0, head = d * .65, flange = 0, washer = 0, finish = 'phosphate', headFinish, thread = true, pointed = true, twelve = false }) {
  const parts = []; let hexC = hexCs(af); if (twelve) hexC = hexC.add(hexC.rotate(30));
  const fh = flange ? max(1.2, d * .18) : 0; if (k) head = k - fh; const fe = fc || fh * .7, ft = fc ? fc + max(.4, (flange - af) * .16) : fh * 1.6; const hx = prism(hexC, head + fh, 0).intersect(lathe([[0, af * .62], [head + fh - af * .07, af * .62], [head + fh, af * .49]], 36)); parts.push(toY(hx));
  if (flange) parts.push(latheY([[0, flange / 2 - .3], [.3, flange / 2], [fe, flange / 2], [ft, af / 2]], 32));
  if (washer) parts.push(latheY([[0, washer / 2], [1.4, washer / 2]], 32));
  const c = pitchOf(d) * .9, prof = [[-L, d / 2 - c]]; const top = -min(L * .35, d * 1.2); if (thread) prof.push(...threadProfile(-L + c, top, d)); prof.push([top, d / 2 - .02], [0.01, d / 2 - .02]);
  parts.push(latheY(prof, 12)); return fin(U(parts), finish); }
function makeNut({ d, af, c: fc = 1.4, h = d * .85, flange = 0, finish = 'phosphate' }) { const m = toY(prism(hexCs(af), h, 0).intersect(lathe([[0, af * .56], [af * .035, af * .6], [h - af * .06, af * .62], [h, af * .49]], 36))); return fin(cut(flange ? U(m, latheY([[0, flange / 2], [fc, flange / 2], [fc + max(.4, (flange - af) * .16), af / 2]], 32)) : m, cylY(-1, h + 1, d / 2 + .03, 0, 0, 20)), finish); }
export const washerY = (od, id, t, finish = 'steel') => once('washer', [od, id, t, finish], () => fin(latheRing([[0, id / 2], [0, od / 2 - .25], [.25, od / 2], [t - .25, od / 2], [t, od / 2 - .25], [t, id / 2]], 40).transform(ZY), finish));
export const stud = (d, L, finish = 'steel') => once('stud', [d, L, finish], () => { const c = pitchOf(d) * .9, prof = [...threadProfile(0, L - c, d), [L - c, d / 2 - .02], [L, d / 2 - c]]; return fin(latheY(prof, 16), finish); });

// ---- toothed pulley outline, round teeth ----
export function toothOutline(teeth, pitch, ro, phase = 0) { let c = circ(ro, 0, 0, teeth * 4); const g = []; const R = teeth * pitch / (2 * PI); for (let i = 0; i < teeth; i++) { const a = (i + phase) * 2 * PI / teeth; g.push(circ(pitch * .315, (R - .9) * sin(a), (R - .9) * cos(a), 12)); } return c.subtract(u2(g)); }

// ---- mesh export: crease-aware normals, castings use their own field gradient ----
export function toMesh(m, crease = 33) {
  const g = m.getMesh(), np = g.numProp, vp = g.vertProperties, tv = g.triVerts, nT = tv.length / 3; const map = new Uint32Array(vp.length / np).map((_, i) => i); if (g.mergeFromVert) for (let i = 0; i < g.mergeFromVert.length; i++) map[g.mergeFromVert[i]] = g.mergeToVert[i];
  const P = i => [vp[i * np], vp[i * np + 1], vp[i * np + 2]]; const tri = new Uint32Array(tv.length).map((_, i) => map[tv[i]]);
  const fn = new Float32Array(nT * 3), ang = new Float32Array(nT * 3), fk = new Uint8Array(nT), oid = new Uint32Array(nT);
  for (let r = 0; r < g.runOriginalID.length; r++) { const id = g.runOriginalID[r], k = finishOf.get(id); if (k === undefined && g.runIndex[r + 1] > g.runIndex[r]) throw new Error('surface without a finish'); for (let t = g.runIndex[r] / 3; t < g.runIndex[r + 1] / 3; t++) { fk[t] = k; oid[t] = id; } }
  const inc = new Map(), alt = new Float32Array(nT), long = new Uint8Array(nT);
  for (let t = 0; t < nT; t++) { const a = P(tri[t * 3]), b = P(tri[t * 3 + 1]), c = P(tri[t * 3 + 2]); const n = crs(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])); const l = hypot(...n) || 1; for (let i = 0; i < 3; i++) fn[t * 3 + i] = n[i] / l; const Q = [a, b, c]; let best = 0; for (let i = 0; i < 3; i++) { const e = hypot(...Q[(i + 1) % 3].map((v, j) => v - Q[i][j])); if (e > best) { best = e; long[t] = i; } } alt[t] = best ? l / best : 0; for (let i = 0; i < 3; i++) { const u = Q[(i + 1) % 3].map((v, j) => v - Q[i][j]), w = Q[(i + 2) % 3].map((v, j) => v - Q[i][j]); const d = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / ((hypot(...u) * hypot(...w)) || 1); ang[t * 3 + i] = Math.acos(max(-1, min(1, d))); const v = tri[t * 3 + i]; let L = inc.get(v); if (!L) inc.set(v, L = []); L.push(t * 3 + i); } }
  // slivers left by booleans have unreliable normals: they borrow one from the neighbour across their longest edge, and never vote
  { const edge = new Map(); for (let t = 0; t < nT; t++) for (let i = 0; i < 3; i++) edge.set(tri[t * 3 + i] * 4294967 + tri[t * 3 + (i + 1) % 3], t); for (let t = 0; t < nT; t++) if (alt[t] < .02) { let s = t, k = 0; while (alt[s] < .02 && k++ < 12) { const i = long[s], o = edge.get(tri[s * 3 + (i + 1) % 3] * 4294967 + tri[s * 3 + i]); if (o === undefined || o === t) break; s = o; } if (alt[s] >= .02) for (let i = 0; i < 3; i++) fn[t * 3 + i] = fn[s * 3 + i]; } }
  // flat facets (connected coplanar triangles). Their area weights the averaging, so a big flat face stays flat beside a small chamfer;
  // points cut into the middle of a facet of a round surface get a normal interpolated between the facet's smooth edges, which keeps bores streak-free.
  const cc = cos(crease * RAD), grp = new Int32Array(nT).fill(-1), gA = [], gE = [], nb = new Int32Array(nT * 3).fill(-1); { const edge = new Map(); for (let t = 0; t < nT; t++) for (let i = 0; i < 3; i++) edge.set(tri[t * 3 + i] * 4294967 + tri[t * 3 + (i + 1) % 3], t); for (let t = 0; t < nT; t++) for (let i = 0; i < 3; i++) { const o = edge.get(tri[t * 3 + (i + 1) % 3] * 4294967 + tri[t * 3 + i]); if (o !== undefined) nb[t * 3 + i] = o; }
    const dt = (s, o) => fn[s * 3] * fn[o * 3] + fn[s * 3 + 1] * fn[o * 3 + 1] + fn[s * 3 + 2] * fn[o * 3 + 2], area = t => { const [a, b, c] = [0, 1, 2].map(i => P(tri[t * 3 + i])); return hypot(...crs(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i]))) / 2; };
    for (let t = 0; t < nT; t++) { if (grp[t] >= 0) continue; const g = gA.length; gA.push(0); gE.push([]); const st = [t]; grp[t] = g; while (st.length) { const s = st.pop(); gA[g] += area(s); for (let i = 0; i < 3; i++) { const o = nb[s * 3 + i]; if (o >= 0 && grp[o] < 0 && dt(t, o) > .99995) { grp[o] = g; st.push(o); } } } }
    for (let t = 0; t < nT; t++) for (let i = 0; i < 3; i++) { const o = nb[t * 3 + i]; if (o >= 0 && grp[o] !== grp[t] && oid[o] === oid[t] && dt(t, o) >= cc) { const p = P(tri[t * 3 + i]), q = P(tri[t * 3 + (i + 1) % 3]), l = hypot(...q.map((v, j) => v - p[j])); if (l < .02) continue; const wa = gA[grp[t]], wb = gA[grp[o]]; const n = [0, 1, 2].map(j => fn[t * 3 + j] * wa + fn[o * 3 + j] * wb), ln = hypot(...n) || 1; gE[grp[t]].push({ p, d: q.map((v, j) => (v - p[j]) / l), n: n.map(x => x / ln) }); } } }
  const lineDist = (e, p) => { const w = p.map((v, j) => v - e.p[j]); return hypot(...crs(w, e.d)); };
  const key = new Map(), pos = [], nor = [], fi = [], idx = new Uint32Array(nT * 3);
  for (let t = 0; t < nT; t++) { const f = sdfOf.get(oid[t]); for (let i = 0; i < 3; i++) { const v = tri[t * 3 + i], p = P(v); let n = null; const F0 = [fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]];
    if (f) { const e = .12, gx = f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), gy = f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), gz = f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e); const l = hypot(gx, gy, gz); if (l > 1e-9) { n = [gx / l, gy / l, gz / l]; let d = n[0] * F0[0] + n[1] * F0[1] + n[2] * F0[2]; if (d < 0) { n = n.map(x => -x); d = -d; } if (d < .6) n = null; } }
    if (!n && gE[grp[t]].length > 1 && gE[grp[t]].length < 40) { const E = gE[grp[t]].map(e => ({ e, d: lineDist(e, p) })); if (E.every(o => o.d > .004)) { let x = 0, y = 0, z = 0; for (const { e, d } of E) { x += e.n[0] / d; y += e.n[1] / d; z += e.n[2] / d; } const l = hypot(x, y, z); if (l > 1e-9) n = [x / l, y / l, z / l]; } }
    if (!n) { let x = 0, y = 0, z = 0; for (const c of inc.get(v)) { const s = c / 3 | 0; if (alt[s] < .02) continue; const d = fn[s * 3] * F0[0] + fn[s * 3 + 1] * F0[1] + fn[s * 3 + 2] * F0[2]; if (d >= cc) { const w = ang[c] * gA[grp[s]]; x += fn[s * 3] * w; y += fn[s * 3 + 1] * w; z += fn[s * 3 + 2] * w; } } const l = hypot(x, y, z); n = l > 1e-9 ? [x / l, y / l, z / l] : F0; }
    const q = n.map(x => Math.round(x * 127)); const k = v + '|' + q + '|' + fk[t]; let j = key.get(k); if (j === undefined) { j = pos.length / 3; key.set(k, j); pos.push(...p); nor.push(...q); fi.push(fk[t]); } idx[t * 3 + i] = j; } }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), fin: new Uint8Array(fi), idx };
}
