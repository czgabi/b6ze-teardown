// What the engine does when something has failed. Scripted motion, no physics: each failure says at which angle its parts stand while the crank turns.
// The words come from the failure records and guide notes of parts.json. What is typed here is only what the picture shows.
// records: [part, start of the failure's title]; notes: [step, start of a guide note]. tests/failing.test.mjs checks that each of them exists.
import { RAD, FIRE_AT } from '../kin.mjs';
const { sin, cos, min, max, exp, tanh, PI } = Math;
export const FAILURES = [
  { id: 'belt', name: 'The timing belt snaps', sub: 'The cams stop, the crank runs on', records: [['timing_belt', 'What a snapped belt does'], ['timing_belt', 'Timing belt ageing']], notes: [['timing_belt', 'Owners report that a snapped']], parts: ['timing_belt'] },
  { id: 'tooth', name: 'The timing belt is one tooth out', sub: 'It still runs, with the valves early or late', records: [['timing_belt', 'Timing belt ageing']], notes: [['timing_belt', 'One tooth out still runs']], parts: ['timing_belt', 'crank_timing_pulley'] },
  { id: 'keyway', name: 'The crank keyway wears out', sub: 'The pulley rocks on the crank, the cams run late', records: [['crankshaft', 'Short-nose crank keyway wear']], notes: [['crank_pulley', 'A pulley that wobbles'], ['crank_pulley', 'Losing power']], parts: ['crank_timing_pulley', 'crank_woodruff_key', 'crank_pulley_bolt'] },
  { id: 'coil', name: 'Half of the coil pack dies', sub: 'Two cylinders get no spark', records: [['coil_pack', 'Coil or igniter fault']], notes: [['ignition', 'The coil fires cylinders 1 and 4']], parts: ['coil_pack', 'spark_plugs'] },
  { id: 'lifter', name: 'A lifter loses its oil', sub: 'A gap opens under the cam: the tick', records: [['hydraulic_lifters', 'HLA tick']], notes: [['lifters', 'Ticking after a long']], parts: ['hydraulic_lifters'] },
  { id: 'drive', name: 'The alternator belt comes off', sub: 'The alternator and the water pump stop', records: [['alternator_belt', 'Belt thrown']], notes: [], parts: ['alternator_belt', 'alternator', 'water_pump'] }];
export const START = { tooth: { late: true, cams: 'both' }, keyway: { play: 1 }, coil: { pair: 0 }, lifter: { gap: 1 } };
export const PAIRS = [[0, 3], [1, 2]]; // the coil pack fires them together
// crank degrees that one tooth of the crank pulley stands for
export const tooth = D => 360 / D.crankTeeth;
// crank degrees that a play in the keyway lets the pulley turn: the play as an arc at the pulley's bore
export const slack = (D, play) => play / (D.d('crank_timing_pulley', 'bore') / 2) / RAD;
// the pulley goes from one side of the slot to the other twice a turn, as valve springs push back and then push on. The rhythm is ours
export const rock = th => .5 + .5 * tanh(3 * sin(2 * th * RAD)) / tanh(3);
// how late (+) or early (-) each cam runs, in crank degrees
export function lateness(id, o, D, th) { if (id === 'keyway') { const l = slack(D, o.play) * (th === undefined ? 1 : rock(th)); return { in: l, ex: l }; } if (id === 'tooth') { const l = (o.late ? 1 : -1) * tooth(D); return { in: o.cams === 'ex' ? 0 : l, ex: o.cams === 'in' ? 0 : l }; } return { in: 0, ex: 0 }; }
export const deadIn = f => f?.id === 'coil' && f.on ? PAIRS[f.o.pair] : null;
export const softLifter = (D, gap) => ({ c: 3, in: true, x: D.cylX[3] + D.valveX, gap });

const HUB = ['crank_timing_pulley', 'timing_belt_guide_plate', 'timing_belt_outer_plate', 'crank_pulley_plate', 'crank_pulley_small_bolts', 'crank_accessory_pulley'], BELTED = ['timing_belt', 'tensioner_pulley', 'idler_pulley'], DRIVEN = ['alternator', 'water_pump', 'water_pump_pulley', 'water_pump_pulley_bolts'];
const tilt = (x, a) => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x - x * c, -x * s, 0, 1]; }; // about an axis across the crank, at x
// The thrown belt slides off to the front, tips over and lies on the floor. box: where it sits on the engine
export function thrown(t, box, floor) { const e = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); }, m = box.lo.map((v, k) => (v + box.hi[k]) / 2), out = e(t / .7), t2 = max(0, t - .45), rest = floor + (box.hi[0] - box.lo[0]) / 2 + 1, y = max(rest, m[1] - 900 * t2 * t2), a = e((m[1] - y) / (m[1] - rest)) * PI / 2, c = cos(a), s = sin(a), x = m[0] - 90 * out - (box.hi[1] - box.lo[1]) * .45 * e(a / (PI / 2));
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x - c * m[0] + s * m[1], y - s * m[0] - c * m[1], 0, 1]; }
export const LANDED = 2; // seconds until it lies still

// f = { id, o: settings, on, t: seconds since it failed, th0: crank angle then }. The result goes to pose() as `over`
export function overOf(f, th, D, { box, floor } = {}) {
  if (!f || !f.on || f.id === 'belt' || f.id === 'coil') return null; const v = f.id + JSON.stringify(f.o) + (f.id === 'drive' ? min(f.t, LANDED) : ''), at = {};
  if (f.id === 'lifter') return { v, soft: softLifter(D, f.o.gap) };
  if (f.id === 'drive') { const stop = f.th0 + 40 * (1 - exp(-f.t / .35)); for (const id of DRIVEN) at[id] = stop; return { v, at, move: box ? { alternator_belt: thrown(f.t, box, floor) } : null }; }
  const l = lateness(f.id, f.o, D, th), o = { v, camIn: th - l.in, camEx: th - l.ex, at };
  if (f.id === 'keyway') { const M = tilt(-98, .02 * f.o.play); o.tilt = {}; for (const id of [...HUB, ...BELTED]) at[id] = th - l.in; for (const id of HUB) o.tilt[id] = M; }
  return o; }
