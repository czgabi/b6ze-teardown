// Finds the parts that cannot be seen from outside the assembled engine and writes src/app/enclosed.json.
// Run after the geometry changes: npm run page && node tools/enclosed.mjs && npm run page
import { writeFileSync } from 'node:fs'; import { open } from './browser.mjs';
const root = new URL('../', import.meta.url), b = await open(new URL('index.html?all=1&quality=0', root).href, { width: 900, height: 700, gpu: true });
try { await b.until('window.__exhibit && window.__exhibit.ready', 60000); const r = await b.ev('window.__exhibit.seen(220, 1400)'); const slit = Object.entries(r.seen).filter(x => x[1] < 130).map(x => x[0]); r.hidden.push(...slit); // under 130 of 430 million sampled pixels: a glimpse through a slit
  writeFileSync(new URL('src/app/enclosed.json', root), JSON.stringify(r.hidden) + '\n'); console.log(r.hidden.length, 'parts are out of sight:', r.hidden.join(' ')); console.log('barely seen:', Object.entries(r.seen).filter(x => x[1] >= 130 && x[1] < 600).sort((a, b) => a[1] - b[1]).map(x => x.join(' ')).join(', ')); } finally { await b.close(); }
