// The search trees that find what lies under the mouse, built off the main thread. tools/build-page.mjs turns this file into the text of a worker, started once the engine is on screen (stage.js, grow).
import { BufferGeometry, BufferAttribute } from 'three'; import { MeshBVH } from 'three-mesh-bvh';
export const HOW = { indirect: false };
// -> the tree with the triangles in the order it wants them; both arrays are taken over
export function build(position, index) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(position, 3)); g.setIndex(new BufferAttribute(index, 1)); return MeshBVH.serialize(new MeshBVH(g, HOW), { cloneBuffers: false }); }
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = ({ data: { position, index } }) => { try { const d = build(position, index); postMessage({ d }, [...d.roots, d.index.buffer]); } catch (x) { postMessage({ e: String(x && x.message || x) }); } };
