import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { LEVELS } from '../data/levels.js';
import { calculateToyStars, evaluateToyTask } from '../data/toyMath.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { toyUI } from '../ui/ToyUI.js';
import { drawWorkshopBackdrop, TOY_FONT } from './MainMenuScene.js';

const ROLLING_3D = new Set(['sphere', 'cylinder', 'cone']);
const CHUTE_ACCENTS = [0xf59e0b, 0x38bdf8, 0x22c55e, 0xf43f5e];

/**
 * Mechanical Toy Factory Puzzle Scene!
 * ZERO giant grey top banners or multiple-choice cards!
 * Features an authentic compact Prussian-Blue Technical Blueprint Clip, overhead hydraulic crane,
 * animated conveyor belts, and physical flared-mouth Steel Pneumatic Hopper Chutes!
 */
export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.levelId = data?.levelId || 1;
    this.level = LEVELS.find((l) => l.id === this.levelId) || LEVELS[0];
    this.progress = new ProgressManager();

    this.idx = 0;
    this.mistakes = 0;
    this.jams = 0;
    this.maxJams = 3;
    this.streak = 0;
    this.boltsEarned = 0;

    this.hasFastGantry = this.progress.hasUpgrade('fastGantry');
    this.hasSlowBelt = this.progress.hasUpgrade('slowBelt');
    this.hasSteamBonus = this.progress.hasUpgrade('steamBonus');

    this.taskTimeMax = (this.level.timePerTask || 24) + (this.hasSlowBelt ? 8 : 0);
    this.taskTimeLeft = this.taskTimeMax;
    this.finished = false;

    this.clawX = GAME_WIDTH / 2;
    this.clawBusy = false;
    this.clawTargetX = null;
    this.autoDropOnArrive = false;
    this.toyRot = 0;

    this.taskNodes = [];
    this.beltTreads = [];
    this.targets = [];
  }

  create() {
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_play');
    drawWorkshopBackdrop(this, { hasSteamUpgrade: this.hasSteamBonus });

    // Overhead Playable Mechanical Claw Assembly gliding on the y=86..110 hazard gantry!
    this.trolley = this.add.rectangle(this.clawX, 98, 72, 28, this.hasFastGantry ? 0x22c55e : 0xf59e0b)
      .setStrokeStyle(3, 0x1c1917).setDepth(32);
    this.cable = this.add.rectangle(this.clawX, 148, 8, 84, 0xa8a29e).setDepth(30);
    this.claw = this.add.image(this.clawX, 192, 'crane_claw').setScale(1.15).setDepth(34);
    this.clawToy = this.add.image(this.clawX, 242, 'shape_circle').setScale(0.95).setVisible(false).setDepth(33);

    // Subtle amber laser alignment beam under the crane
    this.laserLine = this.add.rectangle(this.clawX, 415, 3, 355, 0xf59e0b, 0.25).setDepth(12);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      r: Phaser.Input.Keyboard.KeyCodes.R,
    });
    this.input.keyboard.on('keydown-SPACE', () => this.triggerClawDrop());
    this.input.keyboard.on('keydown-DOWN', () => this.triggerClawDrop());
    this.input.keyboard.on('keydown-R', () => this.rotateClawToy());

    this.input.on('pointerdown', (p) => {
      if (this.finished || this.clawBusy || p.y < 110 || p.y > GAME_HEIGHT - 54) return;
      audioManager.unlock();
      for (const tg of this.targets) {
        if (Math.abs(p.x - tg.x) < tg.w / 2 + 16 && Math.abs(p.y - tg.y) < tg.h / 2 + 34) {
          this.clawTargetX = tg.x;
          this.autoDropOnArrive = true;
          return;
        }
      }
      this.clawTargetX = Phaser.Math.Clamp(p.x, 150, GAME_WIDTH - 150);
      this.autoDropOnArrive = false;
    });

    toyUI.renderHud({
      level: this.level,
      done: 0,
      total: this.level.tasks.length,
      jams: 0,
      maxJams: this.maxJams,
      streak: 0,
      bolts: this.progress.data.bolts,
      onBack: () => { toyUI.clear(); this.scene.start('MainMenuScene'); },
      onSettings: () => toyUI.openSettings(),
      onDrop: () => this.triggerClawDrop(),
      onRotate: () => this.rotateClawToy(),
    });

    this.loadTask();
    this.events.once('shutdown', () => toyUI.clear());
  }

  clearTaskWorld() {
    this.taskNodes.forEach((n) => n.destroy());
    this.taskNodes = [];
    this.beltTreads = [];
    this.targets = [];
    this.clawToy.setVisible(false).setAngle(0);
    this.clawBusy = false;
    this.clawTargetX = null;
    this.autoDropOnArrive = false;
  }

  popMsg(x, y, msg, color = '#fde68a') {
    const t = this.add.text(x, y, msg, {
      fontFamily: TOY_FONT, fontSize: '22px', fontStyle: 'bold', color, stroke: '#1c1917', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(80);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 960, onComplete: () => t.destroy() });
  }

  /** Draws an authentic compact Prussian-Blue Technical Engineering Blueprint Clip pinned to the factory wall! */
  drawBlueprintClip(x, y, w, h, code, lines) {
    const g = this.add.graphics().setDepth(22);
    // Drop shadow & Prussian blueprint paper
    g.fillStyle(0x0c0a09, 0.5); g.fillRoundedRect(x - w / 2 + 4, y - h / 2 + 5, w, h, 8);
    g.fillStyle(0x0c2d48, 0.96); g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    // Subtle cyan drafting gridlines inside blueprint
    g.lineStyle(1, 0x38bdf8, 0.16);
    for (let gx = x - w / 2 + 16; gx < x + w / 2; gx += 16) g.lineBetween(gx, y - h / 2 + 22, gx, y + h / 2 - 4);
    for (let gy = y - h / 2 + 24; gy < y + h / 2; gy += 16) g.lineBetween(x - w / 2 + 4, gy, x + w / 2 - 4, gy);
    // Double white technical border & brass top clip
    g.lineStyle(2, 0x7dd3fc, 0.85); g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    g.fillStyle(0xd97706, 1); g.fillRoundedRect(x - 28, y - h / 2 - 7, 56, 14, 4);

    const hdr = this.add.text(x, y - h / 2 + 15, code, {
      fontFamily: TOY_FONT, fontSize: '11px', fontStyle: 'bold', color: '#7dd3fc', letterSpacing: 1,
    }).setOrigin(0.5).setDepth(23);
    const body = this.add.text(x, y + 8, lines, {
      fontFamily: TOY_FONT, fontSize: '15px', fontStyle: 'bold', color: '#f0f9ff',
      align: 'center', lineSpacing: 3, wordWrap: { width: w - 22 },
    }).setOrigin(0.5).setDepth(23);
    this.taskNodes.push(g, hdr, body);
  }

  /**
   * Draws a physical flared-mouth Steel Pneumatic Hopper Chute built right into the factory floor!
   * Replaces generic grey rectangular cards with real machinery!
   */
  addHopperChute({ x, y, w = 228, h = 114, accent = 0xf59e0b, label, sub, iconKey, silhouette = false, payload }) {
    const c = this.add.container(x, y).setDepth(18);
    const g = this.add.graphics();

    // Flared wide steel intake funnel lip at top
    g.fillStyle(0x52525b, 1);
    g.beginPath();
    g.moveTo(-w / 2 - 10, -h / 2 - 12);
    g.lineTo(w / 2 + 10, -h / 2 - 12);
    g.lineTo(w / 2 - 4, -h / 2 + 10);
    g.lineTo(-w / 2 + 4, -h / 2 + 10);
    g.closePath();
    g.fillPath();
    g.lineStyle(2.5, 0x18181b, 1); g.strokePath();

    // Dark hollow intake opening inside funnel mouth
    g.fillStyle(0x09090b, 0.95);
    g.fillRoundedRect(-w / 2 + 10, -h / 2 - 7, w - 20, 12, 5);

    // Main riveted charcoal steel hopper body
    g.fillStyle(0x27272a, 1);
    g.fillRoundedRect(-w / 2, -h / 2 + 8, w, h - 8, 10);
    g.lineStyle(3, accent, 0.9);
    g.strokeRoundedRect(-w / 2, -h / 2 + 8, w, h - 8, 10);

    // Colored industrial accent bar + brass corner rivets
    g.fillStyle(accent, 1);
    g.fillRect(-w / 2 + 10, -h / 2 + 14, w - 20, 5);
    [[-w / 2 + 12, h / 2 - 12], [w / 2 - 12, h / 2 - 12]].forEach(([rx, ry]) => {
      g.fillStyle(0xa8a29e, 1); g.fillCircle(rx, ry, 3.5);
    });

    // Glow halo graphic (toggled when crane aligns over this hopper!)
    const glow = this.add.rectangle(0, 4, w + 8, h + 6, accent, 0.14).setVisible(false);

    c.add([glow, g]);

    if (iconKey) {
      const ic = this.add.image(-w / 2 + 54, 12, iconKey).setScale(silhouette ? 0.5 : 0.64);
      if (silhouette) ic.setTint(0x94a3b8).setAlpha(0.75);
      const lbl = this.add.text(26, sub ? 4 : 12, label, {
        fontFamily: TOY_FONT, fontSize: '20px', fontStyle: 'bold', color: '#fef3c7',
      }).setOrigin(0.5);
      c.add([ic, lbl]);
      if (sub) {
        c.add(this.add.text(26, 28, sub, { fontFamily: TOY_FONT, fontSize: '11px', fontStyle: 'bold', color: '#a8a29e' }).setOrigin(0.5));
      }
    } else {
      const lbl = this.add.text(0, sub ? 4 : 12, label, {
        fontFamily: TOY_FONT, fontSize: label.length <= 3 ? '36px' : '23px', fontStyle: 'bold', color: '#fef3c7',
      }).setOrigin(0.5);
      c.add(lbl);
      if (sub) {
        c.add(this.add.text(0, 32, sub, { fontFamily: TOY_FONT, fontSize: '11px', fontStyle: 'bold', color: '#fde68a' }).setOrigin(0.5));
      }
    }

    this.taskNodes.push(c);
    const tg = { x, y, w, h, container: c, glow, payload };
    this.targets.push(tg);
    return tg;
  }

  spawn3DPhysicsDemo(x, y, shape) {
    const demo = this.add.image(x, y - 54, `shape_${shape}`).setScale(0.76).setDepth(70);
    const rolls = ROLLING_3D.has(shape);
    if (rolls) {
      this.popMsg(x, y - 118, `${shape.toUpperCase()} ROLLS!`, '#fde047');
      this.tweens.add({
        targets: demo, x: x + 135, angle: 380, y: y - 40, alpha: 0, duration: 850, ease: 'Cubic.easeOut',
        onComplete: () => demo.destroy(),
      });
    } else {
      this.popMsg(x, y - 118, `${shape.toUpperCase()} STACKS FLAT!`, '#86efac');
      this.tweens.add({
        targets: demo, y: y - 22, scaleX: 0.88, scaleY: 0.64, duration: 210, ease: 'Bounce.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: demo, scaleX: 0.76, scaleY: 0.76, alpha: 0, delay: 280, duration: 360, onComplete: () => demo.destroy() });
        },
      });
    }
  }

  rotateClawToy() {
    if (!this.task || this.task.kind !== 'sort-2d' || this.clawBusy) return;
    this.toyRot = (this.toyRot + 45) % 360;
    this.clawToy.setAngle(this.toyRot);
    audioManager.playSfx('switch');
  }

  drawConveyorTrack(x, y, w, h) {
    const g = this.add.graphics().setDepth(13);
    g.fillStyle(0x27272a, 0.96);
    g.fillRoundedRect(x, y, w, h, 14);
    g.lineStyle(3.5, 0xd97706, 1);
    g.strokeRoundedRect(x, y, w, h, 14);
    [x + 16, x + w - 16].forEach((rx) => {
      g.fillStyle(0xb45309, 1); g.fillCircle(rx, y + h / 2, 12);
      g.fillStyle(0xfef3c7, 0.8); g.fillCircle(rx, y + h / 2, 4);
    });
    this.taskNodes.push(g);

    for (let tx = x + 42; tx < x + w - 34; tx += 46) {
      const tr = this.add.rectangle(tx, y + h / 2, 6, h - 16, 0x52525b, 0.7).setDepth(14);
      this.taskNodes.push(tr);
      this.beltTreads.push({ rect: tr, minX: x + 36, maxX: x + w - 36, speed: 55 });
    }
  }

  loadTask() {
    const task = this.level.tasks[this.idx];
    if (!task || this.jams >= this.maxJams) {
      this.finishShift();
      return;
    }

    this.clearTaskWorld();
    this.task = task;
    this.taskTimeLeft = this.taskTimeMax;
    toyUI.setRotateVisible(task.kind === 'sort-2d');

    // 1. SORT 2D / 3D: Toy hangs live in the Crane — drop into one of 4 Flared Steel Hopper Chutes!
    if (task.kind === 'sort-2d' || task.kind === 'sort-3d') {
      this.toyRot = task.rotate || 0;
      this.clawToy.setTexture(`shape_${task.shape}`).setScale(1.0).setAngle(this.toyRot).setVisible(true);

      // Compact Prussian-blue Technical Blueprint Clip pinned on upper-left factory wall (NOT a huge 860px banner!)
      this.drawBlueprintClip(
        250, 224, 276, 92,
        task.kind === 'sort-2d' ? 'BLUEPRINT // 2D SORT' : 'BLUEPRINT // 3D SOLIDS',
        task.kind === 'sort-2d'
          ? `Tilted ${task.rotate || 0}° — Press [R] to rotate\nDrop into matching cutout!`
          : 'Inspect 3D solid in crane\nWatch it ROLL or STACK!'
      );

      this.drawConveyorTrack(84, 588, GAME_WIDTH - 168, 26);

      task.choices.forEach((ch, i) => {
        const cx = 215 + i * 283;
        this.addHopperChute({
          x: cx,
          y: 526,
          accent: CHUTE_ACCENTS[i % 4],
          iconKey: task.kind === 'sort-2d' ? `shape_${ch}` : undefined,
          silhouette: task.kind === 'sort-2d',
          label: ch.toUpperCase(),
          sub: task.kind === 'sort-3d' ? (ROLLING_3D.has(ch) ? 'CURVED • ROLLS' : 'FLAT • STACKS') : `CHUTE ${['A', 'B', 'C', 'D'][i]}`,
          payload: { shape: ch },
        });
      });
      return;
    }

    // 2. SHAPE CLUE SPEC RIDDLE: Illustrated Blueprint Spec Sheet + 4 Physical Spare-Part Hoppers!
    if (task.kind === 'shape-clue') {
      this.drawBlueprintClip(
        GAME_WIDTH / 2, 316, 480, 134,
        'ENGINEERING SPEC SHEET',
        task.specs.map((s) => `▸ ${s}`).join('\n')
      );
      this.drawConveyorTrack(84, 588, GAME_WIDTH - 168, 26);

      task.choices.forEach((ch, i) => {
        this.addHopperChute({
          x: 215 + i * 283,
          y: 526,
          accent: CHUTE_ACCENTS[i % 4],
          iconKey: `shape_${ch}`,
          label: ch.toUpperCase(),
          sub: 'GRAB PART',
          payload: { shape: ch },
        });
      });
      return;
    }

    // 3. PATTERN CONVEYOR BELT: Live animated 6-slot conveyor with ? gap + 4 Spare Part Hoppers!
    if (task.kind === 'pattern') {
      this.drawBlueprintClip(228, 174, 240, 62, 'BELT REPAIR', 'Drop missing pattern part!');
      this.drawConveyorTrack(126, 272, 1028, 124);

      task.sequence.forEach((item, i) => {
        const sx = 230 + i * 164;
        const sy = 334;
        const slot = this.add.rectangle(sx, sy, 118, 94, item === '?' ? 0x451a03 : 0x1c1917)
          .setStrokeStyle(3, item === '?' ? 0xfacc15 : 0xd97706).setDepth(15);
        this.taskNodes.push(slot);
        if (item === '?') {
          const q = this.add.text(sx, sy, '?', { fontFamily: TOY_FONT, fontSize: '46px', fontStyle: 'bold', color: '#facc15' }).setOrigin(0.5).setDepth(16);
          this.tweens.add({ targets: q, scale: 1.18, duration: 500, yoyo: true, repeat: -1 });
          this.taskNodes.push(q);
        } else {
          this.taskNodes.push(this.add.image(sx, sy, `shape_${item}`).setScale(0.82).setDepth(16));
        }
      });

      task.choices.forEach((ch, i) => {
        this.addHopperChute({
          x: 215 + i * 283,
          y: 530,
          accent: CHUTE_ACCENTS[i % 4],
          iconKey: `shape_${ch}`,
          label: ch.toUpperCase(),
          sub: 'LOCK PART',
          payload: { item: ch },
        });
      });
      return;
    }

    // 4. COMPARE 3 CRATES: 3 Wooden Industrial Shipping Crates filled with shapes!
    if (task.kind === 'compare-bins') {
      this.drawBlueprintClip(244, 174, 286, 62, 'BATCH INSPECTION', `Pick crate with the ${task.mode.toUpperCase()}!`);

      task.bins.forEach((bin, i) => {
        const cx = 260 + i * 380;
        const cy = 468;
        const c = this.add.container(cx, cy).setDepth(18);
        const g = this.add.graphics();
        // Wooden industrial shipping crate
        g.fillStyle(0x451a03, 0.95); g.fillRoundedRect(-154, -98, 308, 196, 12);
        g.lineStyle(4, CHUTE_ACCENTS[i % 4], 0.95); g.strokeRoundedRect(-154, -98, 308, 196, 12);
        g.fillStyle(0x27272a, 1); g.fillRoundedRect(-142, -52, 284, 138, 8);
        const glow = this.add.rectangle(0, 0, 318, 206, CHUTE_ACCENTS[i % 4], 0.16).setVisible(false);
        const hdr = this.add.text(0, -76, bin.label.toUpperCase(), {
          fontFamily: TOY_FONT, fontSize: '16px', fontStyle: 'bold', color: '#fde68a',
        }).setOrigin(0.5);
        c.add([glow, g, hdr]);

        const cols = 5;
        for (let k = 0; k < bin.count; k++) {
          const r = Math.floor(k / cols);
          const col = k % cols;
          c.add(this.add.image(-96 + col * 48, -22 + r * 44, `shape_${bin.shape}`).setScale(0.42));
        }
        this.taskNodes.push(c);
        this.targets.push({ x: cx, y: cy, w: 308, h: 196, container: c, glow, payload: { index: i } });
      });
      return;
    }

    // 5. COMPARE DIFFERENCE / SUM: Industrial Digital Scale + 4 Numeric Hopper Chutes!
    if (task.kind === 'compare-diff') {
      this.drawBlueprintClip(244, 174, 286, 62, 'SHIPPING MANIFEST', task.prompt);

      const startX = GAME_WIDTH / 2 - ((task.bins.length - 1) * 230) / 2;
      task.bins.forEach((bin, i) => {
        const bx = startX + i * 230;
        const by = 330;
        const g = this.add.graphics().setDepth(15);
        g.fillStyle(0x27272a, 0.95); g.fillRoundedRect(bx - 88, by - 54, 176, 108, 12);
        g.lineStyle(3, 0xd97706, 0.9); g.strokeRoundedRect(bx - 88, by - 54, 176, 108, 12);
        const lbl = this.add.text(bx, by - 34, bin.label, { fontFamily: TOY_FONT, fontSize: '13px', fontStyle: 'bold', color: '#fde68a' }).setOrigin(0.5).setDepth(16);
        const ic = this.add.image(bx - 38, by + 12, `shape_${bin.shape}`).setScale(0.58).setDepth(16);
        const num = this.add.text(bx + 28, by + 12, `${bin.count}`, { fontFamily: TOY_FONT, fontSize: '38px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setDepth(16);
        this.taskNodes.push(g, lbl, ic, num);
        if (i < task.bins.length - 1) {
          this.taskNodes.push(this.add.text(bx + 115, by + 10, task.op === 'sum' ? '+' : 'VS', {
            fontFamily: TOY_FONT, fontSize: '26px', fontStyle: 'bold', color: '#facc15',
          }).setOrigin(0.5).setDepth(16));
        }
      });

      task.choices.forEach((val, i) => {
        this.addHopperChute({
          x: 215 + i * 283,
          y: 530,
          accent: CHUTE_ACCENTS[i % 4],
          label: `${val}`,
          sub: 'LOCK TOTAL',
          payload: { value: val },
        });
      });
    }
  }

  triggerClawDrop() {
    if (this.finished || this.clawBusy || !this.targets.length) return;
    let chosen = this.targets[0];
    let bestDx = 9999;
    for (const tg of this.targets) {
      const dx = Math.abs(this.clawX - tg.x);
      if (dx < bestDx) { bestDx = dx; chosen = tg; }
    }
    this.clawBusy = true;
    this.clawTargetX = null;
    this.autoDropOnArrive = false;
    this.clawX = chosen.x;
    this.syncClawPos(192);

    audioManager.playSfx('switch');
    const dropY = chosen.y - 68;
    this.tweens.addCounter({
      from: 192,
      to: dropY,
      duration: this.hasFastGantry ? 185 : 240,
      ease: 'Cubic.easeIn',
      onUpdate: (tw) => this.syncClawPos(tw.getValue()),
      onComplete: () => {
        audioManager.playClank();
        const res = evaluateToyTask(this.task, chosen.payload);
        if (res.correct) {
          audioManager.playBolt();
          this.streak += 1;
          this.idx += 1;

          const bonus = this.hasSteamBonus && this.streak >= 2 ? 5 : 0;
          const earned = 10 + bonus;
          this.boltsEarned += earned;
          const totalBolts = this.progress.addBolts(earned);

          if (this.task.kind === 'sort-3d') {
            this.spawn3DPhysicsDemo(chosen.x, chosen.y, this.task.shape);
          }
          this.popMsg(chosen.x, chosen.y - 84, `${res.message} (+${earned} B)`, '#86efac');
          toyUI.updateTelemetry({
            done: this.idx, total: this.level.tasks.length,
            jams: this.jams, maxJams: this.maxJams,
            streak: this.streak, bolts: totalBolts,
          });
        } else {
          audioManager.playSfx('wrong');
          this.mistakes += 1;
          this.jams += 1;
          this.streak = 0;
          this.cameras.main.shake(160, 0.005);
          this.popMsg(chosen.x, chosen.y - 84, res.message, '#fca5a5');
          toyUI.updateTelemetry({
            done: this.idx, total: this.level.tasks.length,
            jams: this.jams, maxJams: this.maxJams,
            streak: this.streak, bolts: this.progress.data.bolts,
          });
        }

        this.tweens.addCounter({
          from: dropY,
          to: 192,
          duration: this.hasFastGantry ? 200 : 260,
          ease: 'Cubic.easeOut',
          onUpdate: (tw) => this.syncClawPos(tw.getValue()),
          onComplete: () => {
            this.clawBusy = false;
            if (res.correct || this.jams >= this.maxJams) {
              this.time.delayedCall(280, () => this.loadTask());
            }
          },
        });
      },
    });
  }

  syncClawPos(y) {
    this.trolley.x = this.clawX;
    this.claw.setPosition(this.clawX, y);
    const cableLen = Math.max(24, y - 104);
    this.cable.setPosition(this.clawX, 104 + cableLen / 2);
    this.cable.displayHeight = cableLen;
    this.clawToy.setPosition(this.clawX, y + 50);
    this.laserLine.x = this.clawX;
    toyUI.updateCranePos((this.clawX - 150) / (GAME_WIDTH - 300));
  }

  finishShift() {
    if (this.finished) return;
    this.finished = true;
    audioManager.playVictory();
    const stars = this.jams >= this.maxJams ? 0 : calculateToyStars({ done: this.idx, total: this.level.tasks.length, mistakes: this.mistakes });
    if (stars > 0) this.progress.recordCompletion(this.levelId, { stars, totalLevels: LEVELS.length });
    toyUI.clear();
    this.scene.start('CompletionScene', {
      levelId: this.levelId, stars, done: this.idx, total: this.level.tasks.length, boltsEarned: this.boltsEarned,
    });
  }

  update(_t, delta) {
    if (this.finished) return;
    const dt = delta / 1000;
    if (this.bpGears) this.bpGears.forEach((g) => { g.g.rotation += g.speed * dt; });

    if (this.beltTreads.length) {
      this.beltTreads.forEach((bt) => {
        bt.rect.x += bt.speed * dt;
        if (bt.rect.x > bt.maxX) bt.rect.x = bt.minX;
      });
    }

    if (!this.clawBusy) {
      const speed = this.hasFastGantry ? 700 : 520;
      let dir = 0;
      if (this.cursors.left.isDown || this.keys.a.isDown) dir -= 1;
      if (this.cursors.right.isDown || this.keys.d.isDown) dir += 1;

      if (dir !== 0) {
        this.clawTargetX = null;
        this.autoDropOnArrive = false;
        this.clawX = Phaser.Math.Clamp(this.clawX + dir * speed * dt, 150, GAME_WIDTH - 150);
        this.syncClawPos(192);
      } else if (this.clawTargetX !== null) {
        const diff = this.clawTargetX - this.clawX;
        if (Math.abs(diff) <= 14) {
          this.clawX = this.clawTargetX;
          this.syncClawPos(192);
          const shouldDrop = this.autoDropOnArrive;
          this.clawTargetX = null;
          this.autoDropOnArrive = false;
          if (shouldDrop) this.triggerClawDrop();
        } else {
          this.clawX += Math.sign(diff) * speed * 1.35 * dt;
          this.syncClawPos(192);
        }
      }

      for (const tg of this.targets) {
        tg.glow.setVisible(Math.abs(this.clawX - tg.x) < tg.w / 2);
      }
    }

    this.taskTimeLeft -= dt;
    toyUI.updateTimer(this.taskTimeLeft, this.taskTimeMax);
    if (this.taskTimeLeft <= 0 && !this.clawBusy) {
      this.taskTimeLeft = this.taskTimeMax;
      this.mistakes += 1;
      this.jams += 1;
      this.streak = 0;
      audioManager.playSfx('wrong');
      this.popMsg(GAME_WIDTH / 2, 260, 'BELT JAM! (-1 LED)', '#fca5a5');
      toyUI.updateTelemetry({
        done: this.idx, total: this.level.tasks.length,
        jams: this.jams, maxJams: this.maxJams,
        streak: 0, bolts: this.progress.data.bolts,
      });
      if (this.jams >= this.maxJams) this.finishShift();
    }
  }
}
