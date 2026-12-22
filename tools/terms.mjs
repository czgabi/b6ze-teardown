// The owner's words for the two cranks: short nose crank (SNC, four slots) and long nose crank (LNC, eight slots, 27 mm).
// Runs over our own text only. Titles, addresses and what a source says stay as the source has them.
const KEEP = new Set(['url', 'title', 'says', 'quote', 'where', 'sources', 'positions', 'source_url', 'id', 'image', 'page']);
const swap = s => s.replace(/\b(small|short)([- ])(crank[- ])?nosed?\b/gi, (m, a, sep, c) => (a[0] === a[0].toUpperCase() ? 'Short' : 'short') + sep + (c || '') + 'nose')
  .replace(/\b(later,? )?(large|larger|big|bigger|long)([- ])(crank[- ])?nosed?\b/gi, (m, l, a, sep, c) => { const w = (c || '') + 'nose', up = (l || a)[0] !== (l || a)[0].toLowerCase(); return l ? (up ? 'Later long' : 'later long') + sep + w : (up ? 'Long' : 'long') + sep + w; });
export const terms = (o, key = '') => typeof o === 'string' ? (KEEP.has(key) || /^https?:/.test(o) || /^[a-z0-9_.-]+$/.test(o) ? o : swap(o)) : Array.isArray(o) ? (KEEP.has(key) ? o : o.map(x => terms(x, key))) : o && typeof o === 'object' ? (KEEP.has(key) ? o : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, terms(v, k)]))) : o;
