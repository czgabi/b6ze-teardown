// The address follows what is on the screen, so Back works and a link can be shared. #/step/<id>[/on]  #/part/<id>  #/run  #/explore  #/<page>[/<what is open>]
import { BASE, label } from './more.js';
export function makeRoutes(app, { onUnknown }) {
  const { facts } = app; let last = null, applying = false;
  const now = () => here() + (app.S.engine !== BASE && app.S.page !== 'compare' ? '@' + app.S.engine : ''), here = () => { const S = app.S; if (S.page) { const r = app.pages.route(); return '#/' + S.page + (r ? '/' + r : ''); } if (S.part) return '#/part/' + S.part; if (S.mode !== 'guide') return '#/' + S.mode; return '#/step/' + facts.steps[Math.min(facts.steps.length - 1, app.stepIndex())].id + (S.dir === 'on' ? '/on' : ''); };
  const kind = h => { const p = h.split('@')[0].split('/'); return p[1] === 'step' ? 'step' : p[1] === 'jobs' ? p.slice(0, p[2] === 'part' ? 4 : 3).join('/') : h.split('@')[0]; }, name = facts.P.meta.engine?.match(/B6ZE/)?.[0] || 'B6ZE';
  const title = () => { const S = app.S, t = S.page ? app.pages.titleOf() || app.pages.nameOf(S.page) : S.part ? facts.byId.get(S.part).name : S.mode === 'guide' ? (S.dir === 'on' ? 'Put together: ' : 'Take apart: ') + facts.steps[Math.min(facts.steps.length - 1, app.stepIndex())].title : S.mode === 'run' ? 'Running' : 'Explore'; document.title = app.S.engine !== BASE && S.page !== 'compare' ? `${t}, against the ${label(app.S.engine)}` : `${t}, Mazda MX-5 ${name} engine`; };
  // a step replaces the entry before it: forty-five steps are not forty-five pages to go back through
  function write() { if (applying || last === null) return; const h = now(); title(); if (h === last) return; const push = kind(h) !== kind(last); last = h; try { history[push ? 'pushState' : 'replaceState'](null, '', h); } catch { applying = true; push ? location.hash = h : location.replace(h); setTimeout(() => applying = false, 0); } }
  function apply(h) { let e = BASE; try { h = decodeURI(h); } catch { } [h, e = BASE] = h.split('@'); const p = h.replace(/^#\/?/, '').split('/').filter(Boolean); if (!p.length) return false; const [k, a, b] = p; let ok = true; applying = true; if (app.more?.engines.has(e)) app.S.engine = e;
    try { if (k === 'step') { const i = facts.steps.findIndex(s => s.id === a); if (ok = i >= 0) { app.openView(null); app.goStep(i, b === 'on' ? 'on' : 'off'); } } else if (k === 'part') { if (ok = facts.byId.has(a)) { app.openView(null); app.select(a); } } else if (k === 'run' || k === 'explore') { app.openView(null); app.select(null); app.setMode(k); } else if (ok = app.pages.has(k)) app.openView(k, app.pages.argsFor(k, p.slice(1).join('/'))); } finally { applying = false; }
    if (!ok) onUnknown(p.join('/')); last = ok ? h : last; title(); return ok; }
  addEventListener('popstate', () => { if (!applying && location.hash !== last) apply(location.hash || '#/step/' + facts.steps[0].id); });
  addEventListener('hashchange', () => { if (!applying && location.hash !== last) apply(location.hash); });
  return { write, apply, start() { last = location.hash || now(); try { history.replaceState(null, '', now()); last = now(); } catch { } title(); } };
}
