import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { toyUI } from '../ui/ToyUI.js';
import { drawWorkshopBackdrop, makeSciFiPlate, TOY_FONT } from './MainMenuScene.js';

export class CompletionScene extends Phaser.Scene {
  constructor() { super('CompletionScene'); }
  init(data) { this.stats = data || { levelId: 1, stars: 3, done: 4, total: 4, boltsEarned: 40 }; }

  create() {
    toyUI.clear();
    audioManager.attachScene(this);
    const progress = new ProgressManager();
    drawWorkshopBackdrop(this, { hasSteamUpgrade: progress.hasUpgrade('steamBonus') });

    const lvl = LEVELS.find((l) => l.id === this.stats.levelId) || LEVELS[0];
    const next = LEVELS.find((l) => l.id === this.stats.levelId + 1);
    const won = this.stats.stars > 0;
    const cy = GAME_HEIGHT / 2;

    makeSciFiPlate(this, GAME_WIDTH / 2, cy, 620, 420, won ? 'sf_panel_yellow' : 'sf_panel_red');
    this.add.text(GAME_WIDTH / 2, cy - 154, won ? (next ? `${lvl.name} CLEARED!` : 'MASTER TOY ENGINEER!') : 'CONVEYOR LOCKDOWN!', {
      fontFamily: TOY_FONT, fontSize: '26px', fontStyle: 'bold', color: '#0f172a',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy - 78, `${'★'.repeat(this.stats.stars)}${'☆'.repeat(3 - this.stats.stars)}`, {
      fontFamily: TOY_FONT, fontSize: '62px', color: '#f59e0b', stroke: '#1c1917', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy - 4, `PARTS SORTED: ${this.stats.done} / ${this.stats.total}`, {
      fontFamily: TOY_FONT, fontSize: '23px', fontStyle: 'bold', color: '#0f172a',
    }).setOrigin(0.5);

    this.boltsTxt = this.add.text(
      GAME_WIDTH / 2,
      cy + 34,
      `+${this.stats.boltsEarned || 0} BOLTS EARNED   •   BANK: ${progress.data.bolts} BOLTS`,
      { fontFamily: TOY_FONT, fontSize: '18px', fontStyle: 'bold', color: '#b45309' }
    ).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, cy + 70, won ? 'Precision mechanical claw work!' : 'Clear the jam and try again!', {
      fontFamily: TOY_FONT, fontSize: '16px', fontStyle: 'bold', color: won ? '#15803d' : '#b91c1c',
    }).setOrigin(0.5);

    if (won && next) {
      this.makeBtn(GAME_WIDTH / 2 - 196, cy + 144, 174, 54, 'REPLAY', 'sf_btn_blue', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 144, 174, 54, 'UPGRADES', 'sf_btn_yellow', () => {
        toyUI.openUpgrades(progress, {
          onChanged: () => this.boltsTxt.setText(`+${this.stats.boltsEarned || 0} BOLTS EARNED   •   BANK: ${progress.data.bolts} BOLTS`),
        });
      });
      this.makeBtn(GAME_WIDTH / 2 + 196, cy + 144, 194, 54, `ORDER 0${next.id} ->`, 'sf_btn_green', () => this.scene.start('GameScene', { levelId: next.id }));
    } else {
      this.makeBtn(GAME_WIDTH / 2 - 196, cy + 144, 178, 54, 'RETRY SHIFT', 'sf_btn_yellow', () => this.scene.start('GameScene', { levelId: this.stats.levelId }));
      this.makeBtn(GAME_WIDTH / 2, cy + 144, 174, 54, 'UPGRADES', 'sf_btn_green', () => {
        toyUI.openUpgrades(progress, {
          onChanged: () => this.boltsTxt.setText(`+${this.stats.boltsEarned || 0} BOLTS EARNED   •   BANK: ${progress.data.bolts} BOLTS`),
        });
      });
      this.makeBtn(GAME_WIDTH / 2 + 196, cy + 144, 178, 54, 'ALL ORDERS', 'sf_btn_blue', () => this.scene.start('LevelSelectScene'));
    }
  }

  update(_t, delta) {
    if (this.bpGears) this.bpGears.forEach((g) => { g.g.rotation += g.speed * (delta / 1000); });
  }

  makeBtn(x, y, w, h, label, key, onClick) {
    const c = this.add.container(x, y);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 24, 24, 22, 14);
    const t = this.add.text(0, 5, label, { fontFamily: TOY_FONT, fontSize: '17px', fontStyle: 'bold', color: '#0f172a' }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfef3c7); c.setScale(1.04); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
