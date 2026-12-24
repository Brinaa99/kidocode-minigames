/**
 * Pure Malaysian KSSR Year 1-2 Bakery Kitchen math & recipe rules for Tiny Bakers.
 * Completely independent of Phaser so it can be unit-tested directly with node --test.
 */

export function evaluateOrder(order, delivery) {
  if (!order || !delivery) {
    return { correct: false, message: 'Cook & serve an item first!' };
  }

  switch (order.kind) {
    case 'count-bake': {
      if (delivery.type !== 'baked-batch') {
        return { correct: false, message: 'Bake the bowl in the oven first!' };
      }
      const got = Number(delivery.count || 0);
      if (got === order.target) {
        return { correct: true, message: `DELICIOUS! Exact ${order.target} baked!` };
      }
      if (got < order.target) {
        return { correct: false, message: `Got ${got}, need ${order.target} (+${order.target - got} more)!` };
      }
      return { correct: false, message: `Too many! Got ${got}, customer wanted ${order.target}!` };
    }

    case 'slice-serve': {
      if (delivery.type !== 'plated-cake') {
        return { correct: false, message: 'Slice a cake on the Cutting Board first!' };
      }
      const needToppings = Number(order.extraToppings || 0);
      const gotFrac = delivery.fractionLabel;
      const gotTop = Number(delivery.toppings || 0);
      const fracMatch =
        gotFrac === order.targetFraction ||
        (order.targetFraction === '1/2' && gotFrac === '2/4') ||
        (order.targetFraction === '2/4' && gotFrac === '1/2');
      if (!fracMatch) {
        return { correct: false, message: `Wanted ${order.targetFraction} cake, served ${gotFrac || 'none'}!` };
      }
      if (needToppings > 0 && gotTop !== needToppings) {
        return { correct: false, message: `Right slice! Need ${needToppings} toppings (got ${gotTop})!` };
      }
      return {
        correct: true,
        message: needToppings > 0
          ? `PERFECT! ${order.targetFraction} cake + ${needToppings} toppings!`
          : `PERFECT SLICE! Served ${order.targetFraction} cake!`,
      };
    }

    case 'compare-tray': {
      if (delivery.type !== 'display-tray') {
        return { correct: false, message: 'Pick up Tray A or Tray B from the display table!' };
      }
      const expectedIdx = getExpectedOrderAnswer(order);
      if (Number(delivery.trayIndex) === expectedIdx) {
        return { correct: true, message: `GREAT EYE! Picked the ${order.mode.toUpperCase()} tray!` };
      }
      return { correct: false, message: `Compare both trays carefully — pick the ${order.mode.toUpperCase()}!` };
    }

    default:
      return { correct: false, message: 'Check the order bubble!' };
  }
}

export function getExpectedOrderAnswer(order) {
  if (!order) return null;
  if (order.kind === 'count-bake') return order.target;
  if (order.kind === 'slice-serve') {
    return { fraction: order.targetFraction, toppings: Number(order.extraToppings || 0) };
  }
  if (order.kind === 'compare-tray') {
    const vals = order.trays.map((t) => t.value);
    const wantMax = order.mode === 'most' || order.mode === 'bigger';
    const best = wantMax ? Math.max(...vals) : Math.min(...vals);
    return vals.indexOf(best);
  }
  return null;
}

export function calculateBakeryStars({ served, total, mistakes, heartsLeft }) {
  if (served < total || heartsLeft <= 0) return 0;
  let stars = 1;
  if (mistakes <= 2) stars += 1;
  if (mistakes === 0 && heartsLeft >= 3) stars += 1;
  return Math.min(3, stars);
}
