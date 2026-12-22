// Reads the built geometry back as solids (Node only). The tests use exactly what the page ships.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { wasm, Manifold, Mesh } from './model/lib.mjs'; import { makePose } from './pose.mjs'; import * as C from './model/context.mjs';
export const geoDir = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'build/geo');
export function loadScene(mods) { mods = mods || fs.readdirSync(geoDir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)); const solids = new Map(), inst = [];
  for (const mod of mods) { const man = JSON.parse(fs.readFileSync(path.join(geoDir, mod + '.json'))), bin = fs.readFileSync(path.join(geoDir, mod + '.bin')); const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length);
    const get = key => { if (solids.has(key)) return solids.get(key); const m = man.meshes[key], q = new Uint16Array(ab, m.p, m.n * 4), ix = m.big ? new Uint32Array(ab, m.i, m.t * 3) : new Uint16Array(ab, m.i, m.t * 3); const ids = new Map(), V = [], F = [];
        const re = new Uint32Array(m.n); for (let i = 0; i < m.n; i++) { const k = q[i * 4] + q[i * 4 + 1] * 65536 + q[i * 4 + 2] * 4294967296; let j = ids.get(k); if (j === undefined) { j = V.length / 3; ids.set(k, j); V.push(m.lo[0] + q[i * 4] * m.sc[0], m.lo[1] + q[i * 4 + 1] * m.sc[1], m.lo[2] + q[i * 4 + 2] * m.sc[2]); } re[i] = j; }
        for (let i = 0; i < ix.length; i += 3) { const a = re[ix[i]], b = re[ix[i + 1]], c = re[ix[i + 2]]; if (a !== b && b !== c && a !== c) F.push(a, b, c); }
        let s; try { s = new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(F) })); } catch (e) { throw new Error(`${key}: does not load back as a solid (${e.message})`); } solids.set(key, s); return s; };
    for (const [id, rows] of Object.entries(man.parts)) rows.forEach((r, i) => inst.push({ id, i, ...r, mod, bb: man.meshes[r.mesh], get solid() { return get(r.mesh); } })); }
  return inst; }
export const pose = makePose(C.D, C.K, C.timing);
export const worldBox = (I, M) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let c = 0; c < 8; c++) { const p = [c & 1 ? I.bb.hi[0] : I.bb.lo[0], c & 2 ? I.bb.hi[1] : I.bb.lo[1], c & 4 ? I.bb.hi[2] : I.bb.lo[2]]; for (let k = 0; k < 3; k++) { const v = M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } } return { lo, hi }; };
export const boxesTouch = (a, b, e = 0) => [0, 1, 2].every(k => a.lo[k] < b.hi[k] - e && b.lo[k] < a.hi[k] - e);
// Overlap of two placed solids: volume and mean depth (twice volume over surface area = thickness of a thin sliver)
export function overlap(A, MA, B, MB) { const x = A.solid.transform(MA).intersect(B.solid.transform(MB)); if (x.isEmpty()) return { v: 0, d: 0 }; const v = x.volume(), a = x.surfaceArea(); const bb = x.boundingBox(); x.delete(); return { v, d: a ? 2 * v / a : 0, at: bb.min.map((m, i) => (m + bb.max[i]) / 2) }; }
