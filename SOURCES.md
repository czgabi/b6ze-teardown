# Sources

Variant: **US-market 1990 Mazda MX-5 Miata, VIN JM1NA351\*L0 100001 onward, B6ZE(RS), 5-speed manual, short-nose crank.**
Checked 2026-12-22. Every record, URL and check date is in `parts.json`; the full table is in `PARTS_LIST.md`.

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

No factory diagram was copied into this project and no CAD or 3D model was downloaded.

## Verified
Read by the research agents from factory page images. The items marked * were read a second time by the main session.
- *1,597 cc, 78.0 x 83.6 mm, DOHC 16V, belt-driven cams, hydraulic lifters, 1-3-4-2, compression 9.4:1
- Rod 132.85-132.95 mm centre to centre; crankpins 44.940-44.956; mains 49.938-49.956 mm
- *Valve heads 31.0 / 26.2 mm; lengths 105.29 / 105.39 mm; lobe heights 40.888 / 40.889 mm
- *Timing: intake 5 BTDC / 51 ABDC, exhaust 53 BBDC / 15 ATDC. The manual states no reference lift.
- *Layout: intake on the car's right, exhaust on the left, angle sensor on the back of the intake cam
- 59 torque records, including head bolts 76-81, main caps 54-59, rod nuts 50-54, crank timing pulley bolt 108-118 N m
- *All legible part numbers on catalogue leaves n917, n920 and n933 match the records

## Single source
Valve lift 7.85 mm (a cam maker), piston compression height 31.90 mm (an aftermarket piston), belt 145 teeth and 22 mm wide, 7,200 rpm redline (Wikipedia).

## Inferred
| Value | Used | Basis |
|---|---|---|
| Cam / crank pulley teeth | 46 / 23 | Counted in drawings and photos; could be one out |
| Bore spacing | 85.5 +/-1.5 mm | Two photo measurements |
| Cam spacing | 152 mm (142-154) | Factory front views scaled on the pulley |
| Included valve angle | about 50 degrees (38-54) | Section drawings; weak |
| Crank to deck | 206.6 +/-1 mm | Throw + rod + compression height |
| Cam cover lettering | Recessed | Photos; not settled |

Most materials (111 of 158 parts) are inferred from normal practice. Whether the crank is forged or cast was not found.

## Conflicts
1. **Snapped belt.** Reported non-interference by Wikipedia and in owner answers; unmarked in Mitchell's table and absent from an AERA/Gates list, both of which say they are incomplete. projectjdm.org calls it an interference engine. No factory statement and no measured piston-to-valve clearance was found.
2. **Block height 221.5 mm.** Some sources call it deck height. It cannot be crank to deck, which would need a 46.8 mm compression height. A factory rear view scales to 221 mm from deck to sump rail.
3. **Bore spacing** 85.5 (photos) against 87 mm (drawing). **Cam spacing** 152 (drawings) against 142-149 mm (photos).
4. **Crank timing pulley bolt** 108-118 N m in the factory manual; 157-167 in Mitchell 1991, possibly for a later engine.
5. **Power** 116 hp (two US sources) against 115 hp (Wikipedia).
6. **Exhaust valve** B660-12-121 in the 1990 catalogue; current sellers list B695-12-121B or BJ01-12-121.
7. **Rod bearing set** B6Y1-11-SE0 in the catalogue, B6Y0-11-SE0 at a dealer.
8. **Cam cover fixings** 11 bolts in the catalogue, 13 in photos. Probably 11 plus 2 shared with the breather pipe.
9. **Keyway wear.** Documented by independent owners; the cause (loose bolt, weak nose, A/C shock) is disputed.
10. **Alternator bracket.** The manual's name for what the catalogue calls the strap. Treated as one part.

## Not found
Lifter diameter and height, piston crown relief depth, head gasket thickness, deck clearance, factory valve lift and redline, sump and manifold bolt counts, engine overall size and weight, any Mazda bulletin on the crank nose, and any public CAD or scan of a B6ZE block, head, crank or complete engine.

## CAD leads, not downloaded
[Thingiverse 7326616](https://www.thingiverse.com/thing:7326616) (1.6 port covers, CC BY-SA) and [4973719](https://www.thingiverse.com/thing:4973719) (B6ZE intake covers, CC BY-NC) could confirm port spacing. The full models found were of the 1.8 or other cars. Printables and Cults3D blocked access and were not searched.

## Links
`npm run links` re-tests them. Last run: 121 load; 12 are on sites that refuse scripts (flyinmiata.com, grabcad.com, cgtrader.com); 30 are eBay pages, which refused further access after the photos were viewed and will expire. A loading page does not prove its content. The agents opened each page; the main session re-read only a sample.
Oil pump B660-14-100E: two characters are damaged in the scan and were completed from two seller pages.
