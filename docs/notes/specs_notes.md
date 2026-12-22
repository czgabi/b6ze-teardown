# Specs notes: conflicts, gaps, blocked sites, OCR errors

Checked 2026-12-22. Data is in `specs.json`. Page numbers are the printed ones in the 1990 factory manual.

## Conflicts
| Item | Sources disagree | Used |
|---|---|---|
| Block "height" 221.5 mm | Factory gives no datum (TD-3, B-54). Mitchell calls it deck height. 41.8 throw + 132.9 rod + 31.9 piston = 206.6 mm. | 206.6 mm crank centre to deck (INFERRED). 221.5 is probably deck to sump face. |
| Crank timing pulley bolt | Factory 1990: 108-118 N m. Mitchell 1991: 157-167 N m. | 108-118. The higher figure may belong to later engines; the source does not say. |
| Second ring gap | Factory 0.15-0.30 mm. Mitchell 0.30-0.45 mm. | Factory |
| Intake manifold support bolts | Factory 36-54 N m. Mitchell 19-26 N m. | Factory |
| Intake spring free length | Factory 48.0 mm. Mitchell 48.10 mm. | Factory |
| Crank angle sensor bolt | G-19 and B-20: 19-25 N m. F-134: 19-27 N m. | 19-25 |
| Coil primary resistance | TD-7 prints kilo-ohm. G-21 prints ohm. | 0.78-0.94 ohm |
| Piston diameter and clearance | The listed diameters give 0.032-0.059 mm; the stated clearance is 0.039-0.052 mm. | Both recorded; pistons are evidently selected to fit |
| Cam duration | Factory events give 236/248 deg. Web Cam's stock-lift regrind is 220/226 deg. | Factory; neither states a reference lift for the advertised figure |
| Power | 116 hp (Moss, Mitchell). 115 hp (Wikipedia). | 116 hp |
| Interference | See below | Reported non-interference, unproven |

## Interference
- The Mitchell table flags interference engines. The 1990-94 Miata 1.6 is not flagged. The table says it may be incomplete.
- The AERA/Gates list on aa1car.com leaves the Miata out. It also says it is incomplete.
- Wikipedia calls the whole B-series non-interference. Two iFixit answers say the same, about a 1997 car.
- Search results showed two contrary claims (openlaborproject.com and a Continental TB179 seller). Neither page would open.
- No factory statement and no measured piston-to-valve clearance was found.

## Gaps
Not found from any usable source:
- Lifter diameter and height. The 30 mm value is a placeholder from search-result text.
- Published tooth counts. 46/46/23 comes from counting drawings (46-47 and 23-24) and a belt-length check.
- Published included valve angle, bore spacing, cam spacing, and idler or tensioner diameter. These are scaled from drawings.
- Factory valve lift. 7.85 mm comes from one cam maker, and the base circle depends on it.
- Factory piston compression height, dish volume, valve relief depth and deck clearance.
- Head gasket thickness.
- Factory redline or fuel-cut speed. 7,200 rpm is from Wikipedia only.
- Thread sizes on the torque pages. TD-12 has a standard table that hints at sizes.
- Oil pan, intake manifold and exhaust manifold fastener counts.
- Belt pitch from an opened page. 8 mm fits the geometry.
- Manifold and oil pan tightening order in the factory manual.

Most removal directions are not stated by the manual. They are marked "(inferred)" in `specs.json`.

## Source independence
The Mitchell set (archive.org item `mx-5-service-1990_202607`) covers the 1991 Miata and credits Mazda. Treat it as derived from factory data, not as a second independent source.

## Blocked or failed (not bypassed)
- 403: miata.net, forum.miata.net, miataturbo.net, grassrootsmotorsports.com, classicmotorsports.com, finditparts.com, cnc-motorsports.com, openlaborproject.com, speeding.fi, jegs.com, autobarn.net, oreillyauto.com, kelfordcams.com, hagerty.com, realstreetperformance.com, nsbconcept.com, spareto.co.uk, onlinecarparts.co.uk, autodoc.co.uk, mx5parts.co.uk, kbb.com
- 429: partcatalog.com, ilmotorsport.de, coyotedirect.com, speedscience.co.nz, rzcrewgarage.com, inductionperformance.com, frsport.com, group-d.ie, and most flyinmiata.com product pages
- Certificate or DNS failure: autospeed.com, 2025.cometic.com, stockwiseauto.com, newclark.sophio.com
- classicmotorsports.com carries the same forum as grassrootsmotorsports.com. It was tried once, from a search result, after the first site refused.

## OCR values that were wrong
| OCR text | Page image |
|---|---|
| Ignition timing 10 +/-4 deg | 10 +/-1 deg (TD-6) |
| Firing order "13-422" | 1-3-4-2 (TD-7) |
| Cam journal 26.965 | 25.965 (TD-3) |
| Oil pump side clearance 0.08-0.11, max 0.0056 in | 0.03-0.11, max 0.0055 in (TD-5) |
| Throttle bore 95 mm | 55 mm (TD-6) |
| Battery "65-hour", 82 Ah | 5-hour rate, 32 Ah (TD-7) |

OCR also dropped many cells, including compression ratio, valve timing, valve head diameters, rod length, big-end bore, clearances, thermostat and relief pressure. TD-6 itself misprints one air-sensor value as "2,210-26,90"; F-135 shows 2,210-2,690.

## Parts missing from part_ids.json
Listed under `extra_parts` in `specs.json`: 17 items, including the cam seal plate, piston pin clips, end plate, second belt guide plate and oil control plug.
