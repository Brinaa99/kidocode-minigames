import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { carnivalUI } from '../ui/CarnivalUI.js';
import { CQ_BODY_FONT, CQ_TITLE_FONT, drawCarnivalBackdrop, makeOrnateCard, stepCarnivalBackdrop } from './MainMenuScene.js';

export class CompletionScene extends Phaser.Scene {
  constructor() { super('CompletionScene'); }
  init(data) { this.stats = data || { levelId: 1, stars: 3, done: 4, total: 4, cashEarned: 20 }; }

  create() {
    carnivalUI.clear();
    audioManager.attachScene(this);
    const progress = new ProgressManager();
    drawCarnivalBackdrop(this, { progress });

    const lvl = LEVELS.find((l) => l.id === this.stats.levelId) || LEVELS[0];
    const next = LEVELS.find((l) => l.id === this.stats.levelId + 1);
    const won = this.stats.stars > 0;
    const cy = GAME_HEIGHT / 2;

    makeOrnateCard(this, GAME_WIDTH / 2, cy, 636, 420, 0x3b0f26);
    this.add.image(GAME_WIDTH / 2, cy - 196, 'cq_curtain').setScale(2.4, 1.3);
    this.add.text(GAME_WIDTH / 2, cy - 202, won ? (next ? 'BOOTH COMPLETE!' : 'GRAND RINGMASTER!') : 'BOOTH CLOSED!', {
      fontFamily: CQ_TITLE_FONT, fontSize: '26px', color: '#fff9e6', stroke: '#4a0d16', strokeThickness: 5,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy - 96, `${'★'.repeat(this.stats.stars)}${'☆'.repeat(3 - this.stats.stars)}`, {
      fontFamily: CQ_BODY_FONT, fontSize: '62px', color: '#ffd166', stroke: '#1b0b26', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy - 12, `${lvl.name}`, {
      fontFamily: CQ_BODY_FONT, fontSize: '21px', fontStyle: 'bold', color: '#ffe08a',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy + 26, `HAPPY GUESTS: ${this.stats.done} / ${this.stats.total}`, {
      fontFamily: CQ_BODY_FONT, fontSize: '20px', fontStyle: 'bold', color: '#fff6dc',
    }).setOrigin(0.5);

    this.bankTxt = this.add.text(
      GAME_WIDTH / 2,
      cy + 64,
      `+RM ${this.stats.cashEarned || 0} EARNED   •   PARK BANK: RM ${progress.data.cash}`,
      { fontFamily: CQ_BODY_FONT, fontSize: '18px', fontStyle: 'bold', color: '#86efac' }
    ).setOrigin(0.5);

    if (won && next) {
      this.makeBtn(GAME_WIDTH / 2 - 200, cy + 140, 174, 58, 'REPLAY', 'cq_btn_brass', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 140, 184, 58, 'FAIR SHOP', 'cq_btn_silver', () => {
        carnivalUI.openShop(progress, {
          onChanged: () => this.bankTxt.setText(`+RM ${this.stats.cashEarned || 0} EARNED   •   PARK BANK: RM ${progress.data.cash}`),
        });
      });
      this.makeBtn(GAME_WIDTH / 2 + 200, cy + 140, 190, 58, 'NEXT BOOTH', 'cq_btn_crimson', () => this.scene.start('GameScene', { levelId: next.id }));
    } else {
      this.makeBtn(GAME_WIDTH / 2 - 200, cy + 140, 180, 58, 'TRY AGAIN', 'cq_btn_crimson', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 140, 184, 58, 'FAIR SHOP', 'cq_btn_silver', () => {
        carnivalUI.openShop(progress, {
          onChanged: () => this.bankTxt.setText(`+RM ${this.stats.cashEarned || 0} EARNED   •   PARK BANK: RM ${progress.data.cash}`),
        });
      });
      this.makeBtn(GAME_WIDTH / 2 + 200, cy + 140, 180, 58, 'PARK MAP', 'cq_btn_brass', () => this.scene.start('LevelSelectScene'));
    }
  }

  update(t, delta) {
    stepCarnivalBackdrop(this, t, delta / 1000);
  }

  makeBtn(x, y, w, h, label, key, onClick) {
    const c = this.add.container(x, y);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 14, 14, 10, 10);
    const isLight = key === 'cq_btn_brass' || key === 'cq_btn_silver';
    const t = this.add.text(0, -1, label, {
      fontFamily: CQ_TITLE_FONT, fontSize: '17px',
      color: isLight ? '#3b0f26' : '#fff9e6',
      stroke: isLight ? '#fff6dc' : '#2b0d1b',
      strokeThickness: isLight ? 2 : 4,
    }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.04); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
