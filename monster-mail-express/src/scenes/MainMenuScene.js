import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { PAINT_TINTS, ProgressManager } from '../systems/ProgressManager.js';
import { mailUI } from '../ui/MailUI.js';

export const MAIL_FONT = '"Fredoka", "Trebuchet MS", sans-serif';

export function makeGlossPanel(scene, x, y, w, h, key = 'ui_panel_white') {
  return scene.add.nineslice(x, y, key, null, w, h, 16, 16, 16, 20);
}

/**
 * Lush, sunlit illustrated top-down town:
 * Soft meadow parks, flowerbeds, central fountain plaza, sidewalks, zebra crosswalks,
 * asphalt boulevards, canal bridges, Post Office HQ, and drifting cloud shadows!
 */
export function drawTownWorld(scene, { showPlazaFountain = true } = {}) {
  const g = scene.add.graphics();
  // Warm sunlit meadow grass base + soft organic grass hills
  g.fillStyle(0x7ac766, 1);
  g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  g.fillStyle(0x88d474, 0.55);
  g.fillEllipse(420, 140, 320, 120);
  g.fillEllipse(840, 390, 420, 140);
  g.fillEllipse(140, 460, 180, 150);
  g.fillEllipse(1140, 290, 220, 190);

  // Sparkling blue town canal along the southern waterfront
  g.fillStyle(0x0ea5e9, 1); g.fillRect(0, 616, GAME_WIDTH, 60);
  g.fillStyle(0x38bdf8, 1); g.fillRect(0, 622, GAME_WIDTH, 48);
  g.fillStyle(0xbae6fd, 0.55);
  for (let wx = 20; wx < GAME_WIDTH; wx += 110) {
    g.fillRoundedRect(wx, 634, 46, 5, 3);
    g.fillRoundedRect(wx + 40, 654, 34, 4, 2);
  }
  // Stone canal embankments
  g.fillStyle(0xcbd5e1, 1); g.fillRect(0, 610, GAME_WIDTH, 8);
  g.fillStyle(0x94a3b8, 1); g.fillRect(0, 674, GAME_WIDTH, 6);

  // Central Town Park Stone Plaza (between North & South Boulevards)
  if (showPlazaFountain) {
    g.fillStyle(0xe2e8f0, 0.9);
    g.fillRoundedRect(540, 346, 200, 102, 22);
    g.lineStyle(3, 0x94a3b8, 0.8);
    g.strokeRoundedRect(540, 346, 200, 102, 22);
    // Warm wooden park benches
    g.fillStyle(0xb45309, 1);
    g.fillRoundedRect(560, 362, 34, 10, 3);
    g.fillRoundedRect(686, 362, 34, 10, 3);
    g.fillRoundedRect(560, 422, 34, 10, 3);
    g.fillRoundedRect(686, 422, 34, 10, 3);
  }

  // Sidewalks + Asphalt Boulevards
  const drawRoadH = (y, h = 88) => {
    g.fillStyle(0xe2e8f0, 1); g.fillRect(0, y - 12, GAME_WIDTH, h + 24);
    g.lineStyle(2, 0x94a3b8, 0.8);
    g.lineBetween(0, y - 12, GAME_WIDTH, y - 12);
    g.lineBetween(0, y + h + 12, GAME_WIDTH, y + h + 12);
    g.fillStyle(0x334155, 1); g.fillRect(0, y, GAME_WIDTH, h);
    g.fillStyle(0xfacc15, 0.92);
    for (let dx = 18; dx < GAME_WIDTH; dx += 52) g.fillRect(dx, y + h / 2 - 2.5, 28, 5);
  };
  const drawRoadV = (x, w = 84) => {
    g.fillStyle(0xe2e8f0, 1); g.fillRect(x - 12, 0, w + 24, GAME_HEIGHT);
    g.lineStyle(2, 0x94a3b8, 0.8);
    g.lineBetween(x - 12, 0, x - 12, GAME_HEIGHT);
    g.lineBetween(x + w + 12, 0, x + w + 12, GAME_HEIGHT);
    g.fillStyle(0x334155, 1); g.fillRect(x, 0, w, GAME_HEIGHT);
    g.fillStyle(0xfacc15, 0.92);
    for (let dy = 18; dy < GAME_HEIGHT; dy += 52) g.fillRect(x + w / 2 - 2.5, dy, 5, 28);
  };

  drawRoadH(236, 88);
  drawRoadH(472, 88);
  drawRoadV(204, 84);
  drawRoadV(992, 84);

  // Clean intersection asphalt squares + white zebra crosswalk stripes!
  const intersections = [
    [204, 236], [992, 236],
    [204, 472], [992, 472],
  ];
  intersections.forEach(([ix, iy]) => {
    g.fillStyle(0x334155, 1);
    g.fillRect(ix, iy, 84, 88);
    g.fillStyle(0xf8fafc, 0.85);
    for (let s = 0; s < 5; s++) {
      g.fillRect(ix + 8 + s * 15, iy - 10, 9, 8);
      g.fillRect(ix + 8 + s * 15, iy + 90, 9, 8);
      g.fillRect(ix - 10, iy + 8 + s * 16, 8, 9);
      g.fillRect(ix + 86, iy + 8 + s * 16, 8, 9);
    }
  });

  // Wooden & Stone Bridges over Canal
  [204, 992].forEach((bx) => {
    g.fillStyle(0x92400e, 1); g.fillRect(bx - 12, 608, 108, 72);
    g.fillStyle(0x475569, 1); g.fillRect(bx, 608, 84, 72);
    g.fillStyle(0xfef3c7, 0.85);
    g.fillRect(bx - 9, 610, 5, 68);
    g.fillRect(bx + 88, 610, 5, 68);
  });

  // Colorful flowerbeds around parks
  const flowerClusters = [
    [350, 382], [440, 412], [850, 384], [912, 424],
    [76, 382], [1166, 392], [500, 594], [790, 594],
  ];
  const petals = [0xf472b6, 0xfacc15, 0xfb7185, 0xffffff];
  flowerClusters.forEach(([fx, fy], idx) => {
    g.fillStyle(0x2d6a4f, 0.8); g.fillCircle(fx, fy, 11);
    g.fillStyle(petals[idx % petals.length], 1);
    g.fillCircle(fx - 4, fy - 3, 3.5);
    g.fillCircle(fx + 4, fy + 2, 3.5);
    g.fillCircle(fx + 1, fy - 5, 3);
  });

  // Post Office HQ on West Plaza
  scene.add.image(98, 154, 'post_office').setScale(0.96).setDepth(6);

  // Park Fountain in Central Plaza
  if (showPlazaFountain) {
    scene.add.image(640, 396, 'park_fountain').setScale(0.95).setDepth(5);
  }

  // Lush Park Trees (all safely on grass banks, none in canal!)
  [
    [148, 416], [68, 444], [1152, 146], [1222, 192],
    [1146, 418], [1224, 376], [380, 592], [870, 592],
  ].forEach(([tx, ty]) => scene.add.image(tx, ty, 'town_tree').setScale(1.0).setDepth(6));

  // Soft drifting cloud shadows across the sunlit town (kept at depth 8 so UI/cards ALWAYS sit cleanly on top!)
  scene.cloudShadows = [
    scene.add.image(220, 180, 'cloud_shadow').setScale(1.5).setDepth(8),
    scene.add.image(880, 460, 'cloud_shadow').setScale(1.8).setDepth(8),
  ];
}

export function stepTownWorld(scene, dt) {
  if (!scene.cloudShadows) return;
  scene.cloudShadows.forEach((c, i) => {
    c.x += (18 + i * 7) * dt;
    if (c.x > GAME_WIDTH + 180) c.x = -180;
  });
}

/**
 * FRAMELESS, IMMERSIVE OPENING SCREEN — Zero grey modal boxes!
 * Sunlit living town fills the entire viewport with Milo's hero delivery van cruising the boulevard,
 * floating illustrated title emblem in the open park sky, and a clean bottom action bar.
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenuScene'); }

  create() {
    mailUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    drawTownWorld(this, { showPlazaFountain: true });

    // Varied sunlit neighborhood cottages along the top avenue
    const houseKeys = ['house_red', 'house_blue', 'house_green', 'house_gold'];
    [376, 554, 732, 910].forEach((hx, i) => this.add.image(hx, 150, houseKeys[i]).setScale(1.05).setDepth(6));

    // Ambient pedestrians strolling along sidewalks
    this.menuPeds = [
      { sp: this.add.sprite(330, 212, 'px_npc', 3).setScale(2.5).setDepth(12), vx: 28, minX: 310, maxX: 930 },
      { sp: this.add.sprite(860, 450, 'px_npc', 6).setScale(2.5).setDepth(12), vx: -24, minX: 330, maxX: 930 },
    ];

    // Milo's Hero Delivery Van cruising prominently around the Town Square boulevard!
    this.demoVan = this.add.image(246, 280, 'mail_van')
      .setScale(1.55)
      .setTint(PAINT_TINTS[progress.data.paint] || 0xffffff)
      .setDepth(16);
    this.demoTaxi = this.add.image(1034, 516, 'car_taxi').setScale(1.18).setDepth(15);
    this.demoTeal = this.add.image(680, 516, 'car_teal').setScale(1.15).setDepth(15);
    this.demoWaypoints = [
      { x: 1034, y: 280 },
      { x: 1034, y: 516 },
      { x: 246, y: 516 },
      { x: 246, y: 280 },
    ];
    this.wpIdx = 0;
    this.taxiWp = 2;
    this.tealWp = 3;

    // COMPACT TOP-LEFT DELIVERY STATS PILL (no giant box!)
    const statG = this.add.graphics().setDepth(30);
    statG.fillStyle(0x0f172a, 0.78);
    statG.fillRoundedRect(18, 16, 232, 38, 19);
    statG.lineStyle(2, 0xffffff, 0.25);
    statG.strokeRoundedRect(18, 16, 232, 38, 19);
    this.add.image(40, 35, 'ui_star_gold').setScale(0.34).setDepth(31);
    this.add.text(58, 35, `${progress.getTotalStars()}/24 STARS   •   ${progress.data.coins} C`, {
      fontFamily: MAIL_FONT, fontSize: '15px', fontStyle: 'bold', color: '#fef08a',
    }).setOrigin(0, 0.5).setDepth(31);

    // TINY TOP-RIGHT FULLSCREEN & AUDIO ICON PILLS
    this.makeMiniPill(GAME_WIDTH - 134, 35, 76, 36, 'AUDIO', () => {
      mailUI.openSettings({ onReset: () => { progress.resetAll(); this.scene.restart(); } });
    });
    this.makeMiniPill(GAME_WIDTH - 52, 35, 64, 36, 'FS', () => mailUI.toggleFullscreen());

    // FLOATING ILLUSTRATED GAME LOGO (No rectangular card behind it — lives right in the sunlit world!)
    const logoY = 310;
    const logoWrap = this.add.container(GAME_WIDTH / 2, logoY).setDepth(28);
    // Warm sunlit badge emblem behind logo
    const badge = this.add.graphics();
    badge.fillStyle(0x1e3a8a, 0.92);
    badge.fillRoundedRect(-275, -54, 550, 92, 46);
    badge.lineStyle(5, 0xfacc15, 1);
    badge.strokeRoundedRect(-275, -54, 550, 92, 46);
    // Floating red Express ribbon below
    badge.fillStyle(0xe63946, 1);
    badge.fillRoundedRect(-124, 24, 248, 34, 17);
    badge.lineStyle(3, 0xffffff, 1);
    badge.strokeRoundedRect(-124, 24, 248, 34, 17);

    const parcelIcon = this.add.image(-226, -8, 'mail_parcel').setScale(0.95).setAngle(-12);
    const titleTxt = this.add.text(14, -10, 'MONSTER MAIL', {
      fontFamily: MAIL_FONT, fontSize: '52px', fontStyle: 'bold',
      color: '#ffffff', stroke: '#0f172a', strokeThickness: 8,
    }).setOrigin(0.5);
    const subTxt = this.add.text(0, 41, 'EXPRESS DELIVERY', {
      fontFamily: MAIL_FONT, fontSize: '16px', fontStyle: 'bold', color: '#fef08a', letterSpacing: 2,
    }).setOrigin(0.5);

    logoWrap.add([badge, parcelIcon, titleTxt, subTxt]);
    this.tweens.add({ targets: logoWrap, y: logoY - 6, duration: 1900, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    // PRIMARY ACTION + COMPACT SECONDARY CONTROLS FLOATING CLEANLY OVER LOWER PARK!
    const startId = Math.min(8, progress.data.unlockedLevel || 1);
    const playBtn = this.makeHeroBtn(GAME_WIDTH / 2, 514, 320, 68, `DRIVE ROUTE ${startId}  ▶`, 0x16a34a, 0x14532d, () => {
      this.scene.start('GameScene', { levelId: startId });
    });
    this.tweens.add({ targets: playBtn, scale: 1.03, duration: 1100, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    // Compact secondary buttons sitting cleanly beneath PLAY
    this.makeSecondaryBtn(GAME_WIDTH / 2 - 110, 584, 172, 44, 'TOWN MAP', 0xfacc15, '#3b2200', () => {
      this.scene.start('LevelSelectScene');
    });
    this.makeSecondaryBtn(GAME_WIDTH / 2 + 110, 584, 172, 44, 'VAN GARAGE', 0x2563eb, '#ffffff', () => {
      mailUI.openGarage(progress, { onChanged: () => this.scene.restart() });
    });
  }

  stepLoop(sprite, wpIdx, speed, dt) {
    const wp = this.demoWaypoints[wpIdx];
    const dist = Phaser.Math.Distance.Between(sprite.x, sprite.y, wp.x, wp.y);
    if (dist < 10) return (wpIdx + 1) % this.demoWaypoints.length;
    const ang = Phaser.Math.Angle.Between(sprite.x, sprite.y, wp.x, wp.y);
    sprite.x += Math.cos(ang) * speed * dt;
    sprite.y += Math.sin(ang) * speed * dt;
    sprite.setRotation(ang);
    return wpIdx;
  }

  update(_t, delta) {
    const dt = delta / 1000;
    stepTownWorld(this, dt);
    this.wpIdx = this.stepLoop(this.demoVan, this.wpIdx, 200, dt);
    this.taxiWp = this.stepLoop(this.demoTaxi, this.taxiWp, 145, dt);
    this.tealWp = this.stepLoop(this.demoTeal, this.tealWp, 120, dt);
    if (this.menuPeds) {
      this.menuPeds.forEach((p) => {
        p.sp.x += p.vx * dt;
        if (p.sp.x > p.maxX || p.sp.x < p.minX) p.vx *= -1;
      });
    }
  }

  makeHeroBtn(x, y, w, h, label, fillCol, borderCol, onClick) {
    const c = this.add.container(x, y).setDepth(32);
    const g = this.add.graphics();
    g.fillStyle(0x0f172a, 0.35); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(4, 0xffffff, 0.95); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, {
      fontFamily: MAIL_FONT, fontSize: '25px', fontStyle: 'bold', color: '#ffffff', stroke: borderCol ? `#${borderCol.toString(16).padStart(6, '0')}` : '#0f172a', strokeThickness: 4,
    }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
    return c;
  }

  makeSecondaryBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(32);
    const g = this.add.graphics();
    g.fillStyle(0x0f172a, 0.3); g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(3, 0xffffff, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, {
      fontFamily: MAIL_FONT, fontSize: '16px', fontStyle: 'bold', color: textCol,
    }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  makeMiniPill(x, y, w, h, label, onClick) {
    const c = this.add.container(x, y).setDepth(32);
    const g = this.add.graphics();
    g.fillStyle(0x0f172a, 0.78); g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(2, 0xffffff, 0.28); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    const t = this.add.text(0, 0, label, { fontFamily: MAIL_FONT, fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }
}
