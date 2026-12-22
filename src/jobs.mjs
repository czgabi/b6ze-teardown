// Plan a job: which of the guide's steps one job needs, and only those.
// NEEDS is measured on the model by tools/step-needs.mjs. FIXES are the places where the manual or a cited source says otherwise, each with its
// reason. JOBS are the jobs on the page; `manual` is the manual's own list for that job, in its order, with the work outside this model as plain
// text. A list from the manual and the plan worked out here have to agree part for part: tests/view-jobs.test.mjs compares them.
import { STEPS } from './teardown.mjs';

// A node is 'step:part'. 'way': in its path. 'tool': where a socket has to sit. 'with': leaves in the same move. 'carry': leaves on top of it.
// <needs> written by tools/step-needs.mjs, do not edit by hand
export const NEEDS = {
  'heat_shield:exhaust_manifold_heat_shield': '',
  'exhaust:oxygen_sensor': '',
  'exhaust:exhaust_manifold_nuts': 'tool heat_shield:exhaust_manifold_heat_shield',
  'exhaust:exhaust_manifold': 'way exhaust:exhaust_manifold_nuts, way exhaust:oxygen_sensor, way heat_shield:exhaust_manifold_heat_shield',
  'exhaust:exhaust_manifold_gasket': 'way exhaust:exhaust_manifold, way exhaust:exhaust_manifold_nuts',
  'exhaust:exhaust_manifold_gasket_second': 'way exhaust:exhaust_manifold, way exhaust:exhaust_manifold_nuts',
  'water_side:water_bypass_hose': '',
  'water_side:water_inlet_pipe': 'way water_side:water_bypass_hose, with water_side:water_bypass_pipe',
  'water_side:water_bypass_pipe': 'way exhaust:exhaust_manifold, way heat_shield:exhaust_manifold_heat_shield, with water_side:water_inlet_pipe',
  'mount_left:engine_mount_rubbers': '',
  'mount_left:engine_mount_bracket_left': 'way exhaust:exhaust_manifold',
  'ignition:plug_wires': '',
  'ignition:plug_wire_protectors': '',
  'ignition:coil_bracket': 'with ignition:coil_pack',
  'ignition:coil_pack': 'with ignition:coil_bracket, way ignition:plug_wires',
  'cas:cam_angle_sensor': 'with cas:cam_angle_sensor_oring',
  'cas:cam_angle_sensor_oring': 'with cas:cam_angle_sensor',
  'manifold_stay:intake_manifold_support': '',
  'intake:pcv_hose': '',
  'intake:air_valve_outlet_hose': '',
  'intake:intake_manifold': 'tool intake:air_valve_outlet_hose, tool intake:pcv_hose, way manifold_stay:intake_manifold_support',
  'intake:throttle_body': 'with intake:intake_manifold',
  'intake:throttle_body_gasket': 'with intake:intake_manifold',
  'intake:throttle_position_sensor': 'with intake:intake_manifold',
  'intake:idle_air_control_valve': 'with intake:intake_manifold',
  'intake:air_valve': 'with intake:intake_manifold',
  'intake:throttle_dashpot': 'with intake:intake_manifold',
  'intake:fuel_rail': 'with intake:intake_manifold',
  'intake:fuel_rail_bolts': 'with intake:intake_manifold',
  'intake:fuel_rail_insulators': 'with intake:intake_manifold',
  'intake:fuel_injectors': 'with intake:intake_manifold',
  'intake:injector_seals_upper': 'with intake:intake_manifold',
  'intake:injector_seals_lower': 'with intake:intake_manifold',
  'intake:fuel_pressure_regulator': 'with intake:intake_manifold',
  'intake:air_valve_inlet_hose': 'with intake:intake_manifold',
  'intake:throttle_water_hose': 'with intake:intake_manifold',
  'intake:regulator_vacuum_hose': 'with intake:intake_manifold',
  'intake:accelerator_cable_bracket': 'with intake:intake_manifold',
  'intake:intake_manifold_gasket': 'way intake:fuel_injectors, way intake:intake_manifold',
  'throttle_strip:air_valve_inlet_hose': 'carry intake:air_valve_inlet_hose',
  'throttle_strip:throttle_water_hose': 'carry intake:throttle_water_hose',
  'throttle_strip:throttle_body': 'way throttle_strip:air_valve_inlet_hose, with throttle_strip:idle_air_control_valve, with throttle_strip:throttle_dashpot, with throttle_strip:throttle_position_sensor',
  'throttle_strip:throttle_position_sensor': 'carry intake:throttle_position_sensor, with throttle_strip:throttle_body',
  'throttle_strip:idle_air_control_valve': 'way throttle_strip:air_valve_inlet_hose, with throttle_strip:throttle_body, way throttle_strip:throttle_water_hose',
  'throttle_strip:throttle_dashpot': 'with throttle_strip:throttle_body',
  'throttle_strip:throttle_body_gasket': 'way throttle_strip:air_valve_inlet_hose, way throttle_strip:idle_air_control_valve, way throttle_strip:throttle_body',
  'throttle_strip:air_valve': 'carry intake:air_valve, way throttle_strip:air_valve_inlet_hose',
  'fuel_strip:regulator_vacuum_hose': 'carry intake:regulator_vacuum_hose',
  'fuel_strip:accelerator_cable_bracket': '',
  'fuel_strip:fuel_rail_bolts': 'tool intake:air_valve_outlet_hose, tool throttle_strip:air_valve_inlet_hose',
  'fuel_strip:fuel_rail': 'with fuel_strip:fuel_pressure_regulator, way fuel_strip:fuel_rail_bolts, way fuel_strip:regulator_vacuum_hose, way intake:air_valve_outlet_hose, way intake:pcv_hose, way throttle_strip:air_valve, way throttle_strip:air_valve_inlet_hose',
  'fuel_strip:fuel_pressure_regulator': 'with fuel_strip:fuel_rail, way fuel_strip:regulator_vacuum_hose',
  'fuel_strip:fuel_rail_insulators': 'way fuel_strip:fuel_rail, way fuel_strip:fuel_rail_bolts, way throttle_strip:air_valve_inlet_hose',
  'fuel_strip:fuel_injectors': 'way fuel_strip:fuel_rail, with fuel_strip:injector_seals_upper, way fuel_strip:regulator_vacuum_hose, carry intake:fuel_injectors, way throttle_strip:air_valve, way throttle_strip:air_valve_inlet_hose',
  'fuel_strip:injector_seals_upper': 'with fuel_strip:fuel_injectors, way fuel_strip:fuel_rail, way fuel_strip:regulator_vacuum_hose, carry intake:injector_seals_upper, way throttle_strip:air_valve, way throttle_strip:air_valve_inlet_hose',
  'fuel_strip:injector_seals_lower': 'way fuel_strip:fuel_injectors, carry intake:injector_seals_lower',
  'fuel_strip:intake_manifold': 'way fuel_strip:accelerator_cable_bracket, way fuel_strip:fuel_injectors, way fuel_strip:fuel_rail_bolts, way fuel_strip:fuel_rail_insulators, way fuel_strip:injector_seals_lower, way fuel_strip:regulator_vacuum_hose, way intake:pcv_hose, way manifold_stay:intake_manifold_support, way throttle_strip:air_valve, way throttle_strip:air_valve_inlet_hose, way throttle_strip:throttle_body, way throttle_strip:throttle_body_gasket, way throttle_strip:throttle_water_hose',
  'alternator:alternator_belt': 'way intake:air_valve_outlet_hose, way water_side:water_bypass_hose',
  'alternator:alternator': 'way alternator:alternator_belt, way intake:throttle_water_hose, tool manifold_stay:intake_manifold_support',
  'alternator:alternator_adjuster': 'way intake:throttle_water_hose, way manifold_stay:intake_manifold_support',
  'mount_right:engine_mount_rubbers': '',
  'mount_right:engine_mount_bracket_right': 'way mount_right:engine_mount_rubbers',
  'oil_filter:oil_drain_plug': '',
  'oil_filter:oil_drain_washer': 'with oil_filter:oil_drain_plug',
  'oil_filter:oil_filter': '',
  'oil_filter:oil_filter_joint': 'way oil_filter:oil_filter',
  'oil_filter:oil_pressure_sender': '',
  'starter:starter_brackets': 'way oil_filter:oil_filter, way oil_filter:oil_pressure_sender, way starter:starter_motor',
  'starter:starter_motor': 'way alternator:alternator, way manifold_stay:intake_manifold_support, way mount_right:engine_mount_bracket_right, way oil_filter:oil_filter, way oil_filter:oil_pressure_sender, way starter:starter_brackets',
  'rear_water:coolant_temp_sensor': 'tool ignition:coil_bracket, tool ignition:coil_pack, way ignition:plug_wires',
  'rear_water:rear_water_outlet_cover': 'way rear_water:coolant_temp_sensor',
  'plugs:spark_plugs': 'tool ignition:plug_wires',
  'plugs:dipstick': '',
  'plugs:dipstick_tube': 'way exhaust:exhaust_manifold, way plugs:dipstick',
  'hangers:breather_hose': '',
  'hangers:engine_hanger_front': 'tool hangers:breather_hose',
  'hangers:engine_hanger_rear': 'tool intake:fuel_pressure_regulator, way intake:regulator_vacuum_hose',
  'pump_pulley:water_pump_pulley_bolts': '',
  'pump_pulley:water_pump_pulley': 'way alternator:alternator_belt, way pump_pulley:water_pump_pulley_bolts, way water_side:water_bypass_hose',
  'crank_pulley:crank_pulley_small_bolts': '',
  'crank_pulley:crank_pulley_plate': 'way crank_pulley:crank_pulley_small_bolts',
  'crank_pulley:crank_accessory_pulley': 'way alternator:alternator_belt, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts',
  'crank_pulley:timing_belt_outer_plate': 'way crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts',
  'crank_pulley:timing_belt_guide_plate': 'way crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts, way crank_pulley:timing_belt_outer_plate',
  'cam_cover:cam_cover_bolts': 'tool ignition:plug_wires',
  'cam_cover:breather_metal_pipe': '',
  'cam_cover:pcv_valve': 'way intake:air_valve, way intake:pcv_hose',
  'cam_cover:oil_filler_cap': '',
  'cam_cover:cam_cover': 'way cam_cover:breather_metal_pipe, way cam_cover:cam_cover_bolts, way cam_cover:oil_filler_cap, way cam_cover:pcv_valve, way hangers:breather_hose, way ignition:coil_bracket, way ignition:plug_wire_protectors, way ignition:plug_wires',
  'cam_cover:cam_cover_baffles': 'with cam_cover:cam_cover, way ignition:plug_wire_protectors, way ignition:plug_wires',
  'cam_cover:cam_cover_gasket': 'way cam_cover:cam_cover, way cam_cover:pcv_valve, way ignition:plug_wires',
  'belt_covers:timing_cover_bolts': 'tool alternator:alternator_belt, tool pump_pulley:water_pump_pulley',
  'belt_covers:timing_cover_upper': 'way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way cam_cover:breather_metal_pipe, way cam_cover:cam_cover, way cam_cover:cam_cover_bolts, way cam_cover:cam_cover_gasket, way hangers:breather_hose, way pump_pulley:water_pump_pulley',
  'belt_covers:timing_cover_middle': 'way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way belt_covers:timing_cover_upper, way intake:air_valve_outlet_hose, way pump_pulley:water_pump_pulley, way pump_pulley:water_pump_pulley_bolts, way water_side:water_bypass_hose',
  'belt_covers:timing_cover_lower': 'way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way crank_pulley:crank_accessory_pulley, way pump_pulley:water_pump_pulley',
  'belt_covers:timing_cover_gaskets': 'way belt_covers:timing_cover_lower, way belt_covers:timing_cover_middle, way belt_covers:timing_cover_upper',
  'timing_belt:timing_belt': 'way alternator:alternator_belt, way belt_covers:timing_cover_lower, way belt_covers:timing_cover_middle, way belt_covers:timing_cover_upper, way cam_cover:cam_cover, way crank_pulley:crank_accessory_pulley, way crank_pulley:timing_belt_guide_plate, way crank_pulley:timing_belt_outer_plate, way pump_pulley:water_pump_pulley, way water_side:water_bypass_hose',
  'tensioner:tensioner_lock_bolt': 'tool alternator:alternator_belt, tool belt_covers:timing_cover_middle, tool pump_pulley:water_pump_pulley',
  'tensioner:idler_bolt': 'tool belt_covers:timing_cover_lower, tool belt_covers:timing_cover_middle, way pump_pulley:water_pump_pulley, tool water_side:water_bypass_hose',
  'tensioner:tensioner_spring': 'way belt_covers:timing_cover_middle, way pump_pulley:water_pump_pulley',
  'tensioner:tensioner_pulley': 'way alternator:alternator_belt, way belt_covers:timing_cover_gaskets, way belt_covers:timing_cover_middle, way intake:air_valve_outlet_hose, way pump_pulley:water_pump_pulley, way tensioner:tensioner_lock_bolt, way tensioner:tensioner_spring, way timing_belt:timing_belt',
  'tensioner:idler_pulley': 'way alternator:alternator_belt, way belt_covers:timing_cover_lower, way belt_covers:timing_cover_middle, way pump_pulley:water_pump_pulley, way tensioner:idler_bolt, way water_side:water_bypass_hose',
  'crank_sprocket:crank_pulley_bolt': '',
  'crank_sprocket:crank_timing_pulley': 'way crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts, way crank_pulley:timing_belt_guide_plate, way crank_pulley:timing_belt_outer_plate, way crank_sprocket:crank_pulley_bolt, way timing_belt:timing_belt',
  'crank_sprocket:crank_woodruff_key': 'way crank_sprocket:crank_pulley_bolt',
  'cam_pulleys:cam_pulley_bolts': 'tool belt_covers:timing_cover_upper, way cam_cover:breather_metal_pipe, tool cam_cover:cam_cover, tool cam_cover:cam_cover_gasket, way hangers:breather_hose',
  'cam_pulleys:intake_cam_pulley': 'way belt_covers:timing_cover_upper, way cam_cover:cam_cover, way cam_cover:cam_cover_gasket, way cam_pulleys:cam_pulley_bolts',
  'cam_pulleys:exhaust_cam_pulley': 'way belt_covers:timing_cover_upper, way cam_cover:breather_metal_pipe, way cam_cover:cam_cover, way cam_cover:cam_cover_bolts, way cam_cover:cam_cover_gasket, way cam_pulleys:cam_pulley_bolts',
  'camshafts:cam_cap_bolts': 'tool cam_cover:cam_cover, tool cam_cover:cam_cover_baffles, tool cam_cover:oil_filler_cap',
  'camshafts:cas_housing_cap': 'way cam_cover:cam_cover, way cam_cover:cam_cover_gasket, way ignition:coil_bracket',
  'camshafts:cam_bearing_caps': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_gasket, way cam_cover:oil_filler_cap, way camshafts:cam_cap_bolts',
  'camshafts:cam_seals': 'way cam_pulleys:exhaust_cam_pulley, way cam_pulleys:intake_cam_pulley',
  'camshafts:intake_camshaft': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_gasket, way cam_cover:pcv_valve, way cam_pulleys:cam_pulley_bolts, way cam_pulleys:intake_cam_pulley, way camshafts:cam_bearing_caps, way camshafts:cam_cap_bolts, way camshafts:cam_seals',
  'camshafts:exhaust_camshaft': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_gasket, way cam_cover:oil_filler_cap, way cam_pulleys:cam_pulley_bolts, way cam_pulleys:exhaust_cam_pulley, way camshafts:cam_bearing_caps, way camshafts:cam_cap_bolts, way camshafts:cam_seals',
  'lifters:hydraulic_lifters': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:oil_filler_cap, way cam_cover:pcv_valve, way camshafts:cam_bearing_caps, way camshafts:cam_cap_bolts, way camshafts:exhaust_camshaft, way camshafts:intake_camshaft',
  'seal_plate:timing_seal_plate': 'way belt_covers:timing_cover_bolts, way belt_covers:timing_cover_gaskets, way belt_covers:timing_cover_middle, way belt_covers:timing_cover_upper, way cam_cover:breather_metal_pipe, way cam_cover:cam_cover, way cam_cover:cam_cover_gasket, way cam_pulleys:cam_pulley_bolts, way cam_pulleys:exhaust_cam_pulley, way cam_pulleys:intake_cam_pulley, way hangers:breather_hose, way timing_belt:timing_belt',
  'seal_plate:water_thermoswitch': '',
  'seal_plate:thermostat_housing': 'with seal_plate:thermostat, with seal_plate:thermostat_case, with seal_plate:thermostat_gasket, way seal_plate:water_thermoswitch',
  'seal_plate:thermostat_gasket': 'with seal_plate:thermostat, with seal_plate:thermostat_housing, way seal_plate:water_thermoswitch',
  'seal_plate:thermostat': 'with seal_plate:thermostat_case, with seal_plate:thermostat_gasket, with seal_plate:thermostat_housing, way seal_plate:water_thermoswitch',
  'seal_plate:thermostat_case': 'way intake:air_valve_outlet_hose, with seal_plate:thermostat, with seal_plate:thermostat_gasket, with seal_plate:thermostat_housing, way seal_plate:timing_seal_plate, way seal_plate:water_thermoswitch, way water_side:water_bypass_hose',
  'seal_plate:thermostat_housing_oring': 'with seal_plate:thermostat_case, way seal_plate:timing_seal_plate',
  'head_off:head_bolts': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:oil_filler_cap, way camshafts:cas_housing_cap, way ignition:plug_wires',
  'head_off:head_bolt_washers': 'way head_off:head_bolts',
  'head_off:cylinder_head': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_bolts, way cam_cover:cam_cover_gasket, way cam_cover:oil_filler_cap, way cam_cover:pcv_valve, way cam_pulleys:cam_pulley_bolts, way camshafts:cam_bearing_caps, way camshafts:cam_cap_bolts, way camshafts:cam_seals, way camshafts:cas_housing_cap, way camshafts:exhaust_camshaft, way camshafts:intake_camshaft, way cas:cam_angle_sensor, way cas:cam_angle_sensor_oring, way exhaust:exhaust_manifold, way exhaust:exhaust_manifold_gasket, way exhaust:exhaust_manifold_gasket_second, way exhaust:exhaust_manifold_nuts, way hangers:engine_hanger_front, way hangers:engine_hanger_rear, way head_off:head_bolt_washers, way head_off:head_bolts, tool heat_shield:exhaust_manifold_heat_shield, way ignition:coil_bracket, way ignition:plug_wire_protectors, way ignition:plug_wires, way intake:intake_manifold, way intake:intake_manifold_gasket, way lifters:hydraulic_lifters, way plugs:spark_plugs, way rear_water:rear_water_outlet_cover, way seal_plate:thermostat_case, way seal_plate:timing_seal_plate',
  'head_off:intake_valves': 'with head_off:cylinder_head',
  'head_off:exhaust_valves': 'with head_off:cylinder_head',
  'head_off:intake_valve_springs': 'with head_off:cylinder_head',
  'head_off:exhaust_valve_springs': 'with head_off:cylinder_head',
  'head_off:spring_retainers_upper': 'with head_off:cylinder_head',
  'head_off:spring_seats_lower': 'with head_off:cylinder_head',
  'head_off:valve_keepers': 'with head_off:cylinder_head',
  'head_off:intake_valve_guides': 'with head_off:cylinder_head',
  'head_off:exhaust_valve_guides': 'with head_off:cylinder_head',
  'head_off:valve_guide_clips': 'with head_off:cylinder_head',
  'head_off:valve_stem_seals': 'with head_off:cylinder_head',
  'head_off:valve_seats': 'with head_off:cylinder_head',
  'head_off:exhaust_manifold_studs': 'with head_off:cylinder_head',
  'head_off:head_gasket': 'way head_off:cylinder_head, way head_off:exhaust_manifold_studs, way head_off:valve_seats',
  'valve_springs:valve_keepers': 'carry head_off:valve_keepers',
  'valve_springs:spring_retainers_upper': 'way camshafts:cam_bearing_caps, way camshafts:exhaust_camshaft, way camshafts:intake_camshaft, way lifters:hydraulic_lifters, way valve_springs:valve_keepers',
  'valve_springs:intake_valve_springs': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:pcv_valve, way camshafts:cam_bearing_caps, way camshafts:intake_camshaft, way lifters:hydraulic_lifters, way valve_springs:spring_retainers_upper',
  'valve_springs:exhaust_valve_springs': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way camshafts:cam_bearing_caps, way camshafts:exhaust_camshaft, way lifters:hydraulic_lifters, way valve_springs:spring_retainers_upper',
  'valve_springs:spring_seats_lower': 'way lifters:hydraulic_lifters, way valve_springs:exhaust_valve_springs, way valve_springs:intake_valve_springs, way valve_springs:spring_retainers_upper',
  'valves:intake_valves': 'carry head_off:intake_valves, way valve_springs:valve_keepers',
  'valves:exhaust_valves': 'carry head_off:exhaust_valves, way valve_springs:valve_keepers',
  'guides:valve_stem_seals': 'way camshafts:exhaust_camshaft, way camshafts:intake_camshaft, way lifters:hydraulic_lifters, way valve_springs:spring_retainers_upper, way valve_springs:valve_keepers',
  'guides:valve_guide_clips': 'carry head_off:valve_guide_clips',
  'guides:valve_seats': 'carry head_off:valve_seats, way valves:exhaust_valves, way valves:intake_valves',
  'guides:intake_valve_guides': 'way guides:valve_guide_clips, carry head_off:intake_valve_guides, way valves:intake_valves',
  'guides:exhaust_valve_guides': 'way guides:valve_guide_clips, carry head_off:exhaust_valve_guides, way valves:exhaust_valves',
  'guides:exhaust_manifold_studs': 'way exhaust:exhaust_manifold, tool heat_shield:exhaust_manifold_heat_shield',
  'guides:cylinder_head': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_bolts, way cam_cover:cam_cover_gasket, way cam_cover:pcv_valve, way cam_pulleys:cam_pulley_bolts, way camshafts:cam_bearing_caps, way camshafts:cam_cap_bolts, way camshafts:cam_seals, way camshafts:cas_housing_cap, way camshafts:exhaust_camshaft, way camshafts:intake_camshaft, way cas:cam_angle_sensor, way cas:cam_angle_sensor_oring, way guides:exhaust_manifold_studs, way guides:exhaust_valve_guides, way guides:intake_valve_guides, way guides:valve_guide_clips, way guides:valve_seats, way guides:valve_stem_seals, way hangers:engine_hanger_front, way hangers:engine_hanger_rear, way head_off:head_bolt_washers, way head_off:head_bolts, way ignition:coil_bracket, way ignition:plug_wire_protectors, way ignition:plug_wires, way intake:intake_manifold, way intake:intake_manifold_gasket, way lifters:hydraulic_lifters, way plugs:spark_plugs, way rear_water:rear_water_outlet_cover, way seal_plate:thermostat_case, way seal_plate:timing_seal_plate, way valve_springs:exhaust_valve_springs, way valve_springs:intake_valve_springs, way valve_springs:spring_retainers_upper, way valve_springs:spring_seats_lower, way valve_springs:valve_keepers, way valves:exhaust_valves, way valves:intake_valves',
  'flywheel:flywheel_bolts': '',
  'flywheel:pilot_bearing': '',
  'flywheel:flywheel': 'way flywheel:flywheel_bolts',
  'flywheel:flywheel_ring_gear': '',
  'end_plate:engine_end_plate': 'way flywheel:flywheel, way flywheel:flywheel_ring_gear, way starter:starter_motor',
  'sump:oil_pan_bolts': '',
  'sump:oil_pan': 'way end_plate:engine_end_plate, way oil_filter:oil_drain_plug, way oil_filter:oil_drain_washer, way plugs:dipstick, way plugs:dipstick_tube, way sump:oil_pan_bolts',
  'sump:oil_pan_gasket_a': 'way sump:oil_pan',
  'sump:oil_pan_gasket_b': 'way sump:oil_pan',
  'pickup:oil_pickup_strainer': 'way sump:oil_pan',
  'pickup:oil_strainer_gasket': 'way pickup:oil_pickup_strainer',
  'pickup:oil_pan_baffle': 'way oil_filter:oil_drain_plug, way oil_filter:oil_drain_washer, way pickup:oil_pickup_strainer, way sump:oil_pan, way sump:oil_pan_bolts',
  'water_pump:water_pump': 'way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way belt_covers:timing_cover_gaskets, tool belt_covers:timing_cover_lower, tool belt_covers:timing_cover_middle, way intake:air_valve_outlet_hose, way pump_pulley:water_pump_pulley, way pump_pulley:water_pump_pulley_bolts, way seal_plate:thermostat_case, way tensioner:idler_bolt, way tensioner:idler_pulley, way tensioner:tensioner_lock_bolt, way tensioner:tensioner_pulley, way tensioner:tensioner_spring, tool timing_belt:timing_belt, way water_side:water_bypass_hose, way water_side:water_inlet_pipe',
  'water_pump:water_pump_gasket': 'way tensioner:idler_pulley, way tensioner:tensioner_spring, way water_pump:water_pump',
  'oil_pump:oil_pump_assembly': 'way alternator:alternator, way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way belt_covers:timing_cover_gaskets, tool belt_covers:timing_cover_lower, way belt_covers:timing_cover_middle, way crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts, way crank_pulley:timing_belt_guide_plate, way crank_pulley:timing_belt_outer_plate, way crank_sprocket:crank_timing_pulley, way pickup:oil_pickup_strainer, way pump_pulley:water_pump_pulley, way sump:oil_pan, way sump:oil_pan_bolts, way sump:oil_pan_gasket_a, way timing_belt:timing_belt, tool water_pump:water_pump',
  'oil_pump:front_main_seal': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_relief_valve': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_rotor_inner': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_rotor_outer': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_cover': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_cover_screws': 'with oil_pump:oil_pump_assembly',
  'oil_pump:oil_pump_gasket': 'way alternator:alternator, way belt_covers:timing_cover_gaskets, way oil_pump:oil_pump_assembly, way sump:oil_pan_bolts',
  'oil_pump_strip:front_main_seal': 'way crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts, way crank_pulley:timing_belt_guide_plate, way crank_pulley:timing_belt_outer_plate, way crank_sprocket:crank_timing_pulley',
  'oil_pump_strip:oil_pump_cover_screws': 'carry oil_pump:oil_pump_cover_screws',
  'oil_pump_strip:oil_pump_relief_valve': 'tool oil_pump:oil_pump_gasket, way sump:oil_pan',
  'oil_pump_strip:oil_pump_cover': 'carry oil_pump:oil_pump_cover, way oil_pump_strip:oil_pump_cover_screws',
  'oil_pump_strip:oil_pump_rotor_inner': 'carry oil_pump:oil_pump_rotor_inner, way oil_pump_strip:oil_pump_cover',
  'oil_pump_strip:oil_pump_rotor_outer': 'carry oil_pump:oil_pump_rotor_outer, way oil_pump_strip:oil_pump_cover',
  'oil_pump_strip:oil_pump_assembly': 'way alternator:alternator, way alternator:alternator_belt, way belt_covers:timing_cover_bolts, way belt_covers:timing_cover_gaskets, tool belt_covers:timing_cover_lower, way belt_covers:timing_cover_middle, tool crank_pulley:crank_accessory_pulley, way crank_pulley:crank_pulley_plate, way crank_pulley:crank_pulley_small_bolts, way crank_pulley:timing_belt_guide_plate, way crank_pulley:timing_belt_outer_plate, way crank_sprocket:crank_timing_pulley, way oil_pump_strip:front_main_seal, way oil_pump_strip:oil_pump_relief_valve, way pickup:oil_pickup_strainer, way sump:oil_pan, way sump:oil_pan_bolts, way sump:oil_pan_gasket_a, tool timing_belt:timing_belt',
  'rear_seal:rear_main_seal_housing': 'way flywheel:flywheel, with rear_seal:rear_main_seal',
  'rear_seal:rear_main_seal': 'way flywheel:flywheel, way flywheel:flywheel_bolts',
  'rods:rod_nuts': 'way pickup:oil_pan_baffle, way pickup:oil_pickup_strainer, way sump:oil_pan',
  'rods:rod_caps': 'way pickup:oil_pan_baffle, way pickup:oil_pickup_strainer, way rods:rod_nuts, way sump:oil_pan',
  'pistons:connecting_rods': 'with pistons:pistons',
  'pistons:rod_bolts': 'with pistons:pistons',
  'pistons:piston_pin_bushes': 'with pistons:pistons',
  'pistons:pistons': 'way cam_cover:cam_cover, way cam_cover:cam_cover_baffles, way cam_cover:cam_cover_bolts, way cam_cover:cam_cover_gasket, way head_off:cylinder_head, way head_off:exhaust_valve_guides, way head_off:exhaust_valve_springs, way head_off:exhaust_valves, way head_off:intake_valve_guides, way head_off:intake_valve_springs, way head_off:intake_valves, way head_off:spring_seats_lower, way head_off:valve_seats, way ignition:plug_wire_protectors, way ignition:plug_wires, way plugs:spark_plugs',
  'pistons:piston_pins': 'with pistons:pistons',
  'pistons:piston_pin_clips': 'with pistons:pistons',
  'pistons:piston_ring_top': 'with pistons:pistons',
  'pistons:piston_ring_second': 'with pistons:pistons',
  'pistons:piston_ring_oil': 'with pistons:pistons',
  'pistons:rod_bearings': 'with pistons:pistons, way rods:rod_caps, way rods:rod_nuts',
  'piston_strip:connecting_rods': 'with piston_strip:piston_pin_bushes, way piston_strip:piston_pins, with piston_strip:piston_ring_oil, with piston_strip:pistons, way piston_strip:rod_bearings, with piston_strip:rod_bolts, carry pistons:connecting_rods',
  'piston_strip:rod_bolts': 'with piston_strip:connecting_rods, with piston_strip:rod_bearings, carry pistons:rod_bolts',
  'piston_strip:piston_pin_bushes': 'with piston_strip:connecting_rods, way piston_strip:piston_pins, with piston_strip:pistons, carry pistons:piston_pin_bushes',
  'piston_strip:pistons': 'with piston_strip:connecting_rods, with piston_strip:piston_pin_bushes, with piston_strip:piston_pin_clips, with piston_strip:piston_pins, way piston_strip:piston_ring_oil, with piston_strip:piston_ring_second, with piston_strip:piston_ring_top, carry pistons:pistons',
  'piston_strip:piston_pins': 'with piston_strip:connecting_rods, with piston_strip:piston_pin_bushes, way piston_strip:piston_pin_clips, with piston_strip:pistons, carry pistons:piston_pins',
  'piston_strip:piston_pin_clips': 'with piston_strip:pistons, carry pistons:piston_pin_clips',
  'piston_strip:piston_ring_top': 'with piston_strip:pistons, carry pistons:piston_ring_top',
  'piston_strip:piston_ring_second': 'with piston_strip:pistons, carry pistons:piston_ring_second',
  'piston_strip:piston_ring_oil': 'with piston_strip:connecting_rods, with piston_strip:pistons, carry pistons:piston_ring_oil',
  'piston_strip:rod_bearings': 'with piston_strip:connecting_rods, with piston_strip:rod_bolts, carry pistons:rod_bearings',
  'crank:main_bearing_cap_bolts': 'tool pickup:oil_pan_baffle, tool pickup:oil_pickup_strainer, way sump:oil_pan',
  'crank:main_bearing_caps': 'way crank:main_bearing_cap_bolts, way oil_pump:oil_pump_assembly, way pickup:oil_pan_baffle, way pickup:oil_pickup_strainer, way pickup:oil_strainer_gasket, way sump:oil_pan',
  'crank:main_bearings_lower': 'with crank:main_bearing_caps, way oil_pump:oil_pump_assembly, way pickup:oil_pickup_strainer, way pickup:oil_strainer_gasket, way sump:oil_pan',
  'crank:crankshaft': 'way crank:main_bearing_caps, way crank:main_bearings_lower, way crank_sprocket:crank_pulley_bolt, way crank_sprocket:crank_timing_pulley, way end_plate:engine_end_plate, way flywheel:flywheel_bolts, way oil_pump:front_main_seal, way oil_pump:oil_pump_assembly, way oil_pump:oil_pump_cover, way oil_pump:oil_pump_cover_screws, way oil_pump:oil_pump_rotor_inner, way oil_pump:oil_pump_rotor_outer, way pickup:oil_pan_baffle, way pickup:oil_pickup_strainer, way pickup:oil_strainer_gasket, way pistons:rod_bearings, way rear_seal:rear_main_seal, way rear_seal:rear_main_seal_housing, way rods:rod_caps, way rods:rod_nuts, way sump:oil_pan, way sump:oil_pan_gasket_a, way sump:oil_pan_gasket_b, way timing_belt:timing_belt',
  'crank:thrust_bearings': 'way crank:crankshaft, way crank:main_bearing_caps',
  'crank:main_bearings_upper': 'way crank:crankshaft, way crank:main_bearing_caps, way crank:main_bearings_lower',
  'oil_jets:oil_jet_valves': 'tool crank:crankshaft',
  'oil_jets:oil_jets': 'way crank:crankshaft, with oil_jets:oil_jet_gaskets, way oil_jets:oil_jet_valves',
  'oil_jets:oil_jet_gaskets': 'way crank:crankshaft, way oil_jets:oil_jet_valves, with oil_jets:oil_jets',
};
// </needs>

// drop: 'step:part', or 'step:*'. add: nodes. page: the manual page that shows it. from: [step, start of a guide note] where a source other than the manual says so.
export const FIXES = [
  { id: 'cover_whole', nodes: ['*'], swap: ['cam_cover:oil_filler_cap', 'cam_cover:pcv_valve', 'cam_cover:cam_cover_baffles'], add: ['cam_cover:cam_cover'], page: 'B-12', why: 'The filler cap, the PCV valve and the baffles stay in the cover. The manual lifts the cover off as one piece.' },
  { id: 'coil_first', nodes: ['cam_cover:cam_cover'], add: ['ignition:coil_pack'], page: 'B-12', why: 'The manual takes the coil and leads off before the cover (item 11). The coil sits on a bracket that is bolted to the rear of the cover, so the bracket goes with it.' },
  { id: 'pcv_hose_off', nodes: ['cam_cover:cam_cover', 'cam_cover:pcv_valve'], add: ['intake:pcv_hose'], page: 'F-117', why: 'The PCV valve sits in the cover and its hose runs to the intake, so the hose has to come off.' },
  { id: 'plugs_out', nodes: ['timing_belt:timing_belt'], add: ['plugs:spark_plugs'], page: 'B-12', why: 'The manual takes the spark plugs out for this job (item 12). Nothing in the model blocks the belt there.' },
  { id: 'belt_before_tensioner', nodes: ['tensioner:tensioner_pulley', 'tensioner:idler_pulley', 'tensioner:tensioner_spring'], add: ['timing_belt:timing_belt'], page: 'B-12', why: 'The belt runs round these pulleys and comes off first (item 17, then 18 and 19).' },
  { id: 'key_after_pulley', nodes: ['crank_sprocket:crank_woodruff_key'], add: ['crank_sprocket:crank_timing_pulley'], page: 'B-25', why: 'The manual pulls the pulley first, then the key.' },
  { id: 'coil_before_sensor', nodes: ['cas:cam_angle_sensor'], add: ['ignition:coil_pack'], page: 'B-37', from: ['cas', 'There is very little room'], why: 'The coil comes off first (B-37, item 1, then 2). In the car there is very little room behind it.' },
  { id: 'cover_bolts', nodes: ['belt_covers:timing_cover_bolts'], drop: ['alternator:alternator_belt', 'crank_pulley:crank_accessory_pulley'], why: 'Measured bolt by bolt, only one bolt of the lower cover sits behind the belt and the crank pulley. That cover waits for both anyway.' },
  { id: 'pcv_with_hose', nodes: ['cam_cover:pcv_valve'], drop: ['intake:air_valve'], page: 'F-117', why: 'The manual takes the valve out of the cover together with its hose. The intake stays on.' },
  { id: 'belt_before_cam_pulleys', nodes: ['cam_pulleys:cam_pulley_bolts', 'cam_pulleys:intake_cam_pulley', 'cam_pulleys:exhaust_cam_pulley'], add: ['timing_belt:timing_belt'], page: 'B-20', why: 'The belt comes off before the cam pulleys (items 1 and 3).' },
  { id: 'caps_after_pulleys', nodes: ['camshafts:cam_cap_bolts'], add: ['cam_pulleys:intake_cam_pulley', 'cam_pulleys:exhaust_cam_pulley', 'timing_belt:timing_belt', 'cas:cam_angle_sensor'], page: 'B-20', why: 'Belt, sensor and cam pulleys come off before the caps are loosened (items 1 to 4).' },
  { id: 'sensor_cap', nodes: ['camshafts:intake_camshaft'], add: ['camshafts:cas_housing_cap'], page: 'B-20', why: 'The sensor housing is also the rear cap of this camshaft, so it comes off with the other caps.' },
  { id: 'head_whole', nodes: ['head_off:cylinder_head', 'head_off:head_gasket', 'head_off:head_bolt_washers', 'head_off:head_bolts'], drop: ['head_off:valve_seats', 'head_off:exhaust_manifold_studs', 'rear_water:*', 'hangers:*', 'camshafts:*', 'lifters:*', 'cam_pulleys:*', 'ignition:coil_bracket', 'cas:*', 'seal_plate:*', 'plugs:*', 'intake:*', 'exhaust:*'], page: 'B-17', why: 'These parts are bolted to the head and leave with it. The manual lifts the head off with both camshafts and both manifolds on it.' },
  { id: 'head_free', nodes: ['head_off:cylinder_head'], add: ['timing_belt:timing_belt', 'heat_shield:exhaust_manifold_heat_shield', 'water_side:water_bypass_pipe', 'manifold_stay:intake_manifold_support'], page: 'B-16', why: 'What ties the head and its manifolds to the block: the belt, the bypass pipe and the manifold bracket (items 5, 6, 7 and 9).' },
  { id: 'bypass_shared_nut', nodes: ['water_side:water_bypass_pipe'], drop: ['exhaust:*', 'water_side:water_inlet_pipe'], page: 'B-18', why: 'Only the one manifold nut that also holds the pipe comes off. The manifold stays.' },
  { id: 'inlet_alone', nodes: ['water_side:water_inlet_pipe'], drop: ['water_side:water_bypass_pipe'], page: 'E-9', why: 'The inlet pipe pulls off the end of the bypass pipe, which stays on the engine.' },
  { id: 'sensor_rides', nodes: ['exhaust:exhaust_manifold'], drop: ['exhaust:oxygen_sensor'], from: ['exhaust', 'Unplug the oxygen sensor and free its wire first'], why: 'Unplug the sensor and leave it in the manifold.' },
  { id: 'injectors_on_car', nodes: ['fuel_strip:fuel_injectors', 'fuel_strip:injector_seals_upper', 'fuel_strip:injector_seals_lower', 'fuel_strip:regulator_vacuum_hose', 'throttle_strip:air_valve', 'throttle_strip:air_valve_inlet_hose', 'throttle_strip:throttle_water_hose'], drop: ['intake:*'], page: 'F-113', why: 'In the 3D guide these parts leave on the manifold. The manual takes them off with the manifold on the engine.' },
  { id: 'air_valve_hose', nodes: ['throttle_strip:air_valve'], add: ['intake:air_valve_outlet_hose'], page: 'E-2', why: 'A water hose joins the air valve to the thermostat case. It has to come off the valve.' },
  { id: 'starter_down', nodes: ['starter:starter_motor', 'starter:starter_brackets'], drop: ['oil_filter:*', 'mount_right:*', 'alternator:*'], page: 'G-24', why: 'In the 3D guide the starter swings past these parts. The manual takes it out from below and leaves them on.' },
  { id: 'pan_in_car', nodes: ['sump:oil_pan'], drop: ['end_plate:*'], add: ['plugs:dipstick_tube'], page: 'D-6', why: 'The manual lowers the sump with the gearbox on. The dipstick and its pipe come off first (item 1).' },
  { id: 'lifters_before_keepers', nodes: ['valve_springs:valve_keepers'], add: ['lifters:hydraulic_lifters'], page: 'B-40', why: 'Camshafts and lifters sit on top of the springs and come out first (items 2, 3 and 9).' },
  { id: 'seal_before_clip', nodes: ['guides:valve_guide_clips'], add: ['guides:valve_stem_seals'], page: 'B-40', why: 'The stem seal sits on the guide and comes off first (items 14 and 15).' },
  { id: 'caps_before_pistons', nodes: ['pistons:pistons'], add: ['rods:rod_caps'], page: 'B-45', why: 'The rod cap comes off first (items 1 and 2), or the rod stays on the crank.' },
  { id: 'thermostat_cover', nodes: ['seal_plate:thermostat', 'seal_plate:thermostat_gasket', 'seal_plate:thermostat_housing'], drop: ['seal_plate:thermostat_case'], page: 'E-8', why: 'Only the cover comes off. The case stays on the head.' },
  { id: 'pump_under_thermostat', nodes: ['water_pump:water_pump', 'water_pump:water_pump_gasket'], drop: ['seal_plate:thermostat_case'], page: 'E-9', why: 'In the 3D guide the pump slides straight forward, where the thermostat housing would hang in its way. The manual takes the pump out with the housing on.' },
  { id: 'alternator_beside_bracket', nodes: ['alternator:alternator', 'alternator:alternator_adjuster'], drop: ['manifold_stay:intake_manifold_support', 'intake:throttle_water_hose'], page: 'D-9', why: 'The manifold bracket leaves no room for a long straight socket, and a water hose has to be held aside. The manual takes the alternator off with both on.' },
  { id: 'tube_past_manifold', nodes: ['plugs:dipstick_tube'], drop: ['exhaust:*'], page: 'D-6', why: 'In the 3D guide the pipe swings through the place of the exhaust manifold. The manual takes the pipe out with the manifold on (item 1).' },
  { id: 'oil_pump_under_water_pump', nodes: ['oil_pump:oil_pump_assembly'], drop: ['water_pump:*'], page: 'D-9', why: 'In this model one bolt sits close under the water pump, too close for a long straight socket. The manual takes the oil pump off with the water pump on.' },
  { id: 'ring_on_flywheel', nodes: ['flywheel:flywheel_ring_gear'], add: ['flywheel:flywheel'], why: 'Measured on the model: the ring gear sits tight round the flywheel, so the two leave together.' },
  { id: 'fan_switch_stays', nodes: ['seal_plate:thermostat_housing', 'seal_plate:thermostat_case', 'seal_plate:thermostat_housing_oring'], drop: ['seal_plate:water_thermoswitch'], page: 'E-8', why: 'The fan switch stays in its housing. The manual only unplugs it (item 2).' },
];

// Free as soon as the other part is off, or fixed to it: gaskets, baffles, the ring gear.
export const FREE = {
  'cam_cover:cam_cover': ['cam_cover:cam_cover_gasket', 'cam_cover:cam_cover_baffles'], 'belt_covers:timing_cover_lower': ['belt_covers:timing_cover_gaskets'], 'flywheel:flywheel': ['flywheel:flywheel_ring_gear'], 'sump:oil_pan': ['sump:oil_pan_gasket_a', 'sump:oil_pan_gasket_b'],
  'pickup:oil_pickup_strainer': ['pickup:oil_strainer_gasket'], 'exhaust:exhaust_manifold': ['exhaust:exhaust_manifold_gasket', 'exhaust:exhaust_manifold_gasket_second'], 'intake:intake_manifold': ['intake:intake_manifold_gasket'], 'throttle_strip:throttle_body': ['throttle_strip:throttle_body_gasket'], 'water_pump:water_pump': ['water_pump:water_pump_gasket'], 'oil_pump:oil_pump_assembly': ['oil_pump:oil_pump_gasket'], 'cas:cam_angle_sensor': ['cas:cam_angle_sensor_oring'], 'seal_plate:thermostat_housing': ['seal_plate:thermostat_gasket'], 'seal_plate:thermostat_case': ['seal_plate:thermostat_housing_oring'], 'oil_filter:oil_drain_plug': ['oil_filter:oil_drain_washer'],
};
const BATTERY = ['Negative battery cable. Get the radio code first'], COOLANT = ['Drain the coolant'], FUEL = ['Release the fuel pressure. No sparks or flames'];
const n = (step, ...parts) => parts.map(p => `${step}:${p}`);
const BELT = [['Air intake pipe'], ['Upper radiator hose'], ['Water hoses at the thermostat housing', [...n('intake', 'air_valve_outlet_hose'), ...n('water_side', 'water_bypass_hose')]], ['Power steering or air conditioning belt'], ['Alternator belt', n('alternator', 'alternator_belt')], ['Water pump pulley', n('pump_pulley', 'water_pump_pulley_bolts', 'water_pump_pulley')], ['Plate', n('crank_pulley', 'crank_pulley_small_bolts', 'crank_pulley_plate')], ['Crank pulley', n('crank_pulley', 'crank_accessory_pulley')], ['Outer guide plate', n('crank_pulley', 'timing_belt_outer_plate')], ['Inner guide plate', n('crank_pulley', 'timing_belt_guide_plate')], ['Ignition coil and leads', n('ignition', 'plug_wires', 'plug_wire_protectors', 'coil_pack', 'coil_bracket')], ['Spark plugs', n('plugs', 'spark_plugs')], ['Cylinder head cover', [...n('intake', 'pcv_hose'), ...n('hangers', 'breather_hose'), ...n('cam_cover', 'cam_cover_bolts', 'breather_metal_pipe', 'cam_cover', 'cam_cover_baffles', 'cam_cover_gasket')]], ['Upper, middle and lower belt covers', n('belt_covers', 'timing_cover_bolts', 'timing_cover_upper', 'timing_cover_middle', 'timing_cover_lower', 'timing_cover_gaskets')], ['Timing belt', n('timing_belt', 'timing_belt')]];
const PULLEYS = [['Tensioner and spring', n('tensioner', 'tensioner_lock_bolt', 'tensioner_spring', 'tensioner_pulley')], ['Idler', n('tensioner', 'idler_bolt', 'idler_pulley')]];
const PAN = [['Under cover'], ['Drain the oil', n('oil_filter', 'oil_drain_plug', 'oil_drain_washer')], ['Oil level gauge and pipe', n('plugs', 'dipstick', 'dipstick_tube')], ['Intermediate shaft of the steering'], ['Engine mount nuts, then lift the engine slightly'], ['Crossmember bolts and nuts, then lower it about 100 mm. Mind the brake, steering and air conditioning hoses'], ['Oil pan, with its end gaskets', n('sump', 'oil_pan_bolts', 'oil_pan', 'oil_pan_gasket_a', 'oil_pan_gasket_b')]];
const HEAD = [BATTERY, FUEL, COOLANT, ['Air cleaner assembly'], ['Accelerator cable'], ['Hoses'], ['Wiring harnesses'], ['Exhaust manifold insulator', n('heat_shield', 'exhaust_manifold_heat_shield')], ['Water bypass pipe', n('water_side', 'water_bypass_pipe')], ...BELT, ['Front exhaust pipe'], ['Intake manifold bracket', n('manifold_stay', 'intake_manifold_support')], ['Cylinder head bolts', n('head_off', 'head_bolts', 'head_bolt_washers')], ['Cylinder head, with camshafts and manifolds', n('head_off', 'cylinder_head')]];

// Work on the car itself that the manual lists with these parts. It is outside this model: named here, not explained.
export const CAR = [
  { page: 'B-12', when: n('timing_belt', 'timing_belt'), items: [BATTERY, COOLANT, ...BELT].filter(x => !x[1]).map(x => x[0]) },
  { page: 'B-24', when: n('oil_pump_strip', 'front_main_seal'), items: [BATTERY[0], 'Under cover'] },
  { page: 'B-16', when: n('head_off', 'cylinder_head'), items: HEAD.filter(x => !x[1]).map(x => x[0]) },
  { page: 'B-26', when: n('flywheel', 'flywheel'), items: [BATTERY[0], 'Transmission', 'Clutch cover and disc'] },
  { page: 'D-6', when: n('sump', 'oil_pan'), items: [BATTERY, ...PAN].filter(x => !x[1]).map(x => x[0]) },
  { page: 'D-9', when: n('oil_pump', 'oil_pump_assembly'), items: [BATTERY[0], 'Air conditioning compressor and its bracket'] },
  { page: 'E-9', when: n('water_pump', 'water_pump'), items: [BATTERY[0], COOLANT[0], 'Power steering pump'] },
  { page: 'E-8', when: n('seal_plate', 'thermostat', 'thermostat_housing', 'thermostat_case'), items: [BATTERY[0], COOLANT[0], 'Upper radiator hose', 'Fan switch connector'] },
  { page: 'F-115', when: n('exhaust', 'exhaust_manifold'), items: ['Main silencer', 'Catalytic converter', 'Front exhaust pipe'] },
  { page: 'F-95', when: n('intake', 'intake_manifold'), items: [FUEL[0], 'Vacuum hoses', 'Accelerator cable', 'Fuel hoses', 'Injector connectors and harness'] },
  { page: 'F-113', when: n('fuel_strip', 'fuel_rail', 'fuel_injectors'), items: [FUEL[0], BATTERY[0], 'Vacuum hoses', 'Injector connectors and harness'] },
  { page: 'F-94', when: n('throttle_strip', 'throttle_body'), items: [BATTERY[0], 'Air intake pipe', 'Accelerator cable', COOLANT[0], 'Water hoses on the throttle body', 'Idle valve and throttle sensor connectors'] },
  { page: 'G-24', when: n('starter', 'starter_motor'), items: [BATTERY[0], 'Starter wiring', 'Front of the car on stands'] },
];

// Hoses that a job only pulls off: the guide step they belong to is about something else, so its text and warnings are left out.
export const SMALL = n('intake', 'pcv_hose', 'air_valve_outlet_hose').concat(n('hangers', 'breather_hose'), n('water_side', 'water_bypass_hose'));

// goal: the nodes the job is after. manual: [item, nodes] in the manual's order, or [item] alone for work on the car. also: guide notes that advise more work while you are there.
export const JOBS = [
  { id: 'timing_belt', name: 'Timing belt', find: 'cambelt tensioner idler', goal: [...n('timing_belt', 'timing_belt'), ...n('tensioner', 'tensioner_spring', 'tensioner_pulley', 'idler_pulley')], pages: ['B-12', 'B-13', 'B-14', 'B-15'], manual: [BATTERY, COOLANT, ...BELT, ...PULLEYS], also: [['water_pump', 'Replace the pump whenever the belt is off'], ['crank_sprocket', 'If the centre bolt has been out']] },
  { id: 'water_pump', name: 'Water pump', find: 'coolant leak', goal: n('water_pump', 'water_pump', 'water_pump_gasket'), pages: ['E-9', 'B-12'], manual: [BATTERY, COOLANT, ...BELT, ...PULLEYS, ['Power steering pump'], ['Water inlet pipe', n('water_side', 'water_inlet_pipe')], ['Water pump', n('water_pump', 'water_pump', 'water_pump_gasket')]] },
  { id: 'front_seals', name: 'Cam and crank front seals', find: 'front oil leak main seal', goal: [...n('camshafts', 'cam_seals'), ...n('oil_pump_strip', 'front_main_seal')], pages: ['B-24', 'B-25'], says: 'The crank seal follows the manual (B-24). The manual changes the cam seals with the camshafts out (B-20). Here they come out with the camshafts in place, which one source describes.', from: ['camshafts', 'Old cam seals can be hooked out with the caps on'] },
  { id: 'cas_oring', name: 'Cam angle sensor O-ring', find: 'crank angle sensor cas oil leak rear', goal: n('cas', 'cam_angle_sensor_oring'), pages: ['B-37', 'G-19'], says: 'The manual gives the order on a removed engine (B-37) and the timing check afterwards (G-19). It has no list for this job in the car.' },
  { id: 'cam_cover_gasket', name: 'Cam cover gasket', find: 'valve cover rocker cover oil leak plug wells', goal: n('cam_cover', 'cam_cover_gasket'), pages: ['B-12', 'B-15'], says: 'The manual takes the cover off as part of the timing belt job (B-12, items 11 and 13). It has no list for the gasket alone.' },
  { id: 'lifters', name: 'Hydraulic lifters', find: 'hla tappets tick camshafts', goal: n('lifters', 'hydraulic_lifters'), pages: ['B-20', 'B-21', 'B-12'], manual: [BATTERY, COOLANT, ...BELT, ['Cam angle sensor', n('cas', 'cam_angle_sensor', 'cam_angle_sensor_oring')], ['Camshaft pulleys', n('cam_pulleys', 'cam_pulley_bolts', 'intake_cam_pulley', 'exhaust_cam_pulley')], ['Camshafts, with their oil seals', n('camshafts', 'cam_cap_bolts', 'cas_housing_cap', 'cam_bearing_caps', 'cam_seals', 'intake_camshaft', 'exhaust_camshaft')], ['Lifters', n('lifters', 'hydraulic_lifters')]] },
  { id: 'stem_seals', name: 'Valve stem seals', find: 'blue smoke oil burning valves guides', goal: n('guides', 'valve_stem_seals'), pages: ['B-40', 'B-41', 'B-42', 'B-16'], says: 'The manual does this on the bench with the head off (B-40). It has no list for the seals alone.', also: [['valve_springs', 'If you do this with the head on the block']] },
  { id: 'head_gasket', name: 'Head gasket', find: 'cylinder head overheating', goal: n('head_off', 'head_gasket'), pages: ['B-16', 'B-17', 'B-18', 'B-12'], manual: [...HEAD, ['Cylinder head gasket', n('head_off', 'head_gasket')]] },
  { id: 'exhaust_gasket', name: 'Exhaust manifold gasket', find: 'blowing exhaust leak', goal: n('exhaust', 'exhaust_manifold_gasket'), pages: ['F-115'], manual: [['Main silencer'], ['Catalytic converter'], ['Front exhaust pipe'], ['Heat shield', n('heat_shield', 'exhaust_manifold_heat_shield')], ['Exhaust manifold', n('exhaust', 'exhaust_manifold_nuts', 'exhaust_manifold', 'exhaust_manifold_gasket', 'exhaust_manifold_gasket_second')]] },
  { id: 'rear_seal', name: 'Rear main seal, clutch side', find: 'crank oil seal bellhousing flywheel', goal: n('rear_seal', 'rear_main_seal'), pages: ['B-26', 'B-27'], manual: [BATTERY, ['Transmission'], ['Clutch cover and disc'], ['Flywheel', n('flywheel', 'flywheel_bolts', 'flywheel', 'flywheel_ring_gear')], ['Rear oil seal', n('rear_seal', 'rear_main_seal')]], also: [['flywheel', 'While the flywheel is off, change the rear crank seal'], ['flywheel', 'Look at the gearbox input seal']] },
  { id: 'sump', name: 'Sump and oil pickup', find: 'oil pan strainer baffle', goal: [...n('sump', 'oil_pan_gasket_a', 'oil_pan_gasket_b'), ...n('pickup', 'oil_pickup_strainer', 'oil_strainer_gasket', 'oil_pan_baffle')], pages: ['D-6', 'D-7'], manual: [BATTERY, ...PAN, ['Oil strainer', n('pickup', 'oil_pickup_strainer', 'oil_strainer_gasket')], ['Baffle', n('pickup', 'oil_pan_baffle')]] },
  { id: 'oil_pump', name: 'Oil pump', find: 'oil pressure', goal: n('oil_pump', 'oil_pump_assembly', 'oil_pump_gasket'), pages: ['D-9', 'D-6', 'B-12'], manual: [BATTERY, COOLANT, ...BELT, ...PAN, ['Oil strainer', n('pickup', 'oil_pickup_strainer', 'oil_strainer_gasket')], ['Alternator', n('alternator', 'alternator')], ['Air conditioning compressor and its bracket'], ['Pulley lock bolt', n('crank_sprocket', 'crank_pulley_bolt')], ['Timing belt pulley', n('crank_sprocket', 'crank_timing_pulley')], ['Oil pump', n('oil_pump', 'oil_pump_assembly', 'oil_pump_gasket')]] },
  { id: 'rings_bearings', name: 'Piston rings and bearings', find: 'rebuild bottom end crank rods', goal: [...n('piston_strip', 'piston_ring_top', 'piston_ring_second', 'piston_ring_oil', 'rod_bearings'), ...n('crank', 'main_bearings_lower', 'main_bearings_upper', 'thrust_bearings')], pages: ['B-43', 'B-45', 'B-46', 'B-47'], engineOut: true, says: 'The manual does this with the engine out, on a stand, as part of a full strip (B-34 to B-47). It has no shorter list.' },
  { id: 'full', name: 'Full strip', find: 'everything rebuild engine out', goal: 'all', pages: ['B-34', 'B-37', 'B-38', 'B-40', 'B-43', 'B-45'], engineOut: true, says: 'All 45 steps of the 3D guide, in its order. The order follows the manual for an engine on a stand.' },
];

// Which parts the sources say to renew. [step, start of the note, part id or a name for a part without a record, nodes that open the joint, only: the note sets a condition]
export const RENEW = [
  ['exhaust', 'New manifold gaskets', 'exhaust_manifold_gasket', n('exhaust', 'exhaust_manifold_gasket')],
  ['water_side', 'New O-ring on the bypass pipe', 'Inlet pipe gasket', n('water_side', 'water_inlet_pipe')], ['water_side', 'New O-ring on the bypass pipe', 'Bypass pipe O-ring', n('water_side', 'water_inlet_pipe', 'water_bypass_pipe')],
  ['cas', 'Fit a new O-ring', 'cam_angle_sensor_oring', n('cas', 'cam_angle_sensor')], ['intake', 'New manifold gasket', 'intake_manifold_gasket', n('intake', 'intake_manifold')],
  ['throttle_strip', 'New gaskets for the throttle body', 'throttle_body_gasket', n('throttle_strip', 'throttle_body')], ['throttle_strip', 'New gaskets for the throttle body', 'Air valve gasket', n('throttle_strip', 'air_valve')], ['throttle_strip', 'New gaskets for the throttle body', 'Idle valve gasket', n('throttle_strip', 'idle_air_control_valve')],
  ['fuel_strip', 'New injector O-rings', 'injector_seals_upper', n('fuel_strip', 'fuel_injectors')], ['fuel_strip', 'New injector O-rings', 'injector_seals_lower', n('fuel_strip', 'fuel_injectors')],
  ['oil_filter', 'New drain plug gasket', 'oil_drain_washer', n('oil_filter', 'oil_drain_plug')], ['rear_water', 'New outlet gasket', 'Rear water outlet gasket', n('rear_water', 'rear_water_outlet_cover')], ['rear_water', 'New washer under', 'Temperature sensor washer', n('rear_water', 'coolant_temp_sensor')],
  ['plugs', 'New O-ring on the dipstick pipe', 'Dipstick pipe O-ring', n('plugs', 'dipstick_tube')], ['cam_cover', 'Fit a genuine cover gasket', 'cam_cover_gasket', n('cam_cover', 'cam_cover_gasket')],
  ['timing_belt', 'Replace the belt if there is any oil', 'timing_belt', n('timing_belt', 'timing_belt'), 1], ['tensioner', 'Measure the free length', 'tensioner_spring', n('tensioner', 'tensioner_spring'), 1], ['crank_sprocket', 'If the centre bolt has been out', 'crank_pulley_bolt', n('crank_sprocket', 'crank_pulley_bolt')],
  ['camshafts', 'Fit new camshaft oil seals', 'cam_seals', n('camshafts', 'cam_seals')], ['lifters', 'Press the plunger by hand. If it moves', 'hydraulic_lifters', n('lifters', 'hydraulic_lifters'), 1],
  ['seal_plate', 'New O-ring for the thermostat housing', 'thermostat_housing_oring', n('seal_plate', 'thermostat_case', 'thermostat_housing_oring')], ['seal_plate', 'New thermostat gasket', 'thermostat_gasket', n('seal_plate', 'thermostat_housing', 'thermostat')],
  ['head_off', 'The head gasket is marked', 'head_gasket', n('head_off', 'cylinder_head')], ['valve_springs', 'While the head is apart', 'valve_stem_seals', n('guides', 'valve_stem_seals')],
  ['flywheel', 'If the old sealant', 'flywheel_bolts', n('flywheel', 'flywheel_bolts'), 1], ['sump', 'New end gaskets', 'oil_pan_gasket_a', n('sump', 'oil_pan')], ['sump', 'New end gaskets', 'oil_pan_gasket_b', n('sump', 'oil_pan')], ['sump', 'The baffle is glued too', 'oil_pan_baffle', n('pickup', 'oil_pan_baffle'), 1],
  ['pickup', 'New strainer gasket', 'oil_strainer_gasket', n('pickup', 'oil_pickup_strainer')], ['water_pump', 'The gaskets are marked', 'water_pump_gasket', n('water_pump', 'water_pump')], ['water_pump', 'Do not take the pump apart', 'water_pump', n('water_pump', 'water_pump'), 1],
  ['oil_pump', 'New gasket and new front oil seal', 'oil_pump_gasket', n('oil_pump', 'oil_pump_assembly')], ['oil_pump', 'New gasket and new front oil seal', 'front_main_seal', n('oil_pump', 'oil_pump_assembly')], ['oil_pump_strip', 'The oil seal is marked', 'front_main_seal', n('oil_pump_strip', 'front_main_seal')], ['rear_seal', 'New oil seal', 'rear_main_seal', n('rear_seal', 'rear_main_seal')],
  ['piston_strip', 'A new piston needs new rings', 'piston_ring_top', n('piston_strip', 'piston_ring_top'), 1], ['piston_strip', 'A new piston needs new rings', 'piston_ring_second', n('piston_strip', 'piston_ring_second'), 1], ['piston_strip', 'A new piston needs new rings', 'piston_ring_oil', n('piston_strip', 'piston_ring_oil'), 1],
  ['crank', 'Replace bearings that are peeling', 'main_bearings_upper', n('crank', 'main_bearings_upper'), 1], ['crank', 'Replace bearings that are peeling', 'main_bearings_lower', n('crank', 'main_bearings_lower'), 1],
];
// Notes marked "replace" that are advice about a choice or a method, not one more part for the list. They stay with their step.
export const NOT_LISTED = [['water_side', 'The long pipe seals'], ['cas', 'Always fit a new O-ring'], ['throttle_strip', 'Have a new throttle body gasket'], ['fuel_strip', 'Fit new injector seals'], ['rear_water', 'The hoses behind the head'], ['plugs', 'Check the O-ring on the dipstick'], ['timing_belt', 'If the belt is still too slack'], ['camshafts', 'Factory method for new cam seals'], ['head_off', 'Genuine or pattern gasket'], ['guides', 'Use genuine Mazda stem seals'], ['flywheel', 'While the flywheel is off'], ['flywheel', 'Remove all old sealant'], ['pickup', 'Do not leave out the small gasket'], ['water_pump', 'Replace the pump whenever'], ['rods', 'If side clearance is over']];

// Scan leaves of manual pages that no record in parts.json cites. Each was opened and read for this page.
export const LEAF = { 'B-17': 43, 'B-18': 44, 'B-24': 50, 'B-26': 52, 'B-27': 53, 'D-7': 123, 'F-117': 260 };

// ---------- the logic ----------
const at = new Map(STEPS.map((s, i) => [s.id, i])), split = k => k.split(':'), stepOf = k => at.get(split(k)[0]), partOf = k => split(k)[1];
const nodesOf = STEPS.flatMap(s => [...new Set(s.parts.map(p => p.id))].map(id => `${s.id}:${id}`));
// the needs of one node after the corrections: [{ node, why, fix }]
const table = new Map();
export function needsOf(node, raw) {
  if (!raw && table.has(node)) return table.get(node);
  let list = (NEEDS[node] || '').split(', ').filter(Boolean).map(t => { const [why, k] = t.split(' '); return { node: k, why }; });
  if (!raw) for (const f of FIXES) if (f.swap ? list.some(x => f.swap.includes(x.node)) && !f.swap.includes(node) : f.nodes.includes(node)) { if (f.swap) list = list.filter(x => !f.swap.includes(x.node)); const adds = (f.add || []).filter(a => a !== node && !(f.swap && list.some(x => x.node === a))); list = list.filter(x => !(f.drop || []).some(d => d === x.node || (d.endsWith(':*') && x.node.startsWith(d.slice(0, -1))))); for (const a of adds) { const had = list.find(x => x.node === a); if (had) had.fix ??= f; else list.push({ node: a, why: 'fix', fix: f }); } }
  if (!raw) table.set(node, list); return list;
}
export function closure(goal, raw) { const seen = new Map(), todo = goal.map(k => [k, null]); while (todo.length) { const [k, by] = todo.shift(); if (seen.has(k)) { if (by) seen.get(k).push(by); continue; } seen.set(k, by ? [by] : []); for (const x of needsOf(k, raw)) todo.push([x.node, { node: k, why: x.why, fix: x.fix }]); } return seen; }
// Where a part ends up in your hand: the step that takes it off the engine, or, if it leaves on a bigger part, the step that takes it off that.
export function goalFor(id) { const mine = nodesOf.filter(k => partOf(k) === id); if (!mine.length) return null; const rides = needsOf(mine[0], true).some(x => x.why === 'with' && x.node.startsWith(split(mine[0])[0] + ':') && mine.length > 1 && !needsOf(x.node, true).some(y => y.node === mine[0] && y.why === 'with')); return [rides ? mine.at(-1) : mine[0]]; }
export const jobOf = key => JOBS.find(j => j.id === key) || null;
export const jobFor = part => { const k = goalFor(part)?.[0]; return k ? JOBS.find(j => j.goal !== 'all' && j.goal.includes(k)) || null : null; };
// key: a job id, or 'part:<id>'
export function plan(key) {
  const part = key.startsWith('part:') ? key.slice(5) : null, job = part ? null : jobOf(key), goal = part ? goalFor(part) : job?.goal === 'all' ? nodesOf : job?.goal; if (!goal) return null;
  const found = closure(goal); for (const [k, list] of Object.entries(FREE)) if (found.has(k)) for (const x of list) if (!found.has(x)) found.set(x, [{ node: k, why: 'free' }]);
  const rank = new Map(); if (job?.manual) job.manual.forEach(([, list], i) => (list || []).forEach(k => { const s = split(k)[0]; if (!rank.has(s)) rank.set(s, i); }));
  const ids = [...new Set([...found.keys()].map(k => split(k)[0]))].sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0) || at.get(a) - at.get(b));
  const rows = ids.map(id => { const s = STEPS[at.get(id)], all = [...new Set(s.parts.map(p => p.id))], parts = all.filter(p => found.has(`${id}:${p}`)); return { id, i: at.get(id), parts, left: all.filter(p => !parts.includes(p)), goal: parts.some(p => goal.includes(`${id}:${p}`)), small: parts.every(p => SMALL.includes(`${id}:${p}`)), why: reasons(id, parts, found) }; });
  const inside = JOBS.filter(j => j.manual && j !== job && j.goal.every(k => found.has(k))), used = FIXES.filter(f => f.swap ? [...found.keys()].some(k => needsOf(k).some(x => x.fix === f)) : f.nodes.some(k => found.has(k)));
  const car = new Map(); for (const c of CAR) if (c.when.some(k => found.has(k))) for (const t of c.items) car.set(t, [...(car.get(t) || []), c.page]);
  return { key, job, part, goal, nodes: found, rows, basis: job?.manual ? 'manual' : 'model', car: [...car].map(([text, pages]) => ({ text, pages })), inside, fixes: used };
}
// why a step is on the list: the parts of later steps that wait for it
function reasons(id, parts, found) { const out = new Map(); for (const p of parts) for (const b of found.get(`${id}:${p}`)) { const [s, q] = split(b.node); if (s === id) continue; const k = s + ':' + (b.fix?.id || b.why); if (!out.has(k)) out.set(k, { step: s, i: at.get(s), why: b.why, fix: b.fix || null, blocks: [], parts: [] }); const o = out.get(k); if (!o.blocks.includes(p)) o.blocks.push(p); if (!o.parts.includes(q)) o.parts.push(q); } return [...out.values()].sort((a, b) => a.i - b.i); }
export const renewals = p => RENEW.filter(([, , , open]) => open.some(k => p.nodes.has(k))).filter((r, i, all) => all.findIndex(q => q[2] === r[2]) === i).map(([step, text, what, , only]) => ({ step, text, what, only: !!only }));
export const allNodes = nodesOf;
