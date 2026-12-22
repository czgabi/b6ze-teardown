# Speed review: loading and responsiveness

Measured 2026-12-22 on the test PC (GTX 1070 Ti, 12 threads), Edge headless with the real graphics chip, 1440x900, page opened from file://. Tools: `.shots/p_load/`.

How far to trust the numbers
- The PC was busy: other agents, the owner browsing, browsers at low priority. Absolute times are high and scatter. Compared pages ran in turn; every single value is listed where there are few.
- "Slowed 4x / 6x" is DevTools throttling of the main thread only. Workers and the graphics process stay fast. It imitates a weak processor, not a weak graphics chip.
- "Cold" = new browser profile, nothing cached. "Again" = second load in the same browser. A reopened browser that has seen the page before was measured only once in a series (5 runs, before the PC had to be kept free): 3425 ms median, against 4278 cold and 2775 again.
- One slip of mine: early on I deleted `.shots/speed.lock` once without checking whose it was. A timing run of another agent around 19:40 may have overlapped with mine.
- Not tested: phones, integrated graphics, Firefox, Safari, 120/144 Hz displays, long sessions of hours.

## 1. The start now

One quiet cold run of an unminified build of the same page, ms: script starts 227, parts read 287, light made 1477, shapes unpacked 1874, stage built 2040, panels 2052, first frame sent 3401, chip finished 3440.

| Waiting for | ms, that run | Share |
|---|---|---|
| Shaders of the light map (PMREM), main thread stopped | about 930 | 27 % |
| Shaders of the first picture, main thread stopped | about 1090 | 32 % |
| Graphics context, parsing, first script | about 500 | 15 % |
| Unpacking shapes, after the light is done (workers) | about 380 | 11 % |
| Building stage, panels, set up, upload | about 330 | 10 % |

**The 14.4 MB are not what makes it slow here. Two waits for the shader compiler are.** With the processor slowed 6x that reverses: script is most of it.

Ready to use = first picture. Nothing answers before that, because the main thread is blocked.

## 2. Prototypes

- v1 = ready-made light map, wasted shader builds removed, text painted before the work starts, shaders polled instead of waited for.
- v2 = v1 + meshoptimizer packing. v3 = v2 + cheaper page switches and panels.

Start, all runs, ms (index.html is the present page):

| | page | picture done | main thread blocked | longest block |
|---|---|---|---|---|
| cold, 1x | now | 2680 / 2334 / 2714 | 2214 / 1918 / 1738 | 1334 / 994 / 925 |
| | v1 | 1868 / 1853 | 815 / 644 | 336 / 225 |
| | v2 | 1978 / 1590 / 1764 | 760 / 568 / 540 | 326 / 267 / 231 |
| again, 1x | now | 1796 / 1471 / 1400 | 455 / 575 / 450 | 170 / 267 / 181 |
| | v1 | 1382 / 937 | 368 / 290 | 173 / 134 |
| | v2 | 1118 / 1248 / 1293 | 352 / 362 / 329 | 130 / 177 / 150 |
| cold, 4x | now | 3873 / 4140 | 2739 / 2884 | 938 / 1051 |
| | v2, v3 | 2993, 2918 | 1957, 1953 | 987, 891 |
| cold, 6x | now | 5576 / 5141 / 5656 | 3956 / 3819 / 4295 | 1825 / 1473 / 1650 |
| | v2; v3 | 6042; 5677 / 4353 | 4267; 3710 / 3016 | 2361; 1892 / 1463 |

At 1x: about 0.9 s sooner cold, about 0.2 s again, longest block down to a quarter. At 4x: about 1 s sooner (two pairs). **At 6x no gain is shown**: two of three pairs were slower.

Pictures: v1 differs from now by at most 1/255, v2 by at most 8/255 (whole-engine view, at rest). v3 on the Measure page and a part card: 0.3 to 0.4 % of pixels differ, all in the panel text, layout the same by eye.

## 3. Findings, best first

### 1. Make the light map at build time
- What: `makeEnvironment` (studio.js) builds a cube light map on every start. Its three PMREM shaders are compiled one by one while the page stands still (345 + 344 + 74 ms, plus 166 ms for the little room).
- Do: capture the finished map once (6 faces, 6 sizes, half floats), drop 3 of 10 mantissa bits, delta + gzip: **156 kB** (120 kB with 4 bits dropped). Prototype: `loadEnvironment` in `p_load/proj/src/app/studio.js`.
- Cost: half a day with a build step. Risk: low; the map must be rebuilt when the room or three.js changes. The prototype writes to three's private texture record; do it with a public path if there is one. Dark mode needs its own map or a tint.
- Better than the prototype: decode in a worker. It runs on the main thread now and may be why 6x gains nothing (not measured).
- Proof: `gl.mjs` shows no wait before "light made".

### 2. Stop compiling shaders nobody uses (a fault, minutes to fix)
- `renderer.compile(scene, cam.cam)` near the end of main.js runs with no render target set, so three builds 9 programs for direct screen output. The scene is never drawn that way. They queue in front of the ones that are needed. Remove the line, or set a half-float target first.
- `post.prepare` builds the three SMAA shaders with a quad that has normals; the real pass has none, so all three are built again in the first frame (88 + 92 + 24 ms standing still). Use a quad without normals.
- Not prepared at all: contact-shadow blur (44 ms) and one shadow program (29 ms).
- Proof: `keys.mjs` lists every program built and its twin.

### 3. Do not wait for shaders; show something meanwhile
- Now the first frame stops everything until its main shader is ready. Poll `program.isReady()` first (prototype), so lists and search work while the chip compiles.
- Let the browser paint once before `boot()`: text on screen after 60 / 60 / 88 ms in v2 against 256 / 428 / 312 now, at 1x. But v1 has the same change and took 412 / 276, so the smaller file seems to matter too. No difference at 4x and 6x.
- Then put a still picture of the engine under the canvas until the real one is ready. The opening view is always the same. Size at 1010x730: WebP 44 kB, AVIF 30 kB. Not built; it needs a transparent background, one picture per theme and per engine, and the same fit as `cam.fit`. It would show about when the text does: 0.1 to 0.4 s in these runs, against 2.3 to 2.7 for the real picture now.
- This is worth more than any packing: it covers the wait that cannot be removed.

### 4. Opening a page: forced layout (4x: 280 to 470 ms -> 50 to 145 ms)
- `pages.js sync()` calls `scrollIntoView` on the tab inside the click. That forces the whole new page to be laid out at once: 298 of 304 ms when Measure is reopened at 4x.
- Prototype: scroll a frame later and only if the bar overflows; keep hidden pages laid out with `content-visibility: hidden`; `content-visibility: auto` on page sections; `contain` on panel, card and dock.

| 4x, click to picture (ms, two runs) | now | v3 |
|---|---|---|
| Measure, first | 560 / 648 | 368 / 384 |
| Measure, again | 368 / 472 | 56 / 48 |
| Bolts, again | 280 / 384 | 96 / 144 |
| Bolts, first | 656 / 712 | 624 / 720 (no gain) |

- Bolts, first: `setTab` in views/bolts.js forces layout too (292 ms at 4x). Same cure.
- Cost: hours. Risk: `contain` changes what fixed or sticky children hang on; check phones and print.

### 5. Movement starts late (from the formulas, not a user test)
`camera.go` eases in and out over 1.1 to 1.5 s. Computed with `feel.mjs`:

| | 2 % of the way | 10 % | half | 98 % |
|---|---|---|---|---|
| select a part (1.1 s) | 189 ms | 322 | 550 | 912 |
| next step (1.4 s) | 240 ms | 410 | 700 | 1161 |
| spring, w = 8 | 27 ms | 67 | 210 | 730 |

- For about 0.2 s after a click nothing seems to happen, and that is by design of the curve. Use a critically damped spring that keeps its speed when the goal changes. Now a second click in flight drops the speed to zero and starts slowly again.
- `camera.project` moves the picture aside by 16 % a frame with no time in it: 383 ms at 60 Hz, 160 at 144 Hz, 767 at 30 Hz. A fault; use `1 - exp(-dt / .1)`.
- Dragging trails the hand by about 82 ms (tau .09), 49 px at 600 px/s. Use about .035 while the button is down and keep .09 for the run-out.
- `tick` ignores hovering while the camera glides (`!cam.flying`), so for 1.1 to 1.5 s after each click no part lights up.
- Jumps in the guide run at a steady speed and stop dead (0.42 steps/s at the end). Ease the last bit.
- Good already: a drag or wheel interrupts a glide at once; frames longer than 50 ms slow the motion instead of making it jump.

### 6. Picking trees are built on the main thread
- First hover: 168 ms to the next picture, 424 at 4x. Later hovers: under 16 ms.
- All 278 trees take 520 ms in Node, the largest 55 ms. They are built one per idle frame, or at once when the mouse needs one.
- Do: build them in the unpacking workers and hand them over (`MeshBVH.serialize`). Nodes are 10.8 MB. Not built. Cost: half a day, low risk.

### 7. meshoptimizer packing: 14.4 -> 9.0 MB
All shapes round-tripped, same coarser levels:

| | gzip | in the page | decode in Node |
|---|---|---|---|
| now | 9.63 MB | 12.83 | 354 ms |
| same scheme, 0.02 mm grid, 2-byte normals | 8.21 | 10.94 | 301 |
| meshoptimizer codecs + gzip | **5.36** | **7.14** | **86** |

- Error: points move at most 0.010 mm, normals turn at most 0.94 degrees. Decoder adds about 30 kB and works in a blob worker from file://.
- From a local disk it gains little by itself: v2 against v1 is within the noise. Take it for sending, hosting and phones, and before the engine variants multiply the shapes.
- Cost: written (`pack2.mjs`, `unpack2.js`), needs tests. Risk: low.

### 8. Script at the start, for weak processors
At 4x, inside about 1.9 s of `boot`: stage 531 ms (schedule 195, pool 157), adding shapes 220, sync 171, panel 144. One easy win: `familyIndex` searches a list by name for every point (78 ms at 4x); look it up once per finish (in v3). After that: build the Torques and About panes when first opened, and move `makePool` into a worker. The last two are not measured.

### 9. Scrubbing the guide at 4x: 144 ms per picture, 40 at 1x
Over 20 inputs: wrench fitting (`toolfit.js`, ray tests) 312 ms, card 181 ms of forced layout, `insets()` 47 ms. Skip wrench fitting while the slider is held; rebuild the card when it rests. Not built.

## 4. Other input, click to picture

ms, worst value, 1x then 4x: tab 40 / 64, search letter 48 / 80, next step 64 / 128, mode 96 / 216, part in the list 16 / 56, another part in the picture 96 / 112. The first click on a part took 248 / 504; the ghost and outline shaders are probably still compiling then (they start 0.9 s after the first picture). All fine except that first click; finding 2 frees the queue for it.

## 5. Memory

| | heap | buffers | elements |
|---|---|---|---|
| just started | 9.6 MB | 97.5 MB | 7 557 |
| 120 cards | 11.4 | 116.4 | 7 557 |
| 90 steps | 11.9 | 117.0 | 7 564 |
| every page three times, 30 mode changes | 13.9 | 117.1 | 23 355 |

No leak in this run of about a minute. Buffers on the chip, by calculation: 66.7 MB (points 23.6, normals 5.9, index 37.3). The pool copies shared meshes per instance, 1.57 times the unique points. That is a fair price for a handful of draw calls. The three coarse levels make the index the largest item.

## 6. Leave alone

- **gzip.** On the present data zstd saves 7 %, brotli 5 %. Browser support is uneven. Base85 or UTF-16 text saves disk, not time.
- **Coarser levels in the file** (1.9 MB). Making them at start would need the simplifier in the page (not measured).
- **Mesh sharing.** Only 88 kB of points are stored twice. Procedural bolts would save next to nothing.
- **Splitting parts.json.** 220 kB gzipped, read in about 60 ms.
- **Unpacking in blob workers.** Works from file://, has a fallback, never blocks.
- **A coarse engine first, detail later.** On this PC shapes are ready well before the shaders. A still picture does the job with less.
- **`sync()` on every slider move.** Wasteful but 9 ms at 1x. Fix the forced layouts inside it instead.

## 7. Order of work

1. Finding 2 and the `project()` fault: under an hour, no risk.
2. Findings 1 and 3: the start.
3. Findings 4 and 5: the feel.
4. Findings 6 and 7, before engine variants are added.
5. Findings 8 and 9, once a real weak machine has been tried.

Sources: MDN "WebGL best practices" (parallel compile, blocking calls), MDN "DecompressionStream" (formats), meshoptimizer js/README (codecs), three.js 0.188 source in node_modules.
