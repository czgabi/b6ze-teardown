// Light and dark. The colours themselves live in the token block of style.css; scripts and the 3D picture read them from there.
// The choice is set on <html data-theme> by the small script in page.html before anything is drawn.
const KEY = 'b6ze-theme', page = typeof document !== 'undefined', root = page ? document.documentElement : { dataset: {} }, dark = page ? matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener() {} }, hear = new Set(); let cache = {};
const store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* some browsers refuse storage to a file on disk */ } } };
let choice = root.dataset.asked || store.get() || 'system'; if (!['light', 'dark'].includes(choice)) choice = 'system';
export const theme = () => root.dataset.theme === 'dark' ? 'dark' : 'light', themeChoice = () => choice;
function put(t) { if (t === theme()) return; root.dataset.theme = t; cache = {}; for (const f of hear) f(t); }
export function setTheme(c, keep = true) { choice = c; if (keep) store.set(c === 'system' ? null : c); put(c === 'system' ? dark.matches ? 'dark' : 'light' : c); }
export const onTheme = f => { hear.add(f); return () => hear.delete(f); };
dark.addEventListener('change', () => { if (choice === 'system') setTheme('system', false); });
export const token = name => cache[name] ??= getComputedStyle(root).getPropertyValue('--' + name).trim();
export const RATING_TOKEN = { VERIFIED: 'verified', 'SINGLE SOURCE': 'single', INFERRED: 'inferred', 'GENERAL KNOWLEDGE': 'general', CONTESTED: 'contested', INVENTED: 'invented', 'NOT FOUND': 'notfound' };
