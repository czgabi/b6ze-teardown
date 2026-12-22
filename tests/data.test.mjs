// Phase 1 checks on parts.json: completeness, evidence rules, and arithmetic that the factory numbers must satisfy.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../parts.json', import.meta.url), 'utf8'));
const S = Object.fromEntries(d.specs.map(s => [s.id, s]));
const C = ['VERIFIED', 'SINGLE SOURCE', 'INFERRED', 'INVENTED', 'NOT FOUND'];
test('every researched id is either a part or excluded with a reason', () => {
  const ids = Object.values(JSON.parse(fs.readFileSync(new URL('../research/part_ids.json', import.meta.url), 'utf8'))).flat();
  const got = new Set([...d.parts.map(p => p.id), ...d.excluded.map(e => e.id)]);
  assert.deepEqual(ids.filter(i => !got.has(i)), []); assert.ok(d.excluded.every(e => e.reason));
  assert.equal(new Set(d.parts.map(p => p.id)).size, d.parts.length, 'duplicate ids');
});
test('ratings use the agreed scale, and both kinds are present', () => {
  for (const p of d.parts) for (const k of ['part_number', 'geometry']) assert.ok(C.includes(p.confidence[k]), `${p.id}.${k}`);
});
test('a rated part number exists and has a source; a missing one is "not found"', () => {
  for (const p of d.parts) {
    if (p.confidence.part_number === 'NOT FOUND') { assert.equal(p.oem_number, 'not found', p.id); continue; }
    assert.match(p.oem_number, /^[0-9A-Z]{4}-[0-9A-Z]{2}-[0-9A-Z]{3,5}$|^9\d{4}-\d{4,5}[A-Z]?$/, `${p.id} ${p.oem_number}`);
    assert.ok(p.sources.some(s => s.for === 'part_number'), p.id);
  }
});
test('INFERRED and INVENTED geometry explains itself', () => {
  for (const p of d.parts) if (['INFERRED', 'INVENTED'].includes(p.confidence.geometry)) assert.ok(p.geometry.reasoning, p.id);
});
test('every source has an http(s) URL and a check date', () => {
  for (const p of d.parts) for (const s of p.sources) { assert.match(s.url, /^https?:\/\/\S+$/); assert.ok(s.checked, `${p.id} ${s.url}`); }
});
test('displacement follows from bore and stroke', () => {
  const cc = Math.PI / 4 * S.bore_nominal.value ** 2 * S.stroke.value * 4 / 1000;
  assert.ok(Math.abs(cc - S.displacement.value) < 1.5, `${cc}`);
});
test('valve event durations follow from the factory opening and closing angles', () => {
  assert.equal(S.intake_valve_opens.value + 180 + S.intake_valve_closes.value, 236);
  assert.equal(S.exhaust_valve_opens.value + 180 + S.exhaust_valve_closes.value, 248);
});
test('deck height equals throw + rod + compression height; cam pulleys have twice the crank teeth', () => {
  const h = S.stroke.value / 2 + S.rod_length.value + S.piston_compression_height.value;
  assert.ok(Math.abs(h - S.crank_centre_to_deck.value) < 0.2, `${h}`);
  assert.equal(S.cam_pulley_teeth.value, 2 * S.crank_pulley_teeth.value);
});
test('every part belongs to a group and every manual citation uses a consistent page-to-leaf offset', () => {
  assert.deepEqual(d.parts.filter(p => !p.group).map(p => p.id), []);
  const off = {}; const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { const m = /^([A-Z]{1,2})-(\d+)$/.exec(o.page || ''); if (m && /workshop-manual/.test(o.url || '') && Number.isInteger(+o.leaf) && o.leaf) (off[m[1]] ||= {})[+o.leaf - +m[2]] = `${o.page} leaf ${o.leaf}`; Object.values(o).forEach(walk); } }; walk(d);
  for (const [sec, v] of Object.entries(off)) assert.equal(Object.keys(v).length, 1, `${sec}: ${JSON.stringify(v)}`);
});
