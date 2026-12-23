// The engine at work: gas in the cylinders, and what happens when the timing belt lets go.
import { HOLD } from './material.js'; import * as THREE from 'three'; import { mod, FIRE_AT, PIN_AT } from '../kin.mjs'; import { token } from './theme.js';
export const STROKES = { intake: 'var(--intake)', compression: 'var(--compression)', power: 'var(--power)', exhaust: 'var(--exhaust)' }; // for the page; the picture reads the same tokens
export const SPARK = 10; // degrees before top dead centre (factory setting at idle)
const { sin, cos, exp, min, max, abs, hypot, atan2, PI } = Math;

export function makeGas(scene, D, K) {
  const R = D.bore / 2 - .15, base = D.headY, rise = 14, seg = 48, P = [], T = [], I = [], roof = (x, z) => max(0, min(rise, rise * 1.0 - abs(z) * .36));
  const add = (x, t, y, z) => { P.push(x, y, z); T.push(t); return P.length / 3 - 1; }; // t: 0 = rides on the crown, 1 = fixed roof
  const c0 = add(0, 0, 0, 0), c1 = add(0, 1, roof(0, 0), 0), RN = 8; const ring = []; for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, x = cos(a), z = sin(a); ring.push([add(x * R, 0, 0, z * R), ...Array.from({ length: RN }, (_, k) => { const q = R * (RN - k) / RN; return add(x * q, 1, roof(x * q, z * q), z * q); })]); }
  for (let i = 0; i < seg; i++) { const a = ring[i], b = ring[(i + 1) % seg]; I.push(c0, a[0], b[0], a[0], a[1], b[0], b[0], a[1], b[1], a[RN], c1, b[RN]); for (let k = 1; k < RN; k++) I.push(a[k], a[k + 1], b[k], b[k], a[k + 1], b[k + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, base, 0), 200);
  const group = new THREE.Group(); group.visible = false; scene.add(group); const cyl = [0, 1, 2, 3].map(c => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBot: { value: 0 }, uCol: { value: new THREE.Color() }, uDen: { value: 0 }, uFl: { value: new THREE.Vector2() }, uBase: { value: base } },
    vertexShader: 'attribute float t; uniform float uBot, uBase; varying vec3 vP; varying vec3 vV; void main() { vec3 p = position; p.y = t > .5 ? uBase + p.y : uBot; vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uCol; uniform float uDen, uBase; uniform vec2 uFl; varying vec3 vP; varying vec3 vV; void main() { vec3 n = normalize(cross(dFdx(vV), dFdy(vV))); float f = abs(dot(n, normalize(vV))); float a = 1. - exp(-uDen * (.25 + 1.25 * f)); float d = length(vP - vec3(0., uBase + 12., 0.)); float fl = uFl.x * exp(-pow(d / uFl.y, 2.)); gl_FragColor = vec4(uCol + vec3(9., 4.4, 1.5) * fl, min(.96, a + fl)); }` })); m.position.x = D.cylX[c]; m.renderOrder = 3; group.add(m); return m; });
  const V0 = D.stroke / (9.4 - 1); let on = false;
  return { group, set visible(v) { on = v; group.visible = v; }, get visible() { return on; },
    // dead: cylinders without a spark. What was drawn in is squeezed, springs back and goes out unburnt
    update(th, dead = null) { for (let c = 0; c < 4; c++) { const out = !!dead?.includes(c), a = mod(th - FIRE_AT[c], 720), real = K.stroke4(th, c), s = !out ? real : real === 'power' ? 'compression' : real === 'exhaust' ? 'intake' : real, y = K.crownY(th, c), h = D.headY - y + V0, u = cyl[c].material.uniforms; u.uBot.value = y + .1; u.uCol.value.set(token(s)).multiplyScalar(1.25);
      const squeeze = (D.stroke + V0) / max(h, 4); let den = s === 'intake' ? .30 : s === 'compression' ? .24 * Math.pow(squeeze, .72) : s === 'power' ? .30 + .85 * exp(-a / 70) : .20 + .12 * exp(-(a - 180) / 60); u.uDen.value = den; const k = mod(a + SPARK, 720); const f = k < 55 && !out ? k / 55 : -1; u.uFl.value.set(f >= 0 ? (1 - f) * (1 - f) * .8 : 0, 7 + 62 * max(0, f)); } } };
}

// A broken belt as a chain of points: falls, slides over the pulleys, and heaps up inside the lower cover.
export function makeSnap({ D, timing, th0, reduced }) {
  const N = D.beltTeeth, p = D.beltPitch, rc = timing.pulleys[0].r, pts = [], old = []; let cut = 0, best = 1e9;
  for (let i = 0; i < N; i++) { const q = timing.path.at(i * p + th0 * PI / 180 * rc); pts.push([q.y, q.z]); old.push([q.y, q.z]); const d = hypot(q.y - 95, q.z - 48); if (d < best) { best = d; cut = i; } }
  const order = Array.from({ length: N }, (_, k) => (cut + 1 + k) % N), circles = timing.pulleys.map(q => ({ y: q.y, z: q.z, r: q.dir > 0 ? q.r + .3 : q.r - .2, crank: q.id === 'crank' })); let time = 0, tick = 0;
  const SPIN = 1130, tauC = 1.15, tauK = .17, snapTo = Math.ceil((th0 + SPIN) / 180) * 180 + 24 - th0, end = 6.2; // the crank ends a little past a dead centre, where compression no longer pushes it on
  const st = { th0, get tick() { return tick; }, get time() { return time; }, get done() { return time >= end; }, get th() { return th0 + snapTo * (1 - exp(-time / tauC)) / (1 - exp(-end / tauC)); }, get camTheta() { return th0 + 52 * (1 - exp(-time / tauK)); }, get idle() { return th0 + 30 * (1 - exp(-time / .3)); }, turns: snapTo / 360, order,
    at(i) { const n = ((Math.round(i) % N) + N) % N, k = order.indexOf(n), a = pts[order[max(0, k - 1)]], b = pts[order[min(N - 1, k + 1)]], phi = atan2(b[0] - a[0], b[1] - a[1]), c = cos(phi), s = sin(phi); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, min(6, time * 5), pts[n][0], pts[n][1], 1]; },
    step(dt) { if (time >= end) return false; dt = min(dt, .04); time = min(end, time + dt); tick++; const w = snapTo * PI / 180 / tauC * exp(-time / tauC), sub = 6, h = dt / sub, g = 2600 * h * h;
      for (let s = 0; s < sub; s++) { for (let i = 0; i < N; i++) { const a = pts[i], o = old[i], vy = (a[0] - o[0]) * .988, vz = (a[1] - o[1]) * .988; o[0] = a[0]; o[1] = a[1]; a[0] += vy - g; a[1] += vz; }
        for (let n = 0; n < 14; n++) { for (let k = 0; k < N - 1; k++) { const a = pts[order[k]], b = pts[order[k + 1]], dy = b[0] - a[0], dz = b[1] - a[1], l = hypot(dy, dz) || 1e-6, f = (l - p) / l * .5; a[0] += dy * f; a[1] += dz * f; b[0] -= dy * f; b[1] -= dz * f; }
          for (let k = 0; k < N - 6; k += 1) { const a = pts[order[k]], b = pts[order[k + 6]], dy = b[0] - a[0], dz = b[1] - a[1], l = hypot(dy, dz) || 1e-6; if (l < 24) { const f = (l - 24) / l * .25; a[0] += dy * f; a[1] += dz * f; b[0] -= dy * f; b[1] -= dz * f; } } // a belt will not fold flat
          for (let i = 0; i < N; i++) { const a = pts[i]; for (const c of circles) { const dy = a[0] - c.y, dz = a[1] - c.z, l = hypot(dy, dz); if (l < c.r) { const f = c.r / (l || 1); a[0] = c.y + dy * f; a[1] = c.z + dz * f; if (c.crank && n === 0) { old[i][0] += dz / c.r * w * h * c.r * .06; old[i][1] -= dy / c.r * w * h * c.r * .06; } } } if (a[0] < -58) { a[0] = -58; old[i][1] += (a[1] - old[i][1]) * .4; } const lim = a[0] > 230 ? 138 : 118; a[1] = min(lim, max(-lim, a[1])); } } } return true; } };
  if (reduced) while (st.step(.04)); return st;
}

// Smallest vertical distance between valve heads and crowns with the cams held at camTheta and every piston able to reach the top.
export function valveGap(stage, pose, camThetas, cyls = [0, 1, 2, 3]) {
  const ray = new THREE.Ray(), M = new THREE.Matrix4(), V = new THREE.Vector3(), I = new THREE.Matrix4(); let gap = Infinity, where = null;
  for (const c of cyls) { const ps = stage.parts.get('pistons')?.inst.find(x => x.mot.c === c); if (!ps) return null; I.fromArray(pose(ps.row, -PIN_AT[c])).invert(); const bvh = stage.bvh(ps.src);
    for (const id of ['intake_valves', 'exhaust_valves']) for (const x of stage.parts.get(id)?.inst.filter(x => x.mot.c === c) || []) { const pos = x.src.position.array, low = x.lo[1] + 5, list = x.low ||= (() => { const o = []; for (let i = 0; i < pos.length; i += 3) if (pos[i + 1] < low) o.push(i); const s = max(1, Math.floor(o.length / 160)); return o.filter((_, k) => k % s === 0); })();
      for (const ct of camThetas) { M.fromArray(pose(x.row, 0, { camTheta: ct })); for (const i of list) { V.fromArray(pos, i).applyMatrix4(M); const y = V.y; V.y = y + 80; V.applyMatrix4(I); ray.origin.copy(V); ray.direction.set(0, -1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance - 80 < gap) { gap = h.distance - 80; where = { id, c }; } } } } }
  return gap === Infinity ? null : { gap, ...where };
}

// The belt's body once it has let go: a flat strip through the simulated points, open at the break. The teeth are placed by stage.js.
export function makeRibbon(scene, N) {
  const pos = new Float32Array(N * 12), nor = new Float32Array(N * 12), idx = [], g = new THREE.BufferGeometry(); for (let k = 0; k < N - 1; k++) for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) idx.push(k * 4 + a, k * 4 + b, k * 4 + 4 + a, k * 4 + b, k * 4 + 4 + b, k * 4 + 4 + a);
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#23262a', roughness: .82, side: THREE.DoubleSide })); m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + HOLD); }; m.material.customProgramCacheKey = () => 'belt'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; m.customDepthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); scene.add(m);
  return { mesh: m, get visible() { return m.visible; }, set visible(v) { m.visible = v; }, update(snap) { snap.order.forEach((n, k) => { const M = snap.at(n); for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3, x = (j & 1 ? 10.8 : -10.8) - 96 + M[12], h = j & 2 ? 1.3 : -.8, f = j & 2 ? 1 : -1; pos[o] = x; pos[o + 1] = M[13] + M[5] * h; pos[o + 2] = M[14] + M[6] * h; nor[o] = 0; nor[o + 1] = M[5] * f; nor[o + 2] = M[6] * f; } }); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}
