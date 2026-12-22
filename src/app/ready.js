// Shaders ahead of time. The browser builds them in the background, but the first drawing with an unfinished one stops the whole page until it is done.
// So everything that may be drawn is asked for in groups, and nothing is drawn with a group before all of it is ready; until then the old look stays.
import * as THREE from 'three';
export function makeReady(renderer, scene, camera) {
  const groups = new Map(), rt = new THREE.WebGLRenderTarget(4, 4); let left = [];
  const G = name => groups.get(name) || groups.set(name, { list: [], progs: null, done: false }).get(name);
  // things: objects as they will be drawn. The build depends on the lights in the scene (alone = drawn in a scene of its own, without any) and on whether the target is the screen.
  const add = (name, things, { alone = false, screen = false } = {}) => { for (const o of things) G(name).list.push({ o, alone, screen }); };
  function ask(name) { const g = G(name); if (g.progs) return g; g.progs = []; const old = renderer.getRenderTarget();
    for (const { o, alone, screen } of g.list) { renderer.setRenderTarget(screen ? null : rt); renderer.compile(o, camera, alone ? null : scene); o.traverse(m => { for (const x of [m.material].flat()) if (x) g.progs.push(renderer.properties.get(x).currentProgram); }); }
    renderer.setRenderTarget(old); return g; }
  const has = name => { const g = ask(name); return g.done ||= g.progs.every(p => !p || p.isReady()); };
  return { add, ask, has, all: names => names.map(has).every(Boolean), // asks for all of them, also when the first is not there yet
    // the rest, one group a turn, so that sending them is no hitch either
    later(names) { left = [...names]; const next = () => { const n = left.shift(); if (!n) return; ask(n); setTimeout(next, 16); }; next(); },
    async wait(name, most = 20000) { const t = performance.now(); while (!has(name) && performance.now() - t < most) await new Promise(r => setTimeout(r, 4)); } };
}
