# Materials and failure notes: 1990 US MX-5 Miata, B6ZE(RS), short-nose crank

Checked 2026-12-22. Full records and links are in `materials_failures.json`.

## Factory parts catalogue found in the same archive item
The archive.org workshop manual item also contains Mazda's own **Parts Catalog, MX-5 Miata U.S.A. ('90)**, No. AU-NA01-07, Feb 1992 FINAL, covering VIN NA35**-100001 to 200000. It starts at leaf 896; engine sections run from about leaf 910 to 958. It gives part numbers, quantities and change-over VINs for this exact variant, so it should outrank dealer sites for part numbers.

Changes it shows inside the 1990 model year:

| Part | Change point (VIN) |
|---|---|
| Woodruff key for the crank pulley, B630-11-317 to B630-11-317A | 133591 |
| Exhaust heat insulator, plus an added manifold bracket | 130310 |
| Coil and igniter assembly | 152930 |
| Engine hangers: two identical, then separate front and rear | 126490 |
| Starter: asbestos to non-asbestos | 129010 |

The crankshaft has one number for the whole range. The catalogue gives no reasons for any change.

## Listed ids that need attention
- `fuel_pulsation_damper`: not fitted. Absent from the manual's fuel system page (F-100) and from the catalogue (leaf 927). Remove it.
- `crank_pulley_boss`: not a separate part. The accessory pulley bolts straight to the timing belt pulley.
- `cas_drive_or_plug`: a groove in the intake cam, not a part. No rear cam plug is listed.
- `alternator_bracket`: no separate lower bracket appears in the section viewed. Check before modelling.
- `coil_bracket`: supplied as part of the coil and igniter assembly.

## Conflicts
1. **Snapped belt.** Specialists, owners and Wikipedia say non-interference. projectjdm.org says valves are damaged. The manual only warns of possible engine damage. No factory statement about valve contact was found, so the rating is SINGLE SOURCE. The geometry should be tested against sourced valve lift and piston data.
2. **Why the keyway wears.** Explanations are a loose or badly refitted bolt, a weak nose, and A/C clutch shocks. They may all contribute. The wear itself is well documented.
3. **How common it is.** One specialist says not that common. A figure of about 1% appears only in a garbled copy of a blocked page and is not used.
4. **Does the Loctite repair last?** Several repairs held for years; one on a badly worn keyway came loose again.
5. **Camshafts.** One specialist page says solid billet. Chilled cast iron would be usual. Unresolved.
6. **Coil packs.** One 1992 failure was confirmed by test. One owner calls them pretty reliable.
7. **Water pump.** Withdrawn as a conflict. One opened page says the 1.6 and 1.8 share a pump; the opposite claim was seen only in search extracts.
8. **Coil resistance.** The manual prints 0.78-0.94 kΩ for the primary winding, almost certainly a misprint for ohms.

## Folklore against evidence
| Claim | Finding |
|---|---|
| Every short-nose crank will fail | Not supported. Many are reported to run without trouble. |
| A wobbling pulley proves keyway wear | No. Damper rubber can cause it, and worn keyways can show no wobble. |
| A timing light will reveal it | Not reliably. The angle sensor moves with the late cams. The only source opened for this is a poor copy. |
| Mazda raised the bolt torque by bulletin | Unproven forum rumour. The 1990 manual says 108-118 N·m. |
| Ticking lifters are ruining the engine | Mostly a nuisance. The manual allows up to 10 minutes. |
| Oil at the bellhousing means the rear main seal | Check the angle sensor O-ring first. |
| The rear half-moon plug leaks | Not on this car: an owner reports none and the catalogue lists none. |
| California cars have a longer belt interval | Not in the 1990 manual. 60,000 miles applies to all. |

## Materials
Stated by Mazda: aluminium alloy head and pistons, zirconia and platinum oxygen sensor element, paper oil filter element, wax thermostat, rolled crank fillets. The catalogue marks most gaskets NON ASBESTOS, but the **oil pump gasket and oil strainer gasket ASBESTOS**. Original gaskets on an old engine should be handled as possible asbestos.

Single source: cast-iron block, aluminium finned sump, aluminium cam cover, stainless tubular exhaust manifold, solid cams.

Everything else is INFERRED from normal practice, including forged rods, iron flywheel, plastic belt covers and solid-stem exhaust valves. **Forged or cast crank: not found.** The label should not say forged.

## Provenance audit
Each source entry now has `accessed_via` and `access_note`, taken from the logged tool calls. No cited source was read only as a search extract, and none was left unopened, so no rating fell for that reason. Reading the threads to the end led to these corrections:
- Oil pump inner and outer rotor material: SINGLE SOURCE to INFERRED. The vendor's fitment list starts at 1991.
- One belt-break thread is about a 2000 car with the 1.8. The rating was already SINGLE SOURCE and stays there.
- The 1991 cut-out thread ends with both the coil pack and angle sensor replaced, so it does not isolate the cause.

## Gaps
- No 1989-90 Mazda Technical Review article or SAE paper on the engine was opened.
- miata.net, which holds the original crank article and bulletin pages, blocked access. Bulletin 003/90 on the heat insulator bracket was seen only in a search snippet. The catalogue change at VIN 130310 fits it but does not prove it.
- No Mazda bulletin on the crank nose was found.
- Two lifter bulletins were read only as a copy in a newsgroup post.
- No measured failure rates were found for any part.
- Several owner reports are from 1991-92, JDM or 1.8 cars; each is marked in the JSON.
