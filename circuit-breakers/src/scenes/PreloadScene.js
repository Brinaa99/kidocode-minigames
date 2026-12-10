import Phaser from 'phaser';
import { preloadGameAssets, registerGameAnimations } from '../assets/AssetLoader.js';
import { gameBus } from '../config/gameConfig.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload() {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;

    const frame = this.add.rectangle(cx, cy, 320, 26, 0x151e2b).setStrokeStyle(2, 0x38bdf8, 0.7);
    const fill = this.add.rectangle(cx - 154, cy, 0, 16, 0x38bdf8).setOrigin(0, 0.5);
    const label = this.add
      .text(cx, cy - 30, 'INITIALIZING FACTORY SYSTEMS...', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#bae6fd',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val) => {
      fill.width = 308 * val;
    });

    this.load.once('complete', () => {
      frame.destroy();
      fill.destroy();
      label.destroy();
    });

    preloadGameAssets(this);
  }

  create() {
    registerGameAnimations(this);
    gameBus.emit('assets:ready');
    this.scene.start('MenuScene');
  }
}
