// Compact form of the built geometry, used by tools/build-page.mjs (encode) and the page (decode).
// Vertices are reordered by first use and values are stored as deltas in byte planes: gzip then does very well.
const zz = d => (d << 1) ^ (d >> 31);

// levels: { meshKey: [{ err, index }] }, coarser lists over the same points (tools/lod.mjs)
export function encode(man, ab, levels = {}) {
  const meshes = {}, chunks = [];
  for (const [key, m] of Object.entries(man.meshes)) {
    const q = new Uint16Array(ab, m.p, m.n * 4), nf = new Int8Array(ab, m.f, m.n * 4);
    const ix = m.big ? new Uint32Array(ab, m.i, m.t * 3) : new Uint16Array(ab, m.i, m.t * 3);
    const re = new Int32Array(m.n).fill(-1), order = [], out = new Uint32Array(ix.length);
    let hwm = 0; for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (re[v] < 0) { re[v] = hwm; order.push(v); } out[i] = hwm - re[v]; if (re[v] === hwm) hwm++; }
    // coarser levels: each triangle starts at its lowest point, triangles in that order, then differences
    const L = (levels[key] || []).map(l => { const T = []; for (let i = 0; i < l.index.length; i += 3) { let [a, b, c] = [re[l.index[i]], re[l.index[i + 1]], re[l.index[i + 2]]]; while (a > b || a > c) [a, b, c] = [b, c, a]; T.push([a, b, c]); } T.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const k = T.length, d = new Uint32Array(3 * k); let p = 0; T.forEach(([a, b, c], i) => { d[i] = a - p; p = a; d[k + i] = b - a; d[2 * k + i] = zz(c - b); }); return { e: l.err, t: k, d }; });
    const n = order.length, buf = new Uint8Array(n * 10 + ix.length * 3 + L.reduce((a, l) => a + l.t * 9, 0)); let o = 0;
    // position differences are taken modulo 65536, so 16 bits are enough
    for (let c = 0; c < 3; c++) { let p = 0; for (let i = 0; i < n; i++) { const v = q[order[i] * 4 + c], w = zz((v - p) << 16 >> 16) & 0xffff; p = v; buf[o + i] = w & 255; buf[o + n + i] = w >> 8; } o += 2 * n; }
    for (let c = 0; c < 4; c++) { let p = 0; for (let i = 0; i < n; i++) { const v = nf[order[i] * 4 + c]; buf[o + i] = (v - p) & 255; p = v; } o += n; }
    for (let b = 0; b < 3; b++) { for (let i = 0; i < out.length; i++) buf[o + i] = (out[i] >> (8 * b)) & 255; o += out.length; }
    for (const l of L) for (let b = 0; b < 3; b++) { for (let i = 0; i < l.d.length; i++) buf[o + i] = (l.d[i] >> (8 * b)) & 255; o += l.d.length; }
    meshes[key] = { n, t: m.t, lo: m.lo, sc: m.sc, hi: m.hi, ...(L.length ? { l: L.map(l => [l.e, l.t]) } : {}) }; chunks.push(buf);
  }
  const head = new TextEncoder().encode(JSON.stringify({ meshes, parts: man.parts })), len = 4 + head.length + chunks.reduce((a, c) => a + c.length, 0);
  const res = new Uint8Array(len); new DataView(res.buffer).setUint32(0, head.length, true); res.set(head, 4); let o = 4 + head.length; for (const c of chunks) { res.set(c, o); o += c.length; }
  return res;
}

// -> { parts, meshes: { key: { n, t, lo, hi, position: Float32Array(3n), nf: Int8Array(4n), index } } }
// Stands on its own (nothing from outside the function): src/app/unpack.js sends its text to a worker.
export function decode(u8) {
  const un = z => (z >>> 1) ^ -(z & 1);
  const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true), man = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))); let o = 4 + hl;
  for (const m of Object.values(man.meshes)) {
    const { n, t, lo, sc } = m, pos = new Float32Array(n * 3), nf = new Int8Array(n * 4), index = n > 65535 ? new Uint32Array(t * 3) : new Uint16Array(t * 3);
    for (let c = 0; c < 3; c++) { let p = 0; const L = lo[c], S = sc[c]; for (let i = 0; i < n; i++) { p = (p + un(u8[o + i] | u8[o + n + i] << 8)) & 0xffff; pos[i * 3 + c] = L + p * S; } o += 2 * n; }
    for (let c = 0; c < 4; c++) { let p = 0; for (let i = 0; i < n; i++) { p = (p + u8[o + i]) & 255; nf[i * 4 + c] = p; } o += n; }
    const k = t * 3; let hwm = 0; for (let i = 0; i < k; i++) { const d = u8[o + i] | u8[o + k + i] << 8 | u8[o + 2 * k + i] << 16; index[i] = hwm - d; if (!d) hwm++; } o += 3 * k;
    const levels = [{ err: 0, index }]; for (const [err, t] of m.l || []) { const ix = n > 65535 ? new Uint32Array(t * 3) : new Uint16Array(t * 3), w = 3 * t; let a = 0; for (let i = 0; i < t; i++) { const j = o + i; a += u8[j] | u8[j + w] << 8 | u8[j + 2 * w] << 16; const b = a + (u8[j + t] | u8[j + t + w] << 8 | u8[j + t + 2 * w] << 16); ix[3 * i] = a; ix[3 * i + 1] = b; ix[3 * i + 2] = b + un(u8[j + 2 * t] | u8[j + 2 * t + w] << 8 | u8[j + 2 * t + 2 * w] << 16); } o += 3 * w; levels.push({ err, index: ix }); }
    Object.assign(m, { position: pos, nf, index, levels });
  }
  return man;
}
