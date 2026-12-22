// Can every part leave the way the teardown says? Moves each part along its path in small steps and
// tests it against everything still in place. Usage: node tools/check-teardown.mjs [step_id ...]
import { crew, work } from './crew.mjs'; import { fileURLToPath } from 'node:url'; import { STEPS } from '../src/teardown.mjs';
const a = process.argv.slice(2), wi = a.indexOf('--worker'); const TOL = .15, S = [.01, .03, .06, .1, .16, .24, .34, .46, .6, .8, 1];
let scene; export async function run(steps, only) { const { loadScene, pose, worldBox, boxesTouch, overlap } = await import('../src/load.mjs'); const { movesFor } = await import('../src/moves.mjs'); const { D } = await import('../src/model/context.mjs'); const { Manifold } = await import('../src/model/lib.mjs'), ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const I = scene ||= loadScene(), M0 = I.map(x => pose(x, 0)), B0 = I.map((x, i) => worldBox(x, M0[i])); const mv = I.map((x, i) => movesFor({ id: x.id, cz: (B0[i].lo[2] + B0[i].hi[2]) / 2, localY: (x.bb.lo[1] + x.bb.hi[1]) / 2, c: x.mot?.c, end: x.mot?.end }, D.tilt)); const sh = (M, v) => { const o = M.slice(); o[12] += v[0]; o[13] += v[1]; o[14] += v[2]; return o; }, sb = (b, v) => ({ lo: b.lo.map((x, k) => x + v[k]), hi: b.hi.map((x, k) => x + v[k]) }); const seen = {}; let n = 0;
  for (const s of steps) { const phases = [...new Set(STEPS[s].parts.map(p => p.phase))].sort((x, y) => x - y);
    for (const ph of phases) { // offsets before this phase; parts whose last move is over are gone
      const off = I.map(() => [0, 0, 0]), gone = I.map(() => false), now = I.map(() => null);
      mv.forEach((L, i) => L.forEach((m, k) => { const before = m.step < s || (m.step === s && m.phase < ph); if (before) { m.vec.forEach((v, j) => off[i][j] += v); if (k === L.length - 1) gone[i] = true; } if (m.step === s && m.phase === ph) now[i] = m; }));
      const movers = I.map((_, i) => i).filter(i => now[i] && !now[i].flex && (!only || I[i].id === only)), rest = I.map((_, i) => i).filter(i => !now[i] && !gone[i]);
// big castings are cropped once to the space the part travels through: every later test is then cheap
      for (const i of movers) { const V = now[i].vec, a0 = sb(B0[i], off[i]), a1 = sb(a0, V), sw = { lo: a0.lo.map((x, k) => Math.min(x, a1.lo[k])), hi: a0.hi.map((x, k) => Math.max(x, a1.hi[k])) };
        for (const j of rest) { const bj = sb(B0[j], off[j]); if (!boxesTouch(sw, bj, .05)) continue; const k = I[i].id + ' hits ' + I[j].id; if (seen[k]?.v > 200) continue; const Mj = sh(M0[j], off[j]); let crop = null, empty = false;
          if (I[j].bb.t > 1500) { const lo = sw.lo.map(x => x - .5), hi = sw.hi.map(x => x + .5), w = I[j].solid.transform(Mj), box = Manifold.cube(hi.map((x, q) => x - lo[q])).translate(lo); crop = w.intersect(box); w.delete(); box.delete(); empty = crop.isEmpty(); }
          if (!empty) for (const f of S) { const v = V.map((x, q) => off[i][q] + x * f), bi = sb(B0[i], v); if (!boxesTouch(bi, bj, .05)) continue; n++; const o = crop ? overlap(I[i], sh(M0[i], v), { solid: crop }, ID) : overlap(I[i], sh(M0[i], v), I[j], Mj); if (o.v > 1 && o.d > TOL && !(seen[k]?.v >= o.v)) seen[k] = { ...o, f, step: STEPS[s].id }; }
          crop?.delete(); } } } }
  return { n, seen }; }
if (!process.argv[1].endsWith('check-teardown.mjs')) {} else if (wi >= 0) work(s => run([s])); else {
  const want = STEPS.map((_, i) => i).filter(i => !a.length || a.includes(STEPS[i].id)); const res = await crew(fileURLToPath(import.meta.url), [], want);
  const seen = Object.assign({}, ...res.map(r => r.seen)), L = Object.entries(seen).sort((p, q) => q[1].v - p[1].v); console.log(`${res.reduce((s, r) => s + r.n, 0)} checks over ${want.length} steps. Collisions deeper than ${TOL} mm on the way out:`); for (const [k, o] of L) console.log(`  [${o.step}] ${k}: ${o.v.toFixed(0)} mm3, depth ${o.d.toFixed(2)}, at ${Math.round(o.f * 100)}% of the move, near ${o.at.map(x => x.toFixed(0))}`); if (!L.length) console.log('  none'); }
