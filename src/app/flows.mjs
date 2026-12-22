// Where the oil, the coolant, the air and fuel, and the exhaust go. The ORDER of the stops is from the factory manual;
// the exact position of drillings and passages is this model's, placed to join up the modelled parts (INVENTED).
// Stops: [name, position, what is said about it, rating of that sentence].
// box(id) returns { lo, hi, c } of a part at rest, or null when it is not modelled yet.
const V = 'VERIFIED', G = 'GENERAL KNOWLEDGE';
export function makeFlows({ D, box, K }) {
  const X = D.cylX, M = [-.5, .5, 1.5, 2.5, 3.5].map(k => k * D.pitch), at = (id, d) => box(id)?.c || d, g = [68, -70], hy = 306, ports = X.map(x => [x, 248.6, -100]), exits = X.map(x => [x, 235.6, D.exhFace ?? 80]);
  const pick = at('oil_pickup_strainer', [200, -110, 0]), pickLow = [pick[0] + 90, -125, 30], thb = at('throttle_body', [-110, 330, -195]), rail = at('fuel_rail', [128, 330, -140]), sensor = at('coolant_temp_sensor', [345, 262, 60]);
  const drill = X.map((x, c) => { const p = K.crankpin(0, c); return [[M[c], 0, 0], [M[c] + 9, p.y * .25, 0], [x - 9, p.y * .8, 0], [x, p.y, 0], [x, p.y + Math.sign(p.y) * 21, 0]]; });
  const oil = { title: 'Oil', source: 'oil_flow', paths: [
    { k: 'oil', r: 6, p: [[pickLow[0], -146, 30], pickLow, [pick[0] + 30, -80, 40], [20, -45, 60], [-50, -30, 40], [-66, -14, 22]] },
    { k: 'oil', r: 6, p: [[-66, 18, -18], [-66, 40, -40], [-40, 52, -62], [60, 56, -74], [112, 60, -92], [115, 74, -150], [115, 62, -168], [115, 60, -120], [115, 62, -84], [115, g[0], g[1]]] },
    { k: 'oil', r: 6, p: [[115, g[0], g[1]], [M[0], g[0], g[1]]] }, { k: 'oil', r: 6, p: [[115, g[0], g[1]], [M[4], g[0], g[1]]] },
    ...M.map(x => ({ k: 'oil', r: 3, p: [[x, g[0], g[1]], [x, 46, -44], [x, 28, -10], [x, 24, 0]] })), ...drill.map(p => ({ k: 'oil', r: 2.4, p, crank: true })),
    ...X.map((x, c) => ({ k: 'oil', r: 2, spray: true, p: [[x + 21, g[0], g[1]], [x + 21, 62, -52], [x + 14, 66, -34], [x + 4, 90, -14], [x, K.pinY(0, c) + 12, 0]] })),
    { k: 'oil', r: 4, p: [[214, g[0], g[1]], [214, 120, -62], [214, 205, -58], [214, 232, -58], [214, 262, -60], [214, hy, -60]] }, { k: 'oil', r: 4, p: [[214, 262, -60], [214, 266, 0], [214, 270, 50], [214, hy, 60]] },
    ...[-1, 1].flatMap(s => [{ k: 'oil', r: 3.4, p: [[214, hy, 60 * s], [-66, hy, 60 * s]] }, { k: 'oil', r: 3.4, p: [[214, hy, 60 * s], [285, hy, 60 * s]] }, ...[-67, ...X].map(x => ({ k: 'oil', r: 2, p: [[x, hy, 60 * s], [x, 320, 68 * s], [x, 330, 76 * s]] }))]),
    { k: 'oil', r: 5, p: [[300, 292, 40], [300, 230, 62], [300, 120, 70], [298, 10, 72], [280, -60, 60], [250, -132, 40]] } ],
    stops: [['Sump', pickLow, 'The oil supply.', G], ['Pickup strainer', pick, 'Screens the oil before the pump.', G], ['Oil pump', [-70, 20, 34], 'Trochoid pump on the crank nose. Relief valve opens at 343 to 441 kPa.', V], ['Oil filter', [115, 62, -165], 'Its bypass opens at 98 kPa.', V], ['Main gallery', [40, g[0], g[1]], 'Feeds the bearings, the jets and the riser.', V], ['Main bearings', [M[2], 27, 0], 'Five.', V], ['Crank drillings', [X[1] - 14, -24, 0], 'Carry oil to the rod bearings.', V], ['Oil jets', [X[3] + 21, 62, -52], 'Four, spraying the pistons.', V], ['Riser to the head', [214, 150, -60], 'Through an oil control plug. Drawn toward the rear half of the block.', V], ['Galleries in the head', [X[2], hy, 60], 'Two. They feed the cam journals and the lifters.', V], ['Drain back', [300, 120, 70], 'To the pan. The manual does not label the exact holes.', V]] };
  const inlet = at('water_inlet_pipe', [-70, 125, 128]), th = at('thermostat_housing', [-130, 282, -20]);
  const coolant = { title: 'Coolant', source: 'coolant_flow', thermostat: true, paths: [
    { k: 'cold', r: 13, open: true, p: [[-420, -40, 250], [-300, 20, 230], [-190, 70, 175], [inlet[0] - 20, inlet[1], inlet[2] + 10]] },
    { k: 'cold', r: 13, p: [[inlet[0] - 20, inlet[1], inlet[2] + 10], [inlet[0], inlet[1], inlet[2]], [-66, 140, 80], [-70, 155, 30], [-72, 155, -4]] },
    ...[-1, 1].flatMap(s => [{ k: 'warm', r: 7, p: [[-72, 155, -4], [-50, 158, 14 * s], [-30, 160, 52 * s], [60, 160, 57 * s], [180, 160, 57 * s], [292, 160, 50 * s]] }, ...X.map(x => ({ k: 'warm', r: 4, p: [[x + 42, 165, 54 * s], [x + 42, 200, 48 * s], [x + 42, 228, 40 * s], [x + 30, 246, 22 * s]] }))]),
    { k: 'hot', r: 8, p: [[128, 248, 6], [20, 250, 4], [-60, 256, 0], [-90, 258, 0], [th[0], th[1] - 6, th[2]]] }, { k: 'hot', r: 8, p: [[128, 248, 6], [230, 250, 14], [300, 250, 34], [322, 250, 38], [sensor[0] + 6, sensor[1] - 12, sensor[2] + 10]] },
    { k: 'hot', r: 13, open: true, p: [[th[0], th[1] - 6, th[2]], [th[0] - 30, th[1] + 8, th[2] - 40], [-260, 300, -120], [-420, 290, -170]] },
    { k: 'hot', r: 9, p: [[sensor[0] + 6, sensor[1] - 12, sensor[2] + 10], [430, 270, 110], [560, 290, 120]] }, { k: 'warm', r: 9, p: [[560, 220, 150], [420, 200, 140], [300, 185, 112], [180, 178, 106], [40, 170, 102], [inlet[0] + 8, 140, 108], [inlet[0], inlet[1], inlet[2]]] },
    { k: 'warm', r: 4, p: [[th[0], th[1] - 14, th[2] + 20], [-118, 220, 70], [-100, 170, 110], [inlet[0], inlet[1] + 8, inlet[2]]] } ],
    stops: [['Radiator, bottom outlet', [-420, -40, 250], 'The lower hose starts here. No flow while the thermostat is shut.', G], ['Water inlet', inlet, 'Exhaust side. The bypass pipe joins here.', V], ['Water pump', [-80, 155, -4], 'Front of the block.', V], ['Block jackets', [128, 160, 58], 'Round the bores.', V], ['Through the head gasket', [X[1] + 42, 208, -46], 'Up into the head.', V], ['Thermostat housing', th, 'Two-stage wax: sub-valve 83.5 to 86.5 °C, main 86.5 to 89.5 °C, fully open at 100 °C.', V], ['Rear outlet, to the heater', [345, 255, 50], 'Rear of the head.', V], ['Bypass pipe', [180, 178, 106], 'Heater return to the water inlet.', V]] };
  const air = { title: 'Air and fuel', source: 'air_exhaust_flow', paths: [
    { k: 'air', r: 26, p: [[-420, 320, -230], [-260, 326, -205], [thb[0], 325, -200], [-60, 325, -200]] }, { k: 'air', r: 22, p: [[-60, 325, -200], [280, 322, -200]] },
    ...X.map((x, i) => ({ k: 'air', r: 12, p: [[x, 322, -205], [x, 350, -240], [x, 310, -262], [x, 268, -215], [x, 252, -150], ports[i], [x, 240, -56], [x, 222, -22], [x, 200, -6]] })),
    { k: 'fuel', r: 3.5, p: [[-46, rail[1], rail[2]], [310, rail[1], rail[2]]] }, ...X.map(x => ({ k: 'fuel', r: 2.4, p: [[x, rail[1], rail[2]], [x, rail[1] - 30, rail[2] + 12], [x, 262, -108], [x, 240, -56]] })) ],
    stops: [['Air cleaner and airflow meter', [-420, 320, -230], 'Off the engine, not modelled.', V], ['Throttle body', thb, 'Lets the air in.', G], ['Plenum and runners', [128, 322, -200], 'A dynamic chamber, then one runner per cylinder.', V], ['Fuel injectors', [X[2], rail[1] - 20, rail[2]], 'Four, fed by the rail.', V], ['Intake ports', [X[0], 246, -80], 'Two valves per cylinder.', V], ['Cylinders', [X[3], 200, 0], 'Filled on the intake stroke.', G]] };
  const ex = at('exhaust_manifold', [130, 180, 170]), ox = at('oxygen_sensor', [262, 140, 175]);
  const exhaust = { title: 'Exhaust', source: 'air_exhaust_flow', paths: [ ...X.map((x, i) => ({ k: 'exhaust', r: 12, p: [[x, 200, 6], [x, 220, 22], [x, 236, 56], exits[i], [x + 6, 232, 128], [x + (262 - x) * .4, 200, 158], [x + (262 - x) * .85, 120, 180], [262, 60, 178]] })), { k: 'exhaust', r: 21, p: [[262, 60, 178], [270, 20, 172], [330, -40, 150], [470, -80, 130]] } ],
    stops: [['Exhaust ports', [X[0], 236, 70], 'Two valves per cylinder.', V], ['Exhaust manifold', [ex[0], 215, 150], 'Joins the four ports.', V], ['Oxygen sensor', ox, 'Screwed into the manifold.', V], ['Front pipe and catalyst', [470, -80, 130], 'Off the engine, not modelled.', V]] };
  return { oil, coolant, air, exhaust };
}
export const FLOW_COLOURS = Object.fromEntries(['oil', 'cold', 'warm', 'hot', 'air', 'fuel', 'exhaust'].map(k => [k, `var(--flow-${k})`]));
