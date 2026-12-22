// Unpacks the shapes in the background: base64, gunzip and decoding run in a few workers while the main thread sets up the light and the shaders.
import { decode } from './pack.mjs';
async function bytes(s) { let raw; if (Uint8Array.fromBase64) raw = Uint8Array.fromBase64(s); else { const b = atob(s); raw = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) raw[i] = b.charCodeAt(i); } return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
export const read = async node => { const s = node.textContent; node.remove(); return bytes(s); };

// -> one promise per node, in order. Falls back to the main thread where workers are not allowed.
export function readShapes(nodes) {
  const jobs = nodes.map((n, i) => { const s = n.textContent; n.remove(); const j = { i, s }; j.done = new Promise((ok, no) => { j.ok = ok; j.no = no; }); j.done.catch(() => {}); return j; }), todo = [...jobs].sort((a, b) => a.s.length - b.s.length), here = async j => { try { j.ok(decode(await bytes(j.s))); } catch (e) { j.no(e); } };
  const count = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1), jobs.length); let url = null, left = count; const over = () => { if (--left === 0 && url) URL.revokeObjectURL(url); };
  // both functions stand on their own, so their text is the whole worker
  try { url = URL.createObjectURL(new Blob([`const decode = ${decode.toString()}, bytes = ${bytes.toString()}; onmessage = async e => { try { const m = decode(await bytes(e.data)), t = new Set(); for (const g of Object.values(m.meshes)) for (const a of [g.position, g.nf, ...g.levels.map(l => l.index)]) t.add(a.buffer); postMessage({ m }, [...t]); } catch (x) { postMessage({ e: String(x && x.message || x) }); } };`], { type: 'text/javascript' })); } catch { url = null; }
  const own = async () => { for (let j; (j = todo.pop());) await here(j); }; if (!url) { own(); return jobs.map(j => j.done); }
  for (let k = 0; k < count; k++) { let w, j = null; const next = () => { j = todo.pop(); if (j) w.postMessage(j.s); else { w.terminate(); over(); } }; try { w = new Worker(url); } catch { own(); break; }
    w.onmessage = ({ data }) => { if (data.e) j.no(new Error(data.e)); else j.ok(data.m); next(); }; w.onerror = e => { e.preventDefault?.(); w.terminate(); over(); if (j) { here(j); j = null; } own(); }; next(); }
  return jobs.map(j => j.done);
}
