import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/data/levels.js';
import { evaluateOrder, getExpectedOrderAnswer, calculateBakeryStars } from '../src/data/bakeryMath.js';

test('All 8 Top-Down Tiny Bakers kitchen days have valid baking, slicing & comparison orders', () => {
  assert.equal(LEVELS.length, 8);
  let total = 0;
  for (const lvl of LEVELS) {
    assert.ok(lvl.orderSeconds >= 28, `Day ${lvl.id} has playable kitchen timer`);
    for (const order of lvl.orders) {
      total += 1;
      const ans = getExpectedOrderAnswer(order);
      assert.notEqual(ans, null, `Order ${order.id} has expected answer`);

      if (order.kind === 'count-bake') {
        assert.equal(evaluateOrder(order, { type: 'baked-batch', count: ans }).correct, true);
        assert.equal(evaluateOrder(order, { type: 'baked-batch', count: ans - 1 }).correct, false);
        assert.equal(evaluateOrder(order, { type: 'unbaked', count: ans }).correct, false);
      } else if (order.kind === 'slice-serve') {
        assert.equal(
          evaluateOrder(order, {
            type: 'plated-cake',
            fractionLabel: ans.fraction,
            toppings: ans.toppings,
          }).correct,
          true,
        );
        if (ans.toppings > 0) {
          assert.equal(
            evaluateOrder(order, {
              type: 'plated-cake',
              fractionLabel: ans.fraction,
              toppings: ans.toppings - 1,
            }).correct,
            false,
          );
        }
      } else if (order.kind === 'compare-tray') {
        assert.equal(evaluateOrder(order, { type: 'display-tray', trayIndex: ans }).correct, true);
        assert.equal(evaluateOrder(order, { type: 'display-tray', trayIndex: ans === 0 ? 1 : 0 }).correct, false);
      }
    }
  }
  assert.ok(total >= 26, `Expected >= 26 orders, got ${total}`);
  assert.equal(calculateBakeryStars({ served: 3, total: 3, mistakes: 0, heartsLeft: 3 }), 3);
  assert.equal(calculateBakeryStars({ served: 2, total: 3, mistakes: 3, heartsLeft: 0 }), 0);
});
