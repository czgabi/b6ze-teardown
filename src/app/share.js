// Links to hand on: to the site, and to what is on the screen. A copy of the page opened from a disk gives out the public address, never the path on that disk.
import { el, btn, icon, pop, closePop } from './dom.js';
export const SITE = 'https://czgabi.github.io/b6ze-teardown/';
export const siteOf = l => l.protocol === 'https:' ? l.origin + l.pathname.replace(/index\.html$/, '') : SITE;
export const siteLink = () => siteOf(location), viewLink = app => siteLink() + app.viewQuery() + app.routes.now();
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = el('textarea', { style: 'position:fixed;opacity:0', readonly: true }), had = document.activeElement; t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); had?.focus?.({ preventScroll: true }); return ok; } }

export function makeShare(app) {
  const b = btn(icon('link'), () => {}, { class: 'tb shareb', 'aria-label': 'Share: copy a link', title: 'Share: copy a link' }), left = el('input', { readonly: true, 'aria-label': 'The link, to copy by hand', hidden: true });
  const item = (name, note, link) => { const t = el('b', {}, name); let n = 0; return btn([t, el('small', {}, note)], async () => { const url = link(), ok = await copy(url), me = ++n; left.hidden = ok; if (!ok) { left.value = url; left.focus(); left.select(); app.say('Copy the link by hand'); return; } t.textContent = 'Link copied'; app.say('Link copied'); setTimeout(() => { if (me !== n) return; t.textContent = name; if (!box.hidden) closePop(true); }, 1100); }, { 'data-stay': '' }); };
  const box = el('div', { class: 'menu sharemenu', role: 'group', 'aria-label': 'Share' }, item('Copy link to this view', 'Same page, same parts, same angle', () => viewLink(app)), item('Copy link to the website', siteLink().replace(/^https:\/\/|\/$/g, ''), siteLink), left);
  return pop(b, box, () => { left.hidden = true; });
}
