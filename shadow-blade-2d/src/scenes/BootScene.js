import Phaser from 'phaser';
import { HERO_SUITS } from '../rules/gameState.js';

export const gameBus = new Phaser.Events.EventEmitter();

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.load.spritesheet('tiles', './assets/platformer/Tilemap/tilemap_packed.png', {
      frameWidth: 18,
      frameHeight: 18,
    });
    this.load.spritesheet('chars', './assets/platformer/Tilemap/tilemap-characters_packed.png', {
      frameWidth: 24,
      frameHeight: 24,
    });
    this.load.spritesheet('bg_tiles', './assets/platformer/Tilemap/tilemap-backgrounds_packed.png', {
      frameWidth: 24,
      frameHeight: 24,
    });

    this.load.image('fx_spark', './assets/effects/spark_04.png');
    this.load.image('fx_star', './assets/effects/star_07.png');
    this.load.image('fx_light', './assets/effects/light_01.png');
    this.load.image('fx_smoke', './assets/effects/smoke_02.png');
  }

  create() {
    for (const suit of HERO_SUITS) {
      if (!this.anims.exists(`hero-walk-${suit.id}`)) {
        this.anims.create({
          key: `hero-walk-${suit.id}`,
          frames: this.anims.generateFrameNumbers('chars', { start: suit.frameStart, end: suit.frameStart + 1 }),
          frameRate: 8,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`hero-idle-${suit.id}`)) {
        this.anims.create({
          key: `hero-idle-${suit.id}`,
          frames: [{ key: 'chars', frame: suit.frameStart }],
          frameRate: 1,
        });
      }
    }

    if (!this.anims.exists('bot-blue')) {
      this.anims.create({
        key: 'bot-blue',
        frames: this.anims.generateFrameNumbers('chars', { start: 18, end: 20 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!this.anims.exists('bot-red')) {
      this.anims.create({
        key: 'bot-red',
        frames: this.anims.generateFrameNumbers('chars', { start: 15, end: 17 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    if (!this.anims.exists('bat-fly')) {
      this.anims.create({
        key: 'bat-fly',
        frames: this.anims.generateFrameNumbers('chars', { start: 24, end: 26 }),
        frameRate: 9,
        repeat: -1,
      });
    }
    if (!this.anims.exists('coin-spin')) {
      this.anims.create({
        key: 'coin-spin',
        frames: this.anims.generateFrameNumbers('tiles', { start: 151, end: 152 }),
        frameRate: 6,
        repeat: -1,
      });
    }
    if (!this.anims.exists('flag-wave')) {
      this.anims.create({
        key: 'flag-wave',
        frames: this.anims.generateFrameNumbers('tiles', { start: 111, end: 112 }),
        frameRate: 5,
        repeat: -1,
      });
    }

    gameBus.emit('boot:ready');
    this.scene.start('MenuScene');
  }
}
