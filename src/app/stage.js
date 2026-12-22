// The engine on stage: instanced meshes, where every instance is now, and how it is shown (solid, ghost, hidden, tinted).
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh';
import { decode } from './pack.mjs'; import * as mat from './material.js'; import { movesFor } from '../moves.mjs'; import { STEPS } from '../teardown.mjs';
import { clusterUnits, planLayout, boxOf } from '../layout.mjs'; import { schedule, placeUnit, stepSeconds, numberUnits, orderFor, clamp } from './schedule.mjs'; import { planExplode } from './explode.mjs'; import { FLOOR } from './studio.js'; import { mul } from '../pose.mjs';

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), QI = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), I16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// a bolt drawn as part of a bigger part: turned about its own +Y, seat at y = 0
const boltLike = x => x.row.at && x.lo[1] < -8 && x.hi[1] > 1 && x.hi[1] < 25 && Math.abs((x.hi[0] - x.lo[0]) - (x.hi[2] - x.lo[2])) < .2 * (x.hi[0] - x.lo[0]) && x.hi[0] - x.lo[0] < 32;

export function makeStage(scene, { D, pose, quantity, orders }) {
  const problems = [], parts = new Map(), inst = [], ims = []; let units = [], totals = [], direction = 'off', groups = new Map(), th = 0, over = null, apart = 0, explode = 0, plan = null, version = 0, shade = 0, skip = false; const root = new THREE.Group(), ghostRoot = new THREE.Group(); scene.add(root, ghostRoot);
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
        const gh = new THREE.InstancedMesh(g, mat.ghost, n); gh.instanceMatrix = im.instanceMatrix; gh.frustumCulled = false; gh.visible = false; gh.renderOrder = 6; const gd = new THREE.InstancedMesh(g, mat.ghostDepth, n); gd.instanceMatrix = im.instanceMatrix; gd.frustumCulled = false; gd.visible = false; gd.renderOrder = 5; ghostRoot.add(gd, gh); P.meshes.push({ im, gh, gd, src: s, family: s.family });
        list.forEach((r, k) => { let M0; try { M0 = pose(r, 0); } catch (e) { problems.push(`${id}: ${e.message}, shown standing still`); r = { ...r, mot: undefined }; M0 = pose(r, 0); } const b = boxOf(M0, s.m.lo, s.m.hi), x = { id, P, im, k, row: r, mot: r.mot, lo: s.m.lo, hi: s.m.hi, M: M0, home: b, src: s, world: new THREE.Matrix4(), key: null }; x.moves = movesFor({ id, cz: (b.lo[2] + b.hi[2]) / 2, localY: (s.m.lo[1] + s.m.hi[1]) / 2, c: r.mot?.c }, D.tilt); inst.push(x); P.inst.push(x); }); } }
  }

  // once all geometry is in: floor places, timing of every move, explode offsets
  function finish() {
    units = clusterUnits(inst, quantity); plan = planLayout(units, { keep: BLOCK, floorY: FLOOR, steps: STEPS.length });
    for (const u of units) { u.moves = u.lead.moves; const F = new THREE.Matrix4().makeBasis(...u.rest.axes.map(a => new THREE.Vector3(...a))), R = new THREE.Matrix4().makeBasis(...u.R.map(a => new THREE.Vector3(...a))); u.q = q1.setFromRotationMatrix(F.multiply(R.transpose())).clone(); if (u.q.w < 0) u.q.set(-u.q.x, -u.q.y, -u.q.z, -u.q.w); u.s = { p: [0, 0, 0] };
      u.members.forEach(i => { const x = inst[i]; x.unit = u; x.captive = x !== u.lead && boltLike(x); }); u.captive = u.members.some(i => inst[i].captive); }
    reschedule();
    for (const x of inst) { const dirKey = x.moves.length ? x.moves.map(m => m.vec.map(v => Math.sign(Math.round(v))).join('')).join('|') : '', key = x.id + '|' + dirKey; x.gkey = key; const g = groups.get(key) || groups.set(key, { key, id: x.id, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], moves: x.moves }).get(key); x.home.lo.forEach((v, k) => { g.lo[k] = Math.min(g.lo[k], v); g.hi[k] = Math.max(g.hi[k], x.home.hi[k]); }); }
    const off = planExplode([...groups.values()], D.tilt); for (const x of inst) x.ex = off.get(x.gkey);
    refreshFlags(); apply(true); return plan;
  }
  function reschedule() { totals = schedule(units, { orders, dir: direction, captive: u => u.captive }); }

  let changed = new Set(), belt = null;
  function apply(force) {
    changed.clear(); if (apart > 0) for (const u of units) { u.key = placeUnit(u, apart, u.s); if (u.key) { q1.copy(QI); if (u.s.k) q1.slerp(u.q, u.s.k); if (u.s.spin && u.s.k < 1) { v1.fromArray(u.s.axis).normalize(); q1.multiply(q2.setFromAxisAngle(v1, u.s.spin)); } (u.D ||= new THREE.Matrix4()).makeRotationFromQuaternion(q1).setPosition(...u.s.p).multiply(m2.makeTranslation(-u.home[0], -u.home[1], -u.home[2])); } }
    for (const x of inst) { const u = x.unit, key = apart > 0 && u ? u.key : 0, live = x.mot && (th !== 0 || over || belt), k = `${key}|${x.ex && explode ? explode : 0}|${live ? th + '|' + (over?.camTheta ?? '') : 0}|${belt && (live || x.id === 'timing_belt') ? belt.tick : ''}`; if (!force && k === x.key) continue; x.key = k;
      let M = x.M; if (live) M = belt && x.mot.t === 'belt' ? mul(belt.at(x.mot.i), x.row.at || I16) : pose(x.row, belt && x.mot.t === 'spin' && /tensioner|idler/.test(x.id) ? belt.idle : th, over); x.world.fromArray(M); if (belt && x.id === 'timing_belt' && !x.mot) x.world.makeScale(0, 0, 0);
      if (key) { if (x.captive && u.s.loose) { const a = u.s.loose; m1.makeRotationY(a * 12 * Math.PI).setPosition(0, a * 9, 0); x.world.multiply(m1); } x.world.premultiply(u.D); }
      if (explode && x.ex) { const e = x.world.elements; e[12] += x.ex[0] * explode; e[13] += x.ex[1] * explode; e[14] += x.ex[2] * explode; }
      x.world.toArray(x.im.instanceMatrix.array, x.k * 16); changed.add(x.im); }
    for (const im of changed) im.instanceMatrix.needsUpdate = true; if (changed.size) { version++; shade++; } return changed.size > 0;
  }

  // --- how parts are shown ---
  let cutKeep = true;
  function refreshFlags() { for (const P of parts.values()) writeFlags(P); }
  function writeFlags(P) { const sh = P.show, t = P.tint; for (const { im, gh, gd, family } of P.meshes) { const F = im.geometry.attributes.iFlag, T = im.geometry.attributes.iTint; for (let i = 0; i < im.count; i++) { F.array.set([P.mark * 255, cutKeep && P.moving ? 0 : 255, Math.min(255, family * 32 + P.tone), sh * 255], i * 4); T.array.set(t || [0, 0, 0, 0], i * 4); } F.needsUpdate = T.needsUpdate = true; im.visible = sh > .003 && !(skip && P.enclosed && !P.mark); gh.visible = P.want === 'ghost' ? sh < .997 : P.ghostOut > .003 && sh < .997; gd.visible = gh.visible && P.want === 'ghost' && sh < .5; if (P.mark) im.layers.enable(1); else im.layers.disable(1); if (P.mark && gh.visible) gh.layers.enable(1); else gh.layers.disable(1); } }
  // wanted: id -> 'solid' | 'ghost' | 'hidden'
  function setLook(wanted, instant) { for (const P of parts.values()) { const w = wanted(P.id); if (w !== P.want) { shade++; P.ghostOut = P.want === 'ghost' || w === 'ghost' ? 1 : 0; P.want = w; if (instant) P.show = w === 'solid' ? 1 : 0; writeFlags(P); } } }
  function fade(dt) { let busy = false; for (const P of parts.values()) { const goal = P.want === 'solid' ? 1 : 0; if (P.show === goal) { if (P.ghostOut && P.want !== 'ghost') { P.ghostOut = 0; writeFlags(P); busy = true; } continue; } const d = goal - P.show; P.show = Math.abs(d) < .02 || !dt ? goal : clamp(P.show + Math.sign(d) * dt / .38); writeFlags(P); busy = true; } if (busy) shade++; return busy; }
  function setMarks(sel, hover) { let ch = false; for (const P of parts.values()) { const m = P.id === sel ? 1 : P.id === hover ? .6 : 0; if (m !== P.mark) { P.mark = m; writeFlags(P); ch = true; } } return ch; }
  function setTint(f) { for (const P of parts.values()) { P.tint = f ? f(P.id) : null; writeFlags(P); } }
  function setCut(on, plane, keep) { if (mat.shared.uCutOn.value !== (on ? 1 : 0) || keep !== cutKeep || (on && plane && !mat.shared.uCut.value.equals(plane))) shade++; mat.shared.uCutOn.value = on ? 1 : 0; if (plane) mat.shared.uCut.value.copy(plane); if (keep !== cutKeep) { cutKeep = keep; refreshFlags(); } const m = on ? mat.solidCut : mat.solid; for (const im of ims) im.material = m; }

  // parts nothing outside can see are not drawn while the engine is whole and opaque (ids come from tools/enclosed.mjs)
  function setEnclosed(ids) { for (const id of ids) if (parts.has(id)) parts.get(id).enclosed = true; }
  function setSkip(on) { if (on === skip) return false; skip = on; for (const P of parts.values()) if (P.enclosed) writeFlags(P); return true; }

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

  return { root, parts, inst, problems, addModule, finish, apply, bounds, pick, warm, bvh, setLook, fade, setMarks, setTint, setCut, setEnclosed, setSkip, get shade() { return shade; },
    seconds: i => stepSeconds(totals[i] || 3), numbered(si, dir) { const o = orderFor(si, orders, dir); return o ? { ...o, map: numberUnits(units.filter(u => u.id === o.id), o.rows, o.circle) } : null; },
    set direction(d) { if (d !== direction) { direction = d; reschedule(); } }, get direction() { return direction; },
    get plan() { return plan; }, get units() { return units; }, get version() { return version; }, get tris() { let t = 0; for (const im of ims) if (im.visible) t += im.userData.tris * im.count; return t; }, get draws() { return ims.filter(i => i.visible).length; },
    set th(v) { th = v; }, get th() { return th; }, set over(o) { over = o; }, get over() { return over; }, set apart(a) { apart = a; }, get apart() { return apart; }, set explode(e) { explode = e; }, get explode() { return explode; }, set belt(b) { belt = b; }, get belt() { return belt; } };
}
