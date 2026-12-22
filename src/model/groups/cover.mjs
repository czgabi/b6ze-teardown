// Cam cover and everything that lives on it. Sculpted in engine coordinates; X rearward, Y up, Z exhaust side.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const opentype = createRequire(import.meta.url)('opentype.js');
const { abs, max, min, sqrt, PI, sin, cos } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // Math.hypot is slow

// Edge-collapse simplifier for sculpted castings: keeps every point within about `err` of the sculpted skin and spends
// triangles only where the surface bends. L.cast's own simplify leaves flat and single-curved areas dense.
export function sculpt(L, f, [x0, y0, z0, x1, y1, z1], edge, finish, err = .045, maxLen = 40, shade = 1.5) {
  const t0 = Date.now(), { Manifold, Mesh } = L; const src = Manifold.levelSet(p => -f(p[0], p[1], p[2]), { min: [x0, y0, z0], max: [x1, y1, z1] }, edge, 0, -1).simplify(.02); if (src.status() !== 'NoError' || src.isEmpty()) throw new Error('sculpt failed ' + src.status());
  const t1 = Date.now(), g = src.getMesh(), np = g.numProp, X = [], N = []; let T = Array.from(g.triVerts), off = 0; const nT0 = T.length / 3;
  // put a point on the field: levelSet leaves points off it, and snaps some grid corners as much as a third of a cell away
  const put = (x, y, z) => { const h = .05; let d = f(x, y, z), gx, gy, gz, l;
    for (let k = 0; ; k++) { gx = (f(x + h, y, z) - d) / h; gy = (f(x, y + h, z) - d) / h; gz = (f(x, y, z + h) - d) / h; l = gx * gx + gy * gy + gz * gz; if (Math.abs(d) < .004 || k > 5 || l < .01) break;
      let s = d / l, q = hypot(gx, gy, gz) * Math.abs(s), hit = false; if (q > edge * .6) s *= edge * .6 / q; for (let m = 0; m < 5; m++, s /= 2) { const e = f(x - gx * s, y - gy * s, z - gz * s); if (Math.abs(e) < Math.abs(d) * .9) { x -= gx * s; y -= gy * s; z -= gz * s; d = e; hit = true; break; } } if (!hit) break; }
    if (Math.abs(d) > .05) off++; const g1 = Math.sqrt(l) || 1; X.push(x, y, z); N.push(gx / g1, gy / g1, gz / g1); return X.length / 3 - 1; };
  for (let i = 0; i < g.vertProperties.length; i += np) put(g.vertProperties[i], g.vertProperties[i + 1], g.vertProperties[i + 2]);
  // split the edges that cut a corner, so small fillets and rims do not turn into saw teeth
  for (let pass = 0; pass < 2; pass++) { const mid = new Map(), nv = X.length / 3, cut = (a, b) => { const k = a < b ? a * nv + b : b * nv + a; let m = mid.get(k); if (m === undefined) { a *= 3; b *= 3; const x = (X[a] + X[b]) / 2, y = (X[a + 1] + X[b + 1]) / 2, z = (X[a + 2] + X[b + 2]) / 2, d = Math.abs(f(x, y, z)); m = d > max(.12, err * .7) && d < edge && hypot(X[a] - X[b], X[a + 1] - X[b + 1], X[a + 2] - X[b + 2]) > .9 ? put(x, y, z) : -1; mid.set(k, m); } return m; }, O = [];
    for (let t = 0; t < T.length; t += 3) { let v = [T[t], T[t + 1], T[t + 2]], e = [cut(v[0], v[1]), cut(v[1], v[2]), cut(v[2], v[0])]; const c = e.filter(q => q >= 0).length; if (!c) { O.push(...v); continue; } while (c === 3 ? false : c === 1 ? e[0] < 0 : e[2] >= 0) { v = [v[1], v[2], v[0]]; e = [e[1], e[2], e[0]]; }
      if (c === 3) O.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], e[0], e[1], e[2]); else if (c === 1) O.push(v[0], e[0], v[2], e[0], v[1], v[2]); else O.push(e[0], v[1], e[1], v[0], e[0], e[1], v[0], e[1], v[2]); } T = O; }
  T = Uint32Array.from(T); const nV = X.length / 3, nT = T.length / 3, P = Float64Array.from(X), NF = Float32Array.from(N);
  const Q = new Float64Array(nV * 11), adj = Array.from({ length: nV }, () => []), dead = new Uint8Array(nT), gone = new Uint8Array(nV), ver = new Uint32Array(nV);
  const nrm = (a, b, c, o) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; const l = hypot(o[0], o[1], o[2]); if (l > 0) { o[0] /= l; o[1] /= l; o[2] /= l; } return l; };
  const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [0, 0, 0];
  const mean = (v, k) => NF[v[0] * 3 + k] + NF[v[1] * 3 + k] + NF[v[2] * 3 + k];
  for (let t = 0; t < nT; t++) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], a = at(v[0]); const A = nrm(a, at(v[1]), at(v[2]), n) / 2; if (n[0] * mean(v, 0) + n[1] * mean(v, 1) + n[2] * mean(v, 2) < 1.8) { const mx = mean(v, 0), my = mean(v, 1), mz = mean(v, 2), l = hypot(mx, my, mz); if (l > 2) { n[0] = mx / l; n[1] = my / l; n[2] = mz / l; } } const e = -(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]); const q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * e, n[1] * n[1], n[1] * n[2], n[1] * e, n[2] * n[2], n[2] * e, e * e, 1]; for (const i of v) { adj[i].push(t); for (let k = 0; k < 11; k++) Q[i * 11 + k] += q[k] * A; } }
  const cost = (u, v, p) => { const o = u * 11, w = v * 11, q = k => Q[o + k] + Q[w + k], [x, y, z] = p; return Math.max(0, q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9)) / (q(10) || 1); };
  const lim = err * err, best = (u, v) => { const a = at(u), b = at(v); if (hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > maxLen) return null; let p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c = cost(u, v, p); // step the midpoint back onto the field, then compare with the ends
    if (c > lim * .02 && c < lim * 5) { const h = .05, d = f(...p), gx = (f(p[0] + h, p[1], p[2]) - d) / h, gy = (f(p[0], p[1] + h, p[2]) - d) / h, gz = (f(p[0], p[1], p[2] + h) - d) / h, l = gx * gx + gy * gy + gz * gz; if (l > .3 && Math.abs(d) < 1) { const r = [p[0] - gx * d / l, p[1] - gy * d / l, p[2] - gz * d / l], cr = cost(u, v, r); if (cr < c) { c = cr; p = r; } } }
    const ca = cost(u, v, a), cb = cost(u, v, b); if (ca < c * .8) { c = ca; p = a; } if (cb < c * .8) { c = cb; p = b; } return [c, p]; };
  const norm = (i, x, y, z) => { const h = .05, d = f(x, y, z), gx = f(x + h, y, z) - d, gy = f(x, y + h, z) - d, gz = f(x, y, z + h) - d, l = hypot(gx, gy, gz) || 1; i[0] = gx / l; i[1] = gy / l; i[2] = gz / l; return i; }, tn = [0, 0, 0];
  // long edges may only join points whose skin faces nearly the same way, so highlights stay clean
  const shades = (p, q, ring, skip) => { for (const x of ring) { if (x === skip) continue; const l = hypot(p[0] - P[x * 3], p[1] - P[x * 3 + 1], p[2] - P[x * 3 + 2]); if (l < 3.5) continue; const c = q[0] * NF[x * 3] + q[1] * NF[x * 3 + 1] + q[2] * NF[x * 3 + 2]; if (c < Math.cos(Math.min(1, shade / l))) return false; } return true; };
  const H = [], push = e => { let i = H.length; H.push(e); while (i) { const j = (i - 1) >> 1; if (H[j][0] <= e[0]) break; H[i] = H[j]; i = j; } H[i] = e; }, pop = () => { const r = H[0], e = H.pop(), m = H.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
  const offer = (u, v) => { const r = best(u, v); if (r && r[0] < lim) push([r[0], u, v, r[1], ver[u], ver[v]]); };
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3]; if (a < b) offer(a, b); }
  const ringOf = u => { const s = new Set(); for (const t of adj[u]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== u) s.add(T[t * 3 + k]); return s; }, m = [0, 0, 0];
  const keeps = (u, other, p) => { for (const t of adj[u]) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(other)) continue; const a = v.map(at); const l0 = nrm(...a, n), q0 = l0 / Math.max(1e-9, (a[0][0] - a[1][0]) ** 2 + (a[0][1] - a[1][1]) ** 2 + (a[0][2] - a[1][2]) ** 2, (a[2][0] - a[1][0]) ** 2 + (a[2][1] - a[1][1]) ** 2 + (a[2][2] - a[1][2]) ** 2, (a[0][0] - a[2][0]) ** 2 + (a[0][1] - a[2][1]) ** 2 + (a[0][2] - a[2][2]) ** 2); a[v.indexOf(u)] = p; const l = nrm(...a, m); const e = Math.max(hypot(a[0][0] - a[1][0], a[0][1] - a[1][1], a[0][2] - a[1][2]), hypot(a[2][0] - a[1][0], a[2][1] - a[1][1], a[2][2] - a[1][2]), hypot(a[0][0] - a[2][0], a[0][1] - a[2][1], a[0][2] - a[2][2])); if (l < e * e * Math.min(.02, q0) || (q0 > .004 && n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < .9 && (n[0] * mean(v, 0) + n[1] * mean(v, 1) + n[2] * mean(v, 2) > 1.8 || m[0] * mean(v, 0) + m[1] * mean(v, 1) + m[2] * mean(v, 2) < 2.1))) return false; /* a folded triangle may turn back over */ } return true; };
  while (H.length) { const [, u, v, p, a, b] = pop(); if (gone[u] || gone[v] || ver[u] !== a || ver[v] !== b) continue; const ru = ringOf(u), rv = ringOf(v); let both = 0; for (const x of ru) if (rv.has(x)) both++; if (both !== 2 || !keeps(u, v, p) || !keeps(v, u, p)) continue; { const a = u * 3, b = v * 3, c = NF[a] * NF[b] + NF[a + 1] * NF[b + 1] + NF[a + 2] * NF[b + 2]; if (c > .996) { tn[0] = NF[a]; tn[1] = NF[a + 1]; tn[2] = NF[a + 2]; } else norm(tn, p[0], p[1], p[2]); } if (!shades(p, tn, ru, v) || !shades(p, tn, rv, u)) continue; NF.set(tn, u * 3);
    for (const t of adj[v]) { let k = 0; for (; k < 3; k++) if (T[t * 3 + k] === u) break; if (k < 3) { dead[t] = 1; continue; } for (k = 0; k < 3; k++) if (T[t * 3 + k] === v) T[t * 3 + k] = u; adj[u].push(t); } gone[v] = 1; adj[v] = []; const nb = new Set([...ru, ...rv]); nb.delete(u); nb.delete(v); for (const x of nb) adj[x] = adj[x].filter(t => !dead[t]); adj[u] = adj[u].filter(t => !dead[t]);
    P[u * 3] = p[0]; P[u * 3 + 1] = p[1]; P[u * 3 + 2] = p[2]; for (let k = 0; k < 11; k++) Q[u * 11 + k] += Q[v * 11 + k]; ver[u]++; for (const x of ringOf(u)) offer(u, x); }
  const id = new Int32Array(nV).fill(-1), V = [], F = []; for (let t = 0; t < nT; t++) if (!dead[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (id[v] < 0) { id[v] = V.length / 3; V.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } F.push(id[v]); }
  const o = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })).simplify(.012); if (o.status() !== 'NoError') throw new Error('sculpt: ' + o.status()); if (process.env.SCULPT) console.log("sculpt", nT0, nT, "->", o.numTri(), t1 - t0, Date.now() - t1, 'ms, off the field', off); const r = L.fin(o, finish); L.sdfOf.set(r.originalID(), f); return r;
}

export default function ({ D, L, add, parts }) {
  const { S, cut, fin } = L, U = (...a) => L.U(a.flat(9)), d = (k, id = 'cam_cover') => D.d(id, k), raw = (k, id = 'cam_cover') => D.raw(id, k);
  const FY = D.flangeY + 1;                       // cover flange, 1 mm of gasket showing under it
  const WALL = 4, TOP = 388, CZ = 65, HA = 43, HY = 352, HB = TOP - HY, HN = 2.2; // hump: half width, where the flank ends, crown height, fullness
  const FLOOR = 358, X1 = 319, CAMY = D.camY, CAMZ = D.camZ;
  const PLUG = D.cylX, BI = raw('intake_side_bolts_x'), BE = raw('exhaust_side_bolts_x'), BV = raw('valley_bolts_x'), BF = raw('front_lip_bolts'), BZ = d('side_bolt_z');
  const [FX, FZ] = raw('filler_centre'), BRX = d('breather_x'), BRY = 367, CLIP = [141, 224.2].map(x => [x - 6.6, raw('valley_clip_screws')[0][1]]); // comb screws: measured at x 134.3 and 218.6 in the photo of a bare cover, placed within 1.1 mm of that so the combs meet the leads
  const HW = 1 / HN;
  // ---- hump cross-section: straight flanks into a superellipse crown, t = distance inside the outer skin
  const hump2 = (y, z, a, b) => { const u = abs(abs(z) - CZ); if (y <= HY) return u - a; const p = u / a, q = (y - HY) / b; if (p < 1e-6 && q < 1e-6) return -min(a, b); const F = (p ** HN + q ** HN) ** HW, k = F ** (1 - HN); return (F - 1) / hypot(k * p ** (HN - 1) / a, k * q ** (HN - 1) / b); };
  const rnd = (a, b, r) => { a += r; b += r; const A = max(a, 0), B = max(b, 0); return sqrt(A * A + B * B) + min(max(a, b), 0) - r; }; // rounded edge between two faces
  const hump = (t, x0, x1, r) => (x, y, z) => { const e = rnd(hump2(y, z, HA - t, HB - t), x - x1, r); return max(e, x0 - x); };
  // ---- front arch: a stadium concentric with the two cam pulleys, with a D bulge over each
  // Read off the straight top view of a bare cover and the two engine photos, scaled on the bolt spacing and corrected for height:
  // flat top about 44 wide from X = -134 to -90, 19 above the barrels, edge radius about 5, rear shoulder near vertical, bulges out to X = -157.
  // The rear wall sits a little further back (-78) because the pulleys (to X = -83.6) have to fit in front of it.
  const R0 = 65, DC = 65, DA = 42, DB = 36, DY = 349;
  // the front face drops back between the bulges and at its corners, which leaves room for the two lip bolts and a socket
  const CHN = [-.836, .549], CHC = 177.4, DIP = [-164, 30.3];
  const ss = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
  const arch = (t, x0, x1, r, xb) => (x, y, z) => { const az = abs(z); const s = hypot(max(az - CAMZ, 0), max(y - CAMY, 0)) - (R0 - t); const foot = t ? 0 : 5 * (1 - ss((y - 350) / 6)); let a = rnd(s, max(x0 + 6 * ss((y - 352) / 46) - x, x - x1 - foot), r);
    if (x < -104) { const w = t ? 4 : 0, k = 4, c1 = CHN[0] * x + CHN[1] * az - CHC + w, h1 = max(k - abs(a - c1), 0) / k; a = max(a, c1) + h1 * h1 * k * .25; const c0 = DIP[1] + w - hypot(x - DIP[0], z), h0 = max(k - abs(a - c0), 0) / k; a = max(a, c0) + h0 * h0 * k * .25; }
    if (x > -120 || az > 135) return a; const u = abs(az - DC) / (DA - t), v = max(0, y - DY) / (DB - t), n = 2.7; const F = (u ** n + v ** n) ** (1 / n) || 1e-6, k = F ** (1 - n); const e = (F - 1) / hypot(k * u ** (n - 1) / (DA - t), k * v ** (n - 1) / (DB - t), 1e-6);
    const b = rnd(e, xb - x, max(3, 8 - t)); const h = max(3 - abs(a - b), 0) / 3; return min(a, b) - h * h * 3 * .25; };
  // only evaluate small features near their own box
  const near = (f, x0, y0, z0, x1, y1, z1, m = 12) => (x, y, z) => { const a = max(x0 - x, x - x1, 0), b = max(y0 - y, y - y1, 0), c = max(z0 - z, z - z1, 0); const q = hypot(a, b, c); return q > m ? q : f(x, y, z); };
  const vcyl = (x, z, r, y0, y1, e = 2) => near(S.cyl([x, y0, z], [x, y1, z], r, e), x - r, y0, z - r, x + r, y1, z + r);
  const post = (x, z, zin, r, y0, y1) => near(S.U(.5, S.cyl([x, y0, z], [x, y1, z], r, 1.8), S.box(x - r, y0, min(z, zin), x + r, y1, max(z, zin), 1.8)), x - r, y0, min(z - r, zin), x + r, y1, max(z + r, zin));
  const postX = (x, z, xin, r, y0, y1) => near(S.U(.5, S.cyl([x, y0, z], [x, y1, z], r, 1.8), S.box(min(x, xin), y0, z - r, max(x, xin), y1, z + r, 1.8)), x - r, y0, z - r, xin, y1, z + r);
  const Y0 = FY - 5;                              // cast below the flange, then machined back
  const flange = (x, y, z) => { const w = 112 + 6.5 * ss((-2 - x) / 58); const a = abs(z) - w, b = abs(x - 119) - 198; const s = rnd(a, b, 7); return rnd(s, y - (FY + 6.5), 2); };
  const valley = (x, y, z) => max(rnd(rnd(y - FLOOR, x - 313, 4), abs(z) - 40, 1), -78 - x);
  const pcvU = [0, .5, -.866], pcvP = [d('pcv_hole') && raw('pcv_hole')[0], 368, -92], onPcv = s => pcvP.map((v, i) => v + pcvU[i] * s);
  const EAR = 364.6, LIP = 357;
  const ears = [...BI.map(x => post(x, -BZ, -96, 8.6, Y0, EAR)), ...BE.map(x => post(x, BZ, 96, 8.6, Y0, EAR))];
  const lips = BF.map(([x, z], i) => postX(x, z, i ? -128 : -132, 8.8, Y0, LIP));
  const lug2 = (() => { const a = [290, BZ], b = [331, 122.5], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz; return near((x, y, z) => { const t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)); const s = hypot(x - a[0] - dx * t, z - a[1] - dz * t); return rnd(s - 5.2, abs(y - 346) - 7, 1.5); }, 284, 339, 107, 337, 353, 129); })();
  const ob0 = S.U(3.5, hump(0, -80, X1, 15), arch(0, -141, -78, 5, -157));
const outerBody = ob0;
  const body = S.U(5, outerBody, valley, flange);
  const outer = S.U(6, body, ears, lips, lug2, vcyl(331, 122.5, 8.2, FY + .6, 356.8),
    near(S.U(3, S.box(300, 345.5, -31, 333.5, 356.8, -14.5, 2), S.box(296, 340, -28, 311, 363, -24, 1.5)), 296, 340, -31, 334, 363, -14), // two ears for the coil bracket, places measured on the bracket: (323, -23) and (331, 123)
    vcyl(FX, FZ, d('filler_neck_outer') / 2, 365, 397, 1.5),
    near(S.cyl([BRX, BRY, 88], [BRX, BRY, 114], 9.8, 1.5), BRX - 10, BRY - 10, 88, BRX + 10, BRY + 10, 114),
    near(S.cyl(onPcv(-4), onPcv(20.5), 15.2, 1.5), 126, 350, -118, 158, 392, -80));
  // raised rim of the arch's lower edge
  const outer2 = (x, y, z) => outer(x, y, z) - 1.3 * ss((FY + 8.5 - y) / 5) * ss((-68 - x) / 5);
  const cavity = S.U(4, hump(WALL, -72.5, X1 - WALL, 11), (x, y, z) => rnd(rnd(rnd(y - (FLOOR - WALL), x - 309, 3), abs(z) - 40, 1), -72.5 - x, 2.5));
  const archIn = arch(2.8, -138.2, -81.2, 3.5, -153.5);
  const hollow = (x, y, z) => -min(cavity(x, y, z), archIn(x, y, z));
  // ---- underside: plug collars, bolt bosses, stiffening ribs, baffle seats
  const NR = d('filler_neck_outer') / 2, BAF = 371.2, PL = [[-1, 101.6, 295.6, 43, 87], [1, 9, 211, 43, 87]];
  const LINES = [[-60, -65, 90, -65], [10, -84, 10, -36], [60, -84, 60, -65], [222, 65, 305, 65], [262, 38, 262, 84], [226, 65, 226, 88]], DOTS = [[-52, -65], [10, -82], [10, -40], [60, -82], [82, -65], [262, 82], [262, 41], [300, 65]];
  const collars = PLUG.map(x => vcyl(x, 0, 20.5, Y0, 354.8, 1)), vb = BV.map((x, i) => i === 1 ? vcyl(x, 0, 8.6, Y0, 354.8, 1) : near(S.U(4, S.cyl([x, Y0, 0], [x, 354.8, 0], 9.6, 1), S.box(min(x, PLUG[i ? 3 : 0]), Y0, -7.2, max(x, PLUG[i ? 3 : 0]), 354.8, 7.2, 1)), min(x - 10, PLUG[i ? 3 : 0]), Y0, -10, max(x + 10, PLUG[i ? 3 : 0]), 354.8, 10)); // the end bosses run into the plug wells next to them: photo cover4
  const core = S.U(3, hollow, collars, vb); // like a sand core: the space inside the casting, negated
  // raised rims on the valley floor
  // outside and inside are meshed separately: in one field the thin wall falls between grid points and gets pitted
  let cover = sculpt(L, outer2, [-163.13, Y0 - 1.37, -146.21, 342.3, 410.83, 146.17], 2.7, 'castAl', .11);
  const inner = sculpt(L, (x, y, z) => -core(x, y, z), [-161.37, Y0 - 5.11, -143.73, 317.9, 411.37, 143.61], 2.7, 'castAl', .11);
  // ribs and pads stand a fixed height proud of the roof, the baffle seats end on one plane
  // crossed ribs with round pads (photo cover4): rounded crest, fillet at the root; t = depth below the roof
  const segD = (x, z, [a, b, c, e]) => { const u = c - a, w = e - b, k = min(1, max(0, ((x - a) * u + (z - b) * w) / (u * u + w * w))); return hypot(x - a - k * u, z - b - k * w); };
  const ribF = (x, y, z) => { const t = -cavity(x, y, z), g = 2.2 * max(0, 1 - max(t, 0) / 2.2) ** 2; let r = 99, p = 99; for (const l of LINES) r = min(r, segD(x, z, l)); for (const [a, b] of DOTS) p = min(p, hypot(x - a, z - b)); return min(rnd(r - 1.5 - g, max(t - 4, -1.6 - t), 1.2), rnd(p - 4.4 - g, max(t - 5.2, -1.6 - t), 1)); };
  const ribs = U(sculpt(L, ribF, [-67.1, 350.3, -91.7, 97.3, 387.9, -29.6], 1.25, 'castAl', .06), sculpt(L, ribF, [215.2, 350.3, 31.1, 312.4, 387.9, 95.3], 1.25, 'castAl', .06));
  const seat = L.exY(L.u2(PL.map(([s, x0, x1, z0, z1]) => { const a = min(s * z0, s * z1), b = max(s * z0, s * z1); return L.roundCs(L.rect(x0 + 1.4, a + 1.4, x1 - 1.4, b - 1.4), 1.5).subtract(L.rect(x0 + 4.6, a + 4.6, x1 - 4.6, b - 4.6)); })), BAF, 392);
  cover = cover.subtract(inner.subtract(U(ribs, fin(seat, 'castAl'))));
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
  const pads = [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ])].map(([x, z]) => L.cylY(EAR - 1.5, EAR + .4, 7.4, x, z)).concat(BF.map(([x, z]) => L.cylY(LIP - 1.5, LIP + .4, 7.4, x, z)), BV.map(x => L.cylY(FLOOR + 1, FLOOR + 3.1, 7.6, x, 0)), PLUG.map(x => L.latheY([[FLOOR - 1, 17], [FLOOR + 1.6, 17], [FLOOR + 1.9, 16.6]]).translate([x, 0, 0])), [L.latheY([[387, 20], [387, NR + .1], [387.4, NR + .4], [396.8, NR + .4], [397.3, NR - .1]]).translate([FX, 0, FZ])]);
  cover = cover.add(M(pads));
  const bolts = [...BI.map(x => [x, -BZ]), ...BE.map(x => [x, BZ])];
  const thr = []; for (let y = 376; y < 394; y += 3.6) thr.push([y, 18.7], [y + 1, 20], [y + 2.2, 20], [y + 3.2, 18.7]);
  const fill = L.latheY([[360, 18.7], ...thr, [396, 18.7], [398, 20.7]], 64).translate([FX, 0, FZ]);
  const pcvM = L.frameY(pcvP, pcvU);
  cover = cut(cover, M(bolts.map(([x, z]) => L.cylY(FY - 1, EAR + 3, 3.4, x, z)), BF.map(([x, z]) => L.cylY(FY - 1, LIP + 3, 3.4, x, z)), BV.map(x => L.cylY(FY - 1, FLOOR + 6, 3.4, x, 0)), PLUG.map(x => L.latheY([[FY - 1, 14.5], [FLOOR + 1, 14.5], [FLOOR + 3, 16.5]], 56).translate([x, 0, 0])), fill,
    bolts.map(([x, z]) => L.cylY(EAR + .4, EAR + 14, 7.7, x, z)), BF.map(([x, z]) => L.cylY(LIP + .4, LIP + 60, 8.4, x, z)), L.cylY(0, 8, 17.5).transform(L.frameY(onPcv(20.2), pcvU)), L.cylZ(85, 104, 4.4, BRX, BRY), L.cylZ(101, 118, 6, BRX, BRY), L.latheY([[0, 10], [19.7, 10], [21.5, 11.8]], 48).transform(pcvM), L.cylY(FY, 360, 4.2, 323, -23), L.cylY(FY, 360, 4.2, 331, 122.5), L.cylY(356.8, 361, 13.4, 323, -23), L.cylY(356.8, 361, 9, 331, 122.5),
    [-1, 1].map(s => L.cylX(-84, -71, 28.1, CAMY, s * CAMZ)), L.cylX(309, 325, 28.1, CAMY, -CAMZ), CLIP.map(([x, z]) => L.cylY(348, 362, 2.55, x, z, 16))));

  // ---- gasket and its groove ----
  const rr = (x0, z0, x1, z1, r) => L.roundCs(L.rect(x0, z0, x1, z1), r), GH = 3.2;
  const ring = L.u2(bolts.map(([x, z]) => L.ring2(7.3, 4.6, x, z))); // closed eyes at the eight side bolts: maker photos
  let main = rr(-78, -110, 315.5, 110, 5).subtract(rr(-73.6, -105.8, 311.4, 105.8, 3)).subtract(L.u2(bolts.map(([x, z]) => L.circ(4.6, x, z)))).add(ring).subtract(L.u2([-1, 1].map(s => L.rect(-82, s * CAMZ - 27.2, -70, s * CAMZ + 27.2)), L.rect(308, -CAMZ - 27.2, 318, -CAMZ + 27.2)));
  const rings = L.u2(PLUG.map(x => L.ring2(17, 14.9, x, 0)), BV.map(x => L.ring2(6.6, 4.4, x, 0)));
  // the centre string: four plug rings and three bolt rings joined by short bars, tied to the loop at both ends (Corteco 440209P and Herth+Buss J1223015 photos)
  const bar = (a, b, w) => L.rect(a, -w, b, w), [q0, q1, q2, q3] = PLUG, ties = L.u2(bar(q0 + 16, q1 - 16, 1.2), bar(q1 + 16, BV[1] - 5.6, 1.2), bar(BV[1] + 5.6, q2 - 16, 1.2), bar(q2 + 16, q3 - 16, 1.2), bar(-75, BV[0] - 5.6, .8), bar(BV[2] + 5.6, 313, .8), [BV[0] - 14, BV[2] + 14].map(x => L.circ(1.7, x, 0, 16)));
  const necks = L.u2(bar(BV[0] + 5.6, q0 - 16, 1.5), bar(q3 + 16, BV[2] - 5.6, 1.5)), web = L.u2(rings, necks), key = L.u2(bar(BV[0], q0, 5), bar(q3, BV[2], 5)).subtract(L.u2(PLUG.map(x => L.circ(14.9, x, 0)), BV.map(x => L.circ(4.4, x, 0))));
  let bul; const bul0 = L.u2([-1, 1].map(s => L.roundCs(L.rect(-155.2, s * DC - DA + 1.8, -110, s * DC + DA - 1.8), 9))); const aw = 1.7;
  bul = bul0.add(rr(-139.2, -139.2, -71.8, 139.2, 12).subtract(L.u2([-1, 1].map(s => L.poly(s > 0 ? [[-200, (CHC - 1.8 - 200 * .836) / .549], [-60, (CHC - 1.8 - 60 * .836) / .549], [-200, 400]] : [[-200, -(CHC - 1.8 - 200 * .836) / .549], [-200, -400], [-60, -(CHC - 1.8 - 60 * .836) / .549]])), L.circ(DIP[1] + 1.8, DIP[0], 0, 96)))); const front = bul.subtract(bul.offset(-aw, 'Miter', 2)).subtract(L.rect(-100, -110, -60, 110)).add(L.u2([-1, 1].map(s => L.rect(-78, min(s * 104, s * 139), -78 + aw, max(s * 104, s * 139))))).subtract(L.u2(BF.map(([x, z]) => L.circ(4.4, x, z)))).intersect(L.rect(-170, -141, -71, 141));
  const halfRing = (x0, x1, z, ri, ro) => L.exX(L.ring2(ro, ri, z, CAMY).intersect(L.rect(z - 40, FY - 1, z + 40, CAMY + 40)), x0, x1);
  const arcs = [halfRing(-77.5, -73, -CAMZ, 27, 28.1), halfRing(-77.5, -73, CAMZ, 27, 28.1), halfRing(311.4, 315.5, -CAMZ, 27, 28.1)];
  const gM = main.subtract(L.rect(-79, 200, -74, 210));
  const groove = U(L.exY(gM.offset(.05, 'Miter', 2), FY - 2, FY + GH), L.exY(L.u2(web, key).offset(.05, 'Round', 2, 24), FY - 2, FY + 2), L.exY(front.offset(.05, 'Miter', 2), FY - 2, FY + 2.2));
  cover = cut(cover, fin(groove, 'castAl'));
  const gasket = fin(U(L.exY(gM, FY - 1, FY + GH), L.exY(web, FY - 1, FY + 2), L.exY(ties, FY - .97, FY - .03), L.exY(front, FY, FY + 2.2), arcs), 'rubber');
  add('cam_cover', [cover, fin(L.latheRing([[0, 4.4], [0, 6], [30, 5.9], [31, 6], [32.5, 6], [34, 5], [34, 4.4]], 28).translate([BRX, BRY, 103.6]), 'steel')]);
  add('cam_cover_gasket', gasket);

  // ---- bolts ----
  const bolt = L.bolt({ d: 6, L: 43, af: d('head_across_flats', 'cam_cover_bolts'), flange: 14, finish: 'zinc' }), short = L.bolt({ d: 6, L: 16, af: 10, flange: 14, finish: 'zinc' }); // M6x43: research/fasteners.json; the two short lip bolts are ours
  add('cam_cover_bolts', [...bolts.map(([x, z]) => ({ geo: bolt, at: L.tr(x, EAR + .4, z) })), ...BV.map(x => ({ geo: bolt, at: L.tr(x, FLOOR + 3.1, 0) })), ...BF.map(([x, z]) => ({ geo: short, at: L.tr(x, LIP + .4 + 1.6, z) }))]);

  // ---- baffles: pressed plates with embossed drains, each on its own screws ----
  const scr = (x, y, z) => L.latheY([[-1.6, 2.2], [-1, 3.4], [0, 3.6]], 16).translate([x, y, z]);
  const plate = (cs2, holes, y0, dents) => { let p = L.exY(L.roundCs(cs2, 3).subtract(L.u2(holes)), y0, y0 + 1.2, .3); const dn = dents.map(([x, z, a, b]) => L.exY(L.slot(x, z - b, x, z + b, a), y0 - 2.2, y0 + .6, [1.5, 0])); return p.add(U(dn)); };
  const plates = PL.map(([s, x0, x1, z0, z1]) => { const z = s < 0 ? [-z1, -z0] : [z0, z1], sc = [[x0 + 4, z[0] + 4], [x1 - 4, z[0] + 4], [x0 + 4, z[1] - 4], [x1 - 4, z[1] - 4], [(x0 + x1) / 2, z[0] + 4]]; const c = (z[0] + z[1]) / 2;
    const slab = plate(L.rect(x0, z[0], x1, z[1]), [], BAF - 1.2, [[x0 + 24, c + 8, 5, 5], [x0 + 62, c + 8, 5, 5], [x0 + 112, c + 2, 6, 11]]); return U(fin(slab, 'baffle'), fin(U(sc.map(([x, y]) => scr(x, BAF - 1.2, y))), 'zinc')); });
  const vx0 = 60, vx1 = 197, vy = FLOOR - WALL - 4.4; const vh = [L.circ(23, PLUG[1], 0), L.circ(23, PLUG[2], 0), L.circ(14.5, BV[1], 0), L.circ(3.6, CLIP[0][0], CLIP[0][1])];
  const vplate = U(fin(plate(L.rect(vx0, -28, vx1, 28), vh, vy, [[112, 15, 4, 5], [145, -15, 4, 5]]), 'baffle'), fin(U([[vx0 + 5, -23], [vx1 - 5, -23], [vx0 + 5, 23], [vx1 - 5, 23]].map(([x, z]) => [scr(x, vy, z), L.cylY(vy + 1.2, FLOOR - WALL, 3, x, z, 16)])), 'zinc'));
  add('cam_cover_baffles', [...plates, vplate]);

  // ---- oil filler cap ----
  // after the Japanparts KO-019 photos (top and underside) and the owner's engine photos: eight rounded lobes with fine grip ribs, a sunk round disc with a raised oil can, hollow skirt, hollow threaded neck
  { const R = d('diameter', 'oil_filler_cap') / 2, H = d('height', 'oil_filler_cap'), n = d('lobes', 'oil_filler_cap'), NK = 11, T0 = 397.6, T1 = T0 + H - NK, DR = 14.5;
    const lobes = r => L.roundCs(L.circ(R + r, 0, 0, 160).subtract(L.u2([...Array(n)].map((_, i) => { const a = 2 * PI * (i + .5) / n, q = R + r + 8.2; return L.circ(12, q * cos(a), q * sin(a), 48); }))), 3);
    const grip = L.u2([...Array(n)].flatMap((_, i) => [-2, -1, 0, 1, 2].map(k => { const a = 2 * PI * i / n + k * 2.35 / R; return L.circ(.62, (R + .1) * cos(a), (R + .1) * sin(a), 10); })));
    let c = cut(L.exY(lobes(0), T0 + 1.2, T1, [.5, 2.6]), L.exY(grip, T0 + 3, T1 - 3), L.exY(lobes(-2.6), T0 - 1, T0 + 7), L.latheY([[T1 - .5, 22.6], [T1 - .5, 23.4], [T1 + 1, 24.4], [T1 + 1, 21.6]].map(p => p), 72).subtract(L.cylY(T1 - 2, T1 + 2, 22.4, 0, 0, 72)), L.latheY([[T1 - 1.3, DR - .4], [T1 - .9, DR], [T1 + 1, DR + .5]], 64));
    const nk = []; for (let y = 387.8; y < 394; y += 3.6) nk.push([y - .7, 17.4], [y + .1, 18.55], [y + .9, 18.55], [y + 1.7, 17.4]);
    c = U(c, L.latheY([[T0, 24.6], [T0 + 7.5, 24.6]], 64), L.latheY([[T0 - NK, 16.6], [T0 - NK + .8, 17.4], ...nk.filter(p => p[0] > T0 - NK + .9), [T0 + 1, 17.4]], 72)).subtract(U(L.latheY([[T0 - NK - 1, 15], [T0 + 3, 14.6]], 56)));
    // oil can: body, spout, handle, drop
    const can = L.u2(L.poly([[-7, -3.5], [-7, 5], [5, 5], [5, -1], [13, -6], [12, -7.5], [3.4, -3.5]].reverse()), L.rect(-4, -6, 1, -3), L.ring2(4, 2.6, -8.5, 0).intersect(L.rect(-14, -5, -7, 5)), L.circ(1.5, 14.6, -1.6), L.poly([[13.3, -2.2], [14.6, -5.2], [15.9, -2.2]]));
    c = c.add(L.exY(can.translate(-1.4, 0).scale([.76, .76]), T1 - 1.6, T1 - .5, [0, .2]));
    add('oil_filler_cap', [fin(c, 'plastic').translate([FX, 0, FZ]), fin(L.latheY([[397.3, 23.4], [398.6, 23.4]], 64).subtract(L.latheY([[390, 17.5], [400, 17.5]], 48)).translate([FX, 0, FZ]).subtract(L.latheY([[T0, 24.6], [402, 24.6]], 64).translate([FX, 0, FZ])), 'rubber')]); }

  // ---- PCV valve and grommet, built along the boss axis ----
  { const g = L.latheRing([[4, 6.4], [4, 9.2], [5.5, 10], [20.2, 10], [20.2, 13], [24.5, 13], [25.5, 12], [25.5, 6.4]].map(([a, r]) => [a, r]), 40).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
    const v = cut(L.latheY([[3, 5], [4.5, 6.4], [25.5, 6.4], [25.6, 9], [28.5, 9], [28.6, 6.6], [33, 6.6], [35, 4.4], [43.5, 4.4], [44.5, 5.2], [46, 5.2], [48, 3.8]], 40), L.latheY([[2, 3], [30, 3], [31, 2.2], [50, 2.2]], 20)); const at = pcvM;
    add('pcv_valve', [{ geo: fin(g, 'rubber'), at }, { geo: fin(v, 'zincYellow'), at }]); }

  // ---- breather: hose from the stub, bright pipe down the front corner and across the lip, hose to the intake pipe ----
  { const hr = d('hose_diameter', 'breather_hose') / 2, pr = d('pipe_diameter', 'breather_hose') / 2; const PY = 360.5, ZS = 152, PX = -166;
    // eng3, camera fitted on the cover bolts: the hose hangs below the lip and meets the pipe near x -100, y 330, z 150 (about +/-12)
    const h1 = L.spline([[BRX, BRY, 116], [BRX, BRY, 122], [BRX, BRY, 128], [BRX, BRY, 135], [BRX, BRY - 2, 143], [BRX - 3, BRY - 10, 151], [BRX - 12, BRY - 24, 154], [-22, 334, ZS], [-48, 329.5, ZS], [-70, 328.8, ZS], [-88, 330, ZS], [-96, 331.4, ZS], [-106, 333.2, ZS]], 7);
    const pipe = L.bend([[-92, 330.7, ZS], [PX, 344, ZS], [PX, PY, 108], [PX, PY - 1, -58], [PX - 16, PY - 20, -92]], [20, 30, 16], 8);
    const clamp = (p, dir, r) => { const c = L.latheRing([[-4, r], [-4, r + .8], [4, r + .8], [4, r]], 32).transform([0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]); return U(c, L.box(r, -4, -3, r + 7, 4, -1.8), L.box(r, -4, 1.8, r + 7, 4, 3), L.box(r - .4, -4, -3, r + .8, 4, 3).subtract(L.latheY([[-5, r], [5, r]], 32))).transform(L.frameY(p, dir, [0, 1, 0])); };
    const e = pipe[pipe.length - 1], q = pipe[pipe.length - 2], u = L.nrm(e.map((v, i) => v - q[i])), al = (s, y = 0) => e.map((v, i) => v + u[i] * s + (i === 1 ? y : 0));
    const h2 = L.spline([al(-16), al(-2), al(14), al(30, 3), al(46, 8)], 7);
    add('breather_hose', [fin(L.tube(h1, hr + .6, pr + .2, { n: 20 }), 'rubber'), fin(L.tube(h2, hr + .6, pr, { n: 20 }), 'rubber'), fin(U(clamp([BRX, BRY, 126], [0, 0, 1], hr + .7), clamp([-98, 331.8, ZS], L.nrm([-74, 13.3, 0]), hr + .7), clamp(al(-8), u, hr + .7)), 'zinc')]);
    // each clip: a strap round the pipe with a tab under the lip bolt
    const clip = (x, z) => { const y = LIP + .4; const arm = L.exZ(L.rect(PX, y, x + 5.4, y + 1.6).add(L.circ(pr + 1.6, PX, PY - .5)).subtract(L.circ(pr, PX, PY - .5)), z - 5.5, z + 5.5, .3); return arm.subtract(L.cylY(y - 1, y + 3, 3.3, x, z)); };
    const p = L.tube(pipe, pr, pr - 1.2, { n: 20 }); const cl = U(BF.map(([x, z]) => clip(x, z))).subtract(L.sweep(pipe, pr, { n: 20 }));
    add('breather_metal_pipe', U(fin(p, 'zinc'), fin(cl, 'zinc'))); }

  // ---- plug lead combs ----
  // B-38 shows them standing across the valley, five teeth and four slots. The bare covers in the photos have one screw pad per comb, on the exhaust side, and nothing
  // on the intake side, so each comb gets one screw and a plain foot at the other end (INFERRED). Slot centres match the plug leads.
  { const slots = [-1.5, -.5, .5, 1.5].map(k => k * 9.93), Y = 376 - FLOOR, SZ = CLIP[0][1];
    let cb = L.roundCs(L.rect(-21.7, 0, 21.7, 25), 1.2); cb = cb.subtract(L.u2(slots.flatMap(z => [L.circ(3.8, z, Y, 28), L.rect(z - 3.4, Y, z + 3.4, 40)]))); cb = cb.subtract(L.u2([-22.1, 22.1].map(z => L.rect(z - 1.2, 21, z + 1.2, 40))));
    const foot = (z, y) => L.exY(L.roundCs(L.rect(-10.6, z - 4.6, 0, z + 4.6), 1.5), y, y + 2.4, .3), kk = fin(U(L.exX(cb, -1.3, 1.3) /* no chamfer: it folds over itself at the slot corners and closes the slots */, foot(-SZ, 0), foot(SZ, 1.4)).subtract(U(L.cylY(0, 5, 2.7, -6.6, SZ, 16), L.cylY(3.8, 30, 6.6, -6.6, SZ, 32) /* room for the driver */)), 'plastic');
    const sc = L.bolt({ d: 5, L: 12, af: 8, flange: 9, finish: 'zinc' });
    add('plug_wire_protectors', CLIP.flatMap(([x, z]) => [{ geo: kk, at: L.tr(x + 6.6, FLOOR, 0) }, { geo: sc, at: L.tr(x, FLOOR + 3.8, z) }])); }
}
