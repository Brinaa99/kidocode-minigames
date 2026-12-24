import Phaser from 'phaser';
import { GAME_WIDTH, PARK_ZONES } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { carnivalUI } from '../ui/CarnivalUI.js';
import { CQ_BODY_FONT, CQ_TITLE_FONT, drawCarnivalBackdrop, makeOrnateCard, stepCarnivalBackdrop } from './MainMenuScene.js';

/**
 * Illustrated Twilight Fairground Park Map — a winding golden midway promenade connecting Booths 1 -> 8!
 */
export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelectScene'); }

  create() {
    carnivalUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();
    drawCarnivalBackdrop(this, { progress });

    this.add.image(GAME_WIDTH / 2, 62, 'cq_curtain').setScale(2.3, 1.25).setDepth(10);
    this.add.text(GAME_WIDTH / 2, 56, 'TWILIGHT FAIRGROUND MAP', {
      fontFamily: CQ_TITLE_FONT, fontSize: '25px', color: '#fff9e6', stroke: '#4a0d16', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(11);

    this.makeTopBtn(104, 60, 134, 52, 'BACK', 'cq_btn_crimson', () => this.scene.start('MainMenuScene'));
    this.makeTopBtn(GAME_WIDTH - 142, 60, 214, 52, `FAIR SHOP (RM ${progress.data.cash})`, 'cq_btn_brass', () => {
      carnivalUI.openShop(progress, { onChanged: () => this.scene.restart() });
    });

    // Winding lit Fairground Midway Path (S-curve connecting all 8 Booths across the park!)
    const nodes = [
      { id: 1, x: 196, y: 274 },
      { id: 2, x: 470, y: 224 },
      { id: 3, x: 760, y: 274 },
      { id: 4, x: 1068, y: 234 },
      { id: 5, x: 1054, y: 498 },
      { id: 6, x: 764, y: 544 },
      { id: 7, x: 474, y: 498 },
      { id: 8, x: 196, y: 544 },
    ];

    const pathG = this.add.graphics().setDepth(8);
    // Warm boardwalk trail base
    pathG.lineStyle(22, 0x3b0f26, 0.92);
    pathG.beginPath();
    nodes.forEach((n, idx) => (idx === 0 ? pathG.moveTo(n.x, n.y) : pathG.lineTo(n.x, n.y)));
    pathG.strokePath();

    // Glowing golden midway fairy dots along the path
    pathG.lineStyle(4, 0xffd166, 0.85);
    pathG.beginPath();
    nodes.forEach((n, idx) => (idx === 0 ? pathG.moveTo(n.x, n.y) : pathG.lineTo(n.x, n.y)));
    pathG.strokePath();

    // 4 Fairground Zone Landmark Ribbons
    const zoneSpots = [
      { z: PARK_ZONES[0], x: 332, y: 142 },
      { z: PARK_ZONES[1], x: 916, y: 142 },
      { z: PARK_ZONES[2], x: 912, y: 656 },
      { z: PARK_ZONES[3], x: 336, y: 656 },
    ];
    zoneSpots.forEach(({ z, x, y }) => {
      makeOrnateCard(this, x, y, 420, 46, 0x26091e);
      this.add.text(x, y, `${z.name.toUpperCase()}  •  ${z.topic}`, {
        fontFamily: CQ_BODY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#ffe066',
      }).setOrigin(0.5).setDepth(12);
    });

    nodes.forEach(({ id, x, y }) => {
      const lvl = LEVELS.find((l) => l.id === id);
      const rec = progress.getRecord(id);
      const unlocked = progress.isUnlocked(id);
      this.makeBoothPin(x, y, 240, 128, lvl, rec, unlocked);
    });
  }

  update(t, delta) {
    stepCarnivalBackdrop(this, t, delta / 1000);
  }

  makeBoothPin(x, y, w, h, lvl, rec, unlocked) {
    const c = this.add.container(x, y).setDepth(15);
    const key = !unlocked ? 'cq_btn_silver' : rec.completed ? 'cq_btn_brass' : 'cq_btn_crimson';
    const bg = this.add.nineslice(0, 0, key, null, w, h, 14, 14, 10, 10);
    if (!unlocked) bg.setAlpha(0.62);

    const isLight = key === 'cq_btn_brass' || key === 'cq_btn_silver';
    const numTxt = this.add.text(0, -38, `BOOTH 0${lvl.id}`, {
      fontFamily: CQ_TITLE_FONT, fontSize: '13px',
      color: isLight ? '#8e1928' : '#ffe066',
    }).setOrigin(0.5);
    const t = this.add.text(0, -14, lvl.name.replace(/^Booth \d+:\s*/i, ''), {
      fontFamily: CQ_BODY_FONT, fontSize: '15px', fontStyle: 'bold',
      color: isLight ? '#2b0d1b' : '#fff9e6',
    }).setOrigin(0.5);
    const sub = this.add.text(0, 13, unlocked ? lvl.mathGoal : 'Finish previous booth', {
      fontFamily: CQ_BODY_FONT, fontSize: '11px', fontStyle: 'bold',
      color: isLight ? '#5c243b' : '#ffe7c2', align: 'center', wordWrap: { width: w - 26 },
    }).setOrigin(0.5);
    const stars = this.add.text(0, 42, `${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}`, {
      fontFamily: CQ_BODY_FONT, fontSize: '21px', color: '#d97706', stroke: '#1b0b26', strokeThickness: 3,
    }).setOrigin(0.5);

    c.add([bg, numTxt, t, sub, stars]).setSize(w, h);
    if (unlocked) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.04); });
      c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
      c.on('pointerup', () => { audioManager.playSfx('click'); this.scene.start('GameScene', { levelId: lvl.id }); });
    }
  }

  makeTopBtn(x, y, w, h, label, key, onClick) {
    const c = this.add.container(x, y).setDepth(16);
    const bg = this.add.nineslice(0, 0, key, null, w, h, 14, 14, 10, 10);
    const isLight = key === 'cq_btn_brass';
    const t = this.add.text(0, -1, label, {
      fontFamily: CQ_TITLE_FONT, fontSize: '15px',
      color: isLight ? '#3b0f26' : '#fff9e6',
    }).setOrigin(0.5);
    c.add([bg, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { bg.setTint(0xfff0c2); c.setScale(1.03); });
    c.on('pointerout', () => { bg.clearTint(); c.setScale(1); });
    c.on('pointerup', () => { audioManager.playSfx('click'); onClick(); });
  }
}
