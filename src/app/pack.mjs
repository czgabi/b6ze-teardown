// Compact form of the built geometry, used by tools/build-page.mjs (encode) and the page (decode). Nothing is rounded: what comes out is what was built.
// The coders of meshoptimizer put points and triangles in an order that repeats itself; gzip then does the rest.
const STRIDE = 12; // bytes of a point: place 3 x 16 bits, direction and finish 4 x 8 bits, 2 spare

// coder: MeshoptEncoder. levels: { meshKey: [{ err, index }] }, coarser lists over the same points (tools/lod.mjs)
export async function encode(man, ab, levels, coder) { await coder.ready; const meshes = {}, chunks = [], list = x => coder.encodeIndexBuffer(new Uint8Array(x.buffer), x.length, 4);
  for (const [key, m] of Object.entries(man.meshes)) { const q = new Uint16Array(ab, m.p, m.n * 4), nf = new Int8Array(ab, m.f, m.n * 4), ix = Uint32Array.from(m.big ? new Uint32Array(ab, m.i, m.t * 3) : new Uint16Array(ab, m.i, m.t * 3));
    const [re, n] = coder.reorderMesh(ix, true, true), pts = new Uint8Array(n * STRIDE), p16 = new Uint16Array(pts.buffer); // re: old number of a point -> new one
    for (let i = 0; i < m.n; i++) { const j = re[i]; if (j === 0xffffffff) continue; for (let c = 0; c < 3; c++) p16[j * 6 + c] = q[i * 4 + c]; for (let c = 0; c < 4; c++) pts[j * STRIDE + 6 + c] = nf[i * 4 + c]; }
    const v = coder.encodeVertexBufferLevel(pts, n, STRIDE, 3, 1), x = list(ix), L = (levels[key] || []).map(l => ({ e: l.err, t: l.index.length / 3, b: list(Uint32Array.from(l.index, i => re[i])) })); chunks.push(v, x, ...L.map(l => l.b));
    meshes[key] = { n, t: m.t, lo: m.lo, sc: m.sc, hi: m.hi, v: v.length, x: x.length, l: L.map(l => [l.e, l.t, l.b.length]) }; }
  const head = new TextEncoder().encode(JSON.stringify({ meshes, parts: man.parts })), out = new Uint8Array(4 + head.length + chunks.reduce((a, c) => a + c.length, 0)); new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); let o = 4 + head.length; for (const c of chunks) { out.set(c, o); o += c.length; } return out; }

// coder: MeshoptDecoder, ready. -> { parts, meshes: { key: { n, t, lo, hi, position: Float32Array(3n), nf: Int8Array(4n), index, levels: [{ err, index }] } } }
export function decode(u8, coder) { const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true), man = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))); let o = 4 + hl;
  for (const m of Object.values(man.meshes)) { const { n, lo, sc } = m, big = n > 65535, pts = new Uint8Array(n * STRIDE), p16 = new Uint16Array(pts.buffer), i8 = new Int8Array(pts.buffer), position = new Float32Array(n * 3), nf = new Int8Array(n * 4);
    const list = (t, len) => { const x = big ? new Uint32Array(t * 3) : new Uint16Array(t * 3); coder.decodeIndexBuffer(new Uint8Array(x.buffer), t * 3, big ? 4 : 2, u8.subarray(o, o += len)); return x; }; coder.decodeVertexBuffer(pts, n, STRIDE, u8.subarray(o, o += m.v));
    for (let i = 0, a = 0, b = 0, c = 0, d = 0; i < n; i++, a += 3, b += 6, c += STRIDE, d += 4) { position[a] = lo[0] + p16[b] * sc[0]; position[a + 1] = lo[1] + p16[b + 1] * sc[1]; position[a + 2] = lo[2] + p16[b + 2] * sc[2]; nf[d] = i8[c + 6]; nf[d + 1] = i8[c + 7]; nf[d + 2] = i8[c + 8]; nf[d + 3] = i8[c + 9]; }
    const index = list(m.t, m.x), levels = [{ err: 0, index }]; for (const [err, t, len] of m.l) levels.push({ err, index: list(t, len) }); Object.assign(m, { position, nf, index, levels }); }
  return man; }
