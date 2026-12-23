import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';
import { generateGameTextures } from '../config/textureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload() {
    // Tropical turquoise loading canvas
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x4ad8e8, 0x4ad8e8, 0x0f628a, 0x0f628a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 54, 'Bubble Bay Rescue', {
        fontFamily: 'Trebuchet MS, Comic Sans MS, sans-serif',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#fff8e6',
        stroke: '#163b50',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const barBg = this.add.graphics();
    barBg.fillStyle(0x163b50, 1);
    barBg.fillRoundedRect(GAME_WIDTH / 2 - 190, GAME_HEIGHT / 2 + 8, 380, 26, 13);

    const barFill = this.add.graphics();
    const pctText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 54, 'Diving into Bubble Bay... 0%', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fff8e6',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val) => {
      barFill.clear();
      barFill.fillStyle(0xffd166, 1);
      barFill.fillRoundedRect(
        GAME_WIDTH / 2 - 184,
        GAME_HEIGHT / 2 + 13,
        Math.max(12, 368 * val),
        16,
        8
      );
      pctText.setText(`Diving into Bubble Bay... ${Math.round(val * 100)}%`);
    });

    // Ansimuz 16-bit Underwater Diving CC0 Pixel Art Pack
    this.load.image('px_bg', 'assets/pixel/background.png');
    this.load.image('px_mid', 'assets/pixel/midground.png');
    this.load.image('px_mine', 'assets/pixel/mine.png');
    this.load.image('px_mine_small', 'assets/pixel/mine-small.png');
    this.load.spritesheet('px_player_idle', 'assets/pixel/player-idle.png', { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('px_player_swim', 'assets/pixel/player-swiming.png', { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('px_player_fast', 'assets/pixel/player-fast.png', { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('px_player_hurt', 'assets/pixel/player-hurt.png', { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('px_fish', 'assets/pixel/fish.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('px_fish_big', 'assets/pixel/fish-big.png', { frameWidth: 54, frameHeight: 49 });
    this.load.spritesheet('px_fish_dart', 'assets/pixel/fish-dart.png', { frameWidth: 39, frameHeight: 20 });
    this.load.spritesheet('px_bubbles', 'assets/pixel/bubbles.png', { frameWidth: 23, frameHeight: 40 });
    this.load.spritesheet('px_pop', 'assets/pixel/enemy-death.png', { frameWidth: 52, frameHeight: 53 });

    // Kenney Fish Pack — Sea Creatures
    const fishMap = {
      fish_blue: 'assets/characters/fish_blue_outline.png',
      fish_orange: 'assets/characters/fish_orange_outline.png',
      fish_pink: 'assets/characters/fish_pink_outline.png',
      fish_green: 'assets/characters/fish_green_outline.png',
      fish_red: 'assets/characters/fish_red_outline.png',
      fish_brown: 'assets/characters/fish_brown_outline.png',
      fish_grey: 'assets/characters/fish_grey_outline.png',
    };
    Object.entries(fishMap).forEach(([k, p]) => this.load.image(k, p));

    // Kenney Fish Pack — Environment & Parallax
    const envFiles = [
      'terrain_sand_a',
      'terrain_sand_b',
      'terrain_sand_c',
      'terrain_sand_d',
      'terrain_sand_top_a_outline',
      'terrain_sand_top_b_outline',
      'terrain_sand_top_c_outline',
      'terrain_sand_top_e_outline',
      'terrain_dirt_a',
      'terrain_dirt_b',
      'terrain_dirt_top_a_outline',
      'terrain_dirt_top_b_outline',
      'terrain_dirt_top_e_outline',
      'rock_a_outline',
      'rock_b_outline',
      'seaweed_green_a_outline',
      'seaweed_green_b_outline',
      'seaweed_green_c_outline',
      'seaweed_green_d_outline',
      'seaweed_pink_a_outline',
      'seaweed_pink_b_outline',
      'seaweed_pink_c_outline',
      'seaweed_pink_d_outline',
      'seaweed_orange_a_outline',
      'seaweed_orange_b_outline',
      'seaweed_grass_a_outline',
      'seaweed_grass_b_outline',
      'background_terrain',
      'background_terrain_top',
      'background_rock_a',
      'background_rock_b',
      'background_seaweed_a',
      'background_seaweed_b',
      'background_seaweed_c',
      'background_seaweed_e',
      'background_seaweed_g',
    ];
    envFiles.forEach((name) => {
      const key = name.replace('_outline', '');
      this.load.image(key, `assets/environments/${name}.png`);
    });

    // Bubbles
    this.load.image('bubble_a', 'assets/objects/bubble_a.png');
    this.load.image('bubble_b', 'assets/objects/bubble_b.png');
    this.load.image('bubble_c', 'assets/objects/bubble_c.png');

    // Audio SFX (Kenney CC0 — lightweight OGGs; BGM streams via HTMLAudio in AudioManager for instant load)
    const sfx = [
      'click',
      'swim',
      'pearl',
      'bubble',
      'gate',
      'switch',
      'correct',
      'wrong',
      'rescue',
      'complete',
    ];
    sfx.forEach((s) => this.load.audio(`sfx_${s}`, `assets/audio/sfx/${s}.ogg`));
  }

  create() {
    generateGameTextures(this);
    const qLevel = Number(new URLSearchParams(window.location.search).get('level'));
    if (qLevel >= 1 && qLevel <= 12) {
      this.scene.start('GameScene', { levelId: qLevel });
    } else {
      this.scene.start('MainMenuScene');
    }
  }
}
