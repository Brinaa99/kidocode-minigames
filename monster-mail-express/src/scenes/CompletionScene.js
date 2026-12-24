import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { mailUI } from '../ui/MailUI.js';
import { drawTownWorld, MAIL_FONT, stepTownWorld } from './MainMenuScene.js';

export class CompletionScene extends Phaser.Scene {
  constructor() { super('CompletionScene'); }
  init(data) { this.stats = data || { levelId: 1, stars: 3, delivered: 3, total: 3, coinsEarned: 36 }; }

  create() {
    mailUI.clear();
    audioManager.attachScene(this);
    const progress = new ProgressManager();
    // Keep center clean (no park fountain poking through the debrief card!)
    drawTownWorld(this, { showPlazaFountain: false });

    const lvl = LEVELS.find((l) => l.id === this.stats.levelId) || LEVELS[0];
    const next = LEVELS.find((l) => l.id === this.stats.levelId + 1);
    const won = this.stats.stars > 0;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Subtle twilight vignette behind debrief card
    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0f172a, 0.45).setDepth(20);

    // Sleek Modern Indie Debrief Card (always depth 30+, well above town sprites!)
    const g = this.add.graphics().setDepth(30);
    g.fillStyle(0x0f172a, 0.35); g.fillRoundedRect(cx - 284, cy - 186, 576, 384, 26);
    g.fillStyle(0xffffff, 0.98); g.fillRoundedRect(cx - 288, cy - 192, 576, 384, 24);
    g.lineStyle(5, won ? 0x2563eb : 0xdc2626, 1); g.strokeRoundedRect(cx - 288, cy - 192, 576, 384, 24);

    // Header pill ribbon
    g.fillStyle(won ? 0x2563eb : 0xdc2626, 1);
    g.fillRoundedRect(cx - 224, cy - 224, 448, 62, 31);
    g.lineStyle(4, 0xfacc15, 1);
    g.strokeRoundedRect(cx - 224, cy - 224, 448, 62, 31);

    this.add.text(cx, cy - 193, won ? (next ? `${lvl.name.toUpperCase()} CLEAR!` : 'EXPRESS CHAMPION!') : 'ROUTE FAILED!', {
      fontFamily: MAIL_FONT, fontSize: '23px', fontStyle: 'bold', color: '#ffffff', stroke: '#0f172a', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(32);

    for (let i = 0; i < 3; i++) {
      const s = this.add.image(cx + (i - 1) * 88, cy - 82, i < this.stats.stars ? 'ui_star_gold' : 'ui_star_grey')
        .setScale(0.88).setDepth(32);
      if (i < this.stats.stars) {
        s.setScale(0.2);
        this.tweens.add({ targets: s, scale: 0.88, delay: 140 + i * 160, duration: 320, ease: 'Back.easeOut' });
      }
    }

    this.add.text(cx, cy + 4, `DELIVERIES: ${this.stats.delivered}/${this.stats.total}   •   +${this.stats.coinsEarned || 0} COINS`, {
      fontFamily: MAIL_FONT, fontSize: '21px', fontStyle: 'bold', color: '#1e3a5f',
    }).setOrigin(0.5).setDepth(32);

    this.add.text(cx, cy + 44, `COURIER BANK: ${progress.data.coins} COINS`, {
      fontFamily: MAIL_FONT, fontSize: '18px', fontStyle: 'bold', color: '#d97706',
    }).setOrigin(0.5).setDepth(32);

    if (won && next) {
      this.makePillBtn(cx - 178, cy + 126, 150, 52, 'REPLAY', 0xfacc15, '#3b2200', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makePillBtn(cx, cy + 126, 150, 52, 'GARAGE', 0x2563eb, '#ffffff', () => mailUI.openGarage(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makePillBtn(cx + 180, cy + 126, 174, 52, `ROUTE ${next.id} ▶`, 0x16a34a, '#ffffff', () => this.scene.start('GameScene', { levelId: next.id }));
    } else {
      this.makePillBtn(cx - 168, cy + 126, 156, 52, 'RETRY', 0xfacc15, '#3b2200', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makePillBtn(cx, cy + 126, 150, 52, 'GARAGE', 0x2563eb, '#ffffff', () => mailUI.openGarage(progress, { onChanged: () => this.scene.restart(this.stats) }));
      this.makePillBtn(cx + 168, cy + 126, 156, 52, 'TOWN MAP', 0x16a34a, '#ffffff', () => this.scene.start('LevelSelectScene'));
    }
  }

  update(_t, delta) {
    stepTownWorld(this, delta / 1000);
  }

  makePillBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(34);
    const g = this.add.graphics();
    g.fillStyle(0x0f172a, 0.25); g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(3, 0xffffff, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, { fontFamily: MAIL_FONT, fontSize: '18px', fontStyle: 'bold', color: textCol }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
