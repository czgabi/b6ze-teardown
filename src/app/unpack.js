// Unpacks the data in the background: base64, gunzip and decoding run in a few workers while the main thread sets up the picture and the shaders.
import WORK from 'worker-text'; import TREES from 'trees-text';
export const read = async node => { const s = node.textContent; node.remove(); const raw = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };

// nodes named "<kind>:<what>" (kinds: see work.mjs), the most urgent first -> { name: promise }. Falls back to the main thread where workers are not allowed.
export function unpack(nodes) {
  const jobs = nodes.map(n => { const s = n.textContent, name = n.dataset.pack; n.remove(); const j = { name, kind: name.split(':')[0], s }; j.done = new Promise((ok, no) => { j.ok = ok; j.no = no; }); j.done.catch(() => {}); return j; }), todo = [...jobs].reverse(), out = Object.fromEntries(jobs.map(j => [j.name, j.done]));
  let kit = null; const here = async j => { try { kit ||= new Function(WORK + ';return B6WORK')(); j.ok((await kit.jobs[j.kind](j.s))[0]); } catch (e) { j.no(e); } }, own = async () => { for (let j; (j = todo.pop());) await here(j); };
  const count = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1), jobs.length); let url = null, left = count; const over = () => { if (--left === 0 && url) URL.revokeObjectURL(url); };
  try { url = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); } catch { own(); return out; }
  for (let k = 0; k < count; k++) { let w, j = null; const next = () => { j = todo.pop(); if (j) w.postMessage({ kind: j.kind, s: j.s }); else { w.terminate(); over(); } }; try { w = new Worker(url); } catch { own(); break; }
    w.onmessage = ({ data }) => { if (data.e) j.no(new Error(data.e)); else j.ok(data.m); next(); }; w.onerror = e => { e.preventDefault?.(); w.terminate(); over(); if (j) { here(j); j = null; } own(); }; next(); }
  return out;
}

// a worker for search trees -> { build(position, index): promise, stop }, or null where workers are not allowed. Both arrays are handed over.
export function treeWorker() { let w, url; try { url = URL.createObjectURL(new Blob([TREES], { type: 'text/javascript' })); w = new Worker(url); } catch { return null; } let wait = null;
  w.onmessage = ({ data }) => data.e ? wait.no(new Error(data.e)) : wait.ok(data.d); w.onerror = e => { e.preventDefault?.(); wait?.no(new Error('the worker stopped')); };
  return { build: (position, index) => new Promise((ok, no) => { wait = { ok, no }; w.postMessage({ position, index }, [position.buffer, index.buffer]); }), stop() { w.terminate(); URL.revokeObjectURL(url); } }; }
