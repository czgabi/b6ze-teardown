// One way of searching for every box on the site. An entry is { name, also: [other words], more: [less important text], nums: [part numbers] }.
const plain = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); // so that accents never stand in the way
export const squash = s => plain(s).replace(/[\s\-_.,()/]/g, '');
const words = s => plain(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
const FILLER = new Set('torque torques spec specs size the for of a an and to in on'.split(' '));
const prep = e => e.found ||= { name: words(e.name), also: (e.also || []).map(words), more: words((e.more || []).join(' ')), nums: (e.nums || []).map(squash).filter(Boolean), flat: [e.name, ...(e.also || [])].map(squash) };
// every word of the query must begin a word of the text; the last one may still be half typed
const hits = (q, text, whole) => q.every(w => text.some(t => whole && w.length <= 3 ? t === w : t.startsWith(w)));
function score(q, flat, e, whole) { const p = prep(e);
  if (flat && p.flat[0] === flat) return [100, null]; let i = p.flat.indexOf(flat, 1); if (flat && i > 0) return [95, e.also[i - 1]];
  if (/\d/.test(flat) && flat.length > 2 && p.nums.some(n => n.includes(flat))) return [90, null];
  if (hits(q, p.name, whole)) return [p.name[0].startsWith(q[0]) ? 80 : 70, null];
  i = p.also.findIndex(a => hits(q, a, whole)); if (i >= 0) return [60, e.also[i]];
  if (!whole && flat.length > 4 && (i = p.flat.findIndex(f => f.startsWith(flat))) >= 0) return [58, i ? e.also[i - 1] : null];
  if (hits(q, [...p.name, ...p.also.flat()], whole)) return [50, null]; if (hits(q, [...p.name, ...p.also.flat(), ...p.more], whole)) return [30, null]; return null; }
// -> [{ e, rank, via }], best first. via = the other word that matched. Short words such as "cas" or "oil" count as whole words first; only when nothing has them do they count as beginnings.
export function find(query, entries) { const all = words(query), q = all.filter(w => !FILLER.has(w)), use = q.length ? q : all, flat = squash(use.join('')); if (!use.length) return entries.map(e => ({ e, rank: 0, via: null }));
  const run = whole => entries.map((e, k) => { const r = score(use, flat, e, whole); return r && { e, rank: r[0], via: r[1], k }; }).filter(Boolean).sort((a, b) => b.rank - a.rank || a.k - b.k); const first = run(true); return first.length ? first : run(false); }
export const nothing = q => `Nothing called "${q.trim()}". Try a plain word such as pump or seal, or part of a Mazda number.`;
export const partEntry = p => ({ id: p.id, name: p.name, also: [...(p.also || []), ...(p.search_words || [])], more: [p.oem_name, p.id.replace(/_/g, ' ')], nums: [p.oem_number, ...(p.earlier_or_additional_numbers || []).map(x => x.number), ...(p.supersessions || []).flatMap(s => [s.from, s.to])], p });
