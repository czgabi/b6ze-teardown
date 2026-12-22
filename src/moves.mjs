// Teardown moves resolved per instance. Shared by the page's timeline and the tests.
import { STEPS } from './teardown.mjs';
const n3 = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
export const dirOf = (dir, tilt, z) => dir === 'valveUp' || dir === 'valveDown' ? [0, Math.cos(tilt), Math.sign(z || 1) * Math.sin(tilt)].map(x => dir === 'valveUp' ? x : -x) : n3(dir);
// ins: { id, cz, localY, c, end }: end = mot.end, 'rear' for the rear one of a pair (default front); world z of the instance's centre at rest, centre height in its own frame, cylinder (mot.c)
export const applies = (mv, ins) => mv.id === ins.id && (mv.side === undefined || Math.sign(ins.cz) === mv.side) && (mv.cyl === undefined || mv.cyl.includes(ins.c)) && (mv.end === undefined || mv.end === (ins.end ?? 'front')) && (mv.half === undefined || (mv.half === 'upper') === (ins.localY > 0));
// flat list: [{step, phase, id, dir, dist, last}] in time order
export function movesFor(ins, tilt) { const out = []; STEPS.forEach((s, si) => [...s.parts].sort((a, b) => a.phase - b.phase).forEach(mv => { if (applies(mv, ins)) out.push({ step: si, phase: mv.phase, vec: dirOf(mv.dir, tilt, ins.cz).map(x => x * mv.dist), stay: !!mv.stay, flex: !!mv.flex }); })); return out; }
