/**
 * Level configuration and 10-sector factory campaign blueprint.
 * Phase 1 ships Sector 01 fully playable; Sectors 02–10 are planned roadmap
 * nodes shown as locked on the factory schematic map.
 */

import { PHASE1_COMMAND_ORDER } from './commands.js';

export const DIRECTIONS = Object.freeze({
  NORTH: 'NORTH',
  EAST: 'EAST',
  SOUTH: 'SOUTH',
  WEST: 'WEST',
});

export const TILE_TYPES = Object.freeze({
  FLOOR: 'FLOOR',
  WALL: 'WALL',
  CRATE: 'CRATE',
  CONVEYOR: 'CONVEYOR',
  DELIVERY: 'DELIVERY',
});

export const LEVEL_1 = {
  id: 1,
  code: 'SEC-01',
  name: 'First Spark',
  concept: 'Sequencing & Conveyors',
  unlockedByDefault: true,
  implemented: true,
  cols: 7,
  rows: 5,
  maxCommands: 18,
  parCommands: 8,
  starThresholds: {
    three: 8,
    two: 11,
  },
  objectiveText: 'Pick up the Energy Cell and deliver it to the Recharge Pad.',
  hintText: 'Tip: Stepping onto the yellow belt slides Unit-01 one extra tile East!',
  allowedCommands: [...PHASE1_COMMAND_ORDER],
  start: {
    x: 1,
    y: 3,
    dir: DIRECTIONS.EAST,
  },
  collectibles: [
    {
      id: 'cell_alpha',
      kind: 'energy_cell',
      label: 'Energy Cell',
      x: 3,
      y: 3,
    },
  ],
  delivery: {
    x: 5,
    y: 1,
    requiredCount: 1,
  },
  // 7x5 tile layout:
  // '#' = steel wall, 'C' = metal crate obstacle, '.' = floor, '>' = east conveyor, 'D' = delivery station
  layout: [
    '#######',
    '#..#.D#',
    '#..C..#',
    '#S>...#',
    '#######',
  ],
  // Decorative props placed on non-walkable outer wall cells
  decorations: [
    { x: 0, y: 0, sprite: 'control_panel' },
    { x: 1, y: 0, sprite: 'monitor' },
    { x: 5, y: 0, sprite: 'alarm_light_on', animated: 'alarm' },
    { x: 6, y: 0, sprite: 'generator' },
    { x: 0, y: 2, sprite: 'vent_fan', spin: true },
    { x: 6, y: 3, sprite: 'prop_toolbox' },
    { x: 2, y: 4, sprite: 'gear_large', spin: true },
    { x: 4, y: 4, sprite: 'warning_sign' },
  ],
};

/**
 * Full 10-level factory campaign roadmap for the Level Select schematic.
 * Levels 2–10 remain locked in Phase 1 and display planned automation concepts.
 */
export const CAMPAIGN_SECTORS = [
  LEVEL_1,
  {
    id: 2,
    code: 'SEC-02',
    name: 'Conveyor Drift',
    concept: 'Multi-Belt Routing',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Navigate cross-flowing assembly belts without drifting into crates.',
    parCommands: 12,
    mapPos: { x: 0.22, y: 0.62 },
  },
  {
    id: 3,
    code: 'SEC-03',
    name: 'Dual Core',
    concept: 'Multi-Step Sequencing',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Gather two power batteries and route both to twin assembly docks.',
    parCommands: 15,
    mapPos: { x: 0.32, y: 0.36 },
  },
  {
    id: 4,
    code: 'SEC-04',
    name: 'Gatekeeper',
    concept: 'Switches & Doors',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Trigger floor pressure plates to unseal blast doors.',
    parCommands: 14,
    mapPos: { x: 0.42, y: 0.68 },
  },
  {
    id: 5,
    code: 'SEC-05',
    name: 'Loop Line',
    concept: 'Repeat Loops',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Compress long corridor runs using Repeat(N) instruction blocks.',
    parCommands: 8,
    mapPos: { x: 0.52, y: 0.42 },
  },
  {
    id: 6,
    code: 'SEC-06',
    name: 'Sensor Switch',
    concept: 'Conditional Checks',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Use front obstacle sensors to adapt to shifting factory barriers.',
    parCommands: 10,
    mapPos: { x: 0.61, y: 0.24 },
  },
  {
    id: 7,
    code: 'SEC-07',
    name: 'Hazard Bypass',
    concept: 'Timed Laser Cycles',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Synchronize Wait commands with pulsing laser emitters.',
    parCommands: 14,
    mapPos: { x: 0.69, y: 0.58 },
  },
  {
    id: 8,
    code: 'SEC-08',
    name: 'Dual Assembly',
    concept: 'Twin Robot Sync',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Coordinate Unit-01 and Unit-02 across shared conveyor bridges.',
    parCommands: 16,
    mapPos: { x: 0.78, y: 0.36 },
  },
  {
    id: 9,
    code: 'SEC-09',
    name: 'Logic Relay',
    concept: 'AND / OR Gate Routing',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Power dual circuit relays to unlock the reactor core.',
    parCommands: 18,
    mapPos: { x: 0.85, y: 0.66 },
  },
  {
    id: 10,
    code: 'SEC-10',
    name: 'Master Core',
    concept: 'Full Automation Challenge',
    implemented: false,
    unlockedByDefault: false,
    objectiveText: 'Restore full factory automation using loops, sensors, and relays.',
    parCommands: 20,
    mapPos: { x: 0.91, y: 0.34 },
  },
];

LEVEL_1.mapPos = { x: 0.11, y: 0.44 };

export function parseLevelGrid(level) {
  const grid = [];
  for (let y = 0; y < level.rows; y += 1) {
    const rowStr = level.layout[y];
    const row = [];
    for (let x = 0; x < level.cols; x += 1) {
      const ch = rowStr[x] || '#';
      if (ch === '#') {
        row.push({ type: TILE_TYPES.WALL, blocked: true });
      } else if (ch === 'C') {
        row.push({ type: TILE_TYPES.CRATE, blocked: true });
      } else if (ch === '>') {
        row.push({ type: TILE_TYPES.CONVEYOR, dir: DIRECTIONS.EAST, blocked: false });
      } else if (ch === '<') {
        row.push({ type: TILE_TYPES.CONVEYOR, dir: DIRECTIONS.WEST, blocked: false });
      } else if (ch === '^') {
        row.push({ type: TILE_TYPES.CONVEYOR, dir: DIRECTIONS.NORTH, blocked: false });
      } else if (ch === 'v') {
        row.push({ type: TILE_TYPES.CONVEYOR, dir: DIRECTIONS.SOUTH, blocked: false });
      } else if (ch === 'D') {
        row.push({ type: TILE_TYPES.DELIVERY, blocked: false });
      } else {
        row.push({ type: TILE_TYPES.FLOOR, blocked: false });
      }
    }
    grid.push(row);
  }
  return grid;
}

export function getLevelById(id) {
  return CAMPAIGN_SECTORS.find((lvl) => lvl.id === id) || null;
}
