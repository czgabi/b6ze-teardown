# PROGRESS

## State
Phase 1 (research) COMPLETE. STOPPED at the checkpoint: do not start Phase 2 until the user says OK.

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

## Phase 2 notes
- Axes: origin on the crank axis under cylinder 1, +X rearward, +Y up, +Z exhaust side (car's left). Crank turns clockwise from the front.
- Model the deck at 206.6, sump rail at -14.9. Solve cam height/spacing, valve angle and tensioner position together so a 145-tooth belt closes.
- Piston reliefs, lifter size and gasket thickness are INVENTED: valve-to-piston results from the model are not evidence about the real engine.
- Open user questions: lettering recessed or raised; download of the two Thingiverse port covers.
