// The gallery: daylight from a tall window on the left, pale lichen-grey walls, a low plinth, and the shadows on it.
import * as THREE from 'three';
export const FLOOR = -380; // plinth top, mm in engine coordinates
const ROOM = 5600, C = new THREE.Vector3(130, 0, 0), WINDOW = new THREE.Vector3(-.80, 0, -.60);

// What the metal sees: big soft sources with clean edges, a few dark planes for contrast.
export function makeEnvironment(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), put = (w, h, d, x, y, z, col, k, ry = 0) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; s.add(m); return m; };
  const room = put(20, 12, 20, 0, 2, 0, '#c9cec9', .62); room.material.side = THREE.BackSide;
  put(20, .1, 20, 0, -3.9, 0, '#d9cdbb', .52);                       // floor, warm bounce
  put(20, .1, 20, 0, 7.9, 0, '#dfe4e2', .55);                        // ceiling
  const a = Math.atan2(-WINDOW.x, -WINDOW.z), wx = WINDOW.x * 8.6, wz = WINDOW.z * 8.6; // window with glazing bars
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const o = (i - 1) * 2.75; put(2.5, 3.3, .1, wx + Math.cos(a) * o, .9 + j * 3.6, wz - Math.sin(a) * o, '#eef5ff', 7.5, a); }
  put(9, .1, 2.2, 1, 7.4, 1.5, '#ffffff', 5.5);                      // long diffuser along the engine
  put(.1, 5, 3.2, 9.4, 1.6, 4.5, '#fff1de', 2.0);                    // soft warm fill, rear exhaust side
  put(3.0, 4.2, .1, -4.5, .8, 9.4, '#f4f6f4', 1.7);                  // pale screen behind the visitor
  put(.1, 9, 3.4, 9.6, 1, -3.5, '#3b4340', .5); put(4.4, 7, .1, 4.2, .5, 9.5, '#39413f', .5); put(3.4, 8, .1, 4.5, 1, -9.6, '#414946', .5); // dark returns
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, .012, .1, 60); g.dispose(); s.traverse(o => o.material?.dispose()); box.dispose(); return rt.texture;
}

const WALL = `uniform vec3 uWallA, uWallB; const vec3 WIN = vec3(${WINDOW.x}, 0., ${WINDOW.z});
  vec3 wallCol(vec3 p) { vec3 d = normalize(p); float side = dot(normalize(p.xz + 1e-4), WIN.xz) * .5 + .5; float up = clamp(d.y * 1.1 + .35, 0., 1.);
    float t = clamp(.12 + .62 * side * side + .34 * up, 0., 1.); return mix(uWallB, uWallA, t); }`;
export function makeRoom(scene) {
  const wall = { uWallA: { value: new THREE.Color(.62, .665, .625) }, uWallB: { value: new THREE.Color(.275, .315, .295) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(ROOM, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: wall, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vP; ${WALL} void main() { gl_FragColor = vec4(wallCol(vP), 1.); }` }));
  dome.position.copy(C); dome.renderOrder = -10; scene.add(dome);
  const u = { ...wall, uContact: { value: null }, uContactM: { value: new THREE.Matrix4() }, uPl: { value: new THREE.Vector4() }, uCentre: { value: C } };
  const ground = (color, top) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0, envMapIntensity: .9 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vNw = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vNw; uniform sampler2D uContact; uniform mat4 uContactM; uniform vec4 uPl; uniform vec3 uCentre; ${WALL}
        float gn(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gn(i), gn(i + vec2(1,0)), f.x), mix(gn(i + vec2(0,1)), gn(i + vec2(1,1)), f.x), f.y); }`)
      .replace('#include <opaque_fragment>', `
        vec3 rel = vW - uCentre; float up = step(.9, vNw.y); vec2 W2 = WIN.xz, T2 = vec2(-W2.y, W2.x);
        // daylight falling through the window: long soft panes on the floor
        vec2 q = vec2(dot(rel.xz, T2), dot(rel.xz, W2)); vec2 pane = vec2(q.x / 900. + q.y * .10 / 900., q.y / 1500. - .10); vec2 bar = abs(fract(pane + .5) - .5); float lit = smoothstep(.035, .10, .5 - bar.x) * smoothstep(.02, .07, .5 - bar.y) * (1. - smoothstep(1.2, 1.75, abs(pane.x))) * (1. - smoothstep(.75, 1.25, abs(pane.y)));
        float tone = 1. + up * (.055 * (vn(vW.xz * .012) - .5) + .035 * (vn(vW.xz * .15) - .5)); outgoingLight *= tone * (1. + .13 * lit * up);
        ${top ? `if (up > .5) { vec4 k = uContactM * vec4(vW, 1.); vec2 s = texture2D(uContact, k.xy * .5 + .5).rg; outgoingLight *= (1. - .62 * s.r) * (1. - .50 * s.g); }`
              : `vec2 e = max(abs(vW.xz - uPl.xy) - uPl.zw, 0.); float dE = length(e); outgoingLight *= 1. - .42 * exp(-dE / 60.) - .16 * exp(-dE / 330.); outgoingLight = mix(outgoingLight, wallCol(vec3(rel.x, vW.y, rel.z)), smoothstep(1700., 4300., length(rel.xz)));`}
        #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'ground' + top; return m; };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(ROOM * .985, 64).rotateX(-Math.PI / 2), ground('#c2c4bd', false)); floor.position.set(C.x, FLOOR - 90, C.z); floor.receiveShadow = true; scene.add(floor);
  const plinth = new THREE.Mesh(new THREE.BufferGeometry(), ground('#d3d3cb', true)); plinth.receiveShadow = true; scene.add(plinth);
  const setPlinth = b => { const m = 130, w = b.hi[0] - b.lo[0] + 2 * m, d = b.hi[1] - b.lo[1] + 2 * m, x = (b.lo[0] + b.hi[0]) / 2, z = (b.lo[1] + b.hi[1]) / 2; plinth.geometry.dispose(); plinth.geometry = new THREE.BoxGeometry(w, 90, d); plinth.position.set(x, FLOOR - 45, z); u.uPl.value.set(x, z, w / 2, d / 2); return { x, z, w, d }; };
  return { u, setPlinth, floor, plinth, dome };
}

export function makeKey(scene) {
  const L = new THREE.DirectionalLight('#fff3e2', 2.5); L.castShadow = true; L.shadow.mapSize.set(4096, 4096); L.shadow.bias = -.0004; L.shadow.normalBias = .7; L.shadow.radius = 3; scene.add(L, L.target);
  const dir = new THREE.Vector3(-1.0, 1.28, -.42).normalize(), a = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), b = new THREE.Vector3().crossVectors(a, dir), p = new THREE.Vector3(); let last = '';
  const fill = new THREE.DirectionalLight('#dfe9f5', .35); fill.position.set(.6, .5, 1); scene.add(fill); // sky fill from the visitor's side
  return { light: L, dir,
    fit(centre, radius) { const r = Math.ceil(radius / 60) * 60, k = [...centre.toArray().map(v => Math.round(v / 20)), r].join(); if (k !== last) { last = k; const c = L.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 100; c.far = 2 * r + 2600; c.updateProjectionMatrix(); L.target.position.set(...centre.toArray().map(v => Math.round(v / 20) * 20)); this.r = r; L.shadow.normalBias = .35 + r / 1400; } this.jitter(0, 0); },
    jitter(u, v) { const s = .085, D = (this.r || 500) + 1500; p.copy(dir).addScaledVector(a, u * s).addScaledVector(b, v * s).normalize(); L.position.copy(L.target.position).addScaledVector(p, D); L.target.updateMatrixWorld(); L.updateMatrixWorld(); } };
}

// Soft contact shadow: the engine's lowest surfaces seen from under the floor, turned into darkness and blurred.
export function makeContact(renderer, room) {
  const N = 1024, opt = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: true }, A = new THREE.WebGLRenderTarget(N, N, opt), B = new THREE.WebGLRenderTarget(N, N, { ...opt, depthBuffer: false }), O = new THREE.WebGLRenderTarget(N, N, { ...opt, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1400); cam.layers.set(2);
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float h; attribute vec4 iFlag; varying float vis; void main() { vec4 w = instanceMatrix * vec4(position, 1.); h = w.y; vis = iFlag.w; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying float h; varying float vis; void main() { if (vis < .5) discard; float k = max(h - ${FLOOR.toFixed(1)}, 0.); gl_FragColor = vec4(exp(-k / 14.), exp(-k / 260.), 0., 1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec4 d; void main() { vec2 a = vec2(0.); float s = 0.; for (int i = -9; i <= 9; i++) { float x = float(i) / 9., w = exp(-x * x * 2.5); s += w; a.r += w * texture2D(t, v + d.xy * x).r; a.g += w * texture2D(t, v + d.zw * x).g; } gl_FragColor = vec4(a / s, 0., 1.); }' }));
  const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad); room.u.uContact.value = O.texture; const black = new THREE.Color(0); let half = 1500;
  return { place(p) { half = Math.max(p.w, p.d) / 2 + 20; Object.assign(cam, { left: -half, right: half, top: half, bottom: -half }); cam.position.set(p.x, FLOOR - 1, p.z); cam.up.set(0, 0, 1); cam.lookAt(p.x, 1000, p.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); room.u.uContactM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); },
    render(scene) { const bg = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(bg); const sm = renderer.shadowMap.autoUpdate, sn = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(black, 1);
      scene.overrideMaterial = mat; renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; const q = quad.material.uniforms, near = 9 / half / 2, far = 95 / half / 2;
      for (const [src, dst, k, y] of [[A, B, 1, 0], [B, O, 1, 1], [O, B, .6, 0], [B, O, .6, 1]]) { q.t.value = src.texture; q.d.value.set(y ? 0 : near * k, y ? near * k : 0, y ? 0 : far * k, y ? far * k : 0); renderer.setRenderTarget(dst); renderer.render(qs, qc); }
      renderer.setRenderTarget(null); renderer.setClearColor(bg, al); renderer.shadowMap.autoUpdate = sm; renderer.shadowMap.needsUpdate = sn; } };
}
