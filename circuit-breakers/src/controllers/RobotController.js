/**
 * Visual Robot Controller for Phaser PuzzleScene.
 * Syncs RobotState coordinates/orientation with animated sprites, directional
 * floor indicator, carried cargo badge, and Kenney particle bursts.
 */

import { DIRECTIONS } from '../config/levels.js';

const DIR_ANGLES = {
  [DIRECTIONS.EAST]: 0,
  [DIRECTIONS.SOUTH]: Math.PI / 2,
  [DIRECTIONS.WEST]: Math.PI,
  [DIRECTIONS.NORTH]: -Math.PI / 2,
};

const DIR_KEY = {
  [DIRECTIONS.SOUTH]: 'south',
  [DIRECTIONS.NORTH]: 'north',
  [DIRECTIONS.EAST]: 'east',
  [DIRECTIONS.WEST]: 'west',
};

export class RobotController {
  constructor(scene, gridToWorldFn, tileSize, audio) {
    this.scene = scene;
    this.gridToWorld = gridToWorldFn;
    this.tileSize = tileSize;
    this.audio = audio;

    this.container = scene.add.container(0, 0).setDepth(30);

    // Subtle soft glow under robot
    this.shadowGlow = scene.add
      .image(0, 8, 'fx_light_1')
      .setTint(0x38bdf8)
      .setAlpha(0.32)
      .setScale((tileSize * 1.15) / 512)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Directional beacon arrow on the floor so facing direction is unmistakable
    this.dirPointer = scene.add.container(0, 10);
    const arrowChevron = scene.add
      .triangle(tileSize * 0.41, 0, 0, -8, 13, 0, 0, 8, 0x38bdf8, 0.95)
      .setStrokeStyle(1.5, 0xe0f2fe, 1);
    const arrowRing = scene.add
      .circle(0, 0, tileSize * 0.36)
      .setStrokeStyle(1.5, 0x38bdf8, 0.45);
    this.dirPointer.add([arrowRing, arrowChevron]);

    // Main 4-directional animated robot sprite
    this.sprite = scene.add
      .sprite(0, -4, 'robot_player', 4)
      .setDisplaySize(tileSize * 0.88, tileSize * 0.88);

    // Carried Energy Cell indicator floating above Unit-01
    this.cargoBadge = scene.add
      .image(0, -tileSize * 0.46, 'item_energy_cell')
      .setDisplaySize(tileSize * 0.42, tileSize * 0.42)
      .setVisible(false);

    this.container.add([this.shadowGlow, this.dirPointer, this.sprite, this.cargoBadge]);
    this.currentDir = DIRECTIONS.EAST;
  }

  snapToState(robotState) {
    const pos = this.gridToWorld(robotState.x, robotState.y);
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.sprite);
    this.container.setPosition(pos.x, pos.y);
    this.sprite.clearTint();
    this.sprite.setScale((this.tileSize * 0.88) / 64);
    this.setDirection(robotState.dir, true);
    this.setCargo(Boolean(robotState.cargo));
  }

  setDirection(dir, immediate = false) {
    this.currentDir = dir;
    const animKey = `robot-idle-${DIR_KEY[dir]}`;
    this.sprite.play(animKey, true);
    const targetRot = DIR_ANGLES[dir] ?? 0;

    if (immediate) {
      this.dirPointer.setRotation(targetRot);
    } else {
      this.scene.tweens.add({
        targets: this.dirPointer,
        rotation: targetRot,
        duration: 130,
        ease: 'Sine.easeOut',
      });
    }
  }

  setCargo(hasCargo) {
    this.cargoBadge.setVisible(hasCargo);
    if (hasCargo) {
      this.scene.tweens.killTweensOf(this.cargoBadge);
      this.cargoBadge.y = -this.tileSize * 0.46;
      this.scene.tweens.add({
        targets: this.cargoBadge,
        y: -this.tileSize * 0.54,
        duration: 450,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  spawnSparkBurst(x, y, tint = 0x38bdf8, texture = 'fx_spark_4', count = 10) {
    const emitter = this.scene.add.particles(x, y, texture, {
      speed: { min: 45, max: 145 },
      scale: { start: 0.08, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: { min: 240, max: 460 },
      tint,
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(50);
    emitter.explode(count);
    this.scene.time.delayedCall(600, () => emitter.destroy());
  }

  async playStepEvents(events, robotState, stepDurationMs = 320) {
    for (const ev of events) {
      if (ev.type === 'MOVE') {
        this.audio.playMove();
        this.sprite.play(`robot-walk-${DIR_KEY[ev.dir]}`, true);
        const target = this.gridToWorld(ev.x, ev.y);
        await this.tweenPromise({
          targets: this.container,
          x: target.x,
          y: target.y,
          duration: Math.max(150, stepDurationMs * 0.72),
          ease: 'Quad.easeInOut',
        });
        this.sprite.play(`robot-idle-${DIR_KEY[ev.dir]}`, true);
      } else if (ev.type === 'CONVEYOR_SLIDE') {
        for (const hop of ev.hops) {
          this.audio.playConveyor();
          const target = this.gridToWorld(hop.x, hop.y);
          this.spawnSparkBurst(this.container.x, this.container.y + 10, 0xfacc15, 'fx_spark_1', 5);
          await this.tweenPromise({
            targets: this.container,
            x: target.x,
            y: target.y,
            duration: Math.max(130, stepDurationMs * 0.55),
            ease: 'Cubic.easeOut',
          });
        }
      } else if (ev.type === 'TURN') {
        this.audio.playTurn();
        this.setDirection(ev.dir, false);
        await this.tweenPromise({
          targets: this.sprite,
          y: -10,
          duration: 75,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      } else if (ev.type === 'PICK_UP') {
        this.audio.playPickup();
        this.setCargo(true);
        this.spawnSparkBurst(this.container.x, this.container.y - 6, 0x38bdf8, 'fx_spark_4', 14);
        await this.tweenPromise({
          targets: this.sprite,
          y: -14,
          duration: 120,
          yoyo: true,
          ease: 'Back.easeOut',
        });
      } else if (ev.type === 'DELIVER') {
        this.audio.playDeliver();
        this.setCargo(false);
        this.spawnSparkBurst(this.container.x, this.container.y, 0x4ade80, 'fx_star_7', 18);
        this.spawnSparkBurst(this.container.x, this.container.y, 0x38bdf8, 'fx_circle_2', 4);
        await this.tweenPromise({
          targets: this.sprite,
          y: -16,
          duration: 160,
          yoyo: true,
          ease: 'Back.easeOut',
        });
      } else if (ev.type === 'COLLIDE' || ev.type === 'ACTION_ERROR') {
        this.audio.playError();
        this.sprite.setTint(0xf87171);
        this.spawnSparkBurst(this.container.x, this.container.y, 0xef4444, 'fx_spark_1', 16);
        this.scene.cameras.main.shake(220, 0.008);
        const origX = this.container.x;
        await this.tweenPromise({
          targets: this.container,
          x: origX + 7,
          duration: 55,
          yoyo: true,
          repeat: 2,
          ease: 'Sine.easeInOut',
        });
        this.container.x = origX;
      }
    }
    this.setDirection(robotState.dir, true);
  }

  tweenPromise(config) {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        ...config,
        onComplete: () => resolve(),
      });
    });
  }

  destroy() {
    this.container.destroy();
  }
}
