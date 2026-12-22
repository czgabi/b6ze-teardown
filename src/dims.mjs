// Reads the engine's dimensions out of parts.json. The model has no other source for these numbers.
export const num = v => {
  if (typeof v === 'number') return v;
  const m = String(v).match(/-?\d+(?:\.\d+)?/g);
  if (!m) throw new Error('not a number: ' + v);
  const a = m.map(Number); // "77.954-77.974" is a factory tolerance band: use its middle
  return a.length > 1 ? (a[0] + Math.abs(a[1])) / 2 : a[0];
};
export function readDims(P) {
  const part = id => { const p = P.parts.find(x => x.id === id); if (!p) throw new Error('no part ' + id); return p; };
  const raw = (id, k) => { const d = part(id).geometry.dimensions[k]; if (!d) throw new Error(`no dimension ${id}.${k}`); return d.value; };
  const d = (id, k) => num(raw(id, k));
  const spec = id => { const s = P.specs.find(x => x.id === id); if (!s) throw new Error('no spec ' + id); return num(s.value); };
  const D = {
    bore: d('cylinder_block', 'bore'), throw: d('crankshaft', 'throw'), rod: d('connecting_rods', 'centre_distance'),
    ch: d('pistons', 'compression_height'), deck: d('cylinder_block', 'deck_height_above_crank'), pitch: d('cylinder_block', 'bore_spacing'),
    rail: -d('cylinder_block', 'pan_rail_below_crank'), gasket: d('head_gasket', 'thickness'),
    main: d('crankshaft', 'main_journal'), pin: d('crankshaft', 'crankpin'),
    camY: d('cylinder_head', 'cam_centre_above_crank'), camZ: d('cylinder_head', 'cam_spacing') / 2, headH: d('cylinder_head', 'height'),
    flangeY: d('cylinder_head', 'cover_flange_above_crank'), tilt: d('intake_valves', 'tilt') * Math.PI / 180,
    lobeH: d('intake_camshaft', 'lobe_height'), baseD: spec('cam_base_circle_diameter'), camJ: d('intake_camshaft', 'journal'),
    valveIn: d('intake_valves', 'head_diameter'), valveEx: d('exhaust_valves', 'head_diameter'), lenIn: d('intake_valves', 'length'), lenEx: d('exhaust_valves', 'length'),
    stemIn: d('intake_valves', 'stem_diameter'), stemEx: d('exhaust_valves', 'stem_diameter'), valveX: d('intake_valves', 'pair_spacing_x') / 2,
    lifterD: d('hydraulic_lifters', 'diameter'), lifterH: d('hydraulic_lifters', 'height'), springH: d('intake_valve_springs', 'installed_height'),
    beltTeeth: d('timing_belt', 'teeth'), beltPitch: d('timing_belt', 'pitch'), beltW: d('timing_belt', 'width'),
    camTeeth: d('intake_cam_pulley', 'teeth'), crankTeeth: d('crank_timing_pulley', 'teeth'),
    tensD: d('tensioner_pulley', 'diameter'), idlerD: d('idler_pulley', 'diameter'),
    pistonD: d('pistons', 'diameter'), pistonH: d('pistons', 'overall_height'), pinD: d('piston_pins', 'diameter'), pinL: d('piston_pins', 'length'),
    d, raw, spec, part,
  };
  D.stroke = D.throw * 2;
  D.cylX = [0, 1, 2, 3].map(i => i * D.pitch);
  D.headY = D.deck + D.gasket;
  return D;
}
