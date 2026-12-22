// One coolant temperature (S.coolant) drives the drawing, the lines in the engine and the switch below them. Nothing else keeps a copy.
export const COLD = 60, HOT = 95; // the two ends of the switch, °C
export const range = s => { const m = String(s?.tolerance_or_range ?? '').match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/); return m ? [+m[1], +m[2]] : [+s.value, +s.value]; };
// what the thermostat and the fan do at a coolant temperature. was = whether the fan was already running
export function thermostat(T, spec, was = false) { const [s0, s1] = range(spec('thermostat_sub_opening')), [m0, m1] = range(spec('thermostat_main_opening')), full = +spec('thermostat_full_open').value, on = +spec('fan_switch_on').value, off = +String(spec('fan_switch_on').tolerance_or_range).match(/\d+/)[0], of = (a, b) => T < a ? 'shut' : T <= b ? 'about to open' : 'open';
  return { sub: of(s0, s1), main: T >= full ? 'fully open' : of(m0, m1), level: T < s0 ? 0 : T <= m0 ? 1 : T < full ? 2 : 3, fan: T >= on ? true : T < off ? false : was }; }
