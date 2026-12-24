import Phaser from 'phaser';
import { DISTRICTS, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { mailUI } from '../ui/MailUI.js';
import { drawTownWorld, MAIL_FONT, makeGlossPanel, stepTownWorld } from './MainMenuScene.js';

/**
 * Unique Metro Transit Route Map (connected highway pins R1 -> R8 across the city, NOT a 4-column card grid!)
 */
export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelectScene'); }

  create() {
    mailUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();
    drawTownWorld(this, { showPlazaFountain: false });

    this.add.nineslice(GAME_WIDTH / 2, 62, 'ui_btn_blue', null, 450, 62, 18, 18, 18, 22);
    this.add.text(GAME_WIDTH / 2, 58, 'CITY DISPATCH TRANSIT MAP', {
      fontFamily: MAIL_FONT, fontSize: '28px', fontStyle: 'bold', color: '#ffffff', stroke: '#1e3a8a', strokeThickness: 5,
    }).setOrigin(0.5);

    this.makeBtn(104, 62, 126, 52, 'BACK', 'ui_btn_red', '#ffffff', () => this.scene.start('MainMenuScene'));
    this.makeBtn(GAME_WIDTH - 122, 62, 174, 52, `GARAGE (${progress.data.coins})`, 'ui_btn_yellow', '#3b2200', () => {
      mailUI.openGarage(progress, { onChanged: () => this.scene.restart() });
    });

    // Winding City Highway Path connecting all 8 Delivery Routes!
    const pins = [
      { id: 1, x: 185, y: 248 }, { id: 2, x: 430, y: 204 },
      { id: 3, x: 685, y: 266 }, { id: 4, x: 965, y: 210 },
      { id: 5, x: 1055, y: 468 }, { id: 6, x: 785, y: 530 },
      { id: 7, x: 495, y: 472 }, { id: 8, x: 215, y: 528 },
    ];

    const lineG = this.add.graphics().setDepth(12);
    lineG.lineStyle(14, 0x1e293b, 0.9);
    lineG.beginPath();
    pins.forEach((p, i) => (i === 0 ? lineG.moveTo(p.x, p.y) : lineG.lineTo(p.x, p.y)));
    lineG.strokePath();
    lineG.lineStyle(5, 0xfacc15, 1);
    lineG.beginPath();
    pins.forEach((p, i) => (i === 0 ? lineG.moveTo(p.x, p.y) : lineG.lineTo(p.x, p.y)));
    lineG.strokePath();

    // District labels
    DISTRICTS.forEach((d, idx) => {
      const p = pins[idx * 2];
      makeGlossPanel(this, p.x + 80, p.y + (idx < 2 ? -86 : 86), 210, 36, 'ui_panel_white');
      this.add.text(p.x + 80, p.y + (idx < 2 ? -88 : 84), `${d.name} (${d.topic})`, {
        fontFamily: MAIL_FONT, fontSize: '13px', fontStyle: 'bold', color: '#1d4ed8',
      }).setOrigin(0.5);
    });

    pins.forEach((p) => {
      const lvl = LEVELS.find((l) => l.id === p.id);
      const rec = progress.getRecord(p.id);
      const unlocked = progress.isUnlocked(p.id);
      this.makeRoutePin(p.x, p.y, lvl, rec, unlocked);
    });
  }

  makeRoutePin(x, y, lvl, rec, unlocked) {
    const c = this.add.container(x, y).setDepth(22);
    const key = !unlocked ? 'ui_btn_grey' : rec.completed ? 'ui_btn_green' : 'ui_btn_yellow';
    const bg = this.add.nineslice(0, 0, key, null, 186, 86, 18, 18, 18, 22);
    if (!unlocked) bg.setAlpha(0.75);
    const dark = key !== 'ui_btn_green';

    const title = this.add.text(0, -18, `ROUTE ${lvl.id}`, {
      fontFamily: MAIL_FONT, fontSize: '20px', fontStyle: 'bold', color: dark ? '#1e293b' : '#ffffff',
    }).setOrigin(0.5);
    const sub = this.add.text(0, 5, unlocked ? lvl.name.replace(/^Route \d+: /, '') : 'Locked', {
      fontFamily: MAIL_FONT, fontSize: '12px', fontStyle: 'bold', color: dark ? '#334155' : '#ecfdf5',
    }).setOrigin(0.5);

    const stars = [0, 1, 2].map((s) =>
      this.add.image((s - 1) * 24, 28, s < rec.stars ? 'ui_star_gold' : 'ui_star_grey').setScale(0.32),
    );
    c.add([bg, title, sub, ...stars]).setSize(186, 86);
    if (unlocked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => c.setScale(1.06));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerup', () => { audioManager.playSfx('click'); this.scene.start('GameScene', { levelId: lvl.id }); });
    }
  }

  makeBtn(x, y, w, h, label, key, color, onClick) {
    const c = this.add.container(x, y).setDepth(22);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 16, 16, 16, 20);
    const t = this.add.text(0, -3, label, { fontFamily: MAIL_FONT, fontSize: '17px', fontStyle: 'bold', color }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.04));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
