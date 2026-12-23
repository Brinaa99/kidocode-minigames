import { CREATURE_SPECIES } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';

const SPECIES_TINT = {
  clownfish: 0xffa94d,
  blueTang: 0x66d9ff,
  greenFish: 0x69db7c,
  pinkFish: 0xff87ab,
  redSnapper: 0xff6b6b,
  eel: 0xd0bfff,
  turtle: 0x51cf66,
};

export class SeaCreature {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.id = def.id;
    this.rescued = false;
    this.species = CREATURE_SPECIES[def.species] || CREATURE_SPECIES.clownfish;

    if (!scene.anims.exists('px_fish_swim')) {
      scene.anims.create({
        key: 'px_fish_swim',
        frames: scene.anims.generateFrameNumbers('px_fish', { start: 0, end: 3 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!scene.anims.exists('px_pop_burst')) {
      scene.anims.create({
        key: 'px_pop_burst',
        frames: scene.anims.generateFrameNumbers('px_pop', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: 0,
      });
    }

    this.container = scene.add.container(def.x, def.y).setDepth(15);

    this.sprite = scene.add.sprite(0, 0, 'px_fish', 0).setScale(2.1);
    this.sprite.setTint(SPECIES_TINT[def.species] || 0xffa94d);
    this.sprite.play('px_fish_swim');

    this.cage = scene.add.image(0, 0, 'bubble_cage').setScale(2.6);

    this.promptTag = scene.add
      .text(0, -64, def.freeOnTouch ? 'SWIM HERE TO FREE!' : 'PRESS SPACE TO RESCUE!', {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#0d2638',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.container.add([this.sprite, this.cage, this.promptTag]);

    scene.tweens.add({
      targets: this.container,
      y: def.y - 10,
      duration: 1400 + Math.random() * 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  setHighlight(near) {
    if (this.rescued) {
      this.promptTag.setVisible(false);
      return;
    }
    this.promptTag.setVisible(near);
    this.cage.setScale(near ? 2.8 : 2.6);
  }

  rescue() {
    if (this.rescued) return false;
    this.rescued = true;
    this.promptTag.setVisible(false);
    audioManager.playSfx('rescue', { throttleMs: 120 });

    this.cage.setVisible(false);
    const pop = this.scene.add.sprite(this.container.x, this.container.y, 'px_pop', 0).setScale(2.2).setDepth(26);
    pop.play('px_pop_burst');
    pop.once('animationcomplete', () => pop.destroy());

    const thank = this.scene.add
      .text(this.container.x, this.container.y - 45, `${this.species.name} RESCUED!`, {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#0d2638',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.scene.tweens.add({
      targets: thank,
      y: thank.y - 50,
      alpha: 0,
      duration: 1400,
      onComplete: () => thank.destroy(),
    });

    this.scene.tweens.add({
      targets: this.sprite,
      scale: 2.5,
      yoyo: true,
      duration: 200,
      repeat: 2,
    });
    return true;
  }

  getPosition() {
    return { x: this.container.x, y: this.container.y };
  }
}
