// One material family for the whole engine, driven by the per-vertex finish index and small per-instance flags.
import * as THREE from 'three';
import { LOOK } from './finishes.mjs';

const NAMES = Object.keys(LOOK), N = NAMES.length, c = new THREE.Color();
export const FINISH = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// Section paint. Mazda Classic Red for iron and steel, relatives of it for the other families.
export const SECTION = { iron: '#a0182a', steel: '#b52a38', aluminium: '#d98a86', soft: '#5c1a26', copper: '#c65a38', plastic: '#e6b9b2' };
const FAMILY = Object.keys(SECTION), famOf = { castIron: 'iron', machIron: 'iron', castAl: 'aluminium', machAl: 'aluminium', rubber: 'soft', gasket: 'soft', mls: 'soft', copper: 'copper', bronze: 'copper', brass: 'copper', plastic: 'plastic', ceramic: 'plastic', yellow: 'plastic', greenPrint: 'soft' };
export const familyIndex = finish => FAMILY.indexOf(famOf[NAMES[finish]] || 'steel');

const lin = hex => { c.set(hex); return new THREE.Vector3(c.r, c.g, c.b); };
export const inst = { value: null }; // the table of pool.js: place, flags and tint of every instance
export const shared = {
  uInst: inst,
  uCol: { value: NAMES.map(n => lin(LOOK[n][0])) }, uSurf: { value: NAMES.map(n => new THREE.Vector4(...LOOK[n].slice(1))) },
  uCut: { value: new THREE.Vector4(0, 0, 1, 0) }, uCutOn: { value: 0 }, uTick: { value: 0 }, uSect: { value: FAMILY.map(f => lin(SECTION[f])) },
  uCapLight: { value: new THREE.Vector3(1, 1, 1) }, uSel: { value: lin('#a3202b') }, uPx: { value: 1 }, uTint: { value: .2 }, uGhost: { value: 1 }, uGhostCol: { value: lin('#31465c') }, uGhostA: { value: new THREE.Vector2(.10, .46) }, uDetail: { value: 1 },
};
// What the graphics chip can do, asked once per context (after a lost one the page starts again, so this runs again too).
// `flat` values come from a triangle's last point in OpenGL and from its first in Direct3D; browsers on Windows bridge that with a hidden geometry stage in every pass. All three points of a triangle carry the same values here, so take the first.
// clip: the cut is made before the pixels, where the chip can do that (on Windows it only works with the rule above). multi: many pieces in one call.
const CLIP0 = 0x3000; let clips = false;
export function setUp(gl) { const pv = gl.getExtension('WEBGL_provoking_vertex'); pv?.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL); clips = !!pv && !!gl.getExtension('WEBGL_clip_cull_distance'); solidCut.extensions = { clipCullDistance: clips }; return { first: !!pv, clip: clips, multi: !!gl.getExtension('WEBGL_multi_draw') }; }
// The engine reads place, tint and flags from the table; ordinary instanced meshes (the tools) carry them as attributes.
export const LOAD = `#ifdef USE_INSTANCING
  attribute vec4 iTint; attribute vec4 iFlag; void loadInst() {}
#else
  #define USE_INSTANCING
  #define FROM_TABLE
  attribute float iid; uniform highp sampler2D uInst; mat4 instanceMatrix; vec4 iTint; vec4 iFlag;
  void loadInst() { int k = int(iid + .5); ivec2 q = ivec2((k % 128) * 5, k / 128); vec4 a = texelFetch(uInst, q, 0), b = texelFetch(uInst, q + ivec2(1, 0), 0), c = texelFetch(uInst, q + ivec2(2, 0), 0);
    instanceMatrix = mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); iFlag = texelFetch(uInst, q + ivec2(3, 0), 0); iTint = texelFetch(uInst, q + ivec2(4, 0), 0); }
#endif
`;
// The vertex stage is the busy one here (a million small triangles), so it hands over little: which instance and finish, and three positions. The rest is looked up per pixel.
const VARS = `flat varying vec3 vWho; varying vec3 vObj; varying vec3 vObjN; varying vec3 vWPos;`;
const VERT_PARS = `${LOAD} attribute float fin; ${VARS}`;
const VERT = `{ vObj = position; vObjN = normal; vWPos = (instanceMatrix * vec4(position, 1.)).xyz;
#ifdef FROM_TABLE
  vWho = vec3(iid, fin, 1.);
#else
  vWho = vec3(-1., fin, iFlag.w);
#endif
}`;
const CLIP = `gl_ClipDistance[0] = uCutOn > .5 && iFlag.y > .5 ? uCut.w - dot(vWPos, uCut.xyz) : 1.;`;
const FRAG_LOAD = `${VARS} uniform highp sampler2D uInst; uniform vec3 uCol[${N}]; uniform vec4 uSurf[${N}]; vec4 vLook; vec4 vSurf; vec4 vTint; vec4 vFlag;
  ivec2 cell(int c) { int k = int(vWho.x + .5); return ivec2((k % 128) * 5 + c, k / 128); }
  void loadLook() { int k = int(vWho.y + .5); vLook = vec4(uCol[k], vWho.y); vSurf = uSurf[k]; if (vWho.x < -.5) { vTint = vec4(0.); vFlag = vec4(0., 0., .157, vWho.z); } else { vFlag = texelFetch(uInst, cell(3), 0); vTint = texelFetch(uInst, cell(4), 0); } }
  vec3 toWorld(vec3 g) { return vWho.x < -.5 ? g : vec3(dot(texelFetch(uInst, cell(0), 0).xyz, g), dot(texelFetch(uInst, cell(1), 0).xyz, g), dot(texelFetch(uInst, cell(2), 0).xyz, g)); }`;
// Any `discard` in a shader stops the chip from sorting out hidden pixels early, also where it never happens. So only what is cut or fading is drawn with one.
const CUTS = `if (uCutOn > .5 && vFlag.y > .5 && dot(vWPos, uCut.xyz) > uCut.w) discard;`, FADES = `if (vFlag.w < .996 && vFlag.w <= fract(52.9829189 * fract(dot(gl_FragCoord.xy + uTick, vec2(.06711056, .00583715)))) * .99 + .004) discard;`;
const FRAG_PARS = `${FRAG_LOAD} uniform vec4 uCut; uniform float uCutOn, uTick; uniform vec3 uSect[${FAMILY.length}]; uniform vec3 uCapLight; uniform vec3 uSel; uniform float uDetail, uTint;
  float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  // value noise with its gradient (value in w)
  vec4 vnoise(vec3 x) { vec3 i = floor(x), f = x - i, u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
    float a = h31(i), b = h31(i + vec3(1,0,0)), c = h31(i + vec3(0,1,0)), d = h31(i + vec3(1,1,0)), e = h31(i + vec3(0,0,1)), g = h31(i + vec3(1,0,1)), h = h31(i + vec3(0,1,1)), k = h31(i + vec3(1,1,1));
    float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
    return vec4(du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y), a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z); }
  float gRough; vec3 gBump;`;
const FIN = i => `abs(vLook.w - ${FINISH[i]}.) < .5`;
const SURFACE = `
  vec3 oN = normalize(vObjN); float px = length(fwidth(vObj)) + 1e-4; gBump = vec3(0.); gRough = vSurf.x; vec3 base = vLook.rgb; float metal = vSurf.y;
  bool tinted = vTint.a > .25;
  if (!tinted) {
    float slow = vnoise(vObj * .035 + 7.).w - .5; gRough += slow * .10 * (1. - .5 * vSurf.w); base *= 1. + slow * .10;
    if (vSurf.z > .02) { // sand-cast skin: grain of about .4 mm that shows mostly as broken-up highlights, with a barely visible swell; gone before it could shimmer
      float f1 = uDetail * smoothstep(.55, .12, px), f2 = uDetail * smoothstep(1.6, .4, px); vec4 g1 = vec4(0., 0., 0., .5), g2 = g1; if (f1 > 0.) g1 = vnoise(vObj * 2.6); if (f2 > 0.) g2 = vnoise(vObj * .8 + 31.); // faded out: not worked out
      gBump = (g1.xyz * .085 * f1 + g2.xyz * .03 * f2) * vSurf.z; base *= 1. + ((g1.w - .5) * .08 * f1 + (g2.w - .5) * .05 * f2) * vSurf.z; gRough += ((g1.w - .5) * .16 * f1 + (g2.w - .5) * .08 * f2 + .03 * (1. - f1)) * vSurf.z;
    }
    if (vSurf.w > .02) { // tool marks: long streaks across the face
      vec3 a = abs(oN); vec3 q = a.x > .7 ? vec3(vObj.y * 1.7, vObj.z * .035, 3.) : a.y > .7 ? vec3(vObj.z * 1.7, vObj.x * .03, 5.) : a.z > .7 ? vec3(vObj.y * 1.7, vObj.x * .03, 9.) : vec3(vObj.x * 1.9, atan(vObj.y, vObj.z) * 2., 4.);
      float f = uDetail * smoothstep(1.3, .25, px); if (f > 0.) { float s = vnoise(q).w - .5, s2 = vnoise(q * vec3(3.1, 1.6, 1.)).w - .5; gRough += (s * .16 + s2 * .10) * vSurf.w * f; base *= 1. + (s * .10 + s2 * .07) * vSurf.w * f; }
    }
    if (${FIN('exhaust')}) { float h = clamp(vnoise(vObj * .016 + 3.).w * 1.15 + vnoise(vObj * .06).w * .25 - .2, 0., 1.); base *= mix(vec3(.90, .88, .87), mix(vec3(1.08, 1.09, 1.11), vec3(.94, .98, 1.03), smoothstep(.55, .95, h)), smoothstep(.2, .6, h)); gRough += (h - .5) * .14; } // heat-dulled steel tube: patches a little browner or greyer than the finish colour
  } else { // confidence colours: matt, so the colour reads the same everywhere
    base = vTint.rgb; metal = 0.; gRough = .62; if (vTint.a < .75) base *= mod(gl_FragCoord.x + gl_FragCoord.y, 9.) < 3.2 ? .55 : 1.; }
  base = mix(base, uSel * clamp(dot(base, vec3(.3, .6, .1)) * 1.6 + .02, 0., 1.), uTint * step(.9, vFlag.x)); diffuseColor.rgb = base;`;
const CAP = `if (uCutOn > .5 && !gl_FrontFacing) { // the inside of a solid seen through the cut: paint it as the flat cut face
    int fam = int(vFlag.z * 255. + .5) / 32; float tone = mod(vFlag.z * 255. + .5, 32.) / 31.; vec3 paint = tinted ? vTint.rgb : uSect[fam] * (.84 + .32 * tone); paint = mix(paint, uSel * 1.7, .35 * vFlag.x);
    outgoingLight = paint * uCapLight; diffuseColor.a = .08 + .4 * tone + .05 * float(fam) * .4; }`;

// Light above 1 is squeezed into 1..2 before the samples of a pixel are averaged, and spread out again in post.js.
// Otherwise one glint in a corner of a pixel outshines the rest of it, and bright edges turn into stairs.
export const HOLD = 'float hm = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (hm > 1.) gl_FragColor.rgb *= (2. - 1. / hm) / hm;';
// kind: solid or depth; cut, fade: may be cut, may be half faded in
function patch(m, kind, { cut = false, fade = false } = {}) { const clip = () => clips && kind === 'solid' && cut && !fade;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS + (clip() ? ' uniform vec4 uCut; uniform float uCutOn; out highp float gl_ClipDistance[1];' : '')).replace('void main() {', 'void main() {\n  loadInst();').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT + (clip() ? CLIP : ''));
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('void main() {', 'void main() {\n  loadLook();').replace('#include <clipping_planes_fragment>', (cut && !clip() ? CUTS : '') + (fade ? FADES : ''));
    if (kind === 'solid') f = f.replace('#include <color_fragment>', SURFACE).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', 'if (dot(gBump, gBump) > 0.) { vec3 g = gBump - dot(gBump, oN) * oN; normal = normalize(normal - mat3(viewMatrix) * toWorld(g) * faceDirection); }')
      .replace('#include <opaque_fragment>', (cut ? CAP : '') + '\ngl_FragColor = vec4(outgoingLight, diffuseColor.a); ' + HOLD);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => ['b6', kind, cut && (clip() ? 'clip' : 'cut'), fade && 'fade'].join(); return m;
}
export const solid = patch(new THREE.MeshStandardMaterial({ side: THREE.FrontSide, shadowSide: THREE.DoubleSide }), 'solid');
export const solidCut = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'solid', { cut: true });
export const solidFade = patch(new THREE.MeshStandardMaterial({ side: THREE.FrontSide, shadowSide: THREE.DoubleSide }), 'solid', { fade: true }); // parts on their way in or out, and the tools
export const solidFadeCut = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'solid', { cut: true, fade: true });
export const depthPlain = patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), 'depth');
export const depth = patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), 'depth', { cut: true, fade: true });
// switches the chip's cut on for the engine's own drawing only: in a shader that says nothing about it the result would be random
export const cutting = { before(r, s, c, g, m) { if (clips && m === solidCut) r.getContext().enable(CLIP0); }, after(r, s, c, g, m) { if (clips && m === solidCut) r.getContext().disable(CLIP0); } };
// Ghosts: depth goes in first (ghostDepth), so only the nearest ghost surface is ever drawn, over whatever solid lies behind it.
const GV = `${VERT_PARS} varying vec3 vN; varying vec3 vV; void main() { loadInst(); ${VERT} vec4 mv = viewMatrix * vec4(vWPos, 1.); vN = normalMatrix * mat3(instanceMatrix) * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const GCUT = 'if (uCutOn > .5 && vFlag.y > .5 && dot(vWPos, uCut.xyz) > uCut.w) discard;';
export const ghostDepth = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, colorWrite: false, uniforms: shared, vertexShader: GV, fragmentShader: `${FRAG_LOAD} uniform vec4 uCut; uniform float uCutOn; void main() { loadLook(); ${GCUT} gl_FragColor = vec4(0.); }` });
export const ghost = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared, vertexShader: GV,
  fragmentShader: `${FRAG_LOAD} varying vec3 vN; varying vec3 vV; uniform vec4 uCut; uniform float uCutOn, uGhost; uniform vec2 uGhostA; uniform vec3 uGhostCol, uSel;
    void main() { loadLook(); ${GCUT} vec3 n = normalize(vN); float f = abs(dot(n, normalize(vV))), e = pow(1. - f, 2.6); float a = uGhostA.x + uGhostA.y * e;
      vec3 col = uGhostCol * (.8 + .5 * n.y); if (vTint.a > .25) { col = vTint.rgb * (.6 + .4 * f); a += .12; } col = mix(col, uSel, vFlag.x); gl_FragColor = vec4(col, a * (1. - vFlag.w) * uGhost * (1. + 1.4 * vFlag.x)); }` });
// flat silhouette for the selection outline
export const mask = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared, depthTest: false, depthWrite: false, vertexShader: `${LOAD} varying vec3 vW; varying vec4 vF; void main() { loadInst(); vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; vF = iFlag; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vW; varying vec4 vF; uniform vec4 uCut; uniform float uCutOn; void main() { if (uCutOn > .5 && vF.y > .5 && dot(vW, uCut.xyz) > uCut.w) discard; gl_FragColor = vec4(vF.x); }` });

// The stage in light and in dark mode (docs/reviews/ui_design.md, 3.4). Metals keep their colours; only what surrounds them changes.
export const STAGE = {
  light: { wallA: [.62, .665, .625], wallB: [.275, .315, .295], floor: '#d0d1c9', room: .62, env: .95, key: 2.5, fill: ['#dfe9f5', .35, .35, [.6, .5, 1]], ghost: '#31465c', ghostA: [.10, .46], tint: .2, casing: '#ffffff' },
  dark: { wallA: [.088, .102, .096], wallB: [.026, .033, .030], floor: '#3f4643', room: .42, env: .82, key: 2.3, fill: ['#cfe0f2', .7, .25, [1, .7, -1]], ghost: '#9fb6c6', ghostA: [.035, .50], tint: .3, casing: '#0d110f' } };
export function themeMaterials(t, sel) { const s = STAGE[t]; shared.uSel.value.copy(lin(sel)); shared.uGhostCol.value.copy(lin(s.ghost)); shared.uGhostA.value.set(...s.ghostA); shared.uTint.value = s.tint; }
