import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { audioManager } from '../systems/AudioManager.js';
import { uiOverlay } from '../ui/UiOverlay.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.levelId = data?.levelId || 1;
  }

  create() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b324a, 0.55);

    const panel = this.add.graphics();
    const w = 360;
    const h = 380;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    panel.fillStyle(0x163b50, 1);
    panel.fillRoundedRect(x, y + 8, w, h, 26);
    panel.fillStyle(0xfff8e6, 1);
    panel.fillRoundedRect(x, y, w, h, 26);
    panel.lineStyle(5, 0x163b50, 1);
    panel.strokeRoundedRect(x, y, w, h, 26);

    this.add
      .text(GAME_WIDTH / 2, y + 48, 'Game Paused', {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#163b50',
      })
      .setOrigin(0.5);

    this.makeBtn(GAME_WIDTH / 2, y + 124, 'Resume', 0x53d99f, () => this.resumeGame());
    this.makeBtn(GAME_WIDTH / 2, y + 190, 'Restart Level', 0xffd166, () => {
      this.scene.stop('GameScene');
      this.scene.stop();
      this.scene.start('GameScene', { levelId: this.levelId });
    });
    this.makeBtn(GAME_WIDTH / 2, y + 256, 'Settings', 0xfff0c2, () => {
      uiOverlay.openSettingsModal();
    });
    this.makeBtn(GAME_WIDTH / 2, y + 322, 'Main Menu', 0xff8577, () => {
      uiOverlay.clearHud();
      this.scene.stop('GameScene');
      this.scene.stop();
      this.scene.start('MainMenuScene');
    });

    this.input.keyboard.once('keydown-ESC', () => this.resumeGame());
  }

  resumeGame() {
    audioManager.playSfx('click');
    this.scene.resume('GameScene');
    this.scene.stop();
  }

  makeBtn(x, y, label, fill, onClick) {
    const w = 246;
    const h = 50;
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(0x163b50, 1);
      g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 16);
      g.fillStyle(hover ? 0xffe89e : fill, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      g.lineStyle(3, 0x163b50, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    };
    draw();
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#163b50',
      })
      .setOrigin(0.5);
    c.add([g, txt]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => draw(false));
    c.on('pointerup', () => {
      audioManager.playSfx('click');
      onClick();
    });
  }
}
