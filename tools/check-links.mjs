// Requests every cited URL and writes research/checks/link_check.json. Different sites run in parallel; requests to one site stay 2.5 s apart.
// 403/429 means the site refuses scripts, not that the link is dead. URLs that already returned 200 are skipped unless --all is given.
// eBay refused automated access during research, so it is listed as unchecked and never requested.
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../parts.json', import.meta.url), 'utf8'));
const F = new URL('../research/checks/link_check.json', import.meta.url), old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
const urls = new Set(); const walk = o => { if (o && typeof o === 'object') { for (const k of ['url', 'page_url']) if (/^https?:/.test(o[k] || '')) urls.add(o[k].split('#')[0]); Object.values(o).forEach(walk); } }; walk(d);
const res = {}, hosts = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
for (const u of urls) {
  const h = new URL(u).host;
  if (h.endsWith('ebay.com')) res[u] = 'not requested: site refuses scripts';
  else if (old[u] === 200 && !process.argv.includes('--all')) res[u] = 200;
  else (hosts[h] ||= []).push(u);
}
await Promise.all(Object.values(hosts).map(async list => {
  let refused = 0;
  for (const [i, u] of list.entries()) {
    if (refused >= 2) { res[u] = 'not requested: site refused 2 in a row'; continue; }
    if (i) await sleep(2500);
    try { const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'link-checker/1.0' } }); res[u] = r.status; await r.body?.cancel(); } catch (e) { res[u] = 'error: ' + (e.cause?.code || e.name); }
    refused = [403, 429].includes(res[u]) ? refused + 1 : 0;
  }
}));
const sorted = Object.fromEntries(Object.entries(res).sort(([a], [b]) => a < b ? -1 : 1));
fs.writeFileSync(F, JSON.stringify(sorted, null, 1) + '\n');
const t = {}; for (const s of Object.values(sorted)) t[s] = (t[s] || 0) + 1; console.log(t);
for (const [u, s] of Object.entries(sorted)) if (s !== 200 && !/ebay/.test(u)) console.log(s, u);
