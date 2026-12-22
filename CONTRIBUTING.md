# Working on this

## Facts
1. Open the source yourself and check that it shows this part for this engine. Copy no factory drawing and no text.
2. Rate it: **VERIFIED** is a factory document or two independent sources. **SINGLE SOURCE**. **INFERRED** is estimated from photos or neighbouring parts, with the reasoning. **INVENTED** is plausible filler. The full rules are in `docs/EVIDENCE_RULES.md`.
3. Never make up a part number or an address. Write "not found".
4. Name the engine and the year. SNC and LNC parts are different parts.
5. Put it in `research/`, then `npm run parts` or `npm run more`. Commit the result too: a check compares them.
6. Sites that forbid automatic reading in their robots.txt are not read by scripts.

## Shapes
- One file per group in `src/model/groups/`. Read `docs/MODEL.md` first: axes, shared positions, tolerances.
- Compare with a photo, twice. Say which one in the part's sources.
- `npm run geometry <group>`, then `npm run overlap`, then `node tools/check-teardown.mjs <step>`.
- When a shape is settled, bring what was measured on it up to date, in this order: `node tools/step-needs.mjs` (what blocks what), `node tools/job-views.mjs` (cameras of the jobs), `npm run page`, `node tools/enclosed.mjs` (parts nobody can see), `npm run page`, `npm run bake` (light and first picture), `npm run page`. Then the tests.
- `node tools/job-paths.mjs <job>` shows whether the parts of a single job get out past everything that stays on.
- No two copies of the same bolt: standard sizes come from `src/model/fasteners.mjs`.

## The page
- One setting has one home. Other places may show it or link to it, never keep a copy of their own.
- Moving pictures stay sharp. Cut effects before pixels.
- Look at it in light and dark, with the keyboard, and with reduced motion.
- Text is for somebody in a garage: short, concrete, no jargon.

## Before a pull request
`npm run test:data` always; `npm run test:solids` and `npm run overlap` for shapes; `npm run smoke` for the page. GitHub runs these too. The long ones (two full turns of the crank, every step, all browser tests) run only when somebody starts them: Actions, Full check, Run workflow.

## A release
`git tag v2.0 && git push --tags` builds the page and attaches it.
