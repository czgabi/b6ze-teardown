// Opens the built page once and fails if a part is missing or anything is logged as an error. Usage: node tools/smoke.mjs [page.html]
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import { open } from './browser.mjs';
const f = path.resolve(process.argv[2] || 'index.html'), want = JSON.parse(fs.readFileSync('parts.json', 'utf8')).parts.length, b = await open(pathToFileURL(f).href + '?quality=0', { width: 1000, height: 640 }); let bad = [];
try { await b.until('window.__exhibit?.ready', 240000); const got = await b.ev('app.stage.parts.size'), views = await b.ev('__exhibit.page().all'); if (got !== want) bad.push(`${got} of ${want} parts`);
  for (const v of views) { await b.ev(`__exhibit.openView(${JSON.stringify(v)}),null`); const e = await b.ev('__exhibit.page().error'); if (e) bad.push(`${v}: ${e}`); } bad.push(...b.errors, ...await b.ev('__exhibit.errors')); console.log(`${got} parts, ${views.length} pages opened`);
} catch (e) { bad.push(e.message, ...b.errors); } await b.close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
