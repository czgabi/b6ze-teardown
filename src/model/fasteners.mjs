// One catalogue for every standard bolt, screw, nut, stud and washer. Sizes come from parts.json (fastener_catalogue), researched in research/fasteners.json.
// lib.bolt() and lib.nut() ask here for the head, so two M6 flange bolts are the same shape everywhere, and the same length is the same mesh.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), P = JSON.parse(fs.readFileSync(path.join(root, 'parts.json')));
export const CATALOGUE = P.fastener_catalogue?.standards || [];
const kindsFor = { bolt: f => f ? ['flange bolt'] : ['hex bolt'], nut: f => f ? ['flange nut'] : ['nut'] };
const dia = s => +String(s.size).match(/[\d.]+/)[0];
// d: thread diameter, af: spanner size if the caller knows it (some engine bolts use a non-standard head), flange: truthy for a flange head
export function standard(type, { d, af, flange }) { const all = CATALOGUE.filter(s => dia(s) === d && kindsFor[type](flange).includes(s.kind) && s.used_1990 !== false && s.s); return all.find(s => af && Math.abs(s.s - af) < .3) || (af ? null : all[0]) || null; }
const cache = new Map();
// same arguments, same solid: the builder then stores one mesh and the page draws it many times
export const once = (name, args, make) => { const k = name + JSON.stringify(args); if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
export const used = () => [...cache.keys()];
