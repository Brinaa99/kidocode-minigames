import { audioManager } from '../systems/AudioManager.js';

export class CoralGate {
  constructor(scene, def, wallGroup) {
    this.scene = scene;
    this.def = def;
    this.id = def.id;
    this.isOpen = false;
    this.bubbles = [];

    // Invisible crisp physics blocker spanning the water column
    this.blocker = scene.add.rectangle(def.x, 350, 44, 580, 0x000000, 0);
    scene.physics.add.existing(this.blocker, true);
    wallGroup.add(this.blocker);

    // Top & bottom pixel-art coral rock pillars (crisp 16-bit style)
    this.topCap = scene.add.image(def.x, 86, 'reef_ledge').setDisplaySize(90, 30).setDepth(14);
    this.botCap = scene.add.image(def.x, 636, 'reef_ledge').setDisplaySize(90, 30).setDepth(14);

    // Shimmering vertical pixel bubble curtain
    this.curtain = scene.add.graphics().setDepth(12);
    this.curtain.fillStyle(0x6ee8f5, 0.2);
    this.curtain.fillRect(def.x - 14, 102, 28, 520);
    this.curtain.lineStyle(3, 0x9ef5ff, 0.75);
    this.curtain.strokeRect(def.x - 14, 102, 28, 520);

    for (let y = 135; y <= 585; y += 64) {
      const b = scene.add.sprite(def.x + (y % 128 === 7 ? -4 : 4), y, 'px_bubbles', 0).setScale(1.4).setAlpha(0.85).setDepth(13);
      if (scene.anims.exists('px_bubbles_rise')) b.play('px_bubbles_rise');
      this.bubbles.push(b);
    }

    // Center glowing pixel lock orb
    this.lockOrb = scene.add.image(def.x, 360, 'pearl_gold').setScale(3.1).setDepth(15);
    scene.tweens.add({
      targets: this.lockOrb,
      scale: { from: 0.92, to: 1.1 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    audioManager.playSfx('gate', { throttleMs: 120 });

    if (this.blocker?.body) {
      this.blocker.body.enable = false;
    }

    // Pop the bubble curtain & lock orb smoothly
    this.scene.tweens.add({
      targets: [this.curtain, this.lockOrb],
      alpha: 0,
      scaleX: 1.4,
      duration: 420,
      onComplete: () => {
        this.curtain.destroy();
        this.lockOrb.destroy();
      },
    });

    this.bubbles.forEach((b, idx) => {
      this.scene.tweens.killTweensOf(b);
      this.scene.tweens.add({
        targets: b,
        x: b.x + (idx % 2 === 0 ? -55 : 55),
        y: b.y - 65,
        scale: 0.75,
        alpha: 0,
        delay: idx * 35,
        duration: 480,
        onComplete: () => b.destroy(),
      });
    });
  }
}

export class MechanismPedestal {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.id = def.id;
    this.solved = false;

    this.container = scene.add.container(def.x, def.y);
    this.container.setDepth(14);

    this.ring = scene.add.circle(0, 0, 42, 0xffe066, 0.18);
    this.sprite = scene.add.image(0, 0, 'mech_pedestal').setScale(3.0);
    this.badge = scene.add
      .text(0, -56, 'Press SPACE', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff8dc',
        stroke: '#0b3954',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.container.add([this.ring, this.sprite, this.badge]);

    scene.tweens.add({
      targets: this.ring,
      scale: { from: 0.9, to: 1.18 },
      alpha: { from: 0.35, to: 0.12 },
      duration: 1000,
      yoyo: true,
      repeat: -1,
    });
  }

  setHighlight(near) {
    if (this.solved) {
      this.badge.setVisible(false);
      return;
    }
    this.badge.setVisible(near);
  }

  markSolved() {
    if (this.solved) return;
    this.solved = true;
    this.sprite.setTexture('mech_pedestal_done');
    this.ring.setFillStyle(0x4cd995, 0.25);
    this.badge.setVisible(false);
    audioManager.playSfx('switch', { throttleMs: 120 });
  }

  getPosition() {
    return { x: this.container.x, y: this.container.y };
  }
}

export class CheckpointBuoy {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.activated = false;
    this.sprite = scene.add.image(x, y, 'checkpoint_off').setScale(3.0).setDepth(12);
  }

  activate() {
    if (this.activated) return false;
    this.activated = true;
    this.sprite.setTexture('checkpoint_on');
    audioManager.playSfx('switch', { throttleMs: 150, rate: 1.15 });

    const label = this.scene.add
      .text(this.x, this.y - 54, 'Checkpoint!', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fff8dc',
        stroke: '#163b50',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(28);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 36,
      alpha: 0,
      duration: 1100,
      onComplete: () => label.destroy(),
    });
    return true;
  }
}

export class ExitPortal {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.unlocked = false;

    this.container = scene.add.container(x, y).setDepth(12);
    this.sprite = scene.add.image(0, 0, 'exit_portal').setScale(3.0);
    this.sprite.setAlpha(0.35);
    this.label = scene.add
      .text(0, -68, 'Rescue all friends first!', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff8dc',
        stroke: '#163b50',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.container.add([this.sprite, this.label]);

    scene.tweens.add({
      targets: this.sprite,
      angle: 360,
      duration: 4200,
      repeat: -1,
    });
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.sprite.setAlpha(1);
    this.label.setText('Swim here to finish!');
    this.scene.tweens.add({
      targets: this.sprite,
      scale: { from: 0.95, to: 1.12 },
      duration: 700,
      yoyo: true,
      repeat: -1,
    });
  }
}
