import Phaser from 'phaser';
import { CUSTOMERS, FOOD_FRAMES, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { calculateBakeryStars, evaluateOrder } from '../data/bakeryMath.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { bakeryUI } from '../ui/BakeryUI.js';
import { drawBakeryBackdrop, makePixelPanel, UI_FONT } from './MainMenuScene.js';

function cakeTexFor(denom, slices) {
  if (slices <= 0) return 'cake_whole';
  if (denom === 2) return slices >= 2 ? 'cake_cut_2' : 'cake_1_2';
  if (denom === 4) {
    if (slices === 1) return 'cake_1_4';
    if (slices === 2) return 'cake_2_4';
    if (slices === 3) return 'cake_3_4';
    return 'cake_cut_4';
  }
  return 'cake_whole';
}

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.levelId = data?.levelId || 1;
    this.level = LEVELS.find((l) => l.id === this.levelId) || LEVELS[0];
    this.progress = new ProgressManager();
    this.orderIndex = 0;
    this.served = 0;
    this.mistakes = 0;
    this.hearts = 3;
    this.streak = 0;
    this.dayCoinsEarned = 0;
    this.orderTimeMax = (this.level.orderSeconds || 36) + (this.progress.hasUpgrade('cozyTea') ? 10 : 0);
    this.orderTimeLeft = this.orderTimeMax;
    this.finished = false;

    this.held = null;
    this.bowlCount = 0;
    this.ovenState = 'idle';
    this.ovenBatchCount = 0;
    this.ovenTimer = 0;
    this.ovenDuration = this.progress.hasUpgrade('turboOven') ? 0.65 : 1.35;
    this.chopDenom = 1;
    this.plateSlices = 0;
    this.plateDenom = 2;

    this.moveTarget = null;
    this.stations = [];
    this.stationNodes = [];
    this.queueSprites = [];
    this.nearestStation = null;
  }

  create() {
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_play');
    drawBakeryBackdrop(this, this.progress);

    this.physics.world.setBounds(28, 232, GAME_WIDTH - 56, GAME_HEIGHT - 258);

    if (!this.anims.exists('baker_left')) {
      this.anims.create({ key: 'baker_left', frames: this.anims.generateFrameNumbers('px_hero', { start: 0, end: 2 }), frameRate: 9, repeat: -1 });
      this.anims.create({ key: 'baker_up', frames: this.anims.generateFrameNumbers('px_hero', { start: 3, end: 5 }), frameRate: 9, repeat: -1 });
      this.anims.create({ key: 'baker_down', frames: this.anims.generateFrameNumbers('px_hero', { start: 6, end: 8 }), frameRate: 9, repeat: -1 });
    }

    this.stationBodies = this.physics.add.staticGroup();

    // Cozy patisserie runner rug & display pastries on counter wings
    const rug = this.add.graphics().setDepth(2);
    rug.fillStyle(0xb33247, 0.72); rug.fillRect(540, 246, 200, 44);
    rug.lineStyle(3, 0xffe066, 0.85); rug.strokeRect(546, 252, 188, 32);
    [220, 310, 960, 1050].forEach((px, i) => {
      const f = [FOOD_FRAMES.donutPink, FOOD_FRAMES.cupcake, FOOD_FRAMES.donutChoco, FOOD_FRAMES.pieSlice][i];
      this.add.sprite(px, 186, 'px_food', f).setScale(2.3).setDepth(12);
    });

    this.targetRing = this.add.circle(640, 520, 22, 0xffe066, 0).setStrokeStyle(4, 0xffe066, 0.9).setVisible(false).setDepth(5);
    this.focusRing = makePixelPanel(this, 0, 0, 108, 108, 'ui_cream', 2.4).setAlpha(0.55).setVisible(false).setDepth(6);
    this.focusPromptWrap = this.add.container(0, 0).setVisible(false).setDepth(60);
    this.focusPromptBg = makePixelPanel(this, 0, 0, 196, 38, 'ui_cream', 1.8);
    this.focusPrompt = this.add.text(0, -1, '', { fontFamily: UI_FONT, fontSize: '16px', fontStyle: 'bold', color: '#4a2818' }).setOrigin(0.5);
    this.focusPromptWrap.add([this.focusPromptBg, this.focusPrompt]);

    // Waiting customer queue + illustrated recipe ticket
    this.customerBubble = this.add.container(700, 112).setDepth(25);
    this.patienceBg = this.add.rectangle(510, 182, 92, 12, 0x1f100b).setStrokeStyle(2, 0xfff6e5).setDepth(25);
    this.patienceFill = this.add.rectangle(466, 182, 88, 8, 0x4cc9a6).setOrigin(0, 0.5).setDepth(26);

    // Playable Baker
    this.baker = this.physics.add.sprite(640, 560, 'px_hero', 6).setScale(4.4).setDepth(30);
    this.baker.setCollideWorldBounds(true);
    this.baker.body.setSize(10, 8).setOffset(3, 8);
    this.physics.add.collider(this.baker, this.stationBodies);

    this.chefHat = this.add.image(640, 520, 'px_chef_hat').setScale(3.4).setDepth(31);
    this.heldContainer = this.add.container(640, 488).setDepth(35);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      b: Phaser.Input.Keyboard.KeyCodes.B,
    });
    this.input.keyboard.on('keydown-SPACE', () => this.tryInteractNearest());
    this.input.keyboard.on('keydown-E', () => this.tryInteractNearest());
    this.input.keyboard.on('keydown-B', () => bakeryUI.openRecipeBook());

    this.input.on('pointerdown', (pointer) => {
      if (this.finished || pointer.y < 170) return;
      audioManager.unlock();
      let clickedStation = null;
      let bestDist = 74;
      for (const st of this.stations) {
        const d = Phaser.Math.Distance.Between(pointer.x, pointer.y, st.x, st.y);
        if (d < bestDist) { bestDist = d; clickedStation = st; }
      }
      if (clickedStation) {
        const standY = clickedStation.id === 'serve' ? 270 : clickedStation.y + 72;
        const standX = Phaser.Math.Clamp(clickedStation.x, 80, GAME_WIDTH - 80);
        const clampedY = Phaser.Math.Clamp(standY, 260, GAME_HEIGHT - 54);
        if (Phaser.Math.Distance.Between(this.baker.x, this.baker.y, clickedStation.x, clickedStation.y) <= 135) {
          this.interactStation(clickedStation);
          return;
        }
        this.moveTarget = { x: standX, y: clampedY, station: clickedStation };
      } else {
        this.moveTarget = { x: Phaser.Math.Clamp(pointer.x, 48, GAME_WIDTH - 48), y: Phaser.Math.Clamp(pointer.y, 250, GAME_HEIGHT - 44), station: null };
      }
      this.targetRing.setPosition(this.moveTarget.x, this.moveTarget.y).setVisible(true);
    });

    bakeryUI.renderGameHud({
      level: this.level,
      served: 0,
      total: this.level.orders.length,
      hearts: this.hearts,
      streak: this.streak,
      coins: this.progress.data.coins,
      onBack: () => { bakeryUI.clear(); this.scene.start('MainMenuScene'); },
      onSettings: () => bakeryUI.openSettings(),
      onBook: () => bakeryUI.openRecipeBook(),
      onAction: () => this.tryInteractNearest(),
    });

    this.loadCurrentOrder();
    this.events.once('shutdown', () => bakeryUI.clear());
  }

  refreshCustomerQueue() {
    this.queueSprites.forEach((s) => s.destroy());
    this.queueSprites = [];
    const remaining = this.level.orders.slice(this.orderIndex, this.orderIndex + 3);
    remaining.forEach((ord, idx) => {
      const cust = CUSTOMERS[ord.customer] || CUSTOMERS.maya;
      const targetX = 510 - idx * 82;
      const sp = this.add.sprite(targetX - 50, 134, 'px_npc', cust.npcRow * 3).setScale(idx === 0 ? 4.4 : 3.8).setDepth(10 - idx);
      if (idx > 0) sp.setAlpha(0.86);
      this.tweens.add({ targets: sp, x: targetX, duration: 280, ease: 'Back.easeOut' });
      this.queueSprites.push(sp);
    });
    this.frontCustomer = this.queueSprites[0] || null;
  }

  clearOrderStations() {
    this.stationNodes.forEach((n) => n.destroy());
    this.stationNodes = [];
    this.stationBodies.clear(true, true);
    this.stations = [];
    this.nearestStation = null;
    this.moveTarget = null;
    this.targetRing.setVisible(false);
  }

  addStation(def) {
    const c = this.add.container(def.x, def.y).setDepth(15);
    const sprite = this.add.image(0, 0, def.tex).setScale(def.scale || 1.45);
    c.add(sprite);

    let extra = null;
    if (def.foodFrame !== undefined) {
      extra = this.add.sprite(0, -4, 'px_food', def.foodFrame).setScale(2.5);
      c.add(extra);
    } else if (def.cakeTex) {
      extra = this.add.image(0, -2, def.cakeTex).setScale(1.3);
      c.add(extra);
    }

    // Slim rounded micro-plaque under physical furniture (replaces oversized boxy labels!)
    const labelW = Math.max(76, def.label.length * 9 + 18);
    const ly = def.labelY ?? 52;
    const labelG = this.add.graphics();
    labelG.fillStyle(0x3b1e10, 0.88);
    labelG.fillRoundedRect(-labelW / 2, ly - 12, labelW, 24, 12);
    labelG.lineStyle(1.5, 0xe0a96d, 0.85);
    labelG.strokeRoundedRect(-labelW / 2, ly - 12, labelW, 24, 12);
    const label = this.add.text(0, ly, def.label, {
      fontFamily: UI_FONT, fontSize: '13px', fontStyle: 'bold', color: '#fff9e6',
    }).setOrigin(0.5);
    c.add([labelG, label]);

    let badge = null;
    if (def.badge !== undefined) {
      const by = def.badgeY ?? -54;
      const bw = Math.max(44, String(def.badge).length * 10 + 22);
      const bG = this.add.graphics();
      bG.fillStyle(0xfffbeb, 0.96);
      bG.fillRoundedRect(-bw / 2, by - 14, bw, 28, 14);
      bG.lineStyle(2, 0xb45309, 1);
      bG.strokeRoundedRect(-bw / 2, by - 14, bw, 28, 14);
      badge = this.add.text(0, by, def.badge, {
        fontFamily: UI_FONT, fontSize: '17px', fontStyle: 'bold', color: '#59181c',
      }).setOrigin(0.5);
      c.add([bG, badge]);
    }

    this.stationNodes.push(c);
    if (!def.noCollide) {
      const box = this.add.rectangle(def.x, def.y, def.colW || 72, def.colH || 66, 0, 0);
      this.physics.add.existing(box, true);
      this.stationBodies.add(box);
      this.stationNodes.push(box);
    }
    const st = { ...def, container: c, sprite, extra, labelNode: label, badgeNode: badge };
    this.stations.push(st);
    return st;
  }

  loadCurrentOrder() {
    const order = this.level.orders[this.orderIndex];
    if (!order || this.hearts <= 0) {
      this.finishDay();
      return;
    }

    this.clearOrderStations();
    this.order = order;
    this.held = null;
    this.bowlCount = order.startAmount || 0;
    this.ovenState = 'idle';
    this.ovenBatchCount = 0;
    this.ovenTimer = 0;
    this.chopDenom = 1;
    this.plateSlices = 0;
    this.plateDenom = 2;
    this.orderTimeLeft = this.orderTimeMax;
    this.refreshHeldVisual();
    this.refreshCustomerQueue();
    this.drawCustomerBubble(order);

    this.serveStation = this.addStation({ id: 'serve', x: 640, y: 204, tex: 'st_bell', scale: 1.15, label: 'SERVE!', labelY: 36, noCollide: true });
    this.trashStation = this.addStation({ id: 'trash', x: 1152, y: 590, tex: 'st_trash', scale: 1.45, label: 'TRASH / RESET', labelY: 46 });

    if (order.kind === 'count-bake') {
      const foodFrame = FOOD_FRAMES[order.foodKey] ?? FOOD_FRAMES.donutPink;
      const crates = this.level.crates || [1, 5];
      crates.forEach((amt, idx) => {
        this.addStation({
          id: `crate_${amt}`, kind: 'crate', amount: amt, foodKey: order.foodKey,
          x: 124, y: 300 + idx * 144, tex: 'st_crate', scale: 1.5, foodFrame,
          label: `GRAB +${amt}`, labelY: 48, badge: `+${amt}`, badgeY: -48,
        });
      });

      this.bowlStation = this.addStation({
        id: 'bowl', x: 560, y: 440, tex: 'st_bowl', scale: 1.75,
        label: 'MIXING BOWL', badge: `BOWL: ${this.bowlCount}`, colW: 92, colH: 86,
      });

      this.ovenStation = this.addStation({
        id: 'oven', x: 1142, y: 390, tex: 'st_oven', scale: 1.65,
        label: this.progress.hasUpgrade('turboOven') ? 'TURBO OVEN' : 'BRICK OVEN',
        badge: 'READY', badgeY: -72, labelY: 68, colW: 108, colH: 100,
      });

      bakeryUI.updateHud({
        served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: this.progress.data.coins,
        hint: '1) Grab Crates  →  2) Mix in Bowl  →  3) Bake in Oven  →  4) Ring Serve Bell!',
      });
    } else if (order.kind === 'slice-serve') {
      if ((order.extraToppings || 0) > 0) {
        [1, 5].forEach((amt, idx) => {
          this.addStation({
            id: `top_${amt}`, kind: 'topping', amount: amt,
            x: 124, y: 350 + idx * 148, tex: 'st_crate', scale: 1.5, foodFrame: FOOD_FRAMES.berry,
            label: `BERRY +${amt}`, labelY: 48, badge: `+${amt}`, badgeY: -48,
          });
        });
      }

      this.chopStation = this.addStation({
        id: 'chop', x: 420, y: 445, tex: 'st_board', scale: 1.7, cakeTex: 'cake_whole',
        label: '1. CHOP CAKE', badge: 'WHOLE', colW: 92, colH: 86,
      });
      this.plateStation = this.addStation({
        id: 'plate', x: 680, y: 445, tex: 'st_board', scale: 1.7, cakeTex: 'cake_whole',
        label: '2. ADD SLICE', badge: '0 SLICES', colW: 92, colH: 86,
      });
      this.plateStation.extra.setAlpha(0.25);
      this.boxStation = this.addStation({
        id: 'grab_plate', x: 930, y: 445, tex: 'st_crate', scale: 1.55, cakeTex: 'baked_box',
        label: '3. PICK UP', badge: 'GRAB', colW: 84, colH: 80,
      });

      bakeryUI.updateHud({
        served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: this.progress.data.coins,
        hint: (order.extraToppings || 0) > 0
          ? '1) Chop Cake  →  2) Add Slices  →  3) Pick Up  →  4) Add Berries  →  Serve!'
          : '1) Chop Cake (Halves / Quarters)  →  2) Add Slices  →  3) Pick Up  →  Serve!',
      });
    } else if (order.kind === 'compare-tray') {
      order.trays.forEach((tr, idx) => {
        const tx = idx === 0 ? 430 : 850;
        const stDef = {
          id: `tray_${idx}`, kind: 'display-tray', trayIndex: idx, trayLabel: tr.label,
          x: tx, y: 445, tex: 'st_board', scale: 1.85,
          label: idx === 0 ? 'PICK TRAY A' : 'PICK TRAY B', badge: tr.label, colW: 96, colH: 90,
        };
        if (tr.fraction) stDef.cakeTex = tr.fraction === '1/4' ? 'cake_1_4' : tr.fraction === '3/4' ? 'cake_3_4' : 'cake_1_2';
        else stDef.foodFrame = FOOD_FRAMES[tr.foodKey] ?? FOOD_FRAMES.donutPink;
        this.addStation(stDef);
      });
      bakeryUI.updateHud({
        served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: this.progress.data.coins,
        hint: `Pick up the ${order.mode.toUpperCase()} tray and carry it to the Serving Bell!`,
      });
    }
  }

  animateKnifeSlice(x, y) {
    const knife = this.add.image(x + 28, y - 48, 'px_knife').setScale(2.1).setAngle(-35).setDepth(75);
    this.tweens.add({
      targets: knife,
      x: x - 10,
      y: y + 6,
      angle: 28,
      duration: 180,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.spawnSparkles(x, y, 8);
        knife.destroy();
      },
    });
  }

  flyCoinsToHud(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      const c = this.add.image(x + Phaser.Math.Between(-20, 20), y, 'px_coin').setScale(1.4).setDepth(85);
      this.tweens.add({
        targets: c,
        x: 340,
        y: 28,
        scale: 0.7,
        delay: i * 65,
        duration: 520,
        ease: 'Cubic.easeIn',
        onComplete: () => c.destroy(),
      });
    }
  }

  drawCustomerBubble(order) {
    // Hanging Brass Kitchen Ticket Rail + Small Illustrated Recipe Ticket!
    this.customerBubble.removeAll(true);
    const g = this.add.graphics();
    // Brass rail bar & little binder clip
    g.fillStyle(0xd97706, 1); g.fillRoundedRect(-118, -50, 236, 7, 3);
    g.fillStyle(0x4a2818, 1); g.fillRoundedRect(-18, -54, 36, 14, 4);
    // Compact serrated cream recipe ticket paper
    g.fillStyle(0x2d1810, 0.28); g.fillRoundedRect(-108, -36, 220, 82, 8);
    g.fillStyle(0xfffbeb, 1); g.fillRoundedRect(-112, -40, 224, 82, 8);
    g.lineStyle(2.5, 0xb86634, 1); g.strokeRoundedRect(-112, -40, 224, 82, 8);
    g.fillStyle(0xc84b5c, 1); g.fillRect(-104, -32, 208, 4);
    this.customerBubble.add(g);

    if (order.kind === 'count-bake') {
      const f = FOOD_FRAMES[order.foodKey] ?? FOOD_FRAMES.donutPink;
      const ic = this.add.sprite(-64, 4, 'px_food', f).setScale(2.7);
      const txt = this.add.text(24, 4, order.startAmount > 0 ? order.badge : `× ${order.target}`, {
        fontFamily: UI_FONT, fontSize: order.startAmount > 0 ? '26px' : '40px', fontStyle: 'bold', color: '#4a2818',
      }).setOrigin(0.5);
      this.customerBubble.add([ic, txt]);
    } else if (order.kind === 'slice-serve') {
      const map = { '1/2': 'cake_1_2', '1/4': 'cake_1_4', '2/4': 'cake_2_4', '3/4': 'cake_3_4' };
      const ic = this.add.image(-64, 4, map[order.targetFraction] || 'cake_1_2').setScale(1.18);
      const txt = this.add.text(26, 4, order.extraToppings > 0 ? `${order.targetFraction} + ${order.extraToppings}★` : order.targetFraction, {
        fontFamily: UI_FONT, fontSize: order.extraToppings > 0 ? '28px' : '40px', fontStyle: 'bold', color: '#9e1c2b',
      }).setOrigin(0.5);
      this.customerBubble.add([ic, txt]);
    } else if (order.kind === 'compare-tray') {
      const txt = this.add.text(0, 4, `WANT: ${order.badge}`, {
        fontFamily: UI_FONT, fontSize: '30px', fontStyle: 'bold', color: '#9e1c2b',
      }).setOrigin(0.5);
      this.customerBubble.add(txt);
    }
  }

  refreshHeldVisual() {
    this.heldContainer.removeAll(true);
    if (!this.held) return;

    if (this.held.type === 'ingredient') {
      const f = FOOD_FRAMES[this.held.foodKey] ?? FOOD_FRAMES.donutPink;
      this.heldContainer.add([
        this.add.sprite(0, 0, 'px_food', f).setScale(2.3),
        this.add.text(0, -24, `+${this.held.amount}`, { fontFamily: UI_FONT, fontSize: '17px', fontStyle: 'bold', color: '#2d1810', backgroundColor: '#ffe066', padding: { x: 6, y: 2 } }).setOrigin(0.5),
      ]);
    } else if (this.held.type === 'unbaked-bowl') {
      this.heldContainer.add([
        this.add.image(0, 0, 'st_bowl').setScale(0.85),
        this.add.text(0, -26, `RAW: ${this.held.count}`, { fontFamily: UI_FONT, fontSize: '15px', fontStyle: 'bold', color: '#fff6e5', backgroundColor: '#2a6f97', padding: { x: 6, y: 2 } }).setOrigin(0.5),
      ]);
    } else if (this.held.type === 'baked-batch') {
      this.heldContainer.add([
        this.add.image(0, 0, 'baked_box').setScale(1.1),
        this.add.text(0, -26, `HOT: ${this.held.count}`, { fontFamily: UI_FONT, fontSize: '16px', fontStyle: 'bold', color: '#102920', backgroundColor: '#6ee2b8', padding: { x: 6, y: 2 } }).setOrigin(0.5),
      ]);
    } else if (this.held.type === 'plated-cake') {
      const tex = cakeTexFor(this.held.denom, this.held.slices);
      const lbl = this.held.toppings > 0 ? `${this.held.fractionLabel} +${this.held.toppings}` : this.held.fractionLabel;
      this.heldContainer.add([
        this.add.image(0, 0, tex).setScale(1.05),
        this.add.text(0, -28, lbl, { fontFamily: UI_FONT, fontSize: '15px', fontStyle: 'bold', color: '#2d1810', backgroundColor: '#ffd166', padding: { x: 6, y: 2 } }).setOrigin(0.5),
      ]);
    } else if (this.held.type === 'display-tray') {
      this.heldContainer.add([
        this.add.image(0, 0, 'baked_box').setScale(1.1),
        this.add.text(0, -26, `TRAY: ${this.held.label}`, { fontFamily: UI_FONT, fontSize: '15px', fontStyle: 'bold', color: '#2d1810', backgroundColor: '#ffe066', padding: { x: 6, y: 2 } }).setOrigin(0.5),
      ]);
    }
  }

  popText(x, y, msg, color = '#ffe066') {
    const t = this.add.text(x, y, msg, {
      fontFamily: UI_FONT, fontSize: '24px', fontStyle: 'bold', color, stroke: '#2d1810', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(80);
    this.tweens.add({ targets: t, y: y - 48, alpha: 0, duration: 950, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  spawnSparkles(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const s = this.add.image(x, y, 'sparkle').setScale(1.5).setDepth(75);
      const a = (Math.PI * 2 * i) / count;
      const d = Phaser.Math.Between(36, 76);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.4, duration: 520, onComplete: () => s.destroy() });
    }
  }

  tryInteractNearest() {
    if (this.finished || !this.nearestStation) return;
    this.interactStation(this.nearestStation);
  }

  interactStation(st) {
    if (!st || this.finished) return;

    if (st.id === 'trash') {
      audioManager.playSfx('switch');
      if (this.held) {
        this.held = null;
        this.refreshHeldVisual();
        this.popText(st.x, st.y - 36, 'DUMPED!', '#ff9f9f');
      } else if (this.order.kind === 'count-bake') {
        this.bowlCount = this.order.startAmount || 0;
        this.ovenState = 'idle';
        this.ovenBatchCount = 0;
        if (this.bowlStation?.badgeNode) this.bowlStation.badgeNode.setText(`BOWL: ${this.bowlCount}`);
        if (this.ovenStation?.badgeNode) this.ovenStation.badgeNode.setText('READY');
        if (this.ovenStation?.sprite) this.ovenStation.sprite.setTexture('st_oven');
        this.popText(st.x, st.y - 36, 'BOWL RESET!', '#ffe066');
      } else if (this.order.kind === 'slice-serve') {
        this.plateSlices = 0;
        if (this.plateStation?.badgeNode) this.plateStation.badgeNode.setText('0 SLICES');
        if (this.plateStation?.extra) this.plateStation.extra.setAlpha(0.25);
        this.popText(st.x, st.y - 36, 'PLATE CLEARED!', '#ffe066');
      }
      return;
    }

    if (st.kind === 'crate') {
      if (this.held && this.held.type !== 'ingredient') {
        this.popText(this.baker.x, this.baker.y - 54, 'HANDS FULL! USE TRASH OR OVEN', '#ff9f9f');
        audioManager.playSfx('wrong');
        return;
      }
      this.held = { type: 'ingredient', amount: st.amount, foodKey: st.foodKey };
      audioManager.playSfx('pearl', { rate: 1.0 + st.amount * 0.03 });
      this.refreshHeldVisual();
      this.popText(st.x, st.y - 36, `GRABBED +${st.amount}!`);
      return;
    }

    if (st.kind === 'topping') {
      if (!this.held || this.held.type !== 'plated-cake') {
        this.popText(st.x, st.y - 36, 'PICK UP SLICED CAKE FIRST!', '#ffd166');
        audioManager.playSfx('wrong');
        return;
      }
      this.held.toppings = (this.held.toppings || 0) + st.amount;
      audioManager.playSfx('pearl', { rate: 1.2 });
      this.refreshHeldVisual();
      this.popText(st.x, st.y - 36, `+${st.amount} BERRIES!`, '#6ee2b8');
      return;
    }

    if (st.id === 'bowl') {
      if (this.held?.type === 'ingredient') {
        this.bowlCount += this.held.amount;
        this.popText(st.x, st.y - 42, `+${this.held.amount}  →  ${this.bowlCount}`, '#6ee2b8');
        this.held = null;
        this.refreshHeldVisual();
        st.badgeNode.setText(`BOWL: ${this.bowlCount}`);
        audioManager.playMix();
        this.spawnSparkles(st.x, st.y, 6);
        return;
      }
      if (this.held?.type === 'unbaked-bowl') {
        this.bowlCount = this.held.count;
        this.held = null;
        this.refreshHeldVisual();
        st.badgeNode.setText(`BOWL: ${this.bowlCount}`);
        audioManager.playSfx('click');
        return;
      }
      if (!this.held && this.bowlCount > 0) {
        this.held = { type: 'unbaked-bowl', count: this.bowlCount };
        this.bowlCount = 0;
        st.badgeNode.setText('EMPTY');
        this.refreshHeldVisual();
        audioManager.playSfx('switch');
        this.popText(st.x, st.y - 42, 'TO THE OVEN!', '#ffe066');
        return;
      }
      this.popText(st.x, st.y - 42, 'GRAB INGREDIENTS FIRST!', '#ffd166');
      return;
    }

    if (st.id === 'oven') {
      if (this.ovenState === 'idle' && this.held?.type === 'unbaked-bowl') {
        this.ovenBatchCount = this.held.count;
        this.held = null;
        this.refreshHeldVisual();
        this.ovenState = 'baking';
        this.ovenTimer = this.ovenDuration;
        st.sprite.setTexture(this.progress.hasUpgrade('turboOven') ? 'st_oven_turbo' : 'st_oven_lit');
        st.badgeNode.setText('BAKING...');
        audioManager.playSfx('switch');
        this.popText(st.x, st.y - 46, 'SIZZLING!', '#ff9f1c');
        return;
      }
      if (this.ovenState === 'done' && !this.held) {
        this.held = { type: 'baked-batch', count: this.ovenBatchCount };
        this.ovenState = 'idle';
        this.ovenBatchCount = 0;
        st.sprite.setTexture('st_oven');
        st.badgeNode.setText('READY');
        this.refreshHeldVisual();
        audioManager.playSfx('pearl');
        this.popText(st.x, st.y - 46, 'HOT & READY! SERVE!', '#6ee2b8');
        return;
      }
      this.popText(st.x, st.y - 46, this.ovenState === 'baking' ? 'WAIT FOR DING!' : 'BRING MIXING BOWL!', '#ffd166');
      return;
    }

    if (st.id === 'chop') {
      this.chopDenom = this.chopDenom === 2 ? 4 : 2;
      this.plateDenom = this.chopDenom;
      this.plateSlices = 0;
      this.animateKnifeSlice(st.x, st.y);
      audioManager.playChop();
      this.time.delayedCall(120, () => {
        st.extra.setTexture(this.chopDenom === 2 ? 'cake_cut_2' : 'cake_cut_4');
        this.tweens.add({ targets: st.extra, scale: 1.48, duration: 90, yoyo: true });
      });
      st.badgeNode.setText(this.chopDenom === 2 ? 'HALVES (2)' : 'QUARTERS (4)');
      if (this.plateStation) {
        this.plateStation.badgeNode.setText('0 SLICES');
        this.plateStation.extra.setAlpha(0.25);
      }
      this.popText(st.x, st.y - 44, this.chopDenom === 2 ? 'SLICED INTO HALVES!' : 'SLICED INTO QUARTERS!', '#ffe066');
      return;
    }

    if (st.id === 'plate') {
      if (this.chopDenom < 2) {
        this.popText(st.x, st.y - 44, 'CHOP THE CAKE FIRST!', '#ff9f9f');
        audioManager.playSfx('wrong');
        return;
      }
      this.plateDenom = this.chopDenom;
      this.plateSlices = (this.plateSlices % this.plateDenom) + 1;
      st.extra.setTexture(cakeTexFor(this.plateDenom, this.plateSlices)).setAlpha(1);
      st.badgeNode.setText(`${this.plateSlices}/${this.plateDenom}`);
      audioManager.playSfx('pearl', { rate: 1 + this.plateSlices * 0.1 });
      this.popText(st.x, st.y - 44, `PLATED ${this.plateSlices}/${this.plateDenom}!`, '#6ee2b8');
      return;
    }

    if (st.id === 'grab_plate') {
      if (this.plateSlices <= 0) {
        this.popText(st.x, st.y - 44, 'ADD SLICES AT STATION 2!', '#ff9f9f');
        audioManager.playSfx('wrong');
        return;
      }
      this.held = { type: 'plated-cake', denom: this.plateDenom, slices: this.plateSlices, fractionLabel: `${this.plateSlices}/${this.plateDenom}`, toppings: 0 };
      this.refreshHeldVisual();
      audioManager.playSfx('pearl');
      this.popText(st.x, st.y - 44, (this.order.extraToppings || 0) > 0 ? 'NOW ADD BERRIES!' : 'RUSH TO SERVE BELL!', '#6ee2b8');
      return;
    }

    if (st.kind === 'display-tray') {
      this.held = { type: 'display-tray', trayIndex: st.trayIndex, label: st.trayLabel };
      this.refreshHeldVisual();
      audioManager.playSfx('pearl');
      this.popText(st.x, st.y - 44, `GOT TRAY (${st.trayLabel})!`, '#6ee2b8');
      return;
    }

    if (st.id === 'serve') {
      const res = evaluateOrder(this.order, this.held);
      if (res.correct) {
        this.served += 1;
        this.streak += 1;
        const coinReward = 10 + Math.min(10, (this.streak - 1) * 3);
        this.dayCoinsEarned += coinReward;
        const totalCoins = this.progress.addCoins(coinReward);
        audioManager.playCoin();
        this.held = null;
        this.refreshHeldVisual();
        this.spawnSparkles(510, 134, 14);
        this.flyCoinsToHud(510, 134, 4);
        this.popText(640, 168, `${res.message} (+${coinReward} COINS!)`, '#6ee2b8');
        if (this.frontCustomer) {
          this.tweens.add({ targets: this.frontCustomer, y: 108, duration: 170, yoyo: true, repeat: 1 });
        }
        this.orderIndex += 1;
        bakeryUI.updateHud({ served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: totalCoins });
        this.time.delayedCall(620, () => this.loadCurrentOrder());
      } else {
        audioManager.playSfx('wrong');
        this.mistakes += 1;
        this.streak = 0;
        this.hearts = Math.max(0, this.hearts - 1);
        this.popText(640, 172, res.message, '#ff7b89');
        this.cameras.main.shake(140, 0.004);
        bakeryUI.updateHud({ served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: this.progress.data.coins });
        if (this.hearts <= 0) this.time.delayedCall(650, () => this.finishDay());
      }
    }
  }

  finishDay() {
    if (this.finished) return;
    this.finished = true;
    audioManager.playVictory();
    const stars = calculateBakeryStars({ served: this.served, total: this.level.orders.length, mistakes: this.mistakes, heartsLeft: this.hearts });
    if (this.served >= this.level.orders.length && this.hearts > 0) {
      this.progress.recordCompletion(this.levelId, { stars, totalLevels: LEVELS.length });
    }
    bakeryUI.clear();
    this.scene.start('CompletionScene', {
      levelId: this.levelId, stars, served: this.served, totalOrders: this.level.orders.length, coinsEarned: this.dayCoinsEarned,
    });
  }

  update(time, delta) {
    if (this.finished) return;
    const dt = delta / 1000;
    if (this.pxClouds) this.pxClouds.tilePositionX += dt * 12;

    const speed = this.progress.hasUpgrade('speedBoots') ? 420 : 320;
    let vx = 0; let vy = 0;
    if (this.cursors.left.isDown || this.keys.a.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) vx += 1;
    if (this.cursors.up.isDown || this.keys.w.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.keys.s.isDown) vy += 1;

    if (vx !== 0 || vy !== 0) {
      this.moveTarget = null;
      this.targetRing.setVisible(false);
      this.baker.body.setVelocity(vx * speed, vy * speed);
      this.baker.body.velocity.normalize().scale(speed);
    } else if (this.moveTarget) {
      const dist = Phaser.Math.Distance.Between(this.baker.x, this.baker.y, this.moveTarget.x, this.moveTarget.y);
      const stDist = this.moveTarget.station ? Phaser.Math.Distance.Between(this.baker.x, this.baker.y, this.moveTarget.station.x, this.moveTarget.station.y) : 9999;
      if (dist < 18 || stDist < 118) {
        this.baker.body.setVelocity(0, 0);
        const st = this.moveTarget.station;
        this.moveTarget = null;
        this.targetRing.setVisible(false);
        if (st) this.interactStation(st);
      } else {
        const ang = Phaser.Math.Angle.Between(this.baker.x, this.baker.y, this.moveTarget.x, this.moveTarget.y);
        this.baker.body.setVelocity(Math.cos(ang) * speed, Math.sin(ang) * speed);
      }
    } else {
      this.baker.body.setVelocity(0, 0);
    }

    const bvx = this.baker.body.velocity.x;
    const bvy = this.baker.body.velocity.y;
    const moving = Math.abs(bvx) > 5 || Math.abs(bvy) > 5;
    if (moving) {
      if (Math.abs(bvx) >= Math.abs(bvy)) { this.baker.setFlipX(bvx > 0); this.baker.anims.play('baker_left', true); }
      else if (bvy < 0) { this.baker.setFlipX(false); this.baker.anims.play('baker_up', true); }
      else { this.baker.setFlipX(false); this.baker.anims.play('baker_down', true); }
    } else {
      this.baker.anims.stop();
    }

    const bob = moving ? Math.sin(time * 0.02) * 3 : 0;
    this.chefHat.setPosition(this.baker.x, this.baker.y - 38 + bob);
    this.heldContainer.setPosition(this.baker.x, this.baker.y - 68 + bob);

    let best = null; let bestDist = 135;
    for (const st of this.stations) {
      const d = Phaser.Math.Distance.Between(this.baker.x, this.baker.y, st.x, st.y);
      if (d < bestDist) { bestDist = d; best = st; }
    }
    this.nearestStation = best;
    if (best) {
      this.focusRing.setPosition(best.x, best.y).setVisible(true);
      this.focusPrompt.setText(`[SPACE] ${best.label}`);
      this.focusPromptWrap.setPosition(best.x, best.y - 84).setVisible(true);
    } else {
      this.focusRing.setVisible(false);
      this.focusPromptWrap.setVisible(false);
    }

    if (this.ovenState === 'baking' && this.ovenStation) {
      this.ovenTimer -= dt;
      const pct = Math.min(100, Math.round(((this.ovenDuration - this.ovenTimer) / this.ovenDuration) * 100));
      this.ovenStation.badgeNode.setText(`BAKE ${pct}%`);
      if (Math.random() < 0.18) {
        const puff = this.add.circle(this.ovenStation.x + Phaser.Math.Between(-14, 14), this.ovenStation.y - 16, 6, 0xfff8ec, 0.8).setDepth(40);
        this.tweens.add({ targets: puff, y: puff.y - 45, alpha: 0, scale: 1.8, duration: 550, onComplete: () => puff.destroy() });
      }
      if (this.ovenTimer <= 0) {
        this.ovenState = 'done';
        this.ovenStation.badgeNode.setText(`DING! (${this.ovenBatchCount})`);
        audioManager.playOvenDing();
        this.spawnSparkles(this.ovenStation.x, this.ovenStation.y, 10);
        this.popText(this.ovenStation.x, this.ovenStation.y - 52, `DING! GRAB (${this.ovenBatchCount})!`, '#6ee2b8');
      }
    }

    // Customer patience & impatient bounce animation
    this.orderTimeLeft -= dt;
    const pct = Math.max(0, this.orderTimeLeft / this.orderTimeMax);
    this.patienceFill.width = Math.max(2, Math.round(88 * pct));
    this.patienceFill.setFillStyle(pct < 0.25 ? 0xd9485f : pct < 0.55 ? 0xffc83d : 0x4cc9a6);
    if (this.frontCustomer) {
      const rate = pct < 0.35 ? 0.022 : 0.006;
      const amp = pct < 0.35 ? 5 : 2;
      this.frontCustomer.y = 134 + Math.sin(time * rate) * amp;
    }

    if (this.orderTimeLeft <= 0) {
      this.hearts = Math.max(0, this.hearts - 1);
      this.streak = 0;
      this.orderTimeLeft = this.orderTimeMax;
      audioManager.playSfx('wrong');
      this.popText(510, 100, 'ORDER TIMED OUT!', '#ff7b89');
      bakeryUI.updateHud({ served: this.served, total: this.level.orders.length, hearts: this.hearts, streak: this.streak, coins: this.progress.data.coins });
      if (this.hearts <= 0) this.finishDay();
    }
  }
}
