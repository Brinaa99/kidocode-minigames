import test from 'node:test';
import assert from 'node:assert/strict';

import { COMMAND_TYPES, createCommand } from '../src/config/commands.js';
import { DIRECTIONS, LEVEL_1 } from '../src/config/levels.js';
import { createInitialSimulationState } from '../src/engine/RobotState.js';
import { compileProgram, executeSingleStep } from '../src/engine/CommandEngine.js';

test('createInitialSimulationState sets robot at Level 1 start facing EAST', () => {
  const state = createInitialSimulationState(LEVEL_1);
  assert.equal(state.robot.x, 1);
  assert.equal(state.robot.y, 3);
  assert.equal(state.robot.dir, DIRECTIONS.EAST);
  assert.equal(state.robot.cargo, null);
  assert.equal(state.collectibles.length, 1);
  assert.equal(state.collectibles[0].collected, false);
});

test('conveyor belt slides robot from (2,3) onto (3,3) Energy Cell', () => {
  const state = createInitialSimulationState(LEVEL_1);
  const steps = compileProgram([createCommand(COMMAND_TYPES.MOVE_FORWARD)]);
  const res = executeSingleStep(state, steps[0]);

  assert.equal(res.ok, true);
  assert.equal(state.robot.x, 3);
  assert.equal(state.robot.y, 3);
  const slideEvent = res.events.find((e) => e.type === 'CONVEYOR_SLIDE');
  assert.ok(slideEvent);
  assert.equal(slideEvent.hops.length, 1);
});

test('moving into an obstacle triggers collision failure with command index', () => {
  const state = createInitialSimulationState(LEVEL_1);
  const program = [
    createCommand(COMMAND_TYPES.MOVE_FORWARD), // -> (3,3)
    createCommand(COMMAND_TYPES.TURN_LEFT),    // face NORTH
    createCommand(COMMAND_TYPES.MOVE_FORWARD), // hits crate at (3,2)
  ];
  const steps = compileProgram(program);

  assert.equal(executeSingleStep(state, steps[0]).ok, true);
  assert.equal(executeSingleStep(state, steps[1]).ok, true);
  const crash = executeSingleStep(state, steps[2]);
  assert.equal(crash.ok, false);
  assert.equal(state.status, 'FAILED');
  assert.equal(state.failedCommandIndex, 2);
  assert.match(state.failureReason, /collision/i);
});

test('pick up on empty tile fails cleanly', () => {
  const state = createInitialSimulationState(LEVEL_1);
  const steps = compileProgram([createCommand(COMMAND_TYPES.PICK_UP)]);
  const res = executeSingleStep(state, steps[0]);
  assert.equal(res.ok, false);
  assert.equal(state.status, 'FAILED');
  assert.match(state.failureReason, /No component/i);
});
