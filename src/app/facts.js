// Reads parts.json for the page: records, ratings, torques, the per-step guide. Nothing here invents a value.
import { STEPS } from '../teardown.mjs'; import { guideFor } from '../guide.mjs';
export const RATINGS = {
  VERIFIED: { word: 'Verified', c: '#0f5c4d', sym: 'V', means: 'A factory document, or two independent sources.' },
  'SINGLE SOURCE': { word: 'Single source', c: '#3f7fc4', sym: 'S', means: 'One source says so. Nothing contradicts it, nothing confirms it.' },
  INFERRED: { word: 'Inferred', c: '#d39a1e', sym: 'I', means: 'Worked out from photos, drawings or neighbouring parts. The reasoning is given.' },
  'GENERAL KNOWLEDGE': { word: 'General knowledge', c: '#6a7075', sym: 'G', means: 'Ordinary workshop knowledge. No source was found that says it about this engine.' },
  CONTESTED: { word: 'Contested', c: '#c2541b', sym: 'C', means: 'Sources disagree. Both sides are given.' },
  INVENTED: { word: 'Invented', c: '#8e2a6b', sym: 'X', means: 'Plausible filler so that the model is complete. Do not use it as a measurement.' },
  'NOT FOUND': { word: 'Not found', c: '#c9ceca', sym: '?', means: 'Looked for, and no source gives it.' },
};
export const GROUPS = { bottom_end: 'Block, crank and pistons', head: 'Cylinder head and valves', timing: 'Timing drive', lubrication: 'Lubrication', cooling: 'Cooling', induction_fuel: 'Intake and fuel', exhaust: 'Exhaust', electrical_accessory: 'Ignition, electrics, mounts' };
export const MANUAL = 'https://archive.org/details/1990-mazda-mx-5-miata-workshop-manual_202411';
const ALIAS = { cam_seal_plate_bolts: 'timing_seal_plate', engine_mount_nuts: 'engine_mount_rubbers', water_bypass_pipe_nut: 'water_bypass_pipe', alternator_bracket_bolts: null, oil_pickup_strainer_fasteners: 'oil_pickup_strainer', front_exhaust_pipe_flange_nuts: null };
const HOLDS = { head_bolts: ['cylinder_head', 'head_bolt_washers', 'head_gasket'], main_bearing_cap_bolts: ['main_bearing_caps', 'main_bearings_lower', 'crankshaft'], cam_cap_bolts: ['cam_bearing_caps', 'intake_camshaft', 'exhaust_camshaft'], rod_nuts: ['rod_caps', 'connecting_rods', 'rod_bolts'], crank_pulley_bolt: ['crank_timing_pulley'], crank_pulley_small_bolts: ['crank_accessory_pulley', 'crank_pulley_plate'], cam_pulley_bolts: ['intake_cam_pulley', 'exhaust_cam_pulley'], tensioner_lock_bolt: ['tensioner_pulley'], idler_bolt: ['idler_pulley'], timing_cover_bolts: ['timing_cover_upper', 'timing_cover_middle', 'timing_cover_lower'], exhaust_manifold_nuts: ['exhaust_manifold'], flywheel_bolts: ['flywheel'], water_pump_pulley_bolts: ['water_pump_pulley'], oil_pan_bolts: ['oil_pan'], cam_cover_bolts: ['cam_cover', 'cam_cover_gasket'], fuel_rail: ['fuel_rail_bolts'], oil_jets: ['oil_jet_valves'], alternator: ['alternator_belt'] };
const cap = s => s[0].toUpperCase() + s.slice(1), arr = v => v == null ? [] : Array.isArray(v) ? v : [v];

export function readFacts(P) {
  const byId = new Map(P.parts.map(p => [p.id, p])), ids = [...byId.keys()].sort((a, b) => b.length - a.length);
  // manual page -> scan leaf, gathered from the citations themselves
  const leaf = {}; (function walk(o) { if (!o || typeof o !== 'object') return; if (typeof o.page === 'string' && Number.isInteger(o.leaf) && /^[A-Z]{1,2}-\d+$/.test(o.page)) leaf[o.page] ??= o.leaf; for (const k in o) walk(o[k]); })(P);
  const pageUrl = p => { const k = String(p || '').match(/[A-Z]{1,2}-\d+/)?.[0]; return k && leaf[k] ? `${MANUAL}/page/n${leaf[k]}/mode/1up` : null; };
  const torques = P.torques.map(t => { const k = t.fastener.replace(/[ /()]+/g, '_').replace(/_$/, ''), id = k in ALIAS ? ALIAS[k] : ids.find(i => k === i || k.startsWith(i + '_')) || P.fastener_catalogue?.engine.find(h => h.torque_name === t.fastener && byId.has(h.part_id))?.part_id || null; return { ...t, id, name: cap(t.fastener.replace(/_/g, ' ')) }; });
  const torqueByName = new Map(torques.map(t => [t.fastener, t])), torquesFor = id => torques.filter(t => t.id && (t.id === id || HOLDS[t.id]?.includes(id)));
  // bolts, nuts and studs: size from the catalogue, spanner from its own record or from the standards table (then always inferred)
  const FC = P.fastener_catalogue || { engine: [], standards: [], not_found: [] }, hw = h => { const own = h.s != null, row = FC.standards.find(r => r.use_for_engine && r.size === h.size && r.kind === h.kind && r.s != null), turns = !/washer|stud|screw/.test(h.kind || ''), num = v => Number.isInteger(v) ? v.toFixed(1) : String(v), long = !/washer|nut/.test(h.kind || '');
    const lost = [h.pitch == null && !/washer/.test(h.kind || '') && 'pitch', h.length == null && long && 'length'].filter(Boolean);
    return { ...h, text: h.size ? [h.size, h.pitch != null && h.kind !== 'washer' && num(h.pitch), h.length != null && long && h.length].filter(Boolean).join(' x ') + ' ' + (h.kind || 'fastener') : 'Size not found', lost: lost.length ? lost.join(' and ') + ' not found' : '', turns, spanner: own ? h.s : turns && row ? row.s : null, spannerFrom: own ? h.head_note || h.kind_note || '' : row ? `Spanner size from ${row.standard}, ${row.series || 'table'}. That Mazda followed this table is inferred.` : '' }; };
  const engineHw = FC.engine.map(hw), hwByTorque = new Map(); engineHw.forEach(h => h.torque_name && hwByTorque.set(h.torque_name, [...(hwByTorque.get(h.torque_name) || []), h])); const hwFor = t => hwByTorque.get(t.fastener) || [];
  // what holds a part: its own list, then the bolts that are parts of their own in the model
  const hardwareFor = id => [...(byId.get(id)?.hardware || []).map(hw), ...engineHw.filter(h => !h.part_id && h.torque_name && torqueByName.get(h.torque_name)?.id === id), ...Object.entries(HOLDS).filter(([b, list]) => list.includes(id) && b !== id).flatMap(([b]) => (byId.get(b)?.hardware || []).map(h => ({ ...hw(h), via: b })))], lostHw = id => FC.not_found.filter(n => n.part_id === id);
  const G = guideFor(P), seq = P.tightening_sequences || {}, S = (o, ...k) => o && k.every(x => o[x]) ? k.map(x => o[x]) : null;
  const fallback = { head_off: { part: 'head_bolts', tighten: S(seq.head_bolts_tighten, 'intake_row', 'exhaust_row'), page: seq.head_bolts_tighten?.page }, camshafts: { part: 'cam_cap_bolts', tighten: S(seq.cam_caps_tighten, 'intake_outer', 'intake_inner', 'exhaust_inner', 'exhaust_outer'), page: seq.cam_caps_tighten?.page }, crank: { part: 'main_bearing_cap_bolts', tighten: S(seq.main_caps_tighten, 'lower_row', 'upper_row'), page: seq.main_caps_tighten?.page }, flywheel: { part: 'flywheel_bolts' } };
  const rowsOk = r => Array.isArray(r) && r.length && r.every(x => Array.isArray(x) && x.length === r[0].length) ? r : null;
  const steps = STEPS.map((s, i) => { const g = G[s.id] || {}, mv = s.parts.find(p => p.order), fb = fallback[s.id] || {}, partIds = [...new Set(s.parts.map(p => p.id))];
    const named = arr(g.torques).map(n => typeof n === 'string' ? torqueByName.get(n) || { fastener: n, name: cap(n.replace(/_/g, ' ')), missing: true } : { name: cap(String(n.fastener || '').replace(/_/g, ' ')), ...n }); const matched = named.length ? [] : torques.filter(t => t.id && s.parts.some(p => p.id === t.id && !p.stay));
    const side = (d, alt) => d ? { text: arr(typeof d === 'string' ? d : d.text), page: d.page, leaf: d.leaf, confidence: d.confidence, sources: arr(d.sources), checked_twice: d.checked_twice, check_note: d.check_note, check: d.check } : alt;
    return { ...s, i, guide: g, partIds, torques: named.length ? named : matched, part: fb.part || mv?.id, off: side(g.disassemble, { text: [s.note], page: s.page, confidence: null, sources: [], draft: true }), on: side(g.assemble, { text: [], page: null, sources: [], none: true }),
      loosen: { ...g.loosen, rows: rowsOk(g.loosen?.rows) || mv?.order || null, page: g.loosen?.page || (mv ? s.page : null) }, tighten: { ...g.tighten, rows: rowsOk(g.tighten?.rows) || fb.tighten || null, page: g.tighten?.page || fb.page },
      gotchas: arr(g.gotchas), checks: arr(g.checks), tools: arr(g.tools).map(t => typeof t === 'string' ? { name: t } : t), missing: arr(g.missing), tutorials: arr(g.tutorials) }; });
  const orders = Object.fromEntries(steps.filter(s => s.part).map(s => [s.id, { part: s.part, loosen: s.loosen.rows, tighten: s.tighten.rows, circle: (s.tighten.pattern || s.loosen.pattern) === 'circle' }]));
  const removedIn = new Map(); STEPS.forEach((s, i) => s.parts.forEach(p => removedIn.set(p.id, i)));
  return { P, engineHw, hwFor, hardwareFor, lostHw, byId, torques, torquesFor, steps, orders, removedIn, pageUrl, spec: id => P.specs.find(s => s.id === id), redline: Number(P.specs.find(s => s.id === 'rev_limit')?.value) || 7000, quantity: Object.fromEntries(P.parts.map(p => [p.id, p.quantity])) };
}
export const units3 = t => { const f = (v, k, d) => (v * k).toFixed(d), one = t.max == null || t.min === t.max, r = (k, d) => one ? f(t.min, k, d) : `${f(t.min, k, d)} to ${f(t.max, k, d)}`; return { nm: one ? `${t.min}` : `${t.min} to ${t.max}`, kgm: r(1 / 9.80665, (t.max ?? t.min) < 5 ? 2 : 1), ftlb: r(.737562, (t.max ?? t.min) < 15 ? 1 : 0) }; };
export const isPresent = v => v !== null && v !== undefined && v !== '' && !/^not found$/i.test(String(v));
export const isFactory = src => /mazda-mx-5-miata-workshop-manual/.test(src?.url || '') || /^factory/.test(src?.type || '') || (!src?.url && /^[A-Z]{1,2}-\d+/.test(src?.page || ''));
// who is speaking: only Mazda's own manual counts as factory; trade manuals, shops and archives are not owners
export const sourceKind = src => isFactory(src) ? 'Factory' : src?.type === 'forum' || /forum|bbs\.|groups\.google|lemons/.test(src?.url || '') ? 'Owners' : src?.type === 'book' ? 'Book' : 'Other source';
// Marks for the step list. Only a warning printed in the factory manual counts as a warning there; disputes are a different thing.
export const stepFlags = (s, dir) => { const here = s.gotchas.filter(g => !g.when || g.when === 'both' || g.when === dir); return { warn: here.some(g => g.kind === 'caution' && arr(g.sources).some(isFactory)), contested: [...here, dir === 'on' ? s.on : s.off, ...s.torques].some(x => x?.confidence === 'CONTESTED') }; };
