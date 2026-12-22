// All shapes in one set of buffers, so the whole engine is a handful of draw calls instead of hundreds.
// Every instance has its own copy of its points, marked with its number; its place, colour and flags are read from a small table (a texture).
// The triangles stand level by level (full, then coarser), instance by instance, so any choice of instances and levels is a few runs of the list.
import * as THREE from 'three'; import { inst as table } from './material.js';
const TEX = 5, ACROSS = 128; // table: three rows of the matrix, one of flags, one of tint

// many: the renderer, if its chip takes many pieces in one call
export function makePool(list, { frees = true, many = null } = {}) {
  const n = list.length, depth = Math.max(1, ...list.map(x => x.src.levels.length)), at = Array.from({ length: depth }, () => new Uint32Array(n)), count = Array.from({ length: depth }, () => new Uint32Array(n)); let nv = 0, ni = 0;
  for (let l = 0; l < depth; l++) list.forEach((x, i) => { const L = x.src.levels[Math.min(l, x.src.levels.length - 1)]; at[l][i] = ni; count[l][i] = L.index.length; ni += L.index.length; });
  for (const x of list) nv += x.src.m.n;
  const f = new Float32Array(nv * 4), nf = new Int8Array(nv * 4), ix = new Uint32Array(ni), base = new Uint32Array(n); let v = 0;
  list.forEach((x, i) => { const p = x.src.position.array, c = x.src.m.n; base[i] = v; for (let k = 0, a = 0, b = v * 4; k < c; k++, a += 3, b += 4) { f[b] = p[a]; f[b + 1] = p[a + 1]; f[b + 2] = p[a + 2]; f[b + 3] = i; } nf.set(x.src.m.nf, v * 4); v += c; });
  for (let l = 0; l < depth; l++) list.forEach((x, i) => { const s = x.src.levels[Math.min(l, x.src.levels.length - 1)].index, b = base[i]; for (let k = 0, o = at[l][i], c = s.length; k < c; k++) ix[o + k] = s[k] + b; });
  const A = new THREE.InterleavedBuffer(f, 4), B = new THREE.InterleavedBuffer(nf, 4), I = new THREE.BufferAttribute(ix, 1), drop = function () { this.array = null; };
  const attrs = { position: new THREE.InterleavedBufferAttribute(A, 3, 0), iid: new THREE.InterleavedBufferAttribute(A, 1, 3), normal: new THREE.InterleavedBufferAttribute(B, 3, 0, true), fin: new THREE.InterleavedBufferAttribute(B, 1, 3) };
  if (frees) { for (const b of [B, I]) { const len = b.count; b.onUpload(drop); Object.defineProperty(b, 'count', { value: len }); } } // the graphics chip has them now; only the points stay, for parts that bend

  const rows = Math.ceil(n / ACROSS), data = new Float32Array(TEX * ACROSS * rows * 4), tex = new THREE.DataTexture(data, TEX * ACROSS, rows, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; table.value = tex;
  const C = new Float32Array(n * 3), R = new Float32Array(n), c = new Float32Array(n * 3); list.forEach((x, i) => { x.n = i; R[i] = Math.hypot(...x.lo.map((l, k) => x.hi[k] - l)) / 2; x.lo.forEach((l, k) => { c[i * 3 + k] = (l + x.hi[k]) / 2; }); });
  const size = R.slice(), bends = new Map(); for (const x of list) (bends.get(x.src) || bends.set(x.src, { v: x.src.position.version, on: [] }).get(x.src)).on.push(x.n);
  // no `dynamic` mark on the points although some bend: browsers on Windows then copy them anew for every new choice of pieces (7 ms instead of 2.5 a frame)

  // one drawing of some of the instances, sharing the buffers
  function mesh(material, o = {}) { const g = new THREE.BufferGeometry(); g.setIndex(I); for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.groups = []; const m = new THREE.Mesh(g, [material]); m.frustumCulled = false; m.visible = false; if (o.layer) m.layers.set(o.layer); if (o.order) m.renderOrder = o.order; m.userData = { tris: 0, spare: [] }; const more = many ? rest(many) : () => {}; m.onAfterRender = function (...a) { more.call(m); m.userData.after?.(...a); }; m.onAfterShadow = more; return m; }
  // level[i] = which level of instance i to draw, -1 = not at all, -2 = out of the picture (may be drawn if that saves a call)
  // Where the chip takes many pieces in one call (material.js, setUp), order costs nothing: with far[] (distance of each instance) the nearest go first and hide the rest before it is shaded. Coarse steps of distance will do, sorted by counting.
  const STEPS = 64, first = new Uint32Array(STEPS + 1), step = new Uint8Array(n), order = new Uint32Array(n);
  function sort(far) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const d = far[i]; if (d < lo) lo = d; if (d > hi) hi = d; } const k = (STEPS - .01) / Math.max(1, hi - lo); first.fill(0); for (let i = 0; i < n; i++) { const s = (far[i] - lo) * k | 0; step[i] = s; first[s + 1]++; } for (let s = 0; s < STEPS; s++) first[s + 1] += first[s]; for (let i = 0; i < n; i++) order[first[step[i]]++] = i; }
  // three.js draws the first run with everything set up, and the others follow at once in the same state
  const rest = r => { const gl = r.getContext(), ext = gl.getExtension('WEBGL_multi_draw'); return function () { const u = this.userData; if (u.runs > 1) { ext.multiDrawElementsWEBGL(gl.TRIANGLES, u.counts, 1, gl.UNSIGNED_INT, u.starts, 1, u.runs - 1); r.info.render.calls++; } }; };
  function fillMany(m, level, far) { const u = m.userData, G = m.geometry.groups; if (!u.counts) { u.counts = new Int32Array(n); u.starts = new Int32Array(n); u.one = { start: 0, count: 0, materialIndex: 0 }; } let k = 0, tris = 0, end = -1; if (far) sort(far);
    for (let j = 0; j < n; j++) { const i = far ? order[j] : j, l = level[i]; if (l < 0) continue; const s = at[l][i], c = count[l][i]; tris += c / 3; if (s === end) u.counts[k - 1] += c; else { u.starts[k] = s * 4; u.counts[k++] = c; } end = s + c; }
    G.length = 0; u.runs = k; u.tris = tris; m.visible = k > 0; if (k) { u.one.start = u.starts[0] / 4; u.one.count = u.counts[0]; G.push(u.one); } }
  function fill(m, level, far) { if (many) return fillMany(m, level, far); const G = m.geometry.groups, spare = m.userData.spare; while (G.length) spare.push(G.pop()); let g = null, hold = 0, tris = 0;
    for (let i = 0; i < n; i++) { let l = level[i]; if (l === -1) { g = null; hold = 0; continue; } if (l === -2) { if (g && (hold += count[g.l][i]) > 24000) g = null; continue; }
      const s = at[l][i], c = count[l][i]; if (g && g.l === l && s >= g.start + g.count && hold <= 24000) g.count = s + c - g.start; else { g = spare.pop() || { start: 0, count: 0, materialIndex: 0, l: 0 }; g.start = s; g.count = c; g.l = l; G.push(g); } hold = 0; }
    for (const g of G) tris += g.count / 3; m.userData.tris = tris; m.visible = G.length > 0; }

  // belts, hoses and gaskets are bent by writing into their source points (tools3d.js): copy those that changed
  function bend() { let any = false; for (const [src, b] of bends) { if (src.position.version === b.v) continue; b.v = src.position.version; const p = src.position.array; for (const i of b.on) { for (let k = 0, a = 0, o = base[i] * 4; k < src.m.n; k++, a += 3, o += 4) { f[o] = p[a]; f[o + 1] = p[a + 1]; f[o + 2] = p[a + 2]; } A.addUpdateRange(base[i] * 4, src.m.n * 4); if (size[i] === R[i]) R[i] += 20; size[i] = R[i]; } any = true; } if (any) A.needsUpdate = true; return any; }

  return { n, depth, mesh, bend, fill, C, R, tris: ni / 3, points: nv,
    place(i, e) { const o = i * TEX * 4; data[o] = e[0]; data[o + 1] = e[4]; data[o + 2] = e[8]; data[o + 3] = e[12]; data[o + 4] = e[1]; data[o + 5] = e[5]; data[o + 6] = e[9]; data[o + 7] = e[13]; data[o + 8] = e[2]; data[o + 9] = e[6]; data[o + 10] = e[10]; data[o + 11] = e[14];
      const x = c[i * 3], y = c[i * 3 + 1], z = c[i * 3 + 2]; C[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; C[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; C[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; R[i] = e[0] || e[1] || e[2] ? size[i] : 0; tex.needsUpdate = true; },
    flag(i, mark, cut, tone, show) { const o = i * TEX * 4 + 12; data[o] = mark; data[o + 1] = cut; data[o + 2] = tone; data[o + 3] = show; tex.needsUpdate = true; },
    tint(i, t) { const o = i * TEX * 4 + 16; for (let k = 0; k < 4; k++) data[o + k] = t ? t[k] / 255 : 0; tex.needsUpdate = true; } };
}
