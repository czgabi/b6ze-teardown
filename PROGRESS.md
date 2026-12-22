# PROGRESS

## State
Phase 1 (research) in progress. STOP after Phase 1 and wait for the user's OK.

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
