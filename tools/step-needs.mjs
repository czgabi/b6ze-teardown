// What has to come off before a part can? The 45 steps are one full strip, so "every earlier step" is the wrong answer for a single job.
// For each part in each step this puts EVERYTHING back on the engine, moves the part out the way the guide does, and records which parts are
// (way) in its path or (tool) where a straight socket has to sit on its bolts. (with): it is in the way too, but the guide takes both off in one
// move. A part that rides along with a bigger one (the valves with the head) and cannot leave from home gets (carry): the bigger one goes first.
// Only parts that the guide has already moved by then count: contact with a part that is still in place there is contact the guide accepts.
// The last move of a step is tested as far as the part has to go to clear its seat (its own length and 25 mm), not to where the guide parks it.
// Usage: node tools/step-needs.mjs [--print]    writes the block between the marks in src/jobs.mjs, or prints it.   --only step[,step]
import { fork } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { STEPS } from '../src/teardown.mjs';
const a = process.argv.slice(2), wi = a.indexOf('--worker'), here = fileURLToPath(import.meta.url), root = path.dirname(path.dirname(here));
const S = [.01, .03, .06, .1, .16, .24, .34, .46, .6, .8, 1], SOCKET = 60;
export async function run(steps) {
  const { loadScene, pose, worldBox, boxesTouch, overlap } = await import('../src/load.mjs'), { movesFor } = await import('../src/moves.mjs'), { D } = await import('../src/model/context.mjs'), { Manifold } = await import('../src/model/lib.mjs'), { makeCatalogue, whenUndone } = await import('../src/app/fixings.mjs');
  const thread = makeCatalogue(JSON.parse(fs.readFileSync(path.join(root, 'parts.json')))), ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], add = (p, q) => p.map((v, k) => v + q[k]), same = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])) < .5;
  const I = loadScene(), M0 = I.map(x => pose(x, 0)), B0 = I.map((x, i) => worldBox(x, M0[i])), mv = I.map((x, i) => movesFor({ id: x.id, cz: (B0[i].lo[2] + B0[i].hi[2]) / 2, localY: (x.bb.lo[1] + x.bb.hi[1]) / 2, c: x.mot?.c, end: x.mot?.end }, D.tilt));
  const sh = (M, v) => { const o = M.slice(); o[12] += v[0]; o[13] += v[1]; o[14] += v[2]; return o; }, sb = (b, v) => ({ lo: add(b.lo, v), hi: add(b.hi, v) });
  const isBefore = (m, s, ph) => m.step < s || (m.step === s && m.phase < ph), offAt = (i, s, ph) => mv[i].reduce((v, m) => isBefore(m, s, ph) ? add(v, m.vec) : v, [0, 0, 0]);
  // the first move of j that takes it away from where i is: that step is the one i has to wait for
  const parted = (i, j, s, ph) => { for (const m of mv[j]) { if (!isBefore(m, s, ph)) break; if (!same(offAt(j, m.step, m.phase + .5), offAt(i, m.step, m.phase + .5))) return m; } return null; };
  // parts that leave a step as one piece and are taken apart later: the biggest one speaks for all of them
  const cargo = new Map(); steps.forEach(s => { for (const m of STEPS[s].parts) { const G = I.map((x, i) => i).filter(i => mv[i].some(q => q.step === s && q.phase === m.phase && q.stay) && STEPS[s].parts.some(p => p.id === I[i].id && p.phase === m.phase && p.stay)); if (!G.some(i => mv[i].some(q => q.step > s))) continue; const v = q => mv[q].find(n => n.step === s && n.phase === m.phase).vec, L = G.filter(i => same(v(i), m.dir === 'valveUp' ? v(i) : v(G[0]))), vol = i => B0[i].hi.reduce((a, h, k) => a * (h - B0[i].lo[k]), 1), lead = I[L.reduce((a, i) => vol(i) > vol(a) ? i : a)].id; L.forEach(i => cargo.set(s + ':' + i, { lead, L })); } });
  const out = {}, note = (s, i, st, id, why, v) => { const me = STEPS[s].id + ':' + (cargo.get(s + ':' + i)?.lead || I[i].id), n = out[me] ??= {}, k = STEPS[st].id + ':' + id; if (k !== me && !(n[k]?.v >= v)) n[k] = { why, v }; };
  for (const s of steps) {
    for (const p of STEPS[s].parts) out[STEPS[s].id + ':' + p.id] ??= {};
    I.forEach((x, i) => { const L = mv[i].filter(m => m.step === s); if (!L.length) return; const C = cargo.get(s + ':' + i); if (C && C.lead !== x.id) out[STEPS[s].id + ':' + x.id] = { [STEPS[s].id + ':' + C.lead]: { why: 'with', v: 1e6 } }; const carried = mv[i].some(m => m.step < s), first = mv[i][0]; let off = [0, 0, 0];
      const carry = v => note(s, i, first.step, x.id, 'carry', v);
      if (carried && L.some(m => m.flex)) carry(1e6); // something that has to bend or spread needs room: take the guide's word
      for (const m of L) { const d = Math.hypot(...m.vec), who = C ? C.L : [i], ext = [0, 1, 2].reduce((t, k) => t + Math.abs(m.vec[k] / d) * (Math.max(...who.map(q => B0[q].hi[k])) - Math.min(...who.map(q => B0[q].lo[k]))), 0), V = m === L.at(-1) ? m.vec.map(q => q * Math.min(1, (ext + 25) / d)) : m.vec, a0 = sb(B0[i], off), a1 = sb(a0, V), sw = { lo: a0.lo.map((v, k) => Math.min(v, a1.lo[k])), hi: a0.hi.map((v, k) => Math.max(v, a1.hi[k])) }, tol = m.flex ? 1 : .15, least = m.flex ? 60 : 1;
        I.forEach((y, j) => { if (j === i || C?.L.includes(j) || !boxesTouch(sw, B0[j], .05)) return; const gone = parted(i, j, s, m.phase), mate = !gone && mv[j].some(q => q.step === s && q.phase === m.phase && same(q.vec, m.vec)); if (!gone && !carried && !mate) return;
          if (!gone && !mate && same(offAt(j, s, m.phase), offAt(i, s, L[0].phase))) return; // both still sit together: the guide accepts this contact
          let crop = null; if (y.bb.t > 1500) { const lo = sw.lo.map(v => v - .5), box = Manifold.cube(sw.hi.map((v, k) => v + .5 - lo[k])).translate(lo), w = y.solid.transform(M0[j]); crop = w.intersect(box); w.delete(); box.delete(); if (crop.isEmpty()) return crop.delete(); }
          let best = 0; for (const f of S) { const v = add(off, V.map(q => q * f)); if (!boxesTouch(sb(B0[i], v), B0[j], .05)) continue; const o = overlap(x, sh(M0[i], v), crop ? { solid: crop } : y, crop ? ID : M0[j]); if (o.v > least && o.d > tol && o.v > best) best = o.v; if (best > 300) break; } crop?.delete();
          if (best) { if (gone) note(s, i, gone.step, y.id, 'way', best); else if (mate) note(s, i, s, y.id, 'with', best); else carry(best); } });
        off = add(off, V); }
      const t = thread({ id: x.id, lo: x.bb.lo, hi: x.bb.hi }); if (!t || L[0].flex || whenUndone(x.id, L) === null) return; // a straight socket on the head, along the bolt's own axis
      const af = t.af || 12, r = af * .5775 + 2, lo = Math.max(0, t.head - (t.nut ? 6 : 5)), M = M0[i], c = (x.bb.lo[0] + x.bb.hi[0]) / 2, cz = (x.bb.lo[2] + x.bb.hi[2]) / 2, own = Manifold.cylinder(SOCKET, r, r, 24).rotate([-90, 0, 0]).translate([c, lo, cz]), tool = own.transform(M), bb = tool.boundingBox(), T = { lo: bb.min, hi: bb.max };
      I.forEach((y, j) => { if (y.id === x.id || !boxesTouch(T, B0[j], .05)) return; const gone = parted(i, j, s, L[0].phase); if (!gone) return; const w = y.solid.transform(M0[j]), o = w.intersect(tool), v = o.isEmpty() ? 0 : o.volume(); w.delete(); o.delete(); if (v > 40) note(s, i, gone.step, y.id, 'tool', v); }); own.delete(); tool.delete(); });
  }
  // work on the bench: with its carrier off the engine, only what came off with it can still be in the way
  for (const k in out) { const c = Object.keys(out[k]).find(n => out[k][n].why === 'carry'); if (c) { const [cs] = c.split(':'), [ks] = k.split(':'), st = STEPS.find(q => q.id === cs), on = new Set(st.parts.filter(p => p.stay).map(p => p.id)); for (const n of Object.keys(out[k])) { const [ns, ni] = n.split(':'); if (n !== c && ns !== ks && !(on.has(ni) && ns !== cs)) delete out[k][n]; } } }
  return out;
}
if (wi >= 0) process.send(await run(a[wi + 1].split(',').map(Number)), () => process.exit()); else if (process.argv[1] && path.resolve(process.argv[1]) === here) {
  const oi = a.indexOf('--only'), pick = oi >= 0 ? a[oi + 1].split(',') : null, want = STEPS.map((_, i) => i).filter(i => !pick || pick.includes(STEPS[i].id)), W = Math.min(3, want.length);
  const res = await Promise.all(Array.from({ length: W }, (_, w) => new Promise((ok, no) => { const c = fork(here, ['--worker', want.filter((_, i) => i % W === w).join()]); let r; c.on('message', m => r = m); c.on('exit', code => r ? ok(r) : no(new Error('worker failed, code ' + code))); })));
  const all = Object.assign({}, ...res), order = Object.keys(all).sort((p, q) => STEPS.findIndex(s => p.startsWith(s.id + ':')) - STEPS.findIndex(s => q.startsWith(s.id + ':')));
  const rows = order.map(k => { const n = Object.entries(all[k]).sort(); return `  '${k}': '${n.map(([q, { why }]) => `${why} ${q}`).join(', ')}',`; });
  const block = `// <needs> written by tools/step-needs.mjs, do not edit by hand\nexport const NEEDS = {\n${rows.join('\n')}\n};\n// </needs>`;
  if (a.includes('--print') || pick) console.log(a.includes('-v') ? order.map(k => k + '\n   ' + Object.entries(all[k]).map(([q, { why, v }]) => `${why} ${q} ${v.toFixed(0)}`).join('\n   ')).join('\n') : block);
  else { const f = path.join(root, 'src/jobs.mjs'), t = fs.readFileSync(f, 'utf8'), n = t.replace(/\/\/ <needs>[\s\S]*?\/\/ <\/needs>/, () => block); if (n === t && !t.includes(block)) throw new Error('no <needs> block in src/jobs.mjs'); fs.writeFileSync(f, n); console.log(`${order.length} parts in ${want.length} steps written to src/jobs.mjs`); }
}
