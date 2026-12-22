// Merges research/*.json into parts.json, the single source of truth for the page.
// Nothing is invented here: every value is copied from a research file, or from research/overrides.json (reasoned manual edits).
import fs from 'node:fs'; import { mergeGuide } from './merge-guide.mjs'; import { terms } from './terms.mjs';
const R = f => JSON.parse(fs.readFileSync(new URL(`../research/${f}`, import.meta.url), 'utf8'));
const has = f => fs.existsSync(new URL(`../research/${f}`, import.meta.url));
const ids = R('part_ids.json'), pn = R('part_numbers.json'), mat = R('materials_failures.json'), spec = R('specs.json');
const geo = has('geometry.json') ? R('geometry.json') : { parts: [], extra_parts: [], cad: [], photos: [], axes: null };
// real sizes of the bolts, nuts, studs and washers that hold each part, for the part cards and the torque table
const hw = has('fasteners.json') ? R('fasteners.json') : { engine: [], other_hardware: [] }, hardware = id => [...hw.engine, ...(hw.other_hardware || [])].filter(e => e.part_id === id).map(({ part_id, ...e }) => e);
const chkTorque = new Set((has('checks/guide_factcheck_manual.json') ? R('checks/guide_factcheck_manual.json').torques : []).filter(t => t.verdict === 'confirmed').map(t => t.fastener));
const ov = has('overrides.json') ? R('overrides.json') : { exclude: {}, parts: {} };
// second round: one file per group of parts, each with the same sections as overrides.json; what they say goes over it
for (const f of fs.readdirSync(new URL('../research/', import.meta.url)).filter(f => /^fixes_\w+\.json$/.test(f)).sort()) for (const [k, set] of Object.entries(R(f))) if (k !== '_comment') { const into = ov[k] ||= {}; for (const [id, v] of Object.entries(set)) into[id] = Array.isArray(v) ? [...(into[id] || []), ...v] : v && typeof v === 'object' ? { ...(into[id] || {}), ...v } : v; }
const by = a => Object.fromEntries((a || []).map(p => [p.id, p]));
const P = by([...pn.parts, ...(pn.extra_parts || [])]);
const M = by([...mat.parts, ...(mat.extra_parts || [])]);
const G = by([...(geo.parts || []), ...(geo.extra_parts || [])]);
const pick = (T, id) => T[id] || (ov.alias?.[id] || []).map(a => T[a]).find(Boolean) || {};
const RANK = ['VERIFIED', 'SINGLE SOURCE', 'INFERRED', 'INVENTED'];
const norm = c => { const u = String(c || '').toUpperCase().replace(/_/g, ' ').trim(); return RANK.includes(u) ? u : 'NOT FOUND'; };
const NM = R('names.json'), ALSO = R('synonyms.json'), title = id => { if (NM.parts[id]) return NM.parts[id]; const s = id.replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };
// other words people use for a part. also = shown on its card; search_words = only for finding it, because they are not strictly right
const also = id => { const hide = NM.search_only[id] || [], all = (ALSO[id] || []).filter(w => w.toLowerCase() !== title(id).toLowerCase()); return { also: all.filter(w => !hide.includes(w)), search_words: hide }; };
const src = (role, list) => (list || []).filter(s => s && s.url).map(s => ({
  for: role, url: s.url, page: s.page || s.locator || null, leaf: s.leaf ?? null, image: s.image || null, says: s.says || '', checked: s.checked || null, ...(s.accessed_via ? { accessed_via: s.accessed_via } : {}),
  ...(s.applicability ? { applicability: s.applicability } : {}) }));

const order = [];
for (const [group, list] of Object.entries(ids)) for (const id of list) order.push([id, group]);
for (const p of pn.extra_parts || []) if (!order.some(o => o[0] === p.id)) order.push([p.id, ov.groups[p.id]]);
for (const id of ov.add) order.push([id, ov.groups[id]]);
// The scan's section E pages sit at leaf = page + 129; one research file had them one too high.
const fixLeaf = o => { if (Array.isArray(o)) o.forEach(fixLeaf); else if (o && typeof o === 'object') { const m = /^E-(\d+)$/.exec(o.page || ''); if (m && o.leaf) o.leaf = +m[1] + 129; Object.values(o).forEach(fixLeaf); } };
[spec, mat, geo].forEach(fixLeaf);
for (const [id, patch] of Object.entries(ov.specs)) { let s = spec.specs.find(x => x.id === id); if (!s) spec.specs.push(s = { id }); Object.assign(s, patch, { decided_in: 'research/overrides.json' }); }
spec.interference.contrary = ov.interference_contrary;
if (ov.interference_new) { spec.interference.supporting.push(...ov.interference_new.sources.map(s => ({ page: null, leaf: null, ...s }))); spec.interference.later_findings = ov.interference_new.notes; }
// A shape whose every size is filler is INVENTED, whatever the research file called it.
const geomRating = g => { const r = norm(g.geom_confidence); if (r !== 'INFERRED' && !(r === 'INVENTED' && Object.values(ov.dims?.[g.id] || {}).some(d => d.unit === 'mm' && ['VERIFIED', 'SINGLE SOURCE'].includes(d.confidence)))) return r;
  const sizes = Object.entries(g.dimensions || {}).filter(([k, d]) => d && d.unit === 'mm' && d.value != null && !/clearance|gap|play|lift(?!er)|deflection|runout|travel|torque/i.test(k)).map(([, d]) => d); return sizes.some(d => norm(d.confidence) !== 'INVENTED' && norm(d.confidence) !== 'NOT FOUND') ? r : 'INVENTED'; };

// What the best size on a part rests on, so that INVENTED can be read honestly.
const sizeBasis = g => { const D = Object.values(g.dimensions || {}).filter(Boolean); if (!g.dimensions) return 'filler'; if (geomRating(g) !== 'INVENTED') return 'measured or factory';
  return D.some(d => /by eye/.test(d.method || '')) ? 'by eye from a figure or photo' : 'filler'; };
// Dimensions changed after Phase 1, each with its reason.
for (const [id, set] of Object.entries(ov.dims || {})) { if (!order.some(o => o[0] === id)) throw new Error('dims override for unknown part ' + id); let g = pick(G, id); if (!g.id) g = G[id] = { id, geom_confidence: 'INFERRED' }; g.dimensions ||= {}; Object.assign(g.dimensions, set); for (const k of ov.dims_drop?.[id] || []) delete g.dimensions[k]; }
for (const [id, set] of Object.entries(ov.geometry_set || {})) { if (!order.some(o => o[0] === id)) throw new Error('geometry text for unknown part ' + id); let g = pick(G, id); if (!g.id) g = G[id] = { id, geom_confidence: 'INFERRED' }; Object.assign(g, set); } // place and shape as corrected in the geometry review
// a bolt, nut or stud that is a part of its own: filler sizes give way to the researched fastener record
for (const [id] of order) if (/(bolts?|nuts?|studs?)$/.test(id)) { const h = hardware(id), g = pick(G, id), one = k => new Set(h.map(e => e[k])).size === 1 && h[0][k] != null; if (!h.length || !g?.dimensions) continue;
  const put = (key, value, e) => { const o = g.dimensions[key]; if (!o || norm(o.confidence) !== 'INVENTED') return; g.dimensions[key] = { value, unit: 'mm', confidence: e.confidence, method: e.reasoning || e.what, error: null }; g.from_hardware = true; };
  const row = one('size') && one('kind') && hw.standards.find(r => r.use_for_engine && r.size === h[0].size && r.kind === h[0].kind); if (one('size')) put('thread', h[0].pitch ? `${h[0].size} x ${h[0].pitch}` : h[0].size, h[0]); if (one('length')) put('length', h[0].length, h[0]); for (const k of ['head_across_flats', 'across_flats']) if (h[0].s != null || row) put(k, h[0].s ?? row.s, h[0].s != null ? h[0] : { confidence: 'INFERRED', reasoning: `Standard head for ${h[0].size}: ${row.standard || 'JIS'}` }); }
for (const [id, { replace: [from, to] }] of Object.entries(ov.geometry_text || {})) { const g = pick(G, id); if (!g.description?.includes(from)) throw new Error('text override no longer matches: ' + id); g.description = g.description.replace(from, to); }
const parts = [], excluded = [];
for (const [id, group] of order) {
  const { pn_confidence, pn_source, ...o } = ov.parts[id] || {}, m = { ...pick(M, id), ...(({ sources, ...x }) => x)(ov.materials?.[id] || {}) }, g = pick(G, id); if (ov.materials?.[id]) m.sources = [...(m.sources || []), ...ov.materials[id].sources];
  const p = P[id] || (pn_source ? { pn_confidence, sources: [pn_source] } : {});
  if (ov.exclude[id]) { excluded.push({ id, reason: ov.exclude[id] }); continue; }
  const rec = {
    id, name: title(id), ...also(id), group,
    oem_name: p.oem_name || null,
    oem_number: p.oem_number || 'not found',
    earlier_or_additional_numbers: p.additional_numbers || p.earlier_numbers || [],
    supersessions: p.supersessions || [],
    quantity: p.quantity ?? 'not found', quantity_basis: p.quantity_basis || null,
    applicability: p.applicability || null,
    hardware: hardware(id),
    material: m.material || 'not found', material_confidence: norm(m.material_confidence), material_reasoning: m.material_reasoning || null,
    function: m.function || 'not found',
    failures: m.failures || [],
    confidence: { part_number: norm(p.pn_confidence), geometry: geomRating(g) === 'NOT FOUND' ? 'INVENTED' : geomRating(g) }, // the page models every part, so 'nothing found' means filler
    part_number_notes: p.notes || null,
    geometry: { dimensions: g.dimensions || {}, position: g.position || null, description: g.description || null, finish: g.finish || null, reasoning: g.reasoning || (g.dimensions ? 'Form taken from the cited figure or photo; no measured size.' : ov.filler_note),
      size_basis: sizeBasis(g) },
    sources: [...src('part_number', p.sources), ...src('material/function', m.sources), ...(m.failures || []).flatMap(f => src('failure: ' + f.title, f.sources)), ...src('geometry', [...(g.sources || []), ...(ov.dims_sources?.[id] || [])])],
    ...o,
  };
  parts.push(rec);
}
// parts found missing during the geometry review: complete records, researched after the main list
for (const f of ['extra_parts.json', 'extra_parts_front.json']) if (has(f)) for (const p of R(f).parts) { if (parts.some(q => q.id === p.id)) throw new Error('extra part already listed: ' + p.id); if (NM.parts[p.id]) p.name = NM.parts[p.id]; parts.push({ ...p, ...also(p.id) }); }
const tally = k => Object.fromEntries([...RANK, 'NOT FOUND'].map(r => [r, parts.filter(p => p.confidence[k] === r).length]));
const dimTally = () => { const c = {}; for (const p of parts) for (const d of Object.values(p.geometry.dimensions)) { const k = norm(d?.confidence); c[k] = (c[k] || 0) + 1; } return c; };
const out = {
  meta: {
    engine: 'Mazda B6ZE(RS), B6 DOHC 16V, 1597 cc', variant: 'US-market 1990 model-year Mazda MX-5 Miata, 5-speed manual, short-nose crankshaft',
    vin: 'JM1NA351*L0 100001 onward', factory_manual: '1990 Mazda MX-5 Workshop Manual, form 1193-10-89C',
    factory_parts_catalogue: 'Mazda Parts Catalog MX-5 Miata U.S.A. (\'90), AU-NA01-07, Feb 1992',
    confidence_scale: { VERIFIED: 'A factory document, or two independent sources', 'SINGLE SOURCE': 'One source', INFERRED: 'Estimated from photos, drawings or neighbouring parts, with reasoning', INVENTED: 'Plausible filler' },
    counts: { parts: parts.length, part_number: tally('part_number'), geometry: tally('geometry'), dimensions: dimTally(), invented_geometry_basis: parts.filter(p => p.confidence.geometry === 'INVENTED').reduce((c, p) => (c[p.geometry.size_basis] = (c[p.geometry.size_basis] || 0) + 1, c), {}) },
  },
  axes: geo.axes, specs: spec.specs, torques: [...spec.torques, ...(ov.torques_add || [])].map(t => ({ ...t, ...(NM.torques[t.fastener] ? { label: NM.torques[t.fastener] } : {}), ...(ov.torques_fix?.[t.fastener] || {}), checked_twice: chkTorque.has(t.fastener) })), tightening_sequences: spec.tightening_sequences, standard_bolt_table: spec.standard_bolt_table,
  disassembly_sequence: spec.disassembly_sequence, oil_flow: spec.oil_flow, coolant_flow: spec.coolant_flow, air_exhaust_flow: spec.air_exhaust_flow,
  interference: spec.interference, fasteners: spec.fasteners, fastener_catalogue: has('fasteners.json') ? R('fasteners.json') : null, cad: geo.cad, reference_photos: geo.photos, guide: mergeGuide([...spec.torques, ...(ov.torques_add || [])].map(t => t.fastener), 'https://archive.org/details/1990-mazda-mx-5-miata-workshop-manual_202411'), model: ov.model, excluded, out_of_scope: ov.out_of_scope, parts,
};
fs.writeFileSync(new URL('../parts.json', import.meta.url), JSON.stringify(terms(out), null, 1) + '\n');
console.log(JSON.stringify(out.meta.counts, null, 1), 'excluded:', excluded.map(e => e.id).join(', '));
