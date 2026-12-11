import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyIntegerMove,
  evaluateAlgebraLock,
  generateAlgebraLock,
  generateSequencePuzzle,
  validateSequenceAnswer,
} from '../src/puzzles/MathEngine.js';
import { PuzzleManager } from '../src/puzzles/PuzzleManager.js';

test('sequence generator produces valid ascending patterns across all 3 tiers', () => {
  for (const difficulty of [1, 2, 3]) {
    const seq = generateSequencePuzzle({ id: `t_${difficulty}`, difficulty, seed: 500 });
    assert.equal(seq.choices.includes(seq.answer), true);
    assert.equal(validateSequenceAnswer(seq, seq.answer).ok, true);
    assert.equal(validateSequenceAnswer(seq, seq.answer + 1).ok, false);
  }
});

test('integer elevator enforces shaft bounds and computes net floor offsets', () => {
  const failLow = applyIntegerMove(-2, -4, -3, 4);
  assert.equal(failLow.ok, false);
  assert.equal(failLow.floor, -2);

  const goBasement = applyIntegerMove(0, -2, -3, 4);
  assert.equal(goBasement.ok, true);
  assert.equal(goBasement.floor, -2);

  const goUpper = applyIntegerMove(-2, +5, -3, 4);
  assert.equal(goUpper.ok, true);
  assert.equal(goUpper.floor, 3);
});

test('algebra vault validates both unknown wheel equations dynamically', () => {
  const lock = generateAlgebraLock({ difficulty: 1, seed: 202 });
  const answers = lock.locks.map((l) => l.answer);
  const good = evaluateAlgebraLock(lock, answers);
  assert.equal(good.ok, true);

  const bad = evaluateAlgebraLock(lock, [answers[0] + 1, answers[1]]);
  assert.equal(bad.ok, false);
});

test('PuzzleManager tracks overall Forgotten Entrance progress cleanly', () => {
  const pm = new PuzzleManager(404);
  assert.equal(pm.getCompletedCount(), 0);
  pm.get('entry_seal').attempt(pm.get('entry_seal').data.answer);
  assert.equal(pm.getCompletedCount(), 1);
});
