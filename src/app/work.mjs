// The work that is done off the main thread. tools/build-page.mjs turns this file into the text of a worker (B6WORK); where workers are not allowed unpack.js runs the same text on the main thread.
import { MeshoptDecoder } from 'meshoptimizer/decoder'; import { decode } from './pack.mjs'; import { decodeLight } from './light.mjs';
async function bytes(s) { let raw; if (Uint8Array.fromBase64) raw = Uint8Array.fromBase64(s); else { const b = atob(s); raw = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) raw[i] = b.charCodeAt(i); } return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
// kind -> text -> [result, the buffers to hand over instead of copying]
export const jobs = {
  async geo(s) { const u = await bytes(s); await MeshoptDecoder.ready; const m = decode(u, MeshoptDecoder), t = new Set(); for (const g of Object.values(m.meshes)) for (const a of [g.position, g.nf, ...g.levels.map(l => l.index)]) t.add(a.buffer); return [m, [...t]]; },
  async light(s) { const px = decodeLight(await bytes(s)); return [px, [px.buffer]]; } };
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = async ({ data: { kind, s } }) => { try { const [m, t] = await jobs[kind](s); postMessage({ m }, t); } catch (x) { postMessage({ e: String(x && x.message || x) }); } };
