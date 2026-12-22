# Usability review of the B6ZE teardown

Tested on http://localhost:5178 with `tools/browser.mjs` on 22 December 2026, at 1440x900, 1024x768, 820x1180 and 390x844 (the last three with touch emulation).
Pictures: `.shots/u_*.png`. Line numbers are those of `src/app/` on that day.
"Seen" = done in the browser. "From code" = read, not run. Not tested: a real phone, a real screen reader, Safari, Firefox, printing.

## Tasks, clicks and dead ends

Clicks include taps and the click that focuses a search box; typing is not counted.

| Task | 1440 | 1024 | 390 / 820 | Result |
|---|---|---|---|---|
| Head bolt torque, shown in the list | 2 | 2 | 3 | Works: "76 to 81 N m" in the list |
| Head bolt tightening order | 6 or more, and past a wrong page | same path | same path | Lands on the loosening order, then on another step (finding 1) |
| Part by nickname | - | - | - | 17 common words find nothing (finding 3) |
| Part by partial Mazda number | 1 | 1 | 2 to 3 | Works: `12-101`, `B66012101`, `8AB8` |
| What must come off for the water pump | 3, if you know the page | - | 2 to 3, page is off screen | The part card does not mention it (finding 5) |
| Timing belt back on | 2, then 2,227 px of scrolling | - | - | Instructions sit below six warnings (finding 2) |
| Fault to part to step | 3 | - | - | Engine moves, step text is not shown (finding 7) |
| How sure is a size | 2, then 1,027 px of scrolling | - | - | Good data, hard to reach (finding 12) |
| Share a part or step, use Back | impossible | impossible | impossible | Finding 4 |
| Back to the whole engine | up to 4 controls | - | - | "Whole engine" does not give it (finding 6) |
| Keyboard only | possible | - | - | Focus lost, keys collide (finding 9) |
| 200% zoom of a 1440x900 window | - | - | - | About 35 px of engine left (finding 11) |

## Findings, worst first

### 1. From a torque value the reader is led to the loosening order, and then to the wrong step

**Seen.** Torques > filter "head bolt" > row > "Go to step 29: Cylinder head". The numbers 1 to 10 on the engine are the *loosening* order; the reader came from a tightening torque. They press "Put together" to correct that and land on "Refit: seal plate and thermostat", step 18. One press of "Previous step" is needed to reach the head. Pictures: `u_1440_headstep.png`, `u_1440_head_on.png`.

**Cause.** `main.js:62` (`app.setDir`) keeps the time `A`. At a boundary, `A = 28` means "step 29 next" going off and "step 28 just done" going on (`main.js:66`, `app.stepIndex`). So every switch at rest shifts by one step. The other direction does the same (from code). `card.js:26` and `card.js:16` offer a step without a direction.

**Fix.**
1. In `app.setDir`, take `const i = app.stepIndex()` before `S.dir = d`. Unless one of the two existing end cases applies, and `A` is on a boundary, set `goalA = d === 'on' ? i + 1 : i; chase = true`. Add a page test: for every step, switch both ways and expect the same step id.
2. Give `app.goStep(i, dir)` an optional direction. On a part card whose part has an order, show two buttons: "Tightening order" (`goStep(gone, 'on')`) and "Loosening order" (`goStep(gone, 'off')`).
3. Print the order kind on the picture beside the numbers: "Tightening order" or "Loosening order". The numbers alone look the same in both cases.
4. Put the tightening plan straight on the head bolt, cam cap bolt, main cap bolt and flywheel bolt cards, under the torque.

### 2. The instruction is below the warnings, up to three screens down

**Seen** at 1440x900 (card 734 px high). "What to do" starts at 1,218 px for removing the head and at 2,227 px for refitting the timing belt. The belt card is 8,139 px long. On a phone the card shows 321 px at a time.

**Cause.** `card.js:45` prints every caution in full, with "Applies to", rating, source, check mark and remark, before `card.js:46` prints the work. Refitting the crank timing pulley has 9 cautions, taking the head off has 5.

**Fix.** Order on the step card: title; one line with "6 warnings" as a button that jumps to them; *What to do*; *Torques*; *order*; then warnings, notes, measure, tools. Keep at most two warnings above the work: the ones that can break the engine or hurt someone. That needs a new field, for example `first: true`, set by a person for each step; do not derive it from the rating. Fold rating detail into one line per warning: chip, "Factory B-14", and a "Source" disclosure for the rest. The chip must stay visible, as the evidence rules ask. Drop "Applies to: 1.6" where it equals the engine on show; keep it where it differs. Drop "Printed on B-48 (leaf 74)", which repeats the link.

### 3. Search does not know the words people use

**Seen** in the Parts list. No result: tappets, rocker cover, valve cover, cambelt, cam belt, sump, conrod, big end, HT leads, O2 sensor, lambda, IACV, ISC, collets, gudgeon, oil pressure switch, temperature sensor. "sump" fails although step 35 is called "Sump". "CAS" returns the thermostat **case** first and does not return the cam angle sensor. "lifters" works. The empty list says only "0 of 166 parts" (`u_1440_tappets.png`).
The Torques filter is worse: "sump", "big end", "conrod", "head bolt torque" and "cylinder head bolt" leave a blank table with no message, while the unrelated "Standard bolts" table stays. Each page searches differently: "sump" finds 1 job, 0 faults, 0 fasteners; `B66010135` finds the bolt on Bolts and torques but not on Plan a job.

**Cause.** `panel.js:10` and `panel.js:19-22`: one string with all spaces removed, one substring test. That also matches across words, so "cas" is found in "case". `panel.js:35`, `jobs.js:34`, `faults.js` and `bolts.js` each have their own filter.

**Fix.** One module, `src/app/search.js`, used by all five boxes:
- split the query into words; every word must match the start of a word in name, Mazda name, id or synonym; words of three letters or fewer must match a whole word;
- keep the present "no spaces or hyphens" test for part numbers only, when the query holds a digit;
- drop filler words: torque, bolt size, spec, the, for;
- rank: exact name or synonym, start of name, any word, Mazda name. The present order is by group;
- load `research/synonyms.json` into the build and show the match: "Hydraulic lifters, also called tappets";
- no result: "Nothing called 'xyz'. Try a plain word such as pump or seal, or part of a Mazda number." plus "Clear search".

Then put one search box in the top bar, opened with `/`, that returns parts, steps, jobs, faults and torques in labelled groups. A torque hit shows its value in the result row, so one value costs one click.

### 4. Nothing can be shared, and Back leaves the site

**Seen.** After choosing a part, a step and a job, the address is still `http://localhost:5178/` and the history has not grown. Back leaves the page. Opening `?part=water_pump`, going to a step and reloading returns to the water pump. An unknown part (`?part=waterpump`) shows the start page without a word. `?step=22` opens step 23. The browser title never changes.

**Cause.** `main.js:180-181` reads the address once at start. Nothing writes it; there is no `history` or `popstate` in `src/app`. `step` counts from 0 while the page counts from 1.

**Fix.** Write the state in the hash, which also works for a file opened from disk: `#/part/water_pump`, `#/step/timing_belt/on`, `#/job/water_pump`, `#/fault/<id>`. Use the ids, not numbers: they survive a new step. `pushState` on choosing a part, step, job, fault or page; `replaceState` while scrubbing, playing or changing a view option. On `popstate` call the existing `api.setState` path without pushing again. Keep reading the old `?` form. For an unknown id show "No part called waterpump" with the search box filled in.
Set `document.title` at the same time: "Water pump, B6ZE", "Refit timing belt, B6ZE".
Add "Copy link" beside "Copy" on part and step cards.

### 5. The part card does not answer "what else has to come off?"

**Seen.** The water pump card offers Isolate, Hide, Frame it and "Go to step 37". The answer (13 steps, 35 parts, from the manual) exists on Plan a job, but the card does not say so. On a phone that page's name is outside the screen: only Engine, Bolts and torques and Measure are visible, with no sign that the bar scrolls.

**Cause.** `card.js:26` has no call to `app.openView('jobs', { part: id })`, although `jobs.js:83` accepts it. `style.css:62` hides the scroll bar of `.pages`.

**Fix.** On every part card that has a removal step, make the first button "What has to come off (13 steps)". `plan()` from `src/jobs.mjs` gives the count; work it out when the card opens, not at start. For the page bar, see "Where the three new pages live".

### 6. No way back to a normal engine

**Seen.** Explore, pulled apart 60%, X-ray on, two parts hidden. "Whole engine" lights up and shows an exploded ghost without a cam cover (`u_1440_lost_whole.png`). "Show all" clears X-ray and the hidden parts, but leaves the engine pulled apart. In Guide at step 29, "Whole engine" shows a bare engine without cams or covers, under a lit button that says "Whole engine" (`u_1440_whole_step29.png`). After "Hide" on a card the only way back is "Show all" or the eye, both in the Parts tab: on the Steps tab nothing says that a part is hidden.

**Cause.** `main.js:29` (`hero.go`) only moves the camera. `main.js:53` (`showAll`) does not touch `explode`, the guide position or the camera. `main.js:52` (`toggleHide`) gives no message.

**Fix.**
- Rename the view "Whole engine" to "Front corner", which is what it does.
- Add "Reset" at the start of the toolbar on every page and size, disabled when there is nothing to reset. It clears part, isolate, hidden parts, X-ray, cutaway, source colours, flow and pull-apart, and goes to the home view. In Guide it keeps the step and says so: "Engine reset. You are still at step 29." with a button "Put everything back on". Bind it to the Home key on the engine.
- Show a chip over the picture while something is changed: "2 parts hidden. Show them", "X-ray on". Reuse `.opts.note`, which already has `role=status`.

### 7. From a fault or a job the step opens without its text

**Seen.** Faults > Ticking or knocking > "Open step 27, hydraulic lifters": the engine moves, the reader stays on Faults, and the step card stays hidden. The text appears only after pressing "Engine". There is then no link back to the fault. On a phone the control bar is also gone, so the step cannot be played.

**Cause.** `faults.js:93` calls `app.goStep` without `app.openView(null)`. `style.css:65` hides the card on pages; `style.css:67` hides the dock on phones.

**Fix.** "Open step 27" must open the step: call `app.openView(null)` and then `app.goStep(i, 'off')`. With finding 4, Back returns to the fault. Keep "Show on the engine" as a second, separate link. Plan a job already prints the instructions and has its own previous and next, so leave its button as it is, renamed "Show in 3D". Add Play to its walk bar on phones.

### 8. Step numbers contradict each other when putting together

**Seen.** In "Put together", the water pump card says "Go to step 37: Water pump" and opens "step 9 of 45". Plan a job says "Step 3 in 3D" while the bar at the bottom says "43. Water inlet and bypass pipe" (`u_1440_job_diron.png`). There the engine also shows the end of the refit instead of the removal the job describes.

**Cause.** The number `i + 1` is written in `card.js:26`, `jobs.js:48`, `faults.js:93` and `bolts.js:72`; the list and the bar use `N - i` when `dir` is `on`.

**Fix.** Name steps by title only: "Go to: Water pump (removal)". Keep numbers inside the guide. `jobs.js:43` must call `app.goStep(i, 'off')`.

### 9. Keyboard: focus is lost and keys do two things

**Seen**, all at 1440x900:

| Keys | What happens | Cause | Fix |
|---|---|---|---|
| Enter on a part inside a step card, on "Go to step", or on the card's close button | Focus falls to the page body; the next Tab starts at the top of the page | `card.js:60` rebuilds the card; `#card` has `tabindex=-1` but is never focused | After a choice made inside the card, focus the new card's `h2` (`tabindex=-1`). On close, return to the element that opened it, or to the row in the list |
| Right arrow on a Parts/Steps/Torques/About tab | The guide moves one step, the tab stays | `main.js:126` handles arrows everywhere; `panel.js:14` has no arrow keys | Copy `bolts.js:46` and `bolts.js:48` (arrows, `tabIndex`, `stopPropagation`). In `main.js:126` act on arrows only when the target is the body or the dock |
| Space on the parts list | Starts the teardown | `panel.js:24` ignores Space | Treat Space like Enter in the list, not in the search box |
| Escape in a filled search box | Clears the text; a second Escape lets go of the part | `panel.js:24` | Fine. Say it in the key list |
| Tab from the top to Play | 80 presses, 45 of them step rows | every `.srow` is a tab stop | One tab stop for the list, arrows inside, plus a skip link "Skip to the engine" and "Skip to the controls" |
| Arrows in the Torques table | Nothing; every row is a tab stop | `panel.js:33` | Put a real button on the fastener name and take `tabindex` off the row |

The engine can be turned and zoomed with the keyboard, but not moved sideways. Add Shift with arrows (`camera.js:28`) and list `+`, `-`, Shift and Home in the key list (`panel.js:46`).

### 10. Touch targets are small, and one is invisible

**Seen.** At 390 and 820 wide with touch, nearly every control is under 44 px: view buttons 32 high, Guide/Run/Explore 32, Take apart/Put together 32, "Tools" 55x27, card buttons 27, position bar 34, source links 14. The eye button is 23x30 and invisible on touch (`opacity: 0` until hover), but it works: tapping it hid the cylinder block without the row being chosen.

**Cause.** `style.css:14`, `17`, `24`, `35`, `39`.

**Fix.** Add:
```css
@media (pointer: coarse) {
  .mini, .set > button, .set > select, select, .sq, .play, .tabs button, .back, input[type=search], .x { min-height: 44px; }
  .sq, .play, .x, .eye { min-width: 44px; }
  .eye { opacity: 1; min-height: 44px; }
  .row { min-height: 48px; }
  .srcs a, .cite a, .pages a { display: inline-block; padding: 10px 0; }
}
```
The bar at the bottom of the phone already takes 202 of 844 px, so make room first: move "Tools", "Show what is off" and speed into one "Options" button, and drop the second title line, which the card repeats. Previous, Play and Next then fit on one row at 48 px, where a thumb reaches them.

### 11. At 200% zoom, and on a phone, the engine is squeezed out

**Seen.** 720x450 (1440x900 at 200%): the picture area is 249 px, the toolbar takes 80 and the card 171, so about 35 px of the engine are visible. 512x384 (1024x768 at 200%): the card is 146 px in a 137 px area and slides over the page bar, and no engine is visible. The browser's text-size setting does nothing: the body stays at 15 px.

**Cause.** `style.css:39` and `44` give the card a share of the height (`38dvh`) without looking at what is left. `style.css:5` fixes the text in px.

**Fix.** Set `html { font-size: 100% }` and `body { font-size: .9375rem }`, and give the smaller sizes in rem. For `(max-height: 560px)`: one scrolling page, picture at least 180 px, toolbar as one scrolling row, card below in normal flow, dock without the timeline. On phones give the card a handle with three positions: title only, half, full. "Title only" is what a person needs who wants to look at the engine.

### 12. Torque and sizes come after everything else on the card

**Seen.** On a phone, tapping "Head bolts" in the torque list closes the list and opens a card whose torque is at 940 px, while the visible card ends at 642 px. The tapped value disappears. On the cylinder block card the sizes start at 1,027 px, and the long method text is squeezed into a 75 px column (`u_1440_sizes.png`).

**Cause.** Fixed order in `card.js:23-36`; `.dims small { max-width: 190px }` with a table that gives the first column the least room. `chip()` uses `title`, which touch and keyboard users never see (`panel.js:3`).

**Fix.** Card order: name and "also called"; part number with Copy; torque; "What has to come off"; what it does; bolts; failures; sizes; the rest. Coming from Torques, scroll to the torque. For sizes, use three columns: size, value with rating word, "How do we know" as a disclosure that spans the row. Sort by rating, verified first. Write the rating word beside the mark wherever there is room, and make the mark a button that opens a short explanation. The sizes can also be searched: "bore" now finds nothing.

### 13. Roles and names for screen readers

From code and from the browser's accessibility tree.

| Where | Problem | Fix |
|---|---|---|
| `page.html:15` | A canvas with a label but no role; nothing says what is on show | `role="application"`, `aria-roledescription="3D view"`, a short name "Engine", and `aria-describedby` for the keys |
| `page.html` | No text version of the picture | A visually hidden `role=status` line, updated when the choice changes: "Water pump selected. All other parts faded." The Parts list is the alternative to clicking the picture; say so in the canvas description |
| `panel.js:14` | `role=tab` without `aria-controls`, and no `role=tabpanel` | As in `bolts.js:44-48`. Name the tab list "Engine lists" |
| `panel.js:16-18` | The listbox holds header buttons; options hold a button, which options may not | Use plain lists of buttons with `aria-pressed`, under `h3` group headings; or keep the listbox and move the eye button to the card |
| `card.js` | Choosing a part from the list is silent | The status line above |
| `panel.js:20` | "Hide or show X" does not say which it is now | Name "Hide X", `aria-pressed` from `S.hide` |
| `dock.js:3` | `aria-pressed` on one-of-many sets | Acceptable. A radio group would be more exact |
| `page.html` | `main` holds only the picture; card and pages are outside it | Make `main` wrap page, stage and card |
| `dock.js:11` | The slider gives a bare number, such as 28 | `aria-valuetext`: "Step 29 of 45, cylinder head" |

### 14. Contrast and signs

Calculated from the colours in `style.css`. Text passes nearly everywhere (soft text on the wall 6.4:1). What fails:

| Pair | Ratio | Needed | Fix |
|---|---|---|---|
| White S on blue `#3f7fc4` | 4.16 | 4.5 | `#3474b8` or darker, also in `facts.js:5` |
| Search box border `#98a29c` on the wall | 2.29 | 3 | `#75807a` |
| Button border `#aeb7b1` on white | 2.06 | 3 where the border is the only sign | `#858f89` |
| Timeline, done against to do | 2.21 | 3 | darker "done", for example `#66748a` |

The orange line under four parts of the timeline is not explained. Add "bolt order" to the legend in the Steps list, or remove it. The `V S I X ?` letters are explained only in About; link the footer line "First mark: part number. Second: shape." to it.

### 15. Smaller things

- "Bolts and torques" (page) and "Torques" (tab) hold overlapping tables with different filters. Keep the page; let the tab open it, or make the tab the short form with a link "All sizes, spanners and patterns".
- Torque units appear in different orders and spellings: "ft lb" (`card.js:15`, `panel.js:36`, `bolts.js:59`), "lb ft" (`jobs.js:70`), "N m" and "N·m". Use N·m, kgf·m, lb·ft everywhere.
- "Do not use a shared standard head." on the head bolts cannot be understood. Suggestion: "Do not assume a standard bolt head size." The owner of the record must confirm the meaning.
- Tapping outside the open list on a phone does nothing. Close it, or add a close button.
- Start: the page opens on "1. Heat shield" with no word on what the site can do. One line on first visit with three buttons would do: "Look up a torque", "Plan a job", "Explore the engine".
- `favicon.ico` gives a 404 on every load. Put an inline icon in `page.html`.

## Where the three new pages live

The bar has seven entries; ten do not fit at 1024 and only three show on a phone. Use four, each with a second row for its pages:

| Entry | Pages (ids unchanged) |
|---|---|
| Engine | 3D engine with Parts and Steps |
| Repair | Plan a job, Find a fault, Measurements |
| Reference | Bolts and torques, Valve timing, Oil, coolant and air |
| Other engines | **Compare engines** (`compare`), **What swaps** (`swaps`), **Tuning** (`tuning`) |

On a phone put the four entries at the bottom edge under the controls, or as a menu; never in a bar that scrolls without a sign.

Links:
- Part card: one row "Other engines" with up to three lines, only where a sourced record exists: "Fits: 1.8 BP-ZE, with changes" > What swaps; "Common upgrade" > Tuning; "Differs from the 1.8" > Compare. No record: "Not researched yet", not silence and not "does not fit".
- Step card: a link to Tuning only where a tuning part changes that step or its torque.
- Each row on the new pages names the part with the same button that Faults uses (`part(id)`), and links to its removal plan.
- Compare: a table with one column per engine and "Only differences" switched on; choosing a row selects the part in 3D. On a phone show two engines at a time.

**Safety.** The engine in use must be visible wherever a number stands. Keep a fixed label "B6ZE 1.6, 1990" in the top bar and print the engine in the heading of every torque table: "Torques, B6ZE 1.6". When another engine is shown, change the label's colour and wording. Never carry a B6ZE torque over to another engine as a default: show "not found". Mark tuning values as not from Mazda.

## Part structure

Now: 8 groups with up to 31 parts in a flat list, all open, over 7,000 px long. Bolts and seals stand at the same level as the crankshaft. Mounts and lifting eyes are under "Ignition, electrics, mounts"; three coolant hoses are under "Intake and fuel".

Proposed: 11 groups, closed at start except the one holding the chosen part, in the order in which an owner meets them. Inside a group, main parts are full rows; the *small parts* go under a second level "Bolts, seals and small parts", closed at start and opened by a search hit. All 166 parts are placed once.

| Group | Main parts | Small parts |
|---|---|---|
| Cam cover and breather | cam_cover, cam_cover_gasket, oil_filler_cap, pcv_valve, pcv_hose, breather_hose, breather_metal_pipe | cam_cover_bolts, cam_cover_baffles |
| Timing belt and covers | timing_belt, tensioner_pulley, idler_pulley, intake_cam_pulley, exhaust_cam_pulley, crank_timing_pulley, timing_cover_upper, timing_cover_middle, timing_cover_lower | tensioner_spring, tensioner_lock_bolt, idler_bolt, cam_pulley_bolts, crank_woodruff_key, timing_belt_guide_plate, timing_belt_outer_plate, timing_cover_gaskets, timing_cover_bolts, timing_seal_plate |
| Drive belt, crank pulley and alternator | alternator_belt, alternator, crank_accessory_pulley, crank_pulley_bolt | alternator_adjuster, crank_pulley_plate, crank_pulley_small_bolts |
| Cylinder head and valves | cylinder_head, head_gasket, head_bolts, intake_camshaft, exhaust_camshaft, hydraulic_lifters, intake_valves, exhaust_valves | head_bolt_washers, cam_bearing_caps, cam_cap_bolts, cam_seals, intake_valve_springs, exhaust_valve_springs, spring_retainers_upper, spring_seats_lower, valve_keepers, intake_valve_guides, exhaust_valve_guides, valve_guide_clips, valve_stem_seals, valve_seats |
| Pistons and rods | pistons, connecting_rods, rod_bearings, piston_ring_top, piston_ring_second, piston_ring_oil | rod_caps, rod_bolts, rod_nuts, piston_pins, piston_pin_bushes, piston_pin_clips |
| Block, crank and flywheel | cylinder_block, crankshaft, flywheel, rear_main_seal, front_main_seal | main_bearing_caps, main_bearing_cap_bolts, main_bearings_upper, main_bearings_lower, thrust_bearings, rear_main_seal_housing, flywheel_bolts, flywheel_ring_gear, pilot_bearing, engine_end_plate |
| Oil system | oil_pan, oil_filter, oil_pump_assembly, oil_pickup_strainer, oil_drain_plug, oil_pressure_sender, dipstick | oil_pan_bolts, oil_pan_gasket_a, oil_pan_gasket_b, oil_pan_baffle, oil_drain_washer, oil_filter_joint, dipstick_tube, oil_strainer_gasket, oil_pump_rotor_inner, oil_pump_rotor_outer, oil_pump_relief_valve, oil_pump_gasket, oil_pump_cover, oil_pump_cover_screws, oil_jets, oil_jet_valves, oil_jet_gaskets |
| Cooling | water_pump, thermostat, thermostat_housing, water_inlet_pipe, water_bypass_pipe, water_bypass_hose, rear_water_outlet_cover, coolant_temp_sensor, water_thermoswitch | water_pump_gasket, water_pump_pulley, water_pump_pulley_bolts, thermostat_case, thermostat_gasket, thermostat_housing_oring, throttle_water_hose, air_valve_inlet_hose, air_valve_outlet_hose |
| Intake and fuel | intake_manifold, throttle_body, throttle_position_sensor, idle_air_control_valve, air_valve, fuel_rail, fuel_injectors, fuel_pressure_regulator | intake_manifold_gasket, intake_manifold_support, throttle_body_gasket, throttle_dashpot, injector_seals_upper, injector_seals_lower, fuel_rail_insulators, fuel_rail_bolts, regulator_vacuum_hose, accelerator_cable_bracket |
| Exhaust | exhaust_manifold, exhaust_manifold_heat_shield, exhaust_manifold_gasket, oxygen_sensor | exhaust_manifold_gasket_second, exhaust_manifold_studs, exhaust_manifold_nuts |
| Ignition, starter and mounts | coil_pack, plug_wires, spark_plugs, cam_angle_sensor, starter_motor, engine_mount_rubbers | coil_bracket, plug_wire_protectors, cam_angle_sensor_oring, cas_housing_cap, starter_brackets, engine_mount_bracket_left, engine_mount_bracket_right, engine_hanger_front, engine_hanger_rear |

Keep `group` in parts.json as it is, because Plan a job and Bolts and torques use it, or move all three to the new list at once.

## Renames

Rule: British workshop words, sentence case, the noun people say first. The American word goes on the card as "Also called" and into search. "Intake" stays, because Mazda and both countries use it. The guide text is mixed today: "wrench" 35 times and "spanner" 7, "oil pan" 25 and "sump" 14, "timing belt" 125 and "cambelt" 24 (source titles included). Change our own wording, never quotations or titles of sources.

**Cause of the odd part names:** `tools/build-parts.mjs:19` makes the name from the id, so "PCV" becomes "Pcv" and "O-ring" becomes "oring". Add a `NAMES` table there; the ids stay.

### Parts

| Now | New |
|---|---|
| Pcv valve | PCV valve |
| Cas housing cap | Cam angle sensor housing cap |
| Cam angle sensor oring | Cam angle sensor O-ring |
| Thermostat housing oring | Thermostat housing O-ring |
| Coolant temp sensor | Coolant temperature sensor |
| Water thermoswitch | Radiator fan switch |
| Oil pan | Sump |
| Oil pan baffle / bolts | Sump baffle / Sump bolts |
| Oil pan gasket a, b | Sump end gasket A, B (check in the catalogue which end is which) |
| Oil drain plug / washer | Sump plug / Sump plug washer |
| Plug wires | Plug leads |
| Plug wire protectors | Plug lead holders |
| Crank accessory pulley | Crank pulley |
| Crank pulley small bolts | Crank pulley bolts, small |
| Crank pulley bolt | Crank centre bolt |
| Crank pulley plate | Crank pulley plate (no change) |
| Crank woodruff key | Crank Woodruff key |
| Main bearings upper, lower | Upper main bearings, Lower main bearings |
| Piston ring top, second, oil | Top piston ring, Second piston ring, Oil control ring |
| Rod bearings, caps, bolts, nuts | Big end bearings, caps, bolts, nuts |
| Spring retainers upper | Valve spring retainers |
| Spring seats lower | Valve spring seats |
| Injector seals upper, lower | Upper injector O-rings, Lower injector insulators |
| Oil pump rotor inner, outer | Oil pump inner rotor, outer rotor |
| Oil pump assembly | Oil pump |
| Oil filter joint | Oil filter stud |
| Engine end plate | Engine backplate |
| Engine hanger front, rear | Front lifting eye, Rear lifting eye |
| Engine mount bracket left, right | Left engine mount bracket, Right engine mount bracket |
| Intake manifold support | Intake manifold bracket |
| Alternator adjuster | Alternator adjuster strap |
| Rear water outlet cover | Rear coolant outlet |
| Water inlet pipe, bypass pipe | Coolant inlet pipe, Coolant bypass pipe |
| Water bypass hose, thermostat to pump inlet | Coolant bypass hose, thermostat to pump inlet |
| Water hose, manifold to throttle body (and the two like it) | Coolant hose, manifold to throttle body (and so on) |
| Timing seal plate | Timing belt backing plate |

"Water pump" stays: nobody says anything else. The torque names in `facts.js:23` are also made from ids: "Cam seal plate bolts", "Oil pump assembly bolts", "Water thermoswitch (fan)", "Starter motor nut 1 (G-24)". Give them the same table.

### Steps (`src/teardown.mjs`)

| Now | New |
|---|---|
| 1 Heat shield | Exhaust heat shield |
| 3 Water inlet and bypass pipe | Coolant inlet and bypass pipes |
| 5 Coils and plug leads | no change (the parts take its word) |
| 9 Throttle body and air valve; 10 Fuel rail and injectors; 39 Inside the oil pump; 43 Rings, pins and rods | Add "on the bench": these take apart an assembly that is already off |
| 11 Alternator and V-belt | Alternator and drive belt |
| 13 Oil filter and pressure sender | Oil drain, filter and pressure sender |
| 15 Rear water outlet | Rear coolant outlet |
| 24 Crank timing pulley | no change |
| 28 Seal plate and thermostat | Backing plate and thermostat |
| 34 End plate | Engine backplate |
| 40 Rear seal and carrier | Rear main seal and housing |
| 41 Rod caps and bearings | Big end caps and bearings |

The title "Refit: seal plate" in small letters (`card.js:43`) would turn a name such as "PCV valve" into "pCV valve"; use "Refit: " with a function that leaves capitals alone, as `low()` in `jobs.js:6` does.

### Buttons, tabs and pages

| Now | New | Why |
|---|---|---|
| Guide / Run / Explore | Take apart guide / Running / Explore | "Run" reads as a command |
| Take apart / Put together | no change; use "Putting together" in the card and "Refit" in titles only | Three terms for one thing |
| Follow | Camera follows | Follow what? |
| Tools (button) | Show tool in 3D | The card has a heading "Tools" |
| Show what is off | Show removed parts | Two readings |
| Isolate | Show only this | Jargon |
| Frame it | Zoom to part | Jargon |
| Let go | Clear selection | |
| Ghost the rest | Fade other parts | |
| Show all | Show hidden parts | It does not show all; see finding 6 |
| Whole engine (view) | Front corner | Finding 6 |
| Timing side | Timing belt side | |
| Valvetrain | Cams and valves | |
| Crank from below | Crank, from below | |
| Confidence | Sources | The word means how well it is sourced |
| Cutaway: Along / Across / Level; Other side | Lengthwise / Crosswise / Horizontal; Flip side | |
| Pull apart | Exploded view | |
| Snap the timing belt | no change | Clear |
| Cam timing (page) | Valve timing | Clashes with fitting the timing belt |
| Measure (page) | Measurements | It is an inspection sheet |
| Faults (page) | Find a fault | |
| Oil and coolant (page) | Oil, coolant and air | It also shows air, fuel and exhaust |
| About | About and sources | |
| Card back link "All parts" etc. | no change | Good |
| Page title | "Water pump, B6ZE" and so on | Finding 4 |

## Synonyms

`research/synonyms.json` holds words for 137 of the 166 parts. The other 29 have no different word that I am sure of. From my knowledge of common workshop use, not looked up in a source; doubtful words were left out.
Deliberate choices: "harmonic balancer" points to the crank pulley because people search for it, not because this pulley is known to have a damper. "crank angle sensor" points to the cam angle sensor because Mazda's own catalogue calls it that. "fan belt" points to the alternator belt, although the car's fan is electric. Do not show these three as "Also called" on a card; use them for search only.

## Order of work

1. Findings 1 and 8 (`setDir`, direction in `goStep`): small change, prevents a wrong bolt order.
2. Synonyms and shared search (3), then the link on the card (5) and "Open step" from faults (7).
3. Step card order (2) and part card order (12).
4. Address and Back (4), Reset (6).
5. Touch sizes and short windows (10, 11), keyboard and roles (9, 13).
6. Names and groups, together with the four-entry bar, before the three new pages are added.
