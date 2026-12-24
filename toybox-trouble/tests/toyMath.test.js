import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/data/levels.js';
import { evaluateToyTask, getExpectedToyAnswer } from '../src/data/toyMath.js';

test('All 8 Toybox Trouble Medium-Hard orders have valid geometry, spec-clues, patterns & crate diffs', () => {
  assert.equal(LEVELS.length, 8);
  let total = 0;
  let clueCount = 0;
  let diffCount = 0;
  for (const lvl of LEVELS) {
    assert.ok(lvl.timePerTask >= 20, `Order ${lvl.id} has timer`);
    for (const task of lvl.tasks) {
      total += 1;
      const ans = getExpectedToyAnswer(task);
      assert.notEqual(ans, null, `Task ${task.id} has expected answer`);
      if (task.kind === 'sort-2d' || task.kind === 'sort-3d' || task.kind === 'shape-clue') {
        if (task.kind === 'shape-clue') clueCount += 1;
        assert.ok(task.choices.includes(ans), `Task ${task.id} choices include ${ans}`);
        assert.equal(evaluateToyTask(task, { shape: ans }).correct, true);
      } else if (task.kind === 'pattern') {
        assert.ok(task.sequence.includes('?'), `Pattern ${task.id} has ? gap`);
        assert.ok(task.choices.includes(ans), `Pattern ${task.id} choices include ${ans}`);
        assert.equal(evaluateToyTask(task, { item: ans }).correct, true);
      } else if (task.kind === 'compare-bins') {
        assert.equal(evaluateToyTask(task, { index: ans }).correct, true);
      } else if (task.kind === 'compare-diff') {
        diffCount += 1;
        assert.ok(task.choices.includes(ans), `Diff ${task.id} choices include ${ans}`);
        assert.equal(evaluateToyTask(task, { value: ans }).correct, true);
      }
    }
  }
  assert.ok(total >= 32, `Expected >= 32 tasks, got ${total}`);
  assert.ok(clueCount >= 7, `Expected >= 7 shape-clue riddles, got ${clueCount}`);
  assert.ok(diffCount >= 4, `Expected >= 4 compare-diff tasks, got ${diffCount}`);
});
