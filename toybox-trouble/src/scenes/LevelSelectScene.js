import Phaser from 'phaser';
import { GAME_WIDTH, ZONES } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { toyUI } from '../ui/ToyUI.js';
import { drawWorkshopBackdrop, makeSciFiPlate, TOY_FONT } from './MainMenuScene.js';

/**
 * Connected Factory Assembly Line Schematic (Orders 1 → 8 along an S-shaped overhead conveyor pipe!).
 */
export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelectScene'); }

  create() {
    toyUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();
    drawWorkshopBackdrop(this, { hasSteamUpgrade: progress.hasUpgrade('steamBonus') });

    makeSciFiPlate(this, GAME_WIDTH / 2, 62, 500, 64, 'sf_panel_yellow');
    this.add.text(GAME_WIDTH / 2, 68, 'ASSEMBLY LINE SCHEMATIC (1-8)', {
      fontFamily: TOY_FONT, fontSize: '25px', fontStyle: 'bold', color: '#0f172a',
    }).setOrigin(0.5);

    this.makeBtn(108, 62, 134, 52, 'BACK', 'sf_btn_red', () => this.scene.start('MainMenuScene'));
    this.boltsBtn = this.makeBtn(GAME_WIDTH - 150, 62, 214, 52, `UPGRADES (${progress.data.bolts}B)`, 'sf_btn_green', () => {
      toyUI.openUpgrades(progress, { onChanged: () => this.scene.restart() });
    });

    // Draw S-shaped brass & steel conveyor pipe connecting Orders 1→2→3→4 (top row) down to 5→6→7→8 (bottom row)
    const pipe = this.add.graphics().setDepth(4);
    const row1Y = 278;
    const row2Y = 516;
    const xs = [206, 495, 784, 1073];

    // Pipe outer steel casing
    pipe.lineStyle(22, 0x44403c, 1);
    pipe.beginPath();
    pipe.moveTo(xs[0], row1Y);
    pipe.lineTo(xs[3], row1Y);
    pipe.lineTo(xs[3] + 70, row1Y);
    pipe.lineTo(xs[3] + 70, row2Y);
    pipe.lineTo(xs[0], row2Y);
    pipe.strokePath();

    // Inner amber flow line
    pipe.lineStyle(6, 0xf59e0b, 0.9);
    pipe.beginPath();
    pipe.moveTo(xs[0], row1Y);
    pipe.lineTo(xs[3], row1Y);
    pipe.lineTo(xs[3] + 70, row1Y);
    pipe.lineTo(xs[3] + 70, row2Y);
    pipe.lineTo(xs[0], row2Y);
    pipe.strokePath();

    // Zone banners above each pair of stations
    const zoneCoords = [
      { z: ZONES[0], x: (xs[0] + xs[1]) / 2, y: 162 },
      { z: ZONES[1], x: (xs[2] + xs[3]) / 2, y: 162 },
      { z: ZONES[2], x: (xs[2] + xs[3]) / 2, y: 400 },
      { z: ZONES[3], x: (xs[0] + xs[1]) / 2, y: 400 },
    ];
    zoneCoords.forEach(({ z, x, y }) => {
      makeSciFiPlate(this, x, y, 420, 42, 'sf_panel_grey').setDepth(6);
      this.add.text(x, y + 3, `${z.name.toUpperCase()}  •  ${z.topic.toUpperCase()}`, {
        fontFamily: TOY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#0f172a',
      }).setOrigin(0.5).setDepth(7);
    });

    // Place Orders 1..4 left-to-right on top line, Orders 5..8 right-to-left on bottom line (continuous snake flow!)
    const nodePositions = [
      { id: 1, x: xs[0], y: row1Y },
      { id: 2, x: xs[1], y: row1Y },
      { id: 3, x: xs[2], y: row1Y },
      { id: 4, x: xs[3], y: row1Y },
      { id: 5, x: xs[3], y: row2Y },
      { id: 6, x: xs[2], y: row2Y },
      { id: 7, x: xs[1], y: row2Y },
      { id: 8, x: xs[0], y: row2Y },
    ];

    nodePositions.forEach(({ id, x, y }) => {
      const lvl = LEVELS.find((l) => l.id === id);
      const rec = progress.getRecord(id);
      const unlocked = progress.isUnlocked(id);
      this.makeStationNode(x, y, 248, 138, lvl, rec, unlocked);
    });
  }

  update(_t, delta) {
    if (this.bpGears) this.bpGears.forEach((g) => { g.g.rotation += g.speed * (delta / 1000); });
  }

  makeStationNode(x, y, w, h, lvl, rec, unlocked) {
    const c = this.add.container(x, y).setDepth(10);
    const key = !unlocked ? 'sf_btn_red' : rec.completed ? 'sf_btn_green' : 'sf_btn_yellow';
    const bg = this.add.nineslice(0, 0, key, null, w, h, 24, 24, 22, 14);
    if (!unlocked) bg.setAlpha(0.58);

    const badge = this.add.text(0, -40, `STATION 0${lvl.id}`, {
      fontFamily: TOY_FONT, fontSize: '13px', fontStyle: 'bold', color: '#78350f',
    }).setOrigin(0.5);
    const t = this.add.text(0, -14, lvl.name.replace(/^Order \d+:\s*/i, ''), {
      fontFamily: TOY_FONT, fontSize: '16px', fontStyle: 'bold', color: '#0f172a',
    }).setOrigin(0.5);
    const sub = this.add.text(0, 14, unlocked ? lvl.mathGoal : 'LOCKED — CLEAR PREVIOUS', {
      fontFamily: TOY_FONT, fontSize: '12px', fontStyle: 'bold', color: '#1e293b', align: 'center', wordWrap: { width: w - 26 },
    }).setOrigin(0.5);
    const starTxt = this.add.text(0, 44, `${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}`, {
      fontFamily: TOY_FONT, fontSize: '21px', color: '#d97706',
    }).setOrigin(0.5);

    c.add([bg, badge, t, sub, starTxt]).setSize(w, h);
    if (unlocked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { bg.setTint(0xfef3c7); c.setScale(1.04); });
      c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
      c.on('pointerup', () => { audioManager.playSfx('click'); this.scene.start('GameScene', { levelId: lvl.id }); });
    }
  }

  makeBtn(x, y, w, h, label, key, onClick) {
    const c = this.add.container(x, y).setDepth(12);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 20, 20, 20, 12);
    const t = this.add.text(0, 5, label, { fontFamily: TOY_FONT, fontSize: '16px', fontStyle: 'bold', color: '#0f172a' }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfef3c7); c.setScale(1.03); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
    return c;
  }
}
