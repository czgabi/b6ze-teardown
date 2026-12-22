// Where the camera looks while a step plays: at the pieces that move now, not at everything the step will touch.
import * as THREE from 'three';
const { min, max } = Math, LEAD = .9; // seconds: the camera sets off this long before the next group moves
export function makeFraming(stage) {
  const cache = new Map(), v = new THREE.Vector3(), e = new THREE.Vector3();
  // the place of a unit just before its move w, and half way along it
  const reach = (u, w) => { const p = u.windows.filter(o => o.m.step < w.m.step || (o.m.step === w.m.step && o.a < w.a)).reduce((a, o) => a.map((x, k) => x + o.m.vec[k]), u.home), b = new THREE.Box3().setFromCenterAndSize(v.set(...p), e.set(...[0, 1, 2].map(k => u.R.reduce((a, r, j) => a + Math.abs(r[k]) * u.size3[j], 0)))), far = Math.hypot(...w.m.vec), t = min(.5, 90 / max(1, far)); return b.union(b.clone().translate(v.set(...w.m.vec).multiplyScalar(t))); };
  // step -> [{ a, b, box }] in order of time; pieces that move together, or close to each other, share a stop. end = when the last piece is clear and only the way to the bench is left
  function stops(i) { const key = `${i} ${stage.direction}`; let r = cache.get(key); if (r) return r; const L = []; let end = i;
    for (const u of stage.units) { for (const w of u.windows) if (w.m.step === i) { L.push({ a: w.a, b: w.b, box: reach(u, w) }); end = max(end, w.b); } for (const o of [...u.fx, ...(u.flexes || [])]) if (o.a >= i && o.b <= i + 1) end = max(end, o.d ?? o.b); for (const x of u.ins) if (x.fix) for (const s of x.fix.segs) if (s.a >= i && s.b <= i + 1) end = max(end, s.b); }
    L.sort((p, q) => p.a - q.a); const out = [], len = b => b.getSize(e).length();
    for (const m of L) { const g = out.at(-1), both = g && g.box.clone().union(m.box); if (g && (m.a < g.b - 1e-6 || len(both) < max(300, 1.35 * max(len(g.box), len(m.box))))) { g.box = both; g.b = max(g.b, m.b); } else out.push({ ...m, box: m.box.clone() }); }
    cache.set(key, r = { list: out, end }); return r; }
  return { stops, forget: () => cache.clear(),
    boxAt(i, A) { const { list } = stops(i); if (!list.length) return null; const lead = LEAD / stage.seconds(i); if (stage.direction === 'on') return (list.find(g => g.b >= A - lead) || list.at(-1)).box; return ([...list].reverse().find(g => g.a <= A + lead) || list[0]).box; },
    // nothing left to see in this step: every piece is clear, and those still on the way to the bench are outside the picture
    idle(i, A, cam, right = 1) { if (A <= stops(i).end || A >= i + 1) return false; for (const u of stage.units) for (const w of u.windows) if (w.m.step === i && w.glide && A < w.b + w.glide) { const x = u.lead; v.fromArray(x.lo).add(e.fromArray(x.hi)).multiplyScalar(.5).applyMatrix4(x.world).project(cam); if (Math.abs(v.y) < 1.05 && v.x > -1.05 && v.x < right && v.z < 1) return false; } return true; } };
}
