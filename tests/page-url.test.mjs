// The page opened from its address, and driven by keyboard, search and reduced motion. Needs a built index.html (npm run page).
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { open } from '../tools/browser.mjs';
const page = new URL('../index.html', import.meta.url).href, X = 'window.__exhibit', wait = ms => new Promise(r => setTimeout(r, ms)); let b;
before(async () => { b = await open(page, { width: 1280, height: 720, gpu: true }); await b.until(`${X}?.ready`); }); after(() => b?.close());
const load = async q => { b.errors.length = 0; await b.ev('window.__old = 1'); await b.cdp('Page.navigate', { url: page + q }); await b.until(`!window.__old && ${X}?.ready`, 40000); return b.ev(`({ ...${X}.getState(), errs: ${X}.errors.length })`); };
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
  await b.cdp('Input.insertText', { text: 'tensioner' }); await wait(300); const rows = await b.ev(`[...document.querySelectorAll('#plist [role=option]')].filter(x => x.offsetParent && /tensioner/i.test(x.innerText)).length`); assert.ok(rows > 0, 'search finds the tensioner');
  const other = await b.ev(`[...document.querySelectorAll('#plist [role=option]')].filter(x => x.offsetParent && /^Crankshaft/.test(x.innerText)).length`); assert.equal(other, 0, 'and hides the crankshaft'); const k = (await st()).step; await press(' '); await wait(300); assert.equal((await st()).step, k, 'space in the search field does not play');
  await press('ArrowDown'); await press('Enter'); assert.match((await st()).part || '', /tensioner/, 'arrow and enter open a result');
  await b.ev(`document.activeElement.blur(); ${X}.select('crankshaft')`); await wait(200); assert.equal((await st()).part, 'crankshaft'); await press('Escape'); assert.equal((await st()).part, null, 'escape closes the part');
});
test('the order is shown bolt by bolt', async () => {
  for (const [dir, step] of [['on', 29], ['off', 28]]) { await load(`?mode=guide&dir=${dir}&step=${step}`); await wait(500); // the cylinder head and its ten bolts
    assert.ok(await b.ev(`(() => { const x = [...document.querySelectorAll('button')].find(x => /bolt by bolt/i.test(x.innerText)); x?.click(); return !!x; })()`), 'the control is there');
    const seen = []; for (let k = 0; k < 90 && seen.length < 10; k++) { const n = await b.ev(`document.querySelector('.plan .bolt.now')?.dataset.n || ''`); if (n && n !== seen.at(-1)) seen.push(n); await wait(100); }
    assert.deepEqual(seen, [...Array(10)].map((_, k) => String(k + 1)), dir + ': bolts light up one after the other'); assert.equal(await b.ev(`${X}.errors.length`), 0); }
});
test('reduced motion: the camera and steps change at once', async () => {
  await b.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await load('?mode=guide'); assert.equal(await b.ev(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
  await press('ArrowRight'); await wait(250); const s = (await st()).step; assert.equal(Math.round(s * 100) / 100, 1); await b.cdp('Emulation.setEmulatedMedia', { features: [] });
});
