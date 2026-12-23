import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';

export class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(x, y, 'px_player_idle', 0);
    this.sprite.setScale(1.75);
    this.sprite.setDepth(20);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.body.setSize(42, 24);
    this.sprite.body.setOffset(19, 28);
    this.sprite.body.setDrag(PLAYER_CONFIG.drag, PLAYER_CONFIG.drag);
    this.sprite.body.setMaxVelocity(PLAYER_CONFIG.speed, PLAYER_CONFIG.speed);

    this.invulnerableUntil = 0;
    this.stateLockUntil = 0;
    this.lastBubbleAt = 0;
    this.lastSwimSfxAt = 0;
    this.spawnPoint = { x, y };

    this.ensureAnims();
    this.sprite.play('px_diver_idle');
  }

  ensureAnims() {
    const anims = this.scene.anims;
    if (!anims.exists('px_diver_idle')) {
      anims.create({
        key: 'px_diver_idle',
        frames: anims.generateFrameNumbers('px_player_idle', { start: 0, end: 5 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!anims.exists('px_diver_swim')) {
      anims.create({
        key: 'px_diver_swim',
        frames: anims.generateFrameNumbers('px_player_swim', { start: 0, end: 6 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (!anims.exists('px_diver_fast')) {
      anims.create({
        key: 'px_diver_fast',
        frames: anims.generateFrameNumbers('px_player_fast', { start: 0, end: 4 }),
        frameRate: 11,
        repeat: -1,
      });
    }
    if (!anims.exists('px_diver_hurt')) {
      anims.create({
        key: 'px_diver_hurt',
        frames: anims.generateFrameNumbers('px_player_hurt', { start: 0, end: 4 }),
        frameRate: 10,
        repeat: 0,
      });
    }
    if (!anims.exists('px_bubbles_rise')) {
      anims.create({
        key: 'px_bubbles_rise',
        frames: anims.generateFrameNumbers('px_bubbles', { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }
  }

  setCheckpoint(x, y) {
    this.spawnPoint = { x, y };
  }

  playAction(type, durationMs = 360) {
    this.stateLockUntil = this.scene.time.now + durationMs;
    if (type === 'victory') {
      this.sprite.play('px_diver_fast', true);
      this.scene.tweens.add({
        targets: this.sprite,
        y: this.sprite.y - 16,
        yoyo: true,
        duration: 240,
        repeat: 2,
      });
    }
  }

  reactToObstacle(sourceX, sourceY) {
    const now = this.scene.time.now;
    if (now < this.invulnerableUntil) return false;
    this.invulnerableUntil = now + PLAYER_CONFIG.invulnMs;
    this.stateLockUntil = now + 520;
    audioManager.playSfx('wrong', { throttleMs: 250 });
    this.sprite.play('px_diver_hurt', true);

    const dx = this.sprite.x - sourceX;
    const dy = this.sprite.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.sprite.setVelocity((dx / len) * 260, (dy / len) * 220);

    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.45,
      yoyo: true,
      repeat: 4,
      duration: 110,
      onComplete: () => this.sprite.setAlpha(1),
    });
    return true;
  }

  update(time, inputVec, frozen = false) {
    const body = this.sprite.body;
    if (frozen) {
      body.setAcceleration(0, 0);
      body.setVelocity(0, 0);
      if (this.sprite.anims.currentAnim?.key !== 'px_diver_idle') {
        this.sprite.play('px_diver_idle', true);
      }
      return;
    }

    const vx = inputVec.x;
    const vy = inputVec.y;
    const moving = Math.hypot(vx, vy) > 0.1;

    if (moving) {
      const len = Math.hypot(vx, vy);
      const nx = vx / len;
      const ny = vy / len;
      body.setAcceleration(nx * PLAYER_CONFIG.accel, ny * PLAYER_CONFIG.accel);
      if (nx < -0.1) this.sprite.setFlipX(true);
      else if (nx > 0.1) this.sprite.setFlipX(false);

      const tilt = Phaser.Math.Clamp(ny * 0.2, -0.22, 0.22);
      this.sprite.setRotation(this.sprite.flipX ? -tilt : tilt);

      if (time > this.stateLockUntil) {
        this.sprite.play('px_diver_swim', true);
      }

      if (time - this.lastBubbleAt > 260) {
        this.lastBubbleAt = time;
        this.spawnTrailBubble();
      }
      if (time - this.lastSwimSfxAt > 420) {
        this.lastSwimSfxAt = time;
        audioManager.playSfx('swim', { throttleMs: 360, rate: 0.95 + Math.random() * 0.15 });
      }
    } else {
      body.setAcceleration(0, 0);
      this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, 0, 0.12));
      if (time > this.stateLockUntil) {
        this.sprite.play('px_diver_idle', true);
      }
    }
  }

  spawnTrailBubble() {
    const offset = this.sprite.flipX ? 28 : -28;
    const b = this.scene.add.sprite(this.sprite.x + offset, this.sprite.y - 4, 'px_bubbles', 0);
    b.setScale(1.1);
    b.setDepth(18);
    b.play('px_bubbles_rise');
    this.scene.tweens.add({
      targets: b,
      y: b.y - 52,
      alpha: 0,
      duration: 680,
      onComplete: () => b.destroy(),
    });
  }
}
