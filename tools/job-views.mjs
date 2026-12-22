// Where each step of a job is best seen from, with everything that the job leaves on the engine in place: src/app/jobviews.json, numbers into DIRS of main.js or a direction set by eye.
// Run after the geometry or jobs.mjs changes: npm run page && node tools/job-views.mjs && npm run page. With job ids: only those are done again.
import { readFileSync, writeFileSync } from 'node:fs'; import { open } from './browser.mjs';
// counting visible pixels picks a flat plate's edge or a dark side: these are set by eye. 'step' for every job, 'job/step' for one, 'step:part' where that part alone comes off
const BY_HAND = { flywheel: [.8, .36, .48], end_plate: [.8, .36, .48], rear_seal: [.8, .36, .48], rods: [-.42, -.62, .66], pickup: [.1, -.55, .83],
  'alternator:alternator_belt': [-.8, .3, -.5] /* the alternator stays and is slackened: look at its bolts */, plugs: [-.3, .8, .5] /* down into the wells */ };
const hand = (k, s) => BY_HAND[`${k}/${s.id}`] || BY_HAND[`${s.id}:${s.ids}`] || BY_HAND[s.id];
const root = new URL('../', import.meta.url), file = new URL('src/app/jobviews.json', root), old = JSON.parse(readFileSync(file)), b = await open(new URL('index.html?all=1&quality=0', root).href, { width: 900, height: 700, gpu: true });
try { await b.until('window.__exhibit && window.__exhibit.ready', 60000); const all = await b.ev('window.__exhibit.planKeys()'), want = process.argv.slice(2), keys = want.length ? all.filter(k => want.includes(k)) : all, out = {}, t = Date.now();
  for (const k of keys) { const v = (await b.ev(`window.__exhibit.planViews(['${k}'])`))[k]; out[k] = v.map(s => hand(k, s) || s.k); const poor = v.filter(s => s.least < .1 && !hand(k, s)); if (!k.startsWith('part:')) console.log(k, v.map(s => `${s.id} ${s.seen} ${s.least}`).join(', ')); else if (poor.length) console.log(k, 'hard to see:', poor.map(s => `${s.id} ${s.least}`).join(', ')); }
  writeFileSync(file, JSON.stringify(Object.fromEntries(all.filter(k => out[k] || old[k]).map(k => [k, out[k] || old[k]]))) + '\n'); console.log(`${keys.length} lists in ${((Date.now() - t) / 1000).toFixed(0)} s`); } finally { await b.close(); }
