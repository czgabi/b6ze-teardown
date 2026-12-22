// Where every removed part ends up on the gallery floor. Pure functions, no three.js: tests/ can run them in Node.
// Instances in: { id, lo, hi (box in the mesh's own frame), M (home matrix, 4x4 column-major), mot?, moves: [{step, vec}] }
const { abs, min, max, round, ceil, floor, hypot, atan2, PI, sqrt } = Math;
export const FASTENER = /(bolts?|nuts?|screws|studs|washers?|clips|keepers|woodruff_key|oil_jet_gaskets|oil_jet_valves)$/;
// parts that stand up although they are long, and parts pressed onto another one that travel with it
const STAND = /^(intake_valves|exhaust_valves|.*_valve_springs|pistons|hydraulic_lifters|oil_filter|spark_plugs|valve_keepers)$/;
export const NESTED = { flywheel_ring_gear: 'flywheel' };
const FACE = { oil_pump_assembly: [1, 0, 0], main_bearing_caps: [0, -1, 0], oil_pan: [0, 1, 0] }; // which world side faces up at rest

const col = (M, c) => [M[c * 4], M[c * 4 + 1], M[c * 4 + 2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const apply = (M, p) => [0, 1, 2].map(r => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
const corners = (lo, hi) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]]);
export function boxOf(M, lo, hi) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const c of corners(lo, hi)) apply(M, c).forEach((v, k) => { a[k] = min(a[k], v); b[k] = max(b[k], v); }); return { lo: a, hi: b }; }

// Instances that are really one object on the bench (a pulley and its bearing, the belt's teeth, a pair of keepers).
export function clusterUnits(inst) {
  const units = [], open = new Map();
  inst.forEach((x, i) => {
    if (!x.moves.length) return;
    const b = boxOf(x.M, x.lo, x.hi), c = b.lo.map((v, k) => (v + b.hi[k]) / 2), size = max(...b.hi.map((v, k) => v - b.lo[k])), fam = NESTED[x.id] || x.id;
    const sig = fam + '|' + x.moves.map(m => m.step + ':' + m.vec.map(v => round(v)).join()).join(';'), list = open.get(sig) || open.set(sig, []).get(sig);
    const reach = x.id === 'valve_keepers' ? .9 : .3;
    let u = x.mot?.t === 'belt' || NESTED[x.id] || list.some(u => u.nest) ? list[0] : list.find(u => hypot(...u.c.map((v, k) => v - c[k])) < reach * max(size, u.size));
    if (!u) { u = { id: fam, members: [], c, size, step: x.moves.at(-1).step }; list.push(u); units.push(u); }
    if (NESTED[x.id]) u.nest = true;
    if (x.id === fam && !u.lead) { u.lead = x; u.c = c; u.size = max(size, u.size); }
    u.members.push(i);
  });
  for (const u of units) { // box of the whole cluster in the lead instance's own frame
    const L = u.lead || inst[u.members[0]], M = x => x.mot?.t === 'belt' ? null : L.M; u.R = M(L) ? [col(L.M, 0), col(L.M, 1), col(L.M, 2)] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; // R's columns are the frame's axes in the world
    for (const i of u.members) for (const p of corners(inst[i].lo, inst[i].hi)) { const w = apply(inst[i].M, p); u.R.forEach((a, k) => { const v = dot(a, w); lo[k] = min(lo[k], v); hi[k] = max(hi[k], v); }); }
    u.size3 = hi.map((v, k) => v - lo[k]); const m = hi.map((v, k) => (v + lo[k]) / 2); u.home = [0, 1, 2].map(r => u.R[0][r] * m[0] + u.R[1][r] * m[1] + u.R[2][r] * m[2]);
  }
  return units;
}

// Chooses how a unit lies on the floor: flat things flat with their outer face up, long things on their side in line,
// tilted things (valves, springs) upright. Returns the frame's axes in the world at rest, and the footprint.
export function restPose(u, many) {
  const s = u.size3, order = [0, 1, 2].sort((a, b) => s[a] - s[b]), [a0, a1, a2] = order; let up, sign = 1;
  const outward = k => { const w = u.R[k], ax = [0, 1, 2].reduce((p, q) => abs(w[q]) > abs(w[p]) ? q : p, 0); if (ax === 1) return w[1] < 0 ? -1 : 1; const want = ax === 0 ? (u.home[0] < 200 ? -1 : 1) : (u.home[2] < 0 ? -1 : 1); return want * (w[ax] < 0 ? -1 : 1); };
  if (FACE[u.id]) { up = [0, 1, 2].reduce((p, q) => abs(dot(u.R[q], FACE[u.id])) > abs(dot(u.R[p], FACE[u.id])) ? q : p, 0); sign = dot(u.R[up], FACE[u.id]) < 0 ? -1 : 1; }
  else if (STAND.test(u.id)) up = 1;
  else if (s[a0] < .45 * s[a1]) { up = a0; sign = outward(a0); }
  else if (s[a2] > 1.9 * s[a1]) { // long: stay as mounted if already level, else lie on the thinner side
    const lev = [a0, a1].find(k => abs(u.R[k][1]) > .97); up = lev ?? a0; sign = u.R[up][1] < -.5 ? -1 : 1; }
  else { up = [0, 1, 2].reduce((p, q) => abs(u.R[q][1]) > abs(u.R[p][1]) ? q : p, 0); sign = u.R[up][1] < 0 ? -1 : 1; }
  const rest = [0, 1, 2].filter(k => k !== up), long = s[rest[0]] >= s[rest[1]] ? rest[0] : rest[1], h = u.R[long];
  const alongX = many ? false : abs(h[0]) >= abs(h[2]) - .01; const W = []; W[up] = [0, sign, 0];
  W[long] = alongX ? [h[0] < 0 ? -1 : 1, 0, 0] : [0, 0, h[2] < -.01 ? -1 : 1];
  const third = 3 - up - long, c = cross(W[(third + 1) % 3], W[(third + 2) % 3]); W[third] = c.map(v => v + 0);
  const ext = k => abs(W[0][k]) * s[0] + abs(W[1][k]) * s[1] + abs(W[2][k]) * s[2];
  return { axes: W, w: ext(0), h: ext(1), d: ext(2) };
}

// units (from clusterUnits) -> each gets rest = { axes, pos } (pos = world centre of its box). keep = the bare block's footprint.
export function planLayout(units, { keep, floorY = 0, cell = 10, steps = 45, aspect = 1.45 } = {}) {
  const cx = (keep.lo[0] + keep.hi[0]) / 2, cz = (keep.lo[1] + keep.hi[1]) / 2, groups = new Map();
  for (const u of units) { const k = u.step + '|' + u.id + '|' + u.size3.map(v => round(v / 4)).join(); (groups.get(k) || groups.set(k, []).get(k)).push(u); }
  // one tile per kind of part and step: a neat grid of equal cells
  const tiles = [...groups.values()].map(us => {
    us.sort((a, b) => a.home[0] - b.home[0] || a.home[2] - b.home[2]); const n = us.length, rp = us.map(u => restPose(u, n > 2)); const fast = FASTENER.test(us[0].id), gap = fast ? 9 : 18;
    const w = max(...rp.map(r => r.w)) + gap, d = max(...rp.map(r => r.d)) + gap; const shapes = []; for (const c of new Set([1, 2, 4, 5, 8, 10, n].filter(c => c <= n && n / c <= 10))) { const r = ceil(n / c), W = c * w, H = r * d; if (n > 2 && max(W / H, H / W) > 7) continue; shapes.push({ c, r, w: W, d: H, cw: w, cd: d }); }
    if (!shapes.length) shapes.push({ c: n, r: 1, w: n * w, d, cw: w, cd: d });
    return { us, rp, step: us[0].step, fast, shapes, area: shapes[0].w * shapes[0].d };
  });
  const N = 420, half = N / 2, grid = new Uint8Array(N * N), sum = new Int32Array((N + 1) * (N + 1)); // cells of `cell` mm, block in the middle
  const integrate = () => { for (let j = 0; j < N; j++) { let row = 0; for (let i = 0; i < N; i++) { row += grid[j * N + i]; sum[(j + 1) * (N + 1) + i + 1] = sum[j * (N + 1) + i + 1] + row; } } };
  const full = (i, j, w, d) => sum[(j + d) * (N + 1) + i + w] - sum[j * (N + 1) + i + w] - sum[(j + d) * (N + 1) + i] + sum[j * (N + 1) + i];
  const fill = (i, j, w, d) => { for (let b = j; b < j + d; b++) grid.fill(1, b * N + i, b * N + i + w); integrate(); };
  const kw = ceil((keep.hi[0] - keep.lo[0]) / cell / 2) + 7, kd = ceil((keep.hi[1] - keep.lo[1]) / cell / 2) + 7; fill(half - kw, half - kd, 2 * kw, 2 * kd);
  const total = tiles.reduce((a, t) => a + t.area, 0); let done = 0; const placed = [], bounds = { lo: [1e9, 1e9], hi: [-1e9, -1e9] };
  for (let s = 0; s < steps; s++) {
    const mine = tiles.filter(t => t.step === s).sort((a, b) => (a.fast - b.fast) || b.area - a.area); if (!mine.length) continue;
    const area = mine.reduce((a, t) => a + t.area, 0), goal = .15 * PI + 2 * PI * (done + area / 2) / total; done += area; let anchor = null;
    for (const t of mine) {
      let best = null;
      for (const sh of t.shapes) {
        const w = ceil((sh.w + 14) / cell), d = ceil((sh.d + 14) / cell);
        for (let j = 8; j + d < N - 8; j += 2) for (let i = 8; i + w < N - 8; i += 2) {
          const x0 = i - half, z0 = j - half, mx = x0 + w / 2, mz = z0 + d / 2; const r = max(max(abs(x0), abs(x0 + w)) / aspect, max(abs(z0), abs(z0 + d)));
          let cost = r + .12 * hypot(mx / aspect, mz); if (best && cost * .6 > best.cost) continue;
          if (anchor) cost = cost * .55 + hypot(mx - anchor.mx, mz - anchor.mz) * 1.1; else { let da = abs(atan2(mz, mx / aspect) - goal) % (2 * PI); if (da > PI) da = 2 * PI - da; cost += 34 * da * sqrt(da); }
          if (best && cost >= best.cost) continue; if (full(i, j, w, d)) continue; best = { cost, i, j, w, d, sh, mx, mz };
        }
      }
      if (!best) throw new Error('floor is full at ' + t.us[0].id);
      fill(best.i, best.j, best.w, best.d); if (!anchor) anchor = best;
      const { sh } = best, ox = cx + (best.i - half + best.w / 2) * cell - sh.w / 2, oz = cz + (best.j - half + best.d / 2) * cell - sh.d / 2;
      t.us.forEach((u, k) => { const r = t.rp[k], c = k % sh.c, q = floor(k / sh.c); u.rest = { axes: r.axes, pos: [ox + (c + .5) * sh.cw, floorY + r.h / 2, oz + (q + .5) * sh.cd], w: r.w, h: r.h, d: r.d }; placed.push(u); });
      bounds.lo = [min(bounds.lo[0], ox), min(bounds.lo[1], oz)]; bounds.hi = [max(bounds.hi[0], ox + sh.w), max(bounds.hi[1], oz + sh.d)];
    }
  }
  return { units: placed, bounds };
}
