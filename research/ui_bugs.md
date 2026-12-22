# UI and animation bugs, B6ZE teardown

Tested 22 December 2026 on a frozen copy of `index.html` built at 17:02. Source line numbers match that build. No source file was changed.

- **Reproduced** means it was seen in a real headless Edge page. The scripts are `.shots/x_1.mjs` to `x_10.mjs`; the pictures are `.shots/x_*.png`.
- **The fixes have not been applied or tested.** They come from reading the code.
- The tests are one-liners in the style of `tests/page.test.mjs`. `ev` runs code in the page and `X` is `window.__exhibit`. They have not been run.
- Step numbers are the take-apart numbers (1 to 45), also when putting together.

## A. Reproduced bugs, worst first

### 1. The picture dies for good when the graphics context is lost
- **Steps:** open the guide, lose the WebGL context (driver reset, sleep, too many tabs), let it come back. Tested with `WEBGL_lose_context`.
- **Expected:** a message, then the engine again.
- **Actual:** blank picture and no message. After the restore it stays blank and throws `Cannot read properties of null (reading 'byteLength')` on every frame (252 errors in a few seconds). The dock freezes: it says step 6 while the card says step 7.
- **Cause:** nothing in `src/app` listens for `webglcontextlost` or `webglcontextrestored`. The geometry arrays are freed after upload (`pool.js`), so three.js cannot upload them again.
- **Fix:** in `main.js` after line 13: on `webglcontextlost` call `preventDefault()`, stop drawing in `tick` and show "The 3D view stopped. Reloading". On `webglcontextrestored`, reload with mode, step, direction and page in the address.
- **Test:** `await ev("canvas ext.loseContext(); wait; ext.restoreContext(); wait"); assert.equal(await ev(X + ".errors.length"), 0); assert(await ev("app.stage.drawn && !document.querySelector('#load').hidden || pictureNotBlank()"))`

### 2. Isolate gets stuck: 165 of 166 parts vanish with no way back in sight
- **Steps:** Explore, select the sump, Isolate, then any of: Next step, a view button, Hide, Snap the timing belt.
- **Expected:** isolation ends when the part is deselected.
- **Actual:** `part: null, iso: 'oil_pan'`. Only the sump is drawn, in every later step, and no card offers a way out. "Hide" on an isolated part leaves it as the only visible part. The address `?iso=oil_pan` alone does the same. Pictures: `x_iso_next.png`, `x_iso_hide.png`, `x_iso_view.png`, `x_iso_snap.png`.
- **Cause:** `main.js:52, 64, 67, 68, 70, 71, 106` clear `S.part` but not `S.iso`. `lookOf` (`main.js:79`) checks `S.iso` first.
- **Fix:** at the start of `sync()` (`main.js:81`): `if (S.iso && S.iso !== S.part) S.iso = null;`. In the address reader (`main.js:182`): `if (u.iso && !u.part) u.part = u.iso;`.
- **Test:** `app.select('oil_pan'); app.set({ iso: 'oil_pan' }); app.stepBy(1); assert.equal(app.S.iso, null)`

### 3. Changing direction in mid-step makes parts jump
- **Steps:** stop inside a step, press "Put together" (or "Take apart").
- **Expected:** the parts start back from where they are.
- **Actual:** 106 of 135 cases (45 steps at 25, 50, 75 %) jump more than 5 mm in one frame. Worst: exhaust manifold nuts 3145 mm (step 2, 50 %), cam cap bolts 2929 mm (26, 50 %), exhaust studs 2847 mm (32, 75 %), flywheel bolts 2132 mm (33, 75 %), cam cover bolts 2116 mm (20, 50 %). The switch also blocks the page for 33 ms on average, 68 ms at most. Data: `.shots/x_flip.json`.
- **Cause:** `main.js:62` keeps the time `A`, while `stage.js:97` builds a new schedule in which the same `A` is a different pose. At whole steps both schedules agree, so only mid-step switches jump.
- **Fix:** keep the old schedule until a step boundary. In `setDir`, when `A` is not whole, set `goalA` to the boundary that lies in the new direction and `chase = true`. Set `stage.direction` only when `abs(A - round(A)) < 1e-6`. Labels and tools must read `stage.direction`, not `S.dir`, until then. Build both schedules once at start to remove the pause.
- **Test:** `setStep(1, .5); const a = instances('exhaust_manifold_nuts'); app.setDir('on'); oneFrame(); assert(maxMove(a, instances('exhaust_manifold_nuts')) < 20)`

### 4. After "Snap the timing belt" the controls look alive but do nothing, and one page shows wrong numbers
- **Steps:** Run, Snap the timing belt. Then press play, drag the crank strip, change the speed, or open Cam timing.
- **Expected:** controls work, or are switched off with a reason.
- **Actual:** play changes to "Pause" but the crank stays at 564°. The strip and the speed slider have no effect. On Cam timing the run button and dragging the charts do nothing, and the page still states valve lift for that crank angle (Intake 1.8 mm) although the cams have stopped. Pictures: `x_snap_play.png`, `x_snap_timing.png`.
- **Cause:** `main.js:135` overwrites `S.running` and `S.th` while `app.snap` exists. `views/timing.js:134-139` works out lift from the crank angle alone.
- **Fix:** disable these controls while `app.snap` is set and show "Belt broken. Fit a new belt to run". In `timing.js` use the cam angle held by `app.snap`, or replace the lift readout with the same sentence.
- **Test:** `snap(); assert(await ev("document.querySelector('#dock .play').disabled"))`

### 5. Without WebGL the whole site is dead
- **Steps:** open the page in a browser with WebGL off.
- **Expected:** no 3D, but the tables and sheets work.
- **Actual:** one sentence and nothing else: no navigation, no panel. Bolts and torques, Measure, Plan a job and Faults need no 3D.
- **Cause:** `main.js:13` throws inside `boot()`, before the panel and pages are made. The catch at `main.js:185` only writes the message.
- **Fix:** catch the renderer error on its own, build the pages with a stub stage (`parts: new Map()`), hide the dock and put the message in the picture area.
- **Test:** start Edge with `--disable-gpu --disable-software-rasterizer`, then `assert(await ev("document.querySelectorAll('.pages button').length > 5"))`

### 6. A step can play with its main part missing
Two ways in, one result: tools undo bolts on a part that is not there.
- **6a. View button, then Play.** Go to step 20 (Cam cover), press "Valvetrain", press Play. The cam cover stays hidden during its own removal step. Picture: `x_view_play.png`.
- **6b. Part hidden in Explore.** Hide the exhaust manifold in Explore, go to Guide, play step 2. The manifold never appears and nothing on screen says it is hidden. Picture: `x_hidden_guide2.png`.
- **Cause:** `togglePlay` (`main.js:69`) keeps `S.view`. `setMode` (`main.js:60`) keeps `S.hide`. `lookOf` (`main.js:79`) obeys both.
- **Fix:** in `lookOf`, never hide a part that moves in the current guide step. In `togglePlay` set `S.view = null; S.follow = true` when starting. In guide mode show "1 part hidden. Show all" in the toolbar while `S.hide.size` is not 0.
- **Test:** `setStep(19, .2); preset('valvetrain'); app.togglePlay(); assert.notEqual(app.stage.parts.get('cam_cover').want, 'hidden')`

### 7. Junk in `?quality=` stops the page
- **Steps:** `?quality=9`, `?quality=-1` or `?quality=junk`.
- **Expected:** ignored, like other junk parameters.
- **Actual:** "The engine could not be shown. Cannot read properties of undefined (reading 'dpr')".
- **Cause:** `main.js:16` passes the raw number to `post.js:38`, which reads `LEVELS[level]`.
- **Fix:** `const n = Math.round(+q.get('quality')); startLevel = q.has('quality') && n >= 0 && n < LEVELS.length ? n : <automatic choice>`.
- **Test:** `for (const v of ['9', '-1', 'junk']) { await go('?quality=' + v); await until(X + '.ready') }`

### 8. Next, Previous and step clicks do nothing for about 2.5 s after using the step bar
- **Steps:** click the step bar at 22.5, then press Next at once.
- **Expected:** moves at once.
- **Actual:** the step stayed at 22.5 for about 2.5 s, then moved.
- **Cause:** `main.js:132` (settle the camera after scrubbing) comes before `main.js:133` (`chase`) in the same if/else chain.
- **Fix:** add `&& !chase` to the condition in line 132.
- **Test:** `app.scrub(22.5); app.stepBy(1); await wait(600); assert(getState().step > 22.6)`

### 9. Bolt marks say "done" on bolts that are still fitted
- **Steps:** step 26, play the bolt order, and while it runs go to step 29.
- **Expected:** ten plain numbers.
- **Actual:** all ten head bolts carry the dark "done" mark, although the head is untouched. A fresh visit to step 29 shows none marked. Still wrong when last checked, 3.7 s after the change. Picture: `x_order_leak.png`.
- **Cause:** `orderPlay` is cleared only in `togglePlay` (`main.js:69`) and at its own end (`main.js:138`). Its bolt counter is then applied to the new step in `main.js:93`.
- **Fix:** `orderPlay = null` in `goStep`, `stepBy`, `scrub`, `setDir`, `setMode` and `preset`.
- **Test:** `app.playOrder(25, 'off'); await wait(6000); app.goStep(28); await wait(2500); assert.equal(document.querySelectorAll('.lb.done').length, 0)`

### 10. Addresses that lead to a state with no way out
- `?tab=junk`: the Steps panel is empty and no tab is selected. Cause: `main.js:179` copies the raw value before the check in line 182. Fix: `const t = q.get('tab'); S.tab = ['parts', 'steps', 'torques', 'about'].includes(t) ? t : 'steps'`.
- `?explode=0.6` in guide mode: exploded engine and no slider to undo it. `?flow=oil` without a mode: all 166 parts are ghosted and the guide card has no off switch. Cause: `setState` (`main.js:163`) assigns both without looking at the mode. Fix: `if ((o.flow || o.explode) && !o.mode && step === undefined) setMode('explore')`; drop both when guide or run is asked for.
- **Test:** `await go('?flow=oil'); assert.equal((await state()).mode, 'explore'); await go('?tab=junk'); assert(await ev("[...document.querySelectorAll('.pane')].some(p => !p.hidden)"))`

### 11. Damaged saved data breaks the Measure sheet and Plan a job
- **Steps:** put `{"cells":{"main_journal":"abc"}}` in `b6ze-measure-1`, open Measure, type in that row.
- **Actual:** the box shows "undefined"; typing throws `Q.some is not a function`, no verdict appears and nothing is saved. With `{"head":5}` the header is never saved again. With `b6ze.jobs` set to `5`, `"x"`, `[1]` or `true`, ticks appear but are lost on reload, with no warning.
- **Cause:** `views/measure.js:111` checks only that `cells` is an object. `views/jobs.js:5` accepts any truthy JSON.
- **Fix:** accept plain objects only (`v && typeof v === 'object' && !Array.isArray(v)`), keep `cells[id]` only when it is an array of `null` or `{ t: string, u }`, and treat anything else as empty.
- **Test:** `localStorage['b6ze-measure-1'] = '{"cells":{"main_journal":"abc"}}'; reload; type; assert.equal(errors.length, 0)`
- Full storage and blocked storage are handled correctly.

### 12. The tool label runs under the edge of the picture
- **Steps:** window 1000 x 640, put together, step 44 (crankshaft) at 75 %.
- **Actual:** the label reads "0 of 10 at torque, pass 2 of 2, socket size not fou". Picture: `.shots/x_f/on_43_75.jpg`.
- **Cause:** `tools3d.js:71` keeps the label inside with a fixed width of 200 px. This label is about 300 px wide.
- **Fix:** measure the label when its text changes (`sw = sign.offsetWidth`) and use `w - right - sw - 8`. Use `-sw - 15` instead of the fixed `-215` for the left side.
- **Test:** `setDirection('on'); setStep(43, .75); assert(sign.getBoundingClientRect().right <= stage.getBoundingClientRect().right)`

### 13. Ctrl+P prints only what is on the screen
- **Steps:** print the guide, Bolts and torques, or Measure from the browser menu.
- **Actual:** one page each. Bolts prints the first few of 111 rows. The guide prints the step list on top of the step card, so neither can be read. Measure prints the top of the sheet; its own "Print the sheet" button uses a separate document and was not tested. Plan a job prints properly (4 pages). Picture: `x_print.png`.
- **Cause:** only `views/jobs.css:20` and `views/faults.css:16` have print rules. The page is a fixed-height grid with inner scrolling.
- **Fix:** in `style.css`: `@media print { html, body, #app, #page, #card { height: auto; overflow: visible; position: static; display: block } #dock, #toolbar, #nav, #panel { display: none } }`. Send Ctrl+P on Measure to its own sheet through `beforeprint`.
- **Test:** `printToPDF` on `?page=bolts` gives more than 1 page.

### 14. Back leaves the site, and the address never follows
- **Steps:** Engine, Measure, Faults, then Back.
- **Actual:** `history.length` and the address do not change when pages change, so Back leaves the site and a copied link opens the wrong place.
- **Cause:** nothing in `src/app` uses `history` or `popstate`.
- **Fix:** `history.pushState` when the page changes, `replaceState` (at most twice a second) for step, mode and direction, and `popstate` calling `setState`.
- **Test:** `app.openView('measure'); app.openView('faults'); history.back(); await wait(200); assert.equal(app.S.page, 'measure')`

### 15. On a very small phone the open panel cannot be closed
- **Steps:** 320 x 568, open the list with the menu button.
- **Actual:** the panel covers the menu button that would close it. A second press lands on the panel. Escape does not close it either (checked at 320 x 480). At 320 x 480 it also covers Play. 375 x 667 and 390 x 844 are fine.
- **Cause:** `style.css:39` gives the panel `height: 58dvh` without looking at the dock, which wraps to 248 px here.
- **Fix:** `height: min(58dvh, calc(100dvh - var(--nav, 45px) - var(--dock) - 8px))`, a close button in the panel, and Escape closes it on phones (`main.js:126`). `--dock` is already kept up to date in `main.js:121`.
- **Test:** at 320 x 568 with the panel open, `document.elementFromPoint(menu centre)` is inside `#dock`.

### 16. Smaller faults
- **Cam timing forgets the exploded view.** Explore with "Pull apart" at 0.5, open Cam timing, return: 0. Cause: `setMode` (`main.js:60`) resets it, and `views/timing.js:147` stores only the mode. Fix: also store and restore `explode`, `flow` and the cut. Test: `explode .5; timing; back; assert.equal(S.explode, .5)`.
- **"Fit a new belt" switches the cutaway on** even if you had it off. Cause: `S.cut = autoCut = true` in `main.js:106`. Fix: remember the cut from before the snap. Test: `cut off; snap; fit; assert.equal(S.cut, false)`.
- **Arrow keys stop changing steps after a click on the step bar.** They move 0.01 step instead (22.50 to 22.51), so they seem dead. Cause: the slider keeps focus and `main.js:125` skips inputs. Fix: for that slider, handle the arrow keys as step changes. Test: `click bar; press ArrowRight; assert(step >= 23)`.
- **Measure accepts impossible readings.** End play "-0.03" gives "0.110 mm under"; compression "-5" gives "937 kPa under the limit". Both should say "Check the reading". Fix: negative values are `odd` unless the row's own range goes below zero. Test: `verdict(crank_play, '-0.03') === 'odd'`.
- **"49.95 mm" is "Not a number"**, although people copy values with the unit. Fix: strip a trailing `mm`, `in` or `"` in `parseNum`, and switch the unit if it differs. Test: `parseNum('49.95 mm') === 49.95`.
- **Part search with an accent finds nothing** ("tensionér": 0). Fix: `normalize('NFD').replace(/\p{M}/gu, '')` on both sides. Test: `search('tensionér').length > 0`.
- **Screen readers are pointed at a hidden row** after a search with no hits: `aria-activedescendant` keeps the old row. Cause: `panel.js:23` never removes it. Fix: remove the attribute when there is no row. Test: `search('zzz'); assert(!input.hasAttribute('aria-activedescendant'))`.

## B. Checked and found good
- All 45 steps, both directions: the poses at the step boundaries match, with no jump from one step to the next.
- Bolts move along their own axis: about 12,500 samples of turning parts in both directions, none more than 5° off.
- Numbered bolts come out and go in in the numbered order: steps 26, 29 and 44 taking apart; 26, 29, 33 and 44 putting together.
- Memory: 600 mode and page switches. 108 MB at the start, then 112, 114, 115 MB. Page nodes and listeners stop growing after the first round.
- 160 random clicks and key presses across modes and pages: no errors, usable state at the end.
- Windows of 1x1, 3440x600, 1440x300 and pixel ratio 3: no errors, and the camera is unchanged after 1x1.
- A 4 s freeze during playback: the animation continues where it was.
- Regex characters and 5000 letters in the part search. Decimal comma and huge numbers in Measure.
- `?slow=33`, `?th=-90`, `?rpm=123.456`, `?cut=z:99999`: no errors.
- kgf m and ft lb are converted from the N m values in `parts.json` by one function (`units3`), and all 64 rows looked right on reading. The other numbers on screen were not compared with `parts.json`.

## C. Animation critique
Measured by stepping through each step at 0.1 s with the guide camera in a 1440 x 900 window. A part counts as visible when its centre is in the picture and not under the card. Tools are not counted. Data: `.shots/x_idle.json`, `.shots/x_anim.json`. Frames of all 45 steps at 0, 25, 50, 75 and 100 %: `.shots/x_grid_off_*.png` and `x_grid_on_*.png`. All ten sheets were looked at, as small pictures.

1. **Every step ends in dead air; every refit step starts in it.** Taking apart, the last 2.4 s on average show no moving part: the part has left the picture and is still flying to the bench. Putting together, the first 2.4 s are the same in reverse. That is about 108 s of the 612 s total. In "Pickup" (36) and "Throttle body" (9) it is 3.1 s; in "Valves" (31) half of the step. *Fix:* `schedule.mjs:72` makes the flight to the bench part of the step length. Let the step end 0.4 s after the part leaves the picture and let the flight run on under the next step. For refitting, start with the part already at the edge of the picture. This is the largest single gain in pace.
2. **Parts leave the picture instead of being put down.** In nearly every step 45 to 76 % of the samples of moving parts are outside the picture. The viewer never learns where a part went. *Fix:* pull out along the axis, hold 0.3 s in clear view, then fade over the first third of the flight. Or keep a small inset of the bench where the part lands.
3. **Too fast to follow.** Peak speed on screen in px/s: idler bolt 5763 (23, refit), oil jet valves 5101 (45, refit), mount rubbers 4538 (4, refit) and 3752 (4), water pump pulley 3702 (18, refit), rod caps 3396 (41, refit). At 60 frames a second, 5000 px/s is over 80 px a frame. The cause is a close camera with a flight timed in millimetres. *Fix:* also limit by screen speed, for example glide time at least path in px / 1400, or pull the camera back before the flight.
4. **Too much at once.** Valves (31): 16 parts in 5.6 s. Lifters (27): 15 visible at once in 5.2 s. Valve springs (30): up to 26 visible at once. Guides and seats (32): up to 32. Camshafts (26): 34. *Fix:* do cylinder 1 slowly and alone (about 3 s, camera close), then the other three together at double speed. That shows how it works, then that it repeats.
5. **Pistons (42) are over in 3.9 s**, the shortest step, for one of the most interesting jobs. All four rise together and no hammer handle or ring compressor is shown. *Fix:* 8 s, one piston at a time in pairs 1-4 and 2-3, with the cutaway on so the rings are seen leaving the bore.
6. **The camera is too far away for small parts.** Spark plugs and dipstick (16), rings and pins (43), the belt (22) and the lifting eyes (17): the engine fills less than a third of the picture and the moving part is a few pixels. *Fix:* frame the box around the moving parts plus 40 %, not the engine.
7. **The camera is too close at the mounts (4, 12) and the oil jets (45):** the part leaves the picture almost at once. When the left mount (4) goes back on, at 25 % it flies so close to the camera that it covers most of the engine. The same framing rule fixes this.
8. **The step's subject is not marked.** Grey parts move against a grey engine; in steps 34 to 41 the eye has only movement to go on. *Fix:* tint the parts of the current step for the first 0.6 s, and dim the rest by about 15 % while they move.
9. **Head removal (29) is good and should be the model:** numbers, passes, bolts out in order, a clear lift, and the head stays in the picture.

## D. Not proven
- Parts passing through solid parts on the way to the bench: not measured.
- After a visit to Cam timing the guide came back at 12.32 instead of 12.40. It may still have been moving when read.
- A new pixel ratio without a resize (window dragged to another screen) may leave the picture blurred: `post.js:38` rebuilds only on resize or quality change.
- Switching "reduce motion" on while the page is open is probably ignored: `calm` is read once at start (`main.js:14`). With it on from the start, Play still animates; whether that is wanted is a design choice.
- Arrow keys may step the guide behind another page: `main.js:126` does not look at `S.page`.
- Isolate, cutaway and x-ray all carry over from Explore to Run and Guide while the part stays selected. This was seen, but it may be intended.
- A truly hidden tab was not tested, only a blocked page.
- Dragging the camera during playback and the overlap of labels in the oil and coolant views were not tested systematically.
