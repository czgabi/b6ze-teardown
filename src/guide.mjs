// Per-step guide, merged into parts.json by tools/build-parts.mjs from research/guide_manual.json and research/guide_owner.json.
// Page and tests read it from parts.json; this helper only joins it with the steps.
import { STEPS } from './teardown.mjs';
export const guideFor = parts => Object.fromEntries(STEPS.map(s => [s.id, parts.guide?.steps?.[s.id] || {}]));
