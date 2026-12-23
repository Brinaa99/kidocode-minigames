import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, REGIONS } from '../config/gameConfig.js';
import { levelManager } from '../systems/LevelManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { uiOverlay } from '../ui/UiOverlay.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create() {
    uiOverlay.clearHud();
    uiOverlay.closeModal();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    // Bright sea backdrop
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x49d8e8, 0x49d8e8, 0x0f5f8a, 0x0f5f8a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Sandy reef strip at bottom
    for (let x = 32; x <= GAME_WIDTH + 32; x += 64) {
      this.add.image(x, GAME_HEIGHT - 32, 'terrain_sand_top_a');
    }

    // Header
    this.add
      .text(GAME_WIDTH / 2, 46, 'Explore Bubble Bay', {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#fff8e6',
        stroke: '#163b50',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 86, `Total Stars: ${progress.getTotalStars()} / 36`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffe899',
        stroke: '#163b50',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    // Back button
    this.makeSmallBtn(96, 48, 'Back', () => this.scene.start('MainMenuScene'));

    // 4 Region columns
    const colW = 286;
    const gap = 18;
    const totalW = colW * 4 + gap * 3;
    const startX = (GAME_WIDTH - totalW) / 2 + colW / 2;

    REGIONS.forEach((region, rIdx) => {
      const cx = startX + rIdx * (colW + gap);
      const card = this.add.graphics();
      card.fillStyle(0x163b50, 1);
      card.fillRoundedRect(cx - colW / 2, 122, colW, 526, 22);
      card.fillStyle(0xfff8e6, 1);
      card.fillRoundedRect(cx - colW / 2, 116, colW, 524, 22);
      card.lineStyle(4, 0x163b50, 1);
      card.strokeRoundedRect(cx - colW / 2, 116, colW, 524, 22);

      // Region header band
      card.fillStyle(region.waterMid, 1);
      card.fillRoundedRect(cx - colW / 2 + 10, 126, colW - 20, 74, 15);
      card.lineStyle(3, 0x163b50, 1);
      card.strokeRoundedRect(cx - colW / 2 + 10, 126, colW - 20, 74, 15);

      this.add
        .text(cx, 148, region.name, {
          fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
          fontSize: '21px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#163b50',
          strokeThickness: 4,
        })
        .setOrigin(0.5);

      this.add
        .text(cx, 178, region.topic, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffe899',
        })
        .setOrigin(0.5);

      // 3 Level buttons inside region
      region.levels.forEach((lvlId, lIdx) => {
        const lvl = levelManager.getLevel(lvlId);
        const rec = progress.getLevelRecord(lvlId);
        const unlocked = progress.isUnlocked(lvlId);
        const by = 264 + lIdx * 134;

        this.makeLevelTile(cx, by, colW - 28, 112, lvl, rec, unlocked);
      });
    });
  }

  makeLevelTile(x, y, w, h, lvl, rec, unlocked) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const baseFill = !unlocked ? 0xd9e2e6 : rec.completed ? 0xd9f7ea : 0xfff0c2;

    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(0x163b50, 1);
      g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 16);
      g.fillStyle(hover && unlocked ? 0xffe08a : baseFill, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      g.lineStyle(3, 0x163b50, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    };
    draw();

    const title = this.add
      .text(-w / 2 + 14, -36, `Level ${lvl.id}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: unlocked ? '#1b6d8f' : '#6c7c85',
      })
      .setOrigin(0, 0.5);

    const name = this.add
      .text(-w / 2 + 14, -10, lvl.name, {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: unlocked ? '#163b50' : '#6c7c85',
      })
      .setOrigin(0, 0.5);

    const goal = this.add
      .text(-w / 2 + 14, 15, unlocked ? lvl.mathGoal : 'Complete previous level', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#3e6275' : '#7b8a91',
        wordWrap: { width: w - 28 },
      })
      .setOrigin(0, 0.5);

    // Draw 3 vector stars
    const starsG = this.add.graphics();
    for (let s = 0; s < 3; s++) {
      const sx = w / 2 - 64 + s * 22;
      const sy = -34;
      const earned = s < (rec.stars || 0);
      this.drawMiniStar(starsG, sx, sy, 8, earned ? 0xffc83d : 0xc5d1d6);
    }

    c.add([g, title, name, goal, starsG]);
    c.setSize(w, h);
    if (unlocked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => draw(true));
      c.on('pointerout', () => draw(false));
      c.on('pointerup', () => {
        audioManager.playSfx('click');
        this.scene.start('GameScene', { levelId: lvl.id });
      });
    }
  }

  drawMiniStar(g, cx, cy, r, color) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
    }
    g.fillStyle(color, 1);
    g.lineStyle(1.8, 0x163b50, 1);
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
  }

  makeSmallBtn(x, y, label, onClick) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x163b50, 1);
    g.fillRoundedRect(-60, -20, 120, 44, 15);
    g.fillStyle(0xfff8e6, 1);
    g.fillRoundedRect(-60, -24, 120, 44, 15);
    g.lineStyle(3, 0x163b50, 1);
    g.strokeRoundedRect(-60, -24, 120, 44, 15);
    const t = this.add
      .text(0, -2, label, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#163b50',
      })
      .setOrigin(0.5);
    c.add([g, t]).setSize(120, 44).setInteractive({ useHandCursor: true });
    c.on('pointerup', () => {
      audioManager.playSfx('click');
      onClick();
    });
  }
}
