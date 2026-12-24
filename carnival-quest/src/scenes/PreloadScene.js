import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { generateCarnivalTextures } from '../config/textureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload() {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1b0d33, 0x1b0d33, 0x6b2154, 0x6b2154, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'CARNIVAL QUEST', {
      fontFamily: '"Bungee", Georgia, serif', fontSize: '48px',
      color: '#ffe066', stroke: '#1b0b26', strokeThickness: 10,
    }).setOrigin(0.5);

    ['click', 'bubble', 'pearl', 'switch', 'correct', 'wrong', 'complete'].forEach((s) => {
      this.load.audio(`sfx_${s}`, `assets/audio/sfx/${s}.ogg`);
    });

    // Real CC0 Kenney UI Pack: Adventure Curtain Banners + Fantasy UI Borders (Ornate Fairground UI!)
    this.load.image('cq_curtain', 'assets/ui/banner_curtain.png');
    this.load.image('cq_hanging', 'assets/ui/banner_hanging.png');
    this.load.image('cq_btn_crimson', 'assets/ui/btn_crimson.png');
    this.load.image('cq_btn_brass', 'assets/ui/btn_brass.png');
    this.load.image('cq_btn_silver', 'assets/ui/btn_silver.png');
    this.load.image('cq_panel_ornate', 'assets/ui/panel_ornate.png');
    this.load.image('cq_border_ornate', 'assets/ui/border_ornate.png');
    this.load.image('cq_panel_ticket', 'assets/ui/panel_ticket.png');

    this.load.spritesheet('px_hero', 'assets/pixel/hero.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('px_npc', 'assets/pixel/npc.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    generateCarnivalTextures(this);
    const go = () => {
      const q = Number(new URLSearchParams(window.location.search).get('ride'));
      if (q >= 1 && q <= 8) this.scene.start('GameScene', { levelId: q });
      else this.scene.start('MainMenuScene');
    };
    if (document.fonts && document.fonts.ready) {
      Promise.race([
        Promise.all([document.fonts.load('400 36px "Bungee"'), document.fonts.load('800 20px "Nunito"')]),
        new Promise((r) => setTimeout(r, 650)),
      ]).finally(go);
    } else {
      go();
    }
  }
}
