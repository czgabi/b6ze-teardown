// Does a socket reach this bolt, how long must the extension be, and where can the handle swing? Rays against the real shapes as they stand at that moment.
import * as THREE from 'three'; import { BITE, poseUnit, poseMember } from './schedule.mjs';
const { PI, cos, sin, max, min, abs, hypot, round } = Math, v = new THREE.Vector3(), ray = new THREE.Ray(), lr = new THREE.Ray(), box = new THREE.Box3(), hp = new THREE.Vector3();
export const EXT = [0, 75, 150, 250];
// plain workshop sizes; only the hexagon comes from the engine's data
export function shapeOf(af, plug) { const big = af > 12; return { af, big, ro: plug ? 10.05 : af < 14 ? af * .5774 + 1.2 : af * .612 + 1.4, ri: af * .5774 + .25, len: plug ? 66 : big ? 38 : 27, ext: big ? 6.35 : 4.8, head: big ? 19 : 15, high: big ? 24 : 20, grip: big ? 12.6 : 10.6, bar: big ? 245 : 185, wrench: big ? 400 : 280 }; }
// where the socket sits on a bolt, in the bolt's own frame: mouth height along the outward axis
export function seatOf(f) { const k = f.ax[0] ? 0 : f.ax[1] ? 1 : 2, s = f.ax[k], x = f.x, top = s > 0 ? x.hi[k] : -x.lo[k]; const y = x.id === 'spark_plugs' ? 243 : f.d >= 11 && x.id === 'head_bolts' ? top * .3 : top * .42; return { k, s, y }; }
const basis = (a, e1, e2) => { e1.set(abs(a.y) > .8 ? 1 : 0, abs(a.y) > .8 ? 0 : 1, 0).addScaledVector(a, -(abs(a.y) > .8 ? a.x : a.y)).normalize(); e2.crossVectors(a, e1); }; // e1, e2, a: turning from e1 to e2 is anticlockwise seen from the head
export { basis };

export function makeFit({ inst, units, bvh, floor = -380 }) {
  const caches = new WeakMap(); let cache = new Map(), near = []; caches.set(units, cache);
  // everything round the bolt that is still there at time A (parts already on their way to the bench are ignored)
  function gather(f, A, o, a, R) { near.length = 0; const c = o.clone().addScaledVector(a, 110); for (const u of units) { const w = u.windows.at(-1); u.gone = w && A > w.b; u.now = u.gone ? 0 : poseUnit(u, A); }
    for (const x of inst) { const u = x.unit; if (x === f.x || (u && u.gone) || (u === f.u && f.loose)) continue; const M = new THREE.Matrix4().fromArray(x.M); if (u?.now) { if (poseMember(u, x)) M.multiply(new THREE.Matrix4().fromArray(x.loc)); M.premultiply(new THREE.Matrix4().fromArray(u.mat)); } box.min.fromArray(x.lo); box.max.fromArray(x.hi); const lo = box.min.clone(), hi = box.max.clone(); box.applyMatrix4(M); if (box.distanceToPoint(c) > R) continue; near.push({ x, W: box.clone(), inv: M.clone().invert(), b: new THREE.Box3(lo, hi) }); } }
  function free(o, d, far) { ray.origin.copy(o); ray.direction.copy(d); if (o.y + min(0, d.y) * far < floor + 8) return false; for (const n of near) { if (!n.W.containsPoint(o)) { const h = ray.intersectBox(n.W, hp); if (!h || h.distanceTo(o) > far) continue; } lr.copy(ray).applyMatrix4(n.inv); const h = bvh(n.x.src).raycastFirst(lr, THREE.DoubleSide); if (h && h.distance < far) return false; } return true; }
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), a = new THREE.Vector3(), o = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), M4 = new THREE.Matrix4();
  // -> { ok, E, phi (start of the swing, radians from e1), wrench } or { ok: false }
  const mem = f => { let c = cache.get(f.x); if (!c) cache.set(f.x, c = {}); return c; }; // kept per bolt, so a change of direction does not start again
  function fit(f, A, on) { const c = mem(f), slot = (on ? 'on' : 'off') + Math.floor(A); if (c[slot]) return c[slot]; if (!f.af) return c[slot] = { ok: false };
    const q = seatOf(f), S = shapeOf(f.af, f.x.id === 'spark_plugs'); M4.fromArray(f.x.M); if (f.x.unit) { if (poseUnit(f.x.unit, A)) M4.premultiply(new THREE.Matrix4().fromArray(f.x.unit.mat)); } o.set(...f.c); o.setComponent(q.k, q.y * q.s); o.applyMatrix4(M4); a.set(0, 0, 0).setComponent(q.k, q.s).transformDirection(M4); basis(a, e1, e2); gather(f, A, o, a, 330);
    const reach = (r, from, L) => { for (let i = 0; i < 16; i++) { const t = i * PI / 8; p.copy(o).addScaledVector(a, from).addScaledVector(e1, cos(t) * r).addScaledVector(e2, sin(t) * r); if (!free(p, a, L)) return false; } return true; };
    for (let i = 0; i < 6; i++) { const t = i * PI / 3; p.copy(o).addScaledVector(a, S.len + 1).addScaledVector(e1, cos(t) * 3.5).addScaledVector(e2, sin(t) * 3.5); d.copy(a).negate(); if (!free(p, d, S.len * .2 + 1)) return c[slot] = { ok: false }; } // a long stud end through the nut would meet the bottom of the socket
    if (!reach(S.ro + .15, 1.2, S.len + S.high + 4)) { // no room for the ratchet head right on the socket: with a slim extension there may be
      if (!reach(S.ro + .15, 1.2, S.len)) return c[slot] = { ok: false }; }
    // the handle: 36 directions, a clear run of one stroke is needed, with a little margin on both sides
    const side = abs(o.z) > 90 ? Math.sign(o.z) : 1, need = Math.ceil(BITE * 36) + 1; let best = null, col = -1;
    for (const E of EXT) { if (!reach(S.ext + 1, S.len + .5, E + S.high) || !reach(S.head + 1.5, S.len + E - .5, S.high + 1)) continue; if (col < 0) col = E;
      for (const wrench of on ? [true, false] : [false]) { const L = wrench ? S.wrench : S.bar, ok = []; for (let i = 0; i < 36; i++) { const t = i * PI / 18; d.copy(e1).multiplyScalar(cos(t)).addScaledVector(e2, sin(t)); n.crossVectors(a, d); let clear = true; for (const [h, l] of [[2, 0], [S.high - 2, 0], [S.high / 2, 9], [S.high / 2, -9]]) { p.copy(o).addScaledVector(a, S.len + E + h).addScaledVector(n, l); if (!free(p, d, L + 6)) { clear = false; break; } } ok.push(clear); }
        const can = []; for (let i = 0; i < 36; i++) { let run = true; for (let j = 0; j <= need && run; j++) run = ok[(i + j) % 36]; if (!run) continue; const t = (i + need / 2) * PI / 18; d.copy(e1).multiplyScalar(cos(t)).addScaledVector(e2, sin(t)); can.push({ ok: true, E, wrench, phi: (i + .5) * PI / 18, score: -.55 * d.x + .12 * d.y + .8 * d.z * side, handle: true }); }
        // the best one is walked through in steps of 2 degrees, so that not even a thin hose slips between the rays
        best = can.sort((p, q) => q.score - p.score).find(c => { for (let t = c.phi - .03; t < c.phi + BITE * 2 * PI + .04; t += .035) { d.copy(e1).multiplyScalar(cos(t)).addScaledVector(e2, sin(t)); n.crossVectors(a, d); for (let q = 0; q < 8; q++) { const g = S.grip + 1.4; p.copy(o).addScaledVector(a, S.len + E + S.high / 2 + g * sin(q * PI / 4)).addScaledVector(n, g * cos(q * PI / 4)); if (!free(p, d, L + 4)) return false; } } return true; }) || null;
        if (best) break; } if (best) break; }
    return c[slot] = best || { ok: true, E: max(0, col), phi: 0, handle: false, wrench: false }; }
  // may the socket slide straight from one bolt to the next once lifted by h?
  function way(f, g, A, S) { const key = 'w' + g.no + '|' + Math.floor(A), c = mem(f); if (c[key] !== undefined) return c[key]; const at = (f, out) => { const q = seatOf(f); M4.fromArray(f.x.M); if (f.x.unit && poseUnit(f.x.unit, A)) M4.premultiply(new THREE.Matrix4().fromArray(f.x.unit.mat)); out.set(...f.c); out.setComponent(q.k, q.y * q.s); out.applyMatrix4(M4); a.set(0, 0, 0).setComponent(q.k, q.s).transformDirection(M4); }; const P = new THREE.Vector3(), Q = new THREE.Vector3(), b = new THREE.Vector3(); at(f, P); b.copy(a); at(g, Q); if (b.dot(a) < .999) return c[key] = 0; const L = P.distanceTo(Q); if (L > 420) return c[key] = 0;
    gather(f, A, P.clone().lerp(Q, .5), a, 330); d.copy(Q).sub(P).normalize(); n.crossVectors(a, d); for (const h of [14, 40]) { let ok = true; for (const y of [1, S.len * .6]) for (const l of [-S.ro, S.ro]) { p.copy(P).addScaledVector(a, h + y).addScaledVector(n, l); if (!free(p, d, L)) ok = false; } if (ok) return c[key] = h; } return c[key] = 0; }
  return { fit, way, use(list) { units = list; if (!caches.has(list)) caches.set(list, new Map()); cache = caches.get(list); }, /* another timeline: other parts are in the way */ get near() { return near; }, clear: () => cache.clear() };
}
