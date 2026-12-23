export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const REGIONS = [
  {
    id: 'coral-gardens',
    index: 0,
    name: 'Coral Gardens',
    topic: 'Counting & Numbers',
    bgm: 'bgm_explore',
    waterTop: 0x4ad8e8,
    waterMid: 0x1fa3c9,
    waterBottom: 0x0f628a,
    accentHex: '#ff7d7d',
    badgeBg: '#fff2d6',
    terrainStyle: 'sand',
    levels: [1, 2, 3],
  },
  {
    id: 'bubble-caves',
    index: 1,
    name: 'Bubble Caves',
    topic: 'Comparing & Ordering',
    bgm: 'bgm_caves',
    waterTop: 0x3ab0d9,
    waterMid: 0x1b74a8,
    waterBottom: 0x0d426e,
    accentHex: '#63d2c6',
    badgeBg: '#e4f7f5',
    terrainStyle: 'dirt',
    levels: [4, 5, 6],
  },
  {
    id: 'sunken-ship',
    index: 2,
    name: 'Sunken Ship',
    topic: 'Addition',
    bgm: 'bgm_explore',
    waterTop: 0x3ec2c9,
    waterMid: 0x1d8099,
    waterBottom: 0x134a66,
    accentHex: '#f6b94c',
    badgeBg: '#fff4dc',
    terrainStyle: 'dirt',
    levels: [7, 8, 9],
  },
  {
    id: 'deep-reef',
    index: 3,
    name: 'The Deep Reef',
    topic: 'Subtraction & Mastery',
    bgm: 'bgm_menu',
    waterTop: 0x3898d8,
    waterMid: 0x1d5ca3,
    waterBottom: 0x10336b,
    accentHex: '#ff8da1',
    badgeBg: '#fcebf0',
    terrainStyle: 'sand',
    levels: [10, 11, 12],
  },
];

export const CREATURE_SPECIES = {
  clownfish: { key: 'fish_orange', name: 'Pip the Clownfish' },
  blueTang: { key: 'fish_blue', name: 'Bloop the Blue Tang' },
  greenFish: { key: 'fish_green', name: 'Kelp the Reef Fish' },
  pinkFish: { key: 'fish_pink', name: 'Coral the Pink Fish' },
  redSnapper: { key: 'fish_red', name: 'Ruby the Snapper' },
  eel: { key: 'fish_grey', name: 'Wiggle the Silver Eel' },
  turtle: { key: 'turtle_friend', name: 'Captain Shellby' },
};

export const PLAYER_CONFIG = {
  speed: 255,
  drag: 460,
  accel: 1250,
  invulnMs: 1200,
  interactRadius: 96,
};
