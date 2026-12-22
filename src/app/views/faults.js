// Faults: start from the symptom. The groups below are data: which failure of parts.json belongs under which symptom, and the words in that
// failure's own "symptoms" text that put it there. tests/view-faults.test.mjs checks every quote and that no failure is lost or listed twice.
import { el, fill, btn, icon } from '../dom.js'; import { chip, twice, unchecked } from '../panel.js'; import { STEPS } from '../../teardown.mjs'; import { isFactory, isPresent, sourceKind } from '../facts.js';

// causes: [part, start of the failure's title, words from its symptoms]; clues: [step, start of a guide note]; checks: [step, start of a measurement]
export const SYMPTOMS = [
  { id: 'oil_pressure', group: 'Oil', name: 'Low, unstable or lost oil pressure', also: 'gauge reads zero',
    causes: [['oil_pump_assembly', 'Gears shatter', 'Sudden loss of oil pressure'], ['oil_pump_relief_valve', 'Relief valve sticks', 'Low or unstable oil pressure'], ['oil_pickup_strainer', 'Clogged strainer', 'Low oil pressure']],
    clues: [['oil_filter', 'The oil gauge can read zero'], ['oil_pump_strip', 'Clean the relief valve before'], ['pickup', 'Do not leave out the small gasket'], ['rods', 'Weak hot oil pressure or a knock?']], checks: [['oil_filter', 'Oil pressure at 1000'], ['oil_filter', 'Oil pressure at 3000'], ['oil_pump_strip', 'Relief spring free length']] },
  { id: 'oil_back', group: 'Oil', name: 'Oil at the back of the engine or the bellhousing', also: 'gearbox drip rear leak underneath',
    causes: [['cam_angle_sensor_oring', 'O-ring leak', 'Oil down the back of the engine and bellhousing'], ['cam_cover_gasket', 'Cam cover gasket leak', 'oil down the back of the head'], ['rear_main_seal', 'Rear main seal leak', 'Oil at the bellhousing'], ['cam_cover_gasket', "'Rear half-moon plug'", 'Blamed for oil at the back of the head']],
    clues: [['rear_seal', 'Make sure it is this seal'], ['cas', 'Still leaking after a new O-ring?'], ['flywheel', 'Look at the gearbox input seal'], ['sump', 'Oil at the front or rear of the pan'], ['head_off', 'Oil on the block just below the head']] },
  { id: 'oil_front', group: 'Oil', name: 'Oil in the belt covers, on the belt or behind the crank pulley', also: 'front leak',
    causes: [['cam_seals', 'Cam seal leak', 'Oil inside the belt covers, oily belt'], ['front_main_seal', 'Front seal leak', 'Oil behind the crank pulley and in the lower belt cover']],
    clues: [['timing_belt', 'Replace the belt if there is any oil'], ['oil_pump', 'Press the new front seal in evenly'], ['sump', 'Oil at the front or rear of the pan']] },
  { id: 'oil_wells', group: 'Oil', name: 'Oil in the plug wells or on the leads', also: 'spark plug hole',
    causes: [['cam_cover_gasket', 'Cam cover gasket leak', 'Oil in the plug wells, oily leads']], clues: [['plugs', 'Oil down the plug wells']] },
  { id: 'clutch', group: 'Oil', name: 'Clutch slips', causes: [['rear_main_seal', 'Rear main seal leak', 'clutch slip']], clues: [['flywheel', 'Look at the gearbox input seal'], ['rear_seal', 'Make sure it is this seal']] },
  { id: 'heater_hose', group: 'Coolant', name: 'Heater hose at the back has gone soft', also: 'swollen', causes: [['cam_angle_sensor_oring', 'O-ring leak', 'can soften the heater hose']], clues: [['cas', 'Oil from this sensor runs onto the heater hoses']] },
  { id: 'coolant_front', group: 'Coolant', name: 'Coolant dripping at the front of the engine', also: 'water leak pump puddle antifreeze',
    causes: [['water_inlet_pipe', 'Inlet joint leak', 'Drip near the crank pulley'], ['thermostat_housing', 'Neck O-ring leak', 'Coolant at the front of the head'], ['water_pump', 'Water pump seal or bearing failure', 'drip behind the crank pulley']],
    clues: [['water_side', 'Rubber thermostat bypass hose leaking?'], ['seal_plate', "The housing's thin steel pipes rust"], ['water_pump', 'A dried green trail'], ['water_pump', 'Look for cracks']] },
  { id: 'coolant_loss', group: 'Coolant', name: 'Coolant level drops slowly, dried crystals under the pump', also: 'water loss', causes: [['water_pump', 'Water pump seal or bearing failure', 'Slow coolant loss, dried crystals below the pump']], clues: [['water_pump', 'A dried green trail']] },
  { id: 'charge', group: 'Coolant', name: 'Charge light on and temperature rising', also: 'overheating battery light alternator belt', causes: [['alternator_belt', 'Belt thrown', 'Charge light and rising temperature']], checks: [['alternator', 'Belt deflection at 98 N, new'], ['alternator', 'Belt deflection at 98 N, used']] },
  { id: 'tick', group: 'Noise', name: 'Ticking or knocking, mostly on a cold start', also: 'tapping lifter hla tappet',
    causes: [['hydraulic_lifters', 'HLA tick', 'Ticking on start-up or after standing'], ['pistons', 'Cold-start noise', 'Knock or tick on a cold start'], ['oil_pickup_strainer', 'Clogged strainer', 'longer lifter noise']],
    clues: [['lifters', 'Ticking after a long lay-up'], ['lifters', 'Press the plunger by hand. If it moves'], ['rods', 'Weak hot oil pressure or a knock?']], checks: [['oil_filter', 'Oil pressure at 1000'], ['oil_filter', 'Oil pressure at 3000']] },
  { id: 'whine', group: 'Noise', name: 'Whine, rumble or rattle from the belt end', also: 'growl bearing squeal',
    causes: [['tensioner_pulley', 'Tensioner bearing wear', 'Whine or rumble; loose belt'], ['idler_pulley', 'Idler bearing wear', 'Whine or rumble'], ['water_pump', 'Water pump seal or bearing failure', 'rattle']],
    clues: [['alternator', 'A growl from the belt area'], ['tensioner', 'Turn each pulley by hand']] },
  { id: 'buzz', group: 'Noise', name: 'Buzz or tinny rattle at certain revs', causes: [['exhaust_manifold_heat_shield', 'Shield cracks', 'Buzz or tinny rattle at certain rpm']] },
  { id: 'power', group: 'Running', name: 'Loses power, worst at low revs', also: 'weak slow sluggish rough running',
    causes: [['crank_timing_pulley', 'Short-nose crank keyway wear', 'Slow loss of power'], ['timing_belt', 'Timing belt ageing', 'a slipped belt gives low power and rough running']],
    clues: [['crank_pulley', 'Losing power and a drooping idle'], ['timing_belt', 'One tooth out still runs']], checks: [['plugs', 'Compression at 300']] },
  { id: 'misfire', group: 'Running', name: 'Misfires', also: 'stumble cylinder pair coil leads spark',
    causes: [['coil_pack', 'Coil or igniter fault', 'Misfire under load or when hot; loss of a cylinder pair'], ['plug_wires', 'Ageing leads', 'Misfire under load, tracking marks'], ['cam_cover_gasket', 'Cam cover gasket leak', 'misfire']],
    clues: [['ignition', 'The coil fires cylinders 1 and 4'], ['ignition', 'A rev counter that jumps'], ['ignition', 'Sparks jumping'], ['plugs', 'Look at the plug insulator']], checks: [['ignition', 'Coil primary'], ['ignition', 'Coil secondary'], ['ignition', 'Coil insulation'], ['ignition', 'Lead resistance'], ['plugs', 'Spark plug gap']] },
  { id: 'cutout', group: 'Running', name: 'Cuts out, or will not start', also: 'stops dies fault code 2 no spark',
    causes: [['cam_angle_sensor', 'Sensor fault', 'Cut-out or no start, code 2'], ['coil_pack', 'Coil or igniter fault', 'possible cut-out'], ['timing_belt', 'Timing belt ageing', 'Engine stops at once and will not restart'], ['timing_belt', 'What a snapped belt does', 'Engine dies']],
    clues: [['timing_belt', 'Owners report that a snapped belt'], ['ignition', 'A rev counter that jumps']] },
  { id: 'idle_high', group: 'Running', name: 'Idles too fast', also: 'high idle', causes: [['throttle_body', 'High idle after cleaning', 'Idle too high']], clues: [['throttle_strip', 'After refitting the cable'], ['throttle_strip', 'The 1.6 has two idle devices']], checks: [['cas', 'Idle speed']] },
  { id: 'idle_low', group: 'Running', name: 'Idle dips, hunts or stalls', also: 'surging stalling fault code 34', causes: [['throttle_body', 'Dashpot sticks', 'Idle dips or stalls as the throttle closes'], ['idle_air_control_valve', 'Sticky ISC valve', 'Idle dips, hunts or stalls']], clues: [['throttle_strip', 'The 1.6 has two idle devices']], checks: [['cas', 'Idle speed'], ['throttle_strip', 'Idle valve resistance']] },
  { id: 'pulley', group: 'Belts and pulleys', name: 'Crank pulley wobbles, sits badly or its bolt comes loose', also: 'thrown belts damper metal dust timing mark moves',
    causes: [['crank_timing_pulley', 'Short-nose crank keyway wear', 'pulley wobble in some cars only; thrown belts; metal dust'], ['crank_accessory_pulley', 'Damper rubber separates', 'Outer ring wobbles or its timing mark moves'], ['crank_woodruff_key', 'Key fitted the wrong way round', 'Pulley does not seat fully, so the bolt later loosens']],
    clues: [['crank_pulley', 'A pulley that wobbles'], ['crank_pulley', 'Tight small bolts do not prove'], ['crank_sprocket', 'Feel the keyway edges']] },
  { id: 'smoke', group: 'Smoke and smell', name: 'Blue exhaust smoke', also: 'burns oil', causes: [], clues: [['guides', 'Blue smoke on the overrun'], ['piston_strip', 'See whether the oil rings move']], checks: [['plugs', 'Compression at 300']], parts: ['valve_stem_seals', 'piston_ring_oil'] },
  { id: 'fuel_smell', group: 'Smoke and smell', name: 'Fuel smell', also: 'petrol gasoline leak injector', causes: [], clues: [['fuel_strip', 'Release the fuel pressure first'], ['fuel_strip', 'Fit new injector seals'], ['fuel_strip', 'Mark the supply and return hoses']], parts: ['injector_seals_upper', 'injector_seals_lower'] },
];

const removed = new Map(); STEPS.forEach((s, i) => s.parts.forEach(p => removed.set(p.id, i))); const at = id => removed.get(id) ?? STEPS.length;
// One record per fault: the same fault written on several parts (the crank keyway) becomes one with several parts.
export function readFaults(P) {
  const all = new Map(); for (const p of P.parts) for (const f of p.failures || []) { const k = JSON.stringify([f.title, f.symptoms, f.cause, f.remedy]); if (all.has(k)) all.get(k).parts.push(p.id); else all.set(k, { key: all.size, f, parts: [p.id] }); }
  const faults = [...all.values()], find = (id, title) => { const r = faults.filter(x => x.parts.includes(id) && x.f.title.startsWith(title)); if (r.length !== 1) throw new Error(`${id}: ${r.length} failures start with "${title}"`); return r[0]; };
  for (const x of faults) x.parts.sort((a, b) => at(a) - at(b));
  const guide = P.guide?.steps || {}, note = ([s, t]) => { const g = (guide[s]?.gotchas || []).find(g => g.text.startsWith(t)); return g && { ...g, step: s }; }, check = ([s, t]) => { const c = (guide[s]?.checks || []).find(c => c.what.startsWith(t)); return c && { ...c, step: s }; };
  const symptoms = SYMPTOMS.map(s => { const causes = s.causes.map(([id, t, words]) => ({ x: find(id, t), words })).sort((a, b) => na(a.x) - na(b.x) || at(a.x.parts[0]) - at(b.x.parts[0]));
    return { ...s, causes, clues: (s.clues || []).map(note).filter(Boolean), checks: (s.checks || []).map(check).filter(Boolean), hay: [s.name, s.also, ...causes.flatMap(c => [c.x.f.title, c.x.f.symptoms, c.x.f.cause, ...c.x.parts.map(id => id.replace(/_/g, ' '))]), ...(s.parts || []).map(id => id.replace(/_/g, ' '))].join(' ').toLowerCase() }; });
  return { faults, symptoms };
}
// The source itself says that this one does not concern this engine: it goes last and is marked.
export const notHere = f => /^not applicable here/i.test(f.remedy || ''); const na = x => notHere(x.f) ? 1 : 0;
export const search = (symptoms, q) => { const w = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); return symptoms.filter(s => w.every(x => s.hay.includes(x))); };

// --- shared by the job page: a source as a link, and rating plus origin of a claim ---
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }, codeOf = s => [s.page, s.where, s.locator].map(x => String(x || '').match(/\b(?!MX-)[A-Z]{1,2}-\d+\b/)?.[0]).find(Boolean);
export const kit = facts => {
  const catalogue = s => /Parts Catalog/i.test(s.locator || '') && `Mazda parts catalogue${s.locator.match(/section [\d-]+/) ? ', ' + s.locator.match(/section [\d-]+/)[0] : ''}`, link = (url, t) => url ? el('a', { href: url, target: '_blank', rel: 'noopener' }, t) : t, page = p => link(facts.pageUrl(p), `Workshop manual ${p}`);
  const cite = (s, says) => { const f = isFactory(s), code = f && codeOf(s); return el('span', { class: 'cite' }, el('i', { class: f ? 'fac' : 'own' }, sourceKind(s)), ' ', code ? link(facts.pageUrl(code) || s.url, `Workshop manual ${code}`) : link(s.url, s.title || catalogue(s) || host(s.url) || s.where || 'no link'), !f && s.where && /\d/.test(s.where) && s.where.length < 24 && ` (${s.where})`, says && s.says && el('span', { class: 'says' }, ' ' + s.says)); };
  const again = o => o.check || o.checked_twice !== undefined ? (o.check === 'unconfirmed' || o.checked_twice === false ? unchecked() : twice(o)) : null;
  const proof = (o, ...more) => { const src = o.sources || []; return el('div', { class: 'proof' }, chip(o.confidence || (o.page ? 'SINGLE SOURCE' : 'GENERAL KNOWLEDGE')), o.applies && o.applies !== '1.6' && el('b', { class: 'fine' }, 'Applies to: ' + o.applies), again(o), o.page && !src.length ? el('span', { class: 'cite' }, el('i', { class: 'fac' }, 'Factory'), ' ', page(o.page)) : null, src.map(s => cite(s)), more); };
  const sides = o => o.positions?.length ? el('div', { class: 'sides' }, el('b', {}, 'What each side says'), o.positions.map(p => el('div', {}, el('p', {}, p.claim || p.says || p.text), (p.sources || []).map(s => cite(s))))) : null;
  const value = (v, u) => { if (!isPresent(v)) return '-'; const m = String(v).match(/^(.*\S)\s+(min|max)$/); return (m ? `${m[1]} ${u || ''} ${m[2]}` : `${v} ${u || ''}`).replace(/  +/g, ' ').trim(); };
  const measures = list => el('table', { class: 'dims' }, el('thead', {}, el('tr', {}, el('th', {}, 'Measure'), el('th', {}, 'Standard'), el('th', {}, 'Limit'))), el('tbody', {}, list.map(k => el('tr', {}, el('td', {}, k.what, el('small', {}, k.page && page(k.page), ' ', chip(k.confidence || 'SINGLE SOURCE', true, 'Rating'), k.checked_twice === false ? ' Not re-checked' : '')), el('td', {}, value(k.standard, k.unit)), el('td', {}, value(k.limit, k.unit))))));
  return { cite, page, proof, sides, measures, value };
};

export const view = {
  id: 'faults', name: 'Find a fault', tip: 'Start from what you see, hear or smell',
  engine: 'beside', args: r => ({ symptom: r }),
  make({ host, app, facts }) {
    const { faults, symptoms } = readFaults(facts.P), { cite, proof, sides, measures } = kit(facts), nameOf = id => facts.byId.get(id)?.name || id, step = id => facts.steps.findIndex(s => s.id === id);
    let now = null, hits = symptoms; const rows = new Map(), marks = [];
    const input = el('input', { type: 'search', placeholder: 'Search symptoms, parts, causes', 'aria-label': 'Search symptoms, parts and causes', autocomplete: 'off', spellcheck: 'false' }), count = el('p', { class: 'fine', 'aria-live': 'polite' }), list = el('div', { class: 'list' }), out = el('div', { class: 'out', tabindex: '-1' });
    for (const g of [...new Set(symptoms.map(s => s.group))]) { const box = el('section', {}, el('h3', {}, g)); for (const s of symptoms.filter(s => s.group === g)) { const b = btn([el('span', {}, s.name), el('small', {}, s.causes.length ? `${s.causes.length} known ${s.causes.length === 1 ? 'cause' : 'causes'}` : 'pointers only')], () => pick(s, true), { class: 'sym' }); rows.set(s, { b, box }); box.append(b); } list.append(box); }
    const filter = () => { hits = search(symptoms, input.value); for (const [s, { b }] of rows) b.hidden = !hits.includes(s); for (const box of new Set([...rows.values()].map(r => r.box))) box.hidden = ![...box.querySelectorAll('.sym')].some(b => !b.hidden); count.textContent = input.value.trim() ? (hits.length ? `${hits.length} of ${symptoms.length} symptoms` : 'Nothing found. Try one plain word, such as oil or idle.') : `${symptoms.length} symptoms, ${faults.length} known faults`; };
    input.addEventListener('input', filter); input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && hits.length) pick(hits[0], true); if (e.key === 'Escape') { if (input.value) { input.value = ''; filter(); } else input.blur(); } });
    const part = id => { const b = btn(nameOf(id), () => app.select(app.S.part === id ? null : id), { class: 'mini', title: 'Show this part on the engine', onpointerenter: () => app.hover(id), onpointerleave: () => app.hover(null) }); marks.push([b, id]); return b; };
    const cause = ({ x }) => { const f = x.f, no = notHere(f); return x.box = el('article', { class: 'cause', tabindex: '-1' }, el('h3', {}, f.title), el('div', { class: 'proof' }, chip(f.confidence), no && el('b', {}, 'Does not apply to this engine')),
      el('div', { class: 'acts' }, el('span', { class: 'fine' }, x.parts.length > 1 ? 'Parts' : 'Part'), x.parts.map(part), btn('Plan this job', () => app.openView('jobs', { part: x.parts[0] }), { class: 'link' })),
      el('dl', {}, el('dt', {}, 'Signs'), el('dd', {}, f.symptoms), el('dt', {}, 'Cause'), el('dd', {}, f.cause), el('dt', {}, 'Remedy'), el('dd', {}, f.remedy), f.note && [el('dt', {}, 'Note'), el('dd', { class: 'soft' }, f.note)]),
      el('details', {}, el('summary', {}, `Sources (${f.sources.length})`), el('ul', { class: 'srcs' }, f.sources.map(s => el('li', {}, cite(s, true)))))); };
    const clue = g => el('li', {}, el('p', {}, g.text), sides(g), proof(g, step(g.step) >= 0 && btn(`Show the step: ${facts.steps[step(g.step)].title}`, () => { app.openView(null); app.goStep(step(g.step), 'off'); }, { class: 'link' })));
    function render() { marks.length = 0; host.classList.toggle('open', !!now); for (const [s, { b }] of rows) b.setAttribute('aria-current', String(s === now));
      if (!now) fill(out, el('h2', {}, 'What is wrong?'), el('p', {}, 'Choose what you see, hear or smell. You get the known causes, the part to look at, what to check and the remedy.'), el('p', { class: 'fine' }, `The list holds the ${faults.length} faults that the sources describe for this engine. A cause that is not listed is not ruled out.`));
      else fill(out, btn([icon('prev'), ' All symptoms'], () => { const s = now; pick(null); rows.get(s).b.focus(); }, { class: 'mini up' }), el('h2', {}, now.name),
        now.causes.length ? el('div', { class: 'brief' }, now.causes.map(({ x }) => { const b = btn([el('span', {}, x.f.title, el('small', {}, x.parts.length > 1 ? `${nameOf(x.parts[0])} and ${x.parts.length - 1} more parts` : nameOf(x.parts[0]), notHere(x.f) && ', does not apply to this engine')), chip(x.f.confidence)], () => { if (app.S.part !== x.parts[0]) app.select(x.parts[0]); into(x.box); x.box.focus({ preventScroll: true }); }, { onpointerenter: () => app.hover(x.parts[0]), onpointerleave: () => app.hover(null) }); return b; })) : el('p', {}, 'The sources hold no failure record for this symptom. These are the parts that the pointers below name.'),
        now.parts && el('div', { class: 'acts' }, now.parts.map(part)),
        el('p', { class: 'fine' }, now.causes.length > 1 ? 'In the order in which the parts come off the engine, outermost first. This is not a ranking: it says nothing about how likely each cause is.' : now.causes.length ? 'The sources give one cause for this symptom. Others are not ruled out.' : 'Other causes are not ruled out.'),
        now.clues.length || now.checks.length ? el('section', {}, el('h3', { class: 'big' }, 'Check first'), now.clues.length ? el('ul', { class: 'clues' }, now.clues.map(clue)) : null, now.checks.length ? measures(now.checks) : null) : null,
        now.causes.length ? el('section', {}, el('h3', { class: 'big' }, now.causes.length > 1 ? 'The causes in detail' : 'The cause in detail'), now.causes.map(cause)) : null);
      mark(app.S); }
    const into = e => { const sc = getComputedStyle(out).overflowY === 'visible' ? host : out; sc.scrollTop += e.getBoundingClientRect().top - sc.getBoundingClientRect().top; };
    const mark = S => { for (const [b, id] of marks) { const on = S.part === id; b.setAttribute('aria-pressed', String(on)); b.closest('.cause')?.classList.toggle('on', on || [...b.parentNode.querySelectorAll('.mini')].some(x => x.getAttribute('aria-pressed') === 'true')); } };
    function pick(s, go) { now = s; render(); app.moved?.(); if (go) { host.scrollTop = out.scrollTop = 0; out.focus({ preventScroll: true }); } }
    host.append(el('div', { class: 'cols' }, el('div', { class: 'side' }, el('div', { class: 'find' }, input, count), list), out)); filter(); render();
    return { route: () => now?.id || '', title: () => now?.name || '', show(args) { const s = args && symptoms.find(s => s.id === args.symptom || (args.part && s.causes.some(c => c.x.parts.includes(args.part)))); if (s) pick(s, true); }, sync: mark };
  } };
