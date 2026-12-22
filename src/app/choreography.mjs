// The small movements around a part's way out: a tensioner held back, a spring pressed down while its keepers come out, a ring opened over the crown.
// Each one is an affine change of the part at home, blended in and out over a stretch of time. Pure; schedule.mjs calls the functions while it lays out a step.
import { beltSlack } from './flex.mjs';
const { cos, sin, hypot } = Math;
export const shift = t => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...t, 1];
// stretch by s along the unit vector n, the plane through c stays put
export const along = (n, c, s) => { const m = [], d = n[0] * c[0] + n[1] * c[1] + n[2] * c[2]; for (let i = 0; i < 3; i++) m.push(...[0, 1, 2].map(r => (r === i ? 1 : 0) + (s - 1) * n[r] * n[i]), 0); return [...m, ...n.map(v => -(s - 1) * v * d), 1]; };
// open (s > 1) or squeeze (s < 1) round the axis n through c
export const radial = (n, c, s) => { const m = [], d = n[0] * c[0] + n[1] * c[1] + n[2] * c[2]; for (let i = 0; i < 3; i++) m.push(...[0, 1, 2].map(r => (r === i ? s : 0) - (s - 1) * n[r] * n[i]), 0); return [...m, ...c.map((v, r) => (1 - s) * (v - n[r] * d)), 1]; };
export const turnX = (y, z, a) => { const C = cos(a), S = sin(a); return [1, 0, 0, 0, 0, C, S, 0, 0, -S, C, 0, 0, y - C * y + S * z, z - S * y - C * z, 1]; };
const nrm = v => { const l = hypot(...v); return v.map(x => x / l); }, col = (M, c) => [M[c * 4], M[c * 4 + 1], M[c * 4 + 2]], pos = M => [M[12], M[13], M[14]];
const at = (M, p) => [0, 1, 2].map(r => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
const byX = (a, b) => a.home[0] - b.home[0] || a.home[2] - b.home[2], near = (us, u) => us.reduce((a, w) => { const d = hypot(...w.home.map((v, k) => v - u.home[k])); return d < a.d ? { d, w } : a; }, { d: 1e9 }).w;
export const HELD = .1;        // radians the tensioner is swung back about its lobe
export const SWING = .028;     // radians the alternator swings in when its adjuster is backed off
export const PRESSED = 7.4;     // mm a valve spring is pressed down to free the keepers
export const SPREAD = 1.092;   // a ring opened just enough to pass the crown
const BENDS = /^(breather_hose|plug_wires|cam_cover_gasket|alternator_belt|timing_belt)$/;

// The tensioner turns about the lobe of its plate; its finger pulls the spring longer. Offsets from the roller centre as in the model.
function holdBack(c, a, b) {
  const u = c.unitOf('tensioner_pulley'), s = c.unitOf('tensioner_spring'), out = []; if (!u) return out; const r = u.ins.find(x => x.mot) || u.lead, y = r.M[13] + 14, z = r.M[14] - 26, m = turnX(y, z, HELD), o = { a, b, m }; c.fx(u, o); out.push(u.fx.at(-1));
  if (s) { const M = s.lead.M, low = pos(M), top = at(M, [0, s.lead.hi[1] - 3.3, 0]), to = at(m, low), n = nrm(low.map((v, k) => v - top[k])), k = hypot(...to.map((v, i) => v - top[i])) / hypot(...low.map((v, i) => v - top[i])); // the pin end stays, the hook follows the finger
    const st = along(n, top, k), e = at(st, low), d = to.map((v, i) => v - e[i]), len = hypot(...low.map((v, i) => v - top[i])); for (let i = 0; i < 3; i++) for (let q = 0; q < 3; q++) st[i * 4 + q] += d[q] * n[i] / len; for (let q = 0; q < 3; q++) st[12 + q] -= d[q] * (n[0] * top[0] + n[1] * top[1] + n[2] * top[2]) / len; st[13] += .6; /* the play in its hooks lets it ride over the pump */ c.fx(s, { a, b, m: st }); out.push(s.fx.at(-1)); }
  return out; }

// the band of the timing belt is bent as one shape (tools3d.js), its teeth are pieces of their own and follow it
function slack(c, u, o) { c.flex(u, o); const teeth = u.ins.filter(x => x.mot?.t === 'belt').sort((p, q) => p.mot.i - q.mot.i); if (teeth.length < 3) return; const out = beltSlack(teeth.map(x => x.M)); teeth.forEach((x, i) => { const [y, z] = out[i], M = x.M; if (y || z) c.part(x, { ...o, t: [0, 1, 2].map(k => M[k * 4 + 1] * y + M[k * 4 + 2] * z) }); }); }
export const choreography = {
  before: {
    alternator: { 0: (c, T) => { const main = c.of('alternator').find(u => u.ins.length > 2), piv = c.of('alternator').find(u => u !== main), adj = c.unitOf('alternator_adjuster'), f = adj?.ins.map(x => x.fix).filter(Boolean) || [], slide = f.find(f => f.d === 8 && Math.abs(f.at[1] - 143) < 12), screw = f.find(f => f.d === 8 && f !== slide); if (!main || !piv?.lead.fix) return T;
      let t = c.work([piv.lead.fix, slide].filter(Boolean), T, { run: false }); if (screw) t = c.work([screw], t, { run: false, strokes: 3 }); const p = piv.lead.M; const o = { a: t, b: t + .8 }; c.fx(main, { ...o, m: turnX(p[13], p[14], SWING) }); // the ear carries the sliding block and its bolt along the slot
      if (slide) { const w = [0, -SWING * (slide.at[2] - p[14]), SWING * (slide.at[1] - p[13])]; for (const x of adj.ins) if (x === slide.x || (!x.row?.at && x.hi[0] - x.lo[0] < 20)) c.part(x, { ...o, t: [0, 1, 2].map(k => x.M[k * 4] * w[0] + x.M[k * 4 + 1] * w[1] + x.M[k * 4 + 2] * w[2]) }); }
      const b = c.unitOf('alternator_belt'); if (b) c.flex(b, { a: t + .1, b: t + .9 }); return t + .9; } },
    timing_belt: { 1: (c, T) => { const f = c.unitOf('tensioner_lock_bolt')?.fix, b = c.unitOf('timing_belt'); if (!f) return T; let t = c.work([f], T, { run: false, strokes: 2 }) + .1; c.held = holdBack(c, t, t + .9); c.units.held = c.held; if (b) slack(c, b, { a: t + .1, b: t + 1 }); t = c.work([f], t + .9, { run: false, strokes: 2, back: true }); return t + .15; } },
    valve_springs: { 0: (c, T) => { const R = c.of('spring_retainers_upper'), K = [...c.of('valve_keepers')].sort(byX), Sp = [...c.of('intake_valve_springs'), ...c.of('exhaust_valve_springs')], gap = Math.min(.16, Math.max(.05, 1.4 / K.length)); K.forEach((k, i) => { const r = near(R, k), s = near(Sp, k), n = nrm(col(r.lead.M, 1)), a = T + i * gap, b = a + .5, d = { a, b, c: b + 1, d: b + 1.45 }; c.fx(r, { ...d, m: shift(n.map(v => -v * PRESSED)) });
      const seat = pos(s.lead.M), H = hypot(...at(s.lead.M, [0, s.lead.hi[1], 0]).map((v, q) => v - seat[q])); c.fx(s, { ...d, m: along(n, seat, 1 - PRESSED / H) }); c.delay.set(k, .75); for (const x of k.ins) c.part(x, { a: b, b: b + .25, t: [0, 0, Math.sign(x.lo[2] + x.hi[2]) * 2.1] }); }); c.wait = T + K.length * gap + 2; return T; } },
    piston_strip: Object.fromEntries([['piston_ring_top', 1], ['piston_ring_second', 2], ['piston_ring_oil', 3]].map(([id, p]) => [p, (c, T) => { for (const u of c.of(id)) c.delay.set(u, .35); if (p === 3) for (const u of c.of('piston_pin_clips')) c.delay.set(u, .3); return T; }])) },
  after: {
    valve_springs: { 0: (c, a, end) => Math.max(end, c.wait || 0) },
    tensioner: { 0: (c, a, end) => { const f = c.unitOf('tensioner_lock_bolt')?.fix, s = f?.segs.filter(s => s.si === c.si && !s.run).at(-1); if (s) for (const o of c.units.held || []) { o.c = s.b + .05; o.d = s.b + .6; o.sj = c.si; } return end; }, // the bolt lets go and the spring pulls the roller back in
      1: (c, a, end) => { const s = c.unitOf('tensioner_spring'); if (s) { const M = s.lead.M; c.fx(s, { a: a + .1, b: a + .5, m: along(nrm(col(M, 1)), pos(M), .95) }); } return end; } }, // off its hooks it draws together
    // the springs push the cams up as they come free, and the valves that stood open close
    camshafts: { 3: (c, a, end) => { const w = c.unitOf('intake_camshaft')?.windows.at(-1); if (!w) return end; for (const u of c.units) { const x = u.ins[0], q = x.mot, B = x.row?.at; if (!B || (q?.t !== 'valve' && q?.t !== 'spring')) continue; const o = { a: w.a, b: w.a + .24 * (w.b - w.a) };
      if (q.t === 'valve') { const l = pos(B).map((v, k) => v - x.M[12 + k]); if (hypot(...l) > .01) c.fx(u, { ...o, m: shift(l) }); } else { const k = hypot(...col(x.M, 1)); if (k < .9999) c.fx(u, { ...o, m: along(nrm(col(B, 1)), pos(B), 1 / k) }); } } return end; } } },
  whole(c, s) {
    for (const u of c.units) for (const w of u.windows) { if (w.si !== c.si) continue; const id = u.id, x = u.lead, M = x.M;
      if (BENDS.test(id) && w.last) c.flex(u, { a: w.a, b: w.a + .7 * (w.b - w.a) });
      if (/^piston_ring_/.test(id) && s.id === 'piston_strip' && w.last) c.fx(u, { a: w.a - .33, b: w.a, c: w.b, d: w.b + .35, m: radial([0, 1, 0], pos(M), SPREAD) });
      if (id === 'piston_pin_clips' && w.last) c.fx(u, { a: w.a - .28, b: w.a, c: w.b, d: w.b + .35, m: radial([1, 0, 0], pos(M), .86) });
      if (id === 'valve_guide_clips' && w.last) c.fx(u, { a: w.a - .001, b: w.a + .12, c: w.b, d: w.b + .3, m: radial(nrm(col(M, 1)), pos(M), 1.12) }); } } };
