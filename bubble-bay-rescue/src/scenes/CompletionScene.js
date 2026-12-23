import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { levelManager } from '../systems/LevelManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { uiOverlay } from '../ui/UiOverlay.js';

const CHEER_MESSAGES = [
  'Splendid swimming! You rescued your ocean friends!',
  'Super math explorer! Bubble Bay is brighter thanks to you!',
  'Splash-tastic job! Every sea creature is cheering for you!',
];

export class CompletionScene extends Phaser.Scene {
  constructor() {
    super('CompletionScene');
  }

  init(data) {
    this.stats = data || {
      levelId: 1,
      stars: 3,
      pearls: 0,
      totalPearls: 0,
      rescued: 1,
      totalCreatures: 1,
    };
  }

  create() {
    uiOverlay.clearHud();
    uiOverlay.closeModal();
    audioManager.attachScene(this);

    const lvl = levelManager.getLevel(this.stats.levelId);
    const nextId = levelManager.getNextLevelId(this.stats.levelId);

    // Bright celebration ocean backdrop
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x52e0ee, 0x52e0ee, 0x116d99, 0x116d99, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Celebratory rising bubbles
    this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        const bx = Phaser.Math.Between(80, GAME_WIDTH - 80);
        const b = this.add.image(bx, GAME_HEIGHT + 20, 'bubble_c').setScale(0.35 + Math.random() * 0.3);
        this.tweens.add({
          targets: b,
          y: -40,
          alpha: 0,
          duration: 3200,
          onComplete: () => b.destroy(),
        });
      },
    });

    // Storybook plaque
    const w = 620;
    const h = 470;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    const g = this.add.graphics();
    g.fillStyle(0x163b50, 1);
    g.fillRoundedRect(x, y + 10, w, h, 30);
    g.fillStyle(0xfff8e6, 1);
    g.fillRoundedRect(x, y, w, h, 30);
    g.lineStyle(5, 0x163b50, 1);
    g.strokeRoundedRect(x, y, w, h, 30);
    g.lineStyle(3, 0xf4c56b, 1);
    g.strokeRoundedRect(x + 12, y + 12, w - 24, h - 24, 22);

    this.add
      .text(GAME_WIDTH / 2, y + 54, nextId ? `Level ${lvl.id} Complete!` : 'Bubble Bay Saved!', {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#163b50',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, y + 96, lvl.name, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#1b6d8f',
      })
      .setOrigin(0.5);

    // 3 big animated stars
    for (let i = 0; i < 3; i++) {
      const sx = GAME_WIDTH / 2 + (i - 1) * 84;
      const sy = y + 168;
      const earned = i < this.stats.stars;
      const starG = this.add.graphics({ x: sx, y: sy });
      this.drawStar(starG, 0, 0, 32, earned ? 0xffc83d : 0xd0dce0);
      if (earned) {
        starG.setScale(0.2);
        this.tweens.add({
          targets: starG,
          scale: 1,
          delay: 180 + i * 200,
          duration: 380,
          ease: 'Back.easeOut',
        });
      }
    }

    // Stats strip
    this.add
      .text(
        GAME_WIDTH / 2,
        y + 244,
        `Sea Friends Rescued: ${this.stats.rescued} / ${this.stats.totalCreatures}     •     Pearls: ${this.stats.pearls} / ${this.stats.totalPearls}`,
        {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '19px',
          fontStyle: 'bold',
          color: '#163b50',
        }
      )
      .setOrigin(0.5);

    // Encouraging message
    const msg = CHEER_MESSAGES[(lvl.id - 1) % CHEER_MESSAGES.length];
    this.add
      .text(GAME_WIDTH / 2, y + 292, msg, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#0e7c51',
        align: 'center',
        wordWrap: { width: w - 70 },
      })
      .setOrigin(0.5);

    // Pixel Diver cheering on left
    const hero = this.add.sprite(x - 68, GAME_HEIGHT / 2 + 20, 'px_player_fast', 0).setScale(2.2);
    this.tweens.add({
      targets: hero,
      y: hero.y - 18,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    // Buttons
    const btnY = y + 382;
    if (nextId) {
      this.makeBtn(GAME_WIDTH / 2 - 145, btnY, 175, 56, 'Replay', 0xffd166, () => {
        this.scene.start('GameScene', { levelId: this.stats.levelId });
      });
      this.makeBtn(GAME_WIDTH / 2 + 75, btnY, 225, 56, `Next: Level ${nextId}`, 0x53d99f, () => {
        this.scene.start('GameScene', { levelId: nextId });
      });
    } else {
      this.makeBtn(GAME_WIDTH / 2 - 115, btnY, 195, 56, 'Replay Level', 0xffd166, () => {
        this.scene.start('GameScene', { levelId: this.stats.levelId });
      });
      this.makeBtn(GAME_WIDTH / 2 + 115, btnY, 195, 56, 'Level Map', 0x53d99f, () => {
        this.scene.start('LevelSelectScene');
      });
    }

    this.makeBtn(GAME_WIDTH / 2, y + 436, 170, 38, 'Level Select', 0xfff8e6, () => {
      this.scene.start('LevelSelectScene');
    });
  }

  drawStar(g, cx, cy, r, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
    }
    g.fillStyle(fill, 1);
    g.lineStyle(3.5, 0x163b50, 1);
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
  }

  makeBtn(x, y, w, h, label, fill, onClick) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(0x163b50, 1);
      g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 16);
      g.fillStyle(hover ? 0xffe89e : fill, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      g.lineStyle(3.5, 0x163b50, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    };
    draw();
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: h >= 50 ? '21px' : '16px',
        fontStyle: 'bold',
        color: '#163b50',
      })
      .setOrigin(0.5);
    c.add([g, txt]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => draw(false));
    c.on('pointerup', () => {
      audioManager.playSfx('click');
      onClick();
    });
  }
}
