// Playing the guide: the chosen step plays, the camera goes to the work and close enough to see it. Needs a built index.html (npm run page).
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { open } from '../tools/browser.mjs';
const page = new URL('../index.html', import.meta.url).href, X = 'window.__exhibit', A = 'window.app', wait = ms => new Promise(r => setTimeout(r, ms)); let b;
before(async () => { b = await open(page, { width: 1440, height: 900, gpu: true }); await b.until(`${X}?.ready`); }); after(() => b?.close());
const idx = () => b.ev(`${A}.stepIndex()`);

test('Play right after choosing a step plays that step, from its start', async () => {
  await b.ev(`${X}.setStep(2, 0)`); await b.ev(`${A}.goStep(19)`); await wait(300); await b.ev(`${A}.togglePlay()`); assert.equal(await idx(), 19); await wait(2500); const s = await b.ev(`${X}.getState()`); assert.equal(await idx(), 19); assert.ok(s.step > 19 && s.step < 19.6, `at ${s.step}`); assert.equal(await b.ev(`!!${A}.playing`), true);
  await b.ev(`${A}.togglePlay()`); await b.ev(`${A}.goStep(30, 'on')`); await b.ev(`${A}.togglePlay()`); await wait(3000); assert.equal(await idx(), 30, 'putting together'); await b.ev(`${A}.togglePlay()`); });

test('Play brings the camera back after a part was looked at, and says so when it was turned by hand', async () => {
  await b.ev(`${X}.setDirection('off'), ${X}.setStep(17, 0)`); await b.ev(`${A}.select('cam_cover')`); await wait(500); await b.ev(`${A}.select(null)`); await b.ev(`${A}.togglePlay()`); await wait(300); assert.equal(await b.ev(`${A}.astray()`), false);
  const c = await b.ev(`(r => [r.x + r.width * .4, r.y + r.height * .5])(document.querySelector('#stage canvas').getBoundingClientRect())`); for (const [type, x] of [['mousePressed', 0], ['mouseMoved', 60], ['mouseMoved', 120], ['mouseReleased', 120]]) await b.cdp('Input.dispatchMouseEvent', { type, x: c[0] + x, y: c[1], button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  await wait(200); assert.equal(await b.ev(`${A}.astray()`), true); const shown = () => b.ev(`[...document.querySelectorAll('#dock button')].some(x => x.offsetParent && x.innerText === 'Follow the work again')`); assert.equal(await shown(), true); await b.ev(`[...document.querySelectorAll('#dock button')].find(x => x.innerText === 'Follow the work again').click()`); await wait(200); assert.equal(await shown(), false); await b.ev(`${A}.togglePlay()`); });

test('no step is watched from across the room: small pieces have a close view first', async () => {
  const all = await b.ev(`Array.from({ length: ${A}.facts.steps.length }, (_, i) => ${X}.stopsOf(i))`); all.forEach((L, i) => { assert.ok(L.length, `step ${i + 1} has no view`); for (const g of L) { assert.ok(g.r <= 1850, `step ${i + 1} from ${g.r}`); assert.ok(g.b > g.a, `step ${i + 1}`); } });
  const id = await b.ev(`${A}.facts.steps.map(s => s.id)`); for (const [k, most] of [['exhaust', 900], ['piston_strip', 900], ['plugs', 900], ['guides', 900]]) assert.ok(all[id.indexOf(k)][0].r < most, `${k} starts from ${all[id.indexOf(k)][0].r}`); });

test('a search result empties the box and leaves it; the phone list closes when a step is chosen', async () => {
  await b.ev(`(i => { i.focus(); i.value = 'water pump'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })(document.querySelector('.finder input'))`); await wait(300); assert.deepEqual(await b.ev(`[document.querySelector('.finder input').value, document.activeElement === document.querySelector('.finder input')]`), ['', false]);
  await b.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false }); await wait(400); await b.ev(`${A}.setMode('guide'), ${A}.set({ panel: true })`); await b.ev(`${A}.goStep(5)`); assert.equal(await b.ev(`${A}.S.panel`), false); await b.cdp('Emulation.clearDeviceMetricsOverride', {}); assert.deepEqual(b.errors, []); });
