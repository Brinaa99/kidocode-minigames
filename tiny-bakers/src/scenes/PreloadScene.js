import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { generateBakeryTextures } from '../config/textureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload() {
    const bg = this.add.graphics();
    bg.fillStyle(0x2d1b14, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16, 'TINY BAKERS', {
        fontFamily: '"Pixelify Sans", "Trebuchet MS", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#1a0c08',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 38, 'Warming up the brick ovens...', {
        fontFamily: '"Pixelify Sans", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f4dec0',
      })
      .setOrigin(0.5);

    ['click', 'bubble', 'pearl', 'switch', 'correct', 'wrong', 'complete'].forEach((s) => {
      this.load.audio(`sfx_${s}`, `assets/audio/sfx/${s}.ogg`);
    });

    // Real CC0 Pixel Art World & Character Sheets
    this.load.image('px_sky', 'assets/pixel/sky.png');
    this.load.image('px_clouds', 'assets/pixel/clouds.png');
    this.load.image('px_town', 'assets/pixel/town_mid.png');
    this.load.spritesheet('px_hero', 'assets/pixel/hero.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('px_npc', 'assets/pixel/npc.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('px_food', 'assets/pixel/food_sheet.png', { frameWidth: 18, frameHeight: 18 });
    this.load.spritesheet('px_tiny_town', 'assets/pixel/town_sheet.png', { frameWidth: 16, frameHeight: 16 });

    // Real CC0 Kenney UI Pack: Pixel Adventure sprites (9-slice panels, wooden buttons, ribbons & medallions)
    this.load.image('ui_cream', 'assets/ui/panel_cream.png');
    this.load.image('ui_wood', 'assets/ui/panel_wood.png');
    this.load.image('ui_wood_btn', 'assets/ui/btn_wood_iron.png');
    this.load.image('ui_parchment', 'assets/ui/panel_parchment_iron.png');
    this.load.image('ui_red_btn', 'assets/ui/btn_red_slate.png');
    this.load.image('ui_green_btn', 'assets/ui/btn_green_slate.png');
    this.load.image('ui_blue_btn', 'assets/ui/btn_blue_slate.png');
    this.load.image('ui_round_cream', 'assets/ui/badge_round_cream.png');
    this.load.image('ui_round_wood', 'assets/ui/badge_round_wood.png');
    this.load.image('ui_ribbon_red', 'assets/ui/ribbon_red.png');
  }

  create() {
    generateBakeryTextures(this);
    const go = () => {
      const qDay = Number(new URLSearchParams(window.location.search).get('day'));
      if (qDay >= 1 && qDay <= 8) {
        this.scene.start('GameScene', { levelId: qDay });
      } else {
        this.scene.start('MainMenuScene');
      }
    };
    // Ensure Google Font Pixelify Sans is ready before drawing Phaser text (with 600ms timeout fallback)
    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.load('700 32px "Pixelify Sans"'),
        new Promise((r) => setTimeout(r, 600)),
      ]).finally(go);
    } else {
      go();
    }
  }
}
