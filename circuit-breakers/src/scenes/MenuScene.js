import Phaser from 'phaser';

/**
 * Animated retro-industrial factory diorama rendered behind Main Menu and Level Select.
 */
export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
    this.dioramaLayer = null;
    this.gears = [];
    this.npc = null;
    this.drone = null;
    this.smokeTimer = null;
  }

  create() {
    this.buildDiorama();

    this.onResize = () => {
      if (this.scene.isActive('MenuScene')) {
        this.buildDiorama();
      }
    };
    this.scale.on('resize', this.onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResize);
      if (this.smokeTimer) {
        this.smokeTimer.remove(false);
        this.smokeTimer = null;
      }
    });
  }

  buildDiorama() {
    if (this.dioramaLayer) {
      this.dioramaLayer.destroy(true);
    }
    if (this.smokeTimer) {
      this.smokeTimer.remove(false);
      this.smokeTimer = null;
    }
    this.gears = [];

    const { width, height } = this.scale;
    this.dioramaLayer = this.add.container(0, 0);

    const tile = 64;
    const cols = Math.ceil(width / tile) + 1;
    const rows = Math.ceil(height / tile) + 1;

    // 1. Background tiled factory panels & grate accent strip
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const key = r === rows - 2 || (r + c) % 5 === 0 ? 'floor_grate' : 'floor_panel';
        const bg = this.add
          .image(c * tile + tile / 2, r * tile + tile / 2, key)
          .setDisplaySize(tile, tile)
          .setAlpha(0.55);
        this.dioramaLayer.add(bg);
      }
    }

    // 2. Overhead steel girder & pipe run
    const topPipeY = tile * 0.65;
    for (let c = 0; c < cols; c += 1) {
      const wall = this.add
        .image(c * tile + tile / 2, tile * 0.4, 'wall_steel_center')
        .setDisplaySize(tile, tile)
        .setAlpha(0.75);
      const pipe = this.add
        .image(c * tile + tile / 2, topPipeY + 26, c % 4 === 2 ? 'pipe_valve' : 'pipe_h')
        .setDisplaySize(tile, tile)
        .setAlpha(0.82);
      this.dioramaLayer.add([wall, pipe]);

      if (c % 3 === 1) {
        const lamp = this.add
          .image(c * tile + tile / 2, tile * 1.15, 'ceiling_lamp')
          .setDisplaySize(tile, tile);
        const cone = this.add
          .image(c * tile + tile / 2, tile * 2.1, 'fx_light_1')
          .setScale(0.55)
          .setTint(0xfde68a)
          .setAlpha(0.24)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.dioramaLayer.add([lamp, cone]);
      }
    }

    // 3. Rotating industrial gears
    const gearPositions = [
      { x: width * 0.14, y: height * 0.34, key: 'gear_large', size: 96, speed: 0.45 },
      { x: width * 0.21, y: height * 0.42, key: 'gear_small', size: 58, speed: -0.8 },
      { x: width * 0.84, y: height * 0.3, key: 'gear_large', size: 96, speed: -0.4 },
      { x: width * 0.77, y: height * 0.38, key: 'gear_small', size: 60, speed: 0.75 },
    ];
    for (const g of gearPositions) {
      const sprite = this.add.image(g.x, g.y, g.key).setDisplaySize(g.size, g.size).setAlpha(0.72);
      this.dioramaLayer.add(sprite);
      this.gears.push({ sprite, speed: g.speed });
    }

    // 4. Lower floor platform & continuous animated conveyor line
    const floorY = height - tile * 0.5;
    const beltY = height - tile * 1.45;
    for (let c = 0; c < cols; c += 1) {
      const floorTile = this.add
        .image(c * tile + tile / 2, floorY, 'wall_tech_block')
        .setDisplaySize(tile, tile);
      this.dioramaLayer.add(floorTile);

      let beltAnim = 'conveyor-mid';
      if (c === 0) beltAnim = 'conveyor-left';
      else if (c === cols - 1) beltAnim = 'conveyor-right';

      const belt = this.add
        .sprite(c * tile + tile / 2, beltY + 14, 'conveyor_mid_0')
        .setDisplaySize(tile, tile)
        .play(beltAnim);
      this.dioramaLayer.add(belt);
    }

    // 5. Machinery props & blinking alarm lights
    const props = [
      { x: tile * 1.2, y: beltY - 12, key: 'generator' },
      { x: tile * 2.3, y: beltY - 12, key: 'control_panel' },
      { x: width - tile * 1.3, y: beltY - 12, key: 'station_teleporter' },
    ];
    for (const p of props) {
      const img = this.add.image(p.x, p.y, p.key).setDisplaySize(tile, tile);
      this.dioramaLayer.add(img);
    }

    const alarmLeft = this.add
      .sprite(tile * 0.8, tile * 1.5, 'alarm_light_sheet')
      .setDisplaySize(44, 44)
      .play('alarm-blink');
    const alarmRight = this.add
      .sprite(width - tile * 0.8, tile * 1.5, 'alarm_light_sheet')
      .setDisplaySize(44, 44)
      .play('alarm-blink');
    this.dioramaLayer.add([alarmLeft, alarmRight]);

    // 6. Patrolling robot & flying drone
    this.npc = this.add
      .sprite(width * 0.25, beltY - 10, 'robot_player', 4)
      .setDisplaySize(64, 64)
      .play('robot-walk-east');
    this.npcDir = 1;
    this.dioramaLayer.add(this.npc);

    this.drone = this.add
      .sprite(width * 0.72, height * 0.24, 'drone_fly_sheet')
      .setDisplaySize(48, 48)
      .play('drone-fly');
    this.dioramaLayer.add(this.drone);

    // 7. Moving Energy Cell on the conveyor
    this.beltCell = this.add
      .image(tile * 1.5, beltY - 6, 'item_energy_cell')
      .setDisplaySize(40, 40);
    this.dioramaLayer.add(this.beltCell);

    // 8. Periodic subtle steam puff from generator
    this.smokeTimer = this.time.addEvent({
      delay: 750,
      loop: true,
      callback: () => {
        if (!this.scene.isActive('MenuScene')) return;
        const puff = this.add
          .image(tile * 1.2, beltY - 40, 'fx_smoke_2')
          .setScale(0.06)
          .setAlpha(0.28)
          .setTint(0xcbd5e1);
        this.dioramaLayer.add(puff);
        this.tweens.add({
          targets: puff,
          y: puff.y - 68,
          x: puff.x + Phaser.Math.Between(-14, 18),
          scale: 0.16,
          alpha: 0,
          duration: 1400,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });
      },
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    const { width } = this.scale;

    for (const g of this.gears) {
      g.sprite.rotation += g.speed * dt;
    }

    if (this.npc) {
      this.npc.x += this.npcDir * 85 * dt;
      if (this.npc.x > width * 0.82) {
        this.npcDir = -1;
        this.npc.play('robot-walk-west', true);
      } else if (this.npc.x < width * 0.18) {
        this.npcDir = 1;
        this.npc.play('robot-walk-east', true);
      }
    }

    if (this.beltCell) {
      this.beltCell.x += 110 * dt;
      if (this.beltCell.x > width + 32) {
        this.beltCell.x = -32;
      }
    }

    if (this.drone) {
      this.drone.y += Math.sin(time * 0.003) * 18 * dt;
      this.drone.x = width * 0.72 + Math.cos(time * 0.0009) * 90;
    }
  }
}
