# Building the solids: contract for every model file

Axes (mm): origin on the crank axis under cylinder 1. **+X rearward (flywheel), +Y up, +Z exhaust side (car's left).** Front view (looking +X) has -Z on the viewer's left. Crank turns clockwise from the front.
Sizes come from `parts.json` through `D` (see `src/dims.mjs`: `D.d('part_id','dimension_key')`). Read the part's record first: `geometry.description`, `position`, `finish`, `dimensions`. Where this file and a record disagree on a position, **this file wins** (it was solved jointly so that things fit). Where a size is missing, pick something plausible: the record's rating already says so.

## API
A module is `src/model/groups/<name>.mjs` with `export default function ({ D, K, V, L, add, timing, MAIN_X, CAP_X, HEAD_BOLTS, VALVES, valvePt, valveUp }) {...}`.
- `add('part_id', [entry, ...])`, entry = solid, or `{ geo, at?, mot? }`. One solid may be reused in many entries (cheap instancing: do this for all fasteners and repeats). `at` = column-major 4x4 (`L.tr`, `L.frameY(point, upDirection)`, `L.mul`). `mot` types are listed in `src/pose.mjs`. **No mirrored matrices**: mirror the solid (`geo.mirror([0,0,1])`) instead.
- Every surface needs a finish: `L.fin(solid, 'castAl')`. Finish names are in `src/app/finishes.mjs`. **Cast then machine**: sculpt the casting with `L.cast(sdf, bounds, edge, 'castAl')` using `L.S.*` distance fields (smooth unions give real fillets), then `L.cut(casting, L.fin(cutter, 'machAl'))`. The cutter's finish becomes the finish of the machined face. That contrast is what makes castings look real, so use it everywhere.
- `L.cast` normals come from the field: keep castings untransformed (sculpt in engine coordinates) or only `add` them with `at`.
- Also: `prism/exX/exY/exZ` (chamfered extrusions), `latheX/latheY/ringX/ringY`, `cylX/cylY/cylZ`, `sweep/tube/bend/spline`, `coil`, `bolt/nut/washerY/stud` (built along +Y: seat at y=0, head above, shank down), `roundCs/slot/h2/u2`.
- Add small chamfers (0.4-1) to machined parts: edges must catch light. No bare boxes or plain cylinders for a recognisable part.

## Commands (all run from the project folder)
- `node tools/build-geometry.mjs <module>` builds only your module, seconds.
- `node tools/check-overlap.mjs <module> [other modules]` lists parts passing through each other. `--at 0,90,180` for moving parts, `--only id,id`.
- `node tools/shot.mjs .shots/<module>_x.png "m=<module>&view=front"` renders a PNG; then Read it. Views: hero front rear top bottom intake exhaust hero2 hero3 under, or `dir=x,y,z`; `only=ids`, `hide=ids`, `cut=+z:0` (removes z>0) `cut=-x:100` (removes x<100), `zoom=.5`, `at=x,y,z`, `th=crank angle`. The server on port 5178 is already running; do not start or stop it, and do not use the browser pane.

## Rules
- Solids must not pass through each other. Touching faces are fine (0 overlap). Give holes 0.05-0.1 radial clearance over the shank, seals and press fits line to line. Bolts sit in holes that you cut in **your** parts; for holes in someone else's part use the shared positions below.
- Every part must be able to leave along its natural removal direction.
- Keep to your triangle budget. Fasteners about 600-1300 triangles, castings `edge` 2-3.5 with the default simplify.
- Never copy factory drawings or downloaded models. Look at references, then build your own shape.
- Do not edit files outside your own module file(s). Do not commit. Need a change elsewhere? Say so in your final report.
- Reference images (scratch, look but do not copy into the project): `C:/Users/you/AppData/Local/Temp/claude/s/005226575832/scratchpad/ref/` : cover_top, cover2 (front), cover3 (rear), cover4 (underside), letters, eng1 (front), eng2 (intake side), eng3 (exhaust side), blk1 (underside), blk2 (intake side), blk3 (exhaust side), head1 (front), head2 (top), exh, crank, nose (.jpg), and factory pages n63 (auxiliaries), n60 (exhaust side), n64 (timing), n66 (head), n69 (block externals) (.jpg).

## Shared planes and stations
| What | Value |
|---|---|
| Cylinders | `D.cylX` = 0, 85.5, 171, 256.5. Mains `MAIN_X` = -42.75 ... 299.25 |
| Block | front face x=-58, rear x=317, deck y=206.6 (`D.deck`), sump rail y=-14.9 (`D.rail`), body z -76..75 up top, rail flanges to z=+/-100 |
| Bores | r=39.005, walls end at y=68 (crank clearance), outer wall r 43.5, siamesed; jacket around them y 95..196 |
| Crankcase clear space | cylinder r=69 about the crank axis for x within the webs; rods need r=88 within 13 mm of each cylinder centre plane; piston skirts come down to y=67 |
| Mains | bearing bore r=26.97 (shell 2 thick); saddle and cap half-thickness 8.9 in x; webs start 11.5 from main centre. Cap: bolts at z=+/-38, width z +/-52, bottom y=-46. Thrust washers at main index 3, between 8.95 and 11.45 from its centre, OD 62 |
| Crank ends | snout r 10.75 x -107..-85; seal land r 14.5 x -85..-72; pump drive r 16.5 with two flats (30 across) x -72..-54.25; rear: seal land r 41.5 x 310.75..331; flange face x=331; six M10 holes on r 35, pilot bore r 14.5, 14 deep |
| Oil pump body | x -84..-58; front seal bore OD 44, seal x -84..-76; bottom flange y=-14.9; alternator pivot eye axis along X at y=10, z=-144, x -84..-58, hole r 5.1; lower covers' bolts go into it |
| Rear seal | housing x 317..327, seal OD 100 ID 83, x 317..327 |
| Flywheel | x 331..356 (face x=356), ring gear OD 288.7 / ID 259.6, 112 teeth, x 333..343, bolts on r 35; starter axis y=61, z=-139.7 parallel to X (pinion 8 teeth, meshes with the ring; motor 202 long, spigot 74) |
| Engine end plate | x 317..318.5, open centre r 128 except where it meets the block/sump, starter hole r 34 at the starter axis |
| Sump | baffle sheet y -16.4..-14.9 (its half tube radius 90 about crank axis), sump flange top y=-16.4, flange z +/-100, x -80..326 (the front takes in the pump body, the rear has a ledge under the seal housing), floor y=-147 (deep part at the rear x 150..317, shallow front floor y=-95), bellhousing half-flange at x 303..317, down to y=-153.5. Sump bolts from below, x = -21, 29.5, 79.5, 129.5, 179.5, 227, 271, 304, and two into the pump flange at x=-71, z=+/-63 |
| Engine mount bosses | on the block, both sides, (x,y): (146,36) (146,3) (236,3), face z=+/-104, M10. Read off B-80 and B-82, about +/-10 mm |
| Oil filter | axis along -Z at x=115, y=90; block face z=-96, joint (hollow stub) M20; can r 34, z -98..-164. Sender boss: x=168, y=120, face z=-88, sender axis along -Z. Block stays inside z>-84 for x 160..317, y 10..100 (starter lives there) |
| Dipstick | tube sits in a boss on the exhaust side of the oil PAN at about x=252, y=-51 (B-79); blade ends at y=-120 |
| Water pump | block hole r 39.5 at y=155, z=-4, front face x=-58, 5 bolts M8 on (y,z): (200,-42) (200,36) (120,-46) (112,38) (165,46). Pump body fills x -84..-58 inside |z+4|<44, snout r 30 to x=-114; hub/pulley seat x=-116. Must stay clear of the timing belt (x -107..-85, runs cross z -48..-30 and +33..+48 between y 60 and 230, see `timing.path`) |
| Pump and accessory belt plane | V groove centre x=-122. Water pump pulley disc r 67.5; alternator pulley r 34 |
| Starter stay boss | on the block at (x,y) (121,18), face z=-100, hole 10 deep |
| Intake manifold support | foot on the block boss at (78,3), face z=-116.5; top on the lug under runner 1 at x=13 |
| Tensioner spring | between the two belt runs: from the tensioner lever's eye (EYE in core.mjs) to a pin on the water pump at (x -79, y 206, z 26). What the fixed end really hooks on is not shown: INFERRED |
| Fasteners | `bolt()`, `nut()`, `washerY()`, `stud()` in lib.mjs take their head from the one catalogue (`src/model/fasteners.mjs`); same size and length gives the same mesh. `special: true` only for a head the engine really has different |
| Alternator | axis parallel to X at y=78, z=-176, body r 62, x -100..28 |
| Accessory (crank) pulley | x -160..-114.5, OD 142; hub plate x -115..-112 seated against outer plate |
| Crank nose stack | timing pulley x -109..-83 (core), inner guide plate -110.5..-109, outer plate -112..-110.5, accessory pulley hub -115..-112, retaining plate -116.5..-115, 4 small bolts M6 on r 21.85 at 45 deg etc.; centre bolt head (21 AF) x -122..-109 inside hub hole r 15.75 |
| Timing covers | sheet about 2.5 thick, faces between x=-114 and x=-81; must clear belt and pulleys (belt x -107..-85). Lower/middle front face x -113.5..-111; upper cover bulges forward to x=-150 over the cam pulleys |
| Timing seal plate | x -82.4..-81 against the head front face, z +/-137 at the top (y up to 341), clears pulleys at x -83.4 |
| Head | bottom y=207.6 (`D.headY`), cover flange y=341.5 (`D.flangeY` = `D.headY + D.headH`), x -81..317, flange z +/-112; intake port face plane z=-100, exhaust port face plane z=+98 |
| Head bolts | `HEAD_BOLTS` (x,z); washer seat y=272, washer 2.5 thick, bolt M11x1.5x122 star head; hole r 5.55 in the block, bottom y=148 |
| Cams | axes y=342 (`D.camY`), z=+/-76 (`D.camZ`), journals r 12.976 at `CAP_X`: half width 8.5 at the four cylinder caps, front cap x -80..-54 (its seal bore r 24 x -81..-73). Cap/head split plane y=342. Lobes sweep r 24.4 at cylinder x +/-18.15, half width 7. Cam ends: front x=-84.5, intake rear x=300 with a slot, exhaust rear x=285 |
| Cam caps | z 27 either side of the cam, top y<=366, bolts M8 at z +/-18.75 from the cam axis, heads top y<=374 |
| Valve line | `valvePt(c, side, intake, s)`, s measured from the cam centre: lifter top `V.lifterTop`, bore r 15.03 from s=20 to spring seat face `V.seat`; guide r 5.5 from `V.guideTop` 40 long; valve underside `V.bottom`. Tilt 25 deg |
| Chamber | pentroof to y about 222 on the centreline, r 39; plug on the bore axis, M14, seat y=241, well r 11 above it |
| Plug tubes | in head: outer r 17, inner r 13.5, tops y=341.5, z=0 at each cylinder |
| Cam pulleys | r 58 at y=342, z=+/-76, x -108.5..-83.5; bolt heads to x=-116 |
| Cam cover | flange y=342.5 (gasket 1.0 exposed), humps outer z 22..108 each side, top y 388; front arch x -141..-70, z +/-141, top y 407, D bulges to x=-157; bottom edge of the arch y=342.5 where the upper timing cover meets it |
| Intake flange fixings | M8, spacing measured from a port cover that fits the head, height from a squared-up photo: top (-34.4,282.8) (42.5,282.8) (128.25,282.8) (214,282.8) (290.9,282.8); bottom (8.9,214.5) (89.9,214.5) (166.6,214.5) (247.6,214.5). Ports centre y=249, 44 x 24, injector notch above |
| Exhaust flange studs | M10, measured from a port cover that fits the head: top (-28.75,260.2) (85.25,266.6) (171.25,266.6) (285.25,260.2); centre (128.25,229); bottom (-28.75,214) (44.25,214) (212.25,214) (285.25,214). Ports centre y=235.6, 44 x 22 |
| Intake manifold | flange z -101..-113 (gasket z -101..-100), plenum axis z=-195, y=330, x -70..285; throttle body x -145..-75 at the front end |
| Exhaust manifold | gaskets z 98..100, flange z 100..110, runners out to z 197, outlet flange centre (269, 28, 186), tilted 45 degrees and leaning out about 17, heat shield outside from (y 312, z 115) to z 208 at mid height |
| Thermostat housing | head front face opening r 17 at y=258, z=0, bolts at z +/-28, y=258; housing from x=-81 forward to about x=-160, neck up towards -Z; stays below y=330 and clear of the belt (inside the arch between the pulleys, |z|<15 at y 330, below the belt span is free) |
| Rear water outlet | head rear face x=317, hole r 22 at y=250, z=+38, bolts at +/-30 in z |
| Cam angle sensor | on the intake cam axis; two-piece housing: lower half in the head, upper half = cas_housing_cap (its two M8 bolts at x=329, z=-76 +/-33 belong to the cap part); bore r 23.5, housing x 300..338; sensor flange face x=338, spigot from x=304, body x 338..404 |
| Coil pack | x 330..392, z -20..125, y 330..392 |
| Hangers | front: exhaust side, head face x -60, z 100..; rear: intake side x 300 |

## Joints fixed in the fastener round
| Joint | Position |
|---|---|
| Head bolts | M11x1.5x122, holes r 5.55 in the block, bottom at y=148 |
| Sump bolts | 18 M6x20, 16 of them at z=+-96, seat y=-27; two long rear bolts M10x84 at z=+-115 |
| Alternator bosses on the block | (-26.5,183) and (38.5,183), face z=-86, M12 |
| Oil pickup flange | y=-41.6, tube 17.6 mm outside |
| Tensioner and idler | posts on the water pump casting, faces x=-80 and x=-83, M10; the block only has clearance pockets |
| Throttle axis | y 304, z -211 |
| PCV hose, manifold end | nipple seat (172,376,-176), axis (0,.92,.39), outer radius 5.5 |
