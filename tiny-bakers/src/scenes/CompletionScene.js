import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { bakeryUI } from '../ui/BakeryUI.js';
import { drawBakeryBackdrop, makePixelPanel, UI_FONT } from './MainMenuScene.js';

export class CompletionScene extends Phaser.Scene {
  constructor() { super('CompletionScene'); }
  init(data) { this.stats = data || { levelId: 1, stars: 3, served: 3, totalOrders: 3, coinsEarned: 30 }; }

  create() {
    bakeryUI.clear();
    audioManager.attachScene(this);
    const progress = new ProgressManager();
    drawBakeryBackdrop(this, progress);

    const lvl = LEVELS.find((l) => l.id === this.stats.levelId) || LEVELS[0];
    const nextLvl = LEVELS.find((l) => l.id === this.stats.levelId + 1);
    const won = this.stats.stars > 0;

    const cy = GAME_HEIGHT / 2 + 40;
    makePixelPanel(this, GAME_WIDTH / 2, cy, 600, 400, 'ui_parchment', 3.0);

    this.add.image(GAME_WIDTH / 2, cy - 190, 'ui_ribbon_red').setScale(4.6, 3.2);
    this.add.text(GAME_WIDTH / 2, cy - 196, won ? (nextLvl ? `${lvl.name} CLEAR!` : 'MASTER BAKER!') : 'KITCHEN CLOSED!', {
      fontFamily: UI_FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff9e6', stroke: '#59181c', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy - 82, `${'★'.repeat(this.stats.stars)}${'☆'.repeat(3 - this.stats.stars)}`, {
      fontFamily: UI_FONT, fontSize: '64px', color: '#f59e0b', stroke: '#3b1e10', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy + 2, `SERVED: ${this.stats.served}/${this.stats.totalOrders}   •   EARNED: +${this.stats.coinsEarned || 0} COINS`, {
      fontFamily: UI_FONT, fontSize: '21px', fontStyle: 'bold', color: '#4a2818',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy + 40, `TOTAL BAKERY COINS: ${progress.data.coins}`, {
      fontFamily: UI_FONT, fontSize: '19px', fontStyle: 'bold', color: '#b45309',
    }).setOrigin(0.5);

    if (won && nextLvl) {
      this.makeBtn(GAME_WIDTH / 2 - 178, cy + 126, 154, 56, 'REPLAY', 'ui_wood_btn', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 126, 150, 56, 'SHOP', 'ui_red_btn', () => bakeryUI.openShop(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makeBtn(GAME_WIDTH / 2 + 182, cy + 126, 174, 56, `DAY ${nextLvl.id} →`, 'ui_green_btn', () => this.scene.start('GameScene', { levelId: nextLvl.id }));
    } else {
      this.makeBtn(GAME_WIDTH / 2 - 165, cy + 126, 160, 56, 'RETRY', 'ui_wood_btn', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 126, 146, 56, 'SHOP', 'ui_red_btn', () => bakeryUI.openShop(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makeBtn(GAME_WIDTH / 2 + 165, cy + 126, 160, 56, 'LEDGER', 'ui_green_btn', () => this.scene.start('LevelSelectScene'));
    }
  }

  makeBtn(x, y, w, h, label, key, onClick) {
    const c = this.add.container(x, y);
    const bg = makePixelPanel(this, 0, 0, w, h, key, 2.2);
    const t = this.add.text(0, -1, label, {
      fontFamily: UI_FONT, fontSize: '20px', fontStyle: 'bold', color: '#fff9e6', stroke: '#2d1810', strokeThickness: 4,
    }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.04); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
