export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const CUSTOMERS = {
  farmer: { npcRow: 0, name: 'Ben', tint: 0xffffff },
  maya: { npcRow: 1, name: 'Maya', tint: 0xffffff },
  sunny: { npcRow: 2, name: 'Sunny', tint: 0xffffff },
  leo: { npcRow: 3, name: 'Leo', tint: 0xffffff },
};

// Exact 18x18 frame indices from Kenney Pixel Platformer Food Expansion (16 cols x 7 rows)
export const FOOD_FRAMES = {
  donutPlain: 13,
  donutPink: 14,
  donutChoco: 15,
  cupcake: 108,
  whipCupcake: 107,
  berry: 25,
  lollipop: 8,
  orangePop: 9,
  mug: 89,
  pieSlice: 105,
  pizzaSlice: 106,
  candle: 80,
};

export const CHAPTERS = [
  { id: 'morning', name: 'Bakery Counter', topic: 'Counting +1 & +5', levels: [1, 2], accent: '#ff7e95' },
  { id: 'fractions', name: 'Cake Slicer', topic: 'Halves & Quarters', levels: [3, 4], accent: '#6ee2b8' },
  { id: 'mixing', name: 'Hearth Mixing', topic: 'Addition & Missing ?', levels: [5, 6], accent: '#ffd166' },
  { id: 'rush', name: 'Master Kitchen', topic: 'Compare & Rush Mix', levels: [7, 8], accent: '#8ecae6' },
];
