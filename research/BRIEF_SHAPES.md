# Brief: rebuild part shapes from evidence (round 2)

The project is a 3D teardown of the Mazda B6ZE 1.6 (MX-5, 1989-91, short nose). The owner wants as few made-up shapes as possible. Research is finished and checked; you rebuild shapes from it. Accuracy first, looks second.

Read first: `MODEL.md` (axes, rules of the solids), `research/EVIDENCE_RULES.md`, `research/check_shapes.json` (`items` = checked values, `order_of_work` = the list; build from `value` and `error`), then the entries for your parts in `research/shapes_a.json`, `shapes_b.json`, `shapes_c.json` (outline points, descriptions, conflicts, not found). Reference photos: `C:/Users/you/Desktop/claude code shit/b6ze-teardown/research/refs/` (and `refs/check/`). Look at them. Do not copy factory drawings line by line; understand the shape and build it.

Your folder is your own git worktree and branch. Change ONLY your files in `src/model/groups/` and your own `research/fixes_<name>.json`. Never edit `parts.json` by hand (run `npm run -s parts`), `overrides.json`, `src/app`, tests, or another group's file. If another group must change to fit yours, write it in your report.

The cylinder spacing has just changed from 85.5 to 86 (`D.pitch`; cylinders at 0, 86, 172, 258, middle 129). Hard-coded X positions in the group files still come from 85.5 (such as 128.25, 171, 256.5 and the bolt rows derived from them): move them so that every pattern is centred on 129 and follows `D.pitch` or `MAIN_X`.

`research/fixes_<name>.json` has the sections of `overrides.json`: `dims` {part:{key:{value,unit,confidence,method,error}}}, `dims_drop` {part:[key]}, `dims_sources` {part:[{url,says,checked:"2026-12-22"}]}, `geometry_set` {part:{geom_confidence,description,position,reasoning}}. Record each size you use with its true rating (VERIFIED two independent sources or factory; SINGLE SOURCE; INFERRED scaled from a photo or neighbour, say how; INVENTED filler). A part's `geom_confidence` moves from INVENTED to INFERRED only if its recognisable shape now follows a photo or drawing. Never raise a rating for looks. Never invent a source or a number.

Mating parts must agree: same bolt positions, same threads, faces that meet. Take shared numbers from `src/model/context.mjs`, `D` or one constant copied exactly. Threads and heads come from `src/model/fasteners.mjs`; identical bolts share one mesh.

Checks, in this order:
1. `node tools/build-geometry.mjs <group>` for one group at a time.
2. `node tools/check-overlap.mjs --at 0,137,205`: no new overlap that involves your parts (others are being rebuilt next door, so a clash with a neighbour group goes in the report with place and depth).
3. `node tools/check-teardown.mjs <steps that move your parts>`: parts still come out along their path.
4. `npm run -s parts && node tools/build-page.mjs`, then photos of each rebuilt part next to the reference photo. Look at them and fix what differs. Browser only through `tools/browser.mjs` (it queues). `.shots/vs.mjs` shows how to take photos; `window.app.select(id)`, `app.set({iso:id})`, `app.frame(id)`.
Keep any single command under about 90 seconds and run at most two heavy ones at once: the owner is using this PC. Do not touch processes you did not start. No downloads, no web except to re-open a source already named in the files.

Commit in small steps on your branch (local only, never push), message ends with: Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Do not commit `index.html`.

Final report, under 350 words: per part what changed and its rating before and after; what still rests on guesses; what neighbours must change; which checks ran with what result; what you did not do.
