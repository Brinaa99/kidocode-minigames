import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/data/levels.js';
import { evaluateDelivery, getExpectedDeliveryAnswer } from '../src/data/mailMath.js';

test('All 8 Medium-Hard Monster Mail routes have valid tasks', () => {
  assert.equal(LEVELS.length, 8);
  let total = 0;
  for (const lvl of LEVELS) {
    for (const task of lvl.tasks) {
      total += 1;
      const ans = getExpectedDeliveryAnswer(task);
      assert.notEqual(ans, null);
      if (task.kind === 'sequence') {
        assert.ok(task.choices.includes(ans));
        assert.equal(evaluateDelivery(task, { answer: ans }).correct, true);
      } else if (task.kind === 'order-parcels') {
        assert.equal(task.numbers.length, 5);
        ans.forEach((v, i) => assert.equal(evaluateDelivery(task, { value: v, step: i }).correct, true));
      } else if (task.kind === 'direction') {
        assert.equal(evaluateDelivery(task, ans).correct, true);
      } else if (task.kind === 'clock-time') {
        assert.ok(task.choices.includes(ans));
        assert.equal(evaluateDelivery(task, { label: ans }).correct, true);
      }
    }
  }
  assert.ok(total >= 25);
});
