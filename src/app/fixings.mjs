// Every thread the guide undoes: which size it is, which socket fits it, how far it is screwed in, and its factory torque.
// Sizes come from parts.json only. A drive nobody has published stays unknown, and then no tool is drawn. Pure, no three.js.
import { STEPS } from '../teardown.mjs';
const { abs, min, max, round, hypot } = Math;
// loose threaded parts, each turned on its own
export const THREADED = /(bolts?|nuts?|screws|studs|spark_plugs|drain_plug|pressure_sender|temp_sensor|thermoswitch|oil_filter|oil_filter_joint|relief_valve|oil_jet_valves)$/;
// ends in "bolts" but does not unscrew: rod bolts are pressed into the rod
const PRESSED = /^rod_bolts$/;
// bolts drawn as part of a bigger part: when they are undone, if not at that part's first move. null: never undone here
const WHEN = { throttle_body: ['throttle_strip', 1], throttle_position_sensor: ['throttle_strip', 3], air_valve: ['throttle_strip', 2], fuel_pressure_regulator: null, oil_pan: null, valve_stem_seals: null, piston_pin_bushes: null, alternator: ['alternator', 1], alternator_adjuster: ['alternator', 1] };
// spanner size named in the guide's own tool list (part: step, what the entry is for)
const FROM_GUIDE = { crank_pulley_bolt: ['crank_sprocket', /centre bolt/i], spark_plugs: ['plugs', /spark plug/i] };
// the model draws some head here, but no source gives the real drive
const NO_DRIVE = /^(oil_jet_valves|oil_pump_cover_screws|oil_filter|oil_filter_joint|oil_pressure_sender|oil_pump_relief_valve|plug_wire_protectors|exhaust_manifold_studs|coolant_temp_sensor|water_thermoswitch|main_bearing_cap_bolts|flywheel_bolts|rod_nuts|throttle_position_sensor)$/;
// Threads of parts without a catalogue row: diameter, pitch and, if not worked out from the length, turns. GENERAL KNOWLEDGE: used for the motion only, never shown as a figure.
const PLAIN = { main_bearing_cap_bolts: [10, 1.25], flywheel_bolts: [10, 1.25], rod_nuts: [8, 1], cam_pulley_bolts: [10, 1.25], crank_pulley_bolt: [14, 1.5], oil_drain_plug: [18, 1.5, 7], oil_filter: [20, 1.5, 5], oil_filter_joint: [20, 1.5, 7], oil_pressure_sender: [10, .907, 6], coolant_temp_sensor: [12, 1.5, 7], water_thermoswitch: [16, 1.5, 7], spark_plugs: [14, 1.25, 14], oil_pump_relief_valve: [16, 1.5, 8], oil_pump_cover_screws: [6, 1, 9], exhaust_manifold_studs: [10, 1.25, 12], throttle_position_sensor: [4, .7, 9] };
const TORQUE = { timing_seal_plate: 'cam_seal_plate bolts', cas_housing_cap: 'cam_cap_bolts', coil_bracket: 'coil_pack bolts', water_bypass_pipe: 'water bypass pipe nut', thermostat_case: 'thermostat_housing bolts', oil_pump_cover_screws: 'oil pump cover screws', water_thermoswitch: 'water thermoswitch (fan)', fuel_rail_bolts: 'fuel_rail bolts', oil_jet_valves: 'oil_jets', engine_hanger_front: 'engine_hanger bolts', engine_hanger_rear: 'engine_hanger bolts', alternator: 'alternator lower bolt', starter_brackets: null };

export function makeCatalogue(P) {
  const std = (P?.fastener_catalogue?.standards || []).filter(s => s.use_for_engine && s.s), eng = P?.fastener_catalogue?.engine || [], tq = new Map((P?.torques || []).map(t => [t.fastener, t]));
  const guideAf = id => { const g = FROM_GUIDE[id], t = g && P?.guide?.steps?.[g[0]]?.tools?.find(t => g[1].test(t.for || '') && /socket/.test(t.name || '')), m = t && /(\d+(?:\.\d+)?) mm/.exec(t.name); return m ? +m[1] : null; };
  // a head in the model is a row of the catalogue when height and width agree
  const row = x => { const w = x.hi[0] - x.lo[0], d = x.hi[2] - x.lo[2]; return std.find(s => abs(x.hi[1] - (s.k ?? s.m)) < .16 && (s.dc ? abs(max(w, d) - s.dc) < .35 : abs(min(w, d) - s.s) < .35)); };
  const torque = (id, d) => { if (id in TORQUE && !TORQUE[id]) return null; if (id === 'alternator_adjuster') return tq.get(d === 12 ? 'alternator_bracket bolts' : 'alternator_adjuster bolt'); if (id === 'oil_pan_bolts' && d !== 6) return null; for (const k of [TORQUE[id], id, ...['bolts', 'fasteners', 'bolt', 'nut', 'screws'].map(w => `${id} ${w}`)]) if (tq.has(k)) return tq.get(k); return null; };
  // x: { id, lo, hi } in its own frame -> what it is, or null when it is not a thread
  return function thread(x) {
    const p = isLoose(x.id) || x.hi[0] - x.lo[0] < 12 ? PLAIN[x.id] : null, own = eng.find(h => h.part_id === x.id && h.s != null && h.d && h.kind !== 'washer'), r = p && x.id !== 'cam_pulley_bolts' ? null : row(x); if (!r && !p && !own) return null;
    const d = own?.d ?? r?.d ?? (r ? +r.size.slice(1) : p[0]), pitch = own?.pitch ?? r?.pitch ?? p?.[1] ?? 1.25, nut = x.lo[1] > -3 && !p?.[2], long = -x.lo[1];
    const grip = nut ? x.hi[1] - max(0, x.lo[1]) + 2 * pitch : min(1.5 * d, max(3, long - 2)), turns = p?.[2] ?? max(3, round(grip / pitch)); // 1.5 diameters: the usual depth of thread in aluminium and iron
    const af = NO_DRIVE.test(x.id) ? null : guideAf(x.id) ?? own?.s ?? r?.s ?? (x.id === 'cam_pulley_bolts' ? std.find(s => s.size === 'M10' && s.kind === 'flange bolt')?.s : null) ?? null;
    return { d, pitch, turns, nut, af, torque: torque(x.id, d) || null, head: x.hi[1] }; };
}
// step and phase in which a bolt drawn into part `id` is undone, or null
export function whenUndone(id, moves, steps = STEPS) { if (id in WHEN) { const w = WHEN[id]; return w && { step: steps.findIndex(s => s.id === w[0]), phase: w[1] }; } return moves.length ? { step: moves[0].step, phase: moves[0].phase } : null; }
export const isLoose = id => THREADED.test(id) && !PRESSED.test(id);
// bolts of these stay in their part for good: they hold a sub-assembly together that the guide never opens
export const keeps = (id, t) => (id === 'alternator' && t.d === 5) || (id === 'starter_motor' && t.d === 6);

// Order where the factory gives none: outside to middle when loosening (so middle to outside when tightening), or neighbour to neighbour.
const WIDE = /^(cam_cover_bolts|oil_pan_bolts|exhaust_manifold_nuts|intake_manifold|oil_pump_assembly|exhaust_manifold_studs)$/;
export function plainOrder(list, at) {
  if (list.length < 3) return list; const gap = (a, b) => hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1], at(a)[2] - at(b)[2]), c = [0, 1, 2].map(k => list.reduce((a, f) => a + at(f)[k], 0) / list.length), far = f => hypot(...at(f).map((v, k) => v - c[k]));
  if (list.every(f => WIDE.test(f.x.id))) return [...list].sort((a, b) => far(b) - far(a) || at(a)[0] - at(b)[0]);
  const left = [...list].sort((a, b) => at(a)[0] - at(b)[0] || at(b)[1] - at(a)[1] || at(a)[2] - at(b)[2]), o = [left.shift()], r = far(o[0]);
  if (list.length === 4 && list.every(f => abs(far(f) - r) < 1.5)) { left.sort((a, b) => gap(b, o[0]) - gap(a, o[0])); return [o[0], ...left]; } // four on one circle: the opposite one next
  while (left.length) { let b = 0; left.forEach((f, i) => { if (gap(f, o.at(-1)) < gap(left[b], o.at(-1))) b = i; }); o.push(left.splice(b, 1)[0]); } return o; }
