import Phaser from 'phaser';
import { audioManager } from '../systems/AudioManager.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    audioManager.attachScene(this);

    // Unlock audio on the very first user gesture anywhere on the page
    const unlockOnce = () => {
      audioManager.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    this.scene.start('PreloadScene');
  }
}
