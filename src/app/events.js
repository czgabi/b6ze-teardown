// The moments of one cycle that matter, for one cylinder: where the valves open and close, the spark, top and bottom. From the factory's timing, nothing measured on the model.
import { mod, FIRE_AT } from '../kin.mjs';
export function eventsOf(facts, c) {
  const v = id => +facts.spec(id).value, r = id => facts.spec(id).confidence, io = v('intake_valve_opens'), ic = v('intake_valve_closes'), eo = v('exhaust_valve_opens'), ec = v('exhaust_valve_closes'), sp = v('ignition_timing');
  return [
    { a: 0, name: 'Top', text: 'the burning gas starts to push the piston down' },
    { a: 180 - eo, name: 'Exhaust valves open', text: `${eo}° before the bottom`, rating: r('exhaust_valve_opens') },
    { a: 180, name: 'Bottom', text: 'the piston turns back and pushes the burnt gas out' },
    { a: 360 - io, name: 'Intake valves open', text: `${io}° before the top, while the exhaust valves are still open`, rating: r('intake_valve_opens') },
    { a: 360, name: 'Top', text: 'all four valves are a little open' },
    { a: 360 + ec, name: 'Exhaust valves close', text: `${ec}° after the top`, rating: r('exhaust_valve_closes') },
    { a: 540, name: 'Bottom', text: 'the cylinder is full, the intake valves are still open' },
    { a: 540 + ic, name: 'Intake valves close', text: `${ic}° after the bottom. Now the piston squeezes the mixture`, rating: r('intake_valve_closes') },
    { a: 720 - sp, name: 'Spark', text: `${sp}° before the top. That is the setting at idle`, rating: r('ignition_timing') },
  ].map(e => ({ ...e, th: mod(e.a + FIRE_AT[c], 720) }));
}
// the next one in the direction asked for, from where the crank stands now; the one it stands on does not count
export const nextEvent = (list, th, d) => list.map(e => ({ e, by: d > 0 ? mod(e.th - th - .05, 720) : mod(th - e.th - .05, 720) })).sort((x, y) => x.by - y.by)[0].e;
export const eventAt = (list, th) => list.find(e => Math.abs(mod(e.th - th + 360, 720) - 360) < .06) || null;
