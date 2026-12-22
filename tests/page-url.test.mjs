// The page opened from its address, and driven by keyboard, search and reduced motion. Needs a built index.html (npm run page).
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { open } from '../tools/browser.mjs';
const page = new URL('../index.html', import.meta.url).href, X = 'window.__exhibit', wait = ms => new Promise(r => setTimeout(r, ms)); let b;
before(async () => { b = await open(page, { width: 1280, height: 720, gpu: true }); await b.until(`${X}?.ready`); }); after(() => b?.close());
let nth = 0; // a number of its own in every address, so that each one is a real reload
const load = async q => { { const [s, h] = q.split("#"); q = `${s ? s + "&" : "?"}n=${++nth}${h === undefined ? "" : "#" + h}`; } b.errors.length = 0; await b.ev('window.__old = 1'); await b.cdp('Page.navigate', { url: page + q }); await b.until(`!window.__old && ${X}?.ready`, 40000); return b.ev(`({ ...${X}.getState(), errs: ${X}.errors.length })`); };
const press = async (key, mods = 0) => { const c = { ' ': 'Space', '/': 'Slash' }[key] || key, vk = { ' ': 32, Escape: 27, ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Enter: 13, '/': 191 }[key]; for (const type of ['keyDown', 'keyUp']) await b.cdp('Input.dispatchKeyEvent', { type, key, code: c, windowsVirtualKeyCode: vk, modifiers: mods, ...(type === 'keyDown' && key.length === 1 ? { text: key } : {}) }); await wait(120); };
const st = () => b.ev(`${X}.getState()`), text = s => b.ev(`document.querySelector(${JSON.stringify(s)})?.innerText || ''`);

test('every preset in every mode opens from the address without an error', async () => {
  for (const mode of ['guide', 'run', 'explore']) for (const view of ['hero', 'timing', 'cylinder', 'valvetrain', 'crank', 'valves', 'nonsense']) {
    const s = await load(`?mode=${mode}&view=${view}`), tag = `${mode} + ${view}`; assert.equal(s.mode, mode, tag); assert.equal(s.errs, 0, tag); assert.deepEqual(b.errors, [], tag);
    if (view !== 'hero' && view !== 'nonsense') assert.equal(s.view, view === 'valves' ? 'valvetrain' : view, tag); }
});
test('unknown words and numbers in the address are left out', async () => { const s = await load('?mode=zzz&part=nothing&step=999&dir=up&tab=x&th=abc'); assert.equal(s.errs, 0); assert.deepEqual(b.errors, []); assert.ok(s.step <= 45); });
test('a camera preset keeps the step; follow is on for a step from the address', async () => {
  const s = await load('?mode=guide&step=14'); assert.equal(s.follow, true); assert.ok(Math.abs(s.step - 14) < 1e-6);
  for (const v of ['timing', 'cylinder', 'valvetrain', 'crank', 'hero']) { await b.ev(`${X}.preset('${v}')`); await wait(150); const t = await st(); assert.ok(Math.abs(t.step - 14) < 1e-6, v + ' moved the step to ' + t.step); }
});
test('a preset that needs parts already taken off says so', async () => { await load('?mode=guide&step=43&view=cylinder'); assert.match(await text('.opts.note'), /Pistons came off in step \d+/); const s = await st(); assert.ok(Math.abs(s.step - 43) < 1e-6); });
test('keyboard', async () => {
  await load('?mode=guide'); const at = n => b.until(`Math.abs(${X}.getState().step - ${n}) < 1e-6`, 9000);
  await press('ArrowRight'); await at(1); await press('ArrowRight'); await at(2); await press('ArrowLeft'); await at(1);
  await press(' '); await wait(600); const a = (await st()).step; await wait(500); assert.ok((await st()).step > a, 'space plays'); await press(' '); await wait(200); const c = (await st()).step; await wait(400); assert.equal((await st()).step, c, 'space stops');
  await press('/'); assert.equal(await b.ev('document.activeElement.type'), 'search', '/ goes to the search field'); assert.equal(await b.ev('document.activeElement.value'), '', '/ is not typed');
  await b.cdp('Input.insertText', { text: 'tensioner' }); await wait(300); const rows = await b.ev(`[...document.querySelectorAll('#found [role=option]')].filter(x => x.offsetParent && /tensioner/i.test(x.innerText)).length`); assert.ok(rows > 0, 'search finds the tensioner');
  const other = await b.ev(`[...document.querySelectorAll('#found [role=option]')].filter(x => x.offsetParent && /^Crankshaft/.test(x.innerText)).length`); assert.equal(other, 0, 'and leaves out the crankshaft'); const k = (await st()).step; await press(' '); await wait(300); assert.equal((await st()).step, k, 'space in the search field does not play');
  await press('Enter'); assert.match((await st()).part || '', /tensioner/, 'arrow and enter open a result');
  await b.ev(`document.activeElement.blur(); ${X}.select('crankshaft')`); await wait(200); assert.equal((await st()).part, 'crankshaft'); await press('Escape'); assert.equal((await st()).part, null, 'escape closes the part');
});
test('the order is shown bolt by bolt', async () => {
  for (const [dir, step] of [['on', 29], ['off', 28]]) { await load(`?mode=guide&dir=${dir}&step=${step}`); await wait(500); // the cylinder head and its ten bolts
    assert.ok(await b.ev(`(() => { const x = [...document.querySelectorAll('button')].find(x => /play the order/i.test(x.innerText)); x?.click(); return !!x; })()`), 'the control is there');
    const seen = []; for (let k = 0; k < 250 && seen.length < 10; k++) { const n = await b.ev(`document.querySelector('.plan .bolt.now')?.dataset.n || ''`); if (n && n !== seen.at(-1)) seen.push(n); await wait(100); }
    assert.deepEqual(seen, [...Array(10)].map((_, k) => String(k + 1)), dir + ': bolts light up one after the other'); assert.equal(await b.ev(`${X}.errors.length`), 0); }
});
test('reduced motion: the camera and steps change at once', async () => {
  await b.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await load('?mode=guide'); assert.equal(await b.ev(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
  await press('ArrowRight'); await wait(250); const s = (await st()).step; assert.equal(Math.round(s * 100) / 100, 1); await b.cdp('Emulation.setEmulatedMedia', { features: [] });
});
test('bolts, spanners, checks and timing marks are on the page', async () => {
  await load('?mode=explore&part=oil_pan_bolts'); assert.match(await text('#card'), /Bolts and screws/); assert.match(await text('#card'), /M\d+ x [\d.]+/); assert.match(await text('#card'), /mm spanner/);
  await load('?mode=explore&part=main_bearing_cap_bolts'); assert.match(await text('#card'), /Bolts and screws\s+Size not found/);
  await load('?tab=torques'); assert.equal((await st()).page, 'bolts', 'the old address leads to the page'); const t = await text('.v-bolts'); assert.match(t, /Spanner/); assert.match(t, /not found/i);
  await load('?mode=guide&step=21'); const c = await text('#card'); assert.match(c, /Timing marks/); assert.match(await b.ev(`document.querySelector('#card').textContent`), /Checked against/);
  for (const v of ['marks', 'marksCrank', 'marksIn', 'marksEx']) { await b.ev(`${X}.preset('${v}')`); await wait(250); assert.ok(await b.ev(`document.querySelectorAll('.lb.mark').length`) > 0, v); } assert.ok(Math.abs((await st()).step - 21) < 1e-6);
  const all = await b.ev(`(async () => { let n = 0, w = 0, p = 0; for (let i = 0; i < 45; i++) { ${X}.setStep(i, 0); await new Promise(r => setTimeout(r, 30)); n += document.querySelectorAll('#card .untwice').length; w += document.querySelectorAll('#card .vwarn').length; p += document.querySelectorAll('#card .sides').length; } return { n, w, p }; })()`); assert.ok(all.n > 20 && all.w > 5 && all.p > 5, JSON.stringify(all));
});
test('the page itself never scrolls', async () => { for (const q of ['?mode=guide&step=30', '?page=bolts']) { await load(q); await b.ev(`document.querySelectorAll('.v tr, .srow').forEach(e => e.scrollIntoView()); window.scrollTo(0, 500); document.body.scrollTop = 500`); assert.deepEqual(await b.ev(`[scrollY, document.body.scrollTop, Math.round(document.querySelector('#app').getBoundingClientRect().top)]`), [0, 0, 0]); } });
test('narrow windows: the engine keeps most of the width and nothing overlaps', async () => {
  for (const [width, height] of [[931, 1009], [1100, 800], [1200, 800]]) { await b.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const [q, dock] of [['?mode=guide&step=15', 130], ['?mode=run', 180], ['?mode=explore&part=oil_pan', 130]]) { await load(q); const r = await b.ev(`Object.fromEntries(['#stage', '#dock', '#toolbar', '#card'].map(s => { const n = document.querySelector(s), r = n.getBoundingClientRect(); return [s.slice(1), n.offsetParent || s === '#dock' ? [r.left, r.top, r.right, r.bottom] : null]; }))`), tag = `${width} ${q} ${JSON.stringify(r)}`;
      assert.ok(r.stage[2] - r.stage[0] >= .595 * width, 'stage width ' + tag); assert.ok(r.dock[3] - r.dock[1] <= dock, 'dock height ' + tag); assert.ok(r.toolbar[0] >= r.stage[0] && r.toolbar[2] <= r.stage[2] + 1, 'toolbar ' + tag); if (r.card && r.card[2] > r.card[0]) assert.ok(r.card[2] <= r.stage[0] + 1, 'card beside the stage ' + tag); } }
  await b.cdp('Emulation.setDeviceMetricsOverride', { width: 931, height: 1009, deviceScaleFactor: 1, mobile: false }); await load('?mode=guide&step=15'); await b.ev(`document.querySelector('.back').click()`); assert.equal(await b.ev(`!!document.querySelector('.srow').offsetParent && getComputedStyle(document.querySelector('.srow')).visibility`), 'visible', 'back shows the list'); await b.ev(`document.querySelectorAll('.srow')[3].click()`); assert.match(await text('#card'), /Left engine mount/);
});
test('follow the work keeps the moving pieces in the picture', async () => { await load('?mode=guide'); const low = await b.ev(`(async () => { const bad = []; for (let i = 0; i < 45; i++) { let n = 0, ok = 0; for (const t of [.05, .15, .25, .35]) { ${X}.setStep(i, t); await new Promise(r => setTimeout(r, 40)); const v = ${X}.onScreen(i); n += v.n; ok += v.ok; } if (ok < .8 * n) bad.push([i + 1, ok, n]); } return bad; })()`); assert.deepEqual(low, []); });
test('pages beside the engine: each opens from the address and by its name, none faults, the engine is given back', async () => {
  await load('?mode=guide&step=5'); const all = (await b.ev(`${X}.page()`)); assert.deepEqual(all.bad, []); assert.ok(all.all.length >= 6, all.all.join());
  for (const id of all.all) { await load('?page=' + id); assert.deepEqual(await b.ev(`(({ id, error }) => ({ id, error }))(${X}.page())`), { id, error: null }); assert.ok(await b.ev(`document.querySelector('.v-${id}').innerText.length > 80`), id + ' is empty'); }
  await load('?mode=guide&step=5'); for (const id of all.all) { await b.ev(`[...document.querySelectorAll('.allpages button')].find(x => x.page === '${id}').click()`); await new Promise(r => setTimeout(r, 400)); assert.equal(await b.ev(`${X}.page().error`), null, id); }
  await b.ev(`document.querySelector('.groups button').click()`); await new Promise(r => setTimeout(r, 1500)); const s = await b.ev(`${X}.getState()`); assert.equal(s.page, null); assert.equal(s.mode, 'guide'); assert.ok(Math.abs(s.step - 5) < 1e-6, 'step ' + s.step); assert.equal(s.flow, null);
});
test('every flow and the belt snap show their cards', async () => { await load('?mode=explore'); for (const f of ['oil', 'coolant', 'air', 'exhaust']) { await b.ev(`${X}.overlay('${f}', true)`); assert.ok(await b.ev(`document.querySelector('#card').innerText.includes('The stops, in order')`), f); } await b.ev(`${X}.overlay('oil', false), ${X}.snap()`); assert.match(await text('#card'), /timing belt has let go/i); assert.deepEqual(await b.ev(`${X}.errors`), []); });
