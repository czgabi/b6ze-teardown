// The engine on stage: instanced meshes, where every instance is now, and how it is shown (solid, ghost, hidden, tinted).
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh';
import { decode } from './pack.mjs'; import * as mat from './material.js'; import { movesFor } from '../moves.mjs'; import { STEPS } from '../teardown.mjs';
import { clusterUnits, planLayout, boxOf, FASTENER } from '../layout.mjs'; import { planExplode } from './explode.mjs'; import { FLOOR } from './studio.js'; import { mul } from '../pose.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const GLIDE = 1.35, QI = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export const stepSeconds = i => { const n = new Set(STEPS[i].parts.map(p => p.phase)).size; return 1.0 + .8 * (n + GLIDE); };

export function makeStage(scene, { D, pose, records }) {
  const parts = new Map(), inst = [], ims = []; let units = [], groups = new Map(), th = 0, over = null, apart = 0, explode = 0, plan = null, version = 0; const root = new THREE.Group(); scene.add(root);
  const BLOCK = { lo: [D.cylX[0] - 58, -100], hi: [D.cylX[3] + 61, 100] };

  function addModule(bytes) {
    const man = decode(bytes), geo = {};
    for (const [k, m] of Object.entries(man.meshes)) { const nfb = new THREE.InterleavedBuffer(m.nf, 4); geo[k] = { m, index: new THREE.BufferAttribute(m.index, 1), position: new THREE.BufferAttribute(m.position, 3), normal: new THREE.InterleavedBufferAttribute(nfb, 3, 0, true), fin: new THREE.InterleavedBufferAttribute(nfb, 1, 3, false), bvh: null };
      const cnt = [0, 0, 0, 0, 0, 0]; for (let i = 3; i < m.nf.length; i += 4) cnt[mat.familyIndex(m.nf[i])]++; geo[k].family = cnt.indexOf(Math.max(...cnt)); }
    for (const [id, rows] of Object.entries(man.parts)) { if (parts.has(id)) { console.warn('part built twice, second copy ignored:', id); continue; }
      const P = { id, meshes: [], inst: [], moving: rows.some(r => r.mot), solid: 1, ghost: 0, show: 1, want: 'solid', tint: null, mark: 0, tone: Math.round(hash(id) * 31) }; parts.set(id, P); const by = new Map(); rows.forEach(r => (by.get(r.mesh) || by.set(r.mesh, []).get(r.mesh)).push(r));
      for (const [key, list] of by) { const s = geo[key], g = new THREE.BufferGeometry(); g.setIndex(s.index); g.setAttribute('position', s.position); g.setAttribute('normal', s.normal); g.setAttribute('fin', s.fin); const n = list.length;
        g.setAttribute('iTint', new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true)); g.setAttribute('iFlag', new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
        const im = new THREE.InstancedMesh(g, mat.solid, n); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.customDepthMaterial = mat.depth; im.layers.enable(2); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData = { id, src: s, tris: s.m.t }; root.add(im); ims.push(im);
        const gh = new THREE.InstancedMesh(g, mat.ghost, n); gh.instanceMatrix = im.instanceMatrix; gh.frustumCulled = false; gh.visible = false; gh.renderOrder = 5; root.add(gh); P.meshes.push({ im, gh, src: s, family: s.family });
        list.forEach((r, k) => { const M0 = pose(r, 0), b = boxOf(M0, s.m.lo, s.m.hi), x = { id, P, im, k, row: r, mot: r.mot, lo: s.m.lo, hi: s.m.hi, M: M0, home: b, src: s, world: new THREE.Matrix4(), key: null }; x.moves = movesFor({ id, cz: (b.lo[2] + b.hi[2]) / 2, localY: (s.m.lo[1] + s.m.hi[1]) / 2, c: r.mot?.c }, D.tilt); inst.push(x); P.inst.push(x); }); } }
  }

  // once all geometry is in: floor places, timing of every move, explode offsets
  function finish() {
    units = clusterUnits(inst); plan = planLayout(units, { keep: BLOCK, floorY: FLOOR, steps: STEPS.length }); schedule();
    for (const x of inst) { const dirKey = x.moves.length ? x.moves.map(m => m.vec.map(v => Math.sign(Math.round(v))).join('')).join('|') : '', key = x.id + '|' + dirKey; x.gkey = key; const g = groups.get(key) || groups.set(key, { key, id: x.id, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], moves: x.moves }).get(key); x.home.lo.forEach((v, k) => { g.lo[k] = Math.min(g.lo[k], v); g.hi[k] = Math.max(g.hi[k], x.home.hi[k]); }); }
    const off = planExplode([...groups.values()], D.tilt); for (const x of inst) x.ex = off.get(x.gkey);
    refreshFlags(); apply(true); return plan;
  }
  function schedule() {
    const phases = STEPS.map(s => [...new Set(s.parts.map(p => p.phase))].sort((a, b) => a - b)), count = new Map(); units.forEach(u => count.set(u.id + u.step, (count.get(u.id + u.step) || 0) + 1));
    for (const u of units) { const x0 = inst[u.members[0]], n = count.get(u.id + u.step), single = u.members.length === 1 || u.id === 'valve_keepers';
      u.windows = x0.moves.map((m, j) => { const P = phases[m.step], i = P.indexOf(m.phase), T = P.length + GLIDE; let turn = 0;
        if (!m.stay && n >= 3 && (single || u.members.length < 4)) { const order = STEPS[m.step].parts.find(p => p.id === u.id && p.order)?.order;
          if (order) { const rows = order.length, mates = units.filter(w => w.id === u.id && w.step === u.step).sort((a, b) => a.home[2] - b.home[2]), per = order[0].length, r = Math.min(rows - 1, Math.floor(mates.indexOf(u) / per)), row = mates.slice(r * per, r * per + per).sort((a, b) => a.home[0] - b.home[0]); turn = ((order[r][row.indexOf(u)] || 1) - 1) / (rows * per - 1); }
          else turn = clamp((Math.round(u.home[0] / 20) * 20 + 60) / 380); }
        const spread = turn || (!m.stay && n >= 3) ? .5 : 0, a = i + turn * spread, b = a + 1 - spread; return { m, a: m.step + a / T, b: m.step + b / T, glide: GLIDE / T, last: j === x0.moves.length - 1 }; });
      const ax = u.rest.axes, R = u.R, M = new THREE.Matrix4(), F = new THREE.Matrix4(); // rest rotation relative to home: F * R^T
      const mx = (c) => new THREE.Matrix4().makeBasis(...c.map(a => new THREE.Vector3(...a))); F.copy(mx(ax)); M.copy(mx(R)).transpose(); u.q = new THREE.Quaternion().setFromRotationMatrix(F.multiply(M)); if (u.q.w < 0) u.q.set(-u.q.x, -u.q.y, -u.q.z, -u.q.w);
      u.members.forEach(i => inst[i].unit = u); u.state = NaN; }
  }

  const cen = [D.cylX[1] + D.pitch / 2, 0];
  // where a unit is at teardown time `A`: centre position in v, rotation in q. Returns a cheap key that changes only when it moves.
  function unitAt(u, A, v, q) {
    v.fromArray(u.home); q.copy(QI); let key = 0;
    for (const w of u.windows) { if (A <= w.a) break; const t = clamp((A - w.a) / (w.b - w.a)); key += t; const e = w.last ? Math.pow(t, 1.7) : ease(t); v.x += w.m.vec[0] * e; v.y += w.m.vec[1] * e; v.z += w.m.vec[2] * e;
      if (w.last && A > w.b) { const g = clamp((A - w.b) / w.glide); key += g; if (g >= 1) { v.fromArray(u.rest.pos); q.copy(u.q); return key; }
        // round the engine, not through it: interpolate angle and radius about its vertical axis, and rise a little first
        const [px, py, pz] = [v.x, v.y, v.z], T = u.rest.pos, r0 = Math.hypot(px - cen[0], pz - cen[1]), r1 = Math.hypot(T[0] - cen[0], T[2] - cen[1]), a1 = Math.atan2(T[2] - cen[1], T[0] - cen[0]); let a0 = r0 < 120 ? a1 : Math.atan2(pz - cen[1], px - cen[0]); if (r0 < 120 && r0 > 1) a0 = Math.atan2(pz - cen[1], px - cen[0]);
        let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const e = ease(g), swing = Math.abs(da) / Math.PI, rr = r0 + (r1 - r0) * e + Math.max(0, 430 + 180 * swing - Math.min(r0, r1) * .6) * Math.sin(Math.PI * e) * (.25 + .75 * swing), a = a0 + da * ease(clamp(g * 1.05));
        const k = ease(clamp(g / .45)), s = 1.7 * (w.glide / (w.b - w.a)) * .45 * g * (1 - .5 * g), y = py + (T[1] - py) * Math.pow(e, 1.25) + 60 * Math.sin(Math.PI * Math.min(1, g * 1.15)) * (1 - g);
        v.set((px + w.m.vec[0] * s) * (1 - k) + (cen[0] + Math.cos(a) * rr) * k, (py + w.m.vec[1] * s) * (1 - k) + y * k, (pz + w.m.vec[2] * s) * (1 - k) + (cen[1] + Math.sin(a) * rr) * k);
        const near = ease(clamp((g - .55) / .45)); v.x += (T[0] - v.x) * near; v.z += (T[2] - v.z) * near; q.copy(QI).slerp(u.q, ease(clamp(g * 1.15 - .05))); } }
    return key;
  }

  let changed = new Set(), belt = null;
  function apply(force) {
    changed.clear(); const pos = new THREE.Vector3(), q = new THREE.Quaternion(), done = new Map();
    for (const x of inst) { const u = x.unit; let key = apart > 0 && u ? done.get(u) : 0; if (apart > 0 && u && key === undefined) { key = unitAt(u, apart, u.v ||= new THREE.Vector3(), u.rot ||= new THREE.Quaternion()); done.set(u, key); }
      const live = x.mot && (th !== 0 || over || belt), k = `${key || 0}|${x.ex && explode ? explode : 0}|${live ? th + '|' + (over?.camTheta ?? '') + '|' + (belt ? belt.tick : '') : 0}`; if (!force && k === x.key) continue; x.key = k;
      let M = live ? (belt && x.mot.t === 'belt' ? mul(belt.at(x.mot.i), x.row.at || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) : pose(x.row, th, over)) : x.M; x.world.fromArray(M);
      if (key) { m1.makeRotationFromQuaternion(u.rot).setPosition(u.v); m2.makeTranslation(-u.home[0], -u.home[1], -u.home[2]); x.world.premultiply(m1.multiply(m2)); }
      if (explode && x.ex) { const e = x.world.elements; e[12] += x.ex[0] * explode; e[13] += x.ex[1] * explode; e[14] += x.ex[2] * explode; }
      x.world.toArray(x.im.instanceMatrix.array, x.k * 16); changed.add(x.im); }
    for (const im of changed) im.instanceMatrix.needsUpdate = true; if (changed.size) version++; return changed.size > 0;
  }

  // --- how parts are shown ---
  let cutKeep = true;
  function refreshFlags() { for (const P of parts.values()) writeFlags(P); }
  function writeFlags(P) { const sh = P.show, t = P.tint; for (const { im, gh, family } of P.meshes) { const F = im.geometry.attributes.iFlag, T = im.geometry.attributes.iTint; for (let i = 0; i < im.count; i++) { F.array.set([P.mark * 255, cutKeep && P.moving ? 0 : 255, Math.min(255, family * 32 + P.tone), sh * 255], i * 4); T.array.set(t || [0, 0, 0, 0], i * 4); } F.needsUpdate = T.needsUpdate = true; im.visible = sh > .003; gh.visible = P.want === 'ghost' ? sh < .997 : P.ghostOut > .003 && sh < .997; if (P.mark) im.layers.enable(1); else im.layers.disable(1); if (P.mark && gh.visible) gh.layers.enable(1); else gh.layers.disable(1); } }
  // wanted: id -> 'solid' | 'ghost' | 'hidden'
  function setLook(wanted, instant) { for (const P of parts.values()) { const w = wanted(P.id); if (w !== P.want) { P.ghostOut = P.want === 'ghost' || w === 'ghost' ? 1 : 0; P.want = w; if (instant) P.show = w === 'solid' ? 1 : 0; writeFlags(P); } } }
  function fade(dt) { let busy = false; for (const P of parts.values()) { const goal = P.want === 'solid' ? 1 : 0; if (P.show === goal) { if (P.ghostOut && P.want !== 'ghost') { P.ghostOut = 0; writeFlags(P); busy = true; } continue; } const d = goal - P.show; P.show = Math.abs(d) < .02 || !dt ? goal : clamp(P.show + Math.sign(d) * dt / .38); writeFlags(P); busy = true; } return busy; }
  function setMarks(sel, hover) { let ch = false; for (const P of parts.values()) { const m = P.id === sel ? 1 : P.id === hover ? .6 : 0; if (m !== P.mark) { P.mark = m; writeFlags(P); ch = true; } } return ch; }
  function setTint(f) { for (const P of parts.values()) { P.tint = f ? f(P.id) : null; writeFlags(P); } }
  function setCut(on, plane, keep) { mat.shared.uCutOn.value = on ? 1 : 0; if (plane) mat.shared.uCut.value.copy(plane); if (keep !== cutKeep) { cutKeep = keep; refreshFlags(); } const m = on ? mat.solidCut : mat.solid; for (const im of ims) im.material = m; }

  // --- measuring and picking ---
  const box = new THREE.Box3(), tb = new THREE.Box3();
  function bounds(ids, target = new THREE.Box3()) { target.makeEmpty(); for (const id of ids || parts.keys()) { const P = parts.get(id); if (!P || (!ids && P.want === 'hidden')) continue; for (const x of P.inst) target.union(tb.set(v1.fromArray(x.lo), box.max.fromArray(x.hi)).applyMatrix4(x.world)); } return target; }
  const bvh = s => { if (!s.bvh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', s.position); g.setIndex(s.index.clone()); s.bvh = new MeshBVH(g, { indirect: false }); s.bvhGeo = g; } return s.bvh; };
  const inv = new THREE.Matrix4(), lr = new THREE.Ray(), hitBox = new THREE.Box3(), hp = new THREE.Vector3();
  function pick(ray, onlySolid = true) { let best = null; const cut = mat.shared.uCutOn.value > .5, pl = mat.shared.uCut.value;
    for (const x of inst) { const P = x.P; if (P.want === 'hidden' || (onlySolid && P.want !== 'solid')) continue; inv.copy(x.world).invert(); lr.copy(ray).applyMatrix4(inv); hitBox.min.fromArray(x.lo); hitBox.max.fromArray(x.hi); if (!lr.intersectBox(hitBox, hp)) continue; if (best && !hitBox.containsPoint(lr.origin) && hp.applyMatrix4(x.world).distanceTo(ray.origin) > best.distance) continue;
      const clip = cut && !(cutKeep && P.moving), hits = clip ? bvh(x.src).raycast(lr, THREE.DoubleSide) : [bvh(x.src).raycastFirst(lr, THREE.DoubleSide)];
      for (const h of hits) { if (!h) continue; const p = h.point.clone().applyMatrix4(x.world); if (clip && p.x * pl.x + p.y * pl.y + p.z * pl.z > pl.w) continue; const d = p.distanceTo(ray.origin); if (!best || d < best.distance) best = { distance: d, point: p, id: x.id, inst: x }; } }
    return best; }
  function warm() { const next = inst.find(x => !x.src.bvh); if (next) bvh(next.src); return !!next; }

  return { root, parts, inst, addModule, finish, apply, bounds, pick, warm, bvh, setLook, fade, setMarks, setTint, setCut, unitAt, FASTENER,
    get plan() { return plan; }, get units() { return units; }, get version() { return version; }, get tris() { let t = 0; for (const im of ims) if (im.visible) t += im.userData.tris * im.count; return t; }, get draws() { return ims.filter(i => i.visible).length; },
    set th(v) { th = v; }, get th() { return th; }, set over(o) { over = o; }, get over() { return over; }, set apart(a) { apart = a; }, get apart() { return apart; }, set explode(e) { explode = e; }, get explode() { return explode; }, set belt(b) { belt = b; }, get belt() { return belt; } };
}
