// Flat plan of a bolt pattern, drawn from the real positions of the bolts in the model.
import { el } from './dom.js';
export function plan(app, si, dir) {
  const N = app.stage.numbered(si, dir); if (!N || !N.map.size) return el('p', { class: 'none' }, 'The bolts of this pattern are not in the model yet.');
  const us = [...N.map.keys()], v = us[0].moves.find(m => m.step === si)?.vec || [0, 1, 0], ax = [0, 1, 2].reduce((a, b) => Math.abs(v[b]) > Math.abs(v[a]) ? b : a, 0), up = v[ax] > 0;
  // seen from where the bolt heads are, front of the engine on the left whenever that is possible
  const to = ax === 1 ? p => [p[0], up ? p[2] : -p[2]] : ax === 0 ? p => [up ? -p[2] : p[2], -p[1]] : p => [up ? p[0] : -p[0], -p[1]], pts = us.map(u => [...to(u.home), N.map.get(u), u]), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(268 / Math.max(x1 - x0, 1), 190 / Math.max(y1 - y0, 1)), H = (y1 - y0) * k + 74, X = x => 164 + (x - (x0 + x1) / 2) * k, Y = y => 40 + (y - y0) * k;
  const at = ax === 1 ? { top: up ? 'Intake side' : 'Exhaust side', bottom: up ? 'Exhaust side' : 'Intake side', left: 'Front' } : { top: '', bottom: '', left: '' }, from = ax === 1 ? up ? 'from above' : 'from below' : ax === 0 ? up ? 'from the gearbox side' : 'from the front' : 'from the side';
  const bores = ax === 1 ? app.D.cylX.filter(x => X(x) > 40 && X(x) < 288).map(x => el('circle', { cx: X(x), cy: Y(0), r: Math.min(39 * k, 30), class: 'bore' })) : [];
  const svg = el('svg', { viewBox: `0 0 328 ${H}`, class: 'plan', role: 'img', 'aria-label': `Bolt order seen ${from}: ${[...pts].sort((a, b) => a[2] - b[2]).map(p => p[2]).length} bolts` }, N.circle ? el('circle', { cx: 164, cy: H / 2 + 3, r: H / 2 - 10, class: 'body' }) : el('rect', { x: 8, y: 20, width: 312, height: H - 40, rx: 5, class: 'body' }), bores,
    el('text', { x: 164, y: 13, 'text-anchor': 'middle' }, at.top), el('text', { x: 164, y: H - 5, 'text-anchor': 'middle' }, at.bottom), el('text', { x: 8, y: 13 }, at.left),
    pts.sort((a, b) => a[2] - b[2]).map(p => el('g', { class: 'bolt', 'data-n': p[2] }, el('circle', { cx: X(p[0]), cy: Y(p[1]), r: 12 }), el('text', { x: X(p[0]), y: Y(p[1]) + 4.6, 'text-anchor': 'middle' }, p[2]))));
  return el('figure', {}, svg, el('figcaption', {}, `Seen ${from}. Number 1 goes first.${N.circle ? ' The pattern is one circle.' : ''}`));
}
