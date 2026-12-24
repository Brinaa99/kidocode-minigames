import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/data/levels.js';
import { evaluateCarnivalTask, getExpectedCarnivalAnswer } from '../src/data/carnivalMath.js';

test('All 8 Carnival Quest Medium-Hard attractions have valid 2-item bills, exact change, elapsed time & 3-track surveys', () => {
  assert.equal(LEVELS.length, 8);
  let total = 0;
  let changeCount = 0;
  for (const lvl of LEVELS) {
    assert.ok(lvl.timePerTask >= 20, `Booth ${lvl.id} has guest patience timer`);
    for (const task of lvl.tasks) {
      total += 1;
      const ans = getExpectedCarnivalAnswer(task);
      assert.notEqual(ans, null, `Task ${task.id} has expected answer`);
      if (task.kind === 'pay-sen' || task.kind === 'pay-rm') {
        assert.equal(evaluateCarnivalTask(task, { total: ans }).correct, true);
        assert.equal(evaluateCarnivalTask(task, { total: ans - 1 }).correct, false);
      } else if (task.kind === 'make-change') {
        changeCount += 1;
        assert.ok(ans > 0, `Change ${task.id} is positive`);
        assert.equal(evaluateCarnivalTask(task, { total: ans }).correct, true);
        assert.equal(evaluateCarnivalTask(task, { total: ans + 5 }).correct, false);
      } else if (task.kind === 'ride-time') {
        assert.ok(task.choices.includes(ans), `Time ${task.id} choices include ${ans}`);
        assert.equal(evaluateCarnivalTask(task, { label: ans }).correct, true);
      } else if (task.kind === 'booth-math') {
        assert.ok(task.choices.includes(ans), `Math ${task.id} choices include ${ans}`);
        assert.equal(evaluateCarnivalTask(task, { answer: ans }).correct, true);
      } else if (task.kind === 'compare-track') {
        assert.equal(evaluateCarnivalTask(task, { index: ans }).correct, true);
      }
    }
  }
  assert.ok(total >= 32, `Expected >= 32 tasks, got ${total}`);
  assert.ok(changeCount >= 9, `Expected >= 9 exact-change tasks, got ${changeCount}`);
});
