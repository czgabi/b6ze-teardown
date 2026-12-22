// Prints the solved belt layout and cam curve. Handy when a dimension changes.
import fs from 'node:fs'; import { readDims } from '../src/dims.mjs'; import * as K from '../src/kin.mjs';
const D = readDims(JSON.parse(fs.readFileSync(new URL('../parts.json', import.meta.url)))), k = K.makeKin(D), t = K.timingDrive(D);
console.log('lift', k.lift.toFixed(3), 'centrelines', k.clIn, k.clEx, 'lift at quoted events', k.profIn.liftAtEvent.toFixed(3), k.profEx.liftAtEvent.toFixed(3));
console.log('belt closed', t.closed, 'length', t.path.length.toFixed(3), 'wanted', t.want, t.range || '');
for (const p of t.pulleys) console.log(' ', p.id, 'z', p.z.toFixed(2), 'y', p.y, 'r', p.r.toFixed(2));
console.log('wrap', t.path.arcs.map(a => t.pulleys[a.i].id + ' ' + a.wrap.toFixed(0)).join(', '));
