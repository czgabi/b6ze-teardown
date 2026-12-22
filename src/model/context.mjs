// Shared numbers every model file builds against. Anything two files must agree on lives here.
import fs from 'node:fs'; import { readDims } from '../dims.mjs'; import { makeKin, timingDrive } from '../kin.mjs';
export const parts = JSON.parse(fs.readFileSync(new URL('../../parts.json', import.meta.url), 'utf8'));
export const D = readDims(parts), K = makeKin(D), timing = timingDrive(D);
const { sin, cos } = Math;
// Valve axis: s = distance from the cam centre towards the valve. Solved jointly in Phase 2:
export const V = { bottom: 140.5 };              // underside of the closed valve head (INFERRED, from cam height, tilt and a pentroof that gives 9.4:1)
V.tipIn = V.bottom - D.lenIn; V.tipEx = V.bottom - D.lenEx;   // stem tips
V.lifterTop = D.baseD / 2; V.lifterBottom = V.lifterTop + D.lifterH;
V.seat = V.tipIn + D.spec('valve_stem_protrusion');            // spring seat face in the head
V.springTop = V.seat - 1.2 - D.springH;                        // seat washer is 1.2 thick
V.guideTop = V.seat - D.spec('valve_guide_projection');
// point on a valve axis and the direction pointing UP the stem (valve to cam)
export const valvePt = (c, side, intake, s) => [D.cylX[c] + side * D.valveX, D.camY - s * cos(D.tilt), (intake ? -1 : 1) * (D.camZ - s * sin(D.tilt))];
export const valveUp = intake => [0, cos(D.tilt), (intake ? -1 : 1) * sin(D.tilt)];
export const VALVES = [0, 1, 2, 3].flatMap(c => [-1, 1].map(side => ({ c, side })));
export const MAIN_X = [-.5, .5, 1.5, 2.5, 3.5].map(k => k * D.pitch);
export const CAP_X = [-67, ...D.cylX];                         // cam bearing caps
export const HEAD_BOLTS = MAIN_X.flatMap(x => [-42.5, 42.5].map(z => [x, z]));
