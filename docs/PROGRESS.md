# PROGRESS

## State
Phase 1 approved by the user on 2026-12-22, who asked for Phase 2 and gave a free hand (parallel agents, downloads for reference).
Phases 2 and 3 are being built together. Read MODEL.md first: it is the contract between all model files.

How it fits together:
- `src/dims.mjs` reads sizes from parts.json -> `src/kin.mjs` (slider-crank, cams, belt solver) -> `src/pose.mjs` (where each part is at a crank angle).
- `src/model/groups/*.mjs` build solids with manifold-3d -> `npm run geometry` -> `build/geo/*.json+bin` (not in git).
- `src/teardown.mjs` = service order and directions; `src/moves.mjs` resolves them per instance.
- `src/app/*` = the page; `npm run page` writes index.html. `npm run view` = live progress viewer on port 5178.
- Checks: `npm run test:quick` (seconds), `npm test` (adds overlap over 720 degrees and teardown paths),
  `tools/check-overlap.mjs`, `tools/check-teardown.mjs`, `tools/shot.mjs` for screenshots.

## Decisions
- Variant: US-market 1990 MX-5 Miata, B6ZE, 5MT, short-nose crank. Reason: the factory workshop manual that is readable
  (Form 1193-10-89C) covers exactly VIN JM1NA351*L0 100001+.
- EPC mirrors (dealer sites, Amayama, 7zap) count as ONE source between them.
- No factory diagrams copied, no CAD/3D model downloaded without asking the user.

## Log
- Project created, shared research brief and part ids written.
- Part numbers done (research/part_numbers.json). Source found: Mazda US 1990 parts catalogue AU-NA01-07, bound into the
  same archive.org scan from leaf n896. Main thread re-read leaves n917, n920, n933: every number on them matches the records.
  Oil pump B660-14-100E is damaged in the scan; completed from two seller pages.
- Waiting on: specs, geometry/photos/CAD, materials/failures.
- Specs done (research/specs.json). Main thread re-read TD-2, TD-3, B-3, B-13, B-76: values match.
  From the front: intake cam is on the viewer's left (car's right), exhaust on the viewer's right. Tensioner intake side, idler exhaust side.
  Weak: valve angle, bore spacing, cam spacing, tooth counts (INFERRED); lift 7.85, compression height, belt 145T (SINGLE SOURCE).
  Block height 221.5 is NOT crank-to-deck; throw + rod + compression height gives 206.6.
  Interference: reported non-interference, no factory statement or measured clearance.
- Materials/failures done. tools/build-parts.mjs merges research/*.json (+ overrides.json) into parts.json; tests/data.test.mjs checks it.
  Excluded with reasons: crank_pulley_boss, fuel_pulsation_damper, cas_drive_or_plug.
- OPEN: classicmotorsports.com / grassrootsmotorsports.com refuse scripts (403). Materials agent asked to record how each page was
  actually read and to downgrade anything not read. asahi-net page re-read in full by main thread: its claims are correct.
- 5xracing says 1.6 and 1.8 bore spacing differ, and quotes 221.5 as "deck height" (same factory number, still impossible as crank-to-deck).
- Geometry done. Merged: 158 parts, 4 excluded, 7 out of scope. 9/9 data tests pass. Decisions and reasons: research/overrides.json.
- Rebuild: `npm run parts`; test: `npm test`; links: `npm run links` (sites in parallel, 2.5 s apart within a site).

## User direction, 2026-12-22 (overrides the original order of priorities where they differ)
"it must be fully animated (tested), disassembly/assembly tuts wherever its avaliable, bolt patterns, torques, gotchas, part info,
part list on the site easy navigatable with info and highlight (other parts ghosting etc), its more a technical site than a beauty one"
- Guide runs both ways: take apart and put together, each with its own text. Data: research/guide_manual.json (factory pages) and
  research/guide_owner.json (owner know-how, opened sources only) -> merged into parts.json `guide` -> page.
- Not found in a source = say so on the page. Every animation is tested in both directions in a browser.

## Phase 2 notes
- Axes: origin on the crank axis under cylinder 1, +X rearward, +Y up, +Z exhaust side (car's left). Crank turns clockwise from the front.
- Model the deck at 206.6, sump rail at -14.9. Solve cam height/spacing, valve angle and tensioner position together so a 145-tooth belt closes.
- Piston reliefs, lifter size and gasket thickness are INVENTED: valve-to-piston results from the model are not evidence about the real engine.
- User answers: lettering is RAISED (their word; close-up photos still look recessed, so the card says contested; one-word switch in overrides.json model.cover_lettering).
  Reference models may be downloaded for measuring, not copying. Thingiverse refuses scripts; the user saved the exhaust cover STL by hand (git-ignored).
  Its nine stud holes gave the exhaust stud pattern (tools/measure-stl.mjs), which corrected two studs read off photos.
- Cam position changed from the photo reading (333 / 145.5) to the factory front view (342 / 152): only that closes a 145-tooth belt
  (tensioner then lands within 1 mm of the drawing) and leaves a plausible 18.7 mm for the hydraulic lifter.
- Lobe outline is computed from the factory events and lobe height for a flat follower; its contact reaches 14.0 mm off centre, so the lifter must be at least 28 mm: supports the invented 30.
- Piston skirt is 55 mm so that it clears the 67 mm counterweights. Valve reliefs are sized to clear full lift (INVENTED).

## Phase 3 state
- 166 parts, 45 steps, both directions, six extra pages (bolts, measure, cam timing, circuits, jobs, faults). Detail levels and one buffer pool for speed.
- Every part reviewed once by a separate reader (research/checks/geometry_review.json, 56 findings). Positions then moved to the factory figures; see SOURCES.md, "Where parts sit".
- `prism()` in lib.mjs makes a chamfer shallower where an edge is too short; before that it could close a slot with a flat face.
- After any geometry change: `npm run geometry <group>`, check-overlap, check-teardown, then `node tools/step-needs.mjs` (5 min, job planner), then
  `npm run page && node tools/enclosed.mjs && npm run page`, then `npm test`.
- Speed, final page at 1440x900 on a GTX 1070 Ti: 1.9 to 4.6 ms a frame; processor slowed 4x: 3.6 to 8.7 ms, worst gap 35 ms (`node tools/perf.mjs`).
- Two rounds of picture checks done: presets, all 45 steps, four crank angles, six pages. Last faults fixed: exhaust 45 mm too far out, step 36 hidden behind the laid-aside sump, seven job plans.
- Weakest parts: SOURCES.md.
- Not tested: integrated graphics, real phones, Safari on a Mac.

## Round 2 (after the first complete version)
- User wants: engine switching and comparison, tuning, fewer made-up shapes, a better interface, speed. Research is in `research/`, second readings in `research/checks/`.
- New shell: grouped pages, one search, addresses (`#/step/<id>`, `#/part/<id>@<engine>`, `#/<page>/<item>`), light and dark, works without WebGL (`?flat`).
- `more.json` (other engines, swaps, tuning) -> `src/app/more.js` (logic) -> `versions.js` (switch, card note) and `views/{compare,swaps,tuning}.js`. Rebuild with `node tools/build-more.mjs`.
- Cylinder spacing 85.5 -> 86 (four photo measurements). Later size changes come from `research/fixes_*.json`, which go over `overrides.json`.
- Shapes: 94 invented at the start of this round, 49 now, 31 of them without any measured size. Most gains came from maker photos with printed sizes. Left: SOURCES.md, "Weakest parts", and the page About, "Still open".
- Sharing: `src/app/share.js`. A link to the view is the address plus what it leaves out (`app.viewQuery`: cut, x-ray, hidden parts, spread, flow, preset, stopped crank, `look=` camera). It always starts with the public site, never a path on a disk. The name at the top left goes to the start (`app.goHome`). Tests: `tests/page-share.test.mjs`.
- The site gets the page in pieces (`tools/split-page.mjs`), so that index.html stays small for preview bots; the one-file app is beside it as `b6ze-teardown.html`.
- Link previews: tags at the top of `page.html`, picture by `tools/preview-picture.mjs`, drawn from the finished page in every Pages run and never kept in git. Its address carries a stamp of its content, so chat apps fetch a changed one. If drawing fails, the run warns and the last picture stays. All addresses inside the site share one preview: what follows the # never reaches a server.
- One owner per setting. `S` in main.js holds every choice; bars, pages and address only show it. Each mode remembers its own settings (`kept`). A page that needs another mode borrows it and gives everything back (`lend`). Tests: `tests/page-settings.test.mjs`.
- `app.goTo(step)` is for links into the guide: it keeps the direction and offers the way back. `app.goStep` belongs to the guide itself.
- Camera while a step plays (`framing.js`): close to the first bolt of a row, then back for the rest. Work done four times over is watched at cylinder 1 only. Tests: `tests/page-guide.test.mjs`.
- Quality while moving: soft shadows and corner shading go first, pixels last and never under three quarters each way.
- Speed: one draw call per kind of surface (68 -> 11 in orbit), light baked into the page, shapes packed without rounding (page 16.9 -> 12.2 MB).
- `src/jobs.mjs`: NEEDS is measured by `tools/step-needs.mjs`; FIXES holds what the manual says otherwise, each with its page. Regenerate NEEDS after a change of shape, then run `tests/view-jobs.test.mjs`: a new failure there is either a wrong shape or a missing entry in FIXES.
- Page tests share one graphics chip. More than two or three at once run into their time limits without a real fault.

## Phones and other browsers
- Two small layouts, named in one place: `src/app/screen.mjs` (`phone`, `short`); `style.css` repeats the two queries and `tests/page-phone.test.mjs` compares them. On its side the engine has the full height and everything else stands in a column on the left.
- Found by touch tests: the Views menu was clipped away on phones and the menu of the bottom bar opened behind the card.
- Safari opened from a file could not read packed data back from a Blob: `src/app/gunzip.mjs` goes without one.
- While the page downloads it says how far it is (8.5 MB over the network).
- `.github/workflows/pages.yml` publishes to GitHub Pages, after every push to main.

## What goes wrong
- `src/app/failing.js` holds the six failures: which records of parts.json they stand on, and how the parts move. It is scripted motion, not physics. Only the snapped belt is simulated (a chain of points, `makeSnap` in running.js).
- `pose(ins, th, over, id)`: `over` is how a failure moves parts. No `over`, no change: the checks of the solids do not pass one.
- `app.setFault(id, settings, on)` in main.js owns the state. It ends with the page, and everything set before comes back.
- Every amount that no source gives (play, gap, wobble) is marked as invented on the page.
- Licences: `tools/notices.mjs` puts the notices of the libraries and fonts into the page and into THIRD_PARTY_NOTICES.md.
