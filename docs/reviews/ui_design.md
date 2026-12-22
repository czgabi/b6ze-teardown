# UI design spec: light and dark, layout, hierarchy, highlighting, motion

For the developer who builds it. Written from the built `index.html` of 22 December 2026, GTX 1070 Ti, 27 pictures of the live page
(`.shots/d_*.png`). The dark stage and the new outline were tried on a patched copy, not in the source: see
`.shots/d_sheet_dk4.jpg` (final dark values), `d_sheet_dark2.jpg`, `d_sheet_hl.jpg`, `d_sheet_dk3.jpg`.
Contrast figures come from `.shots/d_contrast.mjs` (`node .shots/d_contrast.mjs`; copy it to `tools/` to keep it).

Marks used below: **[tried]** = I have a picture of it working. **[design]** = decided, not yet seen on screen.

---

## 1. The ten worst problems

| # | Where | What is wrong | Fix |
|---|---|---|---|
| 1 | Step card, all steps | **The instruction is buried.** Timing belt: the card is 5,678 px tall in a 734 px window and "What to do" starts at y = 1,653, more than two screens down. Exhaust manifold: y = 1,059. Someone with oily hands sees provenance, not the job. | New order and folded proof, section 6. Goal: "What to do" starts at y ≤ 480 for every step at 1440x900. Make that a test. |
| 2 | Part card | Cylinder head: 5,198 px, of which 2,950 px is one flat list of sizes. A factory height and an eyeballed offset look the same. "None found in the sources" sections take full headings. | Sizes split into "Measured or factory" (open) and "Worked out or invented" (folded, counts and chips on the fold). Empty sections collapse into one closing line. |
| 3 | Parts list | **332 coloured squares.** Green V is on 151 of 166 rows and says nothing; it drowns the 94 purple ones that matter. The key ("First mark: part number. Second: shape.") sits in a footer nobody reads. | Verified becomes quiet (a tick, no fill). Named columns "Number" and "Shape" above the list. Section 6.3. |
| 4 | Toolbar and dock | Eight equal boxes over the picture, up to thirteen controls below. Navy "pressed" is used for mode, direction, Follow, Tools, Ghost the rest and None: six different meanings at one volume. On 1024 px and on a phone the toolbar takes two rows of the picture. | One row over the picture, five preset views in a menu, one row in the dock. Pressed navy only for mode. Toggles get a quieter "on" state. Section 5.2. |
| 5 | Nav, panel, dock | Three navigations compete: seven top tabs, four panel tabs, three modes. "Torques" exists twice (panel tab and page). "Guide" (mode) and "Steps" (tab) are the same thing under two names. On Faults, Measure and Plan a job the dock still offers "Pull apart" and "Show the flow of". | Four top groups, no panel tabs, the list follows the mode, no dock on pages except Cam timing. Section 5.1. |
| 6 | Everything red | Accent red is the selection, play button, step number, active tab, slider fill, bolt being turned, playhead, "Mazda" cut paint and the tag line on notes. On a cut engine the selected block is red on red. The playhead over the Power bar has 1.8:1, over Exhaust 1.4:1. | Red means "here": selected thing, current step, bolt being turned. Sliders and playheads go to ink. Outline gets a casing so it survives on cut faces. Section 7. |
| 7 | 3D highlighting | Hover and selection look the same (red outline plus red wash). The wash makes aluminium look like copper, which is wrong in a tool where material is information. In the guide nothing marks which parts the step is about. In step 22 the "14 mm socket" sign floats over the block with neither tool nor bolt visible near it. | Neutral hover, red selection, no wash on hover, a leader line from sign to bolt, related parts stay solid. Section 7. |
| 8 | Phone | In a step the picture gets 278 px, about 90 px of them under toolbars. The dock is 202 px. Only "Engine", "Bolts and torques" and part of "Measure" are visible in the nav; nothing says that there is more. | Bottom sheet with three stops, one-row dock, menu button for the nav. Section 5.6. |
| 9 | Faults, Plan a job | Before a choice: a 284 px list, a 420 px column with two paragraphs in it, then the engine. A third of the page is empty while the list scrolls out of view. | Until something is chosen the list takes the whole column in two sub-columns. The answer pane appears on choice. Section 5.4. |
| 10 | Type | Six text sizes between 13 and 17 px and eleven weights from 400 to 720 in one card. It reads as noise, not as levels. Michroma numerals: the 2 is drawn like a Z ("22" in the step card), and engine codes with Z and 2 are about to become the most important words on the page. | Six sizes, three weights, Michroma goes. Section 4. |

Also seen, smaller: form borders `#aeb7b1` have 2.1:1 on white (3:1 needed); white on the blue S chip and the orange Power bar 4.2:1
(4.5 needed); intake blue and compression purple are nearly one colour for red-green colour blindness (difference 4 on a scale where 8 is a
comfortable minimum); intake blue and cold coolant are the same hex; "N m" on cards but "N·m" on the tool sign; cut-away and
page-view labels overlap in the oil view at 1024 px (stop 8 "Oil jets" is crossed by the leader of stop 11).

**Keep.** The daylight stage, the lichen-grey walls, Classic Red as the one accent, Archivo, square 3 px corners, sentence-case plain English,
letters plus shapes on the ratings, the bench with laid-out parts, the four-stroke strip, the oil diagram, the cited page links. None of this is generic; do not sand it off.

---

## 2. Direction

**A workshop manual that has the engine in it.** By day it is the present page: white paper, lichen-grey wall, navy print, one Classic Red
mark that says "here". At night it is the same bay with the lights down and a lamp on the engine: green-grey walls, not black, because half of this engine
*is* black (iron block, hoses, belt, pulleys) and would vanish on a black page. In dark mode the stage is therefore **lighter than the panels**; that is the rule that makes it work.

The one bold thing is the **engine code**. It stands top left in wide, heavy type like the code stamped on the block, and it is the switch: B6ZE today, another engine tomorrow.
Everything around it stays quiet: no cards inside cards, no gradients, no decoration that does not carry a fact.

Colour carries meaning in exactly four systems, and they never lend each other colours: *here* (red), *how sure* (ratings), *which stroke*, *which fluid*. All other interface is ink on paper.

---

## 3. Tokens

### 3.1 How the theme works

- `<html data-theme="light|dark">`. Default: `prefers-color-scheme`. Choice "System / Light / Dark" is kept in `localStorage['b6ze-theme']`; `?theme=dark` overrides for links and tests.
- Set the attribute in a small inline script **before** `<style>`, so no white flash. Wrap storage access in try/catch (some browsers refuse it on file://).
- `:root { color-scheme: light }`, `[data-theme=dark] { color-scheme: dark }`: native selects, date fields, checkboxes and scroll bars follow.
- Print is always light: put the light values again in `@media print`.
- **No hex values outside the token block.** Today there are 80 literals in `style.css`, 79 in the view style sheets and 33 in the scripts; in the dark trial the warnings, stage labels, hover tip and tool sign became unreadable because of them. Add a test that greps for `#[0-9a-f]{3,8}` outside the block (allow `material.js`, `finishes.mjs`, `studio.js`).
- Scripts (`RATINGS.c`, `STROKES`, `FLOW_COLOURS`, `toolsign`) read the tokens: one `theme.js` with `read()` (getComputedStyle once per theme change, cached) and an event. SVG uses `fill: var(--…)` classes, never a `fill` attribute.

### 3.2 Values

```css
:root {
  /* surfaces */
  --bar:#FFFFFF; --ground:#EEF0EC; --surface:#FFFFFF; --field:#FFFFFF; --hover:#E1E6E1; --veil:#FFFFFFF2;
  /* text */
  --ink:#14213A; --ink-2:#4B566B; --ink-3:#59636F; --link:#17498A;
  /* lines */
  --line:#CDD3CE; --edge:#78827D;
  /* pressed */
  --solid:#14213A; --on-solid:#FFFFFF; --on:#D5DBE6;
  /* here */
  --accent:#A3202B; --accent-fill:#A3202B; --accent-fill-hover:#8A1A24; --on-accent:#FFFFFF; --select-bg:#F7E7E6; --focus:#1D5FB0;
  /* ratings: fill / letter */
  --ev-verified:#0F5C4D; --on-verified:#FFFFFF; --ev-single:#2C67A8; --on-single:#FFFFFF; --ev-inferred:#D39A1E; --on-inferred:#14213A; --ev-inferred-edge:#8A6207;
  --ev-general:#666D72; --on-general:#FFFFFF; --ev-contested:#B4481E; --on-contested:#FFFFFF; --ev-invented:#8E2A6B; --on-invented:#FFFFFF; --ev-notfound:#E1E6E1; --on-notfound:#14213A;
  /* strokes */
  --power:#C4481F; --exhaust:#73695F; --intake:#2878C2; --compression:#3F2F73; --on-stroke:#FFFFFF; --on-compression:#FFFFFF; --spark:#FFE9A8;
  /* flows */
  --flow-oil:#B26500; --flow-cold:#0F7F90; --flow-warm:#8F7416; --flow-hot:#9E2323; --flow-air:#2878C2; --flow-fuel:#857400; --flow-exhaust:#73695F;
  /* states */
  --warn-bg:#FBEADD; --warn-ink:#8C3510; --warn-mark:#B4481E; --ok:#0F5C4D; --bad:#A3202B; --bad-bg:#F7E7E6;
  /* progress strip */
  --todo:#D5DBD5; --done:#5D6B80;
  /* engine compare */
  --engine-a:#14213A; --engine-b:#4D43A8; --engine-b-bg:#E9E7F6;
  --shadow:0 1px 2px #14213A40, 0 8px 28px #14213A26;
}
[data-theme=dark] {
  --bar:#181D1C; --ground:#1D2322; --surface:#242B29; --field:#151A19; --hover:#303936; --veil:#242B29F2;
  --ink:#E6E9E3; --ink-2:#A9B3AD; --ink-3:#98A39D; --link:#9CC4F2;
  --line:#3A4440; --edge:#7B8882;
  --solid:#E6E9E3; --on-solid:#181D1C; --on:#3D4A53;
  --accent:#FF8078; --accent-fill:#C23A42; --accent-fill-hover:#A82F37; --on-accent:#FFFFFF; --select-bg:#432A2C; --focus:#8FC1FF;
  --ev-verified:#4DB89A; --on-verified:#0C1C17; --ev-single:#7DB3EC; --on-single:#0E1B2C; --ev-inferred:#E8B341; --on-inferred:#1F1703; --ev-inferred-edge:#E8B341;
  --ev-general:#A6AFAD; --on-general:#15191A; --ev-contested:#F08A55; --on-contested:#220F05; --ev-invented:#E084BE; --on-invented:#270A1C; --ev-notfound:#303936; --on-notfound:#E6E9E3;
  --power:#EF7446; --exhaust:#9C8F82; --intake:#4F94DE; --compression:#D3C6FF; --on-stroke:#12181A; --on-compression:#12181A; --spark:#FFF3C4;
  --flow-oil:#EE9A2E; --flow-cold:#4FC3D3; --flow-warm:#EBC465; --flow-hot:#EE6E60; --flow-air:#4F94DE; --flow-fuel:#D8C23A; --flow-exhaust:#9C8F82;
  --warn-bg:#3A2A1E; --warn-ink:#FFB98A; --warn-mark:#F08A55; --ok:#4DB89A; --bad:#FF8078; --bad-bg:#432A2C;
  --todo:#343D39; --done:#93A09A;
  --engine-a:#E6E9E3; --engine-b:#B3A9FF; --engine-b-bg:#2C2B45;
  --shadow:0 1px 2px #0008, 0 10px 30px #0006;
}
```

| Token | Use |
|---|---|
| `--bar` | Top bar and dock |
| `--ground` | Page column and list panel |
| `--surface` | Card, menus, sheets, diagram nodes, table details |
| `--field` | Inputs and selects |
| `--hover` | Row and button under the pointer |
| `--veil` | Controls that lie over the 3D picture |
| `--ink`, `--ink-2`, `--ink-3` | Text; labels and helper text; absent, hidden or disabled-but-readable text |
| `--line` | Rules between rows. Decoration only, never the sole edge of a control |
| `--edge` | Border of every control (3:1) |
| `--solid` / `--on` | Pressed mode or chosen segment / a toggle that is on (with a tick, see 5.2) |
| `--accent` | Lines, marks and text that mean "here" |
| `--accent-fill` | Play button, bolt being turned |
| `--select-bg` | Selected row, always with a 4 px `--accent` bar at the left |
| `--engine-a/b` | Compare only: which engine a value or an outline belongs to |

Old to new: `--soft`→`--ink-2`, `--wall`→`--ground`, `--paper`→`--surface`, `--tint`→`--hover`, `--red`→`--accent` (or `--accent-fill` for fills), `--sel`→`--select-bg`,
`#59636f`→`--ink-3`, `#98a29c #aeb7b1 #8b948e #7d8782`→`--edge`, `#fbeadd #fbe7dc`→`--warn-bg`, `#8c3510`→`--warn-ink`, `#b4481e #b8421c`→`--warn-mark`,
`#17498a #14427a`→`--link`, `#0f5c4d`→`--ok` (or `--ev-verified`), `#fffffff2 #fffffff0`→`--veil`, `#f1f3f0`→`--hover`, `#7a4a12` (owner sources)→`--ink-2`, `#26375a`→drop.

### 3.3 Contrast, computed (light / dark). Zero pairs fail

| Pair | on ground | on surface | on hover | on select-bg | need |
|---|---|---|---|---|---|
| ink | 14.0 / 13.0 | 16.1 / 11.8 | 12.7 / 9.7 | 13.4 / 10.7 | 4.5 |
| ink-2 | 6.4 / 7.4 | 7.4 / 6.7 | 5.8 / 5.5 | 6.2 / 6.1 | 4.5 |
| ink-3 | 5.3 / 6.1 | 6.1 / 5.5 | 4.8 / 4.6 | 5.1 / 5.0 | 4.5 |
| link | 7.8 / 8.8 | 8.9 / 8.0 | 7.0 / 6.6 | 7.4 / 7.2 | 4.5 |
| accent | 6.5 / 6.5 | 7.5 / 5.9 | 5.9 / 4.9 | 6.3 / 5.4 | 4.5 |
| edge | 3.5 / 4.3 | 4.0 / 3.9 | | | 3 |
| focus | 5.5 / 8.5 | 6.3 / 7.7 | | | 3 |
| ev-verified | 6.9 / 6.6 | 7.9 / 5.9 | 6.2 / 4.9 | 6.6 / 5.4 | 3 |
| ev-single | 5.1 / 7.2 | 5.8 / 6.6 | 4.6 / 5.4 | 4.9 / 5.9 | 3 |
| ev-inferred-edge | 4.8 / 8.3 | 5.5 / 7.5 | 4.3 / 6.2 | 4.6 / 6.8 | 3 |
| ev-general | 4.6 / 7.1 | 5.3 / 6.4 | 4.2 / 5.3 | 4.4 / 5.8 | 3 |
| ev-contested | 4.7 / 6.4 | 5.4 / 5.8 | 4.3 / 4.8 | 4.5 / 5.3 | 3 |
| ev-invented | 6.8 / 6.2 | 7.8 / 5.7 | 6.2 / 4.7 | 6.5 / 5.1 | 3 |
| power / exhaust | 4.3 / 5.5, 4.7 / 5.1 | 4.9 / 5.0, 5.4 / 4.6 | | | 3 |
| intake / compression | 4.0 / 5.0, 9.8 / 10.1 | 4.6 / 4.6, 11.3 / 9.2 | | | 3 |
| flow oil, cold, warm | 3.9, 4.1, 3.9 / 7.1, 7.7, 9.6 | 4.4, 4.7, 4.5 / 6.4, 6.9, 8.7 | | | 3 |
| flow hot, air, fuel, exhaust | 6.7, 4.0, 4.1, 4.7 / 5.3, 5.0, 8.9, 5.1 | 7.7, 4.6, 4.7, 5.4 / 4.8, 4.6, 8.1, 4.6 | | | 3 |
| ok / bad | 6.9 / 6.6, 6.5 / 6.5 | 7.9 / 5.9, 7.5 / 5.9 | | | 4.5 |
| engine-b | 6.8 / 7.6 | 7.8 / 6.9 | | | 4.5 |

On fills: letter on its rating: verified 7.9 / 7.2, single 5.8 / 7.9, inferred 6.4 / 9.3, general 5.3 / 7.9, contested 5.4 / 7.4, invented 7.8 / 7.2, not found 12.7 / 9.7.
Text on strokes: power 4.9 / 6.2, exhaust 5.4 / 5.7, intake 4.6 / 5.7, compression 11.3 / 11.3. On-solid 16.1 / 13.9. On-accent on accent-fill 7.5 / 5.3.
On warn-bg: ink 13.7 / 11.2, ink-2 6.3 / 6.4, warn-ink 6.8 / 8.2, link 7.6 / 7.6, warn-mark 4.6 / 5.5. Progress: done on todo 3.8 / 4.1, torque mark on todo 3.8 / 4.5.

- `--ev-inferred` in light has only 2.4:1 against white, so its chip carries a 1 px `--ev-inferred-edge` border.
- Focus ring: `outline: 2px solid var(--focus); outline-offset: 2px`. The gap is needed: on `--solid` in dark the ring alone would have 1.5:1.
- Colour blindness (simulated, smallest difference in a set; 8 and up is comfortable): strokes were 4.2, now 8.1 light and 7.7 dark, and they stay labelled. Coolant cold/warm/hot 10.6 and up, with ochre in the middle; a mauve middle gave 1.9. Inferred against invented 18.7 and up. All seven ratings together do **not** separate by colour alone: the letter and the shape must stay.

### 3.4 The 3D stage

Numbers for `studio.js`, `material.js`, `post.js`. Light is today's look, unchanged. Dark is **[tried]**, picture `d_sheet_dk4.jpg`.

| Setting | Where | Light | Dark |
|---|---|---|---|
| wall, lit side (`uWallA`, linear) | makeRoom | .62 .665 .625 | .088 .102 .096 |
| wall, far side (`uWallB`, linear) | makeRoom | .275 .315 .295 | .026 .033 .030 |
| floor colour | makeRoom | #D0D1C9 | #3F4643 |
| room brightness in the reflections (`'#c9cec9', k`) | makeEnvironment | .62 | .42 |
| `scene.environmentIntensity` | main.js | .95 | .82 |
| key light | makeKey | #FFF3E2, 2.5 | #FFF3E2, 2.3 |
| second light | makeKey `fill` | #DFE9F5, .35 at (.6, .5, 1) | #CFE0F2, .7 at (1, .7, -1): a rim from behind. Drop to .25 while X-ray or ghosting is on |
| ghost colour `uGhostCol` | material | #31465C | #9FB6C6 |
| ghost opacity | ghost shader | `.10 + .46 * e` | `.035 + .50 * e` |
| exposure | post | 1 | 1 |
| `#stage` background before the first frame | CSS | #B4BCB6 | #3C4541 |

There is no fog; the floor fades into the wall colour by itself. Keep that.

What it gives on screen (sampled): dark wall #3C4541, floor #616865, iron #1D1D1C, aluminium #959592. Aluminium on wall 3.3:1, iron on floor 3.0:1, iron on wall 1.7:1:
that last one is why the rim light exists. Hoses and leads read by their bright upper edge, not by their fill. **Do not make the dark wall darker than this.** A darker trial (.066 .078 .073) brought iron on wall down to about 1.4:1 and the plug leads began to sink into the wall.

- Why ghosts change: with the light-mode opacity a pale ghost lays a haze over the solid parts behind it (`d_dk1_xray.png` against `d_sheet_dk4.jpg`). Less body, more rim. Make both numbers uniforms.
- The rim light casts no shadow and leaks: at 1.3 it put white specks on the crank caps in X-ray; at .7 a few remain. Hence .25 there **[design, not seen]**.
- Switch: change uniforms, lights and floor in one frame, rebuild the environment map once per theme and keep both. No blending. Time of the rebuild: not measured.
- Confidence colours in 3D take `--ev-*` of the current theme, so that part and legend match. INVENTED gets soft diagonal stripes (`base *= .82` in the same 9 px pattern) so that it can be told from INFERRED without colour; NOT FOUND keeps the hard stripes.
- Cut paint stays red in both modes. It is how real cutaways are painted.
- Labels over the stage (`.lb`, `#tip`, `.toolsign`) use `--surface`, `--ink`, `--edge`. The tip is `--solid` / `--on-solid`.

---

## 4. Type

**Keep Archivo. Drop Michroma.** Archivo is a sober grotesque like the ones manuals were set in, and it has a width axis (62 to 125 %), so one file does the text, the narrow tables and the wide engine code. Michroma is used for one word and the step numbers, its Z and 2 look alike, and at its single thin weight it cannot carry a switch. It saves 18 KB.

- Package: `@fontsource-variable/archivo`, file `archivo-latin-standard-normal.woff2` (90 KB, weight and width), embedded as now. Remove `@fontsource/michroma`.
- Checked in the browser: × ° ± µ Ø · ½ – ″ ′ ↑ ↓ − ✓ render; **→ ≤ ≥ ≠ come from a fallback font**. Write "up to", "at least", "replaced by", or use the icon set. There is no slashed zero, so show part numbers in groups as Mazda prints them and keep the Copy button.
- `font-variant-numeric: tabular-nums` stays on the body.

| Role | Size / line | Weight | Width | Use |
|---|---|---|---|---|
| code | 26 / 28 (phone 20 / 24) | 720 | 125 % | Engine code top left; heads of the compare columns |
| numeral | 34 / 34 | 720 | 125 % | Step number |
| title | 22 / 27 | 660 | 112 % | Part or step name, page title |
| section | 18 / 24 | 660 | 108 % | Page sections. In a card: 15 / 21 at 660 |
| instruction | 17 / 25 | 420 | 100 % | "What to do" only: read from an arm's length |
| body | 15 / 22 | 420 | 100 % | Everything else |
| control, table | 14 / 20 | 540 controls, 420 cells | 100 %; 88 % when a table has six or more columns | |
| fine | 13 / 18 | 420 | 100 % | Helper text, sources. Nothing below 13, except chip letters at 12 |

Three weights: 420 text, 540 controls and labels, 660 emphasis (720 only at 125 % width). Torque value and part number: 18 / 24 at 660.
Lines at most 68 characters. Phone: inputs 16 px, otherwise iOS zooms in. No capitals for labels, no letterspacing, no dots between facts: use a comma or a new line.

---

## 5. Layout

### 5.1 Navigation and names

Four groups. The Engine group has no second row. In the others the pages of the group are tabs at the **top of the page column**, not across the window, so the engine never jumps.

| Top bar | Pages | Now |
|---|---|---|
| **Engine** | (the 3D engine) | Engine |
| **Workshop** | Plan a job, Find a fault, Bolts and torques, Measure | Plan a job, Faults, Bolts and torques, Measure |
| **How it works** | Cam timing, Oil, coolant and air | Cam timing, Oil and coolant |
| **Versions and tuning** | Compare engines, What fits, Tuning | new |

A group opens the page used last in it, at first the first one. Right end of the bar: search, theme, About (sources and ratings, today's fourth panel tab). Ids and `?page=` stay as they are; new ids `compare`, `fits`, `tuning`.

Renames:

| Now | New | Why |
|---|---|---|
| Guide + "Take apart / Put together" | Modes **Take apart**, **Put together**, **Run**, **Explore** | One choice instead of two. State stays `mode` + `dir`. |
| Confidence | **How sure** | Says what it shows |
| Pull apart (slider) | **Spread the parts** | "Take apart" now names the mode |
| Show what is off / Back to the engine | **Show removed parts** / Back to the engine | |
| Follow | **Camera follows** | |
| Tools | **Show tools** | |
| Ghost the rest | **Fade other parts** | |
| Isolate / Frame it | **Show only this** / **Zoom to it** | |
| Watch out | **Watch out** (keep) | |
| Applies to: 1.6 | Drop when it is the engine on show; print only the exceptions: "Only for 1.8" | |
| Oil and coolant | **Oil, coolant and air** | It holds four circuits |

The panel tabs go away. The list follows the mode: steps in Take apart and Put together, parts in Explore and Run. Torques live on their page; a torque in a card links there.

### 5.2 Engine page, wide (1201 px and up)

```
+------------------------------------------------------------------------------------------+
| B6ZE v        Engine   Workshop v   How it works v   Versions and tuning v    [find] (o) ? | 48
| 1.6, 1990                                                                                  |
+----------------+-------------------------------------------------------+-----------------+
| [Find a part ] | [Whole engine][Views v]   [Cutaway][X-ray][How sure]  |  22  Timing belt |
|     Number Shape|                                                       |      of 45      |
| v Block, crank |                                                       |  2 things to    |
|  Cylinder block|                                                       |  watch out for  |
|  B64J-10-300 / I|                    ENGINE                            |                 |
|  Main b. caps  |                                                       |  What to do     |
|  none found ? X|                                                       |  ...            |
|                |                          +-14 mm socket-+             |                 |
|                |                          | Slacken 3/20 |---o         |  Torques        |
+----------------+-------------------------------------------------------+-----------------+
| [Take apart|Put together|Run|Explore]  |< (>) >|  Timing belt, 22 of 45      [Speed v][...]| 52
| ||||||||||||||||||||||||||||||||||||||||-------------------------------------------------- | 28
+------------------------------------------------------------------------------------------+
   300                                                                          372 (400 from 1700)
```

- **Over the picture, one row.** "Whole engine" is always there as the way back. The other four views sit in "Views" with keys 1 to 5. The three display toggles stay visible: they are why people come. When on: `--on` background, ink text and a tick before the word; not navy. Their options open directly below, only one set at a time.
- **Dock, one row** plus the strip. Behind "...": Camera follows, Show tools, Show removed parts. Dock height 104 → 88 px.
- Steps strip: done `--done`, to come `--todo`, torque mark at the foot `--warn-mark`, position as a 3 px ink line with 1 px `--bar` on both sides, step title on hover.
- Run strip: the same ink line. Text on the bars `--on-stroke`.
- Explore dock: "Spread the parts" slider, then "Flow" with None, Oil, Coolant, Air and fuel, Exhaust.
- Card and list never both cover the engine: free width between them at least 480 px, otherwise the list folds.
- From 1700 px: panel 340, card 400, step card shows "What to do" and "Torques" without scrolling. No other change; the extra room belongs to the engine.

### 5.3 The engine switch

Top left, always there. Code at 26 px, below it size and years at 13 px, a small arrow. Opens a menu 420 px wide:

```
| B6ZE    1.6          the engine shown in full        *now   |
| BP-..   1.8          31 parts of its own, rest as 1.6       |
| BP-..   1.8 VVT      ...                                    |
|-------------------------------------------------------------|
| Compare two engines                                         |
```
Codes, years and counts come from the data; the ones above are placeholders. When another engine is on:

- Bar, page title and `<title>` carry the new code. Selection, camera and step stay if the part exists there.
- Part list gains a filter "Only what differs (n)". A part with no shape of its own shows the line **"Shown with the 1.6 shape"** in the card and gets the I or X chip like any other guess. It must never look like a modelled part.
- A torque, size or step with no source for that engine says "Not found for this engine. The 1.6 has 76 to 81 N m." It never shows the 1.6 figure alone.

### 5.4 Page beside the engine (Workshop, How it works)

```
wide, nothing chosen                            wide, chosen
+-------------------------------+-----------+   +----------+---------------------+-----------+
| Plan a job  Find a fault  Bolts  Measure  |   | tabs                           |           |
| What is wrong?                |           |   | list     | Low oil pressure    |           |
| [Search symptoms            ] |  ENGINE   |   | (260)    | answer              |  ENGINE   |
| Oil              Noise        |           |   |          |                     |           |
| . Low pressure   . Ticking    |           |   |          |                     |           |
| . Oil at back    . Knock      |           |   |          |                     |           |
+-------------------------------+-----------+   +----------+---------------------+-----------+
```

- Column : engine = 50 : 50 as now, but the border can be dragged (min 420, max 70 %), remembered per page.
- No dock, except on Cam timing (run controls and strip). The stage keeps only "Whole engine" and the display toggles. That gives every page 55 to 80 px more height.
- Page head: tabs 40 px, title and one sentence, then the content. Inner tabs (All fasteners, Bolt patterns, Sockets) become a segmented control so that there are never two rows of underlined tabs.
- Bolts: legend and the paragraph on threads fold behind "How to read this table". Columns kgf m and ft lb: only the unit chosen in one global setting (N m always first). At 720 px this frees 150 px for names that now break into four lines.
- Measure: the 13 section buttons become a sticky "Jump to" select below 900 px and a two-line wrap above.

### 5.5 The three new pages

**Compare engines** (engine beside, one live stage, not two)

```
| [B6ZE 1.6 v]  against  [BP-.. 1.8 v]        [x] Only differences |        [ B6ZE | BP-.. ]   (hold X to flip)
|                          B6ZE        BP-..                       |
| Bore                     78.0        83.0 mm   V                 |            ENGINE
| Lifters                  hydraulic   ...       S                 |   changed parts outlined in --engine-b
| v Parts that differ (31)                                         |   same parts faded
|   Pistons     own number, own shape                              |
```
- Two value columns, second one in `--engine-b`; equal values once, across both columns, in `--ink-2`. A differing value is bold: never colour alone. One rating chip per cell.
- One stage, one camera, flip between the two in 200 ms. Two stages mean drawing two engines per frame, and a change is easier to spot by flipping than by looking left and right.
- Row click selects the part in both. Figures above are examples; print only what the data holds.

**What fits** (wide table, engine folds to 34 % or away)

```
| Part                 B6ZE     BP-..     BP-..     What it takes            |
| Flywheel              /        ~         x        ... , 3 parts         S  |
```
- Cell = symbol **and** word: tick "Fits", ~ "With changes", cross "Does not fit", ? "Not found". Colours `--ok`, `--ink`, `--ink-2`, hatch. No red: "does not fit" is a fact, not an alarm.
- First column sticks. Row opens to: what must change, which parts, sources with both sides if contested. Filter by area and by "Fits my engine".

**Tuning** (list and answer like Find a fault, engine beside)

- Groups by aim: More power, Better response, Reliability, Boost, Sound and weight. Each entry: what it is, parts touched (lit in the engine), what it needs first, what it costs in side effects, sources.
- **Gains are always a range with a speaker**: "Seller says 8 to 10 hp", "One dyno run, 6 hp". Seller claims get the chip S and the words "Seller says"; never V.
- A line "Needs this first" links the entries, so the order of work is visible. No prices unless dated.
- Legal and safety notes (emissions, boost without fuel) use the warning style, one line, not a banner.

### 5.6 Width classes

| Class | Width | Layout |
|---|---|---|
| phone | up to 820 | Bar 48: code, page name with arrow (opens a full-height menu with all groups open), search. Stage full height below. Everything else in a bottom sheet. |
| mid | 821 to 1200 | As now: list and card share one 320 px column. Top groups and one-row toolbar fit at 1024. Pages 50 : 50, engine at least 380. |
| wide | 1201 to 1699 | 5.2 |
| extra | 1700 and up | 5.2 with wider panel and card |

```
phone, step                      sheet stops: 96 px (title only), 46 %, 92 %
+--------------------------+
| B6ZE v   Engine v     [o]| 48   Sheet at 46 %: stage = 844-48-56-388 = 352 px, all of it free.
|  [Whole] [...]           |      Toolbar: two buttons; "..." holds views and toggles.
|         ENGINE           |      Drag handle 44 px high; tap on it goes to the next stop.
|     +-14 mm socket-+     |
|==========================|
| 22  Timing belt      46 %|
| What to do ...           |
|==========================|
| |<   ( > )   >|  22/45 ..| 56   One row. Strip = 4 px line on its upper edge, drag to move.
+--------------------------+
```
Mode choice on the phone lives in the page-name menu ("Engine: Take apart, Put together, Run, Explore"). Touch targets 44 px; text links in proof lines at least 24 px high (they are 14 px today).
Landscape phone (height under 480): sheet becomes a 320 px right column.

---

## 6. Hierarchy of the cards

### 6.1 Step card

| Order | Block | Look |
|---|---|---|
| 1 | Number and name | numeral 34 `--accent`, title 22. "of 45" in fine text beside the number. Sticky when scrolling, then 40 px high. |
| 2 | Watch out | At most three, factory ones first, **full text, never cut**, proof folded. One block with `--warn-bg`, one heading, the warnings as a list. Further ones follow directly after "What to do" as "More to watch out for (n)", open. |
| 3 | **What to do** | instruction 17 / 25, numbered when there is more than one sentence of work. The largest text block in the card. |
| 4 | Torques | One line per fastener: name, value 18 bold, socket. Other units and thread behind the row. |
| 5 | Order of bolts | Plan and "Play the order". |
| 6 | You need | Tools and parts to renew, together. |
| 7 | Timing marks, Measure | Open if present. In step 22 the marks go after "What to do" and get their own buttons. |
| 8 | Tips and checks | One line each, opens. |
| 9 | Parts in this step, Videos, Not in the sources | Folded, with a count. |

A claim is: the sentence, then **one** proof line: `[I] Inferred   Workshop manual B-59   more`. Under "more": the leaf, what was checked, the correction, further sources. "Not re-checked" stays on the proof line. In the pictures the provenance under a warning is often longer than the warning itself.

### 6.2 Part card

1. Name 22, close. Below it: Mazda's name in fine text.
2. Part number 18 bold with Copy; its rating only if it is not Verified.
3. **Shape line, always**: chip and word plus one sentence. INVENTED: "Invented. Do not measure from the model." INFERRED: "Inferred from photos and drawings." The reasoning folds.
4. Buttons: Zoom to it, Show only this, Hide. Then the link "Comes off in step 32".
5. What it does.
6. Torques and bolts, together, by fastener.
7. Known failures. Open when there is one, otherwise a list of titles.
8. Quantity, material, finish, fits. "Fits" shortened to the exception, the rest behind it.
9. Sizes: "Factory or measured (6)" open; "Worked out or invented (16)" folded, its heading carrying the chips I and X with their counts. Inside, every value keeps its chip, and an invented value is set in `--ink-2` with a dotted underline.
10. Shape description, other numbers, sources: folded.
11. One line for what is missing: "Not found: failures, finish."
12. With another engine chosen: right below the number, "Same as the 1.6", "Differs from the 1.6: …" or "Shown with the 1.6 shape".

### 6.3 Ratings: loud only where it matters

| Level | Ratings | In a card | In a list or table |
|---|---|---|---|
| quiet | VERIFIED | outlined tick in `--ev-verified`, word on the first use in a block | tick 14 px, no fill |
| plain | SINGLE SOURCE, GENERAL KNOWLEDGE | outlined chip: 1.5 px border, letter and word in ink | outlined letter |
| **loud** | INFERRED, CONTESTED, INVENTED | **filled chip with the word, never folded, never on hover only** | **filled letter chip with its shape** |
| gap | NOT FOUND | the words "Not found" | hatched "?" |

- Letters and shapes stay: S round, X with two cut corners, the others square. Size 18 px, letter 12 px at 720.
- When a block with INFERRED, INVENTED or CONTESTED claims is folded, the fold's heading shows those chips with counts. Test: with everything folded, each loud claim of the card is still counted in a visible heading.
- Lists have headed columns ("Number", "Shape"); hovering or focusing a letter shows the word and the meaning. The key moves to the "How sure" panel and to About.
- "Factory" in `--ok` bold and "Owners", "Seller says", "Other source" in `--ink-2` bold: origin, not rating. Keep both.

---

## 7. Highlighting

### 7.1 In the 3D picture

| State | Fill | Outline | Rest of the engine |
|---|---|---|---|
| Hovered | own metal, no tint | 2.2 px neutral (light `#14213A`, dark `#E6E9E3`) with casing | unchanged |
| **Selected** | own metal; a tint of 0.20 scaled by the part's own brightness (dark: 0.30), so iron stays iron | 2.2 px `--accent` (light `#A3202B`, dark `#FF8078`) with casing 1.4 px (light white, dark `#0D110F`), 80 % | fades to ghost if "Fade other parts" is on |
| Related (its own bolts, gasket, the parts it bolts to) | own metal, solid | none | the point of it: they stay solid while the rest fades |
| Part of the current step, not yet moved | own metal | neutral outline for 1.2 s when the step opens, then none | other parts unchanged |
| Ghosted | 3.4 values | none | |
| Hidden | not drawn; row struck through in the list | | |
| Differs (compare) | own metal | `--engine-b` with casing | ghost |

**Why a casing:** no single colour works on both black iron and bright aluminium. The red has 1.9:1 on iron and 2.9:1 on aluminium; the dark-mode coral has 1.2:1 on aluminium. With the casing the edge of the line itself has 7.5:1 (light) and 7.8:1 (dark) everywhere, also on red cut faces. **[tried]**, `d_sheet_dk3.jpg` rows 1 and 3.

Shader, as tried. The mask must carry the mark (hover .6, selected 1) instead of 1:

```glsl
// material.js mask:  gl_FragColor = vec4(vF.x);
// material.js solid: base = mix(base, uSel * clamp(dot(base, vec3(.3,.6,.1)) * 1.6 + .02, 0., 1.), uTint * step(.9, vFlag.x));
// post.js, inside if (uMask > 0.), after the loop that finds x at 2.2 px; m = own mask value:
float y = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * .3927; y = max(y, texture2D(tM, v + vec2(cos(a), sin(a)) * uR * 3.6).r); }
float s = step(.9, x); m = step(.1, m); float line = step(.1, x) * (1. - m);
col = mix(col, uCase, step(.1, y) * (1. - step(.1, x)) * (1. - m) * .8 * uMask);
col = mix(col, s > .5 ? uSel : uHover, line * uMask);
```
Offsets are in device pixels: multiply 2.2 and 3.6 by `devicePixelRatio`. Extra cost is 16 texture reads per pixel while something is marked; not measured, so check it with `tools/perf.mjs`. If it matters, run the pass only inside the mask's screen box.

### 7.2 Fasteners in a step

| State | Mark on the bolt |
|---|---|
| Now | filled `--accent-fill`, white number, 26 px, plus the tool sign |
| Next | `--surface` fill, 2.5 px `--accent` ring, 24 px |
| Later | `--surface` fill, 1.5 px `--edge` ring, 20 px |
| Done | 14 px dot in `--done`, no number: today the finished numbers hide the bolts still to do |

The tool sign always points: a 1.5 px `--ink` leader ends in a ring on the bolt head. If the head is hidden, the ring is dashed and the sign adds "behind". Large line = what to use or the torque, small line = what to do and progress: "14 mm socket" / "Slacken, 3 of 20". The same states colour the bolt plan in the card and on the Bolts page.

### 7.3 In lists and controls

- Hover `--hover`. Selected `--select-bg` plus 4 px `--accent` bar. Both ways: a hovered row marks the 3D part, a hovered 3D part marks the row (scroll the list only on selection, never on hover).
- Keyboard focus is the blue ring, never the accent, and not the same thing as selection.
- Sliders: `accent-color: var(--ink)`. Disabled: text `--ink-3`, border `--line`, no opacity.

---

## 8. Motion

Everything that moves explains something. Durations in ms; ease-out = `cubic-bezier(.2,.7,.2,1)`, in-out = `cubic-bezier(.45,0,.25,1)`.

| What | Time | Easing | Reduced motion |
|---|---|---|---|
| Hover and pressed colours | 90 | linear | 0 |
| Fold open or closed | 160 (height and opacity) | ease-out | 0 |
| Card for another part or step | 120 opacity only, no slide | ease-out | 0 |
| Phone sheet to the next stop | 260, follows the finger while dragged | ease-out | 0 |
| Menu | 120, opacity and 4 px down | ease-out | 0 |
| Outline appears | 100 | linear | 0 |
| Parts fade to ghost or back | 220 (380 today, which feels slow when clicking through parts) | linear | 0 |
| Camera to a part | 700 (1300 today); 1000 when it turns more than 90 degrees; 0 when the part is already framed | in-out | cut |
| Camera to the next step | 900, and the first bolt waits for it | in-out | cut |
| Cutaway and X-ray on | 300: the cut plane travels in from outside, housings fade | in-out | cut |
| Flip between two engines | 200 cross-fade | linear | cut |
| Theme | page colours 120, stage in one frame | linear | 0 |
| Tool from bolt to bolt, bolts, parts | the guide's own timing: leave it | | still plays when Play is pressed; it is the content |
| Flow dashes, turning engine | endless | linear | standing still with arrows; runs only on Play |

- One opening moment, once per visit: the engine appears as ghost and turns solid from the block outwards, 900 ms, while the page is already usable. Skipped with reduced motion, with any `?part`, `?step` or `?page` in the address, and when the first picture took longer than 2 s.
- A new input always interrupts a running camera move. Nothing blocks input.
- Nothing else moves by itself: no pulsing next bolt, no lifting buttons, no numbers counting up.
- Page animations change only `transform` and `opacity`, except the folds.

---

## 9. Build order and proof

1. Tokens, theme switch, removal of literals. *Proof:* no hex outside the block; every page photographed in both modes; contrast script in the tests.
2. Dark stage and new outline (3.4, 7.1). *Proof:* whole engine, X-ray, cutaway, selected block and selected head in both modes; `perf.mjs` before and after.
3. Cards (6). *Proof:* for all 45 steps, both ways, "What to do" at y ≤ 480 at 1440x900; no loud claim without a visible chip.
4. Nav, names, dock, toolbar (5.1, 5.2). *Proof:* old links with `?mode`, `?page`, `?tab` still land; toolbar one row at 1024. Tests that find buttons by their text need the new names.
5. Lists and Workshop pages (5.4), phone sheet (5.6). *Proof:* 390x844 with a step open leaves at least 340 px of free picture.
6. Compare, What fits, Tuning when their data exists.

Open points: the engine names, years and part counts are not in the project yet; how long the environment map takes to rebuild; the cost of the wider outline; how the dark stage looks on a dim laptop screen and with the low quality levels; everything marked [design].
