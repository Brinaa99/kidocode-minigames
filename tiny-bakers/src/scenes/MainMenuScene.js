import Phaser from 'phaser';
import { FOOD_FRAMES, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { bakeryUI } from '../ui/BakeryUI.js';

export const UI_FONT = '"Pixelify Sans", "Trebuchet MS", sans-serif';

export function makePixelPanel(scene, x, y, w, h, key = 'ui_parchment', scale = 2.5) {
  return scene.add
    .nineslice(x, y, key, null, Math.round(w / scale), Math.round(h / scale), 10, 10, 10, 10)
    .setScale(scale);
}

/**
 * Warm, Lived-In Cozy Pixel Patisserie Interior:
 * Checkered bakery tiles, warm oak pantry side counters, woven kitchen rug, glowing brick hearth light,
 * glass pastry display cases, striped awning & purchased decorations!
 */
export function drawBakeryBackdrop(scene, progress = null) {
  const prog = progress || new ProgressManager();
  const goldAwning = prog.hasUpgrade('goldenAwning');
  const herbs = prog.hasUpgrade('herbPlanters');
  const kettle = prog.hasUpgrade('cozyTea');

  scene.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 70, GAME_WIDTH, GAME_HEIGHT, 'px_kitchen_floor');

  // Sunny town window view behind serving counter
  scene.add.tileSprite(GAME_WIDTH / 2, 72, GAME_WIDTH / 2, 144, 'px_sky').setScale(2);
  scene.pxClouds = scene.add.tileSprite(GAME_WIDTH / 2, 62, GAME_WIDTH / 2, 120, 'px_clouds').setScale(2);
  scene.add.tileSprite(GAME_WIDTH / 2, 126, GAME_WIDTH / 2, 110, 'px_town').setScale(1.8);

  const g = scene.add.graphics();
  // Warm golden hearth light glow cast across right side of kitchen floor
  g.fillStyle(0xff9f1c, 0.08);
  g.fillCircle(1140, 396, 220);
  g.fillStyle(0xffe066, 0.06);
  g.fillCircle(1140, 396, 130);

  // Woven cozy patisserie runner rug in center kitchen floor
  g.fillStyle(0x8c2f39, 0.22);
  g.fillRoundedRect(320, 310, 560, 290, 20);
  g.lineStyle(3, 0xb86634, 0.35);
  g.strokeRoundedRect(330, 320, 540, 270, 14);

  // Left wooden pantry runner ledge behind ingredient crates
  g.fillStyle(0x6e3a20, 0.9);
  g.fillRect(22, 234, 152, 464);
  g.fillStyle(0x8c4e2a, 0.9);
  g.fillRect(22, 234, 144, 464);
  g.fillStyle(0xd99b66, 0.6);
  g.fillRect(166, 234, 5, 464);

  // Right brick hearth stone apron under the oven
  g.fillStyle(0x57534e, 0.55);
  g.fillRoundedRect(1056, 274, 198, 250, 12);
  g.lineStyle(3, 0x44403c, 0.7);
  g.strokeRoundedRect(1056, 274, 198, 250, 12);

  // Scalloped Bakery Awning across top
  const stripeA = goldAwning ? 0xf59e0b : 0xd9485f;
  const stripeAShade = goldAwning ? 0xb45309 : 0xb33247;
  for (let i = 0; i < 20; i++) {
    g.fillStyle(i % 2 === 0 ? stripeA : 0xfff6e5, 1);
    g.fillRect(i * 64, 0, 64, 30);
    g.fillStyle(i % 2 === 0 ? stripeAShade : 0xebd7bc, 1);
    g.fillRect(i * 64, 30, 64, 7);
  }
  g.fillStyle(0x2d1810, 1);
  g.fillRect(0, 37, GAME_WIDTH, 4);

  // Heavy oak front serving counter + glass pastry display hoods
  g.fillStyle(0x2d1810, 1); g.fillRect(0, 166, GAME_WIDTH, 66);
  g.fillStyle(0x8c4e2a, 1); g.fillRect(0, 170, GAME_WIDTH, 54);
  g.fillStyle(0xc8824e, 1); g.fillRect(0, 170, GAME_WIDTH, 18);
  g.fillStyle(0xe8b27d, 1); g.fillRect(0, 170, GAME_WIDTH, 5);
  g.fillStyle(0x2d1810, 0.22); g.fillRect(0, 232, GAME_WIDTH, 12);

  // Glass pastry display domes on left & right wings of counter
  [265, 1005].forEach((dx) => {
    g.fillStyle(0xbae6fd, 0.28);
    g.fillRoundedRect(dx - 84, 162, 168, 42, 14);
    g.lineStyle(2, 0xffffff, 0.6);
    g.strokeRoundedRect(dx - 84, 162, 168, 42, 14);
  });

  // Wooden border walls
  g.fillStyle(0x4a2818, 1);
  g.fillRect(0, 166, 22, GAME_HEIGHT - 166);
  g.fillRect(GAME_WIDTH - 22, 166, 22, GAME_HEIGHT - 166);
  g.fillRect(0, GAME_HEIGHT - 22, GAME_WIDTH, 22);

  // Cozy kitchen props (flour sacks, milk & eggs, plus purchased decor!)
  scene.add.image(66, 650, 'prop_flour').setScale(1.3).setDepth(10);
  scene.add.image(122, 654, 'prop_flour').setScale(1.15).setDepth(10);
  scene.add.image(108, 184, 'prop_milk_eggs').setScale(1.25).setDepth(12);
  if (kettle) {
    scene.add.image(1176, 182, 'prop_kettle').setScale(1.3).setDepth(12);
  }
  if (herbs) {
    scene.add.image(58, 258, 'prop_herbs').setScale(1.25).setDepth(12);
    scene.add.image(1222, 258, 'prop_herbs').setScale(1.25).setDepth(12);
  }
}

/**
 * FRAMELESS COZY BAKERY OPENING SCREEN — Zero giant cream modal card!
 * Open, sunlit patisserie interior with glowing brick oven, bustling baker carrying fresh pastries,
 * villagers at the counter, floating wooden signboard logo, and warm floor-edge buttons.
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenuScene'); }

  create() {
    bakeryUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    drawBakeryBackdrop(this, progress);

    // Living kitchen props (pantry crates, prep bowl, glowing brick oven with steam!)
    this.add.image(102, 336, 'st_crate').setScale(1.45).setDepth(12);
    this.add.sprite(102, 332, 'px_food', FOOD_FRAMES.donutPink).setScale(2.4).setDepth(13);
    this.add.image(102, 466, 'st_crate').setScale(1.45).setDepth(12);
    this.add.sprite(102, 462, 'px_food', FOOD_FRAMES.cupcake).setScale(2.4).setDepth(13);

    this.add.image(420, 444, 'st_bowl').setScale(1.5).setDepth(12);
    this.add.image(856, 444, 'st_board').setScale(1.5).setDepth(12);
    this.add.image(856, 440, 'cake_cut_4').setScale(1.18).setDepth(13);

    const ovenKey = progress.hasUpgrade('turboOven') ? 'st_oven_turbo' : 'st_oven_lit';
    const oven = this.add.image(1148, 390, ovenKey).setScale(1.75).setDepth(12);
    this.tweens.add({ targets: oven, scaleX: 1.78, scaleY: 1.72, duration: 550, yoyo: true, repeat: -1 });

    // Ambient warm oven steam puffs
    this.time.addEvent({
      delay: 750,
      loop: true,
      callback: () => {
        const puff = this.add.circle(1148 + Phaser.Math.Between(-16, 16), 344, 6, 0xfff8ec, 0.72).setDepth(16);
        this.tweens.add({ targets: puff, y: 274, scale: 2.0, alpha: 0, duration: 900, onComplete: () => puff.destroy() });
      },
    });

    [220, 310, 960, 1050].forEach((px, i) => {
      const f = [FOOD_FRAMES.donutPink, FOOD_FRAMES.cupcake, FOOD_FRAMES.donutChoco, FOOD_FRAMES.pieSlice][i];
      this.add.sprite(px, 186, 'px_food', f).setScale(2.3).setDepth(12);
    });
    this.add.image(640, 196, 'st_bell').setScale(1.05).setDepth(12);

    [0, 3, 6].forEach((frame, i) => {
      const vx = 420 + i * 220;
      const npc = this.add.sprite(vx, 140, 'px_npc', frame).setScale(4.0).setDepth(10);
      this.tweens.add({ targets: npc, y: 134, duration: 900 + i * 180, yoyo: true, repeat: -1 });
    });

    if (!this.anims.exists('baker_walk_x')) {
      this.anims.create({
        key: 'baker_walk_x',
        frames: this.anims.generateFrameNumbers('px_hero', { start: 0, end: 2 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    this.demoBaker = this.add.sprite(340, 560, 'px_hero', 0).setScale(4.5).setFlipX(true).setDepth(20);
    this.demoBaker.play('baker_walk_x');
    this.demoHat = this.add.image(340, 520, 'px_chef_hat').setScale(3.5).setDepth(21);
    this.demoTreat = this.add.sprite(340, 492, 'px_food', FOOD_FRAMES.donutPink).setScale(2.3).setDepth(22);
    this.demoDir = 1;

    // COMPACT TOP-LEFT BAKERY LEDGER STATS PILL
    const sg = this.add.graphics().setDepth(30);
    sg.fillStyle(0x361c12, 0.88); sg.fillRoundedRect(18, 12, 232, 34, 17);
    sg.lineStyle(2, 0xe0a96d, 0.9); sg.strokeRoundedRect(18, 12, 232, 34, 17);
    this.add.text(134, 29, `★ ${progress.getTotalStars()}/24   •   ${progress.data.coins} COINS`, {
      fontFamily: UI_FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffe066',
    }).setOrigin(0.5).setDepth(31);

    // TINY TOP-RIGHT UTILITY PILLS
    this.makeMiniPill(GAME_WIDTH - 126, 29, 72, 32, 'SFX', () => {
      bakeryUI.openSettings({ onReset: () => { progress.resetAll(); this.scene.restart(); } });
    });
    this.makeMiniPill(GAME_WIDTH - 48, 29, 60, 32, 'FS', () => bakeryUI.toggleFullscreen());

    // FLOATING HAND-CRAFTED PATISSERIE WOODEN SIGNBOARD (Zero giant cream rectangle!)
    const signWrap = this.add.container(GAME_WIDTH / 2, 316).setDepth(26);
    const ribbon = this.add.image(0, -14, 'ui_ribbon_red').setScale(5.0, 3.8);
    const title = this.add.text(0, -20, 'TINY BAKERS', {
      fontFamily: UI_FONT, fontSize: '54px', fontStyle: 'bold',
      color: '#fff9e6', stroke: '#59181c', strokeThickness: 8,
    }).setOrigin(0.5);
    const subBg = this.add.graphics();
    subBg.fillStyle(0x4a2818, 0.9); subBg.fillRoundedRect(-172, 28, 344, 30, 15);
    subBg.lineStyle(2, 0xffe066, 0.9); subBg.strokeRoundedRect(-172, 28, 344, 30, 15);
    const sub = this.add.text(0, 43, 'COZY PATISSERIE & BAKERY SIM', {
      fontFamily: UI_FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffe066',
    }).setOrigin(0.5);
    signWrap.add([ribbon, title, subBg, sub]);
    this.tweens.add({ targets: signWrap, y: 310, duration: 2000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    // CLEAN INVITING PLAY BUTTON + COMPACT SECONDARY PILLS (No boxy panel!)
    const startId = Math.min(8, progress.data.unlockedLevel || 1);
    const playBtn = this.makeHeroBtn(GAME_WIDTH / 2, 578, 336, 64, `OPEN BAKERY  (DAY ${startId})  ▶`, 0x8c4e2a, '#fff9e6', () => {
      this.scene.start('GameScene', { levelId: startId });
    });
    this.tweens.add({ targets: playBtn, scale: 1.03, duration: 1150, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    this.makeSecondaryBtn(GAME_WIDTH / 2 - 108, 650, 174, 40, 'RECIPE DAYS', 0x2a7f62, '#fff9e6', () => {
      this.scene.start('LevelSelectScene');
    });
    this.makeSecondaryBtn(GAME_WIDTH / 2 + 108, 650, 174, 40, 'BAKERY SHOP', 0xf59e0b, '#3b1e10', () => {
      bakeryUI.openShop(progress, { onChanged: () => this.scene.restart() });
    });
  }

  update(t, delta) {
    const dt = delta / 1000;
    if (this.pxClouds) this.pxClouds.tilePositionX += dt * 14;
    if (this.demoBaker) {
      this.demoBaker.x += this.demoDir * 110 * dt;
      if (this.demoBaker.x > 940) { this.demoDir = -1; this.demoBaker.setFlipX(false); }
      else if (this.demoBaker.x < 300) { this.demoDir = 1; this.demoBaker.setFlipX(true); }
      const bob = Math.sin(t * 0.014) * 3;
      this.demoHat.setPosition(this.demoBaker.x, this.demoBaker.y - 39 + bob);
      this.demoTreat.setPosition(this.demoBaker.x, this.demoBaker.y - 70 + bob);
    }
  }

  makeHeroBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x2d1810, 0.45); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(3.5, 0xffe066, 1); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, {
      fontFamily: UI_FONT, fontSize: '23px', fontStyle: 'bold', color: textCol, stroke: '#2d1810', strokeThickness: 4,
    }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
    return c;
  }

  makeSecondaryBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x2d1810, 0.35); g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(2.5, 0xfff6e5, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, { fontFamily: UI_FONT, fontSize: '16px', fontStyle: 'bold', color: textCol }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  makeMiniPill(x, y, w, h, label, onClick) {
    const c = this.add.container(x, y).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x361c12, 0.88); g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.lineStyle(2, 0xe0a96d, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    const t = this.add.text(0, 0, label, { fontFamily: UI_FONT, fontSize: '14px', fontStyle: 'bold', color: '#fff6e5' }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }
}
