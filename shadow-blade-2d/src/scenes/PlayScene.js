import Phaser from 'phaser';
import {
  HERO_SUITS,
  collectCoin,
  collectGem,
  collectHeart,
  collectKey,
  completeStage,
  createRunState,
  stompEnemy,
  takeDamage,
  tickRunState,
} from '../rules/gameState.js';
import { getLevel } from '../rules/levels.js';
import { gameBus } from './BootScene.js';

const TILE = 54;
const MOVE_SPEED = 255;
const JUMP_VEL = -540;
const DOUBLE_JUMP_VEL = -485;
const SPRING_VEL = -760;
const COYOTE_MS = 115;
const BUFFER_MS = 125;

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('PlayScene');
  }

  init(data = {}) {
    this.level = getLevel(data.levelId || 1);
    this.run = createRunState(this.level);
    this.pausedState = false;
    this.invulnUntil = 0;
    this.coyoteUntil = 0;
    this.jumpBufferUntil = 0;
    this.doubleJumpsLeft = 1;
    this.dashUntil = 0;
    this.dashCooldownUntil = 0;
    this.facing = 1;
    this.touchState = { left: false, right: false };
    this.lastSafePos = null;
    this.stageEnded = false;
    this.wasOnFloor = true;
    this.lastStepDustAt = 0;
    this.bgClouds = [];
  }

  create() {
    this.store = this.registry.get('store');
    this.audio = this.registry.get('audio');
    const suitId = this.store.getSuitId();
    this.suit = HERO_SUITS.find((s) => s.id === suitId) || HERO_SUITS[0];

    const worldW = this.level.rows[0].length * TILE;
    const worldH = this.level.rows.length * TILE;

    this.cameras.main.setBackgroundColor(this.level.skyColor);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.physics.world.setBounds(0, -120, worldW, worldH + 220);

    this.buildParallaxBackground(worldW, worldH);

    this.solids = this.physics.add.staticGroup();
    this.coinsGroup = this.physics.add.staticGroup();
    this.gemsGroup = this.physics.add.staticGroup();
    this.heartsGroup = this.physics.add.staticGroup();
    this.keysGroup = this.physics.add.staticGroup();
    this.springsGroup = this.physics.add.staticGroup();
    this.spikesGroup = this.physics.add.staticGroup();
    this.locksGroup = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group({ allowGravity: false });

    let spawnPos = { x: TILE * 2.5, y: TILE * 6 };
    let spawnTile = { tx: 2, ty: 6 };
    let goalPos = { x: TILE * 38, y: TILE * 5 };
    const groundOffset = this.level.bgTheme === 'sunset' ? 40 : 0;

    // Build tilemap from ASCII layout
    this.level.rows.forEach((rowStr, ty) => {
      for (let tx = 0; tx < rowStr.length; tx += 1) {
        const ch = rowStr[tx];
        const wx = tx * TILE + TILE / 2;
        const wy = ty * TILE + TILE / 2;

        if (ch === '#') {
          const leftSame = tx > 0 && rowStr[tx - 1] === '#';
          const rightSame = tx < rowStr.length - 1 && rowStr[tx + 1] === '#';
          let frame = groundOffset + 2;
          if (!leftSame && !rightSame) frame = groundOffset + 0;
          else if (!leftSame) frame = groundOffset + 1;
          else if (!rightSame) frame = groundOffset + 3;
          this.solids.create(wx, wy, 'tiles', frame).setDisplaySize(TILE, TILE).refreshBody().setDepth(5);
        } else if (ch === 'D') {
          this.solids.create(wx, wy, 'tiles', 24).setDisplaySize(TILE, TILE).refreshBody().setDepth(5);
        } else if (ch === '=') {
          const leftSame = tx > 0 && rowStr[tx - 1] === '=';
          const rightSame = tx < rowStr.length - 1 && rowStr[tx + 1] === '=';
          let frame = 154;
          if (!leftSame && rightSame) frame = 153;
          else if (leftSame && !rightSame) frame = 155;
          const plat = this.solids.create(wx, wy, 'tiles', frame).setDisplaySize(TILE, TILE).setDepth(5);
          plat.refreshBody();
          plat.body.setSize(TILE, 24, true).setOffset(0, -14);
        } else if (ch === 'P') {
          spawnPos = { x: wx, y: wy };
          spawnTile = { tx, ty };
        } else if (ch === 'F') {
          goalPos = { x: wx, y: wy };
        } else if (ch === 'o') {
          const glow = this.add.image(wx, wy, 'fx_light').setDisplaySize(46, 46).setAlpha(0.24).setTint(0xfde047).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
          const c = this.coinsGroup.create(wx, wy, 'tiles', 151).setDisplaySize(34, 34).setDepth(6);
          c.glow = glow;
          c.play('coin-spin');
          c.refreshBody();
        } else if (ch === 'G') {
          const glow = this.add.image(wx, wy, 'fx_light').setDisplaySize(54, 54).setAlpha(0.3).setTint(0x38bdf8).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
          const g = this.gemsGroup.create(wx, wy, 'tiles', 67).setDisplaySize(38, 38).setDepth(6);
          g.glow = glow;
          g.refreshBody();
          this.tweens.add({ targets: [g, glow], y: wy - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        } else if (ch === 'H') {
          const glow = this.add.image(wx, wy, 'fx_light').setDisplaySize(48, 48).setAlpha(0.28).setTint(0xf43f5e).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
          const h = this.heartsGroup.create(wx, wy, 'tiles', 44).setDisplaySize(34, 34).setDepth(6);
          h.glow = glow;
          h.refreshBody();
          this.tweens.add({ targets: [h, glow], y: wy - 5, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        } else if (ch === 'K') {
          const glow = this.add.image(wx, wy, 'fx_light').setDisplaySize(56, 56).setAlpha(0.35).setTint(0xfde047).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
          const k = this.keysGroup.create(wx, wy, 'tiles', 27).setDisplaySize(38, 38).setDepth(6);
          k.glow = glow;
          k.refreshBody();
          this.tweens.add({ targets: [k, glow], y: wy - 7, duration: 720, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        } else if (ch === 'L') {
          const lock = this.locksGroup.create(wx, wy, 'tiles', 28).setDisplaySize(TILE, TILE).setDepth(5);
          lock.refreshBody();
        } else if (ch === 'S') {
          const sp = this.springsGroup.create(wx, wy + 4, 'tiles', 107).setDisplaySize(TILE * 0.9, TILE * 0.9).setDepth(6);
          sp.refreshBody();
        } else if (ch === '^') {
          const spike = this.spikesGroup.create(wx, wy + 14, 'tiles', 68).setDisplaySize(TILE * 0.9, TILE * 0.9).setDepth(6);
          spike.refreshBody();
          spike.body.setSize(TILE * 0.65, 22, true);
        }
      }
    });

    // Decorative ground props (ferns, fences, cacti, signpost) behind characters
    this.buildScenicProps(spawnTile);

    // Goal Flag with warm beacon halo
    this.add.image(goalPos.x, goalPos.y, 'fx_light').setDisplaySize(86, 86).setAlpha(0.32).setTint(0x4ade80).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
    this.goalFlag = this.physics.add
      .staticSprite(goalPos.x, goalPos.y, 'tiles', 111)
      .setDisplaySize(TILE, TILE)
      .setDepth(6)
      .play('flag-wave');
    this.goalFlag.refreshBody();

    // Spawn Enemies
    for (const cfg of this.level.enemies || []) {
      const ex = cfg.tx * TILE + TILE / 2;
      const ey = cfg.ty * TILE + TILE / 2;
      if (cfg.type === 'bat') {
        const bat = this.enemies.create(ex, ey, 'chars', 24).setDisplaySize(44, 44).setDepth(15).play('bat-fly');
        bat.enemyCfg = { ...cfg, minYpx: cfg.minY * TILE + TILE / 2, maxYpx: cfg.maxY * TILE + TILE / 2, dir: 1 };
        bat.body.setSize(30, 26, true);
      } else {
        const anim = cfg.type === 'red' ? 'bot-red' : 'bot-blue';
        const shadow = this.add.ellipse(ex, ey + 24, 28, 7, 0x0f172a, 0.28).setDepth(14);
        const bot = this.enemies.create(ex, ey + 2, 'chars', 18).setDisplaySize(44, 44).setDepth(15).play(anim);
        bot.shadow = shadow;
        bot.enemyCfg = { ...cfg, minXpx: cfg.minX * TILE + TILE / 2, maxXpx: cfg.maxX * TILE + TILE / 2, dir: 1 };
        bot.body.setSize(30, 32, true);
      }
    }

    // Player Hero + dynamic ground shadow
    this.lastSafePos = { ...spawnPos };
    this.playerShadow = this.add.ellipse(spawnPos.x, spawnPos.y + 24, 30, 8, 0x0f172a, 0.3).setDepth(18);
    this.player = this.physics.add.sprite(spawnPos.x, spawnPos.y, 'chars', this.suit.frameStart).setDisplaySize(48, 48).setDepth(20);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(16, 20).setOffset(4, 4);
    this.player.body.maxVelocity.y = 920;

    // Colliders & Overlaps
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.player, this.locksGroup, (_p, lock) => this.handleLockedGate(lock));

    this.physics.add.overlap(this.player, this.coinsGroup, (_p, coin) => {
      coin.disableBody(true, true);
      coin.glow?.setVisible(false);
      this.audio.playCoin();
      this.spawnBurst(coin.x, coin.y, 0xfacc15, 'fx_spark', 8);
      this.run = collectCoin(this.run);
      this.emitHud();
    });

    this.physics.add.overlap(this.player, this.gemsGroup, (_p, gem) => {
      gem.disableBody(true, true);
      gem.glow?.setVisible(false);
      this.audio.playGem();
      this.spawnBurst(gem.x, gem.y, 0x38bdf8, 'fx_star', 12);
      this.floatPopup(gem.x, gem.y, '+200', '#7dd3fc');
      this.run = collectGem(this.run);
      this.emitHud();
    });

    this.physics.add.overlap(this.player, this.heartsGroup, (_p, heart) => {
      heart.disableBody(true, true);
      heart.glow?.setVisible(false);
      this.audio.playKey();
      this.spawnBurst(heart.x, heart.y, 0xf43f5e, 'fx_star', 10);
      this.run = collectHeart(this.run);
      this.emitHud();
    });

    this.physics.add.overlap(this.player, this.keysGroup, (_p, key) => {
      key.disableBody(true, true);
      key.glow?.setVisible(false);
      this.audio.playKey();
      this.spawnBurst(key.x, key.y, 0xfde047, 'fx_star', 14);
      this.floatPopup(key.x, key.y, 'KEY!', '#fef08a');
      this.run = collectKey(this.run);
      this.locksGroup.getChildren().forEach((lock) => {
        this.spawnBurst(lock.x, lock.y, 0xfde047, 'fx_spark', 10);
        lock.disableBody(true, true);
      });
      this.emitHud();
    });

    this.physics.add.overlap(this.player, this.springsGroup, (_p, sp) => {
      if (this.player.body.velocity.y >= -60) {
        this.player.setVelocityY(SPRING_VEL);
        this.doubleJumpsLeft = 1;
        this.audio.playSpring();
        sp.setFrame(108);
        this.time.delayedCall(260, () => {
          if (sp.active) sp.setFrame(107);
        });
        this.spawnBurst(sp.x, sp.y - 10, 0xf87171, 'fx_smoke', 6);
      }
    });

    this.physics.add.overlap(this.player, this.spikesGroup, () => this.hurtPlayer());
    this.physics.add.overlap(this.player, this.enemies, (_p, enemy) => this.handleEnemyTouch(enemy));
    this.physics.add.overlap(this.player, this.goalFlag, () => this.reachGoal());

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(110, 80);

    // Input
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT,K');
    this.input.keyboard.on('keydown-W', () => this.queueJump());
    this.input.keyboard.on('keydown-UP', () => this.queueJump());
    this.input.keyboard.on('keydown-SPACE', () => this.queueJump());
    this.input.keyboard.on('keydown-SHIFT', () => this.triggerDash());
    this.input.keyboard.on('keydown-K', () => this.triggerDash());

    this.bindBus();
    this.emitHud();
  }

  buildParallaxBackground(worldW, worldH) {
    const palettes = {
      sky: { top: 0x60a5fa, bottom: 0xdff6fc, sun: 0xfef08a, colOffset: 0, mist: 0xbae6fd },
      sunset: { top: 0xf97316, bottom: 0xfef3c7, sun: 0xfdba74, colOffset: 4, mist: 0xfde68a },
      forest: { top: 0x10b981, bottom: 0xd1fae5, sun: 0xa7f3d0, colOffset: 6, mist: 0x6ee7b7 },
    };
    const pal = palettes[this.level.bgTheme] || palettes.sky;
    const viewW = this.scale.width;
    const viewH = this.scale.height;

    const skyGrad = this.add.graphics().setScrollFactor(0).setDepth(-20);
    skyGrad.fillGradientStyle(pal.top, pal.top, pal.bottom, pal.bottom, 1);
    skyGrad.fillRect(0, 0, Math.max(viewW, 1920), Math.max(viewH, 1080));

    // Distant solar glow
    const sunX = 760;
    const sunY = 120;
    this.add.image(sunX, sunY, 'fx_light').setDisplaySize(290, 290).setAlpha(0.45).setTint(pal.sun).setBlendMode(Phaser.BlendModes.ADD).setScrollFactor(0.05).setDepth(-18);
    this.add.circle(sunX, sunY, 38, pal.sun, 0.72).setScrollFactor(0.05).setDepth(-17);

    // Drifting sky clouds
    const cloudCount = Math.ceil(worldW / 320);
    for (let i = 0; i < cloudCount; i += 1) {
      const cx = 120 + i * 300;
      const cy = 78 + (i % 3) * 44;
      const c = this.add.container(cx, cy).setAlpha(0.68).setScrollFactor(0.18).setDepth(-14);
      c.add([
        this.add.image(-36, 0, 'tiles', 153).setDisplaySize(40, 40),
        this.add.image(0, 0, 'tiles', 154).setDisplaySize(40, 40),
        this.add.image(36, 0, 'tiles', 155).setDisplaySize(40, 40),
      ]);
      c.driftSpeed = 6 + (i % 3) * 3;
      c.wrapWidth = worldW + 200;
      this.bgClouds.push(c);
    }

    const bgSize = 96;
    const cols = Math.ceil(worldW / bgSize) + 2;
    const baseY = worldH - bgSize * 2.2;
    const floorFill = { sky: 0xbfe9f2, sunset: 0xd99b66, forest: 0x34a87b }[this.level.bgTheme] || 0xbfe9f2;
    this.add.rectangle(worldW / 2, baseY + bgSize * 2.5 + 300, worldW + 400, 700, floorFill).setScrollFactor(0.35).setDepth(-11);
    for (let c = 0; c < cols; c += 1) {
      const idx = pal.colOffset + (c % 2);
      this.add.image(c * bgSize + bgSize / 2, baseY, 'bg_tiles', idx).setDisplaySize(bgSize, bgSize).setScrollFactor(0.35).setDepth(-10);
      this.add.image(c * bgSize + bgSize / 2, baseY + bgSize, 'bg_tiles', 8 + idx).setDisplaySize(bgSize, bgSize).setScrollFactor(0.35).setDepth(-10);
      this.add.image(c * bgSize + bgSize / 2, baseY + bgSize * 2, 'bg_tiles', 16 + idx).setDisplaySize(bgSize, bgSize).setScrollFactor(0.35).setDepth(-10);
    }

    // Subtle sunlit pollen motes drifting in the air
    this.add.particles(worldW * 0.5, worldH * 0.45, 'fx_light', {
      x: { min: -worldW * 0.5, max: worldW * 0.5 },
      y: { min: -worldH * 0.4, max: worldH * 0.4 },
      speedX: { min: -12, max: 18 },
      speedY: { min: -10, max: 6 },
      scale: { start: 0.035, end: 0 },
      alpha: { start: 0.32, end: 0 },
      lifespan: 4500,
      frequency: 190,
      tint: pal.mist,
      blendMode: 'ADD',
    }).setDepth(-2);
  }

  buildScenicProps(spawnTile) {
    const isDesert = this.level.bgTheme === 'sunset';
    const rows = this.level.rows;
    for (let ty = 1; ty < rows.length - 1; ty += 1) {
      for (let tx = 0; tx < rows[ty].length; tx += 1) {
        if (rows[ty][tx] !== '.' || rows[ty + 1][tx] !== '#') continue;
        const wx = tx * TILE + TILE / 2;
        const wy = ty * TILE + TILE / 2 + 6;
        if (tx === spawnTile.tx + 1 && ty === spawnTile.ty) {
          this.add.image(wx, wy - 2, 'tiles', 88).setDisplaySize(TILE * 0.85, TILE * 0.85).setDepth(2);
          continue;
        }
        const h = (tx * 17 + ty * 31) % 13;
        let propFrame = null;
        if (isDesert) {
          if (h === 1 || h === 7) propFrame = 127;
          else if (h === 4) propFrame = 106;
        } else {
          if (h === 1 || h === 6) propFrame = 124;
          else if (h === 3 || h === 9) propFrame = 125;
          else if (h === 5) propFrame = 105;
          else if (h === 11) propFrame = 128;
        }
        if (propFrame !== null) {
          this.add.image(wx, wy, 'tiles', propFrame).setDisplaySize(TILE * 0.82, TILE * 0.82).setDepth(2);
        }
      }
    }
  }

  findFloorY(worldX, worldY) {
    const tx = Math.floor(worldX / TILE);
    const startTy = Math.max(0, Math.floor(worldY / TILE));
    for (let ty = startTy; ty < this.level.rows.length; ty += 1) {
      const ch = this.level.rows[ty]?.[tx];
      if (ch === '#' || ch === 'D' || ch === '=' || ch === 'L') {
        return ty * TILE;
      }
    }
    return null;
  }

  bindBus() {
    this.onTouchDir = ({ dir, down }) => {
      if (dir === 'left') this.touchState.left = down;
      if (dir === 'right') this.touchState.right = down;
    };
    this.onTouchJump = () => this.queueJump();
    this.onTouchDash = () => this.triggerDash();
    this.onSetPause = ({ paused }) => {
      this.pausedState = paused;
      this.physics.world.isPaused = paused;
    };

    gameBus.on('touch:dir', this.onTouchDir);
    gameBus.on('touch:jump', this.onTouchJump);
    gameBus.on('touch:dash', this.onTouchDash);
    gameBus.on('game:pause', this.onSetPause);

    this.events.once('shutdown', () => {
      gameBus.off('touch:dir', this.onTouchDir);
      gameBus.off('touch:jump', this.onTouchJump);
      gameBus.off('touch:dash', this.onTouchDash);
      gameBus.off('game:pause', this.onSetPause);
    });
  }

  queueJump() {
    if (this.pausedState || this.stageEnded) return;
    this.jumpBufferUntil = this.time.now + BUFFER_MS;
  }

  triggerDash() {
    if (this.pausedState || this.stageEnded) return;
    const now = this.time.now;
    if (now < this.dashCooldownUntil) return;
    this.dashUntil = now + 150;
    this.dashCooldownUntil = now + 850;
    this.audio.playDash();
    this.spawnBurst(this.player.x, this.player.y, 0x38bdf8, 'fx_spark', 10);
  }

  handleLockedGate() {
    if (!this.run.hasKey) {
      this.floatPopup(this.player.x, this.player.y - 24, 'LOCKED', '#fde047');
    }
  }

  handleEnemyTouch(enemy) {
    if (this.stageEnded || !enemy.active) return;
    const isStomp =
      this.player.body.velocity.y > 40 &&
      this.player.y < enemy.y - 10;

    if (isStomp) {
      enemy.disableBody(true, true);
      enemy.shadow?.destroy();
      this.player.setVelocityY(-430);
      this.doubleJumpsLeft = 1;
      this.audio.playStomp();
      this.spawnBurst(enemy.x, enemy.y, 0xfbbf24, 'fx_star', 14);
      this.run = stompEnemy(this.run);
      this.floatPopup(enemy.x, enemy.y, `+${150 * (this.run.combo - 1)}`, '#fde047');
      this.emitHud();
    } else {
      this.hurtPlayer();
    }
  }

  hurtPlayer(respawnOnSafe = false) {
    if (this.stageEnded || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + 1250;
    this.audio.playHurt();
    this.cameras.main.shake(180, 0.009);
    this.spawnBurst(this.player.x, this.player.y, 0xef4444, 'fx_spark', 12);

    this.run = takeDamage(this.run, 1);
    this.emitHud();

    if (this.run.status === 'GAME_OVER') {
      this.stageEnded = true;
      this.player.setVelocity(0, 0);
      this.physics.world.isPaused = true;
      gameBus.emit('stage:gameover', { level: this.level, run: this.run });
      return;
    }

    if (respawnOnSafe && this.lastSafePos) {
      this.player.setPosition(this.lastSafePos.x, this.lastSafePos.y - 12);
      this.player.setVelocity(0, -120);
    } else {
      this.player.setVelocity(-this.facing * 200, -280);
    }
  }

  reachGoal() {
    if (this.stageEnded) return;
    this.stageEnded = true;
    this.audio.playWin();
    this.spawnBurst(this.goalFlag.x, this.goalFlag.y - 10, 0x4ade80, 'fx_star', 24);
    const res = completeStage(this.run);
    if (res) {
      this.run = res.state;
      this.store.recordVictory(this.level.id, res.summary);
      this.emitHud();
      this.time.delayedCall(650, () => {
        this.physics.world.isPaused = true;
        gameBus.emit('stage:victory', { level: this.level, summary: res.summary });
      });
    }
  }

  spawnBurst(x, y, tint, key = 'fx_spark', count = 10) {
    const p = this.add.particles(x, y, key, {
      speed: { min: 45, max: 170 },
      scale: { start: 0.07, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: { min: 220, max: 450 },
      tint,
      blendMode: 'ADD',
      emitting: false,
    });
    p.setDepth(40);
    p.explode(count);
    this.time.delayedCall(550, () => p.destroy());
  }

  floatPopup(x, y, text, color = '#fff') {
    const lbl = this.add
      .text(x, y - 22, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(50);
    this.tweens.add({
      targets: lbl,
      y: y - 58,
      alpha: 0,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => lbl.destroy(),
    });
  }

  emitHud() {
    gameBus.emit('hud:update', { level: this.level, run: this.run });
  }

  update(time, delta) {
    if (this.pausedState || this.stageEnded) return;

    const dtSec = Math.min(delta, 40) / 1000;
    this.run = tickRunState(this.run, dtSec);

    // Drift background clouds
    for (const cloud of this.bgClouds) {
      cloud.x += cloud.driftSpeed * dtSec;
      if (cloud.x > cloud.wrapWidth) cloud.x = -120;
    }

    // Invulnerability flicker
    this.player.setAlpha(time < this.invulnUntil && Math.floor(time / 85) % 2 === 0 ? 0.45 : 1);

    // Patrol enemies
    for (const enemy of this.enemies.getChildren()) {
      if (!enemy.active || !enemy.enemyCfg) continue;
      const c = enemy.enemyCfg;
      if (c.type === 'bat') {
        enemy.y += c.dir * 80 * dtSec;
        if (enemy.y >= c.maxYpx) c.dir = -1;
        else if (enemy.y <= c.minYpx) c.dir = 1;
      } else {
        const spd = c.type === 'red' ? 115 : 85;
        enemy.x += c.dir * spd * dtSec;
        if (enemy.x >= c.maxXpx) {
          c.dir = -1;
          enemy.setFlipX(false);
        } else if (enemy.x <= c.minXpx) {
          c.dir = 1;
          enemy.setFlipX(true);
        }
        if (enemy.shadow) enemy.shadow.x = enemy.x;
      }
    }

    const body = this.player.body;
    const onFloor = body.blocked.down;

    if (onFloor) {
      this.coyoteUntil = time + COYOTE_MS;
      this.doubleJumpsLeft = 1;
      this.lastSafePos = { x: this.player.x, y: this.player.y };
    }

    const leftDown = this.keys.A.isDown || this.keys.LEFT.isDown || this.touchState.left;
    const rightDown = this.keys.D.isDown || this.keys.RIGHT.isDown || this.touchState.right;
    const dir = (rightDown ? 1 : 0) - (leftDown ? 1 : 0);

    if (dir !== 0) {
      this.facing = dir;
      this.player.setFlipX(dir < 0);
    }

    // Horizontal velocity or Dash
    if (time < this.dashUntil) {
      body.setVelocity(this.facing * 520, 0);
    } else {
      const targetVx = dir * MOVE_SPEED;
      const accel = onFloor ? 0.35 : 0.22;
      body.setVelocityX(Phaser.Math.Linear(body.velocity.x, targetVx, accel));
    }

    // Execute buffered jump (ground/coyote or double jump)
    const jumpHeld = this.keys.W.isDown || this.keys.UP.isDown || this.keys.SPACE.isDown;
    if (time <= this.jumpBufferUntil) {
      if (time <= this.coyoteUntil) {
        body.setVelocityY(JUMP_VEL);
        this.coyoteUntil = 0;
        this.jumpBufferUntil = 0;
        this.audio.playJump(false);
        this.spawnBurst(this.player.x, this.player.y + 18, 0xe2e8f0, 'fx_smoke', 5);
      } else if (this.doubleJumpsLeft > 0) {
        body.setVelocityY(DOUBLE_JUMP_VEL);
        this.doubleJumpsLeft -= 1;
        this.jumpBufferUntil = 0;
        this.audio.playJump(true);
        this.spawnBurst(this.player.x, this.player.y + 18, 0x38bdf8, 'fx_smoke', 7);
      }
    }

    // Variable jump cut + extra fall gravity for crisp platforming feel
    if (!jumpHeld && body.velocity.y < -140) {
      body.setVelocityY(body.velocity.y * 0.85);
    }
    if (body.velocity.y > 0) {
      body.setGravityY(560);
    } else {
      body.setGravityY(0);
    }

    // Walk / Idle sprite animations + subtle footstep/landing dust
    if (!onFloor) {
      this.player.setFrame(this.suit.frameStart + 1);
    } else if (Math.abs(body.velocity.x) > 25) {
      this.player.play(`hero-walk-${this.suit.id}`, true);
      if (time - this.lastStepDustAt > 210) {
        this.lastStepDustAt = time;
        this.spawnBurst(this.player.x - this.facing * 8, this.player.y + 20, 0xe2e8f0, 'fx_smoke', 2);
      }
    } else {
      this.player.play(`hero-idle-${this.suit.id}`, true);
    }

    if (onFloor && !this.wasOnFloor) {
      this.spawnBurst(this.player.x, this.player.y + 20, 0xe2e8f0, 'fx_smoke', 5);
    }
    this.wasOnFloor = onFloor;

    // Ground drop-shadow projection under hero
    if (this.playerShadow) {
      const floorY = this.findFloorY(this.player.x, this.player.y);
      if (floorY === null) {
        this.playerShadow.setVisible(false);
      } else {
        const dist = Math.max(0, floorY - (this.player.y + 22));
        const scale = Math.max(0.35, 1 - dist / 240);
        this.playerShadow
          .setVisible(true)
          .setPosition(this.player.x, floorY + 2)
          .setScale(scale, scale)
          .setAlpha(0.32 * scale);
      }
    }

    // Pit fall check
    const pitY = this.level.rows.length * TILE + 60;
    if (this.player.y > pitY) {
      this.hurtPlayer(true);
    }
  }
}
