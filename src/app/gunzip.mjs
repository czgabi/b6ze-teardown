// Unpacks gzip without going through a Blob: Safari refuses to read one back when the page is opened from a file.
export async function gunzip(raw) { const d = new DecompressionStream('gzip'), w = d.writable.getWriter(), out = new Response(d.readable).arrayBuffer(); w.write(raw).catch(() => {}); w.close().catch(() => {}); return out; } // a fault in the data shows in what is read
