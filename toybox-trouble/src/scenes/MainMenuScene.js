import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { toyUI } from '../ui/ToyUI.js';

export const TOY_FONT = '"Chakra Petch", sans-serif';

export function makeSciFiPlate(scene, x, y, w, h, key = 'sf_panel_blue') {
  return scene.add.nineslice(x, y, key, null, w, h, 24, 24, 26, 16);
}

/**
 * Warm Industrial Mechanical Toy Factory backdrop:
 * Brushed charcoal-bronze walls, hanging amber workshop lamps with volumetric light cones,
 * brass gears, copper steam pipes, and overhead steel hazard gantry beam!
 */
export function drawWorkshopBackdrop(scene, { hasSteamUpgrade = false } = {}) {
  const g = scene.add.graphics();
  g.fillGradientStyle(0x1c1917, 0x1c1917, 0x292524, 0x292524, 1);
  g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Subtle warm amber drafting grid
  g.lineStyle(1, 0xf59e0b, 0.06);
  for (let x = 0; x <= GAME_WIDTH; x += 32) g.lineBetween(x, 0, x, GAME_HEIGHT);
  for (let y = 0; y <= GAME_HEIGHT; y += 32) g.lineBetween(0, y, GAME_WIDTH, y);

  // Vertical riveted structural steel pillars
  [54, 1226].forEach((px) => {
    g.fillStyle(0x3f3a36, 1);
    g.fillRect(px - 20, 0, 40, GAME_HEIGHT);
    g.lineStyle(2, 0x57534e, 0.9);
    g.strokeRect(px - 20, 0, 40, GAME_HEIGHT);
    g.fillStyle(0xb45309, 0.85);
    for (let ry = 40; ry < GAME_HEIGHT; ry += 56) {
      g.fillCircle(px - 10, ry, 3);
      g.fillCircle(px + 10, ry, 3);
    }
  });

  // Hanging warm industrial workshop lamps + soft amber light cones
  [290, 990].forEach((lx) => {
    g.fillStyle(0xf59e0b, 0.075);
    g.fillTriangle(lx, 74, lx - 210, 620, lx + 210, 620);
    g.fillStyle(0x44403c, 1);
    g.fillRect(lx - 4, 0, 8, 56);
    g.fillStyle(0x78350f, 1);
    g.fillTriangle(lx - 34, 76, lx + 34, 76, lx, 50);
    g.fillStyle(0xfef08a, 0.95);
    g.fillEllipse(lx, 77, 44, 10);
  });

  // Overhead Steel & Amber Hazard Gantry Beam (where the Mechanical Claw glides!)
  g.fillStyle(0x27272a, 1);
  g.fillRect(0, 86, GAME_WIDTH, 24);
  g.fillStyle(0xf59e0b, 0.9);
  for (let hx = 0; hx < GAME_WIDTH; hx += 48) {
    g.fillTriangle(hx, 110, hx + 20, 110, hx + 30, 86);
  }
  g.lineStyle(3, 0xd97706, 0.85);
  g.lineBetween(0, 86, GAME_WIDTH, 86);
  g.lineBetween(0, 110, GAME_WIDTH, 110);

  // Brass Steam Pipes along side walls
  [92, 1188].forEach((px) => {
    g.fillStyle(0xb45309, 0.9);
    g.fillRect(px - 7, 110, 14, 510);
    g.fillStyle(0xf59e0b, 0.65);
    g.fillRect(px - 4, 110, 4, 510);
    [230, 400, 540].forEach((vy) => {
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(px - 12, vy - 5, 24, 10, 3);
    });
  });

  // Factory floor deck
  g.fillStyle(0x181412, 1);
  g.fillRect(0, 620, GAME_WIDTH, GAME_HEIGHT - 620);
  g.fillStyle(0x78350f, 0.55);
  g.fillRect(0, 620, GAME_WIDTH, 8);
  g.lineStyle(2, 0xd97706, 0.7);
  g.lineBetween(0, 620, GAME_WIDTH, 620);

  // Spinning warm brass & steel industrial gears in upper background
  scene.bpGears = [];
  [
    { x: 168, y: 274, r: 72, teeth: 12, speed: 0.35 },
    { x: 1112, y: 274, r: 72, teeth: 12, speed: -0.35 },
    { x: 244, y: 344, r: 38, teeth: 8, speed: -0.62 },
    { x: 1036, y: 344, r: 38, teeth: 8, speed: 0.62 },
  ].forEach((s) => {
    const cg = scene.add.graphics({ x: s.x, y: s.y });
    cg.fillStyle(0x451a03, 0.55);
    cg.lineStyle(2, 0xf59e0b, 0.45);
    const pts = [];
    for (let i = 0; i < s.teeth * 2; i++) {
      const a = (i * Math.PI) / s.teeth;
      const rad = i % 2 === 0 ? s.r : s.r - 11;
      pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }
    cg.fillPoints(pts, true); cg.strokePoints(pts, true);
    cg.fillStyle(0x1c1917, 0.95); cg.fillCircle(0, 0, s.r * 0.36); cg.strokeCircle(0, 0, s.r * 0.36);
    scene.bpGears.push({ g: cg, speed: s.speed });
  });

  scene.steamTimer = scene.time.addEvent({
    delay: hasSteamUpgrade ? 950 : 1850,
    loop: true,
    callback: () => {
      const sx = Math.random() < 0.5 ? 92 : 1188;
      const puff = scene.add.circle(sx, 225, 9, 0xfef3c7, 0.28).setDepth(3);
      scene.tweens.add({
        targets: puff, y: 150, x: sx + (sx < 640 ? 22 : -22), scale: 2.3, alpha: 0, duration: 1400,
        onComplete: () => puff.destroy(),
      });
    },
  });
}

/**
 * FRAMELESS WARM INDUSTRIAL FACTORY MENU — Zero giant grey rectangular card!
 * Full animated workshop with gliding crane, spinning brass gears, scrolling wooden-toy conveyor,
 * stenciled iron workshop logo, and clean steel walkway controls.
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenuScene'); }

  create() {
    toyUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    drawWorkshopBackdrop(this, { hasSteamUpgrade: progress.hasUpgrade('steamBonus') });

    // Overhead Mechanical Claw gliding cleanly along the upper gantry carrying a 3D Cube!
    this.demoTrolley = this.add.rectangle(360, 98, 62, 26, 0xf59e0b).setStrokeStyle(3, 0x1c1917).setDepth(11);
    this.demoCable = this.add.rectangle(360, 128, 8, 42, 0xa8a29e).setDepth(10);
    this.demoClaw = this.add.image(360, 152, 'crane_claw').setScale(1.0).setDepth(12);
    this.demoToy = this.add.image(360, 194, 'shape_cube').setScale(0.84).setDepth(11);
    this.demoDir = 1;

    // Live animated scrolling factory conveyor belt across the bottom floor carrying painted toys!
    const bgBelt = this.add.graphics().setDepth(4);
    bgBelt.fillStyle(0x27272a, 1);
    bgBelt.fillRoundedRect(108, 566, GAME_WIDTH - 216, 46, 16);
    bgBelt.lineStyle(3, 0xd97706, 0.9);
    bgBelt.strokeRoundedRect(108, 566, GAME_WIDTH - 216, 46, 16);
    [126, GAME_WIDTH - 126].forEach((rx) => {
      bgBelt.fillStyle(0xb45309, 1); bgBelt.fillCircle(rx, 589, 16);
      bgBelt.fillStyle(0xfef3c7, 0.8); bgBelt.fillCircle(rx, 589, 5);
    });

    this.menuTreads = [];
    for (let tx = 148; tx <= GAME_WIDTH - 148; tx += 44) {
      this.menuTreads.push(this.add.rectangle(tx, 589, 6, 32, 0x52525b, 0.9).setDepth(5));
    }

    const demoShapes = ['shape_circle', 'shape_square', 'shape_triangle', 'shape_cone', 'shape_cylinder', 'shape_cube'];
    this.beltToys = demoShapes.map((sk, i) =>
      this.add.image(190 + i * 170, 542, sk).setScale(0.68).setDepth(6)
    );

    // Compact Top-Left Workshop Telemetry Pill
    const sg = this.add.graphics().setDepth(20);
    sg.fillStyle(0x1c1917, 0.88); sg.fillRoundedRect(18, 16, 252, 34, 17);
    sg.lineStyle(2, 0xb45309, 0.9); sg.strokeRoundedRect(18, 16, 252, 34, 17);
    this.statsTxt = this.add.text(144, 33, '', {
      fontFamily: TOY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#fde68a',
    }).setOrigin(0.5).setDepth(21);
    this.refreshStats(progress);

    // Tiny Top-Right Utility Pills
    this.makeMiniPill(GAME_WIDTH - 126, 33, 72, 34, 'SFX', () => {
      toyUI.openSettings({ onReset: () => { progress.resetAll(); this.scene.restart(); } });
    });
    this.makeMiniPill(GAME_WIDTH - 48, 33, 60, 34, 'FS', () => toyUI.toggleFullscreen());

    // FLOATING STENCILED IRON & BRASS WORKSHOP LOGO (Zero giant grey slab!)
    const logoWrap = this.add.container(GAME_WIDTH / 2, 286).setDepth(20);
    const lg = this.add.graphics();
    // Cast-iron riveted plaque beam directly behind title letters
    lg.fillStyle(0x141210, 0.92); lg.fillRoundedRect(-296, -44, 592, 92, 16);
    lg.lineStyle(3.5, 0xf59e0b, 1); lg.strokeRoundedRect(-296, -44, 592, 92, 16);
    // Brass corner rivets
    [[-280, -28], [280, -28], [-280, 32], [280, 32]].forEach(([rx, ry]) => {
      lg.fillStyle(0xf59e0b, 1); lg.fillCircle(rx, ry, 4.5);
    });
    const subTop = this.add.text(0, -60, 'MECHANICAL TOY FACTORY  //  LINE 04', {
      fontFamily: TOY_FONT, fontSize: '13px', fontStyle: 'bold', color: '#fbbf24', letterSpacing: 2,
    }).setOrigin(0.5);
    const title = this.add.text(0, 2, 'TOYBOX TROUBLE', {
      fontFamily: TOY_FONT, fontSize: '58px', fontStyle: 'bold',
      color: '#fef3c7', stroke: '#78350f', strokeThickness: 6,
    }).setOrigin(0.5);
    logoWrap.add([lg, subTop, title]);

    // CLEAN FLOATING ACTION CONTROLS (Open factory breathes around them!)
    const startId = Math.min(8, progress.data.unlockedLevel || 1);
    const playBtn = this.makeHeroBtn(GAME_WIDTH / 2, 412, 340, 64, `START SHIFT  (ORDER 0${startId})  ▶`, 0x16a34a, '#ffffff', () => {
      this.scene.start('GameScene', { levelId: startId });
    });
    this.tweens.add({ targets: playBtn, scale: 1.03, duration: 1150, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    this.makeSecondaryBtn(GAME_WIDTH / 2 - 114, 484, 184, 42, 'ASSEMBLY LINE', 0x2563eb, '#ffffff', () => {
      this.scene.start('LevelSelectScene');
    });
    this.makeSecondaryBtn(GAME_WIDTH / 2 + 114, 484, 184, 42, 'MACHINERY', 0xf59e0b, '#1c1917', () => {
      toyUI.openUpgrades(progress, { onChanged: () => this.refreshStats(progress) });
    });
  }

  refreshStats(progress) {
    if (!this.statsTxt) return;
    this.statsTxt.setText(`★ ${progress.getTotalStars()}/24   •   ${progress.data.bolts} BOLTS`);
  }

  update(_t, delta) {
    const dt = delta / 1000;
    if (this.bpGears) this.bpGears.forEach((g) => { g.g.rotation += g.speed * dt; });
    if (this.demoClaw) {
      this.demoClaw.x += this.demoDir * 170 * dt;
      if (this.demoClaw.x > 1060) this.demoDir = -1;
      if (this.demoClaw.x < 220) this.demoDir = 1;
      this.demoTrolley.x = this.demoClaw.x;
      this.demoCable.x = this.demoClaw.x;
      this.demoToy.x = this.demoClaw.x;
    }
    if (this.menuTreads) {
      this.menuTreads.forEach((tr) => {
        tr.x += 65 * dt;
        if (tr.x > GAME_WIDTH - 144) tr.x = 148;
      });
    }
    if (this.beltToys) {
      this.beltToys.forEach((sp) => {
        sp.x += 65 * dt;
        if (sp.x > GAME_WIDTH - 150) sp.x = 150;
      });
    }
  }

  makeHeroBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(24);
    const g = this.add.graphics();
    g.fillStyle(0x0c0a09, 0.5); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(3.5, 0xfef3c7, 0.95); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, 0, label, {
      fontFamily: TOY_FONT, fontSize: '21px', fontStyle: 'bold', color: textCol,
    }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
    return c;
  }

  makeSecondaryBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(24);
    const g = this.add.graphics();
    g.fillStyle(0x0c0a09, 0.4); g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(2, 0xfef3c7, 0.85); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, 0, label, { fontFamily: TOY_FONT, fontSize: '15px', fontStyle: 'bold', color: textCol }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  makeMiniPill(x, y, w, h, label, onClick) {
    const c = this.add.container(x, y).setDepth(24);
    const g = this.add.graphics();
    g.fillStyle(0x1c1917, 0.88); g.fillRoundedRect(-w / 2, -h / 2, w, h, 9);
    g.lineStyle(1.5, 0xb45309, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 9);
    const t = this.add.text(0, 0, label, { fontFamily: TOY_FONT, fontSize: '12px', fontStyle: 'bold', color: '#fef3c7' }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }
}
