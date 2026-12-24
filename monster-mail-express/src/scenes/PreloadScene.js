import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { generateMailTextures } from '../config/textureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload() {
    const bg = this.add.graphics();
    bg.fillStyle(0x1e3a5f, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'MONSTER MAIL EXPRESS', {
      fontFamily: '"Fredoka", "Trebuchet MS", sans-serif', fontSize: '48px', fontStyle: 'bold',
      color: '#ffffff', stroke: '#0f172a', strokeThickness: 8,
    }).setOrigin(0.5);

    ['click', 'bubble', 'pearl', 'switch', 'correct', 'wrong', 'complete'].forEach((s) => {
      this.load.audio(`sfx_${s}`, `assets/audio/sfx/${s}.ogg`);
    });

    // Real Kenney Glossy Modern UI Pack (CC0)
    this.load.image('ui_btn_blue', 'assets/ui/btn_blue.png');
    this.load.image('ui_btn_yellow', 'assets/ui/btn_yellow.png');
    this.load.image('ui_btn_green', 'assets/ui/btn_green.png');
    this.load.image('ui_btn_red', 'assets/ui/btn_red.png');
    this.load.image('ui_btn_grey', 'assets/ui/btn_grey.png');
    this.load.image('ui_panel_white', 'assets/ui/panel_white.png');
    this.load.image('ui_panel_blue', 'assets/ui/panel_blue.png');
    this.load.image('ui_star_gold', 'assets/ui/star_gold.png');
    this.load.image('ui_star_grey', 'assets/ui/star_grey.png');

    // Town sprites
    this.load.spritesheet('px_hero', 'assets/pixel/hero.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('px_npc', 'assets/pixel/npc.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    generateMailTextures(this);
    const go = () => {
      const q = Number(new URLSearchParams(window.location.search).get('route'));
      if (q >= 1 && q <= 8) this.scene.start('GameScene', { levelId: q });
      else this.scene.start('MainMenuScene');
    };
    if (document.fonts && document.fonts.ready) {
      Promise.race([document.fonts.load('700 32px "Fredoka"'), new Promise((r) => setTimeout(r, 600))]).finally(go);
    } else {
      go();
    }
  }
}
