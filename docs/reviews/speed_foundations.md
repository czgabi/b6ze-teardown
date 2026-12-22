# Speed review: the foundations

Devil's advocate review, 22 December 2026. The renderer's inner workings and loading have their own reviews; this one asks whether the thing is built on the right ground.

**How it was measured.** Headless Edge through `tools/browser.mjs` on the test PC (GTX 1070 Ti), three.js 0.188. Graphics times are `EXT_disjoint_timer_query_webgl2`, 12 rounds of 6 frames with A and B alternating, given as median / worst. Page 1440x900, picture 1116x800 or less, device pixel ratio 1. The instrumented page was an unminified build of the same source with a few internals exposed. Other agents used the PC during some runs, so treat differences under about 20% as noise.
Scripts and raw numbers: `.shots/p_devil/` (`gpu.mjs`, `run3.mjs`, `geo.mjs`, `geo2.mjs`, `poster.mjs`, `frame.mjs`, `ab.js`, `geo.json`, `seen.json`). `gpu.mjs` and `run3.mjs` need that instrumented build, which was deleted to save space: copy the source, add `window.__x = { THREE, renderer, scene, cam, post, stage, mats, app, facts, render, placeLabels, dock }` before `window.exhibit` in `main.js`, build with `--debug`.
**Not measured at all:** integrated graphics, real phones, Safari, Firefox, and any engine other than three.js actually drawing this model.

---

## 0. Verdict

1. **Keep the web page and three.js with WebGL.** Changing engine cannot buy a gain anyone would feel: on this PC a moving frame costs 1.5 to 2.2 ms of graphics time and about 0.9 ms of script, against 16.7 ms available at 60 Hz.
2. **Ship the same build twice.** The single file for double-click on a computer, and a hosted copy for phones and tablets. The double-click file does not work on an iPhone, so today the phone target is missed completely.
3. **The biggest fault is not speed, it is framing.** At the moment of the work, the step's own parts fill a median of 4% of the picture. In 12 of 45 steps it is under 2%. A faster engine would show the same small parts.
4. **The structure is good for one engine and closed to a second.** Five places break, all small, all fixable before variant work starts.
5. **Do not spend time on triangles.** The whole engine at full detail, plain colour, costs 0.42 ms.

---

## 1. Is a web page the right vehicle?

### What a new engine could save

| Scene | Triangles drawn | Moving frame, graphics ms | Still frame, graphics ms | Script in the draw call, ms |
|---|---|---|---|---|
| Whole engine | 663k | 1.87 / 2.10 | 2.18 / 2.51 | 0.60 / 1.02 |
| Step 6 | 943k | 2.17 / 2.29 | 2.88 / 4.32 | 0.50 / 0.77 |
| Step 30 | 496k | 1.48 / 1.70 | 1.92 / 2.22 | 0.40 / 0.58 |
| Pulled apart | 638k | 1.54 / 2.21 | 2.02 / 2.76 | 1.22 / 2.08 |
| All 1.71 M triangles, plain colour, no effects | 1,715k | 0.42 / 0.43 (step 6 run) | | 0.05 / 0.08 |
| The same at the coarsest level | 564k | 0.16 / 0.16 (step 6 run) | | 0.03 / 0.05 |

(The running cutaway is left out of the table: my test turned the crank through a path that also refreshes the panels, so its moving figure is not the page's.)

- About four fifths of the frame is lighting, shadow, ambient occlusion and anti-aliasing. A different engine would have to do the same work on the same graphics chip.
- Script per frame, averaged over 100 to 300 calls: the whole draw call 0.88 ms (95th percentile 2.7), of which choosing detail levels 0.21; moving the parts of a step 0.11, or 0.73 with the engine running; dock 0.02. Even a perfect engine with no overhead gives back under 1 ms here.
- On a weak laptop the graphics share will dominate more, not less. That is an inference, not a measurement. The levers there are pixels and effects, which `post.js` and the quality ladder in `main.js` already control.

### WebGPU, tried

Same browser, opened from `file://`, 660,000 triangles, standard material, no effects, script time per frame, 50 frames:

| | 100 draws | 1,000 draws |
|---|---|---|
| WebGLRenderer (now) | **0.3** / 1.0 ms | **2.3** / 11.1 ms |
| WebGPURenderer on WebGPU | 1.1 / 2.1 | 4.0 / 17.5 |
| WebGPURenderer on its WebGL 2 fallback | 0.9 / 4.3 | 5.1 / 26.2 |

WebGPU does open from a double-clicked file in Edge. It is slower in script here, and this page makes only 47 to 142 calls a frame, so it has no draw-call problem for WebGPU to solve. The three.js manual still calls it experimental, says `ShaderMaterial`, `onBeforeCompile` and `EffectComposer` passes are not supported, and calls WebGLRenderer the recommended choice for pure WebGL 2 applications [1]. Moving would mean rewriting the shaders in `material.js`, `post.js`, `studio.js`, `running.js` and `flowview.js`. The same manual says no large new features are planned for WebGLRenderer, so this is "not now", not "never".

### The candidates

"Felt" means what the owner would notice. Rows without a number or citation in them are my judgement.

| Option | Size and start | Double-click | Text, tables, search, links, screen readers | Tests | Cost to move | Felt |
|---|---|---|---|---|---|---|
| **Single three.js file (now)** | 14.4 MB; library part of the script 638 kB | Computer yes, iPhone no [2] | Native | 144 `test()` calls run on it | none | baseline |
| **Same build as a hosted folder** | Same bytes, shapes fetched when needed | No, a link | Native | Same tests | Small | Works on phones; second visit from cache |
| **Hosted and installable (PWA)** | Same | No. Needs https or localhost; `file://` does not qualify [3] | Native | Same | Small, on top of the folder | Icon on the home screen, offline |
| three.js WebGPURenderer | Minimal bundle 844 kB against 548 (234 / 138 gzipped), measured | Yes in Edge, tested | Native | Shader tests redone | All shaders | Nothing, or slightly worse |
| Babylon.js 9.40 | Minimal bundle 2,140 kB, 502 gzipped, measured | Yes | Native | Rewrite of stage and pool | High | Nothing |
| PlayCanvas 2.25 | Minimal bundle 1,067 kB, 279 gzipped, measured | Yes | Native | Same | High | Nothing |
| Own WebGL 2 renderer | Saves up to about 0.6 MB of 14.4 | Yes | Native | Rewrite | High, and permanent upkeep | Nothing |
| Rust, Bevy or wgpu, to the web | Bevy reported 13 MB raw, 3.9 MB compressed in 2023 [4]; no newer figure found | Not checked | Must be rebuilt in HTML beside it | Rewrite | Very high | Nothing |
| Godot 4 web | Empty project 6.3 MB release (4.6.2) [5]; web export is WebGL 2 Compatibility only [6] | Documentation says serve it from a web server [6] | Drawn inside the canvas, or HTML beside it | Rewrite | Very high | Longer start |
| Unity 6 web | Default URP template about 7.7 MB [7]; an empty project 12.5 to 14.7 MB in another test [8] | Not stated in the pages read | Same problem | Rewrite | Very high | Longer start |
| Unreal 5 | No official web export; Pixel Streaming needs a server with a graphics card [9] | No | No | Rewrite | Extreme | Prettier on a gaming PC, useless elsewhere |
| Godot, Unity or Bevy as a desktop program | An installer per system | An .exe, with a warning if unsigned | Rebuilt by hand | Rewrite | Very high | At best 1 ms on this PC |
| Tauri or Electron shell | About 3 to 5 MB and 60 to 85 MB for an empty app (blog figures) [10] | After installing | Native | Same page | Small | Nothing: it is the same browser engine |
| Pre-rendered film or pictures only | Every step, direction and angle multiplies the size | Yes | Native | New | Medium | Loses free turning, picking, cutting: the point of the page |
| Gaussian splats | | | | | | Wrong tool: a captured look, not separate solids that move, cut and are picked |
| glTF or USDZ viewers | | | | | | They show a model. They do not run 45 steps, tools, belts and flows |

### Recommendation

**One source, two outputs, plus one baked picture.**

1. `index.html`, unchanged in principle: one offline file, double-click, computers.
2. `dist/`, the same page with each `geo:` block as its own file, a manifest and a service worker, on any https host. Choosing a host and publishing need the owner's decision and account.
3. A baked still of the engine behind the canvas until the live one is ready.

**What breaking the one-file rule buys.** For computers, almost nothing, so do not break it there. For phones it is the difference between working and not: on an iPhone with iOS 27, a local HTML file could not be opened in Safari, and the Files preview did not run its script (one published test, 11 November 2026 [2]; I had no phone to repeat it). It also lets a second engine load only when chosen, instead of adding up to about 6.6 MB to everybody's file (section 2).

**The hybrid, exactly.** Tried in `.shots/p_devil/poster.mjs`: one WebP of 23 kB, placed in the page's own `<style>` before the data:
`#stage { background: #a5aba6 url(data:image/webp;base64,...) center / auto 100% no-repeat }`.
With the processor slowed 4x, four runs each, alternating:

| | First content | Live engine |
|---|---|---|
| Now | 152 ms (worst 212), the words "Unpacking the engine" on grey | 2,539 (2,725) |
| With the picture | 156 ms (worst 184) | 2,749 (2,829) |

- The live engine does not come sooner; it was about 0.2 s later here, which may be noise. What changes is what is on screen during those 2.5 seconds. A screenshot at 0.9 s already shows the whole engine (`poster_shot.png`).
- I did not measure when the picture itself was painted, only that it is there at 0.9 s and that first content did not get later.
- To finish it: `tools/build-page.mjs` takes the picture from the built page itself, one for light and one for dark, one more for a tall phone. Reserve the heights of the top bar and dock from the start, because the picture sits a few pixels off until they are filled. Hide the "Unpacking" text over the engine and fade the canvas in over 150 ms. Skip the picture when the address asks for a step or part.
- Do not bake more than this. Frame-by-frame films of the steps would fight the free camera.

**When this would change**
- A measured integrated-graphics laptop cannot hold 30 frames a second at the lowest rung, *and* the plain-colour draw alone is most of that frame. Then the geometry is too heavy, and the answer is coarser levels, still not a new engine.
- The product becomes a game: free assembly with physics, hands, VR. Then Godot or Unity is right and the reference pages stay on the web.
- Tens of thousands of moving pieces, or three.js drops the "experimental" label: revisit WebGPU.
- More than two complete engines: the folder becomes the main product and the single file carries one engine.

---

## 2. The structure

### What is good, leave it

- The data, solids, kinematics, steps, page split is right. Solids receive their numbers as arguments (`tools/build-geometry.mjs` passes the context in), so they can be built for another engine without touching the page.
- `kin.mjs`, `pose.mjs` and `readDims(P)` are functions of the data, not globals.
- Pages beside the engine sit behind a contract and a safety net (`views/CONTRACT.md`, `pages.js`).
- Assuming four cylinders in line with two cams is fine for this engine family. Do not generalise it.

### What breaks first with a second engine, in order

1. **`src/app/stage.js`, `addModule`:** a part id that already exists is ignored with "part built twice, second copy ignored". Two crankshafts cannot be loaded.
2. **`src/model/context.mjs`:** reads the one `parts.json` when it is imported. Every tool and the tests share that single engine.
3. **`src/teardown.mjs`, `STEPS`:** one fixed list, imported by five files in `src/app`, the Faults page, `guide.mjs`, `jobs.mjs`, `moves.mjs`, five tools and five tests. A turbo or a different front drive changes steps.
4. **`src/app/pages.js`, `open`:** each page receives `facts, D, K, flows` once, on first opening, and is kept. After a switch, Cam timing would go on calculating the old engine. This one is silent, and the numbers would be wrong.
5. **`src/app/pool.js`, `makePool`:** writes one global table (`table.value = tex`) and frees its arrays after upload. Two engines cannot stand side by side, and a switch needs a rebuild. On this PC the build step takes 105 to 130 ms after the shapes are unpacked (two starts), so rebuilding is acceptable.

Also single-engine: `enclosed.json`, `stepviews.json`, the `NEEDS` table in `jobs.mjs` (about five minutes to regenerate, by the notes in PROGRESS.md), and part names typed into code: about 190 different names in `views/measure.js`, 157 in `jobs.mjs`, 53 in `views/circuits.js` (rough pattern count).

**Size.** 31 parts would plausibly differ between two complete engines (block, head, crank, pistons, rods, cams, manifolds, sump, pumps and so on). At today's detail they are 5.0 MB compressed, about 6.6 MB in the file. One more full engine makes about 21 MB, two about 28. Single tuning parts are small: most parts here are well under 0.3 MB.

### The smallest set of changes

| File | Change |
|---|---|
| `engines/<id>.json` (new) | An engine is a base plus differences: `{ base, parts: { id: changes }, drop: [], add: [], steps: [edits], sources }`. Never a second full copy of `parts.json`. A value not proven for that engine must say so and not silently inherit "Verified" |
| `src/engine.mjs` (new) | `makeEngine(id)` returns `{ P, D, K, timing, pose, steps, moves }`. The only place these are made |
| `src/model/context.mjs` | Becomes `makeContext(engine)` |
| `src/teardown.mjs`, `src/moves.mjs` | `STEPS` stays as the base; `stepsFor(engine)` applies the edits; `movesFor(ins, tilt, steps)` |
| `tools/build-geometry.mjs`, `tools/build-page.mjs` | Shapes named by content, one manifest per engine listing part to shape. Shared shapes are stored once. Enclosed parts and step views per engine. Second output `dist/` |
| `src/app/stage.js`, `pool.js` | `dispose()`, and the table belongs to the pool |
| `src/app/pages.js` | On a switch: hide, drop every live page, open again |
| `src/app/main.js` | Split into `boot.js` (once: renderer, light, panels), `open-engine.js` (per engine), `guide.js` (time, steps, camera), `labels.js`, `testapi.js`. Nothing else |

Order: `engine.mjs` with only the base engine and all tests green, then `dispose` and a reopen of the *same* engine as a test, then the first real variant. Side-by-side comparison should be two pictures or a flip between engines, not two live pools.

**Swap and tuning parts** should not be engines. They are a set of changes laid over the current engine, with a "fits" rule and a source. Most need text, a number and a highlight on the existing part. Only a few deserve a new solid (turbo manifold, throttle bodies, lightened flywheel).

### Long lines and dense code

1,956 of 5,633 lines are over 200 characters; the longest is 2,280 (`views/measure.js`). `main.js` is 49 kB in 186 lines.

- **At run time: no cost.** The page is minified anyway.
- **For the work: a real cost.** A change of one word marks a line of hundreds of characters as changed, so differences are unreadable and two agents editing the same function collide. `main.js` is too large to read in one call of my tools. The start-up, camera, guide, labels and test hooks are all in one closure.
- **Fix:** run a formatter once over `main.js`, `stage.js`, `schedule.mjs` and the views, at a moment when no agent is editing, as a commit of its own. Check it by comparing the minified bundles before and after. Leave the model files alone; they read like tables.

---

## 3. Parts and geometry

Totals: 166 parts, 862 placed pieces, 1.71 M triangles at full detail, 1.15 M stored, 0.56 M at the coarsest level.

**First, the size of the prize.** Drawing everything at full detail instead of the coarsest costs 0.26 ms per pass on this PC. Removing triangles will not be felt here. It matters for memory and possibly for weak chips. From the counts, the pool holds about 67 MB on the graphics side (1.47 M points of 20 bytes, 3.1 M triangles over all levels) and keeps 24 MB in script; that is worth attention on phones, because every repeated bolt has its own copy of its points.

### Too dense

| Part | Triangles, full / coarsest | Largest it appears in any step (pixels of about 893,000) | Verdict |
|---|---|---|---|
| Head bolts (10) | 39,800 / 20,080 | 3,192 | Worst case. The 0.3 mm level saves nothing, because the threads are cut as rings |
| Everything threaded, 21 parts | 234,392 / 85,804 | small | 14% of all triangles, mostly thread rings. Give threads their own level without rings |
| Valve springs (16) | 76,736 / 18,800 | 5,612 | Fine at the coarse level |
| Valve stem seals (16) | 20,736 / 13,088 | 364 | Levels hardly work. A quarter would do |
| Oil control rings | 23,104 / 5,192 | 880 | Fine at the coarse level |
| Valve guide clips (16) | 10,816 / 2,656 | 0 | See below |

Compressed, bolts, nuts, studs, screws and washers (21 parts) are only 0.27 MB of 9.8 MB. Do the threads when a modeller is in those files anyway, not as a project of its own.

### Too coarse

Measured as the height of a facet's bow, in pixels, if the part filled a 620 pixel picture: oil drain plug 4.3, oil filter joint 4.2, throttle dashpot 3.2, crank pulley bolt 2.4, flywheel bolts 2.4, alternator 1.8, oil filter 1.5. The page does not go that close to small parts (`app.frame` stops at 320 mm), so the visible error is smaller. Worth fixing only on the **oil filter, alternator and crank pulley bolt**, by raising the segment count. Everything else is round enough.

### Never or hardly seen

Four pictures in each of the 45 steps, plus the front view:

- **Never one pixel:** valve guide clips, head bolt washers, cam cover baffles, thermostat housing O-ring. **Under 10 pixels:** oil pump outer rotor, oil pump relief valve.
- 24 parts never reach 400 pixels, 89,000 triangles together (5%). Many are gaskets, which are thin by nature.
- The outer rotor and relief valve have a step made for them ("Inside the oil pump"). That is a camera fault, not a geometry fault.
- I looked from the guide's own camera only. Selecting a part shows it properly, so none should be deleted.
- From the front view, 92 parts with 47% of the triangles and 2.9 of 9.8 MB are invisible. They could be unpacked after the first picture. That belongs to the loading review.

### Normals, slivers, duplicates: leave them

- Triangles whose shading points more than 60 degrees away from their surface: 2,049, covering about 5 square millimetres in total. Nothing to fix.
- Slivers (longest side over 20 times the width): 114,095, or 10% of the stored triangles, from the boolean cuts; the flywheel has 26%. The mesh export already handles their normals. They waste a little work and are not visible.
- Same volume and area under a different name: 18 groups, 0.2 MB of 9.8. Naming shapes by content (section 2) removes the exact ones for free.
- The two detail levels cost 2.0 MB compressed, about a fifth of the geometry. They earn it. Leave them.

---

## 4. Animation and interaction

### The main fault: you cannot see the work

Share of the picture filled by the parts of the current step, best of three moments:

- median **4.0%**; best step 13.9% (water pump)
- under 5% in **27 of 45** steps
- under 2% in **12**: spark plugs and dipstick, lifting eyes, oil jets, rod caps, valve springs, rings and pins, ignition, water side, manifold stay, oil filter, pistons, timing belt

(A belt or a ring is thin, so its share is always low. The spark plugs, rod caps and valve springs have no such excuse.)

I expected the cause to be the camera's minimum distance or the path it includes. Measured (`frame.mjs`), it is neither: the 620 mm limit applies in 2 of 45 steps, and leaving out the path would shrink the framed box by only about 10%. The causes are:

- **`stepView` in `main.js` frames all parts of a step at once, and they are spread over the whole engine.** Spark plugs share a step with the dipstick (box 671 mm across), the front lifting eye with the rear one (632 mm). The camera then stands 1.7 to 2.4 m away from parts of a few centimetres.
- The margin of 1.3 around that box. By arithmetic, 1.05 would make everything about 1.5 times larger in area.
- Parts hidden behind others. The share counts only pixels that can be seen.

So the camera has to follow the group that is moving now (the phases and `u.windows` already say which), not the step as a whole. Steps that join two far-apart jobs should be split or given two stops.

Playing it all takes **10.2 minutes** apart and **11.3** together at normal speed; a step is 12 s in the middle and 34 s at most (camshafts). Nobody will watch that. It is a set of 45 short clips and should behave like one.

At step 22 there are about 32 controls on screen before the step list and the card: 7 pages, 4 tabs, 8 view buttons, 3 modes, 2 directions, 3 transport buttons, speed, 3 toggles and the list button.

### What the research says

- Animation beats still pictures most clearly for exactly this kind of content, hand procedures: effect size 1.06, against 0.37 overall [11]. The animation itself is the right idea.
- Its known weakness is that it is gone before it is understood [11]. The answer is short pieces that stop, repeat and can be read at rest.
- Instructions built on step size, part highlighting, action arrows and a view that shows the action cut assembly time by 35% and errors by 50% in one study [12]. This page has the steps. It lacks arrows, and the views are the weak point.

### What to borrow, and what each replaces

| From | Idea | Replaces |
|---|---|---|
| Assembly research [12] | **A wide view for one second to say where, then a close stop for each group as it moves.** Follow the first piece out | The single view in `stepView` and `stepviews.json` |
| LEGO and IKEA booklets (general knowledge) | **A strip "in this step":** each part and fastener as a small picture with its number, "4x", size and torque. Tap to find it on the engine | The text list of fasteners at the bottom of the card |
| LEGO booklets (general knowledge) | **What is new is coloured, what is done is quiet.** Tint the step's parts before they move and dim the rest slightly | Hunting for a grey bolt on a grey engine |
| Assembly research [12] | **An arrow for the direction of removal** at rest, so a paused step or a printed page still explains itself | Having to press play to learn the direction |
| BILT, which offers replay, skip and tap-a-part on each step [13] | **Each step stops at its end and can be repeated.** Next plays the next one. "Play all" becomes a menu entry | The 45-part scrubber as the main control. Keep a thin bar for progress |
| *Wrench*, where bolts carry their real torque and the player tightens by hand [14] | **"Your turn":** the page names the next part, the reader clicks it, a wrong click says what is in the way. The blocking data exists already in `NEEDS` (`jobs.mjs`) | Watching all 45 steps passively. The best new feature for the least new data |
| *Car Mechanic Simulator*, which separates examining from dismantling [15] | **Click a part, see "8 things come off first", press "Show me".** Links the part card to the job planner | Finding the Plan a job page yourself |
| Exploded-view configurators (general knowledge) | **Explode one assembly:** the head, the oil pump, one piston | The one "Pull apart" slider for all 166 parts |
| Service manuals (general knowledge) | **Scrub inside a step by dragging the part itself** along its path | Fine positioning on a 45-part slider. Try last, touch makes it hard |

Do the first four before anything else in this section.

---

## 5. What to cut

Ranked by how much is freed for how little is lost.

1. **The snapped-belt animation.** It adds states to `running.js`, `main.js`, `stage.js` and `pose.mjs`, and its own card says the result is "not evidence about the real engine". Keep the text and sources on the Faults page.
2. **Playing all 45 steps as the main control.** Make it a menu entry.
3. **"Show what is off" as a camera flight to the bench.** Replace it with the parts strip. Then also ask whether the parts need to be laid out on the floor at all: an earlier fix was needed for a laid-aside sump that hid step 36. Letting parts fade once clear of the engine would remove `layout.mjs` and that whole kind of fault.
4. **The Confidence button in the main toolbar.** The ratings on the cards are essential; colouring the whole engine is for whoever maintains the data. Move it to About.
5. **Half of the view buttons.** "Timing side", "Valvetrain" and "Crank from below" belong in one Views menu.
6. **The Follow and Tools switches.** Following should stop when the reader turns the engine, which it already does, and resume with the next step. Tools can always be shown.
7. **A regenerated job planner for every engine variant.** 28 hand-written exceptions and a five-minute analysis for one engine. Keep it for the base engine and say so on the others.

Do not cut: the evidence ratings, the manual links, Bolts and torques, Measure, the flows, the running mode. They are why this is more than a pretty model.

---

## 6. Ranked list

| # | What | Gain felt | Work and risk | How to prove it |
|---|---|---|---|---|
| 1 | Step camera: frame the group that moves now, with a smaller margin (`main.js` `stepView`, `stepBox`) | Very large | Medium: too many camera moves would be worse than too few | `run3.mjs` again: median share over 10%, no step under 3% except thin parts; `blocked()` not worse |
| 2 | Hosted copy of the same build, `dist/` with manifest and service worker | From nothing to working on iPhone | Small; needs the owner's host and account | Open on a real iPhone and an Android phone, then again offline |
| 3 | Baked picture behind the canvas | Large on slow machines | Very small | Screenshot at 0.5 s with the processor slowed 4x |
| 4 | Highlight, arrow and parts strip per step | Large | Medium | A person names the next part to remove from a paused picture |
| 5 | `src/engine.mjs`, `dispose()`, pages rebuilt on a switch, **before** any variant | None now; prevents wrong numbers later | Medium | Close and reopen the same engine in a test: same numbers, no growth in memory |
| 6 | Steps that stop and repeat; "Play all" in a menu | Medium | Small | Usability run |
| 7 | "Your turn" mode on the `NEEDS` data | Large for learning | Medium | Every step solvable; wrong clicks name the right blocker |
| 8 | Format and split `main.js` once | None for users | Small, if nobody else is editing | Minified output unchanged by the formatting |
| 9 | Threads without rings at the first detail level | None on this PC | Small | Triangles in step 6 |
| - | New engine, WebGPU, native program, fewer triangles everywhere | None measured | High | - |

**Test one real integrated-graphics laptop and one real phone before any further speed work.** Every speed number in this project comes from one gaming graphics card.

---

## Sources

1. three.js manual, WebGPURenderer: https://threejs.org/manual/pages/webgpurenderer.html
2. Hostsmith, opening an HTML file on an iPhone, test of 11 November 2026 on iOS 27.0.1 (a hosting company's blog, so an interested party): https://hostsmith.net/blog/open-html-file-on-iphone/ . A search summary of Apple's user forum says the same for iOS 18.5; I did not open that thread.
3. MDN, making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
4. Bevy size, May 2023, read in a search summary only: https://axebps-redlib.hf.space/r/rust/comments/13lb0h8/bevy_webgpu/jkpa8mx/?context=3
5. Godot web size test: https://github.com/JohannesDeml/Godot-Web-LoadingTest
6. Godot documentation, exporting for the web: https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html
7. Unity 6.0.23 template sizes, search summary only: https://gist.github.com/aras-p/740c2d4f9977ce92b7de72b1394dd365
8. CrazyGames, Unity optimisation tips, search summary only: https://docs.crazygames.com/resources/optimization-tips/
9. Unreal and HTML5, forum and a vendor's page, search summary only: https://forums.unrealengine.com/t/ue5-export-to-html5/1625616 , https://www.summerengine.com/make-great-games/unreal-engine-html5-export.md
10. Tauri and Electron sizes, blogs, search summary only: https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4 , https://dev.to/levminer/tauri-vs-electron-real-world-application-eah
11. Höffler and Leutner 2007, search summary only: https://doi.org/10.1016/j.learninstruc.2007.09.013 . The point about animation being transient is Ayres and Paas 2007, quoted in the same results. A later analysis (Berney and Bétrancourt 2016) finds a smaller overall effect, 0.23.
12. Agrawala and others 2003, and the companion study by Heiser and others, search summary only: https://graphics.stanford.edu/papers/assembly_instructions
13. BILT, App Store text, search summary only: https://apps.apple.com/app/id879452214
14. *Wrench*, Steam page and developer replies, search summary only: https://store.steampowered.com/app/936720 , https://steamcommunity.com/app/936720/discussions/0/2962768718565050872
15. *Car Mechanic Simulator 2021* guide, search summary only: https://www.gamepressure.com/car-mechanic-simulator-2021/replacing-parts/z2ebf5
16. WebGPU support by browser, last edited 2 October 2026 (Chrome and Edge 113, Safari 26, Firefox 141 on Windows; gaps on Linux and Android): https://github.com/gpuweb/gpuweb/wiki/Implementation-Status

"Search summary only" means the figure comes from a search result's summary and the page itself was not opened. None of those decide the recommendation.
