// Pages beside the engine: the bar at the top, one host per page, and a net under each page's code.
import { el, fill, btn } from './dom.js';
export function makePages(root, nav, app, views, tools) {
  const S = () => app.S, live = new Map(), byId = new Map(views.map(v => [v.id, v])); let shown = null;
  const tab = (id, name, tip) => { const b = btn(name, () => app.openView(id), { title: tip }); b.page = id; return b; }, list = el('div', { class: 'pages' }, tab(null, 'Engine', 'The engine, its parts and the guide'), views.map(v => tab(v.id, v.name, v.tip))); nav.append(list);
  // a page that fails says so in its own place; the engine and the other pages go on
  const safe = (p, what, ...a) => { if (!p || p.error) return; try { return p.api?.[what]?.(...a); } catch (e) { p.error = `${what}: ${e.message}`; console.warn(`page ${p.id}, ${p.error}`, e); fill(p.host, el('div', { class: 'broken' }, el('h2', {}, `${byId.get(p.id).name} has stopped`), el('p', {}, 'This page ran into a fault. The engine and the other pages still work.'), el('p', { class: 'fine' }, p.error), btn('Start it again', () => { p.host.remove(); live.delete(p.id); shown = null; app.sync(); }, { class: 'mini' }))); } };
  function open(id) { let p = live.get(id); if (p) return p; const v = byId.get(id), host = el('div', { class: `v v-${id}`, tabindex: '-1', role: 'region', 'aria-label': v.name }); root.append(host); p = { id, host, api: { start: () => { p.api = v.make({ host, app, ...tools }) || {}; } } }; live.set(id, p); safe(p, 'start'); return p; }
  return { has: id => byId.has(id), get current() { return live.get(shown) || null; }, get ids() { return views.map(v => v.id); },
    beside: () => !!S().page && byId.get(S().page).engine !== 'none',
    sync(args) { const id = S().page, body = document.body.classList; body.toggle('page', !!id); body.toggle('solo', !!id && byId.get(id).engine === 'none'); root.hidden = !id; for (const b of list.children) b.setAttribute('aria-current', b.page === id ? 'page' : 'false');
      if (id !== shown) { safe(live.get(shown), 'hide'); shown = id; if (id) open(id); for (const p of live.values()) p.host.hidden = p.id !== id; if (id) { safe(live.get(id), 'show', args); list.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } } else if (id && args !== undefined) safe(live.get(id), 'show', args);
      if (id) safe(live.get(id), 'sync', S()); },
    frame(A, th) { if (shown) safe(live.get(shown), 'frame', A, th); } };
}
