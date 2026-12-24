import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { generateToyTextures } from '../config/textureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload() {
    const bg = this.add.graphics();
    bg.fillStyle(0x1c1917, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'TOYBOX TROUBLE', {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '52px', fontStyle: 'bold',
      color: '#f59e0b', stroke: '#0c0a09', strokeThickness: 8,
    }).setOrigin(0.5);

    ['click', 'bubble', 'pearl', 'switch', 'correct', 'wrong', 'complete'].forEach((s) => {
      this.load.audio(`sfx_${s}`, `assets/audio/sfx/${s}.ogg`);
    });

    // Real CC0 Kenney UI Pack: Sci-Fi riveted metallic plates & glossy telemetry bars
    this.load.image('sf_panel_blue', 'assets/ui/panel_scifi_blue.png');
    this.load.image('sf_panel_yellow', 'assets/ui/panel_scifi_yellow.png');
    this.load.image('sf_panel_green', 'assets/ui/panel_scifi_green.png');
    this.load.image('sf_panel_red', 'assets/ui/panel_scifi_red.png');
    this.load.image('sf_panel_grey', 'assets/ui/panel_scifi_grey.png');
    this.load.image('sf_btn_blue', 'assets/ui/btn_scifi_blue.png');
    this.load.image('sf_btn_yellow', 'assets/ui/btn_scifi_yellow.png');
    this.load.image('sf_btn_green', 'assets/ui/btn_scifi_green.png');
    this.load.image('sf_btn_red', 'assets/ui/btn_scifi_red.png');
    this.load.image('sf_bar_blue', 'assets/ui/bar_blue.png');

    this.load.spritesheet('px_hero', 'assets/pixel/hero.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('px_npc', 'assets/pixel/npc.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    generateToyTextures(this);
    const go = () => {
      const q = Number(new URLSearchParams(window.location.search).get('order'));
      if (q >= 1 && q <= 8) this.scene.start('GameScene', { levelId: q });
      else this.scene.start('MainMenuScene');
    };
    if (document.fonts && document.fonts.ready) {
      Promise.race([document.fonts.load('700 32px "Chakra Petch"'), new Promise((r) => setTimeout(r, 600))]).finally(go);
    } else {
      go();
    }
  }
}
