/**
 * Pure JavaScript representation of the puzzle board & robot simulation state.
 * Completely independent of Phaser and DOM so it can run deterministically in Node tests.
 */

import { DIRECTIONS, TILE_TYPES, parseLevelGrid } from '../config/levels.js';

export const DIR_ORDER = [
  DIRECTIONS.NORTH,
  DIRECTIONS.EAST,
  DIRECTIONS.SOUTH,
  DIRECTIONS.WEST,
];

export const DIR_VECTORS = Object.freeze({
  [DIRECTIONS.NORTH]: { dx: 0, dy: -1 },
  [DIRECTIONS.EAST]: { dx: 1, dy: 0 },
  [DIRECTIONS.SOUTH]: { dx: 0, dy: 1 },
  [DIRECTIONS.WEST]: { dx: -1, dy: 0 },
});

export function rotateLeft(dir) {
  const idx = DIR_ORDER.indexOf(dir);
  return DIR_ORDER[(idx + 3) % 4];
}

export function rotateRight(dir) {
  const idx = DIR_ORDER.indexOf(dir);
  return DIR_ORDER[(idx + 1) % 4];
}

export function createInitialSimulationState(level) {
  const grid = parseLevelGrid(level);
  return {
    levelId: level.id,
    cols: level.cols,
    rows: level.rows,
    grid,
    robot: {
      x: level.start.x,
      y: level.start.y,
      dir: level.start.dir,
      cargo: null,
    },
    collectibles: level.collectibles.map((item) => ({
      ...item,
      collected: false,
    })),
    deliveredCount: 0,
    requiredDeliveries: level.delivery.requiredCount,
    deliveryStation: { ...level.delivery },
    stepsExecuted: 0,
    status: 'IDLE', // IDLE | RUNNING | SUCCESS | FAILED
    failureReason: null,
    failedCommandIndex: -1,
  };
}

export function isInsideBounds(state, x, y) {
  return x >= 0 && y >= 0 && x < state.cols && y < state.rows;
}

export function getTileAt(state, x, y) {
  if (!isInsideBounds(state, x, y)) return null;
  return state.grid[y][x];
}

export function isWalkable(state, x, y) {
  const tile = getTileAt(state, x, y);
  return Boolean(tile && !tile.blocked);
}

export function findCollectibleAt(state, x, y) {
  return state.collectibles.find((item) => !item.collected && item.x === x && item.y === y) || null;
}

export function isAtDeliveryStation(state, x, y) {
  return state.deliveryStation.x === x && state.deliveryStation.y === y;
}

/**
 * Resolve conveyor belt transport if the robot stands on a conveyor tile.
 * Returns an ordered array of { x, y, dir } hops so the renderer can animate each slide cleanly.
 */
export function resolveConveyorSlide(state) {
  const hops = [];
  const maxHops = state.cols * state.rows;
  let guard = 0;

  while (guard < maxHops) {
    const currentTile = getTileAt(state, state.robot.x, state.robot.y);
    if (!currentTile || currentTile.type !== TILE_TYPES.CONVEYOR) {
      break;
    }
    const vec = DIR_VECTORS[currentTile.dir];
    const nextX = state.robot.x + vec.dx;
    const nextY = state.robot.y + vec.dy;

    if (!isInsideBounds(state, nextX, nextY)) {
      return {
        ok: false,
        hops,
        reason: `Conveyor pushed Unit-01 out of factory bounds at (${nextX}, ${nextY}).`,
      };
    }
    if (!isWalkable(state, nextX, nextY)) {
      return {
        ok: false,
        hops,
        reason: `Conveyor pushed Unit-01 into an obstacle at (${nextX}, ${nextY}).`,
      };
    }

    state.robot.x = nextX;
    state.robot.y = nextY;
    hops.push({ x: nextX, y: nextY, beltDir: currentTile.dir });
    guard += 1;
  }

  return { ok: true, hops };
}
