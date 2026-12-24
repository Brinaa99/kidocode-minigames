import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { calculateCarnivalStars, evaluateCarnivalTask } from '../data/carnivalMath.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { carnivalUI } from '../ui/CarnivalUI.js';
import { CQ_BODY_FONT, CQ_TITLE_FONT, drawCarnivalBackdrop, stepCarnivalBackdrop } from './MainMenuScene.js';

/**
 * World-First Interactive Carnival Management Scene!
 * ZERO giant white central cards! The twilight Ferris wheel, Big Top, and string lights stay open & alive.
 * Guests walk up to the Ticket Booth holding compact illustrated tickets, while the player operates
 * a physical Vintage Brass Cash Register with actual tactile Malaysian coins & banknotes, ride clock levers,
 * and roller coaster track gates directly on the boardwalk!
 */
export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.levelId = data?.levelId || 1;
    this.level = LEVELS.find((l) => l.id === this.levelId) || LEVELS[0];
    this.progress = new ProgressManager();

    this.idx = 0;
    this.mistakes = 0;
    this.hearts = 3;
    this.cashEarned = 0;
    this.hasExpressTill = this.progress.hasUpgrade('expressTill');
    this.hasGrandFireworks = this.progress.hasUpgrade('grandFireworks');

    this.taskTimeMax = (this.level.timePerTask || 27) + (this.hasExpressTill ? 8 : 0);
    this.taskTimeLeft = this.taskTimeMax;
    this.finished = false;

    this.carnivalMinutes = 19 * 60 + (this.levelId - 1) * 15;
    this.clockAccum = 0;

    this.hostX = 520;
    this.walkTargetX = null;
    this.actOnArrive = null;
    this.stands = [];
    this.taskNodes = [];
    this.moneyStack = [];
    this.drawerPieces = [];
    this.trayReadout = null;
  }

  formatClock() {
    const h24 = Math.floor(this.carnivalMinutes / 60) % 24;
    const m = Math.floor(this.carnivalMinutes % 60);
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} PM`;
  }

  create() {
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_play');
    drawCarnivalBackdrop(this, { progress: this.progress });

    if (!this.anims.exists('cq_host_walk')) {
      this.anims.create({
        key: 'cq_host_walk',
        frames: this.anims.generateFrameNumbers('px_hero', { start: 0, end: 2 }),
        frameRate: 9,
        repeat: -1,
      });
    }

    // Playable Carnival Host standing behind/along the boardwalk!
    this.host = this.add.sprite(this.hostX, 466, 'px_hero', 0).setScale(4.4).setTint(0xffd166).setDepth(35);

    // Current Guest character (physically walks up to the booth window on every order!)
    this.guest = this.add.sprite(240, 462, 'px_npc', 0).setScale(4.5).setTint(0xffb5d8).setDepth(28);
    this.tweens.add({ targets: this.guest, y: 456, duration: 900, yoyo: true, repeat: -1 });

    // Subtle glowing selection halo for keyboard navigation
    this.standHalo = this.add.ellipse(640, 650, 90, 22, 0xffd166, 0.3).setStrokeStyle(3, 0xffd166, 1).setVisible(false).setDepth(22);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      e: Phaser.Input.Keyboard.KeyCodes.E,
    });
    this.input.keyboard.on('keydown-SPACE', () => this.tryActNearest());
    this.input.keyboard.on('keydown-E', () => this.tryActNearest());

    carnivalUI.renderHud({
      level: this.level,
      done: 0,
      total: this.level.tasks.length,
      hearts: this.hearts,
      bankCash: this.progress.data.cash,
      clockText: this.formatClock(),
      onBack: () => { carnivalUI.clear(); this.scene.start('MainMenuScene'); },
      onSettings: () => carnivalUI.openSettings(),
    });

    this.loadTask();
    this.events.once('shutdown', () => carnivalUI.clear());
  }

  clearTaskWorld() {
    this.taskNodes.forEach((n) => n.destroy());
    this.taskNodes = [];
    this.drawerPieces.forEach((p) => p.destroy());
    this.drawerPieces = [];
    this.stands = [];
    this.moneyStack = [];
    this.trayReadout = null;
    this.walkTargetX = null;
    this.actOnArrive = null;
    this.standHalo.setVisible(false);
  }

  /** Draws a compact illustrated serrated Carnival Ticket Stub right above the guest! */
  drawTicketStub(x, y, w, h, title, bodyLines) {
    const g = this.add.graphics().setDepth(30);
    // Warm drop shadow
    g.fillStyle(0x1b0b26, 0.42); g.fillRoundedRect(x - w / 2 + 4, y - h / 2 + 6, w, h, 10);
    // Cream parchment ticket
    g.fillStyle(0xfffbeb, 1); g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    // Crimson ticket header strip
    g.fillStyle(0xb91c1c, 1); g.fillRoundedRect(x - w / 2, y - h / 2, w, 26, { tl: 10, tr: 10, bl: 0, br: 0 });
    // Dashed inner gold ticket border
    g.lineStyle(2.5, 0xd97706, 1); g.strokeRoundedRect(x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 7);
    // Serrated ticket side notches
    g.fillStyle(0x621d50, 1);
    g.fillCircle(x - w / 2, y + 6, 7);
    g.fillCircle(x + w / 2, y + 6, 7);
    // Little speech tail pointing down to guest
    g.fillStyle(0xfffbeb, 1);
    g.fillTriangle(x - 10, y + h / 2 - 1, x + 10, y + h / 2 - 1, x, y + h / 2 + 12);

    const hdr = this.add.text(x, y - h / 2 + 13, title.toUpperCase(), {
      fontFamily: CQ_TITLE_FONT, fontSize: '11px', color: '#ffe066',
    }).setOrigin(0.5).setDepth(31);

    const body = this.add.text(x, y + 12, bodyLines, {
      fontFamily: CQ_BODY_FONT, fontSize: '16px', fontStyle: 'bold', color: '#2b0d1b',
      align: 'center', lineSpacing: 4, wordWrap: { width: w - 24 },
    }).setOrigin(0.5).setDepth(31);

    this.taskNodes.push(g, hdr, body);
  }

  launchFireworks(x, y) {
    audioManager.playFirework();
    const colors = [0xffd166, 0xff595e, 0x4cc9f0, 0x80ed99, 0xff99c8];
    for (let i = 0; i < 18; i++) {
      const col = colors[i % colors.length];
      const p = this.add.circle(x, y, 5, col).setDepth(75);
      const a = (Math.PI * 2 * i) / 18;
      const dist = Phaser.Math.Between(55, 135);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist + 28,
        alpha: 0,
        scale: 0.2,
        duration: 740,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  boostFerrisWheel() {
    this.wheelSpinDegPerSec = 95;
    if (this.wheelGlow) this.wheelGlow.setFillStyle(0xffe066, 0.44);
    this.time.delayedCall(2200, () => {
      if (!this.scene || !this.scene.isActive()) return;
      this.wheelSpinDegPerSec = 20;
      if (this.wheelGlow) this.wheelGlow.setFillStyle(0xffbe6b, 0.16);
    });
  }

  popBanner(x, y, msg, color = '#ffe066') {
    const t = this.add.text(x, y, msg, {
      fontFamily: CQ_TITLE_FONT, fontSize: '21px', color, stroke: '#1b0b26', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(80);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 960, onComplete: () => t.destroy() });
  }

  /** Physically tosses a realistic Malaysian coin or banknote into the open Cash Register Drawer! */
  tossMoneyIntoDrawer(fromX, fromY, val, isRM) {
    const noteColors = { 1: 0x2563eb, 5: 0x16a34a, 10: 0xdc2626 };
    const coinRadii = { 5: 12, 10: 14, 20: 16, 50: 18 };
    const coinColors = { 5: 0xdbeafe, 10: 0xe2e8f0, 20: 0xfacc15, 50: 0xf59e0b };

    const slotIdx = this.drawerPieces.length;
    const col = slotIdx % 5;
    const row = Math.floor(slotIdx / 5) % 2;
    const destX = 768 + col * 46 + (row * 6);
    const destY = 468 + row * 24;

    const c = this.add.container(fromX, fromY).setDepth(68);
    if (isRM) {
      const rect = this.add.rectangle(0, 0, 56, 26, noteColors[val] || 0x16a34a).setStrokeStyle(2, 0x1b0b26);
      const stripe = this.add.rectangle(-16, 0, 10, 24, 0xffffff, 0.25);
      const txt = this.add.text(2, 0, `RM${val}`, { fontFamily: CQ_BODY_FONT, fontSize: '12px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
      c.add([rect, stripe, txt]);
    } else {
      const r = coinRadii[val] || 14;
      const circ = this.add.circle(0, 0, r, coinColors[val] || 0xfacc15).setStrokeStyle(2.5, 0x78350f);
      const txt = this.add.text(0, 0, `${val}s`, { fontFamily: CQ_BODY_FONT, fontSize: '10px', fontStyle: 'bold', color: '#1b0b26' }).setOrigin(0.5);
      c.add([circ, txt]);
    }

    this.drawerPieces.push(c);
    this.tweens.add({
      targets: c,
      x: destX,
      y: destY,
      angle: Phaser.Math.Between(-8, 8),
      duration: 300,
      ease: 'Back.easeOut',
    });
  }

  /** Creates a tactile visual Malaysian Coin or Banknote directly on the wooden register counter! */
  addMoneyPiece({ x, y, val, isRM }) {
    const c = this.add.container(x, y).setDepth(34);
    const noteColors = { 1: 0x2563eb, 5: 0x16a34a, 10: 0xdc2626 };
    const coinRadii = { 5: 25, 10: 28, 20: 31, 50: 34 };
    const coinColors = { 5: 0xdbeafe, 10: 0xe2e8f0, 20: 0xfacc15, 50: 0xf59e0b };

    let w = 72; let h = 72;
    if (isRM) {
      w = 104; h = 54;
      const shadow = this.add.rectangle(2, 5, w, h, 0x1b0b26, 0.45);
      const bill = this.add.rectangle(0, 0, w, h, noteColors[val] || 0x16a34a).setStrokeStyle(3, 0xfff8e6);
      const inner = this.add.rectangle(0, 0, w - 12, h - 12, 0xffffff, 0.14).setStrokeStyle(1.5, 0xffffff, 0.4);
      const lbl = this.add.text(0, 0, `RM ${val}`, {
        fontFamily: CQ_TITLE_FONT, fontSize: '20px', color: '#ffffff', stroke: '#1b0b26', strokeThickness: 4,
      }).setOrigin(0.5);
      c.add([shadow, bill, inner, lbl]);
    } else {
      const r = coinRadii[val] || 28;
      w = r * 2 + 8; h = r * 2 + 8;
      const shadow = this.add.circle(2, 5, r, 0x1b0b26, 0.45);
      const outer = this.add.circle(0, 0, r, coinColors[val] || 0xfacc15).setStrokeStyle(3, 0x78350f);
      const ring = this.add.circle(0, 0, r - 5, 0xffffff, 0.18).setStrokeStyle(1.5, 0x78350f, 0.55);
      const lbl = this.add.text(0, -3, `${val}`, {
        fontFamily: CQ_TITLE_FONT, fontSize: r >= 31 ? '20px' : '17px', color: '#2b0d1b',
      }).setOrigin(0.5);
      const unit = this.add.text(0, 13, 'SEN', {
        fontFamily: CQ_BODY_FONT, fontSize: '10px', fontStyle: 'bold', color: '#5c243b',
      }).setOrigin(0.5);
      c.add([shadow, outer, ring, lbl, unit]);
    }

    c.setSize(w, h).setInteractive({ useHandCursor: true });
    const st = { id: `money_${val}`, kind: 'money', value: val, isRM, x, y, w, h, container: c };
    c.on('pointerover', () => c.setScale(1.1));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); this.activateStand(st); });
    this.taskNodes.push(c);
    this.stands.push(st);
  }

  /** Creates a compact wooden Carnival Signpost / Lever button cleanly on the boardwalk! */
  addBoardwalkSign(def) {
    const w = def.w || 184;
    const h = def.h || 62;
    const c = this.add.container(def.x, def.y).setDepth(32);
    const g = this.add.graphics();
    // Wooden sign post into boardwalk
    if (!def.noPost) {
      g.fillStyle(0x5c243b, 1); g.fillRect(-6, h / 2 - 2, 12, 26);
    }
    g.fillStyle(0x1b0b26, 0.4); g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
    g.fillStyle(def.fillCol || 0xfff8e7, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(3, def.borderCol || 0xffd166, 1); g.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

    const lbl = this.add.text(0, def.sub ? -8 : 0, def.label, {
      fontFamily: def.titleFont ? CQ_TITLE_FONT : CQ_BODY_FONT,
      fontSize: def.fontSize || '18px',
      fontStyle: 'bold',
      color: def.textCol || '#2b0d1b',
    }).setOrigin(0.5);
    c.add([g, lbl]);
    if (def.sub) {
      c.add(this.add.text(0, 14, def.sub, {
        fontFamily: CQ_BODY_FONT, fontSize: '11px', fontStyle: 'bold', color: def.subCol || '#991b1b',
      }).setOrigin(0.5));
    }

    c.setSize(w, h).setInteractive({ useHandCursor: true });
    const st = { ...def, w, h, container: c };
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { audioManager.unlock(); this.activateStand(st); });
    this.taskNodes.push(c);
    this.stands.push(st);
    return st;
  }

  animateGuestArrival() {
    const guestTints = [0xffb5d8, 0x93c5fd, 0x86efac, 0xfde047];
    this.guest.setTint(guestTints[this.idx % guestTints.length]);
    this.guest.x = 180;
    this.tweens.add({ targets: this.guest, x: 318, duration: 360, ease: 'Cubic.easeOut' });
  }

  loadTask() {
    const task = this.level.tasks[this.idx];
    if (!task || this.hearts <= 0) {
      this.finishBooth();
      return;
    }

    this.clearTaskWorld();
    this.task = task;
    this.taskTimeLeft = this.taskTimeMax;
    this.animateGuestArrival();

    // 1. PHYSICAL TICKET BOOTH + INTEGRATED VINTAGE CASH REGISTER (pay-sen, pay-rm, make-change)
    if (task.kind === 'pay-sen' || task.kind === 'pay-rm' || task.kind === 'make-change') {
      const isChange = task.kind === 'make-change';
      const isRM = task.kind === 'pay-rm' || (isChange && task.unit === 'RM');
      const denoms = isChange ? task.denoms : isRM ? task.notes : task.coins;
      const fmt = (v) => (isRM ? `RM ${v}` : `${v} sen`);

      // Charming Illustrated Ticket Booth on the left-center boardwalk!
      const booth = this.add.image(444, 396, 'ticket_booth').setScale(0.95).setDepth(14);
      this.taskNodes.push(booth);

      // Compact Illustrated Ticket Stub right above the Ticket Booth (clears the Ferris wheel completely!)
      const receiptText = isChange
        ? `${task.item}: ${fmt(task.cost)}\nPaid: ${fmt(task.handed)}\nGive Change!`
        : (task.items || [{ name: 'Ticket', price: task.price }]).map((it) => `${it.name} · ${fmt(it.price)}`).join('\n');
      this.drawTicketStub(444, 212, 248, 114, isChange ? 'CHANGE TICKET' : 'GUEST ORDER', receiptText);

      // Integrated Vintage Brass & Mahogany Cash Register sitting right on the boardwalk counter!
      const regX = 860; const regY = 446;
      const regImg = this.add.image(regX, regY, 'brass_register').setDepth(26);
      const lcdLbl = this.add.text(regX - 96, regY - 48, isChange ? 'CHANGE' : 'TILL', {
        fontFamily: CQ_BODY_FONT, fontSize: '12px', fontStyle: 'bold', color: '#6ee7b7',
      }).setOrigin(0, 0.5).setDepth(28);
      this.trayReadout = this.add.text(regX + 98, regY - 48, fmt(0), {
        fontFamily: CQ_TITLE_FONT, fontSize: '23px', color: '#4ade80',
      }).setOrigin(1, 0.5).setDepth(28);
      const drawerHint = this.add.text(regX, regY + 52, 'OPEN CASH DRAWER', {
        fontFamily: CQ_BODY_FONT, fontSize: '10px', fontStyle: 'bold', color: '#d97706',
      }).setOrigin(0.5).setDepth(27);
      this.taskNodes.push(regImg, lcdLbl, this.trayReadout, drawerHint);

      // Wooden Counter Mat beneath the register holding ACTUAL VISUAL COINS & BANKNOTES!
      const matG = this.add.graphics().setDepth(24);
      matG.fillStyle(0x2b1022, 0.88); matG.fillRoundedRect(380, 560, 814, 112, 18);
      matG.lineStyle(2.5, 0xffd166, 0.7); matG.strokeRoundedRect(380, 560, 814, 112, 18);
      this.taskNodes.push(matG);

      // Place actual circular Malaysian Coins or colored RM Notes directly in the tray!
      const moneySpacing = isRM ? 124 : 92;
      const startMX = 456;
      denoms.forEach((val, i) => {
        this.addMoneyPiece({ x: startMX + i * moneySpacing, y: 616, val, isRM });
      });

      // Compact CLEAR lever & shiny crimson RING BELL plunger right beside the register!
      this.addBoardwalkSign({
        id: 'clear',
        kind: 'clear',
        isRM,
        x: 910,
        y: 616,
        w: 102,
        h: 58,
        noPost: true,
        fillCol: 0x475569,
        borderCol: 0xcbd5e1,
        textCol: '#ffffff',
        label: 'CLEAR',
        titleFont: true,
        fontSize: '14px',
      });

      this.addBoardwalkSign({
        id: 'submit',
        kind: 'submit-money',
        x: 1084,
        y: 616,
        w: 186,
        h: 64,
        noPost: true,
        fillCol: 0xdc2626,
        borderCol: 0xffd166,
        textCol: '#fff9e6',
        subCol: '#ffe066',
        label: isChange ? 'GIVE CHANGE' : 'RING BELL!',
        sub: 'SPACE / CLICK',
        titleFont: true,
        fontSize: '16px',
      });
      return;
    }

    // 2. FLOATING FAIRGROUND CLOCKTOWER + 4 COMPACT RIDE GATE LEVERS (ride-time)
    if (task.kind === 'ride-time') {
      const cx = GAME_WIDTH / 2; const cy = 224;
      const cg = this.add.graphics().setDepth(24);
      // Ornate clock housing
      cg.fillStyle(0x4a0d16, 1); cg.fillCircle(cx, cy, 86);
      cg.lineStyle(5, 0xffd166, 1); cg.strokeCircle(cx, cy, 86);
      cg.fillStyle(0xfffbeb, 1); cg.fillCircle(cx, cy, 74);
      for (let n = 1; n <= 12; n++) {
        const a = (n * 30 - 90) * (Math.PI / 180);
        this.taskNodes.push(this.add.text(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, `${n}`, {
          fontFamily: CQ_BODY_FONT, fontSize: '15px', fontStyle: 'bold', color: '#2b0d1b',
        }).setOrigin(0.5).setDepth(25));
      }
      const hA = (((task.hour % 12) + task.minute / 60) * 30 - 90) * (Math.PI / 180);
      const mA = (task.minute * 6 - 90) * (Math.PI / 180);
      cg.lineStyle(5, 0x1d4ed8, 1); cg.lineBetween(cx, cy, cx + Math.cos(mA) * 52, cy + Math.sin(mA) * 52);
      cg.lineStyle(7, 0xdc2626, 1); cg.lineBetween(cx, cy, cx + Math.cos(hA) * 36, cy + Math.sin(hA) * 36);
      cg.fillStyle(0x2b0d1b, 1); cg.fillCircle(cx, cy, 6);
      this.taskNodes.push(cg);

      // Compact Schedule Ribbon tucked right below clock (no giant panel!)
      this.drawTicketStub(cx, 356, 300, 74, 'RIDE ENDS AFTER', `${task.durationText || ''}  —  Pick End Time!`);

      task.choices.forEach((ch, i) => {
        this.addBoardwalkSign({
          id: `time_${i}`,
          kind: 'ride-time',
          labelVal: ch,
          x: 240 + i * 266,
          y: 594,
          w: 212,
          h: 66,
          fillCol: i % 2 === 0 ? 0xfff8e7 : 0x991b1b,
          textCol: i % 2 === 0 ? '#2b0d1b' : '#fff9e6',
          subCol: i % 2 === 0 ? '#b91c1c' : '#ffe066',
          label: ch,
          sub: 'PULL RIDE LEVER',
          fontSize: '20px',
        });
      });
      return;
    }

    // 3. ILLUSTRATED MINIATURE ROLLER COASTER RAILS + 3 GATE SWITCHES (compare-track)
    if (task.kind === 'compare-track') {
      this.drawTicketStub(GAME_WIDTH / 2, 128, 390, 68, 'COASTER TRACK SURVEY', `Open the ${task.mode.toUpperCase()} coaster gate!`);

      const tracks = task.tracks || [];
      const railCols = [0x38bdf8, 0xfb7185, 0x4ade80];
      tracks.forEach((tr, i) => {
        const ty = 236 + i * 68;
        const barW = Math.round(tr.len * 5.2);
        const rx0 = 420;
        const rg = this.add.graphics().setDepth(24);
        // Wooden coaster support trestles
        rg.lineStyle(3, 0x78350f, 0.8);
        for (let sx = rx0 + 18; sx < rx0 + barW; sx += 36) {
          rg.lineBetween(sx, ty + 8, sx, ty + 34);
        }
        // Track rail beam
        rg.fillStyle(railCols[i % 3], 1);
        rg.fillRoundedRect(rx0, ty - 8, barW, 18, 8);
        rg.lineStyle(3, 0x1b0b26, 1);
        rg.strokeRoundedRect(rx0, ty - 8, barW, 18, 8);
        // Little coaster car at end of rail
        rg.fillStyle(0xffd166, 1);
        rg.fillRoundedRect(rx0 + barW - 28, ty - 16, 26, 14, 5);
        rg.strokeRoundedRect(rx0 + barW - 28, ty - 16, 26, 14, 5);

        const badge = this.add.text(rx0 - 16, ty, `${tr.label}  (${tr.len}m)`, {
          fontFamily: CQ_TITLE_FONT, fontSize: '15px', color: '#fff9e6', stroke: '#1b0b26', strokeThickness: 5,
        }).setOrigin(1, 0.5).setDepth(25);
        this.taskNodes.push(rg, badge);

        this.addBoardwalkSign({
          id: `track_${i}`,
          kind: 'track',
          trackIndex: i,
          x: 290 + i * 350,
          y: 594,
          w: 254,
          h: 68,
          fillCol: i === 1 ? 0x991b1b : 0xfff8e7,
          textCol: i === 1 ? '#fff9e6' : '#2b0d1b',
          subCol: i === 1 ? '#ffe066' : '#b91c1c',
          label: tr.label.toUpperCase(),
          sub: `${tr.len} METERS  •  OPEN GATE`,
          titleFont: true,
          fontSize: '16px',
        });
      });
      return;
    }

    // 4. COMPACT PRIZE BOOTH TICKET + 4 PRIZE STANDS (booth-math)
    if (task.kind === 'booth-math') {
      const booth = this.add.image(400, 396, 'ticket_booth').setScale(0.95).setDepth(14);
      this.taskNodes.push(booth);
      const sym = task.op === 'add' ? '+' : '−';
      const prefix = task.unit === 'RM' ? 'RM ' : '';
      const suffix = task.unit === 'RM' ? '' : ` ${task.unit}`;
      this.drawTicketStub(
        GAME_WIDTH / 2 + 80,
        244,
        360,
        110,
        'PRIZE BOOTH TALLY',
        `${task.prompt}\n${prefix}${task.a}${suffix}  ${sym}  ${prefix}${task.b}${suffix}  =  ?`
      );

      task.choices.forEach((v, i) => {
        this.addBoardwalkSign({
          id: `math_${v}`,
          kind: 'booth-math',
          val: v,
          x: 240 + i * 266,
          y: 594,
          w: 210,
          h: 66,
          fillCol: i % 2 === 0 ? 0xfff8e7 : 0x991b1b,
          textCol: i % 2 === 0 ? '#2b0d1b' : '#fff9e6',
          subCol: i % 2 === 0 ? '#b91c1c' : '#ffe066',
          label: `${prefix}${v}${suffix}`,
          sub: 'RING BOOTH',
          titleFont: true,
          fontSize: '20px',
        });
      });
    }
  }

  tryActNearest() {
    if (this.finished || !this.stands.length) return;
    let best = null;
    let bestD = 126;
    for (const st of this.stands) {
      const d = Math.abs(this.hostX - st.x);
      if (d < bestD) { bestD = d; best = st; }
    }
    if (best) this.activateStand(best);
  }

  handleWin(msg, { boostRide = false } = {}) {
    audioManager.playRegisterBell();
    this.idx += 1;
    const earn = this.hasGrandFireworks ? 10 : 5;
    this.cashEarned += earn;
    const bankCash = this.progress.addCash(earn);

    this.launchFireworks(320, 160);
    this.launchFireworks(960, 160);
    if (this.hasGrandFireworks) {
      this.time.delayedCall(220, () => this.launchFireworks(GAME_WIDTH / 2, 130));
    }
    if (boostRide) {
      this.boostFerrisWheel();
      this.popBanner(210, 290, 'RIDE SPINNING!', '#ffe066');
    }

    this.popBanner(GAME_WIDTH / 2, 340, `${msg}  (+RM ${earn})`, '#86efac');
    carnivalUI.updateHeader({
      done: this.idx, total: this.level.tasks.length,
      hearts: this.hearts, bankCash,
    });
    this.time.delayedCall(820, () => this.loadTask());
  }

  handleMistake(msg) {
    audioManager.playSfx('wrong');
    this.mistakes += 1;
    this.hearts = Math.max(0, this.hearts - 1);
    this.cameras.main.shake(150, 0.005);
    this.popBanner(GAME_WIDTH / 2, 340, msg, '#fca5a5');
    carnivalUI.updateHeader({
      done: this.idx, total: this.level.tasks.length,
      hearts: this.hearts, bankCash: this.progress.data.cash,
    });
    if (this.hearts <= 0) this.time.delayedCall(680, () => this.finishBooth());
  }

  activateStand(st) {
    if (this.finished) return;
    if (st.kind === 'money') {
      this.moneyStack.push(st.value);
      const sum = this.moneyStack.reduce((a, b) => a + b, 0);
      audioManager.playCoinClink(st.isRM);
      this.tossMoneyIntoDrawer(st.x, st.y - 24, st.value, st.isRM);
      if (this.trayReadout) this.trayReadout.setText(st.isRM ? `RM ${sum}` : `${sum} sen`);
      return;
    }
    if (st.kind === 'clear') {
      this.moneyStack = [];
      audioManager.playSfx('click');
      this.drawerPieces.forEach((p) => {
        this.tweens.add({ targets: p, y: p.y + 42, alpha: 0, duration: 240, onComplete: () => p.destroy() });
      });
      this.drawerPieces = [];
      if (this.trayReadout) this.trayReadout.setText(st.isRM ? 'RM 0' : '0 sen');
      this.popBanner(st.x, st.y - 46, 'DRAWER CLEARED!', '#ffe066');
      return;
    }
    if (st.kind === 'submit-money') {
      const total = this.moneyStack.reduce((a, b) => a + b, 0);
      const res = evaluateCarnivalTask(this.task, { total });
      if (res.correct) this.handleWin(res.message);
      else this.handleMistake(res.message);
      return;
    }
    if (st.kind === 'ride-time') {
      const res = evaluateCarnivalTask(this.task, { label: st.labelVal });
      if (res.correct) this.handleWin(res.message, { boostRide: true });
      else this.handleMistake(res.message);
      return;
    }
    if (st.kind === 'track') {
      const res = evaluateCarnivalTask(this.task, { index: st.trackIndex });
      if (res.correct) this.handleWin(res.message, { boostRide: true });
      else this.handleMistake(res.message);
      return;
    }
    if (st.kind === 'booth-math') {
      const res = evaluateCarnivalTask(this.task, { answer: st.val });
      if (res.correct) this.handleWin(res.message);
      else this.handleMistake(res.message);
    }
  }

  finishBooth() {
    if (this.finished) return;
    this.finished = true;
    audioManager.playVictory();
    const stars = this.hearts <= 0 ? 0 : calculateCarnivalStars({ done: this.idx, total: this.level.tasks.length, mistakes: this.mistakes });
    if (stars > 0) this.progress.recordCompletion(this.levelId, { stars, totalLevels: LEVELS.length });
    carnivalUI.clear();
    this.scene.start('CompletionScene', {
      levelId: this.levelId,
      stars,
      done: this.idx,
      total: this.level.tasks.length,
      cashEarned: this.cashEarned,
    });
  }

  update(t, delta) {
    if (this.finished) return;
    const dt = delta / 1000;
    stepCarnivalBackdrop(this, t, dt);

    // Advance twilight carnival clock smoothly
    this.clockAccum += dt;
    if (this.clockAccum >= 2.5) {
      this.clockAccum = 0;
      this.carnivalMinutes += 1;
      carnivalUI.updateHeader({ clockText: this.formatClock() });
    }

    // Boardwalk Host movement
    const speed = 440;
    let dir = 0;
    if (this.cursors.left.isDown || this.keys.a.isDown) dir -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) dir += 1;

    let moving = false;
    if (dir !== 0) {
      this.hostX = Phaser.Math.Clamp(this.hostX + dir * speed * dt, 90, GAME_WIDTH - 90);
      this.host.setFlipX(dir > 0);
      moving = true;
    }

    this.host.x = this.hostX;
    if (moving) this.host.anims.play('cq_host_walk', true);
    else this.host.anims.stop();

    // Highlight nearest stand under the Carnival Host
    let nearest = null;
    let bestD = 110;
    for (const st of this.stands) {
      const d = Math.abs(this.hostX - st.x);
      if (d < bestD) { bestD = d; nearest = st; }
    }
    if (nearest) this.standHalo.setPosition(nearest.x, nearest.y + nearest.h / 2 + 6).setVisible(true);
    else this.standHalo.setVisible(false);

    // Guest patience countdown
    this.taskTimeLeft -= dt;
    carnivalUI.updatePatience(this.taskTimeLeft, this.taskTimeMax);
    if (this.taskTimeLeft <= 0) {
      this.taskTimeLeft = this.taskTimeMax;
      this.handleMistake('GUEST LOST PATIENCE! (-1 ★)');
    }
  }
}
