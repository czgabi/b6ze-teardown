// One catalogue for every standard bolt, screw, nut, stud and washer. Sizes come from parts.json (fastener_catalogue), researched in research/fasteners.json.
// lib.bolt() and lib.nut() ask here for the head, so two M6 flange bolts are the same shape everywhere, and the same length is the same mesh.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), P = JSON.parse(fs.readFileSync(path.join(root, 'parts.json')));
export const CATALOGUE = P.fastener_catalogue?.standards || [];
const kind = (type, flange) => type === 'bolt' ? flange ? 'flange bolt' : 'hex bolt' : flange ? 'flange nut' : 'nut', dia = s => +String(s.size).match(/[\d.]+/)[0];
// d: thread diameter, af: spanner size. A caller whose spanner size is not the standard one keeps its own head (the engine has a few such bolts); the log shows which.
export function standard(type, { d, af, flange }) { const s = CATALOGUE.find(s => s.use_for_engine && dia(s) === d && s.kind === kind(type, flange)); return s && (!af || Math.abs(s.s - af) < .3) ? s : null; }
// what every call was turned into; the builder saves it, the tests read it
export const log = []; export const note = (type, a, std) => { log.push({ type, d: a.d, L: a.L || 0, af: a.af, flange: a.flange || 0, head: +(a.k || a.h || a.head || 0), std }); };
const cache = new Map();
// same arguments, same solid: the builder then stores one mesh and the page draws it many times
export const once = (name, args, make) => { const k = name + JSON.stringify(args); if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
export const used = () => [...cache.keys()];
