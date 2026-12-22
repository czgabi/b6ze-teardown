// Builds the solids. Usage: node tools/build-geometry.mjs [module ...]   (default: all in src/model/groups)
// Each module writes build/geo/<module>.json + .bin, so modules can be rebuilt on their own.
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), dir = path.join(root, 'src/model/groups'), out = path.join(root, 'build/geo'); fs.mkdirSync(out, { recursive: true });
const L = await import('../src/model/lib.mjs'), F = await import('../src/model/fasteners.mjs'), C = await import('../src/model/context.mjs');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)); const want = process.argv.slice(2).length ? process.argv.slice(2) : all;
const known = new Set(C.parts.parts.map(p => p.id));
for (const mod of want) {
  const t0 = Date.now(), man = { meshes: {}, parts: {} }, chunks = []; let off = 0, nk = 0; const seen = new Map(), same = new Map();
  const push = b => { const a = Buffer.from(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - a.length % 4) % 4; chunks.push(a, Buffer.alloc(pad)); const o = off; off += a.length + pad; return o; };
  const add = (id, list) => { if (!known.has(id)) throw new Error(`${mod}: ${id} is not in parts.json`); list = Array.isArray(list) ? list : [list]; const rows = man.parts[id] ||= [];
    for (const e of list) { const it = e.geo ? e : { geo: e }; let key = seen.get(it.geo);
      if (!key) { const st = it.geo.status(); if (st !== 'NoError' || it.geo.isEmpty()) throw new Error(`${id}: bad solid ${st}`);
        const m = L.toMesh(it.geo), n = m.pos.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]); }
        const sc = hi.map((h, i) => (h - lo[i]) / 65535 || 1e-6), q = new Uint16Array(n * 4), nf = new Int8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { q[i * 4 + k] = Math.round((m.pos[i * 3 + k] - lo[k]) / sc[k]); nf[i * 4 + k] = m.nor[i * 3 + k]; } nf[i * 4 + 3] = m.fin[i]; }
        const big = n > 65535, ix = big ? m.idx : new Uint16Array(m.idx); const sum = [q, nf, lo, sc, [ix.length]].reduce((h, x) => h.update(Array.isArray(x) ? JSON.stringify(x) : new Uint8Array(x.buffer, x.byteOffset, x.byteLength)), crypto.createHash('sha1')).digest('hex'); // same content, same mesh: identical parts are stored once
        key = same.get(sum); if (!key) same.set(sum, key = mod + nk++); seen.set(it.geo, key); if (!man.meshes[key]) man.meshes[key] = { n, t: ix.length / 3, big, lo, sc, hi, p: push(q), f: push(nf), i: push(ix) }; }
      rows.push({ mesh: key, ...(it.at ? { at: it.at.map(x => +x.toFixed(6)) } : {}), ...(it.mot ? { mot: it.mot } : {}) }); } };
  const m = await import(pathToFileURL(path.join(dir, mod + '.mjs'))); F.log.length = 0; await m.default({ ...C, L, add }); man.fasteners = [...new Map(F.log.map(x => [JSON.stringify(x), x])).values()];
  for (const [ext, data] of [['.bin', Buffer.concat(chunks)], ['.json', JSON.stringify(man)]]) { const f = path.join(out, mod + ext); fs.writeFileSync(f + '.tmp', data); for (let k = 0; ; k++) try { fs.renameSync(f + '.tmp', f); break; } catch (e) { if (k > 20) throw e; await new Promise(r => setTimeout(r, 250)); } } // rename, so a reader never sees half a file
  const tri = Object.values(man.meshes).reduce((a, x) => a + x.t, 0); console.log(`${mod}: ${Object.keys(man.parts).length} parts, ${Object.keys(man.meshes).length} meshes, ${(tri / 1000).toFixed(0)}k triangles, ${(off / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
