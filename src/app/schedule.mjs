// Timing of every move inside a step, and where each part is at any moment. Pure, so the tests can check it without a browser.
// Teardown time A runs 0..STEPS.length; step i covers [i, i + 1]. Putting together is the same line walked backwards.
// Everything is a function of A and the direction alone: jumping to a moment gives the same picture as playing to it.
import { STEPS } from '../teardown.mjs'; import { THREADED, isLoose, keeps, makeCatalogue, plainOrder, whenUndone } from './fixings.mjs'; import { choreography } from './choreography.mjs';
export { THREADED };
const { min, max, PI, pow, hypot, atan2, sin, cos, abs, sqrt, sign } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = t => t * t * (3 - 2 * t);

// ---------- order ----------
// rows: loosening (off) or tightening (on) numbers per step id, rows sorted by z, each front to rear
export function orderFor(si, orders, dir, steps = STEPS) { const s = steps[si], mv = s.parts.find(p => p.order); const o = orders?.[s.id]; const rows = (dir === 'on' ? o?.tighten : o?.loosen) || (dir === 'off' ? mv?.order : null); const id = o?.part || mv?.id; return rows && s.parts.some(p => p.id === id) ? { rows, id, circle: !!o?.circle } : null; }
// puts numbers on units: Map unit -> number
// a circle is one ring: the list starts at the top bolt and goes clockwise as seen from the gearbox side (+X, where the right hand is -Z)
export function numberUnits(units, rows, circle) { const out = new Map();
  if (circle) { const r = rows[0], n = units.length; if (n !== r.length) return out; const cy = units.reduce((a, u) => a + u.home[1], 0) / n, cz = units.reduce((a, u) => a + u.home[2], 0) / n, ang = u => atan2(cz - u.home[2], u.home[1] - cy), t0 = ang([...units].sort((a, b) => b.home[1] - a.home[1])[0]), turn = u => (ang(u) - t0 + 4 * PI + 1e-4) % (2 * PI); [...units].sort((a, b) => turn(a) - turn(b)).forEach((u, i) => out.set(u, r[i])); return out; }
  const per = rows[0].length, all = [...units].sort((a, b) => a.home[2] - b.home[2]); if (all.length !== rows.length * per) return out; rows.forEach((r, i) => all.slice(i * per, i * per + per).sort((a, b) => a.home[0] - b.home[0]).forEach((u, k) => out.set(u, r[k]))); return out; }

// ---------- timing ----------
export const BITE = .14;      // turns per stroke of the handle, about 50 degrees
export const RATE = 4.2;      // turns per second once a bolt runs free: above this the screen makes hexagons seem to stand still
const LIFT = .06, RUNEASE = .16;
const evenEase = (t, r) => { const k = 1 / (1 - r); return t < r ? k * t * t / (2 * r) : t > 1 - r ? 1 - k * (1 - t) * (1 - t) / (2 * r) : k * (t - r / 2); }; // even speed, soft ends
const GLIDE = .16, SEALED = /(manifold|cover$|housing|oil_pan$|cylinder_head|water_pump$|oil_pump_assembly|outlet|throttle_body$|cap$|caps$|seal$|carrier|plate$|bracket|shield|baffle|strainer|case$|air_valve)/;
const FREE = { intake_camshaft: 9, exhaust_camshaft: 9 }; // mm of the first slow movement; the valve springs lift the cams
const TWOPASS = /^(head_off|camshafts|crank|flywheel|rods)$/; // "in two or three passes" in the factory text: two are shown

export function schedule(units, { orders, dir = 'off', inst = null, P = null, calm = false, steps = STEPS } = {}) { // steps: the whole strip, or one job's own (jobline.mjs)
  const N = steps.length, serial = schedule.serial = (schedule.serial || 0) + 1, thread = makeCatalogue(P), total = [], slots = steps.map(() => []), fixes = [], fxs = [];
  for (const u of units) { u.windows = []; u.fx = []; u.fix = null; u.flexes = null; u.key0 = -1; u.serial = serial; u.calm = calm; u.mat ||= [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; if (u.rest) turnOf(u); }
  // threads: one record per bolt, its axis in its own frame, the unit and the window it belongs to
  for (const u of units) { const xs = inst ? u.members.map(i => inst[i]) : [u.lead], loose = isLoose(u.id); u.ins = xs;
    for (const x of xs) { x.fix = null; x.part = null; if (!u.moves.length && !u.touch) continue; const t = thread(x); if (!t || (!loose && (x === u.lead && xs.length > 1 || keeps(u.id, t)))) continue; const j = u.moves.findIndex(m => !m.stay), mv = u.moves[max(0, j)] || u.touch, w = loose ? { step: mv.step, phase: mv.phase } : whenUndone(u.id, u.moves, steps); if (!w) continue;
      const M = x.M, v = mv.vec, c = [0, 1, 2].map(k => (x.lo[k] + x.hi[k]) / 2); let ax = [0, 1, 0]; if (loose) { const d = [0, 1, 2].map(k => M[k * 4] * v[0] + M[k * 4 + 1] * v[1] + M[k * 4 + 2] * v[2]), k = [0, 1, 2].reduce((a, b) => abs(d[b]) > abs(d[a]) ? b : a, 0); ax = [0, 0, 0]; ax[k] = sign(d[k]); }
      const f = { x, u, ...t, ...w, ax, c, loose, segs: [], at: [0, 1, 2].map(r => M[r] * c[0] + M[4 + r] * c[1] + M[8 + r] * c[2] + M[12 + r]) }; x.fix = f; if (loose && x === u.lead) u.fix = f; fixes.push(f); }
    if (loose && u.fix) for (const x of xs) if (x.fix && x.fix !== u.fix) { x.fix.segs = u.fix.segs; x.fix.turns = u.fix.turns; x.fix.pitch = u.fix.pitch; x.fix.rider = true; } } // a unit is one bolt; more in it (a count that differs from the record) turn along
  fixes.forEach((f, i) => f.no = i + 1); const at = f => f.at;

  steps.forEach((s, si) => {
    const list = units.filter(u => u.moves.some(m => m.step === si)), phases = [...new Set(s.parts.map(p => p.phase))].sort((a, b) => a - b), log = []; let T = dir === 'on' ? 1 : .15; // fitting ends with a moment to read the torque
    // one mechanic works through `todo` in order: every bolt gets its strokes, then runs out by itself. Returns when the last one is out
    const work = (todo, T, { passes = 1, strokes = 1, run = true, back = false } = {}) => {
      const n = todo.length, turn = n * passes > 24 ? .2 : n * passes > 10 ? .28 : n > 2 ? .32 : .4; let t = T, prev = null, end = T; const last = new Map();
      for (let p = 0; p < passes; p++) for (const f of todo) { t += prev ? clamp(.08 + hypot(f.at[0] - prev.at[0], f.at[1] - prev.at[1], f.at[2] - prev.at[2]) / 1700, .13, .34) : .3; prev = f;
        for (let k = 0; k < strokes; k++) { const a = t, b = t + turn, v0 = f.now || 0, v1 = back ? v0 - BITE : v0 + BITE; f.segs.push({ si, a, b, from: v0, to: v1 }); slots[si].push({ si, f, a, b, pass: p, passes, k, strokes, back, run }); f.now = v1; t = b + (k < strokes - 1 ? .2 : LIFT); } last.set(f, t); }
      end = t; if (!run) return t;
      let r = t + .05; const step = clamp(1.6 / n, .05, .16); // fitting: all bolts are started before the first one is tightened
      for (const f of todo) { const a = dir === 'on' ? r : last.get(f), dur = (f.turns - f.now) / (RATE * (1 - RUNEASE)), b = a + dur; r += step; f.segs.push({ si, a, b, from: f.now, to: f.turns, run: true }); f.now = f.turns; f.out = b; end = max(end, b); }
      return end; };
    const seq = (us, todo) => { const o = orderFor(si, orders, dir, steps); if (o) { const map = numberUnits(units.filter(u => u.id === o.id), o.rows, o.circle); if (map.size) { const k = f => map.get(f.u) ?? 99; return [...todo].sort((a, b) => dir === 'on' ? k(b) - k(a) : k(a) - k(b)); } } return plainOrder(todo, at); };
    const put = (u, m, a, b, x = {}) => { const j = u.moves.indexOf(m); u.windows.push({ m, si, a, b, last: j === u.moves.length - 1 && !u.hang, ...x }); log.push(b); };
    const ctx = { si, dir, units, fixes, fxs, work, ease, of: id => units.filter(u => u.id === id), unitOf: (id, k = 0) => units.filter(u => u.id === id)[k], fx: (u, o) => { u.fx.push({ si, ...o }); }, flex: (u, o) => { (u.flexes ||= []).push({ si, ...o }); }, part: (x, o) => { (x.part ||= []).push({ si, ...o }); }, delay: new Map() };
    for (const p of phases) {
      const us = list.filter(u => u.moves.some(m => m.step === si && m.phase === p)), move = u => u.moves.find(m => m.step === si && m.phase === p), todo = fixes.filter(f => !f.rider && f.step === si && f.phase === p && (f.u.moves.some(m => m.step === si && m.phase === p) || !f.loose)); let start = T;
      const pre = choreography.before?.[s.id]?.[p]; if (pre) start = pre(ctx, T) ?? T;
      let done = start, captives = start;
      if (todo.length) { const order = seq(us, todo), two = TWOPASS.test(s.id) && todo.some(f => /^(head_bolts|cam_cap_bolts|main_bearing_cap_bolts|flywheel_bolts|rod_nuts)$/.test(f.u.id)); done = work(order, start, { passes: two ? 2 : 1, strokes: todo.length <= 2 ? 2 : 1 }); if (order.some(f => !f.loose)) captives = done + .05; }
      // loose bolts: strokes, run, then a clean pull along the axis
      let end = done; const rest = [];
      for (const u of us) { const f = u.fix; if (!f || !todo.includes(f)) { rest.push(u); continue; } const m = move(u), L = hypot(...m.vec), mine = slots[si].filter(q => q.f === f), g = mine.filter(q => q.pass === mine.at(-1).pass), b = f.out + .3 + L / 420; put(u, m, mine[0].a, b, { f, run: f.out, na: g[0].a, nb: g.at(-1).b }); end = max(end, b); }
      // a washer comes off on its bolt: same moment, same way out
      for (let i = rest.length; i--;) { const u = rest[i]; if (!/washer/.test(u.id)) continue; const near = us.filter(q => q.fix && todo.includes(q.fix) && move(q).vec.join() === move(u).vec.join()).sort((a, b) => hypot(...a.home.map((v, k) => v - u.home[k])) - hypot(...b.home.map((v, k) => v - u.home[k])))[0], w = near?.windows.at(-1); if (w) { rest.splice(i, 1); put(u, move(u), w.a, w.b, { f: near.fix, run: w.run, na: w.na, nb: w.nb }); } }
      // parts: break loose, slide clear. What leaves in one direction by one distance leaves as one piece; several of a kind go one after another, front to rear
      const groups = new Map(); for (const u of rest) { const k = move(u).vec.join(); (groups.get(k) || groups.set(k, []).get(k)).push(u); }
      for (const us of groups.values()) { const ids = new Map(); for (const u of us) ids.set(u.id, (ids.get(u.id) || 0) + 1); const cyl = us.every(u => u.lead.mot?.c !== undefined && u.lead.mot.t !== 'spin'), many = Math.min(...ids.values()) >= 3 && new Set(ids.values()).size === 1;
        const spot = ids.size === 1 && many ? u => u.home[0] * 1e4 + u.home[2] : cyl && us.length > 2 ? u => u.lead.mot.c : many ? u => Math.round(u.home[0] / 15) : () => 0, ranks = [...new Set(us.map(spot))].sort((a, b) => a - b), gap = ranks.length < 2 ? 0 : clamp(1.4 / ranks.length, .05, cyl && ids.size > 1 ? .3 : .16);
        const sealed = us.filter(u => FREE[u.id] || (u.moves.indexOf(move(u)) === 0 && SEALED.test(u.id))), L = hypot(...move(us[0]).vec), crack = sealed.length && L > 40 ? FREE[sealed[0].id] || min(2, L * .06) : 0;
        // the same thing in every cylinder: cylinder 1 shows how it goes, alone; the others follow quickly. Putting together runs the clock backwards, so there cylinder 1 comes last here
        const inCyl = r => us.find(u => spot(u) === ranks[r]).lead.mot?.c, first = ranks.filter((_, r) => inCyl(r) === 0).length, teach = ranks.length >= 4 && us.every(u => u.lead.mot?.c !== undefined && u.lead.mot.t !== 'spin') && first > 0 && first < ranks.length && ranks.every((_, r) => (inCyl(r) === 0) === (r < first)), lone = .45 + min(.85, L / 420), at1 = r => !teach ? r * gap : r < first ? r * gap * 1.6 : (first - 1) * gap * 1.6 + lone + .1 + (r - first) * gap, off = r => teach && dir === 'on' ? at1(ranks.length - 1) - at1(r) : at1(r);
        for (const u of us) { const m = move(u), a = max(captives, start) + off(ranks.indexOf(spot(u))) + (ctx.delay.get(u) || 0), b = a + (crack ? .75 : .45) + min(.85, L / 420); put(u, m, a, b, { crack }); end = max(end, b); } }
      const post = choreography.after?.[s.id]?.[p]; if (post) end = post(ctx, start, end) ?? end;
      T = end + .08; }
    choreography.whole?.(ctx, s, T);
    // the way to the bench: long ways take longer, so nothing darts
    let end = T; for (const u of list) for (const w of u.windows) if (w.si === si && w.last && u.rest) { const e = u.rest.pos, q = u.at; w.glide = clamp(1.5 + hypot(e[0] - q[0], e[1] - q[1], e[2] - q[2]) / 1700, 1.9, 3.4); end = max(end, w.b + w.glide); }
    total[si] = end + .15; });

  // seconds inside a step -> teardown time
  const A = (si, t) => si + t / total[si], conv = o => { for (const k of ['a', 'b', 'c', 'd', 'run', 'na', 'nb']) if (o[k] !== undefined && o[k] !== null) o[k] = A(k === 'c' || k === 'd' ? o.sj ?? o.si : o.si, o[k]); return o; };
  for (const u of units) { u.windows.sort((a, b) => u.moves.indexOf(a.m) - u.moves.indexOf(b.m)); for (const w of u.windows) { if (w.glide) w.glide /= total[w.si]; else w.glide = 0; conv(w); w.L = hypot(...w.m.vec); } u.fx.forEach(conv); u.flexes?.forEach(conv); for (const x of u.ins) x.part?.forEach(conv); }
  for (const f of fixes) { if (!f.rider) f.segs.forEach(conv); delete f.now; } slots.flat().forEach(conv);
  // spans of time in which a unit changes; outside them nothing has to be worked out again
  for (const u of units) { const iv = []; for (const w of u.windows) iv.push([w.a, w.b + (w.last ? w.glide : 0)]); for (const o of [...u.fx, ...(u.flexes || []), ...u.ins.flatMap(x => x.part || [])]) { iv.push([o.a, o.b]); if (o.c != null) iv.push([o.c, o.d]); } for (const x of u.ins) if (x.fix) for (const s of x.fix.segs) iv.push([s.a, s.b]);
    iv.sort((a, b) => a[0] - b[0]); u.spans = []; for (const [a, b] of iv) { const l = u.spans.at(-1); if (l && a <= l[1] + 1e-9) l[1] = max(l[1], b); else u.spans.push([a, b]); } }
  schedule.slots = slots; units.slots = slots; units.fixes = fixes; return total;
}
export const stepSeconds = T => T;

// ---------- where everything is ----------
// rotation to the rest pose as axis and angle, and as an exact matrix (columns)
function turnOf(u) { const F = u.rest.axes, R = u.R.map(a => { const l = hypot(...a); return a.map(v => v / l); }), m = [0, 1, 2].map(c => [0, 1, 2].map(r => F[0][r] * R[0][c] + F[1][r] * R[1][c] + F[2][r] * R[2][c])); u.Q = m; const tr = m[0][0] + m[1][1] + m[2][2], c = clamp((tr - 1) / 2, -1, 1), an = Math.acos(c); let ax = [m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0]], l = hypot(...ax);
  if (l < 1e-6) { if (an < 1) ax = [0, 1, 0]; else { const d = [0, 1, 2].map(k => sqrt(max(0, (m[k][k] + 1) / 2))), k = d.indexOf(max(...d)); ax = d.map((v, i) => i === k ? v : (m[k][i] + m[i][k]) / (4 * d[k])); } l = hypot(...ax); } u.ax = ax.map(v => v / l); u.an = an; }
// how far a bolt is unscrewed, in turns
export function turnsAt(f, A) { let v = 0; for (const s of f.segs) { if (A <= s.a) break; if (A >= s.b) v = s.to; else { const t = (A - s.a) / (s.b - s.a); return s.from + (s.to - s.from) * (s.run ? evenEase(t, RUNEASE) : ease(t)); } } return v; }
export const rampAt = (o, A) => { if (A <= o.a) return 0; if (o.c != null && A > o.c) return A >= o.d ? 0 : 1 - ease((A - o.c) / (o.d - o.c)); return A >= o.b ? 1 : ease((A - o.a) / (o.b - o.a)); };
const CR = .24, HOLD = .32; // the seal gives, a short stop, then the part slides
function pullShape(w, t) { const L = w.L, p = w.m.stay ? 0 : 1.7, go = t => p ? pow(t, p) : ease(t); if (!w.crack) return go(t); const c = w.crack / L; return t < CR ? c * ease(t / CR) : t < HOLD ? c : c + (1 - c) * go((t - HOLD) / (1 - HOLD)); }
const endSlope = w => w.f ? 2 * (1 - w.f.turns * w.f.pitch / w.L) / ((w.b - w.run) / (w.b - w.a)) : w.crack ? 1.7 * (1 - w.crack / w.L) / (1 - HOLD) : 1.7;
// Round the engine, not through it: the control point of a curve on the nearer side, or null when the straight line is clear.
function round_(x, z, T, vertical) { if (vertical) return null; for (let k = 0; k <= 20; k++) { const X = x + (T[0] - x) * k / 20, Z = z + (T[2] - z) * k / 20; if (X > -170 && X < 440 && abs(Z) < 200) { const side = abs(z) > 60 ? sign(z) : T[2] < 0 ? -1 : 1; const out = T[0] < 128 ? -1 : 1, far = (x - 128) * out < -230; return far ? [128, side * 800] : [128 + out * 350, side * max(500, abs(z) + 160)]; } } return null; }

// Fills s = { p: centre, k: 0..1 towards the rest rotation, back: 0..1 on the way to the bench (things that bent relax again) }
export function placeUnit(u, A, s) {
  const p = s.p, h = u.home; p[0] = h[0]; p[1] = h[1]; p[2] = h[2]; s.k = 0; s.spin = 0; s.loose = 0; s.axis = null; s.back = 0; s.done = false; let key = 0;
  for (const w of u.windows) {
    if (A <= w.a) break; const t = clamp((A - w.a) / (w.b - w.a)), d = w.m.vec; let e; key += t;
    if (w.f) { const lead = min(1, w.f.turns * w.f.pitch / w.L); e = A <= w.run ? turnsAt(w.f, A) * w.f.pitch / w.L : lead + (1 - lead) * pow(clamp((A - w.run) / (w.b - w.run)), 2); } else e = pullShape(w, t);
    p[0] += d[0] * e; p[1] += d[1] * e; p[2] += d[2] * e;
    if (w.last && w.glide && A > w.b) {
      const g = clamp((A - w.b) / w.glide), T = u.rest.pos; key += g; if (g > 1 - 1e-7) { p[0] = T[0]; p[1] = T[1]; p[2] = T[2]; s.k = 1; s.back = 1; s.done = true; return key; } if (u.calm) { if (g > .5) { p[0] = T[0]; p[1] = T[1]; p[2] = T[2]; s.k = 1; s.back = 1; } return key; } // reduced motion: no flight, the part is simply there
      const px = p[0], py = p[1], pz = p[2], q = evenEase(g, GLIDE), y = py + (T[1] - py) * pow(q, 2.4) + 110 * sin(PI * q) * (1 - .5 * q); // high over the bench, down at the end
      const way = w.way === undefined ? w.way = round_(px, pz, T, abs(d[1]) > .6 * w.L) : w.way, i = 1 - q, wx = way ? i * i * px + 2 * i * q * way[0] + q * q * T[0] : px + (T[0] - px) * q, wz = way ? i * i * pz + 2 * i * q * way[1] + q * q * T[2] : pz + (T[2] - pz) * q;
      const v = (w.slope ??= endSlope(w)) * (w.glide / (w.b - w.a)) * g * pow(1 - g, 3); // leaves at the speed it was pulled out with, then settles onto the path
      p[0] = wx + d[0] * v; p[1] = y + d[1] * v; p[2] = wz + d[2] * v; s.k = ease(clamp(g * 1.15 - .05)); s.back = ease(clamp((g - .3) / .6)); }
  }
  return key;
}
const S = { p: [0, 0, 0] };
// Matrix of the whole unit (u.mat, column-major, applied on top of the home pose). Returns a key that changes only when something in the unit does; 0 = at home.
export function poseUnit(u, A) {
  if (u.host) return ride(u, A);
  let n = 0, active = false; for (const [a, b] of u.spans) { if (A <= a) break; if (A < b) { active = true; break; } n++; } if (!active && !n) return u.key0 = 0;
  const key = u.serial * 1e4 + (active ? 5e3 + A : n); if (key === u.key0) return key; u.key0 = key; u.A = A;
  placeUnit(u, A, S); u.back = S.back; const m = u.mat, h = u.home, p = S.p; let a, b, c, d, e, f, g, i, j;
  if (S.k >= 1) [[a, b, c], [d, e, f], [g, i, j]] = u.Q; else if (S.k > 0) { const t = u.an * S.k, C = cos(t), s = sin(t), v = 1 - C, [x, y, z] = u.ax; a = C + x * x * v; b = y * x * v + z * s; c = z * x * v - y * s; d = x * y * v - z * s; e = C + y * y * v; f = z * y * v + x * s; g = x * z * v + y * s; i = y * z * v - x * s; j = C + z * z * v; } else { a = e = j = 1; b = c = d = f = g = i = 0; }
  m[0] = a; m[1] = b; m[2] = c; m[4] = d; m[5] = e; m[6] = f; m[8] = g; m[9] = i; m[10] = j; m[12] = p[0] - a * h[0] - d * h[1] - g * h[2]; m[13] = p[1] - b * h[0] - e * h[1] - i * h[2]; m[14] = p[2] - c * h[0] - f * h[1] - j * h[2];
  for (const o of u.fx) { const v = rampAt(o, A) * (1 - S.back); if (v > 0) blend(m, o.m, v); } return key;
}
// bolted to a part that comes off: the same movement, and its own small ones on top
function ride(u, A) { const h = u.host, k = poseUnit(h, A); let n = 0, own = false; for (const [a, b] of u.spans) { if (A <= a) break; if (A < b) { own = true; break; } n++; } if (!k && !own && !n) return u.key0 = 0; const key = k * 8 + (own ? A / 100 + 1 : n); if (key === u.key0) return key; u.key0 = key; u.A = A; u.back = k ? h.back : 0;
  const m = u.mat; if (k) for (let i = 0; i < 16; i++) m[i] = h.mat[i]; else for (let i = 0; i < 16; i++) m[i] = i % 5 ? 0 : 1; for (const o of u.fx) { const v = rampAt(o, A) * (1 - u.back); if (v > 0) blend(m, o.m, v); } return key; }
// m <- m * (I + (B - I) v): bends, squashes and shifts are small, so straight mixing is exact enough
const Z = new Array(16); function blend(m, B, v) { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { let s = 0; for (let k = 0; k < 4; k++) { const I = k === c ? 1 : 0; s += m[k * 4 + r] * (I + (B[c * 4 + k] - I) * v); } Z[c * 4 + r] = s; } for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] = Z[c * 4 + r]; }
// One instance inside its unit: a bolt turning on its thread, one half of a keeper stepping aside. Fills x.loc (applied in the instance's own frame); 0 = nothing to do.
export function poseMember(u, x) {
  const f = x.fix, A = u.A; let any = 0; if (!f && !x.part) return 0; const m = x.loc ||= [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  let t = 0; if (f) t = turnsAt(f, A); const a = u.calm ? 0 : t * 2 * PI, k = f ? f.ax[0] ? 0 : f.ax[1] ? 1 : 2 : 0; if (f && t !== 0 && u.back < 1) { any = 1; const C = u.back > 0 ? 1 : cos(a), s = u.back > 0 ? 0 : sin(a) * f.ax[k], c = f.c, up = f.loose ? 0 : t * f.pitch * (1 - u.back) * f.ax[k];
    for (let i = 0; i < 16; i++) m[i] = i % 5 ? 0 : 1; const p = (k + 1) % 3, q = (k + 2) % 3; m[p * 4 + p] = C; m[p * 4 + q] = s; m[q * 4 + p] = -s; m[q * 4 + q] = C; m[12 + p] = c[p] - C * c[p] + s * c[q]; m[12 + q] = c[q] - s * c[p] - C * c[q]; m[12 + k] = up; } else for (let i = 0; i < 16; i++) m[i] = i % 5 ? 0 : 1;
  if (x.part) for (const o of x.part) { const v = rampAt(o, A) * (1 - u.back); if (v > 0) { any = 1; m[12] += o.t[0] * v; m[13] += o.t[1] * v; m[14] += o.t[2] * v; } }
  return any;
}
// how much a soft part is bent at time A (0..1)
export function flexAt(u, A) { let v = 0; if (u.flexes) for (const o of u.flexes) v = max(v, rampAt(o, A)); return v * (1 - (u.key0 > 0 ? u.back || 0 : 0)); }

// ---------- for the page's numbers ----------
// 0 waiting, 1 being turned, 2 done in this direction
export function markOf(w, A, on) { const a = w.na ?? w.a, b = w.nb ?? w.b; return A > a && A < b ? 1 : (on ? A <= a : A >= b) ? 2 : 0; }
export const goneOf = (w, A) => A >= w.b;
