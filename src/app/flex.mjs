// Soft parts bend on their way out: where each point of a belt, hose or gasket goes when it is fully slack (scaled by 0..1). Pure.
const { abs, min, max, hypot, sin, PI, atan2 } = Math, soft = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
// Timing belt: offsets (y, z) of every tooth once the roller is held back. teeth: home matrices in belt order. Free runs sag towards the inside, most between the camshaft pulleys.
export function beltSlack(teeth) { const n = teeth.length, phi = teeth.map(M => atan2(-M[6], M[5])), bend = i => { let d = phi[(i + 1) % n] - phi[(i - 1 + n) % n]; d -= 2 * PI * Math.round(d / (2 * PI)); return abs(d) / 2; }, free = teeth.map((_, i) => bend(i) < .02), out = teeth.map(() => [0, 0]), first = free.findIndex((f, i) => f && !free[(i - 1 + n) % n]); if (first < 0) return out;
  for (let k = 0; k < n;) { const i = (first + k) % n; if (!free[i]) { k++; continue; } let len = 0; while (len < n && free[(i + len) % n]) len++; const mid = teeth[(i + (len >> 1)) % n][13], amp = len < 4 ? 0 : mid > 370 ? 6 : 1.6; for (let j = 0; j < len; j++) { const q = (i + j) % n, w = amp * sin(PI * (j + .5) / len) ** 2, M = teeth[q]; out[q] = [-M[5] * w, -M[6] * w]; } k += len; } return out; }
// (id, base positions, teeth) -> Float32Array of offsets, or null for a stiff part
export function bendOf(id, P, teeth) {
  const n = P.length / 3, O = new Float32Array(P.length); let f = null;
  if (id === 'timing_belt') { const o = beltSlack(teeth), N = teeth.length; f = (x, y, z) => { let b = 0, bd = 1e9; for (let i = 0; i < N; i++) { const M = teeth[i], d = (M[13] - y) ** 2 + (M[14] - z) ** 2; if (d < bd) { bd = d; b = i; } }
    const p = teeth[(b - 1 + N) % N], q = teeth[(b + 1) % N], dp = hypot(p[13] - y, p[14] - z), dq = hypot(q[13] - y, q[14] - z), k = dp < dq ? (b - 1 + N) % N : (b + 1) % N, d0 = Math.sqrt(bd), w = d0 / (d0 + min(dp, dq)); return [0, o[b][0] * (1 - w) + o[k][0] * w, o[b][1] * (1 - w) + o[k][1] * w]; }; }
  else if (id === 'alternator_belt') f = (x, y, z) => { const d = min(abs(hypot(y, z) - 70), abs(hypot(y - 155.5, z + 2) - 66.5), abs(hypot(y - 96, z + 171) - 32)), s = 4 * soft(d / 60), cy = 78 - y, cz = -60 - z, l = hypot(cy, cz) || 1, w = soft((-z - 70) / 90); return [0, cy / l * s + w, cz / l * s + 2 * w]; }; // follows the alternator as it swings in, sags in between
  else if (id === 'breather_hose') f = (x, y, z) => { const u = x > -130 ? (x + 28) / 52 : (z + 104) / 30; return [0, -9 * min(1.6, u * u), 0]; };
  else if (id === 'plug_wires') f = (x, y) => [0, -9 * soft((y - 330) / 70) - 20 * soft((x - 250) / 120), 0]; // pulled by the boots, the leads follow
  else if (id === 'cam_cover_gasket') f = x => [0, -8 * max(0, 1 - ((x - 80) / 236) ** 2), 0];
  if (!f) return null; for (let i = 0; i < n; i++) O.set(f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), i * 3); return O;
}
