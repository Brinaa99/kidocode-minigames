import test from 'node:test';
import assert from 'node:assert/strict';

import { COMMAND_TYPES, createCommand } from '../src/config/commands.js';
import { LEVEL_1 } from '../src/config/levels.js';
import { runProgramHeadless } from '../src/engine/PuzzleValidator.js';

const { MOVE_FORWARD, TURN_LEFT, TURN_RIGHT, PICK_UP, DELIVER } = COMMAND_TYPES;

test('optimal 9-command solution solves Level 1 with 3 stars', () => {
  const program = [
    createCommand(MOVE_FORWARD), // (2,3) conveyor -> (3,3) energy cell
    createCommand(PICK_UP),      // collect Energy Cell
    createCommand(MOVE_FORWARD), // (4,3)
    createCommand(MOVE_FORWARD), // (5,3)
    createCommand(TURN_LEFT),    // face NORTH
    createCommand(MOVE_FORWARD), // (5,2)
    createCommand(MOVE_FORWARD), // (5,1) Recharge Pad
    createCommand(DELIVER),      // deliver!
  ];
  // Wait: let's check both 8-command straight-up at x=5 AND 9-command via (4,1)!
  // At (5,3) going straight North -> (5,2) -> (5,1) is 8 commands!
  const { state, result } = runProgramHeadless(LEVEL_1, program);
  assert.equal(result.victory, true);
  assert.equal(result.stars, 3);
  assert.equal(state.deliveredCount, 1);
  assert.equal(state.robot.cargo, null);
});

test('longer valid 11-command route solves Level 1 with 2 stars', () => {
  const program = [
    createCommand(MOVE_FORWARD), // (3,3)
    createCommand(PICK_UP),
    createCommand(MOVE_FORWARD), // (4,3)
    createCommand(TURN_LEFT),    // N
    createCommand(MOVE_FORWARD), // (4,2)
    createCommand(TURN_RIGHT),   // E
    createCommand(MOVE_FORWARD), // (5,2)
    createCommand(TURN_LEFT),    // N
    createCommand(MOVE_FORWARD), // (5,1)
    createCommand(DELIVER),
  ];

  const { result } = runProgramHeadless(LEVEL_1, program);
  assert.equal(result.victory, true);
  assert.equal(result.stars, 2);
});

test('delivering without picking up fails with clear diagnostic', () => {
  const program = [
    createCommand(MOVE_FORWARD),
    createCommand(MOVE_FORWARD),
    createCommand(MOVE_FORWARD),
    createCommand(TURN_LEFT),
    createCommand(MOVE_FORWARD),
    createCommand(MOVE_FORWARD),
    createCommand(DELIVER),
  ];

  const { result } = runProgramHeadless(LEVEL_1, program);
  assert.equal(result.victory, false);
  assert.match(result.reason, /without an Energy Cell/i);
});
