// Cam cover and everything that lives on it. Sculpted in engine coordinates; X rearward, Y up, Z exhaust side.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const opentype = createRequire(import.meta.url)('opentype.js');
const { abs, max, min, sqrt, PI, sin, cos } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // Math.hypot is slow

// Edge-collapse simplifier for sculpted castings: keeps every point within about `err` of the sculpted skin and spends
// triangles only where the surface bends. L.cast's own simplify leaves flat and single-curved areas dense.
export function sculpt(L, f, [x0, y0, z0, x1, y1, z1], edge, finish, err = .045, maxLen = 40, shade = 1.5) {
  const t0 = Date.now(), { Manifold, Mesh } = L; const src = Manifold.levelSet(p => -f(p[0], p[1], p[2]), { min: [x0, y0, z0], max: [x1, y1, z1] }, edge, 0, -1).simplify(.02); if (src.status() !== 'NoError' || src.isEmpty()) throw new Error('sculpt failed ' + src.status());
  const t1 = Date.now(), g = src.getMesh(), np = g.numProp, nV = g.vertProperties.length / np, P = new Float64Array(nV * 3), T = Uint32Array.from(g.triVerts), nT = T.length / 3; for (let i = 0; i < nV; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = g.vertProperties[i * np + k];
  const NF = new Float32Array(nV * 3);
  for (let i = 0; i < nV; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const h = .05, d = f(x, y, z), gx = (f(x + h, y, z) - d) / h, gy = (f(x, y + h, z) - d) / h, gz = (f(x, y, z + h) - d) / h, l = gx * gx + gy * gy + gz * gz; if (l > .5 && Math.abs(d) < .4) { P[i * 3] -= gx * d / l; P[i * 3 + 1] -= gy * d / l; P[i * 3 + 2] -= gz * d / l; } const g1 = Math.sqrt(l) || 1; NF[i * 3] = gx / g1; NF[i * 3 + 1] = gy / g1; NF[i * 3 + 2] = gz / g1; }
  const Q = new Float64Array(nV * 11), adj = Array.from({ length: nV }, () => []), dead = new Uint8Array(nT), gone = new Uint8Array(nV), ver = new Uint32Array(nV);
  const nrm = (a, b, c, o) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; const l = hypot(o[0], o[1], o[2]); if (l > 0) { o[0] /= l; o[1] /= l; o[2] /= l; } return l; };
  const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [0, 0, 0];
  for (let t = 0; t < nT; t++) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], a = at(v[0]); const A = nrm(a, at(v[1]), at(v[2]), n) / 2, e = -(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]); const q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * e, n[1] * n[1], n[1] * n[2], n[1] * e, n[2] * n[2], n[2] * e, e * e, 1]; for (const i of v) { adj[i].push(t); for (let k = 0; k < 11; k++) Q[i * 11 + k] += q[k] * A; } }
  const cost = (u, v, p) => { const o = u * 11, w = v * 11, q = k => Q[o + k] + Q[w + k], [x, y, z] = p; return Math.max(0, q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9)) / (q(10) || 1); };
  const lim = err * err, best = (u, v) => { const a = at(u), b = at(v); if (hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > maxLen) return null; let p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c = cost(u, v, p); // step the midpoint back onto the field, then compare with the ends
    if (c > lim * .02 && c < lim * 40) { const h = .05, d = f(...p), gx = (f(p[0] + h, p[1], p[2]) - d) / h, gy = (f(p[0], p[1] + h, p[2]) - d) / h, gz = (f(p[0], p[1], p[2] + h) - d) / h, l = gx * gx + gy * gy + gz * gz; if (l > .3 && Math.abs(d) < 1) { const r = [p[0] - gx * d / l, p[1] - gy * d / l, p[2] - gz * d / l], cr = cost(u, v, r); if (cr < c) { c = cr; p = r; } } }
    const ca = cost(u, v, a), cb = cost(u, v, b); if (ca < c * .8) { c = ca; p = a; } if (cb < c * .8) { c = cb; p = b; } return [c, p]; };
  const norm = (i, x, y, z) => { const h = .05, d = f(x, y, z), gx = f(x + h, y, z) - d, gy = f(x, y + h, z) - d, gz = f(x, y, z + h) - d, l = hypot(gx, gy, gz) || 1; i[0] = gx / l; i[1] = gy / l; i[2] = gz / l; return i; }, tn = [0, 0, 0];
  // long edges may only join points whose skin faces nearly the same way, so highlights stay clean
  const shades = (p, q, ring, skip) => { for (const x of ring) { if (x === skip) continue; const l = hypot(p[0] - P[x * 3], p[1] - P[x * 3 + 1], p[2] - P[x * 3 + 2]); if (l < 3.5) continue; const c = q[0] * NF[x * 3] + q[1] * NF[x * 3 + 1] + q[2] * NF[x * 3 + 2]; if (c < Math.cos(Math.min(1, shade / l))) return false; } return true; };
  const H = [], push = e => { let i = H.length; H.push(e); while (i) { const j = (i - 1) >> 1; if (H[j][0] <= e[0]) break; H[i] = H[j]; i = j; } H[i] = e; }, pop = () => { const r = H[0], e = H.pop(), m = H.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
  const offer = (u, v) => { const r = best(u, v); if (r && r[0] < lim) push([r[0], u, v, r[1], ver[u], ver[v]]); };
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3]; if (a < b) offer(a, b); }
  const ringOf = u => { const s = new Set(); for (const t of adj[u]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== u) s.add(T[t * 3 + k]); return s; }, m = [0, 0, 0];
  const keeps = (u, other, p) => { for (const t of adj[u]) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(other)) continue; const a = v.map(at); const l0 = nrm(...a, n), q0 = l0 / Math.max(1e-9, (a[0][0] - a[1][0]) ** 2 + (a[0][1] - a[1][1]) ** 2 + (a[0][2] - a[1][2]) ** 2, (a[2][0] - a[1][0]) ** 2 + (a[2][1] - a[1][1]) ** 2 + (a[2][2] - a[1][2]) ** 2, (a[0][0] - a[2][0]) ** 2 + (a[0][1] - a[2][1]) ** 2 + (a[0][2] - a[2][2]) ** 2); a[v.indexOf(u)] = p; const l = nrm(...a, m); const e = Math.max(hypot(a[0][0] - a[1][0], a[0][1] - a[1][1], a[0][2] - a[1][2]), hypot(a[2][0] - a[1][0], a[2][1] - a[1][1], a[2][2] - a[1][2]), hypot(a[0][0] - a[2][0], a[0][1] - a[2][1], a[0][2] - a[2][2])); if (l < e * e * Math.min(.02, q0) || (q0 > .004 && n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < .9)) return false; } return true; };
  while (H.length) { const [, u, v, p, a, b] = pop(); if (gone[u] || gone[v] || ver[u] !== a || ver[v] !== b) continue; const ru = ringOf(u), rv = ringOf(v); let both = 0; for (const x of ru) if (rv.has(x)) both++; if (both !== 2 || !keeps(u, v, p) || !keeps(v, u, p)) continue; { const a = u * 3, b = v * 3, c = NF[a] * NF[b] + NF[a + 1] * NF[b + 1] + NF[a + 2] * NF[b + 2]; if (c > .9995) { tn[0] = NF[a]; tn[1] = NF[a + 1]; tn[2] = NF[a + 2]; } else norm(tn, p[0], p[1], p[2]); } if (!shades(p, tn, ru, v) || !shades(p, tn, rv, u)) continue; NF.set(tn, u * 3);
    for (const t of adj[v]) { let k = 0; for (; k < 3; k++) if (T[t * 3 + k] === u) break; if (k < 3) { dead[t] = 1; continue; } for (k = 0; k < 3; k++) if (T[t * 3 + k] === v) T[t * 3 + k] = u; adj[u].push(t); } gone[v] = 1; adj[v] = []; const nb = new Set([...ru, ...rv]); nb.delete(u); nb.delete(v); for (const x of nb) adj[x] = adj[x].filter(t => !dead[t]); adj[u] = adj[u].filter(t => !dead[t]);
    P[u * 3] = p[0]; P[u * 3 + 1] = p[1]; P[u * 3 + 2] = p[2]; for (let k = 0; k < 11; k++) Q[u * 11 + k] += Q[v * 11 + k]; ver[u]++; for (const x of ringOf(u)) offer(u, x); }
  const id = new Int32Array(nV).fill(-1), V = [], F = []; for (let t = 0; t < nT; t++) if (!dead[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (id[v] < 0) { id[v] = V.length / 3; V.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } F.push(id[v]); }
  const o = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })).simplify(.012); if (o.status() !== 'NoError') throw new Error('sculpt: ' + o.status()); if (process.env.SCULPT) console.log("sculpt", nT, "->", o.numTri(), t1 - t0, Date.now() - t1, 'ms'); const r = L.fin(o, finish); L.sdfOf.set(r.originalID(), f); return r;
}

export default function ({ D, L, add, parts }) {
  const { S, cut, fin } = L, U = (...a) => L.U(a.flat(9)), d = (k, id = 'cam_cover') => D.d(id, k), raw = (k, id = 'cam_cover') => D.raw(id, k);
  const FY = D.flangeY + 1;                       // cover flange, 1 mm of gasket showing under it
  const WALL = 4, TOP = 388, CZ = 65, HA = 43, HY = 352, HB = TOP - HY, HN = 2.2; // hump: half width, where the flank ends, crown height, fullness
  const FLOOR = 358, X1 = 319, CAMY = D.camY, CAMZ = D.camZ;
  const PLUG = raw('plug_hole_x'), BI = raw('intake_side_bolts_x'), BE = raw('exhaust_side_bolts_x'), BV = raw('valley_bolts_x'), BF = raw('front_lip_bolts'), BZ = d('side_bolt_z');
  const [FX, FZ] = raw('filler_centre'), BRX = d('breather_x'), BRY = 367, CLIP = raw('valley_clip_screws');
  const HW = 1 / HN;
  // ---- hump cross-section: straight flanks into a superellipse crown, t = distance inside the outer skin
  const hump2 = (y, z, a, b) => { const u = abs(abs(z) - CZ); if (y <= HY) return u - a; const p = u / a, q = (y - HY) / b; if (p < 1e-6 && q < 1e-6) return -min(a, b); const F = (p ** HN + q ** HN) ** HW, k = F ** (1 - HN); return (F - 1) / hypot(k * p ** (HN - 1) / a, k * q ** (HN - 1) / b); };
  const rnd = (a, b, r) => { a += r; b += r; const A = max(a, 0), B = max(b, 0); return sqrt(A * A + B * B) + min(max(a, b), 0) - r; }; // rounded edge between two faces
  const hump = (t, x0, x1, r) => (x, y, z) => { const e = rnd(hump2(y, z, HA - t, HB - t), x - x1, r); return max(e, x0 - x); };
  // ---- front arch: a stadium concentric with the two cam pulleys, with a D bulge over each
  const R0 = 65, DC = 65, DA = 42, DB = 36, DY = 349;
  // the front face drops back between the bulges and at its corners, which leaves room for the two lip bolts and a socket
  const CHN = [-.836, .549], CHC = 177.4, DIP = [-164, 30.3];
  const arch = (t, x0, x1, r, xb) => (x, y, z) => { const az = abs(z); const s = hypot(max(az - CAMZ, 0), max(y - CAMY, 0)) - (R0 - t); let a = rnd(s, abs(x - (x0 + x1) / 2) - (x1 - x0) / 2, r);
    if (x < -104) { const w = t ? 4 : 0, k = 9, c1 = CHN[0] * x + CHN[1] * az - CHC + w, h1 = max(k - abs(a - c1), 0) / k; a = max(a, c1) + h1 * h1 * k * .25; const c0 = DIP[1] + w - hypot(x - DIP[0], z), h0 = max(k - abs(a - c0), 0) / k; a = max(a, c0) + h0 * h0 * k * .25; }
    if (x > -120 || az > 135) return a; const u = abs(az - DC) / (DA - t), v = max(0, y - DY) / (DB - t), n = 2.7; const F = (u ** n + v ** n) ** (1 / n) || 1e-6, k = F ** (1 - n); const e = (F - 1) / hypot(k * u ** (n - 1) / (DA - t), k * v ** (n - 1) / (DB - t), 1e-6);
    const b = rnd(e, xb - x, max(3, 11 - t)); const h = max(9 - abs(a - b), 0) / 9; return min(a, b) - h * h * 9 * .25; };
  // only evaluate small features near their own box
  const near = (f, x0, y0, z0, x1, y1, z1, m = 12) => (x, y, z) => { const a = max(x0 - x, x - x1, 0), b = max(y0 - y, y - y1, 0), c = max(z0 - z, z - z1, 0); const q = hypot(a, b, c); return q > m ? q : f(x, y, z); };
  const vcyl = (x, z, r, y0, y1, e = 2) => near(S.cyl([x, y0, z], [x, y1, z], r, e), x - r, y0, z - r, x + r, y1, z + r);
  const post = (x, z, zin, r, y0, y1) => near(S.U(.5, S.cyl([x, y0, z], [x, y1, z], r, 1.8), S.box(x - r, y0, min(z, zin), x + r, y1, max(z, zin), 1.8)), x - r, y0, min(z - r, zin), x + r, y1, max(z + r, zin));
  const postX = (x, z, xin, r, y0, y1) => near(S.U(.5, S.cyl([x, y0, z], [x, y1, z], r, 1.8), S.box(min(x, xin), y0, z - r, max(x, xin), y1, z + r, 1.8)), x - r, y0, z - r, xin, y1, z + r);
  const ss = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
  const Y0 = FY - 5;                              // cast below the flange, then machined back
  const flange = (x, y, z) => { const w = 112 + 6.5 * ss((-2 - x) / 58); const a = abs(z) - w, b = abs(x - 121) - 196; const s = rnd(a, b, 7); return rnd(s, y - (FY + 6.5), 2); };
  const valley = (x, y, z) => max(rnd(rnd(y - FLOOR, x - 313, 4), abs(z) - 40, 1), -78 - x);
  const pcvU = [0, .5, -.866], pcvP = [d('pcv_hole') && raw('pcv_hole')[0], 368, -92], onPcv = s => pcvP.map((v, i) => v + pcvU[i] * s);
  const EAR = 360, LIP = 357;
  const ears = [...BI.map(x => post(x, -BZ, -96, 8.6, Y0, EAR)), ...BE.map(x => post(x, BZ, 96, 8.6, Y0, EAR))];
  const lips = BF.map(([x, z], i) => postX(x, z, i ? -128 : -132, 8.8, Y0, LIP));
  const lug2 = (() => { const a = [290, BZ], b = [321, 119], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz; return near((x, y, z) => { const t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)); const s = hypot(x - a[0] - dx * t, z - a[1] - dz * t); return rnd(s - 5.2, abs(y - 346) - 7, 1.5); }, 284, 339, 107, 327, 353, 125); })();
  const ob0 = S.U(9, hump(0, -80, X1, 15), arch(0, -141, -70, 14, -157));
const outerBody = ob0;
  const body = S.U(5, outerBody, valley, flange);
  const outer = S.U(6, body, ears, lips, lug2, vcyl(321, 119, 8.2, FY + .6, 356),
    near(S.U(3, S.box(300, 345.5, -36, 337.5, 356.5, -20.5, 2), S.box(296, 340, -33, 312, 363, -29, 1.5)), 296, 340, -36, 338, 363, -20),
    vcyl(FX, FZ, d('filler_neck_outer') / 2, 365, 397, 1.5),
    near(S.cyl([BRX, BRY, 88], [BRX, BRY, 114], 9.8, 1.5), BRX - 10, BRY - 10, 88, BRX + 10, BRY + 10, 114),
    near(S.cyl(onPcv(-4), onPcv(20.5), 15.2, 1.5), 126, 350, -118, 158, 392, -80));
  // raised rim of the arch's lower edge
  const outer2 = (x, y, z) => outer(x, y, z) - (x < -66 ? 1.3 * ss((FY + 8.5 - y) / 5) : 0);
  const cavity = S.U(4, hump(WALL, -72.5, X1 - WALL, 11), (x, y, z) => max(rnd(rnd(y - (FLOOR - WALL), x - 309, 3), abs(z) - 40, 1), -72.5 - x));
  const archIn = arch(2.8, -138.2, -77.5, 11, -153.5);
  const shell = (x, y, z) => { const a = outer2(x, y, z), b = -min(cavity(x, y, z), archIn(x, y, z)); const h = max(1.5 - abs(a - b), 0) / 1.5; return max(a, b) + h * h * 1.5 * .25; };
  // ---- underside: plug collars, bolt bosses, stiffening ribs, baffle seats
  const BAF = 371.2, PL = [[-1, 101, 294, 43, 87], [1, 9, 210, 43, 87]];
  const inRib = (slab, h) => (x, y, z) => { const s = slab(x, y, z); if (s > 6) return s; const c = cavity(x, y, z); return max(s, -c - h, c - .8); };
  const line = (x0, z0, x1, z1, w = 1.5) => S.cap([x0, 0, z0], [x1, 0, z1], w), flat = f => (x, y, z) => f(x, 0, z);
  const ribs = [[-60, -65, 90, -65], [10, -84, 10, -36], [60, -84, 60, -65], [222, 65, 305, 65], [262, 38, 262, 84], [226, 65, 226, 88]].map(q => inRib(flat(line(...q)), 5.5));
  const dots = [[-52, -65], [10, -82], [10, -40], [60, -82], [82, -65], [262, 82], [262, 41], [300, 65]].map(([x, z]) => inRib(flat((px, _, pz) => hypot(px - x, pz - z) - 4), 7.5));
  const seats = PL.map(([s, x0, x1, z0, z1]) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - 3, hz = (z1 - z0) / 2 - 3; return (x, y, z) => { const a = abs(x - cx) - hx, b = abs(z * s - cz) - hz; const q = hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0); const f = abs(q) - 1.6; if (f > 8 || y < BAF - 8) return max(f, BAF - y); return max(f, BAF - y, cavity(x, y, z) - .8); }; });
  const collars = PLUG.map(x => vcyl(x, 0, 20.5, Y0, 354.8, 1)), vb = BV.map(x => vcyl(x, 0, 8.6, Y0, 354.8, 1));
  const f = S.U(3, shell, collars, vb, seats, ribs, dots);
  // raised rims on the valley floor
  let cover = sculpt(L, f, [-163.13, Y0 - 1.37, -146.21, 342.3, 410.83, 146.17], 2.7, 'castAl', .11);
  const rims = [...PLUG.map(x => L.latheY([[355, 19.4], [FLOOR + .1, 18.6], [FLOOR + .5, 18], [FLOOR + 1.3, 17.7], [FLOOR + 1.6, 17.3]], 64).translate([x, 0, 0])), ...BV.map(x => L.latheY([[355, 10.6], [FLOOR + .1, 9.9], [FLOOR + .7, 9.2], [FLOOR + 2.3, 8.7], [FLOOR + 2.8, 8.2]], 40).translate([x, 0, 0])), ...CLIP.map(([x, z]) => L.exY(L.roundCs(L.rect(x - 5, z - 4.5, x + 5, z + 9), 1.5), 355, FLOOR + 1.4, [0, .5]))];
  cover = cover.add(fin(U(rims), 'castAl'));

  // ---- lettering ----
  const relief = d('lettering_relief'), raised = parts.model?.cover_lettering !== 'recessed';
  const flatten = (cmds, n = 7) => { const out = []; let p = null, c = null; for (const k of cmds) { if (k.type === 'M') { p = [[k.x, k.y]]; out.push(p); } else if (k.type === 'L') p.push([k.x, k.y]); else if (k.type === 'Q' || k.type === 'C') { const a = p[p.length - 1]; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; p.push(k.type === 'Q' ? [u * u * a[0] + 2 * u * t * k.x1 + t * t * k.x, u * u * a[1] + 2 * u * t * k.y1 + t * t * k.y] : [u ** 3 * a[0] + 3 * u * u * t * k.x1 + 3 * u * t * t * k.x2 + t ** 3 * k.x, u ** 3 * a[1] + 3 * u * u * t * k.y1 + 3 * u * t * t * k.y2 + t ** 3 * k.y]); } } } return out; };
  const buf = fs.readFileSync(new URL('../../../node_modules/@fontsource/michroma/files/michroma-latin-400-normal.woff', import.meta.url)); const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  // each letter's extent, read off a photo and scaled to the measured length: [glyph, x0, x1]
  const LET = [['D', 25, 187], ['O', 213, 375], ['H', 403, 562], ['C', 592, 742], ['I', 868, 915], ['6', 945, 1102], ['-', 1122, 1185], ['V', 1180, 1348], ['A', 1311, 1485], ['L', 1492, 1610], ['V', 1583, 1750], ['E', 1757, 1882]];
  const [tx0, tx1] = raw('dohc_text_x'), th = d('dohc_text_height'), tz = d('dohc_text_z'), sx = (tx1 - tx0) / (1882 - 25);
  const dohc = L.u2(LET.map(([g, a, b]) => { const x0 = tx0 + (a - 25) * sx, x1 = tx0 + (b - 25) * sx; if (g === '-') return L.rect(x0, tz - 1.3, x1, tz + 2.6); if (g === 'I') return L.rect(x0, tz - th / 2, x1, tz + th / 2);
    let c = new L.CrossSection(flatten(font.getPath(g, 0, 0, 100).commands), 'EvenOdd').offset(4.6, 'Miter', 3); const q = c.bounds(); return c.translate(-q.min[0], -q.min[1]).scale([(x1 - x0) / (q.max[0] - q.min[0]), th / (q.max[1] - q.min[1])]).translate(x0, tz - th / 2); }));
  // the mazda wordmark, drawn on a 1830 x 304 grid
  const rp = (pts, n = 7) => { const o = []; pts.forEach(([x, y, r], i) => { if (!r) return o.push([x, y]); const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; const u = [a[0] - x, a[1] - y], w = [b[0] - x, b[1] - y], lu = hypot(...u), lw = hypot(...w); const th = Math.acos((u[0] * w[0] + u[1] * w[1]) / lu / lw), q = r / Math.tan(th / 2); const p0 = [x + u[0] / lu * q, y + u[1] / lu * q], p1 = [x + w[0] / lw * q, y + w[1] / lw * q];
    const m = [u[0] / lu + w[0] / lw, u[1] / lu + w[1] / lw], ml = hypot(...m), R = r / sin(th / 2), c = [x + m[0] / ml * R, y + m[1] / ml * R]; let a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]), a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]); let da = a1 - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; for (let k = 0; k <= n; k++) o.push([c[0] + r * cos(a0 + da * k / n), c[1] + r * sin(a0 + da * k / n)]); }); return new L.CrossSection([o], 'NonZero').isEmpty() ? new L.CrossSection([o.reverse()], 'NonZero') : new L.CrossSection([o], 'NonZero'); };
  const m = rp([[0, 0, 5], [470, 0, 95], [470, 304], [367, 304], [367, 78, 24], [287, 78, 24], [287, 304], [182, 304], [182, 78, 24], [102, 78, 24], [102, 304], [0, 304]]);
  const aA = (x, stem) => [rp([[x, 0], [x + 304, 0, 100], [x + 304, stem ? 304 : 226], [x + 200, stem ? 304 : 226], [x + 200, 112], [x + 185, 112], [x, 75]].map((p, i) => i === 6 ? [x, 75] : p)), rp([[x, 0], [x + 200, 0], [x + 200, 76], [x, 76]]), rp([[x - 40, 113, 84], [x + 304, 113], [x + 304, 304, stem ? 9 : 0], [x - 40, 304, 84]])];
  const aCut = x => [rp([[x + 72, 180, 21], [x + 198, 180, 21], [x + 198, 226, 21], [x + 72, 226, 21]]), rp([[x - 6, 76], [x + 201, 76, 17], [x + 201, 113, 17], [x - 6, 113]])];
  const zd = [rp([[802, 218], [1074, 3], [1130, 3], [1130, 92], [858, 304], [780, 304]]), rp([[1074, 0], [1492, 0, 112], [1492, 304, 96], [1146, 304], [1146, 76], [1050, 160], [1000, 100]])];
  const mz = L.u2(m, aA(497, false), aA(1515, true), zd).subtract(L.u2(aCut(497), aCut(1515), rp([[1242, 90, 8], [1379, 90, 34], [1379, 226, 34], [1242, 226, 8]]))).add(L.u2(rp([[832, 2], [1026, 2], [922, 86], [832, 86]]), rp([[912, 304], [1107, 304], [1107, 224], [1012, 224]])));
  const [mx0, mx1] = raw('mazda_text_x'), mh = d('mazda_text_height'), mzz = d('mazda_text_z'), mb = mz.bounds(); const mazda = mz.translate(-mb.min[0], -mb.min[1]).scale([(mx1 - mx0) / (mb.max[0] - mb.min[0]), mh / (mb.max[1] - mb.min[1])]).translate(mx0, mzz - mh / 2);
  for (const c of [dohc, mazda]) { const b = c.bounds(), z0 = b.min[1] - 3, z1 = b.max[1] + 3; const col = fin(L.exY(c, raised ? 385.6 : 378, 396), 'castAl'), skin = sculpt(L, hump(raised ? -relief : relief, -80, X1, 15), [b.min[0] - 4, 364, z0, b.max[0] + 4, 394, z1], 2, raised ? 'machAl' : 'castAl', .05);
    cover = raised ? cover.add(col.intersect(skin)) : cover.subtract(col.subtract(skin)); }

  // ---- machining ----
  const M = (...a) => fin(U(...a), 'machAl');
  cover = cut(cover, M(L.box(-170, FY - 12, -150, 345, FY, 150)));
  const pads = [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ])].map(([x, z]) => L.cylY(EAR - 1.5, EAR + .4, 7.4, x, z)).concat(BF.map(([x, z]) => L.cylY(LIP - 1.5, LIP + .4, 7.4, x, z)), BV.map(x => L.cylY(FLOOR + 1, FLOOR + 3.1, 7.6, x, 0)), PLUG.map(x => L.latheY([[FLOOR - 1, 17], [FLOOR + 1.6, 17], [FLOOR + 1.9, 16.6]]).translate([x, 0, 0])), [L.latheY([[394, 25], [396.8, 25], [397.3, 24.5]]).translate([FX, 0, FZ])]);
  cover = cover.add(M(pads));
  const bolts = [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ])];
  const thr = []; for (let y = 376; y < 394; y += 3.6) thr.push([y, 18.7], [y + 1, 20], [y + 2.2, 20], [y + 3.2, 18.7]);
  const fill = L.latheY([[360, 18.7], ...thr, [396, 18.7], [398, 20.7]], 64).translate([FX, 0, FZ]);
  const pcvM = L.frameY(pcvP, pcvU);
  cover = cut(cover, M(bolts.map(([x, z]) => L.cylY(FY - 1, EAR + 3, 3.4, x, z)), BF.map(([x, z]) => L.cylY(FY - 1, LIP + 3, 3.4, x, z)), BV.map(x => L.cylY(FY - 1, FLOOR + 6, 3.4, x, 0)), PLUG.map(x => L.latheY([[FY - 1, 14.5], [FLOOR + 1, 14.5], [FLOOR + 3, 16.5]], 56).translate([x, 0, 0])), fill,
    bolts.map(([x, z]) => L.cylY(EAR + .4, EAR + 14, 7.7, x, z)), BF.map(([x, z]) => L.cylY(LIP + .4, LIP + 60, 8.4, x, z)), L.cylY(EAR + .4, EAR + 60, 9.5, BE[0], BZ).intersect(L.box(-90, 300, 80, BE[0], 420, 140)), L.cylY(EAR + .4, EAR + 60, 9.5, BI[0], -BZ).intersect(L.box(-90, 300, -140, BI[0], 420, -80)), L.cylY(0, 8, 17.5).transform(L.frameY(onPcv(20.2), pcvU)), L.cylZ(85, 104, 4.4, BRX, BRY), L.cylZ(101, 118, 6, BRX, BRY), L.latheY([[0, 10], [19.7, 10], [21.5, 11.8]], 48).transform(pcvM), L.cylY(FY, 360, 4.2, 327, -28.5), L.cylY(FY, 360, 4.2, 321, 119),
    [-1, 1].map(s => L.cylX(-79, -71, 28.1, CAMY, s * CAMZ)), L.cylX(309, 325, 28.1, CAMY, -CAMZ), CLIP.map(([x, z]) => L.cylY(355.5, 362, 1.95, x, z, 16))));

  // ---- gasket and its groove ----
  const rr = (x0, z0, x1, z1, r) => L.roundCs(L.rect(x0, z0, x1, z1), r), GH = 3.2;
  const inZ = L.rect(-200, -111.5, 400, 111.5), ring = L.u2(bolts.map(([x, z]) => L.ring2(8.2, 4.6, x, z))).intersect(L.rect(-73, -111.5, 400, 111.5));
  let main = rr(-78, -110, 315.5, 110, 5).subtract(rr(-73.6, -105.8, 311.4, 105.8, 3)).subtract(L.u2(bolts.map(([x, z]) => L.circ(4.6, x, z)))).add(ring).subtract(L.u2([-1, 1].map(s => L.rect(-82, s * CAMZ - 27.2, -70, s * CAMZ + 27.2)), L.rect(308, -CAMZ - 27.2, 318, -CAMZ + 27.2)));
  const web = L.u2(PLUG.map(x => L.ring2(17, 14.9, x, 0)), BV.map(x => L.ring2(6.6, 4.4, x, 0)));
  let bul; const bul0 = L.u2([-1, 1].map(s => L.rect(-155.2, s * DC - DA + 1.8, -130, s * DC + DA - 1.8))); const aw = 1.7;
  bul = bul0.add(rr(-139.2, -139.2, -71.8, 139.2, 12).subtract(L.u2([-1, 1].map(s => L.poly(s > 0 ? [[-200, (CHC - 1.8 - 200 * .836) / .549], [-60, (CHC - 1.8 - 60 * .836) / .549], [-200, 400]] : [[-200, -(CHC - 1.8 - 200 * .836) / .549], [-200, -400], [-60, -(CHC - 1.8 - 60 * .836) / .549]])), L.circ(DIP[1] + 1.8, DIP[0], 0, 96)))); const front = bul.subtract(bul.offset(-aw, 'Miter', 2)).subtract(L.rect(-100, -110, -60, 110)).add(L.u2([-1, 1].map(s => L.rect(-78, min(s * 104, s * 139), -78 + aw, max(s * 104, s * 139))))).subtract(L.u2(BF.map(([x, z]) => L.circ(4.4, x, z)))).intersect(L.rect(-170, -141, -71, 141));
  const halfRing = (x0, x1, z, ri, ro) => L.exX(L.ring2(ro, ri, z, CAMY).intersect(L.rect(z - 40, FY - 1, z + 40, CAMY + 40)), x0, x1);
  const arcs = [halfRing(-77.5, -73, -CAMZ, 27, 28.1), halfRing(-77.5, -73, CAMZ, 27, 28.1), halfRing(311.4, 315.5, -CAMZ, 27, 28.1)];
  const gM = main.subtract(L.rect(-79, 200, -74, 210));
  const groove = U(L.exY(gM.offset(.05, 'Miter', 2), FY - 2, FY + GH), L.exY(web.offset(.05, 'Round', 2, 24), FY - 2, FY + 2), L.exY(front.offset(.05, 'Miter', 2), FY - 2, FY + 2.2));
  cover = cut(cover, fin(groove, 'castAl'));
  const gasket = fin(U(L.exY(gM, FY - 1, FY + GH), L.exY(web, FY - 1, FY + 2), L.exY(front, FY, FY + 2.2), arcs), 'rubber');
  add('cam_cover', [cover, fin(L.latheRing([[0, 4.4], [0, 6], [30, 5.9], [31, 6], [32.5, 6], [34, 5.2], [34, 4.4]], 28).translate([BRX, BRY, 103.6]), 'steel')]);
  add('cam_cover_gasket', gasket);

  // ---- bolts ----
  const bolt = L.bolt({ d: 6, L: 34, af: d('head_across_flats', 'cam_cover_bolts'), head: 6, flange: 14, finish: 'zinc' }), short = L.bolt({ d: 6, L: 16, af: 10, head: 6, flange: 12, finish: 'zinc' });
  add('cam_cover_bolts', [...bolts.map(([x, z]) => ({ geo: bolt, at: L.tr(x, EAR + .4, z) })), ...BV.map(x => ({ geo: bolt, at: L.tr(x, FLOOR + 3.1, 0) })), ...BF.map(([x, z]) => ({ geo: short, at: L.tr(x, LIP + .4 + 1.6, z) }))]);

  // ---- baffles: pressed plates with embossed drains, each on its own screws ----
  const scr = (x, y, z) => L.latheY([[-1.6, 2.2], [-1, 3.4], [0, 3.6]], 16).translate([x, y, z]);
  const plate = (cs2, holes, y0, dents) => { let p = L.exY(L.roundCs(cs2, 3).subtract(L.u2(holes)), y0, y0 + 1.2, .3); const dn = dents.map(([x, z, a, b]) => L.exY(L.slot(x, z - b, x, z + b, a), y0 - 2.2, y0 + .6, [1.5, 0])); return p.add(U(dn)); };
  const plates = PL.map(([s, x0, x1, z0, z1]) => { const z = s < 0 ? [-z1, -z0] : [z0, z1], sc = [[x0 + 4, z[0] + 4], [x1 - 4, z[0] + 4], [x0 + 4, z[1] - 4], [x1 - 4, z[1] - 4], [(x0 + x1) / 2, z[0] + 4]]; const c = (z[0] + z[1]) / 2;
    const slab = plate(L.rect(x0, z[0], x1, z[1]), [], BAF - 1.2, [[x0 + 24, c + 8, 5, 5], [x0 + 62, c + 8, 5, 5], [x0 + 112, c + 2, 6, 11]]); return U(fin(slab, 'baffle'), fin(U(sc.map(([x, y]) => scr(x, BAF - 1.2, y))), 'zinc')); });
  const vx0 = 60, vx1 = 196, vy = FLOOR - WALL - 4.4; const vh = [L.circ(23, PLUG[1], 0), L.circ(23, PLUG[2], 0), L.circ(12.8, BV[1], 0)];
  const vplate = U(fin(plate(L.rect(vx0, -28, vx1, 28), vh, vy, [[107, 14, 4, 5], [149, 14, 4, 5]]), 'baffle'), fin(U([[vx0 + 5, -23], [vx1 - 5, -23], [vx0 + 5, 23], [vx1 - 5, 23]].map(([x, z]) => [scr(x, vy, z), L.cylY(vy + 1.2, FLOOR - WALL - .5, 3, x, z, 16)])), 'zinc'));
  add('cam_cover_baffles', [...plates, vplate]);

  // ---- oil filler cap ----
  { const R = d('diameter', 'oil_filler_cap') / 2, H = d('height', 'oil_filler_cap'), n = d('lobes', 'oil_filler_cap'); const y0 = 397.6; const scal = r => L.roundCs(L.circ(R + r).subtract(L.u2([...Array(n)].map((_, i) => L.circ(11, (R + r + 7.4) * cos(2 * PI * i / n), (R + r + 7.4) * sin(2 * PI * i / n), 64)))), 4);
    let c = U(L.exY(scal(0), y0 + 1, y0 + H - 3, [.8, 1.6]), L.latheY([[y0, 24.6], [y0 + 4, 24.6]], 48), L.latheY([[y0 + 4, 27.5], [y0 + H - 3, 27.5], [y0 + H - 1, 26.4], [y0 + H, 24]], 64), L.latheY([[y0 - 17, 15.5], [y0 - 16, 17.4], [y0 + 2, 17.4]], 48));
    c = cut(c, L.latheY([[y0 + H - 1.6, 21], [y0 + H + 1, 22.5]], 64));
    // oil can: body, spout, handle, drop
    const T = y0 + H - 1.8, can = L.u2(L.poly([[-7, -3.5], [-7, 5], [5, 5], [5, -1], [13, -6], [12, -7.5], [3.4, -3.5]]), L.poly([[-4, -3.5], [-4, -6], [1, -6], [1, -3.5]]), L.ring2(4, 2.6, -8.5, 0).intersect(L.rect(-14, -5, -7, 5)), L.circ(1.5, 14.6, -1.6), L.poly([[13.3, -2.2], [14.6, -5.2], [15.9, -2.2]]));
    c = c.add(L.exY(can.scale([.95, .95]), T, T + 1.5, [0, .3])); const cap = U(fin(c, 'plastic')).translate([FX, 0, FZ]).rotate([0, 0, 0]);
    add('oil_filler_cap', [cap, fin(L.latheRing([[397.3, 18], [397.3, 24], [398.4, 24], [398.4, 24.7], [397.6, 24.7], [397.3, 24.7]], 48).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]).subtract(L.latheY([[396, 17.4], [397.6, 17.4], [397.6, 24.6], [402, 24.6]], 48)).translate([FX, 0, FZ]), 'rubber')]); }

  // ---- PCV valve and grommet, built along the boss axis ----
  { const g = L.latheRing([[4, 6.4], [4, 9.2], [5.5, 10], [20.2, 10], [20.2, 13], [24.5, 13], [25.5, 12], [25.5, 6.4]].map(([a, r]) => [a, r]), 40).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
    const v = cut(L.latheY([[3, 5], [4.5, 6.4], [25.5, 6.4], [25.6, 9], [28.5, 9], [28.6, 6.6], [33, 6.6], [35, 4.4], [43.5, 4.4], [44.5, 5.2], [46, 5.2], [48, 3.8]], 40), L.latheY([[2, 3], [30, 3], [31, 2.2], [50, 2.2]], 20)); const at = pcvM;
    add('pcv_valve', [{ geo: fin(g, 'rubber'), at }, { geo: fin(v, 'zincYellow'), at }]); }

  // ---- breather: hose from the stub, bright pipe down the front corner and across the lip, hose to the intake pipe ----
  { const hr = d('hose_diameter', 'breather_hose') / 2, pr = d('pipe_diameter', 'breather_hose') / 2; const PY = 360.5, ZS = 152, PX = -166;
    const h1 = L.spline([[BRX, BRY, 117], [BRX, BRY, 124], [BRX, BRY, 131], [BRX, BRY, 138.5], [BRX - 9, BRY, 149.5], [-14, BRY - 1, ZS + 1], [-46, PY + 2, ZS], [-58, PY, ZS], [-66, PY, ZS], [-73, PY, ZS], [-80, PY, ZS]], 7);
    const pipe = L.bend([[-66, PY, ZS], [PX, PY, ZS], [PX, PY - 1, -58], [PX - 16, PY - 20, -92]], [20, 16], 8);
    const clamp = (p, dir, r) => { const c = L.latheRing([[-4, r], [-4, r + .8], [4, r + .8], [4, r]], 32).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]); return U(c, L.box(r, -4, -3, r + 7, 4, -1.8), L.box(r, -4, 1.8, r + 7, 4, 3), L.box(r - .4, -4, -3, r + .8, 4, 3).subtract(L.latheY([[-5, r], [5, r]], 32))).transform(L.frameY(p, dir, [0, 1, 0])); };
    const e = pipe[pipe.length - 1], q = pipe[pipe.length - 2], u = L.nrm(e.map((v, i) => v - q[i])), al = (s, y = 0) => e.map((v, i) => v + u[i] * s + (i === 1 ? y : 0));
    const h2 = L.spline([al(-16), al(-2), al(14), al(30, 3), al(46, 8)], 7);
    add('breather_hose', [fin(L.tube(h1, hr + .6, pr + .2, { n: 20 }), 'rubber'), fin(L.tube(h2, hr + .6, pr, { n: 20 }), 'rubber'), fin(U(clamp([BRX, BRY, 126], [0, 0, 1], hr + .7), clamp([-72, PY, ZS], [-1, 0, 0], hr + .7), clamp(al(-8), u, hr + .7)), 'zinc')]);
    // each clip: a strap round the pipe with a tab under the lip bolt
    const clip = (x, z) => { const y = LIP + .4; const arm = L.exZ(L.rect(PX, y, x + 5.4, y + 1.6).add(L.circ(pr + 1.6, PX, PY - .5)).subtract(L.circ(pr, PX, PY - .5)), z - 5.5, z + 5.5, .3); return arm.subtract(L.cylY(y - 1, y + 3, 3.3, x, z)); };
    const p = L.tube(pipe, pr, pr - 1.2, { n: 20 }); const cl = U(BF.map(([x, z]) => clip(x, z))).subtract(L.sweep(pipe, pr, { n: 20 }));
    add('breather_metal_pipe', U(fin(p, 'zinc'), fin(cl, 'zinc'))); }

  // ---- plug lead combs ----
  { const teeth = 4, w = 5.2, gap = 7.6, W = teeth * w + (teeth - 1) * gap; let c = L.exZ(L.rect(-W / 2, 1.4, W / 2, 7), -1.8, 1.8, .4); const t = []; for (let i = 0; i < teeth; i++) { const x = -W / 2 + w / 2 + i * (w + gap); t.push(L.exZ(L.roundCs(L.rect(x - w / 2, 3, x + w / 2, 21).add(L.circ(3.3, x, 20, 28)), 1.2), -1.8, 1.8, 0)); }
    c = U(c, t, L.exY(L.h2(L.circ(4.6, 0, 0), L.rect(-6, 3, 6, 6)), 1.4, 3.4, .3), L.exY(L.rect(-6, 3, 6, 8), 1.4, 3.4)).subtract(L.cylY(0, 6, 2, 0, 0, 16)); 
    const comb = fin(U(c.subtract(L.box(-5, 3.41, -5, 5, 30, 4.4)), c.intersect(L.box(-99, 3.4, 4.4, 99, 40, 20))), 'plastic');
    // teeth stand behind the screw, against the exhaust hump
    let k = L.exZ(L.rect(-W / 2, 3.4, W / 2, 9), 3.7, 6.3, .4); k = U(k, t.map(q => q.scale([1, 1, .72]).translate([0, .4, 5])), L.exY(L.h2(L.circ(4.6, 0, 0), L.rect(-5, 2, 5, 5.6)), 1.4, 3.4, .3), L.exY(L.rect(-5, 4, 5, 6), 2, 5)).subtract(L.cylY(0, 6, 2, 0, 0, 16)); const kk = fin(k, 'plastic');
    const sc = L.bolt({ d: 3.9, L: 5.6, af: 5.5, head: 2.6, flange: 7, finish: 'zinc' });
    add('plug_wire_protectors', CLIP.flatMap(([x, z]) => [{ geo: kk, at: L.tr(x, FLOOR, z) }, { geo: sc, at: L.tr(x, FLOOR + 3.4, z) }])); }
}
