// The engine on stage: instanced meshes, where every instance is now, and how it is shown (solid, ghost, hidden, tinted).
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { HOW } from './trees.mjs';
import * as mat from './material.js'; import { makePool } from './pool.js'; import { movesFor } from '../moves.mjs'; import { STEPS } from '../teardown.mjs'; import { jobLine } from '../jobline.mjs';
import { clusterUnits, planLayout, boxOf } from '../layout.mjs'; import { schedule, poseUnit, poseMember, stepSeconds, numberUnits, orderFor, clamp } from './schedule.mjs'; import { planExplode } from './explode.mjs'; import { FLOOR } from './studio.js'; import { mul } from '../pose.mjs';

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const v1 = new THREE.Vector3(), m1 = new THREE.Matrix4(), I16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export function makeStage(scene, { D, pose, quantity, orders, P: facts, calm = false, many = null }) {
  const problems = [], parts = new Map(), inst = [], lines = new Map(); let base = [], units = [], line = null, pool = null, D3 = null, totals = [], direction = 'off', groups = new Map(), th = 0, over = null, apart = 0, explode = 0, plan = null, version = 0, shade = 0, skip = false; 
  const BLOCK = { lo: [D.cylX[0] - 58, -100], hi: [D.cylX[3] + 61, 100] };

  function addModule(man) {
    const geo = {};
    for (const [k, m] of Object.entries(man.meshes)) { geo[k] = { m, levels: m.levels, index: new THREE.BufferAttribute(m.index, 1), position: new THREE.BufferAttribute(m.position, 3), bvh: null };
      const cnt = [0, 0, 0, 0, 0, 0]; for (let i = 3; i < m.nf.length; i += 4) cnt[mat.familyIndex(m.nf[i])]++; geo[k].family = cnt.indexOf(Math.max(...cnt)); }
    for (const [id, rows] of Object.entries(man.parts)) { if (parts.has(id)) { console.warn('part built twice, second copy ignored:', id); continue; }
      const P = { id, inst: [], moving: rows.some(r => r.mot && !(r.mot.t === 'spin' && !r.mot.k)), /* a spin of 0 is only a name tag for a piece */ solid: 1, ghost: 0, show: 1, want: 'solid', tint: null, mark: 0, tone: Math.round(hash(id) * 31) }; parts.set(id, P);
      for (let r of rows) { const s = geo[r.mesh]; let M0; try { M0 = pose(r, 0); } catch (e) { problems.push(`${id}: ${e.message}, shown standing still`); r = { ...r, mot: undefined }; M0 = pose(r, 0); } const b = boxOf(M0, s.m.lo, s.m.hi), x = { id, P, n: 0, row: r, mot: r.mot, lo: s.m.lo, hi: s.m.hi, M: M0, home: b, src: s, world: new THREE.Matrix4(), off: 0, thin: .14 * Math.min(...s.m.hi.map((h, k) => h - s.m.lo[k])), kU: -1, kE: -1, kT: -1 }; x.moves = movesFor({ id, cz: (b.lo[2] + b.hi[2]) / 2, localY: (s.m.lo[1] + s.m.hi[1]) / 2, c: r.mot?.c, end: r.mot?.end }, D.tilt); inst.push(x); P.inst.push(x); } }
  }

  // once all geometry is in: floor places, timing of every move, explode offsets
  function finish() {
    units = base = clusterUnits(inst, quantity); plan = planLayout(units, { keep: BLOCK, floorY: FLOOR, steps: STEPS.length });
    for (const u of units) { u.moves = u.lead.moves; for (const i of u.members) inst[i].unit = u; }
    reschedule();
    for (const x of inst) { const dirKey = x.moves.length ? x.moves.map(m => m.vec.map(v => Math.sign(Math.round(v))).join('')).join('|') : '', key = x.id + '|' + dirKey; x.gkey = key; const g = groups.get(key) || groups.set(key, { key, id: x.id, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], moves: x.moves }).get(key); x.home.lo.forEach((v, k) => { g.lo[k] = Math.min(g.lo[k], v); g.hi[k] = Math.max(g.hi[k], x.home.hi[k]); }); }
    const off = planExplode([...groups.values()], D.tilt); for (const x of inst) x.ex = off.get(x.gkey);
    // parts that are out of sight while the engine is whole come last, so leaving them out does not break up the runs
    pool = makePool([...inst].sort((a, b) => (a.P.enclosed ? 1 : 0) - (b.P.enclosed ? 1 : 0)), { many });
    const m = (...a) => { const o = pool.mesh(...a); scene.add(o); return o; }; D3 = { solid: m(mat.solid), fade: m(mat.solidFade), shadow: m(mat.solid, { layer: 3 }), contact: m(mat.solid, { layer: 2 }), mark: m(mat.solid, { layer: 1 }), gd: m(mat.ghostDepth, { order: 5 }), gh: m(mat.ghost, { order: 6 }) }; D3.solid.receiveShadow = D3.fade.receiveShadow = true; D3.solid.onBeforeRender = mat.cutting.before; D3.solid.userData.after = mat.cutting.after; D3.shadow.castShadow = true; D3.shadow.customDepthMaterial = mat.depthPlain; lv = Object.fromEntries(Object.keys(D3).map(k => [k, new Int8Array(pool.n)])); eye = new Int8Array(pool.n);
    refreshFlags(); apply(true); return plan;
  }
  function reschedule() { totals = schedule(units, { orders, dir: direction, inst, P: facts, calm, steps: line?.steps }); }
  // One job's own timeline (a plan from jobs.mjs), or the whole strip (null). Both show the whole engine at 0: that is where to change from one to the other
  function lineOf(p) { if (!p) return null; let l = lines.get(p.key); if (!l) { l = jobLine(p, base, { keep: BLOCK, floorY: FLOOR }); for (const u of l.units) u.spans = []; lines.set(p.key, l); if (lines.size > 12) lines.delete(lines.keys().next().value); } return l; }
  function setLine(l, dir = direction) { if (l === line) return; line = l; direction = dir; units = l ? l.units : base; for (const u of units) for (const i of u.members) inst[i].unit = u; reschedule(); look++; }

  let belt = null, turned = 0, lastTurn = '';
  function apply(force) {
    if (pool.bend()) { shade++; look++; }
    const turn = th + '|' + (over?.v ?? over?.camTheta ?? '') + '|' + (belt ? belt.tick : ''); if (turn !== lastTurn) { lastTurn = turn; turned++; } const spin = th !== 0 || over || belt;
    if (apart > 0) for (const u of units) u.key = poseUnit(u, apart);
    let any = 0; for (const x of inst) { const u = x.unit, key = apart > 0 && u ? u.key : 0, live = (x.mot && spin) || (over?.move && x.id in over.move), kE = x.ex ? explode : 0, kT = live || (belt && x.id === 'timing_belt') ? turned : 0; if (!force && key === x.kU && kE === x.kE && kT === x.kT) continue; x.kU = key; x.kE = kE; x.kT = kT; const off = key ? 1 : 0; if (off !== x.off) { x.off = off; flagOf(x); }
      let M = x.M; if (live) M = belt && x.mot?.t === 'belt' ? mul(belt.at(x.mot.i), x.row.at || I16) : pose(x.row, belt && x.mot?.t === 'spin' && /tensioner|idler/.test(x.id) ? belt.idle : th, over, x.id); x.world.fromArray(M); if (belt && x.id === 'timing_belt' && !x.mot) x.world.makeScale(0, 0, 0);
      if (key) { if (poseMember(u, x)) x.world.multiply(m1.fromArray(x.loc)); x.world.premultiply(m1.fromArray(u.mat)); }
      if (kE) { const e = x.world.elements; e[12] += x.ex[0] * kE; e[13] += x.ex[1] * kE; e[14] += x.ex[2] * kE; }
      pool.place(x.n, x.world.elements); any++; }
    if (any) { version++; shade++; look++; } return any > 0;
  }

  // --- what is drawn, and how finely ---
  // Each instance takes the coarsest level whose error stays under `fine` pixels at its nearest point; it goes coarser a little later than it goes finer, so nothing flickers.
  // Thin parts (gaskets) keep their full shape: a small error is a large share of their thickness.
  let lv = null, eye = null, far = null, look = 0, seenLook = -1, seenCam = ''; const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  function choose(camera, height, fine = .5) { const e = camera.matrixWorld.elements, p = camera.projectionMatrix, key = look + '|' + height + fine + full + p.elements.join() + e.join(); if (key === seenCam) return; seenCam = key;
    fr.setFromProjectionMatrix(pm.multiplyMatrices(p, camera.matrixWorldInverse.copy(camera.matrixWorld).invert())); const F = fr.planes, { C, R, depth } = pool, per = 2 / (p.elements[5] * height) * fine, cut = mat.shared.uCutOn.value > .5, pl = mat.shared.uCut.value, last = depth - 1; let fading = false; far ||= new Float32Array(pool.n);
    for (const x of inst) { const i = x.n, P = x.P, a = C[i * 3], b = C[i * 3 + 1], c = C[i * 3 + 2], r = R[i], sh = P.show, on = r > 0 && sh > .003 && !(skip && P.enclosed && !P.mark), gh = r > 0 && sh < .997 && (P.want === 'ghost' || P.ghostOut > .003), gone = cut && !x.off && !(cutKeep && P.moving) && a * pl.x + b * pl.y + c * pl.z - r > pl.w;
      far[i] = Math.hypot(a - e[12], b - e[13], c - e[14]) - r; let inside = true; for (let k = 0; k < 6; k++) { const q = F[k]; if (q.normal.x * a + q.normal.y * b + q.normal.z * c + q.constant < -r) { inside = false; break; } }
      let l = 0; if (!full && !P.mark && inside && on) { const px = per * Math.max(20, far[i]), L = x.src.levels; while (l + 1 < L.length && L[l + 1].err <= Math.min(x.thin, px * (eye[i] > l ? 1 : .85))) l++; eye[i] = l; }
      const half = on && sh < 1, seen = !on ? -1 : inside && !gone ? l : -2; fading ||= half; lv.solid[i] = half ? -1 : seen; lv.fade[i] = half ? seen : -1; lv.shadow[i] = on ? (gone ? -2 : full ? 0 : last) : -1; lv.contact[i] = on && sh > .5 && !gone ? (full ? 0 : last) : -1; lv.mark[i] = P.mark && (on || gh) && !gone ? 0 : -1;
      lv.gh[i] = gh ? (inside && !gone ? (full ? 0 : last) : -2) : -1; lv.gd[i] = P.want === 'ghost' && sh < .5 ? lv.gh[i] : -1; }
    D3.shadow.customDepthMaterial = cut || fading ? mat.depth : mat.depthPlain; for (const k in D3) pool.fill(D3[k], lv[k], k === 'solid' || k === 'gd' ? far : null); }

  // --- how parts are shown ---
  let cutKeep = true;
  function refreshFlags() { for (const P of parts.values()) writeFlags(P); }
  let full = false;
  function flagOf(x) { const P = x.P; pool.flag(x.n, P.mark, (cutKeep && P.moving) || x.off ? 0 : 1, Math.min(255, x.src.family * 32 + P.tone) / 255, P.show); }
  function writeFlags(P) { look++; if (pool) for (const x of P.inst) { flagOf(x); pool.tint(x.n, P.tint); } }
  // wanted: id -> 'solid' | 'ghost' | 'hidden'
  function setLook(wanted, instant) { for (const P of parts.values()) { const w = wanted(P.id); if (w !== P.want) { shade++; P.ghostOut = P.want === 'ghost' || w === 'ghost' ? 1 : 0; P.want = w; if (instant) P.show = w === 'solid' ? 1 : 0; writeFlags(P); } } }
  function fade(dt) { let busy = false; for (const P of parts.values()) { const goal = P.want === 'solid' ? 1 : 0; if (P.show === goal) { if (P.ghostOut && P.want !== 'ghost') { P.ghostOut = 0; writeFlags(P); busy = true; } continue; } const d = goal - P.show; P.show = Math.abs(d) < .02 || !dt ? goal : clamp(P.show + Math.sign(d) * dt / .38); writeFlags(P); busy = true; } if (busy) shade++; return busy; }
  function setMarks(sel, hover, also) { let ch = false; for (const P of parts.values()) { const m = P.id === sel ? 1 : P.id === hover ? also?.has(hover) ? 1 : .6 : also?.has(P.id) ? .5 : 0; if (m !== P.mark) { P.mark = m; writeFlags(P); ch = true; } } return ch; }
  function setTint(f) { for (const P of parts.values()) { P.tint = f ? f(P.id) : null; writeFlags(P); } }
  function setCut(on, plane, keep) { if (mat.shared.uCutOn.value !== (on ? 1 : 0) || keep !== cutKeep || (on && plane && !mat.shared.uCut.value.equals(plane))) shade++; mat.shared.uCutOn.value = on ? 1 : 0; if (plane) mat.shared.uCut.value.copy(plane); if (keep !== cutKeep) { cutKeep = keep; refreshFlags(); } D3.solid.material[0] = on ? mat.solidCut : mat.solid; D3.fade.material[0] = on ? mat.solidFadeCut : mat.solidFade; look++; }

  // parts nothing outside can see are not drawn while the engine is whole and opaque (ids come from tools/enclosed.mjs)
  function setEnclosed(ids) { for (const id of ids) if (parts.has(id)) parts.get(id).enclosed = true; }
  function setSkip(on) { if (on === skip) return false; skip = on; for (const P of parts.values()) if (P.enclosed) writeFlags(P); return true; }

  // --- measuring and picking ---
  const box = new THREE.Box3(), tb = new THREE.Box3();
  function bounds(ids, target = new THREE.Box3()) { target.makeEmpty(); for (const id of ids || parts.keys()) { const P = parts.get(id); if (!P || (!ids && P.want === 'hidden')) continue; for (const x of P.inst) target.union(tb.set(v1.fromArray(x.lo), box.max.fromArray(x.hi)).applyMatrix4(x.world)); } return target; }
  const bvh = s => { if (!s.bvh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', s.position); g.setIndex(s.index.clone()); s.bvh = new MeshBVH(g, HOW); s.bvhGeo = g; } return s.bvh; };
  const inv = new THREE.Matrix4(), lr = new THREE.Ray(), hitBox = new THREE.Box3(), hp = new THREE.Vector3();
  function pick(ray, onlySolid = true) { let best = null; const cut = mat.shared.uCutOn.value > .5, pl = mat.shared.uCut.value;
    for (const x of inst) { const P = x.P; if (P.want === 'hidden' || (onlySolid && P.want !== 'solid')) continue; inv.copy(x.world).invert(); lr.copy(ray).applyMatrix4(inv); hitBox.min.fromArray(x.lo); hitBox.max.fromArray(x.hi); if (!lr.intersectBox(hitBox, hp)) continue; if (best && !hitBox.containsPoint(lr.origin) && hp.applyMatrix4(x.world).distanceTo(ray.origin) > best.distance) continue;
      const clip = cut && !x.off && !(cutKeep && P.moving), hits = clip ? bvh(x.src).raycast(lr, THREE.DoubleSide) : [bvh(x.src).raycastFirst(lr, THREE.DoubleSide)];
      for (const h of hits) { if (!h) continue; const p = h.point.clone().applyMatrix4(x.world); if (clip && p.x * pl.x + p.y * pl.y + p.z * pl.z > pl.w) continue; const d = p.distanceTo(ray.origin); if (!best || d < best.distance) best = { distance: d, point: p, id: x.id, inst: x }; } }
    return best; }
  // for tools/enclosed.mjs: which share of each part's surface points can be seen from each direction, with everything as it stands now
  function sight(ids, dirs) { const all = inst.filter(x => !ids.includes(x.id)).map(x => ({ x, b: new THREE.Box3(new THREE.Vector3(...x.lo), new THREE.Vector3(...x.hi)).applyMatrix4(x.world), inv: x.world.clone().invert() })), ray = new THREE.Ray(), l = new THREE.Ray();
    const pts = ids.map(id => { const P = parts.get(id), o = [], n = P ? Math.min(6, P.inst.length) : 0; for (let k = 0; k < n; k++) { const x = P.inst[Math.floor((k + .5) * P.inst.length / n)], p = x.src.position.array; for (let j = 0; j < 4; j++) o.push(new THREE.Vector3().fromArray(p, 3 * Math.floor((j + .5) / 4 * p.length / 3)).applyMatrix4(x.world)); } return o; }).filter(o => o.length);
    return dirs.map(d => { ray.direction.set(...d).normalize(); return pts.map(o => o.filter(p => { ray.origin.copy(p).addScaledVector(ray.direction, .8); return !all.some(({ x, b, inv }) => ray.intersectsBox(b) && bvh(x.src).raycastFirst(l.copy(ray).applyMatrix4(inv), THREE.DoubleSide)); }).length / o.length); }); }
  // all trees in the background, one after another; one that is needed sooner is built on the spot (bvh). A shape that was bent meanwhile gets no tree of its old form.
  let growing = false;
  async function grow(worker) { if (!worker || growing) return; growing = true; try { for (const s of new Set(inst.map(x => x.src))) { if (s.bvh) continue; const v = s.position.version, d = await worker.build(s.position.array.slice(), s.index.array.slice()); if (s.bvh || s.position.version !== v) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', s.position); g.setIndex(new THREE.BufferAttribute(d.index, 1)); s.bvh = MeshBVH.deserialize(d, g, { ...HOW, setIndex: false }); s.bvhGeo = g; } } catch (e) { console.warn('trees are built on the main thread:', e.message); } worker.stop(); growing = false; }
  function warm() { const next = inst.find(x => !x.src.bvh); if (next) bvh(next.src); return !!next; }

  return { parts, inst, problems, sight, addModule, finish, apply, bounds, pick, warm, grow, get growing() { return growing; }, bvh, setLook, fade, setMarks, setTint, setCut, setEnclosed, setSkip, get shade() { return shade; },
    seconds: i => stepSeconds(totals[i] || 3), lineOf, setLine, get line() { return line; }, get base() { return base; }, /* the order of a step's bolts: a step of the guide, or one of the job on show */ numbered(si, dir, own) { const l = own && line, o = orderFor(si, orders, dir, l?.steps); return o ? { ...o, map: numberUnits((l ? units : base).filter(u => u.id === o.id), o.rows, o.circle) } : null; },
    set direction(d) { if (d !== direction) { direction = d; reschedule(); } }, get direction() { return direction; },
    get plan() { return plan; }, get units() { return units; }, get version() { return version; }, choose, touch() { pool.bend(); shade++; look++; }, set full(v) { full = v; seenCam = ''; }, get pool() { return pool; }, get drawn() { return D3; }, get tris() { return D3.solid.userData.tris + D3.fade.userData.tris; }, get draws() { return Object.values(D3).reduce((a, m) => a + (m.visible ? m.geometry.groups.length : 0), 0); },
    set th(v) { th = v; }, get th() { return th; }, set over(o) { over = o; }, get over() { return over; }, set apart(a) { apart = a; }, get apart() { return apart; }, set explode(e) { explode = e; }, get explode() { return explode; }, set belt(b) { belt = b; }, get belt() { return belt; } };
}
