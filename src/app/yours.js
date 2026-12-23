// "Your engine": what differs on the engine the visitor has. The model, its torques and its guide are those of the 1.6 with the short nose crank (SNC).
// yoursOf(R, facts) answers for one engine and one figure and runs in Node. makeYours(app) remembers the engine, and puts the mark beside every figure that differs, on whatever page it stands:
//   an element with data-mine="torque:crank_pulley_bolt", "number:<part>", "row:<part>|<spec>|<measurement>", "check:<measurement>" or "part:<part>" gets its mark at its end;
//   any text that prints the torque of the crank centre bolt gets the other value right behind it, wherever it comes from.
import { el, fill, btn, icon } from './dom.js'; import { chip } from './panel.js'; import { kit } from './versions.js'; import { units3 } from './facts.js'; import { BASE, SHORT, label, specText } from './more.js'; import { GROUPS } from './views/measure.js';

export const CRANK = /\b10[89](?:\.\d)?\s*(?:-|\u2013|to)\s*11[68]\b|\b80\s*(?:-|\u2013|to)\s*8[67]\b/, LONG = 'b6ze_long_nose', short = id => SHORT[id][0];
const BOLT = 'crank_pulley_bolt', known = v => v !== undefined && v !== null && v !== 'not found', range = v => { const m = /^([\d.]+)-([\d.]+)$/.exec(String(v)); return m ? { min: +m[1], max: +m[2] } : null; };
const CHECK_PART = new Map(GROUPS.flatMap(g => g.rows.flatMap(r => [r.c, ...(r.alt || [])].filter(Boolean).map(c => [c, r.part || g.part])))), CHECK_SPEC = new Map(GROUPS.flatMap(g => g.rows.filter(r => r.c && r.s).map(r => [r.c, r.s])));
// parts the 1.6 SNC does not have at all, and the guide step where they are in the way
const EXTRA_AT = { crank_pulley_boss: 'crank_pulley', crank_position_sensor: 'crank_pulley', vvt_actuator: 'cam_pulleys', fuel_pulsation_damper: 'fuel_strip', cas_drive_or_plug: 'cas', main_bearing_support_plate: 'crank' };

export function yoursOf(R, facts) {
  const spec = (e, k) => R.engines.get(e)?.specs[k], diff = (e, id) => R.rows.get(e)?.get(id), differs = (e, id) => ['shape', 'number', 'gone'].includes(R.kind(id, BASE, e)), stop = s => String(s || '').replace(/\s*\.?$/, '.');
  // a figure on record for that engine: { value, d } or { words, d }: words where only the difference is known and not the figure
  const figure = (e, key, part) => { const S = k => spec(e, k), num = (k, f) => known(S(k)?.value) ? f(S(k).value, S(k)) : null, not = (k, f) => { const a = S(k), b = spec(BASE, k); return a && b && known(a.value) && JSON.stringify(a.value) !== JSON.stringify(b.value) ? f(a.value, a) : null; };
    if (/^(cylinder_bore|bore_nominal|Bore, )/.test(key)) return not('bore', (v, d) => ({ words: `${v} mm bore`, lost: 'Limits', d }));
    if (/^(oil_capacity|Oil pan capacity|Oil filter capacity)/.test(key)) return not('oil_capacity', (v, d) => ({ value: `${v} L with the filter`, d }));
    if (/^(spark_plug_gap|Spark plug gap)/.test(key)) return num('ignition', (v, d) => { const m = /gap ([\d.]+)-([\d.]+) mm/.exec(v); return m && { value: `${m[1]} to ${m[2]} mm`, d }; });
    if (/^(hla_|Lifter)/.test(key) || part === 'hydraulic_lifters') return num('lifters', (v, d) => /solid/i.test(v) ? { words: v + (known(S('valve_clearance')?.value) ? `. Valve clearance, cold: ${specText('valve_clearance', S('valve_clearance')).toLowerCase()}` : ''), d } : null);
    if (/^(fuel_pressure_regulated|fuel_pump_output)/.test(key)) return num('fuel_system', (v, d) => /in the tank/.test(v) ? { words: v, lost: 'Pressure', d } : null);
    if (/^(compression_pressure|Compression at)/.test(key)) return not('compression_ratio', (v, d) => ({ words: `${specText('compression_ratio', d)} compression`, lost: 'Pressure', d }));
    if (/spring_free_length$|^Spring free length/.test(key) && part) { const d = diff(e, part), m = /^([\d.]+) mm free length/.exec(d?.what || ''); return m && { value: `${m[1]} mm`, d }; }
    return null; };
  const other = (e, id, lost) => { const k = R.kind(id, BASE, e), d = diff(e, id); return !differs(e, id) ? null : k === 'gone' ? { state: 'gone', text: 'not on yours', what: d.what, rating: d.confidence, d } : { state: 'missing', text: /bolt|nut|screw/.test(id) ? 'another bolt' : 'another part', tail: `${lost} not found.`, what: d.what, rating: d.confidence, d }; };
  // null: nothing is known to differ. Then the line at the top of the page holds: checked for the 1.6 SNC only
  function yours(e, partId, what = 'part') { if (!e || e === BASE || !R.engines.has(e)) return null; const [k, ...rest] = String(what).split(':'), key = rest.join(':');
    if (k === 'torque') { const f = key || partId; if (f === BOLT) { const d = spec(e, 'crank_timing_bolt_torque'), t = range(d?.value); return t ? { state: 'differs', loud: true, ...t, value: `${t.min} to ${t.max} N\u00b7m`, foot: `${units3(t).ftlb} lb\u00b7ft`, text: `${t.min} to ${t.max} N\u00b7m`, rating: d.confidence, d } : { state: 'missing', loud: true, text: 'torque not found.', tail: 'The figure here is for four slots.', rating: 'NOT FOUND', d }; }
      const id = facts.torques.find(t => t.fastener === f)?.id ?? partId; return id ? other(e, id, 'Torque') : null; }
    if (k === 'number') { const d = diff(e, partId), n = R.kind(partId, BASE, e); if (!differs(e, partId)) return null; return n === 'gone' ? { state: 'gone', text: 'not on yours', rating: d.confidence, d } : known(d.oem_number) ? { state: 'differs', value: d.oem_number, text: d.oem_number, rating: d.number_confidence || d.confidence, what: d.what, d } : { state: 'missing', text: 'number not found', rating: 'NOT FOUND', what: d.what, d }; }
    if (k === 'check') { const part = partId || CHECK_PART.get(key) || null, f = figure(e, CHECK_SPEC.get(key) || key, part) || figure(e, key, part); if (f) return f.value ? { state: 'differs', value: f.value, text: f.value, rating: f.d.confidence, d: f.d } : { state: 'missing', text: f.words, tail: f.lost && `${f.lost} not found.`, rating: f.d.confidence, d: f.d }; return part ? other(e, part, 'Figure') : null; }
    const o = other(e, partId, 'Size'); return o && o.state !== 'gone' ? { ...o, text: o.what ? stop(o.what) : 'another part.', tail: null } : o; }
  // everything that is known to differ among the parts and torques of a guide step; the crank centre bolt first
  const inStep = (e, s) => { const out = [], seen = new Set(), tq = s.torques.some(t => t.fastener === BOLT) || s.partIds.includes(BOLT) ? yours(e, BOLT, 'torque') : null; if (tq) { out.push({ name: 'Crank centre bolt', loud: true, r: tq }); seen.add(BOLT); }
    for (const id of s.partIds) { if (seen.has(id)) continue; const r = yours(e, id); if (r) out.push({ id, name: facts.byId.get(id)?.name || id, r }); } for (const d of R.extra.get(e) || []) if (EXTRA_AT[d.new_part] === s.id) out.push({ name: 'Extra part', r: { state: 'added', text: `${d.what.replace(/\.$/, '')}${d.oem_number ? `. Number ${d.oem_number}` : ''}`, rating: d.confidence, d } }); return out; };
  // a fault the sources tie to the short nose crank
  const fault = (e, f) => e !== BASE && /short-nose/i.test(f.title) && /long/i.test(spec(e, 'crank_nose')?.value || '') ? { text: 'this fault is described for the short nose crank. Yours has the long nose', rating: spec(e, 'crank_nose').confidence, d: spec(e, 'crank_nose') } : null;
  return { yours, inStep, fault, differs };
}

const KEY = 'b6ze-engine', UNSURE = 'unknown', store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, put(v) { try { localStorage.setItem(KEY, v); return true; } catch { return false; } } };
const ASK = new Set(['jobs', 'faults', 'bolts', 'measure']), TELL = new Set([...ASK, 'timing', 'circuits']);

export function makeYours(app) {
  const R = app.more, { facts } = app, Y = yoursOf(R, facts), { proof } = kit(R), S = () => app.S; let saved = store.get(), kept = true, said = null; if (saved !== UNSURE && !R.engines.has(saved)) saved = null;
  const home = () => saved && saved !== UNSURE ? saved : BASE, unsure = () => saved === UNSURE && S().engine === BASE;
  // the engine to answer for, and how to say it. Not known which crank: the one torque that depends on it is given for both
  const ask = (partId, what) => { const e = S().engine; if (e !== BASE) return Y.yours(e, partId, what); if (!unsure() || !/^torque/.test(what || '') || (what.split(':')[1] || partId) !== BOLT) return null; return { ...Y.yours(LONG, BOLT, 'torque'), lead: 'With eight slots' }; };
  const lead = r => r.lead || (r.state === 'gone' ? 'Yours' : 'Yours differs');
  const show = (r, full) => r && el('span', { class: 'mine' + (r.loud ? ' loud' : ''), title: r.what || r.d?.reasoning || r.d?.note || '' }, r.loud && icon('warn'), r.state === 'gone' ? 'Not on yours' : [lead(r) + ': ', r.value ? el('b', {}, r.text) : r.text, r.foot && full && `, ${r.foot}`], ' ', chip(r.rating || 'NOT FOUND', true, 'Yours'), r.tail && ' ' + r.tail);
  const read = a => { const i = a.indexOf(':'), k = a.slice(0, i), v = a.slice(i + 1); if (k === 'torque') return ask(null, a); if (k === 'row') { const [part, spec, check] = v.split('|'), e = S().engine; return e === BASE ? null : (spec && Y.yours(e, part, 'check:' + spec)) || (check && Y.yours(e, part, 'check:' + check)) || Y.yours(e, part, 'check:'); } if (k === 'check') return ask(null, a); if (k === 'fault') return null; return ask(v, k); };
  function put(n) { if (n.querySelector(':scope > .mine')) return; const r = read(n.dataset.mine), m = show(r, n.dataset.full !== undefined); if (m) { n.append(m); if (r.d?.sources?.length && n.dataset.full !== undefined) n.append(el('div', { class: 'mine minesrc' }, r.d.reasoning && el('small', {}, r.d.reasoning), proof(r.d))); } }
  const words = t => { if (!CRANK.test(t.data) || t.parentNode.closest('.mine, [data-mine], [data-own], option, title, script') || t.nextElementSibling?.classList.contains('mine')) return; const m = show(ask(BOLT, 'torque')); if (m) { if (t.parentNode.closest('.says, small, .fine, .more')) { m.classList.remove('loud'); m.querySelector('.ic')?.remove(); } t.after(m); m.before(' '); } };
  const live = () => S().engine !== BASE || unsure();
  function mark(n) { if (!live() || !n.isConnected) return; if (n.nodeType === 3) { const h = n.parentNode?.closest('[data-mine]'); return h ? put(h) : words(n); } if (n.nodeType !== 1 || n.closest('.mine')) return; const h = n.closest('[data-mine]'); if (h) put(h); for (const x of n.querySelectorAll('[data-mine]')) put(x); const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) if (CRANK.test(w.currentNode.data)) L.push(w.currentNode); L.forEach(words); }
  const roots = []; const eye = new MutationObserver(L => { if (live()) for (const m of L) m.addedNodes.forEach(mark); });
  const watch = n => { roots.push(n); eye.observe(n, { childList: true, subtree: true }); mark(n); };

  // --- one line over the pages: which engine, or the question, once ---
  const strip = el('div', { class: 'minebar', role: 'region', 'aria-label': 'Your engine' }); let was = null;
  const choose = e => { strip.style.minHeight = strip.getBoundingClientRect().height + 'px'; app.setMine(e); draw(true); strip.querySelector('button')?.focus({ preventScroll: true }); }, change = () => btn('Change', () => document.querySelector('.engineb')?.click(), { class: 'link' });
  function line() { const e = S().engine, p = S().page; if (!TELL.has(p)) return null; const cam = p === 'timing' && e !== BASE ? (() => { const a = R.engines.get(e).specs.cam_timing, b = R.engines.get(BASE).specs.cam_timing; return !a || !known(a.value) ? [' Cam timing of yours: not found.'] : JSON.stringify(a.value) === JSON.stringify(b.value) ? null : [' ', show({ state: 'differs', value: 1, text: specText('cam_timing', a), rating: a.confidence, d: a })]; })() : null;
    if (e !== home() && saved && saved !== UNSURE) return [e === BASE ? 'alert' : '', el('p', {}, `Showing the ${short(e)}. `, el('b', {}, `Your engine is the ${short(home())}.`), cam), btn('Back to mine', () => { app.setEngine(home()); draw(true); }, { class: 'mini' })];
    if (e !== BASE) return ['', el('p', {}, el('b', {}, `${home() === e ? 'Your engine' : 'Engine'}: ${short(e)}, ${SHORT[e][1]}.`), ' The figures were checked for the 1.6 SNC only. Yours is marked where it is known to differ.', !kept && ' This browser does not let the page remember it.', cam), home() === e ? change() : btn('This is my engine', () => choose(e), { class: 'mini' })];
    if (said === BASE) return ['', el('p', {}, el('b', {}, 'Your engine: 1.6 SNC.'), ' Everything here is written for it.', !kept && ' This browser does not let the page remember it.'), change()];
    if (said === UNSURE) return ['', el('p', {}, 'Then look before you tighten the crank centre bolt: its torque depends on it. Both values are given.'), change()];
    if (!saved && ASK.has(p)) return ['ask', el('p', {}, el('b', {}, 'Look at the crank pulley: four slots or eight?'), el('span', { class: 'more' }, ' Some torques and parts depend on it.')), el('div', { class: 'acts' }, btn('Four, 1.6 SNC', () => choose(BASE), { class: 'mini', title: 'Short nose crank' }), btn('Eight, 1.6 LNC', () => choose(LONG), { class: 'mini', title: 'Long nose crank' }), btn('1.8 or later', () => document.querySelector('.engineb')?.click(), { class: 'mini' }), btn('Not sure', () => choose(UNSURE), { class: 'mini' }))];
    return null; }
  function draw(force) { const k = [S().engine, S().page, saved, said].join(); if (k === was && !force) return; was = k; const L = line(); strip.hidden = !L; strip.className = 'minebar ' + (L?.[0] || ''); fill(strip, L && L.slice(1)); }
  let last = null;
  function sync() { const k = S().engine + unsure(); if (k !== last) { last = k; for (const r of roots) { r.querySelectorAll('.mine').forEach(x => x.remove()); mark(r); } } draw(); }
  return { ...Y, home, get saved() { return saved; }, unsure, ask, show, watch, mark, strip, sync, keep(e) { saved = e; kept = store.put(e); said = e; }, differs: id => S().engine !== BASE && Y.differs(S().engine, id), inStep: s => S().engine === BASE ? [] : Y.inStep(S().engine, s), fault: f => Y.fault(S().engine, f), row: r => read(`row:${r.part}|${r.s || ''}|${r.c || ''}`) };
}
