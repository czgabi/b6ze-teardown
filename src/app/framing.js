// Where the camera looks while a step plays: at the pieces that move now, not at everything the step will touch.
import * as THREE from 'three';
const { min, max } = Math, LEAD = .9, STAY = 2.2; // seconds: the camera sets off this long before the next group moves; a stop shorter than STAY joins the next one
// steps where the same work is done four times over: the camera stays with cylinder 1, which plays slowly, and does not try to show all four
const ONE = new Set(['piston_strip', 'guides', 'valve_springs']);
export function makeFraming(stage, steps = []) {
  const cache = new Map(), v = new THREE.Vector3(), e = new THREE.Vector3();
  // the place of a unit just before its move w, and half way along it
  const reach = (u, w) => { const p = u.windows.filter(o => o.m.step < w.m.step || (o.m.step === w.m.step && o.a < w.a)).reduce((a, o) => a.map((x, k) => x + o.m.vec[k]), u.home), b = new THREE.Box3().setFromCenterAndSize(v.set(...p), e.set(...[0, 1, 2].map(k => u.R.reduce((a, r, j) => a + Math.abs(r[k]) * u.size3[j], 0)))), far = Math.hypot(...w.m.vec), t = min(.5, 90 / max(1, far)); return b.union(b.clone().translate(v.set(...w.m.vec).multiplyScalar(t))); };
  // step -> [{ a, b, box }] in order of time; pieces that move together, or close to each other, share a stop. end = when the last piece is clear and only the way to the bench is left
  function stops(i) { const key = `${i} ${stage.direction}`; let r = cache.get(key); if (r) return r; let L = []; let end = i;
    for (const u of stage.units) { for (const w of u.windows) if (w.m.step === i) { L.push({ a: w.a, b: w.b, id: u.id, x: u.home[0], box: reach(u, w) }); end = max(end, w.b); } for (const o of [...u.fx, ...(u.flexes || [])]) if (o.a >= i && o.b <= i + 1) end = max(end, o.d ?? o.b); for (const x of u.ins) if (x.fix) for (const s of x.fix.segs) if (s.a >= i && s.b <= i + 1) end = max(end, s.b); }
    if (ONE.has((stage.line?.steps || steps)[i]?.id)) { const one = L.filter(m => Math.abs(m.x) < 50), c = one[0]?.box.getCenter(new THREE.Vector3()); if (one.length) L = one.filter(m => m.box.distanceToPoint(c) < 130); }
    L.sort((p, q) => p.a - q.a); const out = [], len = b => b.getSize(e).length();
    // one after the other along a row: the camera walks along with them, some at a time. All at once, or back and forth across the engine: the whole group
    const sec = stage.seconds(i), join = (g, m) => { g.box.union(m.box); g.b = max(g.b, m.b); g.last = m.a; g.n++; };
    for (const m of L) { const g = out.at(-1), both = g && g.box.clone().union(m.box); if (g && ((m.a - g.last) * sec < .06 && m.a < g.b - 1e-6 || len(both) < max(300, (g.id === m.id ? 1.35 : 1.12) * max(len(g.box), len(m.box))))) join(g, m); else out.push({ ...m, n: 1, last: m.a, box: m.box.clone() }); }
    for (let k = 0; k + 1 < out.length;) { const g = out[k], n = out[k + 1]; if (n.a < g.b - 1e-6 && (n.a - g.a) * sec < STAY) { const all = g.box.clone().union(n.box); if (g.id !== n.id && len(all) > 1.5 * len(n.box)) { n.a = g.a; out.splice(k, 1); continue; } g.box.copy(all); g.b = max(g.b, n.b); g.n += n.n; out.splice(k + 1, 1); } else k++; } // a small thing just before the real work does not widen the picture
    // a whole ring or row of bolts: first close to the first one, so that the tool and the bolt can be seen, then back for the rest
    for (let k = 0; k < out.length; k++) { const g = out[k], m = L.find(m => m.a >= g.a - 1e-6 && m.id === g.id); if (m && g.n >= 4 && (g.last - m.a) * sec > 3 && len(g.box) > 2.6 * len(m.box)) { out.splice(k, 0, { ...m, a: g.a, b: m.a + STAY / sec, box: m.box.clone().expandByScalar(35) }); g.a = m.a + (STAY + LEAD) / sec; k++; } }
    cache.set(key, r = { list: out, end }); return r; }
  return { stops, forget: () => cache.clear(),
    boxAt(i, A) { const { list } = stops(i); if (!list.length) return null; const lead = LEAD / stage.seconds(i); if (stage.direction === 'on') return (list.find(g => g.b >= A - lead) || list.at(-1)).box; return ([...list].reverse().find(g => g.a <= A + lead) || list[0]).box; },
    // nothing left to see in this step: every piece is clear, and those still on the way to the bench are outside the picture
    idle(i, A, cam, right = 1) { if (A <= stops(i).end || A >= i + 1) return false; for (const u of stage.units) for (const w of u.windows) if (w.m.step === i && w.glide && A < w.b + w.glide) { const x = u.lead; v.fromArray(x.lo).add(e.fromArray(x.hi)).multiplyScalar(.5).applyMatrix4(x.world).project(cam); if (Math.abs(v.y) < 1.05 && v.x > -1.05 && v.x < right && v.z < 1) return false; } return true; } };
}
