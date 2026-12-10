/**
 * Centralized asset loader & animation registrar.
 * Paths and frame dimensions match public/assets/manifest.json verbatim.
 */

export function preloadGameAssets(scene) {
  // Custom 4-directional player robot spritesheet (64x64 frames, 2 cols x 4 rows)
  scene.load.spritesheet('robot_player', 'assets/custom/robot_player_sheet.png', {
    frameWidth: 64,
    frameHeight: 64,
  });

  // Factory spritesheets (16x16 native animations)
  scene.load.spritesheet('coin_spin_sheet', 'assets/factory/animations/coin_spin_sheet.png', {
    frameWidth: 16,
    frameHeight: 16,
  });
  scene.load.spritesheet('robot_walker_npc', 'assets/factory/animations/robot_walk_sheet.png', {
    frameWidth: 16,
    frameHeight: 16,
  });
  scene.load.spritesheet('drone_fly_sheet', 'assets/factory/animations/drone_fly_sheet.png', {
    frameWidth: 16,
    frameHeight: 16,
  });
  scene.load.spritesheet('alarm_light_sheet', 'assets/factory/animations/alarm_light_sheet.png', {
    frameWidth: 16,
    frameHeight: 16,
  });

  // Factory PNG/x4 crisp 64x64 tiles & props
  const x4Images = [
    ['floor_panel', 'assets/factory/PNG/x4/background/panel_bg.png'],
    ['floor_grate', 'assets/factory/PNG/x4/background/grate_bg.png'],
    ['floor_brick', 'assets/factory/PNG/x4/background/brick_bg.png'],
    ['wall_steel_block', 'assets/factory/PNG/x4/terrain/steel_block.png'],
    ['wall_steel_center', 'assets/factory/PNG/x4/terrain/steel_center.png'],
    ['wall_steel_top', 'assets/factory/PNG/x4/terrain/steel_top.png'],
    ['wall_tech_block', 'assets/factory/PNG/x4/terrain/tech_block.png'],
    ['wall_tech_center', 'assets/factory/PNG/x4/terrain/tech_center.png'],
    ['wall_concrete_block', 'assets/factory/PNG/x4/terrain/concrete_block.png'],
    ['crate_metal', 'assets/factory/PNG/x4/gadgets/metal_crate.png'],
    ['crate_wood', 'assets/factory/PNG/x4/gadgets/wood_crate.png'],
    ['steel_block_gadget', 'assets/factory/PNG/x4/gadgets/steel_block.png'],
    ['conveyor_mid_0', 'assets/factory/PNG/x4/conveyor/belt_mid_0.png'],
    ['conveyor_mid_1', 'assets/factory/PNG/x4/conveyor/belt_mid_1.png'],
    ['conveyor_left_0', 'assets/factory/PNG/x4/conveyor/belt_left_0.png'],
    ['conveyor_left_1', 'assets/factory/PNG/x4/conveyor/belt_left_1.png'],
    ['conveyor_right_0', 'assets/factory/PNG/x4/conveyor/belt_right_0.png'],
    ['conveyor_right_1', 'assets/factory/PNG/x4/conveyor/belt_right_1.png'],
    ['item_energy_cell', 'assets/factory/PNG/x4/collectibles/energy_cell.png'],
    ['item_battery', 'assets/factory/PNG/x4/collectibles/battery.png'],
    ['item_gear_coin', 'assets/factory/PNG/x4/collectibles/gear_coin.png'],
    ['item_keycard', 'assets/factory/PNG/x4/collectibles/keycard.png'],
    ['station_teleporter', 'assets/factory/PNG/x4/gadgets/teleporter.png'],
    ['station_button_up', 'assets/factory/PNG/x4/gadgets/button_up.png'],
    ['station_button_pressed', 'assets/factory/PNG/x4/gadgets/button_pressed.png'],
    ['checkpoint_off', 'assets/factory/PNG/x4/gadgets/checkpoint_off.png'],
    ['checkpoint_on', 'assets/factory/PNG/x4/gadgets/checkpoint_on.png'],
    ['door_closed', 'assets/factory/PNG/x4/doors/door_closed.png'],
    ['door_locked', 'assets/factory/PNG/x4/doors/door_locked.png'],
    ['door_open', 'assets/factory/PNG/x4/doors/door_open.png'],
    ['exit_sign', 'assets/factory/PNG/x4/doors/exit_sign.png'],
    ['gear_large', 'assets/factory/PNG/x4/machinery/gear_large.png'],
    ['gear_small', 'assets/factory/PNG/x4/machinery/gear_small.png'],
    ['control_panel', 'assets/factory/PNG/x4/machinery/control_panel.png'],
    ['monitor', 'assets/factory/PNG/x4/machinery/monitor.png'],
    ['generator', 'assets/factory/PNG/x4/machinery/generator.png'],
    ['vent_fan', 'assets/factory/PNG/x4/machinery/vent_fan.png'],
    ['pipe_h', 'assets/factory/PNG/x4/machinery/pipe_h.png'],
    ['pipe_v', 'assets/factory/PNG/x4/machinery/pipe_v.png'],
    ['pipe_corner_tl', 'assets/factory/PNG/x4/machinery/pipe_corner_tl.png'],
    ['pipe_corner_tr', 'assets/factory/PNG/x4/machinery/pipe_corner_tr.png'],
    ['pipe_valve', 'assets/factory/PNG/x4/machinery/pipe_valve.png'],
    ['ceiling_lamp', 'assets/factory/PNG/x4/lights/ceiling_lamp.png'],
    ['alarm_light_on', 'assets/factory/PNG/x4/lights/alarm_light_on.png'],
    ['alarm_light_off', 'assets/factory/PNG/x4/lights/alarm_light_off.png'],
    ['hazard_stripes', 'assets/factory/PNG/x4/hazards/hazard_stripes.png'],
    ['warning_sign', 'assets/factory/PNG/x4/hazards/warning_sign.png'],
    ['prop_robot_arm', 'assets/factory/PNG/x4/props/robot_arm.png'],
    ['prop_blueprint', 'assets/factory/PNG/x4/props/blueprint.png'],
    ['prop_toolbox', 'assets/factory/PNG/x4/props/toolbox.png'],
  ];

  x4Images.forEach(([key, path]) => {
    scene.load.image(key, path);
  });

  // Kenney Particle Pack (PNG Transparent)
  const fxImages = [
    ['fx_spark_1', 'assets/effects/PNG (Transparent)/spark_01.png'],
    ['fx_spark_4', 'assets/effects/PNG (Transparent)/spark_04.png'],
    ['fx_light_1', 'assets/effects/PNG (Transparent)/light_01.png'],
    ['fx_light_2', 'assets/effects/PNG (Transparent)/light_02.png'],
    ['fx_smoke_2', 'assets/effects/PNG (Transparent)/smoke_02.png'],
    ['fx_star_7', 'assets/effects/PNG (Transparent)/star_07.png'],
    ['fx_circle_2', 'assets/effects/PNG (Transparent)/circle_02.png'],
  ];

  fxImages.forEach(([key, path]) => {
    scene.load.image(key, path);
  });

  // Kenney UI crosshair used as crisp orientation target marker
  scene.load.image('ui_crosshair_blue', 'assets/ui/PNG/Blue/Double/crosshair_color_b.png');
}

export function registerGameAnimations(scene) {
  const safeCreate = (config) => {
    if (!scene.anims.exists(config.key)) {
      scene.anims.create(config);
    }
  };

  // Player 4-directional walk & idle animations
  safeCreate({
    key: 'robot-idle-south',
    frames: [{ key: 'robot_player', frame: 0 }],
    frameRate: 1,
  });
  safeCreate({
    key: 'robot-walk-south',
    frames: scene.anims.generateFrameNumbers('robot_player', { start: 0, end: 1 }),
    frameRate: 8,
    repeat: -1,
  });

  safeCreate({
    key: 'robot-idle-north',
    frames: [{ key: 'robot_player', frame: 2 }],
    frameRate: 1,
  });
  safeCreate({
    key: 'robot-walk-north',
    frames: scene.anims.generateFrameNumbers('robot_player', { start: 2, end: 3 }),
    frameRate: 8,
    repeat: -1,
  });

  safeCreate({
    key: 'robot-idle-east',
    frames: [{ key: 'robot_player', frame: 4 }],
    frameRate: 1,
  });
  safeCreate({
    key: 'robot-walk-east',
    frames: scene.anims.generateFrameNumbers('robot_player', { start: 4, end: 5 }),
    frameRate: 8,
    repeat: -1,
  });

  safeCreate({
    key: 'robot-idle-west',
    frames: [{ key: 'robot_player', frame: 6 }],
    frameRate: 1,
  });
  safeCreate({
    key: 'robot-walk-west',
    frames: scene.anims.generateFrameNumbers('robot_player', { start: 6, end: 7 }),
    frameRate: 8,
    repeat: -1,
  });

  // Conveyor animations from PNG/x4 pairs
  safeCreate({
    key: 'conveyor-mid',
    frames: [{ key: 'conveyor_mid_0' }, { key: 'conveyor_mid_1' }],
    frameRate: 6,
    repeat: -1,
  });
  safeCreate({
    key: 'conveyor-left',
    frames: [{ key: 'conveyor_left_0' }, { key: 'conveyor_left_1' }],
    frameRate: 6,
    repeat: -1,
  });
  safeCreate({
    key: 'conveyor-right',
    frames: [{ key: 'conveyor_right_0' }, { key: 'conveyor_right_1' }],
    frameRate: 6,
    repeat: -1,
  });

  // Factory ambient animations
  safeCreate({
    key: 'coin-spin',
    frames: scene.anims.generateFrameNumbers('coin_spin_sheet', { start: 0, end: 3 }),
    frameRate: 7,
    repeat: -1,
  });
  safeCreate({
    key: 'npc-walk',
    frames: scene.anims.generateFrameNumbers('robot_walker_npc', { start: 0, end: 1 }),
    frameRate: 5,
    repeat: -1,
  });
  safeCreate({
    key: 'drone-fly',
    frames: scene.anims.generateFrameNumbers('drone_fly_sheet', { start: 0, end: 1 }),
    frameRate: 10,
    repeat: -1,
  });
  safeCreate({
    key: 'alarm-blink',
    frames: scene.anims.generateFrameNumbers('alarm_light_sheet', { start: 0, end: 1 }),
    frameRate: 3,
    repeat: -1,
  });
}
