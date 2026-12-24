import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { carnivalUI } from '../ui/CarnivalUI.js';

export const CQ_TITLE_FONT = '"Bungee", Georgia, serif';
export const CQ_BODY_FONT = '"Nunito", "Trebuchet MS", sans-serif';

export function makeOrnateCard(scene, x, y, w, h, tint = 0xfff8e7) {
  const bg = scene.add.nineslice(x, y, 'cq_panel_ornate', null, w, h, 16, 16, 16, 16).setTint(tint);
  const border = scene.add.nineslice(x, y, 'cq_border_ornate', null, w, h, 16, 16, 16, 16).setTint(0xffd166);
  return { bg, border };
}

export function drawCarnivalBackdrop(scene, { progress = null } = {}) {
  const hasLights = progress?.hasUpgrade?.('goldenLights') || false;
  const hasBalloons = progress?.hasUpgrade?.('balloonArch') || false;

  const g = scene.add.graphics();
  // Rich Twilight Sunset Fairground Sky (plum -> crimson -> coral -> warm gold)
  g.fillGradientStyle(0x190b30, 0x190b30, 0x621d50, 0x621d50, 1);
  g.fillRect(0, 0, GAME_WIDTH, 220);
  g.fillGradientStyle(0x621d50, 0x621d50, 0xe46757, 0xe46757, 1);
  g.fillRect(0, 220, GAME_WIDTH, 160);
  g.fillGradientStyle(0xe46757, 0xe46757, 0xffbd69, 0xffbd69, 1);
  g.fillRect(0, 380, GAME_WIDTH, 130);

  // Twinkling twilight stars
  scene.twinkleStars = [];
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 197) % (GAME_WIDTH - 40)) + 20;
    const sy = ((i * 89) % 210) + 16;
    scene.twinkleStars.push(scene.add.circle(sx, sy, i % 3 === 0 ? 2.4 : 1.4, 0xfff3c4, 0.85));
  }

  // Distant silhouettes of carnival hills & midway tents along horizon
  g.fillStyle(0x4a173d, 0.45);
  g.fillEllipse(240, 490, 560, 130);
  g.fillEllipse(840, 496, 680, 140);
  g.fillEllipse(1180, 490, 420, 120);

  // Warm fairground string lights + colorful triangular bunting flags across twilight sky!
  const drawFestoon = (x1, y1, x2, y2, sag, bulbs, withFlags) => {
    g.lineStyle(2, 0x1a0b2e, 0.85);
    let px = x1; let py = y1;
    const flagCols = [0xff595e, 0xffca3a, 0x38bdf8, 0x80ed99, 0xff99c8];
    for (let i = 1; i <= bulbs; i++) {
      const t = i / bulbs;
      const nx = x1 + (x2 - x1) * t;
      const ny = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
      g.lineBetween(px, py, nx, ny);
      if (withFlags && i < bulbs) {
        g.fillStyle(flagCols[i % flagCols.length], 0.9);
        g.fillTriangle(nx - 8, ny, nx + 8, ny, nx, ny + 18);
      }
      if (i < bulbs) {
        g.fillStyle(i % 2 === 0 ? 0xffd166 : 0xff7b7b, 0.36); g.fillCircle(nx, ny + 2, 11);
        g.fillStyle(0xfffbeb, 1); g.fillCircle(nx, ny + 2, 3.8);
      }
      px = nx; py = ny;
    }
  };
  drawFestoon(0, 96, 440, 152, 24, 9, true);
  drawFestoon(GAME_WIDTH, 96, GAME_WIDTH - 440, 152, 24, 9, true);
  if (hasLights) {
    drawFestoon(140, 74, GAME_WIDTH - 140, 74, 42, 16, false);
  }

  // Illuminated spinning Ferris Wheel (left) & Big Top Circus Tent (right)
  scene.wheelGlow = scene.add.circle(172, 336, 134, 0xffbe6b, 0.16);
  scene.tweens.add({ targets: scene.wheelGlow, alpha: 0.32, duration: 1500, yoyo: true, repeat: -1 });
  // Ferris Wheel steel A-frame support legs
  g.lineStyle(6, 0x2b1238, 0.9);
  g.lineBetween(172, 336, 118, 480);
  g.lineBetween(172, 336, 226, 480);
  scene.ferrisWheel = scene.add.image(172, 336, 'ferris_wheel').setScale(1.06).setTint(0xffe7b3);
  scene.wheelSpinDegPerSec = 20;
  scene.add.image(1110, 386, 'big_top').setScale(1.02);

  // Decorative VIP Balloon Bouquets if purchased
  if (hasBalloons) {
    const bCols = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xff99c8];
    [62, 1218].forEach((bx) => {
      for (let b = 0; b < 5; b++) {
        const ox = bx + (b - 2) * 14;
        const oy = 398 - Math.abs(b - 2) * 10 - (b % 2) * 12;
        g.lineStyle(2, 0xfff5cc, 0.8);
        g.lineBetween(bx, 478, ox, oy);
        const bal = scene.add.ellipse(ox, oy, 22, 26, bCols[b]).setStrokeStyle(2, 0x2b0d1b).setDepth(5);
        scene.tweens.add({ targets: bal, y: oy - 7, duration: 1100 + b * 140, yoyo: true, repeat: -1 });
      }
    });
  }

  // Warm Wooden Carnival Promenade Boardwalk Deck
  g.fillStyle(0x3a1c2e, 1); g.fillRect(0, 480, GAME_WIDTH, GAME_HEIGHT - 480);
  g.fillStyle(0x6e2b36, 1); g.fillRect(0, 480, GAME_WIDTH, 18);
  g.fillStyle(0xffd166, 0.95); g.fillRect(0, 476, GAME_WIDTH, 4);
  g.lineStyle(2, 0x240f1d, 0.52);
  for (let px = 40; px < GAME_WIDTH; px += 80) g.lineBetween(px, 498, px, GAME_HEIGHT);

  // Ambient strolling fairground guests along the boardwalk!
  scene.strollers = [];
  const guestCount = hasBalloons ? 4 : 2;
  const guestTints = [0xff99c8, 0x7dd3fc, 0x86efac, 0xfde047];
  for (let i = 0; i < guestCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const gx = dir > 0 ? 120 + i * 240 : GAME_WIDTH - 120 - i * 190;
    const sp = scene.add.sprite(gx, 464, 'px_npc', 0)
      .setScale(3.1)
      .setTint(guestTints[i % guestTints.length])
      .setAlpha(0.84)
      .setFlipX(dir > 0)
      .setDepth(6);
    scene.strollers.push({ sp, dir, speed: 32 + i * 9 });
  }
}

export function stepCarnivalBackdrop(scene, t, dt) {
  if (scene.twinkleStars) {
    scene.twinkleStars.forEach((s, i) => {
      s.alpha = 0.45 + 0.5 * Math.abs(Math.sin(t / 700 + i));
    });
  }
  if (scene.ferrisWheel) {
    scene.ferrisWheel.angle += (scene.wheelSpinDegPerSec || 20) * dt;
  }
  if (scene.strollers) {
    scene.strollers.forEach((st, idx) => {
      st.sp.x += st.dir * st.speed * dt;
      st.sp.y = 464 + Math.sin(t / 180 + idx) * 2.5;
      if (st.sp.x > GAME_WIDTH + 40) { st.dir = -1; st.sp.setFlipX(false); }
      if (st.sp.x < -40) { st.dir = 1; st.sp.setFlipX(true); }
    });
  }
}

/**
 * FRAMELESS TWILIGHT FAIRGROUND OPENING SCREEN — Zero rectangular dark modal card!
 * Full sunset fairground with spinning Ferris wheel, Big Top, Ticket Booth, warm glowing marquee title,
 * and clean boardwalk action controls.
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenuScene'); }

  create() {
    carnivalUI.clear();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    const progress = new ProgressManager();

    drawCarnivalBackdrop(this, { progress });

    // Charming illustrated Ticket Booth standing right on the boardwalk!
    this.add.image(640, 392, 'ticket_booth').setScale(0.95).setDepth(9);

    // Animated Carnival Host & Guest waving on the boardwalk
    const host = this.add.sprite(500, 444, 'px_hero', 0).setScale(4.6).setTint(0xffd166).setDepth(12);
    const guest = this.add.sprite(784, 444, 'px_npc', 0).setScale(4.6).setTint(0xff99c8).setDepth(12);
    this.tweens.add({ targets: [host, guest], y: 436, duration: 1050, yoyo: true, repeat: -1 });

    // Compact Top-Left Fairground Stats Pill
    const sg = this.add.graphics().setDepth(20);
    sg.fillStyle(0x220a26, 0.82); sg.fillRoundedRect(18, 16, 250, 36, 18);
    sg.lineStyle(1.5, 0xffd166, 0.6); sg.strokeRoundedRect(18, 16, 250, 36, 18);
    this.add.text(143, 34, `★ ${progress.getTotalStars()}/24   •   BANK: RM ${progress.data.cash}`, {
      fontFamily: CQ_BODY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#ffe066',
    }).setOrigin(0.5).setDepth(21);

    // Tiny Top-Right Audio & Fullscreen Pills
    this.makeMiniPill(GAME_WIDTH - 126, 34, 72, 34, 'SFX', () => {
      carnivalUI.openSettings({ onReset: () => { progress.resetAll(); this.scene.restart(); } });
    });
    this.makeMiniPill(GAME_WIDTH - 48, 34, 60, 34, 'FS', () => carnivalUI.toggleFullscreen());

    // FLOATING ILLUMINATED CARNIVAL MARQUEE TITLE (Zero heavy rectangular panel behind it!)
    const logoWrap = this.add.container(GAME_WIDTH / 2, 168).setDepth(22);
    const curtain = this.add.image(0, -68, 'cq_curtain').setScale(1.8, 1.1);
    const subTop = this.add.text(0, -72, 'TWILIGHT FAIRGROUND', {
      fontFamily: CQ_BODY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#fff9e6', stroke: '#4a0d16', strokeThickness: 4,
    }).setOrigin(0.5);
    const title = this.add.text(0, -6, 'CARNIVAL QUEST', {
      fontFamily: CQ_TITLE_FONT, fontSize: '60px', color: '#ffe066', stroke: '#2b0d1b', strokeThickness: 12,
    }).setOrigin(0.5);
    const tag = this.add.text(0, 44, 'TICKETS  •  CASH REGISTER  •  RIDES  •  FIREWORKS', {
      fontFamily: CQ_BODY_FONT, fontSize: '14px', fontStyle: 'bold', color: '#ffdfba', stroke: '#2b0d1b', strokeThickness: 4,
    }).setOrigin(0.5);
    logoWrap.add([curtain, subTop, title, tag]);
    this.tweens.add({ targets: logoWrap, y: 162, duration: 2000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    // CLEAN BOARDWALK ACTION BAR (Primary Play Button + Compact Secondary Pills)
    const startId = Math.min(8, progress.data.unlockedLevel || 1);
    const playBtn = this.makeHeroBtn(GAME_WIDTH / 2, 560, 326, 68, `OPEN BOOTH 0${startId}  ▶`, 0xdc2626, '#fff9e6', () => {
      this.scene.start('GameScene', { levelId: startId });
    });
    this.tweens.add({ targets: playBtn, scale: 1.03, duration: 1150, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    this.makeSecondaryBtn(GAME_WIDTH / 2 - 114, 636, 178, 42, 'PARK MAP', 0xfcd34d, '#3b0f26', () => {
      this.scene.start('LevelSelectScene');
    });
    this.makeSecondaryBtn(GAME_WIDTH / 2 + 114, 636, 178, 42, 'FAIR SHOP', 0x6b2154, '#ffe066', () => {
      carnivalUI.openShop(progress, { onChanged: () => this.scene.restart() });
    });
  }

  update(t, delta) {
    stepCarnivalBackdrop(this, t, delta / 1000);
  }

  makeHeroBtn(x, y, w, h, label, fillCol, textCol, onClick) {
    const c = this.add.container(x, y).setDepth(24);
    const g = this.add.graphics();
    g.fillStyle(0x1b0b26, 0.45); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(4, 0xffd166, 1); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, {
      fontFamily: CQ_TITLE_FONT, fontSize: '22px', color: textCol, stroke: '#2b0d1b', strokeThickness: 5,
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
    g.fillStyle(0x1b0b26, 0.35); g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
    g.fillStyle(fillCol, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(2.5, 0xffd166, 0.9); g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const t = this.add.text(0, -1, label, {
      fontFamily: CQ_TITLE_FONT, fontSize: '15px', color: textCol,
    }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  makeMiniPill(x, y, w, h, label, onClick) {
    const c = this.add.container(x, y).setDepth(24);
    const g = this.add.graphics();
    g.fillStyle(0x220a26, 0.84); g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.lineStyle(1.5, 0xffd166, 0.65); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    const t = this.add.text(0, 0, label, { fontFamily: CQ_TITLE_FONT, fontSize: '12px', color: '#fff6dc' }).setOrigin(0.5);
    c.add([g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }
}
