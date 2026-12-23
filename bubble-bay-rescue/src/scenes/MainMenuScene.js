import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { uiOverlay } from '../ui/UiOverlay.js';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
    this.progress = new ProgressManager();
  }

  create() {
    uiOverlay.clearHud();
    uiOverlay.closeModal();
    audioManager.attachScene(this);
    audioManager.playBgm('bgm_menu');
    this.progress = new ProgressManager();

    // 100% cohesive 16-bit Ansimuz Underwater Diving parallax layers!
    this.bgLayer = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH / 3, GAME_HEIGHT / 3, 'px_bg').setScale(3);
    this.midLayer = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'px_mid').setScale(2);

    if (!this.anims.exists('menu_px_swim')) {
      this.anims.create({
        key: 'menu_px_swim',
        frames: this.anims.generateFrameNumbers('px_player_swim', { start: 0, end: 6 }),
        frameRate: 9,
        repeat: -1,
      });
    }
    if (!this.anims.exists('menu_px_fish')) {
      this.anims.create({
        key: 'menu_px_fish',
        frames: this.anims.generateFrameNumbers('px_fish', { start: 0, end: 3 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!this.anims.exists('menu_px_dart')) {
      this.anims.create({
        key: 'menu_px_dart',
        frames: this.anims.generateFrameNumbers('px_fish_dart', { start: 0, end: 3 }),
        frameRate: 9,
        repeat: -1,
      });
    }
    if (!this.anims.exists('menu_px_bubbles')) {
      this.anims.create({
        key: 'menu_px_bubbles',
        frames: this.anims.generateFrameNumbers('px_bubbles', { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }

    // Animated pixel fish schools
    const schoolDefs = [
      { key: 'px_fish', anim: 'menu_px_fish', y: 170, speed: 52, dir: 1, tint: 0xffa94d, s: 2.0 },
      { key: 'px_fish_dart', anim: 'menu_px_dart', y: 260, speed: 78, dir: -1, tint: 0x72efdd, s: 2.0 },
      { key: 'px_fish', anim: 'menu_px_fish', y: 470, speed: 58, dir: 1, tint: 0xff87ab, s: 2.1 },
      { key: 'px_fish_dart', anim: 'menu_px_dart', y: 540, speed: 68, dir: -1, tint: 0xffe066, s: 1.9 },
    ];
    this.bgFish = schoolDefs.map((f, i) => {
      const sp = this.add.sprite(180 + i * 260, f.y, f.key, 0).setScale(f.s).setTint(f.tint).setFlipX(f.dir < 0);
      sp.play(f.anim);
      return { sp, ...f, baseY: f.y, phase: i * 1.4 };
    });

    // Animated 16-bit Pixel Diver swimming gracefully on left!
    this.hero = this.add.sprite(290, 390, 'px_player_swim', 0).setScale(2.5);
    this.hero.play('menu_px_swim');
    this.tweens.add({
      targets: this.hero,
      y: 356,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Pixel rising bubbles
    this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => {
        const bx = Phaser.Math.Between(60, GAME_WIDTH - 60);
        const b = this.add.sprite(bx, GAME_HEIGHT + 20, 'px_bubbles', 0).setScale(1.6).setAlpha(0.75);
        b.play('menu_px_bubbles');
        this.tweens.add({
          targets: b,
          y: -40,
          alpha: 0,
          duration: Phaser.Math.Between(4200, 6400),
          onComplete: () => b.destroy(),
        });
      },
    });

    // Crisp 16-bit Arcade Title
    this.add
      .text(GAME_WIDTH / 2 + 90, 178, 'BUBBLE BAY\nRESCUE', {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '74px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#0a2033',
        strokeThickness: 12,
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2 + 90, 278, '16-BIT UNDERWATER MATH ADVENTURE', {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#9ef5ff',
        stroke: '#0a2033',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const startLvl = Math.min(12, this.progress.data.unlockedLevel || 1);
    this.makePixelButton(GAME_WIDTH / 2 + 90, 380, 270, 64, 'PLAY GAME', 0xffc83d, '#0a2033', () => {
      this.scene.start('GameScene', { levelId: startLvl });
    });

    this.makePixelButton(GAME_WIDTH / 2 + 90, 462, 270, 52, 'SELECT LEVEL', 0x226880, '#e6fbff', () => {
      this.scene.start('LevelSelectScene');
    });

    // Bottom corner controls
    this.makeCornerBtn(GAME_WIDTH - 220, GAME_HEIGHT - 42, 'SETTINGS', () => {
      uiOverlay.openSettingsModal({ onResetProgress: () => this.progress.resetAll() });
    });
    this.makeCornerBtn(GAME_WIDTH - 96, GAME_HEIGHT - 42, 'FULLSCREEN', () => {
      uiOverlay.toggleFullscreen();
    });

    const totalStars = this.progress.getTotalStars();
    this.add
      .text(32, GAME_HEIGHT - 42, `STARS: ${totalStars}/36   |   MOVE: WASD / ARROWS / CLICK`, {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#e6fbff',
        stroke: '#0a2033',
        strokeThickness: 4,
      })
      .setOrigin(0, 0.5);
  }

  makePixelButton(x, y, w, h, label, fill, textColor, onClick) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(0x0a2033, 1);
      g.fillRect(-w / 2, -h / 2 + 6, w, h);
      g.fillStyle(hover ? 0xffe885 : fill, 1);
      g.fillRect(-w / 2, -h / 2, w, h);
      g.lineStyle(4, 0x0a2033, 1);
      g.strokeRect(-w / 2, -h / 2, w, h);
      g.fillStyle(0xffffff, 0.25);
      g.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 8);
    };
    draw();
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: h >= 60 ? '24px' : '19px',
        fontStyle: 'bold',
        color: textColor,
      })
      .setOrigin(0.5);
    c.add([g, txt]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { draw(true); c.setScale(1.03); });
    c.on('pointerout', () => { draw(false); c.setScale(1); });
    c.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  makeCornerBtn(x, y, label, onClick) {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#9ef5ff',
        backgroundColor: '#0f2940',
        padding: { x: 12, y: 7 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    txt.on('pointerover', () => txt.setColor('#ffe066'));
    txt.on('pointerout', () => txt.setColor('#9ef5ff'));
    txt.on('pointerup', () => { audioManager.unlock(); audioManager.playSfx('click'); onClick(); });
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.bgLayer.tilePositionX += dt * 8;
    this.midLayer.tilePositionX += dt * 22;
    this.bgFish.forEach((f) => {
      f.sp.x += f.dir * f.speed * dt;
      f.sp.y = f.baseY + Math.sin(time * 0.002 + f.phase) * 14;
      if (f.dir > 0 && f.sp.x > GAME_WIDTH + 60) f.sp.x = -60;
      if (f.dir < 0 && f.sp.x < -60) f.sp.x = GAME_WIDTH + 60;
    });
  }
}
