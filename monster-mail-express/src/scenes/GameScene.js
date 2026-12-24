import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { calculateMailStars, evaluateDelivery } from '../data/mailMath.js';
import { PAINT_TINTS, ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { mailUI } from '../ui/MailUI.js';
import { drawTownWorld, MAIL_FONT, stepTownWorld } from './MainMenuScene.js';

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.levelId = data?.levelId || 1;
    this.level = LEVELS.find((l) => l.id === this.levelId) || LEVELS[0];
    this.progress = new ProgressManager();

    this.idx = 0;
    this.mistakes = 0;
    this.strikes = 0;
    this.coinsEarned = 0;

    // Fair, generous fuel timer (+12s base buffer + 12s if Mega Tank owned)
    this.fuelMax = (this.level.routeSeconds || 34) + 12 + (this.progress.hasUpgrade('megaTank') ? 12 : 0);
    this.fuel = this.fuelMax;
    this.finished = false;

    // Crucial state locks to prevent multi-frame coin spam or instant multi-strikes!
    this.taskTransitioning = false;
    this.strikeCooldown = 0;
    this.pickupCooldown = 0;
    this.hornCooldown = 0;

    // Live in-game town clock
    this.townMinutes = 8 * 60 + 30 + (this.levelId - 1) * 20;
    this.clockAccum = 0;

    this.worldNodes = [];
    this.pickups = [];
    this.dropZones = [];
    this.rackSlots = [];
    this.carriedParcel = null;
    this.orderStep = 0;
    this.gridState = null;
    this.gridHighlight = null;
    this.driveTarget = null;
  }

  formatTownClock() {
    const h24 = Math.floor(this.townMinutes / 60) % 24;
    const m = Math.floor(this.townMinutes % 60);
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  create() {
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_play');
    // Keep center park clean & drivable during gameplay (no fountain under spawn!)
    drawTownWorld(this, { showPlazaFountain: false });

    this.physics.world.setBounds(28, 66, GAME_WIDTH - 56, GAME_HEIGHT - 96);

    // Visually Attractive Top-Right Town Mini-Map
    this.miniMapG = this.add.graphics().setDepth(45);

    // Ambient AI traffic cars cruising gently on outer vertical avenues (never blocking central parcels or clock spawn!)
    this.trafficCars = [
      { sp: this.add.image(226, 120, 'car_taxi').setScale(0.92).setRotation(Math.PI / 2).setDepth(22), vy: 95, x: 226 },
      { sp: this.add.image(1054, 580, 'car_teal').setScale(0.92).setRotation(-Math.PI / 2).setDepth(22), vy: -90, x: 1054 },
    ];
    this.pedestrians = [
      { sp: this.add.sprite(120, 212, 'px_npc', 3).setScale(2.4).setDepth(16), vx: 28, minX: 46, maxX: 180 },
      { sp: this.add.sprite(1140, 448, 'px_npc', 6).setScale(2.4).setDepth(16), vx: -26, minX: 1096, maxX: 1236 },
    ];

    this.driveMarker = this.add.circle(0, 0, 18, 0x3b82f6, 0.2).setStrokeStyle(3, 0xfacc15, 1).setVisible(false).setDepth(18);

    // Playable Milo's Delivery Van with crisp, snappy arcade driving & custom paint!
    this.van = this.physics.add.sprite(640, 396, 'mail_van')
      .setScale(1.16)
      .setTint(PAINT_TINTS[this.progress.data.paint] || 0xffffff)
      .setDepth(30);
    this.van.setCollideWorldBounds(true);
    this.van.body.setSize(44, 34).setOffset(16, 9);

    this.roofWrap = this.add.container(640, 366).setDepth(35).setVisible(false);
    this.roofBox = this.add.image(0, 0, 'mail_parcel').setScale(0.75);
    this.roofNum = this.add.text(0, -2, '', {
      fontFamily: MAIL_FONT, fontSize: '18px', fontStyle: 'bold', color: '#ffffff', stroke: '#1e293b', strokeThickness: 4,
    }).setOrigin(0.5);
    this.roofWrap.add([this.roofBox, this.roofNum]);

    this.obstacles = this.physics.add.staticGroup();
    this.physics.add.collider(this.van, this.obstacles);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.input.keyboard.on('keydown-SPACE', () => this.tryDropOrAct());
    this.input.keyboard.on('keydown-E', () => this.tryDropOrAct());

    this.input.on('pointerdown', (pointer) => {
      if (this.finished || this.taskTransitioning || pointer.y < 68 || pointer.y > GAME_HEIGHT - 24) return;
      audioManager.unlock();
      if (this.task?.kind === 'direction' && this.gridState) {
        this.handleGridClick(pointer.x, pointer.y);
        return;
      }
      this.driveTarget = { x: pointer.x, y: pointer.y };
      this.driveMarker.setPosition(pointer.x, pointer.y).setVisible(true);
    });

    mailUI.renderHud({
      level: this.level,
      stopIdx: 0,
      totalStops: this.level.tasks.length,
      strikes: 0,
      fuelPct: 100,
      coins: this.progress.data.coins,
      clockText: this.formatTownClock(),
      dispatchText: this.level.name,
      onBack: () => { mailUI.clear(); this.scene.start('MainMenuScene'); },
      onSettings: () => mailUI.openSettings(),
      onDrop: () => this.tryDropOrAct(),
    });

    this.loadTask();
    this.events.once('shutdown', () => mailUI.clear());
  }

  clearTaskWorld() {
    this.worldNodes.forEach((n) => n.destroy());
    this.worldNodes = [];
    this.obstacles.clear(true, true);
    this.pickups = [];
    this.dropZones = [];
    this.rackSlots = [];
    this.carriedParcel = null;
    this.roofWrap.setVisible(false);
    this.driveTarget = null;
    this.driveMarker.setVisible(false);
    this.gridState = null;
    this.gridHighlight = null;
    this.orderStep = 0;
  }

  popBanner(x, y, msg, color = '#fde047') {
    const t = this.add.text(x, y, msg, {
      fontFamily: MAIL_FONT, fontSize: '23px', fontStyle: 'bold', color, stroke: '#0f172a', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(80);
    this.tweens.add({ targets: t, y: y - 48, alpha: 0, duration: 950, onComplete: () => t.destroy() });
  }

  sparkleBurst(x, y) {
    for (let i = 0; i < 10; i++) {
      const sp = this.add.image(x, y, 'sparkle').setDepth(75);
      const a = (Math.PI * 2 * i) / 10;
      const d = Phaser.Math.Between(36, 80);
      this.tweens.add({ targets: sp, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.3, duration: 500, onComplete: () => sp.destroy() });
    }
  }

  registerStrike(msg) {
    if (this.finished || this.taskTransitioning || this.strikeCooldown > 0) return;
    this.strikeCooldown = 1.15;
    this.mistakes += 1;
    this.strikes += 1;
    audioManager.playSfx('wrong');
    this.cameras.main.shake(150, 0.005);
    this.popBanner(this.van.x, Math.max(120, this.van.y - 46), msg, '#fca5a5');
    mailUI.updateHud({ strikes: this.strikes });
    if (this.strikes >= 3) {
      this.taskTransitioning = true;
      this.van.body.setVelocity(0, 0);
      this.time.delayedCall(650, () => this.finishRoute());
    }
  }

  completeTask(msg) {
    if (this.finished || this.taskTransitioning) return;
    this.taskTransitioning = true;
    this.driveTarget = null;
    this.driveMarker.setVisible(false);
    this.van.body.setVelocity(0, 0);

    audioManager.playCoin();
    const reward = 12;
    this.coinsEarned += reward;
    const totalCoins = this.progress.addCoins(reward);
    this.sparkleBurst(this.van.x, this.van.y);
    this.popBanner(GAME_WIDTH / 2, 220, `${msg} (+${reward} C)`, '#86efac');
    this.idx += 1;
    mailUI.updateHud({ stopIdx: this.idx, totalStops: this.level.tasks.length, coins: totalCoins });
    this.time.delayedCall(820, () => this.loadTask());
  }

  makeWorldTag(x, y, text, { bgCol = 0xffffff, borderCol = 0x1e3a8a, textCol = '#1e3a5f', w = 74 } = {}) {
    const g = this.add.graphics().setDepth(16);
    g.fillStyle(bgCol, 0.96); g.fillRoundedRect(x - w / 2, y - 16, w, 32, 16);
    g.lineStyle(3, borderCol, 1); g.strokeRoundedRect(x - w / 2, y - 16, w, 32, 16);
    const t = this.add.text(x, y, text, { fontFamily: MAIL_FONT, fontSize: '19px', fontStyle: 'bold', color: textCol }).setOrigin(0.5).setDepth(17);
    this.worldNodes.push(g, t);
    return t;
  }

  loadTask() {
    if (this.finished) return;
    const task = this.level.tasks[this.idx];
    if (!task || this.strikes >= 3) {
      this.finishRoute();
      return;
    }

    this.clearTaskWorld();
    this.taskTransitioning = false;
    this.strikeCooldown = 0.35;
    this.pickupCooldown = 0.25;
    this.task = task;
    this.fuel = this.fuelMax;
    this.van.body.setVelocity(0, 0);
    mailUI.updateHud({ dispatchText: task.prompt, stopIdx: this.idx, totalStops: this.level.tasks.length });
    mailUI.setActionLabel(task.kind === 'direction' ? 'DROP' : 'HORN');

    if (task.kind === 'sequence') {
      // Spawn Milo safely in open central park between the houses (y=186) and parcels (y=516)!
      this.van.setPosition(640, 386).setRotation(0);
      const houseKeys = ['house_red', 'house_blue', 'house_green', 'house_gold', 'house_red'];
      task.items.forEach((num, i) => {
        const hx = 300 + i * 170;
        const hy = 186;
        this.worldNodes.push(this.add.image(hx, hy, houseKeys[i]).setScale(1.1).setDepth(12));
        if (num === null) {
          const glow = this.add.circle(hx, hy + 56, 36, 0xfacc15, 0.36).setStrokeStyle(4, 0xfacc15, 1).setDepth(11);
          this.tweens.add({ targets: glow, scale: 1.16, duration: 550, yoyo: true, repeat: -1 });
          const txt = this.makeWorldTag(hx, hy - 54, '?', { bgCol: 0xfacc15, borderCol: 0x92400e, textCol: '#3b2200', w: 68 });
          this.worldNodes.push(glow);
          this.dropZones.push({ x: hx, y: hy + 52, r: 62, tagTxt: txt, type: 'sequence-house' });
        } else {
          this.makeWorldTag(hx, hy - 54, `#${num}`);
        }
      });

      task.choices.forEach((val, i) => {
        const px = 340 + i * 200; const py = 516;
        const box = this.add.image(px, py, 'mail_parcel').setScale(1.24).setDepth(15);
        const lbl = this.add.text(px, py - 2, `${val}`, { fontFamily: MAIL_FONT, fontSize: '23px', fontStyle: 'bold', color: '#ffffff', stroke: '#4a2c16', strokeThickness: 5 }).setOrigin(0.5).setDepth(16);
        this.worldNodes.push(box, lbl);
        this.pickups.push({ x: px, y: py, value: val, box, lbl, active: true });
      });
      return;
    }

    if (task.kind === 'order-parcels') {
      // Spawn Milo safely in open central park, well clear of all 5 parcels!
      this.van.setPosition(640, 396).setRotation(0);

      const trayG = this.add.graphics().setDepth(14);
      trayG.fillStyle(0x0f172a, 0.78);
      trayG.fillRoundedRect(GAME_WIDTH / 2 - 206, 76, 412, 48, 24);
      trayG.lineStyle(2, 0xffffff, 0.25);
      trayG.strokeRoundedRect(GAME_WIDTH / 2 - 206, 76, 412, 48, 24);
      this.worldNodes.push(trayG);

      for (let s = 0; s < 5; s++) {
        const sx = GAME_WIDTH / 2 - 156 + s * 78;
        const slotRect = this.add.rectangle(sx, 100, 62, 32, 0x1e293b).setStrokeStyle(2, 0x38bdf8).setDepth(15);
        const slotTxt = this.add.text(sx, 100, `${s + 1}`, { fontFamily: MAIL_FONT, fontSize: '15px', fontStyle: 'bold', color: '#64748b' }).setOrigin(0.5).setDepth(16);
        this.worldNodes.push(slotRect, slotTxt);
        this.rackSlots.push({ rect: slotRect, txt: slotTxt });
      }

      const spots = [
        [340, 278], [640, 278], [940, 278],
        [410, 516], [870, 516],
      ];
      task.numbers.forEach((val, i) => {
        const [px, py] = spots[i];
        const box = this.add.image(px, py, 'mail_parcel').setScale(1.3).setDepth(15);
        const lbl = this.add.text(px, py - 2, `${val}`, { fontFamily: MAIL_FONT, fontSize: '25px', fontStyle: 'bold', color: '#ffffff', stroke: '#4a2c16', strokeThickness: 5 }).setOrigin(0.5).setDepth(16);
        this.worldNodes.push(box, lbl);
        this.pickups.push({ x: px, y: py, value: val, box, lbl, active: true, mode: 'order-scoop' });
      });
      return;
    }

    if (task.kind === 'direction') {
      const size = task.gridSize || 5;
      const cell = 88;
      const gx0 = GAME_WIDTH / 2 - (size * cell) / 2;
      const gy0 = 136;
      const gridG = this.add.graphics().setDepth(8);
      gridG.fillStyle(0x1e293b, 0.9);
      gridG.fillRoundedRect(gx0 - 14, gy0 - 14, size * cell + 28, size * cell + 28, 18);
      this.worldNodes.push(gridG);

      const blocks = task.blocks || [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const cx = gx0 + c * cell + cell / 2;
          const cy = gy0 + r * cell + cell / 2;
          const isStart = r === task.start.row && c === task.start.col;
          const isBlock = blocks.some((b) => b.row === r && b.col === c);

          const tile = this.add.rectangle(cx, cy, cell - 8, cell - 8, isStart ? 0xdbeafe : isBlock ? 0x475569 : 0xf8fafc)
            .setStrokeStyle(3, isStart ? 0x2563eb : 0x64748b).setDepth(10);
          this.worldNodes.push(tile);

          if (isStart) {
            this.worldNodes.push(this.add.text(cx, cy - 22, 'START', { fontFamily: MAIL_FONT, fontSize: '13px', fontStyle: 'bold', color: '#1d4ed8' }).setOrigin(0.5).setDepth(11));
          } else if (isBlock) {
            this.worldNodes.push(this.add.image(cx, cy, 'road_cone').setScale(1.15).setDepth(15));
            const col = this.add.rectangle(cx, cy, cell - 16, cell - 16, 0, 0);
            this.physics.add.existing(col, true);
            this.obstacles.add(col);
            this.worldNodes.push(col);
          } else {
            this.worldNodes.push(this.add.text(cx, cy, `R${r + 1}C${c + 1}`, { fontFamily: MAIL_FONT, fontSize: '14px', fontStyle: 'bold', color: '#94a3b8' }).setOrigin(0.5).setDepth(11));
          }
        }
      }

      // Live glowing cell selector showing exactly which block Milo will deliver to!
      this.gridHighlight = this.add.rectangle(0, 0, cell - 6, cell - 6, 0xfacc15, 0.22)
        .setStrokeStyle(4, 0xfacc15, 1).setDepth(12);
      this.worldNodes.push(this.gridHighlight);

      const sx = gx0 + task.start.col * cell + cell / 2;
      const sy = gy0 + task.start.row * cell + cell / 2;
      this.van.setPosition(sx, sy).setRotation(0);
      this.gridState = { size, cell, gx0, gy0 };
      return;
    }

    if (task.kind === 'clock-time') {
      // Spawn Milo safely at bottom center, well away from all 4 corner houses!
      this.van.setPosition(640, 560).setRotation(-Math.PI / 2);
      const cx = 640; const cy = 360;
      const cg = this.add.graphics().setDepth(12);
      cg.fillStyle(0x1e3a8a, 1); cg.fillCircle(cx, cy, 98);
      cg.fillStyle(0xffffff, 1); cg.fillCircle(cx, cy, 86);
      cg.lineStyle(5, 0xfacc15, 1); cg.strokeCircle(cx, cy, 86);
      for (let n = 1; n <= 12; n++) {
        const a = (n * 30 - 90) * (Math.PI / 180);
        this.worldNodes.push(this.add.text(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68, `${n}`, {
          fontFamily: MAIL_FONT, fontSize: '17px', fontStyle: 'bold', color: '#1e293b',
        }).setOrigin(0.5).setDepth(13));
      }
      const hAng = (((task.hour % 12) + task.minute / 60) * 30 - 90) * (Math.PI / 180);
      const mAng = (task.minute * 6 - 90) * (Math.PI / 180);
      cg.lineStyle(7, 0x2563eb, 1); cg.lineBetween(cx, cy, cx + Math.cos(mAng) * 58, cy + Math.sin(mAng) * 58);
      cg.lineStyle(9, 0xe63946, 1); cg.lineBetween(cx, cy, cx + Math.cos(hAng) * 42, cy + Math.sin(hAng) * 42);
      cg.fillStyle(0x0f172a, 1); cg.fillCircle(cx, cy, 8);
      this.worldNodes.push(cg);

      const corners = [
        [340, 236, 'house_red'], [940, 236, 'house_blue'],
        [340, 488, 'house_green'], [940, 488, 'house_gold'],
      ];
      task.choices.forEach((lbl, i) => {
        const [bx, by, hk] = corners[i];
        const house = this.add.image(bx, by - 16, hk).setScale(1.12).setDepth(12);
        this.makeWorldTag(bx, by + 40, lbl, { bgCol: 0x2563eb, borderCol: 0xffffff, textCol: '#ffffff', w: 176 });
        this.worldNodes.push(house);
        this.dropZones.push({ x: bx, y: by + 16, r: 72, label: lbl, type: 'clock-bay' });
      });
    }
  }

  drawMiniMap() {
    const g = this.miniMapG;
    g.clear();
    const mx = GAME_WIDTH - 156;
    const my = 12;
    const mw = 142;
    const mh = 84;
    g.fillStyle(0x0f172a, 0.9); g.fillRoundedRect(mx - 3, my - 3, mw + 6, mh + 6, 12);
    g.fillStyle(0x1e3a2f, 1); g.fillRoundedRect(mx, my, mw, mh, 10);
    g.lineStyle(2, 0x38bdf8, 0.85); g.strokeRoundedRect(mx, my, mw, mh, 10);
    g.fillStyle(0x0ea5e9, 0.8); g.fillRect(mx + 2, my + mh - 12, mw - 4, 8);
    g.fillStyle(0x64748b, 1);
    g.fillRect(mx + 3, my + 27, mw - 6, 9);
    g.fillRect(mx + 3, my + 54, mw - 6, 9);
    g.fillRect(mx + 23, my + 3, 9, mh - 6);
    g.fillRect(mx + 109, my + 3, 9, mh - 6);
    const sx = mw / GAME_WIDTH;
    const sy = mh / GAME_HEIGHT;
    this.pickups.filter((p) => p.active).forEach((p) => {
      g.fillStyle(0xfacc15, 1); g.fillCircle(mx + p.x * sx, my + p.y * sy, 3.2);
    });
    this.dropZones.forEach((d) => {
      g.fillStyle(0x4ade80, 1); g.fillCircle(mx + d.x * sx, my + d.y * sy, 3.8);
    });
    g.fillStyle(0xffffff, 1); g.fillCircle(mx + this.van.x * sx, my + this.van.y * sy, 5.2);
    g.fillStyle(0xef4444, 1); g.fillCircle(mx + this.van.x * sx, my + this.van.y * sy, 3.6);
  }

  handleGridClick(px, py) {
    const { size, cell, gx0, gy0 } = this.gridState;
    const c = Math.floor((px - gx0) / cell);
    const r = Math.floor((py - gy0) / cell);
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    if ((this.task.blocks || []).some((b) => b.row === r && b.col === c)) { audioManager.playSfx('wrong'); return; }

    // Clicking the cell Milo is already standing on delivers immediately!
    const vanC = Phaser.Math.Clamp(Math.floor((this.van.x - gx0) / cell), 0, size - 1);
    const vanR = Phaser.Math.Clamp(Math.floor((this.van.y - gy0) / cell), 0, size - 1);
    if (vanR === r && vanC === c) {
      this.tryDropOrAct();
      return;
    }
    const tx = gx0 + c * cell + cell / 2;
    const ty = gy0 + r * cell + cell / 2;
    this.driveTarget = { x: tx, y: ty };
    this.driveMarker.setPosition(tx, ty).setVisible(true);
  }

  tryDropOrAct() {
    if (this.finished || this.taskTransitioning || !this.task) return;
    if (this.task.kind === 'direction' && this.gridState) {
      const { size, cell, gx0, gy0 } = this.gridState;
      const c = Phaser.Math.Clamp(Math.floor((this.van.x - gx0) / cell), 0, size - 1);
      const r = Phaser.Math.Clamp(Math.floor((this.van.y - gy0) / cell), 0, size - 1);
      const res = evaluateDelivery(this.task, { row: r, col: c });
      if (res.correct) this.completeTask(res.message);
      else this.registerStrike(res.message);
      return;
    }
    if (this.hornCooldown <= 0) {
      this.hornCooldown = 0.6;
      audioManager.playHorn();
      this.popBanner(this.van.x, this.van.y - 36, 'BEEP BEEP!', '#fde047');
    }
  }

  finishRoute() {
    if (this.finished) return;
    this.finished = true;
    audioManager.playVictory();
    const stars = this.strikes >= 3 ? 0 : calculateMailStars({ delivered: this.idx, total: this.level.tasks.length, mistakes: this.mistakes });
    if (stars > 0) this.progress.recordCompletion(this.levelId, { stars, totalLevels: LEVELS.length });
    mailUI.clear();
    this.scene.start('CompletionScene', {
      levelId: this.levelId,
      stars,
      delivered: Math.min(this.idx, this.level.tasks.length),
      total: this.level.tasks.length,
      coinsEarned: this.coinsEarned,
    });
  }

  update(_t, delta) {
    if (this.finished) return;
    const dt = delta / 1000;
    stepTownWorld(this, dt);

    if (this.strikeCooldown > 0) this.strikeCooldown = Math.max(0, this.strikeCooldown - dt);
    if (this.pickupCooldown > 0) this.pickupCooldown = Math.max(0, this.pickupCooldown - dt);
    if (this.hornCooldown > 0) this.hornCooldown = Math.max(0, this.hornCooldown - dt);

    // Advance in-game town clock smoothly
    this.clockAccum += dt;
    if (this.clockAccum >= 2.2) {
      this.clockAccum = 0;
      this.townMinutes += 1;
      mailUI.updateHud({ clockText: this.formatTownClock() });
    }

    // Ambient AI Traffic Cars & Sidewalk Pedestrians
    const showTraffic = this.task?.kind !== 'direction';
    this.trafficCars.forEach((car) => {
      car.sp.setVisible(showTraffic);
      if (!showTraffic) return;
      // Yield politely when Milo is right in front so traffic never unfairly rams the player!
      const dist = Phaser.Math.Distance.Between(this.van.x, this.van.y, car.sp.x, car.sp.y);
      if (dist > 78) {
        car.sp.y += car.vy * dt;
        if (car.vy > 0 && car.sp.y > GAME_HEIGHT + 50) car.sp.y = -50;
        if (car.vy < 0 && car.sp.y < -50) car.sp.y = GAME_HEIGHT + 50;
      } else if (dist < 46 && this.hornCooldown <= 0) {
        this.hornCooldown = 1.4;
        audioManager.playHorn();
      }
    });
    this.pedestrians.forEach((ped) => {
      ped.sp.x += ped.vx * dt;
      if (ped.sp.x > ped.maxX || ped.sp.x < ped.minX) ped.vx *= -1;
    });

    if (this.taskTransitioning) {
      this.drawMiniMap();
      return;
    }

    // 1. Crisp, Responsive Arcade Top-Down Driving
    const maxSpeed = this.progress.hasUpgrade('turboEngine') ? 400 : 320;
    let ix = 0; let iy = 0;
    if (this.cursors.left.isDown || this.keys.a.isDown) ix -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) ix += 1;
    if (this.cursors.up.isDown || this.keys.w.isDown) iy -= 1;
    if (this.cursors.down.isDown || this.keys.s.isDown) iy += 1;

    let targetVx = 0; let targetVy = 0;
    if (ix !== 0 || iy !== 0) {
      this.driveTarget = null;
      this.driveMarker.setVisible(false);
      const len = Math.hypot(ix, iy);
      targetVx = (ix / len) * maxSpeed;
      targetVy = (iy / len) * maxSpeed;
    } else if (this.driveTarget) {
      const dist = Phaser.Math.Distance.Between(this.van.x, this.van.y, this.driveTarget.x, this.driveTarget.y);
      if (dist < 14) {
        this.driveTarget = null;
        this.driveMarker.setVisible(false);
      } else {
        const ang = Phaser.Math.Angle.Between(this.van.x, this.van.y, this.driveTarget.x, this.driveTarget.y);
        targetVx = Math.cos(ang) * maxSpeed;
        targetVy = Math.sin(ang) * maxSpeed;
      }
    }

    const blend = Math.min(1, dt * 14);
    const nextVx = Phaser.Math.Linear(this.van.body.velocity.x, targetVx, blend);
    const nextVy = Phaser.Math.Linear(this.van.body.velocity.y, targetVy, blend);
    this.van.body.setVelocity(Math.abs(nextVx) < 4 ? 0 : nextVx, Math.abs(nextVy) < 4 ? 0 : nextVy);

    const curSpeed = this.van.body.velocity.length();
    if (curSpeed > 20) {
      const targetRot = Math.atan2(this.van.body.velocity.y, this.van.body.velocity.x);
      this.van.setRotation(Phaser.Math.Angle.RotateTo(this.van.rotation, targetRot, dt * 12));
      if (Math.random() < 0.12) {
        const puff = this.add.circle(this.van.x - Math.cos(this.van.rotation) * 32, this.van.y - Math.sin(this.van.rotation) * 32, 4.5, 0xf8fafc, 0.5).setDepth(24);
        this.tweens.add({ targets: puff, alpha: 0, scale: 1.8, duration: 340, onComplete: () => puff.destroy() });
      }
    }

    this.roofWrap.setPosition(this.van.x, this.van.y - 28);

    // Update live 5x5 GPS grid cell highlight
    if (this.task?.kind === 'direction' && this.gridState && this.gridHighlight) {
      const { size, cell, gx0, gy0 } = this.gridState;
      const c = Phaser.Math.Clamp(Math.floor((this.van.x - gx0) / cell), 0, size - 1);
      const r = Phaser.Math.Clamp(Math.floor((this.van.y - gy0) / cell), 0, size - 1);
      this.gridHighlight.setPosition(gx0 + c * cell + cell / 2, gy0 + r * cell + cell / 2);
    }

    // 2. Drive-over pickups & physical rack loading (with cooldown protection!)
    if (this.pickupCooldown <= 0) {
      for (const p of this.pickups) {
        if (!p.active) continue;
        if (Phaser.Math.Distance.Between(this.van.x, this.van.y, p.x, p.y) < 46) {
          if (p.mode === 'order-scoop') {
            const res = evaluateDelivery(this.task, { step: this.orderStep, value: p.value });
            if (res.correct) {
              p.active = false;
              p.box.setVisible(false);
              p.lbl.setVisible(false);
              this.pickupCooldown = 0.25;
              const slot = this.rackSlots[this.orderStep];
              if (slot) {
                slot.rect.setFillStyle(0x22c55e).setStrokeStyle(2, 0xffffff);
                slot.txt.setText(`#${p.value}`).setColor('#ffffff');
              }
              this.orderStep += 1;
              audioManager.playSfx('pearl', { rate: 1 + this.orderStep * 0.08 });
              this.sparkleBurst(p.x, p.y);
              this.popBanner(p.x, p.y - 24, `LOADED #${p.value}`, '#86efac');
              if (res.done) this.completeTask(res.message);
            } else {
              // Gentle push-back away from wrong parcel + strike cooldown prevents double strikes!
              const ang = Phaser.Math.Angle.Between(p.x, p.y, this.van.x, this.van.y);
              this.van.x += Math.cos(ang) * 34;
              this.van.y += Math.sin(ang) * 34;
              this.driveTarget = null;
              this.driveMarker.setVisible(false);
              this.registerStrike(res.message);
            }
            break;
          } else {
            // Sequence parcel pickup (only trigger if switching to a different value)
            if (!this.carriedParcel || this.carriedParcel.value !== p.value) {
              this.carriedParcel = { value: p.value };
              this.roofNum.setText(`${p.value}`);
              this.roofWrap.setVisible(true);
              this.pickupCooldown = 0.45;
              audioManager.playSfx('pearl');
              this.popBanner(p.x, p.y - 26, `LOADED #${p.value}! DRIVE TO [ ? ]`, '#fde047');
            }
            break;
          }
        }
      }
    }

    // 3. Sequence delivery & Clock house delivery
    if (this.task?.kind === 'sequence' && this.carriedParcel && !this.taskTransitioning) {
      const dz = this.dropZones[0];
      if (dz && Phaser.Math.Distance.Between(this.van.x, this.van.y, dz.x, dz.y) < 58) {
        const res = evaluateDelivery(this.task, { answer: this.carriedParcel.value });
        if (res.correct) {
          dz.tagTxt.setText(`#${this.carriedParcel.value}`);
          this.completeTask(res.message);
        } else {
          this.carriedParcel = null;
          this.roofWrap.setVisible(false);
          this.van.y += 68;
          this.driveTarget = null;
          this.driveMarker.setVisible(false);
          this.registerStrike(res.message);
        }
      }
    } else if (this.task?.kind === 'clock-time' && !this.taskTransitioning) {
      for (const dz of this.dropZones) {
        if (Phaser.Math.Distance.Between(this.van.x, this.van.y, dz.x, dz.y) < 62) {
          const res = evaluateDelivery(this.task, { label: dz.label });
          if (res.correct) {
            this.completeTask(res.message);
          } else {
            this.van.setPosition(640, 560);
            this.driveTarget = null;
            this.driveMarker.setVisible(false);
            this.registerStrike(res.message);
          }
          break;
        }
      }
    }

    // 4. Mini-Map & Speedometer & Fuel update
    this.drawMiniMap();
    this.fuel -= dt;
    mailUI.updateHud({ fuelPct: (this.fuel / this.fuelMax) * 100, speedKmh: (curSpeed / maxSpeed) * 68 });
    if (this.fuel <= 0) {
      this.fuel = this.fuelMax;
      this.registerStrike('OUT OF FUEL! (-1 ♥)');
    }
  }
}
