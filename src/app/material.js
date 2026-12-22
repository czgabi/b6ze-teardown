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
export const shared = {
  uCol: { value: NAMES.map(n => lin(LOOK[n][0])) }, uSurf: { value: NAMES.map(n => new THREE.Vector4(...LOOK[n].slice(1))) },
  uCut: { value: new THREE.Vector4(0, 0, 1, 0) }, uCutOn: { value: 0 }, uSect: { value: FAMILY.map(f => lin(SECTION[f])) },
  uCapLight: { value: new THREE.Vector3(1, 1, 1) }, uSel: { value: lin('#a3202b') }, uPx: { value: 1 }, uGhost: { value: 1 }, uGhostCol: { value: lin('#31465c') }, uDetail: { value: 1 },
};
const VARS = `flat varying vec4 vLook; flat varying vec4 vSurf; varying vec3 vObj; varying vec3 vObjN; varying vec3 vWPos; flat varying vec4 vTint; flat varying vec4 vFlag; flat varying mat3 vO2V;`;
const VERT_PARS = `attribute float fin; attribute vec4 iTint; attribute vec4 iFlag; uniform vec3 uCol[${N}]; uniform vec4 uSurf[${N}]; ${VARS}`;
const VERT = `{ int k = int(fin + .5); vLook = vec4(uCol[k], fin); vSurf = uSurf[k]; vObj = position; vObjN = normal; vTint = iTint; vFlag = iFlag; vWPos = (instanceMatrix * vec4(position, 1.)).xyz;
  mat3 im3 = mat3(instanceMatrix); vO2V = normalMatrix * im3; }`;
const DISCARD = `if (uCutOn > .5 && vFlag.y > .5 && dot(vWPos, uCut.xyz) > uCut.w) discard;
  if (vFlag.w < .996 && vFlag.w <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .99 + .004) discard;`;
const FRAG_PARS = `${VARS} uniform vec4 uCut; uniform float uCutOn; uniform vec3 uSect[${FAMILY.length}]; uniform vec3 uCapLight; uniform vec3 uSel; uniform float uDetail;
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
    if (vSurf.z > .02) { // sand-cast skin: fine grain, a coarser swell, and fading with distance so it never shimmers
      float f1 = uDetail * smoothstep(1.5, .35, px), f2 = uDetail * smoothstep(5., 1.2, px); vec4 g1 = vnoise(vObj * .95), g2 = vnoise(vObj * .27 + 31.);
      gBump = (g1.xyz * .30 * f1 + g2.xyz * .16 * f2) * vSurf.z; base *= 1. + ((g1.w - .5) * .20 * f1 + (g2.w - .5) * .12 * f2) * vSurf.z; gRough += .04 * vSurf.z * (1. - f1);
    }
    if (vSurf.w > .02) { // tool marks: long streaks across the face
      vec3 a = abs(oN); vec3 q = a.x > .7 ? vec3(vObj.y * 1.7, vObj.z * .035, 3.) : a.y > .7 ? vec3(vObj.z * 1.7, vObj.x * .03, 5.) : a.z > .7 ? vec3(vObj.y * 1.7, vObj.x * .03, 9.) : vec3(vObj.x * 1.9, atan(vObj.y, vObj.z) * 2., 4.);
      float f = uDetail * smoothstep(1.3, .25, px); float s = vnoise(q).w - .5, s2 = vnoise(q * vec3(3.1, 1.6, 1.)).w - .5; gRough += (s * .16 + s2 * .10) * vSurf.w * f; base *= 1. + (s * .10 + s2 * .07) * vSurf.w * f;
    }
    if (${FIN('exhaust')}) { float h = clamp(vnoise(vObj * .016 + 3.).w * 1.15 + vnoise(vObj * .06).w * .25 - .2, 0., 1.); base = mix(vec3(.26, .125, .07), mix(vec3(.30, .20, .13), vec3(.17, .16, .19), smoothstep(.55, .95, h)), smoothstep(.2, .6, h)); gRough += (h - .5) * .2; }
  } else { // confidence colours: matt, so the colour reads the same everywhere
    base = vTint.rgb; metal = 0.; gRough = .62; if (vTint.a < .75) base *= mod(gl_FragCoord.x + gl_FragCoord.y, 9.) < 3.2 ? .55 : 1.; }
  base = mix(base, uSel, .30 * vFlag.x); diffuseColor.rgb = base;`;
const CAP = `if (uCutOn > .5 && !gl_FrontFacing) { // the inside of a solid seen through the cut: paint it as the flat cut face
    int fam = int(vFlag.z * 255. + .5) / 32; float tone = mod(vFlag.z * 255. + .5, 32.) / 31.; vec3 paint = tinted ? vTint.rgb : uSect[fam] * (.84 + .32 * tone); paint = mix(paint, uSel * 1.7, .35 * vFlag.x);
    outgoingLight = paint * uCapLight; diffuseColor.a = .08 + .4 * tone + .05 * float(fam) * .4; }`;

function patch(m, kind) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('#include <clipping_planes_fragment>', DISCARD);
    if (kind === 'solid') f = f.replace('#include <color_fragment>', SURFACE).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', 'if (dot(gBump, gBump) > 0.) { vec3 g = gBump - dot(gBump, oN) * oN; normal = normalize(normal - vO2V * g * faceDirection); }')
      .replace('#include <opaque_fragment>', CAP + '\ngl_FragColor = vec4(outgoingLight, diffuseColor.a);');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'b6-' + kind; return m;
}
export const solid = patch(new THREE.MeshStandardMaterial({ side: THREE.FrontSide, shadowSide: THREE.DoubleSide }), 'solid');
export const solidCut = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'solid');
export const depth = patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), 'depth');
// Ghosts: depth goes in first (ghostDepth), so only the nearest ghost surface is ever drawn, over whatever solid lies behind it.
const GV = `${VERT_PARS} varying vec3 vN; varying vec3 vV; void main() { ${VERT.replace('normalMatrix * im3', 'im3')} vec4 mv = viewMatrix * vec4(vWPos, 1.); vN = normalMatrix * mat3(instanceMatrix) * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const GCUT = 'if (uCutOn > .5 && vFlag.y > .5 && dot(vWPos, uCut.xyz) > uCut.w) discard;';
export const ghostDepth = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, colorWrite: false, uniforms: shared, vertexShader: GV, fragmentShader: `${VARS} uniform vec4 uCut; uniform float uCutOn; void main() { ${GCUT} gl_FragColor = vec4(0.); }` });
export const ghost = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared, vertexShader: GV,
  fragmentShader: `${VARS} varying vec3 vN; varying vec3 vV; uniform vec4 uCut; uniform float uCutOn, uGhost; uniform vec3 uGhostCol, uSel;
    void main() { ${GCUT} vec3 n = normalize(vN); float f = abs(dot(n, normalize(vV))), e = pow(1. - f, 2.6); float a = .10 + .46 * e;
      vec3 col = uGhostCol * (.8 + .5 * n.y); if (vTint.a > .25) { col = vTint.rgb * (.6 + .4 * f); a += .12; } col = mix(col, uSel, vFlag.x); gl_FragColor = vec4(col, a * (1. - vFlag.w) * uGhost * (1. + 1.4 * vFlag.x)); }` });
// flat silhouette for the selection outline
export const mask = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared, depthTest: false, depthWrite: false, vertexShader: `varying vec3 vW; attribute vec4 iFlag; varying vec4 vF; void main() { vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; vF = iFlag; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vW; varying vec4 vF; uniform vec4 uCut; uniform float uCutOn; void main() { if (uCutOn > .5 && vF.y > .5 && dot(vW, uCut.xyz) > uCut.w) discard; gl_FragColor = vec4(1.); }` });
