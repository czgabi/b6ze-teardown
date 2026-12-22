# Sources

Variant: **US-market 1990 Mazda MX-5 Miata, VIN JM1NA351\*L0 100001 onward, B6ZE(RS), 5-speed manual, short-nose crank.**
Checked 2026-12-22. Every record, URL and check date is in `parts.json`; the full table is in `docs/PARTS_LIST.md`.

## Ratings
- **VERIFIED**: a factory document, or two independent sources
- **SINGLE SOURCE**
- **INFERRED**: estimated from photos, drawings or neighbouring parts, with the reasoning
- **INVENTED**: plausible filler
- **NOT FOUND**: nothing usable found

Two rules are stricter than the scale requires. Sites that republish Mazda's catalogue count as one source between them. A part whose every size was judged by eye or made up is rated INVENTED, even if its general form comes from a photo; `geometry.size_basis` says which.

## Main sources
| Source | Used for |
|---|---|
| [1990 Mazda MX-5 Workshop Manual, form 1193-10-89C](https://archive.org/details/1990-mazda-mx-5-miata-workshop-manual_202411) (archive.org scan) | Dimensions, valve timing, torques, teardown order, layout |
| Mazda Parts Catalog MX-5 Miata U.S.A. ('90), AU-NA01-07, Feb 1992, bound into the same scan from leaf n896 | Part numbers, quantities, VIN breaks |
| [1990 service data collection](https://archive.org/details/mx-5-service-1990_202607) (Mitchell) | Coil pairing, power, interference table |
| Specialist sites, forums, owner teardowns | Failures, some materials |
| Sales listings and two Wikimedia Commons photos | Shapes and photo-scaled sizes |

No factory diagram was copied into this project. One 3D file was used for measuring only: the project owner saved the exhaust port cover from Thingiverse 7326616 (CC BY-SA), and its nine holes gave the exhaust stud pattern. No shape was taken from it and the file is not in this repository.

## Verified
Read by the research agents from factory page images. The items marked * were read a second time by the main session.
- *1,597 cc, 78.0 x 83.6 mm, DOHC 16V, belt-driven cams, hydraulic lifters, 1-3-4-2, compression 9.4:1
- Rod 132.85-132.95 mm centre to centre; crankpins 44.940-44.956; mains 49.938-49.956 mm
- *Valve heads 31.0 / 26.2 mm; lengths 105.29 / 105.39 mm; lobe heights 40.888 / 40.889 mm
- *Timing: intake 5 BTDC / 51 ABDC, exhaust 53 BBDC / 15 ATDC. The manual states no reference lift.
- *Layout: intake on the car's right, exhaust on the left, angle sensor on the back of the intake cam
- 64 torque records, including head bolts 76-81, main caps 54-59, rod nuts 50-54, crank timing pulley bolt 108-118 N m. All 64 were re-read on the page images by a second, independent reader
- *Belt timing marks: I on top of the intake pulley, E on top of the exhaust pulley, the other letter of each 120 degrees round at the seal plate marks (B-73, B-75); tension set mark about 60 degrees before the timing mark (B-76)
- *All legible part numbers on catalogue leaves n917, n920 and n933 match the records

## Single source
Valve lift 7.85 mm (a cam maker), piston compression height 31.90 mm (an aftermarket piston), belt 145 teeth and 22 mm wide, 7,000 rpm redline (Mazda's US brochure of July 1989; Wikipedia says 7,200), crankshaft in ductile cast iron (a Japanese book; its crank nose is not stated), head bolts M11x1.5x122 (a replacement set for the Mazda number), head gasket 1.0 mm (an aftermarket seller; a 1986 homologation form for the turbo B6 gives 1.2).

## Inferred
| Value | Used | Basis |
|---|---|---|
| Cam / crank pulley teeth | 46 / 23 | Counted in drawings and photos; could be one out |
| Bore spacing | 86 +/-1.5 mm | Four photo measurements |
| Cam spacing | 152 mm (142-154) | Factory front views scaled on the pulley |
| Included valve angle | about 50 degrees (38-54) | Section drawings; weak |
| Crank to deck | 206.6 +/-1 mm | Throw + rod + compression height |
| Cam curve | 7.85 mm lift, events as printed | Shape fitted to the lift table Mazda declared for the 1986 turbo B6, which has the same base circle, lobe height and events; within 0.06 mm |
| Valve springs | 26.1 mm outside, 3.7 wire | The same 1986 form |
| Most bolt sizes | see below | Decoded from the Mazda part number |

Most materials are inferred from normal practice.

**Where parts sit.** The manual gives almost no positions. They were read off its line drawings by scaling on known sizes (bores, stroke, head studs, pulleys), which is good to about 10-20 mm:
- Engine mounts, water inlet and bypass pipes, dipstick, exhaust manifold and heat shield outline, intake manifold bracket, starter: B-79 to B-83. Drain plug and sump: D-7, D-8. Thermostat hoses: E-8.
- Head, rear water outlet and thermostat port: photos of a bare head from a seller, year not stated, with the camera position solved from known points.
- How far the heat shield and exhaust pipes stand out from the head, and the breather hose: one photo of a complete 1.6 in a car, camera solved on 12 cover bolts, average error 5 pixels in 1,024, so about 10 mm. No drawing shows this side-on.
- Removal directions of the timing covers, seal plate and water pump pulley, and the way the two lower exhaust nuts drop out behind the pipes: chosen so that the parts clear each other. The manual does not state them.

## Conflicts
1. **Snapped belt.** Reported non-interference by Wikipedia and in owner answers; unmarked in Mitchell's table and absent from an AERA/Gates list, both of which say they are incomplete. projectjdm.org calls it an interference engine. No factory statement and no measured piston-to-valve clearance was found.
2. **Block height 221.5 mm.** Some sources call it deck height. It cannot be crank to deck, which would need a 46.8 mm compression height. A factory rear view scales to 221 mm from deck to sump rail.
3. **Bore spacing** 85.5 to 86 (photos) against 87 mm (drawing). **Cam spacing** 152 (drawings) against 142-149 mm (photos).
4. **Crank timing pulley bolt** 108-118 N m in the factory manual. The often quoted 157-167 belongs to the later long-nose crank: a Mitchell article gives the low figure for 1986-91 and the high one for 1992-95. A popular video tutorial quotes the high figure without naming the crank.
5. **Power** 116 hp (two US sources) against 115 hp (Wikipedia).
6. **Exhaust valve** B660-12-121 in the 1990 catalogue; current sellers list B695-12-121B or BJ01-12-121.
7. **Rod bearing set** B6Y1-11-SE0 in the catalogue, B6Y0-11-SE0 at a dealer.
8. **Cam cover fixings** 11 bolts in the catalogue, 13 in photos. Probably 11 plus 2 shared with the breather pipe.
9. **Keyway wear.** Documented by independent owners; the cause (loose bolt, weak nose, A/C shock) is disputed.
10. **Alternator bracket.** The manual's name for what the catalogue calls the strap. Treated as one part.

11. **Cam cover lettering.** Shown raised, on the project owner's word and a parts seller's guide. Close-up photos and a 1989 brochure picture look recessed. One setting switches it: `model.cover_lettering` in research/overrides.json.
12. **Camshaft position sensor bolt.** F-134 prints 19-27 N m beside 1.9-2.6 m-kg; three other pages print 19-25.
13. **Standard piston diameter.** B-56 prints 77.954-77.974 mm, which does not fit the printed bore and clearance. Go by measured clearance.
14. **Letters on the cam pulleys.** Factory figures B-73 and B-75 put I and E two spokes (120 degrees) apart. A photo of a used head seems to show stamped marks on neighbouring spokes, but it is too coarse to read. The model follows the factory.

15. **Sump bolt spacing.** Drawings B-80 and B-82 agree on the spacing used in the model. One figure on D-8 fits it; another on the same page fits wider spacing better.
16. **Middle timing cover.** One catalogue figure shows ribs, B-38 shows a smooth front. The model has the smooth front; the ribs are probably inside.
17. **Throttle position sensor.** Drawn square in the manual; the model has a round one. Photos seen so far do not settle it.
18. **Heat shield.** The catalogue lists two: B61P-13-380A up to VIN 130310, B61P-13-380B with an extra bracket (13-468) from there. No source says which one it shows. The model takes its outline and four bolts from B-83 (figure 257) and its depth from a photo of a car whose shield shows no upper bolts, so it may mix the two. Below the hand mark the photo hides the shield, and its depth there is a fit.
19. **Water hoses on the timing belt job.** B-12 lists one item but draws two hoses at the thermostat housing. The job planner takes both off.

## Fasteners
One shape per size and kind, taken from JIS tables (flange bolts M6-M12: two sources) and used for every bolt of that size. `research/fasteners.json` holds the tables and 83 entries for this engine.
Mazda's standard hardware numbers end in the size: 99796-1045 is M10x45. No Mazda text that states this was found. A specialist prints sizes beside the numbers and every one checked agrees, so decoded sizes are marked INFERRED. No thread size was found for the main cap, cam cap, rod, flywheel and crank bolts.

## The guide: instructions, warnings and tips
Sources: the 1990 factory manual, owners' write-ups, 43 opened videos (35 transcripts read), books, a brochure and homologation forms. Two independent fact-checks followed.
- **Factory text:** 428 claims, 64 torques and 7 bolt orders compared with the page images again. No wrong number; seven texts reworded. The main session re-read five of those pages itself.
- **Everything else:** 271 claims. 87 confirmed at the source, 26 corrected, 56 removed (55 repeats, one unsafe), 102 only checked for sense because the source was not opened a second time. The page labels those "not re-checked".
- Many owner tips came from forum.mx5oc.co.uk. Its robots.txt excludes the crawler used here. That was noticed only after the pages had been read, and nothing more was fetched from it. Claims that rest on it alone are at most SINGLE SOURCE.
- No source was found on priming the oil pump of this engine, on whether head bolts may be reused, or proving that a snapped belt leaves the valves unharmed.

## Other engines, swaps and tuning
Kept in `more.json`, made by `tools/build-more.mjs` from `research/variants.json`, `interchange.json` and `tuning.json`. Every entry was read once; 401 records were then read a second time by separate readers (`research/checks/check_variants.json`, `checks/check_tuning.json`). Their corrections stand in `research/corrections_r2.mjs`: 16 wrong claims, 47 that said more than the source, 35 corrected values. On the page "Read once" and "Could not be opened again" mark the rest.
- 9 MX-5 engines from 1989 to 2005, 249 sources. Swaps are judged for the early 1.6 with the short crank nose only.
- A gain is shown with its speaker. A figure from a seller is never rated VERIFIED.
- Prices were seen on 2026-12-22.
- Weak: valve sizes and factory cam timing of the 1.8 engines, almost everything about the 1998-2005 1.6 and the 90 hp car, and more than half of the parts of each other engine have no comparison at all ("Not known").
- mazdapartsnow.com refused a second reading, so the numbers of the 1996-97 water pump, thermostat and alternator bracket rest on one reading.
- The model keeps the shapes of the early 1.6. Another engine only changes colours and text.

## Not found
Lifter diameter and height, piston crown relief depth, deck clearance and valve lift stated for this engine, sump and manifold bolt counts, engine overall size and weight, any Mazda bulletin on the crank nose, and any public CAD or scan of a B6ZE block, head, crank or complete engine.

## CAD leads
[Thingiverse 7326616](https://www.thingiverse.com/thing:7326616) (1.6 port covers, CC BY-SA) was measured, see Main sources. [4973719](https://www.thingiverse.com/thing:4973719) (B6ZE intake covers, CC BY-NC) was not downloaded and could confirm the intake port spacing. The complete-engine models found were of the 1.8 or other cars. Printables and Cults3D blocked access and were not searched.

## Weakest parts
Worst first. Each part card carries its own rating.
1. **Inside passages.** Water jacket, oil galleries, port shapes and the sump's inner form have no reference. They are plausible filler. The oil and coolant overlays show the order of flow, not the real paths.
2. **Shapes in general.** No part's shape is verified: 117 are inferred from drawings, photos and printed sizes, 49 are invented to some degree. Of those, 31 have no measured size at all and 18 were judged by eye from a figure or photo. The largest are the three timing covers, the alternator strap, the thermostat case and housing, the mount brackets and the starter brackets. The page "About", under "Still open", lists them all.
3. **Piston crown, lifter size and deck clearance.** Not found. The 1.79 mm valve gap and the 9.31:1 ratio in the tests describe the model, not a real engine. Whether a snapped belt bends valves stays unproven.
4. **Heat shield and exhaust manifold.** Both follow photos of genuine parts with later numbers (manifold 450B, shield 380D). The 1990 US numbers are 450A and 380A. No difference in shape was found, and none was ruled out. The depth of the shield between its bolts is by eye.
5. **Positions of bolted-on parts.** Scaled from line drawings, good to 10-20 mm. The starter's place is good to about 8 mm. The water pump is shorter than the 105 mm one maker prints, because its hub has to stand in the belt plane. Which way round the engine mount rubbers sit is a guess.
6. **Bolt sizes.** Most are decoded from Mazda part numbers. None was found for the main cap, cam cap, rod, flywheel and crank bolts. Two printed torques are high for the decoded thread, so one of the two may be wrong: the power steering bracket (37-52 N m on M8, where the manual usually gives M8 19-25) and the cam pulley bolts (49-61 N m on M10, usually 37-52). The page shows the printed torque.
7. **How parts come off.** The order is the manual's. The exact path of the timing covers, seal plate, water pump pulley and the two hidden exhaust nuts is chosen so that nothing collides.
8. **Open looks.** Raised or recessed cam cover lettering (conflict 11), round or square throttle position sensor (conflict 17).
9. **Left out.** The dowel sleeves, clip B61P-15-547 and bolt 99796-0835B are not modelled. Wiring, fuel hoses and radiator hoses are outside the model.

## Links
`npm run links` re-tests them. Last run: 121 load; 12 are on sites that refuse scripts (flyinmiata.com, grabcad.com, cgtrader.com); 30 are eBay pages, which refused further access after the photos were viewed and will expire. A loading page does not prove its content. The agents opened each page; the main session re-read only a sample.
Oil pump B660-14-100E: two characters are damaged in the scan and were completed from two seller pages.
