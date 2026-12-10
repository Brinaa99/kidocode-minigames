/**
 * 3 Progressive Hand-Crafted Platformer Stages for Skyhop Heroes.
 * Legend:
 *  '#' = ground / grass-top solid tile
 *  'D' = dirt fill solid tile
 *  '=' = floating wood bridge / cloud platform
 *  'P' = player spawn
 *  'F' = goal flag
 *  'o' = spinning gold coin
 *  'G' = blue diamond gem
 *  'H' = heart pickup
 *  'K' = gold key
 *  'L' = locked keyhole gate (opens when player has key)
 *  'S' = spring launch pad
 *  '^' = floor spikes
 *  'B' = patrolling blue crawler bot
 *  'R' = patrolling red spike bot
 *  'W' = flying winged bat
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Sunlit Meadow',
    subtitle: 'Stage 01 · Run, Double-Jump & Stomp',
    skyColor: '#d7f3f7',
    bgTheme: 'sky',
    requiresKey: false,
    rows: [
      '............................................',
      '............................................',
      '...................................o.o......',
      '.........................o..G.....=====.....',
      '..................o.....=====...............',
      '...........o..o..===...............o....F...',
      '......o...======......o.....o..H..======#...',
      '..P..===.........S...===...======..######...',
      '#######..#####..###..###....................',
      'DDDDDDD..DDDDD..DDD..DDD....................',
    ],
    // Also place enemies cleanly on ground/platforms
    enemies: [
      { type: 'blue', tx: 10, ty: 7, minX: 9, maxX: 13 },
      { type: 'blue', tx: 29, ty: 5, minX: 27, maxX: 32 },
      { type: 'bat', tx: 21, ty: 3, minY: 2, maxY: 5 },
    ],
  },
  {
    id: 2,
    name: 'Amber Canyon',
    subtitle: 'Stage 02 · Find the Key & Unlock the Gate',
    skyColor: '#fde6bd',
    bgTheme: 'sunset',
    requiresKey: true,
    rows: [
      '..................................#.............',
      '..................................#.............',
      '....................o..K..o.......#.............',
      '...................=========......#...o..G......',
      '..........o..G....................#..=====......',
      '.........======..........o..o.....L.............',
      '.....o............S.....======....L......F......',
      '..P.===..o..B....===.............===...=====....',
      '#######..#####...###....######...###...#####....',
      'DDDDDDD..DDDDD...DDD....DDDDDD...DDD...DDDDD....',
    ],
    enemies: [
      { type: 'blue', tx: 11, ty: 7, minX: 9, maxX: 13 },
      { type: 'red', tx: 26, ty: 7, minX: 24, maxX: 29 },
      { type: 'bat', tx: 19, ty: 5, minY: 3, maxY: 6 },
      { type: 'bat', tx: 31, ty: 4, minY: 2, maxY: 6 },
    ],
  },
  {
    id: 3,
    name: 'Emerald Citadel',
    subtitle: 'Stage 03 · Springs, Spikes & Sky Bats',
    skyColor: '#a7f3d0',
    bgTheme: 'forest',
    requiresKey: true,
    rows: [
      '........................................#...........',
      '........................................#...........',
      '..............................o..K..o...#...........',
      '..............o..G...........=========..#...o..G....',
      '.............======.....................#..=====....',
      '.......o............o..H..o.............L...........',
      '..P...===....S.....========......S......L.....F.....',
      '#####.###...###...###....###....###....===..=====...',
      'DDDDD.DDD^^^DDD^^^DDD^^^^DDD^^^^DDD....###..#####...',
      'DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....DDD..DDDDD...',
    ],
    enemies: [
      { type: 'red', tx: 21, ty: 5, minX: 19, maxX: 24 },
      { type: 'bat', tx: 14, ty: 2, minY: 1, maxY: 4 },
      { type: 'bat', tx: 28, ty: 3, minY: 1, maxY: 5 },
      { type: 'blue', tx: 46, ty: 6, minX: 44, maxX: 48 },
    ],
  },
];

export function getLevel(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
