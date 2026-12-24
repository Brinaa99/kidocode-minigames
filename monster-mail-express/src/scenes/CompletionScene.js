import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { mailUI } from '../ui/MailUI.js';
import { drawTownWorld, MAIL_FONT, makeGlossPanel } from './MainMenuScene.js';

export class CompletionScene extends Phaser.Scene {
  constructor() { super('CompletionScene'); }
  init(data) { this.stats = data || { levelId: 1, stars: 3, delivered: 3, total: 3, coinsEarned: 36 }; }

  create() {
    mailUI.clear();
    audioManager.attachScene(this);
    const progress = new ProgressManager();
    drawTownWorld(this);

    const lvl = LEVELS.find((l) => l.id === this.stats.levelId) || LEVELS[0];
    const next = LEVELS.find((l) => l.id === this.stats.levelId + 1);
    const won = this.stats.stars > 0;
    const cy = GAME_HEIGHT / 2;

    makeGlossPanel(this, GAME_WIDTH / 2, cy, 600, 416, 'ui_panel_white');
    this.add.nineslice(GAME_WIDTH / 2, cy - 188, won ? 'ui_btn_blue' : 'ui_btn_red', null, 460, 68, 18, 18, 18, 22);
    this.add.text(GAME_WIDTH / 2, cy - 192, won ? (next ? `${lvl.name} CLEAR!` : 'EXPRESS CHAMPION!') : 'ROUTE FAILED!', {
      fontFamily: MAIL_FONT, fontSize: '26px', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5);

    for (let i = 0; i < 3; i++) {
      const s = this.add.image(GAME_WIDTH / 2 + (i - 1) * 90, cy - 78, i < this.stats.stars ? 'ui_star_gold' : 'ui_star_grey').setScale(0.92);
      if (i < this.stats.stars) {
        s.setScale(0.2);
        this.tweens.add({ targets: s, scale: 0.92, delay: 140 + i * 160, duration: 320, ease: 'Back.easeOut' });
      }
    }

    this.add.text(GAME_WIDTH / 2, cy + 12, `DELIVERIES: ${this.stats.delivered}/${this.stats.total}   •   +${this.stats.coinsEarned || 0} COINS`, {
      fontFamily: MAIL_FONT, fontSize: '22px', fontStyle: 'bold', color: '#1e3a5f',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy + 50, `TOTAL COURIER COINS: ${progress.data.coins}`, {
      fontFamily: MAIL_FONT, fontSize: '19px', fontStyle: 'bold', color: '#d97706',
    }).setOrigin(0.5);

    if (won && next) {
      this.makeBtn(GAME_WIDTH / 2 - 178, cy + 132, 152, 56, 'REPLAY', 'ui_btn_yellow', '#3b2200', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 132, 150, 56, 'GARAGE', 'ui_btn_blue', '#ffffff', () => mailUI.openGarage(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makeBtn(GAME_WIDTH / 2 + 180, cy + 132, 172, 56, `ROUTE ${next.id} →`, 'ui_btn_green', '#ffffff', () => this.scene.start('GameScene', { levelId: next.id }));
    } else {
      this.makeBtn(GAME_WIDTH / 2 - 164, cy + 132, 160, 56, 'RETRY', 'ui_btn_yellow', '#3b2200', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 132, 146, 56, 'GARAGE', 'ui_btn_blue', '#ffffff', () => mailUI.openGarage(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makeBtn(GAME_WIDTH / 2 + 164, cy + 132, 160, 56, 'MAP', 'ui_btn_green', '#ffffff', () => this.scene.start('LevelSelectScene'));
    }
  }

  makeBtn(x, y, w, h, label, key, color, onClick) {
    const c = this.add.container(x, y);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 18, 18, 18, 22);
    const t = this.add.text(0, -3, label, { fontFamily: MAIL_FONT, fontSize: '19px', fontStyle: 'bold', color }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.04));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
