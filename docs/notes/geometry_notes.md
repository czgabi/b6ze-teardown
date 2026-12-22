# Geometry notes

Checked 2026-12-22. Data is in `geometry.json`. Variant: 1990 US Miata 1.6, short-nose crank.

## How to read the ratings
- Each dimension has its own rating. The part rating covers the whole shape.
- INFERRED means scaled from a photo or factory figure, or derived from other sizes. The method is stated.
- INVENTED means sized by eye or filler. 173 of about 430 dimension entries are in this group. Most are small hardware sizes and secondary outlines.
- Photo sources are 1990-93 1.6 parts from sales listings unless a record says otherwise.

## Scale checks
| Check | Result |
|---|---|
| Bore spacing, gasket photo scaled on its 80 mm bore | 85.2-85.8 mm |
| Bore spacing, head photo scaled on the 31.0 mm intake valve | 85.6 mm |
| Water pump bore in factory front view B-67 | 79 mm, around a 75 mm impeller |
| Front seal bore in the same view | 46.7 mm, true 44 mm |
| Deck to pan rail in factory rear view B-67 | 221 mm; factory block height is 221.5 mm |

The last line shows that the factory's 221.5 mm runs from deck to pan rail. The pan rail is therefore about 15 mm below the crank axis.

## Conflicts
| Item | Values | Used |
|---|---|---|
| Bore spacing | 85.5 (here), 87 +/-1.5 (specs.json, from a drawing) | 85.5 |
| Cam spacing | 142 photo, 145.7 from the pulleys, 149 drawing, 152 in specs.json | 145.5 +/-5 |
| Cam height above crank | 331-339 drawing, 326-332 valvetrain length check | 333 +/-7 |
| Crank rear flange | 80 photo, 87 drawing | 83 +/-5 |
| Crank pulley diameter | 128 and 145 by two methods | 142 +/-8 |
| Flywheel ring gear | 248 +/-20, from an exploded view that may not be to scale | 248, weak |
| Exhaust fixings | Factory view B-40 shows 9 studs; the head has 11 tapped holes | 9 |
| Cam cover lettering | Photos show it recessed. A parts seller's guide, seen only in a search result, says raised for the 1.6 | Recessed |
| Timing marks | B-22 says I (intake) and E (exhaust) at the top. B-14 says align E on the intake and I on the exhaust | Both hold: each pulley has both marks |

Cam spacing affects belt length. With 145 teeth, 46/46/23 pulleys and 8 mm pitch, specs.json closes the belt at 152 mm. If 145.5 is used, the tensioner position must take up the difference.

`specs.json` cites E-3 as leaf 133 and E-8 as leaf 138. The page image for leaf 137 is printed E-8 and leaf 138 is E-9, so its section E leaf numbers look one too high.

## Cam cover
- Bare cast aluminium, satin silver-grey, no paint.
- Two smooth rounded humps with a flat valley between them. No ribs on top.
- A taller arch crosses the front, with two D-shaped bulges over the cam pulleys.
- Intake hump: DOHC 16-VALVE. Exhaust hump: mazda, lower-case wordmark. Both read front to rear, with letter tops towards the intake side.
- 13 bolts: 4 along each side, 3 in the valley, 2 on the front lip that also hold the metal breather pipe.
- Oil cap at the front of the exhaust hump. PCV valve on the outer side of the intake hump. Breather on the outer side of the exhaust hump.
- A cover tagged as a 1990 manual car shows the same wording.

## CAD
I found no public CAD, scan or drawing of a B6ZE block, head, crank or complete engine. The nearest items are port covers on Thingiverse (7326616 and 4973719). They could confirm port and stud spacing, but downloading them needs the user's OK. Nothing was downloaded. Cults3D and Printables blocked me, so models there were not checked.

## Parts in the list that do not exist on this engine
- `crank_pulley_boss`: later long-nose engines only.
- `fuel_pulsation_damper`: absent from the factory fuel system page.
- `cas_drive_or_plug`: the drive is a groove in the intake cam.

## Weakest geometry
1. Oil pan: seen only in factory figures. Depth is filler.
2. Lifter diameter and height: no source.
3. Piston crown and valve reliefs: not measured. These decide any belt-snap contact.
4. Valve tilt (about 25-28 degrees each side), cam height and cam spacing: linked estimates.
5. Flywheel, coil pack, angle sensor, fuel rail and mount brackets: photos seen as thumbnails only.
6. Alternator, starter and hose runs: positions good, body sizes filler.
7. Intake manifold runner path and heights: form good, sizes by eye.
8. Engine overall length, width, height and weight: not found.

## Blocked sites
miata.net, cults3d.com, printables.com, go-parts.com (403); mazdaracers.com (expired certificate); ebay.com item pages (403 after about 20 pages, not retried). Sales listings expire, so those links will rot.
