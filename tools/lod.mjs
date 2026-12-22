// Coarser triangle lists for every built mesh. They reuse the full mesh's vertices, so only indices are added.
// Each level states its largest error in mm; the page may use a level wherever that error is smaller than about half a pixel.
// lods(man, arrayBuffer) -> { meshKey: [{ err, index: Uint32Array }, ...] }   (levels that save too little are left out)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { MeshoptSimplifier as S } from 'meshoptimizer';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), CACHE = path.join(root, 'build/lod'), VERSION = 3;
export const LEVELS = [.3, 1.1]; // mm
export async function lods(man, ab) {
  await S.ready; fs.mkdirSync(CACHE, { recursive: true }); const out = {};
  for (const [key, m] of Object.entries(man.meshes)) {
    const q = new Uint16Array(ab, m.p, m.n * 4), nf = new Int8Array(ab, m.f, m.n * 4), src = m.big ? new Uint32Array(ab, m.i, m.t * 3) : new Uint16Array(ab, m.i, m.t * 3);
    const id = crypto.createHash('sha1').update(JSON.stringify([VERSION, LEVELS, m.lo, m.sc])).update(new Uint8Array(ab, m.p, m.n * 8)).update(new Uint8Array(src.buffer, src.byteOffset, src.byteLength)).digest('hex'), f = path.join(CACHE, id + '.bin');
    if (fs.existsSync(f)) { const b = fs.readFileSync(f), u = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); const L = []; let o = 1; for (let k = 0; k < u[0]; k++) { const n = u[o + 1]; L.push({ err: u[o] / 1000, index: u.slice(o + 2, o + 2 + n) }); o += 2 + n; } out[key] = L; continue; }
    const pos = new Float32Array(m.n * 3), nor = new Float32Array(m.n * 3), lock = new Uint8Array(m.n), idx = Uint32Array.from(src); for (let i = 0; i < m.n; i++) for (let c = 0; c < 3; c++) { pos[i * 3 + c] = m.lo[c] + q[i * 4 + c] * m.sc[c]; nor[i * 3 + c] = nf[i * 4 + c] / 127; }
    // where two finishes meet the border stays exactly where it is
    const at = new Map(); for (let i = 0; i < m.n; i++) { const k = q[i * 4] + q[i * 4 + 1] * 65536 + q[i * 4 + 2] * 4294967296, a = at.get(k); a ? a.push(i) : at.set(k, [i]); } for (const a of at.values()) if (a.some(i => nf[i * 4 + 3] !== nf[a[0] * 4 + 3])) for (const i of a) lock[i] = 1;
    const L = []; let last = idx.length; for (const err of LEVELS) { const [r, e] = S.simplifyWithAttributes(idx, pos, 3, nor, 3, [.35 * err, .35 * err, .35 * err], lock, 0, err, ['ErrorAbsolute']); if (r.length > last * .8 || r.length < 12) continue; last = r.length; L.push({ err: Math.ceil(Math.max(e, .001) * 1000) / 1000, index: Uint32Array.from(r) }); }
    out[key] = L; const flat = [Uint32Array.of(L.length), ...L.flatMap(l => [Uint32Array.of(Math.round(l.err * 1000), l.index.length), l.index])]; fs.writeFileSync(f + '.tmp', Buffer.concat(flat.map(a => Buffer.from(a.buffer)))); fs.renameSync(f + '.tmp', f); }
  return out; }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const d = path.join(root, 'build/geo'); const T = [0, 0, 0], W = {}; const t0 = Date.now();
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) { const man = JSON.parse(fs.readFileSync(path.join(d, f))), b = fs.readFileSync(path.join(d, f.replace('.json', '.bin'))), L = await lods(man, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); for (const [id, rows] of Object.entries(man.parts)) { const w = W[id] = [0, 0, 0]; for (const r of rows) { const m = man.meshes[r.mesh], l = L[r.mesh], n = [m.t, ...LEVELS.map(e => { const c = l.filter(x => x.err <= e + .001).at(-1); return c ? c.index.length / 3 : m.t; })]; n.forEach((v, i) => { T[i] += v; w[i] += v; }); } } }
  console.log(`triangles drawn: full ${T[0]}, ${LEVELS.map((e, i) => `within ${e} mm ${T[i + 1]} (${(100 * T[i + 1] / T[0]).toFixed(0)}%)`).join(', ')}; ${Date.now() - t0} ms`); for (const [id, w] of Object.entries(W).sort((a, b) => b[1][2] - a[1][2]).slice(0, +process.argv[2] || 12)) console.log('  ', id, w.join(' -> ')); }
