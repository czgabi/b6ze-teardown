// Where every removed part ends up on the gallery floor. Pure functions, no three.js: tests/ can run them in Node.
// Instances in: { id, lo, hi (box in the mesh's own frame), M (home matrix, 4x4 column-major), mot?, moves: [{step, vec}] }
const { abs, min, max, round, ceil, floor, hypot, sqrt } = Math;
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

// Instances that are really one object on the bench. A record's quantity says how many objects there are: with more
// instances than that, the small ones (a pulley's bearing, a pump's bolts, the belt's teeth) belong to the nearest big one.
const SETS = { thrust_bearings: 4, valve_keepers: 16 };
export function clusterUnits(inst, quantity = {}) {
  const units = [], total = new Map(), fams = new Map(); inst.forEach(x => total.set(x.id, (total.get(x.id) || 0) + 1));
  inst.forEach((x, i) => { if (!x.moves.length) return; const b = boxOf(x.M, x.lo, x.hi); x.c = b.lo.map((v, k) => (v + b.hi[k]) / 2); x.vol = x.hi.reduce((a, v, k) => a * (v - x.lo[k]), 1);
    const sig = x.id + '|' + x.moves.map(m => m.step + ':' + m.phase + ':' + m.vec.map(v => round(v)).join()).join(';'); (fams.get(sig) || fams.set(sig, []).get(sig)).push(i); });
  for (const list of fams.values()) {
    const id = inst[list[0]].id, q = SETS[id] ?? (+quantity[id] || total.get(id)), n = max(1, min(list.length, round(q * list.length / total.get(id))));
    // paired halves share a place: one lead per place
    const order = [...list].sort((a, b) => inst[b].vol - inst[a].vol || a - b), seen = new Set(), own = i => { const k = inst[i].M.slice(12, 15).map(v => v.toFixed(1)).join(); return !seen.has(k) && !!seen.add(k); }, lead = (SETS[id] ? (f => [...f, ...order.filter(i => !f.includes(i))])(order.filter(own)) : order).slice(0, n); const mine = lead.map(i => ({ id, members: [i], lead: inst[i], step: inst[i].moves.at(-1).step }));
    for (const i of list) if (!lead.includes(i)) mine.reduce((a, u) => { const d = hypot(...u.lead.c.map((v, k) => v - inst[i].c[k])); return d < a.d ? { d, u } : a; }, { d: Infinity }).u.members.push(i);
    units.push(...mine);
  }
  for (const [kid, host] of Object.entries(NESTED)) { const a = units.findIndex(u => u.id === kid), h = units.find(u => u.id === host); if (a >= 0 && h) { h.members.push(...units[a].members); units.splice(a, 1); } }
  for (const u of units) { // box of the whole cluster in the lead instance's own frame
    const L = u.lead, M = x => x.mot?.t === 'belt' ? null : L.M; u.R = M(L) ? [col(L.M, 0), col(L.M, 1), col(L.M, 2)] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; // R's columns are the frame's axes in the world
    for (const i of u.members) for (const p of corners(inst[i].lo, inst[i].hi)) { const w = apply(inst[i].M, p); u.R.forEach((a, k) => { const v = dot(a, w); lo[k] = min(lo[k], v); hi[k] = max(hi[k], v); }); }
    u.moves = L.moves; u.size3 = hi.map((v, k) => v - lo[k]); const m = hi.map((v, k) => (v + lo[k]) / 2); u.home = [0, 1, 2].map(r => u.R[0][r] * m[0] + u.R[1][r] * m[1] + u.R[2][r] * m[2]);
    u.at = u.home.slice(); for (const m of u.moves) m.vec.forEach((v, k) => u.at[k] += v);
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

// units (from clusterUnits) -> each gets rest = { axes, pos } (pos = world centre of its box). The bench lies in front of the
// engine: step views look down from the front, so that stretch of floor is below the picture. Read from the exhaust side it goes left to right, row by row, in order of removal:
// one tile per step, and inside a tile a neat grid per kind of part. Returns tiles so the page can label them.
export function planLayout(units, { keep, floorY = 0, steps = 45, gap = 600, width = 2500, lift = 1 } = {}) {
  const groups = new Map(), tiles = []; for (const u of units) { const k = u.step + '|' + u.id + '|' + u.size3.map(v => round(v / 4)).join(); (groups.get(k) || groups.set(k, []).get(k)).push(u); }
  const all = [...groups.values()].map(us => {
    us.sort((a, b) => a.home[2] * (us.length > 9) - b.home[2] * (us.length > 9) || a.home[0] - b.home[0] || a.home[2] - b.home[2]); const n = us.length, rp = us.map(u => restPose(u, n > 2)), gap = FASTENER.test(us[0].id) ? 10 : 20, w = max(...rp.map(r => r.w)) + gap, d = max(...rp.map(r => r.d)) + gap; let best = null;
    for (const c of [1, 2, 4, 5, 8, 10, n]) { if (c > n) continue; const r = ceil(n / c), W = c * w, H = r * d, cost = W * H * (1 + .25 * max(0, max(W / H, H / W) - 2.2)) * (H > 360 && r > 1 ? 3 : 1) * (W > 700 && c > 1 ? 3 : 1); if (!best || cost < best.cost) best = { cost, c, w: W, d: H, cw: w, cd: d }; }
    return { us, rp, step: us[0].step, ...best }; });
  for (let s = 0; s < steps; s++) { const mine = all.filter(g => g.step === s).sort((a, b) => b.d - a.d || b.w - a.w); if (!mine.length) continue;
    // shelves inside the tile; the tile width that wastes least floor wins
    let pick = null; const wide = max(...mine.map(g => g.w)), area = mine.reduce((a, g) => a + g.w * g.d, 0);
    for (const k of [1, 1.2, 1.5, 1.9, 2.4, 3]) { const lim = max(wide, sqrt(area) * k), at = []; let x = 0, z = 0, h = 0, W = 0; for (const g of mine) { if (x + g.w > lim + 1e-6) { z += h; x = 0; h = 0; } at.push([x, z]); x += g.w; h = max(h, g.d); W = max(W, x); } const D = z + h, cost = W * D * (1 + .3 * max(0, D / 480 - 1)) * (1 + max(0, W / 700 - 1)); if (!pick || cost < pick.cost) pick = { cost, at, w: W, d: D }; }
    tiles.push({ step: s, mine, ...pick }); }
  // rows of tiles; a short tile may go under its predecessor when the row is deep enough. The row depth that wastes least wins
  const GAP = 40; let plan = null;
  for (const base of [260, 300, 340, 380, 420, 460, 500, 540, 580, 640, 700]) for (const wider of [1, 1.3, 1.7, 2.2, 3]) { const rows = []; let row = null, col = null; for (const t of tiles) { const c = { t };
      if (col && col.d + GAP + t.d <= row.d && t.w <= max(col.w * wider, 160) && col.x + max(col.w, t.w) <= width) { c.x = col.x; c.z = col.d + GAP; col.d = c.z + t.d; col.w = max(col.w, t.w); row.cells.push(c); continue; }
      const x = col ? col.x + col.w + GAP : 0; if (!row || x + t.w > width) { rows.push(row = { d: 0, cells: [] }); col = { x: 0 }; } else col = { x }; col.w = t.w; col.d = t.d; row.d = max(row.d, t.d, base); c.x = col.x; c.z = 0; row.cells.push(c); }
    const deep = rows.reduce((a, r) => a + r.d + GAP, -GAP); if (!plan || deep < plan.deep) plan = { rows, deep }; }
  const { rows, deep } = plan, x0 = keep.lo[0] - gap - max(...rows.flatMap(r => r.cells.map(c => c.x + c.t.w))), bounds = { lo: [x0, -deep / 2], hi: [x0 + max(...rows.flatMap(r => r.cells.map(c => c.x + c.t.w))), deep / 2] }; let z = -deep / 2; const placed = [];
  for (const r of rows) { for (const { t, x, z: dz } of r.cells) { t.lo = [x0 + x, z + dz]; t.hi = [x0 + x + t.w, z + dz + t.d]; t.mine.forEach((g, i) => g.us.forEach((u, k) => { const p = g.rp[k], c = k % g.c, q = floor(k / g.c); u.rest = { axes: p.axes, pos: [t.lo[0] + t.at[i][0] + (c + .5) * g.cw, floorY + lift + p.h / 2, t.lo[1] + t.at[i][1] + (q + .5) * g.cd], w: p.w, h: p.h, d: p.d }; placed.push(u); })); } z += r.d + GAP; }
  return { units: placed, bounds: { lo: [min(bounds.lo[0], keep.lo[0]), min(bounds.lo[1], keep.lo[1])], hi: [max(bounds.hi[0], keep.hi[0]), max(bounds.hi[1], keep.hi[1])] }, bench: bounds, tiles: tiles.map(({ step, lo, hi }) => ({ step, lo, hi })) };
}
