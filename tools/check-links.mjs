// Requests every cited URL once, politely, and writes research/link_check.json. 403/429 means the site refuses scripts, not that the link is dead.
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../parts.json', import.meta.url), 'utf8'));
const urls = new Set(); const walk = o => { if (o && typeof o === 'object') { if (typeof o.url === 'string') urls.add(o.url.split('#')[0]); Object.values(o).forEach(walk); } }; walk(d);
const res = {}, last = {};
for (const u of [...urls].filter(u => /^https?:/.test(u)).sort()) {
  const h = new URL(u).host, wait = (last[h] || 0) + 2500 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); last[h] = Date.now();
  try { const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'link-checker/1.0' } }); res[u] = r.status; await r.body?.cancel(); } catch (e) { res[u] = 'error: ' + (e.cause?.code || e.name); }
}
fs.writeFileSync(new URL('../research/link_check.json', import.meta.url), JSON.stringify(res, null, 1) + '\n');
const t = {}; for (const s of Object.values(res)) t[s] = (t[s] || 0) + 1; console.log(t);
for (const [u, s] of Object.entries(res)) if (s !== 200) console.log(s, u);
