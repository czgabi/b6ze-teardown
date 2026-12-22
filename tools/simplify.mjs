// Fewer triangles for the same shape: pairs of neighbouring points are joined while the surface stays within `eps` mm.
// Points are only ever dropped, never moved, so every level uses the same list of points. Hard edges, finish borders
// and corners stay where they are, unless `loose` (for far away) lets small ones go too.
export function simplify(pos, nf, index, { eps, turn = .97, flat = .9, loose = false, passes = 60 }) {
  const nv = pos.length / 3, pid = new Int32Array(nv), seen = new Map(); let np = 0; const P = [];
  for (let i = 0; i < nv; i++) { const k = `${pos[3 * i]},${pos[3 * i + 1]},${pos[3 * i + 2]}`; let p = seen.get(k); if (p === undefined) { seen.set(k, p = np++); P.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); } pid[i] = p; }
  let tri = Uint32Array.from(index), nt = tri.length / 3; const Q = new Float64Array(np * 10), n = [0, 0, 0], E2 = eps * eps;
  const normal = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; n[0] = uy * vz - uz * vy; n[1] = uz * vx - ux * vz; n[2] = ux * vy - uy * vx; const L = Math.hypot(n[0], n[1], n[2]); if (L > 0) { n[0] /= L; n[1] /= L; n[2] /= L; } return L; };
  for (let t = 0; t < nt; t++) { const a = pid[tri[3 * t]], b = pid[tri[3 * t + 1]], c = pid[tri[3 * t + 2]]; if (normal(a, b, c) < 1e-9) continue; const [x, y, z] = n, d = -(x * P[3 * a] + y * P[3 * a + 1] + z * P[3 * a + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const p of [a, b, c]) for (let k = 0; k < 10; k++) Q[p * 10 + k] += q[k]; }
  const cost = (u, v) => { const o = u * 10, x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2]; return Math.max(0, Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]); };
  const start = new Int32Array(np + 1), touched = new Uint8Array(np), stamp = new Int32Array(np); let tick = 0;
  for (let pass = 0; pass < passes; pass++) {
    // which triangles meet at each point
    start.fill(0); for (let i = 0; i < nt * 3; i++) start[pid[tri[i]] + 1]++; for (let i = 0; i < np; i++) start[i + 1] += start[i]; const fan = new Int32Array(nt * 3), at = start.slice(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) fan[at[pid[tri[3 * t + k]]]++] = t;
    const from = [], map = []; // wedge pairs of the edge being tried
    const len = a => Math.hypot(nf[4 * a], nf[4 * a + 1], nf[4 * a + 2]) || 1, dot = (a, b) => (nf[4 * a] * nf[4 * b] + nf[4 * a + 1] * nf[4 * b + 1] + nf[4 * a + 2] * nf[4 * b + 2]) / len(a) / len(b);
    const nearest = (a, v) => { let best = -1, bd = -2; for (let i = start[v]; i < start[v + 1]; i++) for (let k = 0; k < 3; k++) { const w = tri[fan[i] * 3 + k]; if (pid[w] !== v) continue; const d = dot(a, w) - (nf[4 * a + 3] === nf[4 * w + 3] ? 0 : .5); if (d > bd) { bd = d; best = w; } } return bd > turn - .5 ? best : -1; };
    const valid = (u, v) => { from.length = map.length = 0; let on = 0;
      for (let i = start[u]; i < start[u + 1]; i++) { const t = fan[i] * 3; let a = -1, b = -1; for (let k = 0; k < 3; k++) { const p = pid[tri[t + k]]; if (p === u) a = tri[t + k]; else if (p === v) b = tri[t + k]; } if (b < 0) continue; on++; const j = from.indexOf(a); if (j < 0) { if ((nf[4 * a + 3] !== nf[4 * b + 3] || dot(a, b) < turn) && !loose) return false; from.push(a); map.push(b); } else if (map[j] !== b) { if (!loose) return false; if (dot(a, b) > dot(a, map[j])) map[j] = b; } }
      if (on !== 2) return false; const s = ++tick; let common = 0; for (let i = start[u]; i < start[u + 1]; i++) for (let k = 0; k < 3; k++) stamp[pid[tri[fan[i] * 3 + k]]] = s; stamp[u] = stamp[v] = 0; for (let i = start[v]; i < start[v + 1]; i++) for (let k = 0; k < 3; k++) { const p = pid[tri[fan[i] * 3 + k]]; if (stamp[p] === s) { stamp[p] = 0; common++; } } if (common !== 2) return false;
      for (let i = start[u]; i < start[u + 1]; i++) { const t = fan[i] * 3, c = [tri[t], tri[t + 1], tri[t + 2]], p = c.map(w => pid[w]); if (p.includes(v)) continue; const k = p.indexOf(u); if (from.indexOf(c[k]) < 0) { const w = loose ? nearest(c[k], v) : -1; if (w < 0) return false; from.push(c[k]); map.push(w); } const L0 = normal(p[0], p[1], p[2]), x = n[0], y = n[1], z = n[2]; p[k] = v; const L = normal(p[0], p[1], p[2]); if (L < 1e-5 || (L0 > 1e-4 && x * n[0] + y * n[1] + z * n[2] < flat)) return false; }
      return true; };
    const list = []; touched.fill(0);
    for (let u = 0; u < np; u++) { if (start[u] === start[u + 1]) continue; const s = ++tick, near = []; stamp[u] = s; for (let i = start[u]; i < start[u + 1]; i++) for (let k = 0; k < 3; k++) { const p = pid[tri[fan[i] * 3 + k]]; if (stamp[p] !== s) { stamp[p] = s; const c = cost(u, p); if (c <= E2) near.push([c, Math.hypot(P[3 * u] - P[3 * p], P[3 * u + 1] - P[3 * p + 1], P[3 * u + 2] - P[3 * p + 2]), p]); } }
      near.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const [c, d, p] of near) if (valid(u, p)) { list.push([c + 1e-9 * d * d, u, p]); break; } }
    if (!list.length) break; list.sort((a, b) => a[0] - b[0]); let done = 0;
    for (const [, u, v] of list) { if (touched[u] || touched[v]) continue; if (!valid(u, v)) continue; for (let i = start[u]; i < start[u + 1]; i++) { const t = fan[i] * 3; for (let k = 0; k < 3; k++) touched[pid[tri[t + k]]] = 1; let dead = false; for (let k = 0; k < 3; k++) if (pid[tri[t + k]] === v) dead = true; if (dead) tri[t] = tri[t + 1] = tri[t + 2] = 0xffffffff; else for (let k = 0; k < 3; k++) if (pid[tri[t + k]] === u) tri[t + k] = map[from.indexOf(tri[t + k])]; } for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k]; done++; }
    let w = 0; for (let t = 0; t < nt; t++) if (tri[3 * t] !== 0xffffffff) { tri[3 * w] = tri[3 * t]; tri[3 * w + 1] = tri[3 * t + 1]; tri[3 * w + 2] = tri[3 * t + 2]; w++; } nt = w; if (done < Math.max(4, nt * .0015)) break;
  }
  return tri.slice(0, nt * 3);
}
