import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_CONFIG } from '../config/gameConfig.js';
import { levelManager } from '../systems/LevelManager.js';
import { MathematicsManager } from '../systems/MathematicsManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { Player } from '../entities/Player.js';
import { SeaCreature } from '../entities/SeaCreature.js';
import { Collectible } from '../entities/Collectible.js';
import {
  CheckpointBuoy,
  CoralGate,
  ExitPortal,
  MechanismPedestal,
} from '../entities/InteractiveObject.js';
import { uiOverlay } from '../ui/UiOverlay.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.levelId = data?.levelId || 1;
    this.level = levelManager.getLevel(this.levelId);
    this.region = levelManager.getRegion(this.level.regionId);
    this.mathManager = new MathematicsManager();
    this.progress = new ProgressManager();

    this.pearlCount = 0;
    this.rescuedCount = 0;
    this.modalOpen = false;
    this.levelFinished = false;
    this.gatesById = new Map();
    this.mechanisms = [];
    this.creatures = [];
    this.checkpoints = [];
    this.hazards = [];
    this.collectibles = [];
  }

  create() {
    audioManager.attachScene(this);
    audioManager.playBgm(this.region.bgm);
    uiOverlay.closeModal();

    const W = this.level.worldWidth;
    const H = this.level.worldHeight;

    this.physics.world.setBounds(0, 64, W, H - 128);

    this.buildEnvironment(W, H);

    // Static collision group (seabed, coral shelves, gates)
    this.walls = this.physics.add.staticGroup();
    this.buildTerrainAndPlatforms(W, H);

    // Gates
    (this.level.gates || []).forEach((gDef) => {
      const gate = new CoralGate(this, gDef, this.walls);
      this.gatesById.set(gate.id, gate);
    });

    // Checkpoints
    (this.level.checkpoints || []).forEach((cp) => {
      this.checkpoints.push(new CheckpointBuoy(this, cp.x, cp.y));
    });

    // Interactive Math Mechanisms (spawn in-world swim-to-pop bubbles for count/compare!)
    this.inWorldOrbs = [];
    (this.level.mechanisms || []).forEach((mDef) => {
      const ped = new MechanismPedestal(this, mDef);
      this.mechanisms.push(ped);
      if (mDef.kind === 'count-choice' || mDef.kind === 'compare') {
        this.spawnInWorldAnswerOrbs(ped);
      }
    });

    // Trapped Sea Creatures
    (this.level.creatures || []).forEach((cDef) => {
      this.creatures.push(new SeaCreature(this, cDef));
    });

    // Exit Portal
    this.exitPortal = new ExitPortal(this, this.level.exit.x, this.level.exit.y);

    // Collectibles (pearls)
    this.pearlGroup = this.physics.add.group({ allowGravity: false });
    this.totalPearlValue = 0;
    (this.level.pearls || []).forEach((pDef) => {
      const item = new Collectible(this, pDef);
      this.collectibles.push(item);
      this.pearlGroup.add(item.sprite);
      this.totalPearlValue += item.bonus ? 2 : 1;
    });

    // Moving 16-bit Pixel Hazards (Ansimuz animated anglerfish & underwater mines!)
    if (!this.anims.exists('px_bigfish_swim')) {
      this.anims.create({
        key: 'px_bigfish_swim',
        frames: this.anims.generateFrameNumbers('px_fish_big', { start: 0, end: 3 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    this.hazardGroup = this.physics.add.group({ allowGravity: false });
    (this.level.hazards || []).forEach((hDef) => {
      let sp;
      if (hDef.type === 'puffer') {
        sp = this.physics.add.sprite(hDef.x, hDef.y, 'px_fish_big', 0).setScale(1.65).setDepth(16);
        sp.play('px_bigfish_swim');
        sp.body.setCircle(18, 8, 8);
      } else {
        sp = this.physics.add.image(hDef.x, hDef.y, 'px_mine').setScale(1.6).setDepth(16);
        sp.body.setCircle(15, 7, 7);
      }
      sp.body.setAllowGravity(false);
      this.hazardGroup.add(sp);
      this.hazards.push({ sprite: sp, def: hDef, phase: Math.random() * Math.PI * 2 });
    });

    // Player
    this.player = new Player(this, this.level.spawn.x, this.level.spawn.y);
    this.physics.add.collider(this.player.sprite, this.walls);

    // Pearl collection overlap (plays ascending marimba scale!)
    this.physics.add.overlap(this.player.sprite, this.pearlGroup, (_p, pearlSp) => {
      const col = pearlSp.getData('collectible');
      if (col && col.collect(this.pearlCount)) {
        this.pearlCount += col.bonus ? 2 : 1;
        this.player.playAction('collect', 240);
        this.syncHud();
      }
    });

    // Obstacle overlap (friendly bounce)
    this.physics.add.overlap(this.player.sprite, this.hazardGroup, (_p, hSp) => {
      if (this.modalOpen || this.levelFinished) return;
      if (this.player.reactToObstacle(hSp.x, hSp.y)) {
        uiOverlay.showToast('Watch out for spiky sea friends!', 1600);
      }
    });

    // Camera follow
    this.cameras.main.setBounds(0, 0, W, H);
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);

    // Keyboard controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
    });

    this.wasd.space.on('down', () => this.tryInteract());
    this.wasd.esc.on('down', () => this.openPause());

    // HUD
    uiOverlay.renderGameHud({
      level: this.level,
      pearls: this.pearlCount,
      totalPearls: this.totalPearlValue,
      rescued: this.rescuedCount,
      totalCreatures: this.creatures.length,
      onPause: () => this.openPause(),
      onInteract: () => this.tryInteract(),
    });

    // Gentle ambient rising bubbles across the level
    this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => {
        const cam = this.cameras.main;
        const bx = Phaser.Math.Between(cam.scrollX + 40, cam.scrollX + GAME_WIDTH - 40);
        const b = this.add.image(bx, H - 70, 'bubble_a').setScale(0.22 + Math.random() * 0.25).setAlpha(0.55).setDepth(5);
        this.tweens.add({
          targets: b,
          y: 40,
          alpha: 0,
          duration: Phaser.Math.Between(3500, 5600),
          onComplete: () => b.destroy(),
        });
      },
    });

    this.events.once('shutdown', () => {
      uiOverlay.closeModal();
    });
  }

  buildEnvironment(W, H) {
    // 100% Cohesive 16-bit Ansimuz Pixel-Art Underwater Parallax!
    const regionTints = {
      'coral-gardens': { bg: 0x78e8f5, mid: 0xa2f2ec },
      'bubble-caves': { bg: 0x5cc8ff, mid: 0x78c7eb },
      'sunken-ship': { bg: 0x78d9c8, mid: 0x99d9b8 },
      'deep-reef': { bg: 0x6ba6ff, mid: 0x7c9ae8 },
    };
    const tint = regionTints[this.region.id] || regionTints['coral-gardens'];

    this.bgTile = this.add
      .tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH / 3, GAME_HEIGHT / 3, 'px_bg')
      .setScale(3)
      .setTint(tint.bg)
      .setScrollFactor(0)
      .setDepth(0);

    this.midTile = this.add
      .tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'px_mid')
      .setScale(2)
      .setTint(tint.mid)
      .setScrollFactor(0)
      .setDepth(2);

    // Animated ambient distant pixel fish schools
    if (!this.anims.exists('px_dart_swim')) {
      this.anims.create({
        key: 'px_dart_swim',
        frames: this.anims.generateFrameNumbers('px_fish_dart', { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    this.bgFish = [];
    const schoolTints = [0x9ef5ff, 0xffe066, 0xffa8a8, 0x8ce99a];
    for (let i = 0; i < 8; i++) {
      const fx = Phaser.Math.Between(80, W - 80);
      const fy = Phaser.Math.Between(120, 480);
      const dir = i % 2 === 0 ? 1 : -1;
      const f = this.add
        .sprite(fx, fy, 'px_fish_dart', 0)
        .setScale(1.3)
        .setAlpha(0.55)
        .setTint(schoolTints[i % schoolTints.length])
        .setFlipX(dir < 0)
        .setScrollFactor(0.55)
        .setDepth(3);
      f.play('px_dart_swim');
      this.bgFish.push({ sp: f, dir, speed: 32 + (i % 4) * 12, baseY: fy, phase: i * 1.1 });
    }

    // Hidden area hint label if present
    if (this.level.hiddenArea) {
      this.add
        .text(this.level.hiddenArea.x, this.level.hiddenArea.y - 34, this.level.hiddenArea.label.toUpperCase(), {
          fontFamily: 'Consolas, "Courier New", monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffe066',
          stroke: '#0d2638',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(8);
    }
  }

  buildTerrainAndPlatforms(W, H) {
    // Crisp 16-bit pixel seabed floor strip
    for (let x = 96; x <= W + 96; x += 188) {
      this.add.image(x, H - 20, 'reef_ledge').setDisplaySize(192, 54).setDepth(9);
    }
    const floorRect = this.add.rectangle(W / 2, H - 20, W, 54, 0x000000, 0);
    this.physics.add.existing(floorRect, true);
    this.walls.add(floorRect);

    // Crisp 16-bit pixel coral-rock ledges
    (this.level.platforms || []).forEach((p) => {
      const cols = p.cols || 3;
      const width = cols * 64;
      const cx = p.x + width / 2 - 32;
      const ledge = this.walls.create(cx, p.y, 'reef_ledge');
      ledge.setDisplaySize(width, 50);
      ledge.setDepth(9);
      ledge.refreshBody();
      ledge.body.setSize(width - 10, 36, true);
    });
  }

  /**
   * Spawns real in-world floating numbered bubbles that the player physically swims into!
   * Zero quiz popup needed — swim through the right glowing bubble to burst the gate open!
   */
  spawnInWorldAnswerOrbs(ped) {
    const def = ped.def;
    const baseX = def.x - 10;
    const baseY = def.y - 125;

    // Visual cue floating right above the pedestal (countable bubbles or GREATER/SMALLER sign)
    const cueGroup = [];
    if (def.kind === 'count-choice') {
      for (let i = 0; i < def.answer; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const bx = baseX - ((Math.min(def.answer, 5) - 1) * 32) / 2 + col * 32;
        const by = baseY - 120 - row * 32;
        const dot = this.add.image(bx, by, 'pearl_gold').setScale(2.3).setDepth(15);
        this.tweens.add({ targets: dot, y: by - 6, duration: 900 + i * 110, yoyo: true, repeat: -1 });
        cueGroup.push(dot);
      }
    } else if (def.kind === 'compare') {
      const sign = this.add
        .text(baseX, baseY - 115, def.mode === 'greater' ? 'Swim to GREATER!' : 'Swim to SMALLER!', {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#fff8dc',
          stroke: '#0b3954',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(16);
      cueGroup.push(sign);
    }

    const options =
      def.kind === 'count-choice'
        ? def.choices.map((val) => ({ label: String(val), payload: val }))
        : [
            { label: String(def.left), payload: 0 },
            { label: String(def.right), payload: 1 },
          ];

    const orbsForPed = [];
    options.forEach((opt, idx) => {
      const ox = baseX + (idx - (options.length - 1) / 2) * 92;
      const oy = baseY - (idx % 2 === 1 ? 26 : 0);
      const container = this.add.container(ox, oy).setDepth(17);
      const bubble = this.add.image(0, 0, 'bubble_cage').setScale(2.1);
      const txt = this.add
        .text(0, 0, opt.label, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#0b3954',
          strokeThickness: 6,
        })
        .setOrigin(0.5);
      container.add([bubble, txt]);

      this.tweens.add({
        targets: container,
        y: oy - 12,
        duration: 1300 + idx * 240,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      const entry = { ped, container, opt, cooldownUntil: 0, cueGroup, siblings: orbsForPed };
      orbsForPed.push(entry);
      this.inWorldOrbs.push(entry);
    });
  }

  syncHud(customObjective = null) {
    uiOverlay.updateGameHud({
      pearls: this.pearlCount,
      totalPearls: this.totalPearlValue,
      rescued: this.rescuedCount,
      totalCreatures: this.creatures.length,
      objective: customObjective,
    });
  }

  openPause() {
    if (this.modalOpen || this.levelFinished) return;
    this.scene.pause();
    this.scene.launch('PauseScene', { levelId: this.levelId });
  }

  tryInteract() {
    if (this.modalOpen || this.levelFinished) return;
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    // 1. Check nearby unsolved mechanisms
    for (const mech of this.mechanisms) {
      if (mech.solved) continue;
      const pos = mech.getPosition();
      if (Phaser.Math.Distance.Between(px, py, pos.x, pos.y) <= PLAYER_CONFIG.interactRadius) {
        this.openMechanismChallenge(mech);
        return;
      }
    }

    // 2. Check nearby trapped sea creatures
    for (const creature of this.creatures) {
      if (creature.rescued) continue;
      const pos = creature.getPosition();
      if (Phaser.Math.Distance.Between(px, py, pos.x, pos.y) <= PLAYER_CONFIG.interactRadius + 16) {
        if (creature.def.freeOnTouch || !creature.def.challenge) {
          this.handleCreatureRescued(creature);
        } else {
          this.openCreatureChallenge(creature);
        }
        return;
      }
    }
  }

  openMechanismChallenge(mech) {
    this.modalOpen = true;
    this.player.playAction('interact', 400);
    uiOverlay.openMathChallenge({
      challenge: mech.def,
      currentPearls: this.pearlCount,
      mathManager: this.mathManager,
      onSolved: () => {
        this.modalOpen = false;
        mech.markSolved();
        if (mech.def.unlocksGate) {
          const gate = this.gatesById.get(mech.def.unlocksGate);
          gate?.open();
        }
        uiOverlay.showToast('Path unlocked! Keep exploring!');
      },
      onClose: () => {
        this.modalOpen = false;
      },
    });
  }

  openCreatureChallenge(creature) {
    this.modalOpen = true;
    this.player.playAction('interact', 400);
    uiOverlay.openMathChallenge({
      challenge: creature.def.challenge,
      currentPearls: this.pearlCount,
      mathManager: this.mathManager,
      onSolved: () => {
        this.modalOpen = false;
        this.handleCreatureRescued(creature);
      },
      onClose: () => {
        this.modalOpen = false;
      },
    });
  }

  handleCreatureRescued(creature) {
    if (!creature.rescue()) return;
    this.rescuedCount += 1;
    this.player.playAction('victory', 550);

    if (creature.def.unlocksGate) {
      const gate = this.gatesById.get(creature.def.unlocksGate);
      gate?.open();
    }

    if (this.rescuedCount >= this.creatures.length) {
      this.exitPortal.unlock();
      this.syncHud('All friends rescued! Swim to the glowing whirlpool exit!');
      uiOverlay.showToast('All friends rescued! Swim to the exit whirlpool!');
    } else {
      this.syncHud();
    }
  }

  completeLevel() {
    if (this.levelFinished) return;
    this.levelFinished = true;
    this.player.playAction('victory', 1200);
    audioManager.playVictoryJingle();

    const stars = this.mathManager.calculateStars(this.pearlCount, this.totalPearlValue);
    this.progress.recordCompletion(this.levelId, {
      stars,
      pearls: this.pearlCount,
      rescued: this.rescuedCount,
      totalLevels: levelManager.getTotalLevels(),
    });

    this.time.delayedCall(750, () => {
      uiOverlay.clearHud();
      this.scene.start('CompletionScene', {
        levelId: this.levelId,
        stars,
        pearls: this.pearlCount,
        totalPearls: this.totalPearlValue,
        rescued: this.rescuedCount,
        totalCreatures: this.creatures.length,
      });
    });
  }

  update(time, delta) {
    const dt = delta / 1000;

    // Smooth 16-bit parallax scroll linked to camera
    if (this.bgTile) this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.08;
    if (this.midTile) this.midTile.tilePositionX = this.cameras.main.scrollX * 0.22;

    // Animate ambient background fish schools
    if (this.bgFish) {
      const W = this.level.worldWidth;
      for (const f of this.bgFish) {
        f.sp.x += f.dir * f.speed * dt;
        f.sp.y = f.baseY + Math.sin(time * 0.0018 + f.phase) * 12;
        if (f.dir > 0 && f.sp.x > W + 40) f.sp.x = -40;
        if (f.dir < 0 && f.sp.x < -40) f.sp.x = W + 40;
      }
    }

    // Input vector (keyboard + mobile touch D-pad + click/drag-to-swim!)
    let ix = uiOverlay.touchDir.x;
    let iy = uiOverlay.touchDir.y;
    if (this.cursors.left.isDown || this.wasd.left.isDown) ix -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) ix += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) iy -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) iy += 1;

    if (ix === 0 && iy === 0 && this.input.activePointer.isDown && !this.modalOpen) {
      const worldPt = this.cameras.main.getWorldPoint(this.input.activePointer.x, this.input.activePointer.y);
      const dx = worldPt.x - this.player.sprite.x;
      const dy = worldPt.y - this.player.sprite.y;
      if (Math.hypot(dx, dy) > 22) {
        ix = dx;
        iy = dy;
      }
    }

    this.player.update(time, { x: ix, y: iy }, this.modalOpen || this.levelFinished);

    // Patrol hazards smoothly
    this.hazards.forEach((h) => {
      const t = time * 0.001 * h.def.speed + h.phase;
      const nx = h.def.x + Math.sin(t) * (h.def.dx || 0);
      const ny = h.def.y + Math.sin(t) * (h.def.dy || 0);
      if (h.def.dx) h.sprite.setFlipX(Math.cos(t) < 0);
      h.sprite.setPosition(nx, ny);
      if (h.def.type === 'urchin') {
        h.sprite.rotation += dt * 0.8;
      }
    });

    if (this.modalOpen || this.levelFinished) return;

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    // In-world swim-to-pop numbered bubbles (zero popup quiz!)
    if (this.inWorldOrbs) {
      for (const orb of this.inWorldOrbs) {
        if (orb.ped.solved || time < orb.cooldownUntil) continue;
        const d = Phaser.Math.Distance.Between(px, py, orb.container.x, orb.container.y);
        if (d <= 54) {
          orb.cooldownUntil = time + 1100;
          const res = this.mathManager.check(orb.ped.def, orb.opt.payload);
          if (res.correct) {
            audioManager.playSfx('correct');
            orb.ped.markSolved();
            if (orb.ped.def.unlocksGate) {
              this.gatesById.get(orb.ped.def.unlocksGate)?.open();
            }
            orb.siblings.forEach((s) => {
              this.tweens.add({ targets: s.container, scale: 1.5, alpha: 0, duration: 320, onComplete: () => s.container.destroy() });
            });
            orb.cueGroup.forEach((c) => {
              this.tweens.add({ targets: c, alpha: 0, duration: 320, onComplete: () => c.destroy() });
            });
            uiOverlay.showToast(res.message, 2200);
          } else {
            audioManager.playSfx('wrong');
            this.tweens.add({ targets: orb.container, x: orb.container.x + 12, yoyo: true, repeat: 2, duration: 75 });
            uiOverlay.showToast(res.message, 2000);
          }
        }
      }
    }

    // Highlight nearby mechanisms
    this.mechanisms.forEach((m) => {
      const pos = m.getPosition();
      const near = Phaser.Math.Distance.Between(px, py, pos.x, pos.y) <= PLAYER_CONFIG.interactRadius;
      m.setHighlight(near);
    });

    // Highlight / auto-free creatures
    this.creatures.forEach((c) => {
      if (c.rescued) return;
      const pos = c.getPosition();
      const dist = Phaser.Math.Distance.Between(px, py, pos.x, pos.y);
      c.setHighlight(dist <= PLAYER_CONFIG.interactRadius + 16);
      if (c.def.freeOnTouch && dist <= 64) {
        this.handleCreatureRescued(c);
      }
    });

    // Activate checkpoints
    this.checkpoints.forEach((cp) => {
      if (!cp.activated && Phaser.Math.Distance.Between(px, py, cp.x, cp.y) <= 68) {
        cp.activate();
        this.player.setCheckpoint(cp.x, cp.y);
      }
    });

    // Exit portal check
    if (
      this.exitPortal.unlocked &&
      Phaser.Math.Distance.Between(px, py, this.exitPortal.x, this.exitPortal.y) <= 68
    ) {
      this.completeLevel();
    }
  }
}
