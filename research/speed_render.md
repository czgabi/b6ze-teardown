# Speed review: the renderer

22 December 2026. From "state changed" to "pixels on screen". Foundations and loading have their own reviews.

**In short.** The page spends its graphics time shading metal, not drawing triangles. One missing WebGL setting makes Windows browsers add a hidden geometry-shader stage to every engine pass. Setting it is a few lines, changes 2 to 4 pixels in 892,800, and takes 24 to 45 % off the main engine pass (17 % at pixel ratio 2). With three more changes to the same shader the main pass falls by 69 to 73 % (72 % on a high-density screen).

## How it was measured

- Headless Edge through `tools/browser.mjs`, GTX 1070 Ti, Ryzen 5 4500, three.js 0.188. Window 1440x900, pixel ratio 1, quality level 3 unless stated. The picture itself is about 1116x800 (guide, explore) or 1440x709 (run).
- Graphics time: `EXT_disjoint_timer_query_webgl2`, one query per pass or one per frame. A and B alternate in one page: 12 rounds, half of them split per pass, so 18 frames each way (6 to 8 rounds in the last table). Medians; worst or 95th percentile where given.
- The page was a build of the same source with a measuring hook and switches added (`.shots/p_render/`).
- The PC was in use (owner's video, other agents). **Per-pass medians repeated well from run to run. Whole-frame times did not in light scenes**, where the chip waits for the script and the wait is counted too: in "orbit" the whole-frame figure even rose for variants whose passes all got shorter. Judge those by the pass columns. The heavier scenes agree in both.
- Script timings read about 0.1 ms coarse. "Processor slowed 4x" is an imitation.
- **Not measured:** integrated graphics, phones, AMD and Intel chips, Firefox, Safari. The hidden stage in finding 1 belongs to the Direct3D path, so expect that gain on Windows, not on Android or Linux.

## Where the time goes now (ms, median, graphics chip)

| Mode | Whole frame | Engine, solid | Ghosts | Shadow | All screen passes, floor, wall | Script |
|---|---|---|---|---|---|---|
| Orbit, whole engine | 2.2 | 1.4-1.6 | - | cached | 0.55 | 0.8-1.1 |
| At rest, refining (40 frames, then stops) | 2.4 | 1.4 | - | 0.45 | 0.5 | 0.7 |
| Step 6 playing | 2.5-2.8 | 0.9-1.7 | - | 0.75-0.85 | 0.5 | 0.9-1.5 |
| Step 30 playing | 2.3 | 0.85 | - | 0.58 | 0.5 | 2.1 |
| Run mode, cutaway | 3.8-4.1 | 2.5 | - | 0.61 | 0.6 | 1.5-2.2 |
| Run mode, one part, rest ghosted | 2.2-2.4 | 0.15 | 1.2 | 0.03 | 0.65 | 1.0-2.3 |
| X-ray | 2.0 | 0.63 | 0.76 | cached | 0.5 | 1.1 |
| Cutaway, orbit | 3.0-3.5 | 2.3-2.9 | - | cached | 0.5 | 0.8-1.3 |
| Exploded | 1.5 | 0.95 | - | cached | 0.45 | 1.4 |
| One part alone | 1.1 | 0.21 | - | - | 0.6 | 1.9 |
| Close-up, inside cylinder 1 | 4.9-5.8 | 4.0-4.2 | - | cached | 0.45 | 0.7 |
| Run mode, pixel ratio 2 | 8.7 | 5.6 | - | 0.62 | 2.1 | 1.1 |

- Screen passes each: resolve 0.12, SMAA 0.11, AO 0.10 + blur 0.03, tone mapping 0.09, floor 0.10, wall 0.04, copy 0.02. There is no bloom.
- While a step plays, the contact shadow adds **0.7 to 0.8 ms every fourth frame** (0.14 draw, 0.58 to 0.68 blur): a regular bump.
- Dark background: does not exist yet, not measured. It should cost the same.
- What the solid pass is made of (shader stripped in stages): flat colour only costs 0.42 of 1.62 in orbit, 0.65 of 2.72 in cutaway, 1.24 of 4.23 close up. So **70 to 76 % is shading**, and the made-up metal grain alone is 39 to 41 %. Triangles are not the limit.

## Ranked changes

### 1. Tell WebGL to use the first vertex for `flat` values
**What.** `material.js` passes the instance number as `flat varying vec3 vWho`. OpenGL takes flat values from a triangle's last vertex, Direct3D from its first. The browser bridges that with an added stage. `WEBGL_provoking_vertex` removes the need; its specification says to use the first-vertex rule whenever the extension is offered [1].
**Evidence.** Clip distances were ignored in the page's shaders but worked in a minimal one, and began to work the moment the rule was switched. That fits the added stage; it was not inspected directly.

| Pass (ms) | Now | First-vertex rule |
|---|---|---|
| Solid: orbit / step 6 | 1.51 / 1.65 | 1.15 / 0.90 |
| Solid: run cutaway / cutaway / close-up | 2.48 / 2.34 / 4.03 | 1.68 / 1.72 / 2.71 |
| Solid: run cutaway at pixel ratio 2 | 5.60 | 4.67 |
| Ghost colour + depth | 0.76 + 0.43 | 0.39 + 0.34 |
| Shadow: run | 0.61 | 0.36 |
| Whole frame: run / close-up / run with ghosts | 3.79 / 4.93 / 2.23 | 2.71 / 3.78 / 1.74 |

**Exception.** At quality 1 the orbit showed no gain (1.06 against 1.14); run mode did (1.73 to 1.04).
**Cost, risk.** Minutes. All three corners carry the same instance, so the picture is the same: 4 pixels differ by more than 2/255 in orbit, 2 in the cutaway. Offered on 95 % of Windows, 99 % of Mac, 96 % of iOS and 0.2 % of Android browsers [2]; elsewhere nothing changes.
**Where.** `main.js`, after `renderer` is made: `const pv = gl.getExtension('WEBGL_provoking_vertex'); pv?.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL);` Repeat after a lost context.
**Proof.** `node exp.mjs p2.html v8.js`, `node pics.mjs v8.js base,first cutaway`.

### 2. Stop computing grain that is faded out, and do not `discard` when nothing is cut or fading
**What.** (a) `SURFACE` computes four noise fields and multiplies them by a fade that is often zero: wrap them in `if (f > 0.)`. (b) `DISCARD` sits in every solid shader and prevents early depth writes. Build a version without it; draw only fading parts with the old one. (c) For the cut, clip in the vertex stage (`gl_ClipDistance`) instead of discarding. **(c) needs finding 1: without it the cut silently disappears.** (d) Optional: replace the computed noise by one lookup in a 64x64x64 texture (1 MB, made at start).
**Evidence.** Solid pass, all with finding 1:

| Solid pass (ms) | Now | 1 alone | 1 + clip, no discard | 1 + 2 (a-d) + 3 |
|---|---|---|---|---|
| Orbit | 1.51 | 1.15 | - | **0.42** |
| Step 6 | 1.65 | 0.90 | - | **0.45** |
| Run cutaway | 2.48 | 1.68 | 0.87 | **0.66** |
| Cutaway | 2.34 | 1.72 | 1.02 | **0.71** |
| Close-up | 4.03 | 2.71 | 1.99 | **1.25** |
| Run, pixel ratio 2 | 5.60 | 4.67 | 2.30 | **1.55** |
| Run, quality 1 | 1.73 | 1.04 | 0.58 | **0.44** |

Whole frame with everything: run 3.79 to 1.83 (-52 %), cutaway 2.95 to 1.37 (-54 %), close-up 4.93 to 2.05 (-58 %), pixel ratio 2 8.70 to 4.56 (-48 %).
**Picture.** (a) identical. (c) 0.4 % of pixels differ clearly, along the cut edge; side by side it looks the same. (d) changes the grain: 0.4 % of pixels in orbit and 1.5 % close up differ by more than 8/255. Look at it before accepting; the rest stands without it.
**Cost, risk.** About a day. More shader versions, so do finding 4 with it. Clip distance is missing in Firefox and most Android browsers (83 % overall [3]): keep the discard version for them. Switch clipping on only around the engine's own draws.
**Where.** `material.js` `SURFACE`, `DISCARD`, `VERT`, `patch()`; `stage.js` `setCut`, plus one more pool mesh for parts with `0 < show < 1`; `post.js` `prepare`.

### 3. Real multi-draw, near to far
**What.** The brief says multi-draw exists. **It does not:** `pool.fill` makes geometry groups and three.js submits each separately, with its full per-draw work, 68 to 150 a frame. `WEBGL_multi_draw` sends them in one call. Then order no longer costs calls, so nearer parts can go first and hide the rest before it is shaded.
**Evidence.** Script for choosing levels and submitting a frame: 0.84 to 0.46 ms; with the processor slowed 4x, **3.8 to 1.9 ms**. With ordering 2.7 ms, because the prototype sorts 862 items every frame with a compare function; use buckets, or re-sort every few frames. Draw calls 95 to 17 in run mode. Ordering alone takes 10 to 17 % off the solid pass. Picture identical in orbit and close up; in the cutaway about 200 pixels differ where surfaces coincide.
**Cost, risk.** Half a day. No three.js patch: draw the first run normally, send the others from `onAfterRender` and `onAfterShadow`. Firefox lacks it (1 %; 93 % overall [4]): keep the groups there.
**Where.** `pool.js` `fill`; working code in `.shots/p_render/patch_pool.mjs`.

### 4. Freeze on the first click after a cold start
**What.** Shaders for cut, ghosts and outline are requested 900 ms after the first picture. A click before that waits for them.
**Evidence.** Fresh browser profile, one run each, longest gap between frames:

| First click on | 0.2 s after start | 3.5 s after start | Second visit |
|---|---|---|---|
| Cutaway | **688 ms** | 77 | 47 |
| Select a part | **652 ms** | 150 | 38 |
| Run mode | **1601 ms** | 64 | 34 |
| X-ray | 46 ms | 39 | 21 |

**Fix.** Request them right after the first picture, and let a mode change wait for `KHR_parallel_shader_compile` (three.js: `renderer.compileAsync`) while the old look stays on screen. Half a day, low risk. The fix itself was not built or measured.
**Where.** Last lines of `boot()` in `main.js`; `sync()`; `post.js` `prepare`.

### 5. Contact shadow at half size
Blur 0.68 to 0.19 ms at 512 instead of 1024 (slowed run: 1.12 to 0.31). It is the regular bump while steps play. One number, `studio.js` `makeContact`, `N`. The result is blurred anyway, but the picture was not compared: check the floor under small parts laid aside.

### 6. Moving the crank costs script time
`stage.apply` with the crank turning: 0.74 ms, **3.3 ms slowed 4x**; a step playing: 0.14 / 1.5 ms. `pose()` builds new matrix arrays for each moving instance. Reuse them, and compute each shaft once instead of once per piece on it. Gain not measured. `stage.js` `apply`, `pose.mjs`.

## Tried and rejected

| Idea | Result |
|---|---|
| Depth pass first, then shade once | Solid falls, but the extra pass eats it: whole frame +3 % orbit, +13 % step 6 |
| Cache the still part of the shadow and copy it each frame | Copying a 4096x4096 depth map takes about 1.2 ms; redrawing everything takes 0.6 to 0.85 |
| Occlusion culling (small number picture read back late) | Works. Before findings 1 to 3 it saved a further 14 to 20 % of the frame net of its own cost. After them an ideal version saves only 0.1 to 0.3 ms, adds 0.2 to 0.3 ms of script, and leaves up to 1542 pixels wrong for a moment in a fast turn. Not worth it now |
| Coarser levels (1 px error instead of 0.5) | Orbit: nothing. Close-up: solid 4.12 to 3.64, before finding 1. The levels are at 0.3 and 1.1 mm, so there is little between |
| Smaller shadow map, 2048 | 0.84 to 0.57 ms; finding 1 gives a similar gain with no loss of sharpness |

## Considered, not prototyped

- **Meshlets, cluster culling, WebGPU with compute culling, bolt impostors, a tighter vertex format, better triangle order.** They all attack geometry, which is 0.4 ms of a 1.6 ms pass. Small parts (under 25 mm radius) are 19 % of the triangles in the picture.
- **WebGPU** opens from a double-clicked file in Edge (tested), but is missing in stable Firefox on Linux and Android and on some Android chips [5]. After finding 3 there is no submission cost left for it to remove. See also `speed_foundations.md`.
- **Memory.** 1.47 million points and 3.1 million triangles over all levels: 29.5 MB of points, 37.3 MB of indices. 16-bit positions would save about 12 MB. Worth doing if engine variants multiply this or phones run out; it will not make frames faster.
- **Foveation, temporal anti-aliasing, baked lighting.** Not tested. Sharp edges and lettering are the subject here, and baked lighting is wrong as soon as a part moves.

## Leave alone

- **Drawing only when something changes.** At rest it stops after 40 frames; idle script cost is 10 ms per second (22 ms with all browser work).
- **The averaged still picture.** Best quality for the cost, and it hides every shortcut taken while moving.
- **Half-size AO, SMAA, tone mapping, the order of passes.** About 0.1 ms each at pixel ratio 1.
- **MSAA at level 3.** Without it the solid pass is 17 to 20 % cheaper and the resolve goes, but edges suffer. Lower levels already drop it.
- **Shadow reuse while only the camera moves.**
- **Quality steps.** A switch costs 12 to 24 ms, about one frame. Keep the rule that backs off.
- **Ghosts in two passes** (depth, then colour): correct without sorting, and halved by finding 1.
- **The table-in-a-texture for places and flags.** It is what makes findings 2 and 3 possible.

## Order of work

1 (minutes), 5 (minutes, look at the floor), 4, 2a to 2c, 3, then look at 2d and 6. Measure on a laptop with integrated graphics after 1 and again after 3: nothing here has been seen on one.

## Files

`.shots/p_render/`: `prof.js` (time per pass), `exp.mjs` (A against B), `pics.mjs` (picture comparison), `v2.js` to `v8.js` (variants), `patch_pool.mjs` (multi-draw), `v5.js` (occlusion), `probe.mjs`, `live.mjs`, `late.mjs`, `mk.sh` (rebuild `p2.html`; first copy `tools`, `src`, `parts.json`, `research/*.json`, `build/geo` and `build/lod` into the folder). In `v2.js` run on its own, every variant with `clip` draws no cut, so its cutaway times are void; use `v8.js`.

## Sources

1. https://registry.khronos.org/webgl/extensions/WEBGL_provoking_vertex/
2. https://web3dsurvey.com/webgl2/extensions/WEBGL_provoking_vertex
3. https://web3dsurvey.com/webgl2/extensions/WEBGL_clip_cull_distance
4. https://web3dsurvey.com/webgl2/extensions/WEBGL_multi_draw
5. https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
