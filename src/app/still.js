// The still picture of the engine, up before anything else has run: the opening view is always the same, so it can be ready-made (tools/bake.mjs).
// It lies under the canvas where the real engine will stand and goes once that is drawn. A link to something else starts without it.
import { distance, LENS, homePad } from './fit.mjs'; import { phone as onPhone } from './screen.mjs';
(D => { const h = location.hash, q = new URLSearchParams(location.search), root = document.documentElement, view = document.querySelector('#view'), card = document.querySelector('#card'), explore = h === '#/explore' || (!h && q.get('mode') === 'explore');
  if ((h && h !== '#/' && !explore && h !== '#/step/' + D.first) || (q.get('mode') && !explore) || ['part', 'view', 'flow', 'conf', 'dir', 'iso', 'page', 'tab', 'th', 'explode', 'rpm', 'slow', 'step', 'xray', 'cut', 'run', 'flat'].some(k => q.has(k))) return;
  const img = new Image(); let kind = ''; img.id = 'still'; img.alt = ''; view.before(img);
  // the picture shows more than the window on every side; k = its pixels per mm at the distance of the point looked at
  const place = (W, H, i) => { const n = W < H * .95 ? 'tall' : 'wide', P = D[n], r = distance(D.fit, homePad(W, H), W, H, i), s = H / (2 * r * LENS) / P.k; if (n !== kind) { kind = n; img.src = D.pics[root.dataset.theme][n]; } const o = { x: W / 2 + (i.l - i.r) / 2 - P.w * s / 2, y: H / 2 + (i.t - i.b) / 2 - P.h * s / 2, w: P.w * s, h: P.h * s }; Object.assign(img.style, { left: o.x + 'px', top: o.y + 'px', width: o.w + 'px', height: o.h + 'px' }); return o; };
  // a guess at what will lie over the picture; the page corrects it as soon as it knows
  if (explore) root.classList.add('free'); const phone = onPhone(); card.hidden = false; const w = card.offsetWidth; card.hidden = true; place(view.clientWidth, view.clientHeight, { l: 0, r: phone || innerWidth <= 1200 || explore ? 0 : w + 12, t: phone ? 58 : 56, b: phone ? explore ? 10 : Math.round(innerHeight * .38) : 16 });
  window.still = { img, place, gone() { setTimeout(() => img.remove(), 300); } };
})(STILL);
