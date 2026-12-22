// Timing of every move inside a step, and the path a part follows. Pure, so the tests can check it without a browser.
// Teardown time A runs 0..STEPS.length; step i covers [i, i + 1]. Putting together is the same line walked backwards.
import { STEPS } from '../teardown.mjs';
const { min, max, round, PI, pow, hypot, atan2, sin, abs } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = t => t * t * (3 - 2 * t);
export const PITCH = 1.5, TURNS = 6; // mm per turn while threaded (typical M8/M10 fine), whole turns shown
export const THREADED = /(bolts?|nuts?|screws|studs|spark_plugs|drain_plug|pressure_sender|oxygen_sensor|temp_sensor|thermoswitch|oil_filter|oil_filter_joint|relief_valve|oil_jet_valves)$/;

// rows: loosening (off) or tightening (on) numbers per step id, rows sorted by z, each front to rear
export function orderFor(si, orders, dir) { const s = STEPS[si], mv = s.parts.find(p => p.order); const o = orders?.[s.id]; const rows = (dir === 'on' ? o?.tighten : o?.loosen) || (dir === 'off' ? mv?.order : null); return rows ? { rows, id: o?.part || mv?.id, circle: !!o?.circle } : null; }
// puts numbers on units: Map unit -> number
// a circle is one ring: the list starts at the top bolt and goes clockwise as seen from the gearbox side (+X, where the right hand is -Z)
export function numberUnits(units, rows, circle) { const out = new Map();
  if (circle) { const r = rows[0], n = units.length; if (n !== r.length) return out; const cy = units.reduce((a, u) => a + u.home[1], 0) / n, cz = units.reduce((a, u) => a + u.home[2], 0) / n, ang = u => atan2(cz - u.home[2], u.home[1] - cy), t0 = ang([...units].sort((a, b) => b.home[1] - a.home[1])[0]), turn = u => (ang(u) - t0 + 4 * PI + 1e-4) % (2 * PI); [...units].sort((a, b) => turn(a) - turn(b)).forEach((u, i) => out.set(u, r[i])); return out; }
  const per = rows[0].length, all = [...units].sort((a, b) => a.home[2] - b.home[2]); if (all.length !== rows.length * per) return out; rows.forEach((r, i) => all.slice(i * per, i * per + per).sort((a, b) => a.home[0] - b.home[0]).forEach((u, k) => out.set(u, r[k]))); return out; }

export function schedule(units, { orders, dir = 'off', captive = () => false } = {}) {
  const phases = STEPS.map((s, si) => { const ph = [...new Set(s.parts.map(p => p.phase))].sort((a, b) => a - b); let t = 0; const L = ph.map(p => { const ids = s.parts.filter(m => m.phase === p).map(m => m.id), us = units.filter(u => ids.includes(u.id) && u.moves.some(m => m.step === si && m.phase === p)); const ord = orderFor(si, orders, dir), n = ord && ids.includes(ord.id) ? us.filter(u => u.id === ord.id).length : 0; let w = n > 1 ? max(2.4, 1 + .34 * (n - 1)) : 1; if (us.some(u => THREADED.test(u.id)) && w < 1.5) w = 1.5; else if (us.some(captive)) w = max(w, 1.6); return { p, w, n }; }), top = max(...L.map(r => r.w)); for (const r of L) { r.w = max(r.w, .38 * top); r.t = t; t += r.w; } return L; }); // no phase is rushed next to a long one
  const reach = STEPS.map((_, i) => units.reduce((a, u) => u.rest && u.moves.at(-1).step === i ? max(a, hypot(u.rest.pos[0] - u.at[0], u.rest.pos[2] - u.at[2])) : a, 0));
  const glide = phases.map((P, i) => min(1.6, max(1, reach[i] / 2600)) * max(3.5, 2.3 * (P.at(-1).t + P.at(-1).w))), total = phases.map((P, i) => P.at(-1).t + P.at(-1).w + glide[i]); // long steps get long glides, so nothing darts
  for (const u of units) {
    u.windows = u.moves.map((m, j) => { const P = phases[m.step].find(x => x.p === m.phase), T = total[m.step], ord = orderFor(m.step, orders, dir), kin = units.filter(w => w.id === u.id && w.moves.some(q => q.step === m.step && q.phase === m.phase)); let turn = 0, own = P.w;
      if (P.n > 1 && ord.id === u.id) { const num = numberUnits(kin, ord.rows, ord.circle).get(u) || 1, n = P.n; turn = (num - 1) / (n - 1); if (dir === 'on') turn = 1 - turn; own = max(1, P.w * .36); }
      else if (!m.stay && kin.length >= 3) { turn = clamp((round(u.home[0] / 20) * 20 + 60) / 380); own = P.w * .6; }
      const a = P.t + turn * (P.w - own); return { m, a: m.step + a / T, b: m.step + (a + own) / T, glide: glide[m.step] / T, last: j === u.moves.length - 1, threaded: THREADED.test(u.id) && !m.stay && j === 0, captive: j === 0 && captive(u) }; });
  }
  return total;
}
export const stepSeconds = T => .5 + .72 * T;

const R = .16, glideEase = t => { const k = 1 / (1 - R); return t < R ? k * t * t / (2 * R) : t > 1 - R ? 1 - k * (1 - t) * (1 - t) / (2 * R) : k * (t - R / 2); }; // even speed, soft ends
// Round the engine, not through it: the control point of a curve on the nearer side, or null when the straight line is clear.
function round_(x, z, T, vertical) { if (vertical) return null; for (let k = 0; k <= 20; k++) { const X = x + (T[0] - x) * k / 20, Z = z + (T[2] - z) * k / 20; if (X > -170 && X < 440 && abs(Z) < 200) { const side = abs(z) > 60 ? Math.sign(z) : T[2] < 0 ? -1 : 1; const out = T[0] < 128 ? -1 : 1, far = (x - 128) * out < -230; return far ? [128, side * 800] : [128 + out * 350, side * max(500, abs(z) + 160)]; } } return null; }
// Fills s = { p: [x,y,z] centre, k: turn 0..1 towards the rest rotation, spin: radians about the move axis, loose: mm captive bolts are backed out }.
// Returns a key that changes only when the unit moves; 0 = at home.
export function placeUnit(u, A, s) {
  const p = s.p; p[0] = u.home[0]; p[1] = u.home[1]; p[2] = u.home[2]; s.k = 0; s.spin = 0; s.loose = 0; s.axis = null; let key = 0;
  for (const w of u.windows) {
    if (A <= w.a) break; let t = clamp((A - w.a) / (w.b - w.a)), e; key += t; const d = w.m.vec, L = hypot(...d);
    if (w.captive) { s.loose = ease(clamp(t / .4)); t = clamp((t - .4) / .6); }
    if (w.threaded) { const th = clamp(t / .62), out = min(TURNS * PITCH, L * .4) / L; s.axis = d; s.spin = 2 * PI * TURNS * (th * th * (1.5 - .5 * th)); e = out * (th * th * (1.5 - .5 * th)) + (1 - out) * pow(clamp((t - .62) / .38), 2); }
    else e = w.last ? pow(t, 1.7) : ease(t);
    p[0] += d[0] * e; p[1] += d[1] * e; p[2] += d[2] * e;
    if (w.last && A > w.b) {
      const g = clamp((A - w.b) / w.glide), T = u.rest.pos; key += g; if (g > 1 - 1e-7) { p[0] = T[0]; p[1] = T[1]; p[2] = T[2]; s.k = 1; s.spin = 0; s.loose = 0; return key; }
      const px = p[0], py = p[1], pz = p[2], q = glideEase(g), y = py + (T[1] - py) * pow(q, 2.4) + 110 * sin(PI * q) * (1 - .5 * q); // high over the bench, down at the end
      const way = w.way ||= round_(px, pz, T, abs(d[1]) > .6 * L), i = 1 - q, wx = way ? i * i * px + 2 * i * q * way[0] + q * q * T[0] : px + (T[0] - px) * q, wz = way ? i * i * pz + 2 * i * q * way[1] + q * q * T[2] : pz + (T[2] - pz) * q;
      const v = (w.threaded ? 2 : 1.7) * (w.glide / (w.b - w.a)) * g * pow(1 - g, 3); // leaves at the speed it was pulled out with, then settles onto the path
      p[0] = wx + d[0] * v; p[1] = y + d[1] * v; p[2] = wz + d[2] * v; s.k = ease(clamp(g * 1.15 - .05)); if (g > .6) s.loose = 1 - ease(clamp((g - .6) / .4)); }
  }
  return key;
}
