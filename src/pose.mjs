// Where every moving instance is at a given crank angle. Shared by the page and the tests.
// world matrix = pre(theta) * at * post(theta). `at` is the instance's fixed base matrix.
import { RAD } from './kin.mjs';
const { sin, cos, abs, max, PI } = Math;
export const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
export const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const rotX = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const spinAt = (y, z, a) => mul(tr(0, y, z), mul(rotX(a), tr(0, -y, -z)));
// Motion types:
//  {t:'crank'}                    turns with the crankshaft
//  {t:'rod', c}                   geometry local: big end centre at origin, small end at +Y
//  {t:'piston', c}                geometry local: pin centre at origin
//  {t:'cam', in}                  geometry local: cam axis is the X axis
//  {t:'valve', c, in}             slides along the valve axis by the lift (valve, retainer, keepers, lifter)
//  {t:'spring', c, in, H}         geometry local: seat at y=0, top at y=H; squashed by the lift
//  {t:'spin', y, z, k}            turns about an X-parallel axis at (y, z), k times crank speed
//  {t:'belt', i}                  timing belt tooth i; local: x across, y outwards from pitch line, z along travel
export function makePose(D, K, timing) {
  const rc = timing.pulleys[0].r;
  // over: where a failure puts things. camTheta, or camIn and camEx: the crank angle the cams think it is; at: { part: angle } for parts that do not follow the crank;
  // tilt: { part: matrix } for a pulley that sits crooked; soft: { c, in, x, gap } a lifter that has sunk by gap; move: { part: matrix } for a part that has left its place. id: the part, needed for the last four
  return function pose(ins, th, over, id) {
    const m = ins.mot, gone = over && over.move && over.move[id]; let at = ins.at || I4; if (gone) return mul(gone, at); if (!m) return at;
    const tc = !over ? th : (m.in ? over.camIn : over.camEx) ?? over.camTheta ?? th; if (over) { if (over.tilt && over.tilt[id]) at = mul(over.tilt[id], at); if (over.at && id in over.at) th = over.at[id]; }
    const s0 = over && over.soft, soft = s0 && s0.c === m.c && s0.in === m.in && abs(at[12] - s0.x) < 4 ? s0.gap : 0, lift = () => { const l = K.valveLift(tc, m.c, m.in); return !soft ? l : id === 'hydraulic_lifters' ? max(l, soft) : max(0, l - soft); };
    switch (m.t) {
      case 'crank': return mul(rotX(th * RAD), at);
      case 'rod': { const p = K.crankpin(th, m.c); return mul(mul(tr(D.cylX[m.c], p.y, p.z), rotX(K.rodAngle(th, m.c))), at); }
      case 'piston': return mul(tr(D.cylX[m.c], K.pinY(th, m.c), 0), at);
      case 'cam': return mul(mul(tr(0, D.camY, m.in ? -D.camZ : D.camZ), rotX(tc / 2 * RAD)), at);
      case 'valve': { const l = lift(), s = m.in ? 1 : -1; return mul(tr(0, -l * cos(D.tilt), s * l * sin(D.tilt)), at); }
      case 'spring': { const l = lift(), k = (m.H - l) / m.H; return mul(at, [1, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
      case 'spin': return mul(spinAt(m.y, m.z, th * RAD * m.k), at);
      case 'belt': { const p = timing.path.at(m.i * D.beltPitch + th * RAD * rc), c = cos(p.phi), s = sin(p.phi); return mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, p.y, p.z, 1], at); }
    }
    throw new Error('motion ' + m.t);
  };
}
