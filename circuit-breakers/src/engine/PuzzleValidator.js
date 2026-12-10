/**
 * Pure JS Puzzle Validation and Star Rating system.
 */

import { compileProgram, executeSingleStep } from './CommandEngine.js';
import { createInitialSimulationState } from './RobotState.js';

export function calculateStarRating(level, commandCount) {
  if (commandCount <= level.starThresholds.three) return 3;
  if (commandCount <= level.starThresholds.two) return 2;
  return 1;
}

export function calculateScore(level, commandCount, stars) {
  const base = 500;
  const starBonus = stars * 250;
  const efficiencyBonus = Math.max(0, (level.maxCommands - commandCount) * 25);
  return base + starBonus + efficiencyBonus;
}

export function evaluateCompletion(state, level, commandCount) {
  if (state.status === 'FAILED') {
    return {
      victory: false,
      reason: state.failureReason,
      failedCommandIndex: state.failedCommandIndex,
    };
  }

  if (state.deliveredCount >= state.requiredDeliveries) {
    state.status = 'SUCCESS';
    const stars = calculateStarRating(level, commandCount);
    const score = calculateScore(level, commandCount, stars);
    return {
      victory: true,
      stars,
      score,
      commandCount,
      parCommands: level.parCommands,
      stepsExecuted: state.stepsExecuted,
    };
  }

  state.status = 'FAILED';
  state.failedCommandIndex = Math.max(0, commandCount - 1);
  if (state.robot.cargo) {
    state.failureReason =
      'Program ended while carrying the Energy Cell. Guide Unit-01 to the Recharge Pad and issue Deliver.';
  } else {
    state.failureReason =
      'Program ended before collecting and delivering the Energy Cell to the Recharge Pad.';
  }

  return {
    victory: false,
    reason: state.failureReason,
    failedCommandIndex: state.failedCommandIndex,
  };
}

/**
 * Run an entire program headlessly for deterministic validation & unit testing.
 */
export function runProgramHeadless(level, commands) {
  const state = createInitialSimulationState(level);
  if (!commands || commands.length === 0) {
    state.status = 'FAILED';
    state.failureReason = 'No commands in queue. Add instructions before running.';
    return { state, result: { victory: false, reason: state.failureReason, failedCommandIndex: -1 } };
  }

  state.status = 'RUNNING';
  const compiled = compileProgram(commands);
  for (const step of compiled) {
    const res = executeSingleStep(state, step);
    if (!res.ok) {
      return {
        state,
        result: evaluateCompletion(state, level, commands.length),
      };
    }
    if (state.deliveredCount >= state.requiredDeliveries) {
      break;
    }
  }

  return {
    state,
    result: evaluateCompletion(state, level, commands.length),
  };
}
