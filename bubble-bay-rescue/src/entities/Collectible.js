import { audioManager } from '../systems/AudioManager.js';

export class Collectible {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.collected = false;
    this.bonus = Boolean(def.bonus);

    const key = this.bonus ? 'pearl_gold' : 'pearl';
    this.sprite = scene.physics.add.image(def.x, def.y, key).setScale(2.6);
    this.sprite.setDepth(14);
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setCircle(7, 0, 0);
    this.sprite.setData('collectible', this);

    scene.tweens.add({
      targets: this.sprite,
      y: def.y - 8,
      duration: 1100 + Math.random() * 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(combo = 0) {
    if (this.collected) return false;
    this.collected = true;
    audioManager.playSfx('pearl', { throttleMs: 55, combo, rate: this.bonus ? 1.25 : 1.0 });

    const { x, y } = this.sprite;
    this.sprite.disableBody(true, true);

    // Sparkle pop
    const txt = this.scene.add
      .text(x, y - 10, this.bonus ? '+2' : '+1', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif',
        fontSize: this.bonus ? '22px' : '18px',
        fontStyle: 'bold',
        color: this.bonus ? '#ffe066' : '#ffffff',
        stroke: '#163b50',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(28);

    this.scene.tweens.add({
      targets: txt,
      y: y - 48,
      alpha: 0,
      duration: 620,
      onComplete: () => txt.destroy(),
    });

    return true;
  }
}
