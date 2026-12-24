import Phaser from 'phaser';
import { CHAPTERS, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { bakeryUI } from '../ui/BakeryUI.js';
import { drawBakeryBackdrop, makePixelPanel, UI_FONT } from './MainMenuScene.js';

/**
 * Unique Two-Page Bakery Recipe Ledger Book (replaces generic 4-column grid!)
 */
export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelectScene'); }

  create() {
    bakeryUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    drawBakeryBackdrop(this, progress);

    // Top stitched crimson ribbon header
    this.add.image(GAME_WIDTH / 2, 102, 'ui_ribbon_red').setScale(4.5, 2.9);
    this.add.text(GAME_WIDTH / 2, 96, 'BAKERY RECIPE LEDGER', {
      fontFamily: UI_FONT, fontSize: '32px', fontStyle: 'bold',
      color: '#fff9e6', stroke: '#59181c', strokeThickness: 6,
    }).setOrigin(0.5);

    this.makeSmallBtn(110, 102, 'BACK', 'ui_wood_btn', () => this.scene.start('MainMenuScene'));
    this.makeSmallBtn(GAME_WIDTH - 126, 102, `SHOP (${progress.data.coins})`, 'ui_green_btn', () => {
      bakeryUI.openShop(progress, { onChanged: () => this.scene.restart() });
    });

    // Open 2-Page Recipe Book Spread (Left Page = Chapters 1 & 2, Right Page = Chapters 3 & 4)
    makePixelPanel(this, GAME_WIDTH / 2 - 285, 424, 540, 488, 'ui_parchment', 2.8);
    makePixelPanel(this, GAME_WIDTH / 2 + 285, 424, 540, 488, 'ui_parchment', 2.8);
    // Book center leather spine
    const spine = this.add.graphics();
    spine.fillStyle(0x4a2818, 1); spine.fillRect(GAME_WIDTH / 2 - 14, 186, 28, 476);
    spine.fillStyle(0x8c4e2a, 1); spine.fillRect(GAME_WIDTH / 2 - 8, 192, 16, 464);

    CHAPTERS.forEach((ch, idx) => {
      const isRight = idx >= 2;
      const pageX = isRight ? GAME_WIDTH / 2 + 285 : GAME_WIDTH / 2 - 285;
      const rowY = idx % 2 === 0 ? 290 : 510;

      this.add.text(pageX, rowY - 72, `${ch.name.toUpperCase()}  —  ${ch.topic}`, {
        fontFamily: UI_FONT, fontSize: '18px', fontStyle: 'bold', color: '#8c2f39',
      }).setOrigin(0.5);

      ch.levels.forEach((lvlId, lIdx) => {
        const lvl = LEVELS.find((l) => l.id === lvlId);
        const rec = progress.getRecord(lvlId);
        const unlocked = progress.isUnlocked(lvlId);
        const tx = pageX + (lIdx === 0 ? -122 : 122);
        this.makeDayTile(tx, rowY + 18, 224, 134, lvl, rec, unlocked);
      });
    });
  }

  makeDayTile(x, y, w, h, lvl, rec, unlocked) {
    const c = this.add.container(x, y);
    const key = !unlocked ? 'ui_red_btn' : rec.completed ? 'ui_green_btn' : 'ui_wood_btn';
    const bg = makePixelPanel(this, 0, 0, w, h, key, 2.0);
    if (!unlocked) bg.setAlpha(0.55);

    const name = this.add.text(0, -34, lvl.name, {
      fontFamily: UI_FONT, fontSize: '17px', fontStyle: 'bold', color: '#fff9e6', stroke: '#2d1810', strokeThickness: 4,
    }).setOrigin(0.5);
    const goal = this.add.text(0, 4, unlocked ? lvl.mathGoal : 'Finish previous day', {
      fontFamily: UI_FONT, fontSize: '12px', fontStyle: 'bold', color: '#fff2d6', align: 'center', wordWrap: { width: w - 28 },
    }).setOrigin(0.5);
    const stars = this.add.text(0, 40, `${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}`, {
      fontFamily: UI_FONT, fontSize: '22px', color: '#ffe066', stroke: '#2d1810', strokeThickness: 3,
    }).setOrigin(0.5);

    c.add([bg, name, goal, stars]).setSize(w, h);
    if (unlocked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.03); });
      c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
      c.on('pointerup', () => { audioManager.playSfx('click'); this.scene.start('GameScene', { levelId: lvl.id }); });
    }
  }

  makeSmallBtn(x, y, label, key, onClick) {
    const c = this.add.container(x, y);
    const w = Math.max(130, label.length * 12 + 34);
    const bg = makePixelPanel(this, 0, 0, w, 50, key, 2.0);
    const t = this.add.text(0, -1, label, {
      fontFamily: UI_FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff9e6', stroke: '#2d1810', strokeThickness: 4,
    }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, 50).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.04); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
