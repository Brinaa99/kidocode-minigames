import Phaser from 'phaser';
import {
  applyHazardHit,
  collectPearl,
  computeFinalSummary,
  createExpedition,
  refillOxygen,
  scanDiscovery,
  stepExpeditionTimers,
} from './state.js';
import { LEVEL } from './world.js';
import './style.css';

const W = 1200;
const H = 675;
const BEST_SCORE_KEY = 'echoes_deep_best_v1';

class GardenScene extends Phaser.Scene {
  constructor() {
    super('garden');
  }

  init() {
    this.expedition = createExpedition(LEVEL.discoveries.length);
    this.started = false;
    this.soundOn = true;
    this.elapsedSeconds = 0;
    this.invulnTimer = 0;
    this.lastO2Sent = 100;
    this.lastScoreSent = 0;
    this.lastComboSent = 1;
    this.lastScan = 0;
    this.lastDepth = null;
    this.lastScanTarget = false;
    this.moveTarget = null;
    this.touchBoostActive = false;
    this.o2WarnTimer = 0;
    this.endHandled = false;
  }

  preload() {
    this.load.image('diver', './assets/characters/diver.svg');
    this.load.spritesheet('fish', './assets/creatures/moonfish.svg', { frameWidth: 64, frameHeight: 40 });
    this.load.spritesheet('jelly', './assets/creatures/jellyfish.svg', { frameWidth: 64, frameHeight: 48 });
    this.load.image('pearl', './assets/objects/pearl.svg');
    this.load.image('coral', './assets/environment/glass-coral.svg');
    this.load.image('ray', './assets/effects/light-ray.svg');
    this.load.image('kenney-glow', './assets/effects/kenney/light_01.png');
  }

  create() {
    this.cameras.main.setBounds(0, 0, LEVEL.width, LEVEL.height);
    this.paintWorld();
    this.makeRuins();
    this.makeFlora();
    this.makeCurrents();
    this.makeAirVents();
    this.makePearls();
    this.makeDiscoveries();
    this.makeLife();
    this.makeJellies();
    this.makeAmbient();

    this.player = this.add.image(170, 350, 'diver').setDepth(20).setScale(0.93);
    this.playerGlow = this.add.image(170, 350, 'kenney-glow').setTint(0x66eddb).setAlpha(0.24).setScale(0.28).setBlendMode(Phaser.BlendModes.ADD).setDepth(19);
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09);
    this.cameras.main.setDeadzone(170, 95);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT');
    this.input.keyboard.on('keydown-E', () => this.scan());

    this.input.on('pointerdown', (pointer) => {
      if (!this.started || this.expedition.status !== 'PLAYING') return;
      const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.moveTarget = {
        x: Phaser.Math.Clamp(point.x, 40, LEVEL.width - 40),
        y: Phaser.Math.Clamp(point.y, 130, 535),
      };
    });

    if (!this.anims.exists('fish-swim')) {
      this.anims.create({
        key: 'fish-swim',
        frames: this.anims.generateFrameNumbers('fish', { start: 0, end: 1 }),
        frameRate: 3,
        repeat: -1,
      });
    }
    if (!this.anims.exists('jelly-pulse')) {
      this.anims.create({
        key: 'jelly-pulse',
        frames: this.anims.generateFrameNumbers('jelly', { start: 0, end: 1 }),
        frameRate: 2.8,
        repeat: -1,
      });
    }
    this.fishSprites.forEach((fish) => fish.play('fish-swim'));
    this.jellyNodes.forEach((j) => j.sprite.play('jelly-pulse'));

    this.onScanNow = () => this.scan();
    this.onBeginDescent = () => {
      this.started = true;
      this.resumeAudio();
    };
    this.onToggleAmbience = () => this.toggleAmbience();
    this.onRestartExpedition = () => this.restartExpedition();
    this.onContinueFree = () => {
      // Allow free exploration after victory without O2 loss
      this.expedition = { ...this.expedition, status: 'FREE_ROAM', oxygen: 100 };
    };
    this.onTouchBoost = (e) => {
      this.touchBoostActive = Boolean(e.detail);
    };

    window.addEventListener('scan-now', this.onScanNow);
    window.addEventListener('begin-descent', this.onBeginDescent);
    window.addEventListener('toggle-ambience', this.onToggleAmbience);
    window.addEventListener('restart-expedition', this.onRestartExpedition);
    window.addEventListener('continue-exploring', this.onContinueFree);
    window.addEventListener('touch-boost', this.onTouchBoost);

    this.events.once('shutdown', () => {
      window.removeEventListener('scan-now', this.onScanNow);
      window.removeEventListener('begin-descent', this.onBeginDescent);
      window.removeEventListener('toggle-ambience', this.onToggleAmbience);
      window.removeEventListener('restart-expedition', this.onRestartExpedition);
      window.removeEventListener('continue-exploring', this.onContinueFree);
      window.removeEventListener('touch-boost', this.onTouchBoost);
      if (this.audioCtx) {
        this.audioCtx.close().catch(() => {});
        this.audioCtx = null;
      }
    });

    this.createAmbience();
    this.depthText();
    this.syncHud();
  }

  restartExpedition() {
    this.scene.restart();
    this.time.delayedCall(50, () => {
      window.dispatchEvent(new Event('begin-descent'));
    });
  }

  paintWorld() {
    const bg = this.add.graphics().setDepth(-30);
    bg.fillGradientStyle(0x0b526d, 0x0b526d, 0x041a31, 0x041a31, 1);
    bg.fillRect(0, 0, LEVEL.width, LEVEL.height);
    for (let i = 0; i < 8; i += 1) {
      this.add.image(130 + i * 440, -90, 'ray').setOrigin(0.5, 0).setDepth(-20).setAlpha(0.11 + (i % 3) * 0.025).setScale(1.4, 1.8);
    }
    bg.fillStyle(0x145071, 0.3);
    bg.fillEllipse(580, 300, 1600, 470);
    bg.fillStyle(0x0a324b, 0.28);
    bg.fillEllipse(1800, 240, 1400, 420);
    bg.fillEllipse(3000, 290, 1200, 440);
    for (let i = 0; i < 22; i += 1) {
      const x = i * 165 - 80;
      const y = 95 + ((i * 79) % 300);
      bg.fillStyle(i % 2 ? 0x0a3852 : 0x0e4660, 0.38);
      bg.fillTriangle(x - 140, 560, x, y, x + 100, 560);
    }
    bg.fillStyle(0x071d2d, 0.85);
    bg.fillRect(0, 555, LEVEL.width, 120);
    bg.fillStyle(0x163b48, 0.7);
    bg.fillEllipse(600, 566, 850, 44);
    bg.fillEllipse(1750, 586, 950, 42);
    bg.fillEllipse(2950, 574, 920, 44);
    const floor = this.add.graphics().setDepth(-4);
    floor.lineStyle(2, 0x38717a, 0.25);
    for (let i = 0; i < 54; i += 1) {
      const x = i * 75;
      floor.beginPath();
      floor.moveTo(x, 568);
      floor.lineTo(x + 20, 560 - (i % 5) * 3);
      floor.lineTo(x + 48, 569);
      floor.strokePath();
    }
    for (const x of [340, 1120, 2050, 2730, 3260]) {
      bg.fillStyle(0x3c7a7a, 0.15);
      bg.fillRect(x, 340, 210, 220);
      bg.fillStyle(0x7cc4ac, 0.11);
      bg.fillRect(x + 24, 360, 35, 170);
      bg.fillRect(x + 145, 375, 28, 155);
    }
  }

  makeRuins() {
    const g = this.add.graphics().setDepth(3);
    const pillars = [
      { x: 430, h: 196 }, { x: 484, h: 244 }, { x: 800, h: 174 }, { x: 856, h: 224 },
      { x: 1460, h: 212 }, { x: 1517, h: 266 }, { x: 2230, h: 180 }, { x: 2284, h: 234 },
      { x: 2650, h: 208 }, { x: 3180, h: 224 },
    ];
    for (const p of pillars) {
      g.fillStyle(0x1a565e, 0.75); g.fillRoundedRect(p.x, 556 - p.h, 39, p.h, 3);
      g.fillStyle(0x398078, 0.6); g.fillRect(p.x - 5, 550 - p.h, 48, 9);
      g.fillStyle(0x78ae91, 0.3); g.fillRect(p.x + 6, 562 - p.h, 4, p.h - 15);
      g.fillStyle(0x082e3a, 0.55); g.fillRect(p.x + 26, 562 - p.h, 8, p.h - 12);
    }
    const arches = [
      { x: 510, y: 337, w: 328, h: 52 },
      { x: 1542, y: 311, w: 333, h: 52 },
      { x: 2314, y: 365, w: 337, h: 52 },
    ];
    for (const a of arches) {
      g.fillStyle(0x286967, 0.72); g.fillRoundedRect(a.x, a.y, a.w, a.h, 8);
      g.fillStyle(0x092b39, 0.9); g.fillRoundedRect(a.x + 14, a.y + 13, a.w - 28, a.h + 20, 5);
      g.fillStyle(0x68a98c, 0.42); g.fillRect(a.x + 10, a.y + 5, a.w - 20, 4);
    }
  }

  makeFlora() {
    for (const x of [95, 300, 650, 955, 1280, 1780, 2040, 2490, 2820, 3420]) {
      this.add.image(x, 558, 'coral').setOrigin(0.5, 1).setDepth(5).setScale(0.65 + (x % 3) * 0.14).setAlpha(0.75);
    }
    const g = this.add.graphics().setDepth(6);
    for (const x of [230, 390, 690, 1020, 1320, 1880, 2160, 2585, 2910, 3380]) {
      for (let j = 0; j < 5; j += 1) {
        const h = 34 + (j * 17 + (x % 33));
        g.lineStyle(3, j % 2 ? 0x43bdb1 : 0x7bcd9e, 0.6);
        g.beginPath();
        g.moveTo(x + j * 8, 558);
        g.lineTo(x + j * 8 + Math.sin(j + x) * 13, 558 - h);
        g.strokePath();
        g.fillStyle(0xa3f2bd, 0.65);
        g.fillCircle(x + j * 8 + Math.sin(j + x) * 13, 558 - h, 2.4);
      }
    }
  }

  makeCurrents() {
    this.currentStreams = [];
    for (const c of LEVEL.currents) {
      const box = this.add.rectangle(c.x, c.y, c.w, c.h, 0x38bdf8, 0.08).setStrokeStyle(1, 0x7dd3fc, 0.25).setDepth(4);
      const label = this.add.text(c.x, c.y - c.h / 2 + 10, '>>> CURRENT >>>', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#7dd3fc',
      }).setOrigin(0.5).setAlpha(0.65).setDepth(5);
      const streaks = [];
      for (let i = 0; i < 6; i += 1) {
        const sx = c.x - c.w / 2 + ((i * 41) % c.w);
        const sy = c.y - c.h / 2 + 20 + ((i * 23) % (c.h - 30));
        const line = this.add.rectangle(sx, sy, 22, 2, 0xbae6fd, 0.5).setDepth(5);
        streaks.push(line);
      }
      this.currentStreams.push({ cfg: c, box, label, streaks });
    }
  }

  makeAirVents() {
    this.ventNodes = [];
    for (const v of LEVEL.airVents) {
      const base = this.add.ellipse(v.x, v.y + 18, 56, 16, 0x0f4c5c, 0.9).setStrokeStyle(2, 0x67e8f9, 0.7).setDepth(7);
      const glow = this.add.image(v.x, v.y - 45, 'kenney-glow').setTint(0x67e8f9).setAlpha(0.28).setScale(0.22, 0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
      const label = this.add.text(v.x, v.y + 34, 'O2 VENT', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#a5f3fc',
      }).setOrigin(0.5).setDepth(8);
      const bubbles = [];
      for (let i = 0; i < 6; i += 1) {
        const b = this.add.circle(v.x + ((i % 3) - 1) * 10, v.y - i * 24, 3 + (i % 2), 0xa5f3fc, 0.7).setDepth(11);
        bubbles.push({ sprite: b, offset: i * 24 });
      }
      this.ventNodes.push({ cfg: v, base, glow, label, bubbles, cooldown: 0 });
    }
  }

  makePearls() {
    this.pearlNodes = [];
    for (const p of LEVEL.pearls) {
      const glow = this.add.image(p.x, p.y, 'kenney-glow').setTint(0x7dd3fc).setAlpha(0.22).setScale(0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
      const sprite = this.add.image(p.x, p.y, 'pearl').setDepth(10).setScale(0.95);
      this.tweens.add({
        targets: [sprite, glow],
        y: p.y - 7,
        duration: 950 + (p.x % 200),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.pearlNodes.push({ cfg: p, sprite, glow, collected: false });
    }
  }

  makeDiscoveries() {
    this.discoveryVisuals = [];
    for (const item of LEVEL.discoveries) {
      const glow = this.add.image(item.x, item.y, 'kenney-glow').setTint(item.color).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD).setScale(0.29).setDepth(7);
      const gem = this.add.circle(item.x, item.y, 10, item.color, 0.9).setStrokeStyle(1.5, 0xb7fff2, 0.8).setDepth(8);
      const ring = this.add.circle(item.x, item.y, 21).setStrokeStyle(1.5, 0x7bffee, 0.45).setDepth(8);
      const label = this.add.text(item.x, item.y + 28, item.marker, { fontFamily: 'monospace', fontSize: '10px', color: '#a8e5dc', letterSpacing: 2 }).setOrigin(0.5).setDepth(8).setAlpha(0.8);
      this.tweens.add({ targets: ring, scale: 1.6, alpha: 0, duration: 2000, repeat: -1 });
      this.tweens.add({ targets: glow, alpha: 0.3, yoyo: true, duration: 1400 + (item.x % 5) * 110, repeat: -1 });
      this.discoveryVisuals.push({ item, glow, gem, ring, label });
    }
  }

  makeLife() {
    this.fishSprites = [];
    for (let i = 0; i < 14; i += 1) {
      const x = 140 + ((i * 251) % 3300);
      const y = 175 + ((i * 113) % 320);
      const f = this.add.sprite(x, y, 'fish').setDepth(9).setScale(0.56 + (i % 4) * 0.13).setFlipX(i % 3 === 0).setAlpha(0.75);
      f.swim = { homeX: x, homeY: y, speed: 0.12 + (i % 4) * 0.035, phase: i * 1.7 };
      this.fishSprites.push(f);
    }
  }

  makeJellies() {
    this.jellyNodes = [];
    for (const j of LEVEL.jellies) {
      const glow = this.add.image(j.x, j.y, 'kenney-glow').setTint(0xf0abfc).setAlpha(0.24).setScale(0.22).setBlendMode(Phaser.BlendModes.ADD).setDepth(13);
      const sprite = this.add.sprite(j.x, j.y, 'jelly').setDepth(14).setScale(0.95);
      this.jellyNodes.push({ cfg: j, sprite, glow });
    }
  }

  makeAmbient() {
    this.bubbleGraphics = [];
    for (let i = 0; i < 38; i += 1) {
      const r = 1.3 + (i % 4) * 0.7;
      const b = this.add.circle((i * 137) % LEVEL.width, (i * 173) % H, r, 0x9cedef, 0.22 + (i % 3) * 0.08).setDepth(12);
      b.bubble = { phase: i * 0.63, speed: 0.22 + (i % 5) * 0.08, homeY: b.y };
      this.bubbleGraphics.push(b);
    }
    this.add.rectangle(LEVEL.width / 2, 560, LEVEL.width, 110, 0x020f19, 0.12).setDepth(15);
  }

  createAmbience() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.audioCtx = new Ctx();
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      const filter = this.audioCtx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = 61;
      filter.type = 'lowpass';
      filter.frequency.value = 120;
      gain.gain.value = this.soundOn ? 0.012 : 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      this.ambienceGain = gain;
    } catch {
      // Ignore if AudioContext cannot be created
    }
  }

  resumeAudio() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  playTone(freq = 540, endFreq = freq * 1.35, duration = 0.2, type = 'sine', vol = 0.05) {
    if (!this.audioCtx || !this.soundOn) return;
    this.resumeAudio();
    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  toggleAmbience() {
    this.soundOn = !this.soundOn;
    window.dispatchEvent(new CustomEvent('sound-state', { detail: this.soundOn }));
    if (!this.audioCtx || !this.ambienceGain) return;
    this.resumeAudio();
    this.ambienceGain.gain.setTargetAtTime(this.soundOn ? 0.012 : 0, this.audioCtx.currentTime, 0.08);
  }

  floatingText(x, y, text, color = '#bae6fd') {
    const lbl = this.add.text(x, y - 14, text, {
      fontFamily: 'monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color,
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({
      targets: lbl,
      y: y - 48,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => lbl.destroy(),
    });
  }

  scan() {
    if (!this.started || this.expedition.status === 'GAME_OVER' || this.time.now - this.lastScan < 550) return;
    this.lastScan = this.time.now;
    const target = LEVEL.discoveries
      .filter((d) => !this.expedition.found.includes(d.id))
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y) -
          Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y)
      )[0];

    if (!target || Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y) > 150) {
      this.playTone(340, 520, 0.26, 'sine', 0.04);
      this.pulse(this.player.x, this.player.y, 0x6adfd5, 7);
      if (target) {
        // Show helpful directional ping toward nearest unscanned discovery
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
        const pingX = this.player.x + Math.cos(angle) * 95;
        const pingY = this.player.y + Math.sin(angle) * 95;
        const beacon = this.add.circle(pingX, pingY, 6, target.color, 0.9).setDepth(28);
        this.tweens.add({ targets: beacon, scale: 2.2, alpha: 0, duration: 700, onComplete: () => beacon.destroy() });
      }
      return;
    }

    const result = scanDiscovery(this.expedition, target.id);
    if (!result) return;
    this.discoveryVisuals.find((v) => v.item.id === target.id)?.gem.setFillStyle(0xf4db8a).setScale(1.55);
    this.expedition = result.state;
    this.playTone(580, 960, 0.28, 'triangle', 0.06);
    this.floatingText(target.x, target.y, '+500  +25% O2', '#fef08a');
    this.syncHud();

    let summary = null;
    if (result.complete) {
      summary = computeFinalSummary(this.expedition, this.elapsedSeconds);
      this.saveBestScore(summary.totalScore);
    }

    window.dispatchEvent(
      new CustomEvent('discovery', {
        detail: {
          item: target,
          total: this.expedition.found.length,
          complete: result.complete,
          summary,
        },
      })
    );
    this.pulse(target.x, target.y, target.color, 5.5);
  }

  saveBestScore(score) {
    try {
      const prev = Number(window.localStorage.getItem(BEST_SCORE_KEY) || 0);
      if (score > prev) {
        window.localStorage.setItem(BEST_SCORE_KEY, String(score));
      }
      window.dispatchEvent(new CustomEvent('best-update', { detail: Math.max(prev, score) }));
    } catch {
      // ignore storage errors
    }
  }

  pulse(x, y, color, scale = 5) {
    const ring = this.add.circle(x, y, 18).setStrokeStyle(2, color, 0.9).setDepth(16);
    this.tweens.add({ targets: ring, scale, alpha: 0, duration: 550, onComplete: () => ring.destroy() });
  }

  syncHud() {
    const roundedO2 = Math.round(this.expedition.oxygen);
    if (roundedO2 !== this.lastO2Sent) {
      this.lastO2Sent = roundedO2;
      window.dispatchEvent(new CustomEvent('o2-update', { detail: roundedO2 }));
    }
    if (this.expedition.score !== this.lastScoreSent) {
      this.lastScoreSent = this.expedition.score;
      window.dispatchEvent(new CustomEvent('score-update', { detail: this.expedition.score }));
    }
    if (this.expedition.combo !== this.lastComboSent) {
      this.lastComboSent = this.expedition.combo;
      window.dispatchEvent(new CustomEvent('combo-update', { detail: this.expedition.combo }));
    }
  }

  update(time) {
    const rawDtSec = Math.min(this.game.loop.delta, 40) / 1000;
    const dt = rawDtSec * 60;
    this.playerGlow.setPosition(this.player.x, this.player.y);

    // Animate currents
    for (const st of this.currentStreams) {
      for (const line of st.streaks) {
        line.x += st.cfg.vx * 1.4 * dt;
        if (line.x > st.cfg.x + st.cfg.w / 2) line.x = st.cfg.x - st.cfg.w / 2;
      }
    }

    // Animate air vents & cooldowns
    for (const v of this.ventNodes) {
      v.cooldown = Math.max(0, v.cooldown - rawDtSec);
      v.glow.setAlpha(v.cooldown > 0 ? 0.08 : 0.3);
      for (const b of v.bubbles) {
        b.sprite.y -= 0.9 * dt;
        if (b.sprite.y < v.cfg.y - 140) {
          b.sprite.y = v.cfg.y;
        }
        b.sprite.setAlpha(v.cooldown > 0 ? 0.2 : 0.72);
      }
    }

    // Animate moon jellies
    for (const j of this.jellyNodes) {
      const t = time * 0.001 * j.cfg.speed + j.cfg.phase;
      const nx = j.cfg.x + Math.cos(t * 0.7) * j.cfg.ampX;
      const ny = Phaser.Math.Clamp(j.cfg.y + Math.sin(t) * j.cfg.ampY, 130, 520);
      j.sprite.setPosition(nx, ny);
      j.glow.setPosition(nx, ny);
    }

    if (this.started && (this.expedition.status === 'PLAYING' || this.expedition.status === 'FREE_ROAM')) {
      const isPlaying = this.expedition.status === 'PLAYING';
      if (isPlaying) {
        this.elapsedSeconds += rawDtSec;
      }

      this.invulnTimer = Math.max(0, this.invulnTimer - rawDtSec);
      this.player.setAlpha(this.invulnTimer > 0 && Math.floor(time / 80) % 2 === 0 ? 0.45 : 1);

      let x =
        (this.keys.D.isDown || this.keys.RIGHT.isDown ? 1 : 0) -
        (this.keys.A.isDown || this.keys.LEFT.isDown ? 1 : 0);
      let y =
        (this.keys.S.isDown || this.keys.DOWN.isDown ? 1 : 0) -
        (this.keys.W.isDown || this.keys.UP.isDown ? 1 : 0);

      if (x !== 0 || y !== 0) {
        this.moveTarget = null;
      } else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.player.x;
        const dy = this.moveTarget.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 10) {
          x = dx / distance;
          y = dy / distance;
        } else {
          this.moveTarget = null;
        }
      }

      if (x && y) {
        x *= 0.707;
        y *= 0.707;
      }
      if (Math.abs(x) > 0.05) {
        this.player.setFlipX(x < 0);
      }

      const boosting =
        (this.keys.SPACE.isDown || this.keys.SHIFT.isDown || this.touchBoostActive) &&
        (Math.abs(x) > 0.01 || Math.abs(y) > 0.01) &&
        this.expedition.oxygen > 5;

      const speed = boosting ? 4.4 : 2.65;
      let curVx = 0;
      let curVy = 0;
      for (const st of this.currentStreams) {
        if (
          Math.abs(this.player.x - st.cfg.x) <= st.cfg.w / 2 &&
          Math.abs(this.player.y - st.cfg.y) <= st.cfg.h / 2
        ) {
          curVx += st.cfg.vx;
          curVy += st.cfg.vy;
        }
      }

      this.player.x = Phaser.Math.Clamp(this.player.x + (x * speed + curVx) * dt, 40, LEVEL.width - 40);
      this.player.y = Phaser.Math.Clamp(this.player.y + (y * speed + curVy) * dt, 130, 535);
      this.player.y += Math.sin(time / 400) * 0.16 * dt;
      const tiltTarget = x < 0 ? Math.atan2(y, -x) * -0.14 : Math.atan2(y, x) * 0.14;
      this.player.rotation = Phaser.Math.Linear(this.player.rotation, tiltTarget, 0.1);

      if (boosting && Math.random() < 0.45) {
        const wake = this.add.circle(this.player.x + (this.player.flipX ? 28 : -28), this.player.y + 6, 3, 0xa5f3fc, 0.7).setDepth(18);
        this.tweens.add({ targets: wake, alpha: 0, scale: 2, duration: 320, onComplete: () => wake.destroy() });
      }

      if (isPlaying) {
        // Gentle O2 drain (faster at depth or when boosting)
        const depthFactor = this.player.y > 400 ? 0.5 : 0;
        const drainRate = (boosting ? 6.2 : 2.2) + depthFactor;
        this.expedition = stepExpeditionTimers(this.expedition, rawDtSec, drainRate);

        // Low oxygen warning tone
        if (this.expedition.oxygen > 0 && this.expedition.oxygen < 24) {
          this.o2WarnTimer -= rawDtSec;
          if (this.o2WarnTimer <= 0) {
            this.o2WarnTimer = 1.25;
            this.playTone(280, 220, 0.15, 'triangle', 0.035);
          }
        }
      }

      // Check Pearl pickups
      for (const p of this.pearlNodes) {
        if (p.collected) continue;
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, p.sprite.x, p.sprite.y) < 38) {
          p.collected = true;
          p.sprite.setVisible(false);
          p.glow.setVisible(false);
          const res = collectPearl(this.expedition, p.cfg.id);
          if (res) {
            this.expedition = res.state;
            this.playTone(620 + res.combo * 85, 920 + res.combo * 90, 0.16, 'triangle', 0.05);
            this.floatingText(p.cfg.x, p.cfg.y, `+${res.points}${res.combo > 1 ? ` (${res.combo}x)` : ''}`, '#7dd3fc');
            this.pulse(p.cfg.x, p.cfg.y, 0x7dd3fc, 2.5);
            window.dispatchEvent(new CustomEvent('pearl-update', { detail: this.expedition.pearls.length }));
          }
        }
      }

      // Check Air Vents
      for (const v of this.ventNodes) {
        if (v.cooldown > 0) continue;
        if (Math.abs(this.player.x - v.cfg.x) < 36 && this.player.y > v.cfg.y - 115) {
          v.cooldown = 6.0;
          this.expedition = refillOxygen(this.expedition, 32);
          this.playTone(440, 760, 0.25, 'sine', 0.05);
          this.floatingText(v.cfg.x, v.cfg.y - 45, '+32% O2', '#a5f3fc');
        }
      }

      // Check Jellyfish collisions
      if (isPlaying && this.invulnTimer <= 0) {
        for (const j of this.jellyNodes) {
          if (Phaser.Math.Distance.Between(this.player.x, this.player.y, j.sprite.x, j.sprite.y) < 36) {
            this.invulnTimer = 1.25;
            this.expedition = applyHazardHit(this.expedition, 18);
            this.playTone(190, 95, 0.25, 'sawtooth', 0.06);
            this.cameras.main.shake(180, 0.008);
            this.floatingText(this.player.x, this.player.y, '-18% O2!', '#f87171');
            const pushX = this.player.x < j.sprite.x ? -45 : 45;
            this.player.x = Phaser.Math.Clamp(this.player.x + pushX, 40, LEVEL.width - 40);
            break;
          }
        }
      }

      this.syncHud();
      this.depthText();

      if (isPlaying && this.expedition.status === 'GAME_OVER' && !this.endHandled) {
        this.endHandled = true;
        this.saveBestScore(this.expedition.score);
        this.playTone(220, 110, 0.45, 'sawtooth', 0.06);
        window.dispatchEvent(
          new CustomEvent('expedition-gameover', {
            detail: {
              score: this.expedition.score,
              discoveries: this.expedition.found.length,
              pearls: this.expedition.pearls.length,
            },
          })
        );
      }

      const nearest = LEVEL.discoveries
        .filter((d) => !this.expedition.found.includes(d.id))
        .sort(
          (a, b) =>
            Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y) -
            Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y)
        )[0];
      const inRange = !!nearest && Phaser.Math.Distance.Between(this.player.x, this.player.y, nearest.x, nearest.y) < 150;
      if (inRange !== this.lastScanTarget) {
        this.lastScanTarget = inRange;
        window.dispatchEvent(new CustomEvent('scan-target', { detail: inRange }));
      }
    }

    for (const b of this.bubbleGraphics) {
      b.y -= b.bubble.speed * dt;
      if (b.y < 130) {
        b.y = 560;
        b.x = (b.x + 191) % LEVEL.width;
      }
      b.x += Math.sin(time / 900 + b.bubble.phase) * 0.13 * dt;
    }
    for (const f of this.fishSprites) {
      f.x = f.swim.homeX + Math.sin(time / 1700 + f.swim.phase) * 34;
      f.y = f.swim.homeY + Math.sin(time / 680 + f.swim.phase) * 9;
    }
  }

  depthText() {
    const d = Math.max(62, 88 - Math.round((this.player.y - 130) / 13));
    if (d !== this.lastDepth) {
      this.lastDepth = d;
      window.dispatchEvent(new CustomEvent('depth-update', { detail: d }));
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#061c31',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: false },
  scene: [GardenScene],
});

const $ = (s) => document.querySelector(s);

try {
  $('#hud-best').textContent = String(Number(window.localStorage.getItem(BEST_SCORE_KEY) || 0)).padStart(4, '0');
} catch {
  // ignore
}

$('#begin').addEventListener('click', () => {
  $('#intro').classList.add('dismissed');
  window.dispatchEvent(new Event('begin-descent'));
});
const openHowTo = () => $('#howto-modal').classList.add('visible');
const closeHowTo = () => $('#howto-modal').classList.remove('visible');
$('#howto-open').addEventListener('click', openHowTo);
$('#intro-howto').addEventListener('click', openHowTo);
$('#howto-close').addEventListener('click', closeHowTo);
$('#howto-modal').addEventListener('click', (e) => {
  if (e.target.id === 'howto-modal') closeHowTo();
});
$('#fullscreen').addEventListener('click', () => {
  const el = $('.game-frame');
  if (!document.fullscreenElement) el.requestFullscreen?.();
  else document.exitFullscreen?.();
});
$('#sound-toggle').addEventListener('click', () => {
  window.dispatchEvent(new Event('toggle-ambience'));
});
$('#touch-scan').addEventListener('click', () => window.dispatchEvent(new Event('scan-now')));
const boostBtn = $('#touch-boost');
if (boostBtn) {
  boostBtn.addEventListener('pointerdown', () => window.dispatchEvent(new CustomEvent('touch-boost', { detail: true })));
  boostBtn.addEventListener('pointerup', () => window.dispatchEvent(new CustomEvent('touch-boost', { detail: false })));
  boostBtn.addEventListener('pointerleave', () => window.dispatchEvent(new CustomEvent('touch-boost', { detail: false })));
}

$('#keep-exploring').addEventListener('click', () => {
  $('#complete-banner').classList.remove('visible');
  window.dispatchEvent(new Event('continue-exploring'));
});
$('#restart-expedition').addEventListener('click', () => {
  $('#complete-banner').classList.remove('visible');
  $('#discovery-total').textContent = '00';
  $('#pearl-total').textContent = '00';
  $('#hud-score').textContent = '0000';
  $('#o2-value').textContent = '100%';
  $('#o2-fill').style.width = '100%';
  $('#combo-badge').textContent = '1× COMBO';
  window.dispatchEvent(new Event('restart-expedition'));
});

window.addEventListener('sound-state', (e) => {
  $('#sound-toggle').classList.toggle('muted', !e.detail);
});
window.addEventListener('depth-update', (e) => {
  const formatted = String(e.detail).padStart(3, '0');
  $('#depth-value').textContent = formatted;
  const footerDepth = $('#footer-depth');
  if (footerDepth) footerDepth.textContent = formatted;
  const bar = $('#depth-bar');
  if (bar) bar.style.width = `${Math.min(100, Math.round(((e.detail - 55) / 38) * 100))}%`;
});
window.addEventListener('o2-update', (e) => {
  const fill = $('#o2-fill');
  const val = $('#o2-value');
  const airHud = $('#air-hud');
  if (fill) fill.style.width = `${e.detail}%`;
  if (val) val.textContent = `${e.detail}%`;
  if (airHud) {
    airHud.classList.toggle('low', e.detail <= 35 && e.detail > 18);
    airHud.classList.toggle('critical', e.detail <= 18);
  }
});
window.addEventListener('score-update', (e) => {
  $('#hud-score').textContent = String(e.detail).padStart(4, '0');
});
window.addEventListener('best-update', (e) => {
  $('#hud-best').textContent = String(e.detail).padStart(4, '0');
});
window.addEventListener('pearl-update', (e) => {
  $('#pearl-total').textContent = String(e.detail).padStart(2, '0');
});
window.addEventListener('combo-update', (e) => {
  const badge = $('#combo-badge');
  badge.textContent = `${e.detail}× COMBO`;
  badge.classList.toggle('hot', e.detail > 1);
});
window.addEventListener('scan-target', (e) => $('#scan-prompt').classList.toggle('visible', !!e.detail));
window.addEventListener('discovery', (e) => {
  const { item, total, complete, summary } = e.detail;
  $('#discovery-total').textContent = String(total).padStart(2, '0');
  $('#toast-title').textContent = item.title;
  $('#toast-text').textContent = item.note;
  const toast = $('#toast');
  toast.classList.add('visible');
  clearTimeout(window.__echoesToastTimer);
  window.__echoesToastTimer = setTimeout(() => toast.classList.remove('visible'), 4200);

  if (complete && summary) {
    setTimeout(() => {
      $('#end-kicker').textContent = `EXPEDITION COMPLETE · RANK ${summary.rank}`;
      $('#end-title').textContent = 'All 06 Wonders Mapped';
      $('#end-body').textContent = 'The sunken garden of Nacre has been charted. Dive again to beat your score or keep exploring freely.';
      $('#summary-stats').innerHTML = `
        <div><small>FINAL SCORE</small><b>${summary.totalScore}</b></div>
        <div><small>PEARLS</small><b>${summary.pearls} / 12</b></div>
        <div><small>TIME</small><b>${summary.elapsedSeconds}s</b></div>
        <div><small>O2 BONUS</small><b>+${summary.o2Bonus}</b></div>
      `;
      $('#keep-exploring').style.display = '';
      $('#complete-banner').classList.add('visible');
    }, 1400);
  }
});
window.addEventListener('expedition-gameover', (e) => {
  const d = e.detail;
  $('#end-kicker').textContent = 'OXYGEN DEPLETED';
  $('#end-title').textContent = 'Emergency Ascent';
  $('#end-body').textContent = 'Your reserve tank ran dry before mapping all 6 discoveries. Ride bubble vents to replenish O2!';
  $('#summary-stats').innerHTML = `
    <div><small>SCORE</small><b>${d.score}</b></div>
    <div><small>DISCOVERIES</small><b>${d.discoveries} / 6</b></div>
    <div><small>PEARLS</small><b>${d.pearls} / 12</b></div>
    <div><small>STATUS</small><b>SURFACED</b></div>
  `;
  $('#keep-exploring').style.display = 'none';
  $('#complete-banner').classList.add('visible');
});
