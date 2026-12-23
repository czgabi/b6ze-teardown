// The top bar and the pages beside the engine: four groups of pages, one host per page, and a net under each page's code.
import { el, fill, btn, icon, pop } from './dom.js'; import { setTheme, themeChoice, theme, onTheme } from './theme.js';
export const NAV = [
  { id: 'engine', name: 'Engine', pages: [null], tip: 'The 3D engine: take it apart, put it together, run it, explore it' },
  { id: 'workshop', name: 'Workshop', pages: ['jobs', 'faults', 'bolts', 'measure'], tip: 'Plan a job, find a fault, bolts and torques, measurements' },
  { id: 'how', name: 'How it works', pages: ['timing', 'circuits', 'wrong'], tip: 'Valve timing, the ways of oil, coolant, air and exhaust, and what happens when something fails' },
  { id: 'versions', name: 'Engines and tuning', pages: ['compare', 'swaps', 'tuning'], tip: 'Other MX-5 engines, what fits what, and common upgrades' }];

export function makePages(root, nav, app, views, tools, finder) {
  const S = () => app.S, live = new Map(), byId = new Map(views.map(v => [v.id, v])), last = new Map(); let shown = null;
  const groups = NAV.map(g => ({ ...g, pages: g.pages.filter(p => p === null || byId.has(p)) })).filter(g => g.pages.length), groupOf = id => groups.find(g => g.pages.includes(id)) || null;
  const bar = el('nav', { class: 'groups', 'aria-label': 'Pages' }, groups.map(g => g.b = btn(g.name, () => app.openView(last.get(g.id) ?? g.pages[0]), { title: g.tip })));
  // light, dark, or whatever the computer is set to
  const looks = [['system', 'As this device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => { const b = btn(t, () => { setTheme(v); look(); }, { role: 'menuitemradio' }); b.v = v; return b; }), themeB = btn('', () => {}, { class: 'tb', 'aria-label': 'Light or dark', title: 'Light or dark' }), look = () => { fill(themeB, icon(theme())); looks.forEach(b => b.setAttribute('aria-checked', String(b.v === themeChoice()))); }; look(); onTheme(look);
  const about = byId.has('about') && btn('About', () => app.openView('about'), { class: 'aboutb', title: 'Sources, ratings, and what this model is and is not' });
  // phone: every page in one menu
  const all = el('div', { class: 'menu allpages' }, groups.map(g => [el('h3', {}, g.name), g.pages.map(id => { const b = btn(id ? byId.get(id).name : 'Engine', () => app.openView(id)); b.page = id; return b; })]), about && (b => { b.page = 'about'; return b; })(btn('About', () => app.openView('about')))), menuB = btn([el('span', {}, 'Engine'), icon('down')], () => {}, { class: 'pagesb' });
  nav.append(bar, pop(menuB, all), el('div', { class: 'right' }, finder, pop(themeB, el('div', { class: 'menu', role: 'menu', 'aria-label': 'Light or dark' }, looks)), about));
  const tabs = el('nav', { class: 'pagetabs', 'aria-label': 'Pages of this group' }), box = el('div', { class: 'pagebox' }); root.append(tabs, app.mine?.strip || '', box); let tabsFor = null;
  // a page that fails says so in its own place; the engine and the other pages go on
  const safe = (p, what, ...a) => { if (!p || p.error) return; try { return p.api?.[what]?.(...a); } catch (e) { p.error = `${what}: ${e.message}`; console.warn(`page ${p.id}, ${p.error}`, e); fill(p.host, el('div', { class: 'broken' }, el('h2', {}, `${byId.get(p.id).name} has stopped`), el('p', {}, 'This page ran into a fault. The engine and the other pages still work.'), el('p', { class: 'fine' }, p.error), btn('Start it again', () => { p.host.remove(); live.delete(p.id); shown = null; app.sync(); }, { class: 'mini' }))); } };
  function open(id) { let p = live.get(id); if (p) return p; const v = byId.get(id), host = el('div', { class: `v v-${id}`, tabindex: '-1', role: 'region', 'aria-label': v.name }); box.append(host); p = { id, host, api: { start: () => { p.api = v.make({ host, app, ...tools }) || {}; } } }; live.set(id, p); safe(p, 'start'); return p; }
  return { has: id => byId.has(id), get current() { return live.get(shown) || null; }, get ids() { return views.map(v => v.id); }, nameOf: id => byId.get(id)?.name || '', modeOf: id => byId.get(id)?.mode || null, route: () => safe(live.get(shown), 'route') || null, pair: () => safe(live.get(shown), 'pair') || null, argsFor: (id, rest) => ({ ...(rest ? byId.get(id).args?.(rest) : null), exact: true }), // exact: from the address, so show just this, also when it is nothing
    titleOf: () => safe(live.get(shown), 'title') || null,
    beside: () => !!S().page && byId.get(S().page).engine !== 'none',
    sync(args) { const id = S().page, body = document.body.classList, g = groupOf(id); body.toggle('page', !!id); body.toggle('solo', !!id && byId.get(id).engine === 'none'); body.toggle('keepdock', id === 'timing'); root.hidden = !id; for (const x of groups) x.b.setAttribute('aria-current', x === g ? 'page' : 'false'); about && about.setAttribute('aria-current', id === 'about' ? 'page' : 'false'); for (const b of all.querySelectorAll('button')) b.setAttribute('aria-current', b.page === id ? 'page' : 'false'); menuB.firstChild.textContent = id ? byId.get(id).name : 'Engine'; if (g && id) last.set(g.id, id);
      if (tabsFor !== g) { tabsFor = g; fill(tabs, g && g.pages.length > 1 && g.pages.map(p => { const b = btn(byId.get(p).name, () => app.openView(p), { title: byId.get(p).tip }); b.page = p; return b; })); tabs.hidden = !tabs.firstChild; } for (const b of tabs.children) b.setAttribute('aria-current', b.page === id ? 'page' : 'false'); if (id && id !== shown) { const b = [...tabs.children].find(b => b.page === id); if (b) { const r = b.getBoundingClientRect(), t = tabs.getBoundingClientRect(); tabs.scrollLeft += r.left - t.left - (t.width - r.width) / 2; } } // the row may be longer than the screen
      if (id !== shown) { safe(live.get(shown), 'hide'); shown = id; if (id) open(id); for (const p of live.values()) p.host.hidden = p.id !== id; if (id) safe(live.get(id), 'show', args); } else if (id && args !== undefined) safe(live.get(id), 'show', args);
      if (id) safe(live.get(id), 'sync', S()); },
    frame(A, th) { if (shown) safe(live.get(shown), 'frame', A, th); } };
}
