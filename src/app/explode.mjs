// Free explode: how far each kind of part goes along its removal direction so that nothing overlaps.
// Works outwards from the block: each group's box is pushed along its direction until it clears every box already placed.
import { removalOrder } from '../teardown.mjs';
const { abs, sign, hypot } = Math, UP = [0, 1, 0], F = [-1, 0, 0], DN = [0, -1, 0];
// Service moves that make no sense in a one-direction exploded view (a valve leaves downwards, but only once the head is off).
const SPECIAL = {
  connecting_rods: { dir: UP, off: 88 }, piston_pin_bushes: { dir: UP, after: 'connecting_rods' }, rod_bolts: { dir: DN }, piston_pins: { dir: UP, after: 'piston_pin_bushes' }, pistons: { dir: UP, after: 'piston_pins' }, piston_pin_clips: { dir: UP, after: 'pistons' },
  piston_ring_oil: { dir: UP, after: 'piston_pin_clips' }, piston_ring_second: { dir: UP, after: 'piston_ring_oil' }, piston_ring_top: { dir: UP, after: 'piston_ring_second' },
  dipstick_tube: { dir: [0, 0, 1] }, dipstick: { dir: [0, 0, 1], after: 'dipstick_tube' }, rod_bearings: { dir: DN }, head_gasket: { dir: UP, after: 'piston_ring_top' }, valve_seats: { dir: UP, after: 'head_gasket' }, intake_valves: { dir: UP, after: 'valve_seats' }, exhaust_valves: { dir: UP, after: 'intake_valves' }, cylinder_head: { dir: UP, after: 'exhaust_valves' },
  intake_valve_guides: { dir: 'valveUp', after: 'cylinder_head' }, exhaust_valve_guides: { dir: 'valveUp', after: 'intake_valve_guides' },
  throttle_body_gasket: { dir: F, after: 'intake_manifold' }, throttle_body: { dir: F, after: 'throttle_body_gasket' }, oil_pump_gasket: { dir: F }, oil_pump_cover_screws: { dir: F, after: 'oil_pump_gasket' }, oil_pump_cover: { dir: F, after: 'oil_pump_cover_screws' },
  oil_pump_rotor_outer: { dir: F, after: 'oil_pump_cover' }, oil_pump_rotor_inner: { dir: F, after: 'oil_pump_rotor_outer' }, oil_pump_assembly: { dir: F, after: 'oil_pump_rotor_inner' }, front_main_seal: { dir: F, after: 'oil_pump_assembly' },
};
// groups: [{ key, id, lo, hi, moves: [{vec, stay}], side }] -> Map key -> offset vector at full explode
export function planExplode(groups, tilt, gap = 14) {
  const order = ['cylinder_block', ...removalOrder().reverse().filter(id => id !== 'cylinder_block')];
  for (const [id, s] of Object.entries(SPECIAL)) if (s.after && order.includes(id)) { order.splice(order.indexOf(id), 1); order.splice(order.indexOf(s.after) + 1, 0, id); }
  const rank = new Map(order.map((id, i) => [id, i])), out = new Map(), done = [];
  for (const g of [...groups].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999))) {
    const c = g.lo.map((v, k) => (v + g.hi[k]) / 2); let d = SPECIAL[g.id]?.dir;
    if (d === 'valveUp') d = [0, Math.cos(tilt), (sign(c[2]) || 1) * Math.sin(tilt)];
    if (!d && g.moves.length) { const L = g.moves.map(m => ({ v: m.vec, l: hypot(...m.vec), stay: m.stay })), own = L.filter(m => !m.stay && m.l >= 50), m = (own.length ? own : L).reduce((a, b) => b.l > a.l ? b : a); d = m.v.map(x => x / m.l); }
    if (!d) { out.set(g.key, [0, 0, 0]); done.push({ lo: g.lo, hi: g.hi, d: [0, 0, 0], c }); continue; }
    d = d.slice(); if (abs(d[2]) > .8 && abs(c[2]) > 60 && sign(c[2]) !== sign(d[2])) d[2] = -d[2]; if (d[0] > .8 && c[0] < -40) d[0] = -d[0];
    if (SPECIAL[g.id]?.off) { const v = d.map(x => x * SPECIAL[g.id].off); out.set(g.key, v); done.push({ lo: g.lo.map((x, k) => x + v[k]), hi: g.hi.map((x, k) => x + v[k]), d, c }); continue; } // slides up its own bore: a box test would throw it clear of the block
    const ax = [0, 1, 2].reduce((p, q) => abs(d[q]) > abs(d[p]) ? q : p, 0), s = sign(d[ax]); let off = gap;
    const clear = j => ((s > 0 ? j.hi[ax] + gap - g.lo[ax] : g.hi[ax] - j.lo[ax] + gap)) / abs(d[ax]);
    for (const j of done) { // whatever started further in on the same line must stay further in
      if (d.reduce((a, v, k) => a + v * j.d[k], 0) < .85 || (c[ax] - j.c[ax]) * s < 0) continue; if ([0, 1, 2].every(k => k === ax || (g.lo[k] < j.hi[k] - 1 && g.hi[k] > j.lo[k] + 1))) off = Math.max(off, clear(j)); }
    for (let n = 0, hit = true; hit && n < 200; n++) { hit = false; for (const j of done) if ([0, 1, 2].every(k => g.lo[k] + d[k] * off < j.hi[k] - .5 && g.hi[k] + d[k] * off > j.lo[k] + .5)) { const o = clear(j); if (o > off + 1e-3) { off = o; hit = true; } } }
    const v = d.map(x => x * off); out.set(g.key, v); done.push({ lo: g.lo.map((x, k) => x + v[k]), hi: g.hi.map((x, k) => x + v[k]), d, c });
  }
  return out;
}
