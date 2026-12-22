// Lists parts that pass through each other. Usage: node tools/check-overlap.mjs [--at 0,90,...] [--only part_id,...] [--json file] [module ...]
// Angles are shared out over a few processes.
import { crew, work } from './crew.mjs'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const a = process.argv.slice(2), take = f => { const i = a.indexOf(f); return i < 0 ? null : a.splice(i, 2)[1]; }; const worker = take('--worker'), json = take('--json'), at = (take('--at') || '0').split(',').map(Number), only = take('--only')?.split(','); const TOL = .1;
let scene; export async function run(at, only, mods, first) {
  const { loadScene, pose, worldBox, boxesTouch, overlap } = await import('../src/load.mjs'); const I = scene ||= loadScene(mods.length ? mods : undefined), seen = {}; let n = 0;
  for (const th of at) { const M = I.map(x => pose(x, th)), B = I.map((x, i) => worldBox(x, M[i])), O = I.map((_, i) => i).sort((p, q) => B[p].lo[0] - B[q].lo[0]);
    for (let p = 0; p < O.length; p++) for (let q = p + 1; q < O.length && B[O[q]].lo[0] < B[O[p]].hi[0]; q++) { const i = Math.min(O[p], O[q]), j = Math.max(O[p], O[q]); if (only && !only.includes(I[i].id) && !only.includes(I[j].id)) continue; if (th !== first) { if (!I[i].mot && !I[j].mot) continue; const s = I[i].mot, t = I[j].mot; if (s && t && ['crank', 'rod', 'piston', 'cam', 'belt'].includes(s.t) && s.t === t.t && s.c === t.c && s.in === t.in) continue; } if (!boxesTouch(B[i], B[j], .02)) continue; n++;
      const o = overlap(I[i], M[i], I[j], M[j]); if (o.v > .5 && o.d > TOL) { const k = I[i].id + ' x ' + I[j].id, c = seen[k]; if (!c || o.v > c.v) seen[k] = { ...o, th, n: (c?.n || 0) + 1 }; else c.n++; } } }
  return { n, seen }; }
if (worker) work(t => run([t], only, a, at[0])); else {
  const res = await crew(fileURLToPath(import.meta.url), ['--at', at.join(), ...(only ? ['--only', only.join()] : []), ...a], at);
  const seen = {}; let n = 0; for (const r of res) { n += r.n; for (const [k, o] of Object.entries(r.seen)) { const c = seen[k]; if (!c) seen[k] = o; else { const t = c.n + o.n; if (o.v > c.v) seen[k] = o; seen[k].n = t; } } }
  const L = Object.entries(seen).sort((p, q) => q[1].v - p[1].v); console.log(`${n} pairs tested at ${at.length} angle(s). Overlaps deeper than ${TOL} mm:`); for (const [k, o] of L) console.log(`  ${k}: ${o.v.toFixed(1)} mm3, depth ${o.d.toFixed(2)}, near ${o.at.map(x => x.toFixed(0))}, crank ${o.th}, ${o.n} hits`); if (!L.length) console.log('  none'); if (json) fs.writeFileSync(json, JSON.stringify({ n, at, tol: TOL, seen }, null, 1)); }
