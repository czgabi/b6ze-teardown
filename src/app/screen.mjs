// The two small layouts, in one place for the scripts. style.css writes the same two queries out: change them together (tests/page-phone.test.mjs compares them).
// phone: everything in one column. short: a phone on its side, with the engine at full height on the right and everything else in a column on the left.
export const PHONE = '(max-width: 820px) and (min-height: 501px), (max-width: 820px) and (orientation: portrait)', SHORT = '(max-width: 1200px) and (max-height: 500px) and (orientation: landscape)';
const is = q => { const m = typeof matchMedia === 'function' ? matchMedia(q) : { matches: false, addEventListener() {} }; return Object.assign(() => m.matches, { on: f => m.addEventListener('change', f) }); };
export const phone = is(PHONE), short = is(SHORT), tight = () => phone() || short();
