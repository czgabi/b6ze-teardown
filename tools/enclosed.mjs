// Finds the parts that cannot be seen from outside the assembled engine and writes src/app/enclosed.json;
// and the direction from which each step's parts are best seen, for "Follow the work": src/app/stepviews.json.
// The cameras of the jobs, where more parts stay on the engine: tools/job-views.mjs.
// Run after the geometry changes: npm run page && node tools/enclosed.mjs && npm run page
import { writeFileSync } from 'node:fs'; import { open } from './browser.mjs';
// counting visible pixels picks a flat plate's edge, and looks at the rod caps from their dark side: these are set by eye
const BY_HAND = {flywheel: [0.8, 0.36, 0.48], end_plate: [0.8, 0.36, 0.48], rear_seal: [0.8, 0.36, 0.48], rods: [-0.42, -0.62, 0.66], pickup: [0.1, -0.55, 0.83]};
const root = new URL('../', import.meta.url), b = await open(new URL('index.html?all=1&quality=0', root).href, { width: 900, height: 700, gpu: true });
try { await b.until('window.__exhibit && window.__exhibit.ready', 60000); const r = await b.ev('window.__exhibit.seen(220, 1400)'); const slit = Object.entries(r.seen).filter(x => x[1] < 130).map(x => x[0]); r.hidden.push(...slit); // under 130 of 430 million sampled pixels: a glimpse through a slit
  writeFileSync(new URL('src/app/enclosed.json', root), JSON.stringify(r.hidden) + '\n'); console.log(r.hidden.length, 'parts are out of sight:', r.hidden.join(' ')); console.log('barely seen:', Object.entries(r.seen).filter(x => x[1] >= 130 && x[1] < 600).sort((a, b) => a[1] - b[1]).map(x => x.join(' ')).join(', ')); const v = await b.ev('window.__exhibit.planViews()'); writeFileSync(new URL('src/app/stepviews.json', root), JSON.stringify({ ...Object.fromEntries(Object.entries(v).map(([k, o]) => [k, o.dir])), ...BY_HAND }) + '\n'); console.log('share of each step\'s parts in clear view (average, least):', Object.entries(v).map(([k, o]) => `${k} ${o.seen} ${o.least}`).join(', ')); } finally { await b.close(); }
