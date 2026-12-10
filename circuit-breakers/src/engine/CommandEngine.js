/**
 * Modular, extensible Command Execution Engine.
 * Separates structured program compilation from step-by-step execution so
 * future Phase 2 blocks (REPEAT, IF_SENSOR) flatten or branch deterministically.
 */

import { COMMAND_TYPES } from '../config/commands.js';
import {
  DIR_VECTORS,
  findCollectibleAt,
  isAtDeliveryStation,
  isInsideBounds,
  isWalkable,
  resolveConveyorSlide,
  rotateLeft,
  rotateRight,
} from './RobotState.js';

/**
 * Flatten structured commands into executable instruction steps.
 * Supports nested REPEAT blocks when introduced in Phase 2.
 */
export function compileProgram(commands, parentTrace = []) {
  const steps = [];
  commands.forEach((cmd, index) => {
    if (cmd.type === 'REPEAT') {
      const count = Math.max(0, Number(cmd.args?.count ?? 2));
      for (let i = 0; i < count; i += 1) {
        steps.push(...compileProgram(cmd.children || [], [...parentTrace, index]));
      }
      return;
    }
    steps.push({
      command: cmd,
      queueIndex: parentTrace.length === 0 ? index : parentTrace[0],
    });
  });
  return steps;
}

/**
 * Execute a single compiled instruction against the simulation state.
 * Returns a rich event descriptor for animations, audio, and debugging.
 */
export function executeSingleStep(state, stepEntry) {
  const { command, queueIndex } = stepEntry;
  state.stepsExecuted += 1;

  const events = [];

  switch (command.type) {
    case COMMAND_TYPES.MOVE_FORWARD: {
      const vec = DIR_VECTORS[state.robot.dir];
      const targetX = state.robot.x + vec.dx;
      const targetY = state.robot.y + vec.dy;

      if (!isInsideBounds(state, targetX, targetY)) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = `Boundary collision at (${targetX}, ${targetY}): Unit-01 cannot leave the factory floor.`;
        events.push({ type: 'COLLIDE', x: targetX, y: targetY });
        return { ok: false, events, reason: state.failureReason };
      }

      if (!isWalkable(state, targetX, targetY)) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = `Obstacle collision at (${targetX}, ${targetY}): Path blocked by factory barrier.`;
        events.push({ type: 'COLLIDE', x: targetX, y: targetY });
        return { ok: false, events, reason: state.failureReason };
      }

      state.robot.x = targetX;
      state.robot.y = targetY;
      events.push({ type: 'MOVE', x: targetX, y: targetY, dir: state.robot.dir });

      const conveyorResult = resolveConveyorSlide(state);
      if (conveyorResult.hops.length > 0) {
        events.push({ type: 'CONVEYOR_SLIDE', hops: conveyorResult.hops });
      }
      if (!conveyorResult.ok) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = conveyorResult.reason;
        events.push({ type: 'COLLIDE', x: state.robot.x, y: state.robot.y });
        return { ok: false, events, reason: state.failureReason };
      }
      return { ok: true, events };
    }

    case COMMAND_TYPES.TURN_LEFT: {
      state.robot.dir = rotateLeft(state.robot.dir);
      events.push({ type: 'TURN', dir: state.robot.dir });
      return { ok: true, events };
    }

    case COMMAND_TYPES.TURN_RIGHT: {
      state.robot.dir = rotateRight(state.robot.dir);
      events.push({ type: 'TURN', dir: state.robot.dir });
      return { ok: true, events };
    }

    case COMMAND_TYPES.PICK_UP: {
      if (state.robot.cargo) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = `Cargo bay full at (${state.robot.x}, ${state.robot.y}): Unit-01 is already carrying a component.`;
        events.push({ type: 'ACTION_ERROR', x: state.robot.x, y: state.robot.y });
        return { ok: false, events, reason: state.failureReason };
      }
      const item = findCollectibleAt(state, state.robot.x, state.robot.y);
      if (!item) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = `Pick Up failed at (${state.robot.x}, ${state.robot.y}): No component found on this tile.`;
        events.push({ type: 'ACTION_ERROR', x: state.robot.x, y: state.robot.y });
        return { ok: false, events, reason: state.failureReason };
      }
      item.collected = true;
      state.robot.cargo = item;
      events.push({ type: 'PICK_UP', itemId: item.id, x: state.robot.x, y: state.robot.y });
      return { ok: true, events };
    }

    case COMMAND_TYPES.DELIVER: {
      if (!isAtDeliveryStation(state, state.robot.x, state.robot.y)) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = `Deliver failed at (${state.robot.x}, ${state.robot.y}): Move to the Recharge Pad first.`;
        events.push({ type: 'ACTION_ERROR', x: state.robot.x, y: state.robot.y });
        return { ok: false, events, reason: state.failureReason };
      }
      if (!state.robot.cargo) {
        state.status = 'FAILED';
        state.failedCommandIndex = queueIndex;
        state.failureReason = 'Deliver failed: Unit-01 reached the Recharge Pad without an Energy Cell.';
        events.push({ type: 'ACTION_ERROR', x: state.robot.x, y: state.robot.y });
        return { ok: false, events, reason: state.failureReason };
      }
      const deliveredItem = state.robot.cargo;
      state.robot.cargo = null;
      state.deliveredCount += 1;
      events.push({
        type: 'DELIVER',
        itemId: deliveredItem.id,
        x: state.robot.x,
        y: state.robot.y,
        deliveredCount: state.deliveredCount,
      });
      return { ok: true, events };
    }

    default: {
      state.status = 'FAILED';
      state.failedCommandIndex = queueIndex;
      state.failureReason = `Unsupported command: ${command.type}`;
      return { ok: false, events, reason: state.failureReason };
    }
  }
}
