// Frame pipeline: scene -> ambient occlusion (half size) -> tone mapping, outline, section seams -> SMAA -> screen.
// When nothing moves, jittered frames are averaged into a clean still with soft shadows.
import * as THREE from 'three'; import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'; import { mask } from './material.js';
const V = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', full = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o });
const u = value => ({ value }), HALTON = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const LEVELS = [{ dpr: 1, msaa: 0, ao: 0, scale: .85, shadow: 1024 }, { dpr: 1, msaa: 0, ao: 8, scale: 1, shadow: 2048 }, { dpr: 1.5, msaa: 0, ao: 10, scale: 1, shadow: 2048 }, { dpr: 2, msaa: 4, ao: 14, scale: 1, shadow: 4096 }];
export const STILL = 40; // frames averaged when the picture is at rest

const AO = `varying vec2 v; uniform sampler2D tD; uniform mat4 uPI; uniform vec2 uR; uniform vec4 uP; uniform float uN, uSeed;
  vec3 pos(vec2 q) { vec4 p = uPI * vec4(q * 2. - 1., texture2D(tD, q).r * 2. - 1., 1.); return p.xyz / p.w; }
  void main() { float d = texture2D(tD, v).r; if (d > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = pos(v), r = pos(v + vec2(uR.x, 0.)) - p, l = p - pos(v - vec2(uR.x, 0.)), t = pos(v + vec2(0., uR.y)) - p, b = p - pos(v - vec2(0., uR.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)); float rad = uP.x, rs = clamp(rad * uP.y / -p.z, 4. * uR.y, .22), s = 0.;
    float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uSeed) * 6.2832;
    for (float i = 0.; i < 16.; i++) { if (i >= uN) break; float k = (i + .5) / uN, a = a0 + i * 2.4; vec2 q = v + vec2(cos(a) * uP.z, sin(a)) * rs * k * k; vec3 w = pos(q) - p; float vv = dot(w, w), vn = dot(w, n) - .004 * -p.z * .25; float f = max(rad * rad - vv, 0.) / (rad * rad); s += f * f * max(vn / (sqrt(vv) + 1.), 0.); }
    gl_FragColor = vec4(clamp(1. - s * uP.w / uN, 0., 1.), -p.z / 12000., 0., 1.); }`;
const BLUR = `varying vec2 v; uniform sampler2D tA; uniform vec2 uR; void main() { vec2 c = texture2D(tA, v).rg; float s = 0., w = 0.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 q = texture2D(tA, v + vec2(i, j) * uR).rg; float k = exp(-abs(q.g - c.g) * 12000. / 5.) * exp(-float(i * i + j * j) * .18); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
const COMP = `varying vec2 v; uniform sampler2D tC, tA, tM; uniform float uAO, uMask, uTime; uniform vec2 uR; uniform vec3 uSel; ${THREE.ShaderChunk.tonemapping_pars_fragment}
  float h(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  void main() { vec4 c = texture2D(tC, v); vec3 col = c.rgb; bool cap = c.a < .72;
    float ao = uAO > 0. ? texture2D(tA, v).r : 1.; ao = mix(1., ao, cap ? .35 : 1.); col *= ao + ao * (1. - ao) * .5 * clamp(col, 0., .8);
    if (cap) { float e = 0.; for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1); float a = texture2D(tC, v + o * uR).a; e = max(e, step(.006, abs(a - c.a))); } col *= 1. - .55 * e; } // seams between cut parts
    col = AgXToneMapping(col); col = max(col, 0.); float L = dot(col, vec3(.2126, .7152, .0722)); col = max(mix(vec3(L), col, 1.28), 0.); col = pow(col, vec3(1.10)) * 1.05; // AgX is flat by design: put some contrast and colour back
    if (uMask > 0.) { float m = texture2D(tM, v).r, x = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * .5236; x = max(x, texture2D(tM, v + vec2(cos(a), sin(a)) * uR * 2.2).r); } col = mix(col, uSel, clamp(x - m, 0., 1.) * uMask); }
    col = mix(col * 12.92, 1.055 * pow(max(col, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, col)); col += (h(gl_FragCoord.xy + uTime) - .5) / 255.; gl_FragColor = vec4(col, 1.); }`;

export function makePost(renderer, scene, camera) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad);
  const draw = (mat, rt) => { quad.material = mat; renderer.setRenderTarget(rt); renderer.render(qs, qc); };
  const ao = full(AO, { tD: u(null), uPI: u(new THREE.Matrix4()), uR: u(new THREE.Vector2()), uP: u(new THREE.Vector4(70, 1, 1, 2.6)), uN: u(12), uSeed: u(0) }), blur = full(BLUR, { tA: u(null), uR: u(new THREE.Vector2()) });
  const comp = full(COMP, { tC: u(null), tA: u(null), tM: u(null), uAO: u(1), uMask: u(0), uTime: u(0), uR: u(new THREE.Vector2()), uSel: u(new THREE.Color('#a3202b')), toneMappingExposure: u(1) });
  const copy = full('varying vec2 v; uniform sampler2D t; uniform float w; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, w); }', { t: u(null), w: u(1) }), add = copy.clone(); add.transparent = true; add.blending = THREE.NormalBlending;
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o }); let S, A1, A2, M, L1, L2, ACC, level = 3, W = 1, H = 1, n = 0; const smaa = new SMAAPass();
  const build = () => { for (const t of [S, A1, A2, M, L1, L2, ACC]) { t?.depthTexture?.dispose(); t?.dispose(); } const q = LEVELS[level], r = Math.min(devicePixelRatio, q.dpr) * q.scale, w = Math.max(2, Math.round(W * r)), h = Math.max(2, Math.round(H * r)); renderer.setPixelRatio(r); renderer.setSize(W, H, false);
    S = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.msaa }); S.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const hw = w >> 1, hh = h >> 1; A1 = rt(hw, hh, { type: THREE.HalfFloatType }); A2 = rt(hw, hh, { type: THREE.HalfFloatType }); M = rt(w, h, {}); L1 = rt(w, h, {}); L2 = rt(w, h, {}); ACC = rt(w, h, { type: THREE.HalfFloatType });
    smaa.setSize(w, h); smaa.renderToScreen = false; ao.uniforms.uR.value.set(1 / hw, 1 / hh); blur.uniforms.uR.value.set(1 / hw, 1 / hh); comp.uniforms.uR.value.set(1 / w, 1 / h); ao.uniforms.uN.value = q.ao; n = 0; };
  return { get level() { return level; }, get still() { return n; }, get size() { return [S.width, S.height]; }, smaa,
    resize(w, h) { W = w; H = h; build(); }, setLevel(l) { if (l !== level) { level = l; build(); } }, reset() { n = 0; }, exposure: comp.uniforms.toneMappingExposure,
    // moving = false adds one more jittered frame to the running average; returns true while there is more to refine
    frame({ moving, selected, key }) {
      if (moving) n = 0; const q = LEVELS[level], refine = !moving && n > 0, P = camera.projectionMatrix, j8 = P.elements[8], j9 = P.elements[9];
      if (refine) { P.elements[8] += (HALTON(n, 2) - .5) * 2 / S.width; P.elements[9] += (HALTON(n, 3) - .5) * 2 / S.height; const a = n * 2.39996, r = Math.sqrt((n - .5) / STILL); key.jitter(Math.cos(a) * r, Math.sin(a) * r); renderer.shadowMap.needsUpdate = true; } else key.jitter(0, 0);
      camera.projectionMatrixInverse.copy(P).invert(); renderer.setRenderTarget(S); renderer.render(scene, camera);
      if (q.ao) { ao.uniforms.tD.value = S.depthTexture; ao.uniforms.uPI.value.copy(camera.projectionMatrixInverse); ao.uniforms.uP.value.y = P.elements[5] / 2; ao.uniforms.uP.value.z = S.height / S.width; ao.uniforms.uSeed.value = refine ? (n * .618) % 1 : 0; draw(ao, A1); blur.uniforms.tA.value = A1.texture; draw(blur, A2); }
      if (selected) { const m = camera.layers.mask, bg = scene.background; camera.layers.set(1); scene.overrideMaterial = mask; renderer.setRenderTarget(M); renderer.clear(); const su = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.render(scene, camera); renderer.shadowMap.needsUpdate = su; scene.overrideMaterial = null; camera.layers.mask = m; scene.background = bg; }
      const c = comp.uniforms; c.tC.value = S.texture; c.tA.value = A2.texture; c.tM.value = M.texture; c.uAO.value = q.ao ? 1 : 0; c.uMask.value = selected ? 1 : 0; c.uTime.value = refine ? n * 7.3 : 0; draw(comp, L1);
      if (!refine) { smaa.render(renderer, L2, L1); copy.uniforms.t.value = L2.texture; copy.uniforms.w.value = 1; if (!moving) { draw(copy, ACC); n = 1; } draw(copy, null); }
      else { add.uniforms.t.value = L1.texture; add.uniforms.w.value = 1 / (n + 1); const ac = renderer.autoClear; renderer.autoClear = false; draw(add, ACC); renderer.autoClear = ac; copy.uniforms.t.value = ACC.texture; copy.uniforms.w.value = 1; draw(copy, null); n++; }
      P.elements[8] = j8; P.elements[9] = j9; camera.projectionMatrixInverse.copy(P).invert(); return n < STILL; } };
}
