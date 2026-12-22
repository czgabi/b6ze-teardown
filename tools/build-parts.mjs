// Merges research/*.json into parts.json, the single source of truth for the page.
// Nothing is invented here: every value is copied from a research file, or from research/overrides.json (reasoned manual edits).
import fs from 'node:fs';
const R = f => JSON.parse(fs.readFileSync(new URL(`../research/${f}`, import.meta.url), 'utf8'));
const has = f => fs.existsSync(new URL(`../research/${f}`, import.meta.url));
const ids = R('part_ids.json'), pn = R('part_numbers.json'), mat = R('materials_failures.json'), spec = R('specs.json');
const geo = has('geometry.json') ? R('geometry.json') : { parts: [], extra_parts: [], cad: [], photos: [], axes: null };
const ov = has('overrides.json') ? R('overrides.json') : { exclude: {}, parts: {} };
const by = a => Object.fromEntries((a || []).map(p => [p.id, p]));
const P = by([...pn.parts, ...(pn.extra_parts || [])]);
const M = by([...mat.parts, ...(mat.extra_parts || [])]);
const G = by([...(geo.parts || []), ...(geo.extra_parts || [])]);
const RANK = ['VERIFIED', 'SINGLE SOURCE', 'INFERRED', 'INVENTED'];
const norm = c => { const u = String(c || '').toUpperCase().replace(/_/g, ' ').trim(); return RANK.includes(u) ? u : 'NOT FOUND'; };
const title = id => { const s = id.replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };
const src = (role, list) => (list || []).filter(s => s && s.url).map(s => ({
  for: role, url: s.url, page: s.page || s.locator || null, leaf: s.leaf ?? null, image: s.image || null, says: s.says || '', checked: s.checked || null, ...(s.accessed_via ? { accessed_via: s.accessed_via } : {}),
  ...(s.applicability ? { applicability: s.applicability } : {}) }));

const order = [];
for (const [group, list] of Object.entries(ids)) for (const id of list) order.push([id, group]);
for (const p of pn.extra_parts || []) if (!order.some(o => o[0] === p.id)) order.push([p.id, p.group || ov.parts[p.id]?.group || 'extra']);

const parts = [], excluded = [];
for (const [id, group] of order) {
  const p = P[id] || {}, m = M[id] || {}, g = G[id] || {}, o = ov.parts[id] || {};
  if (ov.exclude[id]) { excluded.push({ id, reason: ov.exclude[id] }); continue; }
  const rec = {
    id, name: title(id), group,
    oem_name: p.oem_name || null,
    oem_number: p.oem_number || 'not found',
    earlier_or_additional_numbers: p.additional_numbers || p.earlier_numbers || [],
    supersessions: p.supersessions || [],
    quantity: p.quantity ?? 'not found', quantity_basis: p.quantity_basis || null,
    applicability: p.applicability || null,
    material: m.material || 'not found', material_confidence: norm(m.material_confidence), material_reasoning: m.material_reasoning || null,
    function: m.function || 'not found',
    failures: m.failures || [],
    confidence: { part_number: norm(p.pn_confidence), geometry: norm(g.geom_confidence) },
    part_number_notes: p.notes || null,
    geometry: { dimensions: g.dimensions || {}, position: g.position || null, description: g.description || null, finish: g.finish || null, reasoning: g.reasoning || null },
    sources: [...src('part_number', p.sources), ...src('material/function', m.sources), ...(m.failures || []).flatMap(f => src('failure: ' + f.title, f.sources)), ...src('geometry', g.sources)],
    ...o,
  };
  parts.push(rec);
}
const tally = k => Object.fromEntries([...RANK, 'NOT FOUND'].map(r => [r, parts.filter(p => p.confidence[k] === r).length]));
const out = {
  meta: {
    engine: 'Mazda B6ZE(RS), B6 DOHC 16V, 1597 cc', variant: 'US-market 1990 model-year Mazda MX-5 Miata, 5-speed manual, short-nose crankshaft',
    vin: 'JM1NA351*L0 100001 onward', factory_manual: '1990 Mazda MX-5 Workshop Manual, form 1193-10-89C',
    factory_parts_catalogue: 'Mazda Parts Catalog MX-5 Miata U.S.A. (\'90), AU-NA01-07, Feb 1992',
    confidence_scale: { VERIFIED: 'A factory document, or two independent sources', 'SINGLE SOURCE': 'One source', INFERRED: 'Estimated from photos, drawings or neighbouring parts, with reasoning', INVENTED: 'Plausible filler' },
    counts: { parts: parts.length, part_number: tally('part_number'), geometry: tally('geometry') },
  },
  axes: geo.axes, specs: spec.specs, torques: spec.torques, tightening_sequences: spec.tightening_sequences, standard_bolt_table: spec.standard_bolt_table,
  disassembly_sequence: spec.disassembly_sequence, oil_flow: spec.oil_flow, coolant_flow: spec.coolant_flow, air_exhaust_flow: spec.air_exhaust_flow,
  interference: spec.interference, fasteners: spec.fasteners, cad: geo.cad, reference_photos: geo.photos, excluded, parts,
};
fs.writeFileSync(new URL('../parts.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out.meta.counts, null, 1), 'excluded:', excluded.map(e => e.id).join(', '));
